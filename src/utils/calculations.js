// Logika bisnis inti Untung Beneran.
// Semua nilai uang = INTEGER rupiah. Persentase komisi/margin = DESIMAL (0.2 = 20%).
// Fungsi-fungsi ini murni (pure) dan reusable -- dipakai frontend & bisa dicocokkan
// dengan RPC Supabase. Tidak ada efek samping, tidak baca DB.

/**
 * HPP (Harga Pokok Produksi) per porsi = jumlah (harga bahan x jumlah pakai).
 * @param {Array<{price:number, quantity_per_serving:number}>} ingredients
 * @returns {number} integer rupiah
 */
export function calculateHPP(ingredients) {
  if (!Array.isArray(ingredients)) return 0;
  const total = ingredients.reduce((sum, ing) => {
    const price = Number(ing?.price) || 0;
    const qty = Number(ing?.quantity_per_serving) || 0;
    return sum + price * qty;
  }, 0);
  return Math.round(total);
}

/**
 * Untung bersih per porsi di satu kanal.
 * Net = Harga Jual - HPP - (Komisi x Harga Jual) - Ongkos Kemasan - Promo Seller
 * @param {object} p
 * @param {number} p.sellingPrice  harga jual (rupiah)
 * @param {number} p.hpp           modal per porsi (rupiah)
 * @param {number} p.commissionRate komisi desimal (0.2 = 20%)
 * @param {number} p.packagingCost  ongkos kemasan (rupiah)
 * @param {number} p.sellerPromotion promo ditanggung seller (rupiah)
 * @returns {number} integer rupiah (boleh negatif = rugi)
 */
export function calculateChannelProfit({
  sellingPrice = 0,
  hpp = 0,
  commissionRate = 0,
  packagingCost = 0,
  sellerPromotion = 0,
}) {
  const price = Number(sellingPrice) || 0;
  const rate = clampRate(commissionRate);
  const commission = price * rate;
  const net = price - (Number(hpp) || 0) - commission - (Number(packagingCost) || 0) - (Number(sellerPromotion) || 0);
  return Math.round(net);
}

/**
 * Margin untung = untung bersih / harga jual, sebagai desimal.
 * @returns {number} desimal (0.2 = 20%). 0 jika harga jual <= 0.
 */
export function calculateProfitMargin(netProfit, sellingPrice) {
  const price = Number(sellingPrice) || 0;
  if (price <= 0) return 0;
  return (Number(netProfit) || 0) / price;
}

/**
 * Harga jual minimum untuk mencapai target margin tertentu.
 * HargaMin = (HPP + Kemasan + Promo) / (1 - Komisi - TargetMargin)
 * @param {object} p
 * @param {number} p.hpp
 * @param {number} p.packagingCost
 * @param {number} p.sellerPromotion
 * @param {number} p.commissionRate  desimal
 * @param {number} p.targetMargin    desimal (default 0.2)
 * @returns {number|null} integer rupiah, atau null jika penyebut <= 0 (target tak tercapai)
 */
export function calculateMinimumSellingPrice({
  hpp = 0,
  packagingCost = 0,
  sellerPromotion = 0,
  commissionRate = 0,
  targetMargin = 0.2,
}) {
  const biaya = (Number(hpp) || 0) + (Number(packagingCost) || 0) + (Number(sellerPromotion) || 0);
  const rate = clampRate(commissionRate);
  const margin = clampRate(targetMargin);
  const denom = 1 - rate - margin;
  if (denom <= 0) return null; // komisi + target margin >= 100% -> mustahil
  return Math.round(biaya / denom);
}

/**
 * Alokasi dompet usaha dari untung bersih total.
 * @param {number} netProfit total untung bersih periode (rupiah)
 * @param {number} reservePct persentase dana cadangan desimal (default 0.1)
 * @param {number} salaryPct  persentase gaji pemilik desimal (default 0.5)
 * @returns {{reserve:number, salary:number, remaining:number}} integer rupiah
 */
export function calculateWalletAllocation(netProfit, reservePct = 0.1, salaryPct = 0.5) {
  const net = Math.max(0, Math.round(Number(netProfit) || 0)); // alokasi tak pernah dari angka negatif
  const r = clampRate(reservePct);
  const s = clampRate(salaryPct);
  const reserve = Math.round(net * r);
  const salary = Math.round(net * s);
  const remaining = net - reserve - salary; // sisa = selalu konsisten, tak ada rupiah hilang
  return { reserve, salary, remaining: Math.max(0, remaining) };
}

/**
 * Gaji aman yang masih bisa diambil.
 * = Alokasi Gaji - Total Penarikan periode yang sama. Tak pernah negatif.
 * Jika untung bersih <= 0, gaji aman = 0.
 * @param {number} netProfit
 * @param {number} salaryPct desimal
 * @param {number} totalWithdrawals total penarikan periode (rupiah)
 * @returns {number} integer rupiah >= 0
 */
export function calculateSafeSalary(netProfit, salaryPct, totalWithdrawals = 0) {
  const net = Number(netProfit) || 0;
  if (net <= 0) return 0;
  const salaryAllocation = Math.round(net * clampRate(salaryPct));
  const safe = salaryAllocation - (Number(totalWithdrawals) || 0);
  return Math.max(0, Math.round(safe));
}

/**
 * Status kesehatan usaha berdasarkan margin.
 * Hijau >= 20%, Kuning 10-20%, Merah < 10%.
 * @param {number} marginRatio desimal
 * @returns {'sehat'|'waspada'|'bahaya'}
 */
export function businessHealth(marginRatio) {
  const m = Number(marginRatio) || 0;
  if (m >= 0.2) return 'sehat';
  if (m >= 0.1) return 'waspada';
  return 'bahaya';
}

// Jaga rate tetap di rentang 0..1 (hindari input persen yang salah/ekstrem).
function clampRate(rate) {
  const r = Number(rate) || 0;
  if (r < 0) return 0;
  if (r > 1) return 1;
  return r;
}
