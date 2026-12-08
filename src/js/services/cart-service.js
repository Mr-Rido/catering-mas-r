import { APP_CONFIG } from '../config.js';
import { StorageService } from './storage-service.js';
import { getAllProducts } from './product-service.js';

export function getCart() {
  const cart = StorageService.getCart();
  if (!Array.isArray(cart)) return [];
  return cart
    .filter(item => item && typeof item.id === 'string')
    .map(item => ({ id: item.id, qty: Number(item.qty) }))
    .filter(item => Number.isSafeInteger(item.qty) && item.qty > 0);
}

export function getCartDetails() {
  const products = getAllProducts();
  return getCart().map(item => {
    const product = products.find(entry => entry.id === item.id);
    return {
      productId: item.id,
      product,
      quantity: item.qty,
      unitPrice: product?.price,
      subtotal: product ? product.price * item.qty : 0
    };
  });
}

export function getCartTotals(orderType = '') {
  const items = getCartDetails();
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const deliveryFee = orderType === APP_CONFIG.serviceTypes.DELIVERY
    ? APP_CONFIG.deliveryFee
    : 0;

  return {
    items,
    quantity,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee
  };
}

export function validateCart(orderType) {
  const errors = [];
  const items = getCartDetails();
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);

  if (!items.length) errors.push('Keranjang masih kosong.');
  if (items.some(item => !item.product || item.product.deleted || !item.product.available)) {
    errors.push('Ada menu yang sudah tidak tersedia. Periksa kembali keranjang Anda.');
  }
  if (items.some(item => !Number.isSafeInteger(item.unitPrice) || item.unitPrice < 0 || !Number.isSafeInteger(item.subtotal))) {
    errors.push('Harga menu tidak valid. Muat ulang halaman dan periksa kembali keranjang.');
  }
  const totals = getCartTotals(orderType);
  if (!Number.isSafeInteger(totals.subtotal) || !Number.isSafeInteger(totals.total)) {
    errors.push('Total pesanan melebihi batas perhitungan yang didukung. Kurangi jumlah pesanan.');
  }

  if (orderType === APP_CONFIG.serviceTypes.DINE_IN && quantity < APP_CONFIG.minimumOrder.dineIn) {
    errors.push(`Dine-in membutuhkan minimal ${APP_CONFIG.minimumOrder.dineIn} porsi total. Saat ini ${quantity} porsi.`);
  }

  if (orderType === APP_CONFIG.serviceTypes.DELIVERY && quantity < APP_CONFIG.minimumOrder.delivery) {
    errors.push(`Delivery membutuhkan minimal ${APP_CONFIG.minimumOrder.delivery} porsi total. Saat ini ${quantity} porsi.`);
  }

  if (![APP_CONFIG.serviceTypes.DINE_IN, APP_CONFIG.serviceTypes.DELIVERY].includes(orderType)) {
    errors.push('Pilih jenis pesanan terlebih dahulu.');
  }

  return { valid: errors.length === 0, errors, ...getCartTotals(orderType) };
}

export function saveCart(cart) {
  if (!Array.isArray(cart)) throw new TypeError('Format keranjang tidak valid.');
  if (StorageService.hasReadError('cart')) {
    throw new Error('Data keranjang di browser rusak dan tidak dapat diubah otomatis.');
  }
  const normalized = cart.map(item => ({
    id: String(item.id || ''),
    qty: Number(item.qty)
  }));

  if (normalized.some(item => !item.id || !Number.isSafeInteger(item.qty) || item.qty < 1)) {
    throw new TypeError('Data jumlah menu di keranjang tidak valid.');
  }
  if (!StorageService.saveCart(normalized)) {
    throw new Error('Keranjang gagal disimpan. Periksa ruang penyimpanan browser.');
  }
  window.dispatchEvent(new CustomEvent('cart:updated'));
  return normalized;
}

export function addCartItem(productId) {
  const product = getAllProducts().find(item => item.id === productId);
  if (!product || !product.available || product.deleted) throw new Error('Menu tidak tersedia.');

  const cart = getCart();
  const item = cart.find(entry => entry.id === productId);
  if (item) item.qty += 1;
  else cart.push({ id: productId, qty: 1 });
  return saveCart(cart);
}

export function changeCartQuantity(productId, delta) {
  if (delta > 0) {
    const product = getAllProducts().find(item => item.id === productId);
    if (!product || !product.available || product.deleted) {
      throw new Error('Menu sedang tidak tersedia untuk ditambah.');
    }
  }
  const cart = getCart();
  const item = cart.find(entry => entry.id === productId);
  if (!item) return cart;
  item.qty += delta;
  if (item.qty < 1) throw new RangeError('Jumlah minimum setiap menu adalah 1 porsi.');
  return saveCart(cart);
}

export function removeCartItem(productId) {
  return saveCart(getCart().filter(item => item.id !== productId));
}
