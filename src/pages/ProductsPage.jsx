import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, PackagePlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { formatRupiah, parseRupiah } from '../utils/currency.js';
import { calculateHPP, calculateProfitMargin } from '../utils/calculations.js';
import {
  listProducts, createProduct, updateProduct, deleteProduct, replaceIngredients,
} from '../services/productService.js';

export default function ProductsPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null); // null | {} | product

  const load = async () => {
    setLoading(true);
    try {
      setProducts(await listProducts(business.id));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { if (business) load(); }, [business]);

  const onDelete = async (p) => {
    if (!confirm(`Hapus produk "${p.name}"?`)) return;
    try {
      await deleteProduct(p.id);
      toast.success('Produk dihapus.');
      load();
    } catch (e) { toast.error(e.message); }
  };

  if (loading) return <div className="py-16"><Spinner /></div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Produk & HPP</h1>
          <p className="text-sm text-muted">Kelola produk dan modal per porsi.</p>
        </div>
        <button onClick={() => setEditing({})} className="ub-btn-primary"><Plus size={18} /> Tambah</button>
      </div>

      {products.length === 0 ? (
        <div className="ub-card p-10 text-center">
          <PackagePlus className="mx-auto text-muted" size={32} />
          <p className="mt-3 text-sm text-muted">Belum ada produk. Tambahkan produk pertamamu.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {products.map((p) => {
            const hpp = calculateHPP(p.ingredients);
            const estProfit = (p.base_price || 0) - hpp;
            const margin = calculateProfitMargin(estProfit, p.base_price || 0);
            return (
              <div key={p.id} className="ub-card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{p.name}</h3>
                    <p className="text-xs text-muted">{p.ingredients?.length || 0} bahan</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditing(p)} className="rounded-lg p-1.5 text-muted hover:bg-slate-100"><Pencil size={16} /></button>
                    <button onClick={() => onDelete(p)} className="rounded-lg p-1.5 text-loss hover:bg-loss/10"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <Cell label="Harga" value={formatRupiah(p.base_price)} />
                  <Cell label="HPP" value={formatRupiah(hpp)} />
                  <Cell label="Untung" value={formatRupiah(estProfit)} tone={estProfit >= 0 ? 'text-profit' : 'text-loss'} />
                </div>
                <p className="mt-2 text-xs text-muted">Margin perkiraan: <b className={margin >= 0.2 ? 'text-profit' : margin >= 0.1 ? 'text-warning' : 'text-loss'}>{(margin * 100).toFixed(1)}%</b></p>
              </div>
            );
          })}
        </div>
      )}

      {editing !== null && (
        <ProductModal
          businessId={business.id}
          product={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

function Cell({ label, value, tone = 'text-ink' }) {
  return (
    <div className="rounded-lg bg-canvas p-2">
      <p className="text-[11px] text-muted">{label}</p>
      <p className={`font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function ProductModal({ businessId, product, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(product?.name || '');
  const [basePrice, setBasePrice] = useState(product?.base_price || 0);
  const [description, setDescription] = useState(product?.description || '');
  const [ingredients, setIngredients] = useState(
    product?.ingredients?.length
      ? product.ingredients.map((i) => ({ name: i.name, price: i.price, quantity_per_serving: i.quantity_per_serving }))
      : [{ name: '', price: 0, quantity_per_serving: 1 }]
  );
  const [busy, setBusy] = useState(false);

  const hpp = calculateHPP(ingredients);

  const setIng = (idx, key, val) =>
    setIngredients((list) => list.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  const addIng = () => setIngredients((l) => [...l, { name: '', price: 0, quantity_per_serving: 1 }]);
  const removeIng = (idx) => setIngredients((l) => l.filter((_, i) => i !== idx));

  const save = async () => {
    if (!name.trim()) return toast.error('Nama produk wajib diisi.');
    setBusy(true);
    try {
      let prod = product;
      if (prod) {
        prod = await updateProduct(prod.id, { name: name.trim(), base_price: Number(basePrice) || 0, description });
      } else {
        prod = await createProduct(businessId, { name: name.trim(), base_price: Number(basePrice) || 0, description });
      }
      await replaceIngredients(prod.id, ingredients);
      toast.success('Produk tersimpan.');
      onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{product ? 'Edit Produk' : 'Produk Baru'}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100"><X size={20} /></button>
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <label className="ub-label">Nama produk</label>
            <input className="ub-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ayam Geprek" />
          </div>
          <div>
            <label className="ub-label">Harga jual dasar</label>
            <input className="ub-input" inputMode="numeric" value={basePrice}
              onChange={(e) => setBasePrice(parseRupiah(e.target.value))} placeholder="15000" />
          </div>
          <div>
            <label className="ub-label">Deskripsi (opsional)</label>
            <input className="ub-input" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="ub-label mb-0">Bahan</label>
              <button onClick={addIng} className="text-sm font-medium text-secondary">+ Tambah bahan</button>
            </div>
            <div className="space-y-2">
              {ingredients.map((it, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5">
                  <input className="ub-input py-2 text-sm" placeholder="Nama" value={it.name}
                    onChange={(e) => setIng(idx, 'name', e.target.value)} />
                  <input className="ub-input w-24 py-2 text-sm" inputMode="numeric" placeholder="Harga" value={it.price}
                    onChange={(e) => setIng(idx, 'price', parseRupiah(e.target.value))} />
                  <input className="ub-input w-16 py-2 text-sm" inputMode="decimal" placeholder="Qty" value={it.quantity_per_serving}
                    onChange={(e) => setIng(idx, 'quantity_per_serving', Number(e.target.value) || 0)} />
                  <button onClick={() => removeIng(idx)} className="rounded-lg p-1.5 text-loss hover:bg-loss/10"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <div className="mt-2 rounded-lg bg-canvas p-2.5 text-sm">
              HPP per porsi: <b className="text-primary">{formatRupiah(hpp)}</b>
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
