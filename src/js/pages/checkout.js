import { initSmoothScroll, initPageTransitions } from '../utils/jquery.js';
import { initCustomerNavigation, updateCustomerCartCount } from '../components/customer-navigation.js';
import { StorageService } from '../services/storage-service.js';
import { ensureProducts } from '../services/product-service.js';
import { getCart, getCartTotals, validateCart } from '../services/cart-service.js';
import { createOrder, payOrder, getOrderById, PAYMENT_STATUS } from '../services/order-service.js';
import { APP_CONFIG } from '../config.js';
import { formatRupiah } from '../utils/formatter.js';
import { setFooterYear, showToast } from '../utils/dom.js';
import { getLocalDate, getLocalTime, validateScheduledDelivery } from '../utils/schedule-validator.js';

const SERVICE = APP_CONFIG.serviceTypes;
let submitting = false;

document.addEventListener('DOMContentLoaded', init);

function init() {
  initCustomerNavigation('cart');
  initPageTransitions();
  initSmoothScroll();
  setFooterYear();

  try {
    ensureProducts();
  } catch (error) {
    console.error('Checkout init:', error);
    showToast(error.message || 'Data menu tidak dapat dibaca.', 'error');
    showEmptyState();
    return;
  }

  const cart = getCart();
  if (!cart.length) {
    showEmptyState();
    return;
  }

  bindServiceOptions();
  bindDeliverySchedule();
  bindFieldErrorClear();
  bindForm();
  setMinimumScheduleDate();
  syncServiceFields();
  renderSummary();
  window.addEventListener('storage', handleStorageChange);
  window.addEventListener('cart:updated', renderSummary);
}

function showEmptyState() {
  document.getElementById('checkoutEmpty')?.classList.remove('hidden');
  document.getElementById('checkoutLayout')?.classList.add('hidden');
}

function showCheckoutState() {
  document.getElementById('checkoutEmpty')?.classList.add('hidden');
  document.getElementById('checkoutLayout')?.classList.remove('hidden');
}

function renderSummary() {
  const orderType = document.querySelector('input[name="orderType"]:checked')?.value || '';
  const totals = getCartTotals(orderType);
  const list = document.getElementById('orderItems');
  if (!list) return;
  if (!totals.items.length) {
    showEmptyState();
    return;
  }

  list.replaceChildren();
  totals.items.forEach(item => {
    const row = document.createElement('li');
    row.className = 'order-item';
    const name = document.createElement('span');
    name.className = 'order-item__name';
    name.textContent = item.product?.name || 'Menu tidak ditemukan';
    const qty = document.createElement('span');
    qty.className = 'order-item__qty';
    qty.textContent = `× ${item.quantity} porsi`;
    const price = document.createElement('span');
    price.className = 'order-item__price';
    price.textContent = formatRupiah(item.subtotal);
    row.append(name, qty, price);
    list.append(row);
  });

  document.getElementById('summarySubtotal').textContent = formatRupiah(totals.subtotal);
  document.getElementById('summaryDeliveryFee').textContent = formatRupiah(totals.deliveryFee);
  document.getElementById('summaryTotal').textContent = formatRupiah(totals.total);

  const note = document.getElementById('summaryMinNote');
  if (note) note.textContent = orderType === SERVICE.DELIVERY
    ? `Delivery minimal ${APP_CONFIG.minimumOrder.delivery} porsi total. Biaya pengiriman tetap Rp15.000.`
    : `Dine-in minimal ${APP_CONFIG.minimumOrder.dineIn} porsi total. Datang langsung, tanpa reservasi.`;

  updateCustomerCartCount();
  updateRequirementWarning();
}

function syncServiceFields() {
  const orderType = document.querySelector('input[name="orderType"]:checked')?.value || '';
  const delivery = orderType === SERVICE.DELIVERY;
  const addressInput = document.getElementById('custAddress');
  const dateInput = document.getElementById('scheduledDate');
  const timeInput = document.getElementById('scheduledTime');

  document.getElementById('addressGroup')?.classList.toggle('hidden', !delivery);
  document.getElementById('deliveryScheduleGroup')?.classList.toggle('hidden', !delivery);

  if (addressInput) addressInput.required = delivery;

  if (!delivery) {
    if (addressInput) addressInput.value = '';
    if (dateInput) { dateInput.value = ''; dateInput.required = false; }
    if (timeInput) { timeInput.value = ''; timeInput.required = false; }
    const asapRadio = document.querySelector('input[name="deliveryMode"][value="asap"]');
    if (asapRadio) asapRadio.checked = true;
    document.getElementById('scheduleFields')?.classList.add('hidden');
    clearFieldError('custAddressError', 'custAddress');
    clearFieldError('scheduledDateError', 'scheduledDate');
    clearFieldError('scheduledTimeError', 'scheduledTime');
  } else {
    const mode = document.querySelector('input[name="deliveryMode"]:checked')?.value || 'asap';
    const scheduled = mode === 'scheduled';
    document.getElementById('scheduleFields')?.classList.toggle('hidden', !scheduled);
    if (dateInput) {
      dateInput.required = scheduled;
      if (scheduled && !dateInput.value) dateInput.value = getLocalDate();
    }
    if (timeInput) timeInput.required = scheduled;
  }
}

function bindServiceOptions() {
  document.querySelectorAll('input[name="orderType"]').forEach(radio => {
    radio.addEventListener('change', () => {
      clearFieldError('orderTypeError');
      syncServiceFields();
      renderSummary();
    });
  });
}

function bindDeliverySchedule() {
  document.querySelectorAll('input[name="deliveryMode"]').forEach(radio => {
    radio.addEventListener('change', () => {
      syncServiceFields();
      clearFieldError('scheduledDateError', 'scheduledDate');
      clearFieldError('scheduledTimeError', 'scheduledTime');
    });
  });
}

function bindFieldErrorClear() {
  const map = [
    ['custName', 'custNameError'],
    ['custPhone', 'custPhoneError'],
    ['custAddress', 'custAddressError'],
    ['orderNote', 'orderNoteError'],
    ['scheduledDate', 'scheduledDateError'],
    ['scheduledTime', 'scheduledTimeError']
  ];

  map.forEach(([inputId, errorId]) => {
    const el = document.getElementById(inputId);
    if (!el) return;
    const eventName = el.type === 'date' || el.type === 'time' ? 'change' : 'input';
    el.addEventListener(eventName, () => clearFieldError(errorId, inputId));
  });
}

function setMinimumScheduleDate() {
  const date = document.getElementById('scheduledDate');
  if (!date) return;
  const today = getLocalDate();
  date.min = today;
  if (!date.value) date.value = today;
}

function bindForm() {
  document.getElementById('checkoutForm')?.addEventListener('submit', event => {
    event.preventDefault();
    if (submitting) return;
    clearAllErrors();

    const data = collectFormData();
    if (!validateForm(data)) return;

    const check = validateCart(data.orderType);
    if (!check.valid) {
      showRuleAlert(check.errors[0]);
      return;
    }
    submitOrder(data);
  });
}

function collectFormData() {
  const checked = name => document.querySelector(`input[name="${name}"]:checked`)?.value || '';
  return {
    customerName: document.getElementById('custName').value.trim(),
    customerPhone: document.getElementById('custPhone').value.trim().replace(/[\s()-]/g, ''),
    orderType: checked('orderType'),
    address: document.getElementById('custAddress').value.trim(),
    deliveryMode: checked('deliveryMode') || 'asap',
    scheduledDate: document.getElementById('scheduledDate').value,
    scheduledTime: document.getElementById('scheduledTime').value,
    note: document.getElementById('orderNote').value.trim()
  };
}

function validateForm(data) {
  let valid = true;
  if (data.customerName.length < 2 || data.customerName.length > 80) {
    fieldError('custNameError', 'Nama harus terdiri dari 2–80 karakter.', 'custName');
    valid = false;
  }
  if (!/^(\+62|0)[0-9]{8,13}$/.test(data.customerPhone)) {
    fieldError('custPhoneError', 'Nomor telepon tidak valid. Contoh: 081234567890.', 'custPhone');
    valid = false;
  }
  if (![SERVICE.DINE_IN, SERVICE.DELIVERY].includes(data.orderType)) {
    fieldError('orderTypeError', 'Pilih jenis pesanan.');
    valid = false;
  }
  if (data.orderType === SERVICE.DELIVERY && data.address.length < 10) {
    fieldError('custAddressError', 'Masukkan alamat pengiriman lengkap (minimal 10 karakter).', 'custAddress');
    valid = false;
  }
  if (data.note.length > 500) {
    fieldError('orderNoteError', 'Catatan maksimal 500 karakter.', 'orderNote');
    valid = false;
  }

  if (data.orderType === SERVICE.DELIVERY && data.deliveryMode === 'scheduled') {
    const dateInput = document.getElementById('scheduledDate');
    const timeInput = document.getElementById('scheduledTime');
    const scheduleError = validateScheduledDelivery(data.scheduledDate, data.scheduledTime);
    if (scheduleError) {
      const errorId = !data.scheduledDate || data.scheduledDate < getLocalDate() || scheduleError.includes('tanggal')
        ? 'scheduledDateError'
        : 'scheduledTimeError';
      const inputId = errorId === 'scheduledDateError' ? 'scheduledDate' : 'scheduledTime';
      fieldError(errorId, scheduleError, inputId);
      valid = false;
    }
    if (dateInput) dateInput.min = getLocalDate();
    if (timeInput && data.scheduledDate === getLocalDate()) timeInput.min = getLocalTime();
    else if (timeInput) timeInput.removeAttribute('min');
  }
  return valid;
}

function fieldError(errorId, message, inputId) {
  const error = document.getElementById(errorId);
  if (error) {
    error.textContent = message;
    error.classList.remove('hidden');
  }
  if (inputId) document.getElementById(inputId)?.classList.add('form-control--error');
}

function clearFieldError(errorId, inputId) {
  const error = document.getElementById(errorId);
  if (error) {
    error.textContent = '';
    error.classList.add('hidden');
  }
  if (inputId) document.getElementById(inputId)?.classList.remove('form-control--error');
}

function clearAllErrors() {
  document.querySelectorAll('.form-error').forEach(el => {
    el.textContent = '';
    el.classList.add('hidden');
  });
  document.querySelectorAll('.form-control--error').forEach(el => el.classList.remove('form-control--error'));
}

function showRuleAlert(message) {
  const box = document.getElementById('checkoutRuleAlert');
  const text = document.getElementById('checkoutRuleAlertText');
  if (box && text) {
    text.textContent = message;
    box.classList.remove('hidden');
  }
}

function updateRequirementWarning() {
  const type = document.querySelector('input[name="orderType"]:checked')?.value || '';
  const check = validateCart(type);
  const submit = document.getElementById('submitOrder');
  const box = document.getElementById('checkoutRuleAlert');
  const text = document.getElementById('checkoutRuleAlertText');
  if (check.errors.length) {
    if (box && text) {
      text.textContent = check.errors[0];
      box.classList.remove('hidden');
    }
    if (submit) submit.disabled = true;
  } else {
    box?.classList.add('hidden');
    if (text) text.textContent = '';
    if (submit) submit.disabled = false;
  }
}

function submitOrder(data) {
  const button = document.getElementById('submitOrder');
  submitting = true;
  if (button) {
    button.disabled = true;
    button.textContent = 'Menyimpan pesanan…';
  }

  try {
    const current = validateCart(data.orderType);
    if (!current.valid) throw new Error(current.errors[0]);

    const items = current.items.map(item => ({
      productId: item.productId,
      productName: item.product.name,
      price: item.unitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal
    }));
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const deliveryFee = data.orderType === SERVICE.DELIVERY ? APP_CONFIG.deliveryFee : 0;
    const total = subtotal + deliveryFee;

    const order = createOrder({
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      orderType: data.orderType,
      address: data.orderType === SERVICE.DELIVERY ? data.address : null,
      deliveryMode: data.orderType === SERVICE.DELIVERY ? data.deliveryMode : null,
      scheduledFor: data.orderType === SERVICE.DELIVERY && data.deliveryMode === 'scheduled'
        ? `${data.scheduledDate}T${data.scheduledTime}`
        : null,
      note: data.note || null,
      items,
      subtotal,
      deliveryFee,
      total
    });

    const cartCleared = StorageService.clearCart();
    showSuccessState(order, cartCleared);
  } catch (error) {
    console.error('Checkout:', error);
    showRuleAlert(error.message || 'Pesanan gagal disimpan. Silakan coba kembali.');
    submitting = false;
    if (button) {
      button.disabled = false;
      button.textContent = 'Buat Pesanan';
    }
  }
}

function showSuccessState(order, cartCleared) {
  document.getElementById('checkoutLayout')?.classList.add('hidden');
  document.getElementById('orderSuccess')?.classList.remove('hidden');
  document.getElementById('successOrderId').textContent = order.id;
  document.getElementById('successCustomerName').textContent = order.customerName;
  document.getElementById('successTotal').textContent = formatRupiah(order.total);
  const message = document.getElementById('successMessage');
  if (message) message.textContent = cartCleared
    ? 'Pesanan tersimpan dan menunggu pembayaran.'
    : 'Pesanan tersimpan, tetapi keranjang belum dapat dibersihkan. Jangan buat pesanan yang sama lagi.';
  updateCustomerCartCount();
  document.getElementById('payOrderButton')?.addEventListener('click', () => handleSimulatedPayment(order.id));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleSimulatedPayment(orderId) {
  const button = document.getElementById('payOrderButton');
  const result = document.getElementById('paymentResult');
  if (!payOrder(orderId)) {
    const current = getOrderById(orderId);
    if (current?.paymentStatus === PAYMENT_STATUS.PAID) {
      button.disabled = true;
      button.textContent = 'Pembayaran Berhasil';
      result?.classList.remove('hidden');
      if (result) result.textContent = 'Pembayaran sudah berhasil. Pesanan menunggu konfirmasi admin.';
      return;
    }
    if (result) {
      result.textContent = 'Pembayaran tidak dapat diproses. Silakan buka halaman Pesanan untuk memeriksa statusnya.';
      result.classList.remove('hidden');
    }
    return;
  }

  button.disabled = true;
  button.textContent = 'Pembayaran Berhasil';
  if (result) {
    result.textContent = 'Pembayaran berhasil. Pesanan sekarang menunggu konfirmasi admin.';
    result.classList.remove('hidden');
  }
  const message = document.getElementById('successMessage');
  if (message) message.textContent = 'Pembayaran berhasil. Admin akan memeriksa dan mengonfirmasi pesanan Anda.';
}

function handleStorageChange(event) {
  if (event.key && !['catering_cart', 'catering_products'].includes(event.key)) return;
  if (!document.getElementById('orderSuccess')?.classList.contains('hidden')) return;
  if (!getCart().length) showEmptyState();
  else {
    showCheckoutState();
    renderSummary();
  }
}
