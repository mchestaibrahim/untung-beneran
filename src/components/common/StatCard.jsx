// Kartu angka ringkasan. Nilai uang tidak pernah dipotong (truncate):
// di HP kartu tampil sebagai satu baris "label ... nilai" selebar layar,
// mulai sm label di atas, angka di bawahnya. Tanpa chip ikon: angka yang memimpin,
// dan lebar penuh kartu tersedia untuk nominal panjang (Rp 12.345.678).
// `featured`: kartu angka utama, diberi latar tint sesuai tone agar memimpin baris.
// `icon` masih diterima demi kompatibilitas pemanggil, tetapi tidak dirender.
// `compactValue`: bentuk ringkas ("Rp 2,1 jt") untuk tampilan; `value` yang lengkap
// tetap dibaca pembaca layar lewat aria-label dan muncul di tooltip (title).
export default function StatCard({ label, value, compactValue, tone = 'primary', hint, featured = false }) {
  const display = compactValue ?? value;
  const full = compactValue ? value : undefined;
  const featuredMap = {
    profit: 'border-profit/30 bg-profit/[0.06]',
    loss: 'border-loss/30 bg-loss/[0.06]',
  };
  const surface = featured ? featuredMap[tone] || '' : '';
  return (
    <div className={`ub-card px-4 py-3.5 sm:p-5 ${surface}`}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
        <p className={`text-sm ${featured ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{label}</p>
        <p
          className="whitespace-nowrap text-lg font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:mt-1.5 sm:text-xl sm:leading-tight xl:text-[1.625rem]"
          title={full}
          aria-label={full ? `${label}: ${full}` : undefined}
        >
          {display}
        </p>
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
