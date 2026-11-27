// This file handles recording and reading sales.
// Every sale belongs to ONE shop, so we always filter by req.user.storeId (the
// shop id inside the login token). That is what keeps two shops apart.

const Sale = require('../models/Sale');
const { findOwnProduct } = require('./product.helpers');
const {
  buildSaleReply,
  readSaleItems,
  readSaleDate,
  readDateRange,
  findOwnSale,
  roundMoney
} = require('./sale.helpers');
const { reduceStock } = require('./saleStock.helpers');

// POST /api/sales - record one sale, then take the items off the shelf.
async function createSale(req, res, next) {
  try {
    const { items, problem } = readSaleItems(req.body);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }

    const dateResult = readSaleDate(req.body);
    if (dateResult.problem) {
      return res.status(400).json({ success: false, message: dateResult.problem });
    }

    // Check that every product belongs to this shop, and freeze its name and price
    // onto the sale. The total is worked out here, never trusted from the app.
    const savedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await findOwnProduct(item.productId, req.user.storeId);
      if (!product) {
        return res.status(400).json({
          success: false,
          message: 'One of the products is not in your shop. Please refresh the list and try again.'
        });
      }

      const unitPrice = item.unitPrice === null ? product.sellPrice : item.unitPrice;
      savedItems.push({
        productId: product._id,
        name: product.name,
        quantity: item.quantity,
        unitPrice: unitPrice
      });
      totalAmount = totalAmount + unitPrice * item.quantity;
    }

    const sale = await Sale.create({
      storeId: req.user.storeId,
      date: dateResult.date,
      items: savedItems,
      totalAmount: roundMoney(totalAmount),
      source: 'manual'
    });

    // Now take the sold items off the shelf and collect any "ran out" warnings.
    const stockWarnings = await reduceStock(req.user.storeId, savedItems);

    return res.status(201).json({
      success: true,
      message: 'Sale saved',
      sale: buildSaleReply(sale),
      stockWarnings: stockWarnings
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/sales - list this shop's sales, newest first, with ?from/?to and paging.
async function listSales(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const dateResult = readDateRange(req.query.from, req.query.to);
    if (dateResult.problem) {
      return res.status(400).json({ success: false, message: dateResult.problem });
    }

    const filter = { storeId: req.user.storeId };
    if (dateResult.range) {
      filter.date = dateResult.range;
    }

    const total = await Sale.countDocuments(filter);
    const sales = await Sale.find(filter)
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      sales: sales.map(buildSaleReply),
      page: page,
      limit: limit,
      total: total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/sales/:saleId - read one sale from this shop.
async function getSale(req, res, next) {
  try {
    const sale = await findOwnSale(req.params.saleId, req.user.storeId);
    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found.' });
    }
    return res.status(200).json({ success: true, sale: buildSaleReply(sale) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createSale, listSales, getSale };

