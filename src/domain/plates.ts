export interface PlateResult {
  /** Plates for ONE side, heaviest first. */
  perSide: number[];
  /** Weight actually loaded (bar + 2 × plates). */
  achieved: number;
  /** target − achieved (≥ 0 when the target can't be hit exactly). */
  remainder: number;
}

/** Greedy plate loading, unlimited pairs of each plate. Values in the same unit. */
export function calcPlates(target: number, bar: number, plates: number[]): PlateResult {
  const perSide: number[] = [];
  let side = Math.max(0, (target - bar) / 2);
  const sorted = [...plates].filter((p) => p > 0).sort((a, b) => b - a);
  const eps = 1e-6;
  for (const p of sorted) {
    while (side + eps >= p) {
      perSide.push(p);
      side -= p;
    }
  }
  const achieved = bar + 2 * perSide.reduce((a, b) => a + b, 0);
  return { perSide, achieved, remainder: Math.max(0, Math.round((target - achieved) * 1000) / 1000) };
}
