import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Store, Calculator } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { formatRupiah, parseRupiah } from '../utils/currency.js';
import {
  calculateHPP, calculateChannelProfit, calculateProfitMargin, calculateMinimumSellingPrice,
} from '../utils/calculations.js';
import { validatePercentInput } from '../utils/validators.js';
import { listChannels, createChannel, updateChannel, deleteChannel, upsertChannelPrice } from '../services/channelService.js';
import { listProducts, priceForChannel } from '../services/productService.js';

export default function ChannelsPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [channels, setChannels] = useState([]);
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [calcProduct, setCalcProduct] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [ch, pr] = await Promise.all([listChannels(business.id), listProducts(business.id)]);
      setChannels(ch);
      setProducts(pr);
      if (!calcProduct && pr.length) setCalcProduct(pr[0].id);
    } finally { setLoading(false); }
  };
  useEffect(() => { if (business) load(); }, [business]);

  const onDelete = async (c) => {
    if (!confirm(`Hapus kanal "${c.name}"?`)) return;
    try { await deleteChannel(c.id); toast.success('Kanal dihapus.'); load(); }
    catch (e) { toast.error(e.message); }
  };

  const savePrice = async (productId, channelId, value) => {
    try {
      const row = await upsertChannelPrice(productId, channelId, value);
      // Perbarui state lokal supaya untung/margin langsung terhitung ulang tanpa reload.
      setProducts((list) => list.map((p) => p.id !== productId ? p : {
        ...p,
        product_channel_prices: [
          ...(p.product_channel_prices || []).filter((x) => x.sales_channel_id !== channelId),
          row,
        ],
      }));
      toast.success('Harga kanal tersimpan.');
    } catch (e) { toast.error(e.message); }
  };

  if (loading) return <div className="py-16"><Spinner /></div>;

  const product = products.find((p) => p.id === calcProduct);
  const hpp = product ? calculateHPP(product.ingredients) : 0;
  const targetMargin = business?.target_margin ?? 0.2;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Kanal Penjualan</h1>
          <p className="text-sm text-muted">Atur komisi, kemasan, dan promo tiap kanal.</p>
        </div>
        <button onClick={() => setEditing({})} className="ub-btn-primary"><Plus size={18} /> Tambah</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {channels.map((c) => (
          <div key={c.id} className="ub-card p-4">
            <div className="flex items-start justify-between">
              <h3 className="flex items-center gap-2 font-semibold"><Store size={16} className="text-secondary" /> {c.name}</h3>
              <div className="flex gap-1">
                <button onClick={() => setEditing(c)} className="rounded-lg p-1.5 text-muted hover:bg-slate-100"><Pencil size={16} /></button>
                <button onClick={() => onDelete(c)} className="rounded-lg p-1.5 text-loss hover:bg-loss/10"><Trash2 size={16} /></button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span>Komisi <b className="text-ink">{(c.commission_percentage * 100).toFixed(1)}%</b></span>
              <span>Kemasan <b className="text-ink">{formatRupiah(c.packaging_cost)}</b></span>
              <span>Promo <b className="text-ink">{formatRupiah(c.seller_promotion)}</b></span>
            </div>
          </div>
        ))}
      </div>

      {/* Simulasi untung per kanal untuk 1 produk */}
      <div className="ub-card p-5">
        <h2 className="flex items-center gap-2 font-semibold"><Calculator size={18} className="text-secondary" /> Untung per Kanal</h2>
        {products.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Tambahkan produk dulu untuk melihat simulasi untung.</p>
        ) : (
          <>
            <select className="ub-input mt-3 max-w-xs" value={calcProduct} onChange={(e) => setCalcProduct(e.target.value)}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <p className="mt-2 text-sm text-muted">
              HPP: <b className="text-ink">{formatRupiah(hpp)}</b> · harga dasar {formatRupiah(product?.base_price)}.
              Ubah harga jual per kanal langsung di tabel (tersimpan saat kolom ditinggalkan).
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-muted">
                    <th className="py-2">Kanal</th><th>Harga jual</th><th>Untung/porsi</th><th>Margin</th><th>Harga min. (target {Math.round(targetMargin * 100)}%)</th>
                  </tr>
                </thead>
                <tbody>
                  {channels.map((c) => {
                    const price = priceForChannel(product, c.id);
                    const net = calculateChannelProfit({
                      sellingPrice: price, hpp,
                      commissionRate: c.commission_percentage,
                      packagingCost: c.packaging_cost, sellerPromotion: c.seller_promotion,
                    });
                    const margin = calculateProfitMargin(net, price);
                    const minPrice = calculateMinimumSellingPrice({
                      hpp, packagingCost: c.packaging_cost, sellerPromotion: c.seller_promotion,
                      commissionRate: c.commission_percentage, targetMargin,
                    });
                    return (
                      <tr key={c.id} className="border-b border-slate-100">
                        <td className="py-2">{c.name}</td>
                        <td>
                          <PriceInput key={`${product.id}-${c.id}`} value={price}
                            onCommit={(v) => savePrice(product.id, c.id, v)} />
                        </td>
                        <td className={net >= 0 ? 'text-profit font-medium' : 'text-loss font-medium'}>
                          {formatRupiah(net)}{net < 0 && ' ⚠️'}
                        </td>
                        <td>{(margin * 100).toFixed(1)}%</td>
                        <td>{minPrice === null ? '—' : formatRupiah(minPrice)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {editing !== null && (
        <ChannelModal businessId={business.id} channel={editing.id ? editing : null}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}

/** Input harga di tabel; simpan ke server hanya saat nilainya benar-benar berubah. */
function PriceInput({ value, onCommit }) {
  const [draft, setDraft] = useState(String(value));
  const commit = () => {
    const v = parseRupiah(draft);
    if (v !== Number(value)) onCommit(v);
    setDraft(String(v));
  };
  return (
    <input className="ub-input w-28 py-1.5" inputMode="numeric" value={draft}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  );
}

function ChannelModal({ businessId, channel, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(channel?.name || '');
  const [commission, setCommission] = useState(channel ? channel.commission_percentage * 100 : 20);
  const [packaging, setPackaging] = useState(channel?.packaging_cost || 0);
  const [promo, setPromo] = useState(channel?.seller_promotion || 0);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!name.trim()) return toast.error('Nama kanal wajib diisi.');
    const pc = validatePercentInput(commission, { field: 'Komisi' });
    if (!pc.valid) return toast.error(pc.message);
    setBusy(true);
    const payload = {
      name: name.trim(),
      commission_percentage: Number(commission) / 100,
      packaging_cost: Number(packaging) || 0,
      seller_promotion: Number(promo) || 0,
    };
    try {
      if (channel) await updateChannel(channel.id, payload);
      else await createChannel(businessId, payload);
      toast.success('Kanal tersimpan.');
      onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{channel ? 'Edit Kanal' : 'Kanal Baru'}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100"><X size={20} /></button>
        </div>
        <div className="mt-4 space-y-3">
          <div><label className="ub-label">Nama kanal</label>
            <input className="ub-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="GoFood" /></div>
          <div><label className="ub-label">Komisi (%)</label>
            <input className="ub-input" inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} placeholder="20" /></div>
          <div><label className="ub-label">Ongkos kemasan (Rp)</label>
            <input className="ub-input" inputMode="numeric" value={packaging} onChange={(e) => setPackaging(parseRupiah(e.target.value))} placeholder="1000" /></div>
          <div><label className="ub-label">Promo ditanggung seller (Rp)</label>
            <input className="ub-input" inputMode="numeric" value={promo} onChange={(e) => setPromo(parseRupiah(e.target.value))} placeholder="0" /></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="ub-btn-ghost">Batal</button>
          <button onClick={save} disabled={busy} className="ub-btn-primary">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </div>
  );
}
