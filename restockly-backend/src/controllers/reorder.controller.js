// This file answers one question: "what should this shop order today?"
// It loads the shop's real data, hands each active product to the existing
// forecast engine, and groups the answers by supplier.
// The forecast maths is NOT here - we only call the engine and arrange its answer.

const config = require('../config/env');
const { suggestForProduct } = require('../services/forecast');
const { isObjectIdText } = require('../utils/validation');
const { shouldShowItem, summariseUrgencies, groupShownItems } = require('./reorder.helpers');
const {
  loadActiveProducts,
  loadSuppliersById,
  loadSaleRecordsByProduct,
  findFirstAvailableDate
} = require('./reorderData.helpers');

// GET /api/reorder/suggestions
async function listReorderSuggestions(req, res, next) {
  try {
    const includeOk = String(req.query.includeOk || '') === 'true';
    const supplierIdFilter = String(req.query.supplierId || '').trim();

    if (supplierIdFilter !== '' && !isObjectIdText(supplierIdFilter)) {
      return res.status(400).json({ success: false, message: 'supplierId must be a valid supplier id.' });
    }

    const today = new Date();
    const products = await loadActiveProducts(req.user.storeId);
    const suppliersById = await loadSuppliersById(req.user.storeId);
    // The same window the forecast engine uses (FORECAST_WINDOW_DAYS, 30 by default),
    // so the sales we load and the sales the engine counts are the same days.
    const saleRecordsByProduct = await loadSaleRecordsByProduct(
      req.user.storeId,
      config.forecastWindowDays,
      today
    );

    // One suggestion per active product, built by the existing engine.
    const suggestions = products.map(function (product) {
      const saleRecords = saleRecordsByProduct[String(product._id)] || [];
      return suggestForProduct({
        product: product,
        supplier: suppliersById[String(product.supplierId)] || null,
        saleRecords: saleRecords,
        // We do not record "shelf was empty" days yet, so none are marked.
        stockoutDays: [],
        // History starts at whichever came first: the day the product was
        // added, or its first sale. "daysOfData" is then the number of calendar
        // days since that day, quiet days included.
        firstAvailableDate: findFirstAvailableDate(product, saleRecords),
        today: today
      });
    });

    // ?supplierId= narrows the whole answer to one supplier's products.
    const inScope =
      supplierIdFilter === ''
        ? suggestions
        : suggestions.filter(function (suggestion) {
            return String(suggestion.supplierId) === supplierIdFilter;
          });

    const shownItems = inScope.filter(function (suggestion) {
      return shouldShowItem(suggestion, includeOk);
    });
    const grouped = groupShownItems(shownItems);

    return res.status(200).json({
      success: true,
      generatedAt: new Date(),
      summary: summariseUrgencies(inScope),
      suppliers: grouped.suppliers,
      // When we are looking at ONE supplier, products with no supplier are not in scope.
      noSupplierItems: supplierIdFilter === '' ? grouped.noSupplierItems : []
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listReorderSuggestions };
