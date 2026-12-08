export default function StatCard({ label, value, icon: Icon, tone = 'primary', hint }) {
  const toneMap = {
    primary: 'text-primary bg-primary/10',
    profit: 'text-profit bg-profit/10',
    loss: 'text-loss bg-loss/10',
    warning: 'text-warning bg-warning/10',
    secondary: 'text-secondary bg-secondary/10',
  };
  return (
    <div className="ub-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-ink truncate">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        {Icon && (
          <span className={`shrink-0 rounded-xl p-2.5 ${toneMap[tone] || toneMap.primary}`}>
            <Icon size={20} />
          </span>
        )}
      </div>
    </div>
  );
}
