// Builds the "quantity sold per day" table that the forecast will use later.
// Why plain JavaScript instead of a database aggregation: a small shop has few
// sales in the window, and a simple loop is much easier to read and check.
// We reuse toDayKey/startOfDay from the forecast so the day labels line up exactly.

const { toDayKey, startOfDay } = require('../services/forecast/buildDailySeries');

// The list of day labels we report, oldest first:
// ['2026-10-28', '2026-10-29', ..., '2026-11-26'].
function buildDayKeys(days, today) {
  const lastDay = startOfDay(today || new Date());
  const firstDay = new Date(lastDay);
  firstDay.setUTCDate(firstDay.getUTCDate() - (days - 1));

  const dayKeys = [];
  for (let cursor = new Date(firstDay); cursor <= lastDay; ) {
    dayKeys.push(toDayKey(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dayKeys;
}

// Turn a list of sales into one row per product:
// [{ productId, name, dailyQuantities: [{ date, quantity }], totalQuantity }]
// Every row lists EVERY day, using 0 for days with no sales.
function buildDailyTotals(sales, days, today) {
  const dayKeys = buildDayKeys(days, today);
  const rowsByProduct = new Map();

  // First pass: add up the quantities per product per day.
  for (const sale of sales) {
    const dayKey = toDayKey(sale.date);
    if (dayKey === null) {
      continue;
    }
    for (const item of sale.items) {
      const key = String(item.productId);
      let row = rowsByProduct.get(key);
      if (!row) {
        row = { productId: key, name: item.name, quantityByDay: {} };
        rowsByProduct.set(key, row);
      }
      row.name = item.name;
      row.quantityByDay[dayKey] = (row.quantityByDay[dayKey] || 0) + item.quantity;
    }
  }

  // Second pass: lay each product's days out in order, filling missing days with 0.
  return Array.from(rowsByProduct.values()).map((row) => {
    const dailyQuantities = dayKeys.map((dayKey) => ({
      date: dayKey,
      quantity: row.quantityByDay[dayKey] || 0
    }));
    const totalQuantity = dailyQuantities.reduce((sum, day) => sum + day.quantity, 0);
    return {
      productId: row.productId,
      name: row.name,
      dailyQuantities: dailyQuantities,
      totalQuantity: totalQuantity
    };
  });
}

module.exports = { buildDailyTotals, buildDayKeys };
