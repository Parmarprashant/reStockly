// Turn raw sale records into ONE row per calendar day, oldest day first.
// Why: forecasting needs a regular daily rhythm. A missing day is not "no
// information", it is "sold nothing that day", which is real information, so we
// fill the gap with 0.

// Turn any date into "2026-11-26". Returns null for a date we cannot read.
function toDayKey(date) {
  const parsedDate = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }
  // UTC keeps the same day no matter which time zone the server runs in.
  return parsedDate.toISOString().slice(0, 10);
}

// Midnight of that day, in UTC, so all day arithmetic is exact.
function startOfDay(date) {
  const parsedDate = date instanceof Date ? date : new Date(date);
  return new Date(
    Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate())
  );
}

// Build the daily rows.
// saleRecords  - [{ date, qty }] real sales, any order
// stockoutDays - ['2026-11-20'] days the shelf was empty (see isCensored below)
// firstAvailableDate - the product did not exist before this day, so earlier
//                      days must not be counted as zero-sales days
function buildDailySeries(input) {
  const saleRecords = input.saleRecords || [];
  const stockoutDays = input.stockoutDays || [];
  const windowDays = input.windowDays;
  const lastDay = startOfDay(input.today || new Date());

  // Add up several sales on the same day into one number.
  const salesByDayKey = {};
  for (const record of saleRecords) {
    const dayKey = toDayKey(record.date);
    if (dayKey === null) {
      continue;
    }
    salesByDayKey[dayKey] = (salesByDayKey[dayKey] || 0) + (Number(record.qty) || 0);
  }

  // The window looks back windowDays days and ends today.
  const firstDay = new Date(lastDay);
  firstDay.setUTCDate(firstDay.getUTCDate() - (windowDays - 1));

  if (input.firstAvailableDate) {
    const availableFrom = startOfDay(input.firstAvailableDate);
    if (availableFrom > firstDay) {
      firstDay.setTime(availableFrom.getTime());
    }
  }

  const isStockoutDay = {};
  for (const stockoutDay of stockoutDays) {
    isStockoutDay[toDayKey(stockoutDay)] = true;
  }

  const dailyRows = [];
  for (let cursor = new Date(firstDay); cursor <= lastDay; ) {
    const dayKey = toDayKey(cursor);
    const qty = salesByDayKey[dayKey] || 0;
    const wasOutOfStock = isStockoutDay[dayKey] === true;

    dailyRows.push({
      dayKey: dayKey,
      qty: qty,
      wasOutOfStock: wasOutOfStock,
      // Censored demand: the shelf was empty AND nothing sold, so this zero
      // tells us about our stock, not about what customers wanted.
      isCensored: wasOutOfStock && qty === 0
    });

    cursor = new Date(cursor);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dailyRows;
}

module.exports = { buildDailySeries, toDayKey, startOfDay };
