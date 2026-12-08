import test from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  data = new Map();
  failWrites = false;
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) {
    if (this.failWrites) throw new Error('Storage full');
    this.data.set(key, String(value));
  }
  removeItem(key) { this.data.delete(key); }
}

globalThis.localStorage = new MemoryStorage();

const { StorageService } = await import('../src/js/services/storage-service.js');
const { saveProduct, softDeleteProduct, getAllProducts } = await import('../src/js/services/product-service.js');

function reset() {
  globalThis.localStorage = new MemoryStorage();
}

const validProduct = {
  id: 'P901',
  name: 'Nasi Uji',
  category: 'makanan',
  price: 25000,
  description: 'Menu untuk pengujian.',
  image: null,
  available: true,
  deleted: false
};

test('data JSON rusak terdeteksi dan tidak ditimpa oleh seed', () => {
  reset();
  localStorage.setItem('catering_products', '{broken json');
  assert.deepEqual(StorageService.getProducts(), []);
  assert.equal(StorageService.hasReadError('products'), true);
  assert.equal(StorageService.seedProducts([validProduct]), false);
  assert.equal(localStorage.getItem('catering_products'), '{broken json');
});

test('struktur JSON yang bukan array ditandai rusak dan tidak ditimpa', () => {
  reset();
  localStorage.setItem('catering_orders', JSON.stringify({ unexpected: true }));
  assert.deepEqual(StorageService.getOrders(), []);
  assert.equal(StorageService.hasReadError('orders'), true);
  assert.equal(StorageService.saveOrders([]), false);
  assert.equal(localStorage.getItem('catering_orders'), '{"unexpected":true}');
});

test('penyimpanan produk ditolak jika data lama tidak dapat dibaca', () => {
  reset();
  localStorage.setItem('catering_products', '{broken json');
  StorageService.getProducts();
  assert.throws(() => saveProduct(validProduct), /tidak dapat dibaca/);
  assert.equal(localStorage.getItem('catering_products'), '{broken json');
});

test('produk valid dapat dibuat dan dibaca kembali', () => {
  reset();
  saveProduct(validProduct);
  assert.equal(getAllProducts().length, 1);
  assert.equal(getAllProducts()[0].name, 'Nasi Uji');
});

test('harga, kategori, dan panjang data produk divalidasi', () => {
  reset();
  assert.throws(() => saveProduct({ ...validProduct, price: 999 }), /Harga menu/);
  assert.throws(() => saveProduct({ ...validProduct, price: 1000.5 }), /Harga menu/);
  assert.throws(() => saveProduct({ ...validProduct, category: 'lainnya' }), /Kategori/);
  assert.throws(() => saveProduct({ ...validProduct, name: 'N'.repeat(101) }), /Nama menu/);
  assert.throws(() => saveProduct({ ...validProduct, description: 'D'.repeat(501) }), /Deskripsi/);
  assert.equal(StorageService.getProducts().length, 0);
});

test('gagal menulis LocalStorage dilaporkan dan tidak dianggap berhasil', () => {
  reset();
  localStorage.failWrites = true;
  assert.throws(() => saveProduct(validProduct), /gagal disimpan/);
});

test('soft delete menonaktifkan produk dan mempertahankan riwayat datanya', () => {
  reset();
  saveProduct(validProduct);
  assert.equal(softDeleteProduct('P901'), true);
  assert.equal(StorageService.getProducts()[0].deleted, true);
  assert.equal(StorageService.getProducts()[0].available, false);
  assert.equal(getAllProducts().length, 0);
});

test('soft delete untuk ID yang tidak ada tidak mengubah data', () => {
  reset();
  assert.equal(softDeleteProduct('P999'), false);
  assert.deepEqual(StorageService.getProducts(), []);
});
