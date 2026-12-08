import { supabase } from './supabaseClient.js';

export async function listChannels(businessId) {
  const { data, error } = await supabase
    .from('sales_channels')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createChannel(businessId, payload) {
  const { data, error } = await supabase
    .from('sales_channels')
    .insert({ business_id: businessId, ...payload })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateChannel(id, patch) {
  const { data, error } = await supabase.from('sales_channels').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteChannel(id) {
  const { error } = await supabase.from('sales_channels').delete().eq('id', id);
  if (error) throw error;
}

/** Harga jual produk per kanal. */
export async function listChannelPrices(productId) {
  const { data, error } = await supabase
    .from('product_channel_prices')
    .select('*')
    .eq('product_id', productId);
  if (error) throw error;
  return data ?? [];
}

/** Simpan/perbarui harga produk untuk satu kanal (upsert). */
export async function upsertChannelPrice(productId, salesChannelId, sellingPrice) {
  const { data, error } = await supabase
    .from('product_channel_prices')
    .upsert(
      { product_id: productId, sales_channel_id: salesChannelId, selling_price: Number(sellingPrice) || 0 },
      { onConflict: 'product_id,sales_channel_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}
