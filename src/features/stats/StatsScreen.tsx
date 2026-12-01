import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addWeeks, format } from 'date-fns';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MUSCLES, type Muscle } from '@/domain/types';
import { MUSCLE_LABEL } from '@/domain/labels';
import { exerciseFrequency, exerciseSeries, inRange, muscleSets, weekRange, workoutsPerWeek } from '@/domain/stats';
import { PR_LABEL, prValue } from '@/domain/prs';
import { LOAD_TRACKING } from '@/domain/e1rm';
import { formatSet } from '@/domain/format';
import { displayWeight, formatDuration, formatNumber, formatVolume } from '@/domain/units';
import { useWorkouts } from '@/stores/workouts';
import { useExercises } from '@/stores/exercises';
import { useSettings } from '@/stores/settings';
import { useThemeColors } from '@/lib/useThemeColors';
import { relativeDay } from '@/lib/dates';
import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';
import { SegmentedControl } from '@/ui/Controls';
import { PillSelect } from '@/ui/PillSelect';
import { Icon } from '@/ui/icons';
import { usePrIndex } from '@/features/history/usePrIndex';
import { TooltipCard } from './ChartTooltip';
import { BodyweightCard } from '@/features/bodyweight/BodyweightCard';

type Metric = 'e1rm' | 'best' | 'volume';

export default function StatsScreen() {
  const workouts = useWorkouts((s) => s.items);
  const byId = useExercises((s) => s.byId);
  const settings = useSettings((s) => s.settings);
  const c = useThemeColors();
  const navigate = useNavigate();
  const { timeline } = usePrIndex();
  const units = settings.units;
  const wso = settings.weekStartsOn;

  // ── Workouts per week ──────────────────────────────────────────────
  const perWeek = useMemo(() => workoutsPerWeek(workouts, 12, wso), [workouts, wso]);
  const thisWeek = perWeek.at(-1)?.count ?? 0;
  const streak = useMemo(() => {
    let n = 0;
    for (let i = perWeek.length - 1; i >= 0; i--) {
      if (perWeek[i].count > 0) n++;
      else if (i !== perWeek.length - 1) break;
    }
    return n;
  }, [perWeek]);

  // ── Weekly sets per muscle (fractional) ────────────────────────────
  const [weekOffset, setWeekOffset] = useState(0);
  const range = weekRange(addWeeks(Date.now(), weekOffset), wso);
  const muscleData = useMemo(() => {
    const counts = muscleSets(inRange(workouts, range.start, range.end), byId);
    return MUSCLES.map((m) => ({ muscle: m, label: MUSCLE_LABEL[m], sets: counts[m] ?? 0 }))
      .filter((d) => d.sets > 0)
      .sort((a, b) => b.sets - a.sets);
  }, [workouts, byId, range.start, range.end]);

  // ── Exercise progress ──────────────────────────────────────────────
  const freq = useMemo(() => exerciseFrequency(workouts), [workouts]);
  const exerciseOptions = useMemo(
    () =>
      [...freq.entries()]
        .filter(([id]) => byId[id])
        .sort((a, b) => b[1] - a[1])
        .map(([id]) => ({ value: id, label: byId[id].name })),
    [freq, byId],
  );
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const exId = exerciseId && byId[exerciseId] ? exerciseId : exerciseOptions[0]?.value;
  const ex = exId ? byId[exId] : undefined;
  const loadBased = ex ? LOAD_TRACKING.has(ex.trackingType) : false;
  const isPin = ex?.trackingType === 'pin_reps';
  const [metric, setMetric] = useState<Metric>('e1rm');
  const series = useMemo(() => (ex ? exerciseSeries([...workouts], ex.id, ex.trackingType) : []), [workouts, ex]);
  const conv = (kg: number) => (isPin ? kg : displayWeight(kg, units));
  const chartData = series.map((p) => ({
    date: p.date,
    value: loadBased ? (metric === 'e1rm' ? conv(p.e1rm) : metric === 'best' ? conv(p.bestWeight) : conv(p.volume)) : p.best,
    reps: p.bestReps,
  }));
  const unitLabel = isPin ? '' : ` ${units}`;
  const fmtValue = (v: number) =>
    loadBased ? `${formatNumber(v, 1)}${unitLabel}` : ex?.trackingType === 'duration' ? formatDuration(v) : `${v} reps`;

  const recentPrs = useMemo(() => [...timeline].reverse().filter((p) => p.kind !== 'volume').slice(0, 15), [timeline]);

  if (!workouts.length) {
    return (
      <Page title="Stats">
        <EmptyState
          icon="chart"
          title="No stats yet"
          message="Log a few workouts to see e1RM trends, PRs, workouts per week and weekly sets per muscle."
          action={<Button onClick={() => navigate('/workout')}>Start a workout</Button>}
        />
        <div className="px-4">
          <BodyweightCard />
        </div>
      </Page>
    );
  }

  const axisTick = { fill: c.text2, fontSize: 12 };

  return (
    <Page title="Stats">
      <div className="flex flex-col gap-6 px-4 md:grid md:grid-cols-2 md:items-start">
        {/* Headline tiles */}
        <div className="grid grid-cols-3 gap-2 md:col-span-2">
          <Tile label="This week" value={String(thisWeek)} />
          <Tile label="Week streak" value={String(streak)} />
          <Tile label="All workouts" value={String(workouts.length)} />
        </div>

        {/* Weekly muscle sets */}
        <Card
          title="Weekly sets per muscle"
          subtitle="Hard sets: 1 per primary muscle, ½ per secondary"
          className="md:row-span-2"
          action={
            <div className="flex items-center">
              <button type="button" aria-label="Previous week" className="pressable grid size-11 place-items-center text-accent-ink" onClick={() => setWeekOffset((w) => w - 1)}>
                <Icon name="chevronLeft" size={20} strokeWidth={2.5} />
              </button>
              <button type="button" aria-label="Next week" disabled={weekOffset >= 0} className="pressable grid size-11 place-items-center text-accent-ink disabled:opacity-30" onClick={() => setWeekOffset((w) => Math.min(0, w + 1))}>
                <Icon name="chevronRight" size={20} strokeWidth={2.5} />
              </button>
            </div>
          }
        >
          <p className="mb-2 text-[13px] text-text-2">
            {weekOffset === 0 ? 'This week' : `Week of ${format(range.start, 'd MMM')}`} · {format(range.start, 'd MMM')} – {format(range.end - 1, 'd MMM')}
          </p>
          {muscleData.length ? (
            <div style={{ height: Math.max(160, muscleData.length * 30 + 30) }} role="img" aria-label="Bar chart of weekly sets per muscle">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={muscleData} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 0 }} barCategoryGap={6}>
                  <CartesianGrid horizontal={false} stroke={c.grid} strokeDasharray="0" />
                  <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="label" tick={{ ...axisTick, fill: c.text2 }} axisLine={false} tickLine={false} width={88} />
                  <ReferenceLine x={10} stroke={c.text3} strokeDasharray="3 3" />
                  <Tooltip
                    cursor={{ fill: c.markSoft }}
                    content={({ active, payload }) =>
                      active && payload?.[0] ? (
                        <TooltipCard title={String((payload[0].payload as { label: string }).label)}>{formatNumber(Number(payload[0].value), 1)} sets</TooltipCard>
                      ) : null
                    }
                  />
                  <Bar dataKey="sets" fill={c.mark} radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fill: c.text2, fontSize: 12, formatter: (v: unknown) => formatNumber(Number(v), 1) }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-8 text-center text-[15px] text-text-2">No sets logged this week.</p>
          )}
          <MuscleTable data={muscleData} />
        </Card>

        {/* Workouts per week */}
        <Card title="Workouts per week" subtitle="Last 12 weeks">
          <div className="h-44" role="img" aria-label="Bar chart of workouts per week">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perWeek} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap="22%">
                <CartesianGrid vertical={false} stroke={c.grid} />
                <XAxis dataKey="weekStart" tickFormatter={(t: number) => format(t, 'd/M')} tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: c.markSoft }}
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <TooltipCard title={`Week of ${format(Number((payload[0].payload as { weekStart: number }).weekStart), 'd MMM')}`}>
                        {String(payload[0].value)} workout{payload[0].value === 1 ? '' : 's'}
                      </TooltipCard>
                    ) : null
                  }
                />
                <Bar dataKey="count" fill={c.mark} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Exercise progress */}
        <Card title="Exercise progress">
          {ex ? (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <PillSelect label="Exercise" value={ex.id} options={exerciseOptions} onChange={setExerciseId} className="max-w-full" />
              </div>
              {loadBased && (
                <div className="mb-3">
                  <SegmentedControl<Metric>
                    label="Metric"
                    value={metric}
                    onChange={setMetric}
                    options={[
                      { value: 'e1rm', label: 'e1RM' },
                      { value: 'best', label: 'Best set' },
                      { value: 'volume', label: 'Volume' },
                    ]}
                  />
                </div>
              )}
              {chartData.length >= 2 ? (
                <div className="h-48" role="img" aria-label={`Line chart of ${ex.name} over time`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                      <CartesianGrid vertical={false} stroke={c.grid} />
                      <XAxis dataKey="date" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t: number) => format(t, 'd MMM')} tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis domain={['auto', 'auto']} tick={axisTick} axisLine={false} tickLine={false} tickFormatter={(v: number) => formatNumber(v, 0)} width={48} />
                      <Tooltip
                        cursor={{ stroke: c.text3, strokeWidth: 1 }}
                        content={({ active, payload }) => {
                          const p = payload?.[0]?.payload as { date: number; value: number; reps: number } | undefined;
                          if (!active || !p) return null;
                          return (
                            <TooltipCard title={format(p.date, 'EEE d MMM yyyy')}>
                              {loadBased && metric === 'best' ? `${formatNumber(p.value, 1)}${unitLabel} × ${p.reps}` : fmtValue(p.value)}
                            </TooltipCard>
                          );
                        }}
                      />
                      <Line type="monotone" dataKey="value" stroke={c.mark} strokeWidth={2} dot={{ r: 4, fill: c.mark, stroke: c.surface, strokeWidth: 2 }} activeDot={{ r: 6, fill: c.mark, stroke: c.surface, strokeWidth: 2 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-8 text-center text-[15px] text-text-2">Log {ex.name} at least twice to see a trend.</p>
              )}
              {series.length > 0 && <ExerciseBests series={series} loadBased={loadBased} fmt={(kg) => `${formatNumber(conv(kg), 1)}${unitLabel}`} fmtValue={fmtValue} units={units} isPin={isPin} />}
            </>
          ) : (
            <p className="py-6 text-center text-[15px] text-text-2">No exercises logged yet.</p>
          )}
        </Card>

        <BodyweightCard />

        {/* Recent PRs */}
        <Card title="Recent PRs" className="md:col-span-2">
          {recentPrs.length ? (
            <ul className="-mx-4 -mb-2">
              {recentPrs.map((p, i) => {
                const pe = byId[p.exerciseId];
                return (
                  <li key={`${p.set.id}-${p.kind}-${i}`} className="group">
                    <button type="button" onClick={() => navigate(`/history/${p.workoutId}`)} className="row-pressable flex w-full items-center gap-3 pl-4 text-left">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
                        <Icon name="trophy" size={16} strokeWidth={2.4} />
                      </span>
                      <span className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2 py-2 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16px] font-medium">{pe?.name ?? 'Exercise'}</span>
                          <span className="block text-[13px] text-text-2">
                            {PR_LABEL[p.kind]} PR · {relativeDay(p.date)}
                          </span>
                        </span>
                        <span className="text-right text-[15px] font-semibold tabular">
                          {pe ? (p.kind === 'e1rm' ? `${formatNumber(conv(prValue('e1rm', p.set)), 1)}${unitLabel}` : formatSet(p.set, pe.trackingType, units)) : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-[15px] text-text-2">PRs appear after your second session of an exercise.</p>
          )}
        </Card>
      </div>
    </Page>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-4 py-3.5">
      <div className="font-rounded text-[30px] leading-none font-semibold tabular">{value}</div>
      <div className="mt-1 text-[13px] text-text-2">{label}</div>
    </div>
  );
}

function Card({ title, subtitle, action, children, className = '' }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`} aria-label={title}>
      <div className="mb-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="text-[13px] text-text-2">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function MuscleTable({ data }: { data: { muscle: Muscle; label: string; sets: number }[] }) {
  if (!data.length) return null;
  return (
    <details className="mt-2 text-[14px]">
      <summary className="min-h-11 cursor-default py-2 font-medium text-accent-ink">Show as table</summary>
      <table className="w-full tabular">
        <thead>
          <tr className="text-left text-[12px] text-text-2 uppercase">
            <th className="py-1 font-semibold">Muscle</th>
            <th className="py-1 text-right font-semibold">Sets</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.muscle} className="border-t-[0.5px] border-separator">
              <td className="py-1.5">{d.label}</td>
              <td className="py-1.5 text-right">{formatNumber(d.sets, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function ExerciseBests({
  series,
  loadBased,
  fmt,
  fmtValue,
  units,
  isPin,
}: {
  series: ReturnType<typeof exerciseSeries>;
  loadBased: boolean;
  fmt: (kg: number) => string;
  fmtValue: (v: number) => string;
  units: 'kg' | 'lb';
  isPin: boolean;
}) {
  const items = loadBased
    ? (() => {
        const e1 = Math.max(...series.map((p) => p.e1rm));
        const heaviest = series.reduce((a, b) => (b.bestWeight > a.bestWeight ? b : a));
        const vol = Math.max(...series.map((p) => p.volume));
        return [
          { label: 'Best e1RM', value: fmt(e1) },
          { label: 'Heaviest', value: `${fmt(heaviest.bestWeight)} × ${heaviest.bestReps}` },
          { label: 'Best session', value: isPin ? formatNumber(vol, 0) : formatVolume(vol, units) },
        ];
      })()
    : [
        { label: 'Best', value: fmtValue(Math.max(...series.map((p) => p.best))) },
        { label: 'Sessions', value: String(series.length) },
      ];
  return (
    <div className={`mt-3 grid gap-2 ${items.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {items.map((i) => (
        <div key={i.label} className="rounded-[var(--radius-field)] bg-surface-2 px-2 py-2 text-center">
          <div className="font-rounded text-[16px] font-semibold tabular">{i.value}</div>
          <div className="text-[12px] text-text-2">{i.label}</div>
        </div>
      ))}
    </div>
  );
}
