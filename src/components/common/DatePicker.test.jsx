// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import DatePicker from './DatePicker.jsx';

// "Hari ini" harus tetap, bukan ikut jam mesin — kalau tidak, tanggal yang di-hardcode di test
// (mis. 11 Des) akan ditandai ", hari ini" saat kebetulan hari ini tanggal itu dan merusak kecocokan.
// Fake HANYA Date, biar requestAnimationFrame/timer asli tetap jalan (komponen pakai rAF untuk fokus).
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-15T09:00:00')); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const raf = () => act(() => new Promise((r) => requestAnimationFrame(r)));

describe('DatePicker', () => {
  it('nama tombol memuat label dan tanggal lengkap berbahasa Indonesia', () => {
    render(<DatePicker id="d" label="Tanggal penjualan" value="2026-12-09" onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Tanggal penjualan, Rabu, 9 Desember 2026' })).toBeTruthy();
  });

  it('memilih tanggal lewat kalender, tanggal setelah batas tidak bisa dipilih', async () => {
    const onChange = vi.fn();
    render(<DatePicker id="d" label="Tanggal" value="2026-12-09" max="2026-12-10" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /^Tanggal,/ }));
    expect(screen.getByRole('button', { name: /Jumat, 11 Desember 2026, di luar rentang/ })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: /^Senin, 7 Desember 2026$/ }));
    expect(onChange).toHaveBeenCalledWith('2026-12-07');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('panah kiri dari tanggal 1 pindah ke bulan sebelumnya', async () => {
    render(<DatePicker id="d" label="Tanggal" value="2026-12-01" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /^Tanggal,/ }));
    await raf();
    const day1 = screen.getByRole('button', { name: /^Selasa, 1 Desember 2026/ });
    day1.focus();
    fireEvent.keyDown(day1, { key: 'ArrowLeft' });
    expect(screen.getByRole('grid', { name: 'November 2026' })).toBeTruthy();
  });

  it('Esc menutup kalender tanpa diteruskan ke dialog di belakangnya', () => {
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    render(<DatePicker id="d" label="Tanggal" value="2026-12-09" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /^Tanggal,/ }));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
  });
});
