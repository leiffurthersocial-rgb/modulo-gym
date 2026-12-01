import { create } from 'zustand';
import type { ID, Workout } from '@/domain/types';

interface WorkoutsState {
  /** Finished workouts, newest first. */
  items: Workout[];
  add: (w: Workout) => void;
  update: (id: ID, patch: Partial<Workout>) => void;
  replace: (w: Workout) => void;
  remove: (id: ID) => Workout | undefined;
}

const sortDesc = (items: Workout[]) => [...items].sort((a, b) => b.startedAt - a.startedAt);

export const useWorkouts = create<WorkoutsState>((set, get) => ({
  items: [],
  add: (w) => set((s) => ({ items: sortDesc([...s.items.filter((x) => x.id !== w.id), w]) })),
  update: (id, patch) =>
    set((s) => ({
      items: sortDesc(s.items.map((w) => (w.id === id ? { ...w, ...patch, id, updatedAt: Date.now() } : w))),
    })),
  replace: (w) => set((s) => ({ items: sortDesc(s.items.map((x) => (x.id === w.id ? { ...w, updatedAt: Date.now() } : x))) })),
  remove: (id) => {
    const found = get().items.find((w) => w.id === id);
    set((s) => ({ items: s.items.filter((w) => w.id !== id) }));
    return found;
  },
}));

export function hydrateWorkouts(items: Workout[]) {
  useWorkouts.setState({ items: sortDesc(items) });
}
