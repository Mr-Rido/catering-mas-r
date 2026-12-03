import { StorageService } from './storage-service.js';

export const ORDER_STATUS = {
  PENDING: 'Menunggu',
  PROCESS: 'Diproses',
  DONE: 'Selesai',
  CANCELLED: 'Dibatalkan'
};

function generateOrderId(orders) {
  let id;
  do {
    const date = new Date();
    const day = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
    const token = globalThis.crypto?.randomUUID?.().replaceAll('-', '').slice(0, 8).toUpperCase()
      || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
    id = `ORD-${day}-${token}`;
  } while (orders.some(order => order.id === id));
  return id;
}

export function createOrder(payload) {
  if (!payload || !Array.isArray(payload.items) || !payload.items.length) {
    throw new TypeError('Data pesanan tidak lengkap.');
  }

  const orders = StorageService.getOrders();
  if (!Array.isArray(orders)) throw new Error('Data pesanan tidak dapat dibaca.');

  const order = {
    id: generateOrderId(orders),
    status: ORDER_STATUS.PENDING,
    paymentStatus: 'Belum dibayar',
    createdAt: new Date().toISOString(),
    ...payload
  };

  if (!StorageService.saveOrders([...orders, order])) {
    throw new Error('Pesanan gagal disimpan. Periksa ruang penyimpanan browser.');
  }
  return order;
}

export function getAllOrders() {
  const orders = StorageService.getOrders();
  return Array.isArray(orders) ? orders : [];
}

export function getOrderById(id) {
  return getAllOrders().find(order => order.id === id) || null;
}

export function updateOrderStatus(orderId, status) {
  const orders = getAllOrders();
  const index = orders.findIndex(order => order.id === orderId);
  if (index === -1) return false;
  orders[index] = { ...orders[index], status, updatedAt: new Date().toISOString() };
  return StorageService.saveOrders(orders);
}
