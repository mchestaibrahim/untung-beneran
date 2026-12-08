import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, ShieldCheck, User, Store, HandCoins, X, Info } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import StatCard from '../components/common/StatCard.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { formatRupiah, formatPercent } from '../utils/currency.js';
import { validateRupiah } from '../utils/validators.js';
import { toLocalISODate } from '../utils/date.js';
import { currentPeriod, getWalletSummary, listWithdrawals, withdrawSalary } from '../services/walletService.js';

const today = () => toLocalISODate();

/** "2026-12" -> periode bulan tsb. */
function periodFromMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return currentPeriod(new Date(y, m - 1, 1));
}

export default function WalletPage() {
  const { business } = useAuth();
  const toast = useToast();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    const period = periodFromMonth(month);
    setLoading(true);
    try {
      const [s, w] = await Promise.all([getWalletSummary(business.id, period), listWithdrawals(business.id, period)]);
      setSummary(s); setWithdrawals(w);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  useEffect(() => { if (business) load(); /* eslint-disable-next-line */ }, [business, month]);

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
        <input type="month" className="ub-input w-auto py-2" value={month} max={today().slice(0, 7)}
          onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>

      {loading ? <div className="py-16"><Spinner /></div> : (
        <>
          {n('net_profit') <= 0 && (
            <div className="ub-card flex items-start gap-3 border-l-4 border-warning p-4 text-sm">
              <Info size={18} className="mt-0.5 shrink-0 text-warning" />
              <p>Belum ada untung bersih di periode ini, jadi gaji aman <b>Rp0</b>. Gaji tidak pernah dihitung dari omzet kotor.</p>
            </div>
          )}

          {/* Gaji aman: kartu utama */}
          <div className="ub-card bg-primary p-5 text-white sm:p-6">
            <p className="text-sm text-white/70">Gaji aman yang bisa diambil</p>
            <p className="mt-1 text-3xl font-bold sm:text-4xl">{formatRupiah(n('safe_salary'))}</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-secondary transition-all" style={{ width: `${salaryUsedPct * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-white/70">
              Sudah diambil {formatRupiah(n('total_withdrawals'))} dari jatah {formatRupiah(n('salary_allocation'))}
            </p>
            <button onClick={() => setShowForm(true)} disabled={!isCurrentMonth || n('safe_salary') <= 0}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-primary disabled:opacity-50">
              <HandCoins size={18} /> Ambil Gaji
            </button>
            {!isCurrentMonth && <p className="mt-2 text-xs text-white/70">Penarikan hanya untuk bulan berjalan.</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Untung Bersih" value={formatRupiah(n('net_profit'))} icon={Wallet} tone="profit" />
            <StatCard label="Dana Cadangan" value={formatRupiah(n('reserve_fund'))} icon={ShieldCheck} tone="warning"
              hint={`${formatPercent(Number(business.reserve_percentage))} dari untung`} />
            <StatCard label="Jatah Gaji Pemilik" value={formatRupiah(n('salary_allocation'))} icon={User} tone="secondary"
              hint={`${formatPercent(Number(business.salary_percentage))} dari untung`} />
            <StatCard label="Sisa untuk Usaha" value={formatRupiah(n('remaining_funds'))} icon={Store} tone="primary"
              hint={`${formatPercent(remainingPct)} dari untung`} />
          </div>

          <p className="text-xs text-muted">
            Persentase bisa diubah di <Link to="/pengaturan" className="font-medium text-secondary">Pengaturan</Link>.
          </p>

          {/* Riwayat */}
          <div>
            <h2 className="mb-2 font-semibold">Riwayat Penarikan Gaji</h2>
            {withdrawals.length === 0 ? (
              <div className="ub-card p-8 text-center text-sm text-muted">Belum ada penarikan di periode ini.</div>
            ) : (
              <div className="ub-card divide-y divide-slate-100">
                {withdrawals.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{w.withdrawal_date}</p>
                      {w.notes && <p className="truncate text-xs text-muted">“{w.notes}”</p>}
                    </div>
                    <span className="font-semibold text-loss">-{formatRupiah(w.amount)}</span>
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
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const v = validateRupiah(amount, { field: 'Jumlah', allowZero: false });
    if (!v.valid) return toast.error(v.message);
    const value = Math.round(Number(amount));
    if (value > max) return toast.error(`Melebihi gaji aman (${formatRupiah(max)}).`);
    setBusy(true);
    try {
      // Server tetap memvalidasi ulang batas gaji aman secara atomik.
      await withdrawSalary(businessId, value, { date: today(), notes });
      toast.success('Penarikan gaji tercatat.');
      onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Ambil Gaji</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100"><X size={20} /></button>
        </div>
        <p className="mt-1 text-sm text-muted">Maksimal {formatRupiah(max)} bulan ini.</p>
        <div className="mt-4 space-y-3">
          <div><label className="ub-label">Jumlah (Rp)</label>
            <input type="number" min="1" max={max} className="ub-input" value={amount}
              onChange={(e) => setAmount(e.target.value)} placeholder="mis. 500000" />
            <button type="button" onClick={() => setAmount(String(max))} className="mt-1 text-xs font-medium text-secondary">
              Ambil semua
            </button></div>
          <div><label className="ub-label">Catatan (opsional)</label>
            <input className="ub-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. gaji minggu 1" /></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="ub-btn-ghost">Batal</button>
          <button onClick={save} disabled={busy} className="ub-btn-primary">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </div>
  );
}
