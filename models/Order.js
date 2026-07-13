const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true }, // price at time of purchase, in order currency
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },

    // Present if the shopper was logged in at checkout; null for guest checkout.
    customerAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },

    customer: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
    },

    deliveryAddress: {
      country: { type: String, required: true, enum: ['South Africa', 'Nigeria'] },
      addressLine: { type: String, required: true },
      city: { type: String, required: true },
      stateOrProvince: { type: String, required: true },
    },

    currency: { type: String, required: true, enum: ['ZAR', 'NGN'] },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    total: { type: Number, required: true },

    paymentProvider: { type: String, enum: ['paystack', 'bank_transfer'], default: 'paystack' },
    paymentReferenceNote: { type: String, default: '' }, // customer's note when they submit proof of a bank transfer
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    txRef: { type: String }, // reference we generate, sent to Paystack
    paymentTransactionId: { type: String }, // returned by Paystack after payment

    fulfillmentStatus: {
      type: String,
      enum: ['processing', 'shipped', 'delivered', 'cancelled'],
      default: 'processing',
    },

    ownerNotified: { type: Boolean, default: false }, // WhatsApp alert sent to the owner
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
