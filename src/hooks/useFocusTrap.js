import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Jebakan fokus + Esc + kembalikan fokus ke pembuka — bagian aksesibilitas yang sama dipakai
// `useDialog` (modal penuh) DAN DashboardTour (kartu non-modal). Dipisah supaya tur tidak
// menduplikasi logika fokusnya sendiri (F9b), tanpa ikut menyeret efek modal `useDialog`
// (kunci scroll body + inert seluruh halaman) yang justru salah untuk tur: tur harus tetap
// menggulir ke target dan membiarkannya terlihat.
//
// Opsi:
// - focusFirst: 'input' (default) fokus ke isian pertama, 'container' fokus ke panel itu sendiri
//   (tur: judul kartu), false tidak memindah fokus awal.
// - isTop: () => boolean, saat dialog bertumpuk; hanya yang teratas menanggapi Esc/Tab.
// - onEsc: dipanggil saat Escape (menutup).
export function useFocusTrap(onEsc, { focusFirst = 'input', isTop, active = true } = {}) {
  const ref = useRef(null);
  const escRef = useRef(onEsc);
  escRef.current = onEsc;

  // `active` di deps: panel kadang belum ada di render pertama (mis. tur menunggu steps terisi),
  // jadi efek harus jalan ulang begitu panel benar-benar dipasang — bukan sekali lalu diam dengan
  // panel null dan listener tak pernah terpasang.
  useEffect(() => {
    const panel = ref.current;
    if (!panel || !active) return undefined;
    const opener = document.activeElement;

    // Terlihat = tidak disembunyikan. offsetParent null di jsdom (dan untuk position:fixed), jadi
    // andalkan hidden/display:none eksplisit, bukan offsetParent, supaya trap jalan di test & browser.
    const visible = (el) => !el.hidden && el.getAttribute('aria-hidden') !== 'true'
      && (typeof el.closest !== 'function' || !el.closest('[hidden],[aria-hidden="true"]'));
    const items = () => [...panel.querySelectorAll(FOCUSABLE)].filter(visible);
    if (focusFirst === 'container') {
      panel.focus?.({ preventScroll: true });
    } else if (focusFirst) {
      const first = items().find((el) => el.matches('input, select, textarea')) || items()[0];
      first?.focus({ preventScroll: true });
    }

    const onKey = (e) => {
      if (isTop && !isTop()) return;
      if (e.key === 'Escape') { e.stopPropagation(); escRef.current?.(); return; }
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) return;
      const head = list[0];
      const tail = list[list.length - 1];
      const active = document.activeElement;
      // Fokus di luar panel (mis. tur non-modal, body masih bisa difokus): tarik kembali.
      if (!panel.contains(active)) { e.preventDefault(); head.focus(); return; }
      if (e.shiftKey && active === head) { e.preventDefault(); tail.focus(); }
      else if (!e.shiftKey && active === tail) { e.preventDefault(); head.focus(); }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return ref;
}
