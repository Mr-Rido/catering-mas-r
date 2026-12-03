# Perbaikan Responsivitas dan Alur Pemesanan

## Tampilan
- Dashboard admin menyesuaikan lebar layar HP, termasuk sidebar, statistik, toolbar, tabel, dan modal.
- Kartu katalog menjaga harga, badge ketersediaan, dan tombol tambah agar tidak terpotong.
- Grid menu desktop dan mobile menggunakan kolom adaptif.
- Hero homepage desktop membatasi tinggi visual agar gambar utama tidak memanjang berlebihan.
- Form checkout menjaga lebar, jarak, dan ukuran input agar konsisten pada layar kecil.

## Aturan dine-in
- Tanggal kedatangan wajib dipilih dan dibatasi hanya pada tanggal lokal hari ini.
- Jam kedatangan wajib dipilih dan harus setelah waktu saat ini.
- Jadwal disimpan pada properti `scheduledFor`.

## Aturan delivery
- Pengiriman tidak lagi meminta pelanggan memasukkan jadwal manual saat checkout.
- Sistem menyimpan estimasi awal tiga jam setelah waktu pesanan dibuat pada `estimatedDeliveryAt`.
- Admin dapat memperbarui estimasi melalui detail pesanan; nilai harus berupa waktu mendatang.
- Status delivery: Menunggu pembayaran → Menunggu konfirmasi → Dikonfirmasi → Diproses → Dalam pengantaran → Diterima.
- Status dine-in tetap berakhir pada Selesai setelah Diproses.

## Perhitungan
- Subtotal, biaya pengiriman, dan total tetap dihitung oleh layanan keranjang.
- Delivery menggunakan biaya tetap yang ditetapkan konfigurasi; dine-in tidak dikenai ongkir.

## Batasan
- Penyimpanan masih menggunakan LocalStorage. Sinkronisasi hanya berlaku pada tab dalam browser dan origin yang sama.
- Estimasi tiga jam merupakan estimasi operasional awal, bukan integrasi kurir atau pelacakan lokasi real-time.
- Pembayaran masih berupa simulasi.
