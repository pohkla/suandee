-- SuanDee V2.0: account-scoped snapshots with optimistic concurrency.
-- Run once in Supabase SQL Editor. No anonymous access.
begin;
create table if not exists public.suandee_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  last_op text not null check (length(last_op) between 1 and 128),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and payload ?& array['version','gardens','records','deliveries','expenses','tasks']
    and payload->>'version' = '6'
    and jsonb_typeof(payload->'gardens') = 'array' and jsonb_array_length(payload->'gardens') > 0
    and jsonb_typeof(payload->'records') = 'array' and jsonb_typeof(payload->'deliveries') = 'array'
    and jsonb_typeof(payload->'expenses') = 'array' and jsonb_typeof(payload->'tasks') = 'array'
    and octet_length(payload::text) <= 3000000
  ),
  updated_at timestamptz not null default now()
);
alter table public.suandee_workspaces enable row level security;
revoke all on public.suandee_workspaces from public, anon, authenticated;
grant select, insert, update on public.suandee_workspaces to authenticated;
drop policy if exists suandee_select on public.suandee_workspaces;
create policy suandee_select on public.suandee_workspaces for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists suandee_insert on public.suandee_workspaces;
create policy suandee_insert on public.suandee_workspaces for insert to authenticated with check ((select auth.uid()) = owner_id and revision = 1);
drop policy if exists suandee_update on public.suandee_workspaces;
create policy suandee_update on public.suandee_workspaces for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create or replace function public.suandee_revision_guard() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if new.owner_id <> old.owner_id or new.revision <> old.revision + 1 then raise exception 'Invalid revision transition'; end if;
 new.updated_at := now(); return new;
end $$;
revoke all on function public.suandee_revision_guard() from public, anon, authenticated;
drop trigger if exists suandee_revision_guard on public.suandee_workspaces;
create trigger suandee_revision_guard before update on public.suandee_workspaces for each row execute function public.suandee_revision_guard();
commit;
