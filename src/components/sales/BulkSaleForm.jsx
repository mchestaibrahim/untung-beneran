import { useState } from 'react';
import { Plus, Minus, X } from 'lucide-react';
import { useToast } from '../common/Toast.jsx';
import Money from '../common/Money.jsx';
import { formatRupiah } from '../../utils/currency.js';
import { calculateHPP, calculateChannelProfit } from '../../utils/calculations.js';
import { toLocalISODate } from '../../utils/date.js';
import { friendlyError } from '../../services/errorMessage.js';
import { useDialog } from '../../hooks/useDialog.js';
import { useGuardedClose } from '../../hooks/useGuardedClose.jsx';
import { useOnline } from '../../hooks/useOnline.js';
import { priceForChannel } from '../../services/productService.js';
import { createSale } from '../../services/salesService.js';
import { formatLongDate } from './SaleForm.jsx';

// H7: "Rekap harian" untuk warung yang mencatat di akhir hari. Satu tanggal, jumlah porsi per
// produk × kanal (pindah kanal tidak menghapus isian kanal lain), satu tombol simpan.
// Tiap baris disimpan sebagai transaksi biasa lewat createSale (harga kanal, snapshot biaya sama).
// onSaved({ net, count }, { done }): done = false bila sebagian gagal; baris yang sudah tersimpan
// dikeluarkan dari form, sisanya tetap ada untuk dicoba lagi.

const today = () => toLocalISODate();
const keyOf = (productId, channelId) => `${productId}|${channelId}`;

export default function BulkSaleForm({ businessId, products, channels, onClose, onSaved }) {
  const toast = useToast();
  const online = useOnline();
  const [date, setDate] = useState(today());
  const [channelId, setChannelId] = useState(channels[0]?.id || '');
  const [counts, setCounts] = useState({}); // { "produk|kanal": jumlah }
  const [progress, setProgress] = useState(null); // { done, total } saat menyimpan
  const busy = progress !== null;

  const unitProfit = (product, channel) => calculateChannelProfit({
    sellingPrice: priceForChannel(product, channel.id), hpp: calculateHPP(product.ingredients),
    commissionRate: channel.commission_percentage, packagingCost: channel.packaging_cost,
    sellerPromotion: channel.seller_promotion,
  });

  const entries = Object.entries(counts).filter(([, q]) => q > 0).map(([k, quantity]) => {
    const [pid, cid] = k.split('|');
    const product = products.find((p) => p.id === pid);
    const channel = channels.find((c) => c.id === cid);
    return product && channel ? { key: k, product, channel, quantity, net: unitProfit(product, channel) * quantity } : null;
  }).filter(Boolean);
  const totalQty = entries.reduce((s, e) => s + e.quantity, 0);
  const totalNet = entries.reduce((s, e) => s + e.net, 0);
  const perChannel = (cid) => entries.filter((e) => e.channel.id === cid).reduce((s, e) => s + e.quantity, 0);

  const setQty = (pid, q) => setCounts((c) => ({ ...c, [keyOf(pid, channelId)]: Math.max(0, Math.min(9999, q)) }));

  const dateError = !date ? 'Isi tanggal penjualan.' : date > today() ? 'Tanggal tidak boleh lewat dari hari ini.' : '';

  const save = async () => {
    if (busy || !online || !entries.length || dateError) return;
    const savedKeys = [];
    let net = 0;
    setProgress({ done: 0, total: entries.length });
    try {
      for (const e of entries) {
        await createSale(businessId, {
          product: e.product, channel: e.channel, quantity: e.quantity, transactionDate: date,
          sellingPrice: priceForChannel(e.product, e.channel.id),
        });
        savedKeys.push(e.key);
        net += e.net;
        setProgress({ done: savedKeys.length, total: entries.length });
      }
      toast.success(`Rekap tersimpan: ${entries.length} baris, ${totalQty} porsi, untung ${formatRupiah(net)}.`);
      onSaved({ net, count: savedKeys.length }, { done: true });
    } catch (err) {
      setCounts((c) => { const next = { ...c }; savedKeys.forEach((k) => { delete next[k]; }); return next; });
      toast.error(savedKeys.length
        ? `${savedKeys.length} dari ${entries.length} baris tersimpan. Sisanya masih di form, coba simpan lagi. (${friendlyError(err, 'Koneksi bermasalah.')})`
        : friendlyError(err, 'Rekap belum tersimpan. Coba lagi.'));
      if (savedKeys.length) onSaved({ net, count: savedKeys.length }, { done: false });
    } finally { setProgress(null); }
  };

  const { requestClose, onBackdrop, confirm } = useGuardedClose(entries.length > 0 && !busy, onClose, 'rekap ini');
  const dialogRef = useDialog(requestClose);
  const channel = channels.find((c) => c.id === channelId);
  const step = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-brand hover:bg-canvas disabled:opacity-40';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={onBackdrop}>
      {confirm}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="bulk-title"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <div>
            <h2 id="bulk-title" className="text-lg font-bold">Rekap harian</h2>
            <p className="text-xs text-muted">Isi jumlah porsi yang terjual per kanal, lalu simpan sekaligus.</p>
          </div>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-canvas">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          <div>
            <label htmlFor="bulk-date" className="ub-label">Tanggal</label>
            <input id="bulk-date" type="date" className="ub-input" value={date} max={today()} onChange={(e) => setDate(e.target.value)}
              aria-invalid={dateError ? true : undefined} aria-describedby="bulk-date-text" />
            <p id="bulk-date-text" className={`mt-1 text-xs ${dateError ? 'text-loss' : 'text-muted'}`}>
              {dateError || `${date === today() ? 'Hari ini, ' : ''}${formatLongDate(date)}`}
            </p>
          </div>

          <div role="tablist" aria-label="Kanal" className="flex flex-wrap gap-2">
            {channels.map((c) => {
              const n = perChannel(c.id);
              const active = c.id === channelId;
              return (
                <button key={c.id} type="button" role="tab" aria-selected={active} aria-controls="bulk-products"
                  onClick={() => setChannelId(c.id)}
                  className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                    active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:bg-canvas'}`}>
                  {c.name}{n > 0 && <span className="ml-1.5 tabular-nums opacity-80">· {n}</span>}
                </button>
              );
            })}
          </div>

          {channel && (
            <ul id="bulk-products" role="tabpanel" aria-label={`Produk di ${channel.name}`} className="divide-y divide-line rounded-xl border border-line">
              {products.map((p) => {
                const q = counts[keyOf(p.id, channelId)] || 0;
                const u = unitProfit(p, channel);
                const inputId = `bulk-${p.id}`;
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <label htmlFor={inputId} className="min-w-0">
                      <span className="block truncate font-medium text-ink">{p.name}</span>
                      <span className="block text-xs text-muted tabular-nums">
                        {formatRupiah(priceForChannel(p, channel.id))} · {u < 0 ? 'rugi' : 'untung'} {formatRupiah(Math.abs(u))}/porsi
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button type="button" className={step} onClick={() => setQty(p.id, q - 1)} disabled={q <= 0}
                        aria-label={`Kurangi ${p.name}`}><Minus size={18} aria-hidden="true" /></button>
                      <input id={inputId} type="text" inputMode="numeric" aria-label={`Jumlah ${p.name}`}
                        className="ub-input w-14 px-1 text-center tabular-nums"
                        value={q || ''} placeholder="0"
                        onChange={(e) => setQty(p.id, Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0)} />
                      <button type="button" className={step} onClick={() => setQty(p.id, q + 1)}
                        aria-label={`Tambah ${p.name}`}><Plus size={18} aria-hidden="true" /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-line bg-canvas/60 px-5 py-3 sm:px-6">
          <p className="text-sm" aria-live="polite">
            {entries.length ? (
              <>
                <span className="tabular-nums">{totalQty} porsi</span>
                <span className="text-muted"> · {totalNet < 0 ? 'rugi' : 'untung'} </span>
                <Money as="b" value={totalNet} signed abs />
              </>
            ) : <span className="text-muted">Belum ada porsi yang diisi.</span>}
          </p>
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <button type="button" onClick={requestClose} className="ub-btn-ghost min-h-[44px]">Batal</button>
            <button type="button" onClick={save} disabled={busy || !online || !entries.length || Boolean(dateError)}
              className="ub-btn-primary min-h-[44px]" title={!online ? 'Sedang offline, belum bisa menyimpan' : undefined}>
              {busy ? `Menyimpan ${progress.done}/${progress.total}…`
                : !online ? 'Offline, belum bisa simpan'
                : entries.length ? `Simpan ${entries.length} baris` : 'Simpan rekap'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
