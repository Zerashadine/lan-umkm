# LAN UMKM

Aplikasi kasir digital sederhana untuk **Toko Nana Yana**. Pelanggan dapat melihat katalog, memilih barang, dan membuat QR pesanan. Admin dapat masuk ke dashboard untuk mengelola toko dan memindai QR pesanan.

## Fitur

- Halaman masuk dengan pilihan akses pelanggan atau admin.
- Katalog produk, kategori, keranjang, dan perhitungan total belanja.
- Pembuatan QR untuk detail pesanan.
- Dashboard admin untuk pengelolaan produk, stok, pengaturan toko, dan transaksi.
- Pemindaian QR melalui kamera atau gambar pada browser yang mendukungnya.
- Login dan pemeriksaan peran admin melalui Supabase Auth.
- Tampilan responsif untuk desktop dan perangkat seluler.

## Teknologi

- HTML, CSS, dan JavaScript tanpa proses build.
- Supabase Auth dan skema database yang disiapkan di `supabase.sql`.
- QRCode.js untuk membuat QR dan html5-qrcode untuk pemindaian.
- Netlify untuk hosting statis (konfigurasi tersedia di `netlify.toml`).

## Menjalankan secara lokal

Karena aplikasi menggunakan Supabase dan pustaka dari CDN, jalankan melalui server web lokal dan pastikan koneksi internet tersedia. Tidak perlu instalasi paket atau proses build.

Contoh dengan Python:

```bash
python -m http.server 8000
```

Buka <http://localhost:8000> di browser. Untuk mencoba kamera QR, gunakan localhost atau situs HTTPS dan izinkan akses kamera.

## Menyiapkan Supabase

1. Buka proyek Supabase dan jalankan isi `supabase.sql` di **SQL Editor**.
2. Pastikan `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `supabase-config.js` mengarah ke proyek yang benar. Gunakan kunci publik (publishable/anon); jangan masukkan `service_role` ke aplikasi browser.
3. Buat pengguna admin di **Authentication > Users** dengan email yang diizinkan dalam `app.js`.
4. Ikuti komentar di `supabase.sql` untuk menetapkan profil/peran admin setelah pengguna dibuat.

Password admin dikelola oleh Supabase Auth. Jangan menyimpan password di file HTML atau JavaScript.

## Menayangkan di Netlify

Hubungkan repository ke Netlify atau unggah folder proyek melalui Netlify Drop. Folder publik adalah root proyek (`publish = "."`); tidak ada perintah build. Panduan tambahan tersedia di [PANDUAN-NETLIFY.md](PANDUAN-NETLIFY.md).

## Struktur berkas

| Berkas | Kegunaan |
| --- | --- |
| `index.html` | Halaman masuk dan pemilihan peran |
| `dashboard.html` | Antarmuka belanja pelanggan dan dashboard admin |
| `app.js` | Logika katalog, keranjang, transaksi, autentikasi, dan QR |
| `style.css` | Gaya dan tata letak responsif |
| `supabase-config.js` | URL proyek dan kunci publik Supabase |
| `supabase.sql` | Skema tabel, kebijakan akses, dan pengaturan Supabase |
| `netlify.toml` | Konfigurasi publikasi dan header Netlify |
| `PANDUAN-NETLIFY.md` | Panduan deployment tambahan |

## Catatan penyimpanan

Walaupun Supabase digunakan untuk autentikasi admin dan SQL menyiapkan tabel database, data produk, stok, pengaturan, serta transaksi yang dipakai aplikasi saat ini disimpan di `localStorage` browser. Data itu hanya tersedia pada browser/perangkat yang menyimpannya. QR pesanan dari perangkat pelanggan lain tidak otomatis muncul di dashboard admin. Integrasi penyimpanan dan sinkronisasi transaksi ke Supabase masih diperlukan untuk operasional lintas perangkat.
