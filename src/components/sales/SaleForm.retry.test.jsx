// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

vi.mock('../../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
const createSale = vi.fn();
vi.mock('../../services/salesService.js', async (orig) => ({ ...(await orig()), createSale: (...a) => createSale(...a) }));

const { ToastProvider } = await import('../common/Toast.jsx');
const { default: SaleForm } = await import('./SaleForm.jsx');

const PRODUCTS = [{ id: 'p1', name: 'Ayam Geprek', base_price: 20000, ingredients: [], product_channel_prices: [] }];
const CHANNELS = [{ id: 'c1', name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 }];

afterEach(() => { cleanup(); sessionStorage.clear(); });

describe('H9: gagal simpan karena jaringan', () => {
  it('isian tetap, dan "Coba lagi" mengirim isian terbaru', async () => {
    createSale.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce({});
    const onSaved = vi.fn();
    render(<ToastProvider><SaleForm businessId="b1" products={PRODUCTS} channels={CHANNELS} onClose={vi.fn()} onSaved={onSaved} /></ToastProvider>);

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Simpan' })); });
    expect(screen.getByRole('alert').textContent).toMatch(/Koneksi internet terputus/);
    expect(screen.getByRole('dialog', { name: 'Catat Penjualan' })).toBeTruthy(); // form tidak tertutup
    expect(onSaved).not.toHaveBeenCalled();

    // Sempat membetulkan jumlah sebelum menekan "Coba lagi".
    fireEvent.click(screen.getByRole('button', { name: 'Tambah satu porsi' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' })); });

    expect(createSale).toHaveBeenCalledTimes(2);
    expect(createSale.mock.calls[1][1]).toMatchObject({ quantity: 2 });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });
});
