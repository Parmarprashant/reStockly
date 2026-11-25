// Send the same alert on WhatsApp using Meta's WhatsApp Cloud API.
// Why an interface, not a full feature: you said you want to switch this on
// later. So the code is ready and correct, but it does nothing at all until you
// put real values in .env (WHATSAPP_ENABLED=true, WHATSAPP_TOKEN,
// WHATSAPP_PHONE_NUMBER_ID).

const config = require('../../config/env');

// Is WhatsApp switched on AND fully configured?
function isWhatsAppEnabled() {
  return Boolean(config.whatsappEnabled && config.whatsappToken && config.whatsappPhoneNumberId);
}

// The Cloud API endpoint for the phone number we send FROM.
function buildEndpoint() {
  return 'https://graph.facebook.com/v21.0/' + config.whatsappPhoneNumberId + '/messages';
}

// Send one plain text WhatsApp message. Returns the same simple shape as the
// Expo sender, so the job can treat both roads in exactly the same way.
async function sendWhatsAppText(input) {
  if (!isWhatsAppEnabled()) {
    return { status: 'skipped', channel: 'whatsapp', error: 'WhatsApp is not enabled.' };
  }
  if (!input.toPhone) {
    return { status: 'skipped', channel: 'whatsapp', error: 'No phone number for this shop.' };
  }

  const doFetch = input.fetchImpl || fetch;

  try {
    const response = await doFetch(buildEndpoint(), {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + config.whatsappToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: input.toPhone,
        type: 'text',
        text: { body: input.messageText }
      })
    });

    if (!response.ok) {
      return { status: 'failed', channel: 'whatsapp', error: 'WhatsApp status ' + response.status };
    }

    return { status: 'sent', channel: 'whatsapp', error: '' };
  } catch (error) {
    return { status: 'failed', channel: 'whatsapp', error: error.message };
  }
}

module.exports = { sendWhatsAppText, isWhatsAppEnabled };
