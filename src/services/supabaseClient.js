import { createClient } from '@supabase/supabase-js';

// Kredensial diambil dari environment (.env). JANGAN pernah menaruh service_role
// key di frontend -- hanya anon key yang boleh dipakai di klien.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Pesan jelas supaya cepat ketahuan kalau .env belum diisi.
  console.warn(
    '[Untung Beneran] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diset. Salin .env.example ke .env lalu isi.'
  );
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Kredensial akun demo (dibuat lewat seed). Dipakai tombol "Coba Demo".
export const DEMO_CREDENTIALS = {
  email: import.meta.env.VITE_DEMO_EMAIL ?? 'demo@untungbeneran.id',
  password: import.meta.env.VITE_DEMO_PASSWORD ?? 'demo12345',
};
