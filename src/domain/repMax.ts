import { epley, isCountedSet, LOAD_TRACKING } from './e1rm';
import type { ID, TrackingType, Workout } from './types';

export interface RepMaxRow {
  reps: number;
  /** Heaviest weight actually lifted for AT LEAST this many reps. */
  actual?: { weight: number; reps: number; date: number; workoutId: ID };
  /** Epley estimate from the best e1RM (0 when there's no history). */
  estimated: number;
}

/**
 * Rep-max table for one exercise: for each rep count 1…maxReps, the heaviest
 * weight lifted for at least that many reps, plus an Epley estimate from the
 * best e1RM ever. A set of 100 × 8 counts as the 1- through 8-rep max unless
 * something heavier was done for that many reps.
 */
export function repMaxTable(workouts: Workout[], exerciseId: ID, tracking: TrackingType, maxReps = 12): RepMaxRow[] {
  const best: (RepMaxRow['actual'] | undefined)[] = Array.from({ length: maxReps + 1 }, () => undefined);
  let bestE1rm = 0;
  if (LOAD_TRACKING.has(tracking)) {
    // Oldest first so that ties keep the first time it was achieved.
    const ordered = [...workouts].sort((a, b) => a.startedAt - b.startedAt);
    for (const w of ordered) {
      for (const we of w.exercises) {
        if (we.exerciseId !== exerciseId) continue;
        for (const s of we.sets) {
          if (!isCountedSet(s)) continue;
          const weight = s.weight ?? 0;
          const reps = s.reps ?? 0;
          if (weight <= 0 || reps <= 0) continue;
          bestE1rm = Math.max(bestE1rm, epley(weight, reps));
          for (let n = 1; n <= Math.min(reps, maxReps); n++) {
            const cur = best[n];
            if (!cur || weight > cur.weight + 1e-9) best[n] = { weight, reps, date: w.startedAt, workoutId: w.id };
          }
        }
      }
    }
  }
  return Array.from({ length: maxReps }, (_, i) => {
    const reps = i + 1;
    return { reps, actual: best[reps], estimated: bestE1rm === 0 ? 0 : reps === 1 ? bestE1rm : bestE1rm / (1 + reps / 30) };
  });
}
