import { describe, expect, it } from 'vitest';
import { progressionHint } from './progression';
import { DEFAULT_SETTINGS } from './defaults';
import type { Workout } from './types';

const hist = (reps: number[], weight = 60): Workout[] => [
  {
    id: 'w',
    name: 'A',
    startedAt: 1,
    notes: '',
    updatedAt: 1,
    exercises: [
      {
        id: 'e',
        exerciseId: 'bench',
        notes: '',
        sets: [
          { id: 'wu', type: 'warmup', weight: 40, reps: 5, completed: true },
          ...reps.map((r, i) => ({ id: `s${i}`, type: 'working' as const, weight, reps: r, completed: true })),
        ],
      },
    ],
  },
];
const we = { exerciseId: 'bench', target: { sets: 3, repMin: 6, repMax: 8 } };
const bench = { equipment: 'barbell' as const, trackingType: 'weight_reps' as const };

describe('progression hint', () => {
  it('suggests +1 increment when every working set hit the top of the range', () => {
    expect(progressionHint(we, bench, hist([8, 8, 9]), DEFAULT_SETTINGS)).toEqual({ previous: 60, suggested: 62.5, repMax: 8 });
  });
  it('stays quiet if any working set fell short', () => {
    expect(progressionHint(we, bench, hist([8, 8, 7]), DEFAULT_SETTINGS)).toBeNull();
  });
  it('uses dumbbell increments and the unit setting', () => {
    const lb = { ...DEFAULT_SETTINGS, units: 'lb' as const };
    const hint = progressionHint(we, { ...bench, equipment: 'dumbbell' }, hist([8, 8, 8]), lb);
    expect(hint?.suggested).toBeCloseTo(60 + 5 * 0.45359237, 6);
  });
  it('needs a routine target and history', () => {
    expect(progressionHint({ exerciseId: 'bench' }, bench, hist([8, 8, 8]), DEFAULT_SETTINGS)).toBeNull();
    expect(progressionHint(we, bench, [], DEFAULT_SETTINGS)).toBeNull();
  });
});
