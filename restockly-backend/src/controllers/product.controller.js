// This file handles every request for products: add, list, read, edit, remove.
// Every product belongs to ONE shop. We always filter by req.user.storeId (the
// shop id inside the login token), so a shopkeeper can never see or change
// another shop's items.

const Product = require('../models/Product');
const {
  buildProductReply,
  readProductFields,
  supplierIsInStore,
  findOwnProduct
} = require('./product.helpers');

// POST /api/products - add one product to the shop.
async function createProduct(req, res, next) {
  try {
    const { fields, problem } = readProductFields(req.body);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }
    if (!fields.name) {
      return res.status(400).json({ success: false, message: 'Please enter the product name.' });
    }
    if (!(await supplierIsInStore(fields.supplierId, req.user.storeId))) {
      return res.status(400).json({ success: false, message: 'That supplier does not belong to your shop.' });
    }

    const product = await Product.create(Object.assign({ storeId: req.user.storeId }, fields));
    return res.status(201).json({ success: true, message: 'Product saved', product: buildProductReply(product) });
  } catch (error) {
    return next(error);
  }
}

// GET /api/products - list this shop's products, with ?search= and paging.
async function listProducts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = String(req.query.search || '').trim();

    const filter = { storeId: req.user.storeId, isActive: true };
    if (search !== '') {
      // Escape special characters so a shopkeeper typing "(" cannot break search.
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match the name OR the barcode, so scanning a code finds the product.
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { barcode: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      products: products.map(buildProductReply),
      page: page,
      limit: limit,
      total: total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/products/:productId - read one product from this shop.
async function getProduct(req, res, next) {
  try {
    const product = await findOwnProduct(req.params.productId, req.user.storeId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({ success: true, product: buildProductReply(product) });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/products/:productId - change the fields the shopkeeper edited.
async function updateProduct(req, res, next) {
  try {
    const { fields, problem } = readProductFields(req.body);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }
    if (!(await supplierIsInStore(fields.supplierId, req.user.storeId))) {
      return res.status(400).json({ success: false, message: 'That supplier does not belong to your shop.' });
    }

    const product = await findOwnProduct(req.params.productId, req.user.storeId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    Object.assign(product, fields);
    await product.save();
    return res.status(200).json({ success: true, message: 'Product updated', product: buildProductReply(product) });
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/products/:productId - hide the product (a "soft delete").
// Why hide instead of erase: old sales records must keep making sense.
async function deleteProduct(req, res, next) {
  try {
    const product = await findOwnProduct(req.params.productId, req.user.storeId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    product.isActive = false;
    await product.save();
    return res.status(200).json({ success: true, message: 'Product removed' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createProduct, listProducts, getProduct, updateProduct, deleteProduct };
