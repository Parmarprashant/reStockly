// The starting festival and season calendar for a Gujarat kirana shop.
// Why it is a plain list and not code: the app will later let the shopkeeper
// EDIT these rows on screen. Keeping them as data means that screen only has to
// load and save rows; the maths never has to change.
//
// Each row says: "for this category, between these two dates, multiply the
// expected daily sales by this number".
//   category : 'all' means every product. Anything else must match the
//              product's own category, for example 'sweets' or 'beverages'.
//   startMonthDay / endMonthDay : "MM-DD". If the start is LATER in the year
//              than the end, the window wraps around New Year (see the wedding
//              season rows below).
//   year     : null means "repeats every year". Set a year (for example 2026)
//              only for a festival whose date moves and you know the exact
//              dates for. The seed values below are safe, repeating windows.

// The categories the app uses for products. Keeping the list in one place stops
// typos in a product from silently switching a multiplier off.
const KNOWN_CATEGORIES = [
  'grocery',
  'snacks',
  'beverages',
  'sweets',
  'dry_fruits',
  'oil_ghee',
  'pooja',
  'ice_cream',
  'dairy',
  'personal_care'
];

// Gujarat defaults. Windows are deliberately a little wide: festivals such as
// Diwali and Navratri move each year, so a window covers the whole shopping
// period instead of one exact day.
const DEFAULT_GUJARAT_CALENDAR = [
  // Diwali: the biggest shopping period of the year.
  { key: 'diwali-general', name: 'Diwali', category: 'all', startMonthDay: '10-15', endMonthDay: '11-15', multiplier: 1.2, year: null },
  { key: 'diwali-sweets', name: 'Diwali sweets', category: 'sweets', startMonthDay: '10-15', endMonthDay: '11-15', multiplier: 2.5, year: null },
  { key: 'diwali-dryfruits', name: 'Diwali dry fruits', category: 'dry_fruits', startMonthDay: '10-15', endMonthDay: '11-15', multiplier: 3, year: null },
  { key: 'diwali-pooja', name: 'Diwali pooja', category: 'pooja', startMonthDay: '10-15', endMonthDay: '11-15', multiplier: 3, year: null },

  // Navratri: nine nights of fasting, dancing and snacks.
  { key: 'navratri-general', name: 'Navratri', category: 'all', startMonthDay: '09-20', endMonthDay: '10-12', multiplier: 1.15, year: null },
  { key: 'navratri-snacks', name: 'Navratri snacks', category: 'snacks', startMonthDay: '09-20', endMonthDay: '10-12', multiplier: 1.8, year: null },

  // Uttarayan (Makar Sankranti): kite festival with sweets and dry fruits.
  { key: 'uttarayan-general', name: 'Uttarayan', category: 'all', startMonthDay: '01-10', endMonthDay: '01-16', multiplier: 1.2, year: null },
  { key: 'uttarayan-sweets', name: 'Uttarayan sweets', category: 'sweets', startMonthDay: '01-10', endMonthDay: '01-16', multiplier: 2, year: null },

  // Eid: a movable festival, so this window is an approximation to be edited.
  { key: 'eid-general', name: 'Eid', category: 'all', startMonthDay: '03-25', endMonthDay: '04-10', multiplier: 1.15, year: null },
  { key: 'eid-sweets', name: 'Eid sweets', category: 'sweets', startMonthDay: '03-25', endMonthDay: '04-10', multiplier: 2, year: null },

  // Summer: cold drinks and ice cream fly off the shelf.
  { key: 'summer-beverages', name: 'Summer', category: 'beverages', startMonthDay: '04-01', endMonthDay: '06-15', multiplier: 2.5, year: null },
  { key: 'summer-icecream', name: 'Summer', category: 'ice_cream', startMonthDay: '03-15', endMonthDay: '06-30', multiplier: 3, year: null },

  // Monsoon: cooler weather, so both of the above calm down.
  { key: 'monsoon-beverages', name: 'Monsoon', category: 'beverages', startMonthDay: '07-01', endMonthDay: '09-15', multiplier: 0.7, year: null },
  { key: 'monsoon-icecream', name: 'Monsoon', category: 'ice_cream', startMonthDay: '07-01', endMonthDay: '09-15', multiplier: 0.5, year: null },

  // School reopening: notebooks, snacks and lunch-box items go up a little.
  { key: 'school-general', name: 'School reopening', category: 'all', startMonthDay: '06-01', endMonthDay: '06-20', multiplier: 1.1, year: null },

  // Wedding season: a long, quiet lift across winter, and a big one for gifts.
  { key: 'wedding-general', name: 'Wedding season', category: 'all', startMonthDay: '11-16', endMonthDay: '02-28', multiplier: 1.1, year: null },
  { key: 'wedding-dryfruits', name: 'Wedding season', category: 'dry_fruits', startMonthDay: '11-16', endMonthDay: '02-28', multiplier: 1.8, year: null }
];

module.exports = { DEFAULT_GUJARAT_CALENDAR, KNOWN_CATEGORIES };
