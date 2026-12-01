import { format } from 'date-fns';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BodyweightEntry, Units } from '@/domain/types';
import { displayWeight, formatNumber } from '@/domain/units';
import { useThemeColors } from '@/lib/useThemeColors';
import { TooltipCard } from '@/features/stats/ChartTooltip';

export function BodyweightChart({ entries, units, height = 176, compact }: { entries: BodyweightEntry[]; units: Units; height?: number; compact?: boolean }) {
  const c = useThemeColors();
  const data = [...entries].sort((a, b) => a.date - b.date).map((e) => ({ date: e.date, value: displayWeight(e.weightKg, units) }));
  const axisTick = { fill: c.text2, fontSize: 12 };
  return (
    <div style={{ height }} role="img" aria-label={`Bodyweight chart, ${data.length} weigh-ins`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: compact ? -20 : -12 }}>
          <CartesianGrid vertical={false} stroke={c.grid} />
          <XAxis dataKey="date" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t: number) => format(t, 'd MMM')} tick={axisTick} axisLine={false} tickLine={false} minTickGap={28} />
          <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={axisTick} axisLine={false} tickLine={false} tickFormatter={(v: number) => formatNumber(v, 0)} width={44} allowDecimals={false} />
          <Tooltip
            cursor={{ stroke: c.text3, strokeWidth: 1 }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as { date: number; value: number } | undefined;
              return active && p ? (
                <TooltipCard title={format(p.date, 'EEE d MMM yyyy')}>
                  {formatNumber(p.value, 1)} {units}
                </TooltipCard>
              ) : null;
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={c.mark}
            strokeWidth={2}
            dot={data.length <= 40 ? { r: 4, fill: c.mark, stroke: c.surface, strokeWidth: 2 } : false}
            activeDot={{ r: 6, fill: c.mark, stroke: c.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
