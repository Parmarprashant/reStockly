// This file builds the Express app: it decides which steps every request goes
// through, in order, before an answer is sent back to the phone.
// Why keep it separate from server.js? So tests can import the app without
// starting a real network port.

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const { corsOrigin } = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const storeRoutes = require('./routes/store.routes');
const productRoutes = require('./routes/product.routes');
const supplierRoutes = require('./routes/supplier.routes');
const saleRoutes = require('./routes/sale.routes');
const stockReceiptRoutes = require('./routes/stockReceipt.routes');
const reorderRoutes = require('./routes/reorder.routes');

const app = express();

// Step 1: set safer HTTP headers on every answer.
app.use(helmet());

// Step 2: allow the mobile app (a different address) to call this backend.
app.use(cors({ origin: corsOrigin }));

// Step 3: read JSON sent by the app. 1mb is plenty for reStockly data.
app.use(express.json({ limit: '1mb' }));

// Step 4: limit each visitor to 300 requests per 15 minutes, so a broken app
// cannot hammer the server. Shopkeepers get a clear message instead of silence.
const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please wait a moment and try again.' }
});
app.use(apiRateLimit);

// Step 5: print one short line per request, helpful while learning.
app.use(requestLogger);

// Step 6: a friendly home page so opening the server in a browser shows something.
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Welcome to the ReStockly API' });
});

// Step 7: the real routes.
// /health stays at the top level so a browser can check it easily.
app.use(healthRoutes);

// Login and shop setup: /api/auth/... and /api/stores/...
app.use('/api/auth', authRoutes);
app.use('/api/stores', storeRoutes);

// The shop's own lists: /api/products/... and /api/suppliers/...
app.use('/api/products', productRoutes);
app.use('/api/suppliers', supplierRoutes);

// Sales: /api/sales/... - what left the shop, used by the forecast later.
app.use('/api/sales', saleRoutes);

// Stock receipts: /api/stock-receipts/... - what arrived from a supplier.
app.use('/api/stock-receipts', stockReceiptRoutes);

// The daily order list: /api/reorder/suggestions
app.use('/api/reorder', reorderRoutes);

// Step 8: nothing matched above, so it is a 404.
app.use(notFoundHandler);

// Step 9: MUST be last. Catches every error and sends a clear JSON reply.
app.use(errorHandler);

module.exports = app;
