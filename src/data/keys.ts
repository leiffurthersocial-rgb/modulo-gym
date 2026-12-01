/**
 * localStorage keys. The `v1` namespace is the storage *layout*; the schema
 * version inside `meta` tracks data-format changes handled by migrations.
 */
export const NS = 'modulo.v1.';

export const KEYS = {
  meta: `${NS}meta`,
  settings: `${NS}settings`,
  exercises: `${NS}exercises`,
  routines: `${NS}routines`,
  workouts: `${NS}workouts`,
  activeWorkout: `${NS}activeWorkout`,
  restTimer: `${NS}restTimer`,
  bodyweight: `${NS}bodyweight`,
  programs: `${NS}programs`,
} as const;

export type StoreKey = keyof typeof KEYS;
export const STORE_KEYS = Object.keys(KEYS) as StoreKey[];

/** Prefix for automatic pre-migration snapshots. */
export const PRE_MIGRATION_PREFIX = 'modulo.backup.pre-v';
