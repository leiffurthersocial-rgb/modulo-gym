import { create } from 'zustand';
import { LocalStorageDriver } from '@/data/driver';
import { setChangeTracker } from '@/stores/sync';
import { syncOnce } from './engine';
import { createLocalAccess, markAllForUpload } from './local';
import { SyncStateStore } from './state';
import {
  currentEmail,
  deleteCloudRecords,
  hasStoredSession,
  isSyncConfigured,
  sendCode,
  signOutRemote,
  supabaseRemote,
  verifyCode,
} from './supabase';

export type SyncStatus = 'off' | 'signedOut' | 'idle' | 'syncing' | 'error';

interface SyncUiState {
  status: SyncStatus;
  email: string | null;
  lastSyncAt?: number;
  pending: number;
  error?: string;
  /** Rows from a newer app version were skipped. */
  needsUpdate: boolean;
}

export const useSync = create<SyncUiState>(() => ({ status: 'off', email: null, pending: 0, needsUpdate: false }));

let state: SyncStateStore | null = null;
let running: Promise<void> | null = null;
let again = false;
let debounce = 0;

const DEBOUNCE_MS = 4000;
const INTERVAL_MS = 5 * 60 * 1000;

function refreshPending() {
  if (!state) return;
  useSync.setState({ pending: Object.keys(state.get().outbox).length, lastSyncAt: state.get().lastSyncAt });
}

const signedIn = () => useSync.getState().email !== null;

/** Run a sync now (coalesces concurrent calls). */
export function syncNow(): Promise<void> {
  if (!state || !signedIn()) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  const st = state;
  running = (async () => {
    useSync.setState({ status: 'syncing', error: undefined });
    try {
      do {
        again = false;
        const r = await syncOnce(supabaseRemote, createLocalAccess(st), st);
        if (r.skippedNewer) useSync.setState({ needsUpdate: true });
      } while (again);
      useSync.setState({ status: 'idle' });
    } catch (e) {
      useSync.setState({ status: 'error', error: navigator.onLine === false ? 'Offline. Will retry.' : e instanceof Error ? e.message : String(e) });
    } finally {
      running = null;
      refreshPending();
    }
  })();
  return running;
}

function schedule() {
  refreshPending();
  if (!signedIn()) return;
  window.clearTimeout(debounce);
  debounce = window.setTimeout(() => void syncNow(), DEBOUNCE_MS);
}

/** Called once at startup. Does nothing (and loads nothing) unless Supabase is configured. */
export function initSync() {
  if (!isSyncConfigured()) return;
  state = new SyncStateStore(new LocalStorageDriver());
  const st = state;
  setChangeTracker((kind, id, updatedAt, deleted) => {
    st.mark(kind, id, updatedAt, deleted);
    schedule();
  });
  useSync.setState({ status: 'signedOut' });
  refreshPending();

  if (hasStoredSession()) {
    void currentEmail()
      .then((email) => {
        useSync.setState({ email, status: email ? 'idle' : 'signedOut' });
        if (email) void syncNow();
      })
      .catch(() => useSync.setState({ status: 'signedOut' }));
  }

  const maybeSync = () => {
    const last = state?.get().lastSyncAt ?? 0;
    if (document.visibilityState === 'visible' && Date.now() - last > 30_000) void syncNow();
  };
  document.addEventListener('visibilitychange', maybeSync);
  window.addEventListener('online', () => void syncNow());
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void syncNow();
  }, INTERVAL_MS);
}

export const syncActions = {
  sendCode: (email: string) => sendCode(email.trim().toLowerCase()),

  async verify(email: string, code: string) {
    const signed = await verifyCode(email.trim().toLowerCase(), code.trim());
    useSync.setState({ email: signed, status: 'idle', error: undefined });
    if (state) markAllForUpload(state);
    await syncNow();
  },

  async signOut() {
    await signOutRemote().catch(() => undefined);
    state?.reset();
    useSync.setState({ email: null, status: 'signedOut', pending: 0, lastSyncAt: undefined, error: undefined });
  },

  async deleteCloudCopy() {
    await deleteCloudRecords();
    await syncActions.signOut();
  },

  /** After a backup import: queue everything so the cloud gets the imported data. */
  afterLocalReplace() {
    if (!state) return;
    markAllForUpload(state);
    schedule();
  },
};
