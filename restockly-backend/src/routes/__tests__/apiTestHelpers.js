// Shared setup for the product and supplier route tests.
// Why a helper file: both test files need "a shopkeeper with a shop and a
// working token". Writing it once keeps the two test files short and clear.
//
// This file has no ".test.js" in its name, so Jest does not run it on its own.

const mongoose = require('mongoose');
const User = require('../../models/User');
const Store = require('../../models/Store');
const Product = require('../../models/Product');
const Supplier = require('../../models/Supplier');
const Sale = require('../../models/Sale');
const StockReceipt = require('../../models/StockReceipt');
const { createTokenPair } = require('../../services/token.service');
const { mongoUri } = require('../../config/env');

// Atlas and the internet can be slow, so give each test more than the 5s default.
jest.setTimeout(30000);

// A counter so two test users can never share a phone number.
let phoneCounter = 0;

// Build a 10 digit test phone number that starts with 9, so it is a valid Indian
// mobile number and will never clash with a real shopkeeper's number.
function makeTestPhone() {
  phoneCounter = phoneCounter + 1;
  const middle = String(Date.now()).slice(-6);
  const suffix = String(phoneCounter).padStart(3, '0');
  return '9' + middle + suffix;
}

// Open one connection to the database the .env file points at.
async function connectTestDatabase() {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
}

// Close the connection so Jest can exit cleanly.
async function disconnectTestDatabase() {
  await mongoose.connection.close();
}

// Create a fresh shopkeeper AND their shop, then hand back a ready access token.
async function createUserWithStore(storeName) {
  const user = await User.create({ phone: makeTestPhone(), name: 'Test Owner', language: 'en' });
  const store = await Store.create({ name: storeName, ownerId: user._id });
  user.storeId = store._id;
  await user.save();

  return { user: user, store: store, token: createTokenPair(user).accessToken };
}

// Delete everything the tests created, so your real database stays tidy.
async function cleanUpStores(storeIds, userIds) {
  await Sale.deleteMany({ storeId: { $in: storeIds } });
  await StockReceipt.deleteMany({ storeId: { $in: storeIds } });
  await Product.deleteMany({ storeId: { $in: storeIds } });
  await Supplier.deleteMany({ storeId: { $in: storeIds } });
  await Store.deleteMany({ _id: { $in: storeIds } });
  await User.deleteMany({ _id: { $in: userIds } });
}

module.exports = {
  connectTestDatabase,
  disconnectTestDatabase,
  createUserWithStore,
  cleanUpStores
};
