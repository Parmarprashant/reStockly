// Tests for the festival/season multiplier maths.
// Every test is pure: a date in, a number out. No database, no AI, no network.

const {
  getSeasonalMultiplier,
  toMonthDayNumber,
  isInsideWindow
} = require('../getSeasonalMultiplier');

describe('toMonthDayNumber', () => {
  test('turns "MM-DD" into one comparable number', () => {
    expect(toMonthDayNumber('11-15')).toBe(1115);
    expect(toMonthDayNumber('01-01')).toBe(101);
    expect(toMonthDayNumber('02-28')).toBe(228);
  });

  test('returns null for anything that is not a real date window', () => {
    expect(toMonthDayNumber('bogus')).toBeNull();
    expect(toMonthDayNumber('11')).toBeNull();
    expect(toMonthDayNumber(undefined)).toBeNull();
  });
});

describe('isInsideWindow', () => {
  test('a normal window that does not cross New Year', () => {
    expect(isInsideWindow(1101, 1015, 1115)).toBe(true);
    expect(isInsideWindow(1201, 1015, 1115)).toBe(false);
  });

  test('a window that wraps around New Year still works', () => {
    // Wedding season: 16 November to 28 February.
    expect(isInsideWindow(1201, 1116, 228)).toBe(true);
    expect(isInsideWindow(115, 1116, 228)).toBe(true);
    expect(isInsideWindow(630, 1116, 228)).toBe(false);
  });
});

describe('getSeasonalMultiplier', () => {
  test('a date outside every season leaves the forecast untouched', () => {
    const result = getSeasonalMultiplier({ date: new Date(2026, 6, 15), category: 'grocery' });
    expect(result.multiplier).toBe(1);
    expect(result.seasons).toEqual([]);
  });

  test('Diwali lifts sweets a lot and everything else a little', () => {
    // 1 November 2026 sits inside the Diwali shopping window.
    const sweets = getSeasonalMultiplier({ date: new Date(2026, 10, 1), category: 'sweets' });
    expect(sweets.multiplier).toBe(3); // 1.2 (all) x 2.5 (sweets)
    expect(sweets.seasons).toEqual(['Diwali', 'Diwali sweets']);

    const grocery = getSeasonalMultiplier({ date: new Date(2026, 10, 1), category: 'grocery' });
    expect(grocery.multiplier).toBe(1.2); // only the "all" row applies
  });

  test('a product with no category still gets the "all" seasons', () => {
    const result = getSeasonalMultiplier({ date: new Date(2026, 10, 1), category: '' });
    expect(result.multiplier).toBe(1.2);
    expect(result.seasons).toEqual(['Diwali']);
  });

  test('summer raises cold drinks and ice cream, the monsoon cools them down', () => {
    const summerIceCream = getSeasonalMultiplier({ date: new Date(2026, 4, 15), category: 'ice_cream' });
    expect(summerIceCream.multiplier).toBe(3);

    const monsoonIceCream = getSeasonalMultiplier({ date: new Date(2026, 7, 15), category: 'ice_cream' });
    expect(monsoonIceCream.multiplier).toBe(0.5);
  });

  test('the combined lift never runs away past the cap', () => {
    const calendar = [
      { key: 'a', name: 'Big', category: 'all', startMonthDay: '01-01', endMonthDay: '12-31', multiplier: 5, year: null },
      { key: 'b', name: 'Bigger', category: 'grocery', startMonthDay: '01-01', endMonthDay: '12-31', multiplier: 2, year: null }
    ];
    const result = getSeasonalMultiplier({ date: new Date(2026, 5, 5), category: 'grocery', calendar });
    expect(result.multiplier).toBe(4); // 5 x 2 = 10, capped at 4
  });

  test('a very small multiplier is floored so nothing drops to zero', () => {
    const calendar = [
      { key: 'a', name: 'Tiny', category: 'all', startMonthDay: '01-01', endMonthDay: '12-31', multiplier: 0.1, year: null }
    ];
    const result = getSeasonalMultiplier({ date: new Date(2026, 5, 5), category: 'grocery', calendar });
    expect(result.multiplier).toBe(0.25);
  });

  test('a row tied to a year only applies in that year', () => {
    const calendar = [
      { key: 'a', name: 'Once', category: 'all', startMonthDay: '01-01', endMonthDay: '12-31', multiplier: 2, year: 2026 }
    ];
    expect(getSeasonalMultiplier({ date: new Date(2026, 5, 5), category: 'grocery', calendar }).multiplier).toBe(2);
    expect(getSeasonalMultiplier({ date: new Date(2027, 5, 5), category: 'grocery', calendar }).multiplier).toBe(1);
  });
});
