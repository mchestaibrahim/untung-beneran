import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid, Cell,
} from 'recharts';
import ChannelBreakdown from '../components/dashboard/ChannelBreakdown.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import ProfitPanel from '../components/dashboard/ProfitPanel.jsx';
import Spinner from '../components/common/Spinner.jsx';
import Reveal, { useInView } from '../components/common/Reveal.jsx';
import { formatRupiah, formatRupiahCompact } from '../utils/currency.js';
import { formatShortDate, formatMonthYear, toLocalISODate } from '../utils/date.js';
import { businessHealth, calculateProfitMargin } from '../utils/calculations.js';
import { getWalletSummary, currentPeriod } from '../services/walletService.js';
import { listSales, saleNetProfit, saleGrossRevenue } from '../services/salesService.js';
import { listProducts } from '../services/productService.js';
import { friendlyError } from '../services/errorMessage.js';

const HEALTH = {
  sehat: { label: 'Sehat', tone: 'bg-profit/10 text-profit', desc: 'Margin ≥ 20%. Pertahankan!' },
  waspada: { label: 'Waspada', tone: 'bg-warning/10 text-warning', desc: 'Margin 10–20%. Perlu diperhatikan.' },
  bahaya: { label: 'Bahaya', tone: 'bg-loss/10 text-loss', desc: 'Margin < 10%. Tinjau harga & biaya.' },
};

export default function DashboardPage() {
  const { business } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [sales, setSales] = useState([]);
  // Hanya diisi saat bulan ini belum ada penjualan: menentukan langkah awal mana yang sudah selesai.
  const [productCount, setProductCount] = useState(null);
  const [loadError, setLoadError] = useState(null);

  // Baru kembali dari mencatat penjualan: tampilkan "+Rp X" di Untung Bersih.
  // State router dibersihkan agar refresh tidak menampilkannya lagi.
  const location = useLocation();
  const navigate = useNavigate();
  const [justSaved] = useState(() => location.state?.saved ?? null);
  useEffect(() => {
    if (location.state?.saved) navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const period = currentPeriod();
      const [sum, salesRows] = await Promise.all([
        getWalletSummary(business.id, period),
        listSales(business.id, { from: period.start, to: period.end }),
      ]);
      setSummary(sum);
      setSales(salesRows);
      setProductCount(salesRows.length ? null : (await listProducts(business.id)).length);
    } catch (e) {
      // Ditampilkan inline lewat <LoadError>, bukan toast yang hilang sendiri.
      setLoadError(friendlyError(e, 'Data ringkasan belum bisa dimuat. Coba lagi sebentar lagi.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (business) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business]);

  if (loading) return <div className="py-16"><Spinner /></div>;

  const hasSales = sales.length > 0;
  const needsProduct = !loadError && !hasSales && productCount === 0;
  // Aksi utama mengikuti tahap pengguna: akun baru tanpa produk tidak bisa mencatat penjualan.
  const primary = needsProduct
    ? { to: '/produk', label: 'Tambah Produk' }
    : { to: '/penjualan?baru=1', label: 'Catat Penjualan' };

  const gross = sales.reduce((s, r) => s + saleGrossRevenue(r), 0);
  const net = sales.reduce((s, r) => s + saleNetProfit(r), 0);
  const margin = calculateProfitMargin(net, gross);
  const health = HEALTH[businessHealth(margin)];

  // Tren untung harian: setiap tanggal dalam periode diisi (hari tanpa penjualan = 0),
  // supaya bar "bolong" terlihat sebagai hari sepi, bukan hilang dari grafik.
  const perDate = {};
  for (const r of sales) {
    const d = r.transaction_date;
    if (!perDate[d]) perDate[d] = { omzet: 0, untung: 0 };
    perDate[d].omzet += saleGrossRevenue(r);
    perDate[d].untung += saleNetProfit(r);
  }
  const period = currentPeriod();
  const trendData = [];
  for (let dt = new Date(period.start); toLocalISODate(dt) <= period.end; dt.setDate(dt.getDate() + 1)) {
    const iso = toLocalISODate(dt);
    const row = perDate[iso] || { omzet: 0, untung: 0 };
    trendData.push({ tanggal: formatShortDate(iso), omzet: row.omzet, untung: row.untung });
  }

  return (
    // pb-24 di HP: ruang untuk tombol "Catat Penjualan" yang menempel di bawah layar.
    <div className="space-y-6 pb-24 sm:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted">{business?.business_name}</p>
          <h1 className="mt-0.5 text-2xl font-bold">{formatMonthYear(currentPeriod().start)}</h1>
          {/* Status kesehatan keluar dari h1; aturannya tampil inline, bukan hanya tooltip. */}
          {hasSales && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className={`ub-pill ${health.tone}`}>
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" /> {health.label}
              </span>
              <span className="text-muted">{health.desc}</span>
            </p>
          )}
        </div>
        {/* Aksi utama. Di HP diganti tombol menempel di bawah (lihat akhir halaman). */}
        <Link to={primary.to} className="ub-btn-primary hidden shrink-0 sm:inline-flex">
          <Plus size={18} aria-hidden="true" /> {primary.label}
        </Link>
      </div>

      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : !hasSales ? (
        <EmptyDashboard productCount={productCount} />
      ) : (
      <>

      {/* Satu panel memimpin halaman: untung bersih bulan ini, lalu ke mana untung itu dibagi. */}
      <Reveal>
        <ProfitPanel net={net} gross={gross} margin={margin} summary={summary} business={business} justSaved={justSaved} />
      </Reveal>

      {/* Status "Sehat" cukup lewat pill di header. Banner hanya muncul saat perlu tindakan. */}
      {health.label !== 'Sehat' && (
        <div className={`ub-card flex flex-wrap items-center justify-between gap-3 p-4 ${health.tone.split(' ')[0]}`}>
          <p className="text-sm text-ink">
            <span className="font-bold">Kesehatan usaha: {health.label}.</span> {health.desc}
          </p>
          <Link to="/kanal" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Cek biaya kanal <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Rincian kanal = temuan utama produk, diberi kolom lebih lebar dari grafik tren. */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Reveal className="lg:col-span-3"><ChannelBreakdown sales={sales} /></Reveal>

        {/* flex-col + flex-1: grafik mengisi tinggi kartu agar sejajar dengan kartu kanal di desktop. */}
        <Reveal delay={120} className="ub-card flex flex-col p-5 lg:col-span-2">
          <h2 className="text-base font-bold">Untung Harian</h2>
          <p className="text-xs text-muted">Bar = untung bersih per hari. Hari tanpa penjualan = Rp 0.</p>
          {trendData.length === 0 ? <EmptyChart /> : <DailyProfitChart data={trendData} />}
        </Reveal>
      </div>

      {/* Transaksi terbaru: angka hijau diberi label "untung" agar tidak dibaca sebagai omzet. */}
      <Reveal className="ub-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Transaksi Terbaru</h2>
          <Link to="/penjualan" className="text-sm font-semibold text-brand hover:underline">Lihat semua</Link>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {sales.slice(0, 5).map((r) => {
            const untung = saleNetProfit(r);
            return (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.products?.name || 'Produk'} × {r.quantity}</p>
                  <p className="text-xs text-muted">
                    {r.sales_channels?.name} · {formatShortDate(r.transaction_date)} · omzet {formatRupiah(saleGrossRevenue(r))}
                  </p>
                </div>
                <p className="shrink-0 text-right">
                  <span className="block text-xs text-muted">untung</span>
                  <span className={`font-bold tabular-nums ${untung >= 0 ? 'text-profit' : 'text-loss'}`}>
                    {formatRupiah(untung)}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      </Reveal>
      </>
      )}

      {/* HP: tombol aksi utama menempel di bawah, dalam jangkauan jempol. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        <Link to={primary.to} className="ub-btn-primary w-full py-3">
          <Plus size={18} aria-hidden="true" /> {primary.label}
        </Link>
      </div>
    </div>
  );
}

// Bulan ini belum ada penjualan. Akun baru melihat langkah awal; pengguna lama
// di awal bulan melihat langkah 1 sudah selesai. Tidak ada status "Bahaya" palsu.
function EmptyDashboard({ productCount }) {
  const hasProduct = productCount > 0;
  const steps = [
    {
      done: hasProduct,
      title: 'Tambah produk dan bahannya',
      desc: 'Modal per porsi (HPP) dihitung otomatis dari harga bahan.',
      to: '/produk',
      cta: 'Tambah produk',
    },
    {
      done: false,
      title: 'Catat penjualan pertama',
      desc: 'Pilih produk dan kanalnya. Untung bersih langsung terhitung.',
      to: '/penjualan?baru=1',
      cta: 'Catat penjualan',
    },
  ];
  return (
    <section className="ub-card p-5 sm:p-6" aria-labelledby="empty-title">
      <h2 id="empty-title" className="text-lg font-bold">
        {hasProduct ? 'Belum ada penjualan bulan ini' : 'Mulai hitung untung asli usahamu'}
      </h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Setelah penjualan tercatat, di sini muncul untung bersih per kanal setelah komisi,
        gaji yang aman kamu ambil, dan dana cadangan usaha.
      </p>
      <ol className="mt-5 space-y-3">
        {steps.map((s, i) => {
          const current = !s.done && steps.slice(0, i).every((p) => p.done);
          return (
            <li
              key={s.title}
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                current ? 'border-brand/30 bg-canvas' : 'border-line'
              }`}
            >
              {s.done ? (
                <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-profit" aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    current ? 'bg-ink text-white' : 'bg-canvas text-muted'
                  }`}
                >
                  {i + 1}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className={`font-semibold ${s.done ? 'text-muted line-through' : 'text-ink'}`}>
                  {s.title}
                  {s.done && <span className="sr-only"> (selesai)</span>}
                </p>
                {!s.done && <p className="mt-0.5 text-sm text-muted">{s.desc}</p>}
                {current && (
                  <Link to={s.to} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                    {s.cta} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// Gagal memuat: jangan tampilkan Rp0 seolah data asli.
function LoadError({ message, onRetry }) {
  return (
    <section className="ub-card p-5 sm:p-6" role="alert">
      <h2 className="text-lg font-bold">Data belum bisa dimuat</h2>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <button type="button" onClick={onRetry} className="ub-btn-primary mt-4">
        <RefreshCw size={16} aria-hidden="true" /> Coba lagi
      </button>
    </section>
  );
}

// Grafik baru digambar saat terlihat di layar, jadi bar "tumbuh" ketika pengguna scroll ke sini.
// Omzet hanya latar tipis di belakang; untung bar penuh, merah kalau hari itu rugi.
function DailyProfitChart({ data }) {
  const [ref, inView] = useInView();
  const animate = typeof window !== 'undefined'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <div ref={ref} className="mt-2 min-h-[260px] flex-1" role="img"
      aria-label={`Untung bersih harian selama ${data.length} hari.`}>
      {inView && (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap="-100%" barCategoryGap="18%">
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="tanggal" tick={{ fontSize: 12, fill: 'var(--color-muted)' }} tickLine={false}
              axisLine={{ stroke: 'var(--color-line)' }} minTickGap={12} />
            <YAxis width={52} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} tickLine={false} axisLine={false}
              tickFormatter={formatRupiahCompact} />
            <Tooltip
              cursor={{ fill: 'rgba(234,88,12,0.06)' }}
              contentStyle={{
                borderRadius: 12, border: '1px solid var(--color-line)', background: 'var(--color-surface)',
                color: 'var(--color-ink)', fontSize: 13, boxShadow: '0 8px 24px -8px rgba(74,34,18,0.18)',
              }}
              labelStyle={{ fontWeight: 700, color: 'var(--color-ink)' }}
              formatter={(v, name) => [formatRupiah(v), name]}
            />
            <Bar name="Omzet" dataKey="omzet" fill="var(--color-line)" radius={[3, 3, 0, 0]} maxBarSize={28}
              isAnimationActive={animate} animationDuration={700} />
            <Bar name="Untung bersih" dataKey="untung" radius={[3, 3, 0, 0]} maxBarSize={28}
              isAnimationActive={animate} animationBegin={150} animationDuration={900} animationEasing="ease-out">
              {data.map((d, i) => (
                <Cell key={i} fill={d.untung < 0 ? 'var(--color-loss)' : 'var(--color-profit)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

function EmptyChart() {
  return <div className="flex h-[240px] items-center justify-center text-sm text-muted">Belum ada data.</div>;
}
