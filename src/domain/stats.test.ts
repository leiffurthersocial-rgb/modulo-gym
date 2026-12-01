import { describe, expect, it } from 'vitest';
import { exerciseSeries, muscleSets, workoutsPerWeek } from './stats';
import type { Exercise, Workout, WorkoutSet } from './types';

const ex = (id: string, primaryMuscle: Exercise['primaryMuscle'], secondaryMuscles: Exercise['secondaryMuscles']) => ({ id, primaryMuscle, secondaryMuscles });
const byId = {
  bench: ex('bench', 'chest', ['front_delts', 'triceps']),
  row: ex('row', 'upper_back', ['lats', 'rear_delts', 'biceps']),
  curl: ex('curl', 'biceps', []),
};
const s = (p: Partial<WorkoutSet> = {}): WorkoutSet => ({ id: Math.random().toString(), type: 'working', weight: 50, reps: 10, completed: true, ...p });
const w = (startedAt: number, exercises: [string, WorkoutSet[]][]): Workout => ({
  id: String(startedAt),
  name: 'W',
  startedAt,
  notes: '',
  updatedAt: startedAt,
  exercises: exercises.map(([exerciseId, sets], i) => ({ id: `${startedAt}-${i}`, exerciseId, notes: '', sets })),
});

describe('fractional muscle set counting', () => {
  it('counts 1 for the primary and 0.5 for each secondary', () => {
    const r = muscleSets([w(1, [['bench', [s(), s(), s()]]])], byId);
    expect(r).toEqual({ chest: 3, front_delts: 1.5, triceps: 1.5 });
  });

  it('adds primary and secondary contributions across exercises', () => {
    const r = muscleSets([w(1, [['row', [s(), s()]], ['curl', [s(), s(), s()]]])], byId);
    // biceps: 3 (curl primary) + 2 × 0.5 (row secondary)
    expect(r.biceps).toBe(4);
    expect(r.upper_back).toBe(2);
    expect(r.lats).toBe(1);
  });

  it('ignores warm-ups and unchecked sets', () => {
    const r = muscleSets([w(1, [['curl', [s({ type: 'warmup' }), s({ completed: false }), s(), s({ type: 'failure' })]]])], byId);
    expect(r).toEqual({ biceps: 2 });
  });

  it('ignores unknown exercises', () => {
    expect(muscleSets([w(1, [['nope', [s()]]])], byId)).toEqual({});
  });
});

describe('workoutsPerWeek', () => {
  it('buckets by week start', () => {
    const mon = new Date(2026, 10, 30, 10).getTime(); // Mon 30 Nov 2026
    const prevSun = new Date(2026, 10, 29, 10).getTime();
    const res = workoutsPerWeek([w(mon, []), w(prevSun, []), w(mon + 3600_000, [])], 2, 1, mon);
    expect(res.map((x) => x.count)).toEqual([1, 2]);
    const sundayStart = workoutsPerWeek([w(mon, []), w(prevSun, [])], 2, 0, mon);
    expect(sundayStart.map((x) => x.count)).toEqual([0, 2]);
  });
});

describe('exerciseSeries', () => {
  it('computes e1RM, best set and volume per session', () => {
    const pts = exerciseSeries([w(2, [['bench', [s({ weight: 100, reps: 5 }), s({ weight: 90, reps: 8 })]]]), w(1, [['bench', [s({ weight: 80, reps: 10 })]]])], 'bench', 'weight_reps');
    expect(pts.map((p) => p.date)).toEqual([1, 2]);
    expect(pts[1].bestWeight).toBe(100);
    expect(pts[1].volume).toBe(1220);
    expect(pts[1].e1rm).toBeCloseTo(116.67, 1);
  });
});
