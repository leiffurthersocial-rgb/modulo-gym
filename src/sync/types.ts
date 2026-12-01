export const SYNC_KINDS = ['exercise', 'routine', 'workout', 'bodyweight', 'settings'] as const;
export type SyncKind = (typeof SYNC_KINDS)[number];

/** One row of the `records` table. */
export interface RemoteRecord {
  kind: SyncKind;
  id: string;
  data: unknown;
  deleted: boolean;
  /** Client ms of the change (last write wins). */
  updated_at: number;
  schema_version: number;
  /** Server timestamp (ISO); present on pulled rows. */
  synced_at?: string;
}

/** The cloud side of sync (Supabase in the app, an in-memory fake in tests). */
export interface Remote {
  /** Rows changed since `cursor` (exclusive-ish; overlap is fine), oldest first. */
  pull(cursor: string | null): Promise<RemoteRecord[]>;
  /** Upsert rows; the server keeps whichever has the newer updated_at. */
  push(records: RemoteRecord[]): Promise<void>;
}

export interface OutboxEntry {
  kind: SyncKind;
  id: string;
  updatedAt: number;
  deleted: boolean;
}

export interface SyncState {
  /** Pending local changes, keyed "kind:id". */
  outbox: Record<string, OutboxEntry>;
  /** Server cursor (max synced_at seen). */
  cursor: string | null;
  lastSyncAt?: number;
  /** When settings last changed on this device (settings have no updatedAt). */
  settingsUpdatedAt: number;
}

export const SETTINGS_ID = 'settings';
export const outboxKey = (kind: SyncKind, id: string) => `${kind}:${id}`;
