import { describe, it, expect, vi } from 'vitest';

vi.mock('./supabaseClient.js', () => ({ supabase: {} }));
const { buildSaleUpdate } = await import('./salesService.js');

const SALE = {
  id: 's1', product_id: 'p1', sales_channel_id: 'c1', quantity: 2, selling_price_snapshot: 20000,
  hpp_snapshot: 8000, commission_snapshot: 0.2, packaging_cost_snapshot: 1000, seller_promotion_snapshot: 0,
};
// Harga bahan sudah naik sejak transaksi dicatat (HPP sekarang 9.500).
const P1 = { id: 'p1', ingredients: [{ price: 9500, quantity_per_serving: 1 }] };
const P2 = { id: 'p2', ingredients: [{ price: 3000, quantity_per_serving: 1 }] };
const C1 = { id: 'c1', commission_percentage: 0.3, packaging_cost: 2000, seller_promotion: 500 };
const C2 = { id: 'c2', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 };

describe('buildSaleUpdate', () => {
  it('produk & kanal sama: snapshot biaya lama dipertahankan', () => {
    const row = buildSaleUpdate(SALE, { product: P1, channel: C1, quantity: 3, transactionDate: '2026-12-09', notes: '', sellingPrice: 21000 });
    expect(row).toEqual({ quantity: 3, selling_price_snapshot: 21000, transaction_date: '2026-12-09', notes: null });
  });

  it('kanal diganti: snapshot biaya diambil baru dari kanal & produk', () => {
    const row = buildSaleUpdate(SALE, { product: P1, channel: C2, quantity: 2, transactionDate: '2026-12-09', notes: 'x', sellingPrice: 18000 });
    expect(row).toMatchObject({ sales_channel_id: 'c2', product_id: 'p1', hpp_snapshot: 9500, commission_snapshot: 0, packaging_cost_snapshot: 0, notes: 'x' });
  });

  it('produk diganti: HPP produk baru dipakai', () => {
    const row = buildSaleUpdate(SALE, { product: P2, channel: C1, quantity: 1, transactionDate: '2026-12-09', sellingPrice: 10000 });
    expect(row).toMatchObject({ product_id: 'p2', hpp_snapshot: 3000, commission_snapshot: 0.3, packaging_cost_snapshot: 2000, seller_promotion_snapshot: 500 });
  });
});
