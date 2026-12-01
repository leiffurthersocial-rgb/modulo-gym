import { useMemo, useState } from 'react';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, MUSCLE_REGIONS } from '@/domain/labels';
import type { Equipment, Exercise } from '@/domain/types';

export interface ExerciseFilter {
  query: string;
  region: string | null;
  equipment: Equipment | null;
}

function haystack(e: Exercise): string {
  return [e.name, MUSCLE_LABEL[e.primaryMuscle], ...e.secondaryMuscles.map((m) => MUSCLE_LABEL[m]), EQUIPMENT_LABEL[e.equipment]]
    .join(' ')
    .toLowerCase();
}

export function filterExercises(items: Exercise[], f: ExerciseFilter, includeArchived = false): Exercise[] {
  const tokens = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const region = f.region ? MUSCLE_REGIONS.find((r) => r.id === f.region) : undefined;
  return items.filter((e) => {
    if (!includeArchived && e.archived) return false;
    if (f.equipment && e.equipment !== f.equipment) return false;
    if (region && !region.muscles.includes(e.primaryMuscle)) return false;
    if (tokens.length) {
      const h = haystack(e);
      if (!tokens.every((t) => h.includes(t))) return false;
    }
    return true;
  });
}

export function useExerciseFilter(items: Exercise[], includeArchived = false) {
  const [filter, setFilter] = useState<ExerciseFilter>({ query: '', region: null, equipment: null });
  const results = useMemo(() => filterExercises(items, filter, includeArchived), [items, filter, includeArchived]);
  return { filter, setFilter, results };
}

/** Groups by first letter for an iOS-style sectioned list. */
export function groupByLetter(items: Exercise[]): [string, Exercise[]][] {
  const groups = new Map<string, Exercise[]>();
  for (const e of items) {
    const ch = e.name.charAt(0).toUpperCase();
    const key = /[A-Z]/.test(ch) ? ch : '#';
    const g = groups.get(key);
    if (g) g.push(e);
    else groups.set(key, [e]);
  }
  return [...groups.entries()];
}
