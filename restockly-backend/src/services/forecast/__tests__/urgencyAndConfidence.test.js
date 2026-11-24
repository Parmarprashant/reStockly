// Tests for how urgent an item is, and how much we trust the forecast.

const { describeUrgency } = require('../describeUrgency');
const { decideConfidence } = require('../decideConfidence');

describe('describeUrgency', () => {
  test('says there is nothing to order when nothing sells', () => {
    const result = describeUrgency({
      avgDailySales: 0,
      currentStock: 5,
      leadTimeDays: 2,
      daysOfStockLeft: null,
      reorderPoint: 0
    });

    expect(result.urgency).toBe('ok');
    expect(result.reasonKey).toBe('reorder.ok.noSales');
  });

  test('is critical when stock runs out before the delivery arrives', () => {
    const result = describeUrgency({
      avgDailySales: 8,
      currentStock: 8,
      leadTimeDays: 3,
      daysOfStockLeft: 1,
      reorderPoint: 30
    });

    expect(result.urgency).toBe('critical');
    expect(result.reasonKey).toBe('reorder.critical.orderNow');
    expect(result.reason).toContain('order now');
  });

  test('is soon when stock is below the reorder point', () => {
    const result = describeUrgency({
      avgDailySales: 4,
      currentStock: 10,
      leadTimeDays: 2,
      daysOfStockLeft: 2.5,
      reorderPoint: 20
    });

    expect(result.urgency).toBe('soon');
    expect(result.reasonKey).toBe('reorder.soon.planOrder');
  });

  test('is ok when there is plenty of stock', () => {
    const result = describeUrgency({
      avgDailySales: 4,
      currentStock: 100,
      leadTimeDays: 2,
      daysOfStockLeft: 25,
      reorderPoint: 20
    });

    expect(result.urgency).toBe('ok');
    expect(result.reasonKey).toBe('reorder.ok.enoughStock');
  });
});

describe('decideConfidence', () => {
  test('is low when the item never sells', () => {
    expect(
      decideConfidence({ usableDays: 30, coefficientOfVariation: 0, avgDailySales: 0 })
    ).toBe('low');
  });

  test('is low with only a few days of data', () => {
    expect(
      decideConfidence({ usableDays: 3, coefficientOfVariation: 0.3, avgDailySales: 5 })
    ).toBe('low');
  });

  test('is high with many steady days', () => {
    expect(
      decideConfidence({ usableDays: 30, coefficientOfVariation: 0.5, avgDailySales: 5 })
    ).toBe('high');
  });

  test('is medium with many days but jumpy sales', () => {
    expect(
      decideConfidence({ usableDays: 30, coefficientOfVariation: 1.5, avgDailySales: 5 })
    ).toBe('medium');
  });

  test('is medium with a moderate number of days', () => {
    expect(
      decideConfidence({ usableDays: 10, coefficientOfVariation: 0.3, avgDailySales: 5 })
    ).toBe('medium');
  });
});
