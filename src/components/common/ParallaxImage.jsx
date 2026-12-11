import { useEffect, useRef } from 'react';
import { useInView } from './Reveal.jsx';

// Foto yang terbuka seperti tirai (dari bawah ke atas) saat masuk layar, lalu bergeser
// pelan berlawanan arah scroll (parallax). Gambar diperbesar 1,15x supaya tepinya
// tidak pernah terlihat saat bergeser. Tanpa animasi untuk "kurangi animasi".
export default function ParallaxImage({
  src, srcSet, sizes = '100vw', alt, width, height, className = '', imgClassName = '', speed = 0.06, priority = false,
  active = true, // false: tahan tirai (mis. menunggu layar pembuka selesai)
}) {
  const [wrapRef, inViewRaw] = useInView({ rootMargin: '0px 0px -5% 0px' });
  // F5: foto hero (priority) ada di atas fold dan pasti terlihat. Jangan tunggu IntersectionObserver
  // untuk membuka tirainya — kalau IO belum sempat memicu (mis. tangkapan tanpa scroll, atau fokus
  // berpindah), fotonya tampil kosong. Begitu `active`, hero langsung dianggap terlihat.
  const inView = inViewRaw || (priority && active);
  const imgRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const img = imgRef.current;
    if (!wrap || !img || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -100 || r.top > vh + 100) return;
      // -1 (di bawah layar) .. 0 (tengah) .. 1 (di atas layar)
      const progress = (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2);
      img.style.transform = `translate3d(0, ${(progress * speed * 100).toFixed(2)}%, 0) scale(1.15)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [wrapRef, speed]);

  return (
    <div ref={wrapRef} className={`ub-photo relative overflow-hidden bg-line ${inView && active ? 'is-in' : ''} ${className}`}>
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchpriority={priority ? 'high' : undefined}
        className={`h-full w-full scale-[1.15] object-cover will-change-transform ${imgClassName}`}
      />
    </div>
  );
}
