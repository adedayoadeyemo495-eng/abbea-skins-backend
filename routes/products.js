const express = require('express');
const router = express.Router();
const multer = require('multer');
const Product = require('../models/Product');
const { requireAdmin } = require('../middleware/auth');
const cloudinary = require('../config/cloudinary');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

// POST /api/products/upload-image — admin: upload a product photo, returns the hosted URL
router.post('/upload-image', requireAdmin, upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file received.' });
  }

  try {
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'abbea-skins' },
        (err, result) => (err ? reject(err) : resolve(result))
      );
      stream.end(req.file.buffer);
    });

    res.json({ url: uploadResult.secure_url });
  } catch (err) {
    res.status(500).json({
      message:
        'Image upload failed. Make sure Cloudinary is configured in the backend environment variables.',
      error: err.message,
    });
  }
});

// GET /api/products — public storefront listing
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;

    const products = await Product.find(filter).sort({ isFeatured: -1, createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Could not load products.', error: err.message });
  }
});

// ---- Admin-only management ----
// NOTE: these must be declared before the "/:slug" route below,
// otherwise Express will try to match "admin" or "all" as a slug.

// GET /api/products/admin/all — admin listing (includes inactive)
router.get('/admin/all', requireAdmin, async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Could not load products.', error: err.message });
  }
});

// POST /api/products — create product
router.post('/', requireAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: 'Could not create product.', error: err.message });
  }
});

// PUT /api/products/:id — edit product (price, stock, details)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: 'Could not update product.', error: err.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Could not delete product.', error: err.message });
  }
});

// GET /api/products/:slug — single product detail (public)
// Declared last so it never intercepts the admin routes above.
router.get('/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Could not load product.', error: err.message });
  }
});

module.exports = router;

