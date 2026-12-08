import { supabase } from './supabaseClient.js';

const DEFAULT_CHANNELS = [
  { name: 'Toko Offline', commission_percentage: 0, packaging_cost: 0, seller_promotion: 0 },
  { name: 'GoFood', commission_percentage: 0.2, packaging_cost: 1000, seller_promotion: 0 },
  { name: 'GrabFood', commission_percentage: 0.2, packaging_cost: 1000, seller_promotion: 0 },
  { name: 'ShopeeFood', commission_percentage: 0.18, packaging_cost: 1000, seller_promotion: 0 },
  { name: 'Shopee', commission_percentage: 0.08, packaging_cost: 1500, seller_promotion: 0 },
];

/** Ambil usaha milik user yang login (null bila belum onboarding). */
export async function getBusiness() {
  const { data, error } = await supabase.from('businesses').select('*').maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Buat usaha + kanal awal (dipakai onboarding).
 * @param {{businessName:string, reservePct:number, salaryPct:number, channels?:string[]}} input
 */
export async function createBusiness({ businessName, reservePct = 0.1, salaryPct = 0.5, channels }) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (!userId) throw new Error('Belum login.');

  const { data: biz, error } = await supabase
    .from('businesses')
    .insert({
      user_id: userId,
      business_name: businessName,
      reserve_percentage: reservePct,
      salary_percentage: salaryPct,
    })
    .select()
    .single();
  if (error) throw error;

  const picked = channels && channels.length
    ? DEFAULT_CHANNELS.filter((c) => channels.includes(c.name))
    : DEFAULT_CHANNELS;
  const rows = picked.map((c) => ({ ...c, business_id: biz.id }));
  if (rows.length) {
    const { error: chErr } = await supabase.from('sales_channels').insert(rows);
    if (chErr) throw chErr;
  }
  return biz;
}

export async function updateBusiness(id, patch) {
  const { data, error } = await supabase.from('businesses').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export { DEFAULT_CHANNELS };
