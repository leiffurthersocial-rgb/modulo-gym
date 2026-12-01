import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { ID, WorkoutExercise } from '@/domain/types';
import { formatDuration } from '@/domain/units';
import { MUSCLE_LABEL } from '@/domain/labels';
import { useActiveWorkout, workoutActions } from '@/stores/activeWorkout';
import { useExercises } from '@/stores/exercises';
import { useWorkouts } from '@/stores/workouts';
import { useSettings } from '@/stores/settings';
import { useRestTimer } from '@/stores/restTimer';
import { useNow } from '@/lib/useNow';
import { useWakeLock } from '@/lib/wakeLock';
import { TWO_PANE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';
import { Icon } from '@/ui/icons';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { SortableList } from '@/ui/SortableList';
import { undoToast } from '@/ui/toast';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';
import { ExerciseCard } from './ExerciseCard';
import { RestBar, RestPanel } from './RestTimerUI';
import { KeypadBar } from './KeypadBar';
import { DiscardSheet, FinishSheet } from './FinishSheet';

type PickerMode = { kind: 'add' } | { kind: 'replace'; weId: ID } | null;

export default function LiveWorkout() {
  const workout = useActiveWorkout((s) => s.workout);
  const focusedId = useActiveWorkout((s) => s.focusedId);
  const byId = useExercises((s) => s.byId);
  const history = useWorkouts((s) => s.items);
  const settings = useSettings((s) => s.settings);
  const restExpanded = useRestTimer((s) => s.expanded && s.timer !== null);
  const twoPane = useMediaQuery(TWO_PANE_QUERY);
  const navigate = useNavigate();
  const now = useNow(1000);
  const [menuFor, setMenuFor] = useState<ID | null>(null);
  const [picker, setPicker] = useState<PickerMode>(null);
  const [reordering, setReordering] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useWakeLock(Boolean(workout) && settings.keepAwake);

  const exercises = useMemo(() => workout?.exercises ?? [], [workout]);
  const focused = exercises.find((e) => e.id === focusedId) ?? exercises.find((e) => e.sets.some((s) => !s.completed)) ?? exercises[0];

  useEffect(() => {
    if (twoPane && focused && focused.id !== focusedId) workoutActions.focus(focused.id);
  }, [twoPane, focused, focusedId]);

  if (!workout) {
    // Just finished or discarded: that action navigates on its own.
    const ended = useActiveWorkout.getState().endedAt;
    if (ended && Date.now() - ended < 3000) return null;
    return <Navigate to="/workout" replace />;
  }

  const menuWe = exercises.find((e) => e.id === menuFor);
  const menuEx = menuWe ? byId[menuWe.exerciseId] : undefined;

  const removeExercise = (weId: ID) => {
    const name = byId[exercises.find((e) => e.id === weId)?.exerciseId ?? '']?.name ?? 'exercise';
    const undo = workoutActions.removeExercise(weId);
    undoToast(`Removed ${name}`, undo);
  };

  const card = (we: WorkoutExercise, large = false) => {
    const ex = byId[we.exerciseId];
    if (!ex) return null;
    return <ExerciseCard key={we.id} we={we} exercise={ex} history={history} settings={settings} onMenu={() => setMenuFor(we.id)} large={large} />;
  };

  const bottomPad = { paddingBottom: `calc(env(safe-area-inset-bottom) + ${restExpanded ? 140 : 32}px)` };

  const addButton = (
    <Button block size="lg" variant="tinted" icon="plus" onClick={() => setPicker({ kind: 'add' })}>
      Add exercise
    </Button>
  );

  const footer = (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor="workout-notes" className="mb-2 block px-1 text-[19px] leading-tight font-bold tracking-tight text-text">
          Workout notes
        </label>
        <textarea
          id="workout-notes"
          value={workout.notes}
          onChange={(e) => workoutActions.setNotes(e.target.value)}
          rows={2}
          placeholder="Optional"
          className="block w-full resize-none card px-4 py-3 text-[17px] text-text outline-none placeholder:text-text-3"
        />
      </div>
      <Button block variant="danger" onClick={() => setDiscarding(true)}>
        Discard workout
      </Button>
    </div>
  );

  return (
    <div className="flex h-full flex-col bg-grouped">
      {/* Header */}
      <header className="pt-safe px-safe relative z-20 shrink-0 bg-grouped">
        <div className="flex h-[58px] items-center gap-2 px-4">
          <button
            type="button"
            onClick={() => navigate('/workout')}
            aria-label="Minimize workout"
            className="glass-flat pressable grid size-11 place-items-center rounded-full text-text"
          >
            <Icon name="chevronDown" size={22} strokeWidth={2.6} />
          </button>
          <div className="min-w-0 flex-1 text-center">
            {editingName ? (
              <input
                autoFocus
                value={workout.name}
                onChange={(e) => workoutActions.rename(e.target.value)}
                onBlur={() => setEditingName(false)}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                aria-label="Workout name"
                className="w-full bg-transparent text-center text-[16px] font-semibold outline-none"
              />
            ) : (
              <button type="button" onClick={() => setEditingName(true)} className="max-w-full truncate text-[16px] font-bold tracking-tight" aria-label={`Workout name: ${workout.name}. Tap to rename`}>
                {workout.name}
              </button>
            )}
            <div className="font-rounded text-[14px] font-semibold text-accent-ink tabular" aria-label="Elapsed time">
              {formatDuration((now - workout.startedAt) / 1000)}
            </div>
          </div>
          <Button size="sm" onClick={() => setFinishing(true)} className="px-5">
            Finish
          </Button>
        </div>
        <RestBar />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full h-5 bg-gradient-to-b from-[var(--bg-grouped)] to-transparent" />
      </header>

      {twoPane ? (
        <div className="px-safe flex min-h-0 flex-1">
          {/* Left: exercise list */}
          <aside className="scroller scroller-locked w-[min(36%,380px)] shrink-0 p-4 pr-2" style={bottomPad} aria-label="Exercises">
            <SortableList
              items={exercises}
              onReorder={workoutActions.reorderExercises}
              className="flex flex-col gap-2"
              renderItem={(we, handle) => {
                const ex = byId[we.exerciseId];
                const done = we.sets.filter((s) => s.completed).length;
                const active = we.id === focused?.id;
                return (
                  <div className={`flex items-center rounded-[18px] pr-3 transition-all duration-300 ${active ? 'bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent-ink)]' : 'bg-surface shadow-[var(--shadow-card)]'}`}>
                    {handle}
                    <button type="button" onClick={() => workoutActions.focus(we.id)} className="min-w-0 flex-1 py-3 text-left" aria-current={active}>
                      <span className="block truncate text-[16px] font-semibold">{ex?.name}</span>
                      <span className="block truncate text-[13px] text-text-2">{ex ? MUSCLE_LABEL[ex.primaryMuscle] : ''}</span>
                    </button>
                    <SetProgress done={done} total={we.sets.length} />
                  </div>
                );
              }}
            />
            <div className="mt-4">{addButton}</div>
            <div className="mt-8">{footer}</div>
          </aside>
          {/* Right: focused exercise */}
          <main ref={scrollRef} className="scroller scroller-locked min-w-0 flex-1 p-4" style={bottomPad}>
            <div className="mx-auto max-w-[720px]">
              {focused ? (
                <>
                  {card(focused, true)}
                  <NextExerciseButton exercises={exercises} current={focused} names={(id) => byId[id]?.name ?? ''} />
                </>
              ) : (
                <EmptyLive onAdd={() => setPicker({ kind: 'add' })} />
              )}
            </div>
          </main>
        </div>
      ) : (
        <main ref={scrollRef} className="scroller scroller-locked px-safe min-h-0 flex-1" style={bottomPad}>
          <div className="mx-auto flex max-w-[720px] flex-col gap-3 px-3 pt-3">
            {exercises.length === 0 && <EmptyLive onAdd={() => setPicker({ kind: 'add' })} />}
            {exercises.map((we) => card(we))}
            {exercises.length > 0 && <div className="pt-1">{addButton}</div>}
            <div className="pt-6">{footer}</div>
          </div>
        </main>
      )}

      <RestPanel />
      <KeypadBar />

      {/* Exercise menu */}
      <Sheet open={Boolean(menuWe)} onClose={() => setMenuFor(null)} size="auto" title={menuEx?.name}>
        {menuWe && (
          <div className="pt-2 pb-4">
            <ListSection>
              <ListRow
                title="Replace exercise"
                icon="swap"
                onClick={() => {
                  setMenuFor(null);
                  setPicker({ kind: 'replace', weId: menuWe.id });
                }}
              />
              <ListRow
                title="Reorder exercises"
                icon="reorder"
                onClick={() => {
                  setMenuFor(null);
                  setReordering(true);
                }}
              />
              <ListRow
                title="Exercise details"
                icon="info"
                onClick={() => {
                  setMenuFor(null);
                  navigate(`/exercises/${menuWe.exerciseId}`);
                }}
              />
            </ListSection>
            <ListSection>
              <ListRow
                title="Remove exercise"
                icon="trash"
                iconTone="danger"
                destructive
                onClick={() => {
                  setMenuFor(null);
                  removeExercise(menuWe.id);
                }}
              />
            </ListSection>
          </div>
        )}
      </Sheet>

      {/* Reorder (phone) */}
      <Sheet open={reordering} onClose={() => setReordering(false)} title="Reorder" leading={null} trailing={<Button variant="plain" size="sm" onClick={() => setReordering(false)}>Done</Button>}>
        <div className="p-4">
          <SortableList
            items={exercises}
            onReorder={workoutActions.reorderExercises}
            className="flex flex-col gap-2"
            renderItem={(we, handle) => (
              <div className="flex items-center rounded-[18px] bg-surface pr-4">
                {handle}
                <span className="flex-1 truncate py-3.5 text-[17px] font-semibold">{byId[we.exerciseId]?.name}</span>
                <span className="text-[14px] text-text-2 tabular">{we.sets.length} sets</span>
              </div>
            )}
          />
        </div>
      </Sheet>

      <ExercisePicker
        open={picker !== null}
        multiple={picker?.kind !== 'replace'}
        onClose={() => setPicker(null)}
        onPick={(list) => {
          if (picker?.kind === 'replace') {
            workoutActions.replaceExercise(picker.weId, list[0].id);
          } else {
            const ids = workoutActions.addExercises(list.map((e) => e.id));
            if (ids[0]) {
              workoutActions.focus(ids[0]);
              window.setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }), 350);
            }
          }
        }}
      />

      <FinishSheet open={finishing} onClose={() => setFinishing(false)} workout={workout} />
      <DiscardSheet open={discarding} onClose={() => setDiscarding(false)} />
    </div>
  );
}

function SetProgress({ done, total }: { done: number; total: number }) {
  const complete = total > 0 && done >= total;
  return (
    <span
      className={`ml-2 grid h-7 min-w-[44px] place-items-center rounded-full px-2 text-[13px] font-bold tabular ${complete ? 'bg-accent text-on-accent' : 'bg-surface-2 text-text-2'}`}
      aria-label={`${done} of ${total} sets done`}
    >
      {complete ? <Icon name="check" size={15} strokeWidth={3} /> : `${done}/${total}`}
    </span>
  );
}

function NextExerciseButton({ exercises, current, names }: { exercises: WorkoutExercise[]; current: WorkoutExercise; names: (id: ID) => string }) {
  const i = exercises.findIndex((e) => e.id === current.id);
  const next = exercises.slice(i + 1).find((e) => e.sets.some((s) => !s.completed)) ?? exercises[i + 1];
  if (!next) return null;
  return (
    <button
      type="button"
      onClick={() => workoutActions.focus(next.id)}
      className="pressable mt-4 flex w-full items-center justify-between rounded-[18px] bg-surface px-4 py-3 text-left"
    >
      <span>
        <span className="block text-[12px] font-semibold tracking-wide text-text-2 uppercase">Next exercise</span>
        <span className="block text-[17px] font-semibold">{names(next.exerciseId)}</span>
      </span>
      <Icon name="chevronRight" size={20} strokeWidth={2.5} className="text-text-3" />
    </button>
  );
}

function EmptyLive({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-[24px] bg-accent-soft text-accent-ink">
        <Icon name="dumbbell" size={32} />
      </div>
      <h2 className="text-[20px] font-semibold">Empty workout</h2>
      <p className="mt-1.5 max-w-xs text-[15px] text-text-2">Add your first exercise to start logging sets.</p>
      <Button size="lg" icon="plus" className="mt-6" onClick={onAdd}>
        Add exercise
      </Button>
    </div>
  );
}
