import { useEffect, useState } from 'react';
import { Wallet, ShieldCheck, User, Store, HandCoins, X, Info, RefreshCw, ChevronDown } from 'lucide-react';
import CalcExplainer from '../components/common/CalcExplainer.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Bone } from '../components/common/Skeleton.jsx';
import StatCard from '../components/common/StatCard.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { useDialog } from '../hooks/useDialog.js';
import { useGuardedClose } from '../hooks/useGuardedClose.jsx';
import { formatRupiah, formatPercent, formatRupiahCompactLabel } from '../utils/currency.js';
import { validateRupiah } from '../utils/validators.js';
import { toLocalISODate, formatShortDate } from '../utils/date.js';
import RupiahInput from '../components/common/RupiahInput.jsx';
import MonthPicker, { monthLabel } from '../components/common/MonthPicker.jsx';
import SalaryStateNote, { salaryStateOf } from '../components/dashboard/SalaryStateNote.jsx';
import { TAKEN_STRIPE } from '../components/dashboard/ProfitPanel.jsx';
import FieldError, { errorProps } from '../components/common/FieldError.jsx';
import { friendlyError } from '../services/errorMessage.js';
import { currentPeriod, getWalletSummary, listWithdrawals, withdrawSalary } from '../services/walletService.js';

const today = () => toLocalISODate();

/** "2026-12" -> periode bulan tsb. */
function periodFromMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return currentPeriod(new Date(y, m - 1, 1));
}

export default function WalletPage() {
  const { business } = useAuth();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const load = async () => {
    const period = periodFromMonth(month);
    setLoading(true);
    setLoadError(null);
    try {
      const [s, w] = await Promise.all([getWalletSummary(business.id, period), listWithdrawals(business.id, period)]);
      setSummary(s); setWithdrawals(w);
    } catch (e) {
      // Jangan tampilkan Rp0 seolah data asli: ganti seluruh isi dengan pesan + tombol coba lagi.
      setLoadError(friendlyError(e, 'Data dompet belum bisa dimuat.'));
    } finally { setLoading(false); }
  };

  // id usaha, bukan objek: event auth tidak boleh memuat ulang halaman / menutup form Ambil Gaji.
  useEffect(() => { if (business?.id) load(); /* eslint-disable-next-line */ }, [business?.id, month]);

  const isCurrentMonth = month === today().slice(0, 7);
  const n = (k) => Number(summary?.[k] || 0);
  const remainingPct = 1 - Number(business.reserve_percentage) - Number(business.salary_percentage);
  const salaryUsedPct = n('salary_allocation') > 0 ? Math.min(1, n('total_withdrawals') / n('salary_allocation')) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dompet Usaha</h1>
          <p className="text-sm text-muted">Pisahkan uang usaha dan gaji kamu, dihitung dari untung bersih.</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} id="wallet-month" align="right" />
      </div>

      {loading ? (
        <div role="status" className="space-y-4">
          <span className="sr-only">Memuat…</span>
          <div className="ub-card space-y-4 bg-ink p-5 sm:p-6">
            <span aria-hidden="true" className="ub-skel-dark block h-4 w-44 rounded-lg" />
            <span aria-hidden="true" className="ub-skel-dark block h-10 w-60 max-w-full rounded-lg" />
            <span aria-hidden="true" className="ub-skel-dark block h-2 w-full rounded-full" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-24 rounded-card" />)}
          </div>
        </div>
      ) : loadError ? (
        <section className="ub-card p-5 sm:p-6" role="alert">
          <h2 className="text-lg font-bold">Data belum bisa dimuat</h2>
          <p className="mt-1 text-sm text-muted">{loadError}</p>
          <button type="button" onClick={load} className="ub-btn-primary mt-4 min-h-[44px]">
            <RefreshCw size={16} aria-hidden="true" /> Coba lagi
          </button>
        </section>
      ) : (
        <>
          {/* Gaji Aman: kartu utama. Kondisi kosong/hampir habis dijelaskan SalaryStateNote di bawahnya. */}
          <div className="ub-card bg-ink p-5 text-white sm:p-6">
            <h2 className="text-sm font-bold text-white">Gaji Aman</h2>
            <p className="text-xs text-white/80">masih boleh kamu ambil {isCurrentMonth ? 'bulan ini' : `di ${monthLabel(month)}`}</p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums sm:text-4xl">{formatRupiah(n('safe_salary'))}</p>
            {/* Encoding sama dengan panel Ringkasan: garis ungu = sudah diambil, ungu solid = Gaji Aman (sisa). */}
            <div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              {salaryUsedPct > 0 && (
                <span className="h-full" style={{ width: `${salaryUsedPct * 100}%`, ...TAKEN_STRIPE }} />
              )}
              {n('salary_allocation') > 0 && salaryUsedPct < 1 && (
                <span className="h-full bg-alloc-salary" style={{ width: `${(1 - salaryUsedPct) * 100}%` }} />
              )}
            </div>
            <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/80">
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ ...TAKEN_STRIPE, outline: '1px solid var(--color-alloc-salary)', outlineOffset: '-1px' }} />
                <dt>Sudah diambil</dt>
                <dd className="font-semibold tabular-nums text-white">{formatRupiah(n('total_withdrawals'))}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-alloc-salary" />
                <dt>Gaji Aman</dt>
                <dd className="font-semibold tabular-nums text-white">{formatRupiah(n('safe_salary'))}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt>Jatah gaji</dt>
                <dd className="font-semibold tabular-nums text-white">{formatRupiah(n('salary_allocation'))}</dd>
              </div>
            </dl>
            <button type="button" onClick={() => setShowForm(true)} disabled={!isCurrentMonth || n('safe_salary') <= 0}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-50">
              <HandCoins size={18} aria-hidden="true" /> Ambil Gaji
            </button>
            {!isCurrentMonth && <p className="mt-2 text-xs text-white/80">Penarikan hanya untuk bulan berjalan.</p>}
          </div>

          <SalaryStateNote
            state={salaryStateOf({ salaryAlloc: n('salary_allocation'), safe: n('safe_salary') })}
            safe={n('safe_salary')} salaryAlloc={n('salary_allocation')} canRecord={isCurrentMonth} />

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
            <StatCard label="Untung Bersih" value={formatRupiah(n('net_profit'))} compactValue={formatRupiahCompactLabel(n('net_profit'))} icon={Wallet} tone="profit" />
            <StatCard label="Dana Cadangan" value={formatRupiah(n('reserve_fund'))} compactValue={formatRupiahCompactLabel(n('reserve_fund'))} icon={ShieldCheck} tone="secondary"
              hint={`${formatPercent(Number(business.reserve_percentage))} dari untung`} />
            <StatCard label="Jatah Gaji" value={formatRupiah(n('salary_allocation'))} compactValue={formatRupiahCompactLabel(n('salary_allocation'))} icon={User} tone="secondary"
              hint={`${formatPercent(Number(business.salary_percentage))} dari untung`} />
            <StatCard label="Sisa untuk Usaha" value={formatRupiah(n('remaining_funds'))} compactValue={formatRupiahCompactLabel(n('remaining_funds'))} icon={Store} tone="primary"
              hint={`${formatPercent(remainingPct)} dari untung`} />
          </div>

          {/* H10: rumus yang sama dengan Ringkasan (CalcExplainer), termasuk tautan ke Pengaturan. */}
          <details className="group rounded-xl bg-white px-3.5 text-sm ring-1 ring-inset ring-line">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 font-semibold text-ink">
              Cara hitung
              <ChevronDown size={16} aria-hidden="true" className="text-muted transition-transform group-open:rotate-180" />
            </summary>
            <CalcExplainer className="pb-3.5"
              reservePct={formatPercent(Number(business.reserve_percentage))}
              salaryPct={formatPercent(Number(business.salary_percentage))} />
          </details>

          {/* Riwayat */}
          <div>
            <h2 className="mb-2 text-base font-bold">Riwayat Penarikan Gaji</h2>
            {withdrawals.length === 0 ? (
              <div className="ub-card p-8 text-center text-sm text-muted">Belum ada penarikan di periode ini.</div>
            ) : (
              <div className="ub-card divide-y divide-line">
                {withdrawals.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{formatShortDate(w.withdrawal_date)}</p>
                      {w.notes && <p className="truncate text-xs text-muted">“{w.notes}”</p>}
                    </div>
                    {/* Penarikan gaji bukan rugi: warna tinta biasa, tanda minus sudah cukup. */}
                    <span className="font-semibold tabular-nums text-ink">−{formatRupiah(w.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {showForm && (
        <WithdrawForm businessId={business.id} max={n('safe_salary')}
          onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />
      )}
    </div>
  );
}

function WithdrawForm({ businessId, max, onClose, onSaved }) {
  const toast = useToast();
  const [amount, setAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    const v = validateRupiah(amount, { field: 'Jumlah', allowZero: false });
    const value = Math.round(Number(amount));
    const message = !v.valid ? 'Isi jumlah gaji yang mau diambil, minimal Rp 1.'
      : value > max ? `Melebihi Gaji Aman. Paling banyak ${formatRupiah(max)} bulan ini.` : '';
    setError(message);
    if (message) {
      document.getElementById('withdraw-amount')?.focus();
      return;
    }
    setBusy(true);
    try {
      // Server tetap memvalidasi ulang batas gaji aman secara atomik.
      await withdrawSalary(businessId, value, { date: today(), notes });
      toast.success('Penarikan gaji tercatat.');
      onSaved();
    } catch (e) { toast.error(friendlyError(e, 'Penarikan belum tercatat. Coba lagi.')); } finally { setBusy(false); }
  };

  const dirty = (Number(amount) || 0) > 0 || notes.trim() !== '';
  const { requestClose, onBackdrop, confirm } = useGuardedClose(dirty && !busy, onClose, 'penarikan ini');
  const dialogRef = useDialog(requestClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onMouseDown={onBackdrop}>
      {confirm}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="withdraw-title" aria-describedby="withdraw-desc"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="withdraw-title" className="text-lg font-bold">Ambil Gaji</h2>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p id="withdraw-desc" className="mt-1 text-sm text-muted">Maksimal <span className="tabular-nums">{formatRupiah(max)}</span> bulan ini.</p>
        <div className="mt-4 space-y-3">
          <div><label htmlFor="withdraw-amount" className="ub-label">Jumlah (Rp)</label>
            <RupiahInput id="withdraw-amount" value={amount} placeholder="mis. 500.000"
              onChange={(v) => { setAmount(v); setError(''); }}
              {...errorProps('withdraw-amount', error)} />
            <FieldError id="withdraw-amount-error" message={error} />
            <button type="button" onClick={() => { setAmount(max); setError(''); }} className="mt-1 min-h-[44px] text-sm font-semibold text-brand-strong">
              Ambil semua
            </button></div>
          <div><label htmlFor="withdraw-notes" className="ub-label">Catatan (opsional)</label>
            <input id="withdraw-notes" className="ub-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. gaji minggu 1" /></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={requestClose} className="ub-btn-ghost min-h-[44px]">Batal</button>
          <button type="button" onClick={save} disabled={busy} className="ub-btn-primary min-h-[44px]">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </div>
  );
}
