// The forecast service's front door.
// Why: the route in a later phase should call ONE function, not seven. This file
// loops over the shop's products and returns the grouped order list.
//
// Nothing here touches MongoDB. Products, suppliers and sales arrive as plain
// objects, which is what makes this testable without a database.

const { suggestForProduct } = require('./suggestForProduct');
const { groupSuggestions } = require('./groupSuggestions');

// Find a supplier by its id, accepting either "id" or MongoDB's "_id".
function readId(document) {
  if (!document) {
    return null;
  }
  return String(document.id || document._id);
}

// Suggest orders for every product of one shop.
// input: {
//   products,                 [{ id, name, unit, currentStock, costPrice,
//                                packSize, supplierId, createdAt }]
//   suppliers,                [{ id, name, leadTimeDays, minOrderValue }]
//   salesByProduct,           { productId: [{ date, qty }] }
//   stockoutDaysByProduct,    { productId: ['2026-11-20'] }
//   today,                    a Date, so tests are repeatable
//   settings                  optional overrides for the maths
// }
function suggestReorders(input) {
  const products = input.products || [];
  const suppliers = input.suppliers || [];
  const salesByProduct = input.salesByProduct || {};
  const stockoutDaysByProduct = input.stockoutDaysByProduct || {};

  const supplierById = {};
  for (const supplier of suppliers) {
    supplierById[readId(supplier)] = supplier;
  }

  const suggestions = products.map(function (product) {
    const productId = readId(product);

    return suggestForProduct({
      product: product,
      supplier: supplierById[String(product.supplierId)] || null,
      saleRecords: salesByProduct[productId] || [],
      stockoutDays: stockoutDaysByProduct[productId] || [],
      // A product that did not exist yet must not be judged on empty days.
      firstAvailableDate: product.firstAvailableDate || product.createdAt || null,
      today: input.today,
      settings: input.settings
    });
  });

  return groupSuggestions(suggestions);
}

module.exports = { suggestReorders, suggestForProduct, groupSuggestions, readId };
