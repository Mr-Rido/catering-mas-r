# Implementasi Tahap 6 — Quality Assurance

## Cakupan

Tahap ini memperkuat validasi data, penanganan LocalStorage, dan keamanan output dinamis pada dashboard admin. Pengujian otomatis dijalankan melalui Node.js test runner dan production build Vite.

## Perbaikan

- Data LocalStorage dengan JSON rusak atau struktur koleksi yang tidak sesuai tidak lagi dianggap sebagai data kosong yang aman untuk ditimpa.
- Penulisan ke koleksi yang sudah terdeteksi rusak ditolak agar data lama tidak tertimpa otomatis.
- Pembuatan pesanan dan perubahan keranjang memeriksa kondisi kerusakan data sebelum menyimpan.
- Penyimpanan produk memvalidasi ID, nama, kategori, harga bilangan bulat aman, dan deskripsi.
- Operasi tambah/edit/hapus produk memeriksa kegagalan penyimpanan dan memberikan umpan balik.
- Output data produk dan pesanan pada dashboard admin di-escape sebelum dimasukkan ke HTML.
- Sumber gambar admin dibatasi ke URL HTTP(S) atau path relatif/lokal yang didukung.
- Validasi harga di formulir admin menggunakan Number dan Number.isSafeInteger, bukan parseInt yang dapat memotong angka desimal.
- Pesan berhasil edit/tambah menu menggunakan status operasi sebelum modal ditutup.

## Pengujian otomatis

Workflow GitHub Actions menjalankan:
1. `npm ci`
2. `npm test`
3. `npm run build`

Tes yang dicakup:
- Validasi keranjang dan checkout.
- Validasi jadwal delivery.
- Pembayaran simulasi dan transisi status pesanan.
- Penolakan konfirmasi pesanan yang belum dibayar.
- Penanganan JSON LocalStorage yang rusak.
- Penanganan struktur koleksi LocalStorage yang tidak sesuai.
- Penolakan penyimpanan ketika data lama rusak.
- Validasi data produk, kegagalan tulis, dan soft delete.

## Checklist pengujian manual

Pengujian visual dan interaksi pada browser nyata masih perlu dilakukan. Gunakan data uji, bukan data pelanggan sungguhan.

### Alur pelanggan
- [ ] Home terbuka dan semua tautan navigasi menuju halaman yang benar.
- [ ] Menu dapat dicari dan difilter.
- [ ] Produk dapat ditambahkan, jumlah diubah, dan dihapus dari keranjang.
- [ ] Dine-in menolak jumlah di bawah 2 porsi.
- [ ] Delivery menolak jumlah di bawah 20 porsi.
- [ ] Delivery menambahkan biaya tetap Rp15.000.
- [ ] Alamat hanya diwajibkan untuk delivery.
- [ ] Delivery segera tidak meminta tanggal/jam; jadwal terencana menolak waktu lampau.
- [ ] Pesanan tersimpan dengan status Menunggu pembayaran.
- [ ] Pembayaran simulasi hanya dapat dilakukan sekali.
- [ ] Riwayat menampilkan pesanan, detail, dan status terbaru.
- [ ] Pelacakan memerlukan ID pesanan dan nomor telepon yang sesuai.

### Alur admin
- [ ] Produk dapat ditambah, diedit, dinonaktifkan, dan dihapus.
- [ ] Input kosong, harga desimal, harga kurang dari Rp1.000, dan teks terlalu panjang ditolak.
- [ ] Admin melihat status pembayaran dan status pesanan secara terpisah.
- [ ] Admin tidak dapat mengonfirmasi pesanan yang belum dibayar.
- [ ] Perubahan status hanya mengikuti alur yang diizinkan.
- [ ] Perubahan pada admin diperbarui pada halaman pelanggan di tab browser lain.

### Responsivitas dan aksesibilitas
- [ ] Periksa lebar 320, 360, 390, 768, 1024, dan 1440 piksel.
- [ ] Tidak ada horizontal overflow yang tidak disengaja.
- [ ] Navigasi mobile dapat dibuka dan ditutup.
- [ ] Modal dapat ditutup dengan tombol tutup, area luar, dan Escape.
- [ ] Form dapat digunakan dengan keyboard dan label terbaca.
- [ ] Tabel admin dapat diakses pada layar sempit.

## Batasan

- Tes otomatis tidak menjalankan browser sungguhan dan tidak membuktikan seluruh tampilan responsif.
- Admin belum memiliki autentikasi server. Halaman admin adalah fitur demonstrasi, bukan panel produksi yang aman untuk data nyata.
- LocalStorage bukan database bersama. Data hanya berlaku pada browser dan origin yang sama.
- Data rusak sengaja tidak ditimpa otomatis. Pemulihan data memerlukan pemeriksaan manual atau penghapusan data browser secara sadar.
- Aplikasi belum menjalani penetration test atau audit keamanan independen.
