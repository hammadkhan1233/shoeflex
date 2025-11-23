const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders
router.post('/', protect, async (req, res) => {
  try {
    const { items } = req.body; // {productId, qty, size}
    if (!items || !items.length) {
      return res.status(400).json({ message: 'No items in order' });
    }

    const orderItems = [];
    let totalPrice = 0;

    for (const it of items) {
      const prod = await Product.findById(it.productId);
      if (!prod) continue;
      const lineTotal = prod.price * it.qty;
      totalPrice += lineTotal;
      orderItems.push({
        product: prod._id,
        name: prod.name,
        qty: it.qty,
        size: it.size,
        price: prod.price,
        imageUrl: prod.imageUrl
      });
    }

    const order = await Order.create({
      user: req.user._id,
      orderItems,
      totalPrice
    });

    res.status(201).json(order);
  } catch (err) {
    console.error('Create order error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/orders/my
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error('Get my orders error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/orders (admin)
router.get('/', protect, admin, async (req, res) => {
  try {
    const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error('Get all orders error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
