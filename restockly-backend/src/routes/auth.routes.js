// This file lists every address that starts with /api/auth.
// Why: routes only say "which address calls which controller", nothing else.

const express = require('express');
const { signUp, signIn, refreshTokens } = require('../controllers/auth.controller');
const { getMe, updateProfile } = require('../controllers/profile.controller');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Anyone can create an account or sign in, before they have a token.
router.post('/signup', signUp);
router.post('/signin', signIn);

// Use a refresh token to get a new access token without signing in again.
router.post('/refresh', refreshTokens);

// These two need a valid access token.
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateProfile);

module.exports = router;
