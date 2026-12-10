import {
  XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid, Cell,
} from 'recharts';
import Money from '../common/Money.jsx';
import { formatRupiah, formatRupiahCompact } from '../../utils/currency.js';

// Fase 4: satu-satunya pemakai Recharts (+ d3, ±106 KB gzip), dimuat terpisah lewat React.lazy dari
// DashboardPage. Panel untung dan kartu lain tampil tanpa menunggu library grafik terunduh.
// Hanya untung yang digambar, jadi skala Y mengikuti untung (omzet cukup di keterangan).
export default function ProfitBars({ data, animate }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="18%">
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" />
        <XAxis dataKey="tanggal" tick={{ fontSize: 12, fill: 'var(--color-muted)' }} tickLine={false}
          axisLine={{ stroke: 'var(--color-line)' }} minTickGap={12} />
        <YAxis width={52} tick={{ fontSize: 12, fill: 'var(--color-muted)' }} tickLine={false} axisLine={false}
          tickFormatter={formatRupiahCompact} />
        <Tooltip cursor={{ style: { fill: 'color-mix(in srgb, var(--color-brand) 6%, transparent)' } }} content={<DayTooltip />} />
        <Bar name="Untung bersih" dataKey="untung" radius={[3, 3, 0, 0]} maxBarSize={28}
          isAnimationActive={animate} animationBegin={150} animationDuration={900} animationEasing="ease-out">
          {data.map((d, i) => (
            <Cell key={i} fill={d.untung < 0 ? 'var(--color-loss)' : 'var(--color-profit)'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function DayTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[13px] shadow-card-lg">
      <p className="font-bold text-ink">{label}</p>
      <p className="tabular-nums">
        <span className="text-muted">{d.untung < 0 ? 'Rugi' : 'Untung'} </span>
        <Money as="b" value={d.untung} signed abs />
      </p>
      <p className="tabular-nums text-muted">Omzet {formatRupiah(d.omzet)}</p>
    </div>
  );
}
