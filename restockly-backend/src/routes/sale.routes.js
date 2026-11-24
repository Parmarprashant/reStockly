// This file lists every address that starts with /api/sales.
// Every route here needs a login AND an existing shop, so both checks run first
// for the whole router instead of being repeated on each line.

const express = require('express');
const { requireAuth, requireStore } = require('../middleware/auth');
const { createSale, listSales, getSale } = require('../controllers/sale.controller');
const { listDailyTotals } = require('../controllers/saleTotals.controller');

const router = express.Router();

// One guard for every sale address: logged in and shop set up.
router.use(requireAuth, requireStore);

router.post('/', createSale);
router.get('/', listSales);
// daily-totals must come BEFORE /:saleId, or Express would treat the words
// "daily-totals" as if they were a sale id.
router.get('/daily-totals', listDailyTotals);
router.get('/:saleId', getSale);

module.exports = router;
