const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Product = require('../models/Product');

const SEED_PRODUCTS = [
  {
    name: 'Luminous Oil',
    slug: 'luminous-oil',
    category: 'body-oil',
    description:
      'A luminous, lightweight body oil formulated to nourish and brighten skin. Targeted for use on dark underarms and dark thighs, leaving skin visibly cared for with every drop.',
    scentNotes: '',
    sizeMl: null,
    images: ['/images/products/luminous-oil-2.jpg', '/images/products/luminous-oil-1.jpg'],
    priceZAR: 380,
    priceNGN: 17500,
    sku: 'ABB-OIL-001',
    stock: 20,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Eternal Glow',
    slug: 'eternal-glow',
    category: 'body-oil',
    description:
      'A fast-absorbing glow oil crafted to nourish your skin, leaving it soft and radiant. Comes in a travel-friendly 100ml bottle.',
    scentNotes: '',
    sizeMl: 100,
    images: ['/images/products/eternal-glow.jpg'],
    priceZAR: 380,
    priceNGN: 17500,
    sku: 'ABB-OIL-002',
    stock: 20,
    isActive: true,
  },
  {
    name: 'Bébé Glow',
    slug: 'bebe-glow',
    category: 'body-butter',
    description:
      'A rich, whipped body butter crafted to nourish your skin. Premium body care in a generous 250ml jar.',
    scentNotes: '',
    sizeMl: 250,
    images: ['/images/products/bebe-glow.jpg'],
    priceZAR: 450,
    priceNGN: 21000,
    sku: 'ABB-BUT-001',
    stock: 20,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Essence',
    slug: 'essence',
    category: 'body-butter',
    description:
      'A whipped body butter crafted to nourish your skin, delivering deep hydration in every application.',
    scentNotes: '',
    sizeMl: null,
    images: ['/images/products/essence.jpg'],
    priceZAR: 450,
    priceNGN: 21000,
    sku: 'ABB-BUT-002',
    stock: 20,
    isActive: true,
  },
  {
    name: 'Timeless Beauty',
    slug: 'timeless-beauty',
    category: 'body-butter',
    description:
      'A luxurious whipped body butter crafted to nourish your skin, presented in a timeless glass jar with a bamboo lid.',
    scentNotes: '',
    sizeMl: null,
    images: ['/images/products/timeless-beauty.jpg'],
    priceZAR: 450,
    priceNGN: 21000,
    sku: 'ABB-BUT-003',
    stock: 20,
    isActive: true,
  },
];

// GET /api/setup/init?key=YOUR_SETUP_KEY
// One-time endpoint to create the admin login and seed real products —
// a workaround for Render's free tier not supporting Shell access.
// Protected by SETUP_KEY (set as an env var). To disable this route after
// use, just remove the SETUP_KEY env var in Render — the route will then
// always return 403, effectively turning itself off.
router.get('/init', async (req, res) => {
  if (!process.env.SETUP_KEY || req.query.key !== process.env.SETUP_KEY) {
    return res.status(403).json({ message: 'Not authorized.' });
  }

  const results = { admin: null, products: [] };

  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const existingAdmin = await Admin.findOne({ email: email?.toLowerCase() });
    if (existingAdmin) {
      results.admin = 'Already exists — skipped.';
    } else if (!email || !password) {
      results.admin = 'ADMIN_EMAIL or ADMIN_PASSWORD env var missing — skipped.';
    } else {
      const passwordHash = await bcrypt.hash(password, 10);
      await Admin.create({ email: email.toLowerCase(), passwordHash, name: 'Abbéa Admin' });
      results.admin = `Created admin login for ${email}`;
    }

    for (const p of SEED_PRODUCTS) {
      const existing = await Product.findOne({ slug: p.slug });
      if (existing) {
        results.products.push(`${p.name}: already exists — skipped.`);
      } else {
        await Product.create(p);
        results.products.push(`${p.name}: created.`);
      }
    }

    res.json({
      message: 'Setup complete. Remove the SETUP_KEY env var in Render now to disable this route.',
      results,
    });
  } catch (err) {
    res.status(500).json({ message: 'Setup failed.', error: err.message, results });
  }
});

module.exports = router;
