import { describe, expect, it } from 'vitest';
import { resolveRest } from './rest';

const settings = { defaultRestSeconds: 120, restByMechanic: { enabled: false, compound: 180, isolation: 75 } };
const compound = { mechanic: 'compound' as const, defaultRestSeconds: undefined };
const isolation = { mechanic: 'isolation' as const, defaultRestSeconds: undefined };

describe('rest-timer precedence', () => {
  it('uses the routine override first', () => {
    expect(resolveRest(45, { ...compound, defaultRestSeconds: 200 }, settings)).toEqual({ seconds: 45, source: 'routine' });
  });

  it('allows a routine override of 0 (no rest)', () => {
    expect(resolveRest(0, { ...compound, defaultRestSeconds: 200 }, settings).seconds).toBe(0);
  });

  it('falls back to the exercise default', () => {
    expect(resolveRest(undefined, { ...compound, defaultRestSeconds: 200 }, settings)).toEqual({ seconds: 200, source: 'exercise' });
  });

  it('falls back to the global default', () => {
    expect(resolveRest(undefined, compound, settings)).toEqual({ seconds: 120, source: 'global' });
  });

  it('uses compound/isolation defaults when enabled', () => {
    const s = { ...settings, restByMechanic: { ...settings.restByMechanic, enabled: true } };
    expect(resolveRest(undefined, compound, s)).toEqual({ seconds: 180, source: 'mechanic' });
    expect(resolveRest(undefined, isolation, s)).toEqual({ seconds: 75, source: 'mechanic' });
    // exercise default still beats mechanic default
    expect(resolveRest(undefined, { ...isolation, defaultRestSeconds: 30 }, s).seconds).toBe(30);
  });

  it('handles an unknown exercise', () => {
    expect(resolveRest(undefined, undefined, settings).seconds).toBe(120);
  });
});
