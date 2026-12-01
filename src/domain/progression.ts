import { lastSession } from './history';
import type { Exercise, IncrementKind, Settings, Workout, WorkoutExercise } from './types';
import { fromDisplay } from './units';

export interface ProgressionHint {
  /** Suggested load in kg (or pin number for pin_reps). */
  suggested: number;
  previous: number;
  repMax: number;
}

export function incrementKind(e: Pick<Exercise, 'equipment'>): IncrementKind {
  return e.equipment === 'barbell' ? 'barbell' : e.equipment === 'dumbbell' ? 'dumbbell' : 'other';
}

/** Increment in kg (or 1 pin for pin_reps). */
export function incrementKg(e: Pick<Exercise, 'equipment' | 'trackingType'>, settings: Pick<Settings, 'units' | 'increments'>): number {
  if (e.trackingType === 'pin_reps') return 1;
  return fromDisplay(settings.increments[settings.units][incrementKind(e)], settings.units);
}

/**
 * If every working set last time reached the top of the rep range, suggest
 * adding one increment to the heaviest working weight.
 */
export function progressionHint(
  we: Pick<WorkoutExercise, 'exerciseId' | 'target'>,
  exercise: Pick<Exercise, 'equipment' | 'trackingType'>,
  history: Workout[],
  settings: Pick<Settings, 'units' | 'increments'>,
): ProgressionHint | null {
  if (!we.target) return null;
  if (!['weight_reps', 'weighted_bodyweight', 'pin_reps'].includes(exercise.trackingType)) return null;
  const last = lastSession(history, we.exerciseId);
  if (!last) return null;
  const working = last.sets.filter((s) => s.type !== 'warmup');
  if (!working.length) return null;
  const top = we.target.repMax;
  if (!working.every((s) => (s.reps ?? 0) >= top)) return null;
  const heaviest = Math.max(...working.map((s) => s.weight ?? 0));
  if (heaviest <= 0 && exercise.trackingType !== 'weighted_bodyweight') return null;
  return { previous: heaviest, suggested: heaviest + incrementKg(exercise, settings), repMax: top };
}
