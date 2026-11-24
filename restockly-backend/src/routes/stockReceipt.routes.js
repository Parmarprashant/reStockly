// This file lists every address that starts with /api/stock-receipts.
// Every route here needs a login AND an existing shop, so both checks run first
// for the whole router instead of being repeated on each line.

const express = require('express');
const { requireAuth, requireStore } = require('../middleware/auth');
const { createStockReceipt, listStockReceipts } = require('../controllers/stockReceipt.controller');

const router = express.Router();

// One guard for every receipt address: logged in and shop set up.
router.use(requireAuth, requireStore);

router.post('/', createStockReceipt);
router.get('/', listStockReceipts);

module.exports = router;
