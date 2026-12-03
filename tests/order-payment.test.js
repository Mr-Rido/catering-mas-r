import test from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}

globalThis.localStorage = new MemoryStorage();
globalThis.CustomEvent = class CustomEvent { constructor(type) { this.type = type; } };
globalThis.window = { dispatchEvent() {} };

const { StorageService } = await import('../src/services/storage-service.js');
const {
  createOrder, getOrderById, getAllowedNextStatuses, payOrder,
  updateOrderStatus, updateDeliveryEstimate, ORDER_STATUS, PAYMENT_STATUS
} = await import('../src/services/order-service.js');

function setup() {
  localStorage = new MemoryStorage();
}

function makeOrder() {
  return createOrder({
    customerName: 'Pelanggan Uji',
    customerPhone: '081234567890',
    orderType: 'dine-in',
    items: [{ productId: 'P001', productName: 'Nasi', price: 30000, quantity: 2, subtotal: 60000 }],
    subtotal: 60000,
    deliveryFee: 0,
    total: 60000
  });
}

test('pesanan baru menunggu pembayaran dan status pembayaran terpisah', () => {
  setup();
  const order = makeOrder();
  assert.equal(order.status, ORDER_STATUS.AWAITING_PAYMENT);
  assert.equal(order.paymentStatus, PAYMENT_STATUS.UNPAID);
  assert.equal(order.paymentMethod, null);
});

test('pembayaran simulasi berhasil sekali dan memindahkan pesanan ke konfirmasi admin', () => {
  setup();
  const order = makeOrder();
  assert.equal(payOrder(order.id), true);
  const updated = getOrderById(order.id);
  assert.equal(updated.paymentStatus, PAYMENT_STATUS.PAID);
  assert.equal(updated.paymentMethod, 'Simulasi');
  assert.ok(updated.paidAt);
  assert.equal(updated.status, ORDER_STATUS.AWAITING_CONFIRMATION);
  assert.equal(payOrder(order.id), false);
});

test('pesanan yang belum dibayar tidak dapat dikonfirmasi admin', () => {
  setup();
  const order = makeOrder();
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CONFIRMED), false);
  assert.equal(getOrderById(order.id).status, ORDER_STATUS.AWAITING_PAYMENT);
});

test('alur status admin harus mengikuti urutan yang diizinkan', () => {
  setup();
  const order = makeOrder();
  assert.deepEqual(getAllowedNextStatuses(order), [ORDER_STATUS.CANCELLED]);
  payOrder(order.id);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.PROCESS), false);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CONFIRMED), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.DONE), false);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.PROCESS), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.DONE), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CANCELLED), false);
});

test('pesanan ditolak atau dibatalkan menjadi status akhir', () => {
  setup();
  const order = makeOrder();
  payOrder(order.id);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.REJECTED), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CONFIRMED), false);
});

test('status pesanan lama Menunggu dinormalisasi tanpa mengubah data pembayaran', () => {
  setup();
  StorageService.saveOrders([{
    id: 'ORD-LEGACY',
    status: 'Menunggu',
    paymentStatus: 'Belum dibayar',
    items: []
  }]);
  assert.equal(getOrderById('ORD-LEGACY').status, ORDER_STATUS.AWAITING_PAYMENT);
});

test('delivery memiliki estimasi otomatis tiga jam setelah dibuat', () => {
  setup();
  const order = createOrder({
    customerName: 'Pelanggan Delivery', customerPhone: '081234567890', orderType: 'delivery',
    items: [{ productId: 'P001', productName: 'Nasi', price: 30000, quantity: 20, subtotal: 600000 }],
    subtotal: 600000, deliveryFee: 15000, total: 615000
  });
  assert.equal(Date.parse(order.estimatedDeliveryAt) - Date.parse(order.createdAt), 3 * 60 * 60 * 1000);
});

test('alur delivery wajib melalui dalam pengantaran lalu diterima', () => {
  setup();
  const order = createOrder({
    customerName: 'Pelanggan Delivery', customerPhone: '081234567890', orderType: 'delivery',
    items: [{ productId: 'P001', productName: 'Nasi', price: 30000, quantity: 20, subtotal: 600000 }],
    subtotal: 600000, deliveryFee: 15000, total: 615000
  });
  payOrder(order.id);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.CONFIRMED), true);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.PROCESS), true);
  assert.deepEqual(getAllowedNextStatuses(getOrderById(order.id)), [ORDER_STATUS.OUT_FOR_DELIVERY]);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.OUT_FOR_DELIVERY), true);
  assert.deepEqual(getAllowedNextStatuses(getOrderById(order.id)), [ORDER_STATUS.RECEIVED]);
  assert.equal(updateOrderStatus(order.id, ORDER_STATUS.RECEIVED), true);
});

test('admin dapat mengubah estimasi delivery ke waktu mendatang', () => {
  setup();
  const order = createOrder({
    customerName: 'Pelanggan Delivery', customerPhone: '081234567890', orderType: 'delivery',
    items: [{ productId: 'P001', productName: 'Nasi', price: 30000, quantity: 20, subtotal: 600000 }],
    subtotal: 600000, deliveryFee: 15000, total: 615000
  });
  const newEstimate = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString();
  assert.equal(updateDeliveryEstimate(order.id, newEstimate), true);
  assert.equal(getOrderById(order.id).estimateManuallyUpdated, true);
  assert.equal(getOrderById(order.id).estimatedDeliveryAt, newEstimate);
});
