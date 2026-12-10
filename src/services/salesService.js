import { supabase } from './supabaseClient.js';
import { calculateHPP } from '../utils/calculations.js';
import { toLocalISODate } from '../utils/date.js';

/**
 * Catat transaksi penjualan. Menyimpan SNAPSHOT biaya saat transaksi
 * supaya riwayat tetap akurat walau harga/HPP berubah nanti.
 */
export async function createSale(businessId, fields) {
  const { data, error } = await supabase.from('sales').insert(buildSaleRow(businessId, fields)).select().single();
  if (error) throw error;
  return data;
}

/**
 * L7: simpan banyak penjualan dalam SATU transaksi lewat RPC create_sales_batch (migrasi 0006).
 * Gagal = tidak ada baris yang tersimpan. Snapshot dibentuk dengan buildSaleRow, sama seperti createSale.
 */
export async function createSalesBatch(businessId, entries) {
  const rows = entries.map((e) => {
    const { business_id: _b, ...row } = buildSaleRow(businessId, e);
    return row;
  });
  const { data, error } = await supabase.rpc('create_sales_batch', { p_business_id: businessId, p_rows: rows });
  if (error) throw error;
  return data ?? [];
}

/** Satu baris tabel sales dengan snapshot biaya saat ini (harga kanal, komisi, kemasan, promo, HPP). */
export function buildSaleRow(businessId, { product, channel, quantity, transactionDate, notes, sellingPrice }) {
  const hpp = calculateHPP(product.ingredients ?? []);
  return {
    business_id: businessId,
    product_id: product.id,
    sales_channel_id: channel.id,
    quantity: Number(quantity) || 1,
    selling_price_snapshot: Number(sellingPrice) || product.base_price || 0,
    commission_snapshot: Number(channel.commission_percentage) || 0,
    packaging_cost_snapshot: Number(channel.packaging_cost) || 0,
    seller_promotion_snapshot: Number(channel.seller_promotion) || 0,
    hpp_snapshot: hpp,
    transaction_date: transactionDate || toLocalISODate(),
    notes: notes || null,
  };
}

/**
 * H3: ubah transaksi yang sudah tercatat. Produk & kanal sama -> snapshot biaya lama dipertahankan
 * (membetulkan jumlah tidak boleh diam-diam memakai harga bahan hari ini). Produk/kanal diganti ->
 * snapshot diambil baru dari produk/kanal itu, sama seperti createSale.
 */
export function buildSaleUpdate(sale, { product, channel, quantity, transactionDate, notes, sellingPrice }) {
  const row = {
    quantity: Number(quantity) || 1,
    selling_price_snapshot: Number(sellingPrice) || 0,
    transaction_date: transactionDate,
    notes: notes || null,
  };
  if (product.id !== sale.product_id || channel.id !== sale.sales_channel_id) {
    Object.assign(row, {
      product_id: product.id,
      sales_channel_id: channel.id,
      hpp_snapshot: calculateHPP(product.ingredients ?? []),
      commission_snapshot: Number(channel.commission_percentage) || 0,
      packaging_cost_snapshot: Number(channel.packaging_cost) || 0,
      seller_promotion_snapshot: Number(channel.seller_promotion) || 0,
    });
  }
  return row;
}

export async function updateSale(sale, fields) {
  const { data, error } = await supabase.from('sales').update(buildSaleUpdate(sale, fields)).eq('id', sale.id).select().single();
  if (error) throw error;
  return data;
}

/** Riwayat transaksi + nama produk/kanal (join). */
export async function listSales(businessId, { from, to, channelId, search } = {}) {
  let q = supabase
    .from('sales')
    .select('*, products(name), sales_channels(name)')
    .eq('business_id', businessId)
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (from) q = q.gte('transaction_date', from);
  if (to) q = q.lte('transaction_date', to);
  if (channelId) q = q.eq('sales_channel_id', channelId);

  const { data, error } = await q;
  if (error) throw error;
  let rows = data ?? [];
  if (search) {
    const s = search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.products?.name?.toLowerCase().includes(s) ||
        r.sales_channels?.name?.toLowerCase().includes(s) ||
        r.notes?.toLowerCase().includes(s)
    );
  }
  return rows;
}

export async function deleteSale(id) {
  const { error } = await supabase.from('sales').delete().eq('id', id);
  if (error) throw error;
}

/** Untung bersih satu baris transaksi (dari snapshot). */
export function saleNetProfit(sale) {
  const commission = Math.round((Number(sale.commission_snapshot) || 0) * (Number(sale.selling_price_snapshot) || 0));
  const perUnit =
    (Number(sale.selling_price_snapshot) || 0) -
    (Number(sale.hpp_snapshot) || 0) -
    commission -
    (Number(sale.packaging_cost_snapshot) || 0) -
    (Number(sale.seller_promotion_snapshot) || 0);
  return perUnit * (Number(sale.quantity) || 0);
}

/** Omzet kotor satu baris. */
export function saleGrossRevenue(sale) {
  return (Number(sale.selling_price_snapshot) || 0) * (Number(sale.quantity) || 0);
}
