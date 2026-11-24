// Tests for the stock receipt routes: receiving a delivery, the stock increase,
// the input rules, and shop separation.
// Why "supertest": it sends fake HTTP requests straight into our Express app, so
// we do not need to start a real server or use a real phone.

const request = require('supertest');
const app = require('../../app');
const Product = require('../../models/Product');
const {
  connectTestDatabase,
  disconnectTestDatabase,
  createUserWithStore,
  cleanUpStores
} = require('./apiTestHelpers');

// Two separate shops. Most tests use shop A, and shop B exists only to prove the
// two shops stay apart.
let shopA;
let shopB;

// Open the database and create both shops once, before any test runs.
beforeAll(async () => {
  await connectTestDatabase();
  shopA = await createUserWithStore('Receipt Test Shop A');
  shopB = await createUserWithStore('Receipt Test Shop B');
});

// Remove everything the tests created, then close the database so Jest can exit.
afterAll(async () => {
  await cleanUpStores([shopA.store._id, shopB.store._id], [shopA.user._id, shopB.user._id]);
  await disconnectTestDatabase();
});

// A tiny helper that adds the login token the same way the phone app does.
function send(req, token) {
  return req.set('Authorization', 'Bearer ' + token);
}

// A tiny helper that adds one product to a shop and hands back its id.
async function addProduct(token, name, currentStock, costPrice) {
  const reply = await send(request(app).post('/api/products'), token)
    .send({ name: name, currentStock: currentStock, costPrice: costPrice })
    .expect(201);
  return reply.body.product.id;
}

// A tiny helper that adds one supplier to a shop and hands back its id.
async function addSupplier(token, name) {
  const reply = await send(request(app).post('/api/suppliers'), token)
    .send({ name: name })
    .expect(201);
  return reply.body.supplier.id;
}

// A tiny helper that reads a product's stock and cost price from the database.
async function readProduct(productId) {
  const product = await Product.findById(productId);
  return { currentStock: product.currentStock, costPrice: product.costPrice };
}

// Without a login token, every stock receipt route must refuse with a 401.
test('without a token, the stock receipt routes answer 401', async () => {
  await request(app).post('/api/stock-receipts').send({ items: [] }).expect(401);
  await request(app).get('/api/stock-receipts').expect(401);
});

// Receiving stock must raise the shelf count, save the product name on the
// receipt, and update the cost price when one was sent.
test('receiving stock raises stock and saves the product name', async () => {
  const productId = await addProduct(shopA.token, 'Amul Butter 100g', 4, 50);

  const reply = await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 24, costPrice: 52 }] })
    .expect(201);

  expect(reply.body.stockReceipt.items[0].name).toBe('Amul Butter 100g');
  expect(reply.body.stockReceipt.items[0].quantity).toBe(24);

  const product = await readProduct(productId);
  expect(product.currentStock).toBe(28);
  expect(product.costPrice).toBe(52);
});

// A shop must not be able to receive stock for a product that belongs to another shop.
test('a product from another shop is rejected', async () => {
  const shopBProductId = await addProduct(shopB.token, 'Shop B Atta 5kg', 3, 200);

  const reply = await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ items: [{ productId: shopBProductId, quantity: 5 }] })
    .expect(400);

  expect(reply.body.success).toBe(false);
  const product = await readProduct(shopBProductId);
  expect(product.currentStock).toBe(3);
});

// A quantity of 0 (or less) is not a delivery, so it must be refused.
test('a quantity of 0 is rejected', async () => {
  const productId = await addProduct(shopA.token, 'Colgate 100g', 5, 90);

  await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 0 }] })
    .expect(400);
});

// The safety test: shop B must NOT be able to read shop A's receipts.
test('a second shop cannot read the first shop receipts', async () => {
  const productId = await addProduct(shopA.token, 'Parle G Biscuit', 8, 9);

  const created = await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 12 }] })
    .expect(201);
  const receiptId = created.body.stockReceipt.id;

  // Shop B lists its own receipts: shop A's receipt must not appear.
  const reply = await send(request(app).get('/api/stock-receipts'), shopB.token).expect(200);
  const ids = reply.body.stockReceipts.map((receipt) => receipt.id);
  expect(ids).not.toContain(receiptId);

  // Shop A can still read its own receipt.
  const own = await send(request(app).get('/api/stock-receipts'), shopA.token).expect(200);
  const ownIds = own.body.stockReceipts.map((receipt) => receipt.id);
  expect(ownIds).toContain(receiptId);
});

// A receipt may name a supplier, but only one that belongs to this shop.
test('a supplier from another shop is rejected', async () => {
  const productId = await addProduct(shopA.token, 'Sugar 1kg', 10, 40);
  const shopBSupplierId = await addSupplier(shopB.token, 'Shop B Supplier');

  const reply = await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ supplierId: shopBSupplierId, items: [{ productId: productId, quantity: 5 }] })
    .expect(400);

  expect(reply.body.success).toBe(false);

  // Nothing moved on the shelf, because the whole receipt was refused.
  const product = await readProduct(productId);
  expect(product.currentStock).toBe(10);
});

// A cost price below 0 is not a real price, so it must be refused.
test('a negative cost price is rejected', async () => {
  const productId = await addProduct(shopA.token, 'Tea 250g', 6, 120);

  const reply = await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 3, costPrice: -1 }] })
    .expect(400);

  expect(reply.body.success).toBe(false);
  const product = await readProduct(productId);
  expect(product.currentStock).toBe(6);
});

// The same product listed twice is merged into one line, with the quantities added.
test('the same product twice is merged into one line', async () => {
  const productId = await addProduct(shopA.token, 'Rice 5kg', 2, 300);

  const reply = await send(request(app).post('/api/stock-receipts'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 3 }, { productId: productId, quantity: 4 }] })
    .expect(201);

  expect(reply.body.stockReceipt.items.length).toBe(1);
  expect(reply.body.stockReceipt.items[0].quantity).toBe(7);

  const product = await readProduct(productId);
  expect(product.currentStock).toBe(9);
});
