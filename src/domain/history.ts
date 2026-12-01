import type { ID, Workout, WorkoutSet } from './types';

export interface ExerciseSession {
  workoutId: ID;
  date: number;
  workoutName: string;
  notes: string;
  /** Completed sets in order, across all occurrences of the exercise in that workout. */
  sets: WorkoutSet[];
}

/** Completed sessions for one exercise, newest first. `workouts` must be sorted newest first. */
export function exerciseHistory(workouts: Workout[], exerciseId: ID, limit = Infinity): ExerciseSession[] {
  const out: ExerciseSession[] = [];
  for (const w of workouts) {
    const blocks = w.exercises.filter((e) => e.exerciseId === exerciseId);
    if (!blocks.length) continue;
    const sets = blocks.flatMap((b) => b.sets.filter((s) => s.completed));
    if (!sets.length) continue;
    out.push({ workoutId: w.id, date: w.startedAt, workoutName: w.name, notes: blocks.map((b) => b.notes).filter(Boolean).join('\n'), sets });
    if (out.length >= limit) break;
  }
  return out;
}

const hasNumbers = (s: WorkoutSet) => Boolean(s.reps || s.durationSec || s.weight);

/**
 * The most recent session of an exercise that has real numbers (for "previous"
 * values, autofill and progression). Sessions saved without logging are skipped.
 */
export function lastSession(workouts: Workout[], exerciseId: ID): ExerciseSession | undefined {
  for (const s of exerciseHistory(workouts, exerciseId)) {
    if (s.sets.some(hasNumbers)) return { ...s, sets: s.sets.filter(hasNumbers) };
  }
  return undefined;
}
