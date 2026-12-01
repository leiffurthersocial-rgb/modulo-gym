import { create } from 'zustand';
import type { Exercise, ID } from '@/domain/types';
import { newId } from '@/lib/id';

export type ExerciseDraft = Omit<Exercise, 'id' | 'createdAt' | 'updatedAt' | 'isCustom' | 'archived'>;

interface ExercisesState {
  items: Exercise[];
  byId: Record<ID, Exercise>;
  add: (draft: ExerciseDraft) => Exercise;
  update: (id: ID, patch: Partial<Exercise>) => void;
  setArchived: (id: ID, archived: boolean) => void;
  /** Hard delete (only used to undo creating a custom exercise). */
  remove: (id: ID) => void;
}

const index = (items: Exercise[]) => Object.fromEntries(items.map((e) => [e.id, e]));
const sortByName = (items: Exercise[]) => [...items].sort((a, b) => a.name.localeCompare(b.name));

export const useExercises = create<ExercisesState>((set) => ({
  items: [],
  byId: {},
  add: (draft) => {
    const now = Date.now();
    const ex: Exercise = { ...draft, id: newId(), isCustom: true, archived: false, createdAt: now, updatedAt: now };
    set((s) => {
      const items = sortByName([...s.items, ex]);
      return { items, byId: index(items) };
    });
    return ex;
  },
  update: (id, patch) =>
    set((s) => {
      const items = sortByName(s.items.map((e) => (e.id === id ? { ...e, ...patch, id, updatedAt: Date.now() } : e)));
      return { items, byId: index(items) };
    }),
  setArchived: (id, archived) =>
    set((s) => {
      const items = s.items.map((e) => (e.id === id ? { ...e, archived, updatedAt: Date.now() } : e));
      return { items, byId: index(items) };
    }),
  remove: (id) =>
    set((s) => {
      const items = s.items.filter((e) => e.id !== id);
      return { items, byId: index(items) };
    }),
}));

export function hydrateExercises(items: Exercise[]) {
  const sorted = sortByName(items);
  useExercises.setState({ items: sorted, byId: index(sorted) });
}
