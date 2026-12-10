import { useEffect, useState } from 'react';

const SEEN_KEY = 'ub:intro-seen';

// L16: sesi supabase-js tersimpan di localStorage dengan kunci "sb-<proyek>-auth-token". Dibaca
// langsung (sinkron), karena status login dari AuthContext baru ada setelah Supabase dimuat.
function hasStoredSession() {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
  } catch { return false; }
}

// Tampil hanya sekali per sesi, hanya untuk pengunjung yang belum login, dan tidak sama sekali
// untuk pengguna "kurangi animasi".
export function shouldShowIntro() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (hasStoredSession()) return false;
  try { return sessionStorage.getItem(SEEN_KEY) !== '1'; } catch { return false; }
}

// Layar pembuka landing: merek naik dari balik masker, persen menghitung ke 100,
// lalu dua tirai (tinta, lalu terracotta) terangkat membuka halaman. Total ±1,9 detik.
// Halaman di bawahnya sudah ter-render, jadi pembaca layar tidak menunggu (aria-hidden).
export default function Preloader({ onDone }) {
  const [count, setCount] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const DURATION = 1100;
    const start = performance.now();
    let raf = 0;
    let doneTimer = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / DURATION);
      setCount(Math.round((1 - (1 - p) ** 3) * 100));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* mode privat */ }
        doneTimer = window.setTimeout(onDone, 850);
      }
    };
    raf = requestAnimationFrame(tick);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div aria-hidden="true" className={`ub-intro fixed inset-0 z-[80] ${leaving ? 'is-leaving' : ''}`}>
      <div className="ub-intro-curtain absolute inset-0 bg-brand-action" />
      <div className="ub-intro-panel absolute inset-0 flex flex-col justify-between bg-ink p-6 text-white sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/60">Untuk UMKM kuliner</p>
        <p className="text-[clamp(3rem,13vw,9rem)] font-extrabold leading-[0.92] tracking-[-0.045em]">
          <span className="ub-line"><span style={{ animationDelay: '80ms' }}>Untung</span></span>
          <span className="ub-line"><span className="text-brand-light" style={{ animationDelay: '200ms' }}>Beneran</span></span>
        </p>
        <div>
          <div className="flex items-end justify-between gap-4">
            <p className="text-sm text-white/70">Menghitung untung asli…</p>
            <p className="text-5xl font-extrabold tabular-nums tracking-[-0.04em] sm:text-7xl">{count}%</p>
          </div>
          <div className="mt-4 h-px bg-white/20">
            <div className="h-full origin-left bg-brand-light" style={{ transform: `scaleX(${count / 100})` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
