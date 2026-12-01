import { KEYS, PRE_MIGRATION_PREFIX, STORE_KEYS, type StoreKey } from '../keys';
import type { KVDriver } from '../driver';

/**
 * Schema migrations.
 *
 * Every change to the stored data format bumps CURRENT_SCHEMA_VERSION and adds
 * a migration `{ to: N, up }` that converts a version N-1 snapshot into
 * version N. Migrations are pure functions over the raw parsed JSON of each
 * storage key, so they work identically for localStorage and imported backups.
 *
 * Rules for writing a migration:
 *   1. Never delete user data. Transform or move it.
 *   2. Be tolerant: fields may be missing on old or hand-edited data.
 *   3. Add a test in migrations.test.ts with a realistic old snapshot.
 */

export type RawSnapshot = Partial<Record<StoreKey, unknown>>;

export interface Migration {
  /** The schema version this migration produces. */
  to: number;
  description: string;
  up: (snapshot: RawSnapshot) => RawSnapshot;
}

export const MIGRATIONS: Migration[] = [
  {
    to: 2,
    description: 'Add the bodyweight log',
    up: (s) => ({ ...s, bodyweight: Array.isArray(s.bodyweight) ? s.bodyweight : [] }),
  },
  {
    to: 3,
    description: 'Add programs: put existing routines into "My Program" and make it active',
    up: (s) => {
      const routines = Array.isArray(s.routines) ? (s.routines as Record<string, unknown>[]) : [];
      const existing = Array.isArray(s.programs) ? s.programs : [];
      if (!routines.length || existing.length) return { ...s, programs: existing };
      const now = Date.now();
      const id = 'program-default';
      const settings = typeof s.settings === 'object' && s.settings !== null ? (s.settings as Record<string, unknown>) : {};
      return {
        ...s,
        programs: [{ id, name: 'My Program', notes: '', order: 0, createdAt: now, updatedAt: now }],
        routines: routines.map((r) => ({ ...r, programId: r.programId ?? id })),
        settings: { ...settings, activeProgramId: settings.activeProgramId ?? id },
      };
    },
  },
];

export const CURRENT_SCHEMA_VERSION = 3;

export class NewerSchemaError extends Error {
  constructor(
    readonly found: number,
    readonly supported: number,
  ) {
    super(`This data was saved by a newer version of Modulo (schema ${found}). Please update the app.`);
    this.name = 'NewerSchemaError';
  }
}

export class MigrationGapError extends Error {
  constructor(readonly missing: number) {
    super(`No migration registered to schema version ${missing}.`);
    this.name = 'MigrationGapError';
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Reads the schema version from a raw snapshot (defaults to 1 for pre-meta data). */
export function snapshotVersion(snapshot: RawSnapshot): number {
  const meta = snapshot.meta;
  if (isRecord(meta) && typeof meta.schemaVersion === 'number' && Number.isFinite(meta.schemaVersion)) {
    return meta.schemaVersion;
  }
  return 1;
}

/**
 * Runs all migrations needed to bring `snapshot` from `from` to `target`.
 * Pure: the input is not mutated.
 */
export function migrateSnapshot(
  snapshot: RawSnapshot,
  from: number,
  migrations: Migration[] = MIGRATIONS,
  target: number = CURRENT_SCHEMA_VERSION,
): { snapshot: RawSnapshot; applied: number[] } {
  if (from > target) throw new NewerSchemaError(from, target);

  const byVersion = new Map(migrations.map((m) => [m.to, m]));
  let current: RawSnapshot = structuredClone(snapshot);
  const applied: number[] = [];

  for (let v = from + 1; v <= target; v++) {
    const m = byVersion.get(v);
    if (!m) throw new MigrationGapError(v);
    current = m.up(current);
    applied.push(v);
  }

  const meta = isRecord(current.meta) ? current.meta : {};
  current.meta = { ...meta, schemaVersion: target };
  return { snapshot: current, applied };
}

export type MigrationStatus =
  | { status: 'fresh' }
  | { status: 'current'; version: number }
  | { status: 'migrated'; from: number; to: number; backupKey: string | null }
  | { status: 'newer'; version: number };

/** Reads every key; unparseable values are quarantined instead of being lost. */
export function readRawSnapshot(driver: KVDriver): RawSnapshot {
  const snap: RawSnapshot = {};
  for (const k of STORE_KEYS) {
    const raw = driver.get(KEYS[k]);
    if (raw === null) continue;
    try {
      snap[k] = JSON.parse(raw) as unknown;
    } catch {
      quarantine(driver, KEYS[k], raw);
    }
  }
  return snap;
}

export function quarantine(driver: KVDriver, key: string, raw: string) {
  try {
    driver.set(`modulo.corrupt.${key}.${Date.now()}`, raw);
  } catch {
    /* storage full: leave the original in place untouched */
    return;
  }
  driver.remove(key);
}

/**
 * Migrates whatever is in storage to the current schema.
 * Before changing anything, a full copy is written to `modulo.backup.pre-vN`.
 */
export function runStorageMigrations(
  driver: KVDriver,
  migrations: Migration[] = MIGRATIONS,
  target: number = CURRENT_SCHEMA_VERSION,
): MigrationStatus {
  const hasAnyData = STORE_KEYS.some((k) => driver.get(KEYS[k]) !== null);
  if (!hasAnyData) return { status: 'fresh' };

  const raw = readRawSnapshot(driver);
  const from = snapshotVersion(raw);
  if (from === target) return { status: 'current', version: from };
  if (from > target) return { status: 'newer', version: from };

  // Safety copy of the exact bytes currently stored.
  let backupKey: string | null = `${PRE_MIGRATION_PREFIX}${from}`;
  try {
    const exact: Record<string, string> = {};
    for (const k of STORE_KEYS) {
      const v = driver.get(KEYS[k]);
      if (v !== null) exact[KEYS[k]] = v;
    }
    driver.set(backupKey, JSON.stringify({ createdAt: Date.now(), from, data: exact }));
    pruneOldMigrationBackups(driver, 2);
  } catch {
    backupKey = null; // storage full; migration still proceeds (it never deletes data)
  }

  const { snapshot } = migrateSnapshot(raw, from, migrations, target);
  for (const k of STORE_KEYS) {
    if (k in snapshot) driver.set(KEYS[k], JSON.stringify(snapshot[k]));
  }
  return { status: 'migrated', from, to: target, backupKey };
}

function pruneOldMigrationBackups(driver: KVDriver, keep: number) {
  const keys = driver
    .keys()
    .filter((k) => k.startsWith(PRE_MIGRATION_PREFIX))
    .sort((a, b) => Number(b.slice(PRE_MIGRATION_PREFIX.length)) - Number(a.slice(PRE_MIGRATION_PREFIX.length)));
  for (const k of keys.slice(keep)) driver.remove(k);
}
