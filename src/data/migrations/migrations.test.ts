import { describe, expect, it } from 'vitest';
import { MemoryDriver } from '../driver';
import { KEYS, PRE_MIGRATION_PREFIX } from '../keys';
import {
  migrateSnapshot,
  MigrationGapError,
  NewerSchemaError,
  runStorageMigrations,
  MIGRATIONS,
  CURRENT_SCHEMA_VERSION,
  type Migration,
} from './index';

// Example future migrations used to exercise the machinery.
const testMigrations: Migration[] = [
  {
    to: 2,
    description: 'rename workout.title → workout.name',
    up: (s) => ({
      ...s,
      workouts: (s.workouts as { title?: string }[]).map(({ title, ...w }) => ({ ...w, name: title ?? 'Workout' })),
    }),
  },
  {
    to: 3,
    description: 'weights in grams → kg',
    up: (s) => ({
      ...s,
      workouts: (s.workouts as { grams?: number }[]).map(({ grams, ...w }) => ({ ...w, weight: (grams ?? 0) / 1000 })),
    }),
  },
];

describe('migration registry', () => {
  it('has a contiguous chain up to the current version', () => {
    for (let v = 2; v <= CURRENT_SCHEMA_VERSION; v++) {
      expect(MIGRATIONS.some((m) => m.to === v)).toBe(true);
    }
  });
});

describe('migrateSnapshot', () => {
  const v1 = { meta: { schemaVersion: 1 }, workouts: [{ id: 'w1', title: 'Push', grams: 100000 }] };

  it('applies migrations in order and stamps the version', () => {
    const { snapshot, applied } = migrateSnapshot(v1, 1, testMigrations, 3);
    expect(applied).toEqual([2, 3]);
    expect(snapshot.workouts).toEqual([{ id: 'w1', name: 'Push', weight: 100 }]);
    expect(snapshot.meta).toMatchObject({ schemaVersion: 3 });
  });

  it('starts from the given version', () => {
    const v2 = { meta: { schemaVersion: 2 }, workouts: [{ id: 'w1', name: 'Push', grams: 5000 }] };
    const { applied, snapshot } = migrateSnapshot(v2, 2, testMigrations, 3);
    expect(applied).toEqual([3]);
    expect(snapshot.workouts).toEqual([{ id: 'w1', name: 'Push', weight: 5 }]);
  });

  it('does not mutate its input', () => {
    const input = structuredClone(v1);
    migrateSnapshot(input, 1, testMigrations, 3);
    expect(input).toEqual(v1);
  });

  it('is a no-op at the target version', () => {
    const { applied } = migrateSnapshot(v1, 3, testMigrations, 3);
    expect(applied).toEqual([]);
  });

  it('refuses data from a newer version', () => {
    expect(() => migrateSnapshot(v1, 4, testMigrations, 3)).toThrow(NewerSchemaError);
  });

  it('fails loudly on a gap in the chain', () => {
    expect(() => migrateSnapshot(v1, 1, [testMigrations[1]], 3)).toThrow(MigrationGapError);
  });
});

describe('runStorageMigrations', () => {
  function seeded(version: number) {
    const d = new MemoryDriver();
    d.set(KEYS.meta, JSON.stringify({ schemaVersion: version }));
    d.set(KEYS.workouts, JSON.stringify([{ id: 'w1', title: 'Legs', grams: 60000 }]));
    return d;
  }

  it('reports a fresh install when storage is empty', () => {
    expect(runStorageMigrations(new MemoryDriver(), testMigrations, 3)).toEqual({ status: 'fresh' });
  });

  it('leaves current data untouched', () => {
    const d = seeded(3);
    const before = d.get(KEYS.workouts);
    expect(runStorageMigrations(d, testMigrations, 3)).toEqual({ status: 'current', version: 3 });
    expect(d.get(KEYS.workouts)).toBe(before);
  });

  it('migrates stored data and keeps a pre-migration copy', () => {
    const d = seeded(1);
    const original = d.get(KEYS.workouts);
    const res = runStorageMigrations(d, testMigrations, 3);
    expect(res).toMatchObject({ status: 'migrated', from: 1, to: 3, backupKey: `${PRE_MIGRATION_PREFIX}1` });
    expect(JSON.parse(d.get(KEYS.workouts) ?? '')).toEqual([{ id: 'w1', name: 'Legs', weight: 60 }]);
    expect(JSON.parse(d.get(KEYS.meta) ?? '').schemaVersion).toBe(3);
    const backup = JSON.parse(d.get(`${PRE_MIGRATION_PREFIX}1`) ?? '') as { data: Record<string, string> };
    expect(backup.data[KEYS.workouts]).toBe(original);
  });

  it('treats data without meta as schema 1', () => {
    const d = new MemoryDriver();
    d.set(KEYS.workouts, JSON.stringify([{ id: 'w1', title: 'Old', grams: 1000 }]));
    expect(runStorageMigrations(d, testMigrations, 3)).toMatchObject({ status: 'migrated', from: 1 });
  });

  it('does not touch data written by a newer app', () => {
    const d = seeded(9);
    const before = d.get(KEYS.workouts);
    expect(runStorageMigrations(d, testMigrations, 3)).toEqual({ status: 'newer', version: 9 });
    expect(d.get(KEYS.workouts)).toBe(before);
  });

  it('quarantines corrupt JSON instead of losing it', () => {
    const d = seeded(1);
    d.set(KEYS.routines, '{not json');
    runStorageMigrations(d, testMigrations, 3);
    expect(d.get(KEYS.routines)).toBeNull();
    const q = d.keys().find((k) => k.startsWith(`modulo.corrupt.${KEYS.routines}`));
    expect(q && d.get(q)).toBe('{not json');
  });
});

describe('real migration v1 → v2 (bodyweight log)', () => {
  it('upgrades a stored v1 install without touching workouts', async () => {
    const { LocalStorageRepository } = await import('../local/LocalStorageRepository');
    const d = new MemoryDriver();
    const v1Workouts = [
      { id: 'w1', name: 'Session A', startedAt: 1000, endedAt: 4000, notes: '', updatedAt: 1000, exercises: [{ id: 'e1', exerciseId: 'bb-bench-press', notes: '', sets: [{ id: 's1', type: 'working', weight: 80, reps: 8, completed: true }] }] },
    ];
    d.set(KEYS.meta, JSON.stringify({ schemaVersion: 1, installedAt: 1, onboarded: true, persist: 'granted', seedVersion: 1 }));
    d.set(KEYS.workouts, JSON.stringify(v1Workouts));

    const res = await new LocalStorageRepository(d).load();
    expect(res.migratedFrom).toBe(1);
    expect(res.snapshot.meta.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(res.snapshot.bodyweight).toEqual([]);
    expect(res.snapshot.workouts[0].exercises[0].sets[0]).toMatchObject({ weight: 80, reps: 8 });
    expect(d.get(`${PRE_MIGRATION_PREFIX}1`)).not.toBeNull();
  });
});

describe('real migration v2 → v3 (programs)', () => {
  const routine = (id: string) => ({ id, name: id, notes: '', order: 0, inRotation: true, exercises: [], createdAt: 1, updatedAt: 1 });

  it('puts existing routines into "My Program" and activates it', () => {
    const v2 = { meta: { schemaVersion: 2 }, routines: [routine('A'), routine('B')], settings: { units: 'lb' } };
    const { snapshot } = migrateSnapshot(v2, 2);
    const programs = snapshot.programs as { id: string; name: string }[];
    expect(programs).toHaveLength(1);
    expect(programs[0].name).toBe('My Program');
    expect((snapshot.routines as { programId: string }[]).every((r) => r.programId === programs[0].id)).toBe(true);
    expect(snapshot.settings).toMatchObject({ units: 'lb', activeProgramId: programs[0].id });
  });

  it('creates nothing for an install without routines', () => {
    const { snapshot } = migrateSnapshot({ meta: { schemaVersion: 2 }, routines: [] }, 2);
    expect(snapshot.programs).toEqual([]);
  });
});
