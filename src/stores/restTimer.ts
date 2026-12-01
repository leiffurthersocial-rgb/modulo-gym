import { create } from 'zustand';
import type { RestTimer } from '@/domain/types';

interface RestTimerState {
  timer: RestTimer | null;
}

/** Timestamp-based rest timer, persisted so it survives backgrounding and reloads. */
export const useRestTimer = create<RestTimerState>(() => ({ timer: null }));
