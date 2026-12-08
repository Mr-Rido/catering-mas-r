export function formatRupiah(amount) {
  const numeric = Number(amount);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(Number.isFinite(numeric) ? numeric : 0);
}

export function formatDate(isoString) {
  if (!isoString) return 'Tanggal tidak tersedia';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function normalizePhoneId(phone = '') {
  const cleaned = String(phone || '').trim().replace(/[\s()-]/g, '');
  if (cleaned.startsWith('+62')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('62') && cleaned.length >= 10) return `0${cleaned.slice(2)}`;
  return cleaned;
}
