// Tests for the sale routes: record a sale, the stock reduction, the input
// rules, the daily totals, and shop separation.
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
  shopA = await createUserWithStore('Sale Test Shop A');
  shopB = await createUserWithStore('Sale Test Shop B');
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
async function addProduct(token, name, currentStock, sellPrice) {
  const reply = await send(request(app).post('/api/products'), token)
    .send({ name: name, currentStock: currentStock, sellPrice: sellPrice })
    .expect(201);
  return reply.body.product.id;
}

// A tiny helper that reads a product's stock straight from the database.
async function readStock(productId) {
  const product = await Product.findById(productId);
  return product.currentStock;
}

// Without a login token, every sale route must refuse with a 401.
test('without a token, the sale routes answer 401', async () => {
  await request(app).post('/api/sales').send({ items: [] }).expect(401);
  await request(app).get('/api/sales').expect(401);
});

// Saving a sale must reduce the stock, use the product price when none was sent,
// and work out the total on the server.
test('a sale reduces stock and totals the bill itself', async () => {
  const productId = await addProduct(shopA.token, 'Amul Butter 100g', 10, 56);

  const reply = await send(request(app).post('/api/sales'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 3 }] })
    .expect(201);

  expect(reply.body.sale.totalAmount).toBe(168);
  expect(reply.body.sale.items[0].name).toBe('Amul Butter 100g');
  expect(reply.body.sale.items[0].unitPrice).toBe(56);
  expect(reply.body.stockWarnings).toEqual([]);

  expect(await readStock(productId)).toBe(7);
});

// If less is on the shelf than was sold, stock must stop at 0 and we must warn.
test('stock never goes below zero and a warning is returned', async () => {
  const productId = await addProduct(shopA.token, 'Sugar 1kg', 2, 45);

  const reply = await send(request(app).post('/api/sales'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 5 }] })
    .expect(201);

  expect(reply.body.stockWarnings.length).toBe(1);
  expect(reply.body.stockWarnings[0]).toContain('Sugar 1kg');
  expect(await readStock(productId)).toBe(0);
});

// A shop must not be able to sell a product that belongs to another shop.
test('a product from another shop is rejected', async () => {
  const shopBProductId = await addProduct(shopB.token, 'Shop B Tea', 10, 100);

  const reply = await send(request(app).post('/api/sales'), shopA.token)
    .send({ items: [{ productId: shopBProductId, quantity: 1 }] })
    .expect(400);

  expect(reply.body.success).toBe(false);
  expect(await readStock(shopBProductId)).toBe(10);
});

// A quantity of 0 (or less) is not a sale, so it must be refused.
test('a quantity of 0 is rejected', async () => {
  const productId = await addProduct(shopA.token, 'Colgate 100g', 5, 95);

  await send(request(app).post('/api/sales'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 0 }] })
    .expect(400);
});

// The safety test: shop B must NOT be able to read shop A's sale.
test('a second shop cannot read the first shop sales', async () => {
  const productId = await addProduct(shopA.token, 'Parle G Biscuit', 8, 10);

  const created = await send(request(app).post('/api/sales'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 2 }] })
    .expect(201);
  const saleId = created.body.sale.id;

  // Asking for shop A's sale with shop B's login must answer 404.
  await send(request(app).get('/api/sales/' + saleId), shopB.token).expect(404);

  // Shop A can still read it.
  await send(request(app).get('/api/sales/' + saleId), shopA.token).expect(200);
});

// The daily totals report must give one row per product with one number per day.
test('daily totals report one row per product, one number per day', async () => {
  const productId = await addProduct(shopA.token, 'Tata Salt 1kg', 20, 28);

  await send(request(app).post('/api/sales'), shopA.token)
    .send({ items: [{ productId: productId, quantity: 2 }] })
    .expect(201);

  const reply = await send(request(app).get('/api/sales/daily-totals?days=7'), shopA.token).expect(200);

  expect(reply.body.days).toBe(7);
  const row = reply.body.products.find((item) => item.productId === productId);
  expect(row.totalQuantity).toBe(2);
  expect(row.dailyQuantities.length).toBe(7);
});
