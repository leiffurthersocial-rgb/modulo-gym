import { describe, expect, it } from 'vitest';
import { MemoryDriver } from './driver';
import { KEYS } from './keys';
import { LocalStorageRepository } from './local/LocalStorageRepository';
import { seedExercises, SEED_VERSION } from './seed/exercises';
import { createBackup, parseBackup } from './backup';
import type { Workout } from '@/domain/types';

const workout = (id: string, startedAt: number): Workout => ({
  id,
  name: 'Session A',
  startedAt,
  endedAt: startedAt + 3600_000,
  notes: '',
  updatedAt: startedAt,
  exercises: [
    {
      id: `${id}-e1`,
      exerciseId: 'bb-bench-press',
      notes: '',
      sets: [{ id: `${id}-s1`, type: 'working', weight: 100, reps: 5, completed: true, completedAt: startedAt + 60_000 }],
    },
  ],
});

describe('seed exercises', () => {
  it('has ~80 exercises with unique ids', () => {
    const list = seedExercises();
    expect(list.length).toBeGreaterThanOrEqual(80);
    expect(new Set(list.map((e) => e.id)).size).toBe(list.length);
    expect(list.every((e) => !e.secondaryMuscles.includes(e.primaryMuscle))).toBe(true);
  });
});

describe('LocalStorageRepository', () => {
  it('seeds exercises and default settings on first launch', async () => {
    const d = new MemoryDriver();
    const res = await new LocalStorageRepository(d).load();
    expect(res.firstLaunch).toBe(true);
    expect(res.snapshot.exercises.length).toBe(seedExercises().length);
    expect(res.snapshot.meta.seedVersion).toBe(SEED_VERSION);
    expect(d.get(KEYS.settings)).not.toBeNull();
  });

  it('persists writes across instances (i.e. app restarts)', async () => {
    const d = new MemoryDriver();
    const a = new LocalStorageRepository(d);
    await a.load();
    await a.upsertWorkout(workout('w1', 1000));
    await a.saveActiveWorkout({ ...workout('live', 5000), endedAt: undefined });

    const b = await new LocalStorageRepository(d).load();
    expect(b.firstLaunch).toBe(false);
    expect(b.snapshot.workouts.map((w) => w.id)).toEqual(['w1']);
    expect(b.snapshot.activeWorkout?.id).toBe('live');
    expect(b.snapshot.activeWorkout?.exercises[0].sets[0].weight).toBe(100);
  });

  it('never overwrites edits to built-in exercises when merging the seed', async () => {
    const d = new MemoryDriver();
    const repo = new LocalStorageRepository(d);
    const { snapshot } = await repo.load();
    const bench = snapshot.exercises.find((e) => e.id === 'bb-bench-press');
    if (!bench) throw new Error('missing bench');
    await repo.upsertExercise({ ...bench, notes: 'Pause on chest' });
    // Simulate an older seed version so the merge runs again.
    await repo.saveMeta({ ...snapshot.meta, seedVersion: 0 });

    const again = await new LocalStorageRepository(d).load();
    expect(again.snapshot.exercises.find((e) => e.id === 'bb-bench-press')?.notes).toBe('Pause on chest');
    expect(again.snapshot.exercises.length).toBe(seedExercises().length);
  });

  it('round-trips through a backup file', async () => {
    const d = new MemoryDriver();
    const repo = new LocalStorageRepository(d);
    await repo.load();
    await repo.upsertWorkout(workout('w1', 1000));
    await repo.upsertWorkout(workout('w2', 2000));
    const { snapshot } = await new LocalStorageRepository(d).load();

    const file = JSON.stringify(createBackup(snapshot, '0.0.0'));
    const parsed = parseBackup(file);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.preview).toMatchObject({ workouts: 2, firstWorkoutAt: 1000, lastWorkoutAt: 2000 });

    const other = new MemoryDriver();
    const repo2 = new LocalStorageRepository(other);
    await repo2.load();
    await repo2.replaceAll(parsed.snapshot);
    const restored = await new LocalStorageRepository(other).load();
    expect(restored.snapshot.workouts).toEqual(snapshot.workouts);
    expect(restored.snapshot.settings).toEqual(snapshot.settings);
  });

  it('clearAll removes everything', async () => {
    const d = new MemoryDriver();
    const repo = new LocalStorageRepository(d);
    await repo.load();
    await repo.clearAll();
    expect(d.keys()).toEqual([]);
  });
});

describe('parseBackup', () => {
  it('rejects junk', () => {
    expect(parseBackup('nope').ok).toBe(false);
    expect(parseBackup('{"app":"other","data":{}}').ok).toBe(false);
  });

  it('rejects backups from a newer schema', () => {
    const r = parseBackup(JSON.stringify({ app: 'modulo-gym', schemaVersion: 99, data: { workouts: [], exercises: [] } }));
    expect(r.ok).toBe(false);
  });

  it('migrates old backups on import', () => {
    const migrations = [
      {
        to: 2,
        description: 'add notes to workouts',
        up: (s: Record<string, unknown>) => ({
          ...s,
          workouts: (s.workouts as object[]).map((w) => ({ ...w, notes: 'migrated' })),
        }),
      },
    ];
    const r = parseBackup(
      JSON.stringify({ app: 'modulo-gym', schemaVersion: 1, data: { exercises: [], workouts: [workout('w1', 1)] } }),
      migrations,
      2,
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.snapshot.workouts[0].notes).toBe('migrated');
    expect(r.snapshot.meta.schemaVersion).toBe(2);
  });
});
