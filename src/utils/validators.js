// Validasi input finansial. Mengembalikan { valid: boolean, message: string }.

/**
 * Parse angka dengan toleransi koma desimal Indonesia ("12,5" -> 12.5).
 * Mengembalikan NaN untuk input yang bukan angka, sehingga pemanggil bisa
 * menolaknya dengan pesan jelas alih-alih menol-kannya diam-diam (F13).
 */
export function parseDecimal(value) {
  if (typeof value === 'number') return value;
  const s = String(value ?? '').trim().replace(',', '.');
  if (s === '') return NaN;
  return Number(s);
}

/** Angka rupiah tak boleh negatif dan harus angka valid. */
export function validateRupiah(value, { field = 'Nilai', allowZero = true } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return { valid: false, message: `${field} harus berupa angka.` };
  if (n < 0) return { valid: false, message: `${field} tidak boleh negatif.` };
  if (!allowZero && n === 0) return { valid: false, message: `${field} tidak boleh nol.` };
  return { valid: true, message: '' };
}

/** Persentase (0..100 dalam bentuk persen, mis. input "20" = 20%). */
export function validatePercentInput(value, { field = 'Persentase' } = {}) {
  const n = parseDecimal(value);
  if (!Number.isFinite(n)) return { valid: false, message: `${field} harus berupa angka.` };
  if (n < 0 || n > 100) return { valid: false, message: `${field} harus antara 0 dan 100.` };
  return { valid: true, message: '' };
}

/** Komisi + target margin tidak boleh >= 100% (bikin harga minimum mustahil). */
export function validateCommissionAndMargin(commissionPct, targetMarginPct) {
  const c = Number(commissionPct) || 0;
  const m = Number(targetMarginPct) || 0;
  if (c + m >= 100) {
    return {
      valid: false,
      message: 'Komisi + target margin tidak boleh 100% atau lebih. Turunkan target margin.',
    };
  }
  return { valid: true, message: '' };
}

/** Alokasi dompet: cadangan + gaji tidak boleh > 100%. */
export function validateWalletAllocation(reservePct, salaryPct) {
  const r = parseDecimal(reservePct) || 0;
  const s = parseDecimal(salaryPct) || 0;
  if (r + s > 100) {
    return { valid: false, message: 'Dana cadangan + gaji pemilik tidak boleh lebih dari 100%.' };
  }
  if (r < 0 || s < 0) {
    return { valid: false, message: 'Persentase tidak boleh negatif.' };
  }
  return { valid: true, message: '' };
}

/** Email sederhana. */
export function validateEmail(value) {
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));
  return { valid: ok, message: ok ? '' : 'Format email tidak valid.' };
}

/** Password minimal 6 karakter (Supabase default). */
export function validatePassword(value) {
  const ok = String(value || '').length >= 6;
  return { valid: ok, message: ok ? '' : 'Kata sandi minimal 6 karakter.' };
}

/**
 * Batasi satu persentase alokasi supaya jumlahnya dengan `other` tidak lewat 100.
 * Kosong tetap kosong (pengguna sedang menghapus untuk mengetik ulang).
 * onLimit(true) dipanggil saat angka dipotong, untuk menampilkan penjelasan.
 */
export function clampShare(value, other, onLimit = () => {}) {
  if (value === '') { onLimit(false); return ''; }
  const parsed = parseDecimal(value);
  // Bukan angka (mis. "12,abc"): pertahankan ketikan apa adanya, jangan menol-kan
  // diam-diam. validatePercentInput di saveWallet yang menolak dengan pesan jelas (F13).
  if (!Number.isFinite(parsed)) { onLimit(false); return value; }
  const max = Math.max(0, 100 - (parseDecimal(other) || 0));
  const n = Math.max(0, parsed);
  onLimit(n > max);
  return n > max ? max : value;
}

/** Kuantitas penjualan harus integer positif. */
export function validateQuantity(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    return { valid: false, message: 'Jumlah harus bilangan bulat lebih dari 0.' };
  }
  return { valid: true, message: '' };
}
