// The full journey test: fake shop, fake sales, one call, grouped order list.

const { suggestReorders, suggestForProduct } = require('../index');
const { TODAY, repeat, daysBeforeToday, buildRecordsForLastDays } = require('./testData');

// The same settings the app uses by default, spelled out here so the tests
// never depend on whatever happens to be in the .env file.
const SETTINGS = {
  windowDays: 30,
  ewmaAlpha: 0.3,
  zScore: 1.65,
  reviewPeriodDays: 7,
  defaultLeadTimeDays: 2
};

const FIRST_SUPPLIER = { id: 's1', name: 'Sharma Distributors', leadTimeDays: 2, minOrderValue: 0 };
const SECOND_SUPPLIER = { id: 's2', name: 'Verma Wholesale', leadTimeDays: 1, minOrderValue: 0 };

describe('suggestReorders', () => {
  test('a steady seller with almost no stock is critical and high confidence', () => {
    const result = suggestReorders({
      products: [
        {
          id: 'p1',
          name: 'Tata Salt',
          unit: 'packet',
          currentStock: 5,
          costPrice: 20,
          packSize: 6,
          supplierId: 's1'
        }
      ],
      suppliers: [FIRST_SUPPLIER],
      salesByProduct: { p1: buildRecordsForLastDays(repeat(4, 30)) },
      today: TODAY,
      settings: SETTINGS
    });

    expect(result.groups).toHaveLength(1);
    const group = result.groups[0];
    expect(group.supplierName).toBe('Sharma Distributors');
    expect(group.orderValue).toBe(720);

    const item = group.items[0];
    expect(item.productId).toBe('p1');
    expect(item.urgency).toBe('critical');
    expect(item.confidence).toBe('high');
    // sells 4 a day over a 2-day lead time -> reorder point 8
    expect(item.reorderPoint).toBe(8);
    // target 4 * (2 + 7) = 36, on shelf 5, rounded up to a pack of 6 -> 36
    expect(item.suggestedQty).toBe(36);

    expect(result.criticalCount).toBe(1);
    expect(result.soonCount).toBe(0);
    expect(result.notNeededCount).toBe(0);
  });

  test('an item with no sales is "ok" and left out of the order groups', () => {
    const result = suggestReorders({
      products: [
        {
          id: 'p2',
          name: 'Zero Seller',
          currentStock: 10,
          costPrice: 5,
          packSize: 1,
          supplierId: 's1'
        }
      ],
      suppliers: [FIRST_SUPPLIER],
      salesByProduct: {},
      today: TODAY,
      settings: SETTINGS
    });

    expect(result.groups).toHaveLength(0);
    expect(result.notNeededCount).toBe(1);
    expect(result.criticalCount).toBe(0);
  });

  test('a brand new product is flagged low confidence', () => {
    const result = suggestForProduct({
      product: {
        id: 'p3',
        name: 'New Item',
        unit: 'piece',
        currentStock: 0,
        costPrice: 10,
        packSize: 1,
        supplierId: 's2',
        createdAt: daysBeforeToday(2)
      },
      supplier: SECOND_SUPPLIER,
      saleRecords: buildRecordsForLastDays([3, 3]),
      stockoutDays: [],
      firstAvailableDate: daysBeforeToday(2),
      today: TODAY,
      settings: SETTINGS
    });

    // only 3 days exist for this product, which is under the trust threshold
    expect(result.usableSalesDays).toBe(3);
    expect(result.confidence).toBe('low');
    expect(result.urgency).toBe('critical');
    expect(result.reason).toContain('Only 3 day(s)');
  });

  test('days when the shelf was empty are left out of the sales maths', () => {
    const result = suggestForProduct({
      product: {
        id: 'p4',
        name: 'Milk',
        unit: 'litre',
        currentStock: 2,
        costPrice: 25,
        packSize: 1,
        supplierId: 's2',
        createdAt: daysBeforeToday(5)
      },
      supplier: SECOND_SUPPLIER,
      // oldest day first: 4, 4, 0 (shelf empty that day), 4, 4, 4
      saleRecords: buildRecordsForLastDays([4, 4, 0, 4, 4, 4]),
      stockoutDays: [daysBeforeToday(3)],
      firstAvailableDate: daysBeforeToday(5),
      today: TODAY,
      settings: SETTINGS
    });

    // 6 days, one censored, so 5 usable days and a steady 4 a day
    expect(result.usableSalesDays).toBe(5);
    expect(result.avgDailySales).toBe(4);
    expect(result.urgency).toBe('critical');
  });

  test('groups the most urgent supplier first and counts each urgency', () => {
    const result = suggestReorders({
      products: [
        { id: 'p1', name: 'Tata Salt', currentStock: 5, costPrice: 20, packSize: 6, supplierId: 's1' },
        { id: 'p2', name: 'Zero Seller', currentStock: 10, costPrice: 5, packSize: 1, supplierId: 's1' },
        {
          id: 'p3',
          name: 'New Item',
          currentStock: 0,
          costPrice: 10,
          packSize: 1,
          supplierId: 's2',
          createdAt: daysBeforeToday(2)
        }
      ],
      suppliers: [FIRST_SUPPLIER, SECOND_SUPPLIER],
      salesByProduct: {
        p1: buildRecordsForLastDays(repeat(4, 30)),
        p3: buildRecordsForLastDays([3, 3])
      },
      today: TODAY,
      settings: SETTINGS
    });

    expect(result.groups.map((group) => group.supplierName)).toEqual([
      'Sharma Distributors',
      'Verma Wholesale'
    ]);
    expect(result.criticalCount).toBe(2);
    expect(result.soonCount).toBe(0);
    expect(result.notNeededCount).toBe(1);
  });
});
