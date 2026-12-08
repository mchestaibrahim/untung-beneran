import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, PlayCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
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

  async function doLogin(em, pw) {
    setBusy(true);
    setError('');
    try {
      await login(em, pw);
      const biz = await getBusiness();
      navigate(biz ? '/dashboard' : '/onboarding');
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

  const onDemo = () => {
    toast.success('Masuk sebagai akun demo…');
    doLogin(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
  };

  // Dari tombol "Coba Demo" di landing (/masuk?demo=1): langsung login demo.
  // Ref mencegah login dobel saat React StrictMode menjalankan efek dua kali.
  const [params] = useSearchParams();
  const demoStarted = useRef(false);
  useEffect(() => {
    if (params.get('demo') === '1' && !demoStarted.current) {
      demoStarted.current = true;
      onDemo();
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
        {error && <p className="rounded-lg bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>}
        <button type="submit" disabled={busy} className="ub-btn-primary w-full">
          <LogIn size={18} /> {busy ? 'Memproses…' : 'Masuk'}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-slate-200" /> atau <span className="h-px flex-1 bg-slate-200" />
      </div>

      <button onClick={onDemo} disabled={busy} className="ub-btn-secondary w-full">
        <PlayCircle size={18} /> Coba Demo (tanpa daftar)
      </button>

      <p className="mt-6 text-center text-sm text-muted">
        Belum punya akun? <Link to="/daftar" className="font-semibold text-secondary">Daftar</Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 block text-center text-xl font-extrabold text-primary">
          Untung Beneran
        </Link>
        <div className="ub-card p-6 sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
