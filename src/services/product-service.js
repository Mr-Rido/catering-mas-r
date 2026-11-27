// Operasi produk dari/ke LocalStorage
import { StorageService } from './storage-service.js';
import { SEED_PRODUCTS }  from '../data/products.js';

// Pastikan seed ada
export function ensureProducts() {
  StorageService.seedProducts(SEED_PRODUCTS);
}

// Semua produk aktif (tidak dihapus soft-delete)
export function getAllProducts() {
  return StorageService.getProducts().filter(p => !p.deleted);
}

// Produk tersedia saja
export function getAvailableProducts() {
  return getAllProducts().filter(p => p.available);
}

// Cari berdasarkan id
export function getProductById(id) {
  return StorageService.getProducts().find(p => p.id === id) || null;
}

// CRUD admin
export function saveProduct(product) {
  const list = StorageService.getProducts();
  const idx  = list.findIndex(p => p.id === product.id);
  if (idx !== -1) list[idx] = product;
  else list.push(product);
  StorageService.saveProducts(list);
}

export function softDeleteProduct(id) {
  const list = StorageService.getProducts();
  const idx  = list.findIndex(p => p.id === id);
  if (idx !== -1) { list[idx].deleted = true; StorageService.saveProducts(list); }
}

export function generateId() {
  const list = StorageService.getProducts();
  const nums = list.map(p => parseInt(p.id.replace('P', ''), 10)).filter(n => !isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  return 'P' + String(next).padStart(3, '0');
}
