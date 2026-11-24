// Small helpers that ONLY the stock receipt controller needs.
// Why a separate file: it keeps the controller short, so each route action is
// easy to read one after another.

const Product = require('../models/Product');
const { toNumberOrNull, isObjectIdText } = require('../utils/validation');

// Turn a database receipt into the small, safe object the phone receives.
function buildStockReceiptReply(receipt) {
  return {
    id: String(receipt._id),
    supplierId: receipt.supplierId ? String(receipt.supplierId) : null,
    date: receipt.date,
    createdAt: receipt.createdAt,
    items: receipt.items.map((item) => ({
      productId: String(item.productId),
      name: item.name,
      quantity: item.quantity,
      costPrice: item.costPrice
    }))
  };
}

// Read the "items" list out of the request body, one item at a time, so a silly
// value never reaches the database.
// Returns { items, problem } - "problem" is a friendly message, or null.
// costPrice is left as null when the app did not send one.
function readReceiptItems(body) {
  const data = body || {};

  if (!Array.isArray(data.items) || data.items.length === 0) {
    return { problem: 'Please add at least one item to the delivery.' };
  }

  const items = [];
  for (const rawItem of data.items) {
    const item = rawItem || {};

    if (!isObjectIdText(item.productId)) {
      return { problem: 'Every item needs a valid productId.' };
    }

    const quantity = toNumberOrNull(item.quantity);
    if (quantity === null || quantity <= 0) {
      return { problem: 'Every item needs a quantity greater than 0.' };
    }

    let costPrice = null;
    if (item.costPrice !== undefined && item.costPrice !== null && item.costPrice !== '') {
      costPrice = toNumberOrNull(item.costPrice);
      if (costPrice === null || costPrice < 0) {
        return { problem: 'costPrice must be 0 or more.' };
      }
    }

    items.push({ productId: item.productId, quantity: quantity, costPrice: costPrice });
  }

  // If the same product is listed twice, we MERGE the two lines into one:
  // we add the quantities together and keep the last cost price that was sent.
  // Reason: the shopkeeper means "this much of this product arrived". Two lines
  // for one product would otherwise make the receipt harder to read.
  const mergedByProduct = {};
  const mergedOrder = [];
  for (const item of items) {
    const key = String(item.productId).toLowerCase();
    if (mergedByProduct[key]) {
      mergedByProduct[key].quantity = mergedByProduct[key].quantity + item.quantity;
      if (item.costPrice !== null) {
        mergedByProduct[key].costPrice = item.costPrice;
      }
    } else {
      mergedByProduct[key] = { productId: item.productId, quantity: item.quantity, costPrice: item.costPrice };
      mergedOrder.push(key);
    }
  }

  return { items: mergedOrder.map((key) => mergedByProduct[key]), problem: null };
}

// Add the delivered stock to each product on the shelf, and update the cost price
// when the shopkeeper told us one.
// Why $inc: adding a number is the safe way to raise a counter, and it never
// overwrites a change made at the same moment.
async function increaseStock(storeId, receiptItems) {
  for (const item of receiptItems) {
    const update = { $inc: { currentStock: item.quantity } };
    if (item.costPrice !== null) {
      update.$set = { costPrice: item.costPrice };
    }
    await Product.updateOne({ _id: item.productId, storeId: storeId }, update);
  }
}

module.exports = { buildStockReceiptReply, readReceiptItems, increaseStock };
