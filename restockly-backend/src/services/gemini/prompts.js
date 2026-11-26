// The words we send to Gemini for the daily alert.
// Why a separate file: the prompt is the most important part of getting a short,
// trustworthy message, so we keep it in one place where it is easy to read and
// to improve, away from the code that calls the API.

// Simple names for the languages we speak. Gemini understands these words.
const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (Devanagari script)',
  gu: 'Gujarati (Gujarati script)'
};

// Turn the language code ('hi') into a name Gemini understands ('Hindi').
function describeLanguage(languageCode) {
  return LANGUAGE_NAMES[languageCode] || LANGUAGE_NAMES.en;
}

// Build one small table of numbers so Gemini sees ONLY computed figures.
// It never sees raw sales, dates, prices or anything else - just this.
function buildNumbersTable(suggestions) {
  const lines = [];
  for (const suggestion of suggestions) {
    lines.push(
      '- ' +
        suggestion.productName +
        ' | order ' +
        suggestion.suggestedQty +
        ' ' +
        (suggestion.unit || 'piece') +
        ' | stock now ' +
        suggestion.currentStock +
        ' | urgency ' +
        suggestion.urgency
    );
  }
  return lines.join('\n');
}

// Build the full prompt. Rules we give Gemini are deliberately strict:
// use only the listed items, never invent anything, and stay very short.
function buildAlertPrompt(input) {
  const languageName = describeLanguage(input.language);
  const numbersTable = buildNumbersTable(input.suggestions);

  return [
    'You write a very short order reminder for a small shop owner in India.',
    'Write ONLY in ' + languageName + '.',
    '',
    'The shop is called: ' + input.storeName,
    '',
    'These are the ONLY items you may mention, with their numbers:',
    numbersTable,
    '',
    'Hard rules:',
    '1. Use at most 6 short lines. Shorter is better.',
    '2. Mention ONLY the items listed above. Never add any other product.',
    '3. Never change, round or invent a quantity. Use the numbers exactly as given.',
    '4. Start the message with a short hello, then list the items with quantities.',
    '5. Do not add prices, totals, dates or any advice.',
    '6. Reply with the plain message text only. No headings, no markdown, no quotes.'
  ].join('\n');
}

module.exports = { buildAlertPrompt, describeLanguage, LANGUAGE_NAMES };

