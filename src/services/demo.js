// Kredensial akun demo (dibuat lewat seed). Dipakai tombol "Coba Demo". Modul terpisah dari
// supabaseClient supaya bagian yang hanya perlu mengenali akun demo (banner) tidak ikut memuat Supabase.
// Akun ini dipakai bersama semua pengunjung: siapa pun bisa mengubah datanya, tapi RLS membatasinya
// ke usaha demo saja (lihat supabase/tests/rls_check.sql).
export const DEMO_CREDENTIALS = {
  email: import.meta.env.VITE_DEMO_EMAIL ?? 'demo@untungbeneran.id',
  password: import.meta.env.VITE_DEMO_PASSWORD ?? 'demo12345',
};

export const isDemoUser = (user) => Boolean(user?.email) && user.email.toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase();
