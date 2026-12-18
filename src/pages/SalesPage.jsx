import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Search, Receipt, Download, ListPlus, Pencil, SlidersHorizontal, CheckSquare } from 'lucide-react';
import RowMenu from '../components/common/RowMenu.jsx';
import { scheduleDelete, extendDelete, pauseDelete, isPendingDelete, UNDO_MS } from '../services/deferredDelete.js';
import { keepaliveDelete } from '../services/keepaliveDelete.js';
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
const DAYS_PER_PAGE = 7;
const chip = (active) => `min-h-[44px] rounded-pill px-4 text-sm font-semibold transition-all active:scale-95 ${
  active ? 'bg-accent text-white shadow-pop' : 'bg-surface text-ink shadow-card hover:bg-panel'}`;

export default function SalesPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [channels, setChannels] = useState([]);
  const [sales, setSales] = useState([]);
  // F8: saran "Sering dicatat" harus dari riwayat PENUH (tak terfilter), sama seperti di Ringkasan,
  // bukan dari daftar yang sedang terfilter — kalau tidak, saran berubah tergantung filter aktif.
  const [recentForSuggest, setRecentForSuggest] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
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
  // F8: daftar terbaru tak terfilter khusus untuk saran "Sering dicatat" di form.
  const loadRecentForSuggest = async () => {
    const rows = await listSales(business.id, {});
    setRecentForSuggest(rows);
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
      try { await loadRefs(); await loadSales(); await loadRecentForSuggest(); } finally { loadedOnce.current = true; setLoading(false); }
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

  // Dari hasil survey (/penjualan?rekap=1): langsung buka Rekap harian. Pola sama
  // dengan ?baru=1; parameter dihapus agar refresh/back tidak membukanya lagi.
  useEffect(() => {
    if (loading || params.get('rekap') !== '1') return;
    if (products.length && channels.length) setShowBulk(true);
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
    loadRecentForSuggest();
    if (!again) finishForm();
  };

  // Gagal hapus beberapa baris sekaligus = satu pesan dengan "Coba lagi", bukan satu per baris.
  const failed = useRef({ items: [], timer: 0 });
  const reportDeleteFailure = (sale, e) => {
    const f = failed.current;
    f.items.push(sale);
    clearTimeout(f.timer);
    f.timer = setTimeout(() => {
      const items = f.items.splice(0);
      loadSales();
      toast.error(`${items.length} transaksi belum terhapus. ${friendlyError(e, '')}`.trim(), () => {
        setSales((list) => list.filter((x) => !items.some((i) => i.id === x.id)));
        items.forEach((i) => deleteSale(i.id).catch((err) => reportDeleteFailure(i, err)));
      });
    }, 600);
  };

  // H3: hapus langsung hilang dari daftar, dengan "Urungkan" selama UNDO_MS. Panggilan hapus ke
  // server baru dikirim setelah waktunya habis (deferredDelete), jadi urungkan = tidak pernah terhapus.
  const removeSale = (s) => {
    setSales((list) => list.filter((x) => x.id !== s.id));
    const undo = scheduleDelete(s.id, () => deleteSale(s.id), {
      onUnload: () => keepaliveDelete('sales', s.id),
      onError: (e) => reportDeleteFailure(s, e),
    });
    toast.undo(`Transaksi ${s.products?.name || 'produk'} × ${s.quantity} akan terhapus dalam ${UNDO_MS / 1000} detik.`, () => { undo(); loadSales(); }, UNDO_MS, {
      group: 'transaksi', plural: (n) => `${n} transaksi akan terhapus dalam ${UNDO_MS / 1000} detik.`, extend: () => extendDelete(s.id), pause: () => pauseDelete(s.id),
    });
  };

  // H3: ubah transaksi yang sudah tercatat, tanpa hapus lalu catat ulang.
  const [editing, setEditing] = useState(null);

  // F7c: hapus-massal untuk mengimbangi rekap-massal. Pilih beberapa baris, lalu hapus sekaligus.
  // Tiap item lewat removeSale yang sama (deferred-delete + undo), jadi toast-nya otomatis tergabung
  // jadi "N transaksi akan terhapus" dengan satu Urungkan untuk semuanya.
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const toggleSelect = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleDay = (items) => setSelected((s) => {
    const n = new Set(s);
    const all = items.every((i) => n.has(i.id));
    items.forEach((i) => (all ? n.delete(i.id) : n.add(i.id)));
    return n;
  });
  const exitSelect = () => { setSelectMode(false); setSelected(new Set()); };
  // Lebih dari satu baris: konfirmasi dulu (jumlah + total), karena jendela Urungkan singkat.
  const [confirmBulk, setConfirmBulk] = useState(false);
  const selectedSales = sales.filter((s) => selected.has(s.id));
  const removeSelected = () => {
    setConfirmBulk(false);
    selectedSales.forEach((s) => removeSale(s));
    exitSelect();
  };
  // Baris yang menunggu dihapus hilang dari `sales`, jadi id terpilih yang sudah tak ada dibersihkan.
  useEffect(() => {
    setSelected((s) => new Set([...s].filter((id) => sales.some((x) => x.id === id))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sales]);

  const canRecord = products.length > 0 && channels.length > 0;
  const openForm = () => { session.current = { net: 0, count: 0 }; setShowForm(true); };
  // Shortcut "N" = buka form Catat Penjualan.
  useShortcut('n', openForm, { enabled: !loading && canRecord && !showForm && !editing });
  // H7: "/" = langsung ke kotak Cari.
  useShortcut('/', () => document.getElementById('filter-search')?.focus(), { enabled: !loading && !showForm && !editing });

  // L1: panel filter terlipat di HP; jumlah filter aktif tampil di tombolnya.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rangeMode, setRangeMode] = useState('preset'); // 'preset' | 'bulan' | 'rentang'
  const activeFilterCount = (filters.from || filters.to ? 1 : 0) + (filters.channelId ? 1 : 0);
  const pickMonth = (k) => { const p = periodOfMonth(k); setFilters((f) => ({ ...f, from: p.start, to: p.end > today() ? today() : p.end })); };
  // Petunjuk shortcut "/" hanya berguna dengan keyboard + mouse, bukan di layar sentuh.
  const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
  // L1: riwayat dimuat per 7 hari; kembali ke 7 hari tiap kali filter berubah.
  const [dayLimit, setDayLimit] = useState(DAYS_PER_PAGE);
  useEffect(() => { setDayLimit(DAYS_PER_PAGE); }, [filters]);

  // Filter yang tepat satu bulan penuh (atau bulan berjalan s.d. hari ini) ditampilkan di "Per bulan".
  const filterMonth = (() => {
    if (!filters.from.endsWith('-01')) return null;
    const k = filters.from.slice(0, 7);
    const p = periodOfMonth(k);
    return filters.to === p.end || (k === thisMonth() && filters.to === today()) ? k : null;
  })();

  if (loading) return <PageSkeleton variant="list" />;

  return (
    // pb-24 di HP: ruang untuk tombol "Catat Penjualan" yang menempel di bawah layar.
    <div className="space-y-5 pb-24 sm:pb-0">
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
        {/* F7c: masuk mode pilih untuk hapus beberapa transaksi sekaligus. */}
        <button type="button" onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} disabled={!sales.length}
          className="ub-btn-secondary min-h-[44px]" aria-pressed={selectMode}
          title="Pilih beberapa transaksi untuk dihapus sekaligus">
          <CheckSquare size={18} aria-hidden="true" /> {selectMode ? 'Batal pilih' : 'Pilih'}
        </button>
        <button type="button" onClick={openForm} disabled={!canRecord} className="ub-btn-primary hidden min-h-[44px] sm:inline-flex"
          title="Catat Penjualan (tombol N)" aria-keyshortcuts="n">
          <Plus size={18} aria-hidden="true" /> Catat Penjualan
          <kbd aria-hidden="true" className="ml-1 hidden rounded border border-white/40 px-1.5 text-xs font-semibold leading-5 lg:inline">N</kbd>
        </button>
        </div>
      </div>

      {(!products.length || !channels.length) && (
        <p className="ub-card p-4 text-sm text-muted">Tambahkan minimal 1 produk dan 1 kanal dulu.</p>
      )}

      {/* Filter. L1: di HP hanya Cari + tombol "Filter · n"; isinya terlipat. Di desktop selalu terbuka.
          Dari/Sampai hanya muncul saat memilih "Rentang". */}
      <div className="ub-card p-4">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1"><label htmlFor="filter-search" className="ub-label text-xs">Cari</label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input id="filter-search" type="search" className="ub-input py-2 pl-9"
                placeholder={finePointer ? 'Produk / catatan  ( / )' : 'Produk / catatan'}
                aria-keyshortcuts="/"
                value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} />
            </div></div>
          <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} aria-controls="filter-panel"
            className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 text-sm font-semibold lg:hidden ${
              activeFilterCount ? 'bg-accent text-white shadow-pop' : 'border border-line bg-surface text-ink'}`}>
            <SlidersHorizontal size={16} aria-hidden="true" className="mr-1.5 inline" />
            Filter{activeFilterCount ? ` · ${activeFilterCount}` : ''}
          </button>
        </div>

        <div id="filter-panel" className={`${filtersOpen ? 'block' : 'hidden'} mt-4 space-y-3 lg:block`}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Rentang tanggal">
            {datePresets().map((p) => {
              const active = rangeMode === 'preset' && filters.from === p.from && filters.to === p.to;
              return (
                <button key={p.label} type="button" aria-pressed={active}
                  onClick={() => { setRangeMode('preset'); setFilters((f) => ({ ...f, from: p.from, to: p.to })); }}
                  className={chip(active)}>{p.label}</button>
              );
            })}
            <button type="button" aria-pressed={rangeMode === 'bulan'} className={chip(rangeMode === 'bulan')}
              onClick={() => { setRangeMode('bulan'); pickMonth(filterMonth || thisMonth()); }}>Per bulan</button>
            <button type="button" aria-pressed={rangeMode === 'rentang'} className={chip(rangeMode === 'rentang')}
              onClick={() => setRangeMode('rentang')}>Rentang</button>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            {/* H6: satu bulan penuh lewat MonthPicker (bulan berjalan: sampai hari ini). */}
            {rangeMode === 'bulan' && (
              <div><span id="filter-month-label" className="ub-label text-xs">Bulan</span>
                <MonthPicker id="filter-month" value={filterMonth || thisMonth()} onChange={pickMonth} /></div>
            )}
            {/* H2: pemilih tanggal berbahasa Indonesia, bukan dd/mm/yyyy bawaan browser. */}
            {rangeMode === 'rentang' && (<>
              <div className="min-w-[13rem] flex-1 sm:flex-none"><label htmlFor="filter-from" className="ub-label text-xs">Dari tanggal</label>
                <DatePicker id="filter-from" label="Dari tanggal" size="sm" clearable placeholder="Pilih tanggal"
                  value={filters.from} max={filters.to || today()} onChange={(v) => setFilters((f) => ({ ...f, from: v }))} /></div>
              <div className="min-w-[13rem] flex-1 sm:flex-none"><label htmlFor="filter-to" className="ub-label text-xs">Sampai tanggal</label>
                <DatePicker id="filter-to" label="Sampai tanggal" size="sm" clearable placeholder="Pilih tanggal"
                  value={filters.to} min={filters.from || undefined} max={today()} onChange={(v) => setFilters((f) => ({ ...f, to: v }))} /></div>
            </>)}
            <div className="min-w-[10rem] flex-1 sm:flex-none"><label htmlFor="filter-channel" className="ub-label text-xs">Kanal</label>
              <select id="filter-channel" className="ub-input py-2" value={filters.channelId} onChange={(e) => setFilters((f) => ({ ...f, channelId: e.target.value }))}>
                <option value="">Semua kanal</option>
                {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
          </div>
        </div>
      </div>

      {/* Riwayat. L1: dimuat per 7 hari supaya ratusan baris tidak dirender sekaligus. */}
      {sales.length === 0 ? (
        <div className="ub-card p-10 text-center">
          <Receipt className="mx-auto text-muted" size={32} aria-hidden="true" />
          <p className="mt-3 text-sm text-muted">Belum ada transaksi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {salesByDay.slice(0, dayLimit).map((group) => (
            <div key={group.date} className="ub-card">
              {/* H6: kepala hari + subtotal untung harian */}
              <div className="flex items-center justify-between gap-3 rounded-t-[inherit] border-b border-line bg-ink/[0.03] px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-1">
                  {selectMode && (
                    <label className="-my-2 -ml-2 flex h-11 w-11 shrink-0 items-center justify-center">
                      <input type="checkbox" className="h-5 w-5 accent-brand" checked={group.items.every((i) => selected.has(i.id))}
                        ref={(el) => { if (el) el.indeterminate = group.items.some((i) => selected.has(i.id)) && !group.items.every((i) => selected.has(i.id)); }}
                        onChange={() => toggleDay(group.items)} aria-label={`Pilih semua transaksi ${formatLongDate(group.date)}`} />
                    </label>
                  )}
                  <p className="text-sm font-semibold text-ink">{formatLongDate(group.date)}</p>
                </div>
                <p className="text-right text-xs text-muted">
                  untung hari ini{' '}
                  <Money value={group.subtotal} signed className="font-semibold" />
                </p>
              </div>
              <div className="divide-y divide-line">
                {group.items.map((s) => {
                  const untung = saleNetProfit(s);
                  return (
                    // Mode pilih: seluruh baris bisa ditap (checkbox tetap jalur keyboard & pembaca layar).
                    <div key={s.id} className={`flex items-center justify-between gap-3 py-3 pl-4 pr-2 ${selectMode ? 'cursor-pointer' : ''}`}
                      onClick={selectMode ? (e) => { if (!e.target.closest('label')) toggleSelect(s.id); } : undefined}>
                      {selectMode && (
                        <label className="flex h-11 w-11 shrink-0 items-center justify-center -ml-2">
                          <input type="checkbox" className="h-5 w-5 accent-brand" checked={selected.has(s.id)}
                            onChange={() => toggleSelect(s.id)}
                            aria-label={`Pilih transaksi ${s.products?.name || 'produk'} × ${s.quantity}`} />
                        </label>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-medium">{s.products?.name || 'Produk'} × {s.quantity}</p>
                        <p className="text-xs text-muted">{s.sales_channels?.name} · omzet <span className="tabular-nums">{formatRupiah(saleGrossRevenue(s))}</span></p>
                        {s.notes && <p className="truncate text-xs text-muted">“{s.notes}”</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        {/* M7: label kecil "untung"/"rugi" seperti di dashboard, agar angka hijau/merah jelas artinya. */}
                        <span className="text-right">
                          <span className="block text-xs text-muted">{untung >= 0 ? 'untung' : 'rugi'}</span>
                          <Money value={untung} signed className="block font-semibold" />
                        </span>
                        {/* L1: Ubah + Hapus dalam satu menu "⋯". Produk/kanal yang sudah dihapus tidak
                            bisa dipilih lagi, jadi transaksinya hanya bisa dihapus. Di mode pilih,
                            aksi per-baris disembunyikan supaya tidak campur dengan hapus-massal. */}
                        {!selectMode && (
                        <RowMenu label={`Aksi transaksi ${s.products?.name || 'produk'} × ${s.quantity}`} items={[
                          ...(products.some((p) => p.id === s.product_id) && channels.some((c) => c.id === s.sales_channel_id)
                            ? [{ label: 'Ubah', icon: Pencil, onSelect: () => setEditing(s) }] : []),
                          { label: 'Hapus', icon: Trash2, danger: true, onSelect: () => removeSale(s) },
                        ]} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {salesByDay.length > dayLimit && (
            <button type="button" onClick={() => setDayLimit((n) => n + DAYS_PER_PAGE)} className="ub-btn-secondary min-h-[44px] w-full">
              Muat lebih lama ({salesByDay.length - dayLimit} hari lagi)
            </button>
          )}
        </div>
      )}

      {/* F7c: bilah hapus-massal menempel di bawah selama mode pilih (menimpa tombol Catat). */}
      {selectMode && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t lg:left-64 border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <span className="text-sm font-medium text-ink" aria-live="polite">{selected.size} dipilih</span>
          <div className="flex gap-2">
            <button type="button" onClick={exitSelect} className="ub-btn-ghost min-h-[44px]">Batal</button>
            <button type="button" onClick={() => (selected.size === 1 ? removeSelected() : setConfirmBulk(true))} disabled={selected.size === 0}
              className="ub-btn-ghost min-h-[44px] text-loss hover:bg-loss/10 disabled:opacity-40">
              <Trash2 size={18} aria-hidden="true" /> Hapus {selected.size || ''}
            </button>
          </div>
        </div>
      )}

      {/* L1: HP: tombol aksi utama menempel di bawah, sama seperti di Ringkasan. */}
      {canRecord && !selectMode && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <button type="button" onClick={openForm} className="ub-btn-primary w-full py-3" aria-haspopup="dialog">
            <Plus size={18} aria-hidden="true" /> Catat Penjualan
          </button>
        </div>
      )}

      {confirmBulk && (
        <ConfirmDialog title={`Hapus ${selectedSales.length} transaksi?`} confirmLabel={`Hapus ${selectedSales.length}`}
          onConfirm={removeSelected} onCancel={() => setConfirmBulk(false)}>
          Total untung <Money value={selectedSales.reduce((sum, s) => sum + saleNetProfit(s), 0)} signed className="font-semibold" /> akan
          hilang dari catatan. Masih bisa diurungkan selama {UNDO_MS / 1000} detik setelah dihapus.
        </ConfirmDialog>
      )}

      {showForm && (
        <SaleForm businessId={business.id} products={products} channels={channels}
          recentSales={recentForSuggest} onClose={finishForm} onSaved={onSaved} />
      )}

      {editing && (
        <SaleForm businessId={business.id} products={products} channels={channels} sale={editing}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); loadSales(); }} />
      )}

      {showBulk && (
        <BulkSaleForm businessId={business.id} products={products} channels={channels} sales={sales}
          onClose={() => setShowBulk(false)}
          onSaved={(_, { done }) => { loadSales(); if (done) setShowBulk(false); }} />
      )}
    </div>
  );
}
