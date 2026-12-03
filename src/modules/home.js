// home
import { initNavbar, initSmoothScroll, initScrollReveal, initPageTransitions } from '../interactions/jquery.js';
import { initCustomerNavigation } from '../components/customer-navigation.js';
import { ensureProducts, getAllProducts } from '../services/product-service.js';
import { formatRupiah } from '../utils/formatter.js';

export function init() {
  ensureProducts();
  initCustomerNavigation('home');
  initPageTransitions();
  initNavbar();
  initSmoothScroll();
  initScrollReveal('.service-card, .category-card, .step-card');
  loadFeaturedProducts();
  setFooterYear();
}

function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = `© ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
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

function loadFeaturedProducts() {
  const grid = document.getElementById('featuredProducts');
  if (!grid) return;

  try {
    const products = getAllProducts().filter(product => product.available).slice(0, 4);
    if (!products.length) {
      grid.textContent = 'Menu belum tersedia.';
      return;
    }
    grid.innerHTML = products.map(renderProductCard).join('');
  } catch (error) {
    console.error('Featured products:', error);
    grid.textContent = 'Menu gagal dimuat. Silakan coba kembali.';
  }
}

function renderProductCard(product) {
  const name = escapeHtml(product.name);
  const category = escapeHtml(product.category);
  const description = escapeHtml(product.description);
  const image = safeImageSrc(product.image);
  const imageMarkup = image
    ? `<img src="${image}" alt="${name}" class="product-img" loading="lazy">`
    : '<div class="img-placeholder img-placeholder--4x3" aria-hidden="true">Gambar tidak tersedia</div>';

  return `
    <article class="card card--product">
      <div class="card__image">${imageMarkup}</div>
      <div class="card__body">
        <span class="card__category">${category}</span>
        <h3 class="card__title">${name}</h3>
        <p class="card__desc">${description}</p>
        <div class="card__footer">
          <span class="card__price">${formatRupiah(product.price)}</span>
          <a href="./menu.html" class="btn btn--primary btn--sm">Lihat Menu</a>
        </div>
      </div>
    </article>`;
}
