import { repository } from '@/data';
import { clearSafetyData, createRestorePoint, hasUserData, latestPointAt, loadMirror, safetySupported, saveMirror, type RestoreReason } from '@/data/safety';
import type { DataSnapshot } from '@/domain/types';
import { currentSnapshot, replaceAllData } from '@/stores/sync';
import { useSettings } from '@/stores/settings';
import { useExercises } from '@/stores/exercises';
import { useRoutines } from '@/stores/routines';
import { useWorkouts } from '@/stores/workouts';
import { useBodyweight } from '@/stores/bodyweight';
import { useActiveWorkout } from '@/stores/activeWorkout';
import { usePrograms } from '@/stores/programs';

const MIRROR_DEBOUNCE_MS = 1200;
const DAILY_MS = 20 * 60 * 60 * 1000;

let enabled = false;
let timer = 0;

function flushMirror() {
  window.clearTimeout(timer);
  if (!enabled) return;
  const snap = currentSnapshot();
  if (!hasUserData(snap) && !snap.activeWorkout) return;
  void saveMirror(snap).catch((e: unknown) => console.warn('Mirror save failed', e));
}

/** Keeps the IndexedDB mirror up to date after every change. */
export function installSafetyNet() {
  if (!safetySupported()) return;
  enabled = true;
  const schedule = () => {
    if (!enabled) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(flushMirror, MIRROR_DEBOUNCE_MS);
  };
  for (const store of [useSettings, useExercises, useRoutines, useWorkouts, useBodyweight, useActiveWorkout, usePrograms] as const) {
    (store as { subscribe: (cb: () => void) => () => void }).subscribe(schedule);
  }
  // Save right away when the app is backgrounded (iOS may kill it afterwards).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushMirror();
  });
  window.addEventListener('pagehide', flushMirror);
}

/**
 * If localStorage came back empty (cleared, corrupted or evicted) but the
 * IndexedDB mirror still has data, restore it. Returns true if it did.
 */
export async function recoverFromMirrorIfNeeded(local: DataSnapshot): Promise<boolean> {
  if (!safetySupported() || hasUserData(local)) return false;
  try {
    const mirror = await loadMirror();
    if (!mirror || !(hasUserData(mirror.snapshot) || mirror.snapshot.activeWorkout)) return false;
    await replaceAllData(repository, {
      ...mirror.snapshot,
      meta: { ...mirror.snapshot.meta, onboarded: true, persist: local.meta.persist },
    });
    return true;
  } catch (e) {
    console.warn('Mirror recovery failed', e);
    return false;
  }
}

/** Creates a restore point of the current data (never throws). */
export async function snapshotNow(reason: RestoreReason): Promise<boolean> {
  if (!safetySupported()) return false;
  const snap = currentSnapshot();
  if (!hasUserData(snap)) return false;
  try {
    await createRestorePoint(snap, reason);
    return true;
  } catch (e) {
    console.warn('Restore point failed', e);
    return false;
  }
}

/** One automatic restore point per day. */
export async function dailyRestorePoint() {
  if (!safetySupported()) return;
  try {
    const last = await latestPointAt('daily');
    if (!last || Date.now() - last > DAILY_MS) await snapshotNow('daily');
  } catch {
    /* ignore */
  }
}

/** Stop mirroring and wipe IndexedDB copies (used by "Delete all data"). */
export async function wipeSafetyNet() {
  enabled = false;
  window.clearTimeout(timer);
  if (safetySupported()) await clearSafetyData().catch(() => undefined);
}

export { flushMirror };
