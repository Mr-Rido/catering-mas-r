# Implementasi Tahap 7 — Pengujian dan Perbaikan

## Cakupan

Tahap 7 menguji alur customer dan admin, aturan bisnis, validasi, responsivitas, aksesibilitas, dan sinkronisasi antar-tab. Penguatan penanganan data LocalStorage yang rusak serta validasi input yang sebelumnya tercatat pada dokumen Tahap 6 dipindahkan ke tahap ini.

## Perbaikan dan pengamanan data

- JSON LocalStorage yang rusak atau memiliki bentuk koleksi yang salah ditandai sebagai kesalahan baca dan tidak ditimpa otomatis.
- Penulisan produk, keranjang, dan pesanan ditolak ketika data koleksi terkait tidak dapat dibaca.
- Data produk divalidasi terhadap kategori yang dikelola admin, nama, harga bilangan bulat aman, dan batas panjang deskripsi.
- Output dinamis dashboard admin di-escape sebelum dimasukkan ke HTML.
- URL gambar admin dibatasi pada URL HTTP(S) atau path relatif/lokal yang didukung.
- Ekspor CSV melindungi nilai teks yang berpotensi menjadi formula spreadsheet.

## Pengujian otomatis

Workflow GitHub Actions menjalankan `npm ci`, `npm test`, dan `npm run build`.

Tes otomatis mencakup validasi keranjang dan checkout, batas minimum porsi, biaya delivery, jadwal delivery, pembayaran simulasi satu kali, transisi status pesanan, penolakan konfirmasi pesanan yang belum dibayar, penanganan LocalStorage rusak, validasi produk, serta CRUD dan aturan kategori.

## Checklist pengujian manual

### Customer

- [ ] Navigasi halaman dan tautan berjalan benar.
- [ ] Katalog menampilkan kategori yang dikelola admin; pencarian dan filter bekerja.
- [ ] Tambah produk, ubah kuantitas, hapus item, dan perhitungan keranjang bekerja.
- [ ] Dine-in menolak kurang dari 2 porsi total; delivery menolak kurang dari 20 porsi total.
- [ ] Delivery menambahkan biaya tetap Rp15.000; alamat hanya wajib untuk delivery.
- [ ] Delivery segera tidak meminta tanggal/jam; jadwal terencana menolak waktu lampau.
- [ ] Pembayaran simulasi hanya berhasil sekali; riwayat dan pelacakan menampilkan data terbaru.

### Admin

- [ ] CRUD produk dan perubahan ketersediaan bekerja.
- [ ] CRUD kategori bekerja; kategori terpakai tidak dapat dihapus; perubahan nama tercermin pada katalog customer.
- [ ] Daftar, filter, detail, konfirmasi, penolakan, dan perubahan status pesanan bekerja sesuai aturan transisi.
- [ ] Status pembayaran terpisah dari status pesanan.
- [ ] Ekspor produk dan pesanan menghasilkan CSV yang dapat dibuka di spreadsheet.

### Responsivitas dan aksesibilitas

- [ ] Uji lebar 320, 360, 390, 768, 1024, dan 1440 piksel.
- [ ] Tidak ada horizontal overflow yang tidak disengaja.
- [ ] Sidebar admin dan navigasi mobile dapat dibuka/ditutup dengan benar.
- [ ] Modal, tombol, form, label, fokus keyboard, dan pesan status dapat digunakan.
- [ ] Tabel dan toolbar admin tetap dapat digunakan pada layar sempit.

### Sinkronisasi antar-tab

- [ ] Perubahan pesanan pada tab admin terlihat pada tab customer setelah event storage diterima.
- [ ] Perubahan produk dan kategori dari tab admin memperbarui katalog, filter kategori, dan tabel admin pada tab lain melalui event storage.
- [ ] Penghapusan kategori aktif mengembalikan filter customer ke Semua tanpa membuat katalog kosong.
- [ ] Uji manual sinkronisasi dua tab pada origin yang sama; LocalStorage tidak menyinkronkan antarperangkat.
- [ ] Tidak ada klaim sinkronisasi antarperangkat; LocalStorage hanya berlaku pada browser dan origin yang sama.

## Implementasi Tahap 7

- Halaman katalog customer mendengarkan perubahan `catering_products` dan `catering_categories` dari tab lain, memuat ulang produk, membangun ulang filter kategori, dan kembali ke filter Semua jika kategori aktif sudah dihapus.
- Dashboard admin mendengarkan perubahan pesanan, produk, dan kategori sehingga statistik serta tabel diperbarui lintas-tab.
- Penanganan event `storage` hanya berlaku pada tab lain dalam browser dan origin yang sama; perubahan pada tab yang menulis data tidak memicu event tersebut pada tab itu sendiri.

## Status

Tes otomatis dan build diverifikasi melalui GitHub Actions. Pengujian browser nyata, perangkat fisik, aksesibilitas keyboard/pembaca layar, dan sinkronisasi lintas-tab tetap perlu diuji manual sebelum Tahap 7 dinyatakan selesai.

## Batasan

- Admin belum memiliki autentikasi server dan tidak aman untuk data transaksi produksi.
- Belum dilakukan penetration test atau audit keamanan independen.
- Pengujian otomatis tidak membuktikan kualitas visual pada semua browser/perangkat.