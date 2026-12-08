import { initSmoothScroll, initScrollReveal, initPageTransitions } from '../utils/jquery.js';
import { initCustomerNavigation } from '../components/customer-navigation.js';
import { ensureProducts, getAllProducts } from '../services/product-service.js';
import { formatRupiah } from '../utils/formatter.js';
import {
  bindImageFallbacks,
  escapeHtml,
  renderProductImageMarkup,
  setFooterYear
} from '../utils/dom.js';

document.addEventListener('DOMContentLoaded', init);

export function init() {
  initCustomerNavigation('home');
  initPageTransitions();
  initSmoothScroll();
  initScrollReveal('.service-card, .category-card, .step-card');
  initHeroImageFallback();
  setFooterYear();

  try {
    ensureProducts();
    loadFeaturedProducts();
  } catch (error) {
    console.error('Featured products:', error);
    const grid = document.getElementById('featuredProducts');
    if (grid) grid.textContent = error.message || 'Menu gagal dimuat. Silakan coba kembali.';
  }

  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'catering_products') {
      loadFeaturedProducts();
    }
  });
}

function initHeroImageFallback() {
  const img = document.getElementById('heroImg');
  const fallback = document.getElementById('heroImgFallback');
  if (!img || !fallback) return;

  const showFallback = () => {
    img.classList.add('hidden');
    fallback.classList.remove('hidden');
  };

  if (img.complete && img.naturalWidth === 0) {
    showFallback();
    return;
  }

  img.addEventListener('error', showFallback, { once: true });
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
    bindImageFallbacks(grid);
  } catch (error) {
    console.error('Featured products:', error);
    grid.textContent = 'Menu gagal dimuat. Silakan coba kembali.';
  }
}

function renderProductCard(product) {
  const name = escapeHtml(product.name);
  const category = escapeHtml(product.category);
  const description = escapeHtml(product.description);
  const imageMarkup = renderProductImageMarkup(product);

  return `
    <article class="card card--product">
      ${imageMarkup}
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
