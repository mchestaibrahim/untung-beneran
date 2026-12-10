# Prompt lanjutan untuk Kiro — Untung Beneran

Salin seluruh isi di bawah garis ini ke Kiro. Kerjakan berurutan, satu tahap selesai dan dicek dulu baru lanjut.

---

Konteks lengkap ada di `REDESIGN-PROMPT.md` dan dunia visual "Sambal Matah" ada di `DESIGN.md`. Baca keduanya dulu. Jangan ubah rumus, panggilan Supabase, util di `src/utils/`, route `/masuk?demo=1` dan `/penjualan?baru=1`. Jangan simpan penjualan / tarik gaji / hapus data di akun demo saat testing.

## Kondisi sekarang

- Palet baru sudah di `tailwind.config.js` (brand terracotta, profit emerald, warning kunyit, loss ceri, ocean, canvas linen, ink cokelat).
- Token lama `primary` dan `secondary` sempat terhapus padahal dipakai ±35 kelas. Sudah dipasang **alias sementara**: `primary` = `#2A1711` (cokelat tinta), `secondary` = `#EA580C` (teks `#9A3412`). Alias ini belum dicek di browser.
- `src/hooks/useDialog.js` (focus trap, Esc, kunci scroll, kembalikan fokus, `closeOnBackdrop`) sudah ada tapi **belum dipakai** di modal mana pun.

## Tahap 1 — Bereskan token (wajib dulu)

1. Ganti semua kelas `primary` / `secondary` di `src/` ke token semantik baru, lalu hapus alias dari `tailwind.config.js`:
   - `bg-primary` (sidebar `AppLayout.jsx:64,70`, kartu Gaji Aman `WalletPage.jsx:67`, chip terpilih `SalesPage.jsx:270`, Onboarding, Landing, Dashboard) → putuskan satu permukaan gelap (mis. `ink`) dan catat di `DESIGN.md`.
   - `text-primary` → `text-ink` atau `text-brand` sesuai peran (judul vs tautan/aksi).
   - `bg-secondary`, `text-secondary`, `border-secondary` (Spinner, Landing, Kanal, Dashboard:184, Wallet progress) → `brand`.
2. Ganti semua `slate-*` (±30 tempat) ke `line` / `muted` / `canvas` agar netralnya hangat.
3. Pastikan tidak ada hex hard-code warna lama: `#0B3C5D #1CA7A6 #0D7372 #A4DCDB #94A3B8 #E2A23B #1B7340 #C03535 #C3CDD6`.
4. Cek di browser: sidebar terbaca, kartu Gaji Aman di Dompet tidak putih kosong, chip produk/kanal terpilih terbaca, spinner terlihat.

## Tahap 2 — Grafik Untung Harian (`DashboardPage.jsx` ±158)

- Bar sekarang cuma 1px karena 31 hari × 2 bar berdampingan. Tumpuk omzet di belakang untung: `<BarChart ... barGap="-100%" barCategoryGap="18%">`, atau omzet hanya di tooltip.
- Hari tanpa penjualan = 0, warna dari token (`var(--color-profit)`, `var(--color-loss)`, `var(--color-line)`), tooltip rupiah lengkap.

## Tahap 3 — Aksesibilitas modal & navigasi

1. Pakai `useDialog` di 4 modal: `SaleForm` (SalesPage), `ProductModal`, `ChannelModal`, `WithdrawForm`:
   - panel: `ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="<id>-title"`, `<h2 id="<id>-title">`;
   - overlay: `onMouseDown={closeOnBackdrop(onClose)}`;
   - tombol X: `type="button" aria-label="Tutup"`, ikon `aria-hidden`.
2. Form penjualan di HP: footer tombol (Simpan / Batal / Simpan & catat lagi) sticky di bawah sheet, Simpan terlihat tanpa scroll di 390×844.
3. `AppLayout`: hamburger `aria-label="Buka menu"` + `aria-expanded`, drawer tutup dengan Esc, tombol tutup di dalam drawer, skip link "Lewati ke konten", `document.title` per halaman.
4. Menu: "Dashboard" → "Ringkasan", "Catat Penjualan" → "Penjualan", "Produk & HPP" → "Produk & Modal". Tombol di halaman Penjualan "Catat" → "Catat Penjualan".
5. `Toast.jsx`: `role="status"` `aria-live="polite"`, tombol tutup berlabel, toast error tidak hilang otomatis, posisi tidak menutupi tombol sheet.

## Tahap 4 — Detail form & data

- Input harga terformat ribuan saat mengetik (simpan tetap angka).
- Input tanggal `max={today()}`.
- Error validasi tampil inline di field; pesan backend diterjemahkan ke bahasa biasa (jangan tampilkan `e.message` mentah).
- Riwayat penjualan & dompet: tanggal pakai `formatShortDate`, bukan ISO `2026-12-08`.
- Filter penjualan: label pakai `htmlFor`.

## Tahap 5 — Halaman lain ikut dunia baru

Dompet, Produk, Kanal, Pengaturan, Landing, Masuk, Daftar, Onboarding: pakai `ub-card`, `ub-btn-*`, `ub-pill`, token warna baru. Landing boleh paling ekspresif (tesis "omzet ≠ untung"). Update `DESIGN.md` bila ada komponen/aturan baru.

## Selesai jika

- Dicek di 390, 768, 1024, 1280, 1440 px: tanpa scroll horizontal, tanpa angka terpotong.
- Keyboard: modal bisa dibuka, Tab berputar di dalam, Esc menutup, fokus kembali ke tombol pemicu.
- `grep -rE "(bg|text|border)-(primary|secondary)|slate-" src` kosong.
- `npx vitest run` lulus (25 tes), `npx vite build` sukses, konsol tanpa error.
- Tunjukkan screenshot dashboard, form penjualan, dan dompet (desktop + HP) setiap selesai satu tahap.
