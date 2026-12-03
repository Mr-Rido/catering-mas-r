# Audit Awal Redesign — Catering Mas R

Tanggal pemeriksaan: 3 Desember 2026  
Repositori: https://github.com/Mr-Rido/catering-mas-r  
Branch sumber: `main`  
Commit sumber: `52c83699fb6833c9206c8006b71288e24bbf8d1e` (`finalisasi amin`)

## 1. Ringkasan kondisi

Repositori berisi aplikasi Vite multi-page berbasis HTML, CSS, Vanilla JavaScript, dan jQuery 3.7.1. Branch `main` memiliki empat halaman: `index.html`, `menu.html`, `checkout.html`, dan `admin.html`. Kode sudah dipisahkan ke `src/modules`, `src/services`, `src/styles`, `src/data`, `src/utils`, dan `src/interactions`.

Tidak ditemukan halaman riwayat customer, halaman sukses pesanan, konfigurasi bisnis terpusat, maupun test otomatis. Pemeriksaan ini merupakan audit statis melalui isi repositori; belum menjalankan aplikasi di browser atau menguji deployment.

## 2. Bagian yang dipertahankan

- Vite sebagai build tool dan multi-page entry.
- HTML semantik, CSS biasa, Vanilla JavaScript, serta jQuery.
- Palet visual forest green, ivory, dan gold serta tipografi Playfair Display/Inter.
- Data produk awal dan aset gambar yang sudah tersedia.
- Modul customer/admin yang sudah ada sebagai bahan refactor.
- Wrapper LocalStorage sebagai titik awal penyimpanan.
- Navigasi desktop dan toggle menu mobile yang sudah tersedia sebagai dasar.

## 3. Temuan prioritas

| Prioritas | Temuan | Dampak / tindakan |
|---|---|---|
| Tinggi | Aturan minimum dine-in lama menghitung jumlah jenis menu, bukan total porsi. | Ubah menjadi minimal 2 total porsi; delivery minimal 20 total porsi. |
| Tinggi | Checkout selalu meminta tanggal dan waktu manual. | Ubah menjadi segera atau terjadwal; konteks waktu kedatangan untuk dine-in dan pengantaran untuk delivery. |
| Tinggi | Status pesanan hanya Menunggu/Diproses/Selesai/Dibatalkan. | Pisahkan status pembayaran dan status pesanan; tambahkan menunggu konfirmasi, dikonfirmasi, ditolak. |
| Tinggi | Render data dinamis memakai interpolasi `innerHTML` di beberapa modul. | Gunakan DOM/textContent atau sanitasi dan validasi atribut/URL. |
| Tinggi | `createOrder()` tidak memeriksa hasil `saveOrders()`. | Jangan mengembalikan sukses jika penyimpanan gagal. |
| Tinggi | Harga checkout diperbarui dari produk terbaru, tetapi nama dan ketersediaan item perlu divalidasi konsisten. | Bentuk ringkasan dari product ID dan katalog terbaru; simpan snapshot saat order dibuat. |
| Sedang | Tanggal minimum memakai `toISOString().split('T')[0]` (UTC). | Gunakan tanggal lokal dan validasi tanggal serta jam yang telah lewat. |
| Sedang | Event listener klik tabel produk dipasang setiap render. | Pasang satu kali melalui event delegation. |
| Sedang | ID pesanan menggunakan lima karakter acak tanpa pemeriksaan tabrakan. | Gunakan UUID atau generator dengan pemeriksaan keunikan. |
| Sedang | Data JSON rusak dibaca sebagai null/kosong. | Bedakan data kosong dari data rusak; tampilkan error dan jangan menimpa diam-diam. |
| Sedang | Tidak ada sinkronisasi eksplisit antar-tab. | Tambahkan listener storage dan pembaruan state tab aktif. |
| Sedang | CSS responsive mengecilkan grid menjadi satu kolom pada semua layar di bawah 480px; aturan menu tiga kolom juga perlu override. | Gunakan breakpoint berbasis ruang komponen dan uji 320–480px. |
| Sedang | Hero home menggunakan kelas `hero-ed`, sedangkan aturan mobile lama terutama menargetkan `.hero`. | Tambahkan aturan responsif khusus hero editorial. |
| Sedang | HTML memakai path absolut `/src/...` sementara Vite memakai `base: './'`. | Konsistenkan URL source agar hasil build multi-page/subpath tidak rapuh. |
| Sedang | Tabel admin hanya mengandalkan scroll horizontal di layar kecil. | Pertahankan scroll terkontrol atau tampilkan kartu pada viewport sempit. |
| Rendah | Belum ada halaman customer untuk riwayat pesanan. | Tambahkan Pesanan Saya dan detail/status pesanan. |
| Rendah | Belum ada README dan test script. | Dokumentasikan setup, fitur, batasan LocalStorage, dan skenario uji. |

## 4. Batasan pemeriksaan

- Audit dilakukan dari file pada branch `main`, bukan dari sesi browser lokal.
- Belum menjalankan `npm install`, `npm run build`, atau browser/device test.
- Belum melakukan penetration test.
- Tidak menyimpulkan bahwa seluruh alur transaksi berjalan hanya dari keberadaan modul.

## 5. Strategi perubahan

Redesign dikerjakan pada branch `redesign/foundation`; branch `main` dipertahankan sebagai baseline. Perubahan dilakukan bertahap, dimulai dari fondasi desain global dan responsivitas, lalu halaman customer, checkout/order, dan admin.