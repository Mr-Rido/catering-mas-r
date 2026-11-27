// Operasi pesanan
import { StorageService } from './storage-service.js';

export const ORDER_STATUS = {
  PENDING:   'Menunggu',
  PROCESS:   'Diproses',
  DONE:      'Selesai',
  CANCELLED: 'Dibatalkan'
};

// Buat ID unik: ORD-YYYYMMDD-XXXXX
function generateOrderId() {
  const d   = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `ORD-${date}-${rand}`;
}

export function createOrder(payload) {
  const orders = StorageService.getOrders();
  const order  = {
    id:        generateOrderId(),
    status:    ORDER_STATUS.PENDING,
    createdAt: new Date().toISOString(),
    ...payload
  };
  orders.push(order);
  StorageService.saveOrders(orders);
  return order;
}

export function getAllOrders() {
  return StorageService.getOrders();
}

export function getOrderById(id) {
  return StorageService.getOrders().find(o => o.id === id) || null;
}

export function updateOrderStatus(orderId, status) {
  const orders = StorageService.getOrders();
  const idx    = orders.findIndex(o => o.id === orderId);
  if (idx !== -1) {
    orders[idx].status = status;
    orders[idx].updatedAt = new Date().toISOString();
    StorageService.saveOrders(orders);
    return true;
  }
  return false;
}
