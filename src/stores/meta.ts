import { create } from 'zustand';
import { defaultMeta } from '@/domain/defaults';
import type { Meta } from '@/domain/types';

interface MetaState {
  meta: Meta;
  update: (patch: Partial<Meta>) => void;
}

export const useMeta = create<MetaState>((set) => ({
  meta: defaultMeta(1, 0),
  update: (patch) => set((s) => ({ meta: { ...s.meta, ...patch } })),
}));
