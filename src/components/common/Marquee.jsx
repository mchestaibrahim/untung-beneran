// Pita teks berjalan. Isi digandakan untuk putaran mulus; salinan kedua disembunyikan
// dari pembaca layar. Berhenti saat disorot, diam untuk "kurangi animasi".
export default function Marquee({ items, className = '', label }) {
  const row = (hidden) => (
    <ul className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <li key={i} className="flex shrink-0 items-center gap-8 whitespace-nowrap">
          {it}
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`ub-marquee overflow-hidden ${className}`} aria-label={label} role={label ? 'region' : undefined}>
      <div className="ub-marquee-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
