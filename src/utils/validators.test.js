import { describe, it, expect, vi } from 'vitest';
import { clampShare, parseDecimal, validatePercentInput } from './validators.js';

describe('clampShare (dana cadangan + jatah gaji ≤ 100%)', () => {
  it('di bawah batas: angka dibiarkan apa adanya', () => {
    const onLimit = vi.fn();
    expect(clampShare('30', 50, onLimit)).toBe('30');
    expect(onLimit).toHaveBeenLastCalledWith(false);
  });

  it('lewat batas: dipotong ke 100 − yang lain, dan memberi tahu', () => {
    const onLimit = vi.fn();
    expect(clampShare('70', 50, onLimit)).toBe(50);
    expect(onLimit).toHaveBeenLastCalledWith(true);
  });

  it('kosong tetap kosong (sedang mengetik ulang)', () => {
    expect(clampShare('', 50)).toBe('');
  });

  it('yang lain sudah 100: maksimal 0', () => {
    expect(clampShare('5', 100)).toBe(0);
  });

  // F13: koma desimal Indonesia tidak boleh menol-kan angka secara diam-diam.
  it('koma desimal "12,5" tidak dibatasi (di bawah batas) dan tetap utuh', () => {
    const onLimit = vi.fn();
    expect(clampShare('12,5', 50, onLimit)).toBe('12,5');
    expect(onLimit).toHaveBeenLastCalledWith(false);
  });

  it('koma desimal lewat batas tetap dipotong benar (bukan jadi 0)', () => {
    const onLimit = vi.fn();
    expect(clampShare('70,5', 50, onLimit)).toBe(50);
    expect(onLimit).toHaveBeenLastCalledWith(true);
  });

  it('bukan angka: ketikan dipertahankan, bukan dipaksa jadi 0', () => {
    const onLimit = vi.fn();
    expect(clampShare('12,abc', 50, onLimit)).toBe('12,abc');
    expect(onLimit).toHaveBeenLastCalledWith(false);
  });
});

describe('parseDecimal (F13: toleransi koma desimal Indonesia)', () => {
  it('mengubah koma jadi titik', () => {
    expect(parseDecimal('12,5')).toBe(12.5);
  });
  it('angka biasa tetap', () => {
    expect(parseDecimal('20')).toBe(20);
    expect(parseDecimal(20)).toBe(20);
  });
  it('kosong jadi NaN (bukan 0)', () => {
    expect(Number.isNaN(parseDecimal(''))).toBe(true);
    expect(Number.isNaN(parseDecimal('   '))).toBe(true);
  });
  it('bukan angka jadi NaN', () => {
    expect(Number.isNaN(parseDecimal('abc'))).toBe(true);
  });
});

describe('validatePercentInput menerima koma desimal (F13)', () => {
  it('"12,5" valid', () => {
    expect(validatePercentInput('12,5', { field: 'Jatah gaji' }).valid).toBe(true);
  });
  it('di luar 0..100 tetap ditolak', () => {
    expect(validatePercentInput('120', { field: 'Jatah gaji' }).valid).toBe(false);
  });
  it('bukan angka ditolak dengan pesan', () => {
    const r = validatePercentInput('abc', { field: 'Jatah gaji' });
    expect(r.valid).toBe(false);
    expect(r.message).toMatch(/angka/);
  });
});
