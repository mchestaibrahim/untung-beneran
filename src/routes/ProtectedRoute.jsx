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
export default function ProtectedRoute({ children, requireBusiness = true, requireSurvey = true }) {
  const { session, business, surveyDone, loading } = useAuth();
  const location = useLocation();

  // F-demo: membuka rute app dengan ?demo=1 tanpa sesi (mis. detector / juri yang memuat
  // /dashboard?demo=1 langsung) teruskan ke /masuk?demo=1&next=<rute>, supaya login demo
  // berjalan otomatis lalu mendarat di rute yang diminta — bukan buntu di layar login.
  const wantsDemo = new URLSearchParams(location.search).get('demo') === '1';

  if (loading) {
    // Halaman bersidebar: tampilkan kerangka aplikasi, bukan spinner di layar kosong.
    if (requireBusiness) return <AppShellSkeleton pathname={location.pathname} />;
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!session) {
    if (wantsDemo) {
      const next = encodeURIComponent(location.pathname);
      return <Navigate to={`/masuk?demo=1&next=${next}`} replace />;
    }
    return <Navigate to="/masuk" state={{ from: location }} replace />;
  }

  if (requireBusiness && !business) {
    return <Navigate to="/onboarding" replace />;
  }

  // Smart Onboarding: usaha sudah ada tapi survey belum diisi -> arahkan ke
  // survey sekali. surveyDone === false berarti sudah dicek & memang belum
  // (null = masih memuat, jangan redirect dulu). Rute /survey sendiri memakai
  // requireSurvey=false supaya tidak memantul ke dirinya sendiri.
  if (requireBusiness && requireSurvey && business && surveyDone === false) {
    return <Navigate to="/survey" replace />;
  }

  return children;
}
