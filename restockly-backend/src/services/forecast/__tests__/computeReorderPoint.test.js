// Tests for the two numbers that decide WHEN to re-order.

const { computeSafetyStock, computeReorderPoint } = require('../computeReorderPoint');

describe('computeSafetyStock', () => {
  test('is 0 when the supplier delivers instantly', () => {
    expect(computeSafetyStock(2, 0, 1.65)).toBe(0);
  });

  test('grows with the square root of the lead time', () => {
    // 1.65 * 2 * square root of 4 = 1.65 * 2 * 2 = 6.6
    expect(computeSafetyStock(2, 4, 1.65)).toBeCloseTo(6.6, 6);
  });

  test('is 0 when sales never move', () => {
    expect(computeSafetyStock(0, 3, 1.65)).toBe(0);
  });
});

describe('computeReorderPoint', () => {
  test('adds what sells during the lead time to the safety buffer', () => {
    // 5 * 3 + 6.6 = 21.6
    expect(computeReorderPoint(5, 3, 6.6)).toBeCloseTo(21.6, 6);
  });

  test('is just the safety buffer when nothing sells', () => {
    expect(computeReorderPoint(0, 3, 6.6)).toBeCloseTo(6.6, 6);
  });
});
