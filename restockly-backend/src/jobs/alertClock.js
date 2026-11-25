// Work out "what time is it for THIS shop?".
// Why: the server may run in one country while the shop is in another. A shop
// in India must get its 7:30 AM alert at 7:30 AM in India, not 7:30 AM server
// time. We use Node's built-in time zone support, so no extra library is needed.

// How many minutes into the day "07:30" means (450). Returns null if unreadable.
function minutesOfDayFromHHMM(text) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(text || '').trim());
  if (!match) {
    return null;
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) {
    return null;
  }
  return hour * 60 + minute;
}

// Read the clock in the shop's own time zone.
// Returns { dateKey: '2026-11-26', minutesOfDay: 450, timeKey: '7:30' }.
function computeStoreLocalClock(now, timezone) {
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });
  } catch (error) {
    // An unknown time zone name must not crash the whole job.
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });
  }

  const parts = formatter.formatToParts(now);
  function readPart(type) {
    const found = parts.find((part) => part.type === type);
    return found ? found.value : '00';
  }

  const year = readPart('year');
  const month = readPart('month');
  const day = readPart('day');
  const hour = Number(readPart('hour'));
  const minute = Number(readPart('minute'));

  return {
    dateKey: year + '-' + month + '-' + day,
    minutesOfDay: hour * 60 + minute,
    timeKey: hour + ':' + String(minute).padStart(2, '0')
  };
}

// Is it time to send? True when the shop's clock is inside the window that
// starts at alertTime. A window is used (not an exact minute) so that a server
// restart or a slow minute never makes a shop miss its alert completely.
function isWithinAlertWindow(clock, alertTime, windowMinutes) {
  const start = minutesOfDayFromHHMM(alertTime);
  if (start === null) {
    return false;
  }
  const width = Number(windowMinutes) > 0 ? Number(windowMinutes) : 30;
  return clock.minutesOfDay >= start && clock.minutesOfDay < start + width;
}

module.exports = { computeStoreLocalClock, isWithinAlertWindow, minutesOfDayFromHHMM };
