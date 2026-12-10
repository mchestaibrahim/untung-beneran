// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import DashboardTour, { isTourDone, resetTour } from './DashboardTour.jsx';

// jsdom tidak menghitung tata letak: anggap setiap elemen terlihat.
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]);
  localStorage.clear();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Page({ withSalary = true, onDone }) {
  return (
    <div>
      <div data-tour="profit">untung</div>
      {withSalary && <div data-tour="salary">gaji</div>}
      <button type="button" data-tour="record">Catat</button>
      <DashboardTour businessId="b1" onDone={onDone} />
    </div>
  );
}

describe('DashboardTour', () => {
  it('berjalan 3 langkah lalu tercatat selesai', async () => {
    const onDone = vi.fn();
    await act(async () => { render(<Page onDone={onDone} />); });
    expect(screen.getByText('Langkah 1 dari 3')).toBeTruthy();
    expect(screen.getByText('untung').classList.contains('ub-tour-target')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    expect(screen.getByRole('heading', { name: 'Gaji Aman' })).toBeTruthy();
    expect(screen.getByText('untung').classList.contains('ub-tour-target')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Selesai' }));
    expect(onDone).toHaveBeenCalled();
    expect(isTourDone('b1')).toBe(true);
  });

  it('langkah tanpa target dilewati, dan Esc menutup tur', async () => {
    const onDone = vi.fn();
    await act(async () => { render(<Page withSalary={false} onDone={onDone} />); });
    expect(screen.getByText('Langkah 1 dari 2')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDone).toHaveBeenCalled();
    expect(isTourDone('b1')).toBe(true);
    resetTour('b1');
    expect(isTourDone('b1')).toBe(false);
  });

  // F9: Tab tidak boleh bocor ke halaman di belakang kartu tur; ia berputar di tombol tur.
  it('Tab berputar di dalam kartu tur (tidak bocor ke tombol halaman)', async () => {
    await act(async () => { render(<Page onDone={vi.fn()} />); });
    const card = screen.getByRole('dialog');
    const items = [...card.querySelectorAll('button:not(:disabled)')];
    const last = items[items.length - 1];
    last.focus();
    // Tab dari tombol terakhir harus kembali ke tombol pertama di kartu, bukan tombol "Catat" halaman.
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(card.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(items[0]);
    // Shift+Tab dari tombol pertama melingkar ke tombol terakhir.
    items[0].focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });
});
