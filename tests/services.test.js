import test from 'node:test';
import assert from 'node:assert/strict';

const storageMap = new Map();

globalThis.localStorage = {
  getItem(key) {
    return storageMap.has(key) ? storageMap.get(key) : null;
  },
  setItem(key, value) {
    storageMap.set(key, String(value));
  },
  removeItem(key) {
    storageMap.delete(key);
  },
  clear() {
    storageMap.clear();
  }
};

globalThis.window = {
  dispatchEvent() {}
};

globalThis.CustomEvent = class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};

const { ensureProducts, getAllProducts, saveProduct, softDeleteProduct, generateId } = await import('../src/js/services/product-service.js');
const { ensureCategories, getCategories, saveCategory, deleteCategory } = await import('../src/js/services/category-service.js');
const { addCartItem, changeCartQuantity, removeCartItem, validateCart, getCartTotals } = await import('../src/js/services/cart-service.js');
const { createOrder, payOrder, updateOrderStatus, getOrderById, ORDER_STATUS, PAYMENT_STATUS } = await import('../src/js/services/order-service.js');
const { APP_CONFIG } = await import('../src/js/config.js');

function resetStorage() {
  storageMap.clear();
  ensureProducts();
  ensureCategories();
}

test('product-service seeds 10 products and supports CRUD', () => {
  resetStorage();
  const initial = getAllProducts();
  assert.equal(initial.length, 10);

  const id = generateId();
  assert.equal(id, 'P011');

  saveProduct({
    id,
    name: 'Tumpeng Mini',
    category: 'Makanan',
    price: 45000,
    description: 'Tumpeng mini lengkap dengan lauk pilihan.',
    image: './images/nasi-kuning-komplit.jpg',
    available: true,
    deleted: false
  });

  assert.equal(getAllProducts().length, 11);
  assert.equal(softDeleteProduct(id), true);
  assert.equal(getAllProducts().length, 10);
});

test('category-service prevents duplicate/used deletion and cascades rename', () => {
  resetStorage();
  const created = saveCategory('Snack Box');
  assert.equal(getCategories().some(c => c.name === 'Snack Box'), true);

  assert.throws(() => saveCategory('snack box'), /sudah digunakan/);

  saveCategory('Paket Snack', created.id);
  assert.equal(getCategories().some(c => c.name === 'Paket Snack'), true);

  assert.throws(() => deleteCategory('CAT001'), /masih digunakan/);
  assert.equal(deleteCategory(created.id), true);
});

test('cart-service enforces minimum dine-in/delivery quantities and availability', () => {
  resetStorage();

  // P001 tersedia (Rp 35.000), P007 habis
  assert.throws(() => addCartItem('P007'), /tidak tersedia/);

  addCartItem('P001');
  let checkDineIn = validateCart(APP_CONFIG.serviceTypes.DINE_IN);
  assert.equal(checkDineIn.valid, false);
  assert.match(checkDineIn.errors[0], /minimal 2 porsi/);

  changeCartQuantity('P001', 1); // total 2 porsi
  checkDineIn = validateCart(APP_CONFIG.serviceTypes.DINE_IN);
  assert.equal(checkDineIn.valid, true);
  assert.equal(checkDineIn.deliveryFee, 0);
  assert.equal(checkDineIn.total, 70000);

  let checkDelivery = validateCart(APP_CONFIG.serviceTypes.DELIVERY);
  assert.equal(checkDelivery.valid, false);
  assert.match(checkDelivery.errors[0], /minimal 20 porsi/);

  changeCartQuantity('P001', 18); // total 20 porsi
  checkDelivery = validateCart(APP_CONFIG.serviceTypes.DELIVERY);
  assert.equal(checkDelivery.valid, true);
  assert.equal(checkDelivery.deliveryFee, 15000);
  assert.equal(checkDelivery.total, 20 * 35000 + 15000);

  const totals = getCartTotals(APP_CONFIG.serviceTypes.DELIVERY);
  assert.equal(totals.quantity, 20);

  removeCartItem('P001');
  assert.equal(validateCart(APP_CONFIG.serviceTypes.DINE_IN).valid, false);
});

test('order-service enforces payment and status transition rules', () => {
  resetStorage();

  const order = createOrder({
    customerName: 'Budi Santoso',
    customerPhone: '081234567890',
    orderType: 'dine-in',
    address: null,
    deliveryMode: null,
    scheduledFor: null,
    note: null,
    items: [{ productId: 'P001', productName: 'Nasi Kuning Komplit', price: 35000, quantity: 2, subtotal: 70000 }],
    subtotal: 70000,
    deliveryFee: 0,
    total: 70000
  });

  assert.equal(order.status, ORDER_STATUS.AWAITING_PAYMENT);
  assert.equal(order.paymentStatus, PAYMENT_STATUS.UNPAID);

  // Tidak boleh langsung konfirmasi sebelum bayar
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CONFIRMED), false);

  assert.equal(payOrder(order.id), true);
  const paid = getOrderById(order.id);
  assert.equal(paid.status, ORDER_STATUS.AWAITING_CONFIRMATION);
  assert.equal(paid.paymentStatus, PAYMENT_STATUS.PAID);

  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CONFIRMED), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.PROCESS), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.DONE), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CANCELLED), false);
});
