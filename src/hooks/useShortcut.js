import { useEffect, useRef } from 'react';

// Shortcut satu tombol (mis. "n"). Diabaikan saat mengetik di isian, saat ada dialog
// terbuka, atau bila ditekan bersama Ctrl/Alt/Cmd (agar tidak bentrok dengan shortcut browser).
export function useShortcut(key, handler, { enabled = true } = {}) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() !== key) return;
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || el.closest('input, textarea, select'))) return;
      // Widget yang memakai panah sendiri (kisi bulan, grup radio, slider) tidak direbut.
      if (key.startsWith('arrow') && el instanceof HTMLElement
        && el.closest('[role="grid"], [role="radiogroup"], [role="listbox"], [role="menu"], [role="slider"], [role="tablist"]')) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      ref.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [key, enabled]);
}
