import type { SupabaseClient } from '@supabase/supabase-js';
import type { Remote, RemoteRecord } from './types';

const URL_ = import.meta.env.VITE_SUPABASE_URL?.trim();
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY)?.trim();

/** Where supabase-js keeps the session. Under "modulo." so "Delete all data" also signs out. */
export const AUTH_STORAGE_KEY = 'modulo.auth';

export const isSyncConfigured = () => Boolean(URL_ && KEY);

/** True if a session was saved earlier (lets us skip loading supabase-js when signed out). */
export function hasStoredSession(): boolean {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

let clientPromise: Promise<SupabaseClient> | null = null;

/** supabase-js is only downloaded when sync is actually used. */
export function getClient(): Promise<SupabaseClient> {
  if (!URL_ || !KEY) return Promise.reject(new Error('Cloud sync is not configured.'));
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL_, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: AUTH_STORAGE_KEY },
    }),
  );
  return clientPromise;
}

const PAGE = 1000;
const COLUMNS = 'kind,id,data,deleted,updated_at,schema_version,synced_at';

export const supabaseRemote: Remote = {
  async pull(cursor) {
    const client = await getClient();
    const out: RemoteRecord[] = [];
    for (let from = 0; ; from += PAGE) {
      let q = client.from('records').select(COLUMNS).order('synced_at', { ascending: true }).range(from, from + PAGE - 1);
      if (cursor) q = q.gt('synced_at', cursor);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as RemoteRecord[];
      out.push(...rows.map((r) => ({ ...r, updated_at: Number(r.updated_at) })));
      if (rows.length < PAGE) break;
    }
    return out;
  },
  async push(records) {
    if (!records.length) return;
    const client = await getClient();
    const { error } = await client.rpc('push_records', { items: records });
    if (error) throw new Error(error.message);
  },
};

export async function currentEmail(): Promise<string | null> {
  const client = await getClient();
  const { data } = await client.auth.getSession();
  return data.session?.user.email ?? null;
}

export async function sendCode(email: string) {
  const client = await getClient();
  const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw new Error(error.message);
}

export async function verifyCode(email: string, token: string): Promise<string> {
  const client = await getClient();
  const { data, error } = await client.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw new Error(error.message);
  return data.user?.email ?? email;
}

export async function signOutRemote() {
  const client = await getClient();
  await client.auth.signOut({ scope: 'local' });
}

/** Deletes every row this user has in the cloud (local data is untouched). */
export async function deleteCloudRecords() {
  const client = await getClient();
  const { data } = await client.auth.getUser();
  const uid = data.user?.id;
  if (!uid) throw new Error('Not signed in.');
  const { error } = await client.from('records').delete().eq('user_id', uid);
  if (error) throw new Error(error.message);
}
