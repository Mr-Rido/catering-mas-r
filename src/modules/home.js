// Home page module
import { initNavbar, initSmoothScroll, initScrollReveal, initPageTransitions, initScrollSpy } from '../interactions/jquery.js';
import { ensureProducts, getAllProducts } from '../services/product-service.js';
import { formatRupiah } from '../utils/formatter.js';

export function init() {
  ensureProducts();         // seed data jika belum ada
  initPageTransitions();
  initNavbar();
  initSmoothScroll();
  initScrollReveal('.service-card, .category-card, .step-card');
  loadFeaturedProducts();
  setFooterYear();

  // Scroll-spy: perbarui active link navbar berdasarkan section yang terlihat
  initScrollSpy([
    { sectionId: 'hero-top', linkHref: './index.html' },
    { sectionId: 'about',    linkHref: './index.html#about' }
  ]);
}

// Copyright year dinamis
function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.innerHTML = `&copy; ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
}

// Tampilkan 4 produk unggulan
function loadFeaturedProducts() {
  const grid = document.getElementById('featuredProducts');
  if (!grid) return;

  try {
    const products = getAllProducts().filter(p => p.available).slice(0, 4);

    if (!products.length) {
      grid.innerHTML = `
        <p class="text-muted text-center" style="padding:2rem 1rem;grid-column:1/-1;">
          Menu belum tersedia. Silakan <a href="./menu.html" class="link">lihat katalog</a>.
        </p>`;
      return;
    }

    grid.innerHTML = products.map(renderProductCard).join('');
  } catch (e) {
    console.error('Featured products:', e);
    grid.innerHTML = '<p class="text-muted text-center" style="grid-column:1/-1;padding:2rem;">Gagal memuat menu.</p>';
  }
}

function renderProductCard(product) {
  const price  = formatRupiah(product.price);
  const imgHtml = product.image
    ? `<img src="${product.image}" alt="${product.name}" class="product-img" loading="lazy" />`
    : `<div class="img-placeholder img-placeholder--4x3" aria-hidden="true">
         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor">
           <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
         </svg>
         <span>${product.category}</span>
       </div>`;

  return `
    <article class="card card--product">
      <div class="card__image">${imgHtml}</div>
      <div class="card__body">
        <span class="card__category">${product.category}</span>
        <h3 class="card__title">${product.name}</h3>
        <p class="card__desc">${product.description}</p>
        <div class="card__footer">
          <span class="card__price">${price}</span>
          <a href="./menu.html" class="btn btn--primary btn--sm">Pesan</a>
        </div>
      </div>
    </article>`;
}
