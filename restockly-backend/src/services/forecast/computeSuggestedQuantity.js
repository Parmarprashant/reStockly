// Decide HOW MUCH to order. Two real-world rules make the answer awkward:
//   1. Suppliers sell in packs (a box of 24), so we round UP to a whole pack.
//   2. Suppliers have a smallest order value (for example 500 rupees), so a
//      small order may need to grow until it is worth their trip.

// Round a quantity up to a whole number of packs.
function roundUpToPackSize(quantity, packSize) {
  const safePackSize = Number(packSize) > 0 ? Number(packSize) : 1;
  return Math.ceil(quantity / safePackSize) * safePackSize;
}

// Work out the ordered quantity.
// targetStock = enough to survive the lead time AND the next order cycle,
//               plus the safety buffer. We order the difference.
function computeSuggestedQuantity(input) {
  const avgDailySales = input.avgDailySales || 0;
  const leadTimeDays = input.leadTimeDays || 0;
  const reviewPeriodDays = input.reviewPeriodDays || 0;
  const safetyStock = input.safetyStock || 0;
  const currentStock = input.currentStock || 0;
  const unitCost = input.unitCost || 0;
  const minOrderValue = input.minOrderValue || 0;

  const targetStock = avgDailySales * (leadTimeDays + reviewPeriodDays) + safetyStock;
  const rawQuantity = targetStock - currentStock;

  // Plenty in the shop already, so order nothing.
  if (rawQuantity <= 0 || avgDailySales <= 0) {
    return {
      suggestedQty: 0,
      targetStock: targetStock,
      rawQuantity: rawQuantity,
      raisedForMinimumOrder: false
    };
  }

  let suggestedQty = roundUpToPackSize(rawQuantity, input.packSize);
  let raisedForMinimumOrder = false;

  // The order is worth less than the supplier's minimum, so buy more packs
  // until it is worth their delivery. Needs a price to compare against.
  if (minOrderValue > 0 && unitCost > 0 && suggestedQty * unitCost < minOrderValue) {
    const quantityToReachMinimum = minOrderValue / unitCost;
    suggestedQty = roundUpToPackSize(quantityToReachMinimum, input.packSize);
    raisedForMinimumOrder = true;
  }

  return {
    suggestedQty: suggestedQty,
    targetStock: targetStock,
    rawQuantity: rawQuantity,
    raisedForMinimumOrder: raisedForMinimumOrder
  };
}

module.exports = { computeSuggestedQuantity, roundUpToPackSize };
