// This file describes one delivery: the stock that arrived from a supplier.
// Why we copy the product NAME onto the receipt: a receipt is history. If the
// shopkeeper later renames a product, last week's delivery must still show the
// name it had on the day it arrived.

const mongoose = require('mongoose');

// One line of a delivery, for example "24 x Amul Butter 100g".
const stockReceiptItemSchema = new mongoose.Schema(
  {
    // Which product arrived, so we can still link back to it later.
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    // The product name at the moment of receiving, for example "Amul Butter 100g".
    name: {
      type: String,
      required: true,
      trim: true
    },
    // How many units arrived. Always more than zero (the route checks this).
    quantity: {
      type: Number,
      required: true,
      min: 0
    },
    // What the shopkeeper paid per unit, in rupees. Empty when they did not say.
    costPrice: {
      type: Number,
      default: null,
      min: 0
    }
  },
  // No separate _id for each line: the line only makes sense inside its receipt.
  { _id: false }
);

const stockReceiptSchema = new mongoose.Schema(
  {
    // Which shop this delivery belongs to. Every query filters on this.
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
      index: true
    },
    // Who delivered it. Empty when the shopkeeper did not say.
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null
    },
    // When the stock arrived. Defaults to "now" when the app does not send one.
    date: {
      type: Date,
      default: Date.now,
      index: true
    },
    // The lines of the delivery. At least one line is required by the route.
    items: {
      type: [stockReceiptItemSchema],
      default: []
    }
  },
  {
    // Adds createdAt and updatedAt automatically.
    timestamps: true
  }
);

// Speeds up the receipts list, which shows the newest deliveries of one shop first.
stockReceiptSchema.index({ storeId: 1, date: -1 });

module.exports = mongoose.model('StockReceipt', stockReceiptSchema);
