// The daily alert job: every morning, tell each shopkeeper what to order.
// Why the job only calls functions it is HANDED (the "deps" object): it keeps
// all the tricky logic - idempotency, retries, opt-out - in one small file that
// can be tested with fakes, with no database, no cron and no network involved.
// The real database and Gemini wiring is finished once the Sales model exists.

const cron = require('node-cron');
const config = require('../config/env');
const { computeStoreLocalClock, isWithinAlertWindow } = require('./alertClock');

const ALERT_JOB_NAME = 'restockly-daily-alert';
// Wake up every 10 minutes and check which shops are due. Easy to reason about
// and safe across restarts, unlike one exact "fire at 7:30" timer.
const DEFAULT_SCHEDULE = '*/10 * * * *';

// Wait a moment between delivery tries. Short, because the shopkeeper is waiting.
function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Settings come from .env, but a test may want different numbers.
function defaultSettings() {
  return {
    windowMinutes: config.alertWindowMinutes,
    maxAttempts: config.maxAlertAttempts,
    maxDeliverTries: 2,
    retryDelayMs: 300
  };
}

// Try delivery a few times, because a phone with no signal often works on the
// second try. We stop as soon as one try succeeds.
async function deliverWithRetry(input, settings) {
  let lastResult = null;
  for (let tryNumber = 1; tryNumber <= settings.maxDeliverTries; tryNumber++) {
    lastResult = await input.deliver(input.payload);
    if (lastResult.status !== 'failed') {
      return lastResult;
    }
    if (tryNumber < settings.maxDeliverTries) {
      await wait(settings.retryDelayMs);
    }
  }
  return lastResult;
}

// Handle ONE shop. Returns a tiny result saying what happened, which is handy
// in logs and in tests.
async function processStore(store, ctx) {
  const storeId = String(store.id || store._id);
  const clock = computeStoreLocalClock(ctx.now, store.timezone);

  if (isWithinAlertWindow(clock, store.alertTime, ctx.settings.windowMinutes) === false) {
    return { storeId, action: 'not-time' };
  }
  if (store.alertsEnabled === false) {
    return { storeId, action: 'opted-out' };
  }

  // Idempotency: have we already finished today for this shop?
  const existing = await ctx.deps.findLog(storeId, clock.dateKey);
  if (existing && existing.status === 'sent') {
    return { storeId, action: 'already-sent' };
  }
  if (existing && existing.attempts >= ctx.settings.maxAttempts) {
    return { storeId, action: 'gave-up' };
  }

  // Claim the day BEFORE sending, so a crash cannot cause a second alert.
  const attempts = (existing ? existing.attempts : 0) + 1;
  const log = await ctx.deps.upsertLog({ storeId, localDateKey: clock.dateKey, attempts, status: 'pending' });

  try {
    const owner = await ctx.deps.loadOwner(store);
    const language = (owner && owner.language) || 'en';
    const suggestions = await ctx.deps.buildSuggestions(store);
    const toOrder = suggestions.filter((item) => item.suggestedQty > 0);

    if (toOrder.length === 0) {
      await ctx.deps.updateLog(log, { status: 'skipped', channel: 'none', message: '', itemCount: 0 });
      return { storeId, action: 'nothing-to-order' };
    }

    const written = await ctx.deps.writeMessage({
      storeName: store.name,
      language,
      suggestions: toOrder,
      dateKey: clock.dateKey
    });

    const result = await deliverWithRetry(
      {
        deliver: ctx.deps.deliver,
        payload: { store, owner, message: written.message, dateKey: clock.dateKey }
      },
      ctx.settings
    );

    const delivered = result.status === 'sent';
    await ctx.deps.updateLog(log, {
      status: delivered ? 'sent' : 'failed',
      channel: result.channel || 'none',
      message: written.message,
      itemCount: toOrder.length,
      error: result.error || ''
    });
    return { storeId, action: delivered ? 'sent' : 'failed', channel: result.channel, source: written.source };
  } catch (error) {
    await ctx.deps.updateLog(log, { status: 'failed', error: error.message });
    return { storeId, action: 'failed', error: error.message };
  }
}

// Walk every shop and process the ones that are due. One shop failing must
// never stop the others, which is why processStore never throws.
async function runDailyAlertJob(input) {
  const ctx = {
    now: input.now || new Date(),
    deps: input.deps,
    settings: Object.assign(defaultSettings(), input.settings || {})
  };

  const stores = await ctx.deps.listStores();
  const results = [];
  for (const store of stores) {
    results.push(await processStore(store, ctx));
  }

  const sentCount = results.filter((result) => result.action === 'sent').length;
  console.log('[ReStockly] Daily alert job: ' + sentCount + ' sent out of ' + stores.length + ' shops.');
  return results;
}

// Register the cron task. Kept separate so tests can call runDailyAlertJob
// directly and never start a real timer.
function startDailyAlertJob(options) {
  const schedule = options.schedule || DEFAULT_SCHEDULE;
  return cron.schedule(
    schedule,
    () => {
      runDailyAlertJob({ deps: options.deps, settings: options.settings }).catch((error) => {
        console.error('[ReStockly] Daily alert job crashed: ' + error.message);
      });
    },
    { name: ALERT_JOB_NAME }
  );
}

module.exports = { ALERT_JOB_NAME, DEFAULT_SCHEDULE, runDailyAlertJob, startDailyAlertJob, processStore };

