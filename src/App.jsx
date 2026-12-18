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
const SurveyPage = lazy(() => import('./pages/SurveyPage.jsx'));
const SurveyResultPage = lazy(() => import('./pages/SurveyResultPage.jsx'));
const ProductSetupPage = lazy(() => import('./pages/ProductSetupPage.jsx'));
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
    return <AppShellSkeleton pathname={pathname} />;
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

        {/* Smart Onboarding: butuh usaha, TAPI tidak butuh survey selesai
            (justru halaman untuk menyelesaikannya) -- requireSurvey=false
            supaya tidak memantul ke dirinya sendiri. */}
        <Route
          path="/survey"
          element={
            <ProtectedRoute requireSurvey={false}>
              <SurveyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/survey/hasil"
          element={
            <ProtectedRoute requireSurvey={false}>
              <SurveyResultPage />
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
          {/* Smart Product Setup: butuh usaha (requireSurvey default true tidak
              masalah — dibuka setelah survey selesai). */}
          <Route path="/produk/setup" element={<ProductSetupPage />} />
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
