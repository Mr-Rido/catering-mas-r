import test from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}

globalThis.localStorage = new MemoryStorage();
const { StorageService } = await import('../src/services/storage-service.js');
const { getCategories, saveCategory, deleteCategory } = await import('../src/services/category-service.js');
const { saveProduct, getAllProducts } = await import('../src/services/product-service.js');

function reset() { globalThis.localStorage = new MemoryStorage(); }
const product = { id: 'P901', name: 'Menu Uji', category: 'Makanan', price: 25000, description: 'Deskripsi uji', image: null, available: true, deleted: false };

test('kategori awal dibuat dan dapat dibaca', () => {
  reset();
  assert.deepEqual(getCategories().map(category => category.name), ['Makanan', 'Minuman']);
});

test('kategori baru dapat ditambahkan dan nama duplikat ditolak tanpa membedakan kapital', () => {
  reset();
  const created = saveCategory('Paket Hemat');
  assert.equal(created.name, 'Paket Hemat');
  assert.throws(() => saveCategory('paket hemat'), /sudah digunakan/);
});

test('kategori dapat diubah dan nama kategori produk ikut diperbarui', () => {
  reset();
  const category = getCategories().find(item => item.name === 'Makanan');
  saveProduct(product);
  saveCategory('Hidangan', category.id);
  assert.equal(getAllProducts()[0].category, 'Hidangan');
  assert.equal(getCategories().some(item => item.name === 'Hidangan'), true);
});

test('kategori yang masih digunakan produk tidak dapat dihapus', () => {
  reset();
  saveProduct(product);
  const category = getCategories().find(item => item.name === 'Makanan');
  assert.throws(() => deleteCategory(category.id), /masih digunakan/);
});

test('kategori yang tidak digunakan dapat dihapus', () => {
  reset();
  const category = saveCategory('Paket Hemat');
  assert.equal(deleteCategory(category.id), true);
  assert.equal(getCategories().some(item => item.id === category.id), false);
});

test('nama kategori kosong dan terlalu panjang ditolak', () => {
  reset();
  assert.throws(() => saveCategory('   '), /wajib diisi/);
  assert.throws(() => saveCategory('K'.repeat(41)), /maksimal 40/);
});

test('kategori terakhir tidak dapat dihapus', () => {
  reset();
  const categories = getCategories();
  for (const category of categories) deleteCategory(category.id);
  assert.throws(() => deleteCategory(getCategories()[0].id), /Minimal harus ada satu kategori/);
});
