import type { BodyweightEntry, Exercise, Routine, Workout } from '@/domain/types';
import { normalizeBodyweight, normalizeExercise, normalizeRoutine, normalizeSettings, normalizeWorkout } from '@/data/normalize';
import { useExercises } from '@/stores/exercises';
import { useRoutines } from '@/stores/routines';
import { useWorkouts } from '@/stores/workouts';
import { useBodyweight } from '@/stores/bodyweight';
import { useSettings } from '@/stores/settings';
import { withoutTracking } from '@/stores/sync';
import type { LocalAccess } from './engine';
import type { SyncStateStore } from './state';
import { SETTINGS_ID, type SyncKind } from './types';

type WithId = { id: string; updatedAt: number };

function mergeList<T extends WithId>(items: T[], upserts: T[], deletes: Set<string>): T[] {
  const map = new Map(items.map((i) => [i.id, i]));
  for (const d of deletes) map.delete(d);
  for (const u of upserts) map.set(u.id, u);
  return [...map.values()];
}

/** Bridges the sync engine to the Zustand stores. */
export function createLocalAccess(state: SyncStateStore): LocalAccess {
  return {
    get(kind, id) {
      switch (kind) {
        case 'exercise': {
          const e = useExercises.getState().byId[id];
          return e ? { data: e, updatedAt: e.updatedAt } : undefined;
        }
        case 'routine': {
          const r = useRoutines.getState().items.find((x) => x.id === id);
          return r ? { data: r, updatedAt: r.updatedAt } : undefined;
        }
        case 'workout': {
          const w = useWorkouts.getState().items.find((x) => x.id === id);
          return w ? { data: w, updatedAt: w.updatedAt } : undefined;
        }
        case 'bodyweight': {
          const b = useBodyweight.getState().items.find((x) => x.id === id);
          return b ? { data: b, updatedAt: b.updatedAt } : undefined;
        }
        case 'settings':
          return { data: useSettings.getState().settings, updatedAt: state.get().settingsUpdatedAt };
      }
    },

    apply(changes) {
      const by = (k: SyncKind) => changes.filter((c) => c.kind === k);
      const split = <T,>(k: SyncKind, norm: (v: unknown) => T | null) => {
        const list = by(k);
        return {
          upserts: list.filter((c) => !c.deleted).map((c) => norm(c.data)).filter((x): x is T => x !== null),
          deletes: new Set(list.filter((c) => c.deleted).map((c) => c.id)),
          any: list.length > 0,
        };
      };

      withoutTracking(() => {
        const ex = split<Exercise>('exercise', normalizeExercise);
        if (ex.any) {
          const items = mergeList(useExercises.getState().items, ex.upserts, ex.deletes).sort((a, b) => a.name.localeCompare(b.name));
          useExercises.setState({ items, byId: Object.fromEntries(items.map((e) => [e.id, e])) });
        }
        const ro = split<Routine>('routine', normalizeRoutine);
        if (ro.any) useRoutines.setState({ items: mergeList(useRoutines.getState().items, ro.upserts, ro.deletes).sort((a, b) => a.order - b.order) });
        const wo = split<Workout>('workout', normalizeWorkout);
        if (wo.any) useWorkouts.setState({ items: mergeList(useWorkouts.getState().items, wo.upserts, wo.deletes).sort((a, b) => b.startedAt - a.startedAt) });
        const bw = split<BodyweightEntry>('bodyweight', normalizeBodyweight);
        if (bw.any) useBodyweight.setState({ items: mergeList(useBodyweight.getState().items, bw.upserts, bw.deletes).sort((a, b) => b.date - a.date) });
        const st = by('settings').find((c) => c.id === SETTINGS_ID && !c.deleted);
        if (st) useSettings.setState({ settings: normalizeSettings(st.data) });
      });
    },
  };
}

/**
 * Queues everything on this device for upload (first sign-in). Untouched
 * built-in exercises are skipped so they never override edits from another device.
 */
export function markAllForUpload(state: SyncStateStore) {
  for (const e of useExercises.getState().items) {
    if (e.isCustom || e.updatedAt > e.createdAt) state.mark('exercise', e.id, e.updatedAt, false);
  }
  for (const r of useRoutines.getState().items) state.mark('routine', r.id, r.updatedAt, false);
  for (const w of useWorkouts.getState().items) state.mark('workout', w.id, w.updatedAt, false);
  for (const b of useBodyweight.getState().items) state.mark('bodyweight', b.id, b.updatedAt, false);
  const s = state.get().settingsUpdatedAt;
  if (s > 0) state.mark('settings', SETTINGS_ID, s, false);
}
