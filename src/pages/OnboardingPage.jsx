import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { createBusiness, DEFAULT_CHANNELS } from '../services/businessService.js';
import { validateWalletAllocation } from '../utils/validators.js';
import { useToast } from '../components/common/Toast.jsx';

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
      navigate('/dashboard');
    } catch (e) {
      setError(e.message || 'Gagal menyimpan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <span className="text-xl font-extrabold text-primary">Untung Beneran</span>
          <div className="mx-auto mt-4 flex max-w-xs items-center justify-between">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-1 items-center">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                  step >= n ? 'bg-primary text-white' : 'bg-slate-200 text-muted'
                }`}>
                  {step > n ? <Check size={16} /> : n}
                </span>
                {n < 3 && <span className={`h-0.5 flex-1 ${step > n ? 'bg-primary' : 'bg-slate-200'}`} />}
              </div>
            ))}
          </div>
        </div>

        <div className="ub-card p-6 sm:p-8">
          {step === 1 && (
            <>
              <h1 className="text-xl font-bold">Nama usahamu?</h1>
              <p className="mt-1 text-sm text-muted">Contoh: Warung Sambal Bu Rina.</p>
              <input autoFocus className="ub-input mt-5" value={businessName}
                onChange={(e) => setBusinessName(e.target.value)} placeholder="Nama usaha" />
              <div className="mt-6 flex justify-end">
                <button disabled={!businessName.trim()} onClick={() => setStep(2)} className="ub-btn-primary">
                  Lanjut <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-xl font-bold">Jualan lewat mana saja?</h1>
              <p className="mt-1 text-sm text-muted">Pilih kanal yang kamu pakai. Bisa diubah nanti.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {CHANNEL_OPTIONS.map((name) => {
                  const active = channels.includes(name);
                  return (
                    <button key={name} type="button" onClick={() => toggleChannel(name)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors ${
                        active ? 'border-secondary bg-secondary/10 text-secondary' : 'border-slate-200 text-ink hover:bg-slate-50'
                      }`}>
                      <Store size={16} /> {name}
                      {active && <Check size={16} className="ml-auto" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex justify-between">
                <button onClick={() => setStep(1)} className="ub-btn-ghost"><ArrowLeft size={18} /> Kembali</button>
                <button disabled={channels.length === 0} onClick={() => setStep(3)} className="ub-btn-primary">
                  Lanjut <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="text-xl font-bold">Atur pembagian untung</h1>
              <p className="mt-1 text-sm text-muted">Dari untung bersih, berapa yang disisihkan?</p>
              <div className="mt-5 space-y-5">
                <Slider label="Dana Cadangan" value={reservePct} onChange={setReservePct} color="accent-warning" />
                <Slider label="Gaji Pemilik" value={salaryPct} onChange={setSalaryPct} color="accent-secondary" />
                <div className="rounded-xl bg-canvas p-3 text-sm">
                  <span className="text-muted">Sisa untuk Usaha: </span>
                  <span className={`font-bold ${remaining < 0 ? 'text-loss' : 'text-profit'}`}>{remaining}%</span>
                </div>
              </div>
              {error && <p className="mt-4 rounded-lg bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>}
              <div className="mt-6 flex justify-between">
                <button onClick={() => setStep(2)} className="ub-btn-ghost"><ArrowLeft size={18} /> Kembali</button>
                <button disabled={busy || remaining < 0} onClick={finish} className="ub-btn-primary">
                  {busy ? 'Menyimpan…' : 'Selesai'} <Check size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Slider({ label, value, onChange, color }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-bold text-ink">{value}%</span>
      </div>
      <input type="range" min="0" max="100" step="5" value={value}
        onChange={(e) => onChange(Number(e.target.value))} className={`w-full ${color}`} />
    </div>
  );
}
