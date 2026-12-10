import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// Panah ‹ › + tombol bulan yang membuka popover kisi 12 bulan per tahun (bukan <select> bawaan:
// daftar bawaan ikut ukuran huruf judul dan tampilannya beda-beda tiap browser/HP).
// Rentang: bulan berjalan sampai `monthsBack` bulan ke belakang. size="lg": tampil sebagai judul halaman;
// tanpa size: pil filter kecil.
// align="right": panel rata kanan (untuk pemilih yang berada di sisi kanan header).
export default function MonthPicker({
  value, onChange, monthsBack = 12, size = 'md', id = 'month-picker', align = 'left',
}) {
  const max = thisMonth();
  const min = shiftMonth(max, -monthsBack);
  const prev = shiftMonth(value, -1);
  const next = shiftMonth(value, 1);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number(value.slice(0, 4)));
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const gridRef = useRef(null);
  const panelRef = useRef(null);
  const [shift, setShift] = useState(0);

  // Jepit panel ke gutter halaman (16px) supaya tidak menempel/keluar tepi layar di HP sempit.
  useLayoutEffect(() => {
    if (!open || !panelRef.current) { setShift(0); return; }
    const GUTTER = 16;
    const r = panelRef.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    if (r.left < GUTTER) setShift(GUTTER - r.left);
    else if (r.right > vw - GUTTER) setShift(vw - GUTTER - r.right);
  }, [open]);

  const minYear = Number(min.slice(0, 4));
  const maxYear = Number(max.slice(0, 4));
  const keyFor = (m) => `${year}-${String(m + 1).padStart(2, '0')}`;
  const inRange = (k) => k >= min && k <= max;

  // Buka: tampilkan tahun dari bulan terpilih, fokus ke bulan itu.
  const toggle = () => {
    if (!open) setYear(Number(value.slice(0, 4)));
    setOpen((o) => !o);
  };
  useEffect(() => {
    if (!open) return undefined;
    const focusSelected = () => {
      const btn = gridRef.current?.querySelector('[aria-current="true"]:not(:disabled)')
        || gridRef.current?.querySelector('button:not(:disabled)');
      btn?.focus();
    };
    const raf = requestAnimationFrame(focusSelected);
    // Klik di luar / Esc menutup; fokus kembali ke tombol pemicu.
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // Hanya saat panel dibuka (bukan tiap ganti tahun), supaya navigasi panah tidak dilompatkan balik.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = (k) => { onChange(k); setOpen(false); triggerRef.current?.focus(); };

  // Panah di dalam kisi: kiri/kanan ±1 bulan, atas/bawah ±3 (satu baris), lewat batas tahun ikut pindah tahun.
  const onGridKey = (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
    if (!delta) return;
    e.preventDefault();
    const current = document.activeElement?.dataset?.month;
    if (!current) return;
    const target = shiftMonth(current, delta);
    if (!inRange(target)) return;
    const ty = Number(target.slice(0, 4));
    if (ty !== year) setYear(ty);
    requestAnimationFrame(() => gridRef.current?.querySelector(`[data-month="${target}"]`)?.focus());
  };

  const arrow = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-30';
  // L8: dua peran, dua ukuran (lihat DESIGN.md). "lg" = bulan ADALAH judul halaman (Ringkasan);
  // selain itu = filter periode: pil kecil 14px yang sama di Dompet dan Penjualan.
  const trigger = size === 'lg'
    ? 'flex min-h-[44px] items-center gap-2 rounded-lg px-1.5 text-2xl font-bold tracking-[-0.02em] text-ink hover:bg-white'
    : 'flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-semibold text-ink hover:bg-canvas';

  return (
    <div ref={rootRef} className="relative flex items-center gap-0.5">
      <button type="button" className={arrow} disabled={value <= min} onClick={() => onChange(prev)}
        aria-label={`Bulan sebelumnya, ${monthLabel(prev)}`}>
        <ChevronLeft size={20} aria-hidden="true" />
      </button>

      <button ref={triggerRef} id={id} type="button" onClick={toggle} className={trigger}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-panel`}
        aria-label={`Pilih bulan, sekarang ${monthLabel(value)}`}>
        <span className="whitespace-nowrap">{monthLabel(value)}</span>
        <ChevronDown size={size === 'lg' ? 20 : 16} aria-hidden="true"
          className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <button type="button" className={arrow} disabled={value >= max} onClick={() => onChange(next)}
        aria-label={`Bulan berikutnya, ${monthLabel(next)}`}>
        <ChevronRight size={20} aria-hidden="true" />
      </button>

      {open && (
        <div ref={panelRef} id={`${id}-panel`} role="dialog" aria-label="Pilih bulan"
          style={{ maxWidth: 'calc(100vw - 2rem)', translate: shift ? `${shift}px 0` : undefined }}
          className={`ub-pop absolute top-full z-40 mt-2 w-[17.5rem] rounded-2xl border border-line bg-surface p-3 text-ink shadow-card-lg ${
            align === 'right' ? 'right-0 origin-top-right' : 'left-0'}`}>
          <div className="flex items-center justify-between">
            <button type="button" className={arrow} disabled={year <= minYear} onClick={() => setYear((y) => y - 1)}
              aria-label={`Tahun ${year - 1}`}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <p className="text-base font-bold tabular-nums" aria-live="polite">{year}</p>
            <button type="button" className={arrow} disabled={year >= maxYear} onClick={() => setYear((y) => y + 1)}
              aria-label={`Tahun ${year + 1}`}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div ref={gridRef} className="mt-1 grid grid-cols-3 gap-1.5" onKeyDown={onGridKey}>
            {SHORT.map((label, m) => {
              const k = keyFor(m);
              const selected = k === value;
              const isNow = k === max;
              const disabled = !inRange(k);
              return (
                <button key={k} type="button" data-month={k} disabled={disabled} onClick={() => pick(k)}
                  aria-current={selected ? 'true' : undefined}
                  aria-label={`${monthLabel(k)}${isNow ? ', bulan berjalan' : ''}${disabled ? ', di luar rentang' : ''}`}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                    selected ? 'bg-ink text-white'
                      : disabled ? 'cursor-not-allowed text-muted/40'
                        : 'text-ink hover:bg-canvas'
                  } ${isNow && !selected ? 'ring-2 ring-inset ring-brand/60' : ''}`}>
                  {label}
                </button>
              );
            })}
          </div>
          {value !== max && (
            <button type="button" onClick={() => pick(max)}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-semibold text-brand hover:bg-canvas">
              Ke bulan berjalan ({monthLabel(max)})
            </button>
          )}
        </div>
      )}
    </div>
  );
}
