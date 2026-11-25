// Tests for the dispatcher that decides push first, WhatsApp second.

const { deliverAlert } = require('../deliverAlert');

// Fake senders, so no network is used and we can force failures on purpose.
function buildSenders(overrides) {
  const state = { whatsappCalls: 0 };
  const senders = {
    state,
    sendExpoPush: async () => ({ status: 'sent', channel: 'push', error: '' }),
    sendWhatsAppText: async () => {
      state.whatsappCalls = state.whatsappCalls + 1;
      return { status: 'sent', channel: 'whatsapp', error: '' };
    },
    isWhatsAppEnabled: () => false
  };
  return Object.assign(senders, overrides);
}

describe('deliverAlert', () => {
  test('uses push first and does not touch WhatsApp', async () => {
    const senders = buildSenders();
    const result = await deliverAlert({
      store: { pushTokens: ['token1'] },
      owner: { phone: '9999999999' },
      message: 'hi',
      dateKey: '2026-11-26',
      senders
    });

    expect(result.channel).toBe('push');
    expect(senders.state.whatsappCalls).toBe(0);
  });

  test('falls through to WhatsApp when push cannot deliver', async () => {
    const senders = buildSenders({
      sendExpoPush: async () => ({ status: 'failed', channel: 'push', error: 'no tokens' }),
      isWhatsAppEnabled: () => true
    });
    const result = await deliverAlert({
      store: {},
      owner: { phone: '9999999999' },
      message: 'hi',
      dateKey: '2026-11-26',
      senders
    });

    expect(result.channel).toBe('whatsapp');
    expect(result.status).toBe('sent');
  });

  test('reports the push problem when WhatsApp is switched off', async () => {
    const senders = buildSenders({
      sendExpoPush: async () => ({ status: 'failed', channel: 'push', error: 'no tokens' })
    });
    const result = await deliverAlert({
      store: {},
      owner: null,
      message: 'hi',
      dateKey: '2026-11-26',
      senders
    });

    expect(result.status).toBe('failed');
    expect(result.error).toBe('no tokens');
  });
});
