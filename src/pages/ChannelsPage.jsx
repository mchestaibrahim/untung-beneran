import { useEffect, useId, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, X, Store, Calculator } from 'lucide-react';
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
import Money from '../components/common/Money.jsx';
import Reveal from '../components/common/Reveal.jsx';
import { formatRupiah } from '../utils/currency.js';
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

  const [loadError, setLoadError] = useState(null);

  // Skeleton hanya sebelum data pertama tiba; muat ulang (setelah simpan/hapus) berjalan di latar
  // tanpa mengganti halaman. Efek bergantung pada id usaha, bukan objek (event auth tidak memicu muat).
  const hasData = useRef(false);
  const load = async () => {
    if (!hasData.current) setLoading(true);
    setLoadError(null);
    try {
      const [ch, pr] = await Promise.all([listChannels(business.id), listProducts(business.id)]);
      setChannels(ch.filter((c) => !isPendingDelete(c.id))); // yang menunggu dihapus tidak ditampilkan
      setProducts(pr);
      if (!calcProduct && pr.length) setCalcProduct(pr[0].id);
      hasData.current = true;
    } catch (e) {
      setLoadError(friendlyError(e, 'Daftar kanal belum bisa dimuat.'));
    } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (business?.id) load(); }, [business?.id]);

  // H3: hapus langsung hilang dari daftar, "Urungkan" selama UNDO_MS (lihat deferredDelete).
  const onDelete = (c) => {
    setChannels((list) => list.filter((x) => x.id !== c.id));
    const undo = scheduleDelete(c.id, () => deleteChannel(c.id), {
      onUnload: () => keepaliveDelete('sales_channels', c.id),
      onDone: () => invalidateCatalog(business.id),
      onError: (e) => { toast.error(friendlyError(e, 'Kanal belum terhapus. Coba lagi.')); load(); },
    });
    toast.undo(`Kanal "${c.name}" akan terhapus dalam ${UNDO_MS / 1000} detik, beserta harga produk khusus kanal ini.`, () => { undo(); load(); }, UNDO_MS, {
      group: 'kanal', plural: (n) => `${n} kanal akan terhapus dalam ${UNDO_MS / 1000} detik, beserta harga produk khusus kanal itu.`,
      extend: () => extendDelete(c.id), pause: () => pauseDelete(c.id),
    });
  };

  // L11: status simpan tampil di baris itu sendiri (PriceInput), bukan toast. Gagal dilempar ke sana.
  const savePrice = async (productId, channelId, value) => {
    const row = await upsertChannelPrice(productId, channelId, value);
    // Perbarui state lokal supaya untung/margin langsung terhitung ulang tanpa reload.
    setProducts((list) => list.map((p) => p.id !== productId ? p : {
      ...p,
      product_channel_prices: [
        ...(p.product_channel_prices || []).filter((x) => x.sales_channel_id !== channelId),
        row,
      ],
    }));
    invalidateCatalog(business.id);
  };

  if (loading) return <PageSkeleton />;

  const product = products.find((p) => p.id === calcProduct);
  const hpp = product ? calculateHPP(product.ingredients) : 0;
  const targetMargin = business?.target_margin ?? 0.2;
  // Angka satu kanal untuk produk terpilih; dipakai tabel (desktop) dan kartu (HP).
  const rowFor = (c) => {
    const price = priceForChannel(product, c.id);
    const net = calculateChannelProfit({
      sellingPrice: price, hpp,
      commissionRate: c.commission_percentage,
      packagingCost: c.packaging_cost, sellerPromotion: c.seller_promotion,
    });
    return {
      price, net,
      margin: calculateProfitMargin(net, price),
      minPrice: calculateMinimumSellingPrice({
        hpp, packagingCost: c.packaging_cost, sellerPromotion: c.seller_promotion,
        commissionRate: c.commission_percentage, targetMargin,
      }),
    };
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Kanal Penjualan</h1>
          <p className="text-sm text-muted">Atur komisi, kemasan, dan promo tiap kanal.</p>
        </div>
        {!loadError && (
          <button type="button" onClick={() => setEditing({})} className="ub-btn-primary min-h-[44px]">
            <Plus size={18} aria-hidden="true" /> Tambah Kanal
          </button>
        )}
      </div>

      {loadError ? <LoadError message={loadError} onRetry={load} /> : (
      <>
      {/* F14: heading seksi supaya hierarki h1 -> h2 -> h3 tidak melompat ke kartu kanal. */}
      <h2 className="sr-only">Daftar kanal</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {channels.map((c, i) => (
          <Reveal soft key={c.id} delay={(i % 2) * 80} className="ub-card p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="flex min-w-0 items-center gap-2 font-bold">
                <Store size={16} className="shrink-0 text-brand" aria-hidden="true" /> <span className="truncate">{c.name}</span>
              </h3>
              <div className="-mr-2 -mt-2 flex">
                <button type="button" onClick={() => setEditing(c)} aria-label={`Ubah kanal ${c.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"><Pencil size={16} aria-hidden="true" /></button>
                <button type="button" onClick={() => onDelete(c)} aria-label={`Hapus kanal ${c.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-loss/10 hover:text-loss-strong focus-visible:text-loss-strong"><Trash2 size={16} aria-hidden="true" /></button>
              </div>
            </div>
            <dl className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(5.75rem,1fr))] gap-2 text-sm">
              {[
                ['Komisi', `${(c.commission_percentage * 100).toFixed(1).replace('.', ',')}%`],
                ['Kemasan', formatRupiah(c.packaging_cost)],
                ['Promo', formatRupiah(c.seller_promotion)],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0 rounded-lg bg-canvas p-2">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="whitespace-nowrap font-bold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        ))}
      </div>

      {/* Simulasi untung per kanal untuk 1 produk */}
      <Reveal soft className="ub-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold"><Calculator size={18} className="text-brand" aria-hidden="true" /> Untung per Kanal</h2>
        {products.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Tambahkan produk dulu untuk melihat simulasi untung.</p>
        ) : (
          <>
            <label htmlFor="calc-product" className="ub-label mt-3">Produk</label>
            <select id="calc-product" className="ub-input max-w-xs" value={calcProduct} onChange={(e) => setCalcProduct(e.target.value)}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <p className="mt-2 text-sm text-muted">
              Modal (HPP): <b className="tabular-nums text-ink">{formatRupiah(hpp)}</b> · harga dasar <span className="tabular-nums">{formatRupiah(product?.base_price)}</span>.
              Ubah harga jual per kanal langsung di sini; tersimpan saat kolom ditinggalkan.
            </p>
            {/* L11: HP (di bawah sm): kartu bertumpuk, tidak perlu menggeser tabel. */}
            <ul className="mt-3 space-y-2 sm:hidden" aria-label={`Untung per kanal untuk ${product?.name || 'produk'}`}>
              {channels.map((c) => {
                const r = rowFor(c);
                return (
                  <li key={c.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-right text-sm">
                        <span className="block text-xs text-muted">{r.net < 0 ? 'rugi' : 'untung'}/porsi</span>
                        <Money value={r.net} signed abs className="font-bold" />
                      </p>
                    </div>
                    <div className="mt-2">
                      <PriceInput key={`m-${product.id}-${c.id}`} value={r.price} label={`Harga ${product.name} di ${c.name}`} visibleLabel
                        onCommit={(v) => savePrice(product.id, c.id, v)} />
                    </div>
                    <p className="mt-2 text-xs text-muted tabular-nums">
                      Margin {(r.margin * 100).toFixed(1).replace('.', ',')}% · harga min. {r.minPrice === null ? '—' : formatRupiah(r.minPrice)}
                    </p>
                  </li>
                );
              })}
            </ul>
            {/* sm ke atas: tabel. Boleh digeser mendatar di dalam kotaknya sendiri (WCAG 1.4.10); bisa
                difokus supaya pengguna keyboard juga bisa menggesernya. */}
            <div className="mt-3 hidden overflow-x-auto sm:block" tabIndex={0} role="region" aria-label={`Untung per kanal untuk ${product?.name || 'produk'}`}>
              <table className="w-full min-w-[34rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold text-muted">
                    <th scope="col" className="py-2 pr-3">Kanal</th>
                    <th scope="col" className="pr-3">Harga jual</th>
                    <th scope="col" className="pr-3">Untung/porsi</th>
                    <th scope="col" className="pr-3">Margin</th>
                    <th scope="col">Harga min. (target {Math.round(targetMargin * 100)}%)</th>
                  </tr>
                </thead>
                <tbody>
                  {channels.map((c) => {
                    const { price, net, margin, minPrice } = rowFor(c);
                    return (
                      <tr key={c.id} className="border-b border-line align-top">
                        <th scope="row" className="py-2 pr-3 text-left font-medium">{c.name}</th>
                        <td className="py-2 pr-3">
                          <PriceInput key={`${product.id}-${c.id}`} value={price}
                            label={`Harga ${product.name} di ${c.name}`}
                            onCommit={(v) => savePrice(product.id, c.id, v)} />
                        </td>
                        <td className="py-2 pr-3 font-bold leading-[44px]">
                          <Money value={net} signed />
                          {net < 0 && <span className="ml-1.5 rounded-pill bg-loss/10 px-1.5 py-0.5 text-xs text-loss">rugi</span>}
                        </td>
                        <td className="py-2 pr-3 tabular-nums leading-[44px]">{(margin * 100).toFixed(1).replace('.', ',')}%</td>
                        <td className="py-2 tabular-nums leading-[44px]">{minPrice === null ? '—' : formatRupiah(minPrice)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Reveal>
      </>
      )}


      {editing !== null && (
        <ChannelModal businessId={business.id} channel={editing.id ? editing : null}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}

/** Input harga per kanal; simpan ke server hanya saat nilainya benar-benar berubah. */
// Tersimpan otomatis saat keluar dari kotak. H1: selama menyimpan kotak dikunci (aria-busy), jadi
// tidak terkirim dua kali. L11: status baris tepat di bawah kotaknya: Menyimpan… / Tersimpan /
// Gagal · Coba lagi (nilai yang diketik tetap ada untuk dicoba ulang).
function PriceInput({ value, onCommit, label, visibleLabel = false }) {
  const [draft, setDraft] = useState(Number(value) || 0);
  const [status, setStatus] = useState('idle'); // idle | saving | saved | error
  const [error, setError] = useState('');
  const saving = status === 'saving';
  const id = useId();
  const commit = async (force = false) => {
    if (saving || (!force && draft === Number(value))) return;
    setStatus('saving');
    try {
      await onCommit(draft);
      setStatus('saved');
    } catch (e) {
      setError(friendlyError(e, 'Harga belum tersimpan.'));
      setStatus('error');
    }
  };
  useEffect(() => {
    if (status !== 'saved') return undefined;
    const t = setTimeout(() => setStatus('idle'), 3000);
    return () => clearTimeout(t);
  }, [status]);
  return (
    <div>
      {visibleLabel && <label htmlFor={id} className="ub-label text-xs">Harga jual</label>}
      <RupiahInput id={id} className={`py-1.5 ${visibleLabel ? 'w-full' : 'w-28'} ${saving ? 'opacity-60' : ''}`}
        value={draft} onChange={setDraft} onBlur={() => commit()}
        readOnly={saving} aria-busy={saving || undefined} aria-label={visibleLabel ? undefined : label}
        aria-describedby={`${id}-status`}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <p id={`${id}-status`} aria-live="polite" className="min-h-[1rem] text-xs">
        {status === 'saving' && <span className="text-muted">Menyimpan…</span>}
        {status === 'saved' && <span className="text-profit-strong">Tersimpan</span>}
        {status === 'error' && (
          <span className="text-loss-strong">
            Gagal{error ? `: ${error}` : ''} ·{' '}
            <button type="button" onClick={() => commit(true)}
              className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-2">Coba lagi</button>
          </span>
        )}
      </p>
    </div>
  );
}

function ChannelModal({ businessId, channel, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(channel?.name || '');
  const [commission, setCommission] = useState(channel ? channel.commission_percentage * 100 : 20);
  const [packaging, setPackaging] = useState(channel?.packaging_cost || 0);
  const [promo, setPromo] = useState(channel?.seller_promotion || 0);
  const [busy, setBusy] = useState(false);

  const [errors, setErrors] = useState({});
  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: '' } : e));

  const save = async () => {
    const pc = validatePercentInput(String(commission).replace(',', '.'), { field: 'Komisi' });
    const next = {
      'channel-name': name.trim() ? '' : 'Isi nama kanalnya, mis. GoFood.',
      'channel-commission': String(commission).trim() === '' ? 'Isi komisi dalam persen, mis. 20.'
        : pc.valid ? '' : 'Komisi harus angka antara 0 dan 100.',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      focusFirstError(next, ['channel-name', 'channel-commission']);
      return;
    }
    setBusy(true);
    const payload = {
      name: name.trim(),
      commission_percentage: Number(String(commission).replace(',', '.')) / 100,
      packaging_cost: Number(packaging) || 0,
      seller_promotion: Number(promo) || 0,
    };
    try {
      if (channel) await updateChannel(channel.id, payload);
      else await createChannel(businessId, payload);
      invalidateCatalog(businessId);
      toast.success('Kanal tersimpan.');
      onSaved();
    } catch (e) { toast.error(friendlyError(e, 'Kanal belum tersimpan. Coba lagi.')); } finally { setBusy(false); }
  };

  const snapshot = JSON.stringify({ name, commission: String(commission), packaging: Number(packaging) || 0, promo: Number(promo) || 0 });
  const initial = useRef(snapshot);
  const { requestClose, onBackdrop, confirm } = useGuardedClose(snapshot !== initial.current && !busy, onClose, 'kanal ini');
  const dialogRef = useDialog(requestClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onMouseDown={onBackdrop}>
      {confirm}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="channel-modal-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="channel-modal-title" className="text-lg font-bold">{channel ? 'Edit Kanal' : 'Kanal Baru'}</h2>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          <div><label htmlFor="channel-name" className="ub-label">Nama kanal</label>
            <input id="channel-name" className="ub-input" value={name} placeholder="GoFood"
              onChange={(e) => { setName(e.target.value); clearError('channel-name'); }}
              {...errorProps('channel-name', errors['channel-name'])} />
            <FieldError id="channel-name-error" message={errors['channel-name']} /></div>
          <div><label htmlFor="channel-commission" className="ub-label">Komisi (%)</label>
            <input id="channel-commission" className="ub-input tabular-nums" inputMode="decimal" value={commission} placeholder="20"
              onChange={(e) => { setCommission(e.target.value); clearError('channel-commission'); }}
              {...errorProps('channel-commission', errors['channel-commission'])} />
            <FieldError id="channel-commission-error" message={errors['channel-commission']} /></div>
          <div><label htmlFor="channel-packaging" className="ub-label">Ongkos kemasan (Rp)</label>
            <RupiahInput id="channel-packaging" value={packaging} onChange={setPackaging} placeholder="1.000" /></div>
          <div><label htmlFor="channel-promo" className="ub-label">Promo ditanggung seller (Rp)</label>
            <RupiahInput id="channel-promo" value={promo} onChange={setPromo} placeholder="0" /></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={requestClose} className="ub-btn-ghost min-h-[44px]">Batal</button>
          <button type="button" onClick={save} disabled={busy} className="ub-btn-primary min-h-[44px]">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </div>
  );
}
