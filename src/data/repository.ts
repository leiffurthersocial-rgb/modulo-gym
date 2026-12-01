import type { BodyweightEntry, DataSnapshot, Program, Exercise, ID, Meta, RestTimer, Routine, Settings, Workout } from '@/domain/types';

/**
 * The only door between the app and persistent storage.
 *
 * The UI never touches localStorage. Zustand stores hydrate from `load()` and
 * write through these methods, so a different backend (IndexedDB, Supabase…)
 * can be dropped in by implementing this interface.
 *
 * Methods are async so remote backends fit, but the localStorage
 * implementation writes synchronously before the promise resolves. That is
 * what makes the in-progress workout survive a crash.
 */
export interface Repository {
  /** Migrate if needed, seed on first launch, and return everything. */
  load(): Promise<LoadResult>;

  saveMeta(meta: Meta): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;

  upsertExercise(exercise: Exercise): Promise<void>;
  deleteExercise(id: ID): Promise<void>;

  upsertRoutine(routine: Routine): Promise<void>;
  deleteRoutine(id: ID): Promise<void>;

  upsertWorkout(workout: Workout): Promise<void>;
  deleteWorkout(id: ID): Promise<void>;

  upsertProgram(program: Program): Promise<void>;
  deleteProgram(id: ID): Promise<void>;

  upsertBodyweight(entry: BodyweightEntry): Promise<void>;
  deleteBodyweight(id: ID): Promise<void>;

  saveActiveWorkout(workout: Workout | null): Promise<void>;
  saveRestTimer(timer: RestTimer | null): Promise<void>;

  /** Replace every collection (used by backup import). */
  replaceAll(snapshot: DataSnapshot): Promise<void>;
  /** Delete everything. The next load() starts fresh. */
  clearAll(): Promise<void>;
  /** Approximate bytes used by app data. */
  usageBytes(): Promise<number>;
}

export interface LoadResult {
  snapshot: DataSnapshot;
  firstLaunch: boolean;
  migratedFrom?: number;
  /** Data was written by a newer app version; it is loaded read-only-safe (not migrated). */
  newerSchema?: number;
}
