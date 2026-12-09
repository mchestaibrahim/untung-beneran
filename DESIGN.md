# DESIGN.md — Untung Beneran

Dunia visual: **"Sambal Matah"**. Hangat, berani, membumi, tapi tetap profesional
dan terang (pemilik warung sering buka HP di tempat terang; dark/neon ditolak).
Identitas: terracotta. Status untung: emerald. Semua warna status selalu
didampingi teks/ikon, tidak pernah warna saja.

Mode per surface:
- Landing = **Persuade** (paling ekspresif; tesis "omzet ≠ untung").
- Aplikasi (Ringkasan, Penjualan, Produk, Kanal, Dompet, Pengaturan) = **Operate**
  (kebacaan, konsistensi, angka cepat terbaca menang atas ekspresi).
- Auth/Onboarding = ikut dunia yang sama, lebih tenang.

## Token warna (sumber: `tailwind.config.js`, mirror di `src/styles/index.css`)

| Token | Hex | Pakai untuk |
|---|---|---|
| `brand` | `#EA580C` | aksi utama, logo, highlight (isian) |
| `brand.strong` | `#9A3412` | teks terracotta (AA di atas putih/linen) |
| `brand.deep` | `#7C2D12` | hover tombol utama |
| `profit` / `.strong` | `#10B981` / `#047857` | isian & teks "untung" |
| `loss` / `.strong` | `#E11D48` / `#BE123C` | isian & teks "rugi" |
| `warning` / `.strong` | `#F59E0B` / `#854D0E` | isian & teks "peringatan", biaya kemasan+promo |
| `ocean` / `.strong` | `#0E7490` / `#115E67` | aksen pendukung, segmen "sisa untuk usaha" |
| `canvas` | `#FBF3EC` | latar aplikasi (linen hangat) |
| `surface` | `#FFFFFF` | kartu |
| `ink` | `#2A1711` | teks utama (cokelat gelap, bukan hitam) |
| `muted` | `#8A6A57` | teks sekunder hangat (≥4.7:1) |
| `line` | `#EADBCE` | garis/pembatas hangat |

Aturan teks AA: untuk **teks** pakai varian `.strong` (Tailwind `textColor` sudah
memetakan `text-profit/brand/warning/loss` ke varian gelap). Nada DEFAULT hanya
untuk isian (bar, tint, ikon di atas gelap).

Warna segmen "pembagian untung" (ProfitPanel) tidak boleh bentrok dengan warna
biaya di kartu kanal:
- Dana cadangan → `warning` (kuning kunyit)
- Gaji (jatah) → `brand` (terracotta)
- Gaji terpakai → `brand` 40% opacity
- Sisa untuk usaha → `ocean`
Biaya kemasan+promo di kartu kanal → tetap `warning`, tapi di konteks berbeda
(kartu kanal, bukan bar untung), jadi aman.

## Tipografi

Satu keluarga: **Manrope** (variable 200–800, self-hosted `public/fonts/`).
Hierarki dari ukuran + bobot + tracking, bukan ganti font.
- Angka uang: selalu `tabular-nums`, format `Rp 1.234.567` (util `formatRupiah`).
- Judul: `letter-spacing: -0.02em`, `text-wrap: balance`.
- Angka hero (untung bersih): 2xl–4xl, bobot 800.

## Bentuk & permukaan

- Radius kartu: `rounded-card` = 1.25rem. Pill: `rounded-pill`.
- Bayangan hangat (bukan abu-abu), offset + blur lembut: `shadow-card`,
  `shadow-card-lg`, `shadow-pop` (tombol utama terracotta).
- Latar aplikasi: linen + dua sapuan radial sangat halus (terracotta & ocean),
  `background-attachment: fixed`. Bukan gradien ungu-biru, bukan glass.

## Komponen (`@layer components` di `index.css`)

| Kelas | Isi |
|---|---|
| `.ub-card` | `bg-surface rounded-card shadow-card border border-line` |
| `.ub-btn-primary` | `brand-action` `#C2410C` (bukan `brand`: putih di `#EA580C` cuma 3,6:1), teks putih, `shadow-pop`, hover `brand-deep` |
| `.ub-btn-secondary` | outline di `surface`, teks ink, hover `canvas` |
| `.ub-btn-ghost` | transparan, teks brand, hover tint brand 10% |
| `.ub-input` | border `line`, fokus ring `brand/35` |
| `.ub-label` | label form |
| `.ub-pill` | pill status: tint 10% + teks `.strong` + wajib ikon/teks |

Teks berwarna: `text-brand`, `text-profit`, `text-loss`, `text-warning` otomatis memakai
varian gelap (sama dengan `text-*-strong`). Isian (`bg-*`) memakai nada terang.

### Komponen React bersama (`src/components/common/`)

| Komponen | Pakai untuk |
|---|---|
| `Reveal` / `useInView` | Kartu naik halus saat di-scroll ke layar (sekali). `delay` untuk urutan. |
| `RupiahInput` | Semua input uang: tampil `15.000`, nilai tetap integer. Kursor dijaga. |
| `FieldError` + `errorProps` + `focusFirstError` | Validasi inline di bawah field (`aria-invalid`, `aria-describedby`), fokus ke error pertama. |
| `LoadError` | Gagal muat: pesan + "Coba lagi". Jangan pernah tampilkan Rp0/daftar kosong. |
| `Toast` | `aria-live`; error tidak hilang sendiri; di HP muncul di atas (tidak menutupi sheet). |

Pesan error server selalu lewat `friendlyError()` (`src/services/errorMessage.js`), tidak pernah `e.message` mentah.

### Pola dialog

Semua modal & drawer: `useDialog` + `role="dialog" aria-modal aria-labelledby`, backdrop
`onMouseDown={closeOnBackdrop(onClose)}`, tombol X `aria-label="Tutup"` 44px.
Modal yang bisa panjang: header & footer tetap, hanya isi yang digulir (`flex-col` + `overflow-y-auto` di tengah),
footer ber-`env(safe-area-inset-bottom)`.

### Landing

Mode persuasi. Ilustrasi utama = struk satu porsi yang terurai (HPP, komisi, kemasan, promo -> untung).
Angka dihitung `calculateChannelProfit` dan selalu berlabel "Contoh hitungan". Daftar masalah
bernomor (01-04) tanpa ikon berkotak; fitur dipisah garis atas `border-ink`, bukan kartu.

## Gerak

- Satu momen beraut per layar, ease-out eksponensial `cubic-bezier(0.16,1,0.3,1)`.
- `.ub-flash`: cincin emerald memudar di kartu yang angkanya baru berubah.
- `.ub-rise`: panel utama naik 8px + fade sekali saat muncul.
- `.ub-reveal` (lewat `<Reveal>`): naik 16px + fade saat masuk layar, sekali.
- `.ub-grow` / `.ub-step` di dalam `Reveal`: segmen bar tumbuh ke `--w`, baris muncul berurutan (delay inline).
- Grafik Untung Harian baru di-render saat terlihat, jadi bar Recharts tumbuh ketika di-scroll.
- `Preloader` (landing saja, sekali per sesi, tidak untuk reduced-motion): merek naik dari masker,
  persen 0→100 (±1,1 dtk), lalu tirai tinta + tirai `brand-action` terangkat. Hero menunggu (`.is-ready`).
- `.ub-line`: judul besar dipecah per baris, tiap baris naik dari balik masker (delay ±90 ms antar baris).
  Judul diberi `aria-label` kalimat utuh, baris-barisnya `aria-hidden`.
- `ParallaxImage`: foto terbuka seperti tirai dari bawah (`clip-path`) saat masuk layar, lalu bergeser
  pelan saat scroll (skala 1,15, maks ±6–10%). Prop `active` menahan tirai sampai intro selesai.
- `Marquee`: pita teks kanal berjalan 34 dtk/putaran, berhenti saat disorot.
- `.ub-kenburns`: foto latar panel auth zoom-geser sangat pelan (18 dtk, bolak-balik).
- `Spinner`: nama aplikasi + garis terracotta menyapu; dipakai semua status memuat.

### Foto

Foto Unsplash (lisensi bebas) di `public/images/`, WebP dua ukuran + `srcSet`/`sizes`, `width`/`height`
diisi (tanpa lompatan tata letak), `loading="lazy"` kecuali foto hero. Teks di atas foto selalu di atas
scrim `from-ink/90` agar kontras ≥ 4.5:1. Kredit di `public/images/CREDITS.md` + "Foto: Unsplash" di footer.
- Semua hormati `prefers-reduced-motion: reduce` (animasi dimatikan, state akhir langsung tampil).

## Browser surfaces (diwarnai dari palet, bukan default)

Scrollbar (`#D8BFAC`), caret (`brand`), `::selection` (tint brand 22%),
focus ring (`brand`). Angka tabular pakai `tnum`+`lnum`.

## Aturan pakai (dari brief, dipertahankan)

- Hijau=untung, merah=rugi, kuning=peringatan; selalu + teks/ikon.
- Kontras teks ≥ 4.5:1; target sentuh ≥ 44px; hormati reduced-motion.
- Tidak ada: gradien ungu-biru, glassmorphism, kartu bersarang, ikon dalam kotak
  warna di tiap kartu, emoji dekoratif, warna status dipakai untuk hal lain,
  font sistem/Inter/Roboto sebagai identitas.
- State jujur: error muat ≠ Rp0; empty state per tahap; skeleton, bukan spinner
  layar penuh.
- Chart pakai warna dari token (CSS var), bukan hex hardcode di JSX.
