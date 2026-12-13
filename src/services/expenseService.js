import { supabase } from './supabaseClient.js';
import { currentPeriod, toLocalISODate } from '../utils/date.js';

// Kategori preset biaya operasional. Nilai 'lainnya' menampung yang lain.
// `value` harus cocok dengan CHECK constraint di migrasi 0007.
export const EXPENSE_CATEGORIES = [
  { value: 'sewa', label: 'Sewa' },
  { value: 'gas', label: 'Gas' },
  { value: 'listrik', label: 'Listrik' },
  { value: 'upah', label: 'Upah Karyawan' },
  { value: 'lainnya', label: 'Lainnya' },
];

const LABEL = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.value, c.label]));
export const expenseCategoryLabel = (value) => LABEL[value] ?? 'Lainnya';

/** Daftar biaya operasional satu periode, terbaru dulu. */
export async function listExpenses(businessId, period = currentPeriod()) {
  const { data, error } = await supabase
    .from('operating_expenses')
    .select('*')
    .eq('business_id', businessId)
    .gte('expense_date', period.start)
    .lte('expense_date', period.end)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Tambah satu biaya operasional. */
export async function addExpense(businessId, { amount, category, date, isRecurring, notes } = {}) {
  const { data, error } = await supabase
    .from('operating_expenses')
    .insert({
      business_id: businessId,
      amount: Math.round(Number(amount)),
      category,
      expense_date: date || toLocalISODate(),
      is_recurring: Boolean(isRecurring),
      notes: notes?.trim() || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Hapus satu biaya operasional. */
export async function deleteExpense(id) {
  const { error } = await supabase.from('operating_expenses').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Salin biaya "tiap bulan" dari bulan lalu ke bulan tujuan (atomik, idempoten
 * di server). Mengembalikan baris yang baru dibuat; kosong berarti tidak ada
 * yang perlu disalin (belum ada yang berulang, atau semua sudah ada).
 */
export async function copyRecurringExpenses(businessId, { fromMonth, toMonth } = {}) {
  const { data, error } = await supabase.rpc('copy_recurring_expenses', {
    p_business_id: businessId,
    p_from_month: fromMonth,
    p_to_month: toMonth,
  });
  if (error) throw error;
  return data ?? [];
}
