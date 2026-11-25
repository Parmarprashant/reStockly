// Tests for the Expo push sender, using a fake fetch so no real network call
// is ever made.

const { sendExpoPush, EXPO_PUSH_URL } = require('../expoPushSender');

describe('sendExpoPush', () => {
  test('skips when the shop has no tokens', async () => {
    const result = await sendExpoPush({ tokens: [], title: 't', body: 'b' });
    expect(result.status).toBe('skipped');
  });

  test('reports sent when Expo accepts the message', async () => {
    const fakeFetch = async (url, options) => {
      const messages = JSON.parse(options.body);
      expect(url).toBe(EXPO_PUSH_URL);
      expect(messages[0].to).toBe('ExponentPushToken[abc]');
      return { ok: true, status: 200, json: async () => ({ data: [{ status: 'ok', id: '1' }] }) };
    };

    const result = await sendExpoPush({
      tokens: ['ExponentPushToken[abc]'],
      title: 't',
      body: 'b',
      fetchImpl: fakeFetch
    });

    expect(result.status).toBe('sent');
    expect(result.channel).toBe('push');
  });

  test('reports failed when Expo answers with an error status', async () => {
    const fakeFetch = async () => ({ ok: false, status: 500, json: async () => ({}) });
    const result = await sendExpoPush({ tokens: ['x'], title: 't', body: 'b', fetchImpl: fakeFetch });

    expect(result.status).toBe('failed');
    expect(result.error).toContain('500');
  });

  test('reports failed when every ticket is an error', async () => {
    const fakeFetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ status: 'error', message: 'DeviceNotRegistered' }] })
    });
    const result = await sendExpoPush({ tokens: ['x'], title: 't', body: 'b', fetchImpl: fakeFetch });

    expect(result.status).toBe('failed');
    expect(result.error).toBe('DeviceNotRegistered');
  });

  test('reports failed when the network throws', async () => {
    const fakeFetch = async () => {
      throw new Error('offline');
    };
    const result = await sendExpoPush({ tokens: ['x'], title: 't', body: 'b', fetchImpl: fakeFetch });

    expect(result.status).toBe('failed');
    expect(result.error).toBe('offline');
  });
});
