import { StorageService } from './storage-service.js';

export const ORDER_STATUS = Object.freeze({
  AWAITING_PAYMENT: 'Menunggu pembayaran',
  AWAITING_CONFIRMATION: 'Menunggu konfirmasi',
  CONFIRMED: 'Dikonfirmasi',
  PROCESS: 'Diproses',
  DONE: 'Selesai',
  REJECTED: 'Ditolak',
  CANCELLED: 'Dibatalkan'
});

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: 'Belum dibayar',
  PAID: 'Berhasil (Simulasi)'
});

const STATUS_TRANSITIONS = {
  [ORDER_STATUS.AWAITING_PAYMENT]: [ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.AWAITING_CONFIRMATION]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.REJECTED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESS, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PROCESS]: [ORDER_STATUS.DONE],
  [ORDER_STATUS.DONE]: [],
  [ORDER_STATUS.REJECTED]: [],
  [ORDER_STATUS.CANCELLED]: []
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

function normalizeOrder(order) {
  if (order.status !== 'Menunggu') return order;
  return {
    ...order,
    status: order.paymentStatus === PAYMENT_STATUS.PAID
      ? ORDER_STATUS.AWAITING_CONFIRMATION
      : ORDER_STATUS.AWAITING_PAYMENT
  };
}

function saveUpdatedOrder(orders, index, changes) {
  orders[index] = { ...orders[index], ...changes, updatedAt: new Date().toISOString() };
  return StorageService.saveOrders(orders);
}

export function createOrder(payload) {
  if (!payload || !Array.isArray(payload.items) || !payload.items.length) {
    throw new TypeError('Data pesanan tidak lengkap.');
  }

  const orders = StorageService.getOrders();
  if (StorageService.hasReadError('orders')) {
    throw new Error('Data pesanan di browser rusak dan tidak dapat diubah otomatis.');
  }
  if (!Array.isArray(orders)) throw new Error('Data pesanan tidak dapat dibaca.');

  const order = {
    ...payload,
    id: generateOrderId(orders),
    status: ORDER_STATUS.AWAITING_PAYMENT,
    paymentStatus: PAYMENT_STATUS.UNPAID,
    paymentMethod: null,
    paidAt: null,
    createdAt: new Date().toISOString()
  };

  if (!StorageService.saveOrders([...orders, order])) {
    throw new Error('Pesanan gagal disimpan. Periksa ruang penyimpanan browser.');
  }
  return order;
}

export function getAllOrders() {
  const orders = StorageService.getOrders();
  return Array.isArray(orders) ? orders.map(normalizeOrder) : [];
}

export function getOrderById(id) {
  return getAllOrders().find(order => order.id === id) || null;
}

export function payOrder(orderId) {
  const orders = StorageService.getOrders();
  if (!Array.isArray(orders)) return false;
  const index = orders.findIndex(order => order.id === orderId);
  if (index === -1) return false;

  const order = normalizeOrder(orders[index]);
  if (order.status !== ORDER_STATUS.AWAITING_PAYMENT || order.paymentStatus !== PAYMENT_STATUS.UNPAID) {
    return false;
  }

  return saveUpdatedOrder(orders, index, {
    paymentStatus: PAYMENT_STATUS.PAID,
    paymentMethod: 'Simulasi',
    paidAt: new Date().toISOString(),
    status: ORDER_STATUS.AWAITING_CONFIRMATION
  });
}

export function getAllowedNextStatuses(order) {
  const current = normalizeOrder(order);
  return STATUS_TRANSITIONS[current.status] || [];
}

export function updateOrderStatus(orderId, status) {
  const orders = StorageService.getOrders();
  if (!Array.isArray(orders)) return false;
  const index = orders.findIndex(order => order.id === orderId);
  if (index === -1) return false;

  const current = normalizeOrder(orders[index]);
  if (!getAllowedNextStatuses(current).includes(status)) return false;
  if (current.status === ORDER_STATUS.AWAITING_CONFIRMATION && current.paymentStatus !== PAYMENT_STATUS.PAID) return false;

  return saveUpdatedOrder(orders, index, { status });
}
