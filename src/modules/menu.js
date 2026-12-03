import $ from 'jquery';
import { initNavbar, initPageTransitions } from '../interactions/jquery.js';
import { ensureProducts, getAllProducts } from '../services/product-service.js';
import { getCategories } from '../services/category-service.js';
import { formatRupiah } from '../utils/formatter.js';
import { addCartItem, changeCartQuantity, getCart, getCartDetails, removeCartItem } from '../services/cart-service.js';
import { initCustomerNavigation, updateCustomerCartCount } from '../components/customer-navigation.js';

// State
let allProducts  = [];
let activeFilter = 'all';
let searchQuery  = '';

// Init
document.addEventListener('DOMContentLoaded', () => {
  ensureProducts();
  allProducts = getAllProducts();
  renderCategoryFilters();

  initCustomerNavigation('menu');
  initPageTransitions();
  initNavbar();
  renderProducts(filteredProducts());
  renderCart();
  initSearch();
  initFilters();
  initCartEvents();
  initCartDrawer();
  window.addEventListener('storage', onCatalogStorageChange);
  setFooterYear();
});

function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = `© ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
}

function filteredProducts() {
  return allProducts.filter(p => {
    const matchFilter = activeFilter === 'all' || p.category.toLowerCase() === activeFilter;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });
}

function initSearch() {
  $('#searchInput').on('input', function () {
    searchQuery = $(this).val().trim();
    renderProducts(filteredProducts());
  });
}

function renderCategoryFilters() {
  const container = document.querySelector('.menu-filters');
  if (!container) return;
  const categories = getCategories();
  container.innerHTML = [
    '<button class="filter-btn active" data-filter="all">Semua</button>',
    ...categories.map(category => `<button class="filter-btn" data-filter="${escapeHtml(category.name.toLocaleLowerCase('id'))}">${escapeHtml(category.name)}</button>`)
  ].join('');
}
function initFilters() {
  $('.menu-filters').on('click', '.filter-btn', function () {
    $('.filter-btn').removeClass('active');
    $(this).addClass('active');
    activeFilter = $(this).data('filter');
    renderProducts(filteredProducts());
  });
}

function onCatalogStorageChange(event) {
  if (event.key && !['catering_products', 'catering_categories'].includes(event.key)) return;

  allProducts = getAllProducts();
  const categories = getCategories();
  if (activeFilter !== 'all' && !categories.some(category => category.name.toLocaleLowerCase('id') === activeFilter)) {
    activeFilter = 'all';
  }

  renderCategoryFilters();
  $('.filter-btn').removeClass('active').filter(`[data-filter="${activeFilter}"]`).addClass('active');
  renderProducts(filteredProducts());
}

function renderProducts(products) {
  const $grid    = $('#productGrid');
  const $results = $('#menuResults');

  if (!products.length) {
    $results.text('');
    $grid.html(`
      <div style="grid-column:1/-1;text-align:center;padding:3rem 1rem;">
        <p class="text-muted" style="margin-bottom:1rem;">Tidak ada menu yang ditemukan.</p>
        <button class="btn btn--outline btn--sm" id="resetFilter">Reset Filter</button>
      </div>`);
    $('#resetFilter').on('click', resetFilter);
    return;
  }

  $results.text(`Menampilkan ${products.length} dari ${allProducts.length} menu`);
  $grid.html(products.map(renderProductCard).join(''));

  // jQuery scroll-reveal stagger
  $('.card--reveal').each(function (i) {
    const el = this;
    setTimeout(() => { $(el).addClass('revealed'); }, i * 55);
  });
}

function resetFilter() {
  searchQuery  = '';
  activeFilter = 'all';
  $('#searchInput').val('');
  $('.filter-btn').removeClass('active').filter('[data-filter="all"]').addClass('active');
  renderProducts(filteredProducts());
}

function renderProductCard(p) {
  const price      = formatRupiah(p.price);
  const name = escapeHtml(p.name);
  const category = escapeHtml(p.category);
  const description = escapeHtml(p.description);
  const productId = escapeHtml(p.id);
  const image = safeImageSrc(p.image);
  const available  = p.available;
  const imgHtml    = image
    ? `<img src="${image}" alt="${name}" class="product-img" loading="lazy" />`
    : `<div class="img-placeholder img-placeholder--4x3" aria-hidden="true">
         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor">
           <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
         </svg>
         <span>${category}</span>
       </div>`;

  const actionBtn = available
    ? `<button class="btn btn--primary btn--sm" data-add="${productId}">+ Tambah</button>`
    : `<span class="card__unavailable-label">Tidak tersedia</span>`;

  const availBadge = available
    ? `<span class="badge badge--available">Tersedia</span>`
    : `<span class="badge badge--unavailable">Habis</span>`;

  return `
    <article class="card card--product card--reveal" data-id="${productId}">
      <div class="card__image">${imgHtml}</div>
      <div class="card__body">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--sp-2);">
          <span class="card__category">${category}</span>
          ${availBadge}
        </div>
        <h3 class="card__title">${name}</h3>
        <p class="card__desc">${description}</p>
        <div class="card__footer">
          <span class="card__price">${price}</span>
          ${actionBtn}
        </div>
      </div>
    </article>`;
}

function initCartDrawer() {
  const fab     = document.getElementById('cartFab');
  const overlay = document.getElementById('cartOverlay');
  const close   = document.getElementById('cartClose');
  const drawer  = document.getElementById('cartDrawer');

  if (!fab || !overlay || !close || !drawer) return;

  fab.addEventListener('click',     openDrawer);
  overlay.addEventListener('click', closeDrawer);
  close.addEventListener('click',   closeDrawer);

  // Tutup dengan Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('active')) closeDrawer();
  });
}

function openDrawer() {
  const overlay = document.getElementById('cartOverlay');
  const drawer  = document.getElementById('cartDrawer');
  const fab     = document.getElementById('cartFab');
  overlay?.classList.add('active');
  drawer?.classList.add('active');
  drawer?.setAttribute('aria-hidden', 'false');
  overlay?.setAttribute('aria-hidden', 'false');
  fab?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  const overlay = document.getElementById('cartOverlay');
  const drawer  = document.getElementById('cartDrawer');
  const fab     = document.getElementById('cartFab');
  overlay?.classList.remove('active');
  drawer?.classList.remove('active');
  drawer?.setAttribute('aria-hidden', 'true');
  overlay?.setAttribute('aria-hidden', 'true');
  fab?.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

function initCartEvents() {
  // Add to cart — delegasi dari product grid
  $(document).on('click', '[data-add]', function () {
    addToCart($(this).data('add'));
  });

  // Qty decrease
  $('#cartItems').on('click', '.qty-btn--minus', function () {
    changeQty($(this).data('id'), -1);
  });

  // Qty increase
  $('#cartItems').on('click', '.qty-btn--plus', function () {
    changeQty($(this).data('id'), +1);
  });

  // Remove
  $('#cartItems').on('click', '.cart-item__remove', function () {
    removeFromCart($(this).data('id'));
  });
}

function addToCart(productId) {
  try {
    addCartItem(productId);
    renderCart();
    const product = getAllProducts().find(item => item.id === productId);
    showToast(`${product?.name || 'Menu'} ditambahkan ke keranjang`, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function changeQty(productId, delta) {
  try {
    changeCartQuantity(productId, delta);
    renderCart();
  } catch (error) {
    showToast(error.message, 'warning');
  }
}

function removeFromCart(productId) {
  const product = getAllProducts().find(item => item.id === productId);
  const confirmed = window.confirm(`Apakah Anda yakin ingin menghapus ${product?.name || 'menu ini'} dari keranjang?`);
  if (!confirmed) return;

  removeCartItem(productId);
  renderCart();
  if (!getCart().length) closeDrawer();
}

function renderCart() {
  const cart = getCartDetails();
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const isEmpty = !cart.length;

  updateCustomerCartCount();
  const countEl = document.getElementById('cartCount');
  if (countEl) countEl.textContent = `${totalQty} porsi`;
  const subEl = document.getElementById('cartSubtotal');
  if (subEl) subEl.textContent = formatRupiah(subtotal);

  const fab = document.getElementById('cartFab');
  const fabCount = document.getElementById('fabCount');
  const fabTotal = document.getElementById('fabTotal');
  if (fab) fab.classList.toggle('cart-fab--empty', isEmpty);
  if (fabCount) fabCount.textContent = totalQty;
  if (fabTotal) fabTotal.textContent = isEmpty ? '' : formatRupiah(subtotal);

  const $items = $('#cartItems');
  if (isEmpty) {
    $items.html('<div class="cart-empty"><p>Keranjang masih kosong</p><span>Tambahkan menu untuk mulai memesan</span></div>');
  } else {
    $items.html(cart.map(item => renderCartItem({
      id: item.productId,
      name: item.product?.name || 'Menu tidak ditemukan',
      price: item.unitPrice || 0,
      qty: item.quantity
    })).join(''));
  }

  const btn = document.getElementById('checkoutBtn');
  if (btn) btn.disabled = isEmpty;
}

function renderCartItem(item) {
  const id = escapeHtml(item.id);
  const name = escapeHtml(item.name);
  return `
    <div class="cart-item" data-id="${id}">
      <div class="cart-item__info">
        <p class="cart-item__name">${name}</p>
        <p class="cart-item__price">${formatRupiah(item.price)}/porsi</p>
        <p class="cart-item__subtotal">${formatRupiah(item.price * item.qty)}</p>
      </div>
      <div>
        <div class="cart-item__controls">
          <button class="qty-btn qty-btn--minus" data-id="${id}" aria-label="Kurangi porsi">−</button>
          <span class="cart-item__qty">${item.qty}</span>
          <button class="qty-btn qty-btn--plus" data-id="${id}" aria-label="Tambah porsi">+</button>
          <button class="cart-item__remove" data-id="${id}" aria-label="Hapus dari keranjang">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>`;
}

function showToast(message, type = 'default') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity    = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function safeImageSrc(value) {
  const src = String(value || '');
  return /^(https?:\/\/|\.\.?\/|\/)/i.test(src) ? escapeHtml(src) : '';
}
