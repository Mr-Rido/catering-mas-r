export function getLocalDate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function getLocalTime(date = new Date()) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function validateScheduledDelivery(date, time, now = new Date()) {
  if (!date || !time) return 'Tanggal dan waktu wajib diisi untuk pengiriman terjadwal.';
  if (date < getLocalDate(now)) return 'Tanggal pengiriman tidak boleh di masa lalu.';
  if (date === getLocalDate(now) && time <= getLocalTime(now)) return 'Pilih waktu setelah waktu sekarang.';
  return '';
}

export function validateDineInArrival(date, time, now = new Date()) {
  if (!date || !time) return 'Tanggal dan jam kedatangan wajib diisi untuk dine-in.';
  if (date !== getLocalDate(now)) return 'Jadwal dine-in hanya dapat dipilih untuk hari ini.';
  if (time <= getLocalTime(now)) return 'Pilih jam kedatangan setelah waktu sekarang.';
  return '';
}
