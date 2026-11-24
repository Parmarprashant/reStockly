// Decide how urgent this product is, and explain it in plain English.
// Why one file for both: an urgency without a reason is useless to a shopkeeper
// who wants to know WHY the app is telling them to order today.

// Round a number of days to one decimal place, for friendly sentences.
function roundToOneDecimal(number) {
  return Math.round(number * 10) / 10;
}

// Rules, simplest first:
//   no sales at all            -> ok      (nothing to order)
//   stock runs out within the
//   supplier's lead time       -> critical (order today or you lose sales)
//   stock below reorder point  -> soon     (plan an order in the next few days)
//   otherwise                  -> ok
function describeUrgency(input) {
  const avgDailySales = input.avgDailySales;
  const currentStock = input.currentStock;
  const leadTimeDays = input.leadTimeDays;
  const daysOfStockLeft = input.daysOfStockLeft;
  const reorderPoint = input.reorderPoint;

  if (avgDailySales <= 0) {
    return {
      urgency: 'ok',
      reasonKey: 'reorder.ok.noSales',
      reason: 'No sales recorded recently, so there is nothing to order.'
    };
  }

  const salesPerDayText = roundToOneDecimal(avgDailySales) + ' per day';

  if (daysOfStockLeft !== null && daysOfStockLeft <= leadTimeDays) {
    return {
      urgency: 'critical',
      reasonKey: 'reorder.critical.orderNow',
      reason:
        'Selling about ' + salesPerDayText + '. Only ' + currentStock + ' left, about ' +
        roundToOneDecimal(daysOfStockLeft) + ' days. The supplier needs ' + leadTimeDays +
        ' days, so order now.'
    };
  }

  if (currentStock <= reorderPoint) {
    return {
      urgency: 'soon',
      reasonKey: 'reorder.soon.planOrder',
      reason:
        'Selling about ' + salesPerDayText + '. Stock ' + currentStock +
        ' is below the reorder point ' + roundToOneDecimal(reorderPoint) +
        '. Plan an order in the next few days.'
    };
  }

  return {
    urgency: 'ok',
    reasonKey: 'reorder.ok.enoughStock',
    reason:
      'Selling about ' + salesPerDayText + ', about ' + roundToOneDecimal(daysOfStockLeft) +
      ' days of stock left. Nothing needed today.'
  };
}

module.exports = { describeUrgency };
