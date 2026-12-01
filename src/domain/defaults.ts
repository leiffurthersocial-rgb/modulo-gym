import type { Meta, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  units: 'kg',
  defaultRestSeconds: 120,
  restByMechanic: { enabled: false, compound: 180, isolation: 90 },
  autoStartRest: true,
  timerSound: true,
  timerVibrate: true,
  increments: {
    kg: { barbell: 2.5, dumbbell: 2, other: 2.5 },
    lb: { barbell: 5, dumbbell: 5, other: 5 },
  },
  barWeight: { kg: 20, lb: 45 },
  plates: {
    kg: [25, 20, 15, 10, 5, 2.5, 1.25],
    lb: [45, 35, 25, 10, 5, 2.5],
  },
  theme: 'dark',
  keepAwake: true,
  weekStartsOn: 1,
  showRir: true,
  progressionHints: true,
};

export function defaultMeta(schemaVersion: number, seedVersion: number, now = Date.now()): Meta {
  return {
    schemaVersion,
    installedAt: now,
    onboarded: false,
    persist: 'unknown',
    seedVersion,
  };
}
