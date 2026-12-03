# Arsitektur Target — Catering Mas R

## Prinsip

Gunakan Feature-Based Modular Architecture sederhana. Pisahkan kode berdasarkan tanggung jawab yang nyata; jangan membuat file untuk setiap fungsi kecil. Vanilla JavaScript menjadi sumber utama state dan aturan bisnis. jQuery digunakan untuk interaksi DOM/animasi yang memang sesuai kebutuhan tugas.

## Struktur target bertahap

```text
catering-mas-r/
├── index.html
├── menu.html
├── checkout.html
├── order-success.html
├── orders.html
├── admin.html
├── public/
│   └── images/
├── src/
│   ├── pages/          # entry/koordinasi halaman
│   ├── services/       # product, cart, order, storage
│   ├── components/     # UI bersama yang benar-benar reusable
│   ├── styles/         # tokens/global, customer, admin, responsive
│   ├── utils/          # validator, formatter, date, ID
│   ├── data/           # seed products/categories
│   ├── config.js       # aturan bisnis terpusat
│   └── interactions/
│       └── jquery.js   # interaksi DOM berbasis jQuery
├── docs/
├── package.json
└── vite.config.js
```

Struktur tersebut adalah arah akhir, bukan instruksi membuat seluruh folder sekaligus. File lama dipertahankan atau dipindah hanya jika ada manfaat nyata. Selama transisi, entry lama di `src/modules` tetap dapat dipakai.

## Pembagian tanggung jawab

- HTML: struktur semantik dan aksesibilitas.
- CSS: visual, layout, breakpoint, dan adaptasi perangkat.
- Vanilla JS: state, validasi, alur transaksi, dan koordinasi halaman.
- jQuery: drawer/menu, delegated UI events, animasi, filter atau transisi UI.
- Services: akses data dan aturan bisnis yang dipakai lintas halaman.
- Utils: fungsi murni seperti format rupiah, validasi tanggal, dan pembuat ID.
- LocalStorage: persistence sementara pada browser/origin yang sama.

## Aturan bisnis pusat

```js
export const APP_CONFIG = {
  deliveryFee: 15000,
  minimumOrder: {
    dineIn: 2,
    delivery: 20
  },
  payment: {
    simulation: true,
    automaticSuccess: true
  }
};
```

Minimum pesanan dihitung dari jumlah seluruh porsi di semua baris keranjang, bukan jumlah jenis produk.

## Navigasi dan layout

- Desktop: header customer horizontal.
- Tablet: header horizontal selama masih muat; ringkas bila ruang sempit.
- HP: header ringkas + hamburger untuk informasi tambahan + bottom navigation customer (Beranda, Menu, Pesanan, Keranjang).
- Admin: sidebar pada desktop dan drawer pada HP; tidak memakai bottom navigation customer.
- Konten responsif dengan CSS Grid/Flexbox, ukuran fluid, max-width, dan breakpoint berbasis kebutuhan komponen.

## Data dan transaksi

- Cart menyimpan product ID dan kuantitas sebagai data utama.
- Harga/nama/ketersediaan dibaca dari katalog terbaru saat checkout.
- Order menyimpan snapshot nama, harga, jumlah, jenis layanan, jadwal, alamat (khusus delivery), subtotal, biaya delivery, total, status pembayaran, status order, dan timestamps.
- Status pembayaran terpisah dari status pesanan.
- Perubahan status memiliki transisi yang diizinkan dan catatan waktu.
- LocalStorage bukan autentikasi/otorisasi dan tidak menyinkronkan perangkat berbeda.

## Strategi pengujian

Uji 320, 360, 375, 430, 480, 768, 1024, 1280, dan 1440px. Periksa overflow, ukuran target sentuh, keterbacaan, grid menu, hero, navigasi, checkout, modal, tabel/kartu admin, keyboard, dan orientasi layar. Jalankan build Vite dan uji alur customer/admin sebelum menganggap tahap selesai.
