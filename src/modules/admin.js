// Admin dashboard — Product Management & Order Management
import {
  ensureProducts, getAllProducts, getProductById,
  saveProduct, softDeleteProduct, generateId
} from '../services/product-service.js';
import {
  getAllOrders, getOrderById, getAllowedNextStatuses,
  updateOrderStatus, updateDeliveryEstimate, ORDER_STATUS, PAYMENT_STATUS
} from '../services/order-service.js';
import { formatRupiah, formatDate } from '../utils/formatter.js';
import { ensureCategories, getCategories, saveCategory, deleteCategory } from '../services/category-service.js';

// ─── State ─────────────────────────────────────────────────────
let orderFilterStatus = 'all';
let editingProductId  = null;
let editingCategoryId = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function safeImageSrc(value) {
  const src = String(value || '').trim();
  return /^(https?:\/\/|\.{1,2}\/|\/)/i.test(src) ? escapeHtml(src) : '';
}

// ─── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  try {
    ensureProducts();
    ensureCategories();
  } catch (error) {
    showToast(error.message || 'Data menu tidak dapat dibaca.', 'error');
  }
  initAdminSidebar();
  initPanelNav();
  initProductModal();
  initCategoryManagement();
  initExports();
  initOrderModal();
  initOrderFilter();
  refreshAll();
  window.addEventListener('storage', event => {
    if (!event.key || ['catering_orders', 'catering_products', 'catering_categories'].includes(event.key)) refreshAll();
  });
});

function refreshAll() {
  updateStats();
  renderProductTable();
  renderCategoryTable();
  refreshProductCategoryOptions();
  renderOrderTable();
}

// ─── Sidebar mobile ────────────────────────────────────────────
function initAdminSidebar() {
  const toggle   = document.getElementById('sidebarToggle');
  const sidebar  = document.getElementById('adminSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (!toggle || !sidebar) return;

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('admin-sidebar--open');
    backdrop?.classList.toggle('hidden');
  });

  backdrop?.addEventListener('click', () => {
    sidebar.classList.remove('admin-sidebar--open');
    backdrop.classList.add('hidden');
  });
}

// ─── Panel nav (Menu / Pesanan) ────────────────────────────────
function initPanelNav() {
  const navBtns = document.querySelectorAll('.admin-nav-link[data-panel]');
  const panels  = document.querySelectorAll('.admin-panel');
  const title   = document.getElementById('adminPageTitle');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => { b.classList.remove('active'); b.removeAttribute('aria-current'); });
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-current', 'page');

      const target = document.getElementById(btn.dataset.panel);
      if (target) target.classList.add('active');
      if (title)  title.textContent = btn.textContent.trim();
    });
  });
}

// ─── Stats ─────────────────────────────────────────────────────
function updateStats() {
  const products = getAllProducts();
  const orders   = getAllOrders();

  setText('statTotalMenu',     products.length);
  setText('statActiveMenu',    products.filter(p => p.available).length);
  setText('statTotalOrders',   orders.length);
  setText('statPendingOrders', orders.filter(o =>
    [ORDER_STATUS.AWAITING_PAYMENT, ORDER_STATUS.AWAITING_CONFIRMATION].includes(o.status)
  ).length);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ─── PRODUCT TABLE ─────────────────────────────────────────────
function renderProductTable() {
  const tbody = document.getElementById('productTableBody');
  if (!tbody) return;

  const products = getAllProducts();

  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted" style="padding:2.5rem;">Belum ada produk.</td></tr>';
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <div class="product-thumb">
            ${p.image
              ? `<img src="${safeImageSrc(p.image)}" alt="${escapeHtml(p.name)}" />`
              : `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor">
                   <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Z" />
                 </svg>`
            }
          </div>
          <div>
            <p style="font-weight:600;font-size:0.875rem;color:var(--clr-charcoal);">${escapeHtml(p.name)}</p>
            <p style="font-size:0.75rem;color:var(--clr-muted);margin-top:2px;">${escapeHtml(p.description).slice(0, 55)}${p.description.length > 55 ? '…' : ''}</p>
          </div>
        </div>
      </td>
      <td style="text-transform:capitalize;">${escapeHtml(p.category)}</td>
      <td>${formatRupiah(p.price)}</td>
      <td>
        <button
          class="toggle-btn ${p.available ? 'toggle-btn--on' : 'toggle-btn--off'}"
          data-toggle="${escapeHtml(p.id)}"
          aria-label="${p.available ? 'Nonaktifkan' : 'Aktifkan'} ${escapeHtml(p.name)}">
          ${p.available ? 'Tersedia' : 'Tidak Tersedia'}
        </button>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn btn--outline btn--sm" data-edit="${escapeHtml(p.id)}">Edit</button>
          <button class="btn btn--sm btn--danger" data-delete="${escapeHtml(p.id)}">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('');

  // Event delegation untuk tabel produk
  tbody.removeEventListener('click', onProductTableClick);
  tbody.addEventListener('click', onProductTableClick);
}

function onProductTableClick(e) {
  const toggleBtn = e.target.closest('[data-toggle]');
  const editBtn   = e.target.closest('[data-edit]');
  const deleteBtn = e.target.closest('[data-delete]');

  if (toggleBtn) toggleAvailability(toggleBtn.dataset.toggle);
  if (editBtn)   openEditProduct(editBtn.dataset.edit);
  if (deleteBtn) deleteProduct(deleteBtn.dataset.delete);
}

function toggleAvailability(id) {
  const product = getProductById(id);
  if (!product) return;
  product.available = !product.available;
  try {
    saveProduct(product);
    refreshAll();
    showToast(`${product.name} ${product.available ? 'diaktifkan' : 'dinonaktifkan'}`, 'success');
  } catch (error) {
    showToast(error.message || 'Status menu gagal disimpan.', 'error');
  }
}

function deleteProduct(id) {
  const product = getProductById(id);
  if (!product) return;

  // Cek apakah produk ini pernah ada di pesanan
  const orders = getAllOrders();
  const hasOrders = orders.some(o => o.items?.some(item => item.productId === id));

  if (hasOrders) {
    // Soft delete — tidak hapus permanen karena ada riwayat pesanan
    if (!confirm(`"${product.name}" memiliki riwayat pesanan. Produk akan dinonaktifkan dan disembunyikan dari katalog (tidak dihapus permanen). Lanjutkan?`)) return;
    product.available = false;
    product.deleted   = true;
    try {
      saveProduct(product);
      showToast(`${product.name} dinonaktifkan dan disembunyikan`, 'warning');
    } catch (error) {
      showToast(error.message || 'Menu gagal dihapus.', 'error');
      return;
    }
  } else {
    if (!confirm(`Hapus "${product.name}" secara permanen? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      softDeleteProduct(id);
      showToast(`${product.name} dihapus`, 'success');
    } catch (error) {
      showToast(error.message || 'Menu gagal dihapus.', 'error');
      return;
    }
  }

  refreshAll();
}

// ─── PRODUCT MODAL ─────────────────────────────────────────────
function initProductModal() {
  document.getElementById('btnAddProduct')?.addEventListener('click', openAddProduct);
  document.getElementById('closeProductModal')?.addEventListener('click', closeProductModal);
  document.getElementById('cancelProductModal')?.addEventListener('click', closeProductModal);
  document.getElementById('productModal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('productModal')) closeProductModal();
  });
  document.getElementById('productForm')?.addEventListener('submit', onProductFormSubmit);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('productModal')?.classList.contains('active')) {
      closeProductModal();
    }
  });
}

function refreshProductCategoryOptions(selected = '') {
  const select = document.getElementById('productCategory');
  if (!select) return;
  try {
    select.innerHTML = '<option value="">Pilih kategori</option>' + getCategories().map(category =>
      `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`
    ).join('');
    if (selected) select.value = selected;
  } catch (error) {
    select.innerHTML = '<option value="">Kategori tidak tersedia</option>';
  }
}

function openAddProduct() {
  editingProductId = null;
  clearProductForm();
  refreshProductCategoryOptions();
  document.getElementById('productModalTitle').textContent = 'Tambah Menu';
  document.getElementById('saveProductBtn').textContent    = 'Simpan Menu';
  document.getElementById('productModal').classList.add('active');
  document.getElementById('productName').focus();
}

function openEditProduct(id) {
  const product = getProductById(id);
  if (!product) return;

  editingProductId = id;
  refreshProductCategoryOptions(product.category);
  document.getElementById('productModalTitle').textContent = 'Edit Menu';
  document.getElementById('saveProductBtn').textContent    = 'Perbarui Menu';

  document.getElementById('productName').value      = product.name;
  document.getElementById('productCategory').value  = product.category;
  document.getElementById('productPrice').value     = product.price;
  document.getElementById('productDesc').value      = product.description;
  document.getElementById('productImage').value     = product.image || '';
  document.getElementById('productAvailable').checked = product.available;

  clearProductErrors();
  document.getElementById('productModal').classList.add('active');
  document.getElementById('productName').focus();
}

function closeProductModal() {
  document.getElementById('productModal').classList.remove('active');
  editingProductId = null;
  clearProductForm();
}

function clearProductForm() {
  document.getElementById('productForm')?.reset();
  document.getElementById('productAvailable').checked = true;
  clearProductErrors();
}

function clearProductErrors() {
  ['productNameError', 'productCategoryError', 'productPriceError', 'productDescError'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = ''; el.classList.add('hidden'); }
  });
  document.querySelectorAll('#productForm .form-control--error').forEach(el => {
    el.classList.remove('form-control--error');
  });
}

function onProductFormSubmit(e) {
  e.preventDefault();
  clearProductErrors();

  const name      = document.getElementById('productName').value.trim();
  const category  = document.getElementById('productCategory').value;
  const price     = Number(document.getElementById('productPrice').value);
  const desc      = document.getElementById('productDesc').value.trim();
  const image     = document.getElementById('productImage').value.trim();
  const available = document.getElementById('productAvailable').checked;

  let valid = true;

  if (!name || name.length > 100) {
    showFormError('productNameError', 'productName', 'Nama menu wajib diisi dan maksimal 100 karakter.');
    valid = false;
  }
  if (!category || !getCategories().some(item => item.name === category)) {
    showFormError('productCategoryError', 'productCategory', 'Kategori wajib dipilih.');
    valid = false;
  }
  if (!Number.isSafeInteger(price) || price < 1000) {
    showFormError('productPriceError', 'productPrice', 'Harga harus berupa bilangan bulat minimal Rp 1.000.');
    valid = false;
  }
  if (!desc || desc.length > 500) {
    showFormError('productDescError', 'productDesc', 'Deskripsi wajib diisi dan maksimal 500 karakter.');
    valid = false;
  }

  if (!valid) return;

  const product = {
    id:          editingProductId || generateId(),
    name,
    category,
    price,
    description: desc,
    image:       image || null,
    available,
    deleted:     false
  };

  const isEditing = Boolean(editingProductId);
  try {
    saveProduct(product);
  } catch (error) {
    showToast(error.message || 'Menu gagal disimpan.', 'error');
    return;
  }
  closeProductModal();
  refreshAll();
  showToast(isEditing ? `${name} berhasil diperbarui` : `${name} berhasil ditambahkan`, 'success');
}

function showFormError(errorId, inputId, message) {
  const errEl = document.getElementById(errorId);
  if (errEl) { errEl.textContent = message; errEl.classList.remove('hidden'); }
  const inputEl = document.getElementById(inputId);
  if (inputEl) inputEl.classList.add('form-control--error');
}

// ─── ORDER TABLE ───────────────────────────────────────────────
function renderOrderTable() {
  const tbody = document.getElementById('orderTableBody');
  if (!tbody) return;

  let orders = getAllOrders();

  // Urutkan terbaru dulu
  orders = orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (orderFilterStatus !== 'all') {
    orders = orders.filter(o => o.status === orderFilterStatus);
  }

  if (!orders.length) {
    const msg = orderFilterStatus === 'all' ? 'Belum ada pesanan.' : `Tidak ada pesanan berstatus "${orderFilterStatus}".`;
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:2.5rem;">${msg}</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><code style="font-size:0.72rem;color:var(--clr-forest);">${escapeHtml(o.id)}</code></td>
      <td>
        <p style="font-weight:600;font-size:0.875rem;">${escapeHtml(o.customerName)}</p>
        <p style="font-size:0.75rem;color:var(--clr-muted);">${escapeHtml(o.customerPhone)}</p>
      </td>
      <td style="text-transform:capitalize;">${o.orderType === 'dine-in' ? 'Dine-in' : 'Delivery'}</td>
      <td>
        <p style="font-size:0.875rem;">${escapeHtml(o.date || formatDate(o.createdAt))}</p>
        <p style="font-size:0.75rem;color:var(--clr-muted);">${escapeHtml(o.time || '')}</p>
        <p style="font-size:0.72rem;color:var(--clr-muted);">Bayar: ${escapeHtml(o.paymentStatus || PAYMENT_STATUS.UNPAID)}</p>
      </td>
      <td style="font-weight:600;">${formatRupiah(o.total)}</td>
      <td>
        <select class="status-select" data-order-id="${escapeHtml(o.id)}" aria-label="Status pesanan ${escapeHtml(o.id)}">
          ${[o.status, ...getAllowedNextStatuses(o)].map(s =>
            `<option value="${escapeHtml(s)}" ${o.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`
          ).join('')}
        </select>
      </td>
      <td>
        <button class="btn btn--outline btn--sm" data-view-order="${escapeHtml(o.id)}">Detail</button>
      </td>
    </tr>
  `).join('');

  // Status change
  tbody.querySelectorAll('.status-select').forEach(select => {
    select.addEventListener('change', function () {
      const orderId   = this.dataset.orderId;
      const newStatus = this.value;
      if (updateOrderStatus(orderId, newStatus)) {
        updateStats();
        renderOrderTable();
        showToast(`Status pesanan diperbarui: ${newStatus}`, 'success');
      } else {
        renderOrderTable();
        showToast('Perubahan status tidak diizinkan atau gagal disimpan.', 'warning');
      }
    });
  });

  // View detail
  tbody.querySelectorAll('[data-view-order]').forEach(btn => {
    btn.addEventListener('click', function () {
      openOrderDetail(this.dataset.viewOrder);
    });
  });
}

// ─── ORDER FILTER ──────────────────────────────────────────────
function initCategoryManagement() {
  document.getElementById('categoryForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const input = document.getElementById('categoryName');
    const error = document.getElementById('categoryNameError');
    const wasEditing = Boolean(editingCategoryId);
    try {
      const category = saveCategory(input.value, editingCategoryId);
      resetCategoryForm();
      refreshAll();
      showToast(wasEditing ? 'Kategori berhasil diperbarui.' : `Kategori ${category.name} ditambahkan.`, 'success');
    } catch (exception) {
      error.textContent = exception.message;
      error.classList.remove('hidden');
    }
  });
  document.getElementById('cancelCategoryEdit')?.addEventListener('click', resetCategoryForm);
  document.getElementById('categoryTableBody')?.addEventListener('click', event => {
    const edit = event.target.closest('[data-edit-category]');
    const remove = event.target.closest('[data-delete-category]');
    if (edit) {
      const category = getCategories().find(item => item.id === edit.dataset.editCategory);
      if (!category) return;
      editingCategoryId = category.id;
      document.getElementById('categoryName').value = category.name;
      document.getElementById('saveCategoryBtn').textContent = 'Simpan Perubahan';
      document.getElementById('cancelCategoryEdit').classList.remove('hidden');
      document.getElementById('categoryName').focus();
    }
    if (remove) {
      const category = getCategories().find(item => item.id === remove.dataset.deleteCategory);
      if (!category || !confirm(`Hapus kategori "${category.name}"?`)) return;
      try { deleteCategory(category.id); refreshAll(); showToast('Kategori berhasil dihapus.', 'success'); }
      catch (exception) { showToast(exception.message, 'warning'); }
    }
  });
}

function resetCategoryForm() {
  editingCategoryId = null;
  document.getElementById('categoryForm')?.reset();
  document.getElementById('saveCategoryBtn').textContent = 'Tambah Kategori';
  document.getElementById('cancelCategoryEdit').classList.add('hidden');
  const error = document.getElementById('categoryNameError');
  error.textContent = '';
  error.classList.add('hidden');
}

function renderCategoryTable() {
  const tbody = document.getElementById('categoryTableBody');
  if (!tbody) return;
  let categories;
  try { categories = getCategories(); }
  catch (error) {
    tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">Data kategori tidak dapat dibaca.</td></tr>';
    return;
  }
  const products = getAllProducts();
  tbody.innerHTML = categories.length ? categories.map(category => {
    const count = products.filter(product => String(product.category || '').toLocaleLowerCase('id') === category.name.toLocaleLowerCase('id')).length;
    return `<tr><td>${escapeHtml(category.name)}</td><td>${count}</td><td><div class="table-actions"><button class="btn btn--outline btn--sm" data-edit-category="${escapeHtml(category.id)}">Edit</button><button class="btn btn--sm btn--danger" data-delete-category="${escapeHtml(category.id)}">Hapus</button></div></td></tr>`;
  }).join('') : '<tr><td colspan="3" class="text-center text-muted">Belum ada kategori.</td></tr>';
}

function initExports() {
  document.getElementById('exportCategoriesBtn')?.addEventListener('click', () => {
    const products = getAllProducts();
    const categories = getCategories();
    downloadCsv('catering-mas-r-kategori.csv', ['ID Kategori','Nama Kategori','Jumlah Produk'], categories.map(category => [category.id, category.name, products.filter(product => String(product.category || '').toLocaleLowerCase('id') === category.name.toLocaleLowerCase('id')).length]));
  });
  document.getElementById('exportProductsBtn')?.addEventListener('click', () => {
    const products = getAllProducts();
    downloadCsv('catering-mas-r-produk.csv', ['ID Produk','Nama Produk','Kategori','Harga','Deskripsi','Tersedia'], products.map(product => [product.id, product.name, product.category, product.price, product.description, product.available ? 'Ya' : 'Tidak']));
  });
  document.getElementById('exportOrdersBtn')?.addEventListener('click', () => {
    const orders = getAllOrders().slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    downloadCsv('catering-mas-r-pesanan.csv', ['ID Pesanan','Nama Pelanggan','Telepon','Jenis','Alamat','Tanggal','Waktu','Status Pesanan','Status Pembayaran','Subtotal','Biaya Delivery','Total','Item'], orders.map(order => [order.id, order.customerName, order.customerPhone, order.orderType, order.address || '', order.date || '', order.time || '', order.status, order.paymentStatus || PAYMENT_STATUS.UNPAID, order.subtotal, order.deliveryFee || 0, order.total, JSON.stringify(order.items || [])]));
  });
}

function downloadCsv(filename, headers, rows) {
  const escapeCell = value => {
    let text = String(value ?? '');
    if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [headers, ...rows].map(row => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('File CSV berhasil disiapkan.', 'success');
}
function initOrderFilter() {
  document.getElementById('orderFilter')?.addEventListener('change', function () {
    orderFilterStatus = this.value;
    renderOrderTable();
  });
}

// ─── ORDER DETAIL MODAL ────────────────────────────────────────
function initOrderModal() {
  document.getElementById('closeOrderModal')?.addEventListener('click', closeOrderModal);
  document.getElementById('orderModal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('orderModal')) closeOrderModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('orderModal')?.classList.contains('active')) {
      closeOrderModal();
    }
  });
}

function openOrderDetail(orderId) {
  const order = getOrderById(orderId);
  if (!order) return;

  const content = document.getElementById('orderDetailContent');
  if (!content) return;

  const isDelivery = order.orderType === 'delivery';
  const addressRow = isDelivery
    ? `<div class="order-detail-item" style="grid-column:1/-1;">
         <label>Alamat Pengiriman</label>
         <p>${escapeHtml(order.address || '-')}</p>
       </div>`
    : '';

  const noteRow = order.note
    ? `<div class="order-detail-item" style="grid-column:1/-1;">
         <label>Catatan</label>
         <p>${escapeHtml(order.note)}</p>
       </div>`
    : '';

  content.innerHTML = `
    <div class="order-detail-section">
      <p class="order-detail-label">Informasi Pesanan</p>
      <div class="order-detail-grid">
        <div class="order-detail-item">
          <label>ID Pesanan</label>
          <p><code style="font-size:0.8rem;">${escapeHtml(order.id)}</code></p>
        </div>
        <div class="order-detail-item">
          <label>Status Pesanan</label>
          <p><span class="badge badge--${statusClass(order.status)}">${escapeHtml(order.status)}</span></p>
        </div>
        <div class="order-detail-item">
          <label>Status Pembayaran</label>
          <p>${escapeHtml(order.paymentStatus || PAYMENT_STATUS.UNPAID)}</p>
        </div>
        <div class="order-detail-item">
          <label>Tanggal & Waktu</label>
          <p>${escapeHtml(order.date || formatDate(order.createdAt))} · ${escapeHtml(order.time || '')}</p>
        </div>
        <div class="order-detail-item">
          <label>Jenis Pesanan</label>
          <p style="text-transform:capitalize;">${isDelivery ? 'Delivery' : 'Dine-in'}</p>
        </div>
        ${addressRow}
        ${isDelivery ? `<div class="order-detail-item" style="grid-column:1/-1;"><label>Estimasi Pengantaran</label><p>${escapeHtml(order.estimatedDeliveryAt ? formatDateTimeLocal(order.estimatedDeliveryAt) : 'Belum ditentukan')}</p></div>` : `<div class="order-detail-item"><label>Jadwal Kedatangan</label><p>${escapeHtml(order.scheduledFor ? order.scheduledFor.replace('T', ' ') : '-')}</p></div>`}
        ${noteRow}
      </div>
    </div>

    <div class="order-detail-section">
      <p class="order-detail-label">Data Pelanggan</p>
      <div class="order-detail-grid">
        <div class="order-detail-item">
          <label>Nama</label>
          <p>${escapeHtml(order.customerName)}</p>
        </div>
        <div class="order-detail-item">
          <label>Nomor Telepon</label>
          <p>${escapeHtml(order.customerPhone)}</p>
        </div>
      </div>
    </div>

    <div class="order-detail-section">
      <p class="order-detail-label">Item Pesanan</p>
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="border-bottom:1px solid var(--clr-border);">
            <th style="text-align:left;padding:0.5rem 0;font-size:0.75rem;color:var(--clr-muted);font-weight:600;">Menu</th>
            <th style="text-align:center;padding:0.5rem 0;font-size:0.75rem;color:var(--clr-muted);font-weight:600;">Qty</th>
            <th style="text-align:right;padding:0.5rem 0;font-size:0.75rem;color:var(--clr-muted);font-weight:600;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${(order.items || []).map(item => `
            <tr style="border-bottom:1px solid var(--clr-border);">
              <td style="padding:0.6rem 0;font-size:0.875rem;">${escapeHtml(item.productName)}</td>
              <td style="text-align:center;padding:0.6rem 0;font-size:0.875rem;color:var(--clr-muted);">× ${item.quantity}</td>
              <td style="text-align:right;padding:0.6rem 0;font-size:0.875rem;">${formatRupiah(item.subtotal)}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:0.75rem 0 0;font-weight:700;font-size:0.875rem;">Total</td>
            <td style="text-align:right;padding:0.75rem 0 0;font-weight:700;font-size:1rem;color:var(--clr-forest);">${formatRupiah(order.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    ${isDelivery ? `<form id="deliveryEstimateForm" class="delivery-estimate-form"><label for="deliveryEstimateInput">Ubah estimasi pengantaran</label><input class="form-control" id="deliveryEstimateInput" type="datetime-local" value="${escapeHtml(toLocalDateTimeInput(order.estimatedDeliveryAt))}" required /><button class="btn btn--outline btn--sm" type="submit">Simpan estimasi</button><small>Estimasi awal otomatis 3 jam setelah pesanan dibuat.</small></form>` : ''}
    <div style="margin-top:1.5rem;">
      <label style="font-size:0.75rem;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:var(--clr-muted);display:block;margin-bottom:0.5rem;">Perbarui Status</label>
      <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
        ${getAllowedNextStatuses(order).map(s => `
          <button
            class="btn btn--outline btn--sm"
            data-set-status="${escapeHtml(s)}"
            data-order-id="${escapeHtml(order.id)}">
            ${escapeHtml(s)}
          </button>
        `).join('') || '<span class="text-muted text-sm">Tidak ada perubahan status lanjutan.</span>'}
      </div>
    </div>
  `;

  content.querySelector('#deliveryEstimateForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const value = document.getElementById('deliveryEstimateInput').value;
    if (updateDeliveryEstimate(order.id, value)) {
      openOrderDetail(order.id);
      showToast('Estimasi pengantaran diperbarui.', 'success');
    } else {
      showToast('Estimasi harus berupa waktu mendatang.', 'warning');
    }
  });

  // Status buttons di dalam modal
  content.querySelectorAll('[data-set-status]').forEach(btn => {
    btn.addEventListener('click', function () {
      const id  = this.dataset.orderId;
      const st  = this.dataset.setStatus;
      if (updateOrderStatus(id, st)) {
        closeOrderModal();
        renderOrderTable();
        updateStats();
        showToast(`Status diperbarui: ${st}`, 'success');
      }
    });
  });

  document.getElementById('orderModal').classList.add('active');
}

function toLocalDateTimeInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function formatDateTimeLocal(value) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium', timeStyle: 'short'
  }).format(date);
}

function closeOrderModal() {
  document.getElementById('orderModal').classList.remove('active');
}

// ─── Helpers ───────────────────────────────────────────────────
function statusClass(status) {
  return {
    [ORDER_STATUS.AWAITING_PAYMENT]: 'pending',
    [ORDER_STATUS.AWAITING_CONFIRMATION]: 'pending',
    [ORDER_STATUS.CONFIRMED]: 'process',
    [ORDER_STATUS.PROCESS]: 'process',
    [ORDER_STATUS.OUT_FOR_DELIVERY]: 'process',
    [ORDER_STATUS.RECEIVED]: 'done',
    [ORDER_STATUS.DONE]: 'done',
    [ORDER_STATUS.REJECTED]: 'cancel',
    [ORDER_STATUS.CANCELLED]: 'cancel'
  }[status] || 'pending';
}

function showToast(message, type = 'default') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className  = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity    = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}
