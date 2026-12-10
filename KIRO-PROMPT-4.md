# Prompt Kiro — putaran 4 (hasil kritik 29/40)

Salin seluruh isi di bawah garis ini ke Kiro. Kerjakan berurutan; tiap tahap tunjukkan screenshot desktop (1280) + HP (390) sebelum lanjut.

---

Baca dulu `DESIGN.md` dan laporan kritik `.impeccable/critique/2026-12-09T23-16-08Z__src-pages-dashboardpage-jsx.md`. Jangan ubah rumus untung, panggilan Supabase, RPC, util di `src/utils/`, route `/masuk?demo=1` dan `/penjualan?baru=1`. **Jangan simpan penjualan, tarik gaji, atau hapus data di akun demo saat testing**; pakai stub `window.fetch` untuk menguji simpan. Penjualan tes "Nasi Ayam Geprek × 1, GoFood, 9 Des" yang tersisa dari putaran lalu jangan dihapus kecuali saya minta.

## Tahap 1 — Bug: form penjualan reset sendiri (P1, M1)

Gejala: form penjualan yang sedang terbuka tiba-tiba diganti baru (pilihan kanal, rincian yang dibuka, isian hilang) kira-kira beberapa detik setelah dibuka, tanpa pemberitahuan.

Penyebab: setiap event auth (refresh token tiap jam, fokus tab, login di tab lain) memanggil `refreshBusiness()` di `src/contexts/AuthContext.jsx:31-39` dan membuat objek `business` baru. Efek di `SalesPage.jsx:47-50,104` bergantung pada objek `business`, jadi set `loading`, `PageSkeleton` menggantikan halaman, dan `SaleForm` ter-unmount.

Perbaikan:
- Efek pemuat data di semua halaman bergantung pada `business?.id`, bukan objek `business`.
- Di `AuthContext`, kalau id usaha tidak berubah, pertahankan objek lama (atau perbarui tanpa mengganti referensi bila isinya sama).
- Muat ulang di latar belakang tidak boleh mengganti halaman dengan skeleton ketika data sudah ada (skeleton hanya untuk muat pertama), dan tidak boleh menutup dialog yang terbuka.
- Tambah tes yang mensimulasikan event auth saat form terbuka dan memastikan form tetap ada.

## Tahap 2 — Angka yang jujur (P1)

**M2. "vs bulan lalu" tidak setara** (`DashboardPage.jsx:103-110`, `ProfitPanel.jsx:183-201`). Sekarang 1–10 Des dibandingkan dengan seluruh November, jadi awal bulan hampir selalu "Turun".
- Untuk bulan berjalan: bandingkan dengan tanggal yang sama di bulan lalu (1–10 Nov saat hari ini 10 Des). Label jelas: "vs 1–10 Nov".
- Untuk bulan yang sudah lewat: bandingkan bulan penuh vs bulan penuh, label "vs November".
- Tetap ikon + teks, bukan warna saja.

**M3. Insight kanal menyalahkan kanal yang sehat** (`ChannelBreakdown.jsx:42-60`). Kalimat sekarang menyebut Shopee (margin 26%) karena urutannya pakai total Rp.
- Urutan dan angka tebal tetap total untung Rp.
- Kalimat insight menyebut kanal dengan **margin paling tipis** (atau untung per porsi terkecil) dan menyebut metriknya, mis. "Margin paling tipis: ShopeeFood 10%, komisinya memotong 18% omzet." Kanal dengan volume kecil tapi margin sehat tidak boleh disebut sebagai masalah.

## Tahap 3 — Warna & kontras (P2)

**M4.** Token `alloc.*` dan `cost.*` sudah terpisah tapi masih mirip: `alloc.reserve #7A4B36` vs `cost.modal #5E473C` (1.18:1), `alloc.taken #F2C4A6` vs `cost.biaya #C9B3A3` (1.26:1). `alloc.salary #C2410C` juga sama dengan warna tombol utama.
- Pindahkan "Dana cadangan" dari cokelat (mis. tint ocean dalam atau slate netral).
- Segmen "Gaji sudah diambil" jadi versi bergaris/outline dari warna gaji, bukan isian krem.
- Bedakan warna gaji di bar dari warna tombol utama.
- Cek dua bar bertumpuk di dashboard: tidak ada dua segmen berbeda arti yang terlihat sewarna. Perbarui tabel warna di `DESIGN.md`.

**M14.** Chip perbandingan bulan di panel hijau (`bg-white/15` + teks putih di atas `#047857`) = 4.12:1. Naikkan ke ≥ 4.5:1 (mis. latar chip lebih gelap seperti `bg-black/20`, atau chip putih dengan teks hijau tua).

## Tahap 4 — Form & riwayat (P2)

- **M6.** Rincian struk di form: sembunyikan baris bernilai Rp 0 (mis. Toko Offline tanpa komisi/kemasan/promo), atau gabung jadi satu baris "Tanpa komisi, kemasan, promo".
- **M7.** Riwayat penjualan: angka hijau diberi label kecil "untung" seperti di dashboard.
- **M5.** Idealnya `SaleForm` jadi modal bersama yang dibuka langsung di dashboard (data produk/kanal di-cache). Kalau terlalu besar, minimal skeleton `/penjualan` berbentuk daftar, bukan grid.

## Tahap 5 — Rapikan (P3)

- **M8.** Filter tanggal di riwayat penjualan pakai tampilan tanggal Indonesia (seperti echo di form), bukan `dd/mm/yyyy` bawaan browser.
- **M9.** Popover `MonthPicker` di Dompet (`align="right"`, `MonthPicker.jsx:118-121`) menempel 2px dari tepi kiri di 390px. Jepit ke gutter halaman (16px).
- **M10.** Panel hijau di 1280 terlalu tinggi dengan ruang kosong di atas angka; susun angka, bar margin, dan chip secara seimbang.
- **M11.** Teks "Melihat bulan lalu." diganti "Melihat {nama bulan}"; bulan di luar rentang diumumkan "di luar rentang", bukan "belum tersedia"; tombol "Kembali ke" minimal 44px.
- **M12.** Header landing: kalau sudah login, tampilkan "Ke Ringkasan" sebagai ganti "Masuk / Coba Gratis".
- **M13.** Ikon dekoratif di `SalesPage.jsx:148,414,421` diberi `aria-hidden`; warna cursor grafik (`DashboardPage.jsx:405`, masih `rgba(234,88,12,…)`) pakai CSS var.

## Selesai jika

- Form penjualan tetap utuh saat event auth (tes otomatis + cek manual: buka form, pindah tab, kembali).
- Chip perbandingan menunjukkan rentang yang setara dan labelnya jelas.
- Kalimat insight kanal konsisten dengan kolom margin di sebelahnya.
- Detector impeccable tanpa temuan `low-contrast` di /, /dashboard, /penjualan, /dompet (360, 390, 1280).
- Tanpa scroll horizontal dan angka terpotong di 360, 390, 768, 1024, 1280, 1440.
- `npx vitest run` lulus, `npx vite build` sukses, konsol tanpa error.
- `DESIGN.md` diperbarui; tidak ada data demo baru yang tersimpan.
