import { describe, expect, it } from 'vitest';
import { calcPlates } from './plates';

describe('plate calculator', () => {
  const kg = [25, 20, 15, 10, 5, 2.5, 1.25];
  it('loads 100 kg on a 20 kg bar', () => {
    expect(calcPlates(100, 20, kg)).toEqual({ perSide: [25, 15], achieved: 100, remainder: 0 });
  });
  it('handles fractional plates', () => {
    expect(calcPlates(62.5, 20, kg).perSide).toEqual([20, 1.25]);
  });
  it('reports what it cannot load', () => {
    const r = calcPlates(61, 20, kg);
    expect(r.achieved).toBe(60);
    expect(r.remainder).toBe(1);
  });
  it('returns an empty bar below bar weight', () => {
    expect(calcPlates(15, 20, kg)).toEqual({ perSide: [], achieved: 20, remainder: 0 });
  });
});
