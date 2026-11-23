// This file is the ONE place where we read settings from the .env file.
// Why: if every file read process.env directly, a missing setting would be
// hard to find. Here we read everything once and give sensible fallbacks.

// Load the .env file into process.env. Must run before we read any setting.
require('dotenv').config();

// Turn the CORS_ORIGIN text into something the cors package understands.
// "*" means "allow every website", which is handy while developing.
const rawCorsOrigin = process.env.CORS_ORIGIN || '*';
const corsOrigin = rawCorsOrigin === '*' ? true : rawCorsOrigin.split(',').map((item) => item.trim());

// Build one small object with every setting the app needs.
const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/restockly',
  mongoRetrySeconds: Number(process.env.MONGO_RETRY_SECONDS) || 5,
  corsOrigin: corsOrigin,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || '',

  // Login token settings. The secret is the "signature ink": anyone who knows it
  // can create fake tokens, so it must be long, random and private.
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-only-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-only-refresh-secret',
  accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '30d',

  // Forecasting settings (Phase 4). These are plain numbers used by the
  // reorder maths, never by the AI. Change them in .env, not in the code.
  // windowDays: how many past days of sales we look at.
  forecastWindowDays: Number(process.env.FORECAST_WINDOW_DAYS) || 30,
  // ewmaAlpha: how quickly the trend follows new days (0 to 1). 0.3 is calm.
  forecastEwmaAlpha: Number(process.env.FORECAST_EWMA_ALPHA) || 0.3,
  // safetyStockZ: how safe we want to be against running out. 1.65 is about 95%.
  safetyStockZ: Number(process.env.SAFETY_STOCK_Z) || 1.65,
  // reviewPeriodDays: how often the shopkeeper re-orders (a week is common).
  forecastReviewPeriodDays: Number(process.env.FORECAST_REVIEW_PERIOD_DAYS) || 7,
  // defaultLeadTimeDays: used when a product has no supplier set yet.
  forecastDefaultLeadTimeDays: Number(process.env.FORECAST_DEFAULT_LEAD_TIME_DAYS) || 2,
  // Turn the festival/season multipliers (Phase 6d) on or off. "false" keeps the
  // forecast exactly as it was before seasons existed, which is the safe default.
  seasonalMultipliersEnabled: process.env.SEASONAL_MULTIPLIERS_ENABLED === 'true',

  // Daily alerts (Phase 5).
  // The master switch. "false" means the cron job does nothing at all, which is
  // the safe default until push tokens and Gemini are ready.
  alertsEnabled: process.env.ALERTS_ENABLED === 'true',
  // How wide the "send now" window is, in minutes. The job wakes up every 10
  // minutes, so a 30 minute window gives it up to three tries per store.
  alertWindowMinutes: Number(process.env.ALERT_WINDOW_MINUTES) || 30,
  // How many times we try one store's alert before giving up for the day.
  maxAlertAttempts: Number(process.env.MAX_ALERT_ATTEMPTS) || 3,
  // Used when a store has not chosen its own time zone.
  defaultTimezone: process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
  // WhatsApp Cloud API. Off until you fill these in and set ENABLED to true.
  whatsappEnabled: process.env.WHATSAPP_ENABLED === 'true',
  whatsappToken: process.env.WHATSAPP_TOKEN || '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || ''
};

// The fallback secrets above are fine for learning but must NEVER reach a real
// server. Warn loudly instead of failing silently.
if (config.nodeEnv === 'production' && config.jwtAccessSecret === 'dev-only-access-secret') {
  console.warn('[ReStockly] WARNING: JWT_ACCESS_SECRET is not set. Set a real value before going live.');
}

module.exports = config;

