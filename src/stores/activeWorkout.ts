import { create } from 'zustand';
import type { ID, SetType, Workout, WorkoutExercise, WorkoutSet } from '@/domain/types';
import { newSet, workoutExerciseFor } from '@/domain/session';
import { useWorkouts } from './workouts';

interface ActiveWorkoutState {
  workout: Workout | null;
  /** When the workout was last finished/discarded (lets the live screen skip its redirect). */
  endedAt?: number;
  /** Selected exercise in the iPad two-pane layout. */
  focusedId: ID | null;
}

/**
 * The in-progress workout. Every change is written to storage immediately by
 * the sync layer, so a crash or force-quit resumes exactly where you were.
 */
export const useActiveWorkout = create<ActiveWorkoutState>(() => ({ workout: null, focusedId: null }));

const touch = (w: Workout): Workout => ({ ...w, updatedAt: Date.now() });

function mutate(fn: (w: Workout) => Workout) {
  const w = useActiveWorkout.getState().workout;
  if (!w) return;
  useActiveWorkout.setState({ workout: touch(fn(w)) });
}

function mapExercise(weId: ID, fn: (we: WorkoutExercise) => WorkoutExercise) {
  mutate((w) => ({ ...w, exercises: w.exercises.map((we) => (we.id === weId ? fn(we) : we)) }));
}

function mapSet(weId: ID, setId: ID, fn: (s: WorkoutSet) => WorkoutSet) {
  mapExercise(weId, (we) => ({ ...we, sets: we.sets.map((s) => (s.id === setId ? fn(s) : s)) }));
}

const history = () => useWorkouts.getState().items;

export const workoutActions = {
  rename: (name: string) => mutate((w) => ({ ...w, name })),
  setNotes: (notes: string) => mutate((w) => ({ ...w, notes })),
  setStartedAt: (startedAt: number) => mutate((w) => ({ ...w, startedAt })),
  focus: (focusedId: ID | null) => useActiveWorkout.setState({ focusedId }),

  updateSet: (weId: ID, setId: ID, patch: Partial<WorkoutSet>) => mapSet(weId, setId, (s) => ({ ...s, ...patch })),

  /** Toggles completion. Returns the new completed state. */
  toggleSet: (weId: ID, setId: ID): boolean => {
    let completed = false;
    mapSet(weId, setId, (s) => {
      completed = !s.completed;
      return { ...s, completed, completedAt: completed ? Date.now() : undefined };
    });
    return completed;
  },

  setType: (weId: ID, setId: ID, type: SetType) => mapSet(weId, setId, (s) => ({ ...s, type })),

  /** Adds a set copying the last set's values (like Hevy/Strong). */
  addSet: (weId: ID) =>
    mapExercise(weId, (we) => {
      const last = we.sets.at(-1);
      const type: SetType = last?.type === 'warmup' ? 'working' : (last?.type ?? 'working');
      return {
        ...we,
        sets: [...we.sets, newSet(type, last ? { weight: last.weight, reps: last.reps, durationSec: last.durationSec, rir: last.rir } : {})],
      };
    }),

  duplicateSet: (weId: ID, setId: ID) =>
    mapExercise(weId, (we) => {
      const i = we.sets.findIndex((s) => s.id === setId);
      if (i < 0) return we;
      const src = we.sets[i];
      const copy = newSet(src.type, { weight: src.weight, reps: src.reps, durationSec: src.durationSec, rir: src.rir });
      const sets = [...we.sets];
      sets.splice(i + 1, 0, copy);
      return { ...we, sets };
    }),

  /** Removes a set and returns a function that undoes it. */
  removeSet: (weId: ID, setId: ID): (() => void) => {
    const we = useActiveWorkout.getState().workout?.exercises.find((e) => e.id === weId);
    const index = we?.sets.findIndex((s) => s.id === setId) ?? -1;
    const removed = index >= 0 ? we?.sets[index] : undefined;
    mapExercise(weId, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }));
    return () => {
      if (!removed) return;
      mapExercise(weId, (e) => {
        const sets = [...e.sets];
        sets.splice(Math.min(index, sets.length), 0, removed);
        return { ...e, sets };
      });
    };
  },

  addExercises: (exerciseIds: ID[]): ID[] => {
    const added = exerciseIds.map((id) => workoutExerciseFor(id, history()));
    mutate((w) => ({ ...w, exercises: [...w.exercises, ...added] }));
    return added.map((a) => a.id);
  },

  /** Swaps the exercise, keeping the number of sets but refilling from the new exercise's history. */
  replaceExercise: (weId: ID, exerciseId: ID) =>
    mapExercise(weId, (we) => {
      const fresh = workoutExerciseFor(exerciseId, history(), { targetSets: Math.max(1, we.sets.filter((s) => s.type !== 'warmup').length) });
      return { ...we, exerciseId, sets: fresh.sets, notes: '' };
    }),

  removeExercise: (weId: ID): (() => void) => {
    const w = useActiveWorkout.getState().workout;
    const index = w?.exercises.findIndex((e) => e.id === weId) ?? -1;
    const removed = index >= 0 ? w?.exercises[index] : undefined;
    mutate((x) => ({ ...x, exercises: x.exercises.filter((e) => e.id !== weId) }));
    return () => {
      if (!removed) return;
      mutate((x) => {
        const list = [...x.exercises];
        list.splice(Math.min(index, list.length), 0, removed);
        return { ...x, exercises: list };
      });
    };
  },

  reorderExercises: (exercises: WorkoutExercise[]) => mutate((w) => ({ ...w, exercises })),
  setExerciseNotes: (weId: ID, notes: string) => mapExercise(weId, (we) => ({ ...we, notes })),
  setExerciseRest: (weId: ID, restSeconds: number | undefined) => mapExercise(weId, (we) => ({ ...we, restSeconds })),

  /** Applies a weight to every not-yet-completed working set. */
  applyWeight: (weId: ID, weight: number) =>
    mapExercise(weId, (we) => ({
      ...we,
      sets: we.sets.map((s) => (s.completed || s.type === 'warmup' ? s : { ...s, weight })),
    })),

  /** Removes the active workout and returns it (used by Finish/Discard). */
  take: (): Workout | null => {
    const w = useActiveWorkout.getState().workout;
    useActiveWorkout.setState({ workout: null, focusedId: null, endedAt: Date.now() });
    return w;
  },
};

/** Marks every unchecked set as done (values kept as entered, possibly empty). */
export function markAllDone(w: Workout, at = Date.now()): Workout {
  return {
    ...w,
    exercises: w.exercises.map((we) => ({
      ...we,
      sets: we.sets.map((s) => (s.completed ? s : { ...s, completed: true, completedAt: at })),
    })),
  };
}

/**
 * The finished workout to save: only completed sets, only exercises that have
 * any. With `includeUnchecked`, unchecked sets are saved as done too, so a
 * workout can be recorded even when nothing was logged.
 */
export function finalizeWorkout(w: Workout, endedAt = Date.now(), includeUnchecked = false): Workout {
  const src = includeUnchecked ? markAllDone(w, endedAt) : w;
  return {
    ...src,
    endedAt,
    updatedAt: endedAt,
    exercises: src.exercises
      .map((we) => ({ ...we, sets: we.sets.filter((s) => s.completed) }))
      .filter((we) => we.sets.length > 0),
  };
}
