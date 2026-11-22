// This file describes one product on the shelf, for example "Tata Salt 1kg".
// Every product belongs to exactly one store, so shopkeepers never see each
// other's items.

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    // Which shop this product belongs to. Every query filters on this.
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
      index: true
    },
    // The name as the shopkeeper typed it, for example "Tata Salt".
    name: {
      type: String,
      required: true,
      trim: true
    },
    // A cleaned-up name used to spot duplicates, for example "tata salt 1kg".
    // Same product typed in different ways becomes one canonicalName.
    canonicalName: {
      type: String,
      default: '',
      trim: true,
      lowercase: true
    },
    // Which family of goods this item belongs to, for example "sweets" or
    // "beverages". The festival/season calendar uses this to raise or lower the
    // forecast (Phase 6d). Empty means only "all products" seasons apply.
    category: {
      type: String,
      default: '',
      trim: true,
      lowercase: true
    },
    // How the item is sold: piece, kg, gram, litre, ml, packet, dozen, box.
    unit: {
      type: String,
      default: 'piece',
      trim: true
    },
    // What the shopkeeper pays the supplier for one unit.
    costPrice: {
      type: Number,
      default: 0,
      min: 0
    },
    // What the customer pays for one unit.
    sellPrice: {
      type: Number,
      default: 0,
      min: 0
    },
    // How many units are on the shelf right now. ReStockly updates this after
    // every sale or delivery, and the forecast reads it to decide reorder points.
    currentStock: {
      type: Number,
      default: 0,
      min: 0
    },
    // Suppliers sell in packs, for example a box of 24 packets. ReStockly rounds
    // the suggested order up to a whole pack. 1 means "sold one by one".
    packSize: {
      type: Number,
      default: 1,
      min: 1
    },
    // Who usually supplies this item. Empty if the shopkeeper has not said yet.
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null
    },
    // Roughly how many days the item stays sellable. 0 means "no expiry".
    shelfLifeDays: {
      type: Number,
      default: 0,
      min: 0
    },
    // The printed barcode number on the pack, for example "8901058000748".
    // The phone camera fills this in, so the shopkeeper can find the item by
    // scanning it instead of typing. Empty means "no barcode saved yet".
    barcode: {
      type: String,
      default: '',
      trim: true
    },
    // Soft delete. We never remove a product, we hide it, so old sales records
    // still make sense.
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Speeds up the product list screen, which searches inside one store.
// The first index is for search, the second is for sorting the list by name.
productSchema.index({ storeId: 1, canonicalName: 1 });
productSchema.index({ storeId: 1, name: 1 });
// Speeds up "find the product with this barcode", which the camera scan uses.
productSchema.index({ storeId: 1, barcode: 1 });

module.exports = mongoose.model('Product', productSchema);

