// This file answers one question: how many of each product were sold on each of
// the last N days? The forecast engine will read this later.
// Kept in its own file because it is a report, not part of recording a sale.

const Sale = require('../models/Sale');
const { buildDailyTotals, buildDayKeys } = require('./saleDaily.helpers');

// GET /api/sales/daily-totals?days=30
async function listDailyTotals(req, res, next) {
  try {
    const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
    const today = new Date();
    const dayKeys = buildDayKeys(days, today);
    const firstDayOfWindow = new Date(dayKeys[0]);

    // Only the sales inside the window are needed, so we ask only for those.
    const sales = await Sale.find({
      storeId: req.user.storeId,
      date: { $gte: firstDayOfWindow }
    }).sort({ date: 1 });

    return res.status(200).json({
      success: true,
      days: days,
      from: dayKeys[0],
      to: dayKeys[dayKeys.length - 1],
      products: buildDailyTotals(sales, days, today)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listDailyTotals };
