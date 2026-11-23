// This file handles phone + password login.
// Flow: sign up once with a name, phone and password. After that, sign in with
// the phone and password to get two tokens.

const User = require('../models/User');
const { normalizePhoneNumber, findMissingField } = require('../utils/validation');
const { hashPassword, doesPasswordMatch } = require('../services/password.service');
const { createTokenPair, verifyRefreshToken } = require('../services/token.service');
const { buildUserReply } = require('../utils/userReply');

// A password short enough to guess is not a password, so we refuse it.
const MIN_PASSWORD_LENGTH = 6;

// Turn whatever phone was sent into 10 clean digits.
// Returns the number plus a problem message, so both routes answer the same way.
function readPhone(text) {
  const phone = normalizePhoneNumber(text);
  if (!phone) {
    return { phone: '', problem: 'Please enter a valid 10 digit mobile number.' };
  }
  return { phone: phone, problem: '' };
}

// POST /api/auth/signup - create a new shopkeeper account.
async function signUp(req, res, next) {
  try {
    const missingField = findMissingField(req.body, ['name', 'phone', 'password']);
    if (missingField) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in your name, mobile number and password.'
      });
    }

    const phoneResult = readPhone(req.body.phone);
    if (phoneResult.problem) {
      return res.status(400).json({ success: false, message: phoneResult.problem });
    }

    const password = String(req.body.password);
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: 'Your password must be at least ' + MIN_PASSWORD_LENGTH + ' characters.'
      });
    }

    // The phone number is the login name, so it can only be used once.
    const existingUser = await User.findOne({ phone: phoneResult.phone });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'This number already has an account. Please sign in instead.'
      });
    }

    const user = await User.create({
      phone: phoneResult.phone,
      name: String(req.body.name).trim(),
      passwordHash: hashPassword(password)
    });

    const tokens = createTokenPair(user);

    return res.status(201).json({
      success: true,
      message: 'Account created',
      user: buildUserReply(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/auth/signin - check the phone and password, then send both tokens.
async function signIn(req, res, next) {
  try {
    const missingField = findMissingField(req.body, ['phone', 'password']);
    if (missingField) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your mobile number and password.'
      });
    }

    const phoneResult = readPhone(req.body.phone);
    if (phoneResult.problem) {
      return res.status(400).json({ success: false, message: phoneResult.problem });
    }

    // passwordHash is hidden by default, so we ask for it here.
    const user = await User.findOne({ phone: phoneResult.phone }).select('+passwordHash');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found for this number. Please sign up first.'
      });
    }

    // An account made before passwords existed (for example seeded demo data)
    // has no password yet. The first sign in claims it by saving what was typed.
    if (!user.passwordHash) {
      user.passwordHash = hashPassword(String(req.body.password));
      await user.save();
    } else if (!doesPasswordMatch(req.body.password, user.passwordHash)) {
      return res.status(401).json({ success: false, message: 'That password is not correct.' });
    }

    const tokens = createTokenPair(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: buildUserReply(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/auth/refresh
// Swap a still-valid refresh token for a fresh pair of tokens.
async function refreshTokens(req, res, next) {
  try {
    const missingField = findMissingField(req.body, ['refreshToken']);
    if (missingField) {
      return res.status(400).json({ success: false, message: missingField });
    }

    let payload;
    try {
      payload = verifyRefreshToken(req.body.refreshToken);
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Your session has ended. Please log in again.' });
    }

    const user = await User.findById(payload.userId);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Your session has ended. Please log in again.' });
    }

    // Tokens are built from the user in the database, so a shop added after
    // login is included in the new tokens automatically.
    const tokens = createTokenPair(user);

    return res.status(200).json({
      success: true,
      message: 'Session refreshed',
      user: buildUserReply(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { signUp, signIn, refreshTokens };

