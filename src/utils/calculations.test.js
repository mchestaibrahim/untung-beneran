import { describe, it, expect } from 'vitest';
import {
  calculateHPP,
  calculateChannelProfit,
  calculateProfitMargin,
  calculateMinimumSellingPrice,
  calculateWalletAllocation,
  calculateSafeSalary,
  businessHealth,
} from './calculations.js';

// Semua angka ekspektasi dihitung manual lebih dulu (lihat komentar).

describe('calculateHPP', () => {
  it('menjumlah harga bahan x jumlah pakai', () => {
    // (2000*1) + (500*2) + (1500*1) = 2000 + 1000 + 1500 = 4500
    const hpp = calculateHPP([
      { price: 2000, quantity_per_serving: 1 },
      { price: 500, quantity_per_serving: 2 },
      { price: 1500, quantity_per_serving: 1 },
    ]);
    expect(hpp).toBe(4500);
  });

  it('mengembalikan 0 untuk input kosong / bukan array', () => {
    expect(calculateHPP([])).toBe(0);
    expect(calculateHPP(null)).toBe(0);
  });
});

describe('calculateChannelProfit', () => {
  it('menghitung untung bersih offline (komisi 0)', () => {
    // 15000 - 4500 - 0 - 0 - 0 = 10500
    const net = calculateChannelProfit({ sellingPrice: 15000, hpp: 4500 });
    expect(net).toBe(10500);
  });

  it('menghitung untung bersih GoFood (komisi 20% + kemasan + promo)', () => {
    // harga 20000, komisi 0.2 -> 4000; hpp 4500; kemasan 1000; promo 2000
    // 20000 - 4500 - 4000 - 1000 - 2000 = 8500
    const net = calculateChannelProfit({
      sellingPrice: 20000,
      hpp: 4500,
      commissionRate: 0.2,
      packagingCost: 1000,
      sellerPromotion: 2000,
    });
    expect(net).toBe(8500);
  });

  it('bisa negatif saat rugi', () => {
    // 10000 - 8000 - (0.3*10000=3000) - 500 - 0 = -1500
    const net = calculateChannelProfit({
      sellingPrice: 10000,
      hpp: 8000,
      commissionRate: 0.3,
      packagingCost: 500,
    });
    expect(net).toBe(-1500);
  });
});

describe('calculateProfitMargin', () => {
  it('menghitung margin desimal', () => {
    // 8500 / 20000 = 0.425
    expect(calculateProfitMargin(8500, 20000)).toBeCloseTo(0.425, 5);
  });
  it('mengembalikan 0 jika harga jual 0', () => {
    expect(calculateProfitMargin(1000, 0)).toBe(0);
  });
});

describe('calculateMinimumSellingPrice', () => {
  it('menghitung harga minimum untuk target margin 20%', () => {
    // biaya = 4500 + 1000 + 2000 = 7500; denom = 1 - 0.2 - 0.2 = 0.6
    // 7500 / 0.6 = 12500
    const min = calculateMinimumSellingPrice({
      hpp: 4500,
      packagingCost: 1000,
      sellerPromotion: 2000,
      commissionRate: 0.2,
      targetMargin: 0.2,
    });
    expect(min).toBe(12500);
  });

  it('mengembalikan null bila komisi + margin >= 100%', () => {
    const min = calculateMinimumSellingPrice({
      hpp: 5000,
      commissionRate: 0.6,
      targetMargin: 0.5,
    });
    expect(min).toBeNull();
  });
});

describe('calculateWalletAllocation', () => {
  it('membagi untung ke cadangan/gaji/sisa tanpa rupiah hilang', () => {
    // net 1.000.000; cadangan 10% = 100.000; gaji 50% = 500.000; sisa = 400.000
    const a = calculateWalletAllocation(1000000, 0.1, 0.5);
    expect(a.reserve).toBe(100000);
    expect(a.salary).toBe(500000);
    expect(a.remaining).toBe(400000);
    expect(a.reserve + a.salary + a.remaining).toBe(1000000);
  });

  it('menganggap untung negatif sebagai 0', () => {
    const a = calculateWalletAllocation(-5000, 0.1, 0.5);
    expect(a).toEqual({ reserve: 0, salary: 0, remaining: 0 });
  });
});

describe('calculateSafeSalary', () => {
  it('gaji aman = alokasi gaji - penarikan', () => {
    // net 1.000.000; gaji 50% = 500.000; sudah tarik 200.000 -> 300.000
    expect(calculateSafeSalary(1000000, 0.5, 200000)).toBe(300000);
  });
  it('tidak pernah negatif meski penarikan melebihi alokasi', () => {
    expect(calculateSafeSalary(1000000, 0.5, 800000)).toBe(0);
  });
  it('0 bila untung bersih <= 0', () => {
    expect(calculateSafeSalary(0, 0.5, 0)).toBe(0);
    expect(calculateSafeSalary(-100, 0.5, 0)).toBe(0);
  });
});

describe('businessHealth', () => {
  it('memetakan margin ke status', () => {
    expect(businessHealth(0.25)).toBe('sehat');
    expect(businessHealth(0.2)).toBe('sehat');
    expect(businessHealth(0.15)).toBe('waspada');
    expect(businessHealth(0.1)).toBe('waspada');
    expect(businessHealth(0.05)).toBe('bahaya');
    expect(businessHealth(-0.1)).toBe('bahaya');
  });
});
