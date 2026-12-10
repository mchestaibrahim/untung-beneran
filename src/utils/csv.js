// Ekspor CSV untuk dibuka di Excel / Google Sheets.
// - Pemisah ";" karena Excel berbahasa Indonesia memakai koma sebagai desimal.
// - Diawali BOM UTF-8 supaya huruf non-ASCII (×, é) tidak rusak di Excel.
// - Teks yang diawali = + - @ diberi awalan ' agar tidak dijalankan sebagai rumus.
//   Angka (tipe number) dibiarkan apa adanya, termasuk untung negatif.

const SEP = ';';

function cell(v) {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * @param {string[]} header
 * @param {Array<Array<string|number|null>>} rows
 * @returns {string} isi CSV lengkap dengan BOM
 */
export function toCsv(header, rows) {
  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(SEP)).join('\r\n') + '\r\n';
}
