import type { TrackingType, Units } from '@/domain/types';

export interface Columns {
  /** Label for the weight-like column, or null when not shown. */
  load: string | null;
  /** 'reps' or 'sec' */
  count: 'reps' | 'sec';
}

export function columnsFor(tracking: TrackingType, units: Units, equipmentIsBodyweight: boolean): Columns {
  switch (tracking) {
    case 'weight_reps':
      return { load: units, count: 'reps' };
    case 'reps':
      return { load: null, count: 'reps' };
    case 'weighted_bodyweight':
      return { load: `+${units}`, count: 'reps' };
    case 'assisted':
      return { load: `−${units}`, count: 'reps' };
    case 'duration':
      return { load: equipmentIsBodyweight ? null : units, count: 'sec' };
    case 'pin_reps':
      return { load: 'pin', count: 'reps' };
  }
}
