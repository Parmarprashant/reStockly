// Proves the festival/season multiplier really changes the ORDER quantity, and
// that it is completely invisible when the switch is off.

const { suggestForProduct } = require('../index');
const { TODAY, repeat, daysBeforeToday, buildRecordsForLastDays } = require('./testData');

// Everything the app uses by default, spelled out so the test never depends on
// whatever is in the .env file.
const BASE_SETTINGS = {
  windowDays: 30,
  ewmaAlpha: 0.3,
  zScore: 1.65,
  reviewPeriodDays: 7,
  defaultLeadTimeDays: 2
};

const SUPPLIER = { id: 's1', name: 'Sharma Distributors', leadTimeDays: 2, minOrderValue: 0 };

// A steady seller: 10 units every day for 30 days, nothing on the shelf.
function steadySellerProduct() {
  return {
    id: 'p1',
    name: 'Sugar',
    unit: 'kg',
    category: 'grocery',
    currentStock: 0,
    costPrice: 10,
    packSize: 1,
    supplierId: 's1'
  };
}

// One season row that covers the whole year, so the test does not depend on the
// calendar date the test happens to run on.
const ALL_YEAR_CALENDAR = [
  { key: 'test', name: 'Test Season', category: 'all', startMonthDay: '01-01', endMonthDay: '12-31', multiplier: 2, year: null }
];

function buildInput(settings) {
  return {
    product: steadySellerProduct(),
    supplier: SUPPLIER,
    saleRecords: buildRecordsForLastDays(repeat(10, 30)),
    stockoutDays: [],
    firstAvailableDate: daysBeforeToday(29),
    today: TODAY,
    settings: settings
  };
}

describe('forecast with festival/season multipliers', () => {
  test('switched off, it changes nothing at all', () => {
    const result = suggestForProduct(buildInput(BASE_SETTINGS));

    expect(result.seasonalMultiplier).toBe(1);
    expect(result.seasons).toEqual([]);
    expect(result.avgDailySales).toBe(10);
    expect(result.plannedDailySales).toBe(10);
    // 10 a day, 9 days of cover (2 lead time + 7 review) -> 90 units.
    expect(result.suggestedQty).toBe(90);
  });

  test('switched on, a 2x season doubles the order', () => {
    const settings = Object.assign({}, BASE_SETTINGS, {
      seasonsEnabled: true,
      seasonCalendar: ALL_YEAR_CALENDAR
    });
    const result = suggestForProduct(buildInput(settings));

    expect(result.seasonalMultiplier).toBe(2);
    expect(result.seasons).toEqual(['Test Season']);
    // The observed rate is unchanged, but the plan is doubled.
    expect(result.avgDailySales).toBe(10);
    expect(result.plannedDailySales).toBe(20);
    expect(result.reorderPoint).toBe(40);
    expect(result.suggestedQty).toBe(180);
    expect(result.reason).toContain('Season:');
  });

  test('uses the seeded Gujarat calendar when none is given', () => {
    const settings = Object.assign({}, BASE_SETTINGS, { seasonsEnabled: true });
    const sweetsProduct = Object.assign(steadySellerProduct(), { category: 'sweets' });
    const input = buildInput(settings);
    input.product = sweetsProduct;

    const result = suggestForProduct(input);

    // Late November is the wedding season window, which applies to everything.
    expect(result.seasons).toContain('Wedding season');
    expect(result.seasonalMultiplier).toBeGreaterThan(1);
    expect(result.plannedDailySales).toBeGreaterThan(result.avgDailySales);
  });
});
