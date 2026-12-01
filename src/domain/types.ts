/**
 * Core domain types. All weights are stored in KILOGRAMS (unrounded floats)
 * and converted for display. Times are epoch milliseconds.
 */

export type ID = string;

export const MUSCLES = [
  'chest',
  'lats',
  'upper_back',
  'traps',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'lower_back',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'abductors',
  'calves',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const EQUIPMENT = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/**
 * - weight_reps:          load × reps (barbell, dumbbell, machine…)
 * - reps:                 bodyweight reps only
 * - weighted_bodyweight:  bodyweight + ADDED weight (stored in `weight`)
 * - assisted:             bodyweight − ASSISTANCE (stored in `weight`; lower is harder)
 * - duration:             seconds held (planks, carries…), optional weight
 * - pin_reps:             cable/machine stack with a unitless pin number (stored in `weight`)
 */
export const TRACKING_TYPES = ['weight_reps', 'reps', 'weighted_bodyweight', 'assisted', 'duration', 'pin_reps'] as const;
export type TrackingType = (typeof TRACKING_TYPES)[number];

export type Mechanic = 'compound' | 'isolation';

export interface Exercise {
  id: ID;
  name: string;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment;
  trackingType: TrackingType;
  mechanic: Mechanic;
  /** Overrides the global/compound/isolation default rest. */
  defaultRestSeconds?: number;
  notes: string;
  isCustom: boolean;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface RoutineExercise {
  id: ID;
  exerciseId: ID;
  targetSets: number;
  repMin: number;
  repMax: number;
  targetRir?: number;
  /** Highest-precedence rest override for this exercise in this routine. */
  restSeconds?: number;
  notes?: string;
}

/** A training program: a named group of sessions (routines), e.g. "Upper/Lower 4-day". */
export interface Program {
  id: ID;
  name: string;
  notes: string;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Routine {
  id: ID;
  name: string;
  notes: string;
  order: number;
  /** Included in the "Start next" rotation (e.g. Session A / Session B). */
  inRotation: boolean;
  /** The program this session belongs to (undefined = no program). */
  programId?: ID;
  exercises: RoutineExercise[];
  createdAt: number;
  updatedAt: number;
}

export type SetType = 'warmup' | 'working' | 'failure';

export interface WorkoutSet {
  id: ID;
  type: SetType;
  /** kg for load-based tracking; added/assist kg; unitless pin for pin_reps. */
  weight?: number;
  reps?: number;
  durationSec?: number;
  rir?: number;
  completed: boolean;
  completedAt?: number;
}

export interface WorkoutExercise {
  id: ID;
  exerciseId: ID;
  routineExerciseId?: ID;
  notes: string;
  /** Rest override copied from the routine when the workout started. */
  restSeconds?: number;
  target?: { sets: number; repMin: number; repMax: number; rir?: number };
  sets: WorkoutSet[];
}

export interface Workout {
  id: ID;
  routineId?: ID;
  /** Program of the session at the time it was done. */
  programId?: ID;
  name: string;
  startedAt: number;
  endedAt?: number;
  notes: string;
  exercises: WorkoutExercise[];
  updatedAt: number;
}

export interface RestTimer {
  startedAt: number;
  endsAt: number;
  durationSec: number;
  workoutExerciseId?: ID;
  /** Set when the timer was finished/skipped, so we don't beep twice. */
  dismissed?: boolean;
}

export type Units = 'kg' | 'lb';
export type Theme = 'dark' | 'light' | 'system';
export type IncrementKind = 'barbell' | 'dumbbell' | 'other';

export interface Settings {
  units: Units;
  defaultRestSeconds: number;
  restByMechanic: { enabled: boolean; compound: number; isolation: number };
  autoStartRest: boolean;
  timerSound: boolean;
  timerVibrate: boolean;
  /** Increments in the given unit (so switching units keeps sensible values). */
  increments: Record<Units, Record<IncrementKind, number>>;
  barWeight: Record<Units, number>;
  plates: Record<Units, number[]>;
  theme: Theme;
  keepAwake: boolean;
  /** 0 = Sunday, 1 = Monday */
  weekStartsOn: 0 | 1;
  showRir: boolean;
  /** Program whose sessions "Start next" rotates through. */
  activeProgramId?: ID;
  progressionHints: boolean;
}

export interface BodyweightEntry {
  id: ID;
  /** Epoch ms of the weigh-in. */
  date: number;
  weightKg: number;
  note: string;
  updatedAt: number;
}

export type PersistState = 'granted' | 'denied' | 'unsupported' | 'unknown';

export interface Meta {
  schemaVersion: number;
  installedAt: number;
  onboarded: boolean;
  lastBackupAt?: number;
  backupReminderSnoozedAt?: number;
  persist: PersistState;
  /** Version of the built-in exercise list that has been merged in. */
  seedVersion: number;
}

/** Everything the app stores, in one object. Also the backup payload. */
export interface DataSnapshot {
  meta: Meta;
  settings: Settings;
  exercises: Exercise[];
  routines: Routine[];
  workouts: Workout[];
  activeWorkout: Workout | null;
  restTimer: RestTimer | null;
  bodyweight: BodyweightEntry[];
  programs: Program[];
}
