import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Perilaku dialog modal yang aksesibel, dipakai semua form pop-up:
// - fokus pindah ke isian pertama saat dibuka, kembali ke tombol pemicu saat ditutup;
// - Tab / Shift+Tab berputar di dalam dialog (focus trap);
// - Esc menutup; halaman di belakang tidak ikut tergulir.
// Pasang `ref` di panel dialog, beri panel role="dialog" aria-modal="true" aria-labelledby.
// Dialog bisa bertumpuk (mis. konfirmasi "Buang isian?" di atas form): hanya dialog paling atas
// yang menanggapi Esc dan Tab.
const stack = [];

export function useDialog(onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const panel = ref.current;
    if (!panel) return undefined;
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stack.push(panel);

    const items = () => [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    // Isian pertama (bukan tombol tutup di header) mendapat fokus awal.
    const first = items().find((el) => el.matches('input, select, textarea')) || items()[0];
    first?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (stack[stack.length - 1] !== panel) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) return;
      const head = list[0];
      const tail = list[list.length - 1];
      if (e.shiftKey && document.activeElement === head) { e.preventDefault(); tail.focus(); }
      else if (!e.shiftKey && document.activeElement === tail) { e.preventDefault(); head.focus(); }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(panel), 1);
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  return ref;
}

// Klik di latar gelap (bukan di panel) menutup dialog.
export const closeOnBackdrop = (onClose) => (e) => {
  if (e.target === e.currentTarget) onClose();
};
