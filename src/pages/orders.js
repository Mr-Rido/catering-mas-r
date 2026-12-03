import { initCustomerNavigation } from '../components/customer-navigation.js';
import { initNavbar, initPageTransitions } from '../interactions/jquery.js';
import {
  getAllOrders, getOrderById, payOrder, ORDER_STATUS, PAYMENT_STATUS
} from '../services/order-service.js';
import { formatRupiah } from '../utils/formatter.js';

let activeTrackedOrderId = null;

document.addEventListener('DOMContentLoaded', init);

function init() {
  initCustomerNavigation('orders');
  initNavbar();
  initPageTransitions();
  document.getElementById('trackOrderForm')?.addEventListener('submit', trackOrder);
  document.getElementById('orderHistoryList')?.addEventListener('click', handleHistoryAction);
  renderOrderHistory();
  window.addEventListener('storage', event => {
    if (event.key !== 'catering_orders') return;
    renderOrderHistory();
    if (activeTrackedOrderId) {
      const latest = getOrderById(activeTrackedOrderId);
      if (latest) showTrackedOrder(latest);
    }
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function formatOrderDate(value) {
  if (!value) return 'Tanggal tidak tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }).format(date);
}

function statusDescription(status) {
  return {
    [ORDER_STATUS.AWAITING_PAYMENT]: 'Pesanan sudah dibuat. Selesaikan pembayaran simulasi.',
    [ORDER_STATUS.AWAITING_CONFIRMATION]: 'Pembayaran tercatat. Pesanan menunggu pemeriksaan admin.',
    [ORDER_STATUS.CONFIRMED]: 'Admin telah mengonfirmasi pesanan Anda.',
    [ORDER_STATUS.PROCESS]: 'Pesanan sedang disiapkan.',
    [ORDER_STATUS.OUT_FOR_DELIVERY]: 'Pesanan sedang dalam perjalanan menuju alamat Anda.',
    [ORDER_STATUS.RECEIVED]: 'Pesanan telah diterima.',
    [ORDER_STATUS.DONE]: 'Pesanan dine-in telah selesai.',
    [ORDER_STATUS.REJECTED]: 'Pesanan tidak dapat dipenuhi oleh admin.',
    [ORDER_STATUS.CANCELLED]: 'Pesanan telah dibatalkan.'
  }[status] || 'Status pesanan belum tersedia.';
}

function renderOrderHistory() {
  const list = document.getElementById('orderHistoryList');
  const empty = document.getElementById('ordersEmpty');
  if (!list || !empty) return;

  const orders = getAllOrders().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  list.replaceChildren();
  empty.classList.toggle('hidden', orders.length > 0);

  orders.forEach(order => {
    const card = document.createElement('article');
    card.className = 'order-card';
    const canPay = order.paymentStatus === PAYMENT_STATUS.UNPAID
      && order.status === ORDER_STATUS.AWAITING_PAYMENT;
    card.innerHTML = `
      <div class="order-card__top">
        <div>
          <p class="orders-eyebrow">Nomor pesanan</p>
          <strong class="order-card__id">${escapeHtml(order.id)}</strong>
          <p class="order-card__date">${escapeHtml(formatOrderDate(order.createdAt))}</p>
        </div>
        <span class="order-status">${escapeHtml(order.status)}</span>
      </div>
      <div class="order-card__meta">
        <span>${order.orderType === 'delivery' ? 'Delivery' : 'Dine-in'}</span>
        <span>Pembayaran: ${escapeHtml(order.paymentStatus || PAYMENT_STATUS.UNPAID)}</span>
      </div>
      <div class="order-card__bottom">
        <strong>${escapeHtml(formatRupiah(order.total))}</strong>
        <div class="order-card__actions">
          <button class="btn btn--outline btn--sm" type="button" data-view-order="${escapeHtml(order.id)}">Lihat Detail</button>
          ${canPay ? `<button class="btn btn--gold btn--sm" type="button" data-pay-order="${escapeHtml(order.id)}">Bayar (Simulasi)</button>` : ''}
        </div>
      </div>`;
    list.append(card);
  });
}

function handleHistoryAction(event) {
  const payButton = event.target.closest('[data-pay-order]');
  const viewButton = event.target.closest('[data-view-order]');

  if (payButton) {
    const id = payButton.dataset.payOrder;
    if (payOrder(id)) {
      renderOrderHistory();
      showTrackedOrder(getOrderById(id));
      return;
    }
    setFeedback('Pembayaran tidak dapat diproses. Periksa status pesanan Anda.');
  }

  if (viewButton) {
    const order = getOrderById(viewButton.dataset.viewOrder);
    if (order) showTrackedOrder(order);
  }
}

function trackOrder(event) {
  event.preventDefault();
  const id = document.getElementById('trackOrderId').value.trim().toUpperCase();
  const phone = document.getElementById('trackPhone').value.trim().replace(/[\s-]/g, '');
  const order = getOrderById(id);

  if (!order || order.customerPhone !== phone) {
    setFeedback('Pesanan tidak ditemukan. Periksa kembali nomor pesanan dan nomor telepon.');
    document.getElementById('trackedOrder')?.classList.add('hidden');
    return;
  }

  setFeedback('');
  showTrackedOrder(order);
}

function setFeedback(message) {
  const feedback = document.getElementById('trackFeedback');
  if (!feedback) return;
  feedback.textContent = message;
  feedback.classList.toggle('hidden', !message);
}

function showTrackedOrder(order) {
  activeTrackedOrderId = order?.id || null;
  const panel = document.getElementById('trackedOrder');
  if (!panel || !order) return;

  const timeline = [
    ORDER_STATUS.AWAITING_PAYMENT,
    ORDER_STATUS.AWAITING_CONFIRMATION,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PROCESS,
    ...(order.orderType === 'delivery'
      ? [ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.RECEIVED]
      : [ORDER_STATUS.DONE])
  ];
  const terminal = [ORDER_STATUS.REJECTED, ORDER_STATUS.CANCELLED].includes(order.status);
  const activeIndex = timeline.indexOf(order.status);
  const steps = timeline.map((status, index) => {
    const completed = activeIndex >= index && !terminal;
    return `<li class="order-timeline__step ${completed ? 'is-complete' : ''} ${status === order.status ? 'is-current' : ''}">
      <span class="order-timeline__marker"></span>
      <div><strong>${escapeHtml(status)}</strong><p>${escapeHtml(statusDescription(status))}</p></div>
    </li>`;
  }).join('');

  const items = (order.items || []).map(item => `
    <li><span>${escapeHtml(item.productName)} × ${escapeHtml(item.quantity)}</span><strong>${escapeHtml(formatRupiah(item.subtotal))}</strong></li>
  `).join('');

  const canPay = order.paymentStatus === PAYMENT_STATUS.UNPAID
    && order.status === ORDER_STATUS.AWAITING_PAYMENT;

  panel.innerHTML = `
    <div class="orders-detail__heading">
      <div><p class="orders-eyebrow">Detail dan status</p><h2>${escapeHtml(order.id)}</h2></div>
      <span class="order-status">${escapeHtml(order.status)}</span>
    </div>
    <p class="orders-detail__summary">${escapeHtml(statusDescription(order.status))}</p>
    <div class="orders-detail__grid">
      <div><span>Tanggal dibuat</span><strong>${escapeHtml(formatOrderDate(order.createdAt))}</strong></div>
      <div><span>Pembayaran</span><strong>${escapeHtml(order.paymentStatus || PAYMENT_STATUS.UNPAID)}</strong></div>
      <div><span>Jenis pesanan</span><strong>${order.orderType === 'delivery' ? 'Delivery' : 'Dine-in'}</strong></div>
      <div><span>${order.orderType === 'delivery' ? 'Estimasi pengantaran' : 'Jadwal kedatangan'}</span><strong>${escapeHtml(order.orderType === 'delivery' ? formatOrderDate(order.estimatedDeliveryAt) : order.scheduledFor ? order.scheduledFor.replace('T', ' ') : '-')}</strong></div>
      ${order.orderType === 'delivery' ? `<div class="orders-detail__wide"><span>Alamat</span><strong>${escapeHtml(order.address)}</strong></div>` : ''}
    </div>
    <h3>Rincian menu</h3>
    <ul class="orders-detail__items">${items}</ul>
    <div class="orders-detail__total"><span>Total pembayaran</span><strong>${escapeHtml(formatRupiah(order.total))}</strong></div>
    <h3>Perjalanan pesanan</h3>
    ${terminal ? `<p class="orders-terminal">${escapeHtml(statusDescription(order.status))}</p>` : ''}
    <ol class="order-timeline">${steps}</ol>
    ${canPay ? '<button class="btn btn--gold" type="button" data-pay-tracked>Bayar Sekarang (Simulasi)</button>' : ''}
    <p class="orders-simulation-note">Pembayaran simulasi tidak memindahkan uang. Status berikutnya menunggu tindakan admin.</p>`;

  panel.classList.remove('hidden');
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

  panel.querySelector('[data-pay-tracked]')?.addEventListener('click', () => {
    if (payOrder(order.id)) {
      renderOrderHistory();
      showTrackedOrder(getOrderById(order.id));
    } else {
      setFeedback('Pembayaran tidak dapat diproses. Periksa status pesanan Anda.');
    }
  });
}
