import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, PlayCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';
import { friendlyAuthError } from '../services/authService.js';
import { DEMO_CREDENTIALS } from '../services/supabaseClient.js';
import { getBusiness } from '../services/businessService.js';
import { useToast } from '../components/common/Toast.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function doLogin(em, pw, next) {
    setBusy(true);
    setError('');
    try {
      await login(em, pw);
      const biz = await getBusiness();
      // F-demo: hormati ?next=<rute> (mis. dari /dashboard?demo=1) bila usaha sudah ada.
      navigate(biz ? (next || '/dashboard') : '/onboarding');
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  const onSubmit = (e) => {
    e.preventDefault();
    doLogin(email, password);
  };

  const onDemo = (next) => {
    toast.success('Masuk sebagai akun demo…');
    const safeNext = typeof next === 'string' && next.startsWith('/') ? next : undefined;
    doLogin(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password, safeNext);
  };

  // Unduh kerangka aplikasi & Ringkasan selagi pengguna mengisi form, supaya setelah
  // login tidak ada jeda memuat kode. Gagal diam-diam: nanti tetap diunduh saat dibutuhkan.
  useEffect(() => {
    import('../components/layout/AppLayout.jsx').catch(() => {});
    import('./DashboardPage.jsx').catch(() => {});
  }, []);

  // Dari tombol "Coba Demo" di landing (/masuk?demo=1): langsung login demo.
  // Ref mencegah login dobel saat React StrictMode menjalankan efek dua kali.
  const [params] = useSearchParams();
  const demoStarted = useRef(false);
  useEffect(() => {
    if (params.get('demo') === '1' && !demoStarted.current) {
      demoStarted.current = true;
      // F-demo: ?next=<rute> (dari ProtectedRoute saat membuka /dashboard?demo=1 tanpa sesi).
      onDemo(params.get('next') || undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthShell title="Masuk" subtitle="Lanjut kelola keuangan usahamu.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="ub-label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="ub-input" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
        </div>
        <div>
          <label className="ub-label" htmlFor="password">Kata sandi</label>
          <input id="password" type="password" required className="ub-input" value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
        </div>
        {error && <p role="alert" className="rounded-lg bg-loss/10 px-3 py-2 text-sm font-medium text-loss">{error}</p>}
        <button type="submit" disabled={busy} className="ub-btn-primary min-h-[48px] w-full">
          <LogIn size={18} aria-hidden="true" /> {busy ? 'Memproses…' : 'Masuk'}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" aria-hidden="true" /> atau <span className="h-px flex-1 bg-line" aria-hidden="true" />
      </div>

      <button type="button" onClick={() => onDemo()} disabled={busy} className="ub-btn-secondary min-h-[48px] w-full">
        <PlayCircle size={18} aria-hidden="true" /> Coba Akun Demo (tanpa daftar)
      </button>

      <p className="mt-6 text-center text-sm text-muted">
        Belum punya akun? <Link to="/daftar" className="inline-flex min-h-[44px] items-center px-1 font-semibold text-brand underline-offset-2 hover:underline">Daftar</Link>
      </p>
    </AuthShell>
  );
}

// Desktop: form di kiri, panel tinta berisi janji produk di kanan. HP: form saja.
export function AuthShell({ title, subtitle, children }) {
  useEffect(() => { document.title = `${title} · Untung Beneran`; }, [title]);
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,34rem)]">
      <main className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="ub-rise w-full max-w-md">
          <Link to="/" className="mb-6 inline-flex min-h-[44px] items-center">
            <BrandLogo size={30} withText />
          </Link>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em]">{title}</h1>
          {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
          <div className="ub-card mt-6 p-6 sm:p-7">{children}</div>
        </div>
      </main>
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-surface p-12 text-white lg:flex">
        {/* Foto sate warung (Unsplash) di belakang scrim gelap: teks tetap ≥ 4.5:1. */}
        <img src="/images/sate-700.webp" srcSet="/images/sate-700.webp 700w, /images/sate-1100.webp 1100w" sizes="34rem"
          alt="" width={1100} height={1400} decoding="async"
          className="ub-kenburns absolute inset-0 h-full w-full object-cover opacity-50" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/80 to-obsidian/45" />
        <p className="relative text-sm font-semibold uppercase tracking-[0.14em] text-accent">Untuk UMKM kuliner</p>
        <div className="relative">
          <p className="text-4xl font-extrabold leading-[1.1] tracking-[-0.03em]">
            Omzet besar belum tentu <span className="text-accent">untung besar.</span>
          </p>
          <ul className="mt-8 space-y-3 text-white/85">
            {['Untung bersih per kanal setelah komisi', 'Modal per porsi dari harga bahan', 'Gaji Aman yang masih boleh diambil'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-accent" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/60">Techcomfest 2027 · Foto: Unsplash</p>
      </aside>
    </div>
  );
}
