// Tests for the supplier routes: create, list, update, delete, the login check,
// the "supplier still has products" rule, and shop separation.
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
  shopA = await createUserWithStore('Supplier Test Shop A');
  shopB = await createUserWithStore('Supplier Test Shop B');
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

// A tiny helper that adds one supplier for shop A and hands back its id.
async function addSupplierForShopA(name) {
  const reply = await send(request(app).post('/api/suppliers'), shopA.token).send({ name: name });
  return reply.body.supplier.id;
}

// Without a login token, every supplier route must refuse with a 401.
test('without a token, the supplier routes answer 401', async () => {
  await request(app).post('/api/suppliers').send({ name: 'No Token' }).expect(401);
  await request(app).get('/api/suppliers').expect(401);
});

// Creating a supplier should save it and reply with 201 ("created").
test('a shop can create a supplier', async () => {
  const reply = await send(request(app).post('/api/suppliers'), shopA.token)
    .send({ name: 'Gupta Wholesale', phone: '9876543210', leadTimeDays: 2, deliveryDays: ['Mon', 'Thu'] })
    .expect(201);

  expect(reply.body.supplier.name).toBe('Gupta Wholesale');
  expect(reply.body.supplier.leadTimeDays).toBe(2);
  expect(reply.body.supplier.deliveryDays).toEqual(['Mon', 'Thu']);
});

// Listing should include a supplier this shop just added.
test('a shop can list its suppliers', async () => {
  const supplierId = await addSupplierForShopA('Patel Traders');

  const reply = await send(request(app).get('/api/suppliers'), shopA.token).expect(200);
  const found = reply.body.suppliers.some((item) => item.id === supplierId);
  expect(found).toBe(true);
});

// Editing a supplier should change the fields we send.
test('a shop can update a supplier', async () => {
  const supplierId = await addSupplierForShopA('Old Name Supplier');

  const reply = await send(request(app).put('/api/suppliers/' + supplierId), shopA.token)
    .send({ name: 'New Name Supplier', minOrderValue: 500 })
    .expect(200);

  expect(reply.body.supplier.name).toBe('New Name Supplier');
  expect(reply.body.supplier.minOrderValue).toBe(500);
});

// A supplier that still has an active product must NOT be deleted. Once the
// product is removed, the same supplier can be deleted normally.
test('a supplier with an active product cannot be deleted', async () => {
  const supplierId = await addSupplierForShopA('Busy Supplier');

  const productReply = await send(request(app).post('/api/products'), shopA.token)
    .send({ name: 'Sugar 1kg', supplierId: supplierId })
    .expect(201);
  const productId = productReply.body.product.id;

  // Deleting must be refused with the exact friendly message.
  const blocked = await send(request(app).delete('/api/suppliers/' + supplierId), shopA.token).expect(400);
  expect(blocked.body.message).toBe('This supplier still has products. Move or remove them first.');

  // Remove the product, and now the supplier can go.
  await send(request(app).delete('/api/products/' + productId), shopA.token).expect(200);
  await send(request(app).delete('/api/suppliers/' + supplierId), shopA.token).expect(200);
});

// The important safety test: shop B must NOT be able to read or edit shop A's
// supplier. We answer 404 (as if it does not exist) so shop B learns nothing.
test('a second shop cannot read or edit the first shop supplier', async () => {
  const supplierId = await addSupplierForShopA('Private Supplier');

  await send(request(app).get('/api/suppliers/' + supplierId), shopB.token).expect(404);
  await send(request(app).put('/api/suppliers/' + supplierId), shopB.token)
    .send({ name: 'Stolen Supplier' })
    .expect(404);

  // Shop A's copy is still there, with the original name.
  const stillThere = await send(request(app).get('/api/suppliers/' + supplierId), shopA.token).expect(200);
  expect(stillThere.body.supplier.name).toBe('Private Supplier');
});
