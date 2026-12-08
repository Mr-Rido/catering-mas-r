import test from 'node:test';
import assert from 'node:assert/strict';
import { validateScheduledDelivery } from '../src/js/utils/schedule-validator.js';
import { formatDate, formatRupiah, formatTime, normalizePhoneId } from '../src/js/utils/formatter.js';
import {
  escapeHtml,
  isContainImage,
  isValidImageSrc,
  normalizeImagePath,
  safeImageSrc
} from '../src/js/utils/dom.js';

test('validateScheduledDelivery validates format, calendar date, and future time', () => {
  const now = new Date(2026, 11, 8, 14, 30, 0); // 2026-12-08 14:30 local

  assert.match(validateScheduledDelivery('', '15:00', now), /wajib diisi/);
  assert.match(validateScheduledDelivery('2026-02-31', '15:00', now), /Format tanggal/);
  assert.match(validateScheduledDelivery('2026-12-09', '25:99', now), /Format waktu/);
  assert.match(validateScheduledDelivery('2026-12-07', '15:00', now), /masa lalu/);
  assert.match(validateScheduledDelivery('2026-12-08', '14:30', now), /setelah waktu sekarang/);
  assert.equal(validateScheduledDelivery('2026-12-08', '14:31', now), '');
  assert.equal(validateScheduledDelivery('2026-12-09', '09:00', now), '');
});

test('formatter utilities normalize Indonesian phones and format currency/dates safely', () => {
  assert.equal(normalizePhoneId('+62 812-3456-7890'), '081234567890');
  assert.equal(normalizePhoneId('6281234567890'), '081234567890');
  assert.equal(normalizePhoneId('0812-3456-7890'), '081234567890');

  assert.match(formatRupiah(35000), /35\.000/);
  assert.equal(formatDate('invalid-date'), 'Tanggal tidak tersedia');
  assert.equal(formatTime('invalid-date'), '');
});

test('dom and image utilities sanitize HTML and normalize image paths', () => {
  assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(normalizeImagePath('public/images/menu.jpg'), './images/menu.jpg');
  assert.equal(normalizeImagePath('images/menu.jpg'), './images/menu.jpg');
  assert.equal(isValidImageSrc('./images/menu.jpg'), true);
  assert.equal(isValidImageSrc('https://example.com/a.jpg'), true);
  assert.equal(isValidImageSrc('javascript:alert(1)'), false);
  assert.equal(safeImageSrc('javascript:alert(1)'), '');

  assert.equal(isContainImage({ category: 'Minuman' }), true);
  assert.equal(isContainImage({ category: 'Makanan', imageFit: 'cover' }), false);
  assert.equal(isContainImage({ category: 'Minuman', imageFit: 'cover' }), false);
  assert.equal(isContainImage({ category: 'Makanan', imageFit: 'contain' }), true);
});
