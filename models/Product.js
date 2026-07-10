const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['body-butter', 'body-oil'],
    },
    description: { type: String, required: true },
    shortDescription: { type: String, default: '' },
    scentNotes: { type: String, default: '' }, // e.g. "Vanilla, Sandalwood, Amber"
    sizeMl: { type: Number, default: null }, // e.g. 200 (ml/g)

    images: [{ type: String }], // Cloudinary URLs

    // Admin-editable pricing — one product, two currencies
    priceZAR: { type: Number, required: true, min: 0 },
    priceNGN: { type: Number, required: true, min: 0 },

    // Inventory
    sku: { type: String, required: true, unique: true },
    stock: { type: Number, required: true, min: 0, default: 0 },

    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
