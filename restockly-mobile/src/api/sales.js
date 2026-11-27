// Every call to the sales part of the backend lives here, in one small file.
// Why: each function reads the saved login token for you, so a screen reads one
// clear line ("save the sale") instead of repeating the web address and headers.
import { callApi } from './client';
import { readAccessToken } from '../storage/token';

// Save one sale. We send only the product ids and quantities; the backend looks
// up each price and works out the real total, so the phone can never change it.
export async function saveSale(items) {
  const token = await readAccessToken();
  const reply = await callApi('/api/sales', { method: 'POST', token: token, body: { items: items } });
  return reply;
}

// List sales between two dates (ISO yyyy-mm-dd). Both ends are optional.
export async function listSales(from, to) {
  const token = await readAccessToken();
  const parts = [];
  if (from) parts.push('from=' + encodeURIComponent(from));
  if (to) parts.push('to=' + encodeURIComponent(to));
  const query = parts.length ? '?' + parts.join('&') : '';
  const reply = await callApi('/api/sales' + query, { token: token });
  return reply.sales;
}

// Count how many sales happened between two dates. Why not count the list above:
// the list only sends one page (20 rows), so its length would be wrong. This
// same /api/sales route already sends an exact "total", so we read that number.
// Nothing new is added to the backend.
export async function countSalesBetween(from, to) {
  const token = await readAccessToken();
  const parts = ['limit=1'];
  if (from) parts.push('from=' + encodeURIComponent(from));
  if (to) parts.push('to=' + encodeURIComponent(to));
  const reply = await callApi('/api/sales?' + parts.join('&'), { token: token });
  return reply.total || 0;
}

// How many of each product sold on each of the last N days.
// Why this route and not the list above: the backend adds the numbers up for us,
// so the phone does not have to download every single sale to draw one chart.
export async function getDailyTotals(days) {
  const token = await readAccessToken();
  const reply = await callApi('/api/sales/daily-totals?days=' + encodeURIComponent(days), { token: token });
  return reply;
}
