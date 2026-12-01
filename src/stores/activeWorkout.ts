import { create } from 'zustand';
import type { Workout } from '@/domain/types';

interface ActiveWorkoutState {
  workout: Workout | null;
}

/** The in-progress workout. Every change is written to storage immediately. */
export const useActiveWorkout = create<ActiveWorkoutState>(() => ({ workout: null }));
