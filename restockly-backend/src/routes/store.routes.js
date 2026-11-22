// This file lists every address that starts with /api/stores.

const express = require('express');
const { createStore, getMyStore } = require('../controllers/store.controller');
const { requireAuth, requireStore } = require('../middleware/auth');

const router = express.Router();

// Set up the shop. Needs a login, but NOT a shop (that is the whole point).
router.post('/', requireAuth, createStore);

// Read back the shop. Needs both a login and an existing shop.
router.get('/my', requireAuth, requireStore, getMyStore);

module.exports = router;
