// The two numbers that say "when should I re-order?".
// Why separate from the quantity: stock timing and stock amount are different
// decisions, and shops ask about them separately.

// Safety stock: the extra buffer we keep for days when sales run hot.
// z is how safe we want to be (1.65 is about 95% of normal days).
// The square root of the lead time is the standard trick: the longer the
// supplier takes, the more the uncertainty grows, but not in a straight line.
function computeSafetyStock(standardDeviation, leadTimeDays, zScore) {
  if (leadTimeDays <= 0) {
    return 0;
  }
  return zScore * standardDeviation * Math.sqrt(leadTimeDays);
}

// Reorder point: the stock level that triggers "order now".
// = what we sell during the lead time + the safety buffer.
// If stock falls below this, the next delivery may arrive after we run out.
function computeReorderPoint(avgDailySales, leadTimeDays, safetyStock) {
  return avgDailySales * leadTimeDays + safetyStock;
}

module.exports = { computeSafetyStock, computeReorderPoint };
