import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { friendlyAuthError } from '../services/authService.js';
import { validateEmail, validatePassword } from '../utils/validators.js';
import { AuthShell } from './LoginPage.jsx';

export default function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) return setError(emailCheck.message);
    const pwCheck = validatePassword(password);
    if (!pwCheck.valid) return setError(pwCheck.message);
    if (password !== confirm) return setError('Konfirmasi kata sandi tidak cocok.');

    setBusy(true);
    try {
      await register(email, password);
      // Coba langsung login (bila email confirmation dimatikan di Supabase).
      try {
        await login(email, password);
        navigate('/onboarding');
      } catch {
        setError('Akun dibuat. Silakan masuk. (Jika diminta, konfirmasi email dulu.)');
        navigate('/masuk');
      }
    } catch (e2) {
      setError(friendlyAuthError(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Daftar" subtitle="Buat akun gratis, langsung bisa pakai.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="ub-label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="ub-input" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
        </div>
        <div>
          <label className="ub-label" htmlFor="password">Kata sandi</label>
          <input id="password" type="password" required className="ub-input" value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter" />
        </div>
        <div>
          <label className="ub-label" htmlFor="confirm">Ulangi kata sandi</label>
          <input id="confirm" type="password" required className="ub-input" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} placeholder="••••••" />
        </div>
        {error && <p role="alert" className="rounded-lg bg-loss/10 px-3 py-2 text-sm font-medium text-loss">{error}</p>}
        <button type="submit" disabled={busy} className="ub-btn-primary min-h-[48px] w-full">
          <UserPlus size={18} aria-hidden="true" /> {busy ? 'Memproses…' : 'Daftar'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Sudah punya akun? <Link to="/masuk" className="inline-flex min-h-[44px] items-center px-1 font-semibold text-brand underline-offset-2 hover:underline">Masuk</Link>
      </p>
    </AuthShell>
  );
}
