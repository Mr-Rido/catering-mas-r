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
  const min = orderType === 'delivery' ? 20 : 2;
  cartItems.forEach(item => {
    if (item.qty < min) {
      errors.push(`${item.name}: minimal ${min} porsi untuk ${orderType === 'delivery' ? 'delivery' : 'dine-in'}`);
    }
  });
  return errors;
}
