import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

// L1: satu tombol "⋯" per baris menggantikan deretan ikon aksi (Ubah, Hapus). Menu kecil di bawah
// tombol; Esc / klik di luar menutup, panah atas/bawah berpindah item, fokus kembali ke tombol.
// items: [{ label, icon: Komponen, onSelect, danger? }]
export default function RowMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    wrap.current?.querySelector('[role="menuitem"]')?.focus();
    const away = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const close = () => { setOpen(false); trigger.current?.focus(); };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = [...wrap.current.querySelectorAll('[role="menuitem"]')];
    const i = list.indexOf(document.activeElement);
    list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
  };

  return (
    <div ref={wrap} className="relative" onKeyDown={open ? onKey : undefined}>
      <button ref={trigger} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink">
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" aria-label={label}
          className="absolute right-0 top-full z-30 mt-1 min-w-[10rem] overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg">
          {items.map(({ label: l, icon: Icon, onSelect, danger }) => (
            <button key={l} type="button" role="menuitem"
              onClick={() => { setOpen(false); onSelect(); }}
              className={`flex min-h-[44px] w-full items-center gap-2.5 px-3.5 text-left text-sm font-medium hover:bg-canvas focus-visible:bg-canvas ${
                danger ? 'text-loss-strong' : 'text-ink'}`}>
              {Icon && <Icon size={16} aria-hidden="true" />}{l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
