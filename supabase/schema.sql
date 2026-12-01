-- ─────────────────────────────────────────────────────────────────────────────
-- Modulo Gym – Supabase schema for cloud sync
--
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- It is idempotent: running it again is safe.
--
-- Design: one generic table. Each row is one record from the app (an exercise,
-- routine, workout, bodyweight entry, or the settings object) stored as JSON.
-- The app's own schema migrations keep working because the JSON carries its
-- schema_version. Conflicts resolve per record by last write wins (updated_at).
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.records (
  user_id        uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind           text        not null check (kind in ('exercise', 'routine', 'workout', 'bodyweight', 'settings')),
  id             text        not null,
  data           jsonb,
  deleted        boolean     not null default false,
  updated_at     bigint      not null,              -- client time (ms) of the change; last write wins
  schema_version integer     not null,
  synced_at      timestamptz not null default now(), -- server time; used as the pull cursor
  primary key (user_id, kind, id)
);

create index if not exists records_user_synced_at on public.records (user_id, synced_at);

-- Row level security: every user can only see and change their own rows.
alter table public.records enable row level security;

drop policy if exists "records: select own" on public.records;
create policy "records: select own" on public.records
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "records: insert own" on public.records;
create policy "records: insert own" on public.records
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "records: update own" on public.records;
create policy "records: update own" on public.records
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "records: delete own" on public.records;
create policy "records: delete own" on public.records
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Server-side timestamp for incremental pulls (never trust device clocks for the cursor).
create or replace function public.records_touch_synced_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.synced_at := now();
  return new;
end;
$$;

drop trigger if exists records_touch_synced_at on public.records;
create trigger records_touch_synced_at
  before insert or update on public.records
  for each row execute function public.records_touch_synced_at();

-- Batch upsert with last-write-wins: an older change never overwrites a newer one.
-- SECURITY INVOKER, so row level security above still applies.
create or replace function public.push_records(items jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.records (user_id, kind, id, data, deleted, updated_at, schema_version)
  select auth.uid(), r.kind, r.id, r.data, coalesce(r.deleted, false), r.updated_at, r.schema_version
  from jsonb_to_recordset(items) as r(kind text, id text, data jsonb, deleted boolean, updated_at bigint, schema_version integer)
  on conflict (user_id, kind, id) do update
    set data           = excluded.data,
        deleted        = excluded.deleted,
        updated_at     = excluded.updated_at,
        schema_version = excluded.schema_version
    where public.records.updated_at <= excluded.updated_at;
$$;

revoke all on function public.push_records(jsonb) from public, anon;
grant execute on function public.push_records(jsonb) to authenticated;
