// Menu page — katalog, search, filter, floating cart drawer
import $ from 'jquery';
import { initNavbar, initPageTransitions } from '../interactions/jquery.js';
import { ensureProducts, getAllProducts } from '../services/product-service.js';
import { StorageService } from '../services/storage-service.js';
import { formatRupiah } from '../utils/formatter.js';
import { initCustomerNavigation, updateCustomerCartCount } from '../components/customer-navigation.js';

// State
let allProducts  = [];
let activeFilter = 'all';
let searchQuery  = '';

// Init
document.addEventListener('DOMContentLoaded', () => {
  ensureProducts();
  allProducts = getAllProducts();

  initCustomerNavigation('menu');
  initPageTransitions();
  initNavbar();
  renderProducts(filteredProducts());
  renderCart();
  initSearch();
  initFilters();
  initCartEvents();
  initCartDrawer();
  setFooterYear();
});

// Copyright year
function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = `© ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
}

// ─── Filter logic ──────────────────────────────────────────────
function filteredProducts() {
  return allProducts.filter(p => {
    const matchFilter = activeFilter === 'all' || p.category.toLowerCase() === activeFilter;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });
}

// Search (jQuery)
function initSearch() {
  $('#searchInput').on('input', function () {
    searchQuery = $(this).val().trim();
    renderProducts(filteredProducts());
  });
}

// Filter buttons (jQuery)
function initFilters() {
  $('.filter-btn').on('click', function () {
    $('.filter-btn').removeClass('active');
    $(this).addClass('active');
    activeFilter = $(this).data('filter');
    renderProducts(filteredProducts());
  });
}

// ─── Render products ───────────────────────────────────────────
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

// ─── Cart Drawer ───────────────────────────────────────────────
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

// ─── Cart event delegation (jQuery) ───────────────────────────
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

// ─── Cart operations ───────────────────────────────────────────
function addToCart(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product || !product.available) return;

  const cart = StorageService.getCart();
  const idx  = cart.findIndex(i => i.id === productId);

  if (idx !== -1) {
    cart[idx].qty += 1;
  } else {
    cart.push({ id: productId, name: product.name, price: product.price, qty: 1 });
  }

  StorageService.saveCart(cart);
  renderCart();
  showToast(`${product.name} ditambahkan ke keranjang`, 'success');
}

function changeQty(productId, delta) {
  const cart = StorageService.getCart();
  const idx  = cart.findIndex(i => i.id === productId);
  if (idx === -1) return;

  const newQty = cart[idx].qty + delta;
  if (newQty < 1) {
    showToast('Minimal 1 porsi per menu', 'warning');
    return;
  }

  cart[idx].qty = newQty;
  StorageService.saveCart(cart);
  renderCart();
}

function removeFromCart(productId) {
  const cart = StorageService.getCart().filter(i => i.id !== productId);
  StorageService.saveCart(cart);
  renderCart();
  // Tutup drawer jika keranjang kosong
  if (!cart.length) closeDrawer();
}

// ─── Render cart ───────────────────────────────────────────────
function renderCart() {
  const cart      = StorageService.getCart();
  const totalQty  = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal  = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const isEmpty   = !cart.length;

  updateCustomerCartCount();

  // Update drawer header
  document.getElementById('cartCount')?.setAttribute('textContent', `${totalQty} item`);
  const countEl = document.getElementById('cartCount');
  if (countEl) countEl.textContent = `${totalQty} item`;

  // Update subtotal
  const subEl = document.getElementById('cartSubtotal');
  if (subEl) subEl.textContent = formatRupiah(subtotal);

  // FAB
  const fab      = document.getElementById('cartFab');
  const fabCount = document.getElementById('fabCount');
  const fabTotal = document.getElementById('fabTotal');
  if (fab)      fab.classList.toggle('cart-fab--empty', isEmpty);
  if (fabCount) fabCount.textContent = totalQty;
  if (fabTotal) fabTotal.textContent = isEmpty ? '' : formatRupiah(subtotal);

  // Items list
  const $items = $('#cartItems');
  if (isEmpty) {
    $items.html(`
      <div class="cart-empty">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
        </svg>
        <p>Keranjang masih kosong</p>
        <span>Tambahkan menu untuk mulai memesan</span>
      </div>`);
  } else {
    $items.html(cart.map(renderCartItem).join(''));
  }

  // Checkout button
  const btn = document.getElementById('checkoutBtn');
  if (btn) {
    btn.style.pointerEvents = isEmpty ? 'none' : '';
    btn.style.opacity       = isEmpty ? '0.5' : '';
  }
}

function renderCartItem(item) {
  return `
    <div class="cart-item" data-id="${item.id}">
      <div class="cart-item__info">
        <p class="cart-item__name">${item.name}</p>
        <p class="cart-item__price">${formatRupiah(item.price)}/porsi</p>
        <p class="cart-item__subtotal">${formatRupiah(item.price * item.qty)}</p>
      </div>
      <div>
        <div class="cart-item__controls">
          <button class="qty-btn qty-btn--minus" data-id="${item.id}" aria-label="Kurangi porsi">−</button>
          <span class="cart-item__qty">${item.qty}</span>
          <button class="qty-btn qty-btn--plus"  data-id="${item.id}" aria-label="Tambah porsi">+</button>
          <button class="cart-item__remove" data-id="${item.id}" aria-label="Hapus dari keranjang">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>`;
}

// ─── Toast ─────────────────────────────────────────────────────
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
