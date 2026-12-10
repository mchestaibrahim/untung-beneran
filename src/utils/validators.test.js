import { describe, it, expect, vi } from 'vitest';
import { clampShare } from './validators.js';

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
});
