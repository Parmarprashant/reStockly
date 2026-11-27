// Small, boring checks written with plain if statements.
// Why not a schema library? Reading a simple if statement is faster to learn
// than library rules, and Gemini output gets the same treatment later: we only
// check that the fields we really need are present.

// Turn any phone number a shopkeeper types into 10 clean digits, or null when it
// is not a valid Indian mobile number. Understands "+91 98765-43210", "09876543210".
function normalizePhoneNumber(value) {
  const text = value === undefined || value === null ? '' : String(value);
  const digitsOnly = text.replace(/\D/g, '');

  // Drop the country code or a leading zero, keeping the last 10 digits.
  const lastTenDigits = digitsOnly.length > 10 ? digitsOnly.slice(-10) : digitsOnly;

  // Indian mobile numbers are 10 digits long and start with 6, 7, 8 or 9.
  if (!/^[6-9]\d{9}$/.test(lastTenDigits)) {
    return null;
  }
  return lastTenDigits;
}

// Check that every listed field has a value.
// Returns a message for the first missing field, or null when all are present.
function findMissingField(body, fieldNames) {
  const data = body || {};
  for (const fieldName of fieldNames) {
    const value = data[fieldName];
    if (value === undefined || value === null || value === '') {
      return 'Missing required field: ' + fieldName;
    }
  }
  return null;
}

// Is this value one of the allowed choices?
function isOneOf(value, allowedValues) {
  return allowedValues.includes(value);
}

// Turn a value into a number, or null when it is not a number at all.
function toNumberOrNull(value) {
  const number = Number(value);
  if (Number.isFinite(number)) {
    return number;
  }
  return null;
}

// Is this text shaped like a MongoDB id (24 hex characters)?
// Why: a broken link like /api/products/abc would otherwise crash the server.
// We use this to answer a calm 404 instead.
function isObjectIdText(value) {
  return /^[a-f\d]{24}$/i.test(String(value || ''));
}

module.exports = { normalizePhoneNumber, findMissingField, isOneOf, toNumberOrNull, isObjectIdText };

