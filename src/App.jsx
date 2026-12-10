import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import Spinner from './components/common/Spinner.jsx';
import { AppShellSkeleton } from './components/common/Skeleton.jsx';

// Landing dimuat langsung (halaman pertama juri). Halaman lain dipecah per
// rute supaya unduhan awal kecil; Recharts ikut terpisah bersama Dashboard.
import LandingPage from './pages/LandingPage.jsx';
const AppLayout = lazy(() => import('./components/layout/AppLayout.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const ProductsPage = lazy(() => import('./pages/ProductsPage.jsx'));
const ChannelsPage = lazy(() => import('./pages/ChannelsPage.jsx'));
const SalesPage = lazy(() => import('./pages/SalesPage.jsx'));
const WalletPage = lazy(() => import('./pages/WalletPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const HelpPage = lazy(() => import('./pages/HelpPage.jsx'));

const APP_PATHS = ['/dashboard', '/produk', '/kanal', '/penjualan', '/dompet', '/pengaturan', '/bantuan'];

// Saat potongan kode halaman masih diunduh: rute aplikasi memakai kerangka aplikasi
// (sama dengan yang tampil saat sesi dicek), rute publik memakai penanda bermerek.
function PageFallback() {
  const { pathname } = useLocation();
  if (APP_PATHS.some((p) => pathname.startsWith(p))) {
    return <AppShellSkeleton dashboard={pathname.startsWith('/dashboard')} />;
  }
  return (
    <div className="flex h-screen items-center justify-center">
      <Spinner />
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Publik */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/masuk" element={<LoginPage />} />
        <Route path="/daftar" element={<RegisterPage />} />

        {/* Login tapi belum perlu usaha */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute requireBusiness={false}>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* Butuh login + usaha, pakai layout bersidebar */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/produk" element={<ProductsPage />} />
          <Route path="/kanal" element={<ChannelsPage />} />
          <Route path="/penjualan" element={<SalesPage />} />
          <Route path="/dompet" element={<WalletPage />} />
          <Route path="/pengaturan" element={<SettingsPage />} />
          <Route path="/bantuan" element={<HelpPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
