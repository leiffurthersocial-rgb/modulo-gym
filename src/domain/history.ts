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

/** The most recent completed session of an exercise (for "previous" values). */
export const lastSession = (workouts: Workout[], exerciseId: ID) => exerciseHistory(workouts, exerciseId, 1)[0];
