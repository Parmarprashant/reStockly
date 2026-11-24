// Small helpers that ONLY the product controller needs.
// Why a separate file: it keeps the controller short, so the five route actions
// are easy to read one after another.

const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const { toNumberOrNull, isObjectIdText } = require('../utils/validation');

// Turn a database product into the small, safe object the phone receives.
function buildProductReply(product) {
  return {
    id: String(product._id),
    name: product.name,
    canonicalName: product.canonicalName,
    category: product.category,
    unit: product.unit,
    costPrice: product.costPrice,
    sellPrice: product.sellPrice,
    currentStock: product.currentStock,
    packSize: product.packSize,
    supplierId: product.supplierId ? String(product.supplierId) : null,
    shelfLifeDays: product.shelfLifeDays,
    // Guard: older products were saved before barcodes existed, so send "" then.
    barcode: product.barcode || ''
  };
}

// Read the product fields out of the request body, one at a time, so a missing
// or silly value never reaches the database.
// Returns { fields, problem } - "problem" is a friendly message, or null.
function readProductFields(body) {
  const data = body || {};
  const fields = {};
  const numberFields = ['costPrice', 'sellPrice', 'currentStock', 'packSize', 'shelfLifeDays'];

  if (data.name !== undefined) {
    const name = String(data.name).trim();
    if (name === '') {
      return { problem: 'Product name cannot be empty.' };
    }
    fields.name = name;
    // The cleaned-up name is what duplicate spotting and AI matching use later.
    fields.canonicalName = name.toLowerCase();
  }

  if (data.category !== undefined) {
    fields.category = String(data.category).trim();
  }
  if (data.unit !== undefined) {
    fields.unit = String(data.unit).trim();
  }
  if (data.barcode !== undefined) {
    // The camera or the shopkeeper may add spaces around the number.
    fields.barcode = String(data.barcode).trim();
  }
  if (data.supplierId !== undefined) {
    fields.supplierId = data.supplierId || null;
  }

  for (const fieldName of numberFields) {
    if (data[fieldName] === undefined) {
      continue;
    }
    const number = toNumberOrNull(data[fieldName]);
    if (number === null || number < 0) {
      return { problem: 'Please enter a valid number for ' + fieldName + '.' };
    }
    fields[fieldName] = number;
  }

  if (fields.packSize !== undefined && fields.packSize < 1) {
    return { problem: 'Pack size must be 1 or more.' };
  }

  return { fields: fields, problem: null };
}

// Make sure a chosen supplier really belongs to THIS shop, so one shop cannot
// point its product at another shop's supplier.
async function supplierIsInStore(supplierId, storeId) {
  if (!supplierId) {
    return true;
  }
  if (!isObjectIdText(supplierId)) {
    return false;
  }
  const supplier = await Supplier.findOne({ _id: supplierId, storeId: storeId });
  return supplier !== null;
}

// Find one product that belongs to this shop, or null if there is none.
// Every read, edit and delete goes through here, which is what keeps shops apart.
async function findOwnProduct(productId, storeId) {
  if (!isObjectIdText(productId)) {
    return null;
  }
  return Product.findOne({ _id: productId, storeId: storeId, isActive: true });
}

module.exports = { buildProductReply, readProductFields, supplierIsInStore, findOwnProduct };

