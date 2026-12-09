// Penanda memuat bermerek: nama aplikasi + garis terracotta yang menyapu bolak-balik
// (senada dengan layar pembuka landing). Untuk "kurangi animasi" garisnya diam.
export default function Spinner({ label = 'Memuat…' }) {
  return (
    <div className="mx-auto flex w-full max-w-[14rem] flex-col items-center gap-3" role="status" aria-live="polite">
      <span aria-hidden="true" className="text-sm font-extrabold tracking-tight text-ink/80">Untung Beneran</span>
      <span aria-hidden="true" className="relative h-0.5 w-full overflow-hidden rounded-full bg-line">
        <span className="ub-loadbar absolute inset-y-0 left-0 w-2/5 rounded-full bg-brand" />
      </span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}
