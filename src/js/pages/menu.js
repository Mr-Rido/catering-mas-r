import $ from 'jquery';
import { initSmoothScroll, initPageTransitions } from '../utils/jquery.js';
import { ensureProducts, getAllProducts } from '../services/product-service.js';
import { getCategories } from '../services/category-service.js';
import { formatRupiah } from '../utils/formatter.js';
import {
  addCartItem,
  changeCartQuantity,
  getCart,
  getCartDetails,
  removeCartItem
} from '../services/cart-service.js';
import { initCustomerNavigation, updateCustomerCartCount } from '../components/customer-navigation.js';
import {
  bindImageFallbacks,
  escapeHtml,
  renderProductImageMarkup,
  setFooterYear,
  showToast
} from '../utils/dom.js';

// state
let allProducts  = [];
let activeFilter = 'all';
let searchQuery  = '';

// init
document.addEventListener('DOMContentLoaded', () => {
  initCustomerNavigation('menu');
  initPageTransitions();
  initSmoothScroll();
  setFooterYear();

  try {
    ensureProducts();
    allProducts = getAllProducts();
    renderCategoryFilters();
    renderProducts(filteredProducts());
  } catch (error) {
    console.error('Menu init:', error);
    showToast(error.message || 'Data menu gagal dimuat.', 'error');
    $('#menuResults').text('');
    $('#productGrid').html('<p class="text-muted text-center" style="grid-column:1/-1;padding:2rem 1rem;">Data menu gagal dimuat. Silakan muat ulang halaman.</p>');
  }

  renderCart();
  initSearch();
  initFilters();
  initCartEvents();
  initCartDrawer();
  window.addEventListener('storage', onCatalogStorageChange);
});

function filteredProducts() {
  const query = searchQuery.toLocaleLowerCase('id');
  return allProducts.filter(p => {
    const cat = String(p.category || '').toLocaleLowerCase('id');
    const matchFilter = activeFilter === 'all' || cat === activeFilter;
    const matchSearch = String(p.name || '').toLocaleLowerCase('id').includes(query);
    return matchFilter && matchSearch;
  });
}

function initSearch() {
  $('#searchInput').on('input', function () {
    searchQuery = String($(this).val() || '').trim();
    renderProducts(filteredProducts());
  });
}

function renderCategoryFilters() {
  const container = document.querySelector('.menu-filters');
  if (!container) return;
  const categories = getCategories();
  container.innerHTML = [
    '<button class="filter-btn active" type="button" data-filter="all">Semua</button>',
    ...categories.map(category =>
      `<button class="filter-btn" type="button" data-filter="${escapeHtml(category.name.toLocaleLowerCase('id'))}">${escapeHtml(category.name)}</button>`
    )
  ].join('');
}

function initFilters() {
  $('.menu-filters').on('click', '.filter-btn', function () {
    $('.filter-btn').removeClass('active');
    $(this).addClass('active');
    activeFilter = String($(this).attr('data-filter') || 'all');
    renderProducts(filteredProducts());
  });
}

function onCatalogStorageChange(event) {
  if (event.key && !['catering_products', 'catering_categories', 'catering_cart'].includes(event.key)) return;

  if (!event.key || event.key === 'catering_products' || event.key === 'catering_categories') {
    try {
      allProducts = getAllProducts();
      const categories = getCategories();
      if (activeFilter !== 'all' && !categories.some(category => category.name.toLocaleLowerCase('id') === activeFilter)) {
        activeFilter = 'all';
      }

      renderCategoryFilters();
      $('.filter-btn').removeClass('active').filter((_, el) => el.dataset.filter === activeFilter).addClass('active');
      renderProducts(filteredProducts());
    } catch (error) {
      console.error('Catalog sync:', error);
    }
  }

  renderCart();
}

function renderProducts(products) {
  const $grid    = $('#productGrid');
  const $results = $('#menuResults');

  if (!products.length) {
    $results.text('');
    $grid.html(`
      <div style="grid-column:1/-1;text-align:center;padding:3rem 1rem;">
        <p class="text-muted" style="margin-bottom:1rem;">Tidak ada menu yang ditemukan.</p>
        <button class="btn btn--outline btn--sm" type="button" id="resetFilter">Reset Filter</button>
      </div>`);
    $('#resetFilter').on('click', resetFilter);
    return;
  }

  $results.text(`Menampilkan ${products.length} dari ${allProducts.length} menu`);
  $grid.html(products.map(renderProductCard).join(''));
  bindImageFallbacks($grid[0]);

  $('.card--reveal').each(function (i) {
    const el = this;
    setTimeout(() => { $(el).addClass('revealed'); }, i * 55);
  });
}

function resetFilter() {
  searchQuery  = '';
  activeFilter = 'all';
  $('#searchInput').val('');
  $('.filter-btn').removeClass('active').filter((_, el) => el.dataset.filter === 'all').addClass('active');
  renderProducts(filteredProducts());
}

function renderProductCard(p) {
  const price       = formatRupiah(p.price);
  const name        = escapeHtml(p.name);
  const category    = escapeHtml(p.category);
  const description = escapeHtml(p.description);
  const productId   = escapeHtml(p.id);
  const available   = p.available;
  const imgHtml     = renderProductImageMarkup(p);

  const actionBtn = available
    ? `<button class="btn btn--primary btn--sm" type="button" data-add="${productId}">+ Tambah</button>`
    : `<span class="card__unavailable-label">Tidak tersedia</span>`;

  const availBadge = available
    ? `<span class="badge badge--available">Tersedia</span>`
    : `<span class="badge badge--unavailable">Habis</span>`;

  return `
    <article class="card card--product card--reveal" data-id="${productId}">
      ${imgHtml}
      <div class="card__body">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--sp-2);margin-bottom:var(--sp-2);">
          <span class="card__category" style="margin-bottom:0;">${category}</span>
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

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('active')) closeDrawer();
  });
}

function openDrawer() {
  const overlay = document.getElementById('cartOverlay');
  const drawer  = document.getElementById('cartDrawer');
  const fab     = document.getElementById('cartFab');
  const close   = document.getElementById('cartClose');
  overlay?.classList.add('active');
  drawer?.classList.add('active');
  drawer?.setAttribute('aria-hidden', 'false');
  overlay?.setAttribute('aria-hidden', 'false');
  fab?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  close?.focus();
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
  if (fab && !fab.classList.contains('cart-fab--empty')) {
    fab.focus();
  }
}

function initCartEvents() {
  $(document).on('click', '[data-add]', function () {
    addToCart($(this).attr('data-add'));
  });

  $('#cartItems').on('click', '.qty-btn--minus', function () {
    changeQty($(this).attr('data-id'), -1);
  });

  $('#cartItems').on('click', '.qty-btn--plus', function () {
    changeQty($(this).attr('data-id'), +1);
  });

  $('#cartItems').on('click', '.cart-item__remove', function () {
    removeFromCart($(this).attr('data-id'));
  });

  document.getElementById('checkoutBtn')?.addEventListener('click', (e) => {
    if (!getCart().length) {
      e.preventDefault();
      showToast('Keranjang masih kosong.', 'warning');
    }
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

  try {
    removeCartItem(productId);
    renderCart();
    if (!getCart().length) closeDrawer();
  } catch (error) {
    showToast(error.message || 'Gagal menghapus item.', 'error');
  }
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
    $items.html(`
      <div class="cart-empty">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
        </svg>
        <p>Keranjang masih kosong</p>
        <span>Tambahkan menu untuk mulai memesan</span>
      </div>`);
  } else {
    $items.html(cart.map(item => renderCartItem({
      id: item.productId,
      name: item.product?.name || 'Menu tidak ditemukan',
      price: item.unitPrice || 0,
      qty: item.quantity,
      unavailable: !item.product || !item.product.available || item.product.deleted
    })).join(''));
  }

  const btn = document.getElementById('checkoutBtn');
  if (btn) {
    btn.classList.toggle('is-disabled', isEmpty);
    btn.setAttribute('aria-disabled', String(isEmpty));
    if (isEmpty) btn.setAttribute('tabindex', '-1');
    else btn.removeAttribute('tabindex');
  }
}

function renderCartItem(item) {
  const id = escapeHtml(item.id);
  const name = escapeHtml(item.name);
  const statusNote = item.unavailable
    ? '<p class="cart-item__price" style="color:var(--clr-cancel);font-weight:600;">Menu tidak tersedia</p>'
    : `<p class="cart-item__price">${formatRupiah(item.price)}/porsi</p>`;

  return `
    <div class="cart-item" data-id="${id}">
      <div class="cart-item__info">
        <p class="cart-item__name">${name}</p>
        ${statusNote}
        <p class="cart-item__subtotal">${formatRupiah(item.price * item.qty)}</p>
      </div>
      <div>
        <div class="cart-item__controls">
          <button class="qty-btn qty-btn--minus" type="button" data-id="${id}" aria-label="Kurangi porsi">−</button>
          <span class="cart-item__qty">${item.qty}</span>
          <button class="qty-btn qty-btn--plus" type="button" data-id="${id}" aria-label="Tambah porsi">+</button>
          <button class="cart-item__remove" type="button" data-id="${id}" aria-label="Hapus dari keranjang">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>`;
}
