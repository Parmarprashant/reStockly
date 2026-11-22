// This file describes one supplier, for example "Gupta Wholesale Market".
// ReStockly needs suppliers because a reorder is only useful if we know who to
// order from, how long they take, and their smallest order size.

const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    // Which shop this supplier belongs to.
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
      index: true
    },
    // The name the shopkeeper calls this supplier.
    name: {
      type: String,
      required: true,
      trim: true
    },
    // Supplier's phone number, used later to send the order on WhatsApp.
    phone: {
      type: String,
      default: '',
      trim: true
    },
    // How many days the supplier needs to deliver after you order.
    leadTimeDays: {
      type: Number,
      default: 1,
      min: 0
    },
    // The smallest order the supplier accepts, in rupees. 0 means no minimum.
    minOrderValue: {
      type: Number,
      default: 0,
      min: 0
    },
    // Which days the supplier delivers, written as 'Mon', 'Tue', 'Wed',
    // 'Thu', 'Fri', 'Sat', 'Sun'. An empty list means "any day".
    deliveryDays: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

// Speeds up the supplier list screen, which searches inside one store.
supplierSchema.index({ storeId: 1, name: 1 });

module.exports = mongoose.model('Supplier', supplierSchema);
