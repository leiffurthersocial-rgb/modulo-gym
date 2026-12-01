import { CURRENT_SCHEMA_VERSION, migrateSnapshot, type RawSnapshot } from '@/data/migrations';
import type { StoreKey } from '@/data/keys';
import type { SyncStateStore } from './state';
import { outboxKey, type OutboxEntry, type Remote, type RemoteRecord, type SyncKind } from './types';

/** What the engine needs from the local app. */
export interface LocalAccess {
  /** Current local version of a record, or undefined if it doesn't exist. */
  get(kind: SyncKind, id: string): { data: unknown; updatedAt: number } | undefined;
  /** Apply remote changes locally WITHOUT marking them as local changes. */
  apply(changes: { kind: SyncKind; id: string; deleted: boolean; data: unknown }[]): void;
}

export interface SyncResult {
  pulled: number;
  applied: number;
  pushed: number;
  /** Rows written by a newer app version that this one can't read. */
  skippedNewer: number;
}

/** Pull rows changed again for this long before the cursor; merging is idempotent. */
const CURSOR_OVERLAP_MS = 2 * 60 * 1000;
const PUSH_BATCH = 200;

const COLLECTION_KEY: Record<SyncKind, StoreKey> = {
  exercise: 'exercises',
  routine: 'routines',
  workout: 'workouts',
  bodyweight: 'bodyweight',
  settings: 'settings',
};

/** Upgrades a record written by an older app version using the normal migration chain. */
export function migrateRecord(r: RemoteRecord, target = CURRENT_SCHEMA_VERSION): unknown {
  if (r.schema_version >= target) return r.data;
  const key = COLLECTION_KEY[r.kind];
  const isList = r.kind !== 'settings';
  const snap: RawSnapshot = { meta: { schemaVersion: r.schema_version }, [key]: isList ? [r.data] : r.data };
  const out = migrateSnapshot(snap, r.schema_version, undefined, target).snapshot[key];
  return isList ? (Array.isArray(out) ? out[0] : r.data) : out;
}

function backCursor(cursor: string | null): string | null {
  if (!cursor) return null;
  const t = Date.parse(cursor);
  return Number.isFinite(t) ? new Date(t - CURSOR_OVERLAP_MS).toISOString() : null;
}

/**
 * One sync round: pull remote changes and merge them (last write wins per
 * record), then push pending local changes.
 */
export async function syncOnce(remote: Remote, local: LocalAccess, state: SyncStateStore, now = Date.now()): Promise<SyncResult> {
  // ── Pull ────────────────────────────────────────────────────────────────
  const start = state.get();
  const rows = await remote.pull(backCursor(start.cursor));
  let cursor = start.cursor;
  let skippedNewer = 0;
  const changes: { kind: SyncKind; id: string; deleted: boolean; data: unknown }[] = [];

  for (const r of rows) {
    if (r.synced_at && (!cursor || r.synced_at > cursor)) cursor = r.synced_at;
    if (r.schema_version > CURRENT_SCHEMA_VERSION) {
      skippedNewer++;
      continue;
    }
    const pending = state.get().outbox[outboxKey(r.kind, r.id)];
    if (pending && pending.updatedAt > r.updated_at) continue; // our newer change will be pushed
    const mine = local.get(r.kind, r.id);
    if (!pending && mine && mine.updatedAt > r.updated_at) continue; // stale echo
    if (!pending && !mine && r.deleted) continue; // nothing to delete
    if (pending && pending.updatedAt <= r.updated_at) state.drop(r.kind, r.id); // remote is newer: discard ours
    if (r.deleted) changes.push({ kind: r.kind, id: r.id, deleted: true, data: null });
    else {
      try {
        changes.push({ kind: r.kind, id: r.id, deleted: false, data: migrateRecord(r) });
      } catch {
        skippedNewer++;
      }
    }
  }
  if (changes.length) local.apply(changes);

  // ── Push ────────────────────────────────────────────────────────────────
  const pending: OutboxEntry[] = Object.values(state.get().outbox);
  const records: RemoteRecord[] = pending.map((p) => {
    const cur = p.deleted ? undefined : local.get(p.kind, p.id);
    return {
      kind: p.kind,
      id: p.id,
      data: cur ? cur.data : null,
      deleted: !cur,
      updated_at: cur ? Math.max(cur.updatedAt, p.updatedAt) : p.updatedAt,
      schema_version: CURRENT_SCHEMA_VERSION,
    };
  });
  for (let i = 0; i < records.length; i += PUSH_BATCH) {
    await remote.push(records.slice(i, i + PUSH_BATCH));
  }
  state.settle(pending);
  state.update({ cursor, lastSyncAt: now });

  return { pulled: rows.length, applied: changes.length, pushed: records.length, skippedNewer };
}
