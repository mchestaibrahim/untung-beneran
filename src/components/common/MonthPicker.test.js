import { describe, it, expect } from 'vitest';
import { shiftMonth, periodOfMonth, monthLabel, monthName } from './MonthPicker.jsx';

describe('helper bulan', () => {
  it('menggeser bulan melewati batas tahun', () => {
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-03', -12)).toBe('2025-03');
  });

  it('periode bulan berisi tanggal awal & akhir lokal (termasuk kabisat)', () => {
    expect(periodOfMonth('2026-12')).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(periodOfMonth('2028-02')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
  });

  it('label selalu bahasa Indonesia', () => {
    expect(monthLabel('2026-11')).toBe('November 2026');
    expect(monthName('2026-08')).toBe('Agustus');
  });
});
