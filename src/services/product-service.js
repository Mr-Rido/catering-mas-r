import { StorageService } from './storage-service.js';
import { SEED_PRODUCTS } from '../data/products.js';
import { ensureCategories, getCategories } from './category-service.js';

export function ensureProducts() {
  if (StorageService.hasReadError('products')) {
    throw new Error('Data menu di browser rusak dan tidak dapat dibaca. Data lama tidak ditimpa otomatis.');
  }
  ensureCategories();
  return StorageService.seedProducts(SEED_PRODUCTS);
}

export function getAllProducts() {
  return StorageService.getProducts().filter(product => !product.deleted);
}

export function getAvailableProducts() {
  return getAllProducts().filter(product => product.available);
}

export function getProductById(id) {
  return StorageService.getProducts().find(product => product.id === id) || null;
}

export function saveProduct(product) {
  if (!product || typeof product !== 'object') throw new TypeError('Data menu tidak valid.');
  if (typeof product.id !== 'string' || !product.id.trim()) throw new TypeError('ID menu tidak valid.');
  if (typeof product.name !== 'string' || !product.name.trim() || product.name.length > 100) {
    throw new TypeError('Nama menu wajib diisi dan maksimal 100 karakter.');
  }
  if (typeof product.category !== 'string' || !getCategories().some(category => category.name.toLocaleLowerCase('id') === product.category.toLocaleLowerCase('id'))) {
    throw new TypeError('Kategori menu tidak valid.');
  }
  if (!Number.isSafeInteger(product.price) || product.price < 1000) throw new TypeError('Harga menu minimal Rp1.000.');
  if (typeof product.description !== 'string' || !product.description.trim() || product.description.length > 500) {
    throw new TypeError('Deskripsi menu wajib diisi dan maksimal 500 karakter.');
  }

  const list = StorageService.getProducts();
  if (StorageService.hasReadError('products')) {
    throw new Error('Data menu tidak dapat dibaca. Penyimpanan tidak diubah.');
  }

  const index = list.findIndex(item => item.id === product.id);
  if (index >= 0) list[index] = product;
  else list.push(product);

  if (!StorageService.saveProducts(list)) {
    throw new Error('Menu gagal disimpan. Periksa ruang penyimpanan browser.');
  }
  return product;
}

export function softDeleteProduct(id) {
  const list = StorageService.getProducts();
  if (StorageService.hasReadError('products')) throw new Error('Data menu tidak dapat dibaca.');
  const index = list.findIndex(product => product.id === id);
  if (index === -1) return false;
  list[index] = { ...list[index], deleted: true, available: false };
  if (!StorageService.saveProducts(list)) throw new Error('Menu gagal dihapus. Periksa ruang penyimpanan browser.');
  return true;
}

export function generateId() {
  const list = StorageService.getProducts();
  if (StorageService.hasReadError('products')) throw new Error('Data menu tidak dapat dibaca.');
  const numbers = list
    .map(product => Number.parseInt(String(product.id).replace(/^P/, ''), 10))
    .filter(Number.isSafeInteger);
  const next = numbers.length ? Math.max(...numbers) + 1 : 1;
  return `P${String(next).padStart(3, '0')}`;
}
