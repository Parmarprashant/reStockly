// The season service's front door.
// Why: the forecast and (later) the routes should require ONE file, not three.
// Nothing here touches MongoDB or the AI, which is what keeps it easy to test.

const { DEFAULT_GUJARAT_CALENDAR, KNOWN_CATEGORIES } = require('./seasonCalendar');
const { getSeasonalMultiplier, getActiveSeasons } = require('./getSeasonalMultiplier');

module.exports = {
  DEFAULT_GUJARAT_CALENDAR,
  KNOWN_CATEGORIES,
  getSeasonalMultiplier,
  getActiveSeasons
};
