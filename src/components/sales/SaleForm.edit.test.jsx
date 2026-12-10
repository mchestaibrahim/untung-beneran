// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

vi.mock('../../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
const createSale = vi.fn();
const updateSale = vi.fn().mockResolvedValue({});
vi.mock('../../services/salesService.js', async (orig) => ({
  ...(await orig()), createSale: (...a) => createSale(...a), updateSale: (...a) => updateSale(...a),
}));

const { ToastProvider } = await import('../common/Toast.jsx');
const { default: SaleForm } = await import('./SaleForm.jsx');
// Harga dasar sekarang 22.000 dan bahan sudah naik; transaksi lama tercatat di 20.000 dengan HPP 8.000.
const PRODUCTS = [{ id: 'p1', name: 'Ayam Geprek', base_price: 22000, ingredients: [{ name: 'Ayam', price: 9500, quantity_per_serving: 1 }], product_channel_prices: [] }];
const CHANNELS = [{ id: 'c1', name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 }];
const SALE = {
  id: 's1', product_id: 'p1', sales_channel_id: 'c1', quantity: 2, selling_price_snapshot: 20000, hpp_snapshot: 8000,
  commission_snapshot: 0, packaging_cost_snapshot: 0, seller_promotion_snapshot: 0, transaction_date: '2026-12-01', notes: 'grup',
};

afterEach(cleanup);

describe('SaleForm mode ubah', () => {
  it('memakai harga & biaya transaksi lama, lalu menyimpan lewat updateSale', async () => {
    const onSaved = vi.fn();
    render(<ToastProvider><SaleForm businessId="b1" products={PRODUCTS} channels={CHANNELS} sale={SALE} onClose={vi.fn()} onSaved={onSaved} /></ToastProvider>);

    expect(screen.getByRole('heading', { name: 'Ubah Penjualan' })).toBeTruthy();
    expect(screen.getByLabelText(/Harga jual/)).toHaveProperty('value', '20.000');
    expect(screen.queryByRole('button', { name: /catat lagi/ })).toBeNull();
    // Untung dari snapshot: (20.000 − 8.000) × 2 = 24.000, bukan dari HPP hari ini.
    expect(screen.getByText(/^Rp\s?24\.000$/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Tambah satu porsi' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' })); });

    expect(createSale).not.toHaveBeenCalled();
    expect(updateSale).toHaveBeenCalledWith(SALE, expect.objectContaining({ quantity: 3, sellingPrice: 20000, notes: 'grup', transactionDate: '2026-12-01' }));
    expect(onSaved).toHaveBeenCalledWith({ net: 36000 }, { again: false });
  });
});
