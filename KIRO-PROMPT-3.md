# Prompt Kiro — putaran 3 (hasil kritik 27/40)

Salin seluruh isi di bawah garis ini ke Kiro. Kerjakan berurutan; tiap tahap tunjukkan screenshot desktop (1280) + HP (390) sebelum lanjut.

---

Baca dulu `DESIGN.md`, `REDESIGN-PROMPT.md`, dan laporan kritik `.impeccable/critique/2026-12-09T15-40-12Z__src-pages-dashboardpage-jsx.md`. Jangan ubah rumus, panggilan Supabase, util di `src/utils/`, route `/masuk?demo=1` dan `/penjualan?baru=1`. **Jangan simpan penjualan, tarik gaji, atau hapus data di akun demo saat testing** (putaran lalu ada penjualan "Nasi Ayam Geprek × 1, GoFood, 9 Des" yang tersimpan saat testing; hapus hanya kalau saya minta). Pakai stub `window.fetch` kalau perlu menguji simpan.

## Tahap 1 — Warna (P1)

**N1. Warna biaya kanal bentrok dengan warna pembagian untung.** Sekarang terracotta = "Komisi platform" (`ChannelBreakdown.jsx:12-17`) dan juga "Gaji masih boleh diambil" (`ProfitPanel.jsx:13-18`); ocean = "Modal bahan" dan "Sisa untuk usaha"; amber = "Kemasan + promo" dan "Dana cadangan". Dua bar ini bertumpuk di layar yang sama.
- Satu warna = satu arti di seluruh aplikasi. Usulan: biaya di kartu kanal pakai keluarga netral hangat (tint `ink`/`line` bertingkat), hanya "Untung bersih" yang berwarna (`profit`). Bar pembagian untung punya keluarga sendiri, dengan satu aksen paling kuat untuk "Gaji masih boleh diambil".
- Amber tetap khusus untuk peringatan.
- Ganti semua hex hard-code (`ProfitPanel.jsx`, `ChannelBreakdown.jsx`, `StatCard.jsx`) dengan `var(--color-*)` / token Tailwind (N13).
- Perbarui tabel warna di `DESIGN.md` (hapus kalimat yang membenarkan bentrok).

**N2. Bar gaji di Dompet artinya terbalik** (`WalletPage.jsx:101-102`): terracotta penuh = sudah diambil, padahal di dashboard terracotta = masih boleh diambil. Samakan dengan encoding dashboard (pucat = sudah diambil, solid = sisa).

**N19/N20. Kontras.** Token `muted` `#8A6A57` di atas `#FBF3EC` = 4.47:1 (gagal tipis). Gelapkan sampai ≥ 4.6:1 di atas canvas dan putih. Teks `text-white/85` di panel hijau (`ProfitPanel` hero, judul + kalimat margin) = 4.4:1 → pakai putih penuh atau ≥ `white/90` dan cek ≥ 4.5:1.

## Tahap 2 — Form penjualan (P1)

**N3. Preview untung ada di bawah lipatan** (`SalesPage.jsx:263-269`), dan hanya menampilkan omzet + untung.
- Taruh baris untung ringkas di footer sticky tepat di atas tombol Simpan, mis. "Untung Rp 4.500 · 22,5%".
- Tambahkan rincian bisa dibuka (gaya struk seperti kartu contoh di landing): harga jual, −modal bahan (HPP), −komisi kanal, −kemasan, −promo, = untung beneran. Warna mengikuti aturan Tahap 1.
- Simpan tetap terlihat tanpa scroll di 390×844.

**N8.** Hapus penjualan masih pakai `confirm()` bawaan (`SalesPage.jsx:81`). Ganti dengan dialog `useDialog` berbahasa Indonesia, atau hapus langsung + toast "Urungkan" beberapa detik.

## Tahap 3 — Periode di dashboard (P1)

**N4.** `currentPeriod()` terkunci (`DashboardPage.jsx:49,93,107`).
- Pemilih bulan di baris judul (Dompet sudah punya input bulan di `WalletPage.jsx:63`, samakan gayanya). Label bulan dalam bahasa Indonesia, bukan locale browser (N17, juga untuk input tanggal form).
- Chip perbandingan "vs bulan lalu" untuk untung bersih (naik/turun, Rp dan %; ikon + teks, bukan warna saja).
- Kalau bulan berjalan masih kosong (tanggal 1), tampilkan ringkasan bulan lalu di atas langkah awal.
- Tombol "Catat Penjualan" hanya aktif untuk bulan berjalan.

**N7. Grafik Untung Harian.** Batasi sumbu X sampai hari ini (atau 14/30 hari terakhir), jangan tampilkan hari mendatang. Omzet keluar dari bar (cukup di tooltip) supaya skala Y mengikuti untung. aria-label grafik berisi ringkasan (total, hari terbaik, hari rugi).

## Tahap 4 — Konsistensi & penjelasan (P2)

- **N10.** Satu nama untuk satu konsep: pakai "Gaji Aman" + subjudul "masih boleh kamu ambil bulan ini" di dashboard dan Dompet. "Jatah gaji" hanya untuk jatah total (% dari untung).
- **N11.** Kondisi gaji hampir habis (< 10% jatah) dan habis jadi state nyata: kotak berwarna lembut dengan penjelasan + langkah berikutnya ("Catat penjualan untuk menambah jatah"), juga di Dompet. Perbaiki ternary CTA di `ProfitPanel.jsx` yang kedua cabangnya memakai kelas sama.
- **N9.** Disclosure "Cara hitung" di bawah bar pembagian: rumus cadangan / gaji / sisa dalam bahasa biasa + arti HPP, tautan ke Pengaturan untuk ubah %.
- **N6.** Kartu kanal: satu metrik untuk urutan, kalimat insight, dan angka tebal di header baris (saran: total untung Rp).
- **N5.** Idealnya form penjualan jadi komponen bersama yang dibuka sebagai modal langsung di dashboard (data produk/kanal di-cache), supaya tidak pindah halaman dan angka tidak menghitung ulang. Kalau terlalu besar, minimal jangan putar ulang animasi hitung-naik setelah kembali.

## Tahap 5 — Rapikan (P3)

- **N12.** Toast error pakai region terpisah `role="alert"`.
- **N15.** Nama usaha di header halaman disembunyikan di `lg` ke atas (sudah ada di sidebar).
- **N16.** Angka hero jangan `whitespace-nowrap` kaku: pakai `clamp()` supaya "−Rp 123.456.789" muat di 360px.
- **N18.** Ikon dekoratif di Dompet `aria-hidden`, angka gaji `tabular-nums`.
- **N14.** Shortcut keyboard "N" untuk Catat Penjualan (abaikan saat fokus di input), tampilkan di tooltip tombol.

## Selesai jika

- Satu warna = satu arti di dashboard, form, Dompet (cek visual dua bar bertumpuk).
- Detector impeccable tanpa temuan `low-contrast` di /, /dashboard, /penjualan, /dompet (1280 dan 390).
- Dicek di 360, 390, 768, 1024, 1280, 1440: tanpa scroll horizontal, tanpa angka terpotong.
- `npx vitest run` lulus, `npx vite build` sukses, konsol tanpa error.
- `DESIGN.md` diperbarui sesuai warna & komponen yang benar-benar dipakai.
- Tidak ada data demo baru yang tersimpan.
