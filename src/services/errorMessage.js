// Terjemahkan error Supabase / jaringan ke kalimat yang dipahami pemilik warung.
// Pesan teknis mentah (kode Postgres, "JWT expired", "row-level security") tidak pernah ditampilkan.
const RULES = [
  [/failed to fetch|networkerror|network request failed|load failed|fetch failed/i,
    'Koneksi internet terputus. Periksa sinyal, lalu coba lagi.'],
  [/jwt|refresh token|session (?:expired|not found)|not authenticated/i,
    'Sesi kamu sudah habis. Silakan masuk lagi.'],
  [/melebihi gaji aman/i,
    'Jumlahnya melebihi gaji aman bulan ini. Muat ulang halaman untuk melihat angka terbaru.'],
  [/penarikan harus lebih dari 0/i, 'Jumlah gaji yang diambil harus lebih dari Rp 0.'],
  [/akses ditolak|row-level security|permission denied|42501/i,
    'Kamu tidak punya akses ke data ini. Coba keluar lalu masuk lagi.'],
  [/duplicate key|23505|already exists/i, 'Nama ini sudah dipakai. Pakai nama lain.'],
  [/foreign key|23503|still referenced/i,
    'Data ini masih dipakai di catatan lain, jadi belum bisa dihapus.'],
  [/check constraint|23514|violates/i, 'Ada angka yang tidak masuk akal. Periksa lagi isiannya.'],
  [/timeout|timed out|57014/i, 'Server lama merespons. Coba lagi sebentar lagi.'],
];

export function friendlyError(error, fallback = 'Ada yang gagal. Coba lagi sebentar lagi.') {
  const text = [error?.message, error?.code, error?.details].filter(Boolean).join(' ');
  if (!text) return fallback;
  const hit = RULES.find(([pattern]) => pattern.test(text));
  return hit ? hit[1] : fallback;
}
