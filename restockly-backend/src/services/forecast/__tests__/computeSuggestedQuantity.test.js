// Tests for deciding HOW MUCH to order (pack size and minimum order value).

const { computeSuggestedQuantity, roundUpToPackSize } = require('../computeSuggestedQuantity');

describe('roundUpToPackSize', () => {
  test('rounds up to a whole pack', () => {
    expect(roundUpToPackSize(23, 12)).toBe(24);
  });

  test('leaves an exact number of packs alone', () => {
    expect(roundUpToPackSize(24, 12)).toBe(24);
  });

  test('adds a whole extra pack when even one more is needed', () => {
    expect(roundUpToPackSize(25, 12)).toBe(36);
  });

  test('falls back to a pack of one when the pack size is missing', () => {
    expect(roundUpToPackSize(5, 0)).toBe(5);
  });
});

describe('computeSuggestedQuantity', () => {
  test('orders the gap between target stock and what is on the shelf', () => {
    const plan = computeSuggestedQuantity({
      avgDailySales: 4,
      leadTimeDays: 2,
      reviewPeriodDays: 7,
      safetyStock: 0,
      currentStock: 10,
      packSize: 1,
      unitCost: 5,
      minOrderValue: 0
    });

    // target 4 * (2 + 7) = 36, on shelf 10, so we order 26
    expect(plan.suggestedQty).toBe(26);
    expect(plan.raisedForMinimumOrder).toBe(false);
  });

  test('orders nothing when the shelf is already full', () => {
    const plan = computeSuggestedQuantity({
      avgDailySales: 4,
      leadTimeDays: 2,
      reviewPeriodDays: 7,
      safetyStock: 0,
      currentStock: 100,
      packSize: 1,
      unitCost: 5,
      minOrderValue: 0
    });

    expect(plan.suggestedQty).toBe(0);
  });

  test('orders nothing when the item never sells', () => {
    const plan = computeSuggestedQuantity({
      avgDailySales: 0,
      leadTimeDays: 2,
      reviewPeriodDays: 7,
      safetyStock: 0,
      currentStock: 0,
      packSize: 1,
      unitCost: 5,
      minOrderValue: 0
    });

    expect(plan.suggestedQty).toBe(0);
  });

  test('buys extra packs to reach the supplier minimum order value', () => {
    const plan = computeSuggestedQuantity({
      avgDailySales: 1,
      leadTimeDays: 1,
      reviewPeriodDays: 1,
      safetyStock: 0,
      currentStock: 0,
      packSize: 6,
      unitCost: 10,
      minOrderValue: 500
    });

    // target 1 * (1 + 1) = 2 -> one pack of 6. 6 * 10 = 60 is under 500,
    // so we round 500 / 10 = 50 up to a pack of 6, giving 54.
    expect(plan.suggestedQty).toBe(54);
    expect(plan.raisedForMinimumOrder).toBe(true);
  });

  test('does not raise the order when the minimum is already met', () => {
    const plan = computeSuggestedQuantity({
      avgDailySales: 10,
      leadTimeDays: 1,
      reviewPeriodDays: 1,
      safetyStock: 0,
      currentStock: 0,
      packSize: 1,
      unitCost: 10,
      minOrderValue: 50
    });

    // target 20, 20 * 10 = 200 is well above the 50 minimum
    expect(plan.suggestedQty).toBe(20);
    expect(plan.raisedForMinimumOrder).toBe(false);
  });
});
