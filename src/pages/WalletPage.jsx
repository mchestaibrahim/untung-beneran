import { useEffect, useState } from 'react';
import { Wallet, ShieldCheck, Store, HandCoins, X, Info, RefreshCw, ChevronDown, Eye, EyeOff, Receipt, Plus, Trash2, Copy } from 'lucide-react';
import CalcExplainer from '../components/common/CalcExplainer.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Bone } from '../components/common/Skeleton.jsx';
import StatCard from '../components/common/StatCard.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { useDialog } from '../hooks/useDialog.js';
import { useGuardedClose } from '../hooks/useGuardedClose.jsx';
import { formatRupiah, formatPercent } from '../utils/currency.js';
import { validateRupiah } from '../utils/validators.js';
import { toLocalISODate, formatShortDate } from '../utils/date.js';
import RupiahInput from '../components/common/RupiahInput.jsx';
import DatePicker from '../components/common/DatePicker.jsx';
import MonthPicker, { monthLabel } from '../components/common/MonthPicker.jsx';
import SalaryStateNote, { salaryStateOf } from '../components/dashboard/SalaryStateNote.jsx';
import FieldError, { errorProps } from '../components/common/FieldError.jsx';
import { friendlyError } from '../services/errorMessage.js';
import { currentPeriod, getWalletSummary, listWithdrawals, withdrawSalary } from '../services/walletService.js';
import {
  EXPENSE_CATEGORIES, expenseCategoryLabel,
  listExpenses, addExpense, deleteExpense, copyRecurringExpenses,
} from '../services/expenseService.js';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';

const today = () => toLocalISODate();

/** "2026-12" -> periode bulan tsb. */
function periodFromMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return currentPeriod(new Date(y, m - 1, 1));
}

/** "2026-12" -> "2026-11" (bulan sebelumnya). */
function prevMonthKey(month) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function WalletPage() {
  const { business } = useAuth();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [hidden, setHidden] = useState(() => localStorage.getItem('ub-hide-balance') === '1');
  const toggleHidden = () => setHidden((prev) => {
    const next = !prev;
    localStorage.setItem('ub-hide-balance', next ? '1' : '0');
    return next;
  });
  const mask = (text) => (hidden ? 'Rp ••••••' : text);

  const load = async () => {
    const period = periodFromMonth(month);
    setLoading(true);
    setLoadError(null);
    try {
      const [s, w, ex] = await Promise.all([
        getWalletSummary(business.id, period),
        listWithdrawals(business.id, period),
        listExpenses(business.id, period),
      ]);
      setSummary(s); setWithdrawals(w); setExpenses(ex);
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
          <div className="ub-card space-y-4 bg-surface p-5 sm:p-6">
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
          {/* Kartu Gaji Aman bergaya Apple Wallet (putih bersih + aksen iOS System Blue) */}
          <div className="ub-card p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-1">
                  <h2 className="text-[13px] font-semibold uppercase tracking-[0.02em] text-muted">
                    Gaji Aman · {isCurrentMonth ? 'bulan ini' : monthLabel(month)}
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
                <p className="mt-2 text-3xl font-bold tracking-[-0.03em] tabular-nums text-ink sm:text-[2.75rem] sm:leading-none">
                  {mask(formatRupiah(n('safe_salary')))}
                </p>
              </div>
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/12 text-accent">
                <HandCoins size={22} strokeWidth={1.85} aria-hidden="true" />
              </span>
            </div>
            <div className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-panel" aria-hidden="true">
              {salaryUsedPct > 0 && (
                <span
                  className="h-full"
                  style={{
                    width: `${salaryUsedPct * 100}%`,
                    backgroundImage: 'repeating-linear-gradient(45deg, var(--color-accent) 0 2px, transparent 2px 5px)',
                    backgroundColor: 'rgba(0, 122, 255, 0.14)',
                  }}
                />
              )}
              {n('salary_allocation') > 0 && salaryUsedPct < 1 && (
                <span className="h-full bg-accent" style={{ width: `${(1 - salaryUsedPct) * 100}%` }} />
              )}
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(45deg, var(--color-accent) 0 2px, transparent 2px 5px)',
                    outline: '1px solid var(--color-accent)',
                    outlineOffset: '-1px',
                  }}
                />
                <dt>Sudah diambil</dt>
                <dd className="font-semibold tabular-nums text-ink">{mask(formatRupiah(n('total_withdrawals')))}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-accent" />
                <dt className="sr-only">Keterangan warna</dt>
                <dd className="font-medium text-ink">Gaji Aman</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt>Jatah gaji</dt>
                <dd className="font-semibold tabular-nums text-ink">{mask(formatRupiah(n('salary_allocation')))}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              disabled={!isCurrentMonth || n('safe_salary') <= 0}
              className="ub-btn-primary mt-5 min-h-[44px] rounded-full px-6"
            >
              <HandCoins size={18} strokeWidth={1.9} aria-hidden="true" /> Ambil Gaji
            </button>
            {!isCurrentMonth && <p className="mt-2 text-xs text-muted">Penarikan hanya untuk bulan berjalan.</p>}
          </div>

          <SalaryStateNote
            state={salaryStateOf({ salaryAlloc: n('salary_allocation'), safe: n('safe_salary') })}
            safe={n('safe_salary')} salaryAlloc={n('salary_allocation')} canRecord={isCurrentMonth} />

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
            <StatCard label="Untung Bersih" value={mask(formatRupiah(n('net_profit')))} icon={Wallet} tone="profit"
              hint="setelah biaya operasional" />
            <StatCard label="Biaya Operasional" value={mask(formatRupiah(n('operating_expenses')))} icon={Receipt} tone="warning"
              hint="sewa, gas, listrik, upah, dll" />
            <StatCard label="Dana Cadangan" value={mask(formatRupiah(n('reserve_fund')))} icon={ShieldCheck} tone="ocean"
              hint={`${formatPercent(Number(business.reserve_percentage))} dari untung`} />
            <StatCard label="Sisa untuk Usaha" value={mask(formatRupiah(n('remaining_funds')))} icon={Store} tone="primary"
              hint={`${formatPercent(remainingPct)} dari untung`} />
          </div>

          {/* H10: rumus yang sama dengan Ringkasan (CalcExplainer), termasuk tautan ke Pengaturan. */}
          <details className="group rounded-xl border border-line bg-surface px-3.5 text-sm">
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
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden="true" className="ub-avatar bg-brand/15 text-brand-strong">
                        <HandCoins size={17} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{formatShortDate(w.withdrawal_date)}</p>
                        {w.notes && <p className="truncate text-xs text-muted">“{w.notes}”</p>}
                      </div>
                    </div>
                    {/* Penarikan gaji bukan rugi: warna tinta biasa, tanda minus sudah cukup. */}
                    <span className="shrink-0 font-bold tabular-nums text-ink">−{mask(formatRupiah(w.amount))}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Biaya operasional: sewa, gas, listrik, upah. Mengurangi untung bersih
              (lihat kartu di atas). Hanya bulan berjalan yang bisa diubah, sama
              seperti penarikan gaji. */}
          <ExpensesSection
            businessId={business.id} month={month} expenses={expenses}
            canEdit={isCurrentMonth} total={n('operating_expenses')}
            onAdd={() => setShowExpenseForm(true)} onChanged={load} />
        </>
      )}

      {showForm && (
        <WithdrawForm businessId={business.id} max={n('safe_salary')}
          onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />
      )}

      {showExpenseForm && (
        <ExpenseForm businessId={business.id} month={month}
          onClose={() => setShowExpenseForm(false)} onSaved={() => { setShowExpenseForm(false); load(); }} />
      )}
    </div>
  );
}

function ExpensesSection({ businessId, month, expenses, canEdit, total, onAdd, onChanged }) {
  const toast = useToast();
  const [confirmDel, setConfirmDel] = useState(null); // baris yang mau dihapus
  const [delBusy, setDelBusy] = useState(false);
  const [copyBusy, setCopyBusy] = useState(false);

  const remove = async () => {
    setDelBusy(true);
    try {
      await deleteExpense(confirmDel.id);
      toast.success('Biaya dihapus.');
      setConfirmDel(null);
      onChanged();
    } catch (e) {
      toast.error(friendlyError(e, 'Biaya belum bisa dihapus. Coba lagi.'));
    } finally { setDelBusy(false); }
  };

  const copyLastMonth = async () => {
    setCopyBusy(true);
    try {
      const fromMonth = `${prevMonthKey(month)}-01`;
      const toMonth = `${month}-01`;
      const created = await copyRecurringExpenses(businessId, { fromMonth, toMonth });
      if (created.length === 0) {
        toast.success('Tidak ada biaya "tiap bulan" baru untuk disalin dari bulan lalu.');
      } else {
        toast.success(`${created.length} biaya tiap bulan disalin dari bulan lalu.`);
        onChanged();
      }
    } catch (e) {
      toast.error(friendlyError(e, 'Gagal menyalin biaya bulan lalu. Coba lagi.'));
    } finally { setCopyBusy(false); }
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">Biaya Operasional</h2>
          <p className="text-xs text-muted">Total bulan ini: <span className="font-semibold tabular-nums text-ink">{formatRupiah(total)}</span></p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <button type="button" onClick={copyLastMonth} disabled={copyBusy}
              className="ub-btn-secondary min-h-[44px]">
              <Copy size={16} aria-hidden="true" /> {copyBusy ? 'Menyalin…' : 'Salin bulan lalu'}
            </button>
            <button type="button" onClick={onAdd} className="ub-btn-primary min-h-[44px]" aria-haspopup="dialog">
              <Plus size={16} aria-hidden="true" /> Tambah
            </button>
          </div>
        )}
      </div>

      {expenses.length === 0 ? (
        <div className="ub-card p-8 text-center text-sm text-muted">
          {canEdit
            ? 'Belum ada biaya operasional di bulan ini. Catat sewa, gas, listrik, atau upah agar untung bersih lebih akurat.'
            : 'Tidak ada biaya operasional tercatat di periode ini.'}
        </div>
      ) : (
        <div className="ub-card divide-y divide-line">
          {expenses.map((ex) => (
            <div key={ex.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {expenseCategoryLabel(ex.category)}
                  {ex.is_recurring && (
                    <span className="ml-2 rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-muted">tiap bulan</span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  {formatShortDate(ex.expense_date)}{ex.notes && <> · “{ex.notes}”</>}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-semibold tabular-nums text-ink">−{formatRupiah(ex.amount)}</span>
                {canEdit && (
                  <button type="button" onClick={() => setConfirmDel(ex)} aria-label={`Hapus biaya ${expenseCategoryLabel(ex.category)}`}
                    className="-mr-1 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-loss-strong">
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDel && (
        <ConfirmDialog title="Hapus biaya ini?" confirmLabel="Hapus" busy={delBusy}
          onConfirm={remove} onCancel={() => setConfirmDel(null)}>
          {expenseCategoryLabel(confirmDel.category)} sebesar{' '}
          <span className="font-semibold tabular-nums">{formatRupiah(confirmDel.amount)}</span> akan dihapus.
          Untung bersih akan dihitung ulang.
        </ConfirmDialog>
      )}
    </div>
  );
}

function ExpenseForm({ businessId, month, onClose, onSaved }) {
  const toast = useToast();
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].value);
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Tanggal dibatasi ke dalam bulan terpilih dan tidak boleh di masa depan:
  // min = awal bulan, max = yang lebih awal antara hari ini dan akhir bulan.
  const monthStart = `${month}-01`;
  const [yy, mm] = month.split('-').map(Number);
  const monthEnd = toLocalISODate(new Date(yy, mm, 0));
  const maxDate = today() < monthEnd ? today() : monthEnd;
  // Default: hari ini bila bulan berjalan, selain itu awal bulan terpilih.
  const [date, setDate] = useState(() => (month === today().slice(0, 7) ? today() : monthStart));

  const save = async () => {
    const v = validateRupiah(amount, { field: 'Jumlah', allowZero: false });
    const message = !v.valid ? 'Isi jumlah biaya, minimal Rp 1.' : '';
    setError(message);
    if (message) { document.getElementById('expense-amount')?.focus(); return; }
    setBusy(true);
    try {
      await addExpense(businessId, {
        amount: Math.round(Number(amount)), category, date, isRecurring, notes,
      });
      toast.success('Biaya operasional tercatat.');
      onSaved();
    } catch (e) {
      toast.error(friendlyError(e, 'Biaya belum tercatat. Coba lagi.'));
    } finally { setBusy(false); }
  };

  const dirty = (Number(amount) || 0) > 0 || notes.trim() !== '' || isRecurring;
  const { requestClose, onBackdrop, confirm } = useGuardedClose(dirty && !busy, onClose, 'biaya ini');
  const dialogRef = useDialog(requestClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onMouseDown={onBackdrop}>
      {confirm}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="expense-title" aria-describedby="expense-desc"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="expense-title" className="text-lg font-bold">Catat Biaya Operasional</h2>
          <button type="button" onClick={requestClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p id="expense-desc" className="mt-1 text-sm text-muted">Biaya ini mengurangi untung bersih {monthLabel(month)}.</p>
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="expense-category" className="ub-label">Kategori</label>
            <select id="expense-category" className="ub-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="expense-amount" className="ub-label">Jumlah (Rp)</label>
            <RupiahInput id="expense-amount" value={amount} placeholder="mis. 1.500.000"
              onChange={(val) => { setAmount(val); setError(''); }}
              {...errorProps('expense-amount', error)} />
            <FieldError id="expense-amount-error" message={error} />
          </div>
          <div>
            <label htmlFor="expense-date" className="ub-label">Tanggal</label>
            <DatePicker id="expense-date" label="Tanggal biaya" value={date} onChange={setDate}
              min={monthStart} max={maxDate} inline />
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5">
            <input type="checkbox" className="h-5 w-5 rounded border-line text-brand focus:ring-brand"
              checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} />
            <span className="text-sm">
              <span className="font-semibold">Biaya tiap bulan</span>
              <span className="block text-xs text-muted">Mudah disalin ke bulan berikutnya dengan tombol “Salin bulan lalu”.</span>
            </span>
          </label>
          <div>
            <label htmlFor="expense-notes" className="ub-label">Catatan (opsional)</label>
            <input id="expense-notes" className="ub-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. sewa kios bulan ini" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={requestClose} className="ub-btn-ghost min-h-[44px]">Batal</button>
          <button type="button" onClick={save} disabled={busy} className="ub-btn-primary min-h-[44px]">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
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
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:p-6">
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
