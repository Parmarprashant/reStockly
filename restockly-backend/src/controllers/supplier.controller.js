// This file handles every request for suppliers: add, list, read, edit, remove.
// Every supplier belongs to ONE shop, so we always filter by req.user.storeId
// (the shop id inside the login token). This is what keeps shops apart.

const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const {
  buildSupplierReply,
  readSupplierFields,
  findOwnSupplier
} = require('./supplier.helpers');

// POST /api/suppliers - add one supplier to the shop.
async function createSupplier(req, res, next) {
  try {
    const { fields, problem } = readSupplierFields(req.body);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }
    if (!fields.name) {
      return res.status(400).json({ success: false, message: 'Please enter the supplier name.' });
    }

    const supplier = await Supplier.create(Object.assign({ storeId: req.user.storeId }, fields));
    return res.status(201).json({ success: true, message: 'Supplier saved', supplier: buildSupplierReply(supplier) });
  } catch (error) {
    return next(error);
  }
}

// GET /api/suppliers - list this shop's suppliers, with ?search= and paging.
async function listSuppliers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = String(req.query.search || '').trim();

    const filter = { storeId: req.user.storeId };
    if (search !== '') {
      // Escape special characters so a shopkeeper typing "(" cannot break search.
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: safeSearch, $options: 'i' };
    }

    const total = await Supplier.countDocuments(filter);
    const suppliers = await Supplier.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      suppliers: suppliers.map(buildSupplierReply),
      page: page,
      limit: limit,
      total: total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/suppliers/:supplierId - read one supplier from this shop.
async function getSupplier(req, res, next) {
  try {
    const supplier = await findOwnSupplier(req.params.supplierId, req.user.storeId);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }
    return res.status(200).json({ success: true, supplier: buildSupplierReply(supplier) });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/suppliers/:supplierId - change the fields the shopkeeper edited.
async function updateSupplier(req, res, next) {
  try {
    const { fields, problem } = readSupplierFields(req.body);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }

    const supplier = await findOwnSupplier(req.params.supplierId, req.user.storeId);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }

    Object.assign(supplier, fields);
    await supplier.save();
    return res.status(200).json({ success: true, message: 'Supplier updated', supplier: buildSupplierReply(supplier) });
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/suppliers/:supplierId - remove the supplier from this shop.
// Why check products first: a product pointing at a supplier that no longer
// exists would break the reorder list, so we ask the shopkeeper to move those
// products to another supplier (or remove them) before deleting this one.
async function deleteSupplier(req, res, next) {
  try {
    const supplier = await findOwnSupplier(req.params.supplierId, req.user.storeId);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }

    const productCount = await Product.countDocuments({
      storeId: req.user.storeId,
      supplierId: supplier._id,
      isActive: true
    });
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'This supplier still has products. Move or remove them first.'
      });
    }

    await supplier.deleteOne();
    return res.status(200).json({ success: true, message: 'Supplier removed' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createSupplier, listSuppliers, getSupplier, updateSupplier, deleteSupplier };
