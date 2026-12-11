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
| `brand.action` | `#C2410C` | isian tombol utama bertulisan putih (5,2:1) |
| `brand.light` | `#FDBA74` | kata kunci di atas permukaan gelap (ink) saja |
| `profit` / `.strong` | `#10B981` / `#047857` | isian & teks "untung" |
| `loss` / `.strong` | `#E11D48` / `#BE123C` | isian & teks "rugi" |
| `warning` / `.strong` | `#F59E0B` / `#854D0E` | **hanya** peringatan |
| `ocean` / `.strong` | `#0E7490` / `#115E67` | aksen pendukung (sapuan latar) |
| `canvas` | `#FBF3EC` | latar aplikasi (linen hangat) |
| `surface` | `#FFFFFF` | kartu |
| `ink` | `#2A1711` | teks utama (cokelat gelap, bukan hitam) |
| `muted` | `#7E604E` | teks sekunder hangat (5,2:1 di canvas, 5,7:1 di putih) |
| `line` | `#EADBCE` | garis/pembatas hangat |

Aturan teks AA: untuk **teks** pakai varian `.strong` (Tailwind `textColor` sudah
memetakan `text-profit/brand/warning/loss` ke varian gelap). Nada DEFAULT hanya
untuk isian (bar, tint, ikon di atas gelap). Teks di atas panel hijau/merah:
putih penuh atau `white/95` (≥ 5:1), jangan di bawah `white/90`.

### Satu warna = satu arti

Dua keluarga data yang **tidak saling pinjam warna**, termasuk saat bar keduanya tampil
bertumpuk di Ringkasan. Di JSX selalu lewat `var(--color-*)` atau token Tailwind, tanpa hex.

**Biaya per kanal** (kartu kanal, struk contoh di landing, rincian di form penjualan) —
cokelat netral bertingkat, hanya untung yang berwarna:

| Arti | Token | Hex |
|---|---|---|
| Modal bahan (HPP) | `cost.modal` | `#5E473C` |
| Komisi platform | `cost.komisi` | `#9A8172` |
| Kemasan (+ promo di kartu kanal) | `cost.biaya` | `#C9B3A3` |
| Promo (hanya di struk rincian) | `cost.promo` | `#E2D3C6` |
| Untung bersih | `profit` | `#10B981` |

**Pembagian untung** (panel Ringkasan, Dompet, pratinjau Onboarding/Pengaturan):

| Arti | Token | Hex | Catatan |
|---|---|---|---|
| Gaji Aman (masih boleh diambil) — aksen terkuat | `alloc.salary` | `#8B5CF6` | ungu, **tidak dipakai untuk arti lain** (bukan brand/aksi/fokus, peringatan, untung, rugi). ≥ 3:1 di putih dan cokelat tinta; hanya untuk bar & swatch, tidak untuk teks |
| Gaji sudah diambil | — (garis) | — | **garis** dari `alloc.salary` (`TAKEN_STRIPE`), bukan isian; status "terpakai" |
| Dana cadangan | `alloc.reserve` | `#475569` | slate netral; bukan cokelat (≠ `cost.modal`), bukan laut (≠ `alloc.business`) |
| Sisa untuk usaha | `alloc.business` | `#0E7490` | laut |

Encoding gaji sama di semua layar (Ringkasan & Dompet): **garis** = sudah diambil,
**solid** = sisa (Gaji Aman). Segmen "sudah diambil" dibuat bergaris (`TAKEN_STRIPE`,
diekspor dari `ProfitPanel.jsx`), bukan isian krem, supaya tak sewarna `cost.biaya` saat dua
bar tampil bertumpuk. Setiap segmen tetap didampingi legenda + rupiah, jadi warna bukan
satu-satunya penanda. Token `alloc.taken #F2C4A6` kini hanya jadi dasar garis, tak dipakai
sebagai isian penuh.

**Status & aksi** (di luar dua keluarga data di atas):

| Arti | Token | Dipakai untuk | Tidak dipakai untuk |
|---|---|---|---|
| Untung | `profit` | angka untung, panel hijau | dekorasi, tombol |
| Rugi / aksi berbahaya | `loss` | angka rugi, hover/fokus tombol hapus | ikon hapus saat diam (pakai `muted`) |
| Peringatan | `warning` | Gaji Aman hampir habis, harga di bawah modal | dana cadangan, biaya |
| Brand / aksi utama | `brand.action` | tombol utama, fokus, bulan berjalan di `MonthPicker` | segmen bar data |

Tombol hapus di semua daftar (penjualan, produk, kanal): ikon `muted` saat diam, merah
(`loss-strong`) baru saat disorot/difokus.

### Angka uang: `<Money>`

`src/components/common/Money.jsx`. Selalu `tabular-nums`. `signed` = warna mengikuti
tanda (untung hijau, rugi merah); `abs` = tanpa minus, dipakai bila kata "Rugi" sudah
tertulis di sebelahnya. Jangan menulis ulang `x >= 0 ? 'text-profit' : 'text-loss'` di halaman.
Kartu kecil memakai bentuk ringkas (`formatRupiahCompactLabel`, "Rp 2,1 jt") dengan angka
lengkap di `title`/`aria-label`; angka utama selalu lengkap.

### Istilah baku (satu istilah per konsep)

| Konsep | Tulis | Jangan |
|---|---|---|
| Uang masuk sebelum biaya | omzet | pendapatan, penjualan kotor, revenue |
| Omzet − semua biaya | untung bersih (singkat: untung) | laba, keuntungan, profit |
| Persen untung yang jadi hak gaji | jatah gaji | gaji pemilik |
| Jatah gaji − yang sudah diambil | Gaji Aman (huruf besar) | gaji yang aman, sisa gaji |
| Persen untung yang disisihkan | dana cadangan | dana darurat, tabungan |
| Sisa setelah cadangan & jatah gaji | sisa untuk usaha | sisa usaha, modal usaha |
| Biaya bahan per porsi | modal bahan (HPP) | HPP saja tanpa penjelasan |

## Tipografi

Satu keluarga: **Manrope** (variable 200–800, self-hosted `public/fonts/`).
Hierarki dari ukuran + bobot + tracking, bukan ganti font.
- Angka uang: selalu `tabular-nums`, format `Rp 1.234.567` (util `formatRupiah`).
- Judul: `letter-spacing: -0.02em`, `text-wrap: balance`.
- Angka hero (untung bersih): 2xl–4xl, bobot 800.
- Skala Ringkasan (L17, rasio ≥ 1,2 antar tingkat, sama di semua lebar layar):

  | Peran | Ukuran | Contoh |
  |---|---|---|
  | Judul halaman | 24px bold (`MonthPicker size="lg"`) | "Desember 2026" |
  | Judul kartu (`h2`) | 22px bold, `leading-tight` | Untung Harian, Transaksi Terbaru |
  | Subjudul (`h3`) | 18px bold | Pembagian untung |
  | Teks biasa | 14px | isi kartu, legenda |
  | Label/keterangan | 12px | "untung", "dari jatah …" |

  Label kecil di atas angka besar (mis. "Untung bersih Desember", "Gaji Aman") tetap 14px: di situ
  angkanya yang menjadi judul. Jangan menyamakan judul kartu dengan teks biasa (detector `flat-type-hierarchy`).
  Pengecualian sadar: pemilih bulan (24px) hanya 1,09× judul kartu. `h1` Ringkasan `sr-only`; pemilih
  bulan yang terlihat tidak bisa dinaikkan ke 28px tanpa meluber di lebar 360px (‹ Desember 2026 ⌄ ›).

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
| `Reveal` / `useInView` | Kartu naik halus saat di-scroll ke layar (sekali). `delay` untuk urutan. `soft` (semua halaman aplikasi): mulai dari opacity 0,6 dan terpicu 15% sebelum masuk layar, jadi scroll cepat tidak menampilkan kanvas kosong. Landing memakai versi penuh. |
| `RupiahInput` | Semua input uang: tampil `15.000`, nilai tetap integer. Kursor dijaga. |
| `FieldError` + `errorProps` + `focusFirstError` | Validasi inline di bawah field (`aria-invalid`, `aria-describedby`), fokus ke error pertama. |
| `LoadError` | Gagal muat: pesan + "Coba lagi". Jangan pernah tampilkan Rp0/daftar kosong. |
| `Toast` | Dua wilayah: error `role="alert"`, sukses `role="status"`; error tidak hilang sendiri; di HP muncul di atas (tidak menutupi sheet). |
| `MonthPicker` | ‹ bulan › + popover kisi 12 bulan, label selalu bahasa Indonesia (bukan `<input type="month">`). Satu ukuran per peran: `size="lg"` = bulan **adalah** judul halaman (hanya Ringkasan, 24px tebal); tanpa `size` = **filter periode**, pil bulat 14px semibold berbingkai (Dompet, filter Penjualan). Jangan buat ukuran ketiga. Panel diukur saat dibuka dan digeser agar tetap di dalam gutter 16px layar. Bulan nonaktif diumumkan "di luar rentang". |
| `ConfirmDialog` | Pengganti `confirm()` (hapus penjualan/produk/kanal). `role="alertdialog"`, fokus awal di Batal. |
| `SalaryStateNote` | Kondisi Gaji Aman hampir habis (< 10% jatah) / habis / belum ada untung: **baris dengan garis kiri** (kuning = peringatan, netral = belum ada untung), bukan kotak kedua di dalam kartu, + ajakan catat penjualan (bulan berjalan saja). Dipakai Ringkasan & Dompet. |
| `SaleForm` (`components/sales/`) | Satu form Catat Penjualan untuk halaman Penjualan **dan** modal langsung di Ringkasan (tombol, sticky HP, shortcut N). Setelah simpan dari Ringkasan: data dimuat ulang di latar (tanpa skeleton), panel memutar kilat + chip "+Rp X dari penjualan barusan". `/penjualan?baru=1` tetap jalan untuk tautan lama. |
| `BulkSaleForm` (`components/sales/`) | "Rekap harian" di halaman Penjualan: satu tanggal, tab kanal, stepper jumlah (min 0) per produk; isian disimpan per produk × kanal, jadi pindah tab tidak menghapusnya. Simpan = `createSale` per baris berurutan ("Menyimpan 3/7…"). Gagal di tengah: baris yang tersimpan keluar dari form, sisanya tetap untuk dicoba lagi. |
| `CalcExplainer` (`components/common/`) | Satu-satunya sumber rumus "cara hitung" (untung bersih, HPP, cadangan, jatah gaji, Gaji Aman, sisa untuk usaha). Dipakai di Ringkasan ("Rincian & cara hitung"), Dompet ("Cara hitung"), dan Bantuan. Ubah rumus di sini saja. |
| `DashboardTour` (`components/dashboard/`) | Tur 3 langkah (untung bersih → Gaji Aman → Catat Penjualan), sekali per usaha (`localStorage`), bisa dilewati/Esc, bisa diulang dari Bantuan. Kartu kecil di bawah, bukan overlay; target lewat `data-tour`, diberi cincin dua warna `.ub-tour-target` (`data-tour-inset` untuk kolom di dalam kartu). Langkah tanpa target dilewati. |
| `HelpPage` (`/bantuan`) | Arti tiap angka, contoh hitungan (`data/example.js`, sama dengan Landing, dihitung rumus aplikasi), cara hitung, FAQ komisi. Tidak menulis angka komisi resmi aplikasi karena bisa berubah. |
| Hapus + Urungkan (`services/deferredDelete.js`) | Penjualan, produk, kanal: baris langsung hilang, toast "… dihapus · Urungkan" selama 6 dtk (`toast.undo`). Panggilan hapus ke server baru dikirim setelah waktunya habis; urungkan = tidak pernah terhapus. Tanpa soft-delete/migrasi. Tab ditutup di tengah: hapus dicoba dikirim saat `pagehide`, gagal = baris tetap ada (arah aman). Daftar yang dimuat ulang menyembunyikan `isPendingDelete`. Tidak ada lagi dialog "tidak bisa diurungkan". |
| `SaleForm` mode ubah (`sale` prop) | Ubah transaksi tercatat (tombol pensil di riwayat). Produk & kanal sama: snapshot biaya lama dipertahankan, pratinjau untung memakai snapshot itu (`buildSaleUpdate`). Produk/kanal diganti: snapshot baru. Tanpa "Simpan & catat lagi", cek duplikat, atau "Sering dicatat". Transaksi dengan produk/kanal yang sudah dihapus tidak bisa diubah. |
| Draf form penjualan | Form baru yang kotor disimpan di `sessionStorage` per usaha; dibuka lagi: "Lanjutkan isian tadi?" (Lanjutkan / Mulai baru). Dibuang saat tersimpan atau "Buang"; form bersih yang ditutup tidak menghapus draf. |
| `useGuardedClose` | Dipakai semua form modal (penjualan, produk, kanal, ambil gaji). Form kotor: klik latar diabaikan, Esc/X/Batal membuka "Buang isian …?" (Lanjut isi / Buang). Form bersih menutup langsung. |
| `useCatalog` | Cache produk & kanal per usaha, dibagi antarhalaman. Halaman Produk/Kanal memanggil `invalidateCatalog()` setelah simpan/hapus. |
| `useDialog` | Dialog bertumpuk: hanya dialog paling atas yang menanggapi Esc dan Tab. |
| `Skeleton` (`DashboardSkeleton`, `PageSkeleton`, `AppShellSkeleton`) | Memuat berbentuk halaman asli; ganti bulan memakai `withHeader={false}`. |

Istilah: **Gaji Aman** = yang masih boleh diambil bulan ini; **jatah gaji** = % gaji × untung (total).
Angka hero memakai `[container-type:inline-size]` + `font-size: clamp(…, 10cqi, …)` agar
"−Rp 123.456.789" muat dari 360 px sampai kolom setengah di desktop.
Shortcut (`useShortcut`; diabaikan saat mengetik, saat dialog terbuka, atau dengan Ctrl/Alt/Cmd;
panah juga diabaikan di widget yang memakai panah sendiri: kisi bulan, grup radio, slider):
**N** catat penjualan, **/** ke kotak Cari (Penjualan), **← →** ganti bulan (Ringkasan),
**?** daftar shortcut (`ShortcutsDialog` di `AppLayout`, juga lewat tombol di sidebar desktop).
Daftar di dialog adalah satu-satunya sumber; tambah shortcut baru = tambah barisnya di `SHORTCUTS`.

Form penjualan menampilkan "Sering dicatat": maksimal 3 kombinasi produk + kanal yang muncul
minimal 2 kali di data yang sudah dimuat halaman (`topCombos` di `utils/combos.js`).
Riwayat penjualan bisa diunduh sebagai CSV (ikut filter; pemisah `;` + BOM untuk Excel Indonesia).

Pesan error server selalu lewat `friendlyError()` (`src/services/errorMessage.js`), tidak pernah `e.message` mentah.
Setiap pesan menyebut apa yang terjadi + langkah berikutnya. Gagal karena jaringan (`isNetworkError`):
isian tetap di form dan toast error punya tombol **Coba lagi** (`toast.error(msg, retry)`), yang mengirim
isian terbaru. Simpan otomatis (harga per kanal) mengunci kotaknya selama menyimpan (`aria-busy`).

Aksesibilitas (Fase 3, detail & hasil uji di `docs/a11y-check.md`): semua tombol/tautan ≥ 44px
(`.ub-btn`/`.ub-input` sudah `min-h-[44px]`; tautan teks pakai `inline-flex min-h-[44px] items-center`;
dicek `design-lint.test.js`). Grafik selalu punya ringkasan teks + "Lihat sebagai tabel". Kisi angka kecil
memakai `repeat(auto-fit, minmax(5.75rem,1fr))` supaya turun kolom di 320px. Tabel data lebar boleh digeser
di dalam kotaknya (`overflow-x-auto` + `tabIndex=0` + `role="region"`).

Performa (Fase 4). Unduhan awal Landing hanya `index` + React + router (Supabase dimuat dinamis oleh
`AuthContext`; Recharts hanya lewat `ProfitBars` yang di-lazy). Library dipisah per kelompok di
`vite.config.js` (`VENDOR_GROUPS`) supaya tetap di cache antar-deploy. Foto hero WebP q70 (800w 40 KB) dan
di-preload hanya saat membuka "/" (skrip kecil di `index.html`). Angka hitung-naik memesan lebar angka akhir
(`CountUpText`) jadi tidak menggeser tata letak. Lighthouse mobile build lokal 10 Des 2026 — Landing:
Performance 94, Accessibility 96 (100 dengan reduced motion: temuan kontras berasal dari elemen yang sedang
fade-in), Best Practices 100; Masuk: Accessibility 100, Best Practices 100 (skor Performance tidak terhitung
karena Lighthouse gagal memproses jejaknya). Dashboard butuh login, belum diukur.

Tanggal selalu lewat `DatePicker` (`components/common/`): label Indonesia, kalender Senin dulu, sel 44px,
panah ±1/±7 hari, PageUp/PageDown ±1 bulan, Esc menutup kalender saja (tidak menutup form di belakangnya).
Di dalam form yang menggulir pakai `inline` (popover akan terpotong). `<input type="date">` dilarang
(dicek `design-lint.test.js`). Filter riwayat: rentang cepat (Semua / Hari ini / 7 hari / Bulan ini),
"Per bulan" (`MonthPicker` pil), atau "Rentang" (baru menampilkan Dari tanggal / Sampai tanggal). Di HP
filter terlipat di balik tombol "Filter · n" (n = filter aktif); Cari selalu terlihat. Riwayat dimuat per
7 hari ("Muat lebih lama"); aksi baris (Ubah, Hapus) dalam satu menu `RowMenu` (⋯).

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
- Pita kanal di Landing: **diam** (bukan teks berjalan), supaya terbaca sekali lihat. Tidak
  ada eyebrow di atas judul hero; audiens ("Untuk UMKM kuliner") ada di kalimat pembuka.
- Kolom Gaji Aman di Ringkasan maksimal 4 unit terlihat: angka + tombol, kotak kondisi (hanya
  saat ada peringatan), bar pembagian, dan legenda ringkas yang menempel di bawah bar. Angka
  lengkap, jatah gaji, dan rumus ada di balik "Rincian & cara hitung".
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

## Angka jujur (Ringkasan)

- **Perbandingan "vs bulan lalu" harus setara.** Bulan berjalan masih separuh jalan, jadi
  dibandingkan dengan rentang yang sama di bulan lalu (1–10 Nov vs 1–10 Des), berlabel
  "vs 1–10 Nov". Bulan yang sudah lewat: bulan penuh vs bulan penuh ("vs November").
  Arah dibaca dari ikon + kata (Naik/Turun/Sama), bukan warna.
- **Chip perbandingan** di panel hijau: latar `bg-black/25` (bukan `white/15`) agar teks putih
  ≥ 4.5:1 di atas `profit`.
- **Insight kanal** menyebut kanal **margin paling tipis** (metrik dinamai, mis. "margin 10%"),
  bukan total untung terkecil. Urutan & angka tebal baris tetap total untung Rp. Kanal
  bervolume kecil tapi margin sehat tidak disebut sebagai masalah.

## Aturan pakai (dari brief, dipertahankan)

- Hijau=untung, merah=rugi, kuning=peringatan; selalu + teks/ikon.
- Kontras teks ≥ 4.5:1; target sentuh ≥ 44px; hormati reduced-motion.
- Tidak ada: gradien ungu-biru, glassmorphism, kartu bersarang, ikon dalam kotak
  warna di tiap kartu, emoji dekoratif, warna status dipakai untuk hal lain,
  font sistem/Inter/Roboto sebagai identitas.
- State jujur: error muat ≠ Rp0; empty state per tahap; skeleton, bukan spinner
  layar penuh.
- Chart pakai warna dari token (CSS var), bukan hex hardcode di JSX.

## Putaran 7 (dari kritik 29/40: 16 temuan ditutup)

- **Angka persen koma-aware (F13).** `parseDecimal` di `src/utils/validators.js` menerima koma
  desimal Indonesia ("12,5" → 12.5) dan mengembalikan NaN untuk input bukan-angka. Dipakai
  `clampShare`, `validatePercentInput`, `validateWalletAllocation`, dan `toRatio` di Pengaturan,
  jadi persen gaji/cadangan tidak pernah menol-kan ketikan secara diam-diam. Input bukan-angka
  dipertahankan apa adanya lalu ditolak dengan pesan saat Simpan, bukan dipaksa jadi 0.
- **Pengaturan jujur soal simpan (F3).** Subjudul tidak lagi mengklaim "langsung tersimpan":
  tiap bagian butuh tombol Simpan. Badge "Belum disimpan" muncul di bagian yang berubah, dan
  `beforeunload` mencegah refresh/tutup tab saat ada edit tertunda. (Navigasi sidebar internal
  tidak dicegat karena app pakai `BrowserRouter`, bukan data router.)
- **Rekap harian atomik, dijelaskan di muka (F10).** Baris kecil di dekat tombol Simpan
  menyatakan "semua baris disimpan sekaligus; kalau gagal tidak ada yang tersimpan sebagian".
  Isian memang sudah bertahan setelah gagal.
- **ProfitPanel = dua region berjudul (F7).** Kolom kiri `aria-labelledby="profit-title"`
  ("untung bersih"), kolom kanan `<section aria-labelledby="salary-title">` ("Gaji Aman"),
  jadi panel tidak terbaca sebagai satu region berisi belasan potongan data.
- **Hierarki heading tidak melompat (F14).** Produk & Kanal menambah `<h2>` seksi (sr-only)
  sebelum kartu ber-`h3`, jadi urutannya h1 → h2 → h3 saat ada data, bukan h1 → h3.
- **Tur (F2/F9/F15).** Kemunculan tur ditunda ~3,8 dtk setelah mount supaya toast+banner login
  tidak bertabrakan dengan kartu langkah 1. Kartu tur punya focus-trap ringan (Tab berputar di
  tombol tur, tidak bocor ke halaman). Posisi kartu diukur beberapa kali agar tidak menutupi
  targetnya sendiri saat login di 360×800.
- **Preloader bisa dilewati (F4).** Tombol "Lewati", tap layar, atau Esc mempercepat selesai.
- **"Sering dicatat" konsisten (F8).** Saran di form selalu dari riwayat penuh tak terfilter,
  baik dibuka dari Ringkasan maupun Penjualan (sebelumnya Penjualan memakai daftar terfilter).
- **Minor:** hint shortcut `N` tampil sejak `sm:` (F6); tombol lengket HP menjelaskan "Kamu
  sedang melihat [bulan]" sebelum berganti jadi "Kembali ke …" (F11); maksimal 2 toast urungkan
  dirender dan dinaikkan dari tombol lengket (F12); foto hero (`priority`) tidak menunggu
  IntersectionObserver untuk membuka tirainya (F5); paragraf Bantuan pakai `text-wrap: pretty`
  untuk menghindari baris yatim (F16).

## Pembuka & animasi (permintaan pemilik, membalik F4/L16)

Pemilik ingin rasa "cinematic" seperti charlesleclerc.com: layar pembuka tiap kali app dibuka,
lalu banyak elemen masuk beranimasi.
- **Preloader tampil tiap buka app**, termasuk saat sudah login dan tiap refresh. `shouldShowIntro`
  tidak lagi mengecek sesi login atau `sessionStorage` "sudah pernah". Ini sengaja membalik L16
  (dulu hanya tamu pertama) dan F4 (hanya sekali per sesi). Tombol "Lewati" tetap ada.
- **Animasi masuk kembali memakai fade + geser** (`.ub-reveal`, `.ub-reveal-soft`, `.ub-step`,
  `.ub-after`): elemen mulai transparan lalu fade naik ke posisi. Ini membalik perubahan sebelumnya
  yang membuang fade demi menghindari Lighthouse menangkap teks setengah transparan. Konsekuensi:
  skor Lighthouse Accessibility di Landing bisa kembali turun ke ~96 (bukan 100) karena alat memotret
  elemen mid-fade; ini trade-off yang pemilik pilih demi rasa visual.
- **Reduced-motion tetap dihormati** (`prefers-reduced-motion: reduce`): preloader dilewati dan semua
  animasi dimatikan. Ini aksesibilitas wajib, bukan preferensi tampilan, jadi tidak ikut dibalik.
