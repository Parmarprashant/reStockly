// Plain maths helpers used by the forecast.
// Why a separate file: these four functions are the only "statistics" in
// ReStockly, so keeping them together makes them easy to check and re-use.

// The simple average: add everything up and divide by how many there are.
function calculateMean(numbers) {
  if (numbers.length === 0) {
    return 0;
  }
  let total = 0;
  for (const number of numbers) {
    total = total + number;
  }
  return total / numbers.length;
}

// How much the daily numbers wander around their average.
// We use the "sample" version (divide by count - 1) because our sales days are
// a sample of all possible days. One number is not enough, so we return 0.
function calculateStandardDeviation(numbers) {
  if (numbers.length < 2) {
    return 0;
  }
  const mean = calculateMean(numbers);
  let sumOfSquares = 0;
  for (const number of numbers) {
    sumOfSquares = sumOfSquares + Math.pow(number - mean, 2);
  }
  return Math.sqrt(sumOfSquares / (numbers.length - 1));
}

// Exponentially Weighted Moving Average: like an average, but yesterday counts
// more than last month. That matters for a shop, where sales habits change.
// The smoothing factor (0 to 1) decides how quickly the trend follows new days.
// We seed with the first day, the standard simple approach.
function calculateEwma(numbers, smoothingFactor) {
  if (numbers.length === 0) {
    return 0;
  }
  let weightedAverage = numbers[0];
  for (let index = 1; index < numbers.length; index++) {
    weightedAverage =
      smoothingFactor * numbers[index] + (1 - smoothingFactor) * weightedAverage;
  }
  return weightedAverage;
}

// Coefficient of variation: standard deviation divided by the average.
// It answers "are sales steady or jumpy?" in a size-independent way.
// 0.2 means very steady, 1.5 means very jumpy.
function calculateCoefficientOfVariation(mean, standardDeviation) {
  if (mean <= 0) {
    return 0;
  }
  return standardDeviation / mean;
}

// Keep only two decimal places, so numbers look tidy in the app.
function roundToTwoDecimals(number) {
  if (!Number.isFinite(number)) {
    return number;
  }
  return Math.round(number * 100) / 100;
}

module.exports = {
  calculateMean,
  calculateStandardDeviation,
  calculateEwma,
  calculateCoefficientOfVariation,
  roundToTwoDecimals
};

