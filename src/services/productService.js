import { supabase } from './supabaseClient.js';

/**
 * Harga jual produk di satu kanal. Kalau belum diatur khusus untuk kanal itu,
 * pakai harga dasar produk.
 */
export function priceForChannel(product, channelId) {
  const custom = product?.product_channel_prices?.find((p) => p.sales_channel_id === channelId);
  return custom ? Number(custom.selling_price) : Number(product?.base_price) || 0;
}

/** Daftar produk + bahan + harga per kanal (nested) untuk satu usaha. */
export async function listProducts(businessId) {
  const { data, error } = await supabase
    .from('products')
    .select('*, ingredients(*), product_channel_prices(*)')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createProduct(businessId, { name, base_price = 0, description = null }) {
  const { data, error } = await supabase
    .from('products')
    .insert({ business_id: businessId, name, base_price, description })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateProduct(id, patch) {
  const { data, error } = await supabase.from('products').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Simpan beberapa produk sekaligus dari Smart Product Setup. Tanpa RPC/transaksi
 * DB (ketentuan: tanpa migrasi baru), jadi keamanan "semua atau tidak sama sekali"
 * dijaga di sisi aplikasi: produk yang sudah terbuat dicatat; bila ada yang gagal
 * di tengah, produk yang terlanjur dibuat DIHAPUS lagi (rollback), lalu error
 * dilempar. Hasil akhir: semua tersimpan, atau tidak ada yang tertinggal.
 * @param {string} businessId
 * @param {Array<{name, base_price, description?, ingredients:Array}>} drafts
 * @returns {Promise<Array>} produk yang tersimpan
 */
export async function createProductsBatch(businessId, drafts) {
  const created = [];
  try {
    for (const d of drafts) {
      const prod = await createProduct(businessId, {
        name: d.name, base_price: Number(d.base_price) || 0, description: d.description ?? null,
      });
      created.push(prod);
      await replaceIngredients(prod.id, d.ingredients);
    }
    return created;
  } catch (e) {
    // Rollback: hapus produk yang sudah terbuat (bahannya ikut terhapus lewat
    // ON DELETE CASCADE). Kegagalan pembersihan tidak menutupi error aslinya.
    await Promise.allSettled(created.map((p) => deleteProduct(p.id)));
    throw e;
  }
}

/** Ganti seluruh bahan sebuah produk (hapus lalu insert ulang -- sederhana & konsisten). */
export async function replaceIngredients(productId, ingredients) {
  const { error: delErr } = await supabase.from('ingredients').delete().eq('product_id', productId);
  if (delErr) throw delErr;
  const rows = (ingredients ?? [])
    .filter((i) => i.name)
    .map((i) => ({
      product_id: productId,
      name: i.name,
      price: Number(i.price) || 0,
      quantity_per_serving: Number(i.quantity_per_serving) || 0,
    }));
  if (rows.length === 0) return [];
  const { data, error } = await supabase.from('ingredients').insert(rows).select();
  if (error) throw error;
  return data;
}
