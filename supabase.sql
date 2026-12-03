
-- =====================================
-- DATABASE LAN UMKM
-- =====================================

-- TABEL PROFIL ADMIN DAN PELANGGAN

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer'
    CHECK (role IN ('admin', 'customer')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================
-- TABEL PRODUK
-- =====================================

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(14,2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  emoji TEXT DEFAULT '🛍️',
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================
-- TABEL TRANSAKSI
-- =====================================

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT UNIQUE NOT NULL,
  buyer_name TEXT NOT NULL,
  total NUMERIC(14,2) NOT NULL,
  paid_amount NUMERIC(14,2) DEFAULT 0,
  change_amount NUMERIC(14,2) DEFAULT 0,
  status TEXT DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'PAID', 'CANCELLED')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

-- =====================================
-- TABEL DETAIL TRANSAKSI
-- =====================================

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  product_name TEXT NOT NULL,
  unit_price NUMERIC(14,2) NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal NUMERIC(14,2) NOT NULL
);

-- =====================================
-- AKTIFKAN ROW LEVEL SECURITY
-- =====================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- =====================================
-- AKSES PROFIL
-- =====================================

CREATE POLICY "User can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

-- Setelah kedua akun dibuat di Authentication > Users, jalankan bagian ini
-- melalui Supabase SQL Editor untuk memberikan akses Admin.
INSERT INTO public.profiles (id, display_name, role)
SELECT id, split_part(email, '@', 1), 'admin'
FROM auth.users
WHERE lower(email) IN (
  'arunaradine@gmail.com',
  'dindaoktaviyana161009@gmail.com'
)
ON CONFLICT (id) DO UPDATE
SET role = 'admin';

-- =====================================
-- PRODUK DAPAT DILIHAT PUBLIK
-- =====================================

CREATE POLICY "Public can read active products"
ON public.products
FOR SELECT
TO anon, authenticated
USING (active = TRUE);

-- =====================================
-- ADMIN DAPAT MENGELOLA PRODUK
-- =====================================

CREATE POLICY "Admin can insert products"
ON public.products
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

CREATE POLICY "Admin can update products"
ON public.products
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

CREATE POLICY "Admin can delete products"
ON public.products
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

-- =====================================
-- CATATAN PENGEMBANGAN
-- =====================================

-- Buat akun admin melalui Supabase Authentication.
-- Masukkan profil admin melalui proses yang aman.
-- Jangan memberikan izin mengubah role kepada pelanggan.
--
-- Untuk transaksi produksi:
-- Buat fungsi PostgreSQL/RPC yang melakukan:
-- 1. Validasi stok.
-- 2. Membuat transaksi.
-- 3. Menyimpan detail barang.
-- 4. Mengurangi stok.
-- 5. Mengubah status menjadi PAID setelah
--    pembayaran benar-benar diverifikasi.
--
-- Seluruh proses tersebut harus atomik.
-- Jangan mengurangi stok hanya dari JavaScript browser.
