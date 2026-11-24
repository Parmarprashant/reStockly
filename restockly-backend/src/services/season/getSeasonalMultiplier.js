// Work out how much busier than usual one date is, for one product category.
// Why: sales do not stay flat all year. Diwali sweets, summer cold drinks and
// the wedding season push demand up; the monsoon pushes ice cream down. The
// forecast multiplies its normal daily-sales guess by this number so the order
// quantity is right for the season we are ordering FOR.

const { DEFAULT_GUJARAT_CALENDAR } = require('./seasonCalendar');

// Never let this maths run away. Even a big festival should not more than
// quadruple a forecast, and nothing should be cut below a quarter.
const MIN_COMBINED_MULTIPLIER = 0.25;
const MAX_COMBINED_MULTIPLIER = 4;

// Turn "MM-DD" into one comparable number, for example "11-15" into 1115.
// One number is all we need to check date windows, even across New Year.
function toMonthDayNumber(monthDay) {
  if (typeof monthDay !== 'string') {
    return null;
  }
  const parts = monthDay.split('-');
  if (parts.length !== 2) {
    return null;
  }
  const month = Number(parts[0]);
  const day = Number(parts[1]);
  if (!month || !day) {
    return null;
  }
  return month * 100 + day;
}

// Is a date inside a window? When the start is AFTER the end the window wraps
// past New Year, for example "11-16" to "02-28".
function isInsideWindow(value, start, end) {
  if (value === null || start === null || end === null) {
    return false;
  }
  if (start <= end) {
    return value >= start && value <= end;
  }
  return value >= start || value <= end;
}

// Every calendar row that applies to this date and this category.
// input: { date, category, calendar } - calendar is optional.
function getActiveSeasons(input) {
  const calendar = input.calendar || DEFAULT_GUJARAT_CALENDAR;
  const category = String(input.category || '').trim();
  const date = input.date instanceof Date ? input.date : new Date();
  const monthDayValue = (date.getMonth() + 1) * 100 + date.getDate();
  const year = date.getFullYear();

  return calendar.filter((row) => {
    // "all" rows apply to every product; other rows need the product's own
    // category to match exactly.
    const categoryMatches =
      row.category === 'all' || (category !== '' && row.category === category);
    if (!categoryMatches) {
      return false;
    }
    // A row with a year only applies in that year.
    if (row.year && row.year !== year) {
      return false;
    }
    return isInsideWindow(
      monthDayValue,
      toMonthDayNumber(row.startMonthDay),
      toMonthDayNumber(row.endMonthDay)
    );
  });
}

// The single number the forecast multiplies by, plus the names of the seasons
// that produced it, so the app can explain "why is this bigger?".
// No matching rows means 1, which leaves the forecast exactly as it was.
function getSeasonalMultiplier(input) {
  const activeRows = getActiveSeasons(input || {});

  let multiplier = 1;
  const seasonNames = [];
  for (const row of activeRows) {
    const value = Number(row.multiplier);
    if (value > 0) {
      multiplier = multiplier * value;
    }
    if (seasonNames.indexOf(row.name) === -1) {
      seasonNames.push(row.name);
    }
  }

  if (multiplier > MAX_COMBINED_MULTIPLIER) {
    multiplier = MAX_COMBINED_MULTIPLIER;
  }
  if (multiplier < MIN_COMBINED_MULTIPLIER) {
    multiplier = MIN_COMBINED_MULTIPLIER;
  }

  return { multiplier: multiplier, seasons: seasonNames };
}

module.exports = {
  getSeasonalMultiplier,
  getActiveSeasons,
  toMonthDayNumber,
  isInsideWindow,
  MIN_COMBINED_MULTIPLIER,
  MAX_COMBINED_MULTIPLIER
};
