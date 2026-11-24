// Tests for turning raw sale records into one row per calendar day.

const { buildDailySeries, toDayKey, startOfDay } = require('../buildDailySeries');
const { TODAY, daysBeforeToday, buildRecordsForLastDays } = require('./testData');

describe('toDayKey', () => {
  test('turns a date into YYYY-MM-DD', () => {
    expect(toDayKey(new Date('2026-11-26T15:30:00.000Z'))).toBe('2026-11-26');
  });

  test('returns null for something it cannot read', () => {
    expect(toDayKey('not a real date')).toBeNull();
  });
});

describe('startOfDay', () => {
  test('removes the time part of the day', () => {
    expect(startOfDay(new Date('2026-11-26T15:30:00.000Z')).toISOString()).toBe(
      '2026-11-26T00:00:00.000Z'
    );
  });
});

describe('buildDailySeries', () => {
  test('makes one row per day, oldest first, and fills quiet days with 0', () => {
    const rows = buildDailySeries({
      saleRecords: [
        { date: daysBeforeToday(0), qty: 3 },
        { date: daysBeforeToday(2), qty: 2 }
      ],
      windowDays: 5,
      today: TODAY
    });

    expect(rows.map((row) => row.dayKey)).toEqual([
      daysBeforeToday(4),
      daysBeforeToday(3),
      daysBeforeToday(2),
      daysBeforeToday(1),
      daysBeforeToday(0)
    ]);
    expect(rows.map((row) => row.qty)).toEqual([0, 0, 2, 0, 3]);
  });

  test('adds up several sales on the same day', () => {
    const rows = buildDailySeries({
      saleRecords: [
        { date: daysBeforeToday(0), qty: 2 },
        { date: daysBeforeToday(0), qty: 5 }
      ],
      windowDays: 1,
      today: TODAY
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].qty).toBe(7);
  });

  test('marks an empty-shelf day with no sales as censored', () => {
    const rows = buildDailySeries({
      saleRecords: [],
      stockoutDays: [daysBeforeToday(1)],
      windowDays: 3,
      today: TODAY
    });

    const problemDay = rows.find((row) => row.dayKey === daysBeforeToday(1));
    expect(problemDay.wasOutOfStock).toBe(true);
    expect(problemDay.isCensored).toBe(true);
  });

  test('does not censor a stockout day that still sold something', () => {
    const rows = buildDailySeries({
      saleRecords: [{ date: daysBeforeToday(1), qty: 2 }],
      stockoutDays: [daysBeforeToday(1)],
      windowDays: 3,
      today: TODAY
    });

    const problemDay = rows.find((row) => row.dayKey === daysBeforeToday(1));
    expect(problemDay.wasOutOfStock).toBe(true);
    expect(problemDay.isCensored).toBe(false);
  });

  test('does not count days before the product existed', () => {
    const rows = buildDailySeries({
      saleRecords: buildRecordsForLastDays([3, 3]),
      firstAvailableDate: daysBeforeToday(2),
      windowDays: 30,
      today: TODAY
    });

    expect(rows).toHaveLength(3);
    expect(rows[0].dayKey).toBe(daysBeforeToday(2));
  });
});
