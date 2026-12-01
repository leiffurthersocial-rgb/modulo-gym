import { defaultMeta } from '@/domain/defaults';
import type { BodyweightEntry, DataSnapshot, Program, Exercise, ID, Meta, RestTimer, Routine, Settings, Workout } from '@/domain/types';
import { isQuotaError, StorageFullError, type KVDriver } from '../driver';
import { KEYS, NS, type StoreKey } from '../keys';
import { CURRENT_SCHEMA_VERSION, readRawSnapshot, runStorageMigrations, type Migration, MIGRATIONS } from '../migrations';
import {
  normalizeBodyweight,
  normalizeExercise,
  normalizeProgram,
  normalizeList,
  normalizeMeta,
  normalizeRestTimer,
  normalizeRoutine,
  normalizeSettings,
  normalizeWorkout,
} from '../normalize';
import type { LoadResult, Repository } from '../repository';
import { SEED_VERSION, seedExercises } from '../seed/exercises';

interface Options {
  migrations?: Migration[];
  schemaVersion?: number;
  now?: () => number;
}

/**
 * localStorage-backed repository. Collections are kept in memory and the
 * affected collection is rewritten on each change (data sizes are small:
 * roughly 5 KB per workout).
 */
export class LocalStorageRepository implements Repository {
  private exercises = new Map<ID, Exercise>();
  private routines = new Map<ID, Routine>();
  private workouts = new Map<ID, Workout>();
  private bodyweight = new Map<ID, BodyweightEntry>();
  private programs = new Map<ID, Program>();
  private readonly migrations: Migration[];
  private readonly schemaVersion: number;
  private readonly now: () => number;

  constructor(
    private readonly driver: KVDriver,
    opts: Options = {},
  ) {
    this.migrations = opts.migrations ?? MIGRATIONS;
    this.schemaVersion = opts.schemaVersion ?? CURRENT_SCHEMA_VERSION;
    this.now = opts.now ?? Date.now;
  }

  async load(): Promise<LoadResult> {
    const mig = runStorageMigrations(this.driver, this.migrations, this.schemaVersion);
    const firstLaunch = mig.status === 'fresh';
    const raw = readRawSnapshot(this.driver);
    const fallbackMeta = defaultMeta(this.schemaVersion, 0, this.now());
    const meta = normalizeMeta(raw.meta, fallbackMeta);

    let exercises = normalizeList(raw.exercises, normalizeExercise);

    // Merge any built-in exercises this install hasn't seen yet (never overwrites edits).
    if (meta.seedVersion < SEED_VERSION) {
      const have = new Set(exercises.map((e) => e.id));
      exercises = [...exercises, ...seedExercises(this.now()).filter((e) => !have.has(e.id))];
      meta.seedVersion = SEED_VERSION;
    }

    const snapshot: DataSnapshot = {
      meta,
      settings: normalizeSettings(raw.settings),
      exercises,
      routines: normalizeList(raw.routines, normalizeRoutine).sort((a, b) => a.order - b.order),
      workouts: normalizeList(raw.workouts, normalizeWorkout).sort((a, b) => b.startedAt - a.startedAt),
      activeWorkout: normalizeWorkout(raw.activeWorkout),
      restTimer: normalizeRestTimer(raw.restTimer),
      bodyweight: normalizeList(raw.bodyweight, normalizeBodyweight).sort((a, b) => b.date - a.date),
      programs: normalizeList(raw.programs, normalizeProgram).sort((a, b) => a.order - b.order),
    };

    this.exercises = new Map(snapshot.exercises.map((e) => [e.id, e]));
    this.routines = new Map(snapshot.routines.map((r) => [r.id, r]));
    this.workouts = new Map(snapshot.workouts.map((w) => [w.id, w]));
    this.bodyweight = new Map(snapshot.bodyweight.map((b) => [b.id, b]));
    this.programs = new Map(snapshot.programs.map((p) => [p.id, p]));

    if (mig.status !== 'newer') {
      this.write('meta', meta);
      this.write('exercises', snapshot.exercises);
      if (firstLaunch) this.write('settings', snapshot.settings);
    }

    return {
      snapshot,
      firstLaunch,
      migratedFrom: mig.status === 'migrated' ? mig.from : undefined,
      newerSchema: mig.status === 'newer' ? mig.version : undefined,
    };
  }

  async saveMeta(meta: Meta) {
    this.write('meta', meta);
  }
  async saveSettings(settings: Settings) {
    this.write('settings', settings);
  }

  async upsertExercise(e: Exercise) {
    this.exercises.set(e.id, e);
    this.write('exercises', [...this.exercises.values()]);
  }
  async deleteExercise(id: ID) {
    if (this.exercises.delete(id)) this.write('exercises', [...this.exercises.values()]);
  }

  async upsertRoutine(r: Routine) {
    this.routines.set(r.id, r);
    this.write('routines', [...this.routines.values()]);
  }
  async deleteRoutine(id: ID) {
    if (this.routines.delete(id)) this.write('routines', [...this.routines.values()]);
  }

  async upsertWorkout(w: Workout) {
    this.workouts.set(w.id, w);
    this.write('workouts', [...this.workouts.values()]);
  }
  async deleteWorkout(id: ID) {
    if (this.workouts.delete(id)) this.write('workouts', [...this.workouts.values()]);
  }

  async upsertProgram(p: Program) {
    this.programs.set(p.id, p);
    this.write('programs', [...this.programs.values()]);
  }
  async deleteProgram(id: ID) {
    if (this.programs.delete(id)) this.write('programs', [...this.programs.values()]);
  }

  async upsertBodyweight(b: BodyweightEntry) {
    this.bodyweight.set(b.id, b);
    this.write('bodyweight', [...this.bodyweight.values()]);
  }
  async deleteBodyweight(id: ID) {
    if (this.bodyweight.delete(id)) this.write('bodyweight', [...this.bodyweight.values()]);
  }

  async saveActiveWorkout(w: Workout | null) {
    if (w) this.write('activeWorkout', w);
    else this.driver.remove(KEYS.activeWorkout);
  }
  async saveRestTimer(t: RestTimer | null) {
    if (t) this.write('restTimer', t);
    else this.driver.remove(KEYS.restTimer);
  }

  async replaceAll(s: DataSnapshot) {
    this.exercises = new Map(s.exercises.map((e) => [e.id, e]));
    this.routines = new Map(s.routines.map((r) => [r.id, r]));
    this.workouts = new Map(s.workouts.map((w) => [w.id, w]));
    this.bodyweight = new Map(s.bodyweight.map((b) => [b.id, b]));
    this.programs = new Map(s.programs.map((p) => [p.id, p]));
    this.write('meta', s.meta);
    this.write('settings', s.settings);
    this.write('exercises', s.exercises);
    this.write('routines', s.routines);
    this.write('workouts', s.workouts);
    this.write('bodyweight', s.bodyweight);
    this.write('programs', s.programs);
    await this.saveActiveWorkout(s.activeWorkout);
    await this.saveRestTimer(s.restTimer);
  }

  async clearAll() {
    for (const k of this.driver.keys()) if (k.startsWith(NS) || k.startsWith('modulo.')) this.driver.remove(k);
    this.exercises.clear();
    this.routines.clear();
    this.workouts.clear();
    this.bodyweight.clear();
    this.programs.clear();
  }

  async usageBytes() {
    let total = 0;
    for (const k of this.driver.keys()) {
      if (!k.startsWith('modulo.')) continue;
      total += (k.length + (this.driver.get(k)?.length ?? 0)) * 2; // UTF-16
    }
    return total;
  }

  private write(key: StoreKey, value: unknown) {
    try {
      this.driver.set(KEYS[key], JSON.stringify(value));
    } catch (e) {
      if (isQuotaError(e)) throw new StorageFullError(e);
      throw e;
    }
  }
}
