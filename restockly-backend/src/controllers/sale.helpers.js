// Small helpers that ONLY the sale controller needs.
// Why a separate file: it keeps the controller short, so each route action is
// easy to read one after another.

const Sale = require('../models/Sale');
const { toNumberOrNull, isObjectIdText } = require('../utils/validation');

// Round money to 2 decimals, so "3 x 9.33" does not become 27.990000000000002.
function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

// Turn a database sale into the small, safe object the phone receives.
function buildSaleReply(sale) {
  return {
    id: String(sale._id),
    date: sale.date,
    source: sale.source,
    totalAmount: sale.totalAmount,
    createdAt: sale.createdAt,
    items: sale.items.map((item) => ({
      productId: String(item.productId),
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: roundMoney(item.quantity * item.unitPrice)
    }))
  };
}

// Read the "items" list out of the request body, one item at a time, so a silly
// value never reaches the database.
// Returns { items, problem } - "problem" is a friendly message, or null.
// unitPrice is left as null when the app did not send one; the controller then
// fills it in from the product's sellPrice.
function readSaleItems(body) {
  const data = body || {};

  if (!Array.isArray(data.items) || data.items.length === 0) {
    return { problem: 'Please add at least one item to the sale.' };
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

    let unitPrice = null;
    if (item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== '') {
      unitPrice = toNumberOrNull(item.unitPrice);
      if (unitPrice === null || unitPrice < 0) {
        return { problem: 'unitPrice must be 0 or more.' };
      }
    }

    items.push({ productId: item.productId, quantity: quantity, unitPrice: unitPrice });
  }

  return { items: items, problem: null };
}

// Read the optional "date" from the request body. When it is missing we use now.
// Returns { date, problem }.
function readSaleDate(body) {
  const data = body || {};

  if (data.date === undefined || data.date === null || data.date === '') {
    return { date: new Date(), problem: null };
  }

  const date = new Date(data.date);
  if (Number.isNaN(date.getTime())) {
    return { date: null, problem: 'The date is not valid. Please use YYYY-MM-DD.' };
  }
  return { date: date, problem: null };
}

// Read ?from=YYYY-MM-DD and ?to=YYYY-MM-DD into a date range for the database.
// "to" becomes the very end of that day, so a sale made at 6pm is included.
// Returns { range, problem } - range is null when no dates were given.
function readDateRange(from, to) {
  const range = {};

  if (from !== undefined && String(from).trim() !== '') {
    const fromDate = new Date(String(from));
    if (Number.isNaN(fromDate.getTime())) {
      return { range: null, problem: 'from must be a date like 2026-11-01.' };
    }
    range.$gte = fromDate;
  }

  if (to !== undefined && String(to).trim() !== '') {
    const toDate = new Date(String(to));
    if (Number.isNaN(toDate.getTime())) {
      return { range: null, problem: 'to must be a date like 2026-11-30.' };
    }
    toDate.setUTCHours(23, 59, 59, 999);
    range.$lte = toDate;
  }

  if (range.$gte === undefined && range.$lte === undefined) {
    return { range: null, problem: null };
  }
  return { range: range, problem: null };
}

// Find one sale that belongs to this shop, or null if there is none.
// Every read goes through here, which is what keeps shops apart.
async function findOwnSale(saleId, storeId) {
  if (!isObjectIdText(saleId)) {
    return null;
  }
  return Sale.findOne({ _id: saleId, storeId: storeId });
}

module.exports = { buildSaleReply, readSaleItems, readSaleDate, readDateRange, findOwnSale, roundMoney };
