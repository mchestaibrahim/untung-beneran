import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatRupiah, formatPercent } from '../../utils/currency.js';
import { useCountUp } from '../../hooks/useCountUp.js';

// Panel pembuka dashboard. Kiri: satu angka yang memimpin (untung bersih bulan ini)
// dengan omzet & margin sebagai konteksnya. Kanan: ke mana untung itu dibagi, mengikuti
// rumus RPC wallet_summary (cadangan = untung × %cadangan, jatah gaji = untung × %gaji,
// sisa untuk usaha = sisanya; gaji aman = jatah gaji − yang sudah diambil).
// Warna segmen tidak berdiri sendiri: setiap segmen punya baris legenda dengan nama dan rupiahnya.
// Dunia "Sambal Matah": cadangan=kunyit, jatah gaji=terracotta (brand), gaji terpakai=terracotta
// pudar, sisa untuk usaha=ocean. Tidak bentrok dengan warna biaya di kartu kanal.
const SEG = {
  reserve: '#854D0E',      // warning.strong (kunyit)
  salaryTaken: '#F0B894',  // brand pudar
  salaryLeft: '#EA580C',   // brand (terracotta)
  business: '#0E7490',     // ocean
};
const GHOST_BTN = 'ub-btn-secondary px-3.5 py-2 text-sm';
// Di bawah 10% jatah tersisa, tombol berhenti mengajak menarik nominal yang nyaris habis.
const SALARY_NOTE = {
  low: 'Jatah gaji bulan ini hampir habis.',
  empty: 'Jatah gaji bulan ini sudah habis. Sisa untung tetap untuk usaha.',
  none: 'Belum ada untung untuk dibagi bulan ini.',
};

export default function ProfitPanel({ net, gross, margin, summary, business, justSaved }) {
  const allocNet = Math.max(0, summary?.net_profit ?? net);
  const reserve = summary?.reserve_fund ?? 0;
  const salaryAlloc = summary?.salary_allocation ?? 0;
  const taken = summary?.total_withdrawals ?? 0;
  const safe = summary?.safe_salary ?? 0;
  const rest = summary?.remaining_funds ?? 0;
  const pct = (v) => (v != null ? formatPercent(Number(v)) : null);
  const reservePct = pct(business?.reserve_percentage);
  const salaryPct = pct(business?.salary_percentage);
  const share = (v) => (allocNet > 0 ? `${(v / allocNet) * 100}%` : '0%');
  const takenInAlloc = Math.min(taken, salaryAlloc);
  const salaryState = salaryAlloc <= 0 ? 'none' : safe <= 0 ? 'empty' : safe < salaryAlloc * 0.1 ? 'low' : 'open';
  const parts = [
    { key: 'reserve', label: reservePct ? `Dana cadangan (${reservePct})` : 'Dana cadangan', value: reserve, color: SEG.reserve },
    { key: 'taken', label: 'Gaji sudah diambil', value: takenInAlloc, color: SEG.salaryTaken },
    { key: 'left', label: 'Gaji masih boleh diambil', value: Math.max(0, salaryAlloc - takenInAlloc), color: SEG.salaryLeft },
    { key: 'business', label: 'Sisa untuk usaha', value: rest, color: SEG.business },
  ];
  const loss = net < 0;
  const marginLabel = `${(margin * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
  // Dua angka utama menghitung naik saat panel tampil (versi animasi aria-hidden, nilai akhir untuk pembaca layar).
  const netShown = useCountUp(net);
  const safeShown = useCountUp(safe, { duration: 1100 });

  return (
    <section
      aria-labelledby="profit-title"
      className={`ub-card grid overflow-hidden xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${justSaved ? 'ub-flash' : ''}`}
    >
      {/* Angka utama. Satu-satunya permukaan berwarna penuh di halaman: hijau tua (profit.strong)
          saat untung, merah tua (loss.strong) saat rugi, jadi warnanya sendiri adalah kabarnya.
          Teks putih di atasnya 6.1:1 (hijau) / 5.3:1 (merah). */}
      <div className={`relative flex flex-col justify-center p-6 text-white sm:p-8 ${loss ? 'bg-loss-strong' : 'bg-profit-strong'}`}>
        <h2 id="profit-title" className="text-sm font-semibold tracking-normal text-white/85">
          {loss ? 'Rugi bersih bulan ini' : 'Untung bersih bulan ini'}
        </h2>
        <p className="mt-2 whitespace-nowrap text-[2.5rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-5xl xl:text-[3.5rem]">
          <span aria-hidden="true">{formatRupiah(netShown)}</span>
          <span className="sr-only">{formatRupiah(net)}</span>
        </p>

        {/* Tesis produk dalam satu bar: dari seluruh omzet, segini yang benar-benar jadi untung. */}
        <div className="mt-6">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-white/20" role="img"
            aria-label={`Untung bersih ${marginLabel} dari omzet ${formatRupiah(gross)}.`}>
            <span className="ub-bar-in rounded-full bg-white" style={{ width: `${Math.max(0, Math.min(1, margin)) * 100}%` }} />
          </div>
          <p className="mt-2.5 text-sm text-white/85">
            <span className="font-bold text-white tabular-nums">{marginLabel}</span> dari omzet{' '}
            <span className="font-semibold text-white tabular-nums">{formatRupiah(gross)}</span> jadi untung
          </p>
        </div>

        {justSaved && (
          <p role="status" className="mt-4">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tabular-nums text-white ring-1 ring-inset ring-white/25">
              {justSaved.net >= 0 ? '+' : '−'}{formatRupiah(Math.abs(justSaved.net))}{' '}
              {justSaved.count > 1 ? `dari ${justSaved.count} penjualan baru` : 'dari penjualan barusan'}
            </span>
          </p>
        )}
      </div>

      {/* Kanan: gaji pemilik (angka kedua halaman), lalu ke mana seluruh untung dibagi. */}
      <div className="flex flex-col gap-6 border-t border-line p-6 sm:p-8 xl:border-l xl:border-t-0">
        <div>
          <h2 className="text-sm font-semibold tracking-normal text-ink">Gaji yang masih boleh kamu ambil</h2>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <p className="whitespace-nowrap text-[2rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-4xl">
              <span aria-hidden="true">{formatRupiah(safeShown)}</span>
              <span className="sr-only">{formatRupiah(safe)}</span>
            </p>
            <Link to="/dompet" className={salaryState === 'open' ? 'ub-btn-secondary px-3.5 py-2 text-sm' : GHOST_BTN}>
              {salaryState === 'open' ? 'Ambil gaji' : 'Lihat dompet'} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {salaryAlloc > 0 && (
            <p className="mt-2 text-xs text-muted">
              Jatah gaji{salaryPct ? ` ${salaryPct} dari untung` : ''}: <span className="tabular-nums">{formatRupiah(salaryAlloc)}</span>
              {taken > 0 && <> · sudah diambil <span className="tabular-nums">{formatRupiah(taken)}</span></>}
            </p>
          )}
          {SALARY_NOTE[salaryState] && (
            <p className="mt-1.5 text-xs font-semibold text-warning">{SALARY_NOTE[salaryState]}</p>
          )}
        </div>

        {allocNet > 0 && (
          <div>
            <h3 className="text-sm font-bold">
              Pembagian untung <span className="font-semibold text-muted tabular-nums">{formatRupiah(allocNet)}</span>
            </h3>
            {/* Lebar segmen sebanding nilainya (flex-grow); segmen bukan nol minimal 6px agar tetap terlihat. */}
            <div
              className="ub-bar-in mt-3 flex h-3 gap-0.5 overflow-hidden rounded"
              role="img"
              aria-label={`Dari untung ${formatRupiah(allocNet)}: ${parts.map((p) => `${p.label} ${formatRupiah(p.value)}`).join(', ')}.`}
            >
              {parts.filter((p) => p.value > 0).map((p) => (
                <span key={p.key} title={`${p.label}: ${formatRupiah(p.value)}`}
                  style={{ flex: `${p.value} 1 0`, minWidth: 6, background: p.color }} />
              ))}
            </div>
            <dl className="mt-4 grid gap-y-2 text-sm">
              {parts.map((p) => (
                <div key={p.key} className="flex items-center justify-between gap-3">
                  <dt className="flex min-w-0 items-center gap-2 text-ink">
                    <Swatch color={p.color} /> <span>{p.label}</span>
                  </dt>
                  <dd className="shrink-0 font-semibold tabular-nums text-ink">{formatRupiah(p.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}

function Swatch({ color }) {
  return <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} />;
}
