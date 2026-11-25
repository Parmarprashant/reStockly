// Reading the real shop data the reorder route needs.
// Why its own file: the controller should only put things together. All the
// "ask the database" work lives here, so it is easy to see what we load and why.

const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Sale = require('../models/Sale');
const { buildDailyTotals, buildDayKeys } = require('./saleDaily.helpers');

// Every product the shop can still order. Removed (inactive) products are left out.
async function loadActiveProducts(storeId) {
  return Product.find({ storeId: storeId, isActive: true }).sort({ name: 1 });
}

// A lookup of this shop's suppliers, keyed by id, so we can find a product's
// supplier without asking the database once per product.
async function loadSuppliersById(storeId) {
  const suppliers = await Supplier.find({ storeId: storeId });
  const suppliersById = {};
  for (const supplier of suppliers) {
    suppliersById[String(supplier._id)] = supplier;
  }
  return suppliersById;
}

// The sales of the last `days` days, shaped as { productId: [{ date, qty }] }.
// We reuse the SAME daily-totals helper the /api/sales/daily-totals route uses,
// so days with no sales arrive here as 0 and the engine sees a regular rhythm.
async function loadSaleRecordsByProduct(storeId, days, today) {
  const dayKeys = buildDayKeys(days, today);
  const firstDayOfWindow = new Date(dayKeys[0]);

  const sales = await Sale.find({
    storeId: storeId,
    date: { $gte: firstDayOfWindow }
  }).sort({ date: 1 });

  const saleRecordsByProduct = {};
  for (const row of buildDailyTotals(sales, days, today)) {
    saleRecordsByProduct[row.productId] = row.dailyQuantities.map((day) => ({
      date: day.date,
      qty: day.quantity
    }));
  }
  return saleRecordsByProduct;
}

// The day of a product's very FIRST sale, as a Date. Days that sold nothing
// arrive here as 0, so we skip those; a quiet week must not make a product look
// newer than it is. Returns null if the product has never sold anything.
function findEarliestSaleDate(saleRecords) {
  let earliestDayKey = null;
  for (const record of saleRecords) {
    if (Number(record.qty) > 0) {
      const dayKey = String(record.date).slice(0, 10);
      if (earliestDayKey === null || dayKey < earliestDayKey) {
        earliestDayKey = dayKey;
      }
    }
  }
  return earliestDayKey === null ? null : new Date(earliestDayKey);
}

// The day a product "starts existing" for the forecast: whichever came first,
// the day it was added to the shop or the day of its first sale.
// This is what makes "daysOfData" a count of CALENDAR days of history (quiet
// days included), not a count of the days that happened to have a sale.
function findFirstAvailableDate(product, saleRecords) {
  const createdDate = product.createdAt ? new Date(product.createdAt) : null;
  const firstSaleDate = findEarliestSaleDate(saleRecords);

  if (createdDate === null) {
    return firstSaleDate;
  }
  if (firstSaleDate === null) {
    return createdDate;
  }
  return firstSaleDate < createdDate ? firstSaleDate : createdDate;
}

module.exports = {
  loadActiveProducts,
  loadSuppliersById,
  loadSaleRecordsByProduct,
  findEarliestSaleDate,
  findFirstAvailableDate
};
