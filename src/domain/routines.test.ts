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
  it('only rotates through the active program', () => {
    const P1a = { ...r('P1a', 0), programId: 'p1' };
    const P1b = { ...r('P1b', 1), programId: 'p1' };
    const P2a = { ...r('P2a', 2), programId: 'p2' };
    expect(nextRoutine([P1a, P1b, P2a], [w('P1a', 10)], 'p1')?.id).toBe('P1b');
    expect(nextRoutine([P1a, P1b, P2a], [], 'p2')?.id).toBe('P2a');
    expect(nextRoutine([P1a, P1b, P2a], [], 'missing')).toBeUndefined();
  });

  it('ignores routines outside the rotation or without exercises', () => {
    const C = { ...r('C', 2), exercises: [] };
    expect(nextRoutine([r('A', 0, false), B, C], [w('B', 5)])?.id).toBe('B');
    expect(nextRoutine([C], [])).toBeUndefined();
  });
});
