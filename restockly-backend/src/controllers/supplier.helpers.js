// Small helpers that ONLY the supplier controller needs.
// Why a separate file: the controller then stays short and easy to read.

const Supplier = require('../models/Supplier');
const { toNumberOrNull, isOneOf, isObjectIdText } = require('../utils/validation');

// The only delivery days we accept, so "Monday" or "mon" cannot sneak in.
const DELIVERY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Turn a database supplier into the small, safe object the phone receives.
function buildSupplierReply(supplier) {
  return {
    id: String(supplier._id),
    name: supplier.name,
    phone: supplier.phone,
    leadTimeDays: supplier.leadTimeDays,
    minOrderValue: supplier.minOrderValue,
    deliveryDays: supplier.deliveryDays
  };
}

// Read the supplier fields out of the request body, one at a time.
// Returns { fields, problem } - "problem" is a friendly message, or null.
function readSupplierFields(body) {
  const data = body || {};
  const fields = {};

  if (data.name !== undefined) {
    const name = String(data.name).trim();
    if (name === '') {
      return { problem: 'Supplier name cannot be empty.' };
    }
    fields.name = name;
  }
  if (data.phone !== undefined) {
    fields.phone = String(data.phone).trim();
  }

  const numberFields = ['leadTimeDays', 'minOrderValue'];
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

  if (data.deliveryDays !== undefined) {
    if (!Array.isArray(data.deliveryDays)) {
      return { problem: 'deliveryDays must be a list, for example ["Mon","Thu"].' };
    }
    for (const day of data.deliveryDays) {
      if (!isOneOf(day, DELIVERY_DAYS)) {
        return { problem: day + ' is not a valid day. Use Mon, Tue, Wed, Thu, Fri, Sat or Sun.' };
      }
    }
    fields.deliveryDays = data.deliveryDays;
  }

  return { fields: fields, problem: null };
}

// Find one supplier that belongs to this shop, or null if there is none.
// Every read, edit and delete goes through here, which is what keeps shops apart.
async function findOwnSupplier(supplierId, storeId) {
  if (!isObjectIdText(supplierId)) {
    return null;
  }
  return Supplier.findOne({ _id: supplierId, storeId: storeId });
}

module.exports = { buildSupplierReply, readSupplierFields, findOwnSupplier, DELIVERY_DAYS };
