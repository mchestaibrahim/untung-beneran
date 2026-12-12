import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, TrendingUp, TrendingDown, Minus, ChevronDown, HelpCircle } from 'lucide-react';
import SalaryStateNote, { salaryStateOf } from './SalaryStateNote.jsx';
import CalcExplainer from '../common/CalcExplainer.jsx';
import { formatRupiah, formatPercent } from '../../utils/currency.js';
import { useCountUp } from '../../hooks/useCountUp.js';

const ALLOC_KEY = 'ub-alloc-open';

// Panel pembuka dashboard. Kiri: satu angka yang memimpin (untung bersih bulan ini)
// dengan omzet & margin sebagai konteksnya. Kanan: ke mana untung itu dibagi, mengikuti
// rumus RPC wallet_summary (cadangan = untung × %cadangan, jatah gaji = untung × %gaji,
// sisa untuk usaha = sisanya; gaji aman = jatah gaji − yang sudah diambil).
// Warna segmen tidak berdiri sendiri: setiap segmen punya baris legenda dengan nama dan rupiahnya.
// Keluarga "pembagian untung" (DESIGN.md): Gaji Aman = ungu solid, gaji sudah diambil = garis
// ungu, cadangan = slate, sisa usaha = laut. Biaya di kartu kanal memakai keluarga cokelat netral,
// dan oranye khusus brand/aksi, jadi tidak ada warna yang dipakai dua arti.
const SEG = {
  reserve: 'var(--color-alloc-reserve)',   // slate (bukan cokelat cost.modal, bukan laut business)
  salaryLeft: 'var(--color-alloc-salary)', // ungu, dipakai hanya untuk gaji
  business: 'var(--color-alloc-business)',
};
// "Gaji sudah diambil" = versi GARIS dari warna gaji, bukan isian krem (yang dulu sewarna cost.biaya).
// Sama arti dengan gaji (keluarga sama), beda status (sudah terpakai).
export const TAKEN_STRIPE = {
  backgroundImage:
    'repeating-linear-gradient(45deg, var(--color-alloc-salary) 0 2px, transparent 2px 5px)',
  backgroundColor: 'color-mix(in srgb, var(--color-alloc-salary) 18%, transparent)',
};
// Saat Gaji Aman terbuka, tombol mengajak "Ambil gaji"; di bawah 10% jatah atau habis,
// tombol turun jadi tautan biasa "Lihat dompet" dan penjelasannya ada di SalaryStateNote.
const CTA = {
  open: { cls: 'ub-btn-secondary min-h-[44px] px-3.5 py-2 text-sm', label: 'Ambil gaji' },
  rest: { cls: 'ub-btn-ghost min-h-[44px] px-3 py-2 text-sm', label: 'Lihat dompet' },
};

export default function ProfitPanel({
  net, gross, margin, summary, business, justSaved, comparison, monthTitle, canRecord = true,
  topChannel = null, spark = [],
}) {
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
  const salaryState = salaryStateOf({ salaryAlloc, safe });
  const cta = salaryState === 'open' ? CTA.open : CTA.rest;
  const parts = [
    { key: 'reserve', label: reservePct ? `Dana cadangan (${reservePct})` : 'Dana cadangan', value: reserve, color: SEG.reserve },
    { key: 'taken', label: 'Gaji sudah diambil', value: takenInAlloc, striped: true },
    { key: 'left', label: 'Gaji Aman (masih boleh diambil)', value: Math.max(0, salaryAlloc - takenInAlloc), color: SEG.salaryLeft },
    { key: 'business', label: 'Sisa untuk usaha', value: rest, color: SEG.business },
  ];
  const loss = net < 0;
  const [helpOpen, setHelpOpen] = useState(false);
  // Pilihan buka/tutup "Pembagian untung" diingat, juga setelah panel dipasang ulang.
  const [allocOpen, setAllocOpen] = useState(() => localStorage.getItem(ALLOC_KEY) === '1');
  const marginLabel = `${(margin * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
  // Dua angka utama menghitung naik saat panel tampil (versi animasi aria-hidden, nilai akhir untuk pembaca layar).
  // `key`: hitungan lanjut dari angka terakhir yang tampil (mis. setelah kembali dari mencatat
  // penjualan), bukan mulai lagi dari Rp 0.
  const netShown = useCountUp(net, { key: 'dashboard-net' });
  const safeShown = useCountUp(safe, { duration: 1100, key: 'dashboard-safe' });

  return (
    <section
      aria-labelledby="profit-title"
      className={`ub-card grid overflow-hidden xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${justSaved ? 'ub-flash' : ''}`}
    >
      {/* Angka utama. Satu-satunya permukaan berwarna penuh di halaman: hijau tua (profit.strong)
          saat untung, merah tua (loss.strong) saat rugi, jadi warnanya sendiri adalah kabarnya.
          Teks putih di atasnya 6.1:1 (hijau) / 5.3:1 (merah). */}
      {/* xl: kolom ini setinggi kolom kanan. justify-between menaruh angka di atas dan bar + chip di bawah,
          bukan angka melayang di tengah dengan ruang kosong di atasnya. */}
      <div data-tour="profit" data-tour-inset="" className={`relative flex flex-col gap-4 p-5 text-white [container-type:inline-size] sm:gap-6 sm:p-8 xl:justify-between ${loss ? 'bg-loss-strong' : 'bg-profit-strong'}`}>
        <div>
        <h2 id="profit-title" className="text-sm font-semibold tracking-normal text-white">
          {loss ? 'Rugi bersih' : 'Untung bersih'} {monthTitle || 'bulan ini'}
        </h2>
        {/* Ukuran ikut lebar kartu (cqi): "−Rp 123.456.789" (±9,3em) tetap muat dari 360px sampai kolom
            setengah di desktop. Browser tanpa container query memakai kelas text-[2.5rem] sebagai cadangan. */}
        <p className="mt-2 whitespace-nowrap text-[2.5rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums"
          style={{ fontSize: 'clamp(1.5rem, 10cqi, 3.5rem)' }}>
          <CountUpText shown={`${loss ? '−' : ''}${formatRupiah(Math.abs(netShown))}`} final={`${loss ? '−' : ''}${formatRupiah(Math.abs(net))}`} />
          <span className="sr-only">{formatRupiah(net)}</span>
        </p>
        </div>

        {/* K3: ruang di antara angka dan bar diisi jawaban, bukan dibiarkan kosong. */}
        {(topChannel || spark.some((v) => v !== 0)) && (
          <div className="hidden space-y-4 sm:block">
            {topChannel && (
              <p className="text-sm text-white">
                Penyumbang terbesar: <b>{topChannel.name}</b>{' '}
                <span className="font-semibold tabular-nums">{formatRupiah(topChannel.net)}</span>
              </p>
            )}
            <Sparkline values={spark} />
          </div>
        )}

        {/* Tesis produk dalam satu bar: dari seluruh omzet, segini yang benar-benar jadi untung. */}
        <div>
        <div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-white/20" role="img"
            aria-label={`Untung bersih ${marginLabel} dari omzet ${formatRupiah(gross)}.`}>
            <span className="ub-bar-in rounded-full bg-white" style={{ width: `${Math.max(0, Math.min(1, margin)) * 100}%` }} />
          </div>
          <p className="mt-2.5 text-sm text-white/95">
            <span className="font-bold text-white tabular-nums">{marginLabel}</span> dari omzet{' '}
            <span className="font-semibold text-white tabular-nums">{formatRupiah(gross)}</span> jadi untung
          </p>
        </div>

        {comparison && <Comparison {...comparison} />}

        {justSaved && (
          <p role="status" className="mt-4">
            <span className="inline-flex rounded-full bg-black/25 px-3 py-1 text-xs font-semibold tabular-nums text-white ring-1 ring-inset ring-white/25">
              {justSaved.net >= 0 ? '+' : '−'}{formatRupiah(Math.abs(justSaved.net))}{' '}
              {justSaved.count > 1 ? `dari ${justSaved.count} penjualan baru` : 'dari penjualan barusan'}
            </span>
          </p>
        )}
        </div>
      </div>

      {/* Kanan: gaji pemilik (angka kedua halaman), lalu ke mana seluruh untung dibagi. */}
      {/* F7: kolom ini region tersendiri dengan judulnya sendiri, supaya panel tidak terbaca sebagai
          satu region berisi ~12 potongan data; kiri = "untung bersih", kanan = "Gaji Aman". */}
      <section aria-labelledby="salary-title" data-tour="salary" data-tour-inset="" className="flex flex-col gap-6 border-t border-line p-5 [container-type:inline-size] sm:p-8 xl:border-l xl:border-t-0">
        <div>
          {/* F-help: "?" kontekstual ke penjelasan Gaji Aman di Bantuan (anchor help-terms). */}
          <div className="flex items-center gap-1.5">
            <h2 id="salary-title" className="text-sm font-bold tracking-normal text-ink">Gaji Aman</h2>
            <button type="button" onClick={() => setHelpOpen((o) => !o)} aria-expanded={helpOpen} aria-controls="salary-help"
              aria-label="Apa itu Gaji Aman?"
              className="-my-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-brand">
              <HelpCircle size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs text-muted">masih boleh kamu ambil {monthTitle ? `di ${monthTitle}` : 'bulan ini'}</p>
          {/* F-help: penjelasan di tempat, tanpa meninggalkan Ringkasan. */}
          <div id="salary-help" hidden={!helpOpen} className="mt-1.5 rounded-lg bg-canvas px-3 py-2 text-xs text-ink">
            Jatah gaji{salaryPct ? ` (${salaryPct} dari untung bersih)` : ''} dikurangi gaji yang sudah kamu ambil.
            <Link to="/bantuan#help-terms" className="flex min-h-[44px] w-fit items-center font-semibold text-brand hover:underline">Arti tiap angka</Link>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <p className="whitespace-nowrap text-[2rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-ink"
              style={{ fontSize: 'clamp(1.4rem, 9cqi, 2.25rem)' }}>
              <CountUpText shown={formatRupiah(safeShown)} final={formatRupiah(safe)} />
              <span className="sr-only">{formatRupiah(safe)}</span>
            </p>
            <Link to="/dompet" className={cta.cls}>
              {cta.label} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {/* L10: bar khusus Gaji Aman dengan skala = jatah gaji, jadi Gaji Aman tidak bergantung pada
              sliver di bar pembagian untung (yang skalanya seluruh untung). */}
          {salaryAlloc > 0 && (
            <div className="mt-4">
              <div className="ub-bar-in flex h-3 gap-0.5 overflow-hidden rounded" role="img"
                aria-label={`Dari jatah gaji ${formatRupiah(salaryAlloc)}: sudah diambil ${formatRupiah(takenInAlloc)}, masih boleh diambil ${formatRupiah(Math.max(0, salaryAlloc - takenInAlloc))}.`}>
                {takenInAlloc > 0 && <span style={{ flex: `${takenInAlloc} 1 0`, minWidth: 6, ...TAKEN_STRIPE }} />}
                {salaryAlloc - takenInAlloc > 0 && <span style={{ flex: `${salaryAlloc - takenInAlloc} 1 0`, minWidth: 6, background: SEG.salaryLeft }} />}
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink">
                <span className="flex items-center gap-1.5"><Swatch striped />Sudah diambil <b className="tabular-nums">{formatRupiah(takenInAlloc)}</b></span>
                <span className="text-muted">dari jatah <span className="tabular-nums">{formatRupiah(salaryAlloc)}</span></span>
              </p>
            </div>
          )}
          <div className={salaryState === 'open' ? '' : 'mt-3'}>
            <SalaryStateNote state={salaryState} safe={safe} salaryAlloc={salaryAlloc} canRecord={canRecord} />
          </div>
        </div>

        {allocNet > 0 && (
          // F7b: pembagian untung (bar + legenda + rincian) dibungkus satu accordion tertutup default,
          // supaya kolom Gaji Aman default ≤4 unit (angka+CTA, bar gaji, catatan, baris pembagian ini).
          // Detail muncul saat diklik — progressive disclosure, bukan semua terbuka sekaligus.
          <details className="group/alloc" open={allocOpen}
            onToggle={(e) => { setAllocOpen(e.currentTarget.open); localStorage.setItem(ALLOC_KEY, e.currentTarget.open ? '1' : '0'); }}>
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold leading-snug">
                  Pembagian untung <span className="font-semibold text-muted tabular-nums">{formatRupiah(allocNet)}</span>
                </h3>
                {/* Saat tertutup, dua pos yang tidak tampil di atas tetap terbaca satu baris. */}
                <p className="text-xs text-muted group-open/alloc:hidden">
                  Cadangan <span className="tabular-nums">{formatRupiah(reserve)}</span> · Usaha <span className="tabular-nums">{formatRupiah(rest)}</span>
                </p>
              </div>
              <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open/alloc:rotate-180" />
            </summary>
            {/* Lebar segmen sebanding nilainya (flex-grow); segmen bukan nol minimal 6px agar tetap terlihat. */}
            <div
              className="ub-bar-in mt-3 flex h-3 gap-0.5 overflow-hidden rounded"
              role="img"
              aria-label={`Dari untung ${formatRupiah(allocNet)}: ${parts.map((p) => `${p.label} ${formatRupiah(p.value)}`).join(', ')}.`}
            >
              {parts.filter((p) => p.value > 0).map((p) => (
                <span key={p.key} title={`${p.label}: ${formatRupiah(p.value)}`}
                  style={{ flex: `${p.value} 1 0`, minWidth: 6, ...(p.striped ? TAKEN_STRIPE : { background: p.color }) }} />
              ))}
            </div>
            {/* H8: legenda ringkas menempel tepat di bawah bar (label + angka ringkas);
                angka lengkap ada di title dan di "Rincian & cara hitung". */}
            <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink">
              {parts.map((p) => (
                <li key={p.key} className="flex items-center gap-1.5" title={`${p.label}: ${formatRupiah(p.value)}`}>
                  <Swatch color={p.color} striped={p.striped} />
                  <span>{p.label}</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(p.value)}</span>
                </li>
              ))}
            </ul>

            {/* Angka lengkap + rumus dalam bahasa biasa, mengikuti RPC wallet_summary. */}
            <details className="group mt-4 rounded-xl bg-canvas px-3.5 text-sm">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 font-semibold text-ink">
                Rincian &amp; cara hitung
                <ChevronDown size={16} aria-hidden="true" className="text-muted transition-transform group-open:rotate-180" />
              </summary>
              <dl className="grid gap-y-2 pb-3 text-sm">
                {parts.map((p) => (
                  <div key={p.key} className="flex items-center justify-between gap-3">
                    <dt className="min-w-0 text-ink">{p.label}</dt>
                    <dd className="shrink-0 font-semibold tabular-nums text-ink">{formatRupiah(p.value)}</dd>
                  </div>
                ))}
                {salaryAlloc > 0 && (
                  <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                    <dt className="min-w-0 text-muted">Jatah gaji{salaryPct ? ` (${salaryPct} dari untung)` : ''}</dt>
                    <dd className="shrink-0 tabular-nums text-muted">{formatRupiah(salaryAlloc)}</dd>
                  </div>
                )}
              </dl>
              <CalcExplainer reservePct={reservePct} salaryPct={salaryPct} className="border-t border-line pt-3 pb-3.5" />
            </details>
          </details>
        )}
      </section>
    </section>
  );
}

// Perbandingan dengan bulan sebelumnya: ikon + kata "Naik/Turun/Sama" + rupiah (+ persen bila
// bulan lalu tidak nol). Di atas panel berwarna, jadi arah dibaca dari ikon & kata, bukan warna.
// Perbandingan dalam bahasa pemilik warung: untung rata-rata per hari, naik/turun dari bulan lalu.
// Rupiah ditulis penuh, sama seperti angka lain di panel.
const rpShort = (v) => `${v < 0 ? '−' : ''}${formatRupiah(Math.abs(Math.round(v)))}`;

function Comparison({ hasData, prevName, avgNow, prevAvg, detail }) {
  const avgText = <>Untung rata-rata <b className="tabular-nums" title={formatRupiah(Math.round(avgNow))}>{rpShort(avgNow)}</b> per hari</>;
  if (!hasData) {
    return (
      <p className="mt-4 text-sm text-white">
        {avgText}. Belum ada penjualan di {prevName} untuk dibandingkan.
      </p>
    );
  }
  const delta = Math.round(avgNow) - Math.round(prevAvg);
  const Icon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const word = delta > 0 ? `naik ${rpShort(delta)}` : delta < 0 ? `turun ${rpShort(-delta)}` : 'sama';
  const full = `Untung rata-rata ${formatRupiah(Math.round(avgNow))} per hari, ${
    delta > 0 ? 'naik' : delta < 0 ? 'turun' : 'sama dengan'} ${delta ? formatRupiah(Math.abs(delta)) : ''} dari ${prevName} (${formatRupiah(Math.round(prevAvg))} per hari), ${detail}.`;
  return (
    <div className="mt-4">
      <p className="text-sm text-white" aria-hidden="true">{avgText}</p>
      <p className="mt-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/25"
          aria-hidden="true">
          <Icon size={14} aria-hidden="true" />
          <span className="tabular-nums">{delta === 0 ? `Sama dengan ${prevName}` : `${word[0].toUpperCase()}${word.slice(1)} dari ${prevName}`}</span>
        </span>
        <span className="sr-only">{full}</span>
      </p>
      <p className="mt-1.5 hidden text-xs text-white sm:block" aria-hidden="true">
        {prevName}: <span className="tabular-nums">{rpShort(prevAvg)}</span> per hari · {detail}
      </p>
    </div>
  );
}

// Grafik mini untung 14 hari terakhir. Dekoratif (grafik lengkap + tabelnya ada di bawah),
// hanya di desktop, tempat kolom hijau punya ruang. Bar rugi digambar di bawah garis nol.
// Fase 4: angka yang menghitung naik tidak boleh menggeser tata letak (CLS). Angka akhir dirender
// tak terlihat untuk memesan lebarnya, lalu angka yang beranimasi ditumpuk di sel grid yang sama.
function CountUpText({ shown, final }) {
  return (
    <span className="inline-grid" aria-hidden="true">
      <span className="invisible col-start-1 row-start-1">{final}</span>
      <span className="col-start-1 row-start-1">{shown}</span>
    </span>
  );
}

function Sparkline({ values }) {
  if (!values.some((v) => v !== 0)) return null;
  const max = Math.max(...values.map(Math.abs), 1);
  const hasLoss = values.some((v) => v < 0);
  const H = 48;
  const zero = hasLoss ? H / 2 : H;
  return (
    <div className="hidden xl:block" aria-hidden="true">
      <p className="text-xs text-white">Untung {values.length} hari terakhir</p>
      <svg viewBox={`0 0 ${values.length * 10} ${H}`} preserveAspectRatio="none" className="mt-2 h-12 w-full">
        {values.map((v, i) => {
          const h = Math.max(v === 0 ? 0 : 1.5, (Math.abs(v) / max) * (hasLoss ? H / 2 : H));
          return (
            <rect key={i} x={i * 10 + 1.5} width={7} rx={1.5} y={v >= 0 ? zero - h : zero} height={h}
              fill={v >= 0 ? 'rgb(255 255 255 / 0.9)' : 'rgb(0 0 0 / 0.35)'} />
          );
        })}
      </svg>
    </div>
  );
}

function Swatch({ color, striped }) {
  const style = striped
    ? { ...TAKEN_STRIPE, outline: '1px solid var(--color-alloc-salary)', outlineOffset: '-1px' }
    : { background: color };
  return <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={style} />;
}
