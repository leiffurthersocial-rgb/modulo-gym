import type { Exercise, Settings } from './types';
import { formatDuration } from './units';

export type RestSource = 'routine' | 'exercise' | 'mechanic' | 'global';

/**
 * Rest-time precedence:
 *   1. per-exercise override in the routine (copied onto the workout exercise)
 *   2. the exercise's own default
 *   3. global default (or the compound/isolation default when enabled in Settings)
 */
export function resolveRest(
  routineOverride: number | undefined,
  exercise: Pick<Exercise, 'defaultRestSeconds' | 'mechanic'> | undefined,
  settings: Pick<Settings, 'defaultRestSeconds' | 'restByMechanic'>,
): { seconds: number; source: RestSource } {
  if (routineOverride !== undefined && routineOverride >= 0) return { seconds: routineOverride, source: 'routine' };
  if (exercise?.defaultRestSeconds !== undefined && exercise.defaultRestSeconds >= 0) {
    return { seconds: exercise.defaultRestSeconds, source: 'exercise' };
  }
  if (settings.restByMechanic.enabled && exercise) {
    return {
      seconds: exercise.mechanic === 'compound' ? settings.restByMechanic.compound : settings.restByMechanic.isolation,
      source: 'mechanic',
    };
  }
  return { seconds: settings.defaultRestSeconds, source: 'global' };
}

export const resolveRestSeconds = (...args: Parameters<typeof resolveRest>) => resolveRest(...args).seconds;

/** 0:15 … 10:00 picker values. */
export const REST_CHOICES: number[] = [
  15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 210, 240, 270, 300, 360, 420, 480, 540, 600,
];

export const formatRest = (sec: number) => (sec === 0 ? 'Off' : formatDuration(sec));

export function restOptions(includeDefault?: string): { value: number; label: string }[] {
  const list = [0, ...REST_CHOICES].map((s) => ({ value: s, label: formatRest(s) }));
  return includeDefault ? [{ value: -1, label: includeDefault }, ...list] : list;
}
