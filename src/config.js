// Konfigurasi bisnis utama Catering Mas R.
// Nilai ini menjadi sumber aturan lintas halaman; jangan menggandakannya di modul.

export const APP_CONFIG = Object.freeze({
  deliveryFee: 15000,

  minimumOrder: Object.freeze({
    dineIn: 2,
    delivery: 20
  }),

  serviceTypes: Object.freeze({
    DINE_IN: 'dine-in',
    DELIVERY: 'delivery'
  }),

  payment: Object.freeze({
    simulation: true,
    automaticSuccess: true
  })
});
