import { describe, expect, it } from 'vitest';
import { repMaxTable } from './repMax';
import type { Workout, WorkoutSet } from './types';

const s = (weight: number, reps: number, p: Partial<WorkoutSet> = {}): WorkoutSet => ({ id: `${weight}-${reps}-${Math.random()}`, type: 'working', weight, reps, completed: true, ...p });
const w = (id: string, startedAt: number, sets: WorkoutSet[]): Workout => ({
  id,
  name: id,
  startedAt,
  notes: '',
  updatedAt: startedAt,
  exercises: [{ id: `${id}e`, exerciseId: 'bench', notes: '', sets }],
});

describe('rep-max table', () => {
  const history = [w('a', 1, [s(100, 5), s(90, 8)]), w('b', 2, [s(110, 1), s(80, 12)])];
  const table = repMaxTable(history, 'bench', 'weight_reps', 12);

  it('takes the heaviest weight done for at least N reps', () => {
    expect(table[0].actual?.weight).toBe(110); // 1RM
    expect(table[1].actual?.weight).toBe(100); // 2RM from 100 × 5
    expect(table[4].actual?.weight).toBe(100); // 5RM
    expect(table[5].actual?.weight).toBe(90); // 6RM from 90 × 8
    expect(table[7].actual?.weight).toBe(90); // 8RM
    expect(table[8].actual?.weight).toBe(80); // 9RM from 80 × 12
    expect(table[11].actual).toMatchObject({ weight: 80, reps: 12, workoutId: 'b' });
  });

  it('estimates from the best e1RM with Epley', () => {
    // best e1RM = max(110, 100×(1+5/30)=116.67, 90×(1+8/30)=114, 80×1.4=112) = 116.67
    expect(table[0].estimated).toBeCloseTo(116.667, 2);
    expect(table[9].estimated).toBeCloseTo(116.667 / (1 + 10 / 30), 2);
  });

  it('keeps the first time a rep max was achieved on ties', () => {
    const t = repMaxTable([w('a', 1, [s(100, 5)]), w('b', 2, [s(100, 5)])], 'bench', 'weight_reps');
    expect(t[4].actual?.workoutId).toBe('a');
  });

  it('ignores warm-ups and unchecked sets, and non-load tracking', () => {
    const t = repMaxTable([w('a', 1, [s(200, 3, { type: 'warmup' }), s(200, 3, { completed: false })])], 'bench', 'weight_reps');
    expect(t.every((r) => !r.actual && r.estimated === 0)).toBe(true);
    expect(repMaxTable(history, 'bench', 'reps').every((r) => !r.actual)).toBe(true);
  });
});
