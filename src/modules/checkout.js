// Checkout page — form, validasi, simpan order
import { initNavbar, initPageTransitions } from '../interactions/jquery.js';
import { StorageService } from '../services/storage-service.js';
import { getAllProducts } from '../services/product-service.js';
import { createOrder } from '../services/order-service.js';
import { formatRupiah } from '../utils/formatter.js';

const MIN_DELIVERY = 20; // total qty semua item untuk delivery

document.addEventListener('DOMContentLoaded', () => {
  initPageTransitions();
  initNavbar();
  setFooterYear();

  const cart = StorageService.getCart();
  if (!cart.length) {
    showEmptyState();
  } else {
    renderOrderSummary(cart);
    initOrderTypeToggle();
    initFormSubmit();
    setMinDate();
    updateRequirementWarning();
  }
});

// Copyright year
function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.innerHTML = `&copy; ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
}

// Tanggal minimum = hari ini
function setMinDate() {
  const dateInput = document.getElementById('orderDate');
  if (!dateInput) return;
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
}

// State keranjang kosong
function showEmptyState() {
  document.getElementById('checkoutEmpty')?.classList.remove('hidden');
  document.getElementById('checkoutLayout')?.classList.add('hidden');
}

// Render ringkasan pesanan
function renderOrderSummary(cart) {
  const listEl = document.getElementById('orderItems');
  if (!listEl) return;

  // Re-validasi harga dari produk terbaru
  const products  = getAllProducts();
  const validated = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    return { ...item, price: product ? product.price : item.price };
  });

  listEl.innerHTML = validated.map(item => `
    <li class="order-item">
      <span class="order-item__name">${item.name}</span>
      <span class="order-item__qty">× ${item.qty} porsi</span>
      <span class="order-item__price">${formatRupiah(item.price * item.qty)}</span>
    </li>`).join('');

  const subtotal = validated.reduce((s, i) => s + i.price * i.qty, 0);
  const subEl = document.getElementById('summarySubtotal');
  const totEl = document.getElementById('summaryTotal');
  if (subEl) subEl.textContent = formatRupiah(subtotal);
  if (totEl) totEl.textContent = formatRupiah(subtotal);
}

// Toggle alamat berdasarkan jenis pesanan
function initOrderTypeToggle() {
  const radios       = document.querySelectorAll('input[name="orderType"]');
  const addressGroup = document.getElementById('addressGroup');

  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      const isDelivery = radio.value === 'delivery' && radio.checked;
      if (addressGroup) addressGroup.classList.toggle('hidden', !isDelivery);
      updateSummaryMinNote(isDelivery ? 'delivery' : 'dine-in');
      updateRequirementWarning(isDelivery ? 'delivery' : 'dine-in');
    });
  });
}

function updateSummaryMinNote(type) {
  const noteEl = document.getElementById('summaryMinNote');
  if (!noteEl) return;
  noteEl.textContent = type === 'delivery'
    ? 'Delivery: minimal 20 total porsi dari semua menu.'
    : 'Dine-in: minimal 2 jenis menu berbeda (porsi per menu bebas).';
}

// Tampilkan peringatan & nonaktifkan tombol kirim jika ketentuan belum terpenuhi
function updateRequirementWarning(selectedType) {
  const orderType = selectedType || document.querySelector('input[name="orderType"]:checked')?.value || '';
  const alertBox  = document.getElementById('checkoutRuleAlert');
  const alertText = document.getElementById('checkoutRuleAlertText');
  const submitBtn = document.getElementById('submitOrder');
  if (!alertBox || !alertText) return;

  const cart     = StorageService.getCart();
  const products = getAllProducts();
  let message    = '';

  // Cek produk tidak tersedia terlebih dahulu
  for (const item of cart) {
    const product = products.find(p => p.id === item.id);
    if (!product || !product.available) {
      message = `"${item.name}" sudah tidak tersedia. Hapus menu tersebut dari keranjang sebelum checkout.`;
      break;
    }
  }

  // Cek ketentuan minimum sesuai jenis pesanan
  if (!message && orderType === 'dine-in' && cart.length < 2) {
    message = `Pesanan Dine-in membutuhkan minimal 2 jenis menu berbeda. Saat ini baru ada ${cart.length} jenis menu di keranjang.`;
  } else if (!message && orderType === 'delivery') {
    const totalQty = cart.reduce((s, i) => s + i.qty, 0);
    if (totalQty < MIN_DELIVERY) {
      const kurang = MIN_DELIVERY - totalQty;
      message = `Pesanan Delivery membutuhkan minimal ${MIN_DELIVERY} total porsi keseluruhan. Saat ini total ${totalQty} porsi (kurang ${kurang} porsi lagi).`;
    }
  }

  if (message) {
    alertText.textContent = message;
    alertBox.classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = true;
  } else {
    alertText.textContent = '';
    alertBox.classList.add('hidden');
    if (submitBtn) submitBtn.disabled = false;
  }
}

// Submit & validasi
function initFormSubmit() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearAllErrors();

    const formData  = collectFormData();
    const isValid   = validateAll(formData);

    if (!isValid) return;

    // Validasi cart terhadap produk terbaru
    const cartErrors = validateCartAgainstProducts(formData.orderType);
    if (cartErrors.length) {
      updateRequirementWarning(formData.orderType);
      showToast(cartErrors[0], 'error');
      return;
    }

    submitOrder(formData);
  });
}

// Kumpulkan nilai form
function collectFormData() {
  const orderTypeEl = document.querySelector('input[name="orderType"]:checked');
  return {
    customerName:  document.getElementById('custName')?.value.trim()    || '',
    customerPhone: document.getElementById('custPhone')?.value.trim()   || '',
    orderType:     orderTypeEl?.value || '',
    address:       document.getElementById('custAddress')?.value.trim() || '',
    date:          document.getElementById('orderDate')?.value          || '',
    time:          document.getElementById('orderTime')?.value          || '',
    note:          document.getElementById('orderNote')?.value.trim()   || ''
  };
}

// Validasi semua field
function validateAll(data) {
  let valid = true;

  if (!data.customerName) {
    showFieldError('custNameError', 'Nama lengkap wajib diisi.');
    markError('custName');
    valid = false;
  }

  if (!data.customerPhone || !/^(\+62|0)[0-9]{8,13}$/.test(data.customerPhone.replace(/[\s\-]/g, ''))) {
    showFieldError('custPhoneError', 'Nomor telepon tidak valid. Contoh: 081234567890');
    markError('custPhone');
    valid = false;
  }

  if (!data.orderType) {
    showFieldError('orderTypeError', 'Pilih jenis pesanan terlebih dahulu.');
    valid = false;
  }

  if (data.orderType === 'delivery' && !data.address) {
    showFieldError('custAddressError', 'Alamat pengiriman wajib diisi untuk delivery.');
    markError('custAddress');
    valid = false;
  }

  if (!data.date) {
    showFieldError('orderDateError', 'Tanggal pesanan wajib diisi.');
    markError('orderDate');
    valid = false;
  } else {
    const today = new Date().toISOString().split('T')[0];
    if (data.date < today) {
      showFieldError('orderDateError', 'Tanggal pesanan tidak boleh di masa lalu.');
      markError('orderDate');
      valid = false;
    }
  }

  if (!data.time) {
    showFieldError('orderTimeError', 'Waktu pesanan wajib diisi.');
    markError('orderTime');
    valid = false;
  }

  return valid;
}

// Validasi cart: ketersediaan + minimum berdasarkan jenis pesanan
// Dine-in : minimal 2 jenis menu berbeda (qty bebas)
// Delivery: minimal 20 total qty dari semua item gabungan
function validateCartAgainstProducts(orderType) {
  const cart     = StorageService.getCart();
  const products = getAllProducts();
  const errors   = [];

  if (!cart.length) {
    errors.push('Keranjang kosong. Tambahkan menu terlebih dahulu.');
    return errors;
  }

  // Cek ketersediaan produk
  for (const item of cart) {
    const product = products.find(p => p.id === item.id);
    if (!product || !product.available) {
      errors.push(`"${item.name}" sudah tidak tersedia. Hapus dari keranjang sebelum checkout.`);
    }
  }

  if (orderType === 'dine-in') {
    // Minimal 2 jenis menu berbeda
    if (cart.length < 2) {
      errors.push(`Dine-in membutuhkan minimal 2 jenis menu berbeda. Saat ini hanya ada ${cart.length} jenis menu.`);
    }
  } else if (orderType === 'delivery') {
    // Minimal 20 total pesanan (jumlah seluruh qty)
    const totalQty = cart.reduce((s, i) => s + i.qty, 0);
    if (totalQty < 20) {
      errors.push(`Delivery membutuhkan minimal 20 total pesanan. Saat ini total ${totalQty} pesanan.`);
    }
  }

  return errors;
}

// Simpan pesanan ke LocalStorage
function submitOrder(formData) {
  const btn = document.getElementById('submitOrder');
  if (btn) { btn.disabled = true; btn.textContent = 'Memproses…'; }

  try {
    const cart     = StorageService.getCart();
    const products = getAllProducts();

    // Snapshot item dengan harga terbaru
    const items = cart.map(item => {
      const product = products.find(p => p.id === item.id);
      const price   = product ? product.price : item.price;
      return {
        productId:   item.id,
        productName: item.name,
        price,
        quantity:    item.qty,
        subtotal:    price * item.qty
      };
    });

    const total = items.reduce((s, i) => s + i.subtotal, 0);

    // Bangun objek order — alamat hanya untuk delivery
    const orderPayload = {
      customerName:  formData.customerName,
      customerPhone: formData.customerPhone,
      orderType:     formData.orderType,
      date:          formData.date,
      time:          formData.time,
      note:          formData.note || null,
      items,
      total
    };
    if (formData.orderType === 'delivery') {
      orderPayload.address = formData.address;
    }

    const order = createOrder(orderPayload, items);

    // Berhasil — kosongkan cart dan tampilkan konfirmasi
    StorageService.clearCart();
    showSuccessState(order.id, formData.customerName, total);

  } catch (err) {
    console.error('Submit order:', err);
    showToast('Terjadi kesalahan. Pesanan tidak tersimpan, coba lagi.', 'error');
    if (btn) { btn.disabled = false; btn.textContent = 'Konfirmasi Pesanan'; }
  }
}

// Tampilkan state sukses
function showSuccessState(orderId, customerName, total) {
  document.getElementById('checkoutLayout')?.classList.add('hidden');
  document.getElementById('orderSuccess')?.classList.remove('hidden');

  const idEl   = document.getElementById('successOrderId');
  const nameEl = document.getElementById('successCustomerName');
  const totEl  = document.getElementById('successTotal');

  if (idEl)   idEl.textContent   = orderId;
  if (nameEl) nameEl.textContent = customerName;
  if (totEl)  totEl.textContent  = formatRupiah(total);

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Error helpers
function showFieldError(errorId, message) {
  const el = document.getElementById(errorId);
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
}

function markError(inputId) {
  const el = document.getElementById(inputId);
  if (el) el.classList.add('form-control--error');
}

function clearAllErrors() {
  document.querySelectorAll('.form-error').forEach(el => {
    el.textContent = '';
    el.classList.add('hidden');
  });
  document.querySelectorAll('.form-control--error').forEach(el => {
    el.classList.remove('form-control--error');
  });
}

// Toast
function showToast(message, type = 'default') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}
