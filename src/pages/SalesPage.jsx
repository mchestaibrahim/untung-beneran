import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Minus, X, Trash2, Search, Receipt, ChevronUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PageSkeleton } from '../components/common/Skeleton.jsx';
import { useToast } from '../components/common/Toast.jsx';
import RupiahInput from '../components/common/RupiahInput.jsx';
import FieldError, { errorProps, focusFirstError } from '../components/common/FieldError.jsx';
import { formatRupiah, formatPercent } from '../utils/currency.js';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { useShortcut } from '../hooks/useShortcut.js';
import { calculateHPP, calculateChannelProfit } from '../utils/calculations.js';
import { validateQuantity } from '../utils/validators.js';
import { toLocalISODate, formatShortDate } from '../utils/date.js';
import { friendlyError } from '../services/errorMessage.js';
import { useDialog, closeOnBackdrop } from '../hooks/useDialog.js';
import { listProducts, priceForChannel } from '../services/productService.js';
import { listChannels } from '../services/channelService.js';
import { createSale, listSales, deleteSale, saleNetProfit, saleGrossRevenue } from '../services/salesService.js';

const today = () => toLocalISODate();
// "2026-12-09" -> "Rabu, 9 Desember 2026" (selalu bahasa Indonesia).
const formatLongDate = (iso) => new Date(`${iso}T00:00:00`)
  .toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function SalesPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [channels, setChannels] = useState([]);
  const [sales, setSales] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filters, setFilters] = useState({ from: '', to: '', channelId: '', search: '' });

  const loadRefs = async () => {
    const [pr, ch] = await Promise.all([listProducts(business.id), listChannels(business.id)]);
    setProducts(pr); setChannels(ch);
  };
  const loadSales = async () => {
    setSales(await listSales(business.id, {
      from: filters.from || undefined, to: filters.to || undefined,
      channelId: filters.channelId || undefined, search: filters.search || undefined,
    }));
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

  // Hapus lewat dialog konfirmasi (bukan confirm() bawaan browser).
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteSale(pendingDelete.id);
      toast.success('Transaksi dihapus.');
      setPendingDelete(null);
      loadSales();
    } catch (e) { toast.error(friendlyError(e, 'Transaksi belum terhapus. Coba lagi.')); }
    finally { setDeleting(false); }
  };

  const canRecord = products.length > 0 && channels.length > 0;
  const openForm = () => { session.current = { net: 0, count: 0 }; setShowForm(true); };
  // Shortcut "N" = buka form Catat Penjualan.
  useShortcut('n', openForm, { enabled: !loading && canRecord && !showForm && !pendingDelete });

  if (loading) return <PageSkeleton variant="list" />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Penjualan</h1>
          <p className="text-sm text-muted">Input cepat, untung langsung terhitung.</p>
        </div>
        <button type="button" onClick={openForm} disabled={!canRecord} className="ub-btn-primary min-h-[44px]"
          title="Catat Penjualan (tombol N)" aria-keyshortcuts="n">
          <Plus size={18} aria-hidden="true" /> Catat Penjualan
          <kbd aria-hidden="true" className="ml-1 hidden rounded border border-white/40 px-1.5 text-[11px] font-semibold leading-5 lg:inline">N</kbd>
        </button>
      </div>

      {(!products.length || !channels.length) && (
        <p className="ub-card p-4 text-sm text-muted">Tambahkan minimal 1 produk dan 1 kanal dulu.</p>
      )}

      {/* Filter */}
      <div className="ub-card flex flex-wrap items-end gap-3 p-4">
        {/* M8: input tanggal bawaan browser tampil dd/mm/yyyy; echo tanggal Indonesia di bawahnya. */}
        <div><label htmlFor="filter-from" className="ub-label text-xs">Dari</label>
          <input id="filter-from" type="date" className="ub-input py-2" value={filters.from} max={filters.to || today()}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} />
          {filters.from && <p className="mt-1 text-xs text-muted">{formatLongDate(filters.from)}</p>}</div>
        <div><label htmlFor="filter-to" className="ub-label text-xs">Sampai</label>
          <input id="filter-to" type="date" className="ub-input py-2" value={filters.to} min={filters.from || undefined} max={today()}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} />
          {filters.to && <p className="mt-1 text-xs text-muted">{formatLongDate(filters.to)}</p>}</div>
        <div><label htmlFor="filter-channel" className="ub-label text-xs">Kanal</label>
          <select id="filter-channel" className="ub-input py-2" value={filters.channelId} onChange={(e) => setFilters((f) => ({ ...f, channelId: e.target.value }))}>
            <option value="">Semua</option>
            {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div className="flex-1 min-w-[160px]"><label htmlFor="filter-search" className="ub-label text-xs">Cari</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input id="filter-search" type="search" className="ub-input py-2 pl-9" placeholder="Produk / catatan"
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
        <div className="ub-card divide-y divide-line">
          {sales.map((s) => {
            const untung = saleNetProfit(s);
            return (
              <div key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.products?.name || 'Produk'} × {s.quantity}</p>
                  <p className="text-xs text-muted">{s.sales_channels?.name} · {formatShortDate(s.transaction_date)} · omzet <span className="tabular-nums">{formatRupiah(saleGrossRevenue(s))}</span></p>
                  {s.notes && <p className="truncate text-xs text-muted">“{s.notes}”</p>}
                </div>
                <div className="flex items-center gap-1">
                  {/* M7: label kecil "untung"/"rugi" seperti di dashboard, agar angka hijau/merah jelas artinya. */}
                  <span className="text-right">
                    <span className="block text-[0.65rem] uppercase tracking-wide text-muted">{untung >= 0 ? 'untung' : 'rugi'}</span>
                    <span className={`font-semibold tabular-nums ${untung >= 0 ? 'text-profit' : 'text-loss'}`}>{formatRupiah(untung)}</span>
                  </span>
                  <button type="button" onClick={() => setPendingDelete(s)} aria-label={`Hapus transaksi ${s.products?.name || 'produk'} × ${s.quantity}`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-loss hover:bg-loss/10"><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <SaleForm businessId={business.id} products={products} channels={channels}
          onClose={finishForm} onSaved={onSaved} />
      )}

      {pendingDelete && (
        <ConfirmDialog title="Hapus transaksi ini?" busy={deleting}
          onConfirm={confirmDelete} onCancel={() => !deleting && setPendingDelete(null)}>
          <p>
            <b className="text-ink">{pendingDelete.products?.name || 'Produk'} × {pendingDelete.quantity}</b>{' '}
            via {pendingDelete.sales_channels?.name} · {formatShortDate(pendingDelete.transaction_date)}.
          </p>
          <p className="mt-1">Untung <span className="tabular-nums">{formatRupiah(saleNetProfit(pendingDelete))}</span> akan
            dikurangi dari ringkasan bulan itu. Ini tidak bisa diurungkan.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function SaleForm({ businessId, products, channels, onClose, onSaved }) {
  const toast = useToast();
  // Produk & kanal terakhir diingat per usaha: transaksi berikutnya biasanya sama.
  const last = readLastPick(businessId);
  const [productId, setProductId] = useState(
    products.some((p) => p.id === last.productId) ? last.productId : products[0]?.id || '');
  const [channelId, setChannelId] = useState(
    channels.some((c) => c.id === last.channelId) ? last.channelId : channels[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [date, setDate] = useState(today());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const product = products.find((p) => p.id === productId);
  const channel = channels.find((c) => c.id === channelId);
  const hpp = product ? calculateHPP(product.ingredients) : 0;
  const channelPrice = priceForChannel(product, channelId);
  const [price, setPrice] = useState(channelPrice);
  // Ganti produk/kanal -> harga kembali ke harga kanal tersebut.
  useEffect(() => { setPrice(channelPrice); }, [productId, channelId, channelPrice]);
  const perUnit = channel ? calculateChannelProfit({
    sellingPrice: price, hpp, commissionRate: channel.commission_percentage,
    packagingCost: channel.packaging_cost, sellerPromotion: channel.seller_promotion,
  }) : 0;
  const qty = Number(quantity) || 0;
  const totalNet = perUnit * qty;
  // Rincian untuk struk di footer. Komisi dibulatkan per porsi seperti snapshot penjualan.
  const omzet = price * qty;
  const breakdown = channel ? [
    { key: 'modal', label: 'Modal bahan (HPP)', value: hpp * qty, color: 'var(--color-cost-modal)' },
    { key: 'komisi', label: `Komisi ${channel.name} ${formatPercent(channel.commission_percentage, 1).replace('.0%', '%').replace('.', ',')}`,
      value: Math.round(price * (Number(channel.commission_percentage) || 0)) * qty, color: 'var(--color-cost-komisi)' },
    { key: 'kemasan', label: 'Kemasan', value: (Number(channel.packaging_cost) || 0) * qty, color: 'var(--color-cost-biaya)' },
    { key: 'promo', label: 'Promo ditanggung kamu', value: (Number(channel.seller_promotion) || 0) * qty, color: 'var(--color-cost-promo)' },
  ] : [];
  const marginPct = omzet > 0 ? (totalNet / omzet) * 100 : 0;
  const [showBreakdown, setShowBreakdown] = useState(false);

  const [errors, setErrors] = useState({});
  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: '' } : e));

  // again = true: "Simpan & catat lagi" -> form tetap terbuka dengan produk & kanal yang sama.
  const save = async (again = false) => {
    if (busy) return;
    const q = validateQuantity(quantity);
    const next = {
      'sale-product': product ? '' : 'Pilih produknya dulu.',
      'sale-channel': channel ? '' : 'Pilih kanal penjualannya dulu.',
      'sale-price': price > 0 ? '' : 'Isi harga jual, minimal Rp 1.',
      'sale-qty': q.valid ? '' : 'Isi jumlah porsi, minimal 1.',
      'sale-date': !date ? 'Isi tanggal penjualan.' : date > today() ? 'Tanggal tidak boleh lewat dari hari ini.' : '',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      focusFirstError(next, ['sale-product', 'sale-channel', 'sale-price', 'sale-qty', 'sale-date']);
      return;
    }
    setBusy(true);
    try {
      await createSale(businessId, { product, channel, quantity, transactionDate: date, notes, sellingPrice: price });
      saveLastPick(businessId, { productId, channelId });
      toast.success(`Tercatat: ${product.name} × ${quantity} via ${channel.name}, untung ${formatRupiah(totalNet)}.`);
      if (again) { setQuantity(1); setNotes(''); }
      onSaved({ net: totalNet }, { again });
    } catch (e) { toast.error(friendlyError(e, 'Penjualan belum tersimpan. Coba lagi.')); } finally { setBusy(false); }
  };

  const dialogRef = useDialog(onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onMouseDown={closeOnBackdrop(onClose)}>
      {/* Header & footer tetap; hanya isi form yang digulir, jadi "Simpan" selalu terlihat di HP. */}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="sale-form-title"
        className="flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-2xl bg-white sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <h2 id="sale-form-title" className="text-lg font-bold">Catat Penjualan</h2>
          <button type="button" onClick={onClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          <ChipGroup label="Produk" name="sale-product" value={productId} error={errors['sale-product']}
            onChange={(v) => { setProductId(v); clearError('sale-product'); }}
            options={products.map((p) => ({ value: p.id, label: p.name }))} />
          <ChipGroup label="Kanal" name="sale-channel" value={channelId} error={errors['sale-channel']}
            onChange={(v) => { setChannelId(v); clearError('sale-channel'); }}
            options={channels.map((c) => ({ value: c.id, label: c.name }))} />
          <div><label htmlFor="sale-price" className="ub-label">Harga jual per porsi (Rp)</label>
            <RupiahInput id="sale-price" value={price} placeholder="15.000"
              onChange={(v) => { setPrice(v); clearError('sale-price'); }}
              {...errorProps('sale-price', errors['sale-price'])} />
            <FieldError id="sale-price-error" message={errors['sale-price']} />
            {price !== channelPrice && (
              <p className="mt-1 text-xs text-muted">Harga kanal {formatRupiah(channelPrice)}.{' '}
                <button type="button" className="font-medium text-brand" onClick={() => setPrice(channelPrice)}>Pakai harga kanal</button>
              </p>
            )}</div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="sale-qty" className="ub-label">Jumlah porsi</label>
              <QuantityStepper id="sale-qty" value={quantity}
                onChange={(v) => { setQuantity(v); clearError('sale-qty'); }}
                inputProps={errorProps('sale-qty', errors['sale-qty'])} />
              <FieldError id="sale-qty-error" message={errors['sale-qty']} /></div>
            <div><label htmlFor="sale-date" className="ub-label">Tanggal</label>
              <input id="sale-date" type="date" className="ub-input" value={date} max={today()}
                onChange={(e) => { setDate(e.target.value); clearError('sale-date'); }}
                aria-describedby={errors['sale-date'] ? 'sale-date-error' : 'sale-date-text'}
                aria-invalid={errors['sale-date'] ? true : undefined} />
              {/* Tampilan input tanggal mengikuti bahasa browser; ulangi dalam bahasa Indonesia. */}
              {date && !errors['sale-date'] && (
                <p id="sale-date-text" className="mt-1 text-xs text-muted">
                  {date === today() ? 'Hari ini, ' : ''}{formatLongDate(date)}
                </p>
              )}
              <FieldError id="sale-date-error" message={errors['sale-date']} /></div>
          </div>
          <div><label htmlFor="sale-notes" className="ub-label">Catatan (opsional)</label>
            <input id="sale-notes" className="ub-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. pesanan grup" /></div>
        </div>

        {/* Footer tetap: ringkasan untung tepat di atas tombol Simpan (selalu terlihat), bisa dibuka
            jadi rincian bergaya struk. Rincian membesar ke atas; isi form yang menyusut, bukan Simpan. */}
        <div className="border-t border-line bg-canvas/60">
          {showBreakdown && (
            <div id="sale-breakdown" className="max-h-[40dvh] overflow-y-auto border-b border-dashed border-line px-5 pt-3 pb-2 text-sm sm:px-6">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">Omzet <span className="font-normal text-muted">({qty} × <span className="tabular-nums">{formatRupiah(price)}</span>)</span></span>
                <span className="font-bold tabular-nums">{formatRupiah(omzet)}</span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {/* M6: sembunyikan baris bernilai Rp 0 (mis. Toko Offline tanpa komisi/kemasan/promo).
                    Modal bahan selalu tampil. Jika semua biaya kanal nol, ganti satu baris penjelas. */}
                {breakdown.filter((b) => b.key === 'modal' || b.value > 0).map((b) => (
                  <li key={b.key} className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 text-muted">
                      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: b.color }} />
                      <span className="truncate">{b.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">−{formatRupiah(b.value)}</span>
                  </li>
                ))}
                {breakdown.every((b) => b.key === 'modal' || b.value === 0) && (
                  <li className="text-xs italic text-muted">Tanpa komisi, kemasan, atau promo.</li>
                )}
              </ul>
              <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-dashed border-line pt-2">
                <span className="font-bold">Untung beneran</span>
                <span className={`font-extrabold tabular-nums ${totalNet >= 0 ? 'text-profit' : 'text-loss'}`}>{formatRupiah(totalNet)}</span>
              </div>
            </div>
          )}
          <button type="button" onClick={() => setShowBreakdown((v) => !v)}
            aria-expanded={showBreakdown} aria-controls="sale-breakdown"
            className="flex min-h-[44px] w-full items-center justify-between gap-3 px-5 py-2 text-left sm:px-6">
            <span className="text-sm">
              <span className="text-muted">{totalNet >= 0 ? 'Untung' : 'Rugi'} </span>
              <b className={`tabular-nums ${totalNet >= 0 ? 'text-profit' : 'text-loss'}`}>{formatRupiah(Math.abs(totalNet))}</b>
              {omzet > 0 && (
                <span className="text-muted tabular-nums"> · {marginPct.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% dari omzet</span>
              )}
            </span>
            <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-brand">
              {showBreakdown ? 'Tutup rincian' : 'Rincian'}
              <ChevronUp size={16} aria-hidden="true" className={`transition-transform ${showBreakdown ? '' : 'rotate-180'}`} />
            </span>
          </button>
        </div>

        {/* HP: "Simpan" selebar penuh di atas (jangkauan jempol), Batal & catat lagi di bawahnya.
            Desktop: satu baris, Batal di kiri. */}
        <div className="grid grid-cols-2 gap-2 px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:items-center sm:justify-end sm:px-6 sm:pb-4">
          <button type="button" onClick={() => save(false)} disabled={busy} className="ub-btn-primary col-span-2 py-3 sm:order-3 sm:py-2.5">
            {busy ? 'Menyimpan…' : 'Simpan'}
          </button>
          <button type="button" onClick={onClose} className="ub-btn-ghost min-h-[44px] sm:order-1 sm:mr-auto">Batal</button>
          {/* Saat ramai: catat beberapa transaksi berturut-turut tanpa menutup form. */}
          <button type="button" onClick={() => save(true)} disabled={busy} className="ub-btn min-h-[44px] whitespace-nowrap border border-line bg-white px-3 text-sm text-brand-strong hover:bg-canvas sm:order-2 sm:px-4 sm:text-base">
            Simpan & catat lagi
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Pilihan terakhir (localStorage, per usaha). Gagal baca/tulis = abaikan saja. ---
const lastPickKey = (businessId) => `ub:last-sale:${businessId}`;
function readLastPick(businessId) {
  try { return JSON.parse(localStorage.getItem(lastPickKey(businessId))) || {}; } catch { return {}; }
}
function saveLastPick(businessId, pick) {
  try { localStorage.setItem(lastPickKey(businessId), JSON.stringify(pick)); } catch { /* mode privat / penuh */ }
}

// Pilihan satu-dari-banyak sebagai chip yang bisa langsung ditekan (radio asli, jadi
// panah kiri/kanan & pembaca layar tetap jalan). Daftar panjang bisa digulir di dalam kotak.
function ChipGroup({ label, name, value, onChange, options, error }) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="ub-label">{label}</legend>
      <div className="flex max-h-[9.75rem] flex-wrap gap-2 overflow-y-auto p-0.5">
        {options.map((o, i) => (
          <label key={o.value} className="cursor-pointer">
            {/* id di opsi pertama: target fokus saat grup ini belum dipilih. */}
            <input type="radio" name={name} id={i === 0 ? name : undefined} value={o.value} checked={value === o.value}
              onChange={() => onChange(o.value)} className="peer sr-only" />
            <span className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-white px-3.5 text-sm font-medium text-ink transition-colors hover:border-brand/40 peer-checked:border-brand peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
              {o.label}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  );
}

// Jumlah porsi: tombol − / + 44px untuk satu tangan, tetap bisa diketik. Minimal 1.
function QuantityStepper({ id, value, onChange, inputProps }) {
  const n = Number(value) || 0;
  const btn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-brand hover:bg-canvas disabled:opacity-40';
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" className={btn} onClick={() => onChange((q) => Math.max(1, (Number(q) || 0) - 1))} disabled={n <= 1} aria-label="Kurangi satu porsi">
        <Minus size={18} aria-hidden="true" />
      </button>
      <input id={id} type="text" inputMode="numeric" className="ub-input min-w-0 px-2 text-center tabular-nums"
        value={value === 0 ? '' : value}
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0)}
        onBlur={() => { if (n < 1) onChange(1); }} {...inputProps} />
      <button type="button" className={btn} onClick={() => onChange((q) => Math.min(9999, (Number(q) || 0) + 1))} aria-label="Tambah satu porsi">
        <Plus size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
