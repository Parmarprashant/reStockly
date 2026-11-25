// Tests for the daily alert job, using fake dependencies only.
// No cron, no MongoDB, no network: we hand the job made-up objects and check
// exactly what it decided to do.

const { runDailyAlertJob } = require('../dailyAlert.job');

// Due: 02:00 UTC is 07:30 in Asia/Kolkata.
const NOW_DUE = new Date('2026-11-26T02:00:00.000Z');
// Not due: 06:00 UTC is 11:30 in Asia/Kolkata.
const NOW_NOT_DUE = new Date('2026-11-26T06:00:00.000Z');

// A very short wait setting so failing tests run at full speed.
const FAST_SETTINGS = { retryDelayMs: 0 };

function buildStore(overrides) {
  return Object.assign(
    {
      id: 'store1',
      name: 'Sharma Kirana',
      timezone: 'Asia/Kolkata',
      alertTime: '07:30',
      alertsEnabled: true,
      pushTokens: ['token1']
    },
    overrides
  );
}

function buildDeps(overrides) {
  const logs = [];
  const calls = { deliver: 0 };

  const deps = {
    logs,
    calls,
    listStores: async () => [buildStore()],
    findLog: async (storeId, dateKey) =>
      logs.find((log) => log.storeId === storeId && log.localDateKey === dateKey) || null,
    upsertLog: async (data) => {
      const log = Object.assign({ status: 'pending' }, data);
      logs.push(log);
      return log;
    },
    updateLog: async (log, changes) => {
      Object.assign(log, changes);
      return log;
    },
    loadOwner: async () => ({ phone: '9999999999', language: 'en' }),
    buildSuggestions: async () => [
      { productName: 'Tata Salt', suggestedQty: 36, unit: 'packet', currentStock: 5 }
    ],
    writeMessage: async () => ({
      message: 'Hello!\n- Tata Salt: 36 packet',
      source: 'gemini',
      problems: []
    }),
    deliver: async () => {
      calls.deliver = calls.deliver + 1;
      return { status: 'sent', channel: 'push', error: '' };
    }
  };

  return Object.assign(deps, overrides);
}

describe('runDailyAlertJob', () => {
  test('does nothing when it is not the shop alert time', async () => {
    const deps = buildDeps();
    const results = await runDailyAlertJob({ now: NOW_NOT_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('not-time');
    expect(deps.logs).toHaveLength(0);
  });

  test('sends the alert when the shop is due, and records it', async () => {
    const deps = buildDeps();
    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('sent');
    expect(deps.logs).toHaveLength(1);
    expect(deps.logs[0].status).toBe('sent');
    expect(deps.logs[0].message).toContain('Tata Salt');
    expect(deps.logs[0].itemCount).toBe(1);
  });

  test('respects the shopkeeper turning alerts off', async () => {
    const deps = buildDeps({ listStores: async () => [buildStore({ alertsEnabled: false })] });
    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('opted-out');
    expect(deps.logs).toHaveLength(0);
  });

  test('is idempotent: a second run on the same day sends nothing', async () => {
    const deps = buildDeps();
    deps.logs.push({ storeId: 'store1', localDateKey: '2026-11-26', status: 'sent', attempts: 1 });

    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('already-sent');
    expect(deps.calls.deliver).toBe(0);
    expect(deps.logs).toHaveLength(1);
  });

  test('sends nothing when no item needs ordering', async () => {
    const deps = buildDeps({
      buildSuggestions: async () => [
        { productName: 'Sugar', suggestedQty: 0, unit: 'kg', currentStock: 50 }
      ]
    });
    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('nothing-to-order');
    expect(deps.logs[0].status).toBe('skipped');
    expect(deps.calls.deliver).toBe(0);
  });

  test('records a failure when delivery never works', async () => {
    const deps = buildDeps();
    // Count the tries as well, so we can prove the retry really happened.
    deps.deliver = async () => {
      deps.calls.deliver = deps.calls.deliver + 1;
      return { status: 'failed', channel: 'push', error: 'offline' };
    };

    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('failed');
    expect(deps.logs[0].status).toBe('failed');
    expect(deps.logs[0].error).toBe('offline');
    // one try, then the retry
    expect(deps.calls.deliver).toBe(2);
  });

  test('gives up once the attempt limit is reached', async () => {
    const deps = buildDeps();
    deps.logs.push({ storeId: 'store1', localDateKey: '2026-11-26', status: 'failed', attempts: 3 });

    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('gave-up');
    expect(deps.calls.deliver).toBe(0);
  });

  test('one shop failing does not stop the next shop', async () => {
    const storeOne = buildStore({ id: 'store1' });
    const storeTwo = buildStore({ id: 'store2', name: 'Verma Store' });
    const deps = buildDeps({
      listStores: async () => [storeOne, storeTwo],
      buildSuggestions: async (store) => {
        if (store.id === 'store1') {
          throw new Error('sales table missing');
        }
        return [{ productName: 'Amul Milk', suggestedQty: 12, unit: 'litre', currentStock: 4 }];
      }
    });

    const results = await runDailyAlertJob({ now: NOW_DUE, deps, settings: FAST_SETTINGS });

    expect(results[0].action).toBe('failed');
    expect(results[0].error).toBe('sales table missing');
    expect(results[1].action).toBe('sent');
  });
});
