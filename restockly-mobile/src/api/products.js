// Every call to the product part of the backend lives here, in one small file.
// Why: each function reads the saved login token for you, so a screen reads one
// clear line ("get the list") instead of repeating the web address and headers.
import { callApi } from './client';
import { readAccessToken } from '../storage/token';

// Get every product for this shop. "search" is optional.
export async function listProducts(search) {
  const token = await readAccessToken();
  const query = search ? '?search=' + encodeURIComponent(search) : '';
  const reply = await callApi('/api/products' + query, { token: token });
  return reply.products;
}

// Get one product by its id.
export async function getProduct(productId) {
  const token = await readAccessToken();
  const reply = await callApi('/api/products/' + productId, { token: token });
  return reply.product;
}

// Save a product: add it when the id is "new", otherwise update the existing one.
export async function saveProduct(productId, fields) {
  const token = await readAccessToken();
  const isNew = productId === 'new';
  const path = isNew ? '/api/products' : '/api/products/' + productId;
  const reply = await callApi(path, { method: isNew ? 'POST' : 'PUT', token: token, body: fields });
  return reply.product;
}

// Hide a product. The backend keeps it for old sales records, and a friendly
// message travels straight back to the screen if anything goes wrong.
export async function removeProduct(productId) {
  const token = await readAccessToken();
  await callApi('/api/products/' + productId, { method: 'DELETE', token: token });
}
