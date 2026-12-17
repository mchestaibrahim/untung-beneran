import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Store, PackageCheck, Calculator, PiggyBank, Pause, Play } from 'lucide-react';
import Reveal from '../components/common/Reveal.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import Preloader, { shouldShowIntro } from '../components/common/Preloader.jsx';
import ParallaxImage from '../components/common/ParallaxImage.jsx';
import { formatRupiah, formatPercent } from '../utils/currency.js';
import { calculateChannelProfit } from '../utils/calculations.js';
import { EXAMPLE } from '../data/example.js';

// Contoh hitungan satu porsi. Angka untung dihitung oleh rumus aplikasi yang sama,
// bukan ditulis tangan, dan selalu diberi label "contoh" di halaman.
const exampleNet = calculateChannelProfit(EXAMPLE);
// Keluarga warna biaya (cokelat netral bertingkat), sama dengan kartu kanal di Ringkasan.
const CUTS = [
  { label: 'Modal bahan (HPP)', value: EXAMPLE.hpp, color: 'var(--color-cost-modal)' },
  { label: `Komisi aplikasi ${formatPercent(EXAMPLE.commissionRate)}`, value: EXAMPLE.sellingPrice * EXAMPLE.commissionRate, color: 'var(--color-cost-komisi)' },
  { label: 'Kemasan', value: EXAMPLE.packagingCost, color: 'var(--color-cost-biaya)' },
  { label: 'Promo ditanggung penjual', value: EXAMPLE.sellerPromotion, color: 'var(--color-cost-promo)' },
];
const pct = (v) => `${(v / EXAMPLE.sellingPrice) * 100}%`;

// Foto: Unsplash (lisensi bebas pakai), disimpan lokal di public/images. Lihat public/images/CREDITS.md.
const img = (name, small, large) => ({
  src: `/images/${name}-${small}.webp`,
  srcSet: `/images/${name}-${small}.webp ${small}w, /images/${name}-${large}.webp ${large}w`,
});

export default function LandingPage() {
  useEffect(() => { document.title = 'Untung Beneran · Hitung untung asli usaha kuliner'; }, []);
  const { user } = useAuth();
  const [intro, setIntro] = useState(shouldShowIntro);
  const [paused, setPaused] = useState(false);
  // Hero menahan animasinya sampai layar pembuka terangkat.
  const ready = !intro;

  return (
    <div className={`min-h-screen text-ink ${ready ? 'is-ready' : ''}`}>
      {intro && <Preloader onDone={() => setIntro(false)} />}
      <header className="ios-glass sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 sm:px-6">
          <span className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-accent" />
            Untung Beneran
          </span>
          <nav aria-label="Bagian halaman" className="hidden items-center gap-1 text-sm font-medium text-muted md:flex">
            <a href="#hitungan" className="inline-flex min-h-[44px] items-center rounded-lg px-3 hover:text-ink">Hitungannya</a>
            <a href="#fitur" className="inline-flex min-h-[44px] items-center rounded-lg px-3 hover:text-ink">Fitur</a>
            <a href="#cara" className="inline-flex min-h-[44px] items-center rounded-lg px-3 hover:text-ink">Cara Kerja</a>
          </nav>
          <div className="flex items-center gap-1.5">
            {user ? (
              <Link to="/dashboard" className="ub-btn-primary min-h-[44px] text-sm">
                Ke Ringkasan <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link to="/masuk" className="ub-btn-ghost min-h-[44px] text-sm text-brand-strong">Masuk</Link>
                <Link to="/daftar" className="ub-btn-primary min-h-[44px] text-sm">Coba Gratis</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero: tesis di kiri, struk yang terurai di kanan. */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pb-24 lg:pt-20">
          <div>
            {/* Tiap baris naik dari balik masker, berurutan. aria-label menjaga kalimat utuh untuk pembaca layar. */}
            <h1 aria-label="Omzet besar belum tentu untung besar."
              className="text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[4.1rem]">
              <span className="ub-line" aria-hidden="true"><span style={{ transitionDelay: '0ms' }}>Omzet besar</span></span>
              <span className="ub-line" aria-hidden="true"><span style={{ transitionDelay: '90ms' }}>belum tentu</span></span>
              <span className="ub-line" aria-hidden="true"><span className="text-brand" style={{ transitionDelay: '180ms' }}>untung besar.</span></span>
            </h1>
            <p className="ub-after mt-6 max-w-lg text-lg leading-relaxed text-muted" style={{ transitionDelay: '350ms' }}>
              Untuk UMKM kuliner: lihat untung asli tiap penjualan setelah modal bahan, komisi GoFood, GrabFood, ShopeeFood, kemasan, dan promo.
              Plus Gaji Aman: berapa yang masih boleh kamu ambil bulan ini.
            </p>
            <div className="ub-after mt-8 flex flex-wrap gap-3" style={{ transitionDelay: '450ms' }}>
              {user ? (
                <Link to="/dashboard" className="ub-btn-primary min-h-[48px] px-5">
                  Ke Ringkasan <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/daftar" className="ub-btn-primary min-h-[48px] px-5">
                    Mulai Sekarang <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                  <Link to="/masuk?demo=1" className="ub-btn-secondary min-h-[48px] px-5">Coba Akun Demo</Link>
                </>
              )}
            </div>
          </div>

          {/* Foto gerobak + struk contoh yang menumpuk di sudutnya. */}
          <div className="relative lg:pl-10">
            <ParallaxImage
              {...img('cart-cilor', 800, 1600)}
              sizes="(min-width: 1024px) 44vw, 100vw"
              width={1600} height={1067} priority active={ready}
              alt="Gerobak oranye penjual sempolan dan cilor di pinggir jalan"
              className="aspect-[4/5] rounded-card border border-line sm:aspect-[16/11] lg:aspect-[4/5]"
            />
            <div className="relative -mt-28 px-3 sm:-mt-36 sm:px-10 lg:absolute lg:-left-6 lg:bottom-10 lg:mt-0 lg:w-[23rem] lg:px-0">
              <ReceiptBreakdown active={ready} />
            </div>
          </div>
        </section>

        {/* Pita teks berjalan (marquee): kanal yang dihitung + tesisnya, bergulir terus ke kiri.
            Dua salinan bersebelahan supaya sambungannya mulus; tiap salinan berisi daftar 3x supaya
            selalu lebih lebar dari layar (tanpa celah). Pembaca layar membaca daftar sekali saja.
            Bisa dijeda (tombol, hover). Saat "kurangi animasi": diam, daftar tunggal yang membungkus. */}
        <section aria-label="Kanal yang dihitung" className="relative overflow-hidden border-y border-line bg-surface py-4 text-ink sm:py-5">
          {/* Jarak seragam: tiap item diberi padding kiri yang sama (pl-6/pl-10), bukan gap di
              pembungkus, supaya jarak di sambungan antar-salinan sama dengan jarak antar-item. */}
          <div className="ub-marquee-lane mr-16 overflow-hidden">
          <div className={`ub-marquee flex w-max items-center text-lg font-extrabold tracking-[-0.02em] sm:text-2xl ${paused ? 'is-paused' : ''}`}>
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                {[0, 1, 2].flatMap((rep) => ['Toko Offline', 'GoFood', 'GrabFood', 'ShopeeFood', 'Shopee', 'Omzet ≠ untung'].map((k) => (
                  <li key={`${rep}-${k}`} aria-hidden={rep > 0 || undefined} data-repeat={rep > 0 || undefined}
                    className={`pl-6 sm:pl-10 ${k === 'Omzet ≠ untung' ? 'text-brand-light' : ''}`}>{k}</li>
                )))}
              </ul>
            ))}
          </div>
          </div>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}
            aria-label="Jeda teks berjalan"
            className="ub-marquee-toggle absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-white ring-1 ring-inset ring-white/30">
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        </section>

        {/* Tesis dalam satu kalimat besar, lalu penyebabnya sebagai daftar bernomor. */}
        <section id="hitungan" className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-24">
            <Reveal>
              <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">
                Dari <span className="tabular-nums">{formatRupiah(EXAMPLE.sellingPrice)}</span> yang masuk,
                yang benar-benar jadi milikmu cuma{' '}
                <span className="tabular-nums text-profit-strong">{formatRupiah(exampleNet)}</span>.
              </h2>
              <p className="mt-4 max-w-md text-muted">
                Itu contoh satu porsi lewat aplikasi pesan-antar. Kalau yang kamu lihat cuma omzet,
                potongan-potongan ini nggak kelihatan sampai kas usaha terasa seret.
              </p>
            </Reveal>
            <ol className="divide-y divide-line border-y border-line">
              {[
                ['Komisi platform menggerus untung', 'Aplikasi pesan-antar umumnya memotong belasan sampai dua puluhan persen dari tiap transaksi.'],
                ['Uang pribadi dan usaha tercampur', 'Ambil uang dari laci tanpa batas, modal untuk belanja besok ikut terpakai.'],
                ['Yang dipantau cuma omzet', 'Omzet naik belum tentu untung ikut naik, apalagi kalau penjualan pindah ke kanal berkomisi.'],
                ['Hitung modal di kertas', 'Harga bahan berubah, HPP lama nggak diperbarui, margin diam-diam menipis.'],
              ].map(([title, desc], i) => (
                <Reveal as="li" key={title} delay={i * 80} className="flex gap-5 py-5">
                  <span className="w-8 shrink-0 pt-0.5 text-sm font-bold tabular-nums text-brand-strong">0{i + 1}</span>
                  <div>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-1 text-sm text-muted">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Pita foto layar penuh dengan kalimat besar di atas scrim gelap. */}
        <section className="relative" aria-labelledby="band-title">
          <ParallaxImage
            {...img('warung-street', 800, 1600)}
            width={1600} height={1067} speed={0.1}
            alt="Gerobak warung sederhana di depan tembok, dengan kursi plastik untuk pembeli"
            className="h-[68vh] min-h-[420px] max-h-[720px]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/35 to-transparent" />
          <Reveal className="absolute inset-x-0 bottom-0">
            <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 sm:pb-16">
              <h2 id="band-title" aria-label="Dicatat di sela melayani pembeli."
                className="max-w-3xl text-[2.1rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-white sm:text-6xl">
                <span className="ub-line" aria-hidden="true"><span>Dicatat di sela</span></span>
                <span className="ub-line" aria-hidden="true"><span style={{ transitionDelay: '100ms' }}>melayani pembeli.</span></span>
              </h2>
              <p className="mt-4 max-w-md text-white/85">
                Pilih produk, pilih kanal, simpan. Untung bersihnya langsung terhitung, bahkan dari HP.
              </p>
            </div>
          </Reveal>
        </section>

        <section id="fitur" className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-24">
          <ParallaxImage
            {...img('warteg', 800, 1600)}
            sizes="(min-width: 1024px) 42vw, 100vw"
            width={1600} height={906}
            alt="Pembeli memesan di depan etalase warung makan"
            className="aspect-[4/3] rounded-card border border-line lg:sticky lg:top-24 lg:aspect-[4/5] lg:self-start"
          />
          <div>
          <Reveal>
            <h2 className="max-w-xl text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">Yang kamu dapat</h2>
          </Reveal>
          <div className="mt-10 grid gap-y-8">
            {[
              [Store, 'Untung per kanal', 'Untung bersih tiap kanal setelah komisi, kemasan, dan promo, berdampingan dengan jualan langsung.'],
              [PackageCheck, 'HPP otomatis', 'Masukkan bahan dan takarannya. Modal per porsi terhitung sendiri.'],
              [Calculator, 'Harga jual minimum', 'Harga terendah yang masih memenuhi target margin di tiap kanal.'],
              [PiggyBank, 'Gaji Aman', 'Berapa yang masih boleh kamu ambil bulan ini tanpa mengganggu modal dan dana cadangan.'],
            ].map(([Icon, title, desc], i) => (
              <Reveal key={title} delay={i * 70} className="border-t-2 border-ink pt-5">
                <h3 className="flex items-center gap-2.5 text-lg font-bold">
                  <Icon size={20} className="text-brand-strong" aria-hidden="true" /> {title}
                </h3>
                <p className="mt-2 max-w-md text-muted">{desc}</p>
              </Reveal>
            ))}
          </div>
          </div>
        </section>

        <section id="cara" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <Reveal>
              <h2 className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">Tiga langkah</h2>
            </Reveal>
            <ol className="relative mt-10 grid gap-8 sm:grid-cols-3 sm:gap-6">
              {/* Garis penghubung antar langkah (desktop). */}
              <span aria-hidden="true" className="absolute left-6 right-6 top-6 hidden h-px bg-line sm:block" />
              {[
                ['Catat produk dan modal', 'Produk beserta bahan dan harganya.'],
                ['Atur kanal penjualan', 'Komisi, kemasan, dan promo tiap kanal.'],
                ['Lihat untung dan Gaji Aman','Ringkasan langsung menampilkan angka sebenarnya.'],
              ].map(([title, desc], i) => (
                <Reveal as="li" key={title} delay={i * 120} className="relative">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-lg font-bold text-white shadow-pop ring-8 ring-surface">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-muted">{desc}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <Reveal className="rounded-sheet bg-obsidian px-6 py-12 text-center text-white shadow-card-lg sm:px-12 sm:py-16">
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">Siap tahu untung aslimu?</h2>
            <p className="mx-auto mt-3 max-w-md text-white/75">
              Gratis dicoba. Mau lihat dulu? Buka akun demo yang sudah berisi contoh penjualan.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {user ? (
                <Link to="/dashboard" className="ub-btn-primary min-h-[48px] rounded-full px-7">
                  Ke Ringkasan <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/daftar" className="ub-btn-primary min-h-[48px] rounded-full px-7">
                    Buat Akun <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                  <Link to="/masuk?demo=1" className="ub-btn min-h-[48px] rounded-full bg-white/15 px-7 text-white hover:bg-white/25">
                    Coba Akun Demo
                  </Link>
                </>
              )}
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-sm text-muted sm:px-6">
          <span className="font-bold text-brand-strong">Untung Beneran</span>
          <span>Aplikasi keuangan UMKM kuliner · Techcomfest 2027 · Foto: Unsplash</span>
        </div>
      </footer>
    </div>
  );
}

// Ilustrasi utama: struk satu porsi yang dipotong satu per satu sampai tersisa untung.
// Saat terlihat, potongan muncul berurutan dan bar mengisi dari kiri.
function ReceiptBreakdown({ active = true }) {
  const lastDelay = 500 + CUTS.length * 220;
  return (
    // Bukan <Reveal>: kartu ini sudah terlihat sejak awal, jadi animasinya ikut sinyal `active`
    // (setelah layar pembuka) agar tidak selesai diam-diam di balik intro.
    <div className={`ub-reveal relative ${active ? 'is-in' : ''}`} style={{ transitionDelay: active ? '350ms' : undefined }}>
      <figure className="ub-card relative overflow-hidden p-5 shadow-card-lg sm:p-6"
        aria-label={`Contoh hitungan: harga jual ${formatRupiah(EXAMPLE.sellingPrice)}, untung bersih ${formatRupiah(exampleNet)}.`}>
        <figcaption className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
          <span>Contoh hitungan · 1 porsi via aplikasi</span>
        </figcaption>

        <div className="mt-4 flex items-baseline justify-between gap-3">
          <span className="font-semibold">Harga jual</span>
          <span className="text-2xl font-extrabold tabular-nums">{formatRupiah(EXAMPLE.sellingPrice)}</span>
        </div>

        {/* Bar 100% = harga jual. Tiap potongan mengisi berurutan, untung terakhir. */}
        <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
          {CUTS.map((c, i) => (
            <span key={c.label} className="ub-grow h-full" style={{ '--w': pct(c.value), background: c.color, transitionDelay: `${500 + i * 220}ms` }} />
          ))}
          <span className="ub-grow h-full bg-profit" style={{ '--w': pct(exampleNet), transitionDelay: `${lastDelay}ms` }} />
        </div>

        <ul className="mt-5 space-y-2.5 text-sm">
          {CUTS.map((c, i) => (
            <li key={c.label} className="ub-step flex items-center justify-between gap-3" style={{ transitionDelay: `${500 + i * 220}ms` }}>
              <span className="flex items-center gap-2.5 text-muted">
                <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.color }} />
                {c.label}
              </span>
              <span className="font-semibold tabular-nums">−{formatRupiah(c.value)}</span>
            </li>
          ))}
        </ul>

        <div className="ub-step mt-5 flex items-baseline justify-between gap-3 border-t border-dashed border-line pt-4"
          style={{ transitionDelay: `${lastDelay}ms` }}>
          <span className="font-bold">Untung beneran</span>
          <span className="text-right">
            <span className="block text-3xl font-extrabold tabular-nums text-profit-strong">{formatRupiah(exampleNet)}</span>
            <span className="text-xs font-semibold text-muted">
              {formatPercent(exampleNet / EXAMPLE.sellingPrice, 1).replace('.', ',')} dari harga jual
            </span>
          </span>
        </div>
      </figure>
    </div>
  );
}
