// Logo minimalis Untung Beneran bergaya ikon aplikasi iOS:
// squircle System Blue dengan huruf "U" geometris + titik profit hijau (System Green).
export default function BrandLogo({ size = 28, withText = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 rounded-[25%] shadow-pop"
      >
        <rect width="64" height="64" rx="16" fill="var(--color-accent)" />
        <path
          d="M19 22V35C19 42.18 24.82 48 32 48C39.18 48 45 42.18 45 35V19"
          stroke="white"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="45" cy="18" r="5" fill="var(--color-profit)" />
      </svg>
      {withText && (
        <span className="text-[17px] font-bold tracking-[-0.02em] text-ink">
          Untung Beneran
        </span>
      )}
    </span>
  );
}
