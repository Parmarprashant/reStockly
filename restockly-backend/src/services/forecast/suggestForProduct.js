// Build ONE ReorderSuggestion for ONE product.
// This file only calls the small calculators and puts their answers together,
// so it reads like a recipe.

const config = require('../../config/env');
const { buildDailySeries } = require('./buildDailySeries');
const {
  calculateMean,
  calculateStandardDeviation,
  calculateEwma,
  calculateCoefficientOfVariation,
  roundToTwoDecimals
} = require('./statistics');
const { computeSafetyStock, computeReorderPoint } = require('./computeReorderPoint');
const { computeSuggestedQuantity } = require('./computeSuggestedQuantity');
const { applySafetyCaps } = require('./applySafetyCaps');
const { describeUrgency } = require('./describeUrgency');
const { decideConfidence } = require('./decideConfidence');
const { getSeasonalMultiplier } = require('../season/getSeasonalMultiplier');
const { DEFAULT_GUJARAT_CALENDAR } = require('../season/seasonCalendar');

// A week or more of sales days and we trust the trend, not just the average.
const MIN_DAYS_FOR_TREND = 7;

// Settings come from .env, and a caller (or a test) may override any of them.
const DEFAULT_SETTINGS = {
  windowDays: config.forecastWindowDays,
  ewmaAlpha: config.forecastEwmaAlpha,
  zScore: config.safetyStockZ,
  reviewPeriodDays: config.forecastReviewPeriodDays,
  defaultLeadTimeDays: config.forecastDefaultLeadTimeDays,
  // Festival/season multipliers (Phase 6d). Off unless .env turns them on, so
  // the plain numbers never change by surprise.
  seasonsEnabled: config.seasonalMultipliersEnabled,
  // Leave null to use the seeded Gujarat calendar, or pass your own rows.
  seasonCalendar: null
};

// How long the supplier takes. Missing supplier means we assume the default.
function resolveLeadTimeDays(supplier, defaultLeadTimeDays) {
  if (supplier && supplier.leadTimeDays !== undefined && supplier.leadTimeDays !== null) {
    return Number(supplier.leadTimeDays);
  }
  return defaultLeadTimeDays;
}

// Which day does the order we are placing actually cover? We look at the MIDDLE
// of the upcoming period, not today, because a Diwali order is placed a week or
// two BEFORE Diwali, and we want the festival rush to count.
function resolveForecastDate(today, periodDays) {
  const base = today instanceof Date ? new Date(today.getTime()) : new Date();
  const offset = Math.floor((Number(periodDays) || 0) / 2);
  base.setDate(base.getDate() + offset);
  return base;
}

// Build the full suggestion.
// input: { product, supplier, saleRecords, stockoutDays, firstAvailableDate,
//          today, settings }
function suggestForProduct(input) {
  const settings = Object.assign({}, DEFAULT_SETTINGS, input.settings || {});
  const product = input.product;
  const supplier = input.supplier || null;

  const dailyRows = buildDailySeries({
    saleRecords: input.saleRecords,
    stockoutDays: input.stockoutDays,
    firstAvailableDate: input.firstAvailableDate,
    windowDays: settings.windowDays,
    today: input.today
  });

  // Days when the shelf was empty are left out: a zero there means "could not
  // sell", not "nobody wanted it". Leaving them out works out the same as
  // assuming those days would have sold the usual amount.
  const usableRows = dailyRows.filter((row) => row.isCensored === false);
  const usableDays = usableRows.length;
  const dailyQuantities = usableRows.map((row) => row.qty);

  const simpleAverage = calculateMean(dailyQuantities);
  const standardDeviation = calculateStandardDeviation(dailyQuantities);
  const jumpiness = calculateCoefficientOfVariation(simpleAverage, standardDeviation);

  // With enough days we follow the trend; with very little data the trend is
  // noise, so we fall back to the simple average.
  const averageDailySales =
    usableDays >= MIN_DAYS_FOR_TREND
      ? calculateEwma(dailyQuantities, settings.ewmaAlpha)
      : simpleAverage;

  const currentStock = Number(product.currentStock) || 0;
  const unitCost = Number(product.costPrice) || 0;
  const packSize = Number(product.packSize) > 0 ? Number(product.packSize) : 1;
  const leadTimeDays = resolveLeadTimeDays(supplier, settings.defaultLeadTimeDays);
  const minOrderValue = supplier ? Number(supplier.minOrderValue) || 0 : 0;

  // Festival/season multiplier (Phase 6d). When the switch is off this is
  // exactly 1, so the numbers below stay identical to before.
  const seasonal = settings.seasonsEnabled
    ? getSeasonalMultiplier({
        date: resolveForecastDate(input.today, leadTimeDays + settings.reviewPeriodDays),
        category: product.category,
        calendar: settings.seasonCalendar || DEFAULT_GUJARAT_CALENDAR
      })
    : { multiplier: 1, seasons: [] };

  // The rate we actually plan against: the observed rate lifted by the season.
  const plannedDailySales = averageDailySales * seasonal.multiplier;

  const safetyStock = computeSafetyStock(standardDeviation, leadTimeDays, settings.zScore);
  const reorderPoint = computeReorderPoint(plannedDailySales, leadTimeDays, safetyStock);
  const daysOfStockLeft = plannedDailySales > 0 ? currentStock / plannedDailySales : null;

  const quantityPlan = computeSuggestedQuantity({
    avgDailySales: plannedDailySales,
    leadTimeDays: leadTimeDays,
    reviewPeriodDays: settings.reviewPeriodDays,
    safetyStock: safetyStock,
    currentStock: currentStock,
    packSize: packSize,
    unitCost: unitCost,
    minOrderValue: minOrderValue
  });

  // Safety caps sit ON TOP of the forecast maths: they can only make an order
  // smaller (or round it to whole packs), never bigger. The maths above is
  // untouched, so the numbers only change when there is a real reason.
  const capResult = applySafetyCaps({
    suggestedQty: quantityPlan.suggestedQty,
    avgDailySales: plannedDailySales,
    currentStock: currentStock,
    reorderPoint: reorderPoint,
    usableDays: usableDays,
    shelfLifeDays: product.shelfLifeDays,
    packSize: packSize
  });

  const urgencyDescription = describeUrgency({
    avgDailySales: plannedDailySales,
    currentStock: currentStock,
    leadTimeDays: leadTimeDays,
    daysOfStockLeft: daysOfStockLeft,
    reorderPoint: reorderPoint
  });

  // Confidence is about how good the OBSERVED data is, so it uses the raw rate,
  // never the season-lifted one.
  const confidence = decideConfidence({
    usableDays: usableDays,
    coefficientOfVariation: jumpiness,
    avgDailySales: averageDailySales
  });

  let reason = urgencyDescription.reason;
  if (confidence === 'low' && usableDays > 0) {
    reason = reason + ' Only ' + usableDays + ' day(s) of sales data, so this is a rough guess.';
  }
  if (seasonal.seasons.length > 0) {
    reason =
      reason + ' Season: ' + seasonal.seasons.join(', ') + ' (about x' +
      roundToTwoDecimals(seasonal.multiplier) + ' usual demand).';
  }
  // Add a sentence for every safety cap that actually reduced the order.
  for (const capReason of capResult.reasons) {
    reason = reason + ' ' + capReason;
  }

  return {
    productId: String(product.id || product._id),
    productName: product.name,
    unit: product.unit || 'piece',
    supplierId: product.supplierId ? String(product.supplierId) : null,
    supplierName: supplier ? supplier.name : null,
    minOrderValue: minOrderValue,
    currentStock: currentStock,
    avgDailySales: roundToTwoDecimals(averageDailySales),
    plannedDailySales: roundToTwoDecimals(plannedDailySales),
    seasonalMultiplier: roundToTwoDecimals(seasonal.multiplier),
    seasons: seasonal.seasons,
    standardDeviation: roundToTwoDecimals(standardDeviation),
    daysOfStockLeft: daysOfStockLeft === null ? null : roundToTwoDecimals(daysOfStockLeft),
    leadTimeDays: leadTimeDays,
    safetyStock: roundToTwoDecimals(safetyStock),
    reorderPoint: roundToTwoDecimals(reorderPoint),
    suggestedQty: capResult.suggestedQty,
    estimatedCost: roundToTwoDecimals(capResult.suggestedQty * unitCost),
    packSize: packSize,
    usableSalesDays: usableDays,
    daysOfData: usableDays,
    urgency: urgencyDescription.urgency,
    reasonKey: urgencyDescription.reasonKey,
    reason: reason,
    confidence: confidence
  };
}

module.exports = { suggestForProduct, DEFAULT_SETTINGS };
