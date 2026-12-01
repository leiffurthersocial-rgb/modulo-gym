import type { StoreApi, UseBoundStore } from 'zustand';
import type { DataSnapshot, ID } from '@/domain/types';
import type { Repository } from '@/data/repository';
import { StorageFullError } from '@/data/driver';
import { useSettings } from './settings';
import { useMeta } from './meta';
import { hydrateExercises, useExercises } from './exercises';
import { hydrateRoutines, useRoutines } from './routines';
import { hydrateWorkouts, useWorkouts } from './workouts';
import { useActiveWorkout } from './activeWorkout';
import { useRestTimer } from './restTimer';
import { useBodyweight } from './bodyweight';

/**
 * Write-through persistence: every store change is diffed and forwarded to
 * the repository. Stores stay plain in-memory Zustand stores and know nothing
 * about storage.
 */

let paused = false;
/** While > 0, changes are persisted locally but not reported as local edits (used when applying remote sync). */
let untracked = 0;
let errorHandler: (e: unknown) => void = (e) => console.error(e);

export function onPersistError(handler: (e: unknown) => void) {
  errorHandler = handler;
}

export type SyncKindName = 'exercise' | 'routine' | 'workout' | 'bodyweight' | 'settings';
type ChangeTracker = (kind: SyncKindName, id: string, updatedAt: number, deleted: boolean) => void;
let tracker: ChangeTracker | null = null;

/** Receives every local change to a synced record (used by cloud sync's outbox). */
export function setChangeTracker(fn: ChangeTracker | null) {
  tracker = fn;
}

function track(kind: SyncKindName, id: string, updatedAt: number, deleted: boolean) {
  if (untracked === 0 && tracker) tracker(kind, id, updatedAt, deleted);
}

/** Run store updates that came from the cloud: persisted, but not echoed back. */
export function withoutTracking(fn: () => void) {
  untracked++;
  try {
    fn();
  } finally {
    untracked--;
  }
}

function guard(p: Promise<void>) {
  p.catch((e: unknown) => errorHandler(e));
}

type AnyStore<S> = UseBoundStore<StoreApi<S>>;

function syncValue<S, V>(store: AnyStore<S>, select: (s: S) => V, save: (v: V) => Promise<void>, kind?: SyncKindName) {
  let prev = select(store.getState());
  store.subscribe((s) => {
    const next = select(s);
    if (next === prev) return;
    prev = next;
    if (paused) return;
    guard(save(next));
    if (kind) track(kind, kind, Date.now(), false);
  });
}

function syncCollection<S, T extends { id: ID; updatedAt?: number }>(
  store: AnyStore<S>,
  select: (s: S) => T[],
  upsert: (item: T) => Promise<void>,
  remove: (id: ID) => Promise<void>,
  kind?: SyncKindName,
) {
  let prev = select(store.getState());
  store.subscribe((s) => {
    const next = select(s);
    if (next === prev) return;
    const before = prev;
    prev = next;
    if (paused) return;
    const prevById = new Map(before.map((x) => [x.id, x]));
    for (const item of next) {
      if (prevById.get(item.id) === item) continue;
      guard(upsert(item));
      if (kind) track(kind, item.id, item.updatedAt ?? Date.now(), false);
    }
    const nextIds = new Set(next.map((x) => x.id));
    for (const item of before) {
      if (nextIds.has(item.id)) continue;
      guard(remove(item.id));
      if (kind) track(kind, item.id, Date.now(), true);
    }
  });
}

export function hydrateStores(s: DataSnapshot) {
  paused = true;
  try {
    useMeta.setState({ meta: s.meta });
    useSettings.setState({ settings: s.settings });
    hydrateExercises(s.exercises);
    hydrateRoutines(s.routines);
    hydrateWorkouts(s.workouts);
    useActiveWorkout.setState({ workout: s.activeWorkout });
    useRestTimer.setState({ timer: s.restTimer });
    useBodyweight.setState({ items: [...s.bodyweight].sort((a, b) => b.date - a.date) });
    useActiveWorkout.setState({ focusedId: null });
  } finally {
    paused = false;
  }
}

export function bindRepository(repo: Repository) {
  syncValue(useMeta, (s) => s.meta, (m) => repo.saveMeta(m));
  syncValue(useSettings, (s) => s.settings, (v) => repo.saveSettings(v), 'settings');
  syncCollection(useExercises, (s) => s.items, (e) => repo.upsertExercise(e), (id) => repo.deleteExercise(id), 'exercise');
  syncCollection(useRoutines, (s) => s.items, (r) => repo.upsertRoutine(r), (id) => repo.deleteRoutine(id), 'routine');
  syncCollection(useWorkouts, (s) => s.items, (w) => repo.upsertWorkout(w), (id) => repo.deleteWorkout(id), 'workout');
  syncValue(useActiveWorkout, (s) => s.workout, (w) => repo.saveActiveWorkout(w));
  syncValue(useRestTimer, (s) => s.timer, (t) => repo.saveRestTimer(t));
  syncCollection(useBodyweight, (s) => s.items, (b) => repo.upsertBodyweight(b), (id) => repo.deleteBodyweight(id), 'bodyweight');
}

export function isStorageFull(e: unknown): e is StorageFullError {
  return e instanceof StorageFullError;
}

/** Everything currently in memory, as a snapshot (used for export). */
export function currentSnapshot(): DataSnapshot {
  return {
    meta: useMeta.getState().meta,
    settings: useSettings.getState().settings,
    exercises: useExercises.getState().items,
    routines: useRoutines.getState().items,
    workouts: useWorkouts.getState().items,
    activeWorkout: useActiveWorkout.getState().workout,
    restTimer: useRestTimer.getState().timer,
    bodyweight: useBodyweight.getState().items,
  };
}

/** Replace all data (import) and refresh the stores without double-writing. */
export async function replaceAllData(repo: Repository, snapshot: DataSnapshot) {
  await repo.replaceAll(snapshot);
  hydrateStores(snapshot);
}
