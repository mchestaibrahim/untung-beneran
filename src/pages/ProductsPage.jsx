import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, PackagePlus, Package, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PageSkeleton } from '../components/common/Skeleton.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { useDialog } from '../hooks/useDialog.js';
import { useGuardedClose } from '../hooks/useGuardedClose.jsx';
import { invalidateCatalog } from '../hooks/useCatalog.js';
import RupiahInput from '../components/common/RupiahInput.jsx';
import FieldError, { errorProps, focusFirstError } from '../components/common/FieldError.jsx';
import { friendlyError } from '../services/errorMessage.js';
import LoadError from '../components/common/LoadError.jsx';
import { scheduleDelete, extendDelete, pauseDelete, isPendingDelete, UNDO_MS } from '../services/deferredDelete.js';
import { keepaliveDelete } from '../services/keepaliveDelete.js';
import Reveal from '../components/common/Reveal.jsx';
import { formatRupiah } from '../utils/currency.js';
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
  const [loadError, setLoadError] = useState(null);

  // Skeleton hanya sebelum data pertama tiba; muat ulang (setelah simpan/hapus) berjalan di latar
  // tanpa mengganti halaman. Efek bergantung pada id usaha, bukan objek (event auth tidak memicu muat).
  const hasData = useRef(false);
  const load = async () => {
    if (!hasData.current) setLoading(true);
    setLoadError(null);
    try {
      // Produk yang sedang menunggu dihapus (masih bisa diurungkan) tidak ditampilkan lagi.
      setProducts((await listProducts(business.id)).filter((p) => !isPendingDelete(p.id)));
      hasData.current = true;
    } catch (e) {
      setLoadError(friendlyError(e, 'Daftar produk belum bisa dimuat.'));
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (business?.id) load(); }, [business?.id]);

  // H3: hapus langsung hilang dari daftar, "Urungkan" selama UNDO_MS (lihat deferredDelete).
  const onDelete = (p) => {
    setProducts((list) => list.filter((x) => x.id !== p.id));
    const undo = scheduleDelete(p.id, () => deleteProduct(p.id), {
      onUnload: () => keepaliveDelete('products', p.id),
      onDone: () => invalidateCatalog(business.id),
      onError: (e) => { toast.error(friendlyError(e, 'Produk belum terhapus. Coba lagi.')); load(); },
    });
    toast.undo(`Produk "${p.name}" akan terhapus dalam ${UNDO_MS / 1000} detik. Penjualan yang sudah tercatat tetap tersimpan.`, () => { undo(); load(); }, UNDO_MS, {
      group: 'produk', plural: (n) => `${n} produk akan terhapus dalam ${UNDO_MS / 1000} detik. Penjualan yang sudah tercatat tetap tersimpan.`,
      extend: () => extendDelete(p.id), pause: () => pauseDelete(p.id),
    });
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Produk & Modal</h1>
          <p className="text-sm text-muted">Kelola produk dan modal per porsi (HPP).</p>
        </div>
        {!loadError && (
          <button type="button" onClick={() => setEditing({})} className="ub-btn-primary min-h-[44px]">
            <Plus size={18} aria-hidden="true" /> Tambah Produk
          </button>
        )}
      </div>

      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : products.length === 0 ? (
        <div className="ub-card flex flex-col items-center p-10 text-center">
          <PackagePlus className="text-muted" size={32} aria-hidden="true" />
          <h2 className="mt-3 font-bold">Belum ada produk</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">Tambahkan produk beserta bahannya. Modal per porsi dihitung otomatis.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Link to="/produk/setup" className="ub-btn-primary min-h-[44px] justify-center">
              <Sparkles size={18} aria-hidden="true" /> Setup cepat dari template
            </Link>
            <button type="button" onClick={() => setEditing({})} className="ub-btn-secondary min-h-[44px] justify-center">
              <Plus size={18} aria-hidden="true" /> Tambah satu per satu
            </button>
          </div>
        </div>
      ) : (
        <section aria-labelledby="produk-daftar-heading">
        {/* F14: heading seksi supaya hierarki h1 -> h2 -> h3 tidak melompat saat ada data. */}
        <h2 id="produk-daftar-heading" className="sr-only">Daftar produk</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {products.map((p, i) => {
            const hpp = calculateHPP(p.ingredients);
            const estProfit = (p.base_price || 0) - hpp;
            const margin = calculateProfitMargin(estProfit, p.base_price || 0);
            const health = margin >= 0.2 ? ['Sehat', 'text-profit'] : margin >= 0.1 ? ['Waspada', 'text-warning'] : ['Tipis', 'text-loss'];
            return (
              <Reveal soft key={p.id} delay={(i % 2) * 80} className="ub-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="ub-avatar">
                      <Package size={17} aria-hidden="true" className="text-accent" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-bold">{p.name}</h3>
                      <p className="text-xs text-muted">{p.ingredients?.length || 0} bahan</p>
                    </div>
                  </div>
                  <div className="-mr-2 -mt-2 flex">
                    <button type="button" onClick={() => setEditing(p)} aria-label={`Ubah ${p.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"><Pencil size={16} aria-hidden="true" /></button>
                    <button type="button" onClick={() => onDelete(p)} aria-label={`Hapus ${p.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-loss/10 hover:text-loss-strong focus-visible:text-loss-strong"><Trash2 size={16} aria-hidden="true" /></button>
                  </div>
                </div>
                {/* Fase 3: 3 kolom bila muat, turun ke 2 kolom di layar 320px / zoom besar (angka tidak terpotong). */}
                <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(5.75rem,1fr))] gap-2 text-sm">
                  <Cell label="Harga" value={formatRupiah(p.base_price)} />
                  <Cell label="Modal (HPP)" value={formatRupiah(hpp)} />
                  <Cell label="Untung" value={formatRupiah(estProfit)} tone={estProfit >= 0 ? 'text-profit' : 'text-loss'} />
                </div>
                <p className="mt-2.5 text-xs text-muted">
                  Margin perkiraan di harga dasar:{' '}
                  <b className={`tabular-nums ${health[1]}`}>{(margin * 100).toFixed(1).replace('.', ',')}% · {health[0]}</b>
                </p>
              </Reveal>
            );
          })}
        </div>
        </section>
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
    <div className="min-w-0 rounded-lg bg-canvas p-2">
      <p className="truncate text-xs text-muted">{label}</p>
      <p className={`whitespace-nowrap text-[13px] font-bold tabular-nums sm:text-sm ${tone}`}>{value}</p>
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

  const [errors, setErrors] = useState({});

  const save = async () => {
    const next = {
      'product-name': name.trim() ? '' : 'Isi nama produknya, mis. Ayam Geprek.',
      'product-price': Number(basePrice) > 0 ? '' : 'Isi harga jual, minimal Rp 1.',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      focusFirstError(next, ['product-name', 'product-price']);
      return;
    }
    setBusy(true);
    try {
      let prod = product;
      if (prod) {
        prod = await updateProduct(prod.id, { name: name.trim(), base_price: Number(basePrice) || 0, description });
      } else {
        prod = await createProduct(businessId, { name: name.trim(), base_price: Number(basePrice) || 0, description });
      }
      await replaceIngredients(prod.id, ingredients);
      invalidateCatalog(businessId);
      toast.success('Produk tersimpan.');
      onSaved();
    } catch (e) { toast.error(friendlyError(e, 'Produk belum tersimpan. Coba lagi.')); } finally { setBusy(false); }
  };

  const snapshot = JSON.stringify({ name, basePrice: Number(basePrice) || 0, description, ingredients });
  const initial = useRef(snapshot);
  const { requestClose, onBackdrop, confirm } = useGuardedClose(snapshot !== initial.current && !busy, onClose, 'produk ini');
  const dialogRef = useDialog(requestClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onMouseDown={onBackdrop}>
      {confirm}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="product-modal-title"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl bg-surface sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <h2 id="product-modal-title" className="text-lg font-bold">{product ? 'Edit Produk' : 'Produk Baru'}</h2>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          <div>
            <label htmlFor="product-name" className="ub-label">Nama produk</label>
            <input id="product-name" className="ub-input" value={name} placeholder="Ayam Geprek"
              onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, 'product-name': '' })); }}
              {...errorProps('product-name', errors['product-name'])} />
            <FieldError id="product-name-error" message={errors['product-name']} />
          </div>
          <div>
            <label htmlFor="product-price" className="ub-label">Harga jual dasar (Rp)</label>
            <RupiahInput id="product-price" value={basePrice} placeholder="15.000"
              onChange={(v) => { setBasePrice(v); setErrors((x) => ({ ...x, 'product-price': '' })); }}
              {...errorProps('product-price', errors['product-price'])} />
            <FieldError id="product-price-error" message={errors['product-price']} />
          </div>
          <div>
            <label htmlFor="product-desc" className="ub-label">Deskripsi (opsional)</label>
            <input id="product-desc" className="ub-input" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div role="group" aria-labelledby="product-ing-label">
            <div className="mb-1.5 flex items-center justify-between">
              <span id="product-ing-label" className="ub-label mb-0">Bahan</span>
              <button type="button" onClick={addIng} className="min-h-[44px] text-sm font-semibold text-brand-strong">+ Tambah bahan</button>
            </div>
            <div className="space-y-2">
              {ingredients.map((it, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5">
                  <input className="ub-input py-2 text-sm" placeholder="Nama" aria-label={`Nama bahan ${idx + 1}`} value={it.name}
                    onChange={(e) => setIng(idx, 'name', e.target.value)} />
                  <RupiahInput className="w-24 py-2 text-sm" placeholder="Harga" aria-label={`Harga bahan ${idx + 1}`} value={it.price}
                    onChange={(v) => setIng(idx, 'price', v)} />
                  <input className="ub-input w-16 py-2 text-sm" inputMode="decimal" placeholder="Qty" aria-label={`Jumlah bahan ${idx + 1} per porsi`} value={it.quantity_per_serving}
                    onChange={(e) => setIng(idx, 'quantity_per_serving', Number(e.target.value) || 0)} />
                  <button type="button" onClick={() => removeIng(idx)} aria-label={`Hapus bahan ${idx + 1}`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-loss/10 hover:text-loss-strong focus-visible:text-loss-strong"><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              ))}
            </div>
            <div className="mt-2 rounded-lg bg-canvas p-2.5 text-sm">
              HPP per porsi: <b className="text-brand">{formatRupiah(hpp)}</b>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
          <button type="button" onClick={requestClose} className="ub-btn-ghost min-h-[44px]">Batal</button>
          <button type="button" onClick={save} disabled={busy} className="ub-btn-primary min-h-[44px]">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </div>
  );
}
