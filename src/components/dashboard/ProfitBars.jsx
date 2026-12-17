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
        <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="var(--color-line)" />
        <XAxis dataKey="tanggal" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} tickLine={false}
          axisLine={false} minTickGap={14} />
        <YAxis width={50} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} tickLine={false} axisLine={false}
          tickFormatter={formatRupiahCompact} />
        <Tooltip cursor={{ style: { fill: 'rgba(0, 122, 255, 0.06)' } }} content={<DayTooltip />} />
        <Bar name="Untung bersih" dataKey="untung" radius={[6, 6, 0, 0]} maxBarSize={24}
          isAnimationActive={animate} animationBegin={120} animationDuration={700} animationEasing="ease-out">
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
    <div className="ios-glass rounded-xl border border-line px-3 py-2 text-[13px] shadow-popover">
      <p className="font-bold text-ink">{label}</p>
      <p className="tabular-nums">
        <span className="text-muted">{d.untung < 0 ? 'Rugi' : 'Untung'} </span>
        <Money as="b" value={d.untung} signed abs />
      </p>
      <p className="tabular-nums text-muted">Omzet {formatRupiah(d.omzet)}</p>
    </div>
  );
}
