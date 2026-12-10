// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { render, screen, act, fireEvent, cleanup, configure } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { toLocalISODate } from '../utils/date.js';

// K6: Catat Penjualan dari Ringkasan terbuka sebagai modal, tanpa pindah halaman.
// Semua layanan di-mock: tidak ada data yang tersimpan ke database.
// Halaman Ringkasan penuh (grafik lazy, tur, form) berat untuk jsdom: saat mesin sibuk tes pertama
// pernah lewat batas 5 detik bawaan. Batas file ini 15 detik; findBy* juga diberi waktu lebih.
vi.setConfig({ testTimeout: 15_000 });
configure({ asyncUtilTimeout: 5_000 });
const BUSINESS = { id: 'biz-1', business_name: 'Warung Uji', reserve_percentage: 0.1, salary_percentage: 0.5, target_margin: 0.2 };
vi.mock('../contexts/AuthContext.jsx', () => ({ useAuth: () => ({ business: BUSINESS }) }));
vi.mock('../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));

const PRODUCTS = [{ id: 'p1', name: 'Ayam Geprek', base_price: 20000, ingredients: [{ name: 'Ayam', price: 9000, quantity_per_serving: 1 }], product_channel_prices: [] }];
const CHANNELS = [{ id: 'c1', name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 }];
const SALE = {
  id: 's1', quantity: 2, selling_price_snapshot: 20000, hpp_snapshot: 9000, commission_snapshot: 0,
  packaging_cost_snapshot: 0, seller_promotion_snapshot: 0, transaction_date: toLocalISODate(),
  products: { name: 'Ayam Geprek' }, sales_channels: { name: 'Toko Offline' },
};
const SUMMARY = { net_profit: 22000, reserve_fund: 2200, salary_allocation: 11000, total_withdrawals: 0, safe_salary: 11000, remaining_funds: 8800 };

const listSales = vi.fn(async () => [SALE]);
const createSale = vi.fn(async () => ({ id: 's2' }));
vi.mock('../services/walletService.js', () => ({ getWalletSummary: vi.fn(async () => SUMMARY) }));
vi.mock('../services/productService.js', async (orig) => ({ ...(await orig()), listProducts: vi.fn(async () => PRODUCTS) }));
vi.mock('../services/channelService.js', () => ({ listChannels: vi.fn(async () => CHANNELS) }));
vi.mock('../services/salesService.js', async (orig) => ({
  ...(await orig()), listSales: (...a) => listSales(...a), createSale: (...a) => createSale(...a),
}));

const { ToastProvider } = await import('../components/common/Toast.jsx');
const { default: DashboardPage } = await import('./DashboardPage.jsx');

const flush = () => act(() => new Promise((r) => setTimeout(r, 30)));

beforeAll(() => {
  window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear(); });

describe('Catat penjualan dari Ringkasan', () => {
  it('membuka modal di tempat, simpan memuat ulang di latar dan menampilkan chip "+Rp"', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ToastProvider>
          <Routes>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/penjualan" element={<p>HALAMAN PENJUALAN</p>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );
    await flush();
    await flush();

    const [cta] = screen.getAllByRole('button', { name: /Catat Penjualan/ });
    fireEvent.click(cta);
    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBeTruthy();
    expect(screen.queryByText('HALAMAN PENJUALAN')).toBeNull();

    const loadsBefore = listSales.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await flush();
    await flush();

    expect(createSale).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Catat Penjualan' })).toBeNull();
    expect(screen.queryByText('HALAMAN PENJUALAN')).toBeNull(); // tidak pindah halaman
    expect(listSales.mock.calls.length).toBeGreaterThan(loadsBefore); // dimuat ulang di latar
    expect(screen.getByText(/dari penjualan barusan/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Untung bersih/ })).toBeTruthy(); // panel tetap, bukan skeleton

    // H5: penjualan identik kedua dalam 60 detik -> ditanya dulu, tidak langsung tersimpan.
    fireEvent.click(screen.getAllByRole('button', { name: /Catat Penjualan/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(screen.getByRole('alertdialog', { name: /sama dengan penjualan barusan/ })).toBeTruthy();
    expect(createSale).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Tetap simpan' }));
    await flush();
    expect(createSale).toHaveBeenCalledTimes(2);
  });

  it('chip kanal menampilkan untung per porsi, dan harga di bawah modal diberi peringatan', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ToastProvider><Routes><Route path="/dashboard" element={<DashboardPage />} /></Routes></ToastProvider>
      </MemoryRouter>,
    );
    await flush();
    await flush();
    fireEvent.click(screen.getAllByRole('button', { name: /Catat Penjualan/ })[0]);
    // Ayam Geprek Rp 20.000, modal Rp 9.000, Toko Offline tanpa biaya -> untung Rp 11.000/porsi.
    expect(screen.getByRole('radio', { name: /Toko Offline.*untung Rp\s?11\.000\/porsi/ })).toBeTruthy();

    const priceInput = screen.getByLabelText(/Harga jual per porsi/);
    fireEvent.change(priceInput, { target: { value: '8000' } });
    expect(screen.getByText(/Harga ini rugi Rp\s?1\.000 per porsi/)).toBeTruthy();
  });
});
