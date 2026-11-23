// This file lists every address that starts with /api/suppliers.
// Every route here needs a login AND an existing shop, so both checks run first
// for the whole router instead of being repeated on each line.

const express = require('express');
const { requireAuth, requireStore } = require('../middleware/auth');
const {
  createSupplier,
  listSuppliers,
  getSupplier,
  updateSupplier,
  deleteSupplier
} = require('../controllers/supplier.controller');

const router = express.Router();

// One guard for every supplier address: logged in and shop set up.
router.use(requireAuth, requireStore);

router.post('/', createSupplier);
router.get('/', listSuppliers);
router.get('/:supplierId', getSupplier);
router.put('/:supplierId', updateSupplier);
router.delete('/:supplierId', deleteSupplier);

module.exports = router;
