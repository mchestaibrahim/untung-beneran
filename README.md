# Untung Beneran

> **Omzet besar belum tentu untung besar.**

Aplikasi web keuangan untuk UMKM kuliner. Aplikasi ini menghitung **untung bersih per kanal penjualan** (offline, GoFood, GrabFood, ShopeeFood, Shopee) setelah dipotong komisi platform, ongkos kemasan, dan promo yang ditanggung penjual. Dari situ aplikasi menghitung **gaji yang aman diambil** pemilik tanpa menggerus modal usaha.

Dibuat untuk **Web Application Competition Techcomfest 2027**, sub-tema **Ekonomi UMKM**.

## Fitur

| Fitur | Isi |
|---|---|
| Produk & HPP | CRUD produk dan bahan. Modal per porsi (HPP) dihitung otomatis dari bahan. |
| Kanal penjualan | Komisi, ongkos kemasan, promo, dan harga jual per kanal bisa diatur. Ada tabel untung, margin, dan harga minimum per kanal. |
| Catat penjualan | Input kurang dari 15 detik. Harga otomatis mengikuti kanal. Riwayat bisa difilter dan dicari. |
| Dompet usaha | Untung bersih dibagi otomatis: dana cadangan, gaji pemilik, sisa untuk usaha. Gaji aman berkurang setiap kali gaji diambil. |
| Dashboard | Ringkasan omzet dan untung, grafik untung per kanal, tren mingguan, indikator kesehatan usaha. |
| Akun demo | Juri bisa langsung mencoba tanpa daftar. |

## Teknologi

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security, RPC)
- **Test:** Vitest (unit test fungsi perhitungan)
- **Hosting:** Vercel

## Arsitektur

```
Browser (React SPA)
  ├─ pages/        tampilan per halaman
  ├─ services/     semua akses database lewat sini (supabase-js)
  ├─ utils/        rumus bisnis murni + validasi + format Rupiah (di-unit-test)
  └─ contexts/     sesi login + data usaha
        │  HTTPS + anon key + JWT user
        ▼
Supabase
  ├─ Auth          email/password
  ├─ PostgreSQL    7 tabel, nilai uang disimpan sebagai integer Rupiah
  ├─ RLS           tiap user hanya bisa membaca/mengubah data usahanya sendiri (auth.uid())
  └─ RPC           wallet_summary, withdraw_salary (dihitung di server, atomik)
```

Keputusan desain penting:

- **Snapshot transaksi.** Setiap penjualan menyimpan harga, HPP, komisi, kemasan, dan promo *saat transaksi terjadi*. Mengubah harga atau komisi nanti tidak merusak riwayat dan laporan lama.
- **Uang sebagai integer Rupiah** (`bigint`), persentase sebagai desimal (`0.20` = 20%). Tujuannya menghindari galat floating-point.
- **Operasi sensitif di server.** Gaji aman dan penarikan gaji dihitung lewat fungsi PostgreSQL. Batas "tidak boleh tarik melebihi gaji aman" dicek di database, bukan cuma di tampilan, jadi tidak bisa diakali lewat request API langsung.
- **Gaji dari untung bersih, bukan omzet.** Kalau untung periode itu nol atau negatif, gaji aman = Rp0.

### Rumus

```
HPP             = Σ (harga bahan × jumlah pakai per porsi)
Untung bersih   = Harga jual − HPP − (Komisi × Harga jual) − Kemasan − Promo seller
Margin          = Untung bersih ÷ Harga jual
Harga minimum   = (HPP + Kemasan + Promo) ÷ (1 − Komisi − Target margin)
Dana cadangan   = Untung bersih bulan ini × % cadangan
Jatah gaji      = Untung bersih bulan ini × % gaji
Gaji aman       = Jatah gaji − total gaji yang sudah diambil bulan ini   (minimal 0)
```

## Setup lokal

Butuh **Node.js 18+** dan akun **Supabase** (gratis).

1. **Install dependensi**
   ```bash
   npm install
   ```
2. **Buat project Supabase** di https://supabase.com/dashboard.
3. **Jalankan migrasi.** Buka *SQL Editor*, lalu jalankan isi file ini **berurutan**:
   1. `supabase/migrations/0001_init.sql`
   2. `supabase/migrations/0002_rls.sql`
   3. `supabase/migrations/0003_rpc.sql`
   4. `supabase/migrations/0004_revoke_anon.sql`
   5. `supabase/migrations/0005_rls_same_business.sql`
4. **Isi data demo.** Jalankan `supabase/seed.sql` di SQL Editor. Skrip ini membuat akun `demo@untungbeneran.id` beserta datanya.
5. **Isi environment.**
   ```bash
   cp .env.example .env
   ```
   Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari *Project Settings → API*. Pakai **anon key saja**, jangan service_role.
6. **Atur Auth.** Di *Authentication → Sign In / Providers → Email*: matikan **Confirm email** supaya user baru bisa langsung masuk setelah daftar. Kalau tetap dinyalakan, isi *Site URL* dengan alamat aplikasi supaya link konfirmasi di email mengarah ke tempat yang benar.
7. **Jalankan**
   ```bash
   npm run dev      # http://localhost:5173
   npm test         # unit test rumus
   ```

## Reset data demo

Jalankan ulang `supabase/seed.sql`. Data usaha demo dihapus lalu dibuat ulang dengan transaksi sejak tanggal 1 bulan lalu sampai hari ini. Data user lain tidak tersentuh. Lakukan ini sebelum pengumpulan karya dan sebelum final, karena akun demo bisa diubah siapa saja yang mencobanya.

## Deploy ke Vercel

1. Push repo ini ke GitHub (`.env` sudah di-`.gitignore`, jadi tidak ikut terunggah).
2. Di https://vercel.com: *Add New → Project*, lalu import repo-nya. Framework otomatis terdeteksi sebagai **Vite**.
3. Di *Environment Variables*, isi keempat variabel dari `.env.example`.
4. Klik **Deploy**. `vercel.json` sudah mengarahkan semua rute ke `index.html`, jadi refresh di halaman seperti `/dashboard` tidak 404.
5. Masukkan URL Vercel ke Supabase *Authentication → URL Configuration → Site URL*.

## Struktur folder

```
src/
  components/   common/ (Spinner, Toast, StatCard), layout/ (AppLayout)
  contexts/     AuthContext
  pages/        Landing, Login, Register, Onboarding, Dashboard,
                Products, Channels, Sales, Wallet, Settings
  routes/       ProtectedRoute
  services/     supabaseClient, auth, business, product, channel, sales, wallet
  utils/        calculations (+ test), date (+ test), currency, validators
supabase/
  migrations/   0001_init, 0002_rls, 0003_rpc, 0004_revoke_anon, 0005_rls_same_business
  seed.sql      data demo
```
