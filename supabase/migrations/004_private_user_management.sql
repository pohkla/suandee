-- Upgrade only, after 002/003. No existing workspace payload changes.
begin;
create table public.suanjai_account_controls (
 user_id uuid primary key references auth.users(id) on delete cascade,
 suspended boolean not null default false
);
alter table public.suanjai_account_controls enable row level security;
revoke all on public.suanjai_account_controls from public,anon,authenticated;
grant select on public.suanjai_account_controls to authenticated;
create policy account_self_read on public.suanjai_account_controls for select to authenticated using(user_id=auth.uid());
create function public.suanjai_account_active() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not exists(select 1 from public.suanjai_account_controls c where c.user_id=auth.uid() and c.suspended)
$$;
revoke all on function public.suanjai_account_active() from public,anon;
grant execute on function public.suanjai_account_active() to authenticated;
create policy active_workspace_only on public.suanjai_workspaces as restrictive for all to authenticated using(public.suanjai_account_active()) with check(public.suanjai_account_active());
create policy active_membership_only on public.suanjai_workspace_memberships as restrictive for all to authenticated using(public.suanjai_account_active()) with check(public.suanjai_account_active());
create policy active_admin_only on public.suanjai_platform_admins as restrictive for select to authenticated using(public.suanjai_account_active());
create policy active_audit_only on public.suanjai_admin_audit_logs as restrictive for select to authenticated using(public.suanjai_account_active());
-- Accounts are provisioned only through the privileged backend.
revoke insert on public.suanjai_workspaces from authenticated;
revoke execute on function public.create_workspace_invite(text,text), public.accept_workspace_invite(uuid), public.remove_workspace_member(uuid), public.set_workspace_member_role(uuid,text) from public,anon,authenticated;
alter table public.suanjai_admin_audit_logs drop constraint suanjai_admin_audit_logs_action_check;
alter table public.suanjai_admin_audit_logs add constraint suanjai_admin_audit_logs_action_check check(action in ('platform_admin_bootstrap','member_invited','member_role_changed','member_removed','account_suspended','account_reactivated','account_created','password_reset','profile_updated'));
-- Only service_role can invoke this transaction, after the Edge Function verifies the caller.
create function public.suanjai_provision_account(p_actor uuid,p_user uuid,p_email text,p_role text,p_workspace uuid) returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.suanjai_platform_admins where user_id=p_actor) or exists(select 1 from public.suanjai_account_controls where user_id=p_actor and suspended) then raise exception 'Not authorized'; end if;
 if p_role='owner' then
  if p_workspace is distinct from p_user then raise exception 'Invalid owner workspace'; end if;
  insert into public.suanjai_workspaces(owner_id,revision,last_op,payload) values(p_user,1,gen_random_uuid()::text,'{"version":6,"gardens":[{"id":"garden-default","name":"สวนหลัก","fruit":"","area":null,"location":""}],"records":[],"deliveries":[],"expenses":[],"tasks":[]}'::jsonb);
 elsif p_role in ('admin','member','viewer') then
  if not exists(select 1 from public.suanjai_workspaces where owner_id=p_workspace) then raise exception 'Workspace not found'; end if;
  insert into public.suanjai_workspace_memberships(workspace_owner_id,user_id,email,role) values(p_workspace,p_user,p_email,p_role);
 else raise exception 'Invalid role'; end if;
 insert into public.suanjai_account_controls(user_id) values(p_user);
 insert into public.suanjai_admin_audit_logs(actor_user_id,action,target_user_id,workspace_owner_id) values(p_actor,'account_created',p_user,p_workspace);
end $$;
revoke all on function public.suanjai_provision_account(uuid,uuid,text,text,uuid) from public,anon,authenticated;
grant execute on function public.suanjai_provision_account(uuid,uuid,text,text,uuid) to service_role;
-- Explicit privileges for server-side operations.
grant select,insert,update on public.suanjai_account_controls to service_role;
grant select on public.suanjai_platform_admins to service_role;
grant select,insert,update on public.suanjai_workspace_memberships,public.suanjai_workspaces,public.suanjai_admin_audit_logs to service_role;
grant usage,select on sequence public.suanjai_admin_audit_logs_id_seq to service_role;
create function public.suanjai_manage_account(p_actor uuid,p_user uuid,p_action text,p_role text) returns void language plpgsql security invoker set search_path='' as $$
declare v_workspace uuid;
begin
 if not exists(select 1 from public.suanjai_platform_admins where user_id=p_actor) or exists(select 1 from public.suanjai_account_controls where user_id=p_actor and suspended) or exists(select 1 from public.suanjai_platform_admins where user_id=p_user) then raise exception 'Not authorized'; end if;
 select workspace_owner_id into v_workspace from public.suanjai_workspace_memberships where user_id=p_user;
 if p_action in ('suspend','activate') then
  insert into public.suanjai_account_controls(user_id,suspended) values(p_user,p_action='suspend') on conflict(user_id) do update set suspended=excluded.suspended;
 elsif p_action='role' and p_role in ('admin','member','viewer') then
  update public.suanjai_workspace_memberships set role=p_role where user_id=p_user and role<>'owner';
  if not found then raise exception 'Role change rejected'; end if;
 else raise exception 'Invalid action'; end if;
 insert into public.suanjai_admin_audit_logs(actor_user_id,target_user_id,workspace_owner_id,action,details) values(p_actor,p_user,v_workspace,case p_action when 'suspend' then 'account_suspended' when 'activate' then 'account_reactivated' else 'member_role_changed' end,jsonb_build_object('role',p_role));
end $$;
revoke all on function public.suanjai_manage_account(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.suanjai_manage_account(uuid,uuid,text,text) to service_role;
notify pgrst,'reload schema';
commit;
