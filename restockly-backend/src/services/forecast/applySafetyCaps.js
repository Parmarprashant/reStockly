// Two safety caps that keep an order small when we have a good reason to be careful.
//   1. Too little sales history: we barely know the product, so we order a small,
//      safe amount instead of a month's worth.
//   2. A short shelf life: ordering a big pile would only spoil.
// Why a separate file: the caps are extra rules layered ON TOP of the forecast
// maths, so keeping them apart makes both easy to read.
// The last step rounds UP to whole packs, because suppliers sell in packs.

const { roundUpToPackSize } = require('./computeSuggestedQuantity');

// Fewer sales days than this and we do not trust the trend. Same number the
// confidence rule uses, so the two agree.
const LOW_DATA_DAYS = 7;
// With little history we never order more than this many days of sales.
const LOW_DATA_ORDER_DAYS = 3;

// Shrink the suggested quantity when we should be careful, then round to whole packs.
// input: { suggestedQty, avgDailySales, currentStock, reorderPoint, usableDays,
//          shelfLifeDays, packSize }
// Returns { suggestedQty, reasons } - "reasons" are sentences to show the shopkeeper.
function applySafetyCaps(input) {
  const reasons = [];
  let quantity = Number(input.suggestedQty) || 0;

  // Nothing was going to be ordered, so there is nothing to cap or explain.
  if (quantity <= 0) {
    return { suggestedQty: 0, reasons: reasons };
  }

  const avgDailySales = Number(input.avgDailySales) || 0;
  const currentStock = Number(input.currentStock) || 0;
  const reorderPoint = Number(input.reorderPoint) || 0;
  const packSize = Number(input.packSize) > 0 ? Number(input.packSize) : 1;

  // Cap 1: not enough history to trust. Order 3 days of sales, plus whatever is
  // needed to bring the shelf back up to its reorder point.
  if (Number(input.usableDays) < LOW_DATA_DAYS) {
    const amountNeededToReachReorderPoint = Math.max(0, reorderPoint - currentStock);
    const lowDataLimit = avgDailySales * LOW_DATA_ORDER_DAYS + amountNeededToReachReorderPoint;

    if (lowDataLimit < quantity) {
      quantity = lowDataLimit;
      reasons.push('Not enough sales history yet, so this is a small safe order.');
    }
  }

  // Cap 2: the item spoils, so half of its shelf life is the most we want to hold.
  // We remember the limit so Cap 4 can check it again after pack rounding.
  const shelfLifeDays = Number(input.shelfLifeDays) || 0;
  let shelfLifeLimit = null;
  if (shelfLifeDays > 0) {
    shelfLifeLimit = (avgDailySales * shelfLifeDays) / 2;

    if (shelfLifeLimit < quantity) {
      quantity = shelfLifeLimit;
      reasons.push(
        'This item spoils in about ' + shelfLifeDays +
        ' days, so the order is kept to about half of that.'
      );
    }
  }

  // Cap 3: suppliers sell in packs, so a capped order still has to be a whole pack.
  let roundedQuantity = quantity > 0 ? roundUpToPackSize(quantity, packSize) : 0;

  // Cap 4: rounding UP can push the order past the shelf-life limit. When that
  // happens we round DOWN to the nearest whole pack instead, so we never order
  // more than the shop can sell before it spoils. Whole packs only, and never
  // below zero.
  if (shelfLifeLimit !== null && quantity > 0 && roundedQuantity > shelfLifeLimit) {
    roundedQuantity = Math.floor(quantity / packSize) * packSize;
    reasons.push(
      'The supplier sells whole packs only, so the order was rounded down to stay within the shelf life.'
    );
  }

  return { suggestedQty: roundedQuantity, reasons: reasons };
}

module.exports = { applySafetyCaps, LOW_DATA_DAYS, LOW_DATA_ORDER_DAYS };
