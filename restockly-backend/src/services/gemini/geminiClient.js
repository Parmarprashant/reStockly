// The one place that talks to Google Gemini.
// Why raw fetch instead of a library: the request is small and this keeps the
// project free of extra dependencies, which suits a learning project.

const config = require('../../config/env');

// Build the address of the Gemini endpoint for the model in your .env.
function buildEndpoint() {
  return (
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    config.geminiModel +
    ':generateContent?key=' +
    config.geminiApiKey
  );
}

// Ask Gemini to answer one prompt and give back the plain text.
// Throws a clear error if the key is missing or Gemini answers with a problem.
async function callGemini(promptText) {
  if (!config.geminiApiKey || !config.geminiModel) {
    throw new Error('Gemini is not configured. Set GEMINI_API_KEY and GEMINI_MODEL in .env.');
  }

  const response = await fetch(buildEndpoint(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }]
    })
  });

  if (!response.ok) {
    throw new Error('Gemini answered with status ' + response.status);
  }

  const data = await response.json();
  const candidate = data.candidates && data.candidates[0];
  const part = candidate && candidate.content && candidate.content.parts && candidate.content.parts[0];
  const text = part && part.text ? part.text : '';

  // Log only the token counts, never the shopkeeper's data.
  if (data.usageMetadata) {
    console.log(
      '[ReStockly] Gemini tokens: prompt ' +
        data.usageMetadata.promptTokenCount +
        ', answer ' +
        data.usageMetadata.candidatesTokenCount
    );
  }

  return text;
}

module.exports = { callGemini };
