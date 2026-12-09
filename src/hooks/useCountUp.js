import { useEffect, useRef, useState } from 'react';

// Angka yang menghitung naik ke `target` (ease-out, ±0,9 detik). Saat target berubah,
// hitungan lanjut dari nilai terakhir. "Kurangi animasi": langsung ke nilai akhir.
// Tampilkan nilainya aria-hidden dan beri teks sr-only berisi nilai akhir.
export function useCountUp(target, { duration = 900 } = {}) {
  const reduced = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [value, setValue] = useState(reduced ? target : 0);
  const current = useRef(reduced ? target : 0);

  useEffect(() => {
    if (reduced) {
      current.current = target;
      setValue(target);
      return undefined;
    }
    const from = current.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const next = from + (target - from) * (1 - (1 - p) ** 3);
      current.current = next;
      setValue(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);

  return value;
}
