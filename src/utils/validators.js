// Validasi input finansial. Mengembalikan { valid: boolean, message: string }.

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
  const n = Number(value);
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
  const r = Number(reservePct) || 0;
  const s = Number(salaryPct) || 0;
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

/** Kuantitas penjualan harus integer positif. */
export function validateQuantity(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    return { valid: false, message: 'Jumlah harus bilangan bulat lebih dari 0.' };
  }
  return { valid: true, message: '' };
}
