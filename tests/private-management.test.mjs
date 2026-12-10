import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('public/index.html','utf8');
const edge=readFileSync('supabase/functions/admin-create-user/index.ts','utf8');
const sql=readFileSync('supabase/migrations/004_private_user_management.sql','utf8');
test('account creation UI uses password and direct creation, not invitation',()=>{for(const id of ['platformCreateForm','adminPassword','adminConfirm','adminHead','logoutHead','accountPasswordForm'])assert.ok(html.includes(`id="${id}"`));assert.match(html,/\/functions\/v1\/admin-create-user/);assert.doesNotMatch(html,/id="inviteForm"|\/auth\/v1\/signup/);});
test('privileged create path validates identity and platform role before auth mutation (source guard)',()=>{assert.ok(edge.indexOf('auth.getUser(token)')<edge.indexOf('Super Admin required'));assert.ok(edge.indexOf('Super Admin required')<edge.indexOf('auth.admin.createUser'));assert.match(edge,/email_confirm:true/);assert.doesNotMatch(edge,/inviteUserByEmail/);assert.match(edge,/suanjai_provision_account/);});
test('migration restricts workspace access and privileged provisioning (source guard)',()=>{assert.match(sql,/as restrictive for all to authenticated/i);assert.match(sql,/revoke insert on public.suanjai_workspaces from authenticated/);assert.match(sql,/revoke all on function public.suanjai_provision_account\(uuid,uuid,text,text,uuid\) from public,anon,authenticated/);assert.match(sql,/grant execute on function public.suanjai_provision_account\(uuid,uuid,text,text,uuid\) to service_role/);});

test('owner workspace preview hides existing selection and restores it for other roles',()=>{
 const source=html.match(/function roleWorkspace\(\)\{[^\n]+\}/)[0];
 const nodes=Object.fromEntries(['adminRole','adminWorkspace','adminWorkspaceNew','adminWorkspaceLabel','adminWorkspaceHint'].map(id=>[id,{}]));
 const update=new Function('$',source+';return roleWorkspace;')(id=>nodes[id]);
 for(const role of ['owner','member','admin','viewer','owner']){
  nodes.adminRole.value=role;update();const own=role==='owner';
  assert.equal(nodes.adminWorkspace.hidden,own);assert.equal(nodes.adminWorkspace.disabled,own);assert.equal(nodes.adminWorkspace.required,!own);assert.equal(nodes.adminWorkspaceNew.hidden,!own);
 }
 assert.match(html,/workspace_owner_id:\$\('adminRole'\)\.value==='owner'\?null:/);
 assert.match(html,/platformCreateForm'\)\.reset\(\);roleWorkspace\(\)/);
});
