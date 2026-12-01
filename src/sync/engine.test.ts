import { describe, expect, it } from 'vitest';
import { MemoryDriver } from '@/data/driver';
import { CURRENT_SCHEMA_VERSION } from '@/data/migrations';
import { syncOnce, type LocalAccess } from './engine';
import { SyncStateStore } from './state';
import type { Remote, RemoteRecord, SyncKind } from './types';

/** In-memory stand-in for the Supabase `records` table + push_records(). */
class FakeRemote implements Remote {
  rows = new Map<string, RemoteRecord>();
  private clock = 0;
  async pull(cursor: string | null) {
    return [...this.rows.values()].filter((r) => !cursor || (r.synced_at ?? '') > cursor).sort((a, b) => (a.synced_at ?? '').localeCompare(b.synced_at ?? ''));
  }
  async push(records: RemoteRecord[]) {
    for (const r of records) {
      const key = `${r.kind}:${r.id}`;
      const cur = this.rows.get(key);
      if (cur && cur.updated_at > r.updated_at) continue; // last write wins
      this.rows.set(key, { ...r, synced_at: new Date(Date.UTC(2026, 0, 1, 0, 0, ++this.clock)).toISOString() });
    }
  }
}

interface Item {
  id: string;
  updatedAt: number;
  name: string;
}

/** A fake device: a map of records + a sync state + change tracking like the real stores. */
class Device {
  items = new Map<string, Item>();
  state = new SyncStateStore(new MemoryDriver());
  local: LocalAccess = {
    get: (_kind: SyncKind, id: string) => {
      const it = this.items.get(id);
      return it ? { data: it, updatedAt: it.updatedAt } : undefined;
    },
    apply: (changes) => {
      for (const c of changes) {
        if (c.deleted) this.items.delete(c.id);
        else this.items.set(c.id, c.data as Item);
      }
    },
  };
  edit(id: string, name: string, at: number) {
    this.items.set(id, { id, name, updatedAt: at });
    this.state.mark('workout', id, at, false);
  }
  remove(id: string, at: number) {
    this.items.delete(id);
    this.state.mark('workout', id, at, true);
  }
  sync(remote: Remote) {
    return syncOnce(remote, this.local, this.state, 0);
  }
}

describe('sync engine', () => {
  it('copies records between two devices', async () => {
    const remote = new FakeRemote();
    const ipad = new Device();
    const phone = new Device();
    ipad.edit('w1', 'Session A', 100);
    await ipad.sync(remote);
    await phone.sync(remote);
    expect(phone.items.get('w1')?.name).toBe('Session A');
    expect(ipad.state.get().outbox).toEqual({});
  });

  it('resolves conflicts by last write wins', async () => {
    const remote = new FakeRemote();
    const a = new Device();
    const b = new Device();
    a.edit('w1', 'v1', 100);
    await a.sync(remote);
    await b.sync(remote);
    a.edit('w1', 'from A (older)', 200);
    b.edit('w1', 'from B (newer)', 300);
    await a.sync(remote);
    await b.sync(remote);
    await a.sync(remote);
    expect(a.items.get('w1')?.name).toBe('from B (newer)');
    expect(b.items.get('w1')?.name).toBe('from B (newer)');
    expect(remote.rows.get('workout:w1')?.updated_at).toBe(300);
  });

  it('keeps a newer local edit over an older remote one', async () => {
    const remote = new FakeRemote();
    const a = new Device();
    const b = new Device();
    a.edit('w1', 'old', 100);
    await a.sync(remote);
    b.edit('w1', 'newer local', 500);
    await b.sync(remote);
    expect(b.items.get('w1')?.name).toBe('newer local');
    expect(remote.rows.get('workout:w1')?.data).toMatchObject({ name: 'newer local' });
  });

  it('propagates deletes as tombstones', async () => {
    const remote = new FakeRemote();
    const a = new Device();
    const b = new Device();
    a.edit('w1', 'x', 100);
    await a.sync(remote);
    await b.sync(remote);
    a.remove('w1', 200);
    await a.sync(remote);
    await b.sync(remote);
    expect(b.items.has('w1')).toBe(false);
    expect(remote.rows.get('workout:w1')?.deleted).toBe(true);
  });

  it('an edit made after a delete brings the record back', async () => {
    const remote = new FakeRemote();
    const a = new Device();
    const b = new Device();
    a.edit('w1', 'x', 100);
    await a.sync(remote);
    await b.sync(remote);
    a.remove('w1', 200);
    b.edit('w1', 'edited later', 300);
    await a.sync(remote);
    await b.sync(remote);
    await a.sync(remote);
    expect(a.items.get('w1')?.name).toBe('edited later');
  });

  it('does not echo pulled changes back to the server', async () => {
    const remote = new FakeRemote();
    const a = new Device();
    const b = new Device();
    a.edit('w1', 'x', 100);
    await a.sync(remote);
    const r = await b.sync(remote);
    expect(r).toMatchObject({ applied: 1, pushed: 0 });
  });

  it('skips rows written by a newer schema instead of corrupting data', async () => {
    const remote = new FakeRemote();
    await remote.push([{ kind: 'workout', id: 'future', data: { id: 'future' }, deleted: false, updated_at: 1, schema_version: CURRENT_SCHEMA_VERSION + 1 }]);
    const d = new Device();
    const r = await d.sync(remote);
    expect(r.skippedNewer).toBe(1);
    expect(d.items.has('future')).toBe(false);
  });

  it('keeps the outbox when the push fails, and retries next time', async () => {
    const remote = new FakeRemote();
    const d = new Device();
    d.edit('w1', 'x', 100);
    const failing: Remote = { pull: () => remote.pull(null), push: () => Promise.reject(new Error('offline')) };
    await expect(d.sync(failing)).rejects.toThrow('offline');
    expect(Object.keys(d.state.get().outbox)).toEqual(['workout:w1']);
    await d.sync(remote);
    expect(remote.rows.has('workout:w1')).toBe(true);
  });
});
