// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { StrictMode } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

// Tanpa jaringan: createSale dipalsukan, fungsi hitung asli (priceForChannel, calculateChannelProfit) tetap dipakai.
vi.mock('../../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
const createSale = vi.fn();
vi.mock('../../services/salesService.js', async (orig) => ({ ...(await orig()), createSale: (...a) => createSale(...a) }));

const { ToastProvider } = await import('../common/Toast.jsx');
const { default: BulkSaleForm } = await import('./BulkSaleForm.jsx');

const PRODUCTS = [
  { id: 'p1', name: 'Ayam Geprek', base_price: 20000, ingredients: [{ name: 'Ayam', price: 9000, quantity_per_serving: 1 }], product_channel_prices: [] },
  { id: 'p2', name: 'Es Teh', base_price: 5000, ingredients: [], product_channel_prices: [{ sales_channel_id: 'c2', selling_price: 7000 }] },
];
const CHANNELS = [
  { id: 'c1', name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 },
  { id: 'c2', name: 'GoFood', commission_percentage: 0.2, packaging_cost: 1000, seller_promotion: 0 },
];

const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));
function setup() {
  const onSaved = vi.fn();
  render(<ToastProvider><BulkSaleForm businessId="b1" products={PRODUCTS} channels={CHANNELS} onClose={vi.fn()} onSaved={onSaved} /></ToastProvider>);
  return onSaved;
}

beforeEach(() => createSale.mockReset());
afterEach(cleanup);

describe('Rekap harian', () => {
  it('isian di dua kanal tersimpan sebagai transaksi terpisah dengan harga kanal masing-masing', async () => {
    createSale.mockResolvedValue({});
    const onSaved = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    fireEvent.click(screen.getByRole('tab', { name: /GoFood/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Es Teh' }));
    // Pindah balik ke Toko Offline: isian tadi masih ada.
    fireEvent.click(screen.getByRole('tab', { name: /Toko Offline/ }));
    expect(screen.getByLabelText('Jumlah Ayam Geprek')).toHaveProperty('value', '2');

    fireEvent.click(screen.getByRole('button', { name: 'Simpan 2 baris' }));
    await flush();

    expect(createSale).toHaveBeenCalledTimes(2);
    expect(createSale.mock.calls[0][1]).toMatchObject({ quantity: 2, sellingPrice: 20000, product: { id: 'p1' }, channel: { id: 'c1' } });
    expect(createSale.mock.calls[1][1]).toMatchObject({ quantity: 1, sellingPrice: 7000, product: { id: 'p2' }, channel: { id: 'c2' } });
    expect(onSaved).toHaveBeenCalledWith({ net: 2 * 11000 + (7000 - 1400 - 1000), count: 2 }, { done: true });
  });

  it('gagal di tengah: yang sudah tersimpan keluar dari form, sisanya tetap untuk dicoba lagi', async () => {
    createSale.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('Failed to fetch'));
    const onSaved = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Es Teh' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan 2 baris' }));
    await flush();

    expect(createSale).toHaveBeenCalledTimes(2);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ count: 1 }), { done: false });
    expect(screen.getByRole('button', { name: 'Simpan 1 baris' })).toBeTruthy();
    expect(screen.getByLabelText('Jumlah Ayam Geprek')).toHaveProperty('value', '');
    expect(screen.getByLabelText('Jumlah Es Teh')).toHaveProperty('value', '1');
  });

  it('StrictMode: konfirmasi "Buang isian?" tidak hilang sendiri setelah X ditekan', async () => {
    // jsdom membatalkan back() yang tertunda bila disusul pushState; Chrome tetap menjalankannya
    // dan mengirim popstate. Tiru perilaku Chrome supaya bug "konfirmasi berkedip" bisa tertangkap.
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {
      setTimeout(() => window.dispatchEvent(new PopStateEvent('popstate')), 0);
    });
    const onClose = vi.fn();
    render(<StrictMode><ToastProvider>
      <BulkSaleForm businessId="b1" products={PRODUCTS} channels={CHANNELS} onClose={onClose} onSaved={vi.fn()} />
    </ToastProvider></StrictMode>);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
    // Beri waktu popstate dari history.back() milik StrictMode sampai.
    await act(() => new Promise((r) => setTimeout(r, 100)));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    back.mockRestore();
  });
});
