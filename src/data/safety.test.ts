import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { defaultMeta } from '@/domain/defaults';
import { DEFAULT_SETTINGS } from '@/domain/defaults';
import type { DataSnapshot } from '@/domain/types';
import { CURRENT_SCHEMA_VERSION } from './migrations';
import {
  clearSafetyData,
  createRestorePoint,
  hasUserData,
  latestPointAt,
  listRestorePoints,
  loadMirror,
  MAX_POINTS,
  readRestorePoint,
  saveMirror,
} from './safety';

const snap = (workouts: number): DataSnapshot => ({
  meta: defaultMeta(CURRENT_SCHEMA_VERSION, 1),
  settings: DEFAULT_SETTINGS,
  exercises: [],
  routines: [],
  workouts: Array.from({ length: workouts }, (_, i) => ({
    id: `w${i}`,
    name: 'Session A',
    startedAt: 1000 + i,
    endedAt: 2000 + i,
    notes: '',
    updatedAt: 1000 + i,
    exercises: [{ id: `e${i}`, exerciseId: 'bb-bench-press', notes: '', sets: [{ id: `s${i}`, type: 'working', weight: 80, reps: 8, completed: true }] }],
  })),
  activeWorkout: null,
  restTimer: null,
  bodyweight: [],
  programs: [],
});

describe('safety net (IndexedDB)', () => {
  it('round-trips the mirror through the backup parser', async () => {
    await saveMirror(snap(3), 42);
    const m = await loadMirror();
    expect(m?.savedAt).toBe(42);
    expect(m?.snapshot.workouts.map((w) => w.id).sort()).toEqual(['w0', 'w1', 'w2']);
    expect(m?.snapshot.workouts[0].exercises[0].sets[0]).toMatchObject({ weight: 80, reps: 8 });
  });

  it('keeps only the newest restore points', async () => {
    await clearSafetyData();
    for (let i = 0; i < MAX_POINTS + 4; i++) await createRestorePoint(snap(i % 3), 'daily', 10_000 + i);
    const list = await listRestorePoints();
    expect(list).toHaveLength(MAX_POINTS);
    expect(list[0].createdAt).toBe(10_000 + MAX_POINTS + 3);
    expect(await latestPointAt('daily')).toBe(10_000 + MAX_POINTS + 3);
    expect(await latestPointAt('workout')).toBeUndefined();
  });

  it('restores the exact data of a point', async () => {
    await clearSafetyData();
    const info = await createRestorePoint(snap(5), 'workout', 99);
    expect(info).toMatchObject({ reason: 'workout', workouts: 5 });
    const data = await readRestorePoint(info.id);
    expect(data.workouts).toHaveLength(5);
  });

  it('clears everything for "delete all data"', async () => {
    await saveMirror(snap(1));
    await createRestorePoint(snap(1), 'manual');
    await clearSafetyData();
    expect(await loadMirror()).toBeNull();
    expect(await listRestorePoints()).toEqual([]);
  });

  it('only treats real user data as worth protecting', () => {
    expect(hasUserData(snap(0))).toBe(false);
    expect(hasUserData(snap(1))).toBe(true);
  });
});
