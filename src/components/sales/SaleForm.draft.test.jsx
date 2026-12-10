// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

vi.mock('../../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
vi.mock('../../services/salesService.js', async (orig) => ({ ...(await orig()), createSale: vi.fn() }));

const { ToastProvider } = await import('../common/Toast.jsx');
const { default: SaleForm } = await import('./SaleForm.jsx');

const PRODUCTS = [
  { id: 'p1', name: 'Ayam Geprek', base_price: 20000, ingredients: [], product_channel_prices: [] },
  { id: 'p2', name: 'Es Teh', base_price: 5000, ingredients: [], product_channel_prices: [] },
];
const CHANNELS = [{ id: 'c1', name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 }];
const open = () => render(
  <ToastProvider><SaleForm businessId="b1" products={PRODUCTS} channels={CHANNELS} onClose={vi.fn()} onSaved={vi.fn()} /></ToastProvider>);

beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });
afterEach(cleanup);

describe('draf form penjualan', () => {
  it('isian yang tertutup tanpa sengaja bisa dilanjutkan, termasuk harga yang diubah', () => {
    const first = open();
    fireEvent.click(screen.getByLabelText('Es Teh'));
    fireEvent.click(screen.getByRole('button', { name: 'Tambah satu porsi' }));
    fireEvent.change(screen.getByLabelText(/Harga jual/), { target: { value: '6000' } });
    first.unmount(); // mis. halaman di-refresh atau pindah halaman

    open();
    expect(screen.getByText(/Lanjutkan isian tadi\?/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan' }));
    expect(screen.getByLabelText('Es Teh')).toHaveProperty('checked', true);
    expect(screen.getByLabelText(/Jumlah porsi/)).toHaveProperty('value', '2');
    expect(screen.getByLabelText(/Harga jual/)).toHaveProperty('value', '6.000');
  });

  it('"Mulai baru" membuang draf; menutup form bersih tidak membuangnya', () => {
    const first = open();
    fireEvent.click(screen.getByLabelText('Es Teh'));
    first.unmount();

    const second = open();
    expect(screen.getByText(/Lanjutkan isian tadi\?/)).toBeTruthy();
    second.unmount(); // diabaikan & ditutup: draf tetap ada
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Mulai baru' }));
    cleanup();

    open();
    expect(screen.queryByText(/Lanjutkan isian tadi\?/)).toBeNull();
  });
});
