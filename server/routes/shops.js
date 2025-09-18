const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const db = require('../db');

// @route   POST api/shops
// @desc    Create a new shop (for supplier)
// @access  Private
router.post('/', auth, async (req, res) => {
  const { name, shop_id } = req.body;
  const ownerId = req.user.id;

  try {
    // Check if shop_id is already taken
    const existingShop = await db.query('SELECT id FROM shops WHERE shop_id = $1', [shop_id]);
    if (existingShop.rows.length > 0) {
      return res.status(400).json({ msg: 'Shop ID already taken' });
    }

    const newShop = await db.query(
      'INSERT INTO shops (owner_id, name, shop_id) VALUES ($1, $2, $3) RETURNING *',
      [ownerId, name, shop_id]
    );
    res.json(newShop.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/shops/:shopId/inventory
// @desc    Get inventory for a specific shop (for customer)
// @access  Private
router.get('/:shopId/inventory', auth, async (req, res) => {
  const { shopId } = req.params;

  try {
    const shop = await db.query('SELECT id FROM shops WHERE shop_id = $1', [shopId]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found' });
    }
    const actualShopId = shop.rows[0].id;

    const inventory = await db.query('SELECT id, name, price, quantity, image_url FROM inventory_items WHERE shop_id = $1', [actualShopId]);
    res.json(inventory.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/shops/connect
// @desc    Connect a customer to a shop
// @access  Private
router.post('/connect', auth, async (req, res) => {
  const { shop_id } = req.body;
  const customerId = req.user.id;

  try {
    const shop = await db.query('SELECT id FROM shops WHERE shop_id = $1', [shop_id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found' });
    }
    const actualShopId = shop.rows[0].id;

    // Check if already connected
    const existingConnection = await db.query(
      'SELECT * FROM customer_shops WHERE customer_id = $1 AND shop_id = $2',
      [customerId, actualShopId]
    );

    if (existingConnection.rows.length > 0) {
      return res.status(400).json({ msg: 'Already connected to this shop' });
    }

    await db.query(
      'INSERT INTO customer_shops (customer_id, shop_id) VALUES ($1, $2)',
      [customerId, actualShopId]
    );

    res.json({ msg: 'Successfully connected to shop' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
