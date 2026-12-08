import { useEffect, useState } from 'react';
import { Plus, X, Trash2, Search, Receipt } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { formatRupiah, parseRupiah } from '../utils/currency.js';
import { calculateHPP, calculateChannelProfit } from '../utils/calculations.js';
import { validateQuantity } from '../utils/validators.js';
import { toLocalISODate } from '../utils/date.js';
import { listProducts, priceForChannel } from '../services/productService.js';
import { listChannels } from '../services/channelService.js';
import { createSale, listSales, deleteSale, saleNetProfit, saleGrossRevenue } from '../services/salesService.js';

const today = () => toLocalISODate();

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

  useEffect(() => {
    if (!business) return;
    (async () => { setLoading(true); try { await loadRefs(); await loadSales(); } finally { setLoading(false); } })();
  }, [business]);
  useEffect(() => { if (business) loadSales(); /* eslint-disable-next-line */ }, [filters]);

  const onDelete = async (s) => {
    if (!confirm('Hapus transaksi ini?')) return;
    try { await deleteSale(s.id); toast.success('Transaksi dihapus.'); loadSales(); }
    catch (e) { toast.error(e.message); }
  };

  if (loading) return <div className="py-16"><Spinner /></div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Catat Penjualan</h1>
          <p className="text-sm text-muted">Input cepat, untung langsung terhitung.</p>
        </div>
        <button onClick={() => setShowForm(true)} disabled={!products.length || !channels.length} className="ub-btn-primary">
          <Plus size={18} /> Catat
        </button>
      </div>

      {(!products.length || !channels.length) && (
        <p className="ub-card p-4 text-sm text-muted">Tambahkan minimal 1 produk dan 1 kanal dulu.</p>
      )}

      {/* Filter */}
      <div className="ub-card flex flex-wrap items-end gap-3 p-4">
        <div><label className="ub-label text-xs">Dari</label>
          <input type="date" className="ub-input py-2" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} /></div>
        <div><label className="ub-label text-xs">Sampai</label>
          <input type="date" className="ub-input py-2" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} /></div>
        <div><label className="ub-label text-xs">Kanal</label>
          <select className="ub-input py-2" value={filters.channelId} onChange={(e) => setFilters((f) => ({ ...f, channelId: e.target.value }))}>
            <option value="">Semua</option>
            {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div className="flex-1 min-w-[160px]"><label className="ub-label text-xs">Cari</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="ub-input py-2 pl-9" placeholder="Produk / catatan"
              value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} />
          </div></div>
      </div>

      {/* Riwayat */}
      {sales.length === 0 ? (
        <div className="ub-card p-10 text-center">
          <Receipt className="mx-auto text-muted" size={32} />
          <p className="mt-3 text-sm text-muted">Belum ada transaksi.</p>
        </div>
      ) : (
        <div className="ub-card divide-y divide-slate-100">
          {sales.map((s) => {
            const untung = saleNetProfit(s);
            return (
              <div key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.products?.name || 'Produk'} × {s.quantity}</p>
                  <p className="text-xs text-muted">{s.sales_channels?.name} · {s.transaction_date} · omzet {formatRupiah(saleGrossRevenue(s))}</p>
                  {s.notes && <p className="truncate text-xs text-muted">“{s.notes}”</p>}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-semibold ${untung >= 0 ? 'text-profit' : 'text-loss'}`}>{formatRupiah(untung)}</span>
                  <button onClick={() => onDelete(s)} className="rounded-lg p-1.5 text-loss hover:bg-loss/10"><Trash2 size={16} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <SaleForm businessId={business.id} products={products} channels={channels}
          onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); loadSales(); }} />
      )}
    </div>
  );
}

function SaleForm({ businessId, products, channels, onClose, onSaved }) {
  const toast = useToast();
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [channelId, setChannelId] = useState(channels[0]?.id || '');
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
  const totalNet = perUnit * (Number(quantity) || 0);

  const save = async () => {
    const q = validateQuantity(quantity);
    if (!q.valid) return toast.error(q.message);
    if (!product || !channel) return toast.error('Pilih produk dan kanal.');
    if (!(price > 0)) return toast.error('Harga jual harus lebih dari 0.');
    setBusy(true);
    try {
      await createSale(businessId, { product, channel, quantity, transactionDate: date, notes, sellingPrice: price });
      toast.success('Penjualan tercatat.');
      onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Catat Penjualan</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100"><X size={20} /></button>
        </div>
        <div className="mt-4 space-y-3">
          <div><label className="ub-label">Produk</label>
            <select className="ub-input" value={productId} onChange={(e) => setProductId(e.target.value)}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></div>
          <div><label className="ub-label">Kanal</label>
            <select className="ub-input" value={channelId} onChange={(e) => setChannelId(e.target.value)}>
              {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><label className="ub-label">Harga jual per porsi (Rp)</label>
            <input className="ub-input" inputMode="numeric" value={price} onChange={(e) => setPrice(parseRupiah(e.target.value))} />
            {price !== channelPrice && (
              <p className="mt-1 text-xs text-muted">Harga kanal {formatRupiah(channelPrice)}.{' '}
                <button type="button" className="font-medium text-secondary" onClick={() => setPrice(channelPrice)}>Pakai harga kanal</button>
              </p>
            )}</div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="ub-label">Jumlah</label>
              <input type="number" min="1" className="ub-input" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></div>
            <div><label className="ub-label">Tanggal</label>
              <input type="date" className="ub-input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          </div>
          <div><label className="ub-label">Catatan (opsional)</label>
            <input className="ub-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. pesanan grup" /></div>

          <div className="rounded-xl bg-canvas p-3 text-sm">
            <div className="flex justify-between"><span className="text-muted">Omzet</span><b>{formatRupiah(price * quantity)}</b></div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted">Untung bersih</span>
              <b className={totalNet >= 0 ? 'text-profit' : 'text-loss'}>{formatRupiah(totalNet)}</b>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="ub-btn-ghost">Batal</button>
          <button onClick={save} disabled={busy} className="ub-btn-primary">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </div>
  );
}
