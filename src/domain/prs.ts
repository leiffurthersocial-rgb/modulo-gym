import { epley, isCountedSet, LOAD_TRACKING } from './e1rm';
import type { ID, TrackingType, Workout, WorkoutSet } from './types';

export type PRKind = 'e1rm' | 'weight' | 'volume' | 'reps' | 'duration';

export const PR_LABEL: Record<PRKind, string> = {
  e1rm: 'e1RM',
  weight: 'Weight',
  volume: 'Volume',
  reps: 'Reps',
  duration: 'Time',
};

/** Personal bests for one exercise. */
export interface Bests {
  /** Any qualifying set seen (PRs need a baseline). */
  hasHistory: boolean;
  e1rm: number;
  /** Best set volume (weight × reps). */
  volume: number;
  /** Heaviest weight lifted for exactly N reps, indexed by N. */
  weightByReps: Map<number, number>;
  reps: number;
  duration: number;
}

export const emptyBests = (): Bests => ({ hasHistory: false, e1rm: 0, volume: 0, weightByReps: new Map(), reps: 0, duration: 0 });

/** Heaviest weight for at least `reps` reps: the rep-max you need to beat. */
export function repMax(b: Bests, reps: number): number {
  let best = 0;
  for (const [r, w] of b.weightByReps) if (r >= reps && w > best) best = w;
  return best;
}

/** Which PRs this set sets relative to `b` (does not mutate). */
export function detectPRs(set: Pick<WorkoutSet, 'weight' | 'reps' | 'durationSec' | 'type' | 'completed'>, tracking: TrackingType, b: Bests): PRKind[] {
  if (!isCountedSet(set) || !b.hasHistory) return [];
  const w = set.weight ?? 0;
  const reps = set.reps ?? 0;
  const out: PRKind[] = [];
  if (LOAD_TRACKING.has(tracking) && w > 0 && reps > 0) {
    if (epley(w, reps) > b.e1rm + 1e-9) out.push('e1rm');
    if (w > repMax(b, reps) + 1e-9) out.push('weight');
    if (w * reps > b.volume + 1e-9) out.push('volume');
  } else if ((tracking === 'reps' || tracking === 'assisted') && reps > 0) {
    // Assisted: count it only when using no more assistance than before is not knowable here; track reps.
    if (tracking === 'reps' && reps > b.reps) out.push('reps');
  } else if (tracking === 'duration' && (set.durationSec ?? 0) > b.duration) {
    out.push('duration');
  }
  return out;
}

/** Folds a set into the bests (mutates `b`). */
export function addToBests(b: Bests, set: Pick<WorkoutSet, 'weight' | 'reps' | 'durationSec' | 'type' | 'completed'>, tracking: TrackingType) {
  if (!isCountedSet(set)) return;
  const w = set.weight ?? 0;
  const reps = set.reps ?? 0;
  b.hasHistory = true;
  if (LOAD_TRACKING.has(tracking) && w > 0 && reps > 0) {
    b.e1rm = Math.max(b.e1rm, epley(w, reps));
    b.volume = Math.max(b.volume, w * reps);
    b.weightByReps.set(reps, Math.max(b.weightByReps.get(reps) ?? 0, w));
  }
  b.reps = Math.max(b.reps, reps);
  b.duration = Math.max(b.duration, set.durationSec ?? 0);
}

/** Bests for an exercise across `workouts`, optionally excluding one workout id. */
export function bestsFor(workouts: Workout[], exerciseId: ID, tracking: TrackingType, excludeWorkoutId?: ID): Bests {
  const b = emptyBests();
  for (const w of workouts) {
    if (w.id === excludeWorkoutId) continue;
    for (const we of w.exercises) {
      if (we.exerciseId !== exerciseId) continue;
      for (const s of we.sets) addToBests(b, s, tracking);
    }
  }
  return b;
}

export interface SetPR {
  setId: ID;
  kinds: PRKind[];
}

/**
 * PRs for each completed set of one exercise in the current workout, in order.
 * Each set is compared with history *and* the earlier sets of this workout.
 */
export function prsForSets(sets: WorkoutSet[], tracking: TrackingType, historyBests: Bests): Map<ID, PRKind[]> {
  const running: Bests = { ...historyBests, weightByReps: new Map(historyBests.weightByReps) };
  const out = new Map<ID, PRKind[]>();
  const ordered = [...sets].filter(isCountedSet).sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0));
  for (const s of ordered) {
    const kinds = detectPRs(s, tracking, running);
    if (kinds.length) out.set(s.id, kinds);
    addToBests(running, s, tracking);
  }
  return out;
}

export interface PRRecord {
  exerciseId: ID;
  workoutId: ID;
  date: number;
  kind: PRKind;
  set: WorkoutSet;
  value: number;
}

/** Every PR ever set, chronologically. `workouts` can be in any order. */
export function prTimeline(workouts: Workout[], trackingOf: (exerciseId: ID) => TrackingType | undefined): PRRecord[] {
  const sorted = [...workouts].sort((a, b) => a.startedAt - b.startedAt);
  const bests = new Map<ID, Bests>();
  const out: PRRecord[] = [];
  for (const w of sorted) {
    for (const we of w.exercises) {
      const tracking = trackingOf(we.exerciseId);
      if (!tracking) continue;
      let b = bests.get(we.exerciseId);
      if (!b) bests.set(we.exerciseId, (b = emptyBests()));
      const prs = prsForSets(we.sets, tracking, b);
      for (const s of we.sets) {
        for (const kind of prs.get(s.id) ?? []) {
          out.push({ exerciseId: we.exerciseId, workoutId: w.id, date: w.startedAt, kind, set: s, value: prValue(kind, s) });
        }
      }
      for (const s of [...we.sets].sort((a, c) => (a.completedAt ?? 0) - (c.completedAt ?? 0))) addToBests(b, s, tracking);
    }
  }
  return out;
}

export function prValue(kind: PRKind, s: Pick<WorkoutSet, 'weight' | 'reps' | 'durationSec'>): number {
  const w = s.weight ?? 0;
  const r = s.reps ?? 0;
  switch (kind) {
    case 'e1rm':
      return epley(w, r);
    case 'weight':
      return w;
    case 'volume':
      return w * r;
    case 'reps':
      return r;
    case 'duration':
      return s.durationSec ?? 0;
  }
}
