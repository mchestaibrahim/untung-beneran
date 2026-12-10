// Terjemahkan error Supabase / jaringan ke kalimat yang dipahami pemilik warung.
// Pesan teknis mentah (kode Postgres, "JWT expired", "row-level security") tidak pernah ditampilkan.
// Setiap pesan: apa yang terjadi + langkah berikutnya, dalam bahasa biasa.
const NETWORK = /failed to fetch|networkerror|network request failed|load failed|fetch failed/i;
const RULES = [
  [NETWORK, 'Koneksi internet terputus. Periksa sinyal, lalu coba lagi.'],
  [/pgrst116|0 rows|no rows|json object requested, multiple \(or no\) rows/i,
    'Data ini sudah tidak ada, mungkin baru dihapus di perangkat lain. Muat ulang halaman untuk melihat data terbaru.'],
  [/too many requests|rate limit|\b429\b/i, 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar, lalu coba lagi.'],
  [/service unavailable|bad gateway|gateway timeout|\b50[234]\b/i,
    'Server sedang gangguan, bukan karena isianmu. Isian tetap di sini; coba lagi beberapa menit lagi.'],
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
  [/not-null|null value in column|23502/i, 'Ada isian wajib yang masih kosong. Lengkapi dulu, lalu simpan lagi.'],
  [/invalid input syntax|22P02/i, 'Ada isian dengan format yang salah (mis. huruf di kolom angka). Periksa lagi isiannya.'],
  [/value too long|22001/i, 'Ada teks yang terlalu panjang. Persingkat, lalu simpan lagi.'],
  [/check constraint|23514|violates/i, 'Ada angka yang tidak masuk akal. Periksa lagi isiannya.'],
  [/timeout|timed out|57014/i, 'Server lama merespons. Coba lagi sebentar lagi.'],
];

const textOf = (error) => [error?.message, error?.code, error?.details, error?.status].filter(Boolean).join(' ');

/** Gagal karena jaringan (bukan karena isian): layak diberi tombol "Coba lagi". */
export const isNetworkError = (error) => NETWORK.test(textOf(error));

export function friendlyError(error, fallback = 'Ada yang gagal. Coba lagi sebentar lagi.') {
  const text = textOf(error);
  if (!text) return fallback;
  const hit = RULES.find(([pattern]) => pattern.test(text));
  return hit ? hit[1] : fallback;
}
