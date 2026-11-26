// Seeds ONE demo shop with realistic kirana data, so the app has something to
// show before a shopkeeper has typed weeks of real sales.
// Why it is safe:
//   1. It refuses to run when NODE_ENV is "production".
//   2. It only ever touches the shop whose owner phone number you pass in. It
//      clears ONLY that shop's suppliers, products and sales before seeding, so
//      running it twice never doubles the data, and no other shop is touched.
// Usage: node scripts/seedDemoData.js 9876543210

const mongoose = require('mongoose');
const config = require('../src/config/env');
const User = require('../src/models/User');
const Store = require('../src/models/Store');
const Supplier = require('../src/models/Supplier');
const Product = require('../src/models/Product');
const Sale = require('../src/models/Sale');
const { suggestForProduct } = require('../src/services/forecast');

// How many days of past sales we create.
const DAYS_OF_HISTORY = 21;

// The days with almost no sales, so the shop has quiet days like a real one.
// They are counted from the oldest day (0) to today (DAYS_OF_HISTORY - 1).
const QUIET_DAY_INDEXES = [4, 11, 17];

// How many customer bills we split each day's sales into.
const BILLS_PER_DAY = 5;

// Used only when the account has no shop yet. It saves you from opening the app
// and finishing the setup screen before seeding. The same fields the setup
// screen sends (name, city, owner) are filled in here.
const DEMO_STORE = {
  name: 'Demo Kirana Store',
  city: 'Ahmedabad'
};

// The two suppliers of the demo shop. "key" is only used inside this script.
const SUPPLIERS = [
  {
    key: 'grocery',
    name: 'Sharma Grocery Wholesale',
    phone: '9812345670',
    leadTimeDays: 2,
    minOrderValue: 500,
    deliveryDays: ['Mon', 'Thu']
  },
  {
    key: 'dairy',
    name: 'Amul Dairy Depot',
    phone: '9876501234',
    leadTimeDays: 1,
    minOrderValue: 200,
    deliveryDays: []
  }
];

// The twelve products of the demo shop.
//   pace     - how often it sells: "fast" (15-30 a day), "steady" (3-8),
//              "slow" (0-1).
//   plan     - the stock level we want the forecast to report:
//              "critical", "soon" or "ok" (the engine's own words).
//   supplier - the "key" of the supplier above.
const PRODUCTS = [
  { name: 'Amul Milk 500ml', category: 'dairy', unit: 'packet', packSize: 24, costPrice: 24, sellPrice: 27, shelfLifeDays: 2, pace: 'fast', plan: 'critical', supplier: 'dairy' },
  { name: 'Britannia Bread 400g', category: 'bakery', unit: 'packet', packSize: 12, costPrice: 30, sellPrice: 35, shelfLifeDays: 3, pace: 'fast', plan: 'critical', supplier: 'dairy' },
  { name: 'Maggi Noodles 70g', category: 'snacks', unit: 'packet', packSize: 48, costPrice: 12, sellPrice: 14, shelfLifeDays: 0, pace: 'fast', plan: 'critical', supplier: 'grocery' },
  { name: 'Curd 400g', category: 'dairy', unit: 'cup', packSize: 12, costPrice: 35, sellPrice: 42, shelfLifeDays: 5, pace: 'fast', plan: 'ok', supplier: 'dairy' },
  { name: 'Parle-G Biscuit 100g', category: 'snacks', unit: 'packet', packSize: 24, costPrice: 10, sellPrice: 12, shelfLifeDays: 0, pace: 'fast', plan: 'ok', supplier: 'grocery' },
  { name: 'Basmati Rice 1kg', category: 'staples', unit: 'kg', packSize: 10, costPrice: 90, sellPrice: 110, shelfLifeDays: 0, pace: 'steady', plan: 'soon', supplier: 'grocery' },
  { name: 'Sugar 1kg', category: 'staples', unit: 'kg', packSize: 25, costPrice: 40, sellPrice: 48, shelfLifeDays: 0, pace: 'steady', plan: 'soon', supplier: 'grocery' },
  { name: 'Tata Salt 1kg', category: 'staples', unit: 'packet', packSize: 24, costPrice: 22, sellPrice: 28, shelfLifeDays: 0, pace: 'steady', plan: 'soon', supplier: 'grocery' },
  { name: 'Sunflower Oil 1L', category: 'staples', unit: 'litre', packSize: 12, costPrice: 130, sellPrice: 150, shelfLifeDays: 0, pace: 'steady', plan: 'ok', supplier: 'grocery' },
  { name: 'Tea Leaves 250g', category: 'beverages', unit: 'packet', packSize: 20, costPrice: 110, sellPrice: 135, shelfLifeDays: 0, pace: 'steady', plan: 'ok', supplier: 'grocery' },
  { name: 'Hair Oil 200ml', category: 'personal care', unit: 'bottle', packSize: 12, costPrice: 95, sellPrice: 120, shelfLifeDays: 0, pace: 'slow', plan: 'ok', supplier: 'grocery' },
  { name: 'Lifebuoy Soap 100g', category: 'personal care', unit: 'piece', packSize: 12, costPrice: 32, sellPrice: 40, shelfLifeDays: 0, pace: 'slow', plan: 'ok', supplier: 'grocery' }
];

// Quick lookups by product name, so the generator can find a product's pace,
// its stock plan and which supplier it comes from without scanning the list.
const PRODUCT_SETTINGS_BY_NAME = {};
PRODUCTS.forEach(function (item) {
  PRODUCT_SETTINGS_BY_NAME[item.name] = item;
});

// A whole number from min to max, both included.
function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// Round money to two decimals, the same way the sale route does.
function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

// Saturday and Sunday sell more, so the weekend gets a small bump.
function isWeekend(date) {
  const dayOfWeek = date.getUTCDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

// Stop straight away if this is a live server.
function refuseInProduction() {
  if (config.nodeEnv === 'production') {
    console.error('Refusing to run: NODE_ENV is "production". This script is for demo data only.');
    process.exit(1);
  }
}

// Read the phone number of the demo shop's owner from the command line.
function readPhoneArgument() {
  const phone = (process.argv[2] || '').trim();
  if (phone === '') {
    console.error('Usage: node scripts/seedDemoData.js <phone number>');
    console.error('Example: node scripts/seedDemoData.js 9876543210');
    process.exit(1);
  }
  return phone;
}

// Find the demo shop by its owner's phone number. If the account exists but the
// shop was never created (the setup screen was skipped), we create the shop here
// and link it to the account. Only this account's own shop is ever created.
async function findDemoShop(phone) {
  const user = await User.findOne({ phone: phone });
  if (!user) {
    throw new Error('No account found for ' + phone + '. Please log in once in the app, then run this again.');
  }

  // The normal case: the shop already exists and the account points at it.
  if (user.storeId) {
    const linkedStore = await Store.findById(user.storeId);
    if (linkedStore) {
      return linkedStore;
    }
    // The account points at a shop that is no longer there, so we rebuild below.
  }

  // A shop may have been created earlier but never linked to the account.
  let store = await Store.findOne({ ownerId: user._id });
  if (store) {
    console.log('Linked the existing shop for ' + phone + ': ' + store.name);
  } else {
    store = await Store.create({
      name: DEMO_STORE.name,
      city: DEMO_STORE.city,
      ownerId: user._id
    });
    console.log('Created a shop for ' + phone + ': ' + store.name);
  }

  user.storeId = store._id;
  await user.save();
  return store;
}

// Remove this shop's own demo records, so the script can be run again cleanly.
// Nothing outside this shop is ever touched.
async function clearShopData(storeId) {
  const suppliers = await Supplier.deleteMany({ storeId: storeId });
  const products = await Product.deleteMany({ storeId: storeId });
  const sales = await Sale.deleteMany({ storeId: storeId });
  return suppliers.deletedCount + products.deletedCount + sales.deletedCount;
}

// Create the two suppliers and return them keyed by their short name.
async function createSuppliers(storeId) {
  const suppliersByKey = {};
  for (const item of SUPPLIERS) {
    suppliersByKey[item.key] = await Supplier.create({
      storeId: storeId,
      name: item.name,
      phone: item.phone,
      leadTimeDays: item.leadTimeDays,
      minOrderValue: item.minOrderValue,
      deliveryDays: item.deliveryDays
    });
  }
  return suppliersByKey;
}

// Create the twelve products. Stock starts at 0 and the real number is chosen
// later, once we know what the forecast expects each product to sell.
async function createProducts(storeId, suppliersByKey) {
  const documents = PRODUCTS.map(function (item) {
    return {
      storeId: storeId,
      name: item.name,
      canonicalName: item.name.toLowerCase(),
      category: item.category,
      unit: item.unit,
      costPrice: item.costPrice,
      sellPrice: item.sellPrice,
      currentStock: 0,
      packSize: item.packSize,
      supplierId: suppliersByKey[item.supplier]._id,
      shelfLifeDays: item.shelfLifeDays,
      isActive: true
    };
  });
  return Product.insertMany(documents);
}

// Build the list of past days we create sales for, oldest first, ending today.
function buildDayList(dayCount) {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const dayList = [];
  for (let index = dayCount - 1; index >= 0; index -= 1) {
    const day = new Date(todayStart.getTime());
    day.setUTCDate(day.getUTCDate() - index);
    dayList.push(day);
  }
  return dayList;
}

// How many units of one product sell on one day.
function quantityForDay(pace, date, isQuietDay) {
  if (isQuietDay) {
    return pace === 'fast' ? randomInt(0, 3) : 0;
  }
  if (pace === 'fast') {
    const base = randomInt(15, 30);
    return isWeekend(date) ? Math.round(base * 1.4) : base;
  }
  if (pace === 'steady') {
    return randomInt(3, 8);
  }
  // Slow sellers: mostly nothing, sometimes a single piece.
  return Math.random() < 0.4 ? 1 : 0;
}

// Put a sale at a believable hour of the day. Today's sales are pinned to the
// current hour so that they are never in the future.
function withShopHour(day, isToday) {
  const date = new Date(day.getTime());
  if (isToday) {
    date.setUTCHours(new Date().getUTCHours(), 0, 0, 0);
    return date;
  }
  date.setUTCHours(randomInt(8, 21), randomInt(0, 59), 0, 0);
  return date;
}

// Create every sale: a few bills a day, each bill holding a realistic mix of
// items. Returns the bill count and, per product, what sold on each day.
async function createSales(storeId, products, dayList) {
  const quantityByProduct = {};
  const saleDocuments = [];

  dayList.forEach(function (day, dayIndex) {
    const isQuietDay = QUIET_DAY_INDEXES.includes(dayIndex);
    const isToday = dayIndex === dayList.length - 1;

    // One empty basket per bill, filled below with a handful of items each.
    const baskets = [];
    for (let index = 0; index < BILLS_PER_DAY; index += 1) {
      baskets.push({});
    }

    products.forEach(function (product) {
      const settings = PRODUCT_SETTINGS_BY_NAME[product.name];
      const quantity = quantityForDay(settings.pace, day, isQuietDay);
      if (quantity <= 0) {
        return;
      }

      // Remember the day's total, so the forecast can be built from it later.
      const productKey = String(product._id);
      if (!quantityByProduct[productKey]) {
        quantityByProduct[productKey] = [];
      }
      quantityByProduct[productKey].push({ date: day, qty: quantity });

      // Spread this product's units over the day's bills in small handfuls,
      // the way a real shop sells one or two at a time.
      let leftToPlace = quantity;
      while (leftToPlace > 0) {
        const chunk = Math.min(leftToPlace, randomInt(1, 4));
        const basket = baskets[randomInt(0, BILLS_PER_DAY - 1)];
        if (!basket[productKey]) {
          basket[productKey] = { productId: product._id, name: product.name, quantity: 0, unitPrice: product.sellPrice };
        }
        basket[productKey].quantity += chunk;
        leftToPlace -= chunk;
      }
    });

    // Turn each non-empty basket into one sale bill.
    baskets.forEach(function (basket) {
      const items = Object.keys(basket).map(function (productKey) { return basket[productKey]; });
      if (items.length === 0) {
        return;
      }
      const totalAmount = items.reduce(function (sum, item) {
        return sum + item.unitPrice * item.quantity;
      }, 0);
      saleDocuments.push({
        storeId: storeId,
        date: withShopHour(day, isToday),
        items: items,
        totalAmount: roundMoney(totalAmount),
        source: 'manual'
      });
    });
  });

  await Sale.insertMany(saleDocuments);
  return { saleCount: saleDocuments.length, quantityByProduct: quantityByProduct };
}

// Build one forecast suggestion with the REAL engine, exactly the way the
// /api/reorder/suggestions route builds it, so our stock choice matches the app.
function makeSuggestion(product, supplier, saleRecords, firstAvailableDate, stock) {
  return suggestForProduct({
    product: Object.assign({}, product.toObject(), { currentStock: stock }),
    supplier: supplier,
    saleRecords: saleRecords,
    stockoutDays: [],
    firstAvailableDate: firstAvailableDate,
    today: new Date()
  });
}

// Choose a stock number that lands the product in its planned bucket, using the
// forecast's own numbers (never a guess):
//   critical - about half the lead time's worth, so the shelf empties first.
//   soon     - just past the lead time, but still under the reorder point.
//   ok       - comfortably above the reorder point, so nothing to order.
function stockForPlan(plan, suggestion) {
  const daily = suggestion.plannedDailySales;
  const lead = suggestion.leadTimeDays;
  const safety = suggestion.safetyStock;

  if (plan === 'critical') {
    return Math.max(1, Math.round(daily * lead * 0.5));
  }
  if (plan === 'soon') {
    return Math.max(1, Math.round(daily * lead + safety * 0.5));
  }
  return Math.max(5, Math.round(daily * (lead + 8) + 10));
}

// Give every product its stock number and report what the forecast now says.
async function setStockLevels(products, suppliersByKey, quantityByProduct, firstAvailableDate) {
  const counts = { critical: 0, soon: 0, ok: 0 };

  for (const product of products) {
    const settings = PRODUCT_SETTINGS_BY_NAME[product.name];
    const supplier = suppliersByKey[settings.supplier];
    const saleRecords = quantityByProduct[String(product._id)] || [];

    const beforeStock = makeSuggestion(product, supplier, saleRecords, firstAvailableDate, 0);
    const stock = stockForPlan(settings.plan, beforeStock);
    const afterStock = makeSuggestion(product, supplier, saleRecords, firstAvailableDate, stock);

    await Product.updateOne({ _id: product._id }, { $set: { currentStock: stock } });

    counts[afterStock.urgency] = (counts[afterStock.urgency] || 0) + 1;
    if (afterStock.urgency !== settings.plan) {
      console.log('Note: ' + product.name + ' landed as "' + afterStock.urgency + '" instead of "' + settings.plan + '".');
    }
  }

  return counts;
}

// Print a short, friendly summary of what was just created.
function printSummary(store, suppliersByKey, products, salesResult, counts) {
  const days = DAYS_OF_HISTORY;
  console.log('');
  console.log('Demo data ready for ' + store.name + (store.city ? ' (' + store.city + ')' : ''));
  console.log('  Suppliers: ' + Object.keys(suppliersByKey).length);
  console.log('  Products:  ' + products.length + ' across 6 categories');
  console.log('  Sales:     ' + salesResult.saleCount + ' bills over the last ' + days + ' days');
  console.log('  Stock:     ' + counts.critical + ' critical, ' + counts.soon + ' soon, ' + counts.ok + ' ok');
  console.log('  Open the Order List in the app to see the suggestions.');
}

// Run the whole seed from start to finish.
async function main() {
  refuseInProduction();
  const phone = readPhoneArgument();

  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    const store = await findDemoShop(phone);

    const removedCount = await clearShopData(store._id);
    if (removedCount > 0) {
      console.log('Cleared ' + removedCount + ' old records belonging to this shop only.');
    }

    const suppliersByKey = await createSuppliers(store._id);
    const products = await createProducts(store._id, suppliersByKey);

    const dayList = buildDayList(DAYS_OF_HISTORY);
    const salesResult = await createSales(store._id, products, dayList);
    const counts = await setStockLevels(products, suppliersByKey, salesResult.quantityByProduct, dayList[0]);

    printSummary(store, suppliersByKey, products, salesResult, counts);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(function (error) {
  console.error('Seeding failed: ' + error.message);
  process.exit(1);
});
