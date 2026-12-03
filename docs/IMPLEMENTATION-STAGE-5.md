# Implementasi Tahap 5 — Pembayaran dan Pelacakan Pesanan

## Cakupan

Tahap ini menambahkan simulasi pembayaran, riwayat pelanggan, pelacakan pesanan, dan alur status yang dikendalikan admin.

## Status pesanan

| Status | Makna |
| --- | --- |
| Menunggu pembayaran | Pesanan dibuat, pembayaran belum dilakukan |
| Menunggu konfirmasi | Pembayaran simulasi berhasil; menunggu admin |
| Dikonfirmasi | Admin menerima pesanan |
| Diproses | Pesanan sedang disiapkan |
| Selesai | Pesanan selesai |
| Ditolak | Admin tidak dapat menerima pesanan |
| Dibatalkan | Pesanan dibatalkan |

Status pembayaran disimpan terpisah:
- Belum dibayar
- Berhasil (Simulasi)

Pembayaran hanya dapat dilakukan satu kali. Setelah pembayaran berhasil, sistem mencatat waktu pembayaran dan metode Simulasi. Tidak ada uang yang dipindahkan dan tidak ada payment gateway.

## Aturan transisi status

- Menunggu pembayaran → Dibatalkan
- Menunggu konfirmasi → Dikonfirmasi atau Ditolak
- Dikonfirmasi → Diproses atau Dibatalkan
- Diproses → Selesai
- Selesai, Ditolak, dan Dibatalkan adalah status akhir.

Admin tidak dapat mengonfirmasi pesanan yang belum dibayar. Pilihan status pada dashboard hanya menampilkan transisi yang diperbolehkan.

## Fitur pelanggan

- Tombol pembayaran simulasi pada halaman konfirmasi checkout.
- Riwayat pesanan dari LocalStorage browser.
- Pelacakan menggunakan ID pesanan dan nomor telepon yang dipakai saat checkout.
- Detail jenis pesanan, jadwal, alamat delivery, item, total, status pembayaran, dan perjalanan status.
- Pembayaran yang belum dilakukan dapat dilanjutkan dari halaman riwayat.
- Riwayat dan status diperbarui saat data berubah pada tab lain dalam origin yang sama.

## Batasan penyimpanan

Aplikasi tetap memakai LocalStorage. Data hanya tersedia pada browser, perangkat, dan origin yang sama. Tidak ada akun pelanggan, autentikasi pelanggan, sinkronisasi antarperangkat, atau penyimpanan server. Riwayat pada browser yang sama bukan ruang privat per akun; siapa pun yang menggunakan browser tersebut dapat melihat data yang tersimpan.

## Pengujian

Tes otomatis mencakup status awal, pembayaran satu kali, larangan konfirmasi sebelum pembayaran, urutan transisi status, status terminal, dan kompatibilitas data pesanan lama. Workflow GitHub Actions menjalankan `npm test` dan `npm run build`.

Pengujian otomatis tidak menggantikan pengujian manual pada browser dan ukuran layar nyata.
