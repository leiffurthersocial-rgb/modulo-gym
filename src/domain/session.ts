import type { Exercise, ID, Routine, SetType, Workout, WorkoutExercise, WorkoutSet } from './types';
import { lastSession } from './history';
import { newId } from '@/lib/id';

export function newSet(type: SetType = 'working', p: Partial<WorkoutSet> = {}): WorkoutSet {
  return { id: newId(), type, completed: false, ...p };
}

/**
 * Aligns a previous session's sets with the current set list: the k-th set of
 * a given type maps to the k-th set of the same type last time.
 */
export function alignPrevious<T extends Pick<WorkoutSet, 'type'>, P extends Pick<WorkoutSet, 'type'>>(
  current: T[],
  previous: P[],
): (P | undefined)[] {
  const byType: Record<SetType, P[]> = { warmup: [], working: [], failure: [] };
  for (const p of previous) byType[p.type].push(p);
  // Failure sets fall back to working sets from last time.
  const counters: Record<SetType, number> = { warmup: 0, working: 0, failure: 0 };
  return current.map((s) => {
    const idx = counters[s.type]++;
    const pool = byType[s.type].length ? byType[s.type] : s.type === 'failure' ? byType.working : [];
    return pool[idx];
  });
}

/** Builds the set list for an exercise, pre-filled from the last session. */
export function buildSets(targetSets: number, history: Workout[], exerciseId: ID): WorkoutSet[] {
  const last = lastSession(history, exerciseId);
  const prevSets = last?.sets ?? [];
  const warmups = prevSets.filter((s) => s.type === 'warmup');
  const count = Math.max(1, targetSets);
  const skeleton: WorkoutSet[] = [...warmups.map(() => newSet('warmup')), ...Array.from({ length: count }, () => newSet('working'))];
  const aligned = alignPrevious(skeleton, prevSets);
  const lastWorking = [...prevSets].reverse().find((s) => s.type !== 'warmup');
  return skeleton.map((s, i) => {
    const p = aligned[i] ?? (s.type === 'working' ? lastWorking : undefined);
    return p ? { ...s, weight: p.weight, reps: p.reps, durationSec: p.durationSec } : s;
  });
}

export function workoutExerciseFor(
  exerciseId: ID,
  history: Workout[],
  opts: { targetSets?: number; routineExercise?: Routine['exercises'][number] } = {},
): WorkoutExercise {
  const re = opts.routineExercise;
  return {
    id: newId(),
    exerciseId,
    routineExerciseId: re?.id,
    notes: '',
    restSeconds: re?.restSeconds,
    target: re ? { sets: re.targetSets, repMin: re.repMin, repMax: re.repMax, rir: re.targetRir } : undefined,
    sets: buildSets(re?.targetSets ?? opts.targetSets ?? 3, history, exerciseId),
  };
}

export function defaultWorkoutName(now: number): string {
  const h = new Date(now).getHours();
  if (h < 5) return 'Night Workout';
  if (h < 12) return 'Morning Workout';
  if (h < 17) return 'Afternoon Workout';
  if (h < 21) return 'Evening Workout';
  return 'Night Workout';
}

export function buildWorkout(
  routine: Routine | undefined,
  exercisesById: Record<ID, Exercise>,
  history: Workout[],
  now = Date.now(),
): Workout {
  return {
    id: newId(),
    routineId: routine?.id,
    programId: routine?.programId,
    name: routine?.name ?? defaultWorkoutName(now),
    startedAt: now,
    notes: '',
    updatedAt: now,
    exercises: (routine?.exercises ?? [])
      .filter((re) => exercisesById[re.exerciseId])
      .map((re) => workoutExerciseFor(re.exerciseId, history, { routineExercise: re })),
  };
}
