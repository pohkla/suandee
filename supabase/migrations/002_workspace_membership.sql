-- SuanJai V2.1: multi-user Workspace membership and invite links.
-- Run AFTER 001_initial_schema.sql in Supabase SQL Editor.
-- No service_role key is used by the browser. Invitations are created/accepted through SECURITY DEFINER RPCs.
begin;

create table if not exists public.suanjai_workspace_memberships (
  workspace_owner_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner','admin','member','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_owner_id,user_id)
);
create index if not exists suanjai_memberships_user_idx
  on public.suanjai_workspace_memberships(user_id,created_at);
-- Current app release supports one Workspace per account; enforce this until a workspace switcher ships.
create unique index if not exists suanjai_memberships_one_workspace_per_user
  on public.suanjai_workspace_memberships(user_id);

create table if not exists public.suanjai_workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_owner_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin','member','viewer')),
  invited_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index if not exists suanjai_invites_workspace_idx
  on public.suanjai_workspace_invites(workspace_owner_id,created_at desc);

alter table public.suanjai_workspace_memberships enable row level security;
alter table public.suanjai_workspace_invites enable row level security;
revoke all on public.suanjai_workspace_memberships from public,anon,authenticated;
revoke all on public.suanjai_workspace_invites from public,anon,authenticated;
grant select on public.suanjai_workspace_memberships to authenticated;

-- Backfill the current one-owner-per-workspace data without changing its payload or revision.
insert into public.suanjai_workspace_memberships(workspace_owner_id,user_id,email,role)
select w.owner_id,w.owner_id,coalesce(u.email,''),'owner'
from public.suanjai_workspaces w
join auth.users u on u.id=w.owner_id
on conflict (workspace_owner_id,user_id) do nothing;

create or replace function public.suanjai_workspace_role(p_workspace_owner_id uuid)
returns text
language sql stable security definer
set search_path = ''
as $$
  select m.role from public.suanjai_workspace_memberships m
  where m.workspace_owner_id=p_workspace_owner_id and m.user_id=(select auth.uid())
  limit 1
$$;
revoke all on function public.suanjai_workspace_role(uuid) from public,anon;
grant execute on function public.suanjai_workspace_role(uuid) to authenticated;

-- Read membership rows belonging to the caller, or all rows in workspaces they own/administer.
drop policy if exists suanjai_membership_read on public.suanjai_workspace_memberships;
create policy suanjai_membership_read on public.suanjai_workspace_memberships
for select to authenticated using (
  user_id=(select auth.uid())
  or workspace_owner_id=(select auth.uid())
  or public.suanjai_workspace_role(workspace_owner_id) in ('owner','admin')
);

-- A newly created legacy workspace automatically gets its owner membership.
create or replace function public.suanjai_add_workspace_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
  select u.email into v_email from auth.users u where u.id=new.owner_id;
  insert into public.suanjai_workspace_memberships(workspace_owner_id,user_id,email,role)
  values(new.owner_id,new.owner_id,coalesce(v_email,''),'owner')
  on conflict (workspace_owner_id,user_id) do nothing;
  return new;
end $$;
revoke all on function public.suanjai_add_workspace_owner() from public,anon,authenticated;
drop trigger if exists suanjai_workspace_owner_membership on public.suanjai_workspaces;
create trigger suanjai_workspace_owner_membership after insert on public.suanjai_workspaces
for each row execute function public.suanjai_add_workspace_owner();

-- Extend existing workspace access: all members can read; Owner/Admin/Member can write; Viewer is read-only.
drop policy if exists suanjai_member_select on public.suanjai_workspaces;
create policy suanjai_member_select on public.suanjai_workspaces
for select to authenticated using (
  owner_id=(select auth.uid()) or exists (
    select 1 from public.suanjai_workspace_memberships m
    where m.workspace_owner_id=owner_id and m.user_id=(select auth.uid())
  )
);
drop policy if exists suanjai_member_update on public.suanjai_workspaces;
create policy suanjai_member_update on public.suanjai_workspaces
for update to authenticated using (
  owner_id=(select auth.uid()) or public.suanjai_workspace_role(owner_id) in ('owner','admin','member')
) with check (
  owner_id=(select auth.uid()) or public.suanjai_workspace_role(owner_id) in ('owner','admin','member')
);

create or replace function public.create_workspace_invite(p_email text,p_role text default 'member')
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_role text; v_email text; v_token uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  v_email:=lower(trim(coalesce(p_email,'')));
  if v_email='' or length(v_email)>254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Invalid email'; end if;
  if p_role not in ('admin','member','viewer') then raise exception 'Invalid role'; end if;
  select m.workspace_owner_id,m.role into v_workspace,v_role
  from public.suanjai_workspace_memberships m where m.user_id=auth.uid() order by m.created_at limit 1;
  if v_workspace is null or v_role not in ('owner','admin') then raise exception 'Not allowed to invite members'; end if;
  if v_role='admin' and p_role='admin' then raise exception 'Only the owner can invite an admin'; end if;
  if exists(select 1 from public.suanjai_workspace_memberships m where m.workspace_owner_id=v_workspace and lower(m.email)=v_email) then raise exception 'This email is already a member'; end if;
  update public.suanjai_workspace_invites set revoked_at=now()
  where workspace_owner_id=v_workspace and lower(email)=v_email and accepted_at is null and revoked_at is null;
  insert into public.suanjai_workspace_invites(workspace_owner_id,email,role,invited_by)
  values(v_workspace,v_email,p_role,auth.uid()) returning id into v_token;
  return v_token;
end $$;
revoke all on function public.create_workspace_invite(text,text) from public,anon;
grant execute on function public.create_workspace_invite(text,text) to authenticated;

create or replace function public.accept_workspace_invite(p_token uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_inv public.suanjai_workspace_invites%rowtype; v_email text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  v_email:=lower(coalesce(auth.jwt()->>'email',''));
  select * into v_inv from public.suanjai_workspace_invites i
  where i.id=p_token and i.accepted_at is null and i.revoked_at is null and i.expires_at>now()
  for update;
  if not found then raise exception 'Invite is invalid, expired, or already used'; end if;
  if v_email='' or v_email<>lower(v_inv.email) then raise exception 'Please sign in with the invited email address'; end if;
  insert into public.suanjai_workspace_memberships(workspace_owner_id,user_id,email,role)
  values(v_inv.workspace_owner_id,auth.uid(),v_email,v_inv.role)
  on conflict (workspace_owner_id,user_id) do nothing;
  update public.suanjai_workspace_invites set accepted_at=now() where id=p_token;
  return v_inv.workspace_owner_id;
end $$;
revoke all on function public.accept_workspace_invite(uuid) from public,anon;
grant execute on function public.accept_workspace_invite(uuid) to authenticated;

create or replace function public.remove_workspace_member(p_user_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_role text; v_target text;
begin
  select m.workspace_owner_id,m.role into v_workspace,v_role from public.suanjai_workspace_memberships m
  where m.user_id=auth.uid() order by m.created_at limit 1;
  select m.role into v_target from public.suanjai_workspace_memberships m
  where m.workspace_owner_id=v_workspace and m.user_id=p_user_id;
  if v_workspace is null or v_target is null or p_user_id=v_workspace then raise exception 'Invalid member'; end if;
  if v_role<>'owner' and not (v_role='admin' and v_target in ('member','viewer')) then raise exception 'Not allowed'; end if;
  delete from public.suanjai_workspace_memberships where workspace_owner_id=v_workspace and user_id=p_user_id;
  return true;
end $$;
revoke all on function public.remove_workspace_member(uuid) from public,anon;
grant execute on function public.remove_workspace_member(uuid) to authenticated;


-- Role changes are restricted: Admin cannot promote another user to Admin or change the Owner.
create or replace function public.set_workspace_member_role(p_user_id uuid,p_role text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_role text; v_target text;
begin
  if p_role not in ('admin','member','viewer') then raise exception 'Invalid role'; end if;
  select m.workspace_owner_id,m.role into v_workspace,v_role from public.suanjai_workspace_memberships m
  where m.user_id=auth.uid() order by m.created_at limit 1;
  select m.role into v_target from public.suanjai_workspace_memberships m
  where m.workspace_owner_id=v_workspace and m.user_id=p_user_id;
  if v_workspace is null or v_target is null or p_user_id=v_workspace then raise exception 'Invalid member'; end if;
  if v_role<>'owner' and not (v_role='admin' and v_target in ('member','viewer') and p_role in ('member','viewer')) then raise exception 'Not allowed'; end if;
  update public.suanjai_workspace_memberships set role=p_role
  where workspace_owner_id=v_workspace and user_id=p_user_id;
  return true;
end $$;
revoke all on function public.set_workspace_member_role(uuid,text) from public,anon;
grant execute on function public.set_workspace_member_role(uuid,text) to authenticated;

commit;
