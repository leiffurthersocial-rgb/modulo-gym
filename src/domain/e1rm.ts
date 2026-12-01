import type { TrackingType, WorkoutSet } from './types';

/**
 * Epley estimated one-rep max: w × (1 + reps / 30).
 * A single rep returns the weight itself. Returns 0 for invalid input.
 */
export function epley(weight: number, reps: number): number {
  if (!(weight > 0) || !(reps > 0) || !Number.isFinite(weight) || !Number.isFinite(reps)) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Tracking types where a load-based e1RM is meaningful (higher load = harder). */
export const LOAD_TRACKING: ReadonlySet<TrackingType> = new Set(['weight_reps', 'weighted_bodyweight', 'pin_reps']);

export function setE1rm(set: Pick<WorkoutSet, 'weight' | 'reps'>, tracking: TrackingType): number {
  if (!LOAD_TRACKING.has(tracking)) return 0;
  return epley(set.weight ?? 0, set.reps ?? 0);
}

export function setVolume(set: Pick<WorkoutSet, 'weight' | 'reps'>, tracking: TrackingType): number {
  if (!LOAD_TRACKING.has(tracking)) return 0;
  return (set.weight ?? 0) * (set.reps ?? 0);
}

/** Sets that count toward stats: completed, not warm-ups. */
export const isCountedSet = (s: Pick<WorkoutSet, 'completed' | 'type'>) => s.completed && s.type !== 'warmup';
