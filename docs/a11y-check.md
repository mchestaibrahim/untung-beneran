# Cek aksesibilitas — Untung Beneran

Status per 10 Des 2026 (Fase 3). Dokumen ini memisahkan tiga hal dengan jujur:
**(A)** yang dibuktikan tes otomatis, **(B)** yang dicek dengan membaca kode (belum dilihat di
browser), dan **(C)** yang belum diuji sama sekali dan harus dijalankan manusia.

## A. Dibuktikan tes otomatis (`npx vitest run`)

| Aturan | Tes |
|---|---|
| Setiap tombol/tautan punya kelas yang menjamin tinggi ≥ 44px (`.ub-btn` dan `.ub-input` punya `min-h-[44px]`) | `design-lint.test.js` |
| Setiap ikon lucide `aria-hidden` (ikon dekoratif; label ada di teks/aria-label) | `design-lint.test.js` |
| Tidak ada warna hex di JSX / kelas `slate-*` | `design-lint.test.js` |
| Tidak ada `<input type="date">` bawaan (tampilannya ikut bahasa browser) | `design-lint.test.js` |
| Pemilih tanggal: nama tombol = label + tanggal lengkap; panah pindah hari/bulan; Esc menutup kalender saja | `DatePicker.test.jsx` |
| Shortcut tidak merebut panah di grup radio/kisi, tidak jalan saat mengetik atau dengan Ctrl | `useShortcut.test.jsx` |
| Form kotor: Esc/klik latar tidak membuang isian tanpa konfirmasi | `SalesPage.auth.test.jsx` |
| Tur bisa dilewati dengan Esc; langkah tanpa target dilewati | `DashboardTour.test.jsx` |
| Error jaringan: isian tetap, pesan di `role="alert"`, ada "Coba lagi" | `SaleForm.retry.test.jsx` |

## B. Dicek dari kode (perlu dikonfirmasi di browser)

- **Kontras** (dihitung manual dari token, belum dengan alat): teks `muted #7E604E` 5,2:1 di canvas,
  5,7:1 di putih; teks putih di panel hijau 6,1:1, merah 5,3:1; chip di panel hijau (`bg-black/25`) ±6,9:1.
  Elemen grafis: ungu Gaji Aman ≥ 3:1 di putih dan cokelat tinta; cincin tur oranye `#EA580C` ±3,6:1 di putih.
- **Grafik Untung Harian**: ringkasan teks (`role="img"` + `aria-label`: total, hari terbaik, jumlah hari rugi)
  dan tombol **"Lihat sebagai tabel"** (tabel bertajuk, kepala kolom `scope`, wadah gulir bisa difokus).
- **Bar pembagian untung**: `role="img"` dengan rincian rupiah tiap segmen; legenda + angka menempel di bawah bar.
- **Lebar 320px / zoom 200%**: kisi 3 kolom di kartu Produk & Kanal turun ke 2 kolom
  (`repeat(auto-fit, minmax(5.75rem,1fr))`); angka besar mengikuti lebar kartu (`cqi`); popover
  bulan/tanggal dijepit 16px dari tepi layar. Tabel "untung per kanal" sengaja boleh digeser mendatar
  **di dalam kotaknya** (pengecualian tabel data WCAG 1.4.10), dan kotaknya bisa difokus keyboard.
- **Dialog**: fokus terkunci, Esc menutup dialog paling atas saja, fokus kembali ke pemicu, tombol back
  HP menutup dialog (`useDialog`).
- **Hapus**: setelah menekan hapus, fokus pindah ke tombol **Urungkan** di toast (tombol hapusnya ikut hilang).
- **Gerak**: semua animasi punya versi `prefers-reduced-motion`.

## C. Belum diuji — perlu dijalankan manusia

Isi kolom **Hasil** (✅ / ❌ + catatan). Pakai akun demo, tapi **jangan** biarkan hapus lewat 6 detik
dan jangan tekan Simpan kecuali memakai data uji yang memang boleh tersimpan.

### C1. Keyboard saja (Chrome/Edge desktop, tanpa mouse)

| # | Langkah | Yang diharapkan | Hasil |
|---|---|---|---|
| 1 | Tab dari awal halaman Ringkasan | Muncul "Lewati ke konten"; urutan fokus masuk akal; cincin fokus selalu terlihat | |
| 2 | Tekan `N`, isi form penjualan hanya dengan keyboard (panah di chip produk/kanal, tanggal lewat kalender) | Semua bisa dipilih; Esc di kalender tidak menutup form | |
| 3 | Tekan Esc di form yang sudah diisi | Muncul "Buang isian…?", fokus di "Lanjut isi" | |
| 4 | `←` / `→` di Ringkasan, lalu `?` | Bulan berganti; daftar shortcut terbuka, Esc menutup | |
| 5 | Di Penjualan, hapus satu transaksi lalu tekan Enter | Fokus sudah di "Urungkan", transaksi kembali | |
| 6 | Grafik → "Lihat sebagai tabel", lalu gulir tabel pakai panah | Tabel bisa difokus dan digulir | |

### C2. Pembaca layar

NVDA (Windows, gratis) + Chrome/Edge, dan TalkBack (Android) + Chrome.

| # | Langkah | Yang diharapkan | Hasil NVDA | Hasil TalkBack |
|---|---|---|---|---|
| 1 | Buka Ringkasan, baca dari atas | Judul halaman, "Untung bersih … Rp …", Gaji Aman terbaca lengkap, bukan angka beranimasi setengah jalan | | |
| 2 | Fokus ke tombol Tanggal di form | "Tanggal penjualan, Kamis, 10 Desember 2026, tombol" | | |
| 3 | Simpan penjualan (data uji) | Toast sukses dibacakan sopan (`status`); error dibacakan langsung (`alert`) | | |
| 4 | Grafik Untung Harian | Ringkasan dibacakan; tabel alternatif bisa dinavigasi per sel | | |
| 5 | Chip kanal di form | "GoFood, untung Rp … per porsi, tombol radio, 1 dari 3" | | |
| 6 | Tur Ringkasan | Judul langkah dibacakan, tombol Lewati/Lanjut bisa dicapai | | |

### C3. Zoom & lebar layar

| # | Langkah | Yang diharapkan | Hasil |
|---|---|---|---|
| 1 | Zoom browser 200% di 1280px, buka semua halaman | Tidak ada geser mendatar halaman; tidak ada teks/angka terpotong | |
| 2 | DevTools lebar 320px: Ringkasan, Penjualan, Produk, Kanal, Dompet, Pengaturan, Bantuan | Sama seperti di atas; tabel kanal boleh digeser di dalam kotaknya | |
| 3 | Pengaturan sistem "Kurangi gerakan" aktif | Tidak ada animasi naik/turun; konten langsung tampil | |

### C4. Alat otomatis di halaman hidup

- Lighthouse (DevTools → Lighthouse → Accessibility) di `/`, `/dashboard`, `/penjualan`: skor ____ / ____ / ____
- Detector Impeccable tanpa temuan `low-contrast` di 320/390/1280: ____

## Batasan yang diketahui

- **"Urungkan" 6 detik.** Fokus sudah dipindah ke tombolnya, tapi waktunya tidak bisa diperpanjang.
  Kalau uji C2 menunjukkan 6 detik terlalu singkat untuk pembaca layar, naikkan `UNDO_MS` di
  `src/services/deferredDelete.js`.
- **Keterangan grafik saat disorot** hanya muncul dengan mouse/sentuh; padanannya untuk keyboard adalah tabel.
- **Grafik mini 14 hari** di panel hijau bersifat dekoratif (disembunyikan dari pembaca layar). Untung per
  hari tetap bisa dibaca lewat grafik Untung Harian dan tabelnya (per bulan yang dipilih).
