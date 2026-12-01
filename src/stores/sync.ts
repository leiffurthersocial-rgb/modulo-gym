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
import { usePrograms } from './programs';

/**
 * Write-through persistence: every store change is diffed and forwarded to
 * the repository. Stores stay plain in-memory Zustand stores and know nothing
 * about storage.
 */

let paused = false;
let errorHandler: (e: unknown) => void = (e) => console.error(e);

export function onPersistError(handler: (e: unknown) => void) {
  errorHandler = handler;
}

function guard(p: Promise<void>) {
  p.catch((e: unknown) => errorHandler(e));
}

type AnyStore<S> = UseBoundStore<StoreApi<S>>;

function syncValue<S, V>(store: AnyStore<S>, select: (s: S) => V, save: (v: V) => Promise<void>) {
  let prev = select(store.getState());
  store.subscribe((s) => {
    const next = select(s);
    if (next === prev) return;
    prev = next;
    if (!paused) guard(save(next));
  });
}

function syncCollection<S, T extends { id: ID }>(
  store: AnyStore<S>,
  select: (s: S) => T[],
  upsert: (item: T) => Promise<void>,
  remove: (id: ID) => Promise<void>,
) {
  let prev = select(store.getState());
  store.subscribe((s) => {
    const next = select(s);
    if (next === prev) return;
    const before = prev;
    prev = next;
    if (paused) return;
    const prevById = new Map(before.map((x) => [x.id, x]));
    for (const item of next) if (prevById.get(item.id) !== item) guard(upsert(item));
    const nextIds = new Set(next.map((x) => x.id));
    for (const item of before) if (!nextIds.has(item.id)) guard(remove(item.id));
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
    usePrograms.setState({ items: [...s.programs].sort((a, b) => a.order - b.order) });
    useActiveWorkout.setState({ focusedId: null });
  } finally {
    paused = false;
  }
}

export function bindRepository(repo: Repository) {
  syncValue(useMeta, (s) => s.meta, (m) => repo.saveMeta(m));
  syncValue(useSettings, (s) => s.settings, (v) => repo.saveSettings(v));
  syncCollection(useExercises, (s) => s.items, (e) => repo.upsertExercise(e), (id) => repo.deleteExercise(id));
  syncCollection(useRoutines, (s) => s.items, (r) => repo.upsertRoutine(r), (id) => repo.deleteRoutine(id));
  syncCollection(useWorkouts, (s) => s.items, (w) => repo.upsertWorkout(w), (id) => repo.deleteWorkout(id));
  syncValue(useActiveWorkout, (s) => s.workout, (w) => repo.saveActiveWorkout(w));
  syncValue(useRestTimer, (s) => s.timer, (t) => repo.saveRestTimer(t));
  syncCollection(useBodyweight, (s) => s.items, (b) => repo.upsertBodyweight(b), (id) => repo.deleteBodyweight(id));
  syncCollection(usePrograms, (s) => s.items, (p) => repo.upsertProgram(p), (id) => repo.deleteProgram(id));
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
    programs: usePrograms.getState().items,
  };
}

/** Replace all data (import) and refresh the stores without double-writing. */
export async function replaceAllData(repo: Repository, snapshot: DataSnapshot) {
  await repo.replaceAll(snapshot);
  hydrateStores(snapshot);
}
