
const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const db = require('../db');

// @route   GET api/orders
// @desc    Get all orders for a supplier's shop
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    const orders = await db.query(
      `SELECT o.id, o.status, o.created_at, u.email as customer_email, 
              SUM(oi.quantity * oi.price) as total_price
       FROM orders o
       JOIN users u ON o.customer_id = u.id
       JOIN order_items oi ON o.id = oi.order_id
       WHERE o.shop_id = $1
       GROUP BY o.id, u.email
       ORDER BY o.created_at DESC`,
      [shopId]
    );

    res.json(orders.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/orders/customer/:shopId
// @desc    Create a new order for a customer
// @access  Private (Customer)
router.post('/customer/:shopId', auth, async (req, res) => {
  const { items } = req.body; // items = [{ item_id, quantity }]
  const shopId = req.params.shopId;
  const customerId = req.user.id;

  try {
    // Start a transaction
    await db.query('BEGIN');

    const newOrder = await db.query(
      'INSERT INTO orders (customer_id, shop_id, status) VALUES ($1, $2, $3) RETURNING *'
      , [customerId, shopId, 'Pending']
    );
    const orderId = newOrder.rows[0].id;

    for (const item of items) {
      const inventoryItem = await db.query('SELECT price, quantity FROM inventory_items WHERE id = $1 AND shop_id = $2', [item.item_id, shopId]);

      if (inventoryItem.rows.length === 0 || inventoryItem.rows[0].quantity < item.quantity) {
        await db.query('ROLLBACK');
        return res.status(400).json({ msg: 'Item not found or insufficient quantity' });
      }

      const itemPrice = inventoryItem.rows[0].price;

      await db.query(
        'INSERT INTO order_items (order_id, item_id, quantity, price) VALUES ($1, $2, $3, $4)',
        [orderId, item.item_id, item.quantity, itemPrice]
      );

      // Deduct quantity from inventory
      await db.query(
        'UPDATE inventory_items SET quantity = quantity - $1 WHERE id = $2',
        [item.quantity, item.item_id]
      );
    }

    await db.query('COMMIT');
    res.json(newOrder.rows[0]);

  } catch (err) {
    await db.query('ROLLBACK');
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/orders/customer
// @desc    Get all orders for the authenticated customer
// @access  Private (Customer)
router.get('/customer', auth, async (req, res) => {
  try {
    const customerId = req.user.id;

    const orders = await db.query(
      `SELECT o.id, o.status, o.created_at, s.name as shop_name, 
              SUM(oi.quantity * oi.price) as total_price
       FROM orders o
       JOIN shops s ON o.shop_id = s.id
       JOIN order_items oi ON o.id = oi.order_id
       WHERE o.customer_id = $1
       GROUP BY o.id, s.name
       ORDER BY o.created_at DESC`,
      [customerId]
    );

    res.json(orders.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/orders/:id
// @desc    Update order status
// @access  Private
router.put('/:id', auth, async (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;

  try {
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    const updatedOrder = await db.query(
      'UPDATE orders SET status = $1 WHERE id = $2 AND shop_id = $3 RETURNING *',
      [status, orderId, shopId]
    );

    if (updatedOrder.rows.length === 0) {
      return res.status(404).json({ msg: 'Order not found or user not authorized' });
    }

    res.json(updatedOrder.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
