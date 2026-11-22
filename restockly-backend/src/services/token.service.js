// Login tokens live here. ReStockly uses two kinds:
//   accessToken  - short life (15 minutes), sent with every request.
//   refreshToken - long life (30 days), used only to get a new accessToken.
// Why two: if an accessToken is stolen it stops working very soon, but the
// shopkeeper is not forced to log in again every 15 minutes.

const jwt = require('jsonwebtoken');
const {
  jwtAccessSecret,
  jwtRefreshSecret,
  accessTokenExpiry,
  refreshTokenExpiry
} = require('../config/env');

// Build the short-life token. It carries who the user is and their shop,
// so most routes do not need to look the user up in the database.
function createAccessToken(user) {
  return jwt.sign(
    {
      userId: String(user._id),
      storeId: user.storeId ? String(user.storeId) : null,
      type: 'access'
    },
    jwtAccessSecret,
    { expiresIn: accessTokenExpiry }
  );
}

// Build the long-life token. It carries only who the user is.
function createRefreshToken(user) {
  return jwt.sign(
    {
      userId: String(user._id),
      type: 'refresh'
    },
    jwtRefreshSecret,
    { expiresIn: refreshTokenExpiry }
  );
}

// Give the app both tokens at once, the way it expects them.
function createTokenPair(user) {
  return {
    accessToken: createAccessToken(user),
    refreshToken: createRefreshToken(user)
  };
}

// Check an access token. Throws an error when it is fake or expired.
function verifyAccessToken(token) {
  const payload = jwt.verify(token, jwtAccessSecret);
  if (payload.type !== 'access') {
    throw new Error('This is not an access token');
  }
  return payload;
}

// Check a refresh token. Throws an error when it is fake or expired.
function verifyRefreshToken(token) {
  const payload = jwt.verify(token, jwtRefreshSecret);
  if (payload.type !== 'refresh') {
    throw new Error('This is not a refresh token');
  }
  return payload;
}

module.exports = { createTokenPair, verifyAccessToken, verifyRefreshToken };
