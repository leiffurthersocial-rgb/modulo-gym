import type { TrackingType, Units, WorkoutSet } from './types';
import { formatDuration, formatNumber, displayWeight } from './units';

/** Human-readable summary of one set, e.g. "100 kg × 5", "+20 kg × 8", "Pin 7 × 12". */
export function formatSet(set: Pick<WorkoutSet, 'weight' | 'reps' | 'durationSec'>, tracking: TrackingType, units: Units): string {
  if (isUnlogged(set)) return 'Not logged';
  const w = set.weight ?? 0;
  const reps = set.reps ?? 0;
  switch (tracking) {
    case 'weight_reps':
      return `${formatNumber(displayWeight(w, units))} ${units} × ${reps}`;
    case 'reps':
      return `${reps} reps`;
    case 'weighted_bodyweight':
      return w > 0 ? `+${formatNumber(displayWeight(w, units))} ${units} × ${reps}` : `BW × ${reps}`;
    case 'assisted':
      return w > 0 ? `−${formatNumber(displayWeight(w, units))} ${units} × ${reps}` : `BW × ${reps}`;
    case 'duration':
      return w > 0
        ? `${formatDuration(set.durationSec ?? 0)} @ ${formatNumber(displayWeight(w, units))} ${units}`
        : formatDuration(set.durationSec ?? 0);
    case 'pin_reps':
      return `Pin ${formatNumber(w)} × ${reps}`;
  }
}

/** A set marked done without any numbers (e.g. "couldn't log this time"). */
export function isUnlogged(set: Pick<WorkoutSet, 'weight' | 'reps' | 'durationSec'>): boolean {
  return !set.reps && !set.durationSec && !set.weight;
}
