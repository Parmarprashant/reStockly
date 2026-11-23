// Tests for the product routes: create, list, update, delete, the login check,
// and the rule that one shop can never touch another shop's products.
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
  shopA = await createUserWithStore('Product Test Shop A');
  shopB = await createUserWithStore('Product Test Shop B');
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

// A tiny helper that adds one product for shop A and hands back its id.
async function addProductForShopA(name) {
  const reply = await send(request(app).post('/api/products'), shopA.token).send({ name: name });
  return reply.body.product.id;
}

// Without a login token, every product route must refuse with a 401.
test('without a token, the product routes answer 401', async () => {
  await request(app).post('/api/products').send({ name: 'No Token' }).expect(401);
  await request(app).get('/api/products').expect(401);
});

// Creating a product should save it and reply with 201 ("created").
test('a shop can create a product', async () => {
  const reply = await send(request(app).post('/api/products'), shopA.token)
    .send({ name: 'Tata Salt 1kg', sellPrice: 28, currentStock: 10 })
    .expect(201);

  expect(reply.body.product.name).toBe('Tata Salt 1kg');
  expect(reply.body.product.sellPrice).toBe(28);
  expect(reply.body.product.currentStock).toBe(10);
});

// Listing must show the shop's products, and HIDE removed ones.
// This is the check that GET /api/products returns only isActive: true products.
test('listing shows active products and hides removed ones', async () => {
  const productId = await addProductForShopA('Amul Butter 100g');

  const beforeDelete = await send(request(app).get('/api/products'), shopA.token).expect(200);
  const foundBefore = beforeDelete.body.products.some((item) => item.id === productId);
  expect(foundBefore).toBe(true);

  await send(request(app).delete('/api/products/' + productId), shopA.token).expect(200);

  const afterDelete = await send(request(app).get('/api/products'), shopA.token).expect(200);
  const foundAfter = afterDelete.body.products.some((item) => item.id === productId);
  expect(foundAfter).toBe(false);
});

// Editing a product should change the fields we send.
test('a shop can update a product', async () => {
  const productId = await addProductForShopA('Parle G Biscuit');

  const reply = await send(request(app).put('/api/products/' + productId), shopA.token)
    .send({ name: 'Parle G Biscuit 200g', currentStock: 25 })
    .expect(200);

  expect(reply.body.product.name).toBe('Parle G Biscuit 200g');
  expect(reply.body.product.currentStock).toBe(25);
});

// Removing a product hides it, so reading it afterwards must answer 404.
test('a shop can delete a product', async () => {
  const productId = await addProductForShopA('Colgate Toothpaste');

  await send(request(app).delete('/api/products/' + productId), shopA.token).expect(200);
  await send(request(app).get('/api/products/' + productId), shopA.token).expect(404);
});

// The important safety test: shop B must NOT be able to read or edit shop A's
// product. We answer 404 (as if it does not exist) so shop B learns nothing.
test('a second shop cannot read or edit the first shop product', async () => {
  const productId = await addProductForShopA('Sharma Special Tea');

  await send(request(app).get('/api/products/' + productId), shopB.token).expect(404);
  await send(request(app).put('/api/products/' + productId), shopB.token)
    .send({ name: 'Stolen Tea' })
    .expect(404);
  await send(request(app).delete('/api/products/' + productId), shopB.token).expect(404);

  // Shop A's copy is still there, with the original name.
  const stillThere = await send(request(app).get('/api/products/' + productId), shopA.token).expect(200);
  expect(stillThere.body.product.name).toBe('Sharma Special Tea');
});
