// Try to deliver one alert, taking the best road available.
// Why: push notifications are free and instant, so we try them first. WhatsApp
// is the backup road for shopkeepers who do not use the app, and we only try it
// when Expo could not deliver. The job gets back one simple result either way.

const { sendExpoPush } = require('./expoPushSender');
const { sendWhatsAppText, isWhatsAppEnabled } = require('./whatsappSender');

// The short title shown at the top of the phone notification.
const ALERT_TITLE = 'ReStockly - today\'s order';

// Deliver the message for one shop.
// input: { store, owner, message, dateKey, senders }
// senders lets tests use fake senders instead of the real ones.
async function deliverAlert(input) {
  const store = input.store || {};
  const owner = input.owner || null;
  const senders = input.senders || {};
  const doExpoPush = senders.sendExpoPush || sendExpoPush;
  const doWhatsApp = senders.sendWhatsAppText || sendWhatsAppText;
  const whatsappReady = senders.isWhatsAppEnabled ? senders.isWhatsAppEnabled() : isWhatsAppEnabled();

  // Road one: Expo push to every phone the shop has registered.
  const pushResult = await doExpoPush({
    tokens: store.pushTokens,
    title: ALERT_TITLE,
    body: input.message,
    data: { kind: 'daily-alert', dateKey: input.dateKey }
  });
  if (pushResult.status === 'sent') {
    return pushResult;
  }

  // Road two: WhatsApp, but only if the owner switched it on.
  if (whatsappReady) {
    const whatsappResult = await doWhatsApp({
      toPhone: owner ? owner.phone : '',
      messageText: input.message
    });
    if (whatsappResult.status === 'sent') {
      return whatsappResult;
    }
    return whatsappResult;
  }

  // Nothing worked, so we report the first problem honestly.
  return pushResult;
}

module.exports = { deliverAlert, ALERT_TITLE };
