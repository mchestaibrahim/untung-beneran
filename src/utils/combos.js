// H7: kombinasi produk + kanal yang paling sering dicatat, untuk tombol satu-ketuk di form.
// Hanya kombinasi yang muncul minimal `minCount` kali (transaksi sekali-sekali bukan kebiasaan).
// Seri diurutkan dari yang paling baru muncul (`sales` datang urut terbaru dulu).

/**
 * @param {Array<{product_id: string, sales_channel_id: string}>} sales urut terbaru dulu
 * @returns {Array<{productId: string, channelId: string, count: number}>}
 */
export function topCombos(sales, { limit = 3, minCount = 2 } = {}) {
  const map = new Map();
  (sales || []).forEach((s, i) => {
    if (!s?.product_id || !s?.sales_channel_id) return;
    const key = `${s.product_id}|${s.sales_channel_id}`;
    const c = map.get(key) || { productId: s.product_id, channelId: s.sales_channel_id, count: 0, first: i };
    c.count += 1;
    map.set(key, c);
  });
  return [...map.values()]
    .filter((c) => c.count >= minCount)
    .sort((a, b) => b.count - a.count || a.first - b.first)
    .slice(0, limit)
    .map(({ productId, channelId, count }) => ({ productId, channelId, count }));
}
