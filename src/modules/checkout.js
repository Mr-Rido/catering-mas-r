// checkout
import { initNavbar, initPageTransitions } from '../interactions/jquery.js';
import { initCustomerNavigation, updateCustomerCartCount } from '../components/customer-navigation.js';
import { StorageService } from '../services/storage-service.js';
import { ensureProducts } from '../services/product-service.js';
import { getCartTotals, validateCart } from '../services/cart-service.js';
import { createOrder } from '../services/order-service.js';
import { APP_CONFIG } from '../config.js';
import { formatRupiah } from '../utils/formatter.js';

const SERVICE = APP_CONFIG.serviceTypes;
let submitting = false;

document.addEventListener('DOMContentLoaded', init);

function init() {
  ensureProducts();
  initCustomerNavigation('cart');
  initPageTransitions();
  initNavbar();
  setFooterYear();

  const cart = StorageService.getCart();
  if (!Array.isArray(cart) || !cart.length) {
    showEmptyState();
    return;
  }

  bindServiceOptions();
  bindDeliverySchedule();
  bindForm();
  renderSummary();
  setMinimumScheduleDate();
  window.addEventListener('storage', handleStorageChange);
  window.addEventListener('cart:updated', renderSummary);
}

function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = `© ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
}

function showEmptyState() {
  document.getElementById('checkoutEmpty')?.classList.remove('hidden');
  document.getElementById('checkoutLayout')?.classList.add('hidden');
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

function bindServiceOptions() {
  document.querySelectorAll('input[name="orderType"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const delivery = radio.checked && radio.value === SERVICE.DELIVERY;
      document.getElementById('addressGroup')?.classList.toggle('hidden', !delivery);
      document.getElementById('deliveryScheduleGroup')?.classList.toggle('hidden', !delivery);
      if (!delivery) {
        document.getElementById('custAddress').value = '';
        document.getElementById('scheduledDate').value = '';
        document.getElementById('scheduledTime').value = '';
        document.querySelector('input[name="deliveryMode"][value="asap"]').checked = true;
        document.getElementById('scheduleFields')?.classList.add('hidden');
      }
      renderSummary();
    });
  });
}

function bindDeliverySchedule() {
  document.querySelectorAll('input[name="deliveryMode"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const scheduled = radio.checked && radio.value === 'scheduled';
      document.getElementById('scheduleFields')?.classList.toggle('hidden', !scheduled);
      document.getElementById('scheduledDate').required = scheduled;
      document.getElementById('scheduledTime').required = scheduled;
      clearFieldError('scheduledDateError', 'scheduledDate');
      clearFieldError('scheduledTimeError', 'scheduledTime');
    });
  });
}

function setMinimumScheduleDate() {
  const date = document.getElementById('scheduledDate');
  if (!date) return;
  date.min = getLocalDate();
  date.value = getLocalDate();
}

function getLocalDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function getLocalTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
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
    customerPhone: document.getElementById('custPhone').value.trim().replace(/[\s-]/g, ''),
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
    if (!data.scheduledDate || !data.scheduledTime) {
      fieldError('scheduledDateError', 'Tanggal dan waktu wajib diisi untuk pengiriman terjadwal.', 'scheduledDate');
      valid = false;
    } else if (data.scheduledDate < getLocalDate()) {
      fieldError('scheduledDateError', 'Tanggal pengiriman tidak boleh di masa lalu.', 'scheduledDate');
      valid = false;
    } else if (data.scheduledDate === getLocalDate() && data.scheduledTime <= getLocalTime()) {
      fieldError('scheduledTimeError', 'Pilih waktu setelah waktu sekarang.', 'scheduledTime');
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
    ? 'Pesanan tersimpan dan menunggu pembayaran simulasi.'
    : 'Pesanan tersimpan, tetapi keranjang belum dapat dibersihkan. Jangan buat pesanan yang sama lagi.';
  updateCustomerCartCount();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleStorageChange(event) {
  if (event.key !== 'catering_cart') return;
  if (!StorageService.getCart().length) showEmptyState();
  else renderSummary();
}
