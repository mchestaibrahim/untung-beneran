import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { toLocalISODate, currentPeriod, formatShortDate, formatMonthYear, sameDayPrevMonthCutoff, timeAgo, shiftDay, calendarWeeks } from './date.js';
import { formatRupiahCompact } from './currency.js';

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

describe('sameDayPrevMonthCutoff', () => {
  it('hari biasa: 10 Des -> 10 Nov', () => {
    expect(sameDayPrevMonthCutoff('2026-12-10', '2026-11')).toBe('2026-11-10');
  });

  it('dibatasi akhir bulan, tidak meluber: 31 Des -> 30 Nov', () => {
    expect(sameDayPrevMonthCutoff('2026-12-31', '2026-11')).toBe('2026-11-30');
  });

  it('29/30/31 Maret -> 28 Feb 2026', () => {
    for (const d of ['29', '30', '31']) {
      expect(sameDayPrevMonthCutoff(`2026-03-${d}`, '2026-02')).toBe('2026-02-28');
    }
  });

  it('tahun kabisat: 30 Mar 2028 -> 29 Feb, 29 Mar 2028 -> 29 Feb', () => {
    expect(sameDayPrevMonthCutoff('2028-03-30', '2028-02')).toBe('2028-02-29');
    expect(sameDayPrevMonthCutoff('2028-03-29', '2028-02')).toBe('2028-02-29');
  });

  it('lewat tahun: 31 Jan 2027 -> 31 Des 2026', () => {
    expect(sameDayPrevMonthCutoff('2027-01-31', '2026-12')).toBe('2026-12-31');
  });
});

describe('shiftDay & calendarWeeks (pemilih tanggal)', () => {
  it('shiftDay melewati batas bulan, tahun, dan 29 Februari', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDay('2028-02-28', 1)).toBe('2028-02-29');
    expect(shiftDay('2026-12-10', -7)).toBe('2026-12-03');
  });

  it('Desember 2026 dimulai hari Selasa: satu sel kosong di kolom Senin', () => {
    const weeks = calendarWeeks(2026, 11);
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.at(-1).slice(0, 4)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
  });

  it('bulan yang dimulai hari Minggu: enam sel kosong di depan', () => {
    // 1 Februari 2026 = Minggu
    expect(calendarWeeks(2026, 1)[0]).toEqual([null, null, null, null, null, null, '2026-02-01']);
  });
});

describe('timeAgo', () => {
  const t0 = new Date(2026, 11, 10, 8, 15).getTime();
  it('menit dan jam dalam bahasa Indonesia', () => {
    expect(timeAgo(t0, t0 + 20_000)).toBe('baru saja');
    expect(timeAgo(t0, t0 + 3 * 60_000)).toBe('3 menit lalu');
    expect(timeAgo(t0, t0 + 2 * 3_600_000)).toBe('2 jam lalu');
  });
  it('lebih dari 6 jam: tampilkan jamnya', () => {
    expect(timeAgo(t0, t0 + 7 * 3_600_000)).toMatch(/^pukul 08[.:]15$/);
  });
});

describe('format tampilan', () => {
  it('tanggal singkat & bulan-tahun dalam bahasa Indonesia, tanpa geser hari', () => {
    expect(formatShortDate('2026-12-01')).toBe('1 Des');
    expect(formatMonthYear('2026-12-31')).toBe('Desember 2026');
  });

  it('rupiah ringkas untuk sumbu grafik', () => {
    expect(formatRupiahCompact(1400000)).toBe('1,4 jt');
    expect(formatRupiahCompact(350000)).toBe('350 rb');
    expect(formatRupiahCompact(0)).toBe('0');
  });
});
