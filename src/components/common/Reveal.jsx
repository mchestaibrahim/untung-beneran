import { useEffect, useRef, useState } from 'react';

// Pantau kapan elemen masuk layar (sekali saja). Pengguna yang mematikan animasi,
// atau browser tanpa IntersectionObserver, langsung dianggap "sudah terlihat".
export function useInView({ rootMargin = '0px 0px -10% 0px' } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(() =>
    typeof window === 'undefined'
    || !('IntersectionObserver' in window)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (inView || !ref.current) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, { rootMargin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [inView, rootMargin]);

  return [ref, inView];
}

// Naik halus saat di-scroll ke layar. `delay` (ms) untuk efek berurutan antar kartu.
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...rest }) {
  const [ref, inView] = useInView();
  return (
    <Tag
      ref={ref}
      className={`ub-reveal ${inView ? 'is-in' : ''} ${className}`}
      style={{ ...style, transitionDelay: inView && delay ? `${delay}ms` : undefined }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
