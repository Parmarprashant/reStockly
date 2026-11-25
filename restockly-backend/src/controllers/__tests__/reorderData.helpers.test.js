// Proves the day a product's history starts on: whichever came first, the day
// the product was added to the shop or the day of its first sale. This is what
// makes "daysOfData" a count of calendar days, not a count of sale days.

const {
  findFirstAvailableDate,
  findEarliestSaleDate
} = require('../reorderData.helpers');

// A single day of the daily-totals table: a day label and how much sold.
function dayRecord(dayKey, qty) {
  return { date: dayKey, qty: qty };
}

// Just the "YYYY-MM-DD" part of a date, so the tests read clearly.
function dayKeyOf(date) {
  return date === null ? null : date.toISOString().slice(0, 10);
}

describe('findFirstAvailableDate', () => {
  test('uses the FIRST SALE day when it came before the product was added', () => {
    const product = { createdAt: new Date('2026-11-20T00:00:00.000Z') };
    const records = [dayRecord('2026-11-15', 0), dayRecord('2026-11-16', 3)];

    expect(dayKeyOf(findFirstAvailableDate(product, records))).toBe('2026-11-16');
  });

  test('uses createdAt when the product was added before its first sale', () => {
    const product = { createdAt: new Date('2026-11-10T00:00:00.000Z') };
    const records = [dayRecord('2026-11-16', 3)];

    expect(dayKeyOf(findFirstAvailableDate(product, records))).toBe('2026-11-10');
  });

  test('falls back to createdAt when the product has never sold anything', () => {
    const product = { createdAt: new Date('2026-11-10T00:00:00.000Z') };

    expect(dayKeyOf(findFirstAvailableDate(product, []))).toBe('2026-11-10');
  });

  test('quiet days that sold nothing are ignored when finding the first sale', () => {
    const records = [
      dayRecord('2026-11-12', 0),
      dayRecord('2026-11-13', 0),
      dayRecord('2026-11-14', 2)
    ];

    expect(dayKeyOf(findEarliestSaleDate(records))).toBe('2026-11-14');
  });
});
