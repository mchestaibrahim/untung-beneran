import { describe, it, expect, vi } from 'vitest';

const rpc = vi.fn();
vi.mock('./supabaseClient.js', () => ({ supabase: { rpc: (...a) => rpc(...a) }, DEMO_CREDENTIALS: {} }));
const { createSalesBatch, buildSaleRow } = await import('./salesService.js');

const product = { id: 'p1', base_price: 20000, ingredients: [{ name: 'Ayam', price: 9000, quantity_per_serving: 1 }] };
const channel = { id: 'c2', commission_percentage: 0.2, packaging_cost: 1000, seller_promotion: 500 };

describe('createSalesBatch (L7)', () => {
  it('satu panggilan RPC create_sales_batch; tiap baris = snapshot yang sama dengan createSale', async () => {
    rpc.mockResolvedValue({ data: [{ id: 's1' }], error: null });
    const fields = { product, channel, quantity: 3, transactionDate: '2026-12-10', sellingPrice: 22000 };
    await createSalesBatch('b1', [fields]);

    expect(rpc).toHaveBeenCalledTimes(1);
    const [name, args] = rpc.mock.calls[0];
    expect(name).toBe('create_sales_batch');
    expect(args.p_business_id).toBe('b1');
    const { business_id: _b, ...expected } = buildSaleRow('b1', fields);
    expect(args.p_rows).toEqual([expected]);
    expect(args.p_rows[0]).not.toHaveProperty('business_id'); // usaha hanya dari parameter, dicek server
  });

  it('error server dilempar (klien tidak menganggap sebagian tersimpan)', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Produk atau kanal tidak ditemukan di usaha ini' } });
    await expect(createSalesBatch('b1', [{ product, channel, quantity: 1 }])).rejects.toMatchObject({ message: expect.stringContaining('Produk') });
  });
});
