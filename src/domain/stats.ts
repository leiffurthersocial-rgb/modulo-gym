import { addWeeks, startOfWeek } from 'date-fns';
import { epley, isCountedSet, LOAD_TRACKING, setVolume } from './e1rm';
import type { Exercise, ID, Muscle, TrackingType, Workout } from './types';

export type WeekStart = 0 | 1;

/**
 * Hard sets per muscle with fractional counting: each completed non-warm-up
 * set adds 1 to the exercise's primary muscle and 0.5 to each secondary.
 */
export function muscleSets(workouts: Workout[], exercisesById: Record<ID, Pick<Exercise, 'primaryMuscle' | 'secondaryMuscles'>>): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {};
  for (const w of workouts) {
    for (const we of w.exercises) {
      const ex = exercisesById[we.exerciseId];
      if (!ex) continue;
      const n = we.sets.filter(isCountedSet).length;
      if (!n) continue;
      out[ex.primaryMuscle] = (out[ex.primaryMuscle] ?? 0) + n;
      for (const m of ex.secondaryMuscles) {
        if (m === ex.primaryMuscle) continue;
        out[m] = (out[m] ?? 0) + n * 0.5;
      }
    }
  }
  return out;
}

export function weekRange(date: number | Date, weekStartsOn: WeekStart): { start: number; end: number } {
  const start = startOfWeek(date, { weekStartsOn }).getTime();
  return { start, end: addWeeks(start, 1).getTime() };
}

export const inRange = (workouts: Workout[], start: number, end: number) => workouts.filter((w) => w.startedAt >= start && w.startedAt < end);

/** Workout counts for the last `weeks` weeks (oldest first, current week last). */
export function workoutsPerWeek(workouts: Workout[], weeks: number, weekStartsOn: WeekStart, now = Date.now()): { weekStart: number; count: number }[] {
  const current = startOfWeek(now, { weekStartsOn });
  const out: { weekStart: number; count: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addWeeks(current, -i).getTime();
    const end = addWeeks(start, 1).getTime();
    out.push({ weekStart: start, count: workouts.filter((w) => w.startedAt >= start && w.startedAt < end).length });
  }
  return out;
}

export interface ExercisePoint {
  date: number;
  workoutId: ID;
  e1rm: number;
  bestWeight: number;
  bestReps: number;
  volume: number;
  /** For reps/duration tracking: best reps or seconds. */
  best: number;
}

/** One data point per session of an exercise, oldest first. */
export function exerciseSeries(workouts: Workout[], exerciseId: ID, tracking: TrackingType): ExercisePoint[] {
  const pts: ExercisePoint[] = [];
  for (const w of workouts) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter(isCountedSet));
    if (!sets.length) continue;
    let e1rm = 0;
    let bestWeight = 0;
    let bestReps = 0;
    let volume = 0;
    let best = 0;
    for (const s of sets) {
      const wgt = s.weight ?? 0;
      const reps = s.reps ?? 0;
      if (LOAD_TRACKING.has(tracking)) {
        e1rm = Math.max(e1rm, epley(wgt, reps));
        if (wgt > bestWeight || (wgt === bestWeight && reps > bestReps)) {
          bestWeight = wgt;
          bestReps = reps;
        }
        volume += setVolume(s, tracking);
      }
      best = Math.max(best, tracking === 'duration' ? (s.durationSec ?? 0) : reps);
    }
    pts.push({ date: w.startedAt, workoutId: w.id, e1rm, bestWeight, bestReps, volume, best });
  }
  return pts.sort((a, b) => a.date - b.date);
}

/** Exercises ordered by how many sessions include them (most first). */
export function exerciseFrequency(workouts: Workout[]): Map<ID, number> {
  const m = new Map<ID, number>();
  for (const w of workouts) {
    for (const id of new Set(w.exercises.filter((e) => e.sets.some(isCountedSet)).map((e) => e.exerciseId))) m.set(id, (m.get(id) ?? 0) + 1);
  }
  return m;
}
