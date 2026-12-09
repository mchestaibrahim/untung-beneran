import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { AppShellSkeleton } from '../components/common/Skeleton.jsx';

/**
 * Lindungi rute. Proteksi frontend ini LAPISAN TAMBAHAN; keamanan sebenarnya
 * ada di RLS Supabase (tidak bergantung pada proteksi frontend saja).
 * - Belum login  -> ke /masuk
 * - Login tapi belum onboarding -> ke /onboarding
 */
export default function ProtectedRoute({ children, requireBusiness = true }) {
  const { session, business, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    // Halaman bersidebar: tampilkan kerangka aplikasi, bukan spinner di layar kosong.
    if (requireBusiness) return <AppShellSkeleton dashboard={location.pathname.startsWith('/dashboard')} />;
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/masuk" state={{ from: location }} replace />;
  }

  if (requireBusiness && !business) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
