// This file handles receiving stock: a delivery arrives and goes on the shelf.
// Every receipt belongs to ONE shop, so we always filter by req.user.storeId (the
// shop id inside the login token). That is what keeps two shops apart.

const StockReceipt = require('../models/StockReceipt');
const { findOwnProduct } = require('./product.helpers');
const { findOwnSupplier } = require('./supplier.helpers');
const { buildStockReceiptReply, readReceiptItems, increaseStock } = require('./stockReceipt.helpers');

// POST /api/stock-receipts - record one delivery, then add the items to the shelf.
async function createStockReceipt(req, res, next) {
  try {
    const { items, problem } = readReceiptItems(req.body);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }

    // The supplier is optional. When one was chosen it must belong to this shop.
    const supplierId = req.body.supplierId || null;
    if (supplierId !== null) {
      const supplier = await findOwnSupplier(supplierId, req.user.storeId);
      if (!supplier) {
        return res.status(400).json({ success: false, message: 'That supplier is not in your shop.' });
      }
    }

    // Check that every product belongs to this shop, and freeze its name onto the
    // receipt, the same way a sale freezes the product name it sold.
    const savedItems = [];
    for (const item of items) {
      const product = await findOwnProduct(item.productId, req.user.storeId);
      if (!product) {
        return res.status(400).json({
          success: false,
          message: 'One of the products is not in your shop. Please refresh the list and try again.'
        });
      }

      savedItems.push({
        productId: product._id,
        name: product.name,
        quantity: item.quantity,
        costPrice: item.costPrice
      });
    }

    const receipt = await StockReceipt.create({
      storeId: req.user.storeId,
      supplierId: supplierId,
      items: savedItems
    });

    // Now add the delivered stock to each product on the shelf.
    await increaseStock(req.user.storeId, savedItems);

    return res.status(201).json({
      success: true,
      message: 'Stock received',
      stockReceipt: buildStockReceiptReply(receipt)
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/stock-receipts - list this shop's deliveries, newest first, with paging.
async function listStockReceipts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const filter = { storeId: req.user.storeId };

    const total = await StockReceipt.countDocuments(filter);
    const receipts = await StockReceipt.find(filter)
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      stockReceipts: receipts.map(buildStockReceiptReply),
      page: page,
      limit: limit,
      total: total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createStockReceipt, listStockReceipts };
