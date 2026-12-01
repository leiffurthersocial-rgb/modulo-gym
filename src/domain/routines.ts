import type { ID, Routine, RoutineExercise, Workout } from './types';
import { newId } from '@/lib/id';

/** Most recent start time per routine id. `workouts` may be in any order. */
export function lastDoneByRoutine(workouts: Workout[]): Map<ID, number> {
  const map = new Map<ID, number>();
  for (const w of workouts) {
    if (!w.routineId) continue;
    const prev = map.get(w.routineId);
    if (prev === undefined || w.startedAt > prev) map.set(w.routineId, w.startedAt);
  }
  return map;
}

/**
 * "Start next": the rotation routine done least recently. Never-done routines
 * come first (in list order); ties keep list order.
 */
export function nextRoutine(routines: Routine[], workouts: Workout[], activeProgramId?: ID): Routine | undefined {
  const inScope = activeProgramId ? routines.filter((r) => r.programId === activeProgramId) : routines;
  const candidates = inScope.filter((r) => r.inRotation && r.exercises.length > 0);
  if (!candidates.length) return undefined;
  const last = lastDoneByRoutine(workouts);
  return [...candidates].sort((a, b) => {
    const la = last.get(a.id) ?? -Infinity;
    const lb = last.get(b.id) ?? -Infinity;
    return la === lb ? a.order - b.order : la - lb;
  })[0];
}

export const routineExercise = (exerciseId: ID, p: Partial<RoutineExercise> = {}): RoutineExercise => ({
  id: newId(),
  exerciseId,
  targetSets: 3,
  repMin: 8,
  repMax: 12,
  targetRir: 2,
  ...p,
});

/** Starter A/B full-body templates offered during onboarding. */
export function starterRoutines(): { name: string; exercises: RoutineExercise[] }[] {
  return [
    {
      name: 'Session A',
      exercises: [
        routineExercise('bb-back-squat', { repMin: 5, repMax: 8 }),
        routineExercise('bb-bench-press', { repMin: 5, repMax: 8 }),
        routineExercise('cable-seated-row', { repMin: 8, repMax: 12 }),
        routineExercise('db-lateral-raise', { repMin: 10, repMax: 15 }),
        routineExercise('db-curl', { repMin: 10, repMax: 15 }),
      ],
    },
    {
      name: 'Session B',
      exercises: [
        routineExercise('bb-romanian-deadlift', { repMin: 6, repMax: 10 }),
        routineExercise('bb-overhead-press', { repMin: 5, repMax: 8 }),
        routineExercise('cable-lat-pulldown', { repMin: 8, repMax: 12 }),
        routineExercise('machine-leg-extension', { repMin: 10, repMax: 15 }),
        routineExercise('cable-pushdown', { repMin: 10, repMax: 15 }),
      ],
    },
  ];
}
