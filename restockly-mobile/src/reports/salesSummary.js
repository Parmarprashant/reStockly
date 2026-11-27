// Works out "what did we sell on each day" in ONE place, so the Analytics screen
// and the PDF report can never disagree about the numbers.
// Why the price step: the backend sends how MANY of each product sold, not how
// much money. Multiplying by the product's selling price turns it into rupees.
import { getDailyTotals } from '../api/sales';
import { listProducts } from '../api/products';

// The last N day labels, oldest first ("2026-11-01", "2026-11-02", ...).
// Why we build them from the backend's own "to" date: the phone and the server
// then agree on exactly which day is which, even across time zones.
function buildDayKeys(toIsoDate, days) {
  const dayKeys = [];
  const lastDay = new Date(String(toIsoDate) + 'T00:00:00Z');
  for (let step = days - 1; step >= 0; step = step - 1) {
    const day = new Date(lastDay);
    day.setUTCDate(lastDay.getUTCDate() - step);
    dayKeys.push(day.toISOString().slice(0, 10));
  }
  return dayKeys;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// A short, friendly label for one day, for example "12 Nov".
function shortDayLabel(isoDate) {
  const day = new Date(String(isoDate) + 'T00:00:00Z');
  return day.getUTCDate() + ' ' + MONTH_NAMES[day.getUTCMonth()];
}

// Read the numbers and shape them into simple rows the screens can draw.
export async function loadSalesSummary(days) {
  const [totals, products] = await Promise.all([getDailyTotals(days), listProducts()]);

  // Guard: a missing product list simply means we know no prices, not a crash.
  const priceByProductId = {};
  (products || []).forEach((product) => { priceByProductId[product.id] = product.sellPrice || 0; });

  const dayRows = buildDayKeys(totals.to, totals.days || days).map((isoDate) => ({
    date: isoDate,
    label: shortDayLabel(isoDate),
    items: 0,
    value: 0
  }));
  const rowByDate = {};
  dayRows.forEach((row) => { rowByDate[row.date] = row; });

  const productTotals = [];
  // Guard: a reply with no products simply means nothing sold, not a crash.
  (totals.products || []).forEach((product) => {
    const price = priceByProductId[product.productId] || 0;
    let soldQuantity = 0;
    (product.dailyQuantities || []).forEach((day) => {
      const row = rowByDate[day.date];
      // Guard: a day outside our window is skipped instead of throwing.
      if (!row) { return; }
      row.items = row.items + day.quantity;
      row.value = row.value + day.quantity * price;
      soldQuantity = soldQuantity + day.quantity;
    });
    productTotals.push({ name: product.name, quantity: soldQuantity });
  });

  // Best selling products first; the screens show only the top few.
  productTotals.sort((first, second) => second.quantity - first.quantity);

  const totalValue = dayRows.reduce((sum, row) => sum + row.value, 0);
  const totalItems = dayRows.reduce((sum, row) => sum + row.items, 0);
  const bestDay = dayRows.reduce((best, row) => (row.items > best.items ? row : best), dayRows[0]);

  return {
    from: totals.from,
    to: totals.to,
    days: dayRows.length,
    dayRows: dayRows,
    topProducts: productTotals.filter((product) => product.quantity > 0).slice(0, 5),
    totalValue: totalValue,
    totalItems: totalItems,
    bestDay: bestDay
  };
}
