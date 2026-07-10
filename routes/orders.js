const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const { requireAdmin } = require('../middleware/auth');
const { requireCustomer } = require('../middleware/customerAuth');

// GET /api/orders/mine — logged-in customer's own order history
router.get('/mine', requireCustomer, async (req, res) => {
  try {
    const orders = await Order.find({ customerAccount: req.customer.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Could not load your orders.', error: err.message });
  }
});

// GET /api/orders — admin: list all orders, newest first
router.get('/', requireAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Could not load orders.', error: err.message });
  }
});

// PUT /api/orders/:id/payment-status — admin: manually confirm a bank transfer payment
// (card payments are confirmed automatically via Paystack; this is only
// needed for the bank-transfer flow, where a human checks the bank statement)
router.put('/:id/payment-status', requireAdmin, async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    if (!['pending', 'paid', 'failed'].includes(paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const wasAlreadyPaid = order.paymentStatus === 'paid';
    order.paymentStatus = paymentStatus;
    await order.save();

    // Only decrement stock the moment it actually becomes paid, and only once.
    if (paymentStatus === 'paid' && !wasAlreadyPaid) {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
      }
    }

    res.json(order);
  } catch (err) {
    res.status(400).json({ message: 'Could not update payment status.', error: err.message });
  }
});

// PUT /api/orders/:id/fulfillment — admin: update shipping status
router.put('/:id/fulfillment', requireAdmin, async (req, res) => {
  try {
    const { fulfillmentStatus } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { fulfillmentStatus },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: 'Could not update order.', error: err.message });
  }
});

module.exports = router;
