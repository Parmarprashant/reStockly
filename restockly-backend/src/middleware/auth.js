// This file protects routes that need a logged-in shopkeeper.
// Why: product and supplier routes must belong to exactly one shop, so we check
// the token first and remember who is asking in req.user.

const { verifyAccessToken } = require('../services/token.service');

// Stop the request unless the phone sent a valid "Authorization: Bearer <token>".
// On success we attach { userId, storeId } to req.user for the route to use.
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  try {
    const payload = verifyAccessToken(token);
    req.user = { userId: payload.userId, storeId: payload.storeId };
    return next();
  } catch (error) {
    // Fake, edited or expired token. The app should log the user in again.
    return res.status(401).json({ success: false, message: 'Your login has expired. Please log in again.' });
  }
}

// Stop the request when the logged-in shopkeeper has not set up a shop yet.
// Why separate: the shop setup screen itself must work BEFORE a shop exists.
function requireStore(req, res, next) {
  if (!req.user || !req.user.storeId) {
    return res.status(400).json({ success: false, message: 'Please set up your shop first.' });
  }
  return next();
}

module.exports = { requireAuth, requireStore };

