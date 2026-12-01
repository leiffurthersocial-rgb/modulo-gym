import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, isSameDay } from 'date-fns';
import { useWorkouts } from '@/stores/workouts';
import { useExercises } from '@/stores/exercises';
import { useSettings } from '@/stores/settings';
import { usePrograms } from '@/stores/programs';
import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';
import { Calendar } from './Calendar';
import { WorkoutCard } from './WorkoutCard';
import { usePrIndex } from './usePrIndex';

export default function HistoryScreen() {
  const workouts = useWorkouts((s) => s.items);
  const byId = useExercises((s) => s.byId);
  const { units, weekStartsOn } = useSettings((s) => s.settings);
  const { byWorkout } = usePrIndex();
  const programs = usePrograms((s) => s.items);
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => new Date(workouts[0]?.startedAt ?? Date.now()));
  const [selected, setSelected] = useState<Date | null>(null);

  const days = useMemo(() => new Set(workouts.map((w) => format(w.startedAt, 'yyyy-MM-dd'))), [workouts]);
  const visible = selected ? workouts.filter((w) => isSameDay(w.startedAt, selected)) : workouts;

  const groups = useMemo(() => {
    const m = new Map<string, typeof visible>();
    for (const w of visible) {
      const k = format(w.startedAt, 'MMMM yyyy');
      const list = m.get(k);
      if (list) list.push(w);
      else m.set(k, [w]);
    }
    return [...m.entries()];
  }, [visible]);

  if (!workouts.length) {
    return (
      <Page title="History">
        <EmptyState
          icon="calendar"
          title="No workouts yet"
          message="Finished workouts show up here on a calendar and as a list, ready to review or edit."
          action={<Button onClick={() => navigate('/workout')}>Go to Workout</Button>}
        />
      </Page>
    );
  }

  return (
    <Page title="History">
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start md:gap-0">
        <div className="md:sticky md:top-0">
          <Calendar month={month} onMonthChange={setMonth} workoutDays={days} selected={selected} onSelect={setSelected} weekStartsOn={weekStartsOn} />
          <p className="mx-8 mt-2 mb-5 text-[13px] text-text-2">
            {workouts.length} workout{workouts.length === 1 ? '' : 's'} logged
            {selected && (
              <>
                {' · '}
                <button type="button" className="font-semibold text-accent-ink" onClick={() => setSelected(null)}>
                  Show all
                </button>
              </>
            )}
          </p>
        </div>
        <div>
          {groups.map(([label, list]) => (
            <section key={label} className="mb-6 px-4" aria-label={label}>
              <h2 className="mb-2 px-1 text-[20px] font-bold tracking-tight">{label}</h2>
              <div className="flex flex-col gap-3">
                {list.map((w) => (
                  <WorkoutCard
                    key={w.id}
                    w={w}
                    byId={byId}
                    units={units}
                    prCount={byWorkout.get(w.id)?.length ?? 0}
                    programName={programs.find((p) => p.id === w.programId)?.name}
                    onClick={() => navigate(`/history/${w.id}`)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Page>
  );
}
