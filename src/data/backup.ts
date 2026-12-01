import { defaultMeta } from '@/domain/defaults';
import type { DataSnapshot } from '@/domain/types';
import { CURRENT_SCHEMA_VERSION, migrateSnapshot, MIGRATIONS, type Migration, type RawSnapshot } from './migrations';
import {
  normalizeBodyweight,
  normalizeExercise,
  normalizeProgram,
  normalizeList,
  normalizeMeta,
  normalizeRestTimer,
  normalizeRoutine,
  normalizeSettings,
  normalizeWorkout,
} from './normalize';

/**
 * Backup file format (JSON):
 * {
 *   "app": "modulo-gym",
 *   "kind": "backup",
 *   "schemaVersion": 1,          // data schema, migrated on import
 *   "exportedAt": 1764547200000,
 *   "appVersion": "0.2.0",
 *   "data": { meta, settings, exercises, routines, workouts, activeWorkout, restTimer }
 * }
 */
export interface BackupFile {
  app: 'modulo-gym';
  kind: 'backup';
  schemaVersion: number;
  exportedAt: number;
  appVersion: string;
  data: DataSnapshot;
}

export interface BackupPreview {
  exportedAt?: number;
  appVersion?: string;
  schemaVersion: number;
  workouts: number;
  routines: number;
  customExercises: number;
  totalExercises: number;
  firstWorkoutAt?: number;
  lastWorkoutAt?: number;
  hasActiveWorkout: boolean;
  bodyweightEntries: number;
  programs: number;
}

export type ParseResult = { ok: true; snapshot: DataSnapshot; preview: BackupPreview } | { ok: false; error: string };

export function createBackup(snapshot: DataSnapshot, appVersion: string, now = Date.now()): BackupFile {
  return {
    app: 'modulo-gym',
    kind: 'backup',
    schemaVersion: snapshot.meta.schemaVersion,
    exportedAt: now,
    appVersion,
    data: snapshot,
  };
}

export function backupFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `modulo-gym-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Parses, migrates and validates a backup file. Never throws.
 */
export function parseBackup(
  text: string,
  migrations: Migration[] = MIGRATIONS,
  target: number = CURRENT_SCHEMA_VERSION,
): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file isn’t valid JSON.' };
  }
  if (!isRec(json) || json.app !== 'modulo-gym' || !isRec(json.data)) {
    return { ok: false, error: 'This doesn’t look like a Modulo Gym backup.' };
  }
  const version = typeof json.schemaVersion === 'number' ? json.schemaVersion : 1;
  if (version > target) {
    return { ok: false, error: 'This backup was made by a newer version of Modulo. Update the app, then try again.' };
  }

  let raw: RawSnapshot;
  try {
    const d = json.data;
    const input: RawSnapshot = {
      meta: { ...(isRec(d.meta) ? d.meta : {}), schemaVersion: version },
      settings: d.settings,
      exercises: d.exercises,
      routines: d.routines,
      workouts: d.workouts,
      activeWorkout: d.activeWorkout ?? null,
      restTimer: d.restTimer ?? null,
      bodyweight: d.bodyweight,
      programs: d.programs,
    };
    raw = migrateSnapshot(input, version, migrations, target).snapshot;
  } catch (e) {
    return { ok: false, error: `Couldn’t upgrade this backup: ${e instanceof Error ? e.message : String(e)}` };
  }

  if (!Array.isArray(raw.workouts) || !Array.isArray(raw.exercises)) {
    return { ok: false, error: 'The backup is missing its workouts or exercises.' };
  }

  const snapshot: DataSnapshot = {
    meta: normalizeMeta(raw.meta, defaultMeta(target, 0)),
    settings: normalizeSettings(raw.settings),
    exercises: normalizeList(raw.exercises, normalizeExercise),
    routines: normalizeList(raw.routines, normalizeRoutine).sort((a, b) => a.order - b.order),
    workouts: normalizeList(raw.workouts, normalizeWorkout).sort((a, b) => b.startedAt - a.startedAt),
    activeWorkout: normalizeWorkout(raw.activeWorkout),
    restTimer: normalizeRestTimer(raw.restTimer),
    bodyweight: normalizeList(raw.bodyweight, normalizeBodyweight).sort((a, b) => b.date - a.date),
    programs: normalizeList(raw.programs, normalizeProgram).sort((a, b) => a.order - b.order),
  };
  snapshot.meta.schemaVersion = target;

  const times = snapshot.workouts.map((w) => w.startedAt);
  return {
    ok: true,
    snapshot,
    preview: {
      exportedAt: typeof json.exportedAt === 'number' ? json.exportedAt : undefined,
      appVersion: typeof json.appVersion === 'string' ? json.appVersion : undefined,
      schemaVersion: version,
      workouts: snapshot.workouts.length,
      routines: snapshot.routines.length,
      customExercises: snapshot.exercises.filter((e) => e.isCustom).length,
      totalExercises: snapshot.exercises.length,
      firstWorkoutAt: times.length ? Math.min(...times) : undefined,
      lastWorkoutAt: times.length ? Math.max(...times) : undefined,
      hasActiveWorkout: snapshot.activeWorkout !== null,
      bodyweightEntries: snapshot.bodyweight.length,
      programs: snapshot.programs.length,
    },
  };
}
