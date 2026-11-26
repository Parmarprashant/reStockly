// Send a push notification to the shopkeeper's phone(s) using Expo's push
// service. Why plain fetch: the request is one small POST, so we avoid adding
// another dependency to the project.

// Expo's one shared address for sending push messages.
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

// Send the same message to every phone token the shop has registered.
// Returns a simple result object so the job can log exactly what happened.
async function sendExpoPush(input) {
  const tokens = (input.tokens || []).filter(Boolean);
  if (tokens.length === 0) {
    return { status: 'skipped', channel: 'push', error: 'No push tokens for this shop.' };
  }

  const messages = tokens.map((token) => ({
    to: token,
    title: input.title,
    body: input.body,
    sound: 'default',
    data: input.data || {}
  }));

  const doFetch = input.fetchImpl || fetch;

  try {
    const response = await doFetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(messages)
    });

    if (!response.ok) {
      return { status: 'failed', channel: 'push', error: 'Expo push status ' + response.status };
    }

    const data = await response.json();
    const tickets = data.data || [];
    // Expo answers per message. If every ticket is an error, it did not arrive.
    const allFailed = tickets.length > 0 && tickets.every((ticket) => ticket.status === 'error');
    if (allFailed) {
      const firstError = tickets[0].message || 'Expo rejected the push.';
      return { status: 'failed', channel: 'push', error: firstError };
    }

    return { status: 'sent', channel: 'push', error: '' };
  } catch (error) {
    return { status: 'failed', channel: 'push', error: error.message };
  }
}

module.exports = { sendExpoPush, EXPO_PUSH_URL };

