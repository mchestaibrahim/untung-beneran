import { createClient } from '@supabase/supabase-js';
import { createLocalPreviewClient } from './localPreviewMock.js';

// Kredensial diambil dari environment (.env). JANGAN pernah menaruh service_role
// key di frontend -- hanya anon key yang boleh dipakai di klien.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Pesan jelas supaya cepat ketahuan kalau .env belum diisi.
  console.warn(
    '[Untung Beneran] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diset. Mode preview UI lokal aktif.'
  );
}

export const SUPABASE_URL = supabaseUrl ?? '';
export const SUPABASE_ANON_KEY = supabaseAnonKey ?? '';

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : createLocalPreviewClient();

export { DEMO_CREDENTIALS } from './demo.js';
