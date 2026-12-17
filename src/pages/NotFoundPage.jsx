import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import BrandLogo from '../components/common/BrandLogo.jsx';

// H9: alamat yang tidak ada dijelaskan, bukan diam-diam dilempar ke Landing.
export default function NotFoundPage() {
  const { user } = useAuth();
  useEffect(() => { document.title = 'Halaman tidak ditemukan · Untung Beneran'; }, []);
  return (
    <div className="flex min-h-screen flex-col text-ink">
      {/* L15: header sederhana, supaya halaman ini tetap terasa bagian dari aplikasi. */}
      <header className="ios-glass sticky top-0 z-20 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link to={user ? '/dashboard' : '/'} className="inline-flex min-h-[44px] items-center">
            <BrandLogo size={26} withText />
          </Link>
          {user && (
            <Link to="/bantuan" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-ink underline-offset-2 hover:underline">Bantuan</Link>
          )}
        </div>
      </header>
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="ub-card max-w-md p-6 text-center sm:p-8">
        <p className="text-sm font-semibold text-muted">404</p>
        <h1 className="mt-1 text-2xl font-bold">Halaman ini tidak ada</h1>
        <p className="mt-2 text-sm text-muted">
          Alamatnya mungkin salah ketik, atau halamannya sudah dipindah.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {user ? (
            <>
              <Link to="/dashboard" className="ub-btn-primary min-h-[44px]">Ke Ringkasan</Link>
              <Link to="/bantuan" className="ub-btn-secondary min-h-[44px]">Bantuan</Link>
            </>
          ) : (
            <>
              <Link to="/" className="ub-btn-primary min-h-[44px]">Ke beranda</Link>
              <Link to="/masuk" className="ub-btn-secondary min-h-[44px]">Masuk</Link>
            </>
          )}
        </div>
      </div>
    </main>
    </div>
  );
}
