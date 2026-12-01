import { isCountedSet, setVolume } from './e1rm';
import { bestsFor, prsForSets, type PRKind } from './prs';
import type { Exercise, ID, Workout } from './types';

export interface WorkoutSummary {
  durationSec: number;
  completedSets: number;
  workingSets: number;
  incompleteSets: number;
  volumeKg: number;
  exercises: number;
  prs: { exerciseId: ID; kinds: PRKind[] }[];
}

/**
 * Summary of a workout. `history` = other finished workouts, used for PRs
 * (the workout itself is excluded automatically).
 */
export function summarize(w: Workout, exercisesById: Record<ID, Exercise>, history: Workout[], endedAt = w.endedAt ?? Date.now()): WorkoutSummary {
  let completedSets = 0;
  let workingSets = 0;
  let incompleteSets = 0;
  let volumeKg = 0;
  const prs: WorkoutSummary['prs'] = [];
  const others = history.filter((h) => h.id !== w.id && h.startedAt < w.startedAt);

  for (const we of w.exercises) {
    const ex = exercisesById[we.exerciseId];
    for (const s of we.sets) {
      if (!s.completed) {
        incompleteSets++;
        continue;
      }
      completedSets++;
      if (isCountedSet(s)) {
        workingSets++;
        if (ex) volumeKg += setVolume(s, ex.trackingType);
      }
    }
    if (ex) {
      const map = prsForSets(we.sets, ex.trackingType, bestsFor(others, we.exerciseId, ex.trackingType));
      const kinds = new Set<PRKind>();
      for (const k of map.values()) k.forEach((x) => kinds.add(x));
      if (kinds.size) prs.push({ exerciseId: we.exerciseId, kinds: [...kinds] });
    }
  }
  return {
    durationSec: Math.max(0, Math.round((endedAt - w.startedAt) / 1000)),
    completedSets,
    workingSets,
    incompleteSets,
    volumeKg,
    exercises: w.exercises.filter((we) => we.sets.some((s) => s.completed)).length,
    prs,
  };
}
