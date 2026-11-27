// The two login calls live here, so the login screen only deals with the screen.
// Why: keeping fetch() out of the screens means one place to read when a login
// call changes.
import { callApi } from './client';
import { readAccessToken } from '../storage/token';

// Create a new account. Gives back the user and both tokens.
export async function signUp(name, phone, password) {
  return await callApi('/api/auth/signup', {
    method: 'POST',
    body: { name: name, phone: phone, password: password }
  });
}

// Sign in to an existing account. Gives back the user and both tokens.
export async function signIn(phone, password) {
  return await callApi('/api/auth/signin', {
    method: 'POST',
    body: { phone: phone, password: password }
  });
}

// Read the shopkeeper who is signed in right now.
export async function getMe() {
  const token = await readAccessToken();
  const reply = await callApi('/api/auth/me', { token: token });
  return reply.user;
}

// Save a new name or language for the signed-in shopkeeper.
export async function updateMe(fields) {
  const token = await readAccessToken();
  const reply = await callApi('/api/auth/me', { method: 'PATCH', token: token, body: fields });
  return reply.user;
}
