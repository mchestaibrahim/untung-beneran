import { Link } from 'react-router-dom';
import {
  TrendingDown, Wallet, Calculator, Store, ArrowRight, CheckCircle2,
  PiggyBank, LineChart, PackageCheck,
} from 'lucide-react';
import { formatRupiah } from '../utils/currency.js';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <span className="text-lg font-extrabold text-primary">Untung Beneran</span>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
            <a href="#beranda" className="hover:text-ink">Beranda</a>
            <a href="#fitur" className="hover:text-ink">Fitur</a>
            <a href="#cara" className="hover:text-ink">Cara Kerja</a>
            <a href="#tentang" className="hover:text-ink">Tentang</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/masuk" className="ub-btn-ghost text-sm">Masuk</Link>
            <Link to="/daftar" className="ub-btn-primary text-sm">Coba Gratis</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="beranda" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
              Untuk UMKM Kuliner
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Omzet Besar Belum Tentu <span className="text-secondary">Untung Besar.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
              Ketahui untung sebenarnya dari setiap penjualan dan berapa gaji yang aman kamu ambil dari usaha.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/daftar" className="ub-btn-primary">
                Mulai Sekarang <ArrowRight size={18} />
              </Link>
              <Link to="/masuk?demo=1" className="ub-btn-secondary">Coba Demo</Link>
            </div>
          </div>

          {/* Ilustrasi preview dashboard */}
          <div className="ub-card p-5">
            <p className="text-sm text-muted">Untung Bersih Bulan Ini</p>
            <p className="mt-1 text-3xl font-extrabold text-profit">{formatRupiah(4875000)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <MiniStat label="Omzet" value={formatRupiah(18200000)} tone="text-primary" />
              <MiniStat label="Gaji Aman" value={formatRupiah(2437500)} tone="text-secondary" />
            </div>
            <div className="mt-4 space-y-2">
              <ChannelBar name="Offline" pct={92} color="bg-profit" />
              <ChannelBar name="GoFood" pct={61} color="bg-warning" />
              <ChannelBar name="ShopeeFood" pct={44} color="bg-loss" />
            </div>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">Kenapa untung terasa “nggak kerasa”?</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ProblemCard icon={TrendingDown} title="Komisi platform menggerus untung" desc="GoFood, GrabFood, ShopeeFood potong 15–25% tiap transaksi." />
            <ProblemCard icon={Wallet} title="Uang pribadi & usaha tercampur" desc="Ambil uang seenaknya, kas usaha jebol tanpa sadar." />
            <ProblemCard icon={LineChart} title="Cuma lihat omzet" desc="Omzet naik, tapi untung belum tentu ikut naik." />
            <ProblemCard icon={Calculator} title="Catatan manual ribet" desc="Hitung HPP & margin di kertas, gampang salah." />
          </div>
        </div>
      </section>

      {/* Solution / Fitur */}
      <section id="fitur" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">Yang kamu dapat</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FeatureCard icon={Store} title="Untung per kanal" desc="Lihat untung bersih tiap kanal setelah komisi, kemasan, promo." />
          <FeatureCard icon={PackageCheck} title="HPP otomatis" desc="Masukkan bahan, HPP per porsi dihitung otomatis." />
          <FeatureCard icon={Calculator} title="Harga jual minimum" desc="Tahu harga terendah yang masih untung di tiap kanal." />
          <FeatureCard icon={PiggyBank} title="Gaji aman" desc="Tahu berapa yang boleh kamu ambil tanpa bikin kas usaha jebol." />
        </div>
      </section>

      {/* Cara kerja */}
      <section id="cara" className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">Tiga langkah saja</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <StepCard n={1} title="Catat produk & modal" desc="Masukkan produk dan bahan-bahannya." />
            <StepCard n={2} title="Masukkan kanal penjualan" desc="Atur komisi, kemasan, dan promo tiap kanal." />
            <StepCard n={3} title="Lihat untung & gaji aman" desc="Dashboard langsung tampilkan angka sebenarnya." />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="ub-card bg-primary p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Siap tahu untung aslimu?</h2>
          <p className="mx-auto mt-3 max-w-lg text-white/70">
            Gratis dicoba. Nggak perlu kartu kredit. Langsung bisa pakai data contoh.
          </p>
          <Link to="/daftar" className="ub-btn-secondary mx-auto mt-6 w-fit">
            Buat Akun Sekarang <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer id="tentang" className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted sm:px-6">
          <p className="font-semibold text-primary">Untung Beneran</p>
          <p className="mt-1">Aplikasi keuangan UMKM kuliner · Techcomfest 2027</p>
        </div>
      </footer>
    </div>
  );
}

function MiniStat({ label, value, tone }) {
  return (
    <div className="rounded-xl bg-canvas p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-0.5 font-bold ${tone}`}>{value}</p>
    </div>
  );
}
function ChannelBar({ name, pct, color }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 shrink-0 text-muted">{name}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <span className={`block h-full ${color}`} style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}
function ProblemCard({ icon: Icon, title, desc }) {
  return (
    <div className="ub-card p-5">
      <span className="inline-flex rounded-xl bg-loss/10 p-2.5 text-loss"><Icon size={20} /></span>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{desc}</p>
    </div>
  );
}
function FeatureCard({ icon: Icon, title, desc }) {
  return (
    <div className="ub-card p-5">
      <span className="inline-flex rounded-xl bg-secondary/10 p-2.5 text-secondary"><Icon size={20} /></span>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{desc}</p>
    </div>
  );
}
function StepCard({ n, title, desc }) {
  return (
    <div className="text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
        {n}
      </span>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{desc}</p>
    </div>
  );
}
