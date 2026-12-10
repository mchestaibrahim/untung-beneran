import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Search, Receipt, Download, ListPlus, Pencil } from 'lucide-react';
import { scheduleDelete, isPendingDelete, UNDO_MS } from '../services/deferredDelete.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PageSkeleton } from '../components/common/Skeleton.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { formatRupiah } from '../utils/currency.js';
import { toCsv } from '../utils/csv.js';
import Money from '../components/common/Money.jsx';
import SaleForm, { formatLongDate } from '../components/sales/SaleForm.jsx';
import BulkSaleForm from '../components/sales/BulkSaleForm.jsx';
import DatePicker from '../components/common/DatePicker.jsx';
import MonthPicker, { thisMonth, periodOfMonth } from '../components/common/MonthPicker.jsx';
import { useShortcut } from '../hooks/useShortcut.js';
import { primeCatalog } from '../hooks/useCatalog.js';
import { toLocalISODate, currentPeriod } from '../utils/date.js';
import { friendlyError } from '../services/errorMessage.js';
import { listProducts } from '../services/productService.js';
import { listChannels } from '../services/channelService.js';
import { listSales, deleteSale, saleNetProfit, saleGrossRevenue } from '../services/salesService.js';

const today = () => toLocalISODate();

// H7: ekspor riwayat yang sedang tampil (ikut filter) sebagai CSV. Rincian biaya dari snapshot,
// dengan rumus yang sama seperti saleNetProfit, jadi kolom Untung bersih = Omzet − semua biaya.
function exportSalesCsv(sales, { from, to }) {
  const n = (v) => Number(v) || 0;
  const rows = [...sales].reverse().map((s) => {
    const qty = n(s.quantity);
    const price = n(s.selling_price_snapshot);
    return [
      s.transaction_date, s.products?.name || 'Produk', s.sales_channels?.name || '', qty, price,
      saleGrossRevenue(s), n(s.hpp_snapshot) * qty, Math.round(n(s.commission_snapshot) * price) * qty,
      n(s.packaging_cost_snapshot) * qty, n(s.seller_promotion_snapshot) * qty, saleNetProfit(s), s.notes || '',
    ];
  });
  const csv = toCsv(['Tanggal', 'Produk', 'Kanal', 'Jumlah', 'Harga jual', 'Omzet', 'Modal bahan',
    'Komisi', 'Kemasan', 'Promo', 'Untung bersih', 'Catatan'], rows);
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `penjualan-${from || 'awal'}_${to || today()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
// Rentang cepat untuk filter riwayat. "Semua" = tanpa batas tanggal.
const datePresets = () => {
  const now = new Date();
  const t = toLocalISODate(now);
  return [
    { label: 'Semua', from: '', to: '' },
    { label: 'Hari ini', from: t, to: t },
    { label: '7 hari terakhir', from: toLocalISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)), to: t },
    { label: 'Bulan ini', from: currentPeriod(now).start, to: t },
  ];
};
export default function SalesPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [channels, setChannels] = useState([]);
  const [sales, setSales] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filters, setFilters] = useState({ from: '', to: '', channelId: '', search: '' });

  // H6: kelompokkan riwayat per hari dengan subtotal untung harian. `sales` sudah urut
  // terbaru dulu dari server, jadi urutan grup dan urutan transaksi dalam grup ikut terjaga.
  const salesByDay = useMemo(() => {
    const groups = [];
    const index = new Map();
    for (const s of sales) {
      const key = s.transaction_date;
      let g = index.get(key);
      if (!g) { g = { date: key, items: [], subtotal: 0 }; index.set(key, g); groups.push(g); }
      g.items.push(s);
      g.subtotal += saleNetProfit(s);
    }
    return groups;
  }, [sales]);

  const loadRefs = async () => {
    const [pr, ch] = await Promise.all([listProducts(business.id), listChannels(business.id)]);
    setProducts(pr); setChannels(ch);
    primeCatalog(business.id, { products: pr, channels: ch }); // dipakai ulang form di Ringkasan
  };
  const loadSales = async () => {
    const rows = await listSales(business.id, {
      from: filters.from || undefined, to: filters.to || undefined,
      channelId: filters.channelId || undefined, search: filters.search || undefined,
    });
    // Baris yang sedang menunggu dihapus (masih bisa diurungkan) tidak ditampilkan lagi.
    setSales(rows.filter((r) => !isPendingDelete(r.id)));
  };

  // Bergantung pada id usaha, bukan objek `business`: event auth (refresh token, fokus tab) tidak
  // boleh memuat ulang halaman, apalagi mengganti halaman dengan skeleton dan menutup form yang terbuka.
  // Skeleton hanya saat belum ada data sama sekali.
  const businessId = business?.id;
  const loadedOnce = useRef(false);
  useEffect(() => {
    if (!businessId) return;
    (async () => {
      if (!loadedOnce.current) setLoading(true);
      try { await loadRefs(); await loadSales(); } finally { loadedOnce.current = true; setLoading(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);
  useEffect(() => { if (businessId) loadSales(); /* eslint-disable-next-line */ }, [filters]);

  // Dari tombol "Catat Penjualan" di dashboard (/penjualan?baru=1): langsung buka form.
  // Parameter dihapus agar refresh / tombol back tidak membuka form lagi.
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  // Dibuka dari dashboard: setelah selesai, kembali ke dashboard agar pemilik melihat untungnya bertambah.
  const fromDashboard = useRef(false);
  // Total untung & jumlah transaksi yang dicatat di sesi form ini (bisa lebih dari satu lewat "Simpan & catat lagi").
  const session = useRef({ net: 0, count: 0 });
  useEffect(() => {
    if (loading || params.get('baru') !== '1') return;
    if (products.length && channels.length) {
      fromDashboard.current = true;
      session.current = { net: 0, count: 0 };
      setShowForm(true);
    }
    setParams({}, { replace: true });
  }, [loading, params, products.length, channels.length, setParams]);

  const finishForm = () => {
    setShowForm(false);
    if (fromDashboard.current) {
      fromDashboard.current = false;
      const saved = session.current.count ? { ...session.current } : null;
      navigate('/dashboard', { state: saved ? { saved } : null });
    }
  };
  const onSaved = ({ net }, { again }) => {
    session.current = { net: session.current.net + net, count: session.current.count + 1 };
    loadSales();
    if (!again) finishForm();
  };

  // H3: hapus langsung hilang dari daftar, dengan "Urungkan" selama UNDO_MS. Panggilan hapus ke
  // server baru dikirim setelah waktunya habis (deferredDelete), jadi urungkan = tidak pernah terhapus.
  const removeSale = (s) => {
    setSales((list) => list.filter((x) => x.id !== s.id));
    const undo = scheduleDelete(s.id, () => deleteSale(s.id), {
      onError: (e) => { toast.error(friendlyError(e, 'Transaksi belum terhapus. Coba lagi.')); loadSales(); },
    });
    toast.undo(`Transaksi ${s.products?.name || 'produk'} × ${s.quantity} dihapus.`, () => { undo(); loadSales(); }, UNDO_MS);
  };

  // H3: ubah transaksi yang sudah tercatat, tanpa hapus lalu catat ulang.
  const [editing, setEditing] = useState(null);

  const canRecord = products.length > 0 && channels.length > 0;
  const [showBulk, setShowBulk] = useState(false);
  const openForm = () => { session.current = { net: 0, count: 0 }; setShowForm(true); };
  // Shortcut "N" = buka form Catat Penjualan.
  useShortcut('n', openForm, { enabled: !loading && canRecord && !showForm && !editing });
  // H7: "/" = langsung ke kotak Cari.
  useShortcut('/', () => document.getElementById('filter-search')?.focus(), { enabled: !loading && !showForm && !editing });

  // Filter yang tepat satu bulan penuh (atau bulan berjalan s.d. hari ini) ditampilkan di "Per bulan".
  const filterMonth = (() => {
    if (!filters.from.endsWith('-01')) return null;
    const k = filters.from.slice(0, 7);
    const p = periodOfMonth(k);
    return filters.to === p.end || (k === thisMonth() && filters.to === today()) ? k : null;
  })();

  if (loading) return <PageSkeleton variant="list" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Penjualan</h1>
          <p className="text-sm text-muted">Input cepat, untung langsung terhitung.</p>
        </div>
        <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setShowBulk(true)} disabled={!canRecord}
          className="ub-btn-secondary min-h-[44px]" title="Catat banyak penjualan sekaligus, mis. di akhir hari">
          <ListPlus size={18} aria-hidden="true" /> Rekap harian
        </button>
        <button type="button" onClick={() => exportSalesCsv(sales, filters)} disabled={!sales.length}
          className="ub-btn-secondary min-h-[44px]" title="Unduh riwayat yang sedang tampil (ikut filter)">
          <Download size={18} aria-hidden="true" /> Unduh CSV
        </button>
        <button type="button" onClick={openForm} disabled={!canRecord} className="ub-btn-primary min-h-[44px]"
          title="Catat Penjualan (tombol N)" aria-keyshortcuts="n">
          <Plus size={18} aria-hidden="true" /> Catat Penjualan
          <kbd aria-hidden="true" className="ml-1 hidden rounded border border-white/40 px-1.5 text-xs font-semibold leading-5 lg:inline">N</kbd>
        </button>
        </div>
      </div>

      {(!products.length || !channels.length) && (
        <p className="ub-card p-4 text-sm text-muted">Tambahkan minimal 1 produk dan 1 kanal dulu.</p>
      )}

      {/* Filter. K8: rentang yang paling sering dipakai bisa dipilih satu ketukan. */}
      <div className="ub-card flex flex-wrap items-end gap-3 p-4">
        <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Rentang cepat">
          {datePresets().map((p) => {
            const active = filters.from === p.from && filters.to === p.to;
            return (
              <button key={p.label} type="button" aria-pressed={active}
                onClick={() => setFilters((f) => ({ ...f, from: p.from, to: p.to }))}
                className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                  active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:bg-canvas'}`}>
                {p.label}
              </button>
            );
          })}
        </div>
        {/* H6: satu bulan penuh lewat MonthPicker (bulan berjalan: sampai hari ini). */}
        <div><span id="filter-month-label" className="ub-label text-xs">Per bulan</span>
          <MonthPicker id="filter-month" value={filterMonth || thisMonth()}
            onChange={(k) => { const p = periodOfMonth(k); setFilters((f) => ({ ...f, from: p.start, to: p.end > today() ? today() : p.end })); }} />
        </div>
        {/* H2: pemilih tanggal berbahasa Indonesia, bukan dd/mm/yyyy bawaan browser. */}
        <div className="min-w-[13rem]"><label htmlFor="filter-from" className="ub-label text-xs">Dari</label>
          <DatePicker id="filter-from" label="Dari tanggal" size="sm" clearable placeholder="Semua tanggal"
            value={filters.from} max={filters.to || today()} onChange={(v) => setFilters((f) => ({ ...f, from: v }))} /></div>
        <div className="min-w-[13rem]"><label htmlFor="filter-to" className="ub-label text-xs">Sampai</label>
          <DatePicker id="filter-to" label="Sampai tanggal" size="sm" clearable placeholder="Hari ini"
            value={filters.to} min={filters.from || undefined} max={today()} onChange={(v) => setFilters((f) => ({ ...f, to: v }))} /></div>
        <div><label htmlFor="filter-channel" className="ub-label text-xs">Kanal</label>
          <select id="filter-channel" className="ub-input py-2" value={filters.channelId} onChange={(e) => setFilters((f) => ({ ...f, channelId: e.target.value }))}>
            <option value="">Semua</option>
            {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div className="flex-1 min-w-[160px]"><label htmlFor="filter-search" className="ub-label text-xs">Cari</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input id="filter-search" type="search" className="ub-input py-2 pl-9" placeholder="Produk / catatan  ( / )"
              aria-keyshortcuts="/"
              value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} />
          </div></div>
      </div>

      {/* Riwayat */}
      {sales.length === 0 ? (
        <div className="ub-card p-10 text-center">
          <Receipt className="mx-auto text-muted" size={32} aria-hidden="true" />
          <p className="mt-3 text-sm text-muted">Belum ada transaksi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {salesByDay.map((group) => (
            <div key={group.date} className="ub-card overflow-hidden">
              {/* H6: kepala hari + subtotal untung harian */}
              <div className="flex items-center justify-between gap-3 border-b border-line bg-ink/[0.03] px-4 py-2.5">
                <p className="text-sm font-semibold text-ink">{formatLongDate(group.date)}</p>
                <p className="text-right text-xs text-muted">
                  untung hari ini{' '}
                  <Money value={group.subtotal} signed className="font-semibold" />
                </p>
              </div>
              <div className="divide-y divide-line">
                {group.items.map((s) => {
                  const untung = saleNetProfit(s);
                  return (
                    <div key={s.id} className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{s.products?.name || 'Produk'} × {s.quantity}</p>
                        <p className="text-xs text-muted">{s.sales_channels?.name} · omzet <span className="tabular-nums">{formatRupiah(saleGrossRevenue(s))}</span></p>
                        {s.notes && <p className="truncate text-xs text-muted">“{s.notes}”</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        {/* M7: label kecil "untung"/"rugi" seperti di dashboard, agar angka hijau/merah jelas artinya. */}
                        <span className="text-right">
                          <span className="block text-xs text-muted">{untung >= 0 ? 'untung' : 'rugi'}</span>
                          <Money value={untung} signed className="block font-semibold" />
                        </span>
                        {/* Produk/kanal yang sudah dihapus tidak bisa dipilih lagi, jadi transaksinya tidak bisa diubah. */}
                        {products.some((p) => p.id === s.product_id) && channels.some((c) => c.id === s.sales_channel_id) && (
                          <button type="button" onClick={() => setEditing(s)} aria-label={`Ubah transaksi ${s.products?.name || 'produk'} × ${s.quantity}`}
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"><Pencil size={16} aria-hidden="true" /></button>
                        )}
                        <button type="button" onClick={() => removeSale(s)} aria-label={`Hapus transaksi ${s.products?.name || 'produk'} × ${s.quantity}`}
                          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-loss/10 hover:text-loss-strong focus-visible:text-loss-strong"><Trash2 size={16} aria-hidden="true" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <SaleForm businessId={business.id} products={products} channels={channels}
          recentSales={sales} onClose={finishForm} onSaved={onSaved} />
      )}

      {editing && (
        <SaleForm businessId={business.id} products={products} channels={channels} sale={editing}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); loadSales(); }} />
      )}

      {showBulk && (
        <BulkSaleForm businessId={business.id} products={products} channels={channels}
          onClose={() => setShowBulk(false)}
          onSaved={(_, { done }) => { loadSales(); if (done) setShowBulk(false); }} />
      )}
    </div>
  );
}
