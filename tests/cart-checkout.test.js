import test from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}

globalThis.localStorage = new MemoryStorage();
globalThis.CustomEvent = class CustomEvent {
  constructor(type) { this.type = type; }
};
globalThis.window = { dispatchEvent() {} };

const { StorageService } = await import('../src/services/storage-service.js');
const { getCart, getCartTotals, validateCart, saveCart } = await import('../src/services/cart-service.js');
const { createOrder } = await import('../src/services/order-service.js');

const products = [
  { id: 'P001', name: 'Nasi', price: 30000, available: true, deleted: false },
  { id: 'P002', name: 'Teh', price: 8000, available: true, deleted: false },
  { id: 'P003', name: 'Menu Habis', price: 12000, available: false, deleted: false }
];

function setup(cart = []) {
  localStorage = new MemoryStorage();
  StorageService.saveProducts(products);
  StorageService.saveCart(cart);
}

test('keranjang menyimpan ID produk dan kuantitas saja', () => {
  setup([{ id: 'P001', qty: 2 }]);
  assert.deepEqual(getCart(), [{ id: 'P001', qty: 2 }]);
});

test('harga dan subtotal menggunakan katalog terbaru', () => {
  setup([{ id: 'P001', qty: 2 }]);
  StorageService.saveProducts([{ ...products[0], price: 35000 }]);
  const totals = getCartTotals('dine-in');
  assert.equal(totals.subtotal, 70000);
  assert.equal(totals.total, 70000);
});

test('minimum dine-in dihitung dari total porsi, bukan jumlah jenis menu', () => {
  setup([{ id: 'P001', qty: 2 }]);
  assert.equal(validateCart('dine-in').valid, true);
  setup([{ id: 'P001', qty: 1 }]);
  assert.match(validateCart('dine-in').errors[0], /minimal 2 porsi total/);
});

test('minimum delivery dihitung dari total porsi seluruh menu', () => {
  setup([{ id: 'P001', qty: 10 }, { id: 'P002', qty: 10 }]);
  assert.equal(validateCart('delivery').valid, true);
  setup([{ id: 'P001', qty: 19 }]);
  assert.match(validateCart('delivery').errors[0], /minimal 20 porsi total/);
});

test('biaya delivery tetap Rp15.000 dan dine-in Rp0', () => {
  setup([{ id: 'P001', qty: 20 }]);
  assert.equal(getCartTotals('delivery').deliveryFee, 15000);
  assert.equal(getCartTotals('delivery').total, 615000);
  assert.equal(getCartTotals('dine-in').deliveryFee, 0);
});

test('produk tidak tersedia atau tidak ditemukan menolak checkout', () => {
  setup([{ id: 'P003', qty: 20 }]);
  assert.equal(validateCart('delivery').valid, false);
  setup([{ id: 'P999', qty: 20 }]);
  assert.equal(validateCart('delivery').valid, false);
});

test('format keranjang tidak valid ditolak', () => {
  setup();
  assert.throws(() => saveCart([{ id: 'P001', qty: 0 }]), /tidak valid/);
});

test('pesanan gagal dibuat jika penyimpanan gagal', () => {
  setup();
  const original = localStorage.setItem.bind(localStorage);
  localStorage.setItem = (key, value) => {
    if (key === 'catering_orders') throw new Error('storage full');
    original(key, value);
  };
  assert.throws(() => createOrder({ items: [{ productId: 'P001' }] }), /gagal disimpan/);
});

test('pesanan tersimpan dengan status pembayaran awal dan ID unik', () => {
  setup();
  const first = createOrder({ items: [{ productId: 'P001' }], total: 30000, status: 'Palsu' });
  const second = createOrder({ items: [{ productId: 'P002' }], total: 8000 });
  assert.notEqual(first.id, second.id);
  assert.equal(first.status, 'Menunggu pembayaran');
  assert.equal(first.paymentStatus, 'Belum dibayar');
  assert.equal(first.total, 30000);
  assert.equal(StorageService.getOrders().length, 2);
});

test('total yang melampaui batas integer aman ditolak', () => {
  setup([{ id: 'P001', qty: Number.MAX_SAFE_INTEGER }]);
  assert.equal(validateCart('dine-in').valid, false);
});

test('jadwal delivery menolak tanggal yang sudah lewat', async () => {
  const { getLocalDate, validateScheduledDelivery } = await import('../src/utils/schedule-validator.js');
  const now = new Date(2026, 11, 3, 14, 30);
  assert.match(validateScheduledDelivery('2026-12-02', '15:00', now), /tidak boleh di masa lalu/);
  assert.equal(validateScheduledDelivery('2026-12-04', '08:00', now), '');
  assert.equal(getLocalDate(now), '2026-12-03');
});

test('jadwal delivery menolak waktu sekarang atau yang sudah lewat pada hari yang sama', async () => {
  const { validateScheduledDelivery } = await import('../src/utils/schedule-validator.js');
  const now = new Date(2026, 11, 3, 14, 30);
  assert.match(validateScheduledDelivery('2026-12-03', '14:30', now), /setelah waktu sekarang/);
  assert.match(validateScheduledDelivery('2026-12-03', '14:00', now), /setelah waktu sekarang/);
  assert.equal(validateScheduledDelivery('2026-12-03', '14:31', now), '');
});

test('jadwal delivery mewajibkan tanggal dan waktu', async () => {
  const { validateScheduledDelivery } = await import('../src/utils/schedule-validator.js');
  assert.match(validateScheduledDelivery('', '', new Date()), /wajib diisi/);
});

test('jadwal dine-in wajib hari ini dan setelah waktu sekarang', async () => {
  const { getLocalDate, validateDineInArrival } = await import('../src/utils/schedule-validator.js');
  const now = new Date(2026, 11, 3, 14, 30);
  assert.match(validateDineInArrival('', '', now), /wajib diisi/);
  assert.match(validateDineInArrival('2026-12-04', '16:00', now), /hanya dapat dipilih untuk hari ini/);
  assert.match(validateDineInArrival('2026-12-03', '14:30', now), /setelah waktu sekarang/);
  assert.equal(validateDineInArrival(getLocalDate(now), '14:31', now), '');
});
