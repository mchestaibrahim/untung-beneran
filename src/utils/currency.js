// Format & parsing Rupiah. Semua nilai uang disimpan sebagai INTEGER rupiah
// (bukan desimal) untuk menghindari galat floating-point.

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

/**
 * Format angka rupiah -> "Rp12.500".
 * @param {number} value jumlah rupiah (integer)
 * @returns {string}
 */
export function formatRupiah(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'Rp0';
  return rupiahFormatter.format(Math.round(n));
}

/**
 * Format angka biasa dengan pemisah ribuan id-ID -> "12.500".
 */
export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('id-ID').format(Math.round(n));
}

/**
 * Format persen dari rasio desimal -> 0.2 menjadi "20%".
 * @param {number} ratio rasio desimal (0.2 = 20%)
 * @param {number} digits jumlah angka desimal
 */
export function formatPercent(ratio, digits = 0) {
  const n = Number(ratio);
  if (!Number.isFinite(n)) return '0%';
  return `${(n * 100).toFixed(digits)}%`;
}

/**
 * Ubah string input user ("12.500", "Rp 12.500", "12500") jadi integer rupiah.
 * @param {string|number} input
 * @returns {number} integer rupiah, 0 jika tidak valid
 */
export function parseRupiah(input) {
  if (typeof input === 'number') return Math.round(input);
  if (input == null) return 0;
  const digits = String(input).replace(/[^0-9]/g, '');
  if (digits === '') return 0;
  return parseInt(digits, 10);
}
