import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet, TrendingUp, PiggyBank, Coins, Package, Receipt, ArrowRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext.jsx';
import StatCard from '../components/common/StatCard.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { formatRupiah } from '../utils/currency.js';
import { businessHealth, calculateProfitMargin } from '../utils/calculations.js';
import { getWalletSummary, currentPeriod } from '../services/walletService.js';
import { listSales, saleNetProfit, saleGrossRevenue } from '../services/salesService.js';

const HEALTH = {
  sehat: { label: 'Sehat', tone: 'bg-profit/10 text-profit', desc: 'Margin ≥ 20%. Pertahankan!' },
  waspada: { label: 'Waspada', tone: 'bg-warning/10 text-warning', desc: 'Margin 10–20%. Perlu diperhatikan.' },
  bahaya: { label: 'Bahaya', tone: 'bg-loss/10 text-loss', desc: 'Margin < 10%. Tinjau harga & biaya.' },
};

export default function DashboardPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [sales, setSales] = useState([]);

  useEffect(() => {
    if (!business) return;
    (async () => {
      setLoading(true);
      try {
        const period = currentPeriod();
        const [sum, salesRows] = await Promise.all([
          getWalletSummary(business.id, period),
          listSales(business.id, { from: period.start, to: period.end }),
        ]);
        setSummary(sum);
        setSales(salesRows);
      } catch (e) {
        toast.error(`Gagal memuat data: ${e.message || 'periksa koneksi internet'}`);
      } finally {
        setLoading(false);
      }
    })();
  }, [business]);

  if (loading) return <div className="py-16"><Spinner /></div>;

  const gross = sales.reduce((s, r) => s + saleGrossRevenue(r), 0);
  const net = sales.reduce((s, r) => s + saleNetProfit(r), 0);
  const margin = calculateProfitMargin(net, gross);
  const health = HEALTH[businessHealth(margin)];

  // untung per kanal
  const perChannel = {};
  for (const r of sales) {
    const name = r.sales_channels?.name || 'Lainnya';
    perChannel[name] = (perChannel[name] || 0) + saleNetProfit(r);
  }
  const channelData = Object.entries(perChannel).map(([name, untung]) => ({ name, untung }));

  // tren per tanggal
  const perDate = {};
  for (const r of [...sales].reverse()) {
    const d = r.transaction_date;
    if (!perDate[d]) perDate[d] = { tanggal: d.slice(5), omzet: 0, untung: 0 };
    perDate[d].omzet += saleGrossRevenue(r);
    perDate[d].untung += saleNetProfit(r);
  }
  const trendData = Object.values(perDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Halo, {business?.business_name} 👋</h1>
          <p className="text-sm text-muted">Ringkasan bulan ini.</p>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${health.tone}`}>
          Status: {health.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Omzet" value={formatRupiah(gross)} icon={Coins} tone="primary" />
        <StatCard label="Untung Bersih" value={formatRupiah(net)} icon={TrendingUp} tone={net >= 0 ? 'profit' : 'loss'} />
        <StatCard label="Gaji Aman Diambil" value={formatRupiah(summary?.safe_salary ?? 0)} icon={PiggyBank} tone="secondary" />
        <StatCard label="Dana Cadangan" value={formatRupiah(summary?.reserve_fund ?? 0)} icon={Wallet} tone="warning" />
      </div>

      <div className={`ub-card p-4 ${health.tone.split(' ')[0]}`}>
        <p className="text-sm font-medium text-ink">Kesehatan usaha: <span className="font-bold">{health.label}</span></p>
        <p className="text-sm text-muted">{health.desc} · Margin saat ini {(margin * 100).toFixed(1)}%</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="ub-card p-5">
          <h2 className="font-semibold">Untung per Kanal</h2>
          {channelData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={channelData} margin={{ top: 16, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f5" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7785' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7785' }} tickFormatter={(v) => `${v / 1000}rb`} />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Bar dataKey="untung" fill="#1CA7A6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="ub-card p-5">
          <h2 className="font-semibold">Tren Omzet & Untung</h2>
          {trendData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData} margin={{ top: 16, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f5" />
                <XAxis dataKey="tanggal" tick={{ fontSize: 12, fill: '#6B7785' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7785' }} tickFormatter={(v) => `${v / 1000}rb`} />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Line type="monotone" dataKey="omzet" stroke="#0B3C5D" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="untung" stroke="#2E9E5B" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        <QuickAction to="/produk" icon={Package} label="Tambah Produk" />
        <QuickAction to="/penjualan" icon={Receipt} label="Catat Penjualan" />
        <QuickAction to="/dompet" icon={Wallet} label="Lihat Dompet Usaha" />
      </div>

      {/* Transaksi terbaru */}
      <div className="ub-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Transaksi Terbaru</h2>
          <Link to="/penjualan" className="text-sm font-medium text-secondary">Lihat semua</Link>
        </div>
        {sales.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Belum ada transaksi bulan ini.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {sales.slice(0, 5).map((r) => {
              const untung = saleNetProfit(r);
              return (
                <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium">{r.products?.name || 'Produk'} × {r.quantity}</p>
                    <p className="text-xs text-muted">{r.sales_channels?.name} · {r.transaction_date}</p>
                  </div>
                  <span className={`font-semibold ${untung >= 0 ? 'text-profit' : 'text-loss'}`}>
                    {formatRupiah(untung)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function QuickAction({ to, icon: Icon, label }) {
  return (
    <Link to={to} className="ub-card flex items-center justify-between p-4 hover:border-secondary">
      <span className="flex items-center gap-3 font-medium">
        <span className="rounded-xl bg-secondary/10 p-2 text-secondary"><Icon size={18} /></span>
        {label}
      </span>
      <ArrowRight size={18} className="text-muted" />
    </Link>
  );
}
function EmptyChart() {
  return <div className="flex h-[240px] items-center justify-center text-sm text-muted">Belum ada data.</div>;
}
