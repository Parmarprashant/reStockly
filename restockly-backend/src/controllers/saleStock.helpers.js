// Taking sold items off the shelf.
// Why its own file: this is the one part of saving a sale that touches a SECOND
// collection (Product), and its rule - "stock must never go below zero" - deserves
// to be read on its own.

const Product = require('../models/Product');

// Reduce the stock of every product that was sold, and never let it go below 0.
// Why $inc: adding a negative number is the safe way to subtract.
// Why the clamp: if the shopkeeper forgot to update stock, we must not end up with
// "-3 packets", so we set that product to 0 and warn about it instead.
// Returns a list of friendly warnings, one for each product that ran out.
async function reduceStock(storeId, saleItems) {
  const warnings = [];

  // If the same product appears twice in one bill, add the quantities together so
  // we take it off the shelf only once.
  const quantityByProduct = new Map();
  for (const item of saleItems) {
    const key = String(item.productId);
    const entry = quantityByProduct.get(key) || { name: item.name, quantity: 0 };
    entry.quantity = entry.quantity + item.quantity;
    entry.name = item.name;
    quantityByProduct.set(key, entry);
  }

  for (const [productId, entry] of quantityByProduct) {
    const product = await Product.findOne({ _id: productId, storeId: storeId });
    if (!product) {
      continue;
    }

    if (product.currentStock - entry.quantity < 0) {
      await Product.updateOne({ _id: productId, storeId: storeId }, { $set: { currentStock: 0 } });
      warnings.push(entry.name + ': stock is now 0, because less was on the shelf than was sold.');
    } else {
      await Product.updateOne(
        { _id: productId, storeId: storeId },
        { $inc: { currentStock: -entry.quantity } }
      );
    }
  }

  return warnings;
}

module.exports = { reduceStock };
