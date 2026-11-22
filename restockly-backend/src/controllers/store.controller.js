// This file handles the shop itself, for example "Sharma Kirana Store".
// One shopkeeper has one shop. Products and suppliers can only be created after
// this step, because they all belong to a shop.

const Store = require('../models/Store');
const User = require('../models/User');
const { findMissingField } = require('../utils/validation');
const { createTokenPair } = require('../services/token.service');

// Build the small, safe object that goes to the mobile app.
function buildStoreReply(store) {
  return {
    id: String(store._id),
    name: store.name,
    city: store.city,
    ownerId: String(store.ownerId)
  };
}

// POST /api/stores
// Create the shop, attach it to the shopkeeper, and hand out fresh tokens.
async function createStore(req, res, next) {
  try {
    if (req.user.storeId) {
      return res.status(400).json({ success: false, message: 'You already have a shop set up.' });
    }

    const missingField = findMissingField(req.body, ['name']);
    if (missingField) {
      return res.status(400).json({ success: false, message: 'Please enter your shop name.' });
    }

    const store = await Store.create({
      name: String(req.body.name).trim(),
      city: String(req.body.city || '').trim(),
      ownerId: req.user.userId
    });

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'This account no longer exists.' });
    }
    user.storeId = store._id;
    await user.save();

    // The shop id lives inside the login token, so the phone must get new
    // tokens now, otherwise every product request would say "set up your shop".
    const tokens = createTokenPair(user);

    return res.status(201).json({
      success: true,
      message: 'Shop saved',
      store: buildStoreReply(store),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/stores/my
// Show the logged-in shopkeeper's own shop.
async function getMyStore(req, res, next) {
  try {
    const store = await Store.findById(req.user.storeId);
    if (!store) {
      return res.status(404).json({ success: false, message: 'Shop not found.' });
    }
    return res.status(200).json({ success: true, store: buildStoreReply(store) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createStore, getMyStore };
