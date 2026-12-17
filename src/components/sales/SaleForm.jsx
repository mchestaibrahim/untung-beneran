import { useEffect, useRef, useState } from 'react';
import { Plus, Minus, X, ChevronUp } from 'lucide-react';
import { useToast } from '../common/Toast.jsx';
import RupiahInput from '../common/RupiahInput.jsx';
import FieldError, { errorProps, focusFirstError } from '../common/FieldError.jsx';
import { formatRupiah, formatPercent } from '../../utils/currency.js';
import { calculateHPP, calculateChannelProfit } from '../../utils/calculations.js';
import { validateQuantity } from '../../utils/validators.js';
import { toLocalISODate } from '../../utils/date.js';
import { topCombos } from '../../utils/combos.js';
import { friendlyError, isNetworkError } from '../../services/errorMessage.js';
import { useDialog } from '../../hooks/useDialog.js';
import { useGuardedClose } from '../../hooks/useGuardedClose.jsx';
import { useOnline } from '../../hooks/useOnline.js';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import Money from '../common/Money.jsx';
import DatePicker from '../common/DatePicker.jsx';
import { priceForChannel } from '../../services/productService.js';
import { createSale, updateSale } from '../../services/salesService.js';

// Form "Catat Penjualan" bersama: dibuka di halaman Penjualan dan langsung di Ringkasan (K6).
// onSaved({ net }, { again }) dipanggil setiap simpan berhasil; again = "Simpan & catat lagi".

const today = () => toLocalISODate();
// "2026-12-09" -> "Rabu, 9 Desember 2026" (selalu bahasa Indonesia).
export const formatLongDate = (iso) => new Date(`${iso}T00:00:00`)
  .toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function SaleForm({ businessId, products, channels, recentSales, sale, onClose, onSaved }) {
  const toast = useToast();
  // H3: `sale` = mode ubah transaksi yang sudah tercatat.
  const editMode = Boolean(sale);
  // Produk & kanal terakhir diingat per usaha: transaksi berikutnya biasanya sama.
  const last = readLastPick(businessId);
  const [productId, setProductId] = useState(sale ? sale.product_id
    : products.some((p) => p.id === last.productId) ? last.productId : products[0]?.id || '');
  const [channelId, setChannelId] = useState(sale ? sale.sales_channel_id
    : channels.some((c) => c.id === last.channelId) ? last.channelId : channels[0]?.id || '');
  const [quantity, setQuantity] = useState(sale ? Number(sale.quantity) : 1);
  const [date, setDate] = useState(sale ? sale.transaction_date : today());
  const [notes, setNotes] = useState(sale?.notes || '');
  const [busy, setBusy] = useState(false);

  const product = products.find((p) => p.id === productId);
  const channel = channels.find((c) => c.id === channelId);
  // Mode ubah dengan produk & kanal yang sama: biaya dari snapshot transaksi (itulah yang tersimpan),
  // bukan harga bahan/biaya kanal hari ini. Lihat buildSaleUpdate.
  const keepSnapshot = editMode && productId === sale.product_id && channelId === sale.sales_channel_id;
  const costs = keepSnapshot ? {
    hpp: Number(sale.hpp_snapshot) || 0, commissionRate: Number(sale.commission_snapshot) || 0,
    packagingCost: Number(sale.packaging_cost_snapshot) || 0, sellerPromotion: Number(sale.seller_promotion_snapshot) || 0,
  } : {
    hpp: product ? calculateHPP(product.ingredients) : 0, commissionRate: channel?.commission_percentage,
    packagingCost: channel?.packaging_cost, sellerPromotion: channel?.seller_promotion,
  };
  const hpp = costs.hpp;
  const channelPrice = priceForChannel(product, channelId);
  const [price, setPrice] = useState(sale ? Number(sale.selling_price_snapshot) : channelPrice);
  // Ganti produk/kanal -> harga kembali ke harga kanal tersebut. Kecuali ada harga "paksaan" untuk
  // pasangan produk+kanal itu: harga lama di mode ubah, atau harga dari draf yang dilanjutkan.
  // Paksaan hanya berlaku bila produk & kanalnya cocok, lalu dibuang.
  const forcedPrice = useRef(sale ? { productId: sale.product_id, channelId: sale.sales_channel_id, price: Number(sale.selling_price_snapshot) } : null);
  useEffect(() => {
    const f = forcedPrice.current;
    forcedPrice.current = null;
    setPrice(f && f.productId === productId && f.channelId === channelId ? f.price : channelPrice);
  }, [productId, channelId, channelPrice]);
  const perUnit = channel ? calculateChannelProfit({ sellingPrice: price, ...costs }) : 0;
  const qty = Number(quantity) || 0;
  const totalNet = perUnit * qty;
  // Rincian untuk struk di footer. Komisi dibulatkan per porsi seperti snapshot penjualan.
  const omzet = price * qty;
  const breakdown = channel ? [
    { key: 'modal', label: 'Modal bahan (HPP)', value: hpp * qty, color: 'var(--color-cost-modal)' },
    { key: 'komisi', label: `Komisi ${channel.name} ${formatPercent(costs.commissionRate, 1).replace('.0%', '%').replace('.', ',')}`,
      value: Math.round(price * (Number(costs.commissionRate) || 0)) * qty, color: 'var(--color-cost-komisi)' },
    { key: 'kemasan', label: 'Kemasan', value: (Number(costs.packagingCost) || 0) * qty, color: 'var(--color-cost-biaya)' },
    { key: 'promo', label: 'Promo ditanggung kamu', value: (Number(costs.sellerPromotion) || 0) * qty, color: 'var(--color-cost-promo)' },
  ] : [];
  const marginPct = omzet > 0 ? (totalNet / omzet) * 100 : 0;
  const [showBreakdown, setShowBreakdown] = useState(false);

  const [errors, setErrors] = useState({});
  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: '' } : e));

  const online = useOnline();
  // H5: penjualan identik (produk, kanal, jumlah, harga, tanggal) dalam 60 detik = kemungkinan dobel ketuk.
  const [dupAsk, setDupAsk] = useState(null); // { again }
  const saleKey = `${businessId}|${productId}|${channelId}|${qty}|${price}|${date}`;

  // again = true: "Simpan & catat lagi" -> form tetap terbuka dengan produk & kanal yang sama.
  // force = true: pengguna sudah menjawab "Tetap simpan" di peringatan duplikat.
  const save = async (again = false, force = false) => {
    if (busy || !online) return;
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
    if (editMode) {
      setBusy(true);
      try {
        await updateSale(sale, { product, channel, quantity, transactionDate: date, notes, sellingPrice: price });
        toast.success(`Transaksi diubah: ${product.name} × ${quantity} via ${channel.name}, untung ${formatRupiah(totalNet)}.`);
        onSaved({ net: totalNet }, { again: false });
      } catch (e) { toast.error(friendlyError(e, 'Perubahan belum tersimpan. Coba lagi.'), retryFor(e, false)); } finally { setBusy(false); }
      return;
    }
    if (!force && isRecentDuplicate(saleKey)) {
      setDupAsk({ again });
      return;
    }
    setBusy(true);
    try {
      await createSale(businessId, { product, channel, quantity, transactionDate: date, notes, sellingPrice: price });
      clearDraft(businessId);
      rememberSaved(saleKey);
      saveLastPick(businessId, { productId, channelId });
      toast.success(`Tercatat: ${product.name} × ${quantity} via ${channel.name}, untung ${formatRupiah(totalNet)}.`);
      if (again) {
        setQuantity(1); setNotes('');
        // Isian baru dimulai dari pilihan yang barusan disimpan, jadi belum "kotor".
        initial.current = { productId, channelId, date, quantity: 1 };
      }
      onSaved({ net: totalNet }, { again });
    } catch (e) { toast.error(friendlyError(e, 'Penjualan belum tersimpan. Coba lagi.'), retryFor(e, again)); } finally { setBusy(false); }
  };
  // H9: gagal karena jaringan -> isian tetap di form, dan pesan error punya tombol "Coba lagi".
  // Lewat ref supaya yang dikirim adalah isian TERBARU (bila sempat dibetulkan), bukan salinan lama.
  const saveRef = useRef(save);
  saveRef.current = save;
  function retryFor(e, again) { return isNetworkError(e) ? () => saveRef.current(again) : undefined; }

  // Nilai awal untuk menentukan form "kotor". Harga dibandingkan dengan harga kanal saat ini,
  // jadi sekadar ganti produk/kanal (harga ikut otomatis) tetap terhitung sebagai perubahan.
  // Mode ubah: dibandingkan dengan isi transaksi aslinya (harga & catatan juga).
  const initial = useRef({ productId, channelId, date, quantity: Number(quantity), price, notes: notes.trim() });
  const dirty = productId !== initial.current.productId || channelId !== initial.current.channelId
    || Number(quantity) !== initial.current.quantity || date !== initial.current.date
    || (editMode ? price !== initial.current.price : price !== channelPrice)
    || notes.trim() !== (editMode ? initial.current.notes : '');
  // H3: draf form baru disimpan di sessionStorage selama "kotor", jadi isian tidak hilang bila form
  // tertutup tanpa sengaja (refresh, pindah halaman, sesi habis). Dibuang saat tersimpan atau "Buang".
  const [draft, setDraft] = useState(() => (editMode ? null : readDraft(businessId, products, channels)));
  useEffect(() => {
    if (editMode || draft) return; // jangan timpa draf lama sebelum pengguna memilih
    if (dirty) writeDraft(businessId, { productId, channelId, quantity: Number(quantity) || 1, date, notes, price });
    else clearDraft(businessId);
  }, [editMode, draft, dirty, businessId, productId, channelId, quantity, date, notes, price]);
  const resumeDraft = () => {
    forcedPrice.current = { productId: draft.productId, channelId: draft.channelId, price: draft.price };
    setProductId(draft.productId); setChannelId(draft.channelId); setQuantity(draft.quantity);
    setDate(draft.date > today() ? today() : draft.date); setNotes(draft.notes || ''); setPrice(draft.price);
    setDraft(null);
  };
  const discardDraft = () => { clearDraft(businessId); setDraft(null); };
  // Form kotor yang ditutup lewat "Buang" = sengaja dibuang. Form bersih yang ditutup (mis. tawaran
  // draf diabaikan) tidak menghapus draf lama.
  const closeAndDiscard = () => { if (!editMode && dirty) clearDraft(businessId); onClose(); };

  const { requestClose, onBackdrop, confirm } = useGuardedClose(dirty && !busy, closeAndDiscard, 'penjualan ini');
  const dialogRef = useDialog(requestClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onMouseDown={onBackdrop}>
      {confirm}
      {dupAsk && (
        <ConfirmDialog title="Sepertinya ini sama dengan penjualan barusan" danger={false}
          confirmLabel="Tetap simpan" cancelLabel="Jangan simpan"
          onConfirm={() => { const { again } = dupAsk; setDupAsk(null); save(again, true); }}
          onCancel={() => setDupAsk(null)}>
          {product?.name} × {qty} via {channel?.name} dengan harga yang sama baru saja tercatat kurang dari semenit lalu.
          Simpan lagi hanya kalau memang ada pembeli kedua.
        </ConfirmDialog>
      )}
      {/* iOS Bottom Sheet (mobile) / Rounded Modal (desktop) dengan grabber handle. */}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="sale-form-title"
        className="ios-sheet-in flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-sheet bg-surface shadow-sheet sm:rounded-sheet">
        <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <h2 id="sale-form-title" className="text-[19px] font-bold">{editMode ? 'Ubah Penjualan' : 'Catat Penjualan'}</h2>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full bg-panel text-muted hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {draft && (
            <div role="status" className="rounded-xl border border-line bg-canvas p-3 text-sm">
              <p className="text-ink">
                <b>Lanjutkan isian tadi?</b>{' '}
                {products.find((p) => p.id === draft.productId)?.name} × {draft.quantity} via {channels.find((c) => c.id === draft.channelId)?.name}, belum disimpan.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={resumeDraft} className="ub-btn-primary min-h-[44px] px-4 text-sm">Lanjutkan</button>
                <button type="button" onClick={discardDraft} className="ub-btn-ghost min-h-[44px] text-sm">Mulai baru</button>
              </div>
            </div>
          )}
          {/* H7: kombinasi produk + kanal yang paling sering dicatat, satu ketukan mengisi keduanya. */}
          {(() => {
            if (editMode) return null;
            const combos = topCombos(recentSales)
              .map((c) => ({ ...c, p: products.find((x) => x.id === c.productId), ch: channels.find((x) => x.id === c.channelId) }))
              .filter((c) => c.p && c.ch);
            if (!combos.length) return null;
            return (
              // L2: satu baris chip yang digeser ke samping (maks ±56px), bukan blok bertumpuk.
              <div role="group" aria-label="Sering dicatat" className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 py-1 sm:-mx-6 sm:px-6">
                <span aria-hidden="true" className="shrink-0 text-xs font-semibold text-muted">Sering:</span>
                <div className="flex gap-2">
                  {combos.map((c) => {
                    const active = productId === c.productId && channelId === c.channelId;
                    return (
                      <button key={`${c.productId}|${c.channelId}`} type="button" aria-pressed={active}
                        onClick={() => { setProductId(c.productId); setChannelId(c.channelId); clearError('sale-product'); clearError('sale-channel'); }}
                        className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border border-dashed px-3 text-left text-sm transition-colors ${
                          active ? 'border-ink bg-canvas font-semibold text-ink' : 'border-line bg-surface text-ink hover:bg-canvas'}`}>
                        {c.p.name} <span className="text-muted">· {c.ch.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          <ChipGroup label="Produk" name="sale-product" value={productId} error={errors['sale-product']}
            onChange={(v) => { setProductId(v); clearError('sale-product'); }}
            options={products.map((p) => ({ value: p.id, label: p.name }))} />
          <ChipGroup label="Kanal" name="sale-channel" value={channelId} error={errors['sale-channel']}
            onChange={(v) => { setChannelId(v); clearError('sale-channel'); }}
            options={channels.map((c) => {
              // H6: untung per porsi tiap kanal terlihat sebelum dipilih (harga kanal produk ini).
              const u = product ? calculateChannelProfit({
                sellingPrice: priceForChannel(product, c.id), hpp, commissionRate: c.commission_percentage,
                packagingCost: c.packaging_cost, sellerPromotion: c.seller_promotion,
              }) : null;
              return {
                value: c.id,
                label: (
                  <span className="flex flex-col items-start leading-tight">
                    <span>{c.name}</span>
                    {u != null && (
                      <span className="text-xs font-normal opacity-90 tabular-nums">
                        {u >= 0 ? 'untung' : 'rugi'} {formatRupiah(Math.abs(u))}/porsi
                      </span>
                    )}
                  </span>
                ),
              };
            })} />
          {/* L2: urutan layar pertama di HP: produk -> kanal -> jumlah (untung di footer). */}
          <div className="max-w-[14rem]"><label htmlFor="sale-qty" className="ub-label">Jumlah porsi</label>
            <QuantityStepper id="sale-qty" value={quantity}
              onChange={(v) => { setQuantity(v); clearError('sale-qty'); }}
              inputProps={errorProps('sale-qty', errors['sale-qty'])} />
            <FieldError id="sale-qty-error" message={errors['sale-qty']} /></div>
          <div><label htmlFor="sale-price" className="ub-label">Harga jual per porsi (Rp)</label>
            <RupiahInput id="sale-price" value={price} placeholder="15.000"
              onChange={(v) => { setPrice(v); clearError('sale-price'); }}
              {...errorProps('sale-price', errors['sale-price'])} />
            <FieldError id="sale-price-error" message={errors['sale-price']} />
            {/* H5: peringatan sebelum terjadi, bukan larangan (promo rugi kadang disengaja). */}
            {channel && price > 0 && perUnit < 0 && !errors['sale-price'] && (
              <p className="mt-1 flex items-start gap-1.5 text-xs text-ink" role="status">
                <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 rounded-full bg-warning" />
                <span><b>Harga ini rugi {formatRupiah(Math.abs(perUnit))} per porsi</b> setelah modal bahan dan biaya {channel.name}. Tetap boleh disimpan.</span>
              </p>
            )}
            {price !== channelPrice && (
              <p className="mt-1 text-xs text-muted">Harga kanal {formatRupiah(channelPrice)}.{' '}
                <button type="button" className="inline-flex min-h-[44px] items-center font-medium text-brand underline-offset-2 hover:underline" onClick={() => setPrice(channelPrice)}>Pakai harga kanal</button>
              </p>
            )}</div>
          {/* H2: pemilih tanggal berbahasa Indonesia, terbuka di bawah tombol (isi form ini digulir). */}
          <div><label htmlFor="sale-date" className="ub-label">Tanggal</label>
            <DatePicker id="sale-date" label="Tanggal penjualan" value={date} max={today()} inline
              onChange={(v) => { setDate(v); clearError('sale-date'); }}
              invalid={Boolean(errors['sale-date'])} describedBy={errors['sale-date'] ? 'sale-date-error' : undefined} />
            <FieldError id="sale-date-error" message={errors['sale-date']} /></div>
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
              {/* K10: total tidak diulang di sini; baris footer tepat di bawah struk inilah totalnya. */}
            </div>
          )}
          <button type="button" onClick={() => setShowBreakdown((v) => !v)}
            aria-expanded={showBreakdown} aria-controls="sale-breakdown"
            className="flex min-h-[44px] w-full items-center justify-between gap-3 px-5 py-2 text-left sm:px-6">
            <span className="text-sm">
              <span className={showBreakdown ? 'font-bold text-ink' : 'text-muted'}>
                {totalNet >= 0 ? (showBreakdown ? '= Untung beneran' : 'Untung') : (showBreakdown ? '= Rugi' : 'Rugi')}{' '}
              </span>
              <Money as="b" value={totalNet} signed abs />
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

        {/* L2: footer satu baris. "Simpan" mengisi lebar; "Simpan & catat lagi" tautan teks di sampingnya.
            Batal = tombol X di header (Esc juga), supaya footer tidak memakan sepertiga layar HP. */}
        {!online && (
          <p id="sale-offline" role="status" className="px-5 pt-2 text-xs text-ink sm:px-6">
            <b>Kamu sedang offline.</b> Isian tetap di sini; simpan setelah sinyal kembali.
          </p>
        )}
        <div className="flex items-center gap-3 px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
          {/* Saat ramai: catat beberapa transaksi berturut-turut tanpa menutup form. Tidak ada di mode ubah. */}
          {!editMode && (
            <button type="button" onClick={() => save(true)} disabled={busy || !online}
              className="min-h-[44px] shrink-0 whitespace-nowrap text-sm font-semibold text-brand-strong underline-offset-2 hover:underline disabled:opacity-50">
              Simpan & catat lagi
            </button>
          )}
          <button type="button" onClick={() => save(false)} disabled={busy || !online}
            aria-describedby={online ? undefined : 'sale-offline'} className="ub-btn-primary flex-1 py-3 sm:py-2.5">
            {busy ? 'Menyimpan…' : editMode ? 'Simpan perubahan' : 'Simpan'}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Deteksi duplikat (H5): penjualan identik yang tersimpan < 60 detik lalu. Disimpan di
// sessionStorage supaya tetap terdeteksi walau form ditutup lalu dibuka lagi. ---
const DUP_KEY = 'ub:last-saved-sale';
const DUP_WINDOW_MS = 60_000;
export function isRecentDuplicate(key, now = Date.now()) {
  try {
    const last = JSON.parse(sessionStorage.getItem(DUP_KEY));
    return Boolean(last && last.key === key && now - last.at < DUP_WINDOW_MS);
  } catch { return false; }
}
export function rememberSaved(key, now = Date.now()) {
  try { sessionStorage.setItem(DUP_KEY, JSON.stringify({ key, at: now })); } catch { /* mode privat */ }
}

// --- Draf form baru (sessionStorage, per usaha). Draf yang produk/kanalnya sudah tidak ada diabaikan. ---
const draftKey = (businessId) => `ub:sale-draft:${businessId}`;
export function readDraft(businessId, products, channels) {
  try {
    const d = JSON.parse(sessionStorage.getItem(draftKey(businessId)));
    if (!d || !products.some((p) => p.id === d.productId) || !channels.some((c) => c.id === d.channelId)) return null;
    return d;
  } catch { return null; }
}
function writeDraft(businessId, d) {
  try { sessionStorage.setItem(draftKey(businessId), JSON.stringify(d)); } catch { /* mode privat / penuh */ }
}
function clearDraft(businessId) {
  try { sessionStorage.removeItem(draftKey(businessId)); } catch { /* mode privat */ }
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
            <span className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-brand/40 peer-checked:border-brand peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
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
  const btn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-brand hover:bg-canvas disabled:opacity-40';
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
