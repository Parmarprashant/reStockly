// Every call to the stock-receipt part of the backend lives here, in one small
// file. Why: each function reads the saved login token for you, so the screen
// reads one clear line ("save the delivery") instead of repeating headers.
import { callApi } from './client';
import { readAccessToken } from '../storage/token';

// Save one delivery: what arrived, how many of each, and an optional cost price.
// We send only product ids, quantities and costs; the backend adds the stock and
// keeps the receipt, so the phone can never quietly change the shelf numbers.
export async function saveStockReceipt(supplierId, items) {
  const token = await readAccessToken();
  const body = { items: items };
  if (supplierId) { body.supplierId = supplierId; }
  const reply = await callApi('/api/stock-receipts', { method: 'POST', token: token, body: body });
  return reply;
}
