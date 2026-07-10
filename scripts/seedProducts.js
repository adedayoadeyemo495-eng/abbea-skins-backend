// Run once after deployment to populate the catalog with the real products
// (names and categories taken directly from the client's bottle labels):
//   node scripts/seedProducts.js
//
// IMPORTANT — before running this:
//   1. Prices below are PLACEHOLDERS. Replace priceZAR/priceNGN with real numbers.
//   2. Stock counts below are PLACEHOLDERS.
//   3. Scent notes / full descriptions are drafted from the label copy only —
//      confirm the real ingredient/scent story with the client and update.
//   4. Sizes marked null are not stated on the label — confirm actual ml/g.
//   5. Image paths point to /images/products/... which are already included
//      in the frontend folder — these will work as-is once the frontend is
//      deployed to TrueHost. No Cloudinary upload needed for these five.

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

const PRODUCTS = [
  {
    name: 'Luminous Oil',
    slug: 'luminous-oil',
    category: 'body-oil',
    description:
      'A luminous, lightweight body oil formulated to nourish and brighten skin. Targeted for use on dark underarms and dark thighs, leaving skin visibly cared for with every drop.',
    scentNotes: '', // TBD — confirm with client
    sizeMl: null, // TBD — not stated on label, confirm actual size
    images: ['/images/products/luminous-oil-2.jpg', '/images/products/luminous-oil-1.jpg'],
    priceZAR: 380, // PLACEHOLDER
    priceNGN: 17500, // PLACEHOLDER
    sku: 'ABB-OIL-001',
    stock: 20, // PLACEHOLDER
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Eternal Glow',
    slug: 'eternal-glow',
    category: 'body-oil',
    description:
      'A fast-absorbing glow oil crafted to nourish your skin, leaving it soft and radiant. Comes in a travel-friendly 100ml bottle.',
    scentNotes: '', // TBD — confirm with client
    sizeMl: 100,
    images: ['/images/products/eternal-glow.jpg'],
    priceZAR: 380, // PLACEHOLDER
    priceNGN: 17500, // PLACEHOLDER
    sku: 'ABB-OIL-002',
    stock: 20, // PLACEHOLDER
    isActive: true,
  },
  {
    name: 'Bébé Glow',
    slug: 'bebe-glow',
    category: 'body-butter',
    description:
      'A rich, whipped body butter crafted to nourish your skin. Premium body care in a generous 250ml jar.',
    scentNotes: '', // TBD — confirm with client
    sizeMl: 250,
    images: ['/images/products/bebe-glow.jpg'],
    priceZAR: 450, // PLACEHOLDER
    priceNGN: 21000, // PLACEHOLDER
    sku: 'ABB-BUT-001',
    stock: 20, // PLACEHOLDER
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Essence',
    slug: 'essence',
    category: 'body-butter',
    description:
      'A whipped body butter crafted to nourish your skin, delivering deep hydration in every application.',
    scentNotes: '', // TBD — confirm with client
    sizeMl: null, // TBD — not stated on label, confirm actual size
    images: ['/images/products/essence.jpg'],
    priceZAR: 450, // PLACEHOLDER
    priceNGN: 21000, // PLACEHOLDER
    sku: 'ABB-BUT-002',
    stock: 20, // PLACEHOLDER
    isActive: true,
  },
  {
    name: 'Timeless Beauty',
    slug: 'timeless-beauty',
    category: 'body-butter',
    description:
      'A luxurious whipped body butter crafted to nourish your skin, presented in a timeless glass jar with a bamboo lid.',
    scentNotes: '', // TBD — confirm with client
    sizeMl: null, // TBD — not stated on label, confirm actual size
    images: ['/images/products/timeless-beauty.jpg'],
    priceZAR: 450, // PLACEHOLDER
    priceNGN: 21000, // PLACEHOLDER
    sku: 'ABB-BUT-003',
    stock: 20, // PLACEHOLDER
    isActive: true,
  },
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB. Seeding products...');

  for (const p of PRODUCTS) {
    const existing = await Product.findOne({ slug: p.slug });
    if (existing) {
      console.log(`Skipping "${p.name}" — already exists.`);
      continue;
    }
    await Product.create(p);
    console.log(`Created "${p.name}"`);
  }

  console.log('Done. Remember: prices, stock, sizes, and scent notes above are placeholders — edit them in the admin dashboard once you have the real numbers from the client.');
  process.exit(0);
}

run().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
