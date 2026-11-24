// Tests for the plain maths helpers, using made-up numbers (no database).

const {
  calculateMean,
  calculateStandardDeviation,
  calculateEwma,
  calculateCoefficientOfVariation,
  roundToTwoDecimals
} = require('../statistics');

describe('calculateMean', () => {
  test('returns 0 for an empty list', () => {
    expect(calculateMean([])).toBe(0);
  });

  test('adds everything up and divides by the count', () => {
    expect(calculateMean([2, 4, 6])).toBe(4);
  });
});

describe('calculateStandardDeviation', () => {
  test('returns 0 when there is only one number', () => {
    expect(calculateStandardDeviation([5])).toBe(0);
  });

  test('returns 0 for an empty list', () => {
    expect(calculateStandardDeviation([])).toBe(0);
  });

  test('uses the sample formula (divide by count minus one)', () => {
    // mean 5, sum of squares 32, 32 / 7 = 4.5714, square root = 2.1381
    expect(calculateStandardDeviation([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.1381, 4);
  });

  test('is 0 when every day sells the same amount', () => {
    expect(calculateStandardDeviation([4, 4, 4, 4])).toBe(0);
  });
});

describe('calculateEwma', () => {
  test('returns 0 for an empty list', () => {
    expect(calculateEwma([], 0.3)).toBe(0);
  });

  test('returns the only value when there is a single day', () => {
    expect(calculateEwma([5], 0.3)).toBe(5);
  });

  test('stays flat when every day is the same', () => {
    expect(calculateEwma([10, 10, 10], 0.3)).toBe(10);
  });

  test('leans towards the newest days', () => {
    // seed 10, then 0.5 * 20 + 0.5 * 10 = 15
    expect(calculateEwma([10, 20], 0.5)).toBe(15);
  });

  test('follows a rise immediately when the smoothing factor is 1', () => {
    // seed 10, then 1 * 20 = 20, then 1 * 20 = 20
    expect(calculateEwma([10, 20, 20], 1)).toBe(20);
  });
});

describe('calculateCoefficientOfVariation', () => {
  test('returns 0 when the average is zero', () => {
    expect(calculateCoefficientOfVariation(0, 5)).toBe(0);
  });

  test('divides the spread by the average', () => {
    expect(calculateCoefficientOfVariation(10, 2)).toBeCloseTo(0.2, 6);
  });
});

describe('roundToTwoDecimals', () => {
  test('keeps only two decimal places', () => {
    expect(roundToTwoDecimals(2.13809)).toBe(2.14);
  });

  test('leaves whole numbers alone', () => {
    expect(roundToTwoDecimals(5)).toBe(5);
  });

  test('passes through a value that is not a real number', () => {
    expect(Number.isNaN(roundToTwoDecimals(NaN))).toBe(true);
  });
});
