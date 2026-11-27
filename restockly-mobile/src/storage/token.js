// Saving and reading the login token on the phone.
// Why expo-secure-store: it keeps secrets in the phone's safe storage (Keychain
// on iPhone, Keystore on Android) instead of a plain file, so the token is safe.
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'restockly_access_token';
const REFRESH_TOKEN_KEY = 'restockly_refresh_token';

// Save both tokens after a successful login or shop setup.
export async function saveTokens(accessToken, refreshToken) {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken || '');
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken || '');
}

// Read the access token, or null when nobody is logged in yet.
export async function readAccessToken() {
  return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

// Forget the tokens, for example when the session has ended.
export async function clearTokens() {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}
