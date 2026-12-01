import type { Units } from './types';

export const KG_PER_LB = 0.45359237;

export const toDisplay = (kg: number, units: Units): number => (units === 'kg' ? kg : kg / KG_PER_LB);
export const fromDisplay = (value: number, units: Units): number => (units === 'kg' ? value : value * KG_PER_LB);

/** Rounds to at most 2 decimals and drops trailing zeros. 62.5 → "62.5", 60 → "60". */
export function formatNumber(n: number, maxDecimals = 2): string {
  if (!Number.isFinite(n)) return '–';
  const f = 10 ** maxDecimals;
  const r = Math.round(n * f) / f;
  return r.toLocaleString(undefined, { maximumFractionDigits: maxDecimals, useGrouping: false });
}

/** Display value for a stored kg weight, rounded sensibly for the unit. */
export function displayWeight(kg: number, units: Units): number {
  const v = toDisplay(kg, units);
  return Math.round(v * 100) / 100;
}

export const formatWeight = (kg: number, units: Units) => `${formatNumber(displayWeight(kg, units))} ${units}`;

/** Large volumes: 12 345 kg → "12.3k kg" */
export function formatVolume(kg: number, units: Units): string {
  const v = toDisplay(kg, units);
  if (v >= 10_000) return `${formatNumber(v / 1000, 1)}k ${units}`;
  return `${Math.round(v).toLocaleString()} ${units}`;
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

/** "1h 12m", "45m" */
export function formatDurationWords(totalSec: number): string {
  const m = Math.round(totalSec / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
