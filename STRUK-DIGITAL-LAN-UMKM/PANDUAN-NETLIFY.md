# Menayangkan LAN UMKM di Netlify

## Persiapan Supabase

1. Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `supabase-config.js` dari **Project Settings > API**. Gunakan publishable/anon key saja, jangan gunakan `service_role`.
2. Jalankan `supabase.sql` lewat Supabase SQL Editor.
3. Buat akun admin di **Authentication > Users** menggunakan alamat email admin yang diizinkan di `app.js`.
4. Jalankan ulang bagian SQL pemberian role admin di `supabase.sql` setelah akun dibuat.

Password hanya disimpan di Supabase Auth. Jangan menaruh password di file HTML atau JavaScript.

## Deploy

Hubungkan repository ini ke Netlify atau unggah isi folder proyek melalui Netlify Drop. Netlify akan menerbitkan `index.html` dari root folder. Tidak ada proses build atau instalasi paket.

Situs hasil deploy bisa dibuka dari HP melalui alamat HTTPS Netlify. Izin kamera QR tersedia pada browser yang mendukung kamera dan sudah memberi izin.

## Batasan data saat ini

Login admin diverifikasi oleh Supabase. Namun produk, stok, pengaturan, dan transaksi aplikasi saat ini masih tersimpan di penyimpanan browser masing-masing perangkat. Data dari HP pelanggan belum otomatis masuk ke dashboard admin di laptop. Sinkronisasi lintas perangkat memerlukan integrasi tabel dan fungsi transaksi Supabase sebelum dipakai sebagai kasir produksi.
