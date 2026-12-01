import type { Routine } from '@/domain/types';
import { buildWorkout } from '@/domain/session';
import { useActiveWorkout } from '@/stores/activeWorkout';
import { useExercises } from '@/stores/exercises';
import { useWorkouts } from '@/stores/workouts';
import { useRestTimer } from '@/stores/restTimer';

/** Creates the in-progress workout (pre-filled from history). Returns false if one is already running. */
export function startWorkout(routine?: Routine): boolean {
  if (useActiveWorkout.getState().workout) return false;
  const workout = buildWorkout(routine, useExercises.getState().byId, useWorkouts.getState().items);
  useRestTimer.setState({ timer: null });
  useActiveWorkout.setState({ workout });
  return true;
}
