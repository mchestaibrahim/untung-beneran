import { supabase } from './supabaseClient.js';
import { KENDALA_OPTIONS, TARGET_OPTIONS } from '../data/surveyQuestions.js';

// Peta fitur: HANYA yang benar-benar ada di aplikasi. Setiap rekomendasi
// yang dihasilkan analisis menunjuk salah satu dari ini, jadi tidak pernah
// menyarankan fitur yang belum dibangun.
export const FEATURES = {
  dompet: {
    key: 'dompet', title: 'Dompet Usaha', to: '/dompet',
    desc: 'Pisahkan uang usaha dan gaji, lihat untung bersih setelah biaya.',
    firstStep: 'Buka Dompet dan catat biaya operasional bulan ini (sewa, gas, listrik).',
  },
  penjualan: {
    key: 'penjualan', title: 'Catat Penjualan', to: '/penjualan',
    desc: 'Rekam penjualan harian untuk tahu produk dan hari yang paling laku.',
    firstStep: 'Catat penjualan beberapa hari terakhir agar analitik mulai terisi.',
  },
  kanal: {
    key: 'kanal', title: 'Kanal Penjualan', to: '/kanal',
    desc: 'Atur komisi, kemasan, dan promo tiap kanal untuk tahu mana paling untung.',
    firstStep: 'Periksa komisi dan biaya kemasan tiap kanal yang kamu pakai.',
  },
  produk: {
    key: 'produk', title: 'Produk & Modal', to: '/produk',
    desc: 'Hitung modal (HPP) per produk dari bahan-bahannya, tetapkan harga yang sehat.',
    firstStep: 'Tambahkan produk utama beserta bahan dan harganya untuk hitung HPP.',
  },
};

// Alasan rekomendasi, dirangkai dari jawaban yang memicunya (bukan teks dummy).
const REASON = {
  dompet: 'Kamu menyebut keuangan sebagai kendala atau ingin menaikkan untung bersih.',
  penjualan: 'Kamu menyebut produk sering tidak terjual atau ingin menambah penjualan.',
  kanal: 'Kamu ingin tahu kanal mana paling untung atau menekan biaya.',
  produk: 'Kamu kesulitan menghitung modal/harga atau ingin pembukuan lebih rapi.',
};

const kendalaFeature = Object.fromEntries(KENDALA_OPTIONS.map((o) => [o.value, o.featureKey]));
const targetFeature = Object.fromEntries(TARGET_OPTIONS.map((o) => [o.value, o.featureKey]));

/**
 * Analisis jawaban survey -> daftar rekomendasi fitur, terurut dari paling
 * relevan. Skor: kendala +2 (masalah nyata lebih berat), target +1. Kalau
 * tak ada sinyal sama sekali, beri rekomendasi default yang masuk akal
 * (Dompet: inti aplikasi) supaya hasil tidak pernah kosong.
 * @returns {Array<{key, title, to, desc, reason, score, firstStep}>}
 */
export function analyzeSurvey(answers = {}) {
  const score = {};
  const bump = (featureKey, by) => {
    if (!featureKey || !FEATURES[featureKey]) return;
    score[featureKey] = (score[featureKey] || 0) + by;
  };

  for (const v of toArray(answers.kendala)) bump(kendalaFeature[v], 2);
  for (const v of toArray(answers.target)) bump(targetFeature[v], 1);

  // Sinyal tambahan dari jawaban lain: stok belum dikelola -> Produk & Modal.
  if (answers.stock_method === 'belum' || answers.stock_method === 'ingatan') bump('produk', 1);

  let ranked = Object.keys(score)
    .sort((a, b) => score[b] - score[a])
    .map((key) => ({ ...FEATURES[key], reason: REASON[key], score: score[key] }));

  if (ranked.length === 0) {
    ranked = [{ ...FEATURES.dompet, reason: 'Inti Untung Beneran: tahu untung bersih dan gaji yang aman diambil.', score: 0 }];
  }
  return ranked;
}

function toArray(v) {
  if (Array.isArray(v)) return v;
  return v == null || v === '' ? [] : [v];
}

/** Survey milik usaha ini, atau null bila belum pernah diisi. */
export async function getSurvey(businessId) {
  const { data, error } = await supabase
    .from('onboarding_surveys')
    .select('*')
    .eq('business_id', businessId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** true bila usaha ini sudah menyelesaikan survey. */
export async function hasCompletedSurvey(businessId) {
  if (!businessId) return false;
  const row = await getSurvey(businessId);
  return Boolean(row?.completed_at);
}

/**
 * Simpan (atau perbarui) jawaban survey + hasil analisis. Idempoten per usaha
 * berkat constraint unik business_id: onConflict memperbarui baris yang ada,
 * jadi "perbarui survey" dari Pengaturan menimpa jawaban lama, bukan menduplikasi.
 */
export async function saveSurvey(businessId, answers) {
  const recommendations = analyzeSurvey(answers);
  const { data, error } = await supabase
    .from('onboarding_surveys')
    .upsert(
      { business_id: businessId, answers, recommendations, completed_at: new Date().toISOString() },
      { onConflict: 'business_id' },
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}
