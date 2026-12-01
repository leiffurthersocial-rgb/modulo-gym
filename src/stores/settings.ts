import { create } from 'zustand';
import { DEFAULT_SETTINGS } from '@/domain/defaults';
import type { Settings } from '@/domain/types';

interface SettingsState {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

export const useSettings = create<SettingsState>((set) => ({
  settings: DEFAULT_SETTINGS,
  update: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
}));

/** Shorthand selector hook for a single settings value. */
export const useSetting = <K extends keyof Settings>(key: K): Settings[K] => useSettings((s) => s.settings[key]);
