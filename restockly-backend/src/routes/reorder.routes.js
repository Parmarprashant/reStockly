// This file lists every address that starts with /api/reorder.
// The route needs a login AND an existing shop, so both checks run first.

const express = require('express');
const { requireAuth, requireStore } = require('../middleware/auth');
const { listReorderSuggestions } = require('../controllers/reorder.controller');

const router = express.Router();

// One guard for every reorder address: logged in and shop set up.
router.use(requireAuth, requireStore);

// GET /api/reorder/suggestions?includeOk=true&supplierId=<id>
router.get('/suggestions', listReorderSuggestions);

module.exports = router;
