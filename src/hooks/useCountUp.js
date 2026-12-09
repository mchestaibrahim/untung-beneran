import { useEffect, useRef, useState } from 'react';

// Angka terakhir yang tampil per `key`, bertahan selama aplikasi terbuka. Dengan ini,
// kembali ke Ringkasan setelah mencatat penjualan menghitung dari angka lama ke angka baru,
// bukan memutar ulang dari Rp 0.
const lastShown = new Map();

// Angka yang menghitung naik ke `target` (ease-out, ±0,9 detik). Saat target berubah,
// hitungan lanjut dari nilai terakhir. "Kurangi animasi": langsung ke nilai akhir.
// Tampilkan nilainya aria-hidden dan beri teks sr-only berisi nilai akhir.
export function useCountUp(target, { duration = 900, key } = {}) {
  const reduced = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = reduced ? target : (key && lastShown.has(key) ? lastShown.get(key) : 0);
  const [value, setValue] = useState(start);
  const current = useRef(start);

  useEffect(() => {
    if (reduced || current.current === target) {
      current.current = target;
      setValue(target);
      if (key) lastShown.set(key, target);
      return undefined;
    }
    const from = current.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const next = from + (target - from) * (1 - (1 - p) ** 3);
      current.current = next;
      setValue(next);
      if (p < 1) raf = requestAnimationFrame(tick);
      else if (key) lastShown.set(key, target);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      // Terputus di tengah (pindah halaman): ingat target, jangan angka setengah jalan.
      if (key) lastShown.set(key, target);
    };
  }, [target, duration, reduced, key]);

  return value;
}
