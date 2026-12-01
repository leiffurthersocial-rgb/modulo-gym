import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Routine } from '@/domain/types';
import { lastDoneByRoutine, nextRoutine } from '@/domain/routines';
import { useRoutines } from '@/stores/routines';
import { useWorkouts } from '@/stores/workouts';
import { useExercises } from '@/stores/exercises';
import { useActiveWorkout } from '@/stores/activeWorkout';
import { relativeDay } from '@/lib/dates';
import { formatDuration } from '@/domain/units';
import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';
import { BarButton } from '@/ui/Sheet';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';
import { useNow } from '@/lib/useNow';
import { RoutineEditor } from '@/features/routines/LazyRoutineEditor';

const RoutineReorderList = lazy(() => import('@/features/routines/RoutineReorderList'));
import { startWorkout } from './startWorkout';
import { BackupReminder } from './BackupReminder';

export default function WorkoutHome() {
  const routines = useRoutines((s) => s.items);
  const workouts = useWorkouts((s) => s.items);
  const active = useActiveWorkout((s) => s.workout);
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const [reordering, setReordering] = useState(false);

  const next = useMemo(() => nextRoutine(routines, workouts), [routines, workouts]);
  const lastDone = useMemo(() => lastDoneByRoutine(workouts), [workouts]);

  const start = (routine?: Routine) => {
    if (!startWorkout(routine)) toast('Finish or discard your current workout first.');
    navigate('/live');
  };

  return (
    <Page
      title="Workout"
      trailing={
        routines.length > 1 ? (
          <BarButton bold={reordering} onClick={() => setReordering((v) => !v)}>
            {reordering ? 'Done' : 'Reorder'}
          </BarButton>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-6 px-4">
        <BackupReminder />

        {active && <ResumeCard name={active.name} startedAt={active.startedAt} onResume={() => navigate('/live')} />}

        {!active && next && <UpNextCard routine={next} lastDone={lastDone.get(next.id)} onStart={() => start(next)} />}

        {routines.length === 0 ? (
          <EmptyState
            icon="dumbbell"
            title="No routines yet"
            message="Create a routine like “Session A” for one-tap starts, or jump straight into an empty workout."
            action={
              <div className="flex flex-col gap-3">
                <Button size="lg" icon="plus" onClick={() => setEditing('new')}>
                  Create routine
                </Button>
                <Button size="lg" variant="secondary" onClick={() => start()}>
                  Start empty workout
                </Button>
              </div>
            }
          />
        ) : (
          <section aria-labelledby="routines-h">
            <div className="mb-2 flex items-center justify-between">
              <h2 id="routines-h" className="text-[22px] font-bold tracking-[-0.02em]">
                Routines
              </h2>
              <Button variant="plain" size="sm" icon="plus" onClick={() => setEditing('new')}>
                New
              </Button>
            </div>
            {reordering ? (
              <Suspense fallback={null}>
                <RoutineReorderList routines={routines} />
              </Suspense>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {routines.map((r) => (
                  <RoutineCard
                    key={r.id}
                    routine={r}
                    lastDone={lastDone.get(r.id)}
                    isNext={r.id === next?.id}
                    onOpen={() => setEditing(r)}
                    onStart={() => start(r)}
                  />
                ))}
              </div>
            )}
            {!active && (
              <Button block variant="secondary" size="lg" className="mt-4" icon="plus" onClick={() => start()}>
                Start empty workout
              </Button>
            )}
          </section>
        )}
      </div>

      <RoutineEditor
        open={editing !== null}
        onClose={() => setEditing(null)}
        routine={editing === 'new' || editing === null ? undefined : editing}
      />
    </Page>
  );
}

function useExerciseNames(routine: Routine) {
  const byId = useExercises((s) => s.byId);
  return routine.exercises.map((e) => byId[e.exerciseId]?.name).filter(Boolean).join(', ');
}

function UpNextCard({ routine, lastDone, onStart }: { routine: Routine; lastDone?: number; onStart: () => void }) {
  const names = useExerciseNames(routine);
  return (
    <section
      aria-label="Up next"
      className="animate-rise-in relative overflow-hidden card rounded-[var(--radius-panel)] p-6"
      style={{ backgroundImage: 'radial-gradient(140% 100% at 100% 0%, var(--accent-soft), transparent 62%)' }}
    >
      <div className="flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-accent-ink uppercase">
        <Icon name="sparkle" size={14} strokeWidth={2.5} /> Up next
      </div>
      <h2 className="mt-1 text-[32px] leading-tight font-bold tracking-[-0.02em]">{routine.name}</h2>
      <p className="mt-1 text-[15px] text-text-2">
        {routine.exercises.length} exercises · {lastDone ? `last done ${relativeDay(lastDone).toLowerCase()}` : 'not done yet'}
      </p>
      <p className="mt-2 line-clamp-2 text-[15px] text-text-2">{names}</p>
      <Button size="lg" block className="mt-5" icon="play" onClick={onStart}>
        Start {routine.name}
      </Button>
    </section>
  );
}

function ResumeCard({ name, startedAt, onResume }: { name: string; startedAt: number; onResume: () => void }) {
  const now = useNow(1000);
  return (
    <button
      type="button"
      onClick={onResume}
      className="pressable flex items-center gap-4 rounded-[var(--radius-panel)] bg-accent p-5 text-left text-on-accent shadow-[0_8px_24px_color-mix(in_srgb,var(--accent)_30%,transparent)]"
    >
      <span className="grid size-12 place-items-center rounded-full bg-on-accent/10">
        <Icon name="timer" size={26} strokeWidth={2.4} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold tracking-wide uppercase opacity-70">In progress</span>
        <span className="block truncate text-[20px] font-bold">{name}</span>
      </span>
      <span className="font-rounded text-[24px] font-semibold tabular">{formatDuration((now - startedAt) / 1000)}</span>
    </button>
  );
}

function RoutineCard({
  routine,
  lastDone,
  isNext,
  onOpen,
  onStart,
}: {
  routine: Routine;
  lastDone?: number;
  isNext: boolean;
  onOpen: () => void;
  onStart: () => void;
}) {
  const names = useExerciseNames(routine);
  return (
    <div className="flex flex-col card">
      <button type="button" onClick={onOpen} className="row-pressable flex-1 rounded-t-[var(--radius-card)] px-5 pt-4 pb-2 text-left">
        <div className="flex items-center gap-2">
          <span className="truncate text-[17px] font-semibold">{routine.name}</span>
          {isNext && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-px text-[11px] font-bold text-accent-ink">NEXT</span>}
          <Icon name="chevronRight" size={16} strokeWidth={2.5} className="ml-auto shrink-0 text-text-3" />
        </div>
        <p className="mt-1 line-clamp-2 text-[14px] text-text-2">{names || 'No exercises yet'}</p>
      </button>
      <div className="flex items-center justify-between gap-2 px-5 pb-4">
        <span className="text-[13px] text-text-2">{lastDone ? relativeDay(lastDone) : 'Never done'}</span>
        <Button size="sm" variant="tinted" icon="play" onClick={onStart} disabled={!routine.exercises.length}>
          Start
        </Button>
      </div>
    </div>
  );
}
