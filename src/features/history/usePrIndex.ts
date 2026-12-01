import { useMemo } from 'react';
import { prTimeline, type PRRecord } from '@/domain/prs';
import { useExercises } from '@/stores/exercises';
import { useWorkouts } from '@/stores/workouts';

/** All PRs ever set, plus lookups by workout. Memoised on the workout list. */
export function usePrIndex() {
  const workouts = useWorkouts((s) => s.items);
  const byId = useExercises((s) => s.byId);
  return useMemo(() => {
    const timeline = prTimeline(workouts, (id) => byId[id]?.trackingType);
    const byWorkout = new Map<string, PRRecord[]>();
    for (const p of timeline) {
      const list = byWorkout.get(p.workoutId);
      if (list) list.push(p);
      else byWorkout.set(p.workoutId, [p]);
    }
    return { timeline, byWorkout };
  }, [workouts, byId]);
}
