// Tests for "what time is it for this shop?" and "is it time to send?".

const {
  computeStoreLocalClock,
  isWithinAlertWindow,
  minutesOfDayFromHHMM
} = require('../alertClock');

describe('minutesOfDayFromHHMM', () => {
  test('turns 07:30 into minutes', () => {
    expect(minutesOfDayFromHHMM('07:30')).toBe(450);
  });

  test('accepts a single digit hour', () => {
    expect(minutesOfDayFromHHMM('7:05')).toBe(425);
  });

  test('returns null for nonsense', () => {
    expect(minutesOfDayFromHHMM('tea time')).toBeNull();
  });

  test('returns null for an impossible time', () => {
    expect(minutesOfDayFromHHMM('25:00')).toBeNull();
  });
});

describe('computeStoreLocalClock', () => {
  test('reads the day and time in the shop time zone', () => {
    // 02:00 UTC is 07:30 in Asia/Kolkata (+5:30)
    const clock = computeStoreLocalClock(new Date('2026-11-26T02:00:00.000Z'), 'Asia/Kolkata');
    expect(clock.dateKey).toBe('2026-11-26');
    expect(clock.timeKey).toBe('7:30');
    expect(clock.minutesOfDay).toBe(450);
  });

  test('a late UTC evening is already tomorrow in India', () => {
    const clock = computeStoreLocalClock(new Date('2026-11-26T20:00:00.000Z'), 'Asia/Kolkata');
    expect(clock.dateKey).toBe('2026-11-27');
  });

  test('does not crash when the time zone name is unknown', () => {
    const clock = computeStoreLocalClock(new Date('2026-11-26T02:00:00.000Z'), 'Mars/Olympus');
    expect(typeof clock.dateKey).toBe('string');
    expect(clock.dateKey).toHaveLength(10);
  });
});

describe('isWithinAlertWindow', () => {
  test('is true inside the window', () => {
    expect(isWithinAlertWindow({ minutesOfDay: 455 }, '07:30', 30)).toBe(true);
  });

  test('is true exactly at the start', () => {
    expect(isWithinAlertWindow({ minutesOfDay: 450 }, '07:30', 30)).toBe(true);
  });

  test('is false one minute before', () => {
    expect(isWithinAlertWindow({ minutesOfDay: 449 }, '07:30', 30)).toBe(false);
  });

  test('is false once the window has closed', () => {
    expect(isWithinAlertWindow({ minutesOfDay: 480 }, '07:30', 30)).toBe(false);
  });

  test('is false when the alert time cannot be read', () => {
    expect(isWithinAlertWindow({ minutesOfDay: 450 }, 'later', 30)).toBe(false);
  });
});
