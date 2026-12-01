import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Routine } from '@/domain/types';
import { lastDoneByRoutine, nextRoutine } from '@/domain/routines';
import { useRoutines } from '@/stores/routines';
import { useWorkouts } from '@/stores/workouts';
import { usePrograms } from '@/stores/programs';
import { useSettings } from '@/stores/settings';
import { useActiveWorkout } from '@/stores/activeWorkout';
import { relativeDay } from '@/lib/dates';
import { formatDuration } from '@/domain/units';
import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';
import { Button, IconButton } from '@/ui/Button';
import { BarButton } from '@/ui/Sheet';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';
import { useNow } from '@/lib/useNow';
import { RoutineEditor } from '@/features/routines/LazyRoutineEditor';
import { RoutineCard, useExerciseNames } from '@/features/routines/RoutineCard';
import { ProgramSwitcher } from '@/features/programs/ProgramSwitcher';
import { ProgramEditor } from '@/features/programs/ProgramEditor';

const RoutineReorderList = lazy(() => import('@/features/routines/RoutineReorderList'));
import { startWorkout } from './startWorkout';
import { BackupReminder } from './BackupReminder';
import { WeekSummary } from './WeekSummary';

export default function WorkoutHome() {
  const routines = useRoutines((s) => s.items);
  const programs = usePrograms((s) => s.items);
  const activeProgramId = useSettings((s) => s.settings.activeProgramId);
  const workouts = useWorkouts((s) => s.items);
  const active = useActiveWorkout((s) => s.workout);
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const [reordering, setReordering] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [creatingProgram, setCreatingProgram] = useState(false);

  const program = programs.find((p) => p.id === activeProgramId);
  const programId = program?.id;
  const sessions = useMemo(() => (programId ? routines.filter((r) => r.programId === programId) : routines.filter((r) => !r.programId)), [routines, programId]);
  const others = useMemo(() => (programId ? routines.filter((r) => !r.programId || !programs.some((p) => p.id === r.programId)) : []), [routines, programs, programId]);
  const next = useMemo(() => nextRoutine(routines, workouts, programId), [routines, workouts, programId]);
  const lastDone = useMemo(() => lastDoneByRoutine(workouts), [workouts]);

  const start = (routine?: Routine) => {
    if (!startWorkout(routine)) toast('Finish or discard your current workout first.');
    navigate('/live');
  };

  const nothingYet = routines.length === 0 && programs.length === 0;

  return (
    <Page
      title="Workout"
      trailing={<IconButton icon="layers" label="Programs" onClick={() => navigate('/workout/programs')} />}
      accessory={
        programs.length > 0 ? (
          <div className="px-4 pb-3">
            <button
              type="button"
              onClick={() => setSwitching(true)}
              className="glass-flat pressable inline-flex h-10 max-w-full items-center gap-2 rounded-full pr-3.5 pl-2 text-[15px] font-semibold"
              aria-label={`Active program: ${program?.name ?? 'none'}. Change program`}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-grad text-on-accent">
                <Icon name="layers" size={15} strokeWidth={2.4} />
              </span>
              <span className="truncate">{program?.name ?? 'Choose a program'}</span>
              <Icon name="chevronDown" size={14} strokeWidth={2.75} className="shrink-0 text-text-2" />
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-6 px-4">
        <BackupReminder />

        {active && <ResumeCard name={active.name} startedAt={active.startedAt} onResume={() => navigate('/live')} />}

        <WeekSummary />

        {!active && next && <UpNextCard routine={next} programName={program?.name} lastDone={lastDone.get(next.id)} onStart={() => start(next)} />}

        {nothingYet ? (
          <EmptyState
            icon="layers"
            title="Set up your program"
            message="A program holds the sessions you rotate through, like “Upper A / Lower A”. Or jump straight into an empty workout."
            action={
              <div className="flex flex-col gap-3">
                <Button size="lg" icon="plus" onClick={() => setCreatingProgram(true)}>
                  Create program
                </Button>
                <Button size="lg" variant="secondary" onClick={() => start()}>
                  Start empty workout
                </Button>
              </div>
            }
          />
        ) : (
          <section aria-labelledby="sessions-h">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 id="sessions-h" className="min-w-0 truncate text-[22px] font-bold tracking-[-0.02em]">
                {program ? 'Sessions' : 'Your sessions'}
              </h2>
              <div className="flex shrink-0 items-center gap-1">
                {sessions.length > 1 && (
                  <BarButton bold={reordering} onClick={() => setReordering((v) => !v)}>
                    {reordering ? 'Done' : 'Reorder'}
                  </BarButton>
                )}
                <Button variant="plain" size="sm" icon="plus" onClick={() => setEditing('new')}>
                  New
                </Button>
              </div>
            </div>
            {sessions.length === 0 ? (
              <p className="card px-5 py-6 text-center text-[15px] text-text-2">
                No sessions in {program ? `“${program.name}”` : 'here'} yet. Tap New to add one.
              </p>
            ) : reordering ? (
              <Suspense fallback={null}>
                <RoutineReorderList routines={sessions} />
              </Suspense>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {sessions.map((r) => (
                  <RoutineCard key={r.id} routine={r} lastDone={lastDone.get(r.id)} isNext={r.id === next?.id} onOpen={() => setEditing(r)} onStart={() => start(r)} />
                ))}
              </div>
            )}

            {others.length > 0 && !reordering && (
              <>
                <h2 className="mt-8 mb-2 text-[19px] font-bold tracking-tight">Other sessions</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {others.map((r) => (
                    <RoutineCard key={r.id} routine={r} lastDone={lastDone.get(r.id)} onOpen={() => setEditing(r)} onStart={() => start(r)} />
                  ))}
                </div>
              </>
            )}

            {!active && (
              <Button block variant="secondary" size="lg" className="mt-4" icon="plus" onClick={() => start()}>
                Start empty workout
              </Button>
            )}
          </section>
        )}
      </div>

      <RoutineEditor open={editing !== null} onClose={() => setEditing(null)} routine={editing === 'new' || editing === null ? undefined : editing} defaultProgramId={programId} />
      <ProgramSwitcher open={switching} onClose={() => setSwitching(false)} />
      <ProgramEditor open={creatingProgram} onClose={() => setCreatingProgram(false)} onCreated={(p) => navigate(`/workout/programs/${p.id}`)} />
    </Page>
  );
}

function UpNextCard({ routine, programName, lastDone, onStart }: { routine: Routine; programName?: string; lastDone?: number; onStart: () => void }) {
  const names = useExerciseNames(routine);
  return (
    <section
      aria-label="Up next"
      className="animate-rise-in relative overflow-hidden card rounded-[var(--radius-panel)] p-6"
      style={{ backgroundImage: 'var(--hero-glow)' }}
    >
      <div className="flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-accent-ink uppercase">
        <Icon name="sparkle" size={14} strokeWidth={2.5} /> Up next{programName ? <span className="truncate normal-case tracking-normal text-text-2">· {programName}</span> : null}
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
      className="pressable flex items-center gap-4 rounded-[var(--radius-panel)] bg-accent-grad p-5 text-left text-on-accent shadow-[0_10px_30px_-8px_rgb(217_58_16/0.6)]"
    >
      <span className="grid size-12 place-items-center rounded-full bg-white/15">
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
