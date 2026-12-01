import { describe, expect, it } from 'vitest';
import { nextRoutine } from './routines';
import type { Routine, Workout } from './types';

const r = (id: string, order: number, inRotation = true): Routine => ({
  id,
  name: id,
  notes: '',
  order,
  inRotation,
  exercises: [{ id: `${id}-1`, exerciseId: 'x', targetSets: 3, repMin: 8, repMax: 12 }],
  createdAt: 0,
  updatedAt: 0,
});
const w = (routineId: string, startedAt: number): Workout => ({
  id: `${routineId}-${startedAt}`,
  routineId,
  name: routineId,
  startedAt,
  notes: '',
  exercises: [],
  updatedAt: startedAt,
});

describe('nextRoutine', () => {
  const A = r('A', 0);
  const B = r('B', 1);
  it('suggests the first routine when nothing has been done', () => {
    expect(nextRoutine([A, B], [])?.id).toBe('A');
  });
  it('suggests the never-done routine', () => {
    expect(nextRoutine([A, B], [w('A', 10)])?.id).toBe('B');
  });
  it('alternates A/B by least recently done', () => {
    expect(nextRoutine([A, B], [w('A', 10), w('B', 20)])?.id).toBe('A');
    expect(nextRoutine([A, B], [w('A', 30), w('B', 20), w('A', 10)])?.id).toBe('B');
  });
  it('ignores routines outside the rotation or without exercises', () => {
    const C = { ...r('C', 2), exercises: [] };
    expect(nextRoutine([r('A', 0, false), B, C], [w('B', 5)])?.id).toBe('B');
    expect(nextRoutine([C], [])).toBeUndefined();
  });
});
