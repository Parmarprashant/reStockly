// This file handles the logged-in shopkeeper's own details: name and language.
// Why separate from auth.controller: these routes need a valid token, while the
// login routes must work without one.

const User = require('../models/User');
const { isOneOf } = require('../utils/validation');
const { buildUserReply } = require('../utils/userReply');

// The languages ReStockly can speak. Must match the list in models/User.js.
const SUPPORTED_LANGUAGES = ['en', 'hi', 'gu'];

// GET /api/auth/me
// Tell the app who is logged in and which shop they belong to.
async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'This account no longer exists.' });
    }
    return res.status(200).json({ success: true, user: buildUserReply(user) });
  } catch (error) {
    return next(error);
  }
}

// PATCH /api/auth/me
// Save the shopkeeper's name and chosen language.
async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'This account no longer exists.' });
    }

    if (req.body.name !== undefined) {
      user.name = String(req.body.name).trim();
    }

    if (req.body.language !== undefined) {
      if (!isOneOf(req.body.language, SUPPORTED_LANGUAGES)) {
        return res.status(400).json({ success: false, message: 'Language must be en, hi or gu.' });
      }
      user.language = req.body.language;
    }

    await user.save();

    return res.status(200).json({ success: true, message: 'Saved', user: buildUserReply(user) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getMe, updateProfile };
