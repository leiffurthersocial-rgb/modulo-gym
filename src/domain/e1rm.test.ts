import { describe, expect, it } from 'vitest';
import { epley, setE1rm } from './e1rm';

describe('Epley e1RM', () => {
  it('computes w × (1 + reps/30)', () => {
    expect(epley(100, 10)).toBeCloseTo(133.333, 3);
    expect(epley(100, 5)).toBeCloseTo(116.667, 3);
    expect(epley(60, 30)).toBe(120);
  });
  it('returns the weight for a single', () => {
    expect(epley(140, 1)).toBe(140);
  });
  it('returns 0 for invalid input', () => {
    expect(epley(0, 5)).toBe(0);
    expect(epley(100, 0)).toBe(0);
    expect(epley(-10, 5)).toBe(0);
    expect(epley(Number.NaN, 5)).toBe(0);
  });
  it('only applies to load-based tracking', () => {
    expect(setE1rm({ weight: 20, reps: 10 }, 'weighted_bodyweight')).toBeCloseTo(26.667, 3);
    expect(setE1rm({ weight: 20, reps: 10 }, 'assisted')).toBe(0);
    expect(setE1rm({ reps: 10 }, 'reps')).toBe(0);
  });
});
