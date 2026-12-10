import { formatRupiah } from '../../utils/currency.js';

// H4: satu komponen untuk angka uang. Selalu tabular-nums supaya digit sejajar.
// `signed`: warna mengikuti tanda (untung = profit, rugi = loss), jadi tidak ada
// lagi `x >= 0 ? 'text-profit' : 'text-loss'` yang ditulis ulang di tiap halaman.
// `abs`: tampilkan tanpa tanda minus (dipakai bila kata "Rugi" sudah tertulis di dekatnya).
export default function Money({ value, signed = false, abs = false, as: Tag = 'span', className = '' }) {
  const n = Number(value) || 0;
  const tone = signed ? (n < 0 ? 'text-loss' : 'text-profit') : '';
  return <Tag className={`tabular-nums ${tone} ${className}`.trim()}>{formatRupiah(abs ? Math.abs(n) : n)}</Tag>;
}
