import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Wallet, Target, UserCircle, Store as ChannelIcon, ChevronRight, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { updateBusiness } from '../services/businessService.js';
import { friendlyError } from '../services/errorMessage.js';
import Reveal from '../components/common/Reveal.jsx';
import { validatePercentInput, validateWalletAllocation, clampShare } from '../utils/validators.js';

// DB menyimpan rasio (0.1), form memakai persen (10).
const toPct = (ratio) => Math.round(Number(ratio || 0) * 1000) / 10;
const toRatio = (pct) => Math.round(Number(pct) * 100) / 10000;

// Satu bagian pengaturan: ikon kecil sebaris dengan judul (tanpa kotak warna).
function Section({ icon: Icon, title, desc, children }) {
  return (
    <Reveal soft as="section" className="ub-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <Icon size={18} className="shrink-0 text-brand" aria-hidden="true" /> {title}
      </h2>
      {desc && <p className="mt-0.5 text-sm text-muted">{desc}</p>}
      <div className="mt-4">{children}</div>
    </Reveal>
  );
}

export default function SettingsPage() {
  const { business, user, refreshBusiness, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [reserve, setReserve] = useState(10);
  const [salary, setSalary] = useState(50);
  const [limitHit, setLimitHit] = useState(false);
  const [margin, setMargin] = useState(20);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    if (!business) return;
    setName(business.business_name);
    setReserve(toPct(business.reserve_percentage));
    setSalary(toPct(business.salary_percentage));
    setMargin(toPct(business.target_margin));
  }, [business]);

  const save = async (key, patch) => {
    setBusy(key);
    try {
      await updateBusiness(business.id, patch);
      await refreshBusiness();
      toast.success('Pengaturan tersimpan.');
    } catch (e) { toast.error(friendlyError(e, 'Pengaturan belum tersimpan. Coba lagi.')); } finally { setBusy(''); }
  };

  const saveProfile = () => {
    if (!name.trim()) return toast.error('Nama usaha wajib diisi.');
    save('profile', { business_name: name.trim() });
  };

  const saveWallet = () => {
    for (const [v, field] of [[reserve, 'Dana cadangan'], [salary, 'Gaji pemilik']]) {
      const r = validatePercentInput(v, { field });
      if (!r.valid) return toast.error(r.message);
    }
    const a = validateWalletAllocation(reserve, salary);
    if (!a.valid) return toast.error(a.message);
    save('wallet', { reserve_percentage: toRatio(reserve), salary_percentage: toRatio(salary) });
  };

  const saveMargin = () => {
    const r = validatePercentInput(margin, { field: 'Target margin' });
    if (!r.valid) return toast.error(r.message);
    if (Number(margin) >= 100) return toast.error('Target margin harus di bawah 100%.');
    save('margin', { target_margin: toRatio(margin) });
  };

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  const remaining = Math.max(0, 100 - Number(reserve || 0) - Number(salary || 0));

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <p className="text-sm text-muted">Semua perubahan langsung tersimpan ke akun kamu.</p>
      </div>

      <Section icon={Store} title="Profil Usaha">
        <label htmlFor="set-name" className="ub-label">Nama usaha</label>
        <div className="flex gap-2">
          <input id="set-name" className="ub-input" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="button" onClick={saveProfile} disabled={busy === 'profile'} className="ub-btn-primary min-h-[44px] shrink-0">
            {busy === 'profile' ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </Section>

      <Section icon={Wallet} title="Alokasi Dompet Usaha" desc="Pembagian untung bersih tiap bulan.">
        <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
          <span className="h-full bg-alloc-reserve transition-[width] duration-300" style={{ width: `${Math.min(100, Math.max(0, Number(reserve) || 0))}%` }} />
          <span className="h-full bg-alloc-salary transition-[width] duration-300" style={{ width: `${Math.min(100 - Math.min(100, Number(reserve) || 0), Math.max(0, Number(salary) || 0))}%` }} />
          <span className="h-full bg-alloc-business transition-[width] duration-300" style={{ width: `${remaining}%` }} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div><label htmlFor="set-reserve" className="ub-label flex items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-alloc-reserve" /> Dana cadangan (%)</label>
            <input id="set-reserve" type="number" inputMode="decimal" min="0" max={100 - (Number(salary) || 0)}
              className="ub-input tabular-nums" value={reserve} aria-describedby="alloc-limit"
              onChange={(e) => setReserve(clampShare(e.target.value, salary, setLimitHit))} /></div>
          <div><label htmlFor="set-salary" className="ub-label flex items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-alloc-salary" /> Jatah gaji (%)</label>
            <input id="set-salary" type="number" inputMode="decimal" min="0" max={100 - (Number(reserve) || 0)}
              className="ub-input tabular-nums" value={salary} aria-describedby="alloc-limit"
              onChange={(e) => setSalary(clampShare(e.target.value, reserve, setLimitHit))} /></div>
          <div><p className="ub-label flex items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-alloc-business" /> Sisa untuk usaha</p>
            <p className="ub-input bg-canvas font-bold tabular-nums text-ink" aria-live="polite">{remaining}%</p></div>
        </div>
        {/* H5: dana cadangan + jatah gaji tidak bisa melewati 100%; sisanya otomatis untuk usaha. */}
        <p id="alloc-limit" className={`mt-2 text-xs ${limitHit ? 'font-semibold text-ink' : 'text-muted'}`} aria-live="polite">
          {limitHit
            ? 'Dana cadangan + jatah gaji maksimal 100%. Angka sudah dibatasi supaya tetap ada pembagian yang masuk akal.'
            : 'Dana cadangan + jatah gaji maksimal 100%. Sisanya otomatis jadi sisa untuk usaha (belanja bahan, modal).'}
        </p>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={saveWallet} disabled={busy === 'wallet'} className="ub-btn-primary min-h-[44px]">
            {busy === 'wallet' ? 'Menyimpan…' : 'Simpan Alokasi'}
          </button>
        </div>
      </Section>

      <Section icon={Target} title="Target Margin Untung" desc="Dipakai untuk menghitung harga jual minimum per kanal.">
        <label htmlFor="set-margin" className="ub-label">Target margin (%)</label>
        <div className="flex gap-2">
          <input id="set-margin" type="number" inputMode="decimal" min="0" max="99" className="ub-input tabular-nums" value={margin} onChange={(e) => setMargin(e.target.value)} />
          <button type="button" onClick={saveMargin} disabled={busy === 'margin'} className="ub-btn-primary min-h-[44px] shrink-0">
            {busy === 'margin' ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </Section>

      <Reveal soft>
        <Link to="/kanal" className="ub-card group flex items-center justify-between gap-3 p-5 transition-shadow hover:shadow-card-lg sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <ChannelIcon size={18} className="shrink-0 text-brand" aria-hidden="true" /> Kanal, Komisi & Biaya Kemasan
            </h2>
            <p className="mt-0.5 text-sm text-muted">Atur komisi, kemasan, promo, dan harga per kanal.</p>
          </div>
          <ChevronRight className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </Reveal>

      <Section icon={UserCircle} title="Akun">
        <p className="text-sm"><span className="text-muted">Email:</span> <b className="break-all">{user?.email}</b></p>
        <button type="button" onClick={onLogout} className="ub-btn-ghost mt-4 min-h-[44px] text-loss hover:bg-loss/10">
          <LogOut size={18} aria-hidden="true" /> Keluar
        </button>
      </Section>
    </div>
  );
}
