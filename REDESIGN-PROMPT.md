# Prompt Redesign — Untung Beneran

Salin seluruh isi di bawah garis ini ke Kiro.

---

## Peran & tujuan

Kamu adalah design director dan frontend engineer senior. Redesign total tampilan aplikasi **Untung Beneran** (lomba Techcomfest 2027) supaya terasa seperti produk premium yang khas, bukan template admin SaaS. Ganti dunia visualnya (warna, permukaan, tipografi, komposisi, grafik, gerak), **tapi jangan ubah fungsi, data, rumus, alur, dan copy faktual**.

## Produk

- Aplikasi keuangan untuk UMKM kuliner Indonesia (warung, katering rumahan, penjual online).
- Janji utama: **"untung beneran"** — menunjukkan untung bersih asli setelah HPP, komisi platform (GoFood, GrabFood, ShopeeFood, Shopee), kemasan, dan promo.
- Janji kedua: **Gaji Aman** — berapa gaji yang masih boleh diambil pemilik bulan ini tanpa mengganggu modal usaha (untung × % gaji − yang sudah diambil; ada dana cadangan dan sisa untuk usaha).
- Pengguna: pemilik usaha kecil, sering pakai HP Android murah, mencatat penjualan di sela melayani pelanggan. Bahasa Indonesia santai, pakai "kamu".
- Juri lomba melihat 2 menit: angka untung dan Gaji Aman harus langsung terbaca.

## Stack (jangan diganti)

React 18 + Vite + Tailwind + Supabase + Recharts + lucide-react. Font sekarang Manrope (self-hosted di `public/fonts/`). Token warna di `tailwind.config.js`, gaya dasar di `src/styles/index.css` (`ub-card`, `ub-btn`, `ub-btn-secondary`, dll).

## Yang wajib dipertahankan

- Semua panggilan Supabase, RPC `wallet_summary`, rumus, dan util di `src/utils/` (currency, date + tesnya). `npx vitest run` harus tetap lulus (25 tes).
- Route & query: `/masuk?demo=1` (login demo), `/penjualan?baru=1` (buka form penjualan), router state `{ saved: { net, count } }` yang memunculkan chip "+Rp X dari penjualan barusan" + flash di dashboard.
- Alur catat penjualan: chip produk/kanal 44px yang mengingat pilihan terakhir (`localStorage ub:last-sale:<businessId>`), stepper jumlah, preview untung sebelum simpan, tombol "Simpan & catat lagi".
- State jujur: error muat tidak boleh tampil sebagai Rp0; empty state per tahap (belum ada produk / kanal / penjualan).
- Angka rupiah selalu `tabular-nums`, format `Rp 1.234.567`.
- Hook `src/hooks/useDialog.js` sudah ada (fokus masuk, focus trap, Esc, kunci scroll, kembalikan fokus) + `closeOnBackdrop`. **Pakai di semua modal.**

## Ruang lingkup redesign (semua halaman)

1. **Design system baru**: palet (bukan navy-sidebar + kartu putih generik), skala tipografi, radius, bayangan/permukaan, ikon, gerak. Tulis hasilnya di `DESIGN.md` (token, komponen, aturan pakai).
2. **AppLayout** (`src/components/layout/AppLayout.jsx`): sidebar desktop + drawer HP. Nama menu: "Dashboard" → "Ringkasan", "Catat Penjualan" → "Penjualan", "Produk & HPP" → "Produk & Modal". Hamburger wajib `aria-label` + `aria-expanded`, drawer tutup dengan Esc, tombol tutup di dalam drawer. Tambah skip link dan `document.title` per halaman. Nama usaha cukup tampil di satu tempat.
3. **Dashboard** (`DashboardPage.jsx`, `components/dashboard/ProfitPanel.jsx`, `ChannelBreakdown.jsx`):
   - Untung bersih = angka utama. Gaji Aman = angka kedua yang sama jelasnya ("Gaji yang masih boleh kamu ambil"), dengan framing saat jatah hampir/sudah habis.
   - Bar pembagian untung: setiap segmen punya legenda + rupiah, segmen kecil tetap terlihat.
   - Pill status kesehatan keluar dari `<h1>`; aturan (mis. margin ≥ 20% = Sehat) tampil inline, bukan hanya tooltip.
   - Tambah pemilih bulan + perbandingan "vs bulan lalu". Kalau bulan berjalan masih kosong (tanggal 1), tampilkan ringkasan bulan lalu di atas langkah awal.
   - Kartu kanal: tampilkan omzet & untung total per kanal di baris (bukan hanya hover/aria). Satu metrik urutan yang konsisten dengan kalimat insight. Warna biaya tidak boleh bentrok dengan warna pembagian untung.
   - Ganti grafik "Tren Omzet & Untung" (omzet mendominasi, untung rata di bawah) dengan grafik **untung harian** (bar, hari tanpa penjualan = 0), omzet hanya latar tipis/tooltip. Warna dari token, bukan hex hard-code.
   - Daftar transaksi terbaru yang lebih rapi.
4. **Form penjualan** (`SalesPage.jsx` → idealnya jadi komponen bersama yang bisa dibuka sebagai modal langsung di atas dashboard, tanpa pindah halaman):
   - `role="dialog"`, `aria-modal`, `aria-labelledby`, tombol tutup `aria-label="Tutup"`, pakai `useDialog`.
   - Footer tombol sticky di dalam sheet HP (Simpan tidak boleh di bawah lipatan pada 390×844).
   - Input harga terformat ribuan saat mengetik. Tanggal `max={today()}`.
   - Error validasi inline di field, pesan backend diterjemahkan ke bahasa biasa.
5. **Halaman Penjualan** (riwayat): tanggal pakai `formatShortDate`, filter dengan label `htmlFor`, tombol "Catat" → "Catat Penjualan".
6. **Produk, Kanal, Dompet, Pengaturan**: ikut design system baru; semua modal (`ProductModal`, `ChannelModal`, `WithdrawForm`) pakai pola dialog yang sama.
7. **Landing, Masuk, Daftar, Onboarding**: landing = mode persuasi (boleh paling ekspresif, tunjukkan tesis "omzet ≠ untung"); auth & onboarding ikut dunia visual baru.
8. **Toast** (`components/common/Toast.jsx`): `role="status"`/`aria-live="polite"`, tombol tutup berlabel, toast error tidak hilang otomatis, posisinya tidak menutupi tombol sheet.
9. **Skeleton** menggantikan spinner layar penuh; cache data referensi (produk, kanal) supaya mencatat penjualan tidak memuat ulang semuanya.

## Larangan

- Tidak ada gradien ungu-biru, glassmorphism, kartu bersarang, ikon dalam kotak warna di setiap kartu, emoji dekoratif, atau warna status dipakai untuk hal lain.
- Jangan pakai Inter/Roboto/font default sistem sebagai identitas.
- Hijau = untung, merah = rugi, kuning = peringatan; selalu disertai teks/ikon, bukan warna saja.
- Kontras teks minimal 4.5:1, target sentuh minimal 44px, hormati `prefers-reduced-motion`.
- Jangan tambah klaim, fitur palsu, atau angka contoh yang tidak berasal dari data.

## Kriteria selesai

- Dicek di 390, 768, 1024, 1280, 1440 px: tidak ada scroll horizontal, tidak ada angka terpotong (termasuk untung ratusan juta, mis. Rp 123.456.789).
- Semua state dicek: kosong, error, loading, untung, rugi, Gaji Aman habis, baru saja simpan.
- Keyboard: semua modal bisa dibuka, ditelusuri dengan Tab, ditutup dengan Esc, fokus kembali ke pemicu.
- `npx vitest run` lulus, `npx vite build` sukses, konsol tanpa error.
- `DESIGN.md` berisi token & aturan komponen yang benar-benar dipakai.
- Jangan tulis data asli saat testing (jangan simpan penjualan/tarik gaji di akun demo); pakai stub.

## Urutan kerja yang disarankan

1. Usulkan 2–3 arah visual berbeda (moodboard singkat: palet, tipografi, contoh panel untung). Tunggu saya memilih.
2. Bangun token + komponen dasar, tulis `DESIGN.md`.
3. Redesign Dashboard + form penjualan dulu (paling penting untuk juri), tunjukkan screenshot desktop & HP.
4. Lanjut AppLayout, halaman lain, landing/auth.
5. Polish akhir + cek kriteria selesai.
