import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { currentPeriod, formatMonthYear } from '../../utils/date.js';

// Bulan dipakai sebagai kunci "YYYY-MM". Label selalu bahasa Indonesia (formatMonthYear id-ID),
// tidak bergantung pada bahasa browser seperti <input type="month">.
const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const thisMonth = () => keyOf(new Date());
export const shiftMonth = (key, delta) => {
  const [y, m] = key.split('-').map(Number);
  return keyOf(new Date(y, m - 1 + delta, 1));
};
export const periodOfMonth = (key) => {
  const [y, m] = key.split('-').map(Number);
  return currentPeriod(new Date(y, m - 1, 1));
};
export const monthLabel = (key) => formatMonthYear(`${key}-01`);
/** "Desember 2026" -> "Desember" (untuk kalimat pendek seperti "vs November"). */
export const monthName = (key) => monthLabel(key).split(' ')[0];

// Panah ‹ › + daftar bulan (bulan berjalan sampai `monthsBack` bulan ke belakang).
// size="lg": tampil sebagai judul halaman (teks besar, tanpa kotak).
export default function MonthPicker({ value, onChange, monthsBack = 12, size = 'md', id = 'month-picker' }) {
  const max = thisMonth();
  const options = Array.from({ length: monthsBack + 1 }, (_, i) => shiftMonth(max, -i));
  const min = options[options.length - 1];
  const prev = shiftMonth(value, -1);
  const next = shiftMonth(value, 1);
  const arrow = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-30';
  const select = size === 'lg'
    ? 'cursor-pointer appearance-none rounded-lg bg-transparent py-1 pl-1 pr-8 text-2xl font-bold tracking-[-0.02em] text-ink hover:bg-white focus-visible:bg-white'
    : 'ub-input w-auto cursor-pointer appearance-none py-2 pr-9 font-semibold';

  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={arrow} disabled={value <= min} onClick={() => onChange(prev)}
        aria-label={`Bulan sebelumnya, ${monthLabel(prev)}`}>
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <div className="relative">
        <label htmlFor={id} className="sr-only">Pilih bulan</label>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={select}>
          {options.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
        </select>
        <ChevronDown size={size === 'lg' ? 20 : 16} aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted" />
      </div>
      <button type="button" className={arrow} disabled={value >= max} onClick={() => onChange(next)}
        aria-label={`Bulan berikutnya, ${monthLabel(next)}`}>
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
