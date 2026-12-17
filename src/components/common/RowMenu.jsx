import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

// iOS Context Menu Popover (frosted glass, hairline dividers, tactile press, red destructive).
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
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-panel hover:text-ink active:scale-95"
      >
        <MoreHorizontal size={18} strokeWidth={1.9} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className="ios-glass ub-pop absolute right-0 top-full z-30 mt-1.5 min-w-[12rem] divide-y divide-line overflow-hidden rounded-[14px] border border-line shadow-popover"
        >
          {items.map(({ label: l, icon: Icon, onSelect, danger }) => (
            <button
              key={l}
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); onSelect(); }}
              className={`flex min-h-[44px] w-full items-center justify-between gap-3 px-4 text-left text-[15px] font-medium transition-colors hover:bg-black/[0.04] focus-visible:bg-black/[0.04] active:bg-black/[0.08] ${
                danger ? 'text-loss' : 'text-ink'
              }`}
            >
              <span>{l}</span>
              {Icon && <Icon size={17} strokeWidth={1.8} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
