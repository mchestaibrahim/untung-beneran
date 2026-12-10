# Daftar periksa rilis

Centang tiap baris sebelum aplikasi dipakai orang sungguhan. Urutannya sengaja: database dulu, lalu hosting, lalu verifikasi.

## 1. Database (Supabase)

- [ ] Migrasi dijalankan berurutan di SQL Editor (atau `supabase db push`):
  - [ ] `0001_init.sql`: tabel inti
  - [ ] `0002_rls.sql`: RLS + `owns_business`
  - [ ] `0003_rpc.sql`: `wallet_summary`, `withdraw_salary`
  - [ ] `0004_revoke_anon.sql`: fungsi tertutup untuk pengunjung yang belum login
  - [ ] `0005_rls_same_business.sql`: rujukan produk/kanal harus milik usaha yang sama
  - [ ] `0006_sales_batch.sql`: `create_sales_batch` (Rekap harian atomik)
- [ ] `supabase/tests/rls_check.sql` dijalankan dan berakhir dengan `SEMUA LULUS` (tidak ada `GAGAL`). Skrip ini memakai `ROLLBACK`, jadi aman dijalankan di proyek produksi.
- [ ] Table Editor: semua tabel di skema `public` berlabel **RLS enabled**.
- [ ] `seed.sql` **hanya** dijalankan kalau memang ingin akun demo. Seed menghapus lalu membuat ulang data usaha demo.
- [ ] Backup: Database -> Backups aktif. PITR (Point-in-Time Recovery) aktif kalau paketnya tersedia (paket gratis hanya backup harian tanpa PITR, jadi catat risikonya).

## 2. Autentikasi

- [ ] Authentication -> Providers -> Email: **Confirm email** diatur sesuai keputusan (aktif = pengguna wajib klik tautan sebelum bisa masuk).
- [ ] Authentication -> URL Configuration: **Site URL** = domain produksi (`https://...`), dan **Redirect URLs** berisi domain itu. Tanpa ini, tautan konfirmasi/reset sandi mengarah ke `localhost`.
- [ ] Templat email konfirmasi dan reset sandi berbahasa Indonesia (Authentication -> Email Templates).
- [ ] SMTP sendiri dipasang kalau pengguna akan banyak. SMTP bawaan Supabase dibatasi beberapa email per jam.
- [ ] Akun demo: sandinya **bukan** `demo12345` bawaan. Kredensial demo ikut terbundel ke klien (siapa pun bisa membacanya), jadi anggap akun ini publik. RLS membatasinya ke usaha demo saja.

## 3. Hosting (Vercel)

- [ ] Environment Variables di hosting **hanya** berisi:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY` (anon/publishable key, **bukan** `service_role`)
  - `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` (opsional, kalau tombol demo dipakai)
- [ ] Cek ulang: tidak ada `service_role` atau kunci rahasia lain di env hosting, di `.env` yang ter-commit, atau di hasil build (`grep -r service_role dist/` kosong).
- [ ] `vercel.json` rewrite SPA aktif: membuka `/penjualan` langsung (refresh) tidak 404.
- [ ] Domain terpasang, HTTPS aktif (gembok di browser), `http://` dialihkan ke `https://`.

## 4. Verifikasi setelah deploy

- [ ] Daftar akun baru -> email konfirmasi datang -> onboarding -> tambah 1 produk + 1 kanal -> catat 1 penjualan -> angka Ringkasan berubah.
- [ ] Rekap harian 2 baris tersimpan. Matikan jaringan lalu simpan: muncul pesan, **tidak ada** baris yang masuk.
- [ ] Ambil gaji melebihi Gaji Aman ditolak.
- [ ] Konsol browser tanpa error merah di `/`, `/dashboard`, `/penjualan`.
- [ ] Lighthouse mobile (`/` dan `/dashboard`): Performance, Accessibility, Best Practices ≥ 90.

## 5. Rollback

Kalau rilis bermasalah:

1. **Frontend:** Vercel -> Deployments -> pilih deploy terakhir yang sehat -> **Promote to Production**. Selesai dalam hitungan detik, tanpa menyentuh data.
2. **Fungsi database baru** (`create_sales_batch`): aman ditinggal, karena frontend lama tidak memanggilnya. Kalau harus dicabut:
   ```sql
   drop function if exists public.create_sales_batch(uuid, jsonb);
   ```
   Rekap harian di frontend baru akan gagal dengan pesan error (tidak ada baris setengah tersimpan), jadi lakukan bersamaan dengan rollback frontend.
3. **Data rusak:** Database -> Backups -> pulihkan ke titik sebelum rilis (PITR) atau backup harian terakhir. Pemulihan menimpa seluruh database: catat transaksi yang masuk setelah titik itu.
4. Catat apa yang terjadi dan kapan, supaya perbaikannya bisa diuji sebelum rilis ulang.
