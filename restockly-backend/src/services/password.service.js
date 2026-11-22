// Everything about shopkeeper passwords lives here.
// Why scrypt: it is built into Node, so we install nothing new, and it is
// deliberately slow to compute, which makes guessing a password expensive.
// We never store the password itself, only a salted fingerprint of it.

const crypto = require('crypto');

// How random bytes go into the salt, and how long the fingerprint is.
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

// Turn a password into the safe string we save in the database.
// The result looks like "scrypt:<salt>:<fingerprint>", never the password.
function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const fingerprint = crypto.scryptSync(String(password), salt, KEY_LENGTH).toString('hex');
  return 'scrypt:' + salt + ':' + fingerprint;
}

// Does the password the shopkeeper typed match the saved fingerprint?
// We reuse the SAME salt, then compare the two fingerprints in constant time,
// so the check takes the same time whether the password is right or wrong.
function doesPasswordMatch(password, storedValue) {
  if (!password || !storedValue) {
    return false;
  }

  const parts = String(storedValue).split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const salt = parts[1];
  const savedFingerprint = Buffer.from(parts[2], 'hex');
  const typedFingerprint = crypto.scryptSync(String(password), salt, KEY_LENGTH);

  // timingSafeEqual refuses buffers of different sizes, so check first.
  if (typedFingerprint.length !== savedFingerprint.length) {
    return false;
  }
  return crypto.timingSafeEqual(typedFingerprint, savedFingerprint);
}

module.exports = { hashPassword, doesPasswordMatch };
