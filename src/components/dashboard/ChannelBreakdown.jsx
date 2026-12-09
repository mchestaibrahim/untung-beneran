import { formatRupiah } from '../../utils/currency.js';

// Ke mana uang tiap kanal pergi: 100% = omzet kanal, dibagi jadi modal (HPP),
// komisi platform, kemasan + promo, dan untung bersih. Tujuannya menunjukkan
// inti produk: omzet besar belum tentu untung besar, karena komisi ikut memotong.
//
// Biaya memakai keluarga cokelat netral bertingkat (gelap -> pucat); hanya untung yang
// berwarna (emerald). Tidak meminjam warna bar pembagian untung di panel atas.
// Setiap baris tetap punya label angka + legenda (warna bukan satu-satunya penanda).
const SEGMENTS = [
  { key: 'modal', label: 'Modal bahan', color: 'var(--color-cost-modal)' },
  { key: 'komisi', label: 'Komisi platform', color: 'var(--color-cost-komisi)' },
  { key: 'biaya', label: 'Kemasan + promo', color: 'var(--color-cost-biaya)' },
  { key: 'untung', label: 'Untung bersih', color: 'var(--color-profit)' },
];

/** Ringkas transaksi (snapshot) menjadi angka per kanal. */
export function summarizeChannels(sales) {
  const map = {};
  for (const s of sales) {
    const name = s.sales_channels?.name || 'Lainnya';
    const qty = Number(s.quantity) || 0;
    const price = Number(s.selling_price_snapshot) || 0;
    const row = (map[name] ||= { name, omzet: 0, modal: 0, komisi: 0, biaya: 0, porsi: 0 });
    row.omzet += price * qty;
    row.modal += (Number(s.hpp_snapshot) || 0) * qty;
    row.komisi += Math.round((Number(s.commission_snapshot) || 0) * price) * qty;
    row.biaya += ((Number(s.packaging_cost_snapshot) || 0) + (Number(s.seller_promotion_snapshot) || 0)) * qty;
    row.porsi += qty;
  }
  return Object.values(map)
    .map((r) => {
      const untung = r.omzet - r.modal - r.komisi - r.biaya;
      return {
        ...r,
        untung,
        margin: r.omzet > 0 ? untung / r.omzet : 0,
        perPorsi: r.porsi > 0 ? Math.round(untung / r.porsi) : 0,
      };
    })
    // Satu metrik untuk urutan, insight, dan angka tebal di header baris: total untung (Rp).
    .sort((a, b) => b.untung - a.untung);
}

const pct = (v) => `${Math.round(v * 100)}%`;

// Insight memakai metrik yang sama dengan urutan baris (total untung): baris teratas vs terbawah.
function Insight({ rows }) {
  if (rows.length < 2) return null;
  const best = rows[0];
  const worst = rows[rows.length - 1];
  if (best.untung === worst.untung) return null;
  const worstCommission = worst.omzet > 0 ? worst.komisi / worst.omzet : 0;
  return (
    <p className="mt-1 text-sm text-ink">
      <strong>{best.name}</strong> menyumbang untung terbesar, {formatRupiah(best.untung)}. <strong>{worst.name}</strong>{' '}
      {worst.untung < 0 ? 'malah rugi' : 'hanya'} {formatRupiah(Math.abs(worst.untung))}
      {worstCommission > 0 && <>, dan komisinya saja memotong {pct(worstCommission)} omzet</>}.
    </p>
  );
}

export default function ChannelBreakdown({ sales }) {
  const rows = summarizeChannels(sales);
  return (
    <section className="ub-card p-5" aria-labelledby="channel-title">
      <h2 id="channel-title" className="text-base font-bold">Ke mana uang tiap kanal pergi</h2>
      <Insight rows={rows} />

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted" aria-label="Keterangan warna">
        {SEGMENTS.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>

      <ul className="mt-4 space-y-4">
        {rows.map((r) => {
          // Rugi: untung digambar 0, potongan diskalakan ke total biaya agar bar tetap 100%.
          const total = Math.max(r.omzet, r.modal + r.komisi + r.biaya) || 1;
          const parts = SEGMENTS.map((s) => ({ ...s, value: Math.max(0, r[s.key]) }));
          const summary = SEGMENTS.map((s) => `${s.label} ${pct(r.omzet ? r[s.key] / r.omzet : 0)}`).join(', ');
          return (
            <li key={r.name}>
              {/* Header baris: angka tebal = total untung (metrik urutan). Detail di baris kecil. */}
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-semibold text-ink">{r.name}</span>
                <span className="whitespace-nowrap tabular-nums">
                  <span className="text-muted">{r.untung < 0 ? 'Rugi ' : 'Untung '}</span>
                  <span className={`font-bold ${r.untung < 0 ? 'text-loss' : 'text-profit'}`}>
                    {formatRupiah(Math.abs(r.untung))}
                  </span>
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted">
                <span className="tabular-nums">Omzet {formatRupiah(r.omzet)} · {r.porsi} porsi</span>
                <span className="tabular-nums">
                  margin {r.margin < 0 ? '−' : ''}{pct(Math.abs(r.margin))} · {formatRupiah(r.perPorsi)}/porsi
                </span>
              </div>
              <div
                className="mt-1.5 flex h-3 gap-0.5 overflow-hidden rounded"
                role="img"
                aria-label={`${r.name}: omzet ${formatRupiah(r.omzet)}. ${summary}.`}
              >
                {parts.map((p) =>
                  p.value > 0 ? (
                    <div
                      key={p.key}
                      className="h-full first:rounded-l last:rounded-r"
                      style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
                      title={`${p.label}: ${formatRupiah(p.value)} (${pct(p.value / (r.omzet || 1))} omzet)`}
                    />
                  ) : null,
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
