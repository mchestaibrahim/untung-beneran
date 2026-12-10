import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseClient.js';

// Hapus yang tetap terkirim walau tab sedang ditutup. supabase-js memakai fetch biasa, yang
// dibatalkan browser saat halaman dibongkar; fetch dengan `keepalive: true` dibiarkan selesai.
// Sinkron (dipanggil dari pagehide, tidak bisa menunggu getSession()), jadi token sesi dibaca
// langsung dari penyimpanan supabase-js. RLS tetap berlaku: token = pengguna yang sedang login.
// (sendBeacon tidak bisa dipakai: hanya POST dan tidak bisa membawa header Authorization.)

function accessToken() {
  try {
    const raw = JSON.parse(localStorage.getItem(supabase.auth.storageKey));
    return raw?.access_token ?? raw?.currentSession?.access_token ?? null;
  } catch { return null; }
}

/** DELETE satu baris `table` berdasarkan id. Mengembalikan false bila tidak bisa dikirim. */
export function keepaliveDelete(table, id) {
  const token = accessToken();
  if (!token || !SUPABASE_URL) return false;
  try {
    fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      keepalive: true,
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
    }).catch(() => {});
    return true;
  } catch { return false; }
}
