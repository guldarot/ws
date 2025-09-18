
const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const db = require('../db');

// @route   GET api/customers
// @desc    Get all customers with their outstanding balances
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    // This is a complex query. It calculates the total order amount and total paid amount for each customer.
    const customers = await db.query(
      `WITH customer_orders AS (
        SELECT customer_id, SUM(oi.quantity * oi.price) as total_ordered
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        WHERE o.shop_id = $1
        GROUP BY customer_id
      ), customer_payments AS (
        SELECT c.id as customer_id, COALESCE(SUM(p.amount), 0) as total_paid
        FROM users c
        LEFT JOIN orders o ON c.id = o.customer_id
        LEFT JOIN payments p ON o.id = p.order_id AND p.status = 'Approved'
        WHERE o.shop_id = $1 OR o.shop_id IS NULL
        GROUP BY c.id
      )
      SELECT u.id, u.email, COALESCE(co.total_ordered, 0) as total_ordered, COALESCE(cp.total_paid, 0) as total_paid,
             (COALESCE(co.total_ordered, 0) - COALESCE(cp.total_paid, 0)) as outstanding_balance
      FROM users u
      LEFT JOIN customer_orders co ON u.id = co.customer_id
      LEFT JOIN customer_payments cp ON u.id = cp.customer_id
      WHERE co.total_ordered IS NOT NULL;`,
      [shopId]
    );

    res.json(customers.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/customers/payments/report
// @desc    Customer reports a payment
// @access  Private (Customer)
router.post('/payments/report', auth, async (req, res) => {
  const { order_id, amount } = req.body;
  const customerId = req.user.id;

  try {
    // Verify that the order belongs to the customer
    const order = await db.query('SELECT id FROM orders WHERE id = $1 AND customer_id = $2', [order_id, customerId]);
    if (order.rows.length === 0) {
      return res.status(404).json({ msg: 'Order not found or does not belong to this customer' });
    }

    const newPayment = await db.query(
      'INSERT INTO payments (order_id, amount, status) VALUES ($1, $2, $3) RETURNING *',
      [order_id, amount, 'Pending']
    );

    res.json(newPayment.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/customers/:id/payments
// @desc    Get all payments for a customer
// @access  Private
router.get('/:id/payments', auth, async (req, res) => {
  try {
    const payments = await db.query(
      `SELECT p.* 
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       WHERE o.customer_id = $1
       ORDER BY p.created_at DESC`,
      [req.params.id]
    );
    res.json(payments.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/customers/payments/:id
// @desc    Approve a pending payment
// @access  Private
router.put('/payments/:id', auth, async (req, res) => {
  try {
    const updatedPayment = await db.query(
      'UPDATE payments SET status = $1 WHERE id = $2 RETURNING *',
      ['Approved', req.params.id]
    );

    if (updatedPayment.rows.length === 0) {
      return res.status(404).json({ msg: 'Payment not found' });
    }

    res.json(updatedPayment.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
