# Implementasi Tahap 4 — Keranjang dan Checkout

Branch: `redesign/foundation`

## Aturan transaksi

- Dine-in: minimum 2 porsi total dari seluruh baris menu; tidak meminta alamat, tanggal, waktu, atau reservasi.
- Delivery: minimum 20 porsi total dari seluruh baris menu; alamat wajib; biaya tetap Rp15.000 per pesanan.
- Delivery segera: customer memilih secepatnya, tanpa memasukkan tanggal/waktu. Pengantaran tetap mengikuti ketersediaan operasional.
- Delivery terjadwal: tanggal dan waktu wajib diisi; tanggal lampau dan waktu lampau pada hari yang sama ditolak.
- Setiap menu minimal 1 porsi; jumlah total minimum hanya diperiksa pada checkout.

## Implementasi

- `cart-service.js` menjadi satu sumber aturan untuk isi keranjang, harga terbaru, subtotal, biaya delivery, total, dan validasi.
- Keranjang menyimpan ID produk dan kuantitas. Nama dan harga selalu dibaca ulang dari katalog.
- Kartu keranjang memakai harga katalog terkini, bukan snapshot harga lama.
- Hapus menu meminta konfirmasi terlebih dahulu.
- Perubahan jumlah dan penghapusan disimpan dengan pemeriksaan kegagalan LocalStorage.
- Checkout membuat snapshot nama produk, harga, kuantitas, dan subtotal ke dalam pesanan.
- Data pesanan baru dianggap berhasil jika penyimpanan pesanan berhasil.
- ID pesanan dibuat dengan UUID acak bila tersedia dan diperiksa terhadap ID yang sudah ada.
- Status pembayaran awal dicatat terpisah dari status pesanan.
- Navigasi customer bersama dipakai pada halaman checkout.
- Ringkasan biaya memperlihatkan subtotal, ongkos kirim, dan total akhir.

## Validasi otomatis

Tes Node mencakup:
- Bentuk data keranjang.
- Harga terbaru dari katalog.
- Minimum dine-in berdasarkan jumlah porsi.
- Minimum delivery berdasarkan jumlah porsi.
- Biaya delivery dan total.
- Produk habis atau tidak ditemukan.
- Penolakan kuantitas dan total yang tidak aman secara numerik.
- Validasi jadwal delivery: tanggal lampau, waktu lampau pada hari yang sama, waktu setelah sekarang, dan field wajib.
- Kegagalan penyimpanan pesanan.
- Status awal dan keunikan ID pesanan.
- Validasi tanggal dan waktu pengiriman terjadwal.
- Status awal dan keunikan ID pesanan.

GitHub Actions menjalankan `npm ci`, `npm test`, dan `npm run build`.

## Batasan

Pembayaran masih belum diproses pada tahap checkout ini. Pesanan disimpan dengan status pembayaran `Belum dibayar`; simulasi pembayaran otomatis berhasil ketika customer menekan tombol Bayar pada tahap pembayaran berikutnya. LocalStorage tetap terbatas pada browser dan origin yang sama.
