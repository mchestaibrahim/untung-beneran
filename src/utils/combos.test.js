import { describe, it, expect } from 'vitest';
import { topCombos } from './combos.js';

const s = (p, c) => ({ product_id: p, sales_channel_id: c });

describe('topCombos', () => {
  it('mengurutkan dari yang paling sering, maksimal 3', () => {
    const sales = [s('a', 'go'), s('b', 'go'), s('a', 'go'), s('c', 'off'), s('b', 'go'), s('a', 'go'),
      s('c', 'off'), s('d', 'grab'), s('d', 'grab')];
    expect(topCombos(sales)).toEqual([
      { productId: 'a', channelId: 'go', count: 3 },
      { productId: 'b', channelId: 'go', count: 2 },
      { productId: 'c', channelId: 'off', count: 2 },
    ]);
  });

  it('mengabaikan kombinasi yang baru sekali muncul', () => {
    expect(topCombos([s('a', 'go'), s('b', 'off')])).toEqual([]);
  });

  it('seri: yang muncul paling baru menang', () => {
    const sales = [s('x', 'go'), s('y', 'go'), s('y', 'go'), s('x', 'go')];
    expect(topCombos(sales).map((c) => c.productId)).toEqual(['x', 'y']);
  });

  it('aman untuk data kosong atau baris tanpa produk/kanal (produk terhapus)', () => {
    expect(topCombos(undefined)).toEqual([]);
    expect(topCombos([{ product_id: null, sales_channel_id: 'go' }, { product_id: null, sales_channel_id: 'go' }])).toEqual([]);
  });
});
