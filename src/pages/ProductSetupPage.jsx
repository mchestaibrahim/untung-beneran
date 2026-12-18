import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2, ChevronDown, Sparkles, PackagePlus, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../components/common/Toast.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';
import RupiahInput from '../components/common/RupiahInput.jsx';
import { friendlyError } from '../services/errorMessage.js';
import { invalidateCatalog } from '../hooks/useCatalog.js';
import { formatRupiah } from '../utils/currency.js';
import { calculateHPP } from '../utils/calculations.js';
import { createProductsBatch } from '../services/productService.js';
import { draftIngredientsFor } from '../data/productTemplates.js';
import { suggestIngredientsAI, aiEnabled } from '../services/ingredientAI.js';
import { getSurvey } from '../services/surveyService.js';

// Smart Product Setup: siapkan BEBERAPA produk sekaligus dari hasil survey.
// Template hanya mengusulkan NAMA bahan; harga jual, harga bahan, dan takaran
// WAJIB diisi/dikonfirmasi pengguna. HPP dihitung otomatis dari angka pengguna.
// Tidak ada yang tersimpan sampai tombol "Simpan Semua Produk" ditekan, dan
// penyimpanan aman (semua-atau-tidak-sama-sekali lewat createProductsBatch).

let uid = 0;
const nextId = () => `d${uid++}`;

function newDraft(category, name = '') {
  return { localId: nextId(), name, base_price: 0, description: '', open: true, category,
    // ingredientsTouched: true setelah pengguna mengedit/menambah/menghapus bahan
    // secara manual. Selama false, mengetik nama produk boleh menimpa daftar bahan
    // dengan usulan baru; setelah disentuh, jangan diganggu.
    ingredientsTouched: false,
    ingredients: draftIngredientsFor(name, category) };
}

export default function ProductSetupPage() {
  const { business } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // Kategori dari survey dipakai untuk menebak nama bahan (bukan harga).
  const categoryRef = useRef('');
  const [drafts, setDrafts] = useState(() => [newDraft('')]);
  const [busy, setBusy] = useState(false);

  // Ambil kategori survey sekali untuk menyempurnakan usulan bahan (opsional).
  useEffect(() => {
    if (!business?.id) return;
    getSurvey(business.id).then((row) => { categoryRef.current = row?.answers?.category || ''; }).catch(() => {});
  }, [business?.id]);

  const patch = (localId, changes) =>
    setDrafts((list) => list.map((d) => (d.localId === localId ? { ...d, ...changes } : d)));

  const addDraft = () => setDrafts((l) => [...l, newDraft(categoryRef.current)]);
  const removeDraft = (localId) => setDrafts((l) => l.filter((d) => d.localId !== localId));

  // Debounce + pembatalan per-draft untuk panggilan AI (hindari spam saat mengetik).
  const aiTimers = useRef({});
  const aiAborts = useRef({});

  // Minta usulan bahan (AI bila tersedia, else template). Hanya mengganti NAMA
  // bahan; harga & takaran tetap kosong. Tidak menimpa bila pengguna sudah
  // menyentuh bahan (ingredientsTouched) -- dicek lagi saat hasil tiba.
  const requestSuggestions = (localId, name, category) => {
    aiAborts.current[localId]?.abort();
    const controller = new AbortController();
    aiAborts.current[localId] = controller;
    patch(localId, { aiLoading: aiEnabled() });
    suggestIngredientsAI(name, category, controller.signal).then(({ names, source }) => {
      setDrafts((list) => list.map((d) => {
        if (d.localId !== localId) return d;
        if (d.ingredientsTouched) return { ...d, aiLoading: false }; // jangan ganggu editan pengguna
        return {
          ...d, aiLoading: false, aiSource: source,
          ingredients: names.map((n) => ({ name: n, price: 0, quantity_per_serving: 1 })),
        };
      }));
    });
  };

  // Nama produk berubah: perbarui nama segera; usulan bahan menyusul (debounce 600ms)
  // selama pengguna belum mengedit bahan secara manual.
  const onName = (d, name) => {
    patch(d.localId, { name });
    clearTimeout(aiTimers.current[d.localId]);
    if (d.ingredientsTouched || name.trim().length < 2) return;
    aiTimers.current[d.localId] = setTimeout(
      () => requestSuggestions(d.localId, name, d.category), 600,
    );
  };

  // Mengedit/menambah/menghapus bahan menandai draft sebagai "disentuh" supaya
  // mengetik nama tidak lagi menimpa daftar bahannya.
  const setIng = (localId, idx, key, val) => setDrafts((list) => list.map((d) =>
    d.localId === localId
      ? { ...d, ingredientsTouched: true, ingredients: d.ingredients.map((it, i) => (i === idx ? { ...it, [key]: val } : it)) }
      : d));
  const addIng = (localId) => setDrafts((list) => list.map((d) =>
    d.localId === localId ? { ...d, ingredientsTouched: true, ingredients: [...d.ingredients, { name: '', price: 0, quantity_per_serving: 1 }] } : d));
  const removeIng = (localId, idx) => setDrafts((list) => list.map((d) =>
    d.localId === localId ? { ...d, ingredientsTouched: true, ingredients: d.ingredients.filter((_, i) => i !== idx) } : d));

  // Validasi: tiap produk butuh nama & harga jual > 0. Bahan tanpa nama diabaikan
  // saat simpan (replaceIngredients memfilter), jadi tidak wajib semua terisi.
  const validate = () => {
    if (drafts.length === 0) return 'Tambahkan minimal satu produk.';
    for (const d of drafts) {
      if (!d.name.trim()) return 'Setiap produk harus punya nama.';
      if (!(Number(d.base_price) > 0)) return `Isi harga jual untuk "${d.name.trim() || 'produk'}".`;
    }
    return '';
  };

  const saveAll = async () => {
    const err = validate();
    if (err) { toast.error(err); return; }
    setBusy(true);
    try {
      const payload = drafts.map((d) => ({
        name: d.name.trim(),
        base_price: Number(d.base_price) || 0,
        description: d.description?.trim() || null,
        ingredients: d.ingredients.filter((i) => i.name.trim()),
      }));
      await createProductsBatch(business.id, payload);
      invalidateCatalog(business.id);
      toast.success(`${payload.length} produk tersimpan.`);
      navigate('/produk', { replace: true });
    } catch (e) {
      toast.error(friendlyError(e, 'Produk belum tersimpan. Tidak ada yang tersimpan sebagian — coba lagi.'));
    } finally { setBusy(false); }
  };

  const skip = () => navigate(params.get('from') === 'survey' ? '/dashboard' : '/produk', { replace: true });

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6"><BrandLogo size={30} withText /></div>

        <div className="ub-card ub-rise p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles size={14} aria-hidden="true" /> Smart Product Setup
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em]">Siapkan produkmu sekaligus</h1>
          <p className="mt-1 text-sm text-muted">
            Ketik nama produk, {aiEnabled() ? 'AI' : 'template'} bantu susun daftar bahannya. Kamu tinggal lengkapi harga jual,
            harga bahan, dan takaran — modal (HPP) dihitung otomatis. Belum ada yang tersimpan sampai kamu tekan Simpan.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {drafts.map((d, i) => (
            <DraftCard key={d.localId} draft={d} index={i} canRemove={drafts.length > 1}
              onName={onName} patch={patch} removeDraft={removeDraft}
              setIng={setIng} addIng={addIng} removeIng={removeIng} />
          ))}
        </div>

        <button type="button" onClick={addDraft}
          className="ub-btn-secondary mt-3 min-h-[44px] w-full justify-center">
          <Plus size={18} aria-hidden="true" /> Tambah produk lain
        </button>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-between">
          <button type="button" onClick={skip} className="ub-btn-ghost min-h-[48px]">Lewati dulu</button>
          <button type="button" onClick={saveAll} disabled={busy} className="ub-btn-primary min-h-[48px]">
            {busy ? 'Menyimpan…' : `Simpan ${drafts.length} Produk`} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function DraftCard({ draft: d, index, canRemove, onName, patch, removeDraft, setIng, addIng, removeIng }) {
  const hpp = calculateHPP(d.ingredients);
  const profit = (Number(d.base_price) || 0) - hpp;

  return (
    <div className="ub-card overflow-hidden">
      <div className="flex items-center gap-3 p-4">
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-sm font-bold text-accent">
          {index + 1}
        </span>
        <input className="ub-input flex-1" placeholder="Nama produk, mis. Ayam Geprek"
          aria-label={`Nama produk ${index + 1}`} value={d.name}
          onChange={(e) => onName(d, e.target.value)} />
        <button type="button" onClick={() => patch(d.localId, { open: !d.open })}
          aria-expanded={d.open} aria-label={d.open ? 'Tutup rincian' : 'Buka rincian'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-canvas">
          <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${d.open ? 'rotate-180' : ''}`} />
        </button>
        {canRemove && (
          <button type="button" onClick={() => removeDraft(d.localId)} aria-label={`Hapus produk ${index + 1}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-loss/10 hover:text-loss-strong">
            <Trash2 size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {d.open && (
        <div className="space-y-3 border-t border-line px-4 py-4">
          <div>
            <label className="ub-label" htmlFor={`price-${d.localId}`}>Harga jual (Rp)</label>
            <RupiahInput id={`price-${d.localId}`} value={d.base_price} placeholder="mis. 15.000"
              onChange={(v) => patch(d.localId, { base_price: v })} />
          </div>

          <div role="group" aria-label={`Bahan produk ${index + 1}`}>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="ub-label mb-0 flex items-center gap-1.5">
                Bahan (usulan — bisa diedit/dihapus)
                {d.aiLoading && <span className="text-xs font-normal text-accent" aria-live="polite">· menyusun…</span>}
                {!d.aiLoading && d.aiSource === 'ai' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                    <Sparkles size={11} aria-hidden="true" /> AI
                  </span>
                )}
              </span>
              <button type="button" onClick={() => addIng(d.localId)} className="min-h-[44px] shrink-0 text-sm font-semibold text-brand-strong">+ Bahan</button>
            </div>
            <div className="space-y-2">
              {d.ingredients.map((it, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5">
                  <input className="ub-input py-2 text-sm" placeholder="Nama bahan" aria-label={`Nama bahan ${idx + 1}`}
                    value={it.name} onChange={(e) => setIng(d.localId, idx, 'name', e.target.value)} />
                  <RupiahInput className="w-24 py-2 text-sm" placeholder="Harga" aria-label={`Harga bahan ${idx + 1}`}
                    value={it.price} onChange={(v) => setIng(d.localId, idx, 'price', v)} />
                  <input className="ub-input w-16 py-2 text-sm" inputMode="decimal" placeholder="Qty"
                    aria-label={`Takaran bahan ${idx + 1} per porsi`} value={it.quantity_per_serving}
                    onChange={(e) => setIng(d.localId, idx, 'quantity_per_serving', Number(e.target.value) || 0)} />
                  <button type="button" onClick={() => removeIng(d.localId, idx)} aria-label={`Hapus bahan ${idx + 1}`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-loss/10 hover:text-loss-strong">
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* HPP & untung perkiraan tampil hanya sebagai informasi; dihitung dari
              angka yang pengguna isi (bukan dari sistem). */}
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-canvas p-2.5">
              <p className="text-xs text-muted">Modal (HPP) / porsi</p>
              <p className="font-bold text-brand tabular-nums">{formatRupiah(hpp)}</p>
            </div>
            <div className="rounded-lg bg-canvas p-2.5">
              <p className="text-xs text-muted">Untung / porsi</p>
              <p className={`font-bold tabular-nums ${profit >= 0 ? 'text-profit' : 'text-loss'}`}>{formatRupiah(profit)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
