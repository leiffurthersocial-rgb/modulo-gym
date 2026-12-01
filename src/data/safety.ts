import type { DataSnapshot } from '@/domain/types';
import { createBackup, parseBackup } from './backup';

/**
 * Second line of defence for the data, in IndexedDB (separate from
 * localStorage):
 *
 * - **Mirror**: an always-current copy, rewritten shortly after every change.
 *   If localStorage is ever emptied or unreadable, the app restores from it on launch.
 * - **Restore points**: timestamped snapshots (daily, after each workout, and
 *   before imports/restores). The newest MAX_POINTS are kept and can be
 *   browsed and restored from Settings → Data.
 *
 * Both store the same JSON as an exported backup, so they go through the same
 * migration/validation path when restored.
 */

export type RestoreReason = 'daily' | 'workout' | 'before-import' | 'before-restore' | 'manual';

export interface RestorePointInfo {
  id: string;
  createdAt: number;
  reason: RestoreReason;
  workouts: number;
  routines: number;
  bodyweight: number;
  bytes: number;
}

interface PointRecord extends RestorePointInfo {
  json: string;
}

interface MirrorRecord {
  id: 'mirror';
  savedAt: number;
  json: string;
}

const DB_NAME = 'modulo-safety';
const DB_VERSION = 1;
export const MAX_POINTS = 15;

let dbPromise: Promise<IDBDatabase> | null = null;

export const safetySupported = () => typeof indexedDB !== 'undefined';

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('points')) db.createObjectStore('points', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('mirror')) db.createObjectStore('mirror', { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('IndexedDB unavailable'));
    };
  });
  return dbPromise;
}

function tx<T>(store: 'points' | 'mirror', mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = run(t.objectStore(store));
        t.oncomplete = () => resolve(req ? req.result : undefined);
        t.onerror = () => reject(t.error ?? new Error('IndexedDB transaction failed'));
        t.onabort = () => reject(t.error ?? new Error('IndexedDB transaction aborted'));
      }),
  );
}

const toJson = (s: DataSnapshot) => JSON.stringify(createBackup(s, __APP_VERSION__));

// ── Mirror ────────────────────────────────────────────────────────────────

export async function saveMirror(snapshot: DataSnapshot, now = Date.now()): Promise<void> {
  const rec: MirrorRecord = { id: 'mirror', savedAt: now, json: toJson(snapshot) };
  await tx('mirror', 'readwrite', (s) => s.put(rec));
}

/** The mirrored data, validated and migrated, or null if there is none or it's unreadable. */
export async function loadMirror(): Promise<{ snapshot: DataSnapshot; savedAt: number } | null> {
  const rec = (await tx<MirrorRecord>('mirror', 'readonly', (s) => s.get('mirror') as IDBRequest<MirrorRecord>)) ?? null;
  if (!rec) return null;
  const parsed = parseBackup(rec.json);
  return parsed.ok ? { snapshot: parsed.snapshot, savedAt: rec.savedAt } : null;
}

// ── Restore points ────────────────────────────────────────────────────────

export async function createRestorePoint(snapshot: DataSnapshot, reason: RestoreReason, now = Date.now()): Promise<RestorePointInfo> {
  const json = toJson(snapshot);
  const rec: PointRecord = {
    id: `${now}-${reason}`,
    createdAt: now,
    reason,
    workouts: snapshot.workouts.length,
    routines: snapshot.routines.length,
    bodyweight: snapshot.bodyweight.length,
    bytes: json.length,
    json,
  };
  await tx('points', 'readwrite', (s) => s.put(rec));
  await prunePoints();
  const { json: _json, ...info } = rec;
  void _json;
  return info;
}

async function allPoints(): Promise<PointRecord[]> {
  const list = (await tx<PointRecord[]>('points', 'readonly', (s) => s.getAll() as IDBRequest<PointRecord[]>)) ?? [];
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export async function listRestorePoints(): Promise<RestorePointInfo[]> {
  return (await allPoints()).map(({ json: _json, ...info }) => {
    void _json;
    return info;
  });
}

export async function latestPointAt(reason?: RestoreReason): Promise<number | undefined> {
  const list = await allPoints();
  return list.find((p) => !reason || p.reason === reason)?.createdAt;
}

/** Validated (and migrated) data of a restore point. */
export async function readRestorePoint(id: string): Promise<DataSnapshot> {
  const rec = await tx<PointRecord>('points', 'readonly', (s) => s.get(id) as IDBRequest<PointRecord>);
  if (!rec) throw new Error('That restore point no longer exists.');
  const parsed = parseBackup(rec.json);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.snapshot;
}

async function prunePoints(keep = MAX_POINTS) {
  const list = await allPoints();
  const extra = list.slice(keep);
  if (!extra.length) return;
  await tx('points', 'readwrite', (s) => {
    for (const p of extra) s.delete(p.id);
  });
}

/** Removes the mirror and every restore point ("Delete all data"). */
export async function clearSafetyData(): Promise<void> {
  await tx('points', 'readwrite', (s) => s.clear());
  await tx('mirror', 'readwrite', (s) => s.clear());
}

/** True when a snapshot holds anything worth protecting. */
export const hasUserData = (s: Pick<DataSnapshot, 'workouts' | 'routines' | 'bodyweight' | 'exercises'>) =>
  s.workouts.length > 0 || s.routines.length > 0 || s.bodyweight.length > 0 || s.exercises.some((e) => e.isCustom);
