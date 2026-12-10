// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { StrictMode } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

// Tanpa jaringan: createSalesBatch dipalsukan, fungsi hitung asli (priceForChannel, calculateChannelProfit) tetap dipakai.
vi.mock('../../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
const createSalesBatch = vi.fn();
vi.mock('../../services/salesService.js', async (orig) => ({ ...(await orig()), createSalesBatch: (...a) => createSalesBatch(...a) }));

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
const fillTwoChannels = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
  fireEvent.click(screen.getByRole('tab', { name: /GoFood/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Tambah Es Teh' }));
};

beforeEach(() => { createSalesBatch.mockReset(); sessionStorage.clear(); });
afterEach(cleanup);

describe('Rekap harian', () => {
  it('isian di dua kanal terkirim dalam SATU panggilan batch dengan harga kanal masing-masing', async () => {
    createSalesBatch.mockResolvedValue([{}, {}]);
    const onSaved = setup();
    fillTwoChannels();
    // Pindah balik ke Toko Offline: isian tadi masih ada.
    fireEvent.click(screen.getByRole('tab', { name: /Toko Offline/ }));
    expect(screen.getByLabelText('Jumlah Ayam Geprek')).toHaveProperty('value', '2');

    fireEvent.click(screen.getByRole('button', { name: 'Simpan 2 baris' }));
    await flush();

    expect(createSalesBatch).toHaveBeenCalledTimes(1);
    const [bid, rows] = createSalesBatch.mock.calls[0];
    expect(bid).toBe('b1');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ quantity: 2, sellingPrice: 20000, product: { id: 'p1' }, channel: { id: 'c1' } });
    expect(rows[1]).toMatchObject({ quantity: 1, sellingPrice: 7000, product: { id: 'p2' }, channel: { id: 'c2' } });
    expect(onSaved).toHaveBeenCalledWith({ net: 2 * 11000 + (7000 - 1400 - 1000), count: 2 }, { done: true });
  });

  it('gagal: tidak ada yang dianggap tersimpan dan SEMUA isian tetap ada untuk dicoba lagi', async () => {
    createSalesBatch.mockRejectedValueOnce(new Error('Failed to fetch'));
    const onSaved = setup();
    fillTwoChannels();
    fireEvent.click(screen.getByRole('button', { name: 'Simpan 2 baris' }));
    await flush();

    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Simpan 2 baris' })).toBeTruthy();
    expect(screen.getByLabelText('Jumlah Es Teh')).toHaveProperty('value', '1');
    fireEvent.click(screen.getByRole('tab', { name: /Toko Offline/ }));
    expect(screen.getByLabelText('Jumlah Ayam Geprek')).toHaveProperty('value', '2');
  });

  it('klik Simpan dua kali cepat tidak mengirim dua kali', async () => {
    let resolve;
    createSalesBatch.mockImplementation(() => new Promise((r) => { resolve = r; }));
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    const btn = screen.getByRole('button', { name: 'Simpan 1 baris' });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(createSalesBatch).toHaveBeenCalledTimes(1);
    await act(async () => { resolve([{}]); });
  });

  it('rekap yang sama persis dalam 60 detik: tanya dulu sebelum menyimpan lagi', async () => {
    createSalesBatch.mockResolvedValue([{}]);
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan 1 baris' }));
    await flush();
    cleanup();

    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Ayam Geprek' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan 1 baris' }));
    expect(screen.getByRole('alertdialog', { name: 'Sepertinya rekap ini sudah tersimpan' })).toBeTruthy();
    expect(createSalesBatch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Tetap simpan' }));
    await flush();
    expect(createSalesBatch).toHaveBeenCalledTimes(2);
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
