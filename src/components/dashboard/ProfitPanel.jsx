import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, TrendingUp, TrendingDown, Minus, ChevronDown, HelpCircle,
  Plus, HandCoins, Package, Store, Eye, EyeOff, ShieldCheck, Wallet, Briefcase,
} from 'lucide-react';
import SalaryStateNote, { salaryStateOf } from './SalaryStateNote.jsx';
import CalcExplainer from '../common/CalcExplainer.jsx';
import { formatRupiah, formatPercent } from '../../utils/currency.js';
import { useCountUp } from '../../hooks/useCountUp.js';

const ALLOC_KEY = 'ub-alloc-open';
const HIDE_KEY = 'ub-hide-balance';

const SEG = {
  reserve: 'var(--color-alloc-reserve)',
  salaryLeft: 'var(--color-alloc-salary)',
  business: 'var(--color-alloc-business)',
};

export const TAKEN_STRIPE = {
  backgroundImage:
    'repeating-linear-gradient(45deg, var(--color-alloc-salary) 0 2px, transparent 2px 5px)',
  backgroundColor: 'color-mix(in srgb, var(--color-alloc-salary) 16%, transparent)',
};

const CTA = {
  open: { cls: 'ub-btn-tinted min-h-[44px] rounded-full px-3.5 py-2 text-[13px]', label: 'Ambil gaji' },
  rest: { cls: 'ub-btn-ghost min-h-[44px] rounded-full px-3 py-2 text-[13px]', label: 'Lihat dompet' },
};

export default function ProfitPanel({
  net, gross, margin, summary, business, justSaved, comparison, monthTitle,
  canRecord = true, onRecord, needsProduct = false,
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
  const [allocOpen, setAllocOpen] = useState(() => localStorage.getItem(ALLOC_KEY) === '1');
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE_KEY) === '1');
  const toggleHidden = () => setHidden((prev) => {
    const next = !prev;
    localStorage.setItem(HIDE_KEY, next ? '1' : '0');
    return next;
  });

  const marginLabel = `${(margin * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
  const netShown = useCountUp(net, { key: 'dashboard-net' });
  const safeShown = useCountUp(safe, { duration: 1100, key: 'dashboard-safe' });
  const mask = (text) => (hidden ? 'Rp ••••••' : text);

  return (
    <div className="space-y-5">
      {/* 1. Apple Wallet / Health Summary Hero Card */}
      <section
        aria-labelledby="profit-title"
        className={`ub-card overflow-hidden ${justSaved ? 'ub-flash' : ''}`}
      >
        <div
          data-tour="profit"
          data-tour-inset=""
          className="relative bg-surface p-5 [container-type:inline-size] sm:p-7"
        >
          {/* Baris atas: label + toggle privasi (mata) + pill margin */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <h2
                id="profit-title"
                className="text-[13px] font-semibold uppercase tracking-[0.02em] text-muted"
              >
                {loss ? 'Rugi bersih' : 'Untung bersih'} · {monthTitle || 'bulan ini'}
              </h2>
              <button
                type="button"
                onClick={toggleHidden}
                aria-pressed={hidden}
                aria-label={hidden ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
                className="-my-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-panel hover:text-ink"
              >
                {hidden ? <EyeOff size={17} strokeWidth={1.8} aria-hidden="true" /> : <Eye size={17} strokeWidth={1.8} aria-hidden="true" />}
              </button>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                loss ? 'bg-loss/12 text-loss-strong' : 'bg-profit/12 text-profit-strong'
              }`}
            >
              Margin {marginLabel}
            </span>
          </div>

          {/* Nominal saldo utama: SF Pro Large Tabular */}
          <p
            className={`mt-2 whitespace-nowrap font-bold leading-none tracking-[-0.03em] tabular-nums ${
              loss ? 'text-loss' : 'text-ink'
            }`}
            style={{ fontSize: 'clamp(1.85rem, 8cqi, 3.25rem)' }}
          >
            {hidden ? (
              <span aria-hidden="true">Rp ••••••</span>
            ) : (
              <CountUpText
                shown={`${loss ? '−' : ''}${formatRupiah(Math.abs(netShown))}`}
                final={`${loss ? '−' : ''}${formatRupiah(Math.abs(net))}`}
              />
            )}
            <span className="sr-only">{formatRupiah(net)}</span>
          </p>

          {/* Baris konteks: progress bar margin & omzet + perbandingan bulan lalu */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1 sm:max-w-sm">
              <div
                className="flex h-2 overflow-hidden rounded-full bg-panel"
                role="img"
                aria-label={`Untung bersih ${marginLabel} dari omzet ${formatRupiah(gross)}.`}
              >
                <span
                  className={`ub-bar-in rounded-full ${loss ? 'bg-loss' : 'bg-profit'}`}
                  style={{ width: `${Math.max(0, Math.min(1, margin)) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-[13px] text-muted">
                Dari omzet <b className="font-semibold tabular-nums text-ink">{mask(formatRupiah(gross))}</b>
              </p>
            </div>
            {comparison && <Comparison {...comparison} hidden={hidden} />}
          </div>

          {justSaved && (
            <p role="status" className="mt-3">
              <span className="inline-flex rounded-full bg-profit/12 px-3 py-1 text-xs font-semibold tabular-nums text-profit-strong">
                {justSaved.net >= 0 ? '+' : '−'}{formatRupiah(Math.abs(justSaved.net))}{' '}
                {justSaved.count > 1 ? `dari ${justSaved.count} penjualan baru` : 'dari penjualan barusan'}
              </span>
            </p>
          )}
        </div>

        {/* iOS Quick Actions Bar (4 squircle tinted icons) */}
        <div className="grid grid-cols-4 gap-1 border-t border-line bg-surface/70 px-2 py-2.5 sm:gap-2 sm:px-5 sm:py-3">
          {canRecord && !needsProduct && onRecord ? (
            <button type="button" onClick={onRecord} className="ub-action-tile group min-h-[44px]">
              <span className="ub-action-icon bg-accent text-white shadow-pop group-hover:scale-105">
                <Plus size={20} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span>Catat</span>
            </button>
          ) : (
            <Link to={needsProduct ? '/produk' : '/penjualan?baru=1'} className="ub-action-tile group min-h-[44px]">
              <span className="ub-action-icon bg-accent text-white shadow-pop group-hover:scale-105">
                <Plus size={20} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span>{needsProduct ? 'Produk' : 'Catat'}</span>
            </Link>
          )}

          <Link to="/dompet" className="ub-action-tile group min-h-[44px]">
            <span className="ub-action-icon bg-profit/12 text-profit-strong group-hover:scale-105">
              <HandCoins size={20} strokeWidth={1.85} aria-hidden="true" />
            </span>
            <span>Ambil Gaji</span>
          </Link>

          <Link to="/produk" className="ub-action-tile group min-h-[44px]">
            <span className="ub-action-icon bg-ios-indigo/12 text-ios-indigo group-hover:scale-105">
              <Package size={19} strokeWidth={1.85} aria-hidden="true" />
            </span>
            <span>Produk</span>
          </Link>

          <Link to="/kanal" className="ub-action-tile group min-h-[44px]">
            <span className="ub-action-icon bg-warning/12 text-warning-strong group-hover:scale-105">
              <Store size={19} strokeWidth={1.85} aria-hidden="true" />
            </span>
            <span>Kanal</span>
          </Link>
        </div>
      </section>

      {/* 2. Pembagian Untung / Kantong (Apple Health Summary Cards) */}
      <div>
        <p className="ios-section-title">Pembagian Untung</p>
        <div className="grid gap-3 md:grid-cols-12">
          {/* Gaji Aman */}
          <section
            aria-labelledby="salary-title"
            data-tour="salary"
            data-tour-inset=""
            className="ub-card flex flex-col justify-between gap-4 p-5 md:col-span-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
                    <Wallet size={19} strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex items-center gap-0.5">
                      <h2 id="salary-title" className="text-[15px] font-semibold text-ink">Gaji Aman</h2>
                      <button
                        type="button"
                        onClick={() => setHelpOpen((o) => !o)}
                        aria-expanded={helpOpen}
                        aria-controls="salary-help"
                        aria-label="Apa itu Gaji Aman?"
                        className="-my-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-panel hover:text-accent"
                      >
                        <HelpCircle size={15} strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs text-muted">boleh diambil {monthTitle ? `di ${monthTitle}` : 'bulan ini'}</p>
                  </div>
                </div>
                <Link to="/dompet" className={cta.cls}>
                  {cta.label} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              <div id="salary-help" hidden={!helpOpen} className="mt-2 rounded-xl bg-canvas px-3 py-2 text-xs text-ink">
                Jatah gaji{salaryPct ? ` (${salaryPct} dari untung bersih)` : ''} dikurangi gaji yang sudah kamu ambil.
                <Link to="/bantuan#help-terms" className="flex min-h-[44px] w-fit items-center font-semibold text-accent hover:underline">
                  Arti tiap angka
                </Link>
              </div>

              <p className="mt-3 whitespace-nowrap text-[26px] font-bold tracking-[-0.025em] tabular-nums text-ink sm:text-[28px]">
                {hidden ? (
                  <span aria-hidden="true">Rp ••••••</span>
                ) : (
                  <CountUpText shown={formatRupiah(safeShown)} final={formatRupiah(safe)} />
                )}
                <span className="sr-only">{formatRupiah(safe)}</span>
              </p>
            </div>

            <div>
              {salaryAlloc > 0 && (
                <div>
                  <div
                    className="ub-bar-in flex h-2 gap-0.5 overflow-hidden rounded-full bg-panel"
                    role="img"
                    aria-label={`Dari jatah gaji ${formatRupiah(salaryAlloc)}: sudah diambil ${formatRupiah(takenInAlloc)}, masih boleh diambil ${formatRupiah(Math.max(0, salaryAlloc - takenInAlloc))}.`}
                  >
                    {takenInAlloc > 0 && <span style={{ flex: `${takenInAlloc} 1 0`, minWidth: 6, ...TAKEN_STRIPE }} />}
                    {salaryAlloc - takenInAlloc > 0 && <span style={{ flex: `${salaryAlloc - takenInAlloc} 1 0`, minWidth: 6, background: SEG.salaryLeft }} />}
                  </div>
                  <p className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="flex items-center gap-1.5 text-ink">
                      <Swatch striped />Sudah diambil <b className="tabular-nums">{mask(formatRupiah(takenInAlloc))}</b>
                    </span>
                    <span className="tabular-nums">dari jatah {mask(formatRupiah(salaryAlloc))}</span>
                  </p>
                </div>
              )}
              <div className={salaryState === 'open' ? '' : 'mt-2.5'}>
                <SalaryStateNote state={salaryState} safe={safe} salaryAlloc={salaryAlloc} canRecord={canRecord} />
              </div>
            </div>
          </section>

          {/* Dana Cadangan & Sisa Usaha */}
          <div className="flex flex-col gap-3 md:col-span-6">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="ub-card flex flex-col justify-between gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-ios-indigo/12 text-ios-indigo">
                    <ShieldCheck size={19} strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  {reservePct && <span className="ub-pill text-ios-indigo">{reservePct}</span>}
                </div>
                <div>
                  <p className="text-[13px] font-medium text-muted">Dana Cadangan</p>
                  <p className="mt-1 whitespace-nowrap text-[22px] font-bold tracking-[-0.02em] tabular-nums text-ink">
                    {mask(formatRupiah(reserve))}
                  </p>
                </div>
              </div>

              <div className="ub-card flex flex-col justify-between gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-profit/12 text-profit-strong">
                    <Briefcase size={18} strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <span className="ub-pill text-muted">Modal putar</span>
                </div>
                <div>
                  <p className="text-[13px] font-medium text-muted">Sisa untuk Usaha</p>
                  <p className="mt-1 whitespace-nowrap text-[22px] font-bold tracking-[-0.02em] tabular-nums text-ink">
                    {mask(formatRupiah(rest))}
                  </p>
                </div>
              </div>
            </div>

            {allocNet > 0 && (
              <details
                className="ub-card group/alloc px-5 py-1.5"
                open={allocOpen}
                onToggle={(e) => {
                  setAllocOpen(e.currentTarget.open);
                  localStorage.setItem(ALLOC_KEY, e.currentTarget.open ? '1' : '0');
                }}
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-[14px] font-semibold text-accent">
                  <span>Rincian pembagian untung &amp; cara hitung</span>
                  <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open/alloc:rotate-180" />
                </summary>
                <div className="pb-3 pt-1">
                  <div
                    className="ub-bar-in flex h-2 gap-0.5 overflow-hidden rounded-full"
                    role="img"
                    aria-label={`Dari untung ${formatRupiah(allocNet)}: ${parts.map((p) => `${p.label} ${formatRupiah(p.value)}`).join(', ')}.`}
                  >
                    {parts.filter((p) => p.value > 0).map((p) => (
                      <span
                        key={p.key}
                        title={`${p.label}: ${formatRupiah(p.value)}`}
                        style={{ flex: `${p.value} 1 0`, minWidth: 6, ...(p.striped ? TAKEN_STRIPE : { background: p.color }) }}
                      />
                    ))}
                  </div>
                  <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink">
                    {parts.map((p) => (
                      <li key={p.key} className="flex items-center gap-1.5">
                        <Swatch color={p.color} striped={p.striped} />
                        <span className="text-muted">{p.label}</span>
                        <span className="font-semibold tabular-nums">{mask(formatRupiah(p.value))}</span>
                      </li>
                    ))}
                  </ul>
                  <CalcExplainer reservePct={reservePct} salaryPct={salaryPct} className="mt-3 border-t border-line pt-3" />
                </div>
              </details>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const rpShort = (v) => `${v < 0 ? '−' : ''}${formatRupiah(Math.abs(Math.round(v)))}`;

function Comparison({ hasData, prevName, avgNow, prevAvg, detail, hidden = false }) {
  if (!hasData) {
    return (
      <p className="text-[13px] text-muted">
        Rata-rata <b className="font-semibold tabular-nums text-ink">{hidden ? 'Rp ••••' : rpShort(avgNow)}</b>/hari
      </p>
    );
  }
  const delta = Math.round(avgNow) - Math.round(prevAvg);
  const Icon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const word = delta > 0 ? `naik ${rpShort(delta)}` : delta < 0 ? `turun ${rpShort(-delta)}` : 'sama';
  const full = `Untung rata-rata ${formatRupiah(Math.round(avgNow))} per hari, ${
    delta > 0 ? 'naik' : delta < 0 ? 'turun' : 'sama dengan'} ${delta ? formatRupiah(Math.abs(delta)) : ''} dari ${prevName} (${formatRupiah(Math.round(prevAvg))} per hari), ${detail}.`;
  const pillCls = delta > 0
    ? 'bg-profit/12 text-profit-strong'
    : delta < 0
      ? 'bg-loss/12 text-loss-strong'
      : 'bg-panel text-muted';
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${pillCls}`}
        aria-hidden="true"
      >
        <Icon size={14} strokeWidth={2} aria-hidden="true" />
        <span className="tabular-nums">
          {hidden ? `vs ${prevName}` : delta === 0 ? `Sama dengan ${prevName}` : `${word[0].toUpperCase()}${word.slice(1)}/hari vs ${prevName}`}
        </span>
      </span>
      <span className="sr-only">{full}</span>
      <p className="hidden text-[11px] text-muted sm:block" aria-hidden="true">{detail}</p>
    </div>
  );
}

function CountUpText({ shown, final }) {
  return (
    <span className="inline-grid" aria-hidden="true">
      <span className="invisible col-start-1 row-start-1">{final}</span>
      <span className="col-start-1 row-start-1">{shown}</span>
    </span>
  );
}

function Swatch({ color, striped }) {
  const style = striped
    ? { ...TAKEN_STRIPE, outline: '1px solid var(--color-alloc-salary)', outlineOffset: '-1px' }
    : { background: color };
  return <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={style} />;
}
