import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { createBusiness, DEFAULT_CHANNELS } from '../services/businessService.js';
import { friendlyError } from '../services/errorMessage.js';
import { validateWalletAllocation } from '../utils/validators.js';
import { useToast } from '../components/common/Toast.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';

const CHANNEL_OPTIONS = DEFAULT_CHANNELS.map((c) => c.name);

export default function OnboardingPage() {
  const { refreshBusiness } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [businessName, setBusinessName] = useState('');
  const [channels, setChannels] = useState(['Toko Offline', 'GoFood']);
  const [reservePct, setReservePct] = useState(10);
  const [salaryPct, setSalaryPct] = useState(50);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remaining = 100 - reservePct - salaryPct;

  const toggleChannel = (name) =>
    setChannels((c) => (c.includes(name) ? c.filter((x) => x !== name) : [...c, name]));

  const finish = async () => {
    const alloc = validateWalletAllocation(reservePct, salaryPct);
    if (!alloc.valid) return setError(alloc.message);
    setBusy(true);
    setError('');
    try {
      await createBusiness({
        businessName: businessName.trim(),
        reservePct: reservePct / 100,
        salaryPct: salaryPct / 100,
        channels,
      });
      await refreshBusiness();
      toast.success('Usaha berhasil dibuat!');
      // Alur Smart Onboarding: setelah usaha dibuat, lanjut ke survey kebutuhan
      // (bukan langsung dashboard). ProtectedRoute juga menjaga ini, tapi navigasi
      // langsung tidak bergantung pada status survey yang mungkin belum termuat.
      navigate('/survey', { replace: true });
    } catch (e) {
      setError(friendlyError(e, 'Gagal menyimpan. Coba lagi.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6">
          <BrandLogo size={30} withText />
          <div className="mt-5 flex items-center gap-3">
            <ol className="flex flex-1 gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <li key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${step >= n ? 'bg-accent' : 'bg-line'}`} />
              ))}
            </ol>
            <p className="shrink-0 text-sm font-semibold text-muted" aria-live="polite">Langkah {step} dari 3</p>
          </div>
        </div>

        <div className="ub-card p-6 sm:p-8">
          {step === 1 && (
            <form key="s1" className="ub-rise" onSubmit={(e) => { e.preventDefault(); if (businessName.trim()) setStep(2); }}>
              <h1 className="text-2xl font-extrabold tracking-[-0.02em]">
                <label htmlFor="business-name">Nama usahamu?</label>
              </h1>
              <p className="mt-1 text-sm text-muted">Contoh: Warung Sambal Bu Rina.</p>
              <input id="business-name" autoFocus className="ub-input mt-5" value={businessName}
                onChange={(e) => setBusinessName(e.target.value)} placeholder="Nama usaha" />
              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={!businessName.trim()} className="ub-btn-primary min-h-[44px]">
                  Lanjut <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div key="s2" className="ub-rise">
              <h1 className="text-2xl font-extrabold tracking-[-0.02em]">Jualan lewat mana saja?</h1>
              <p className="mt-1 text-sm text-muted">Pilih kanal yang kamu pakai. Bisa diubah nanti.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5" role="group" aria-label="Kanal penjualan">
                {CHANNEL_OPTIONS.map((name) => {
                  const active = channels.includes(name);
                  return (
                    <button key={name} type="button" onClick={() => toggleChannel(name)} aria-pressed={active}
                      className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-left text-sm font-semibold transition-all active:scale-[0.98] ${
                        active ? 'border-accent bg-accent text-white shadow-pop' : 'border-line bg-surface text-ink hover:bg-panel'
                      }`}>
                      <Store size={16} className="shrink-0" aria-hidden="true" /> {name}
                      {active && <Check size={16} className="ml-auto shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex justify-between">
                <button type="button" onClick={() => setStep(1)} className="ub-btn-ghost min-h-[44px]"><ArrowLeft size={18} aria-hidden="true" /> Kembali</button>
                <button type="button" disabled={channels.length === 0} onClick={() => setStep(3)} className="ub-btn-primary min-h-[44px]">
                  Lanjut <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div key="s3" className="ub-rise">
              <h1 className="text-2xl font-extrabold tracking-[-0.02em]">Atur pembagian untung</h1>
              <p className="mt-1 text-sm text-muted">Dari setiap untung bersih, berapa yang disisihkan?</p>

              {/* Pratinjau pembagian: ikut berubah saat slider digeser. */}
              <div className="mt-5" aria-hidden="true">
                <div className="flex h-3 overflow-hidden rounded-full bg-canvas">
                  <span className="h-full bg-alloc-reserve transition-[width] duration-300" style={{ width: `${reservePct}%` }} />
                  <span className="h-full bg-alloc-salary transition-[width] duration-300" style={{ width: `${Math.min(salaryPct, 100 - reservePct)}%` }} />
                  <span className="h-full bg-alloc-business transition-[width] duration-300" style={{ width: `${Math.max(remaining, 0)}%` }} />
                </div>
              </div>

              <div className="mt-5 space-y-5">
                {/* H5: kedua slider saling membatasi, jadi totalnya tidak bisa lewat 100%. */}
                <Slider id="reserve" label="Dana cadangan" swatch="bg-alloc-reserve" value={reservePct}
                  onChange={(v) => setReservePct(Math.min(v, 100 - salaryPct))} color="accent-alloc-reserve" />
                <Slider id="salary" label="Jatah gaji" swatch="bg-alloc-salary" value={salaryPct}
                  onChange={(v) => setSalaryPct(Math.min(v, 100 - reservePct))} color="accent-alloc-salary" />
                <div className="flex items-center justify-between rounded-xl bg-canvas p-3 text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-alloc-business" /> Sisa untuk usaha
                  </span>
                  <span className={`font-bold tabular-nums ${remaining < 0 ? 'text-loss' : 'text-profit'}`}>
                    {remaining < 0 ? `Kelebihan ${-remaining}%` : `${remaining}%`}
                  </span>
                </div>
              </div>
              {error && <p role="alert" className="mt-4 rounded-lg bg-loss/10 px-3 py-2 text-sm font-medium text-loss">{error}</p>}
              <div className="mt-6 flex justify-between">
                <button type="button" onClick={() => setStep(2)} className="ub-btn-ghost min-h-[44px]"><ArrowLeft size={18} aria-hidden="true" /> Kembali</button>
                <button type="button" disabled={busy || remaining < 0} onClick={finish} className="ub-btn-primary min-h-[44px]">
                  {busy ? 'Menyimpan…' : 'Selesai'} <Check size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Slider({ id, label, swatch, value, onChange, color }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <label htmlFor={id} className="flex items-center gap-2 font-medium">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm ${swatch}`} /> {label}
        </label>
        <span className="font-bold tabular-nums text-ink">{value}%</span>
      </div>
      <input id={id} type="range" min="0" max="100" step="5" value={value} aria-valuetext={`${value} persen`}
        onChange={(e) => onChange(Number(e.target.value))} className={`h-11 w-full cursor-pointer ${color}`} />
    </div>
  );
}
