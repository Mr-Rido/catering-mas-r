// jQuery interactions — navbar, smooth scroll, page transitions, scroll-reveal, scroll-spy
import $ from 'jquery';

// ─── Navbar mobile toggle ───────────────────────────────────────
export function initNavbar() {
  const $navbar = $('#navbar');
  const $toggle = $('#navToggle');
  const $menu   = $('#navMenu');

  $toggle.on('click', function () {
    const willOpen = !$navbar.hasClass('navbar--menu-open');
    $navbar.toggleClass('navbar--menu-open', willOpen);
    $toggle.attr('aria-expanded', String(willOpen));
  });

  $(document).on('click.navbar', function (e) {
    if (!$(e.target).closest('#navbar').length) closeMenu($navbar, $toggle);
  });

  $menu.on('click', 'a', function () {
    closeMenu($navbar, $toggle);
  });

  $(document).on('keydown.navbar', function (e) {
    if (e.key === 'Escape') closeMenu($navbar, $toggle);
  });
}

function closeMenu($navbar, $toggle) {
  $navbar.removeClass('navbar--menu-open');
  $toggle.attr('aria-expanded', 'false');
}

// ─── Scroll-spy — perbarui .active di navbar berdasarkan posisi scroll ─
// entries: [{ sectionId: 'hero-top', linkHref: './index.html' }, ...]
// linkHref harus cocok persis dengan href di <a class="navbar__link">
export function initScrollSpy(entries) {
  const navLinks = document.querySelectorAll('.navbar__link');
  const navH = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue('--navbar-height')
  ) || 70;

  function update() {
    const scrollY = window.scrollY + navH + 48; // buffer 48px bawah navbar
    let activeHref = entries[0]?.linkHref ?? null;

    // Iterasi dari bawah ke atas: section pertama yang offsetTop ≤ scrollY adalah aktif
    for (let i = entries.length - 1; i >= 0; i--) {
      const el = document.getElementById(entries[i].sectionId);
      if (el && el.getBoundingClientRect().top + window.scrollY <= scrollY) {
        activeHref = entries[i].linkHref;
        break;
      }
    }

    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === activeHref);
    });
  }

  window.addEventListener('scroll', update, { passive: true });
  update(); // set state awal
}

// ─── Smooth scroll untuk anchor di halaman yang sama (#...) ────
export function initSmoothScroll() {
  $(document).on('click', 'a[href^="#"]', function (e) {
    const href = this.getAttribute('href');
    if (!href || href === '#') return;
    const $target = $(href);
    if (!$target.length) return;
    e.preventDefault();

    const navH = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--navbar-height')
    ) || 70;

    $('html, body').stop(true).animate(
      { scrollTop: $target.offset().top - navH - 8 },
      460, 'swing'
    );
  });
}

// ─── Page transitions — fade-out/in saat pindah halaman ────────
// Aturan:
//   href="#only"          → ditangani initSmoothScroll, skip di sini
//   href="page.html"      → fade-out → navigate → fade-in (di halaman baru)
//   href="page.html#hash" → jika halaman sama: smooth scroll saja
//                           jika halaman beda: fade-out → navigate (browser auto-scroll ke hash)
//   external / _blank     → biarkan browser
export function initPageTransitions() {
  // Fade-in saat halaman load
  $('body').css({ opacity: 0 }).animate({ opacity: 1 }, 300);

  $(document).on('click.pagetransition', 'a[href]', function (e) {
    const href = (this.getAttribute('href') || '').trim();

    // Skip: kosong, javascript:, download, _blank, http(s)
    if (
      !href ||
      href.startsWith('javascript') ||
      href === '#' ||
      this.hasAttribute('download') ||
      this.target === '_blank' ||
      href.startsWith('http://') ||
      href.startsWith('https://')
    ) return;

    // Anchor-only (#section) → initSmoothScroll yang menangani
    if (href.startsWith('#')) return;

    const hasHash     = href.includes('#');
    const hashPart    = hasHash ? href.split('#')[1] : null;
    const pagePart    = hasHash ? href.split('#')[0] : href;
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const targetPage  = pagePart.replace('./', '').split('/').pop() || 'index.html';
    const isSamePage  = !pagePart || targetPage === currentPage;

    // Halaman sama + hash → smooth scroll tanpa fade (tidak reload)
    if (hasHash && isSamePage && hashPart) {
      e.preventDefault();
      const $target = $('#' + hashPart);
      if ($target.length) {
        const navH = parseInt(
          getComputedStyle(document.documentElement).getPropertyValue('--navbar-height')
        ) || 70;
        $('html, body').stop(true).animate(
          { scrollTop: $target.offset().top - navH - 8 },
          460, 'swing'
        );
      }
      return;
    }

    // Halaman berbeda → fade-out lalu navigate
    e.preventDefault();
    $('body').stop(true).animate({ opacity: 0 }, 220, function () {
      window.location.href = href;
    });
  });
}

// ─── Scroll-reveal ─────────────────────────────────────────────
export function initScrollReveal(selector = '.card--reveal') {
  const $els = $(selector);
  if (!$els.length) return;

  function checkVisible() {
    const bottom = $(window).scrollTop() + $(window).height();
    $els.each(function () {
      if (!$(this).hasClass('revealed') && $(this).offset().top < bottom - 32) {
        $(this).addClass('revealed');
      }
    });
  }

  $(window).on('scroll.reveal resize.reveal', checkVisible);
  checkVisible();
}

// ─── Reserved ──────────────────────────────────────────────────
export function initNavbarScroll() {}
