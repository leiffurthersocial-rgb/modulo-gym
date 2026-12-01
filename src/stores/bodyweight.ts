import { create } from 'zustand';
import type { BodyweightEntry, ID } from '@/domain/types';
import { newId } from '@/lib/id';

interface BodyweightState {
  /** Newest first. */
  items: BodyweightEntry[];
  add: (date: number, weightKg: number, note?: string) => BodyweightEntry;
  update: (id: ID, patch: Partial<Pick<BodyweightEntry, 'date' | 'weightKg' | 'note'>>) => void;
  remove: (id: ID) => BodyweightEntry | undefined;
  restore: (entry: BodyweightEntry) => void;
}

const sortDesc = (items: BodyweightEntry[]) => [...items].sort((a, b) => b.date - a.date);

export const useBodyweight = create<BodyweightState>((set, get) => ({
  items: [],
  add: (date, weightKg, note = '') => {
    const entry: BodyweightEntry = { id: newId(), date, weightKg, note, updatedAt: Date.now() };
    set((s) => ({ items: sortDesc([...s.items, entry]) }));
    return entry;
  },
  update: (id, patch) =>
    set((s) => ({ items: sortDesc(s.items.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b))) })),
  remove: (id) => {
    const found = get().items.find((b) => b.id === id);
    set((s) => ({ items: s.items.filter((b) => b.id !== id) }));
    return found;
  },
  restore: (entry) => set((s) => ({ items: sortDesc([...s.items.filter((b) => b.id !== entry.id), { ...entry, updatedAt: Date.now() }]) })),
}));

/** Most recent weigh-in on or before `at` (or the earliest one if none before). */
export function bodyweightAt(items: BodyweightEntry[], at: number): number | undefined {
  const before = items.find((b) => b.date <= at);
  return (before ?? items.at(-1))?.weightKg;
}
