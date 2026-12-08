import { Suspense, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import Spinner from '../common/Spinner.jsx';
import {
  LayoutDashboard, Package, Store, Receipt, Wallet, Settings, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/produk', label: 'Produk & HPP', icon: Package },
  { to: '/kanal', label: 'Kanal Penjualan', icon: Store },
  { to: '/penjualan', label: 'Catat Penjualan', icon: Receipt },
  { to: '/dompet', label: 'Dompet Usaha', icon: Wallet },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function AppLayout() {
  const { business, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <span className="text-lg font-extrabold text-white">Untung Beneran</span>
        <p className="mt-0.5 truncate text-xs text-white/60">{business?.business_name}</p>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={handleLogout}
        className="m-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white"
      >
        <LogOut size={18} />
        Keluar
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-primary lg:block">{SidebarContent}</aside>

      {/* Sidebar mobile (drawer) */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-primary">{SidebarContent}</aside>
        </div>
      )}

      {/* Konten */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-1.5 hover:bg-slate-100">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span className="font-bold text-primary">Untung Beneran</span>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Suspense fallback={<div className="py-16"><Spinner /></div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
