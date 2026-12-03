import { StorageService } from '../services/storage-service.js';

export function initCustomerNavigation(activePage) {
  const mount = document.getElementById('customerNavigation');
  if (!mount) return;

  const links = [
    { page: 'home', label: 'Beranda', href: './index.html', icon: 'home' },
    { page: 'menu', label: 'Menu', href: './menu.html', icon: 'menu' },
    { page: 'orders', label: 'Pesanan', href: './orders.html', icon: 'receipt' },
    { page: 'cart', label: 'Keranjang', href: './checkout.html', icon: 'cart' }
  ];

  const iconPaths = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
    cart: '<path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 7H6M10 20h.01M17 20h.01"/>'
  };

  const desktopLinks = [
    links[0],
    links[1],
    links[2],
    { label: 'Tentang Kami', href: './index.html#about', page: 'about' }
  ];

  mount.innerHTML = `
    <header class="navbar" id="navbar">
      <div class="container navbar__inner">
        <a href="./index.html" class="navbar__brand" aria-label="Catering Mas R, beranda">
          <span class="navbar__wordmark">CATERING MAS R</span><span class="navbar__dot" aria-hidden="true">.</span>
        </a>
        <button class="navbar__toggle" id="navToggle" type="button" aria-label="Buka menu tambahan" aria-expanded="false" aria-controls="navMenu">
          <span class="toggle-bar"></span>
          <span class="toggle-bar"></span>
          <span class="toggle-bar"></span>
        </button>
        <div class="navbar__menu" id="navMenu">
          <ul class="navbar__list">
            ${desktopLinks.map(link => `
              <li>
                <a class="navbar__link ${link.page === activePage ? 'active' : ''} ${['home', 'menu', 'orders'].includes(link.page) ? 'navbar__link--primary' : ''}"
                   href="${link.href}" ${link.page === activePage ? 'aria-current="page"' : ''}>
                  ${link.label}
                </a>
              </li>`).join('')}
            <li class="navbar__mobile-extra">
              <a class="navbar__link" href="${activePage === 'home' ? '#contact' : './index.html#contact'}">Kontak</a>
            </li>
          </ul>
          <a href="./checkout.html" class="btn btn--gold btn--sm navbar__cta">Keranjang <span class="nav-cart-count" id="headerCartCount">0</span></a>
        </div>
      </div>
    </header>
    <nav class="customer-bottom-nav" aria-label="Navigasi customer">
      ${links.map(link => `
        <a class="customer-bottom-nav__link ${link.page === activePage ? 'is-active' : ''}"
           href="${link.href}" ${link.page === activePage ? 'aria-current="page"' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[link.icon]}</svg>
          <span>${link.label}</span>
          ${link.page === 'cart' ? '<span class="customer-bottom-nav__badge" id="bottomCartCount">0</span>' : ''}
        </a>`).join('')}
    </nav>`;

  updateCustomerCartCount();
  window.addEventListener('storage', updateCustomerCartCount);
  window.addEventListener('cart:updated', updateCustomerCartCount);
}

export function updateCustomerCartCount() {
  const cart = StorageService.getCart();
  const count = Array.isArray(cart) ? cart.reduce((total, item) => total + (Number(item.qty) || 0), 0) : 0;
  const header = document.getElementById('headerCartCount');
  const bottom = document.getElementById('bottomCartCount');

  if (header) header.textContent = count;
  if (bottom) {
    bottom.textContent = count;
    bottom.hidden = count === 0;
  }
}
