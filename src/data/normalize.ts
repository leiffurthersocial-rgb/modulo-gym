import { DEFAULT_SETTINGS } from '@/domain/defaults';
import {
  type BodyweightEntry,
  type Program,
  EQUIPMENT,
  MUSCLES,
  TRACKING_TYPES,
  type Equipment,
  type Exercise,
  type Meta,
  type Muscle,
  type PersistState,
  type RestTimer,
  type Routine,
  type RoutineExercise,
  type SetType,
  type Settings,
  type TrackingType,
  type Workout,
  type WorkoutExercise,
  type WorkoutSet,
} from '@/domain/types';

/**
 * Tolerant parsers that turn unknown JSON (from storage or a backup file) into
 * well-formed domain objects. Missing optional fields get defaults; records
 * that are missing an id are dropped. New settings fields therefore never
 * need a migration — they simply pick up their default.
 */

type Rec = Record<string, unknown>;

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const numOr = (v: unknown, d: number): number => num(v) ?? d;
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends string>(v: unknown, options: readonly T[], d: T): T =>
  typeof v === 'string' && (options as readonly string[]).includes(v) ? (v as T) : d;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function compact<T>(items: (T | null)[]): T[] {
  return items.filter((x): x is T => x !== null);
}

export function normalizeExercise(v: unknown): Exercise | null {
  if (!isRec(v) || typeof v.id !== 'string' || !v.id) return null;
  const now = Date.now();
  return {
    id: v.id,
    name: str(v.name, 'Unnamed exercise'),
    primaryMuscle: oneOf<Muscle>(v.primaryMuscle, MUSCLES, 'chest'),
    secondaryMuscles: arr(v.secondaryMuscles).filter((m): m is Muscle =>
      typeof m === 'string' && (MUSCLES as readonly string[]).includes(m),
    ),
    equipment: oneOf<Equipment>(v.equipment, EQUIPMENT, 'other'),
    trackingType: oneOf<TrackingType>(v.trackingType, TRACKING_TYPES, 'weight_reps'),
    mechanic: oneOf(v.mechanic, ['compound', 'isolation'] as const, 'compound'),
    defaultRestSeconds: num(v.defaultRestSeconds),
    notes: str(v.notes),
    isCustom: bool(v.isCustom, true),
    archived: bool(v.archived, false),
    createdAt: numOr(v.createdAt, now),
    updatedAt: numOr(v.updatedAt, now),
  };
}

function normalizeRoutineExercise(v: unknown): RoutineExercise | null {
  if (!isRec(v) || typeof v.id !== 'string' || typeof v.exerciseId !== 'string') return null;
  const repMin = Math.max(1, numOr(v.repMin, 8));
  return {
    id: v.id,
    exerciseId: v.exerciseId,
    targetSets: Math.max(1, numOr(v.targetSets, 3)),
    repMin,
    repMax: Math.max(repMin, numOr(v.repMax, repMin)),
    targetRir: num(v.targetRir),
    restSeconds: num(v.restSeconds),
    notes: typeof v.notes === 'string' ? v.notes : undefined,
  };
}

export function normalizeRoutine(v: unknown): Routine | null {
  if (!isRec(v) || typeof v.id !== 'string' || !v.id) return null;
  const now = Date.now();
  return {
    id: v.id,
    name: str(v.name, 'Routine'),
    notes: str(v.notes),
    order: numOr(v.order, 0),
    inRotation: bool(v.inRotation, true),
    programId: typeof v.programId === 'string' && v.programId ? v.programId : undefined,
    exercises: compact(arr(v.exercises).map(normalizeRoutineExercise)),
    createdAt: numOr(v.createdAt, now),
    updatedAt: numOr(v.updatedAt, now),
  };
}

function normalizeSet(v: unknown): WorkoutSet | null {
  if (!isRec(v) || typeof v.id !== 'string') return null;
  return {
    id: v.id,
    type: oneOf<SetType>(v.type, ['warmup', 'working', 'failure'], 'working'),
    weight: num(v.weight),
    reps: num(v.reps),
    durationSec: num(v.durationSec),
    rir: num(v.rir),
    completed: bool(v.completed, false),
    completedAt: num(v.completedAt),
  };
}

function normalizeWorkoutExercise(v: unknown): WorkoutExercise | null {
  if (!isRec(v) || typeof v.id !== 'string' || typeof v.exerciseId !== 'string') return null;
  const t = v.target;
  return {
    id: v.id,
    exerciseId: v.exerciseId,
    routineExerciseId: typeof v.routineExerciseId === 'string' ? v.routineExerciseId : undefined,
    notes: str(v.notes),
    restSeconds: num(v.restSeconds),
    target: isRec(t)
      ? { sets: numOr(t.sets, 3), repMin: numOr(t.repMin, 8), repMax: numOr(t.repMax, 12), rir: num(t.rir) }
      : undefined,
    sets: compact(arr(v.sets).map(normalizeSet)),
  };
}

export function normalizeWorkout(v: unknown): Workout | null {
  if (!isRec(v) || typeof v.id !== 'string' || !v.id) return null;
  const startedAt = num(v.startedAt);
  if (startedAt === undefined) return null;
  return {
    id: v.id,
    routineId: typeof v.routineId === 'string' ? v.routineId : undefined,
    programId: typeof v.programId === 'string' ? v.programId : undefined,
    name: str(v.name, 'Workout'),
    startedAt,
    endedAt: num(v.endedAt),
    notes: str(v.notes),
    exercises: compact(arr(v.exercises).map(normalizeWorkoutExercise)),
    updatedAt: numOr(v.updatedAt, startedAt),
  };
}

export function normalizeProgram(v: unknown): Program | null {
  if (!isRec(v) || typeof v.id !== 'string' || !v.id) return null;
  const now = Date.now();
  return {
    id: v.id,
    name: str(v.name, 'Program'),
    notes: str(v.notes),
    order: numOr(v.order, 0),
    createdAt: numOr(v.createdAt, now),
    updatedAt: numOr(v.updatedAt, now),
  };
}

export function normalizeBodyweight(v: unknown): BodyweightEntry | null {
  if (!isRec(v) || typeof v.id !== 'string' || !v.id) return null;
  const date = num(v.date);
  const weightKg = num(v.weightKg);
  if (date === undefined || weightKg === undefined || weightKg <= 0) return null;
  return { id: v.id, date, weightKg, note: str(v.note), updatedAt: numOr(v.updatedAt, date) };
}

export function normalizeRestTimer(v: unknown): RestTimer | null {
  if (!isRec(v)) return null;
  const startedAt = num(v.startedAt);
  const endsAt = num(v.endsAt);
  if (startedAt === undefined || endsAt === undefined) return null;
  return {
    startedAt,
    endsAt,
    durationSec: numOr(v.durationSec, Math.round((endsAt - startedAt) / 1000)),
    workoutExerciseId: typeof v.workoutExerciseId === 'string' ? v.workoutExerciseId : undefined,
    dismissed: bool(v.dismissed, false),
  };
}

function normalizeUnitRecord<T>(v: unknown, d: Record<'kg' | 'lb', T>, inner: (x: unknown, d: T) => T) {
  const r = isRec(v) ? v : {};
  return { kg: inner(r.kg, d.kg), lb: inner(r.lb, d.lb) };
}

export function normalizeSettings(v: unknown): Settings {
  const s = isRec(v) ? v : {};
  const d = DEFAULT_SETTINGS;
  const rbm = isRec(s.restByMechanic) ? s.restByMechanic : {};
  return {
    units: oneOf(s.units, ['kg', 'lb'] as const, d.units),
    defaultRestSeconds: numOr(s.defaultRestSeconds, d.defaultRestSeconds),
    restByMechanic: {
      enabled: bool(rbm.enabled, d.restByMechanic.enabled),
      compound: numOr(rbm.compound, d.restByMechanic.compound),
      isolation: numOr(rbm.isolation, d.restByMechanic.isolation),
    },
    autoStartRest: bool(s.autoStartRest, d.autoStartRest),
    timerSound: bool(s.timerSound, d.timerSound),
    timerVibrate: bool(s.timerVibrate, d.timerVibrate),
    increments: normalizeUnitRecord(s.increments, d.increments, (x, dd) => {
      const r = isRec(x) ? x : {};
      return {
        barbell: numOr(r.barbell, dd.barbell),
        dumbbell: numOr(r.dumbbell, dd.dumbbell),
        other: numOr(r.other, dd.other),
      };
    }),
    barWeight: normalizeUnitRecord(s.barWeight, d.barWeight, (x, dd) => numOr(x, dd)),
    plates: normalizeUnitRecord(s.plates, d.plates, (x, dd) => {
      const list = arr(x).filter((p): p is number => typeof p === 'number' && p > 0);
      return list.length ? list.sort((a, b) => b - a) : dd;
    }),
    theme: oneOf(s.theme, ['dark', 'light', 'system'] as const, d.theme),
    keepAwake: bool(s.keepAwake, d.keepAwake),
    weekStartsOn: s.weekStartsOn === 0 ? 0 : 1,
    showRir: bool(s.showRir, d.showRir),
    activeProgramId: typeof s.activeProgramId === 'string' && s.activeProgramId ? s.activeProgramId : undefined,
    progressionHints: bool(s.progressionHints, d.progressionHints),
  };
}

export function normalizeMeta(v: unknown, fallback: Meta): Meta {
  const m = isRec(v) ? v : {};
  return {
    schemaVersion: numOr(m.schemaVersion, fallback.schemaVersion),
    installedAt: numOr(m.installedAt, fallback.installedAt),
    onboarded: bool(m.onboarded, fallback.onboarded),
    lastBackupAt: num(m.lastBackupAt),
    backupReminderSnoozedAt: num(m.backupReminderSnoozedAt),
    persist: oneOf<PersistState>(m.persist, ['granted', 'denied', 'unsupported', 'unknown'], fallback.persist),
    seedVersion: numOr(m.seedVersion, 0),
  };
}

export const normalizeList = <T>(v: unknown, fn: (x: unknown) => T | null): T[] => compact(arr(v).map(fn));
