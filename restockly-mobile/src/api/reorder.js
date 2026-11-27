// Every call the Order List screen needs lives here, in one small file.
// Why: the screen then reads one clear line ("get today's suggestions") instead
// of repeating the web address, the login token and the query string.
import { callApi } from './client';
import { readAccessToken } from '../storage/token';

// Get today's order suggestions. Pass includeOk to also show items that are fine.
export async function loadSuggestions(includeOk) {
  const token = await readAccessToken();
  const query = includeOk ? '?includeOk=true' : '';
  const reply = await callApi('/api/reorder/suggestions' + query, { token: token });
  return reply;
}

// Get this shop's name, so the WhatsApp order can start "order from <name>".
export async function loadShopName() {
  const token = await readAccessToken();
  const reply = await callApi('/api/stores/my', { token: token });
  return reply.store.name;
}

// Count this shop's sales. Zero means no sale has been recorded yet, so the
// suggestions are still rough and the screen says so.
export async function countSales() {
  const token = await readAccessToken();
  const reply = await callApi('/api/sales?limit=1', { token: token });
  return reply.total;
}
