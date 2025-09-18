
const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const db = require('../db');
const multer = require('multer');
const path = require('path');

// Set up multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Images will be stored in the 'uploads' directory
  },
  filename: (req, file, cb) => {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage });

// @route   POST api/inventory/upload
// @desc    Upload an image for an inventory item
// @access  Private
router.post('/upload', auth, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ msg: 'No file uploaded' });
  }
  res.json({ image_url: `/uploads/${req.file.filename}` });
});

// @route   GET api/inventory
// @desc    Get all inventory items for a shop
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    // First, get the shop_id for the logged-in user
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    const inventory = await db.query('SELECT * FROM inventory_items WHERE shop_id = $1', [shopId]);
    res.json(inventory.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/inventory
// @desc    Add a new inventory item
// @access  Private
router.post('/', auth, async (req, res) => {
  const { name, price, quantity, image_url } = req.body;

  try {
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    const newItem = await db.query(
      'INSERT INTO inventory_items (shop_id, name, price, quantity, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [shopId, name, price, quantity, image_url]
    );

    res.json(newItem.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/inventory/:id
// @desc    Update an inventory item
// @access  Private
router.put('/:id', auth, async (req, res) => {
  const { name, price, quantity, image_url } = req.body;
  const itemId = req.params.id;

  try {
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    const updatedItem = await db.query(
      'UPDATE inventory_items SET name = $1, price = $2, quantity = $3, image_url = $4 WHERE id = $5 AND shop_id = $6 RETURNING *',
      [name, price, quantity, image_url, itemId, shopId]
    );

    if (updatedItem.rows.length === 0) {
      return res.status(404).json({ msg: 'Item not found or user not authorized' });
    }

    res.json(updatedItem.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/inventory/:id
// @desc    Delete an inventory item
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  const itemId = req.params.id;

  try {
    const shop = await db.query('SELECT id FROM shops WHERE owner_id = $1', [req.user.id]);
    if (shop.rows.length === 0) {
      return res.status(404).json({ msg: 'Shop not found for this user' });
    }
    const shopId = shop.rows[0].id;

    const deletedItem = await db.query('DELETE FROM inventory_items WHERE id = $1 AND shop_id = $2 RETURNING *', [itemId, shopId]);

    if (deletedItem.rows.length === 0) {
      return res.status(404).json({ msg: 'Item not found or user not authorized' });
    }

    res.json({ msg: 'Item deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
