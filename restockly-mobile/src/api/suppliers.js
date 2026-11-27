// Every call to the supplier part of the backend lives here, in one small file.
// Why: each function reads the saved login token for you, so a screen reads one
// clear line ("get the list") instead of repeating the web address and headers.
import { callApi } from './client';
import { readAccessToken } from '../storage/token';

// Get every supplier for this shop. "search" is optional.
export async function listSuppliers(search) {
  const token = await readAccessToken();
  const query = search ? '?search=' + encodeURIComponent(search) : '';
  const reply = await callApi('/api/suppliers' + query, { token: token });
  return reply.suppliers;
}

// Get one supplier by its id.
export async function getSupplier(supplierId) {
  const token = await readAccessToken();
  const reply = await callApi('/api/suppliers/' + supplierId, { token: token });
  return reply.supplier;
}

// Save a supplier: add it when the id is "new", otherwise update the existing one.
export async function saveSupplier(supplierId, fields) {
  const token = await readAccessToken();
  const isNew = supplierId === 'new';
  const path = isNew ? '/api/suppliers' : '/api/suppliers/' + supplierId;
  const reply = await callApi(path, { method: isNew ? 'POST' : 'PUT', token: token, body: fields });
  return reply.supplier;
}

// Remove a supplier. The backend refuses when products still use it, and its
// friendly message travels straight back to the screen.
export async function removeSupplier(supplierId) {
  const token = await readAccessToken();
  await callApi('/api/suppliers/' + supplierId, { method: 'DELETE', token: token });
}
