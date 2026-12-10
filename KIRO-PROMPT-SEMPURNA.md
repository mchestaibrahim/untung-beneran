# Prompt Kiro — menuju nilai sempurna (31/40 → 40/40)

Salin seluruh isi di bawah garis ini ke Kiro. Ini peta jalan lengkap; kerjakan per fase, commit di akhir tiap fase, tunjukkan screenshot desktop (1280) + HP (390) setiap fase.

Catatan jujur: 40/40 berarti tiap heuristik Nielsen mendapat 4 ("tidak ada masalah berarti"). Kritik selalu menemukan sesuatu, jadi target realistisnya **36–38 (Excellent)**; 40 dicapai hanya bila semua kriteria di bawah terpenuhi dan diuji dengan pengguna nyata.

---

Baca dulu `DESIGN.md`, `KIRO-PROMPT-5.md`, dan laporan kritik terbaru `.impeccable/critique/2026-12-10T01-23-38Z__src-pages-dashboardpage-jsx.md`. Aturan tetap: jangan ubah rumus untung, RPC Supabase, util di `src/utils/` (boleh tambah helper + tes), route `/masuk?demo=1` dan `/penjualan?baru=1`. **Jangan simpan, tarik gaji, atau hapus data di akun demo saat testing** (pakai stub `window.fetch`). Perubahan seed hanya di file `supabase/seed.sql`; saya yang menjalankannya.

## Fase 0 — Titik aman
Commit perubahan putaran 4 yang belum di-commit: `feat: putaran 4 - form tahan event auth, perbandingan setara, warna, kontras`.

## Fase 1 — Kerjakan seluruh `KIRO-PROMPT-5.md` (target ±34/40)
K1 bug tanggal pembanding, K2 konfirmasi buang isian, K3 panel hijau + seed 1–18 Nov, K4 warna gaji sendiri, K6 form penjualan sebagai modal di dashboard, dan semua P3 (K5, K7–K14). Ini menutup semua temuan yang ada sekarang.

## Fase 2 — Syarat skor 4 per heuristik

### H1 Status sistem terlihat (3 → 4)
- Setelah simpan penjualan dari modal di dashboard: angka untung naik dengan animasi dari nilai lama ke nilai baru, chip "+Rp X", dan baris transaksi baru muncul di atas daftar — tanpa skeleton, tanpa pindah halaman.
- Indikator status jaringan: bila offline, banner tipis "Kamu sedang offline, data belum diperbarui" dan tombol simpan menjelaskan kenapa tidak bisa.
- Setiap tombol aksi async menampilkan status sibuk ("Menyimpan…") dan tidak bisa diklik dua kali (sudah ada di form penjualan; terapkan ke semua form).
- Waktu "terakhir diperbarui" kecil di dashboard ("Diperbarui 2 menit lalu"), dan tombol muat ulang manual.

### H2 Cocok dengan dunia nyata (3 → 4)
- Perbandingan bulan memakai bahasa pemilik warung: "Untung rata-rata per hari Rp 211 rb, naik Rp 27 rb dari November" sebagai default; rentang tanggal setara sebagai detail.
- Semua istilah teknis punya padanan sehari-hari saat pertama muncul: "HPP (modal bahan per porsi)", "margin (bagian omzet yang jadi untung)".
- Angka besar di kartu kecil pakai format "Rp 2,1 jt" dengan angka lengkap di tooltip/aria-label; angka utama tetap lengkap.
- Tanggal di semua tempat bahasa Indonesia ("Rabu, 10 Des"), tidak ada format browser `dd/mm/yyyy` di mana pun (ganti input tanggal native dengan pemilih tanggal kustom seperti MonthPicker).

### H3 Kontrol & kebebasan (3 → 4)
- Hapus penjualan/produk/kanal: langsung terhapus dengan toast "Penjualan dihapus · Urungkan" selama ±6 detik (hapus sungguhan setelah waktu habis atau pakai soft-delete), bukan dialog "tidak bisa dibatalkan".
- Edit penjualan yang sudah tercatat (salah jumlah/kanal) tanpa harus hapus lalu catat ulang.
- Konfirmasi buang isian (dari Fase 1) + draf tersimpan di `sessionStorage` sehingga form yang tertutup tidak sengaja bisa dilanjutkan ("Lanjutkan isian tadi?").
- Tombol back browser/gesture back di HP menutup modal, bukan meninggalkan halaman.

### H4 Konsistensi & standar (3 → 4)
- Audit satu-warna-satu-arti di seluruh aplikasi; tulis tabelnya di `DESIGN.md` dan pastikan tidak ada pengecualian (gaji, cadangan, sisa usaha, modal, komisi, kemasan, promo, untung, rugi, peringatan, brand/aksi).
- Satu komponen untuk tiap pola: angka uang (`<Money>`), label status (`<StatusPill>`), kartu, tombol, dialog, form field, kosong/error/loading. Tidak ada styling ad-hoc yang menduplikasi.
- Copy konsisten: satu istilah per konsep (Gaji Aman, jatah gaji, dana cadangan, sisa untuk usaha, untung bersih, omzet) di semua halaman, tooltip, toast, dan landing.
- Lint: tidak ada hex di JSX, tidak ada `slate-*`, semua ikon dekoratif `aria-hidden` (tambahkan tes/skrip grep di CI).

### H5 Pencegahan error (3 → 4)
- Validasi sebelum terjadi: harga jual di bawah HPP diberi peringatan inline "Harga ini rugi Rp X per porsi" (tetap boleh disimpan).
- Penarikan gaji tidak bisa melebihi Gaji Aman (sudah di server) dan form menampilkan sisa sebelum diketik.
- Duplikat: bila penjualan identik (produk, kanal, jumlah, harga) dicatat dua kali dalam 60 detik, tampilkan "Sepertinya ini sama dengan penjualan barusan. Tetap simpan?".
- Persentase cadangan + gaji di Pengaturan tidak bisa > 100% (slider saling membatasi, jelaskan sisanya untuk usaha).

### H6 Kenali, bukan ingat (3 → 4)
- Form penjualan menampilkan harga kanal, komisi %, dan untung per porsi di setiap chip kanal (mis. "GoFood · untung Rp 2.200/porsi") sebelum dipilih.
- Riwayat penjualan bisa dikelompokkan per hari dengan subtotal untung harian.
- Filter tanggal: preset cepat + bulan via MonthPicker.
- Legenda grafik dan bar selalu menempel ke datanya (label langsung), tidak hanya legenda terpisah.

### H7 Fleksibilitas & efisiensi (3 → 4)
- Catat banyak penjualan sekaligus: mode "Rekap harian" (daftar produk × kanal dengan stepper jumlah, satu tombol simpan) untuk warung yang mencatat di akhir hari.
- Favorit/kombinasi cepat: 3 kombinasi produk+kanal paling sering muncul sebagai tombol satu-ketuk di atas form.
- Shortcut keyboard lengkap dan terdokumentasi (N catat, / cari, ← → ganti bulan, ? daftar shortcut).
- Ekspor CSV riwayat penjualan per bulan.

### H8 Estetika & minimalis (3 → 4)
- Panel hijau tanpa ruang kosong; tiap kartu dashboard hanya berisi satu pertanyaan yang dijawab.
- Kolom Gaji Aman maksimal 4 unit info terlihat sekaligus; sisanya di balik disclosure.
- Hierarki tipe dengan skala jelas (rasio ≥ 1.25) di HP dan desktop; detector tanpa `flat-type-hierarchy`, `nested-cards`, `undersized-ui-text`.
- Landing: pertimbangkan ulang label kecil di atas judul dan teks berjalan (detector menandai `hero-eyebrow-chip`, `marquee`); pertahankan hanya bila benar-benar menambah makna.
- Gerak: satu momen beraut per layar, hormati `prefers-reduced-motion`, tidak ada konten yang tersembunyi menunggu animasi.

### H9 Mengenali & pulih dari error (3 → 4)
- Setiap error menyebut apa yang terjadi, kenapa, dan langkah berikutnya, dalam bahasa biasa; tidak ada pesan backend mentah (sudah ada `friendlyError`, lengkapi semua kode error Supabase yang mungkin).
- Gagal simpan karena jaringan: isian tetap ada, tombol "Coba lagi", dan antrean lokal opsional yang mengirim ulang saat online.
- Halaman 404 dan error boundary global dengan tombol kembali ke Ringkasan, bukan layar putih.
- Sesi kedaluwarsa: minta login ulang tanpa kehilangan isian form yang sedang terbuka.

### H10 Bantuan & dokumentasi (sudah 4 — pertahankan)
- "Cara hitung" juga ada di form penjualan (rincian struk) dan di Dompet.
- Onboarding tur singkat 3 langkah (opsional, bisa dilewati) yang menunjuk untung bersih, Gaji Aman, dan tombol Catat Penjualan.
- Halaman "Bantuan" ringkas: arti tiap angka, contoh hitungan, FAQ komisi platform.

## Fase 3 — Aksesibilitas tingkat AAA praktis
- Semua alur bisa diselesaikan hanya dengan keyboard dan dengan pembaca layar (NVDA/TalkBack); uji dan catat hasilnya di `docs/a11y-check.md`.
- Grafik punya tabel data alternatif (toggle "Lihat sebagai tabel").
- Target sentuh ≥ 44px di semua elemen interaktif; kontras teks ≥ 4.5:1 dan elemen grafis ≥ 3:1.
- Zoom 200% dan lebar 320px tanpa scroll horizontal.

## Fase 4 — Performa & ketahanan
- Lighthouse mobile ≥ 90 untuk Performance, Accessibility, Best Practices (landing dan dashboard); laporkan angkanya.
- Gambar responsif (sudah webp), font preload, bundle dipecah per halaman, tidak ada layout shift saat angka hitung-naik.
- Data produk/kanal di-cache dan dibagi antarhalaman.

## Fase 5 — Validasi
- Uji dengan 3–5 pemilik usaha kuliner nyata (atau teman yang berperan): minta mereka mencatat 3 penjualan, menemukan kanal paling merugikan, dan menentukan berapa gaji yang boleh diambil. Catat waktu, kesalahan, dan kutipan di `docs/uji-pengguna.md`; perbaiki temuannya.

## Selesai jika
- Semua temuan di laporan kritik terbaru tertutup dan tidak ada P0/P1/P2 baru.
- Detector impeccable bersih di /, /dashboard, /penjualan, /dompet, /produk, /kanal, /pengaturan (320, 360, 390, 768, 1024, 1280, 1440).
- `npx vitest run` lulus (dengan tes baru untuk helper tanggal, konfirmasi buang isian, urungkan hapus, deteksi duplikat), `npx vite build` sukses, konsol tanpa error.
- `DESIGN.md` diperbarui dan sesuai dengan kode.
- Setelah selesai, minta saya menjalankan kritik ulang untuk skor resmi.
