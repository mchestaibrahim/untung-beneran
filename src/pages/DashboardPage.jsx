import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, CheckCircle2, RefreshCw } from 'lucide-react';
// Fase 4: Recharts dimuat terpisah (ProfitBars), bukan bagian dari kode halaman Ringkasan.
const loadProfitBars = () => import('../components/dashboard/ProfitBars.jsx');
const ProfitBars = lazy(loadProfitBars);

// L5: selama potongan grafik dimuat, tampil kerangka setinggi grafik dengan sumbu & batang samar,
// bukan kotak kosong. Tinggi sama dengan grafik (260px) supaya tidak ada lompatan tata letak.
const GHOST_BARS = [38, 52, 30, 64, 48, 72, 44, 58, 36, 66, 50, 42, 60, 54];
function ChartSkeleton() {
  return (
    <div role="status" className="relative flex min-h-[260px] flex-1 flex-col">
      <span className="sr-only">Memuat grafik untung harian…</span>
      <div aria-hidden="true" className="flex flex-1 gap-3">
        <div className="flex w-10 flex-col justify-between py-1">
          {[0, 1, 2, 3].map((i) => <span key={i} className="ub-skel h-2.5 w-8 rounded" />)}
        </div>
        <div className="relative flex flex-1 items-end gap-1.5 border-b border-l border-line pb-px pl-1.5">
          {[25, 50, 75].map((t) => (
            <span key={t} className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${t}%` }} />
          ))}
          {GHOST_BARS.map((h, i) => <span key={i} className="ub-skel flex-1 rounded-t" style={{ height: `${h}%` }} />)}
        </div>
      </div>
      <div aria-hidden="true" className="ml-[3.25rem] mt-2 flex justify-between">
        {[0, 1, 2, 3].map((i) => <span key={i} className="ub-skel h-2.5 w-10 rounded" />)}
      </div>
    </div>
  );
}
import ChannelBreakdown from '../components/dashboard/ChannelBreakdown.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import ProfitPanel from '../components/dashboard/ProfitPanel.jsx';
import { DashboardSkeleton } from '../components/common/Skeleton.jsx';
import Reveal, { useInView } from '../components/common/Reveal.jsx';
import Money from '../components/common/Money.jsx';
import { formatRupiah } from '../utils/currency.js';
import { formatShortDate, toLocalISODate, sameDayPrevMonthCutoff, timeAgo } from '../utils/date.js';
import { businessHealth, calculateProfitMargin } from '../utils/calculations.js';
import { getWalletSummary } from '../services/walletService.js';
import MonthPicker, { thisMonth, shiftMonth, periodOfMonth, monthLabel, monthName } from '../components/common/MonthPicker.jsx';
import { listSales, saleNetProfit, saleGrossRevenue } from '../services/salesService.js';
import { listProducts } from '../services/productService.js';
import { friendlyError } from '../services/errorMessage.js';
import { useShortcut } from '../hooks/useShortcut.js';
import { useCatalog } from '../hooks/useCatalog.js';
import SaleForm from '../components/sales/SaleForm.jsx';
import DashboardTour, { isTourDone } from '../components/dashboard/DashboardTour.jsx';

const HEALTH = {
  sehat: { label: 'Sehat', tone: 'bg-profit/10 text-profit', desc: 'Margin ≥ 20%. Pertahankan!' },
  waspada: { label: 'Waspada', tone: 'bg-warning/10 text-warning', desc: 'Margin 10–20%. Perlu diperhatikan.' },
  bahaya: { label: 'Bahaya', tone: 'bg-loss/10 text-loss', desc: 'Margin < 10%. Tinjau harga & biaya.' },
};

export default function DashboardPage() {
  const { business } = useAuth();
  const [month, setMonth] = useState(thisMonth);
  const isCurrentMonth = month === thisMonth();
  const prevMonth = shiftMonth(month, -1);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [summary, setSummary] = useState(null);
  const [sales, setSales] = useState([]);
  // Penjualan bulan sebelumnya: untuk chip "vs bulan lalu" dan ringkasan saat bulan ini masih kosong.
  const [prevSales, setPrevSales] = useState([]);
  // Hanya diisi saat bulan ini belum ada penjualan: menentukan langkah awal mana yang sudah selesai.
  const [productCount, setProductCount] = useState(null);
  const [loadError, setLoadError] = useState(null);

  // Baru kembali dari mencatat penjualan: tampilkan "+Rp X" di Untung Bersih.
  // State router dibersihkan agar refresh tidak menampilkannya lagi.
  const location = useLocation();
  const navigate = useNavigate();
  // `at`: tiap simpan baru memasang ulang panel, jadi kilat (ub-flash) diputar lagi.
  const [justSaved, setJustSaved] = useState(() =>
    (location.state?.saved ? { ...location.state.saved, at: Date.now() } : null));
  useEffect(() => {
    if (location.state?.saved) navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [updatedAt, setUpdatedAt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  // Jam kecil untuk teks "Diperbarui X menit lalu" (tiap 30 detik, cukup untuk satuan menit).
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const refresh = async () => {
    setRefreshing(true);
    try { await load({ background: true }); } finally { setRefreshing(false); setNow(Date.now()); }
  };

  // background = true: muat ulang diam-diam (setelah mencatat penjualan), tanpa skeleton.
  const load = async ({ background = false } = {}) => {
    if (!background) setLoading(true);
    setLoadError(null);
    try {
      const period = periodOfMonth(month);
      const prevPeriod = periodOfMonth(prevMonth);
      const [sum, salesRows, prevRows] = await Promise.all([
        getWalletSummary(business.id, period),
        listSales(business.id, { from: period.start, to: period.end }),
        listSales(business.id, { from: prevPeriod.start, to: prevPeriod.end }),
      ]);
      setSummary(sum);
      setSales(salesRows);
      setPrevSales(prevRows);
      setUpdatedAt(Date.now());
      setProductCount(salesRows.length ? null : (await listProducts(business.id)).length);
    } catch (e) {
      // Ditampilkan inline lewat <LoadError>, bukan toast yang hilang sendiri.
      setLoadError(friendlyError(e, 'Data ringkasan belum bisa dimuat. Coba lagi sebentar lagi.'));
    } finally {
      setLoading(false);
      setLoadedOnce(true);
    }
  };

  useEffect(() => {
    if (business) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // id usaha, bukan objek: event auth tidak boleh memicu muat ulang (lihat mergeBusiness di AuthContext).
  }, [business?.id, month]);

  // K6: Catat Penjualan dibuka sebagai modal di sini, tanpa pindah halaman. Produk & kanal dari
  // cache bersama (dimuat duluan selama bulan berjalan, jadi modal terbuka seketika).
  const catalog = useCatalog(business?.id, { enabled: isCurrentMonth });
  const [showForm, setShowForm] = useState(false);
  const session = useRef({ net: 0, count: 0 });
  const openForm = () => {
    // Cadangan: kalau katalog belum siap / kosong, pakai rute lama yang menangani semua kasus.
    if (!catalog.ready || !catalog.products.length || !catalog.channels.length) {
      navigate('/penjualan?baru=1');
      return;
    }
    session.current = { net: 0, count: 0 };
    setShowForm(true);
  };
  const closeForm = () => {
    setShowForm(false);
    if (session.current.count) setJustSaved({ ...session.current, at: Date.now() });
  };
  const onSaleSaved = ({ net: saleNet }, { again }) => {
    session.current = { net: session.current.net + saleNet, count: session.current.count + 1 };
    load({ background: true });
    if (!again) closeForm();
  };

  // Shortcut "N" = Catat Penjualan (hanya bulan berjalan, dan hanya kalau sudah ada produk).
  useShortcut('n', openForm, {
    enabled: isCurrentMonth && loadedOnce && !loading && !loadError && productCount !== 0 && !showForm,
  });
  const [tourOpen, setTourOpen] = useState(() => !isTourDone(business?.id));
  // F2: tunda tur ~3,8 dtk setelah mount, supaya toast sukses login (±3,5 dtk) dan banner demo
  // tidak bertabrakan dengan kartu tur langkah 1 persis saat pengguna baru butuh orientasi tenang.
  const [tourReady, setTourReady] = useState(false);
  useEffect(() => {
    if (isTourDone(business?.id)) return undefined;
    const t = setTimeout(() => setTourReady(true), 3800);
    return () => clearTimeout(t);
  }, [business?.id]);
  // H7: ← / → ganti bulan, dalam rentang yang sama dengan MonthPicker (12 bulan ke belakang).
  const minMonth = shiftMonth(thisMonth(), -12);
  useShortcut('arrowleft', () => setMonth(prevMonth), { enabled: loadedOnce && !showForm && month > minMonth });
  useShortcut('arrowright', () => setMonth(shiftMonth(month, 1)), { enabled: loadedOnce && !showForm && !isCurrentMonth });

  // Muat pertama: kerangka penuh. Ganti bulan: header + pemilih bulan tetap, hanya isi yang berkerangka.
  if (loading && !loadedOnce) return <DashboardSkeleton />;

  const hasSales = sales.length > 0;
  const needsProduct = !loadError && !hasSales && productCount === 0;
  // Aksi utama mengikuti tahap pengguna: akun baru tanpa produk tidak bisa mencatat penjualan.
  const primary = needsProduct
    ? { to: '/produk', label: 'Tambah Produk' }
    : { to: '/penjualan?baru=1', label: 'Catat Penjualan' };
  // Penjualan hanya dicatat untuk bulan berjalan; saat melihat bulan lalu tombolnya nonaktif.
  const canAct = isCurrentMonth || needsProduct;

  const gross = sales.reduce((s, r) => s + saleGrossRevenue(r), 0);
  // Untung dari penjualan saja (sebelum biaya operasional): dipakai untuk margin,
  // rata-rata per hari, pembagian per kanal, dan grafik tren — semuanya per-transaksi,
  // jadi biaya operasional bulanan yang berupa lump-sum tidak masuk ke sini.
  const salesNet = sales.reduce((s, r) => s + saleNetProfit(r), 0);
  // Untung bersih "beneran" bulan ini: setelah biaya operasional. Angka inilah yang
  // tampil sebagai headline dan jadi dasar pembagian untung (sumber: wallet_summary,
  // sama dengan halaman Dompet). Sebelum ringkasan termuat, pakai salesNet sebagai perkiraan.
  const net = summary ? Number(summary.net_profit) : salesNet;
  // Margin tetap "omzet -> untung penjualan" (bukan setelah biaya operasional), karena
  // biaya operasional tidak proporsional terhadap omzet.
  const margin = calculateProfitMargin(salesNet, gross);
  const health = HEALTH[businessHealth(margin)];
  // Perbandingan setara (M2). Bulan berjalan masih separuh jalan, jadi membandingkannya
  // dengan SELURUH bulan lalu tidak adil (awal bulan hampir selalu "Turun"). Untuk bulan
  // berjalan, potong bulan lalu sampai tanggal yang sama (1–10 Nov vs 1–10 Des). Untuk bulan
  // yang sudah lewat, bandingkan bulan penuh vs bulan penuh.
  //
  // Yang ditampilkan: untung RATA-RATA PER HARI (bahasa pemilik warung, dan tetap adil walau bulan
  // berjalan baru 10 hari). Rentang setara jadi keterangan kecil. Kalau rentang setara kosong tapi
  // bulan lalu punya data, pembandingnya rata-rata seluruh bulan lalu.
  const sumNet = (rows) => rows.reduce((s, r) => s + saleNetProfit(r), 0);
  const prevDays = new Date(...prevMonth.split('-').map(Number), 0).getDate();
  const daysElapsed = isCurrentMonth ? new Date().getDate() : new Date(...month.split('-').map(Number), 0).getDate();
  let cmpRows = prevSales;
  let cmpDays = prevDays;
  let rangeLabel = monthName(prevMonth);
  if (isCurrentMonth) {
    // Hari yang sama di bulan lalu, dibatasi akhir bulan (31 Des -> 30 Nov). Lihat helper-nya.
    const cutoff = sameDayPrevMonthCutoff(toLocalISODate(), prevMonth);
    const sameRange = prevSales.filter((r) => r.transaction_date <= cutoff);
    if (sameRange.length > 0) {
      cmpRows = sameRange;
      cmpDays = Number(cutoff.slice(8));
      rangeLabel = `1–${cmpDays} ${monthName(prevMonth).slice(0, 3)}`;
    }
  }
  // Rata-rata per hari dibandingkan apple-to-apple: untung penjualan di kedua sisi
  // (biaya operasional bulanan tidak dibagi rata ke hari).
  const avgNow = salesNet / Math.max(1, daysElapsed);
  const prevAvg = sumNet(cmpRows) / Math.max(1, cmpDays);
  const comparison = {
    hasData: cmpRows.length > 0,
    prevName: monthName(prevMonth),
    avgNow,
    prevAvg,
    // Keterangan rentang: "1–10 Des vs 1–10 Nov" (setara) atau "seluruh November" (cadangan).
    detail: isCurrentMonth && cmpRows !== prevSales
      ? `1–${daysElapsed} ${monthName(month).slice(0, 3)} vs ${rangeLabel}`
      : `dibanding rata-rata seluruh ${monthName(prevMonth)}`,
  };

  // Kanal penyumbang untung terbesar bulan ini (mengisi panel hijau dengan jawaban, bukan ruang kosong).
  const byChannel = {};
  for (const r of sales) {
    const name = r.sales_channels?.name || 'Kanal';
    byChannel[name] = (byChannel[name] || 0) + saleNetProfit(r);
  }
  const [topName, topNet] = Object.entries(byChannel).sort((a, b) => b[1] - a[1])[0] || [];
  const topChannel = topName && topNet > 0 ? { name: topName, net: topNet } : null;

  // Tren untung harian sampai hari ini (bulan berjalan) atau akhir bulan (bulan lalu).
  // Hari tanpa penjualan = 0, supaya hari sepi terlihat, bukan hilang dari grafik.
  const perDate = {};
  for (const r of sales) {
    const d = r.transaction_date;
    if (!perDate[d]) perDate[d] = { omzet: 0, untung: 0 };
    perDate[d].omzet += saleGrossRevenue(r);
    perDate[d].untung += saleNetProfit(r);
  }
  const period = periodOfMonth(month);
  const lastDay = isCurrentMonth ? toLocalISODate() : period.end;
  const trendData = [];
  for (let dt = new Date(`${period.start}T00:00:00`); toLocalISODate(dt) <= lastDay; dt.setDate(dt.getDate() + 1)) {
    const iso = toLocalISODate(dt);
    const row = perDate[iso] || { omzet: 0, untung: 0 };
    trendData.push({ tanggal: formatShortDate(iso), omzet: row.omzet, untung: row.untung });
  }

  const ctaContent = <><Plus size={18} aria-hidden="true" /> {primary.label}</>;

  return (
    // pb-24 di HP: ruang untuk tombol "Catat Penjualan" yang menempel di bawah layar.
    <div className="space-y-6 pb-24 sm:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {/* Nama usaha sudah ada di sidebar desktop; di sini hanya untuk HP. */}
          <p className="truncate text-sm font-medium text-muted lg:hidden">{business?.business_name}</p>
          <h1 className="sr-only">Ringkasan {monthLabel(month)}</h1>
          {/* Pemilih bulan sekaligus judul halaman. */}
          <div className="-ml-3 mt-0.5">
            <MonthPicker value={month} onChange={setMonth} size="lg" id="dashboard-month" />
          </div>
          {/* Status kesehatan + kapan angka terakhir diambil (H1), satu baris. */}
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            {hasSales && !loading && (
              <>
                <span className={`ub-pill ${health.tone}`}>
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" /> {health.label}
                </span>
                <span className="hidden text-sm sm:inline">{health.desc}</span>
              </>
            )}
            {updatedAt && (
              <span className="flex items-center gap-x-1">
                <span aria-live="polite">{refreshing ? 'Memperbarui…' : `Diperbarui ${timeAgo(updatedAt, now)}`}</span>
                <button type="button" onClick={() => refresh()} disabled={refreshing}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 font-semibold text-brand-strong hover:bg-white disabled:opacity-60">
                  <RefreshCw size={14} aria-hidden="true" className={refreshing ? 'animate-spin motion-reduce:animate-none' : ''} />
                  Muat ulang
                </button>
              </span>
            )}
          </div>
        </div>
        {/* Aksi utama. Di HP diganti tombol menempel di bawah (lihat akhir halaman). */}
        {canAct ? (
          needsProduct ? (
            <Link to={primary.to} className="ub-btn-primary hidden shrink-0 sm:inline-flex">{ctaContent}</Link>
          ) : (
            <button type="button" onClick={openForm} data-tour="record" className="ub-btn-primary hidden shrink-0 sm:inline-flex"
              title="Catat Penjualan (tombol N)" aria-keyshortcuts="n" aria-haspopup="dialog">
              {ctaContent}
              {/* F6: hint shortcut tampil sejak sm: (tombolnya juga sm:), bukan baru di lg:, agar
                  pengguna desktop berjendela sempit tetap menemukan sinyal tercepat di aplikasi. */}
              <kbd aria-hidden="true" className="ml-1 hidden rounded border border-white/40 px-1.5 text-xs font-semibold leading-5 sm:inline">N</kbd>
            </button>
          )
        ) : (
          <span className="hidden shrink-0 text-right text-sm text-muted sm:block">
            Melihat {monthLabel(month)}.<br />
            <button type="button" onClick={() => setMonth(thisMonth())}
              className="inline-flex min-h-[44px] items-center font-semibold text-brand hover:underline">
              Kembali ke {monthName(thisMonth())}
            </button>
          </span>
        )}
      </div>

      {loading ? (
        <DashboardSkeleton withHeader={false} />
      ) : loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : !hasSales ? (
        <>
          {/* Awal bulan berjalan masih kosong: ringkasan bulan lalu tetap terlihat di atas langkah awal. */}
          {isCurrentMonth && prevSales.length > 0 && (
            <PrevMonthSummary label={monthLabel(prevMonth)} net={sumNet(prevSales)}
              gross={prevSales.reduce((s, r) => s + saleGrossRevenue(r), 0)}
              count={prevSales.length} onOpen={() => setMonth(prevMonth)} />
          )}
          {isCurrentMonth ? (
            <EmptyDashboard productCount={productCount} />
          ) : (
            <section className="ub-card p-5 sm:p-6">
              <h2 className="text-[1.375rem] font-bold leading-tight">Tidak ada penjualan di {monthLabel(month)}</h2>
              <p className="mt-1 text-sm text-muted">Pilih bulan lain di atas, atau kembali ke bulan berjalan.</p>
            </section>
          )}
        </>
      ) : (
      <>

      {/* Satu panel memimpin halaman: untung bersih bulan ini, lalu ke mana untung itu dibagi. */}
      <Reveal soft>
        <ProfitPanel key={justSaved?.at || 'panel'} net={net} gross={gross} margin={margin} summary={summary} business={business}
          justSaved={isCurrentMonth ? justSaved : null} comparison={comparison} monthTitle={monthName(month)}
          topChannel={topChannel} spark={trendData.slice(-14).map((d) => d.untung)}
          canRecord={isCurrentMonth} />
      </Reveal>

      {/* Status "Sehat" cukup lewat pill di header. Banner hanya muncul saat perlu tindakan. */}
      {health.label !== 'Sehat' && (
        <div className={`ub-card flex flex-wrap items-center justify-between gap-3 p-4 ${health.tone.split(' ')[0]}`}>
          <p className="text-sm text-ink">
            <span className="font-bold">Kesehatan usaha: {health.label}.</span> {health.desc}
          </p>
          <Link to="/kanal" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Cek biaya kanal <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Rincian kanal = temuan utama produk, diberi kolom lebih lebar dari grafik tren. */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Reveal soft className="lg:col-span-3"><ChannelBreakdown sales={sales} /></Reveal>

        {/* flex-col + flex-1: grafik mengisi tinggi kartu agar sejajar dengan kartu kanal di desktop. */}
        <Reveal soft delay={120} className="ub-card flex flex-col p-5 lg:col-span-2">
          <h2 className="text-[1.375rem] font-bold leading-tight">Untung Harian</h2>
          <p className="text-xs text-muted">
            Bar = untung bersih per hari{isCurrentMonth ? ' sampai hari ini' : ''}. Hari tanpa penjualan = Rp 0. Omzet ada di keterangan saat bar disentuh.
          </p>
          {trendData.length === 0 ? <EmptyChart /> : <DailyProfitChart data={trendData} />}
        </Reveal>
      </div>

      {/* Transaksi terbaru: angka hijau diberi label "untung" agar tidak dibaca sebagai omzet. */}
      <Reveal soft className="ub-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[1.375rem] font-bold leading-tight">Transaksi Terbaru</h2>
          <Link to="/penjualan" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand hover:underline">Lihat semua</Link>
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
                  <span className="block text-xs text-muted">{untung < 0 ? 'rugi' : 'untung'}</span>
                  <Money value={untung} signed className="font-bold" />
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
        {canAct ? (
          needsProduct ? (
            <Link to={primary.to} className="ub-btn-primary w-full py-3">{ctaContent}</Link>
          ) : (
            <button type="button" onClick={openForm} data-tour="record" className="ub-btn-primary w-full py-3" aria-haspopup="dialog">{ctaContent}</button>
          )
        ) : (
          // F11: beri alasan tombol berganti fungsi — di HP konteks "Melihat [bulan]" tidak terlihat
          // (hanya ada di versi desktop), jadi tombolnya seperti berganti tanpa sebab.
          <>
            <p className="mb-1.5 text-center text-xs text-muted">Kamu sedang melihat {monthLabel(month)}.</p>
            <button type="button" onClick={() => setMonth(thisMonth())} className="ub-btn-secondary w-full py-3">
              Kembali ke {monthLabel(thisMonth())}
            </button>
          </>
        )}
      </div>

      {showForm && (
        <SaleForm businessId={business.id} products={catalog.products} channels={catalog.channels}
          recentSales={[...sales, ...prevSales]} onClose={closeForm} onSaved={onSaleSaved} />
      )}

      {/* H10: tur 3 langkah, sekali per usaha, hanya saat panel untung sudah tampil. */}
      {/* F2: tourReady menunda kemunculan sampai toast/banner login mereda. */}
      {tourOpen && tourReady && isCurrentMonth && !loading && sales.length > 0 && !showForm && (
        <DashboardTour businessId={business.id} onDone={() => setTourOpen(false)} />
      )}
    </div>
  );
}

// Tanggal 1 / awal bulan: bulan berjalan belum ada penjualan, tapi bulan lalu ada.
function PrevMonthSummary({ label, net, gross, count, onOpen }) {
  const loss = net < 0;
  return (
    <section className="ub-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6" aria-labelledby="prev-month-title">
      <div className="min-w-0">
        <h2 id="prev-month-title" className="text-sm font-semibold text-muted">Ringkasan {label}</h2>
        <p className={`mt-1 text-3xl font-extrabold tracking-[-0.03em] ${loss ? 'text-loss' : 'text-profit'}`}>
          {loss ? 'Rugi ' : ''}<Money value={net} abs />
        </p>
        <p className="mt-1 text-sm text-muted">
          {loss ? 'rugi' : 'untung'} bersih dari omzet <span className="tabular-nums">{formatRupiah(gross)}</span>, {count} transaksi
        </p>
      </div>
      <button type="button" onClick={onOpen} className="ub-btn-secondary min-h-[44px]">
        Lihat {label} <ArrowRight size={16} aria-hidden="true" />
      </button>
    </section>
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
      <h2 id="empty-title" className="text-[1.375rem] font-bold leading-tight">
        {hasProduct ? 'Belum ada penjualan bulan ini' : 'Mulai hitung untung asli usahamu'}
      </h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Setelah penjualan tercatat, di sini muncul untung bersih per kanal setelah komisi,
        Gaji Aman yang masih boleh kamu ambil, dan dana cadangan usaha.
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
                  <Link to={s.to} className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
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
      <h2 className="text-[1.375rem] font-bold leading-tight">Data belum bisa dimuat</h2>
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
  // Mulai unduh library grafik sejak kartu ini terpasang, supaya siap saat digulir ke sini.
  useEffect(() => { loadProfitBars(); }, []);
  const animate = typeof window !== 'undefined'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Ringkasan untuk pembaca layar: total, hari terbaik, jumlah hari rugi.
  const total = data.reduce((s, d) => s + d.untung, 0);
  const best = data.reduce((b, d) => (d.untung > b.untung ? d : b), data[0]);
  const lossDays = data.filter((d) => d.untung < 0).length;
  const summary = `Untung bersih harian, ${data.length} hari. Total ${formatRupiah(total)}.`
    + (best.untung > 0 ? ` Hari terbaik ${best.tanggal}, ${formatRupiah(best.untung)}.` : '')
    + (lossDays ? ` ${lossDays} hari rugi.` : ' Tidak ada hari rugi.');

  // Fase 3: data yang sama sebagai tabel, untuk pembaca layar, zoom besar, atau yang lebih suka angka.
  const [asTable, setAsTable] = useState(false);
  const toggle = (
    <button type="button" onClick={() => setAsTable((v) => !v)} aria-pressed={asTable}
      className="mt-2 inline-flex min-h-[44px] items-center self-start rounded-lg px-2 text-sm font-semibold text-brand hover:bg-canvas">
      {asTable ? 'Lihat sebagai grafik' : 'Lihat sebagai tabel'}
    </button>
  );
  if (asTable) {
    return (
      <>
        {toggle}
        <div className="mt-1 max-h-[260px] flex-1 overflow-auto rounded-lg border border-line" tabIndex={0}
          role="region" aria-label="Tabel untung harian">
          <table className="w-full text-sm">
            <caption className="sr-only">{summary}</caption>
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-line text-left text-xs text-muted">
                <th scope="col" className="px-3 py-2 font-semibold">Tanggal</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Untung bersih</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Omzet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((d) => (
                <tr key={d.tanggal}>
                  <th scope="row" className="px-3 py-2 text-left font-medium text-ink">{d.tanggal}</th>
                  <td className="px-3 py-2 text-right">
                    <Money value={d.untung} signed className="font-semibold" />
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-muted">{formatRupiah(d.omzet)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  return (
    <>
    {toggle}
    {/* Tinggi tetap (min-h 260px) sejak awal, jadi kerangka -> grafik tidak menggeser tata letak. */}
    <div ref={ref} className="mt-1 flex min-h-[260px] flex-1 flex-col" role="img" aria-label={summary}>
      {inView && (
        <Suspense fallback={<ChartSkeleton />}>
          <ProfitBars data={data} animate={animate} />
        </Suspense>
      )}
    </div>
    </>
  );
}

function EmptyChart() {
  return <div className="flex h-[240px] items-center justify-center text-sm text-muted">Belum ada data.</div>;
}
