-- SuanJai V2.2: platform-level Super Admin bootstrap.
-- Run after 002_workspace_membership.sql.
-- Bootstraps the already-existing Owner account verified in Production audit.
-- This migration does not create/delete Auth users or modify existing workspace payloads.

begin;

create table if not exists public.suanjai_platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create table if not exists public.suanjai_admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('platform_admin_bootstrap','member_invited','member_role_changed','member_removed','account_suspended','account_reactivated')),
  target_user_id uuid references auth.users(id) on delete set null,
  workspace_owner_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.suanjai_platform_admins enable row level security;
alter table public.suanjai_admin_audit_logs enable row level security;
revoke all on public.suanjai_platform_admins from public, anon, authenticated;
revoke all on public.suanjai_admin_audit_logs from public, anon, authenticated;
grant select on public.suanjai_platform_admins to authenticated;
grant select on public.suanjai_admin_audit_logs to authenticated;

drop policy if exists suanjai_platform_admin_self_read on public.suanjai_platform_admins;
create policy suanjai_platform_admin_self_read
on public.suanjai_platform_admins for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists suanjai_admin_audit_admin_read on public.suanjai_admin_audit_logs;
create policy suanjai_admin_audit_admin_read
on public.suanjai_admin_audit_logs for select to authenticated
using (exists (
  select 1 from public.suanjai_platform_admins a
  where a.user_id = (select auth.uid())
));

-- Bootstrap exactly one pre-existing Owner. Replace the placeholder before running.
do $$
declare
  v_owner_id uuid;
  v_count integer;
begin
  select count(*), (array_agg(m.user_id))[1]
    into v_count, v_owner_id
  from public.suanjai_workspace_memberships m
  join auth.users u on u.id = m.user_id
  where m.role = 'owner'
    and lower(u.email) = lower('phadungsak6126@gmail.com');

  if v_count <> 1 then
    raise exception 'Expected exactly one existing Owner for OWNER_EMAIL; found %', v_count;
  end if;

  if exists (select 1 from public.suanjai_platform_admins) then
    raise exception 'Platform admin already bootstrapped; refusing to replace it';
  end if;

  insert into public.suanjai_platform_admins(user_id, created_by)
  values (v_owner_id, v_owner_id);

  insert into public.suanjai_admin_audit_logs(actor_user_id, action, target_user_id, details)
  values (v_owner_id, 'platform_admin_bootstrap', v_owner_id,
          jsonb_build_object('method','existing_owner_bootstrap','version','2.2'));
end $$;

commit;
