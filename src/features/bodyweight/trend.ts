import type { BodyweightEntry } from '@/domain/types';

const DAY = 86_400_000;

/** Change between the latest weigh-in and the one closest to `days` ago (kg). */
export function bodyweightChange(entries: BodyweightEntry[], days: number): number | undefined {
  if (entries.length < 2) return undefined;
  const sorted = [...entries].sort((a, b) => b.date - a.date);
  const latest = sorted[0];
  const target = latest.date - days * DAY;
  const past = sorted.slice(1).reduce((best, e) => (Math.abs(e.date - target) < Math.abs(best.date - target) ? e : best));
  return latest.weightKg - past.weightKg;
}
