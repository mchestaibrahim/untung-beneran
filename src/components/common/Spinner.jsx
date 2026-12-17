// iOS Activity Indicator (classic 8-spoke Apple spinner) + clean label.
export default function Spinner({ label = 'Memuat…' }) {
  return (
    <div className="mx-auto flex flex-col items-center gap-3 py-6" role="status" aria-live="polite">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-7 w-7 animate-spin text-muted motion-reduce:animate-none"
      >
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
          <rect
            key={deg}
            x="11"
            y="2"
            width="2"
            height="5.5"
            rx="1"
            fill="currentColor"
            opacity={(idx + 2) / 10}
            transform={`rotate(${deg} 12 12)`}
          />
        ))}
      </svg>
      <span className="text-[13px] font-medium text-muted">{label}</span>
    </div>
  );
}
