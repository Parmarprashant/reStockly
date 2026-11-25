// Turn the computed numbers into a short message the shopkeeper can read.
// Why this file matters: the AI is never trusted blindly. After Gemini answers,
// we check that it only talked about items we gave it and only used numbers we
// gave it. If anything looks invented - or Gemini fails twice - we send our own
// plain, always-correct message instead.

const { buildAlertPrompt } = require('./prompts');
const { callGemini } = require('./geminiClient');

// The owner asked for a message of six lines at most.
const MAX_LINES = 6;
// One retry, as the phase asks, then we stop and use the fallback.
const MAX_TRIES = 2;

// Lower-case, trimmed text so "Tata Salt " and "tata salt" match.
function normalizeName(name) {
  return String(name || '').trim().toLowerCase();
}

// Keep only the first few non-empty lines, so a chatty answer cannot spam.
function trimToMaxLines(text, maxLines) {
  const lines = String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines.slice(0, maxLines).join('\n');
}

// THE POST-CHECK. Two questions, both simple:
//   - does a line show a number without naming an item we gave Gemini?
//   - is a number used that was not one of our numbers?
// Free text cannot be parsed perfectly, so we check what we can and stay strict.
function checkMessageAgainstInput(message, suggestions) {
  const knownNames = suggestions.map((item) => normalizeName(item.productName)).filter(Boolean);
  const knownQuantities = {};
  for (const item of suggestions) {
    knownQuantities[String(item.suggestedQty)] = true;
  }

  const problems = [];
  const lines = String(message || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    const hasKnownName = knownNames.some((name) => lowerLine.includes(name));
    const numbers = line.match(/\d+/g) || [];

    if (numbers.length > 0 && hasKnownName === false) {
      problems.push({ type: 'unknown-item', line: line });
    }
    for (const number of numbers) {
      if (!knownQuantities[number]) {
        problems.push({ type: 'unknown-quantity', value: number, line: line });
      }
    }
  }

  return { ok: problems.length === 0, problems: problems };
}

// Our own safe message, built only from the numbers. Used if Gemini misbehaves.
const GREETINGS = {
  en: 'Hello! Please order today:',
  hi: 'नमस्ते! आज यह ऑर्डर करें:',
  gu: 'નમસ્તે! આજે આ ઓર્ડર કરો:'
};

function buildFallbackMessage(suggestions, language) {
  const greeting = GREETINGS[language] || GREETINGS.en;
  const lines = [greeting];
  for (const item of suggestions.slice(0, MAX_LINES - 1)) {
    lines.push('- ' + item.productName + ': ' + item.suggestedQty + ' ' + (item.unit || 'piece'));
  }
  return lines.join('\n');
}

// Ask Gemini, check its answer, and fall back if it is not trustworthy.
// callGemini is passed in so tests can swap it for a fake.
async function writeAlertMessage(input) {
  const prompt = buildAlertPrompt({
    storeName: input.storeName,
    language: input.language,
    suggestions: input.suggestions
  });
  const askGemini = input.callGemini || callGemini;
  let lastProblems = [];

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    try {
      const rawAnswer = await askGemini(prompt);
      const message = trimToMaxLines(rawAnswer, MAX_LINES);
      const check = checkMessageAgainstInput(message, input.suggestions);
      if (check.ok) {
        return { message: message, source: 'gemini', problems: [] };
      }
      lastProblems = check.problems;
    } catch (error) {
      lastProblems = [{ type: 'gemini-error', detail: error.message }];
    }
  }

  return {
    message: buildFallbackMessage(input.suggestions, input.language),
    source: 'fallback',
    problems: lastProblems
  };
}

module.exports = { writeAlertMessage, checkMessageAgainstInput, buildFallbackMessage, trimToMaxLines };
