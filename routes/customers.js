const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const { requireCustomer } = require('../middleware/customerAuth');

function signCustomerToken(customer) {
  return jwt.sign(
    { id: customer._id, email: customer.email, name: customer.name, type: 'customer' },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function publicCustomer(customer) {
  return {
    id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    addresses: customer.addresses,
  };
}

// POST /api/customers/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await Customer.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const customer = await Customer.create({
      name,
      email: email.toLowerCase(),
      phone,
      passwordHash,
    });

    const token = signCustomerToken(customer);
    res.status(201).json({ token, customer: publicCustomer(customer) });
  } catch (err) {
    res.status(500).json({ message: 'Could not create account.', error: err.message });
  }
});

// POST /api/customers/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const customer = await Customer.findOne({ email: email.toLowerCase() });
    if (!customer) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, customer.passwordHash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signCustomerToken(customer);
    res.json({ token, customer: publicCustomer(customer) });
  } catch (err) {
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
});

// GET /api/customers/me
router.get('/me', requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer.id);
    if (!customer) return res.status(404).json({ message: 'Account not found.' });
    res.json(publicCustomer(customer));
  } catch (err) {
    res.status(500).json({ message: 'Could not load account.', error: err.message });
  }
});

// PUT /api/customers/me — update name/phone
router.put('/me', requireCustomer, async (req, res) => {
  try {
    const { name, phone } = req.body;
    const customer = await Customer.findByIdAndUpdate(
      req.customer.id,
      { ...(name && { name }), ...(phone && { phone }) },
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ message: 'Account not found.' });
    res.json(publicCustomer(customer));
  } catch (err) {
    res.status(400).json({ message: 'Could not update account.', error: err.message });
  }
});

// ---- Saved addresses ----

// POST /api/customers/me/addresses
router.post('/me/addresses', requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer.id);
    if (!customer) return res.status(404).json({ message: 'Account not found.' });

    const { label, country, addressLine, city, stateOrProvince, isDefault } = req.body;
    if (!country || !addressLine || !city || !stateOrProvince) {
      return res.status(400).json({ message: 'All address fields are required.' });
    }

    if (isDefault) {
      customer.addresses.forEach((a) => (a.isDefault = false));
    }

    customer.addresses.push({
      label: label || 'Home',
      country,
      addressLine,
      city,
      stateOrProvince,
      isDefault: !!isDefault || customer.addresses.length === 0,
    });

    await customer.save();
    res.status(201).json(publicCustomer(customer));
  } catch (err) {
    res.status(400).json({ message: 'Could not save address.', error: err.message });
  }
});

// DELETE /api/customers/me/addresses/:addressId
router.delete('/me/addresses/:addressId', requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer.id);
    if (!customer) return res.status(404).json({ message: 'Account not found.' });

    customer.addresses = customer.addresses.filter(
      (a) => String(a._id) !== req.params.addressId
    );
    await customer.save();
    res.json(publicCustomer(customer));
  } catch (err) {
    res.status(400).json({ message: 'Could not remove address.', error: err.message });
  }
});

// ---- Account-tied wishlist (syncs across devices once logged in) ----

// GET /api/customers/me/wishlist
router.get('/me/wishlist', requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer.id).populate('wishlist');
    if (!customer) return res.status(404).json({ message: 'Account not found.' });
    res.json(customer.wishlist);
  } catch (err) {
    res.status(500).json({ message: 'Could not load wishlist.', error: err.message });
  }
});

// PUT /api/customers/me/wishlist — replace/merge the full wishlist (used on login to merge local guest wishlist)
router.put('/me/wishlist', requireCustomer, async (req, res) => {
  try {
    const { productIds } = req.body; // array of product IDs
    const customer = await Customer.findById(req.customer.id);
    if (!customer) return res.status(404).json({ message: 'Account not found.' });

    const merged = new Set([...customer.wishlist.map(String), ...(productIds || [])]);
    customer.wishlist = [...merged];
    await customer.save();

    const populated = await customer.populate('wishlist');
    res.json(populated.wishlist);
  } catch (err) {
    res.status(400).json({ message: 'Could not update wishlist.', error: err.message });
  }
});

// POST /api/customers/me/wishlist/:productId — toggle a single product
router.post('/me/wishlist/:productId', requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer.id);
    if (!customer) return res.status(404).json({ message: 'Account not found.' });

    const idx = customer.wishlist.findIndex((id) => String(id) === req.params.productId);
    let added;
    if (idx === -1) {
      customer.wishlist.push(req.params.productId);
      added = true;
    } else {
      customer.wishlist.splice(idx, 1);
      added = false;
    }
    await customer.save();
    res.json({ added, wishlist: customer.wishlist });
  } catch (err) {
    res.status(400).json({ message: 'Could not update wishlist.', error: err.message });
  }
});

module.exports = router;
