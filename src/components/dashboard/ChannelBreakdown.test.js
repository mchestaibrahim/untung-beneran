import { describe, it, expect } from 'vitest';
import { summarizeChannels } from './ChannelBreakdown.jsx';
import { saleNetProfit, saleGrossRevenue } from '../../services/salesService.js';

const sale = (channel, { price, hpp, commission = 0, packaging = 0, promo = 0, qty }) => ({
  sales_channels: { name: channel },
  quantity: qty,
  selling_price_snapshot: price,
  hpp_snapshot: hpp,
  commission_snapshot: commission,
  packaging_cost_snapshot: packaging,
  seller_promotion_snapshot: promo,
});

describe('summarizeChannels', () => {
  const sales = [
    sale('Toko Offline', { price: 18000, hpp: 12500, qty: 6 }),
    sale('GoFood', { price: 22000, hpp: 12500, commission: 0.2, packaging: 1000, promo: 1900, qty: 3 }),
    sale('GoFood', { price: 22000, hpp: 12500, commission: 0.2, packaging: 1000, promo: 1900, qty: 2 }),
  ];
  const rows = summarizeChannels(sales);

  it('cocok dengan saleNetProfit dan saleGrossRevenue per kanal', () => {
    for (const r of rows) {
      const mine = sales.filter((s) => s.sales_channels.name === r.name);
      expect(r.untung).toBe(mine.reduce((t, s) => t + saleNetProfit(s), 0));
      expect(r.omzet).toBe(mine.reduce((t, s) => t + saleGrossRevenue(s), 0));
      expect(r.modal + r.komisi + r.biaya + r.untung).toBe(r.omzet);
    }
  });

  it('menghitung untung per porsi dan mengurutkan dari total untung tertinggi', () => {
    expect(rows.map((r) => r.name)).toEqual(['Toko Offline', 'GoFood']);
    expect(rows[0].perPorsi).toBe(5500);
    expect(rows[1].perPorsi).toBe(22000 - 12500 - 4400 - 1000 - 1900);
  });

  it('urutan mengikuti total untung, bukan margin', () => {
    // Offline margin tinggi tapi sedikit porsi; GoFood margin tipis tapi banyak porsi.
    const mixed = summarizeChannels([
      sale('Toko Offline', { price: 20000, hpp: 10000, qty: 1 }),             // untung 10.000, margin 50%
      sale('GoFood', { price: 20000, hpp: 10000, commission: 0.2, qty: 10 }), // untung 60.000, margin 30%
    ]);
    expect(mixed.map((r) => r.name)).toEqual(['GoFood', 'Toko Offline']);
  });

  it('kanal rugi punya untung negatif', () => {
    const [r] = summarizeChannels([sale('ShopeeFood', { price: 10000, hpp: 9000, commission: 0.3, qty: 1 })]);
    expect(r.untung).toBe(-2000);
    expect(r.margin).toBeLessThan(0);
  });
});
