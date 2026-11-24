// Decide how much we trust this forecast.
// Why: a suggestion built from 3 days of sales must never look as solid as one
// built from a month. The app shows this to the shopkeeper as "rough guess".

// Fewer sales days than this and we call it a rough guess.
const MIN_DAYS_FOR_TRUST = 7;
// This many days, with steady sales, and we are comfortable.
const MIN_DAYS_FOR_HIGH_TRUST = 21;
// Sales that jump around more than this are hard to predict.
const MAX_JUMPINESS_FOR_HIGH_TRUST = 1;

// Return 'low', 'medium' or 'high'.
function decideConfidence(input) {
  const usableDays = input.usableDays;
  const jumpiness = input.coefficientOfVariation;
  const avgDailySales = input.avgDailySales;

  // A rate calculated from nothing but zeros cannot be trusted at all.
  if (avgDailySales <= 0) {
    return 'low';
  }

  // A new product, or a shop that has only just started using the app.
  if (usableDays < MIN_DAYS_FOR_TRUST) {
    return 'low';
  }

  if (usableDays >= MIN_DAYS_FOR_HIGH_TRUST && jumpiness <= MAX_JUMPINESS_FOR_HIGH_TRUST) {
    return 'high';
  }

  return 'medium';
}

module.exports = { decideConfidence };
