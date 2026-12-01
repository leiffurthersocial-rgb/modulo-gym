import type { KVDriver } from '@/data/driver';
import type { OutboxEntry, SyncKind, SyncState } from './types';
import { outboxKey } from './types';

const KEY = 'modulo.v1.sync';

const empty = (): SyncState => ({ outbox: {}, cursor: null, settingsUpdatedAt: 0 });

/** Persisted sync bookkeeping (outbox + cursor). Device-local; never exported in backups. */
export class SyncStateStore {
  private state: SyncState;

  constructor(private readonly driver: KVDriver) {
    this.state = this.read();
  }

  private read(): SyncState {
    try {
      const raw = this.driver.get(KEY);
      if (!raw) return empty();
      const v = JSON.parse(raw) as Partial<SyncState>;
      return { ...empty(), ...v, outbox: v.outbox ?? {} };
    } catch {
      return empty();
    }
  }

  private write() {
    try {
      this.driver.set(KEY, JSON.stringify(this.state));
    } catch {
      /* storage full: sync state is rebuildable */
    }
  }

  get(): SyncState {
    return this.state;
  }

  /** Reload from storage (e.g. after "delete all data"). */
  reload() {
    this.state = this.read();
  }

  mark(kind: SyncKind, id: string, updatedAt: number, deleted: boolean) {
    const key = outboxKey(kind, id);
    const prev = this.state.outbox[key];
    if (prev && prev.updatedAt > updatedAt && prev.deleted === deleted) return;
    this.state.outbox[key] = { kind, id, updatedAt, deleted };
    if (kind === 'settings') this.state.settingsUpdatedAt = Math.max(this.state.settingsUpdatedAt, updatedAt);
    this.write();
  }

  /** Remove outbox entries that were pushed and haven't changed since. */
  settle(pushed: OutboxEntry[]) {
    for (const p of pushed) {
      const key = outboxKey(p.kind, p.id);
      const cur = this.state.outbox[key];
      if (cur && cur.updatedAt === p.updatedAt && cur.deleted === p.deleted) delete this.state.outbox[key];
    }
    this.write();
  }

  drop(kind: SyncKind, id: string) {
    delete this.state.outbox[outboxKey(kind, id)];
  }

  update(patch: Partial<SyncState>) {
    this.state = { ...this.state, ...patch };
    this.write();
  }

  reset() {
    this.state = empty();
    this.write();
  }
}
