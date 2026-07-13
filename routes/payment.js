const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { getPaystackKeys } = require('../config/paystack');
const { getDeliveryFee } = require('../config/delivery');
const { getBankAccount } = require('../config/bankAccounts');
const { notifyOwnerWhatsApp } = require('../config/whatsapp');
const { attachCustomerIfPresent } = require('../middleware/customerAuth');

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ABBEA-${stamp}-${rand}`;
}

// GET /api/payment/bank-details?country=Nigeria — shown on checkout before the customer commits
router.get('/bank-details', (req, res) => {
  try {
    const details = getBankAccount(req.query.country);
    res.json(details);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Shared order-building logic used by both card and bank-transfer checkout
async function buildOrderItemsAndTotal({ items, currency, deliveryAddress }) {
  const priceField = currency === 'NGN' ? 'priceNGN' : 'priceZAR';
  let subtotal = 0;
  const orderItems = [];

  for (const line of items) {
    const product = await Product.findById(line.productId);
    if (!product || !product.isActive) {
      throw new Error(`Product unavailable: ${line.productId}`);
    }
    if (product.stock < line.quantity) {
      throw new Error(`Not enough stock for ${product.name}.`);
    }
    const unitPrice = product[priceField];
    subtotal += unitPrice * line.quantity;
    orderItems.push({ product: product._id, name: product.name, quantity: line.quantity, unitPrice });
  }

  const { fee: deliveryFee, currency: expectedCurrency } = getDeliveryFee(deliveryAddress.country);
  if (expectedCurrency !== currency) {
    throw new Error(`Currency mismatch: ${deliveryAddress.country} orders should be in ${expectedCurrency}.`);
  }

  return { orderItems, subtotal, deliveryFee, total: subtotal + deliveryFee };
}

function formatOrderMessage(order, statusLine) {
  const currencySymbol = order.currency === 'NGN' ? '₦' : 'R';
  const itemLines = order.items.map((i) => `• ${i.name} × ${i.quantity}`).join('\n');
  return (
    `🛍️ Abbéa Skins — ${statusLine}\n\n` +
    `Order: ${order.orderNumber}\n` +
    `Customer: ${order.customer.name} (${order.customer.phone})\n` +
    `${itemLines}\n` +
    `Total: ${currencySymbol}${Number(order.total).toLocaleString()}\n` +
    `Delivery: ${order.deliveryAddress.country}`
  );
}

// POST /api/payment/bank-transfer — creates an order awaiting manual payment confirmation
router.post('/bank-transfer', attachCustomerIfPresent, async (req, res) => {
  try {
    const { customer, deliveryAddress, currency, items } = req.body;
    if (!customer || !deliveryAddress || !currency || !items || !items.length) {
      return res.status(400).json({ message: 'Missing required order details.' });
    }

    const { orderItems, subtotal, deliveryFee, total } = await buildOrderItemsAndTotal({
      items,
      currency,
      deliveryAddress,
    });

    const orderNumber = generateOrderNumber();
    const order = await Order.create({
      orderNumber,
      customerAccount: req.customer ? req.customer.id : null,
      customer,
      deliveryAddress,
      currency,
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      paymentProvider: 'bank_transfer',
      paymentStatus: 'pending',
    });

    const bankDetails = getBankAccount(deliveryAddress.country);

    notifyOwnerWhatsApp(formatOrderMessage(order, 'New order (awaiting bank transfer)'));

    res.status(201).json({ order, bankDetails });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not place order.' });
  }
});

// POST /api/payment/initialize — starts a Paystack hosted checkout
router.post('/initialize', attachCustomerIfPresent, async (req, res) => {
  try {
    const { customer, deliveryAddress, currency, items } = req.body;

    if (!customer || !deliveryAddress || !currency || !items || !items.length) {
      return res.status(400).json({ message: 'Missing required order details.' });
    }

    const { orderItems, subtotal, deliveryFee, total } = await buildOrderItemsAndTotal({
      items,
      currency,
      deliveryAddress,
    });

    const orderNumber = generateOrderNumber();
    const txRef = `TX-${orderNumber}`;

    const order = await Order.create({
      orderNumber,
      customerAccount: req.customer ? req.customer.id : null,
      customer,
      deliveryAddress,
      currency,
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      paymentProvider: 'paystack',
      txRef,
      paymentStatus: 'pending',
    });

    const { secretKey } = getPaystackKeys(currency);

    // Paystack expects amounts in the smallest currency unit — kobo for NGN, cents for ZAR.
    const amountInSubunits = Math.round(total * 100);

    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: customer.email,
        amount: amountInSubunits,
        currency,
        reference: txRef,
        callback_url: `${process.env.FRONTEND_URL}/order-confirmation.html?tx_ref=${txRef}`,
        metadata: {
          order_number: orderNumber,
          customer_name: customer.name,
          customer_phone: customer.phone,
        },
      }),
    });

    const paystackData = await paystackResponse.json();

    if (!paystackData.status) {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(502).json({ message: 'Could not start payment. Please try again.' });
    }

    res.json({ paymentLink: paystackData.data.authorization_url, orderNumber, txRef });
  } catch (err) {
    res.status(500).json({ message: 'Could not initialize payment.', error: err.message });
  }
});

// GET /api/payment/verify/:tx_ref — called from the redirect/confirmation page
router.get('/verify/:tx_ref', async (req, res) => {
  try {
    const order = await Order.findOne({ txRef: req.params.tx_ref });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (order.paymentStatus === 'paid') {
      return res.json({ status: 'paid', order });
    }

    const { secretKey } = getPaystackKeys(order.currency);
    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${order.txRef}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const verifyData = await verifyRes.json();

    const txn = verifyData.data;
    // Paystack returns amount in subunits (kobo/cents) — convert back to compare against order.total.
    const isValid =
      txn &&
      txn.status === 'success' &&
      txn.currency === order.currency &&
      Number(txn.amount) >= Math.round(order.total * 100);

    if (isValid) {
      order.paymentStatus = 'paid';
      order.paymentTransactionId = String(txn.id);
      await order.save();

      // decrement stock now that payment is confirmed
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: -item.quantity },
        });
      }

      if (!order.ownerNotified) {
        order.ownerNotified = true;
        await order.save();
        notifyOwnerWhatsApp(formatOrderMessage(order, 'Payment received ✅'));
      }
    } else {
      order.paymentStatus = 'failed';
      await order.save();
    }

    res.json({ status: order.paymentStatus, order });
  } catch (err) {
    res.status(500).json({ message: 'Could not verify payment.', error: err.message });
  }
});

// POST /api/payment/webhook — Paystack server-to-server confirmation (recommended primary source of truth)
// Paystack signs the raw request body with HMAC-SHA512 using the secret key,
// so we need the raw bytes (captured below) rather than the parsed JSON to
// verify the signature correctly.
router.post(
  '/webhook',
  express.json({
    type: '*/*',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
  async (req, res) => {
    try {
      const event = req.body;
      const reference = event?.data?.reference;
      if (!reference) return res.status(400).end();

      const order = await Order.findOne({ txRef: reference });
      if (!order) return res.status(404).end();

      // Verify the signature using whichever sub-account (NGN or ZAR) this order belongs to.
      const { secretKey } = getPaystackKeys(order.currency);
      const expectedSignature = crypto
        .createHmac('sha512', secretKey)
        .update(req.rawBody)
        .digest('hex');

      const signature = req.headers['x-paystack-signature'];
      if (!signature || signature !== expectedSignature) {
        return res.status(401).end();
      }

      if (event.event === 'charge.success' && order.paymentStatus !== 'paid') {
        order.paymentStatus = 'paid';
        order.paymentTransactionId = String(event.data.id);
        await order.save();

        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: -item.quantity },
          });
        }

        if (!order.ownerNotified) {
          order.ownerNotified = true;
          await order.save();
          notifyOwnerWhatsApp(formatOrderMessage(order, 'Payment received ✅'));
        }
      }
      res.status(200).end();
    } catch (err) {
      console.error('Webhook error:', err.message);
      res.status(500).end();
    }
  }
);

module.exports = router;
