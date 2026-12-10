// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { render, screen, act, fireEvent, cleanup, configure } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Halaman Penjualan penuh + AuthProvider berat untuk jsdom: saat mesin sibuk tes pertama pernah
// butuh ±7 detik (batas bawaan 5 detik) lalu findBy* berikutnya ikut habis waktu. Batas diperlebar.
vi.setConfig({ testTimeout: 15_000 });
configure({ asyncUtilTimeout: 5_000 });

// --- Mock: tanpa jaringan / Supabase. Fungsi hitung asli (priceForChannel, saleNetProfit) tetap dipakai.
let authCallback = null;
vi.mock('../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
vi.mock('../services/authService.js', () => ({
  onAuthChange: (cb) => { authCallback = cb; return { unsubscribe() {} }; },
  signIn: vi.fn(), signOut: vi.fn(), signUp: vi.fn(), friendlyAuthError: () => '',
}));
// Setiap panggilan mengembalikan OBJEK BARU dengan isi sama, persis seperti respons Supabase sungguhan.
const BUSINESS = { id: 'biz-1', business_name: 'Warung Uji', reserve_percentage: 0.1, salary_percentage: 0.5, target_margin: 0.2 };
const getBusiness = vi.fn(async () => ({ ...BUSINESS }));
vi.mock('../services/businessService.js', () => ({ getBusiness: (...a) => getBusiness(...a) }));

const PRODUCTS = [{ id: 'p1', name: 'Ayam Geprek', base_price: 20000, ingredients: [{ name: 'Ayam', price: 9000, quantity_per_serving: 1 }], product_channel_prices: [] }];
const CHANNELS = [
  { id: 'c1', name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 },
  { id: 'c2', name: 'ShopeeFood', commission_percentage: 0.2, packaging_cost: 1500, seller_promotion: 1000 },
];
const listProducts = vi.fn(async () => PRODUCTS);
const listChannels = vi.fn(async () => CHANNELS);
const listSales = vi.fn(async () => []);
vi.mock('../services/productService.js', async (orig) => ({ ...(await orig()), listProducts: (...a) => listProducts(...a) }));
vi.mock('../services/channelService.js', () => ({ listChannels: (...a) => listChannels(...a) }));
vi.mock('../services/salesService.js', async (orig) => ({
  ...(await orig()), listSales: (...a) => listSales(...a), createSale: vi.fn(), deleteSale: vi.fn(),
}));

const { AuthProvider } = await import('../contexts/AuthContext.jsx');
const { ToastProvider } = await import('../components/common/Toast.jsx');
const { default: SalesPage } = await import('./SalesPage.jsx');

const flush = () => act(() => new Promise((r) => setTimeout(r, 20)));
// authService dimuat dinamis oleh AuthContext (Fase 4): tunggu sampai pendengar auth terpasang.
const fireAuthEvent = async (session) => {
  await vi.waitFor(() => { if (typeof authCallback !== 'function') throw new Error('auth belum siap'); });
  await act(async () => { authCallback(session); });
  await flush();
};

beforeAll(() => {
  window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear(); authCallback = null; });

describe('Form penjualan saat event auth', () => {
  it('tetap terbuka dengan isian & rincian utuh setelah refresh token / fokus tab', async () => {
    render(
      <MemoryRouter initialEntries={['/penjualan']}>
        <ToastProvider><AuthProvider><SalesPage /></AuthProvider></ToastProvider>
      </MemoryRouter>,
    );
    await fireAuthEvent({ user: { id: 'u1' }, access_token: 't1' }); // INITIAL_SESSION

    fireEvent.click((await screen.findAllByRole('button', { name: /Catat Penjualan/ }))[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Catat Penjualan' });
    fireEvent.click(screen.getByRole('radio', { name: /ShopeeFood/ }));
    fireEvent.click(screen.getByRole('button', { name: /Rincian/ }));
    expect(screen.getByRole('radio', { name: /ShopeeFood/ }).checked).toBe(true);
    expect(document.getElementById('sale-breakdown')).not.toBeNull();
    const loadsBefore = listProducts.mock.calls.length;

    // Refresh token, lalu fokus tab: dua event auth beruntun dengan objek usaha baru (isi sama).
    await fireAuthEvent({ user: { id: 'u1' }, access_token: 't2' });
    await fireAuthEvent({ user: { id: 'u1' }, access_token: 't3' });

    expect(getBusiness).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBe(dialog); // node yang sama, tidak dipasang ulang
    expect(screen.getByRole('radio', { name: /ShopeeFood/ }).checked).toBe(true);
    expect(document.getElementById('sale-breakdown')).not.toBeNull();
    expect(listProducts.mock.calls.length).toBe(loadsBefore); // tidak ada muat ulang data
  });

  it('gagal memuat usaha sesaat tidak mengosongkan usaha (tidak dilempar ke onboarding)', async () => {
    render(
      <MemoryRouter initialEntries={['/penjualan']}>
        <ToastProvider><AuthProvider><SalesPage /></AuthProvider></ToastProvider>
      </MemoryRouter>,
    );
    await fireAuthEvent({ user: { id: 'u1' }, access_token: 't1' });
    fireEvent.click((await screen.findAllByRole('button', { name: /Catat Penjualan/ }))[0]);
    await screen.findByRole('dialog', { name: 'Catat Penjualan' });

    getBusiness.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await fireAuthEvent({ user: { id: 'u1' }, access_token: 't2' });

    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBeTruthy();
  });
});

describe('Form penjualan tidak membuang isian tanpa bertanya', () => {
  const openForm = async () => {
    render(
      <MemoryRouter initialEntries={['/penjualan']}>
        <ToastProvider><AuthProvider><SalesPage /></AuthProvider></ToastProvider>
      </MemoryRouter>,
    );
    await fireAuthEvent({ user: { id: 'u1' }, access_token: 't1' });
    fireEvent.click((await screen.findAllByRole('button', { name: /Catat Penjualan/ }))[0]);
    return screen.findByRole('dialog', { name: 'Catat Penjualan' });
  };
  const esc = () => fireEvent.keyDown(document, { key: 'Escape' });
  // Tombol back pengguna. Tunggu lewat jendela abaikan-popstate (400 ms) dari dialog test
  // sebelumnya yang baru dibersihkan; di pemakaian nyata tidak ada yang menekan secepat itu.
  const back = async () => {
    await act(() => new Promise((r) => setTimeout(r, 450)));
    await act(async () => { window.dispatchEvent(new PopStateEvent('popstate')); });
  };

  it('form bersih + Esc: langsung tertutup', async () => {
    await openForm();
    esc();
    expect(screen.queryByRole('dialog', { name: 'Catat Penjualan' })).toBeNull();
  });

  it('form kotor + Esc: muncul konfirmasi; "Lanjut isi" mempertahankan isian, "Buang" menutup', async () => {
    const dialog = await openForm();
    fireEvent.click(screen.getByRole('radio', { name: /ShopeeFood/ }));

    esc();
    expect(screen.getByRole('alertdialog', { name: 'Buang isian penjualan ini?' })).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBe(dialog);

    // Esc kedua hanya menutup konfirmasi (dialog teratas), bukan form di bawahnya.
    esc();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('radio', { name: /ShopeeFood/ }).checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Buang' }));
    expect(screen.queryByRole('dialog', { name: 'Catat Penjualan' })).toBeNull();
  });

  it('tombol back browser menutup form bersih tanpa meninggalkan halaman', async () => {
    await openForm();
    await back();
    expect(screen.queryByRole('dialog', { name: 'Catat Penjualan' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Penjualan' })).toBeTruthy();
  });

  it('tombol back pada form kotor: tanya "Buang isian?" dulu', async () => {
    await openForm();
    fireEvent.click(screen.getByRole('radio', { name: /ShopeeFood/ }));
    await back();
    expect(screen.getByRole('alertdialog', { name: 'Buang isian penjualan ini?' })).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBeTruthy();
  });

  it('form kotor + klik latar: diabaikan', async () => {
    const dialog = await openForm();
    fireEvent.click(screen.getByRole('radio', { name: /ShopeeFood/ }));
    fireEvent.mouseDown(dialog.parentElement);
    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBe(dialog);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
