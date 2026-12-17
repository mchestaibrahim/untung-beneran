// Kartu kantong/ringkasan bergaya GoPay: ikon bulat di atas/samping, label ringkas,
// dan nominal tebal rata penuh tanpa dipotong (truncate).
export default function StatCard({ label, value, compactValue, icon: Icon, tone = 'primary', hint, featured = false }) {
  const display = compactValue ?? value;
  const full = compactValue ? value : undefined;
  const featuredMap = {
    profit: 'border-profit/30 bg-profit/[0.06]',
    loss: 'border-loss/30 bg-loss/[0.06]',
  };
  const iconToneMap = {
    profit: 'bg-accent/15 text-accent',
    ocean: 'bg-brand/15 text-brand-strong',
    loss: 'bg-loss/15 text-loss-strong',
    warning: 'bg-warning/15 text-warning-strong',
    primary: 'bg-panel text-ink',
  };
  const surface = featured ? featuredMap[tone] || '' : '';
  const iconCls = iconToneMap[tone] || iconToneMap.primary;
  return (
    <div className={`ub-card px-4 py-4 sm:p-5 ${surface}`}>
      <div className="flex min-w-0 items-center justify-between gap-3 sm:block">
        <div className="flex min-w-0 items-center gap-2.5 sm:mb-3">
          {Icon && (
            <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconCls}`}>
              <Icon size={18} aria-hidden="true" />
            </span>
          )}
          <p className={`truncate text-sm ${featured ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{label}</p>
        </div>
        <p
          className="whitespace-nowrap text-lg font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:text-xl sm:leading-tight xl:text-[1.5rem]"
          title={full}
          aria-label={full ? `${label}: ${full}` : undefined}
        >
          {display}
        </p>
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
