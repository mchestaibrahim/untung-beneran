import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { toLocalISODate, currentPeriod } from './date.js';

// Uji di WIB (UTC+7), zona tempat bug toISOString() terjadi.
let originalTZ;
beforeAll(() => { originalTZ = process.env.TZ; process.env.TZ = 'Asia/Jakarta'; });
afterAll(() => { process.env.TZ = originalTZ; });

describe('toLocalISODate', () => {
  it('memakai tanggal lokal, bukan UTC (dini hari WIB)', () => {
    // 1 Des 2026 03.00 WIB = 30 Nov 20.00 UTC
    expect(toLocalISODate(new Date(2026, 11, 1, 3, 0))).toBe('2026-12-01');
  });

  it('menambahkan nol di depan bulan & tanggal', () => {
    expect(toLocalISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('currentPeriod', () => {
  it('Desember 2026 = 1 s/d 31 Des', () => {
    expect(currentPeriod(new Date(2026, 11, 8, 23, 0))).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('Februari tahun kabisat berakhir tanggal 29', () => {
    expect(currentPeriod(new Date(2028, 1, 10))).toEqual({ start: '2028-02-01', end: '2028-02-29' });
  });

  it('tanggal 1 jam 00.30 tetap masuk bulan itu', () => {
    expect(currentPeriod(new Date(2027, 0, 1, 0, 30))).toEqual({ start: '2027-01-01', end: '2027-01-31' });
  });
});
