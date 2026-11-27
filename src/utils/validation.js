// Validasi form checkout
export function validateCheckout(data) {
  const errors = {};
  if (!data.name?.trim())      errors.name     = 'Nama wajib diisi';
  if (!data.phone?.trim())     errors.phone    = 'Nomor telepon wajib diisi';
  if (!data.orderType)         errors.orderType= 'Pilih jenis pesanan';
  if (!data.date)              errors.date     = 'Tanggal pesanan wajib diisi';
  if (!data.time)              errors.time     = 'Waktu pesanan wajib diisi';
  if (data.orderType === 'delivery' && !data.address?.trim())
    errors.address = 'Alamat pengiriman wajib diisi untuk delivery';
  return errors;
}

export function validateCartMinimum(cartItems, orderType) {
  const errors = [];
  if (orderType === 'dine-in' && cartItems.length < 2) {
    errors.push(`Dine-in membutuhkan minimal 2 jenis menu berbeda. Saat ini baru ${cartItems.length} jenis menu.`);
  } else if (orderType === 'delivery') {
    const totalQty = cartItems.reduce((sum, item) => sum + item.qty, 0);
    if (totalQty < 20) {
      errors.push(`Delivery membutuhkan minimal 20 total porsi keseluruhan. Saat ini total ${totalQty} porsi.`);
    }
  }
  return errors;
}
