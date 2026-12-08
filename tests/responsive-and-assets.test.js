import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_PRODUCTS } from '../src/js/data/products.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function parseJpegSize(buf) {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset + 1 < buf.length && buf[offset + 1] === 0xff) {
      offset += 1;
    }
    if (offset + 1 >= buf.length) break;
    const marker = buf[offset + 1];
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2;
      continue;
    }
    if (marker === 0xda) break;
    const len = buf.readUInt16BE(offset + 2);
    const isSof = (marker >= 0xc0 && marker <= 0xc3)
      || (marker >= 0xc5 && marker <= 0xc7)
      || (marker >= 0xc9 && marker <= 0xcb)
      || (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7)
      };
    }
    offset += 2 + len;
  }
  return null;
}

function parseWebpSize(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && buf.length >= 30) {
    const width = 1 + buf.readUIntLE(24, 3);
    const height = 1 + buf.readUIntLE(27, 3);
    return { width, height };
  }
  if (chunk === 'VP8 ' && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  if (chunk === 'VP8L' && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  return null;
}

function getImageDimensions(absPath) {
  const buf = fs.readFileSync(absPath);
  if (buf[0] === 0xff && buf[1] === 0xd8) return parseJpegSize(buf);
  return parseWebpSize(buf);
}

test('all HTML pages include viewport meta and load global and page stylesheets', () => {
  const pageStyles = {
    'index.html': './src/css/home.css',
    'menu.html': './src/css/menu.css',
    'orders.html': './src/css/orders.css',
    'checkout.html': './src/css/checkout.css',
    'admin.html': './src/css/admin.css'
  };
  for (const [page, pageCss] of Object.entries(pageStyles)) {
    const html = readText(page);
    assert.match(html, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1\.0"/i, `${page} missing viewport meta`);
    const stylesheetMatches = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/gi)].map(m => m[1]);
    assert.deepEqual(stylesheetMatches, ['./src/css/style.css', pageCss], `${page} must load style.css then ${pageCss}`);
  }
});

test('all referenced images exist in public/images, have valid dimensions, and match imageFit config', () => {
  const heroPath = path.join(ROOT, 'public/images/main.jpg');
  assert.equal(fs.existsSync(heroPath), true, 'Hero image public/images/main.jpg must exist');
  const heroDim = getImageDimensions(heroPath);
  assert.ok(heroDim && heroDim.width >= 600 && heroDim.height >= 400, 'Hero image must have adequate resolution');

  for (const product of SEED_PRODUCTS) {
    assert.ok(product.image, `${product.id} must define image`);
    const rel = product.image.replace(/^\.\//, '');
    const abs = path.join(ROOT, 'public', rel);
    assert.equal(fs.existsSync(abs), true, `Missing image file for ${product.id}: ${abs}`);

    const dim = getImageDimensions(abs);
    assert.ok(dim && dim.width > 0 && dim.height > 0, `Invalid image dimensions for ${product.id}`);

    if (product.category === 'Minuman') {
      assert.equal(product.imageFit, 'contain', `Beverage ${product.id} should use contain fit to avoid cropping`);
    }
  }
});

test('CSS covers mobile, tablet, laptop, and desktop breakpoints without flex/table overflow defects', () => {
  const styleCss = readText('src/css/style.css');
  const homeCss = readText('src/css/home.css');
  const adminCss = readText('src/css/admin.css');
  const ordersCss = readText('src/css/orders.css');
  const allCss = `${styleCss}\n${homeCss}\n${adminCss}\n${ordersCss}`;

  assert.match(allCss, /@media\s*\(max-width:\s*359px\)/);
  assert.match(allCss, /@media\s*\(max-width:\s*479px\)/);
  assert.match(allCss, /@media\s*\(max-width:\s*767px\)/);
  assert.match(allCss, /@media\s*\(min-width:\s*768px\)\s*and\s*\(max-width:\s*1023px\)/);
  assert.match(allCss, /@media\s*\(min-width:\s*1024px\)\s*and\s*\(max-width:\s*1279px\)/);
  assert.match(allCss, /@media\s*\(min-width:\s*1280px\)/);
  assert.match(allCss, /@media\s*\(min-width:\s*1440px\)/);

  assert.match(adminCss, /\.admin-main\s*\{[\s\S]*min-width:\s*0;/);
  assert.match(ordersCss, /@media\s*\(max-width:\s*767px\)/);
  assert.doesNotMatch(ordersCss, /@media\s*\(max-width:\s*720px\)/);

  assert.equal((styleCss.match(/^\.product-img\s*\{/gm) || []).length, 1);
  assert.match(styleCss, /\.product-img--contain\s*\{/);
  assert.match(styleCss, /\.btn\.is-disabled\s*\{/);
  assert.match(homeCss, /\.hero-ed\s*\{[\s\S]*padding-top:\s*var\(--navbar-height\);/);
});

test('customer navigation keeps desktop and mobile items consistent and anchor targets exist', () => {
  const navJs = readText('src/js/components/customer-navigation.js');
  const homeJs = readText('src/js/pages/home.js');
  const styleCss = readText('src/css/style.css');
  const homeHtml = readText('index.html');

  assert.match(homeHtml, /id="hero-top"/);
  assert.match(homeHtml, /id="about"/);

  for (const page of ['index.html', 'menu.html', 'orders.html', 'checkout.html']) {
    const html = readText(page);
    assert.match(html, /id="customerNavigation"/, `${page} missing customerNavigation`);
    assert.match(html, /id="contact"/, `${page} missing #contact footer`);
  }

  for (const label of ['Beranda', 'Menu', 'Pesanan', 'Keranjang']) {
    assert.ok(navJs.includes(label), `Missing navigation item ${label}`);
  }
  assert.doesNotMatch(navJs, /navToggle|Tentang Kami|Kontak/);
  assert.doesNotMatch(homeJs, /initScrollSpy/);
  assert.doesNotMatch(styleCss, /navbar__toggle|navbar--menu-open/);
});
