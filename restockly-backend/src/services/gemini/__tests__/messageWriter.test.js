// Tests for the message writer: the post-check that Gemini stayed honest, and
// the safe fallback we use when it does not.

const {
  writeAlertMessage,
  checkMessageAgainstInput,
  buildFallbackMessage,
  trimToMaxLines
} = require('../messageWriter');

const SUGGESTIONS = [
  { productName: 'Tata Salt', suggestedQty: 36, unit: 'packet', currentStock: 5, urgency: 'critical' },
  { productName: 'Amul Milk', suggestedQty: 12, unit: 'litre', currentStock: 4, urgency: 'soon' }
];

describe('checkMessageAgainstInput', () => {
  test('accepts a message that only uses our items and our numbers', () => {
    const message = 'Hello!\n- Tata Salt: 36 packet\n- Amul Milk: 12 litre';
    expect(checkMessageAgainstInput(message, SUGGESTIONS).ok).toBe(true);
  });

  test('rejects a quantity attached to an item we never mentioned', () => {
    const result = checkMessageAgainstInput('Hello!\n- Sugar: 50 kg', SUGGESTIONS);
    expect(result.ok).toBe(false);
    expect(result.problems[0].type).toBe('unknown-item');
  });

  test('rejects a made-up quantity', () => {
    const result = checkMessageAgainstInput('Hello!\n- Tata Salt: 99 packet', SUGGESTIONS);
    expect(result.ok).toBe(false);
    expect(result.problems.some((problem) => problem.type === 'unknown-quantity')).toBe(true);
  });

  test('accepts a plain greeting with no numbers', () => {
    expect(checkMessageAgainstInput('Hello!', SUGGESTIONS).ok).toBe(true);
  });
});

describe('trimToMaxLines', () => {
  test('keeps at most the allowed number of lines', () => {
    const text = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].join('\n');
    expect(trimToMaxLines(text, 6).split('\n')).toHaveLength(6);
  });

  test('drops blank lines', () => {
    expect(trimToMaxLines('a\n\n\nb', 6)).toBe('a\nb');
  });
});

describe('writeAlertMessage', () => {
  test('keeps the Gemini answer when it passes the check', async () => {
    const result = await writeAlertMessage({
      storeName: 'Sharma Kirana',
      language: 'en',
      suggestions: SUGGESTIONS,
      callGemini: async () => 'Hello!\n- Tata Salt: 36 packet\n- Amul Milk: 12 litre'
    });

    expect(result.source).toBe('gemini');
    expect(result.message).toContain('Tata Salt');
  });

  test('falls back to our own message when Gemini invents an item', async () => {
    const result = await writeAlertMessage({
      storeName: 'Sharma Kirana',
      language: 'en',
      suggestions: SUGGESTIONS,
      callGemini: async () => 'Hello!\n- Gold Biscuit: 500 box'
    });

    expect(result.source).toBe('fallback');
    expect(result.message).toContain('Tata Salt');
    expect(result.message).not.toContain('Gold Biscuit');
  });

  test('falls back when Gemini throws', async () => {
    const result = await writeAlertMessage({
      storeName: 'Sharma Kirana',
      language: 'hi',
      suggestions: SUGGESTIONS,
      callGemini: async () => {
        throw new Error('network down');
      }
    });

    expect(result.source).toBe('fallback');
    expect(result.problems[0].type).toBe('gemini-error');
  });
});

describe('buildFallbackMessage', () => {
  test('lists each item with its quantity', () => {
    const message = buildFallbackMessage(SUGGESTIONS, 'hi');
    expect(message).toContain('Tata Salt: 36 packet');
    expect(message).toContain('Amul Milk: 12 litre');
  });
});
