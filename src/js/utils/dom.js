const IMAGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2" stroke="currentColor" aria-hidden="true">
  <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
</svg>`;

export function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

export function normalizeImagePath(value = '') {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^public\/images\//i.test(raw)) {
    return `./${raw.replace(/^public\//i, '')}`;
  }
  if (/^images\//i.test(raw)) {
    return `./${raw}`;
  }
  return raw;
}

export function isValidImageSrc(value = '') {
  const src = normalizeImagePath(value);
  return /^(https?:\/\/|\.{1,2}\/|\/)/i.test(src);
}

export function safeImageSrc(value = '') {
  const src = normalizeImagePath(value);
  return isValidImageSrc(src) ? escapeHtml(src) : '';
}

export function isContainImage(product) {
  if (!product) return false;
  if (product.imageFit === 'contain') return true;
  if (product.imageFit === 'cover') return false;
  return String(product.category || '').toLocaleLowerCase('id') === 'minuman';
}

export function renderImagePlaceholderMarkup(label = 'Gambar tidak tersedia', compact = false) {
  if (compact) return IMAGE_SVG;
  return `<div class="img-placeholder img-placeholder--4x3" aria-hidden="true">
    ${IMAGE_SVG}
    <span>${escapeHtml(label)}</span>
  </div>`;
}

export function renderProductImageMarkup(product) {
  const name = escapeHtml(product?.name || 'Menu');
  const category = escapeHtml(product?.category || 'Menu');
  const image = safeImageSrc(product?.image);
  const contain = isContainImage(product);

  if (!image) {
    return `<div class="card__image">${renderImagePlaceholderMarkup(category)}</div>`;
  }

  const position = product?.imagePosition && /^[a-z0-9%\s.-]+$/i.test(product.imagePosition)
    ? ` style="object-position: ${escapeHtml(product.imagePosition)};"`
    : '';
  const imgClass = contain ? 'product-img product-img--contain' : 'product-img';
  const wrapClass = contain ? 'card__image card__image--contain' : 'card__image';

  return `<div class="${wrapClass}">
    <img src="${image}" alt="${name}" class="${imgClass}" loading="lazy" decoding="async" data-fallback-label="${category}"${position} />
  </div>`;
}

export function bindImageFallbacks(root = document) {
  root.querySelectorAll('img[data-fallback-label]').forEach(img => {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = '1';
    img.addEventListener('error', () => {
      const parent = img.parentElement;
      if (!parent) return;
      const compact = img.dataset.fallbackCompact === '1';
      parent.classList.remove('card__image--contain');
      parent.innerHTML = renderImagePlaceholderMarkup(img.dataset.fallbackLabel || 'Gambar tidak tersedia', compact);
    }, { once: true });
  });
}

export function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = `© ${new Date().getFullYear()} Catering Mas R. Seluruh hak dilindungi.`;
}

export function showToast(message, type = 'default', duration = 2600) {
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
  }, duration);
}
