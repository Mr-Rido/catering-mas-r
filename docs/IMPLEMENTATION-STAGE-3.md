# Implementasi Tahap 3 — Beranda dan Katalog Menu

Branch: `redesign/foundation`

## Perubahan

- Navigasi customer dipusatkan dalam satu komponen agar beranda, katalog, dan halaman pesanan memakai struktur yang sama.
- Desktop memakai navigasi horizontal; HP memakai hamburger untuk tautan informasi tambahan dan bottom navigation untuk Beranda, Menu, Pesanan, dan Keranjang.
- Navigasi tablet menggunakan susunan horizontal yang lebih ringkas.
- Badge keranjang membaca jumlah porsi dari LocalStorage dan diperbarui saat katalog merender keranjang atau tab lain mengubah storage.
- Beranda diselaraskan dengan dua layanan yang disepakati: dine-in dan delivery.
- Teks minimum dine-in diperbaiki menjadi 2 porsi total; delivery 20 porsi total.
- Biaya delivery ditampilkan sebagai biaya tetap Rp15.000 per pesanan.
- Kartu layanan dan grid menu disesuaikan untuk layar kecil hingga desktop.
- Render kartu produk pada beranda dan katalog melakukan escaping teks serta membatasi skema URL gambar.
- Halaman `orders.html` disediakan sebagai kerangka agar tautan Pesanan tidak mengarah ke halaman yang belum ada. Fitur riwayat sebenarnya dikerjakan pada tahap 5.
- Halaman Pesanan ditambahkan ke input multi-page Vite.

## File utama

- `src/components/customer-navigation.js`
- `src/styles/navigation.css`
- `src/modules/home.js`
- `src/modules/menu.js`
- `index.html`
- `menu.html`
- `orders.html`
- `src/pages/orders.js`
- `vite.config.js`

## Pemeriksaan

Pemeriksaan statis memastikan kedua halaman utama memakai komponen navigasi bersama, halaman Pesanan tersedia, input Vite mencakup `orders.html`, dan teks aturan minimum lama sudah tidak muncul di beranda maupun katalog.

Build Vite dan pengujian browser belum dijalankan dari lingkungan ini. Karena itu, perubahan belum dinyatakan lolos uji runtime. Uji berikutnya perlu mencakup viewport 320, 360, 375, 430, 480, 768, 900, 1024, 1280, dan 1440 piksel serta alur pencarian, filter, tambah keranjang, drawer desktop, dan navigasi antarhalaman.
