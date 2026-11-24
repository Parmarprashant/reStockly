// This file lists every address that starts with /api/products.
// Every route here needs a login AND an existing shop, so both checks run first
// for the whole router instead of being repeated on each line.

const express = require('express');
const { requireAuth, requireStore } = require('../middleware/auth');
const {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/product.controller');

const router = express.Router();

// One guard for every product address: logged in and shop set up.
router.use(requireAuth, requireStore);

router.post('/', createProduct);
router.get('/', listProducts);
router.get('/:productId', getProduct);
router.put('/:productId', updateProduct);
router.delete('/:productId', deleteProduct);

module.exports = router;

