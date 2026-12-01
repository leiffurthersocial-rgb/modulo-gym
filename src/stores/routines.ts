import { create } from 'zustand';
import type { ID, Routine } from '@/domain/types';
import { newId } from '@/lib/id';

export type RoutineDraft = Pick<Routine, 'name' | 'notes' | 'exercises' | 'inRotation'>;

interface RoutinesState {
  items: Routine[];
  add: (draft: RoutineDraft) => Routine;
  update: (id: ID, patch: Partial<Routine>) => void;
  remove: (id: ID) => Routine | undefined;
  restore: (routine: Routine) => void;
  reorder: (orderedIds: ID[]) => void;
}

const sortByOrder = (items: Routine[]) => [...items].sort((a, b) => a.order - b.order);

export const useRoutines = create<RoutinesState>((set, get) => ({
  items: [],
  add: (draft) => {
    const now = Date.now();
    const order = get().items.reduce((m, r) => Math.max(m, r.order + 1), 0);
    const routine: Routine = { ...draft, id: newId(), order, createdAt: now, updatedAt: now };
    set((s) => ({ items: [...s.items, routine] }));
    return routine;
  },
  update: (id, patch) =>
    set((s) => ({
      items: sortByOrder(s.items.map((r) => (r.id === id ? { ...r, ...patch, id, updatedAt: Date.now() } : r))),
    })),
  remove: (id) => {
    const found = get().items.find((r) => r.id === id);
    set((s) => ({ items: s.items.filter((r) => r.id !== id) }));
    return found;
  },
  restore: (routine) =>
    set((s) => ({ items: sortByOrder([...s.items.filter((r) => r.id !== routine.id), { ...routine, updatedAt: Date.now() }]) })),
  reorder: (orderedIds) =>
    set((s) => {
      const pos = new Map(orderedIds.map((id, i) => [id, i]));
      return {
        items: sortByOrder(
          s.items.map((r) => {
            const order = pos.get(r.id);
            return order === undefined || order === r.order ? r : { ...r, order, updatedAt: Date.now() };
          }),
        ),
      };
    }),
}));

export function hydrateRoutines(items: Routine[]) {
  useRoutines.setState({ items: sortByOrder(items) });
}
