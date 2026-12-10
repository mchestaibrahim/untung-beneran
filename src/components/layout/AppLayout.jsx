import { Suspense, useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { DashboardSkeleton, PageSkeleton } from '../common/Skeleton.jsx';
import {
  LayoutDashboard, Package, Store, Receipt, Wallet, Settings, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useDialog, closeOnBackdrop } from '../../hooks/useDialog.js';
import { useOnline } from '../../hooks/useOnline.js';

const NAV = [
  { to: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/produk', label: 'Produk & Modal', icon: Package },
  { to: '/kanal', label: 'Kanal Penjualan', icon: Store },
  { to: '/penjualan', label: 'Penjualan', icon: Receipt },
  { to: '/dompet', label: 'Dompet Usaha', icon: Wallet },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function AppLayout() {
  const { business, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const online = useOnline();

  // Judul tab browser mengikuti halaman yang sedang dibuka.
  useEffect(() => {
    const page = NAV.find((n) => pathname.startsWith(n.to));
    document.title = page ? `${page.label} · Untung Beneran` : 'Untung Beneran';
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Nama usaha cukup tampil di sini (sidebar); header HP hanya menampilkan merek.
  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <span className="text-lg font-extrabold text-white">Untung Beneran</span>
        <p className="mt-0.5 truncate text-xs text-white/70">{business?.business_name}</p>
      </div>
      <nav aria-label="Menu utama" className="flex-1 space-y-1 px-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <button
        type="button"
        onClick={handleLogout}
        className="m-3 flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white"
      >
        <LogOut size={18} aria-hidden="true" />
        Keluar
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten
      </a>

      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-ink lg:block">{sidebarContent}</aside>

      {/* Sidebar HP (drawer) */}
      {open && <MobileDrawer onClose={() => setOpen(false)}>{sidebarContent}</MobileDrawer>}

      {/* Konten */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/90 px-4 py-2 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
            aria-expanded={open}
            aria-controls="drawer-menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-canvas"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          <span className="font-bold text-brand-strong">Untung Beneran</span>
        </header>
        {/* H1: status jaringan terlihat, bukan baru ketahuan saat simpan gagal. */}
        {!online && (
          <p role="status" className="border-b border-warning/40 bg-warning/10 px-4 py-2 text-center text-sm text-ink">
            <b>Kamu sedang offline.</b> Angka di layar belum diperbarui, dan penjualan baru belum bisa disimpan sampai sinyal kembali.
          </p>
        )}
        <main id="konten" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 focus:outline-none sm:px-6 sm:py-8">
          <Suspense fallback={pathname.startsWith('/dashboard') ? <DashboardSkeleton /> : <PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

// Drawer HP memakai pola dialog yang sama dengan modal: fokus terkunci, Esc menutup,
// fokus kembali ke tombol menu setelah ditutup.
function MobileDrawer({ onClose, children }) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onMouseDown={closeOnBackdrop(onClose)}>
      <aside
        ref={ref}
        id="drawer-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 w-64 bg-ink"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu"
          className="absolute right-2 top-3 flex h-11 w-11 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
        >
          <X size={20} aria-hidden="true" />
        </button>
        {children}
      </aside>
    </div>
  );
}
