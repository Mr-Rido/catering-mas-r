import { StorageService } from './storage-service.js';

export const DEFAULT_CATEGORIES = [
  { id: 'CAT001', name: 'Makanan' },
  { id: 'CAT002', name: 'Minuman' }
];

export function ensureCategories() {
  const categories = StorageService.getCategories();
  if (StorageService.hasReadError('categories')) throw new Error('Data kategori rusak dan tidak dapat dibaca. Data lama tidak ditimpa otomatis.');
  if (!categories.length) {
    const products = StorageService.getProducts();
    const names = [...new Set(products.map(product => String(product.category || '').trim()).filter(Boolean))];
    const initial = names.length ? names.map((name, index) => ({ id: 'CAT' + String(index + 1).padStart(3, '0'), name })) : DEFAULT_CATEGORIES;
    if (!StorageService.saveCategories(initial)) throw new Error('Kategori awal gagal disimpan.');
    return initial;
  }
  return categories;
}

export function getCategories() {
  return ensureCategories().slice().sort((a, b) => a.name.localeCompare(b.name, 'id'));
}

export function saveCategory(name, id = null) {
  const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
  if (!cleanName || cleanName.length > 40) throw new TypeError('Nama kategori wajib diisi dan maksimal 40 karakter.');
  const categories = ensureCategories();
  if (categories.some(category => category.name.toLocaleLowerCase('id') === cleanName.toLocaleLowerCase('id') && category.id !== id)) throw new Error('Nama kategori sudah digunakan.');
  if (id) {
    const index = categories.findIndex(category => category.id === id);
    if (index < 0) throw new Error('Kategori tidak ditemukan.');
    const products = StorageService.getProducts();
    if (StorageService.hasReadError('products')) throw new Error('Data produk tidak dapat dibaca.');
    const previousName = categories[index].name;
    const updatedProducts = products.map(product => String(product.category || '').toLocaleLowerCase('id') === previousName.toLocaleLowerCase('id') ? { ...product, category: cleanName } : product);
    if (!StorageService.saveProducts(updatedProducts)) throw new Error('Nama kategori gagal diperbarui pada produk.');
    categories[index] = { ...categories[index], name: cleanName };
    if (!StorageService.saveCategories(categories)) {
      StorageService.saveProducts(products);
      throw new Error('Kategori gagal disimpan. Perubahan produk dikembalikan.');
    }
    return categories[index];
  }
  const numbers = categories.map(category => Number(String(category.id).replace(/^CAT/, ''))).filter(Number.isSafeInteger);
  const category = { id: 'CAT' + String((numbers.length ? Math.max(...numbers) : 0) + 1).padStart(3, '0'), name: cleanName };
  if (!StorageService.saveCategories([...categories, category])) throw new Error('Kategori gagal disimpan.');
  return category;
}

export function deleteCategory(id) {
  const categories = ensureCategories();
  const category = categories.find(item => item.id === id);
  if (!category) return false;
  if (categories.length === 1) throw new Error('Minimal harus ada satu kategori.');
  const products = StorageService.getProducts();
  if (StorageService.hasReadError('products')) throw new Error('Data produk tidak dapat dibaca.');
  if (products.some(product => !product.deleted && String(product.category || '').toLocaleLowerCase('id') === category.name.toLocaleLowerCase('id'))) throw new Error('Kategori masih digunakan produk. Pindahkan produk ke kategori lain terlebih dahulu.');
  if (!StorageService.saveCategories(categories.filter(item => item.id !== id))) throw new Error('Kategori gagal dihapus.');
  return true;
}