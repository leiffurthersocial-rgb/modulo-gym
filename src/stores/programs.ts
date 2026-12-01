import { create } from 'zustand';
import type { ID, Program } from '@/domain/types';
import { newId } from '@/lib/id';

interface ProgramsState {
  items: Program[];
  add: (name: string, notes?: string) => Program;
  update: (id: ID, patch: Partial<Pick<Program, 'name' | 'notes'>>) => void;
  remove: (id: ID) => Program | undefined;
  restore: (p: Program) => void;
  reorder: (orderedIds: ID[]) => void;
}

const sortByOrder = (items: Program[]) => [...items].sort((a, b) => a.order - b.order);

export const usePrograms = create<ProgramsState>((set, get) => ({
  items: [],
  add: (name, notes = '') => {
    const now = Date.now();
    const order = get().items.reduce((m, p) => Math.max(m, p.order + 1), 0);
    const program: Program = { id: newId(), name, notes, order, createdAt: now, updatedAt: now };
    set((s) => ({ items: [...s.items, program] }));
    return program;
  },
  update: (id, patch) =>
    set((s) => ({ items: s.items.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p)) })),
  remove: (id) => {
    const found = get().items.find((p) => p.id === id);
    set((s) => ({ items: s.items.filter((p) => p.id !== id) }));
    return found;
  },
  restore: (p) => set((s) => ({ items: sortByOrder([...s.items.filter((x) => x.id !== p.id), { ...p, updatedAt: Date.now() }]) })),
  reorder: (orderedIds) =>
    set((s) => {
      const pos = new Map(orderedIds.map((id, i) => [id, i]));
      return {
        items: sortByOrder(
          s.items.map((p) => {
            const order = pos.get(p.id);
            return order === undefined || order === p.order ? p : { ...p, order, updatedAt: Date.now() };
          }),
        ),
      };
    }),
}));
