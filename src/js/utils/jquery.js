import $ from 'jquery';

// smooth scroll
function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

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
    const top = Math.max(0, $target.offset().top - navH - 8);

    if (prefersReducedMotion()) {
      window.scrollTo(0, top);
      return;
    }

    $('html, body').stop(true).animate({ scrollTop: top }, 460, 'swing');
  });
}

// page transitions
export function initPageTransitions() {
  const reduced = prefersReducedMotion();
  if (!reduced) {
    $('body').css({ opacity: 0 }).animate({ opacity: 1 }, 300);
  } else {
    $('body').css({ opacity: 1 });
  }

  $(window).on('pageshow.pagetransition', function (e) {
    if (e.originalEvent?.persisted) {
      $('body').stop(true).css({ opacity: 1 });
    }
  });

  $(document).on('click.pagetransition', 'a[href]', function (e) {
    const href = (this.getAttribute('href') || '').trim();

    if (
      !href ||
      href.startsWith('javascript') ||
      href === '#' ||
      this.hasAttribute('download') ||
      this.getAttribute('aria-disabled') === 'true' ||
      this.target === '_blank' ||
      href.startsWith('http://') ||
      href.startsWith('https://')
    ) return;

    if (href.startsWith('#')) return;

    const hasHash     = href.includes('#');
    const hashPart    = hasHash ? href.split('#')[1] : null;
    const pagePart    = hasHash ? href.split('#')[0] : href;
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const targetPage  = pagePart.replace(/^\.\//, '').split('/').pop() || 'index.html';
    const isSamePage  = !pagePart || targetPage === currentPage;

    if (hasHash && isSamePage && hashPart) {
      e.preventDefault();
      const $target = $('#' + hashPart);
      if ($target.length) {
        const navH = parseInt(
          getComputedStyle(document.documentElement).getPropertyValue('--navbar-height')
        ) || 70;
        const top = Math.max(0, $target.offset().top - navH - 8);
        if (prefersReducedMotion()) {
          window.scrollTo(0, top);
        } else {
          $('html, body').stop(true).animate({ scrollTop: top }, 460, 'swing');
        }
      }
      return;
    }

    if (prefersReducedMotion()) return;

    e.preventDefault();
    $('body').stop(true).animate({ opacity: 0 }, 220, function () {
      window.location.href = href;
    });
  });
}

// scroll-reveal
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
