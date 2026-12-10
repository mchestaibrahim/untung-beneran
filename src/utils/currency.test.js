import { describe, it, expect } from 'vitest';
import { formatRupiahCompactLabel } from './currency.js';

describe('formatRupiahCompactLabel', () => {
  it('menyingkat jutaan jadi "jt"', () => {
    expect(formatRupiahCompactLabel(2_100_000)).toBe('Rp 2,1 jt');
    expect(formatRupiahCompactLabel(12_000_000)).toBe('Rp 12 jt');
  });

  it('menyingkat ribuan jadi "rb"', () => {
    expect(formatRupiahCompactLabel(350_000)).toBe('Rp 350 rb');
    expect(formatRupiahCompactLabel(1_500)).toBe('Rp 1,5 rb');
  });

  it('angka kecil tetap utuh', () => {
    expect(formatRupiahCompactLabel(500)).toBe('Rp 500');
  });

  it('nol dan nilai tak hingga aman', () => {
    expect(formatRupiahCompactLabel(0)).toBe('Rp 0');
    expect(formatRupiahCompactLabel(NaN)).toBe('Rp 0');
  });

  it('nilai negatif memakai tanda minus di depan Rp', () => {
    expect(formatRupiahCompactLabel(-2_100_000)).toBe('-Rp 2,1 jt');
  });
});
