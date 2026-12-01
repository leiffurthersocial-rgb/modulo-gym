import type { Equipment, Exercise, Mechanic, Muscle, TrackingType } from '@/domain/types';

/**
 * Built-in exercise library. IDs are stable forever: they let edits to a
 * built-in exercise survive app updates, and let future updates add new
 * exercises without duplicating existing ones (see SEED_VERSION).
 */
export const SEED_VERSION = 1;

type SeedRow = [
  id: string,
  name: string,
  primary: Muscle,
  secondary: Muscle[],
  equipment: Equipment,
  mechanic: Mechanic,
  tracking?: TrackingType,
];

const C: Mechanic = 'compound';
const I: Mechanic = 'isolation';

const rows: SeedRow[] = [
  // ── Barbell ────────────────────────────────────────────────────────────
  ['bb-bench-press', 'Bench Press (Barbell)', 'chest', ['front_delts', 'triceps'], 'barbell', C],
  ['bb-incline-bench', 'Incline Bench Press (Barbell)', 'chest', ['front_delts', 'triceps'], 'barbell', C],
  ['bb-close-grip-bench', 'Close-Grip Bench Press', 'triceps', ['chest', 'front_delts'], 'barbell', C],
  ['bb-overhead-press', 'Overhead Press (Barbell)', 'front_delts', ['side_delts', 'triceps'], 'barbell', C],
  ['bb-back-squat', 'Back Squat', 'quads', ['glutes', 'adductors', 'lower_back'], 'barbell', C],
  ['bb-front-squat', 'Front Squat', 'quads', ['glutes', 'upper_back'], 'barbell', C],
  ['bb-deadlift', 'Deadlift', 'glutes', ['hamstrings', 'lower_back', 'quads', 'traps', 'forearms'], 'barbell', C],
  ['bb-sumo-deadlift', 'Sumo Deadlift', 'glutes', ['quads', 'adductors', 'hamstrings', 'lower_back'], 'barbell', C],
  ['bb-romanian-deadlift', 'Romanian Deadlift (Barbell)', 'hamstrings', ['glutes', 'lower_back'], 'barbell', C],
  ['bb-good-morning', 'Good Morning', 'hamstrings', ['lower_back', 'glutes'], 'barbell', C],
  ['bb-row', 'Bent-Over Row (Barbell)', 'upper_back', ['lats', 'rear_delts', 'biceps'], 'barbell', C],
  ['bb-hip-thrust', 'Hip Thrust (Barbell)', 'glutes', ['hamstrings'], 'barbell', C],
  ['bb-lunge', 'Lunge (Barbell)', 'quads', ['glutes', 'adductors'], 'barbell', C],
  ['bb-curl', 'Curl (Barbell)', 'biceps', ['forearms'], 'barbell', I],
  ['bb-ez-curl', 'Curl (EZ-Bar)', 'biceps', ['forearms'], 'barbell', I],
  ['bb-skullcrusher', 'Skull Crusher (EZ-Bar)', 'triceps', [], 'barbell', I],
  ['bb-shrug', 'Shrug (Barbell)', 'traps', ['forearms'], 'barbell', I],

  // ── Dumbbell ───────────────────────────────────────────────────────────
  ['db-bench-press', 'Bench Press (Dumbbell)', 'chest', ['front_delts', 'triceps'], 'dumbbell', C],
  ['db-incline-press', 'Incline Press (Dumbbell)', 'chest', ['front_delts', 'triceps'], 'dumbbell', C],
  ['db-fly', 'Fly (Dumbbell)', 'chest', [], 'dumbbell', I],
  ['db-shoulder-press', 'Shoulder Press (Dumbbell)', 'front_delts', ['side_delts', 'triceps'], 'dumbbell', C],
  ['db-arnold-press', 'Arnold Press', 'front_delts', ['side_delts', 'triceps'], 'dumbbell', C],
  ['db-lateral-raise', 'Lateral Raise (Dumbbell)', 'side_delts', [], 'dumbbell', I],
  ['db-rear-delt-fly', 'Rear Delt Fly (Dumbbell)', 'rear_delts', ['upper_back'], 'dumbbell', I],
  ['db-row', 'One-Arm Row (Dumbbell)', 'lats', ['upper_back', 'rear_delts', 'biceps'], 'dumbbell', C],
  ['db-pullover', 'Pullover (Dumbbell)', 'lats', ['chest', 'triceps'], 'dumbbell', I],
  ['db-curl', 'Curl (Dumbbell)', 'biceps', ['forearms'], 'dumbbell', I],
  ['db-hammer-curl', 'Hammer Curl', 'biceps', ['forearms'], 'dumbbell', I],
  ['db-incline-curl', 'Incline Curl (Dumbbell)', 'biceps', [], 'dumbbell', I],
  ['db-overhead-extension', 'Overhead Triceps Extension (Dumbbell)', 'triceps', [], 'dumbbell', I],
  ['db-goblet-squat', 'Goblet Squat', 'quads', ['glutes', 'adductors'], 'dumbbell', C],
  ['db-bulgarian-split-squat', 'Bulgarian Split Squat', 'quads', ['glutes', 'adductors'], 'dumbbell', C],
  ['db-lunge', 'Walking Lunge (Dumbbell)', 'quads', ['glutes', 'adductors'], 'dumbbell', C],
  ['db-romanian-deadlift', 'Romanian Deadlift (Dumbbell)', 'hamstrings', ['glutes', 'lower_back'], 'dumbbell', C],
  ['db-shrug', 'Shrug (Dumbbell)', 'traps', ['forearms'], 'dumbbell', I],
  ['db-farmer-carry', "Farmer's Carry", 'forearms', ['traps', 'abs'], 'dumbbell', C, 'duration'],

  // ── Cable ──────────────────────────────────────────────────────────────
  ['cable-lat-pulldown', 'Lat Pulldown', 'lats', ['upper_back', 'biceps'], 'cable', C],
  ['cable-close-grip-pulldown', 'Close-Grip Pulldown', 'lats', ['upper_back', 'biceps'], 'cable', C],
  ['cable-seated-row', 'Seated Cable Row', 'upper_back', ['lats', 'rear_delts', 'biceps'], 'cable', C],
  ['cable-straight-arm-pulldown', 'Straight-Arm Pulldown', 'lats', [], 'cable', I],
  ['cable-fly', 'Cable Fly', 'chest', [], 'cable', I],
  ['cable-low-to-high-fly', 'Low-to-High Cable Fly', 'chest', ['front_delts'], 'cable', I],
  ['cable-pushdown', 'Triceps Pushdown', 'triceps', [], 'cable', I],
  ['cable-overhead-extension', 'Overhead Triceps Extension (Cable)', 'triceps', [], 'cable', I],
  ['cable-curl', 'Curl (Cable)', 'biceps', ['forearms'], 'cable', I],
  ['cable-lateral-raise', 'Lateral Raise (Cable)', 'side_delts', [], 'cable', I],
  ['cable-face-pull', 'Face Pull', 'rear_delts', ['upper_back', 'traps'], 'cable', I],
  ['cable-rear-delt-fly', 'Rear Delt Fly (Cable)', 'rear_delts', ['upper_back'], 'cable', I],
  ['cable-crunch', 'Cable Crunch', 'abs', [], 'cable', I],
  ['cable-woodchop', 'Woodchop', 'obliques', ['abs'], 'cable', I],
  ['cable-pull-through', 'Pull-Through', 'glutes', ['hamstrings'], 'cable', C],
  ['cable-glute-kickback', 'Glute Kickback (Cable)', 'glutes', [], 'cable', I],

  // ── Machine ────────────────────────────────────────────────────────────
  ['machine-leg-press', 'Leg Press', 'quads', ['glutes', 'adductors'], 'machine', C],
  ['machine-hack-squat', 'Hack Squat', 'quads', ['glutes'], 'machine', C],
  ['machine-smith-squat', 'Squat (Smith Machine)', 'quads', ['glutes'], 'machine', C],
  ['machine-leg-extension', 'Leg Extension', 'quads', [], 'machine', I],
  ['machine-lying-leg-curl', 'Lying Leg Curl', 'hamstrings', [], 'machine', I],
  ['machine-seated-leg-curl', 'Seated Leg Curl', 'hamstrings', [], 'machine', I],
  ['machine-chest-press', 'Chest Press (Machine)', 'chest', ['front_delts', 'triceps'], 'machine', C],
  ['machine-pec-deck', 'Pec Deck', 'chest', [], 'machine', I],
  ['machine-shoulder-press', 'Shoulder Press (Machine)', 'front_delts', ['side_delts', 'triceps'], 'machine', C],
  ['machine-lateral-raise', 'Lateral Raise (Machine)', 'side_delts', [], 'machine', I],
  ['machine-reverse-pec-deck', 'Reverse Pec Deck', 'rear_delts', ['upper_back'], 'machine', I],
  ['machine-row', 'Chest-Supported Row (Machine)', 'upper_back', ['lats', 'rear_delts', 'biceps'], 'machine', C],
  ['machine-preacher-curl', 'Preacher Curl (Machine)', 'biceps', [], 'machine', I],
  ['machine-standing-calf-raise', 'Standing Calf Raise', 'calves', [], 'machine', I],
  ['machine-seated-calf-raise', 'Seated Calf Raise', 'calves', [], 'machine', I],
  ['machine-hip-abduction', 'Hip Abduction', 'abductors', ['glutes'], 'machine', I],
  ['machine-hip-adduction', 'Hip Adduction', 'adductors', [], 'machine', I],
  ['machine-assisted-pull-up', 'Assisted Pull-Up', 'lats', ['upper_back', 'biceps'], 'machine', C, 'assisted'],
  ['machine-assisted-dip', 'Assisted Dip', 'triceps', ['chest', 'front_delts'], 'machine', C, 'assisted'],

  // ── Bodyweight ─────────────────────────────────────────────────────────
  ['bw-pull-up', 'Pull-Up', 'lats', ['upper_back', 'biceps'], 'bodyweight', C, 'reps'],
  ['bw-chin-up', 'Chin-Up', 'lats', ['biceps', 'upper_back'], 'bodyweight', C, 'reps'],
  ['bw-weighted-pull-up', 'Weighted Pull-Up', 'lats', ['upper_back', 'biceps'], 'bodyweight', C, 'weighted_bodyweight'],
  ['bw-dip', 'Dip', 'triceps', ['chest', 'front_delts'], 'bodyweight', C, 'reps'],
  ['bw-weighted-dip', 'Weighted Dip', 'triceps', ['chest', 'front_delts'], 'bodyweight', C, 'weighted_bodyweight'],
  ['bw-push-up', 'Push-Up', 'chest', ['front_delts', 'triceps'], 'bodyweight', C, 'reps'],
  ['bw-inverted-row', 'Inverted Row', 'upper_back', ['lats', 'biceps'], 'bodyweight', C, 'reps'],
  ['bw-hanging-leg-raise', 'Hanging Leg Raise', 'abs', ['obliques'], 'bodyweight', I, 'reps'],
  ['bw-ab-wheel', 'Ab Wheel Rollout', 'abs', ['lats'], 'bodyweight', I, 'reps'],
  ['bw-plank', 'Plank', 'abs', ['obliques'], 'bodyweight', I, 'duration'],
  ['bw-side-plank', 'Side Plank', 'obliques', ['abs'], 'bodyweight', I, 'duration'],
  ['bw-back-extension', 'Back Extension', 'lower_back', ['glutes', 'hamstrings'], 'bodyweight', C, 'reps'],
  ['bw-nordic-curl', 'Nordic Curl', 'hamstrings', [], 'bodyweight', I, 'reps'],
  ['bw-dead-hang', 'Dead Hang', 'forearms', ['lats'], 'bodyweight', I, 'duration'],

  // ── Other ──────────────────────────────────────────────────────────────
  ['other-kb-swing', 'Kettlebell Swing', 'glutes', ['hamstrings', 'lower_back'], 'other', C],
  ['other-landmine-press', 'Landmine Press', 'front_delts', ['chest', 'triceps'], 'other', C],
];

export function seedExercises(now = 0): Exercise[] {
  return rows.map(([id, name, primaryMuscle, secondaryMuscles, equipment, mechanic, tracking]) => ({
    id,
    name,
    primaryMuscle,
    secondaryMuscles,
    equipment,
    mechanic,
    trackingType: tracking ?? 'weight_reps',
    notes: '',
    isCustom: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
  }));
}
