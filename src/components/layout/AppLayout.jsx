import { Suspense, useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { RouteSkeleton } from '../common/Skeleton.jsx';
import {
  LayoutDashboard, Package, Store, Receipt, Wallet, Settings, LogOut, Menu, X, Keyboard, HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useShortcut } from '../../hooks/useShortcut.js';
import { useDialog, closeOnBackdrop } from '../../hooks/useDialog.js';
import { useOnline } from '../../hooks/useOnline.js';
import { isDemoUser } from '../../services/demo.js';
import BrandLogo from '../common/BrandLogo.jsx';

const NAV = [
  { to: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/penjualan', label: 'Penjualan', icon: Receipt },
  { to: '/dompet', label: 'Dompet', icon: Wallet },
  { to: '/produk', label: 'Produk', icon: Package },
  { to: '/kanal', label: 'Kanal', icon: Store },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
  { to: '/bantuan', label: 'Bantuan', icon: HelpCircle },
];

// iOS 5-tab Bottom Tab Bar (4 tab utama + Lainnya).
const MOBILE_TABS = NAV.slice(0, 4);

export default function AppLayout() {
  const { business, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const online = useOnline();
  const [showKeys, setShowKeys] = useState(false);
  useShortcut('?', () => setShowKeys(true), { enabled: !showKeys });

  const currentPage = NAV.find((n) => pathname.startsWith(n.to));

  useEffect(() => {
    document.title = currentPage ? `${currentPage.label} · Untung Beneran` : 'Untung Beneran';
  }, [currentPage]);

  // Collapsing Navigation Bar detection untuk mobile iOS header.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const initials = (business?.business_name || 'UB')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  // iPadOS / macOS Translucent Sidebar
  const sidebarContent = (
    <div className="ios-glass-grouped flex h-full flex-col border-r border-line text-ink">
      <div className="px-4 pb-3 pt-5">
        <div className="mb-3 px-1">
          <BrandLogo size={26} withText />
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-card">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-bold text-white shadow-pop"
          >
            {initials || 'UB'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold leading-tight text-ink">
              {business?.business_name || 'Usahaku'}
            </p>
            <p className="truncate text-[12px] text-muted">Untung Beneran</p>
          </div>
        </div>
      </div>

      <nav aria-label="Menu utama" className="flex-1 space-y-0.5 px-3 py-2">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-[15px] transition-all duration-150 active:scale-[0.98] ${
                isActive
                  ? 'bg-accent/12 font-semibold text-accent'
                  : 'font-medium text-ink/80 hover:bg-black/[0.04] hover:text-ink'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.1 : 1.75} aria-hidden="true" />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-0.5 border-t border-line p-3">
        <button
          type="button"
          onClick={() => { setOpen(false); setShowKeys(true); }}
          aria-keyshortcuts="?"
          className="hidden min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-[14px] font-medium text-muted transition-colors hover:bg-black/[0.04] hover:text-ink md:flex"
        >
          <Keyboard size={18} strokeWidth={1.8} aria-hidden="true" />
          Shortcut keyboard
          <kbd aria-hidden="true" className="ml-auto rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted">?</kbd>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium text-loss-strong transition-colors hover:bg-loss/10 active:scale-[0.98]"
        >
          <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-pill focus:bg-accent focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten
      </a>

      {/* iPadOS / macOS Sidebar (≥ 768px) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 md:block">{sidebarContent}</aside>

      {/* Mobile Drawer / Sheet Menu */}
      {open && <MobileDrawer onClose={() => setOpen(false)}>{sidebarContent}</MobileDrawer>}
      {showKeys && <ShortcutsDialog onClose={() => setShowKeys(false)} />}

      {/* Main Content Area */}
      <div className="md:pl-64">
        {/* iOS Collapsing Top Navigation Bar (< 768px) */}
        <header
          className={`sticky top-0 z-30 flex h-13 items-center justify-between px-4 py-1.5 transition-all duration-200 md:hidden ${
            scrolled
              ? 'ios-glass border-b border-line'
              : 'border-b border-transparent bg-canvas'
          }`}
        >
          <div className="flex w-11 items-center">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white"
            >
              {initials || 'UB'}
            </span>
          </div>

          <p
            className={`truncate text-[17px] font-semibold tracking-[-0.02em] text-ink transition-opacity duration-200 ${
              scrolled ? 'opacity-100' : 'opacity-80'
            }`}
          >
            {scrolled ? (currentPage?.label || 'Untung Beneran') : (business?.business_name || 'Untung Beneran')}
          </p>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
            aria-expanded={open}
            aria-controls="drawer-menu"
            className="flex h-11 w-11 items-center justify-end text-accent transition-opacity active:opacity-50"
          >
            <Menu size={22} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </header>

        {/* Offline status banner */}
        {!online && (
          <p role="status" className="border-b border-warning/25 bg-warning/10 px-4 py-2 text-center text-[13px] text-ink">
            <b>Kamu sedang offline.</b> Angka di layar belum diperbarui, dan penjualan baru belum bisa disimpan sampai sinyal kembali.
          </p>
        )}

        {/* Demo mode banner */}
        {isDemoUser(user) && (
          <p className="border-b border-line bg-surface/80 px-4 py-2 text-center text-[13px] text-muted">
            <b className="font-semibold text-ink">Akun demo</b> · data dipakai bersama.{' '}
            <NavLink to="/daftar" className="-my-3 inline-block py-3 font-semibold text-accent hover:underline">
              Buat akun sendiri
            </NavLink>
          </p>
        )}

        <main id="konten" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-24 pt-3 focus:outline-none sm:px-6 md:pb-10 md:pt-8">
          <Suspense fallback={<RouteSkeleton pathname={pathname} />}>
            <Outlet />
          </Suspense>
        </main>

        {/* iOS 18 Translucent Bottom Tab Bar (< 768px) */}
        <nav
          aria-label="Navigasi bawah"
          className="ios-glass fixed inset-x-0 bottom-0 z-30 border-t border-line px-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1 md:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-5 items-center">
            {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-all duration-150 active:scale-95 ${
                      isActive ? 'text-accent' : 'text-muted'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={22} strokeWidth={isActive ? 2.1 : 1.75} aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex min-h-[44px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium text-muted transition-all duration-150 active:scale-95"
              >
                <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
                <span>Lainnya</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}

const SHORTCUTS = [
  ['N', 'Catat penjualan', 'Ringkasan (bulan berjalan), Penjualan'],
  ['/', 'Ke kotak Cari', 'Penjualan'],
  ['←  →', 'Bulan sebelumnya / berikutnya', 'Ringkasan'],
  ['Esc', 'Tutup jendela atau form', 'Semua halaman'],
  ['?', 'Buka daftar ini', 'Semua halaman'],
];

function ShortcutsDialog({ onClose }) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={closeOnBackdrop(onClose)}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="keys-title" className="ios-sheet-in w-full max-w-md rounded-t-sheet bg-surface p-5 text-ink shadow-sheet sm:rounded-sheet sm:p-6">
        <div aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 id="keys-title" className="text-[19px] font-bold">Shortcut keyboard</h2>
          <button type="button" onClick={onClose} aria-label="Tutup"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full bg-panel text-muted hover:text-ink">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-[13px] text-muted">Tidak berlaku saat kamu sedang mengetik di kotak isian.</p>
        <dl className="mt-4 divide-y divide-line text-[14px]">
          {SHORTCUTS.map(([k, what, where]) => (
            <div key={k} className="flex items-start gap-3 py-2.5">
              <dt className="w-14 shrink-0">
                <kbd className="rounded-lg border border-line bg-panel px-2 py-0.5 font-mono text-xs font-semibold text-ink">{k}</kbd>
              </dt>
              <dd className="min-w-0">
                <span className="font-semibold text-ink">{what}</span>
                <span className="block text-xs text-muted">{where}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function MobileDrawer({ onClose, children }) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs md:hidden" onMouseDown={closeOnBackdrop(onClose)}>
      <aside
        ref={ref}
        id="drawer-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 w-72 bg-canvas shadow-sheet"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-panel text-muted hover:text-ink"
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        {children}
      </aside>
    </div>
  );
}
