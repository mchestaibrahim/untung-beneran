# Serah-terima Fase 2 (KIRO-PROMPT-SEMPURNA.md) — 10 Des 2026

Lanjutkan dari sini. Aturan tetap: jangan ubah rumus, RPC, util lama di `src/utils/` (boleh tambah helper + tes),
route `/masuk?demo=1` & `/penjualan?baru=1`; jangan simpan/tarik/hapus data akun demo; commit tanpa baris atribusi AI.

## Sudah di-commit
- `0dad216` Fase 1 (KIRO-PROMPT-5 lengkap).
- `bc667cf` Fase 2 bagian 1: ErrorBoundary + NotFoundPage (H9), banner offline + `useOnline` + Simpan nonaktif saat offline (H1),
  "Diperbarui X menit lalu" + Muat ulang di Ringkasan (`timeAgo` di utils/date) (H1), peringatan harga di bawah modal (H5),
  deteksi duplikat 60 detik (H5), chip kanal "untung Rp X/porsi" (H6), `src/design-lint.test.js` (H4).

## Belum di-commit (sudah ditulis, BELUM terverifikasi lengkap)
- H5 Pengaturan: `clampShare` di `src/utils/validators.js` + `validators.test.js`; dana cadangan + jatah gaji saling membatasi
  di `SettingsPage.jsx` dan slider `OnboardingPage.jsx`; label "Gaji pemilik" -> "Jatah gaji". (58/58 tes lulus sebelum H3.)
- H3 tombol back menutup modal: `src/hooks/useDialog.js` (pushState per dialog, popstate menutup dialog teratas,
  jendela abaikan 400 ms untuk history.back() milik sendiri). Dua tes baru di `src/pages/SalesPage.auth.test.jsx`
  ("tombol back browser…", "tombol back pada form kotor…") sempat GAGAL; helper `back()` yang menunggu 450 ms sudah
  ditambahkan tapi tes belum dijalankan ulang. Langkah berikut: `npx vitest run`, perbaiki bila masih gagal, lalu commit
  "feat: fase 2 bagian 2 - batas alokasi, tombol back menutup modal".

## Sisa Fase 2
- H1: semua tombol async lain tampil "Menyimpan…" + tidak bisa diklik dua kali (cek Produk/Kanal/Dompet/Pengaturan).
- H2: istilah teknis diberi padanan saat pertama muncul; angka kartu kecil "Rp 2,1 jt" + angka lengkap di aria-label;
  pemilih tanggal kustom pengganti `<input type="date">` (form penjualan + filter riwayat).
- H3: hapus langsung + toast "Urungkan" ±6 detik (hapus tertunda di klien, atau soft-delete via file migrasi yang
  dijalankan Baim sendiri); edit penjualan yang sudah tercatat; draf form di sessionStorage ("Lanjutkan isian tadi?").
- H4: komponen `<Money>`/`<StatusPill>`; audit satu istilah per konsep; tabel satu-warna-satu-arti lengkap di DESIGN.md.
- H6: riwayat dikelompokkan per hari + subtotal; filter bulan via MonthPicker; label langsung di grafik/bar.
- H7: mode "Rekap harian"; 3 kombinasi favorit; shortcut `/`, `←/→`, `?` + daftar; ekspor CSV per bulan.
- H8: kolom Gaji Aman ≤ 4 unit info; tinjau eyebrow & marquee di Landing.
- H9: lengkapi `friendlyError` untuk kode Supabase; gagal simpan jaringan -> isian tetap + "Coba lagi"; sesi kedaluwarsa
  tanpa kehilangan isian.
- H10: "Cara hitung" di form & Dompet; tur 3 langkah opsional; halaman Bantuan.
- Lalu Fase 3–5 sesuai KIRO-PROMPT-SEMPURNA.md. Screenshot, uji pembaca layar, dan uji pengguna nyata harus dilakukan Baim.
