// This file lists the addresses that start with /health.
// Why: routes should only say "which address calls which controller function".
// All the real work stays in the controller file.

const express = require('express');
const { getHealth } = require('../controllers/health.controller');

const router = express.Router();

// GET /health -> check that the ReStockly backend is alive.
router.get('/health', getHealth);

module.exports = router;
