import { supabase } from './supabaseClient.js';
import { currentPeriod, toLocalISODate } from '../utils/date.js';

export { currentPeriod };

/** Ringkasan dompet via RPC server (perhitungan sensitif dilakukan di DB). */
export async function getWalletSummary(businessId, period = currentPeriod()) {
  const { data, error } = await supabase.rpc('wallet_summary', {
    p_business_id: businessId,
    p_period_start: period.start,
    p_period_end: period.end,
  });
  if (error) throw error;
  // RPC mengembalikan satu baris
  return Array.isArray(data) ? data[0] : data;
}

/** Penarikan gaji atomik via RPC (menolak bila melebihi gaji aman). */
export async function withdrawSalary(businessId, amount, { date, notes } = {}) {
  const { data, error } = await supabase.rpc('withdraw_salary', {
    p_business_id: businessId,
    p_amount: Number(amount),
    p_date: date || toLocalISODate(),
    p_notes: notes || null,
  });
  if (error) throw error;
  return data;
}

export async function listWithdrawals(businessId, period = currentPeriod()) {
  const { data, error } = await supabase
    .from('salary_withdrawals')
    .select('*')
    .eq('business_id', businessId)
    .gte('withdrawal_date', period.start)
    .lte('withdrawal_date', period.end)
    .order('withdrawal_date', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
