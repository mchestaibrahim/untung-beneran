# Prompt Kiro — putaran 5 (hasil kritik 31/40)

Salin seluruh isi di bawah garis ini ke Kiro. Kerjakan berurutan; tiap tahap tunjukkan screenshot desktop (1280) + HP (390) sebelum lanjut.

---

Baca dulu `DESIGN.md` dan laporan kritik `.impeccable/critique/2026-12-10T01-23-38Z__src-pages-dashboardpage-jsx.md`. Jangan ubah rumus untung, panggilan Supabase, RPC, util di `src/utils/` (kecuali menambah helper baru + tesnya), route `/masuk?demo=1` dan `/penjualan?baru=1`. **Jangan simpan penjualan, tarik gaji, atau hapus data di akun demo saat testing**; pakai stub `window.fetch`. Perubahan putaran 4 belum di-commit — commit dulu sebagai titik aman sebelum mulai (pesan: `feat: putaran 4 - form tahan event auth, perbandingan setara, warna, kontras`).

## Tahap 1 — Bug tanggal pembanding (P1, K1)

`DashboardPage.jsx:111-117` memakai `new Date(py, pm - 1, todayDay)`. JavaScript tidak membatasi ke akhir bulan, tapi meluber ke bulan berikutnya: `new Date(2026, 10, 31)` = 1 Des. Akibatnya pada 31 Des labelnya "vs 1–1 November" padahal membandingkan seluruh November; pada 29–31 Maret jadi "1–1/2/3 Februari". Komentar di kode keliru mengklaim sudah dibatasi.
- Pindahkan ke helper murni di `src/utils/date.js`, mis. `sameDayPrevMonthCutoff(todayISO, prevMonth)` yang memakai `Math.min(hari, new Date(py, pm, 0).getDate())`.
- Tes unit: 10 Des → 10 Nov; 31 Des → 30 Nov; 29/30/31 Mar → 28 Feb (2026) dan 29 Feb (tahun kabisat 2028); 31 Jan → 31 Des tahun sebelumnya.
- Perbaiki komentarnya.

## Tahap 2 — Jangan buang isian (P2, K2)

Esc, klik latar, tombol X, dan Batal langsung menutup form penjualan walau sudah diisi (`SalesPage.jsx:276-286,385`).
- Kalau form "kotor" (produk/kanal/jumlah/harga/catatan berubah dari nilai awal): klik latar diabaikan; Esc/X/Batal membuka konfirmasi kecil "Buang isian penjualan ini?" (pakai `ConfirmDialog` yang sudah ada, tombol "Buang" dan "Lanjut isi").
- Opsional: simpan draf ke `sessionStorage` per usaha dan pulihkan saat form dibuka lagi.
- Terapkan pola yang sama ke `ProductModal`, `ChannelModal`, `WithdrawForm`.
- Tes: form kotor + Esc → muncul konfirmasi; form bersih + Esc → langsung tertutup.

## Tahap 3 — Panel hijau & data demo (P2, K3)

- Di 1280 panel hijau punya celah kosong ±370px antara angka dan bar margin (`ProfitPanel.jsx:73`, `xl:justify-between`). Jangan regangkan panel setinggi kolom kanan dengan ruang kosong; isi dengan informasi berguna, mis. sparkline untung 10 hari terakhir atau "Kanal penyumbang terbesar: Toko Offline Rp 1.303.000", atau susun ulang supaya tingginya mengikuti isi.
- Data demo baru mulai 19 Nov, jadi chip perbandingan selalu "Belum ada penjualan di 1–10 November". Tambahkan penjualan contoh 1–18 Nov di `supabase/seed.sql` (hanya file seed; jangan jalankan ke database, saya yang menjalankan). Sebagai cadangan saat pembanding kosong, tampilkan "Untung rata-rata per hari: Rp X (November: Rp Y)" bila bulan lalu punya data.

## Tahap 4 — Warna gaji & aksi (P2, K4, K7)

- `alloc.salary` sekarang `#EA580C` = `brand.DEFAULT` (dipakai juga untuk ring fokus) dan mirip tombol utama `#C2410C`. Beri gaji warna sendiri yang tidak dipakai di tempat lain (bukan brand, bukan warning kuning, bukan profit hijau, bukan loss merah), lalu perbarui segmen bergaris "Gaji sudah diambil", swatch legenda, bar di Dompet, dan tabel warna `DESIGN.md`.
- Ikon hapus di riwayat penjualan (`SalesPage.jsx:181`) jangan merah default (merah = rugi): warna `muted`, merah hanya saat hover/fokus.
- Perbaiki komentar warna yang basi: `ProfitPanel.jsx:13,16`, `tailwind.config.js:41`, `index.css:51`, `WalletPage.jsx:95` (masih menyebut "bata", "laut dalam", "pucat = sudah diambil").

## Tahap 5 — Catat penjualan tanpa pindah halaman (P2, K6)

Jadikan `SaleForm` komponen bersama (`src/components/sales/SaleForm.jsx`) yang dibuka sebagai modal langsung di dashboard (tombol "Catat Penjualan", sticky HP, shortcut N). Produk & kanal di-cache di context/hook supaya tidak dimuat ulang. Setelah simpan: data dashboard dimuat ulang di latar belakang tanpa skeleton, chip "+Rp X dari penjualan barusan" + flash tetap muncul. `/penjualan?baru=1` tetap berfungsi untuk tautan lama.

## Tahap 6 — Rapikan (P3)

- **K5** Animasi reveal di dashboard: elemen di layar pertama tampil langsung; sisanya mulai dari opacity ±0.6 atau threshold lebih kecil, supaya tidak ada kanvas kosong 1–2 detik saat scroll cepat di HP.
- **K8** Filter tanggal riwayat: preset cepat "Hari ini / 7 hari / Bulan ini" + tampilan tanggal Indonesia, bukan `dd/mm/yyyy`.
- **K10** Saat rincian struk terbuka, jangan tampilkan "Untung beneran Rp X" dua kali (footer + rincian).
- **K11** Landing saat sudah login: CTA hero ("Mulai Sekarang", "Coba Akun Demo") diganti satu tombol "Ke Ringkasan" atau disembunyikan.
- **K12** Label "untung/rugi" di riwayat `text-[0.65rem]` (10.4px) → minimal 12px, atau kata "untung" ditulis sebaris sebelum angka.
- **K13** Kotak peringatan Gaji Aman bersarang di dalam kartu (ring + tint di dalam kartu): ubah jadi baris peringatan tanpa kotak kedua (ikon + teks + tautan), atau garis kiri saja.
- **K14** Hierarki tipe di dashboard HP datar (body 14, h3 14, h2 16): naikkan h2 kartu ke ±18px dan beri jarak skala ≥ 1.25.

## Selesai jika

- Tes tanggal pembanding lulus untuk semua kasus di Tahap 1.
- Form berisi tidak bisa hilang tanpa konfirmasi (keempat modal).
- Mencatat penjualan dari dashboard tidak pindah halaman; dashboard tidak menampilkan skeleton setelah simpan.
- Warna gaji tidak dipakai di elemen lain mana pun (cek `DESIGN.md`).
- Detector impeccable: tanpa `low-contrast`, `undersized-ui-text`, `nested-cards`, `flat-type-hierarchy` di /, /dashboard, /penjualan, /dompet (360, 390, 1280).
- Tanpa scroll horizontal dan angka terpotong di 360, 390, 768, 1024, 1280, 1440.
- `npx vitest run` lulus, `npx vite build` sukses, konsol tanpa error.
- Tidak ada data demo baru yang tersimpan ke database.
