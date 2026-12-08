import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Wallet, Target, UserCircle, Store as ChannelIcon, ChevronRight, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { updateBusiness } from '../services/businessService.js';
import { validatePercentInput, validateWalletAllocation } from '../utils/validators.js';

// DB menyimpan rasio (0.1), form memakai persen (10).
const toPct = (ratio) => Math.round(Number(ratio || 0) * 1000) / 10;
const toRatio = (pct) => Math.round(Number(pct) * 100) / 10000;

function Section({ icon: Icon, title, desc, children }) {
  return (
    <section className="ub-card p-5">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={20} /></span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {desc && <p className="text-sm text-muted">{desc}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { business, user, refreshBusiness, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [reserve, setReserve] = useState(10);
  const [salary, setSalary] = useState(50);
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
    } catch (e) { toast.error(e.message); } finally { setBusy(''); }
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
        <label className="ub-label">Nama usaha</label>
        <div className="flex gap-2">
          <input className="ub-input" value={name} onChange={(e) => setName(e.target.value)} />
          <button onClick={saveProfile} disabled={busy === 'profile'} className="ub-btn-primary shrink-0">Simpan</button>
        </div>
      </Section>

      <Section icon={Wallet} title="Alokasi Dompet Usaha" desc="Pembagian untung bersih tiap bulan.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div><label className="ub-label">Dana Cadangan (%)</label>
            <input type="number" min="0" max="100" className="ub-input" value={reserve} onChange={(e) => setReserve(e.target.value)} /></div>
          <div><label className="ub-label">Gaji Pemilik (%)</label>
            <input type="number" min="0" max="100" className="ub-input" value={salary} onChange={(e) => setSalary(e.target.value)} /></div>
          <div><label className="ub-label">Sisa untuk Usaha</label>
            <div className="ub-input bg-canvas text-muted">{remaining}%</div></div>
        </div>
        <div className="mt-4 flex justify-end">
          <button onClick={saveWallet} disabled={busy === 'wallet'} className="ub-btn-primary">Simpan Alokasi</button>
        </div>
      </Section>

      <Section icon={Target} title="Target Margin Untung" desc="Dipakai untuk menghitung harga jual minimum per kanal.">
        <label className="ub-label">Target margin (%)</label>
        <div className="flex gap-2">
          <input type="number" min="0" max="99" className="ub-input" value={margin} onChange={(e) => setMargin(e.target.value)} />
          <button onClick={saveMargin} disabled={busy === 'margin'} className="ub-btn-primary shrink-0">Simpan</button>
        </div>
      </Section>

      <Link to="/kanal" className="ub-card flex items-center justify-between p-5 transition hover:shadow-md">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-secondary/10 p-2.5 text-secondary"><ChannelIcon size={20} /></span>
          <div>
            <h2 className="font-semibold">Kanal, Komisi & Biaya Kemasan</h2>
            <p className="text-sm text-muted">Atur komisi, kemasan, promo, dan harga per kanal.</p>
          </div>
        </div>
        <ChevronRight className="text-muted" />
      </Link>

      <Section icon={UserCircle} title="Akun">
        <p className="text-sm"><span className="text-muted">Email:</span> <b>{user?.email}</b></p>
        <button onClick={onLogout} className="ub-btn-ghost mt-4 text-loss">
          <LogOut size={18} /> Keluar
        </button>
      </Section>
    </div>
  );
}
