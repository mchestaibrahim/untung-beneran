import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, X } from 'lucide-react';
import { toLocalISODate, shiftDay, calendarWeeks, formatMonthYear } from '../../utils/date.js';

// H2: pemilih tanggal pengganti <input type="date">, yang tampil dd/mm/yyyy atau mm/dd/yyyy
// mengikuti bahasa browser. Label selalu bahasa Indonesia ("Kamis, 10 Des 2026"), kalender Senin dulu.
// Pola sama dengan MonthPicker: tombol pemicu + popover, Esc/klik di luar menutup, fokus kembali.
//
// Nama tombol disusun sendiri (`label`, lalu tanggalnya): <label for> pada tombol akan MENGGANTI
// nama tombol, sehingga pembaca layar hanya membaca "Tanggal" tanpa tanggalnya.

const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const DOW_LONG = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const toDate = (iso) => new Date(`${iso}T00:00:00`);
export const formatPickerDate = (iso) => toDate(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
const formatFull = (iso) => toDate(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function DatePicker({
  id, label, value, onChange, min, max, placeholder = 'Pilih tanggal', clearable = false,
  invalid = false, describedBy, size = 'md', inline = false,
}) {
  // inline: kalender terbuka di bawah tombol, ikut alur halaman. Dipakai di dalam form yang isinya
  // digulir (overflow), karena popover absolut akan terpotong oleh wadah yang menggulir.
  const today = toLocalISODate();
  const [open, setOpen] = useState(false);
  const base = value || (max && max < today ? max : today);
  const [view, setView] = useState(() => base.slice(0, 7)); // "YYYY-MM"
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const gridRef = useRef(null);
  const panelRef = useRef(null);
  const [shift, setShift] = useState(0);

  const inRange = (iso) => (!min || iso >= min) && (!max || iso <= max);
  const [vy, vm] = view.split('-').map(Number);
  const weeks = calendarWeeks(vy, vm - 1);
  const prevView = toLocalISODate(new Date(vy, vm - 2, 1)).slice(0, 7);
  const nextView = toLocalISODate(new Date(vy, vm, 1)).slice(0, 7);

  // Jepit panel ke gutter halaman (16px), sama seperti MonthPicker.
  useLayoutEffect(() => {
    if (!open || inline || !panelRef.current) { setShift(0); return; }
    const GUTTER = 16;
    const r = panelRef.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    if (r.left < GUTTER) setShift(GUTTER - r.left);
    else if (r.right > vw - GUTTER) setShift(vw - GUTTER - r.right);
  }, [open]);

  const focusDay = (iso) => requestAnimationFrame(() => gridRef.current?.querySelector(`[data-day="${iso}"]`)?.focus());

  useEffect(() => {
    if (!open) return undefined;
    const raf = requestAnimationFrame(() => {
      const btn = gridRef.current?.querySelector('[data-selected="true"]:not(:disabled)')
        || gridRef.current?.querySelector('[data-today="true"]:not(:disabled)')
        || gridRef.current?.querySelector('button:not(:disabled)');
      btn?.focus();
    });
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('mousedown', onDown); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggle = () => {
    if (!open) setView(base.slice(0, 7));
    setOpen((o) => !o);
  };
  const close = () => { setOpen(false); triggerRef.current?.focus(); };
  const pick = (iso) => { onChange(iso); close(); };

  // Esc ditangani di sini dan dihentikan, supaya form/dialog di belakangnya (useDialog, yang
  // mendengarkan di document) tidak ikut tertutup.
  const onRootKey = (e) => {
    if (e.key === 'Escape' && open) { e.stopPropagation(); close(); }
  };

  // Panah ±1 hari / ±7 hari, PageUp/PageDown ±1 bulan. Lewat batas bulan: tampilan ikut pindah.
  const onGridKey = (e) => {
    const cur = document.activeElement?.dataset?.day;
    if (!cur) return;
    let target = null;
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (d) target = shiftDay(cur, d);
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      const t = toDate(cur);
      const m = t.getMonth() + (e.key === 'PageUp' ? -1 : 1);
      const last = new Date(t.getFullYear(), m + 1, 0).getDate();
      target = toLocalISODate(new Date(t.getFullYear(), m, Math.min(t.getDate(), last)));
    }
    if (!target) return;
    e.preventDefault();
    if (!inRange(target)) return;
    if (target.slice(0, 7) !== view) setView(target.slice(0, 7));
    focusDay(target);
  };

  const arrow = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-30';
  const shown = value ? `${value === today ? 'Hari ini, ' : ''}${formatPickerDate(value)}` : placeholder;

  return (
    <div ref={rootRef} className="relative" onKeyDown={onRootKey}>
      <div className="relative">
        <button ref={triggerRef} id={id} type="button" onClick={toggle}
          aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-panel`}
          aria-label={`${label}, ${value ? formatFull(value) : 'belum dipilih'}`}
          aria-invalid={invalid || undefined} aria-describedby={describedBy}
          className={`ub-input flex min-h-[44px] w-full items-center gap-2 text-left ${size === 'sm' ? 'py-2' : ''} ${clearable && value ? 'pr-11' : ''}`}>
          <CalendarDays size={16} aria-hidden="true" className="shrink-0 text-muted" />
          <span className={`truncate ${value ? 'text-ink' : 'text-muted'}`}>{shown}</span>
        </button>
        {clearable && value && (
          <button type="button" onClick={() => onChange('')} aria-label={`Kosongkan ${label}`}
            className="absolute right-0 top-0 flex h-full w-11 items-center justify-center rounded-r-xl text-muted hover:text-ink">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div ref={panelRef} id={`${id}-panel`} role="dialog" aria-label={`Pilih ${label.toLowerCase()}`}
          style={inline ? undefined : { maxWidth: 'calc(100vw - 2rem)', translate: shift ? `${shift}px 0` : undefined }}
          className={`rounded-2xl border border-line p-3 text-ink ${inline
            ? 'mt-2 w-full max-w-[21rem] bg-surface'
            : 'ios-glass ub-pop absolute left-0 top-full z-50 mt-2 w-[21rem] shadow-popover'}`}>
          <div className="flex items-center justify-between">
            <button type="button" className={arrow} onClick={() => setView(prevView)}
              disabled={Boolean(min) && prevView < min.slice(0, 7)} aria-label={`Bulan sebelumnya, ${formatMonthYear(`${prevView}-01`)}`}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <p className="text-base font-bold" aria-live="polite">{formatMonthYear(`${view}-01`)}</p>
            <button type="button" className={arrow} onClick={() => setView(nextView)}
              disabled={Boolean(max) && nextView > max.slice(0, 7)} aria-label={`Bulan berikutnya, ${formatMonthYear(`${nextView}-01`)}`}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <table ref={gridRef} role="grid" className="mt-1 w-full table-fixed border-collapse text-center" onKeyDown={onGridKey}
            aria-label={formatMonthYear(`${view}-01`)}>
            <thead>
              <tr>{DOW.map((d, i) => <th key={d} scope="col" abbr={DOW_LONG[i]} className="pb-1 text-xs font-semibold text-muted">{d}</th>)}</tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.find(Boolean)}>
                  {w.map((iso, i) => {
                    if (!iso) return <td key={`e${i}`} />;
                    const selected = iso === value;
                    const isToday = iso === today;
                    const disabled = !inRange(iso);
                    return (
                      <td key={iso} className="p-0" aria-selected={selected}>
                        <button type="button" data-day={iso} data-today={isToday || undefined} data-selected={selected || undefined}
                          disabled={disabled} onClick={() => pick(iso)}
                          aria-label={`${formatFull(iso)}${isToday ? ', hari ini' : ''}${disabled ? ', di luar rentang' : ''}`}
                          className={`h-11 w-full rounded-lg text-sm font-semibold tabular-nums transition-colors ${
                            selected ? 'bg-ink text-white'
                              : disabled ? 'cursor-not-allowed text-muted/40'
                                : 'text-ink hover:bg-canvas'
                          } ${isToday && !selected ? 'ring-2 ring-inset ring-brand/60' : ''}`}>
                          {Number(iso.slice(8))}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {value !== today && inRange(today) && (
            <button type="button" onClick={() => pick(today)}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-semibold text-brand hover:bg-canvas">
              Hari ini
            </button>
          )}
        </div>
      )}
    </div>
  );
}
