# Implementasi Tahap 6 — Dashboard dan Pengelolaan Admin

## Cakupan

Tahap ini menyediakan pengelolaan katalog dan transaksi dari dashboard admin. Data disimpan pada LocalStorage browser sesuai batasan arsitektur proyek.

## Pengelolaan produk

- Tambah dan edit produk dengan validasi nama, kategori, harga, dan deskripsi.
- Aktifkan/nonaktifkan ketersediaan produk.
- Hapus produk yang belum memiliki riwayat secara permanen dari katalog.
- Produk yang sudah muncul dalam pesanan dinonaktifkan dan disembunyikan agar riwayat transaksi tetap utuh.

## Pengelolaan kategori

- Tambah, ubah nama, dan hapus kategori.
- Kategori disimpan pada koleksi LocalStorage terpisah dan digunakan bersama oleh form admin serta filter katalog customer.
- Perubahan nama kategori ikut memperbarui kategori pada produk yang terkait.
- Kategori yang masih digunakan produk tidak dapat dihapus.
- Sistem mempertahankan minimal satu kategori dan menolak nama kosong, terlalu panjang, atau duplikat.
- Kategori awal Makanan dan Minuman dibuat otomatis untuk instalasi baru; kategori dari katalog lama dimigrasikan berdasarkan data produk yang tersimpan.

## Pengelolaan pesanan

- Dashboard menampilkan daftar pesanan terbaru dan filter berdasarkan status.
- Detail pesanan menampilkan pelanggan, jenis pesanan, alamat delivery bila ada, item, nilai transaksi, dan status pembayaran.
- Admin dapat mengonfirmasi atau menolak pesanan yang sudah dibayar.
- Status berikutnya dibatasi oleh aturan transisi dari layanan pesanan; status pembayaran tetap terpisah dari status pesanan.
- Pesanan yang belum dibayar tidak dapat dikonfirmasi.

## Ekspor data

- Ekspor kategori, katalog produk, dan seluruh pesanan ke CSV.
- Ekspor seluruh pesanan ke CSV, termasuk data pelanggan, jenis pesanan, status, nilai transaksi, dan ringkasan item.
- File menggunakan UTF-8 BOM agar lebih mudah dibaca aplikasi spreadsheet.
- Nilai teks yang berpotensi ditafsirkan sebagai formula spreadsheet diberi awalan aman untuk mengurangi risiko CSV formula injection.

## Batasan

- Data LocalStorage hanya tersedia pada browser dan origin yang sama; tidak tersinkron antarperangkat.
- Dashboard admin belum memiliki autentikasi server. Fitur admin masih untuk demonstrasi, bukan pengelolaan transaksi produksi.
- Ekspor hanya menghasilkan file CSV lokal; tidak ada pengiriman otomatis ke email atau penyimpanan cloud.
- Tahap ini tidak melakukan merge ke branch main atau deployment.