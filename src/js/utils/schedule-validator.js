export function getLocalDate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function getLocalTime(date = new Date()) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day
  );
}

function isValidClockTime(timeStr) {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return false;
  const [hour, minute] = timeStr.split(':').map(Number);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

export function validateScheduledDelivery(date, time, now = new Date()) {
  if (!date || !time) return 'Tanggal dan waktu wajib diisi untuk pengiriman terjadwal.';
  if (!isValidCalendarDate(date)) return 'Format tanggal pengiriman tidak valid.';
  if (!isValidClockTime(time)) return 'Format waktu pengiriman tidak valid.';
  if (date < getLocalDate(now)) return 'Tanggal pengiriman tidak boleh di masa lalu.';
  if (date === getLocalDate(now) && time <= getLocalTime(now)) {
    return 'Pilih waktu setelah waktu sekarang.';
  }
  return '';
}
