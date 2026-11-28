// This file is the ONE place that talks to the backend.
// Why: without it, every screen would repeat fetch(), headers and error handling.

import { router } from 'expo-router';
import { clearTokens } from '../storage/token';
import { strings } from '../strings/en';

// Local .env values can override this default when developing against a local API.
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://restockly-1.onrender.com';

// Warn once at start-up so a missing address gives a clear message, not a mystery.
if (API_BASE_URL === '') {
  console.warn('[ReStockly] Could not work out the backend address. Set EXPO_PUBLIC_API_URL in restockly-mobile/.env');
}

// Call the backend and give back the JSON reply.
// path    - for example '/api/auth/signin'
// options - { method, body, token }
export async function callApi(path, options) {
  const settings = options || {};
  const headers = { 'Content-Type': 'application/json' };
  if (settings.token) {
    headers.Authorization = 'Bearer ' + settings.token;
  }

  const response = await fetch(API_BASE_URL + path, {
    method: settings.method || 'GET',
    headers: headers,
    body: settings.body ? JSON.stringify(settings.body) : undefined
  });

  // The backend always sends JSON, but we guard anyway so a network hiccup
  // shows the friendly message below instead of crashing the screen.
  let reply = {};
  try {
    reply = await response.json();
  } catch (error) {
    reply = {};
  }

  // A 401 means the login has expired. We forget the old tokens and send the
  // shopkeeper back to the login screen, so the app never gets stuck.
  if (response.status === 401) {
    await clearTokens();
    router.replace('/login');
    throw new Error(reply.message || strings.common.sessionEnded);
  }

  if (!response.ok) {
    throw new Error(reply.message || strings.common.unknownError);
  }
  return reply;
}
