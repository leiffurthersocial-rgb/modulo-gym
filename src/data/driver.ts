/**
 * Minimal synchronous key/value driver. localStorage in the app,
 * an in-memory map in tests.
 */
export interface KVDriver {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
}

export class LocalStorageDriver implements KVDriver {
  constructor(private readonly ls: Storage = window.localStorage) {}
  get(key: string) {
    return this.ls.getItem(key);
  }
  set(key: string, value: string) {
    this.ls.setItem(key, value);
  }
  remove(key: string) {
    this.ls.removeItem(key);
  }
  keys() {
    const out: string[] = [];
    for (let i = 0; i < this.ls.length; i++) {
      const k = this.ls.key(i);
      if (k !== null) out.push(k);
    }
    return out;
  }
}

export class MemoryDriver implements KVDriver {
  readonly map = new Map<string, string>();
  get(key: string) {
    return this.map.get(key) ?? null;
  }
  set(key: string, value: string) {
    this.map.set(key, value);
  }
  remove(key: string) {
    this.map.delete(key);
  }
  keys() {
    return [...this.map.keys()];
  }
}

export class StorageFullError extends Error {
  constructor(cause: unknown) {
    super('Device storage is full. Export a backup and delete old data to continue saving.');
    this.name = 'StorageFullError';
    this.cause = cause;
  }
}

export function isQuotaError(e: unknown): boolean {
  return (
    e instanceof DOMException &&
    (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22)
  );
}
