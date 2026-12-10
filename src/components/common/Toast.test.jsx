// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ToastProvider, useToast } from './Toast.jsx';

afterEach(cleanup);

let api;
function Grab() { api = useToast(); return null; }

describe('toast urungkan (L6)', () => {
  it('hapus beruntun digabung jadi satu toast; Urungkan membatalkan semuanya; tenggat disamakan', async () => {
    render(<ToastProvider><Grab /></ToastProvider>);
    const undoA = vi.fn();
    const undoB = vi.fn();
    const extendA = vi.fn();
    const plural = (n) => `${n} transaksi akan terhapus.`;
    const { act } = await import('@testing-library/react');
    act(() => api.undo('Transaksi A akan terhapus.', undoA, 6000, { group: 'transaksi', plural, extend: extendA }));
    act(() => api.undo('Transaksi B akan terhapus.', undoB, 6000, { group: 'transaksi', plural, extend: vi.fn() }));

    expect(screen.getAllByRole('button', { name: 'Urungkan' })).toHaveLength(1);
    expect(screen.getByText('2 transaksi akan terhapus.')).toBeTruthy();
    expect(screen.getByText('Dihapus:')).toBeTruthy(); // awalan pembaca layar, bukan "Berhasil:"
    expect(extendA).toHaveBeenCalled(); // hapus pertama ikut diperpanjang ke tenggat toast gabungan

    fireEvent.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(undoA).toHaveBeenCalledTimes(1);
    expect(undoB).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Urungkan' })).toBeNull();
  });

  it('grup berbeda tetap toast terpisah', async () => {
    render(<ToastProvider><Grab /></ToastProvider>);
    const { act } = await import('@testing-library/react');
    act(() => api.undo('Produk akan terhapus.', vi.fn(), 6000, { group: 'produk' }));
    act(() => api.undo('Kanal akan terhapus.', vi.fn(), 6000, { group: 'kanal' }));
    expect(screen.getAllByRole('button', { name: 'Urungkan' })).toHaveLength(2);
  });
});
