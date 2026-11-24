// Test helper: build fake sales data and dates so the tests stay short.
// This file has no ".test.js" in its name, so Jest does not run it on its own.

// A fixed "today" for every test, so results never change from day to day.
const TODAY = new Date('2026-11-26T00:00:00.000Z');

// Make a list with the same value repeated, for steady-seller tests.
function repeat(value, times) {
  const list = [];
  for (let index = 0; index < times; index++) {
    list.push(value);
  }
  return list;
}

// The day key ("2026-11-26") of a day n days before today.
function daysBeforeToday(daysAgo) {
  const date = new Date(TODAY);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

// Turn a list of daily quantities into sale records, oldest day first.
// A null entry means "no sale record at all that day".
function buildRecordsForLastDays(quantities) {
  const records = [];
  const totalDays = quantities.length;

  for (let index = 0; index < totalDays; index++) {
    const quantity = quantities[index];
    if (quantity === null || quantity === undefined) {
      continue;
    }
    records.push({
      date: daysBeforeToday(totalDays - 1 - index),
      qty: quantity
    });
  }

  return records;
}

// The day keys that the same list of quantities covers, oldest day first.
function buildDayKeysForLastDays(quantities) {
  const dayKeys = [];
  const totalDays = quantities.length;
  for (let index = 0; index < totalDays; index++) {
    dayKeys.push(daysBeforeToday(totalDays - 1 - index));
  }
  return dayKeys;
}

module.exports = { TODAY, repeat, daysBeforeToday, buildRecordsForLastDays, buildDayKeysForLastDays };
