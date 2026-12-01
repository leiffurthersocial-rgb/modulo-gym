import { useMemo } from 'react';
import { addDays, format, isSameDay } from 'date-fns';
import { useWorkouts } from '@/stores/workouts';
import { useExercises } from '@/stores/exercises';
import { useSettings } from '@/stores/settings';
import { weekRange } from '@/domain/stats';
import { formatDurationWords, formatVolume } from '@/domain/units';
import { workoutStats } from '@/features/history/WorkoutCard';

/** Strava-style weekly snapshot: headline numbers and a 7-day activity strip. */
export function WeekSummary() {
  const workouts = useWorkouts((s) => s.items);
  const byId = useExercises((s) => s.byId);
  const { units, weekStartsOn } = useSettings((s) => s.settings);

  const data = useMemo(() => {
    const now = Date.now();
    const { start, end } = weekRange(now, weekStartsOn);
    const prevStart = start - 7 * 86_400_000;
    const week = workouts.filter((w) => w.startedAt >= start && w.startedAt < end);
    const lastWeek = workouts.filter((w) => w.startedAt >= prevStart && w.startedAt < start).length;
    let durationSec = 0;
    let volume = 0;
    let sets = 0;
    for (const w of week) {
      const st = workoutStats(w, byId);
      durationSec += st.durationSec;
      volume += st.volume;
      sets += st.sets;
    }
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      return { d, trained: week.some((w) => isSameDay(w.startedAt, d)), today: isSameDay(d, now), future: d.getTime() > now };
    });
    return { count: week.length, lastWeek, durationSec, volume, sets, days };
  }, [workouts, byId, weekStartsOn]);

  if (!workouts.length) return null;
  const diff = data.count - data.lastWeek;

  return (
    <section aria-label="This week" className="card animate-rise-in p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[19px] font-bold tracking-tight">This week</h2>
        <span className="text-[13px] font-medium text-text-2">
          {data.lastWeek === 0 && data.count === 0 ? 'Let’s get going' : diff === 0 ? 'Same as last week' : `${diff > 0 ? '+' : ''}${diff} vs last week`}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Workouts" value={String(data.count)} />
        <Stat label="Time" value={data.durationSec ? formatDurationWords(data.durationSec) : '0m'} />
        <Stat label="Volume" value={data.volume ? formatVolume(data.volume, units) : '–'} />
      </dl>
      <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Training days this week">
        {data.days.map(({ d, trained, today, future }) => (
          <li key={d.getTime()} className="flex flex-col items-center gap-1.5">
            <span className={`text-[11px] font-semibold ${today ? 'text-accent-ink' : 'text-text-2'}`}>{format(d, 'EEEEE')}</span>
            <span
              aria-label={`${format(d, 'EEEE')}: ${trained ? 'trained' : future ? 'upcoming' : 'rest day'}`}
              className={`grid size-8 place-items-center rounded-full transition-colors ${
                trained
                  ? 'bg-accent-grad text-on-accent shadow-[0_4px_12px_-4px_rgb(217_58_16/0.7)]'
                  : today
                    ? 'shadow-[inset_0_0_0_2px_var(--accent-ink)]'
                    : future
                      ? 'bg-surface-2/50'
                      : 'bg-surface-2'
              }`}
            >
              {trained && (
                <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[12px] font-medium text-text-2">{label}</dt>
      <dd className="font-rounded text-[22px] leading-tight font-semibold tracking-tight whitespace-nowrap tabular">{value}</dd>
    </div>
  );
}
