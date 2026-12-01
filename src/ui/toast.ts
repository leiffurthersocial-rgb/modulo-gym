import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs: number;
}

interface ToastState {
  toasts: Toast[];
  show: (t: Omit<Toast, 'id' | 'durationMs'> & { durationMs?: number }) => number;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  show: (t) => {
    const id = nextId++;
    const toast: Toast = { durationMs: t.actionLabel ? 5000 : 2600, ...t, id };
    // Keep at most one visible at a time (iOS-style).
    set({ toasts: [toast] });
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export const toast = (message: string) => useToasts.getState().show({ message });

/** Show an "Undo" toast for a destructive action that has already been applied. */
export const undoToast = (message: string, undo: () => void) =>
  useToasts.getState().show({ message, actionLabel: 'Undo', onAction: undo });
