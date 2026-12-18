import { useMemo, useRef, useState } from 'react';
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
import { createSalesBatch } from '../../services/salesService.js';
import DatePicker from '../common/DatePicker.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import { isRecentDuplicate, rememberSaved } from './SaleForm.jsx';

// H7: "Rekap harian" untuk warung yang mencatat di akhir hari. Satu tanggal, jumlah porsi per
// produk × kanal (pindah kanal tidak menghapus isian kanal lain), satu tombol simpan.
// L7: semua baris disimpan sekaligus dalam satu transaksi (RPC create_sales_batch, snapshot biaya
// sama seperti createSale). onSaved({ net, count }, { done: true }) hanya saat semuanya tersimpan.

const today = () => toLocalISODate();
const keyOf = (productId, channelId) => `${productId}|${channelId}`;

export default function BulkSaleForm({ businessId, products, channels, sales = [], onClose, onSaved }) {
  const toast = useToast();
  const online = useOnline();
  const [date, setDate] = useState(today());

  // Produk yang paling sering dicatat muncul teratas supaya cepat ditemukan.
  // Frekuensi = berapa kali product_id muncul di riwayat `sales` (bukan jumlah
  // porsi). SEMUA produk tetap ditampilkan; yang jarang/belum pernah dicatat
  // mengikuti urutan asli sebagai tie-break (stabil). Hanya mengurutkan
  // tampilan -- tidak menyentuh jumlah (tetap diisi manual) atau perhitungan.
  const orderedProducts = useMemo(() => {
    const freq = new Map();
    for (const s of sales) {
      if (s?.product_id) freq.set(s.product_id, (freq.get(s.product_id) || 0) + 1);
    }
    const idx = new Map(products.map((p, i) => [p.id, i]));
    return [...products].sort((a, b) => {
      const d = (freq.get(b.id) || 0) - (freq.get(a.id) || 0);
      return d !== 0 ? d : idx.get(a.id) - idx.get(b.id);
    });
  }, [products, sales]);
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

  // L7: kunci duplikat = isi rekap (tanggal + tiap produk×kanal×jumlah), urutan tidak berpengaruh.
  const batchKey = `rekap|${date}|${entries.map((e) => `${e.key}x${e.quantity}`).sort().join(',')}`;
  const [dupAsk, setDupAsk] = useState(false);
  // Guard in-flight: klik kedua sebelum state `busy` ter-render tidak boleh mengirim ulang.
  const inFlight = useRef(false);

  // L7: semua baris dalam SATU transaksi (RPC create_sales_batch). Gagal = tidak ada yang tersimpan,
  // isian tetap utuh untuk dicoba lagi.
  const save = async (force = false) => {
    if (inFlight.current || busy || !online || !entries.length || dateError) return;
    if (!force && isRecentDuplicate(batchKey)) { setDupAsk(true); return; }
    inFlight.current = true;
    setProgress({ total: entries.length });
    try {
      await createSalesBatch(businessId, entries.map((e) => ({
        product: e.product, channel: e.channel, quantity: e.quantity, transactionDate: date,
        sellingPrice: priceForChannel(e.product, e.channel.id),
      })));
      rememberSaved(batchKey);
      toast.success(`Rekap tersimpan: ${entries.length} baris, ${totalQty} porsi, untung ${formatRupiah(totalNet)}.`);
      onSaved({ net: totalNet, count: entries.length }, { done: true });
    } catch (err) {
      toast.error(`Rekap belum tersimpan, tidak ada baris yang masuk. Isian masih di sini. (${friendlyError(err, 'Coba lagi.')})`);
    } finally { inFlight.current = false; setProgress(null); }
  };

  const { requestClose, onBackdrop, confirm } = useGuardedClose(entries.length > 0 && !busy, onClose, 'rekap ini');
  const dialogRef = useDialog(requestClose);
  const channel = channels.find((c) => c.id === channelId);
  const step = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-brand hover:bg-canvas disabled:opacity-40';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={onBackdrop}>
      {confirm}
      {dupAsk && (
        <ConfirmDialog title="Sepertinya rekap ini sudah tersimpan" danger={false}
          confirmLabel="Tetap simpan" cancelLabel="Jangan simpan"
          onConfirm={() => { setDupAsk(false); save(true); }} onCancel={() => setDupAsk(false)}>
          Rekap dengan tanggal, produk, kanal, dan jumlah yang sama baru saja tercatat kurang dari semenit lalu.
          Simpan lagi hanya kalau memang ada penjualan kedua.
        </ConfirmDialog>
      )}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="bulk-title"
        className="ios-sheet-in flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-sheet bg-surface shadow-sheet sm:rounded-sheet">
        <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <div>
            <h2 id="bulk-title" className="text-[19px] font-bold">Rekap harian</h2>
            <p className="text-xs text-muted">Isi jumlah porsi yang terjual per kanal, lalu simpan sekaligus.</p>
          </div>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel text-muted hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          <div>
            <label htmlFor="bulk-date" className="ub-label">Tanggal</label>
            <DatePicker id="bulk-date" label="Tanggal rekap" value={date} max={today()} inline onChange={setDate}
              invalid={Boolean(dateError)} describedBy={dateError ? 'bulk-date-error' : undefined} />
            {dateError && <p id="bulk-date-error" className="mt-1 text-xs text-loss">{dateError}</p>}
          </div>

          <div role="tablist" aria-label="Kanal" className="flex flex-wrap gap-2">
            {channels.map((c) => {
              const n = perChannel(c.id);
              const active = c.id === channelId;
              return (
                <button key={c.id} type="button" role="tab" aria-selected={active} aria-controls="bulk-products"
                  onClick={() => setChannelId(c.id)}
                  className={`min-h-[44px] rounded-pill px-4 text-sm font-semibold transition-all active:scale-95 ${
                    active ? 'bg-accent text-white shadow-pop' : 'bg-panel text-ink hover:bg-line'}`}>
                  {c.name}{n > 0 && <span className="ml-1.5 tabular-nums opacity-80">· {n}</span>}
                </button>
              );
            })}
          </div>

          {channel && (
            <ul id="bulk-products" role="tabpanel" aria-label={`Produk di ${channel.name}`} className="divide-y divide-line rounded-xl border border-line">
              {orderedProducts.map((p) => {
                const q = counts[keyOf(p.id, channelId)] || 0;
                const u = unitProfit(p, channel);
                const inputId = `bulk-${p.id}`;
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <label htmlFor={inputId} className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-medium text-ink">{p.name}</span>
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
          {entries.length > 0 && (
            // F10: rekap disimpan atomik. Kalau gagal, tidak ada baris yang masuk dan isian tetap
            // di sini untuk ditekan Simpan lagi — jelaskan trade-off ini di muka, bukan setelah gagal.
            <p className="mt-1.5 text-xs text-muted">
              Semua baris disimpan sekaligus. Kalau gagal, tidak ada yang tersimpan sebagian — isian tetap di sini, tinggal tekan Simpan lagi.
            </p>
          )}
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <button type="button" onClick={requestClose} className="ub-btn-ghost min-h-[44px]">Batal</button>
            <button type="button" onClick={() => save()} disabled={busy || !online || !entries.length || Boolean(dateError)}
              className="ub-btn-primary min-h-[44px]" title={!online ? 'Sedang offline, belum bisa menyimpan' : undefined}>
              {busy ? `Menyimpan ${progress.total} baris…`
                : !online ? 'Offline, belum bisa simpan'
                : entries.length ? `Simpan ${entries.length} baris` : 'Simpan rekap'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
