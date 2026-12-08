import { supabase } from './supabaseClient.js';

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return data.subscription;
}

/** Terjemahkan error Supabase Auth ke pesan ramah bahasa Indonesia. */
export function friendlyAuthError(error) {
  const msg = String(error?.message || '').toLowerCase();
  if (msg.includes('invalid login')) return 'Email atau kata sandi salah.';
  if (msg.includes('already registered') || msg.includes('user already')) return 'Email ini sudah terdaftar. Coba masuk.';
  if (msg.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk kamu.';
  if (msg.includes('password')) return 'Kata sandi tidak memenuhi syarat (minimal 6 karakter).';
  if (msg.includes('rate limit')) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  return error?.message || 'Terjadi kesalahan. Coba lagi.';
}
