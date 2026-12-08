import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import OnboardingPage from './pages/OnboardingPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import ChannelsPage from './pages/ChannelsPage.jsx';
import SalesPage from './pages/SalesPage.jsx';
import WalletPage from './pages/WalletPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

export default function App() {
  return (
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
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
