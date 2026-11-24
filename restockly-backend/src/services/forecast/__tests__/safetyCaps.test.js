// Proves the three safety caps really keep an order small and safe:
//   1. too little sales history,
//   2. a short shelf life,
//   3. whole packs after the caps.
// It also proves the number of sales days is shown as "daysOfData".

const { suggestForProduct } = require('../index');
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

const SUPPLIER = { id: 's1', name: 'Sharma Distributors', leadTimeDays: 2, minOrderValue: 0 };

// A plain product; each test adds only the fields it needs to prove one rule.
function makeProduct(extra) {
  return Object.assign(
    {
      id: 'p1',
      name: 'Sugar',
      unit: 'kg',
      category: 'grocery',
      currentStock: 0,
      costPrice: 10,
      packSize: 1,
      supplierId: 's1'
    },
    extra || {}
  );
}

// Run the engine with the same shop data every time, changing only the product
// and the sales we feed in.
function runForecast(product, quantities) {
  return suggestForProduct({
    product: product,
    supplier: SUPPLIER,
    saleRecords: buildRecordsForLastDays(quantities),
    stockoutDays: [],
    firstAvailableDate: daysBeforeToday(quantities.length - 1),
    today: TODAY,
    settings: SETTINGS
  });
}

const LOW_DATA_SENTENCE = 'Not enough sales history yet, so this is a small safe order.';

describe('safety caps on the suggested order quantity', () => {
  test('rule 1: fewer than 7 days of sales gives a small safe order', () => {
    // Only 3 days of history, selling 10 a day. The plain forecast would ask
    // for 90, but we barely know this product yet.
    const result = runForecast(makeProduct(), repeat(10, 3));

    expect(result.daysOfData).toBe(3);
    // 3 days of sales (30) + enough to reach the reorder point (20) = 50.
    expect(result.suggestedQty).toBe(50);
    expect(result.reason).toContain(LOW_DATA_SENTENCE);
  });

  test('rule 2: a short shelf life keeps the order to about half of it', () => {
    // A steady seller, but it spoils in 10 days. Half of 10 days of sales
    // (4 a day) is 20, which is less than the plain forecast of 36.
    const result = runForecast(makeProduct({ shelfLifeDays: 10 }), repeat(4, 30));

    expect(result.daysOfData).toBe(30);
    expect(result.suggestedQty).toBe(20);
    expect(result.reason).toContain('spoils');
    expect(result.reason).not.toContain(LOW_DATA_SENTENCE);
  });

  test('rule 3: the capped order is rounded UP to whole packs', () => {
    // The low-data cap gives 25, and the supplier sells in packs of 6, so the
    // order must grow to 30 (the next whole pack) rather than stay at 25.
    const result = runForecast(
      makeProduct({ packSize: 6 }),
      repeat(5, 3)
    );

    expect(result.daysOfData).toBe(3);
    expect(result.suggestedQty).toBe(30);
    expect(result.reason).toContain(LOW_DATA_SENTENCE);
  });

  test('rule 4: a normal product is not touched and still shows its days of data', () => {
    // 30 days of steady sales, no shelf-life problem: the forecast is unchanged.
    const result = runForecast(makeProduct(), repeat(10, 30));

    expect(result.daysOfData).toBe(30);
    expect(result.suggestedQty).toBe(90);
    expect(result.reason).not.toContain(LOW_DATA_SENTENCE);
    expect(result.reason).not.toContain('spoils');
  });

  test('when both caps apply, the stricter (smaller) one wins', () => {
    // Little history AND a very short shelf life. The low-data cap says 50,
    // the shelf-life cap says only 10, so 10 is the answer.
    const result = runForecast(
      makeProduct({ shelfLifeDays: 2 }),
      repeat(10, 3)
    );

    expect(result.suggestedQty).toBe(10);
    expect(result.reason).toContain(LOW_DATA_SENTENCE);
    expect(result.reason).toContain('spoils');
  });

  test('rule 5: if rounding UP would pass the shelf-life cap, round DOWN to a whole pack', () => {
    // 3 a day, spoils in 5 days, sold in packs of 4. Half the shelf life is
    // 7.5 units; rounding UP would give 8 (over the cap), so we round DOWN to
    // the nearest whole pack, which is 4.
    const result = runForecast(
      makeProduct({ shelfLifeDays: 5, packSize: 4 }),
      repeat(3, 30)
    );

    expect(result.suggestedQty).toBe(4);
    expect(result.reason).toContain('spoils');
    expect(result.reason).toContain('rounded down');
  });

  test('rule 6: daysOfData counts calendar days of history, not days that had a sale', () => {
    // The product has been around for 10 days, but only 2 of those days sold
    // anything. daysOfData must still say 10, because the quiet days are real
    // information ("customers did not buy").
    const quantities = [5, 0, 0, 0, 0, 0, 0, 0, 0, 5];
    const daysWithASale = quantities.filter((quantity) => quantity > 0).length;

    const result = suggestForProduct({
      product: makeProduct(),
      supplier: SUPPLIER,
      saleRecords: buildRecordsForLastDays(quantities),
      stockoutDays: [],
      firstAvailableDate: daysBeforeToday(9),
      today: TODAY,
      settings: SETTINGS
    });

    expect(daysWithASale).toBe(2);
    expect(result.daysOfData).toBe(10);
    expect(result.daysOfData).not.toBe(daysWithASale);
  });
});
