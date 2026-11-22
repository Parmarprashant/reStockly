// This file describes one sale: what left the shop, and when.
// Why we copy the product NAME and PRICE onto the sale: a sale is history. If the
// shopkeeper later renames a product or changes its price, yesterday's bill must
// still show the old name and the price the customer really paid.

const mongoose = require('mongoose');

// One line of a bill, for example "3 x Amul Butter 100g at 56 each".
const saleItemSchema = new mongoose.Schema(
  {
    // Which product was sold, so we can still link back to it later.
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    // The product name at the moment of selling, for example "Amul Butter 100g".
    name: {
      type: String,
      required: true,
      trim: true
    },
    // How many units were sold. Always more than zero (the route checks this).
    quantity: {
      type: Number,
      required: true,
      min: 0
    },
    // What one unit sold for, in rupees, at that moment.
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    }
  },
  // No separate _id for each line: the line only makes sense inside its sale.
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    // Which shop this sale belongs to. Every query filters on this.
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
      index: true
    },
    // When the sale happened. Defaults to "now" when the app does not send one.
    date: {
      type: Date,
      default: Date.now,
      index: true
    },
    // The lines of the bill. At least one line is required by the route.
    items: {
      type: [saleItemSchema],
      default: []
    },
    // The bill total in rupees, worked out by the server, never trusted from the app.
    totalAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    // How this sale was recorded: typed by hand, read from a bill photo, or spoken.
    source: {
      type: String,
      enum: ['manual', 'photo', 'voice'],
      default: 'manual'
    }
  },
  {
    // Adds createdAt and updatedAt automatically.
    timestamps: true
  }
);

// Speeds up the sales list screen, which shows the newest sales of one shop first.
saleSchema.index({ storeId: 1, date: -1 });

module.exports = mongoose.model('Sale', saleSchema);
