import { describe, expect, it } from 'vitest';
import { bestsFor, detectPRs, emptyBests, prsForSets, prTimeline } from './prs';
import type { Workout, WorkoutSet } from './types';

let n = 0;
const set = (weight: number, reps: number, p: Partial<WorkoutSet> = {}): WorkoutSet => ({
  id: `s${++n}`,
  type: 'working',
  weight,
  reps,
  completed: true,
  completedAt: n,
  ...p,
});
const workout = (id: string, startedAt: number, sets: WorkoutSet[], exerciseId = 'bench'): Workout => ({
  id,
  name: id,
  startedAt,
  notes: '',
  updatedAt: startedAt,
  exercises: [{ id: `${id}-e`, exerciseId, notes: '', sets }],
});

describe('PR detection', () => {
  const history = [workout('w1', 1, [set(100, 5), set(100, 5), set(90, 8)])];
  const bests = bestsFor(history, 'bench', 'weight_reps');

  it('builds bests from history', () => {
    expect(bests.e1rm).toBeCloseTo(116.667, 2);
    expect(bests.volume).toBe(720);
    expect(bests.weightByReps.get(5)).toBe(100);
  });

  it('detects an e1RM PR', () => {
    expect(detectPRs(set(105, 5), 'weight_reps', bests)).toContain('e1rm');
  });

  it('detects a weight PR at a rep count (rep max)', () => {
    // 95 × 8 beats the 90 × 8 rep max, but not the e1RM of 100 × 5.
    const kinds = detectPRs(set(95, 8), 'weight_reps', bests);
    expect(kinds).toContain('weight');
    expect(kinds).toContain('volume');
    // 95 × 5 does not beat 100 × 5
    expect(detectPRs(set(95, 5), 'weight_reps', bests)).not.toContain('weight');
  });

  it('a heavier set for fewer reps is a weight PR only if nothing heavier was done for as many reps', () => {
    expect(detectPRs(set(100, 3), 'weight_reps', bests)).not.toContain('weight'); // 100 × 5 already done
    expect(detectPRs(set(102.5, 3), 'weight_reps', bests)).toContain('weight');
  });

  it('detects a volume PR without an e1RM PR', () => {
    // 80 × 10 = 800 > 720, e1RM 106.7 < 116.7. First time at 10+ reps also counts as a rep-max PR.
    expect(detectPRs(set(80, 10), 'weight_reps', bests)).toEqual(['weight', 'volume']);
  });

  it('ignores warm-ups, incomplete sets and first-ever sessions', () => {
    expect(detectPRs(set(200, 5, { type: 'warmup' }), 'weight_reps', bests)).toEqual([]);
    expect(detectPRs(set(200, 5, { completed: false }), 'weight_reps', bests)).toEqual([]);
    expect(detectPRs(set(200, 5), 'weight_reps', emptyBests())).toEqual([]);
  });

  it('compares each set against earlier sets in the same workout', () => {
    const a = set(105, 5);
    const b = set(102.5, 5);
    const prs = prsForSets([a, b], 'weight_reps', bests);
    expect(prs.get(a.id)).toContain('e1rm');
    expect(prs.has(b.id)).toBe(false);
  });

  it('tracks reps PRs for bodyweight and time PRs for duration', () => {
    const bw = bestsFor([workout('w', 1, [set(0, 10)], 'pullup')], 'pullup', 'reps');
    expect(detectPRs(set(0, 11), 'reps', bw)).toEqual(['reps']);
    const plank = bestsFor([workout('w', 1, [set(0, 0, { durationSec: 60 })], 'plank')], 'plank', 'duration');
    expect(detectPRs(set(0, 0, { durationSec: 75 }), 'duration', plank)).toEqual(['duration']);
  });

  it('builds a PR timeline across workouts', () => {
    const ws = [workout('a', 1, [set(100, 5)]), workout('b', 2, [set(105, 5)]), workout('c', 3, [set(100, 5)])];
    const tl = prTimeline(ws, () => 'weight_reps');
    expect(tl.map((p) => p.workoutId)).toEqual(['b', 'b', 'b']);
    expect(new Set(tl.map((p) => p.kind))).toEqual(new Set(['e1rm', 'weight', 'volume']));
  });
});
