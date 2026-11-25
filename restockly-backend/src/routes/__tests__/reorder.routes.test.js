// Tests for the reorder route: real sales data in, a grouped order list out.
// Why "supertest": it sends fake HTTP requests straight into our Express app, so
// we do not need to start a real server or use a real phone.

const request = require('supertest');
const app = require('../../app');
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
  shopA = await createUserWithStore('Reorder Test Shop A');
  shopB = await createUserWithStore('Reorder Test Shop B');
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

// A tiny helper that adds one supplier and hands back its id.
async function addSupplier(token, name, leadTimeDays) {
  const reply = await send(request(app).post('/api/suppliers'), token)
    .send({ name: name, leadTimeDays: leadTimeDays })
    .expect(201);
  return reply.body.supplier.id;
}

// A tiny helper that adds one product and hands back its id.
async function addProduct(token, name, fields) {
  const reply = await send(request(app).post('/api/products'), token)
    .send(Object.assign({ name: name }, fields))
    .expect(201);
  return reply.body.product.id;
}

// A tiny helper that records a sale today, so the product has real sales data.
async function recordSale(token, productId, quantity) {
  return send(request(app).post('/api/sales'), token)
    .send({ items: [{ productId: productId, quantity: quantity }] })
    .expect(201);
}

// Collect every productId mentioned anywhere in a reorder reply.
function allProductIds(replyBody) {
  const ids = replyBody.noSupplierItems.map((item) => item.productId);
  for (const group of replyBody.suppliers) {
    for (const item of group.items) {
      ids.push(item.productId);
    }
  }
  return ids;
}

// Without a login token, the reorder route must refuse with a 401.
test('without a token, the reorder route answers 401', async () => {
  await request(app).get('/api/reorder/suggestions').expect(401);
});

// A fast selling product with almost no stock left must come back as critical,
// grouped under its supplier.
test('high sales and low stock comes back critical', async () => {
  const supplierId = await addSupplier(shopA.token, 'Critical Supplier', 2);
  const productId = await addProduct(shopA.token, 'Fast Selling Soap', {
    currentStock: 22,
    sellPrice: 25,
    supplierId: supplierId
  });
  await recordSale(shopA.token, productId, 20);

  const reply = await send(request(app).get('/api/reorder/suggestions'), shopA.token).expect(200);

  const group = reply.body.suppliers.find((item) => item.supplierId === supplierId);
  expect(group).toBeDefined();
  expect(group.supplierName).toBe('Critical Supplier');

  const item = group.items.find((entry) => entry.productId === productId);
  expect(item.urgency).toBe('critical');
  expect(item.suggestedQty).toBeGreaterThan(0);
  expect(reply.body.summary.critical).toBeGreaterThan(0);
});

// A product with plenty of stock needs no order, so it is left out by default.
test('plenty of stock is left out unless includeOk is asked for', async () => {
  const supplierId = await addSupplier(shopA.token, 'Sleepy Supplier', 2);
  const productId = await addProduct(shopA.token, 'Slow Selling Salt', {
    currentStock: 500,
    sellPrice: 20,
    supplierId: supplierId
  });
  await recordSale(shopA.token, productId, 2);

  const hidden = await send(request(app).get('/api/reorder/suggestions'), shopA.token).expect(200);
  expect(allProductIds(hidden.body)).not.toContain(productId);

  const shown = await send(request(app).get('/api/reorder/suggestions?includeOk=true'), shopA.token).expect(200);
  expect(allProductIds(shown.body)).toContain(productId);
});

// A brand new product has only a day or two of sales, so we must say "rough guess".
test('a new product gets confidence low', async () => {
  const supplierId = await addSupplier(shopA.token, 'New Item Supplier', 2);
  const productId = await addProduct(shopA.token, 'Just Added Biscuit', {
    currentStock: 0,
    sellPrice: 10,
    supplierId: supplierId
  });
  await recordSale(shopA.token, productId, 5);

  const reply = await send(request(app).get('/api/reorder/suggestions'), shopA.token).expect(200);

  const group = reply.body.suppliers.find((item) => item.supplierId === supplierId);
  const item = group.items.find((entry) => entry.productId === productId);
  expect(item.urgency).toBe('critical');
  expect(item.confidence).toBe('low');
});

// The safety test: shop B must never see shop A's products in its order list.
test('a second shop sees none of the first shop products', async () => {
  const supplierId = await addSupplier(shopA.token, 'Private Supplier', 2);
  const shopAProductId = await addProduct(shopA.token, 'Shop A Only Item', {
    currentStock: 22,
    sellPrice: 30,
    supplierId: supplierId
  });
  await recordSale(shopA.token, shopAProductId, 20);

  // Shop B has its own product that really is critical, so the list is not just empty.
  const shopBSupplierId = await addSupplier(shopB.token, 'Shop B Supplier', 2);
  const shopBProductId = await addProduct(shopB.token, 'Shop B Only Item', {
    currentStock: 22,
    sellPrice: 30,
    supplierId: shopBSupplierId
  });
  await recordSale(shopB.token, shopBProductId, 20);

  const reply = await send(request(app).get('/api/reorder/suggestions'), shopB.token).expect(200);
  const ids = allProductIds(reply.body);

  expect(ids).toContain(shopBProductId);
  expect(ids).not.toContain(shopAProductId);

  // And no supplier belonging to shop A appears either.
  const supplierIds = reply.body.suppliers.map((group) => group.supplierId);
  expect(supplierIds).not.toContain(supplierId);
});

// ?supplierId= must narrow the answer to one supplier only.
test('supplierId shows just one supplier', async () => {
  const supplierId = await addSupplier(shopA.token, 'Only This Supplier', 2);
  const otherSupplierId = await addSupplier(shopA.token, 'Quiet Supplier', 2);

  const productId = await addProduct(shopA.token, 'Filter Test Item', {
    currentStock: 22,
    sellPrice: 40,
    supplierId: supplierId
  });
  await recordSale(shopA.token, productId, 20);

  const reply = await send(
    request(app).get('/api/reorder/suggestions?supplierId=' + supplierId),
    shopA.token
  ).expect(200);

  const supplierIds = reply.body.suppliers.map((group) => group.supplierId);
  expect(supplierIds).toEqual([supplierId]);
  expect(reply.body.noSupplierItems).toEqual([]);

  // The quiet supplier has no products, so looking at it returns nothing at all.
  const empty = await send(
    request(app).get('/api/reorder/suggestions?supplierId=' + otherSupplierId),
    shopA.token
  ).expect(200);
  expect(empty.body.suppliers).toEqual([]);
  expect(empty.body.summary).toEqual({ critical: 0, soon: 0, ok: 0 });
});
