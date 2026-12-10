import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
Deno.serve(async (req) => {
 const origin=req.headers.get('origin')||'';
 const allowed=(Deno.env.get('APP_ORIGINS')||'https://suanjai.vercel.app').split(',').map(x=>x.trim());
 const headers={'Access-Control-Allow-Origin':allowed.includes(origin)?origin:allowed[0],'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json'};
 const json=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!allowed.includes(origin))return json(403,{error:'Origin not allowed'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return json(405,{error:'Method not allowed'});
 try {
 const url=Deno.env.get('SUPABASE_URL')!, key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return json(401,{error:'Authentication required'});
 const {data:auth,error:authError}=await db.auth.getUser(token);
 if(authError||!auth.user)return json(401,{error:'Invalid session'});
 const actor=auth.user.id;
 const check=await db.from('suanjai_platform_admins').select('user_id').eq('user_id',actor).maybeSingle();
 const control=await db.from('suanjai_account_controls').select('suspended').eq('user_id',actor).maybeSingle();
 if(check.error||control.error||!check.data||control.data?.suspended)return json(403,{error:'Super Admin required'});
 const b=await req.json();
 const action=b.action||'create';
 if(action==='list'){
 const page=Number(b.page||1); if(!Number.isInteger(page)||page<1)return json(400,{error:'Invalid page'});
 const [users, memberships, controls, admins, workspaces, logs]=await Promise.all([db.auth.admin.listUsers({page,perPage:100}),db.from('suanjai_workspace_memberships').select('user_id,workspace_owner_id,role,email'),db.from('suanjai_account_controls').select('user_id,suspended'),db.from('suanjai_platform_admins').select('user_id'),db.from('suanjai_workspaces').select('owner_id'),db.from('suanjai_admin_audit_logs').select('action,target_user_id,created_at').order('created_at',{ascending:false}).limit(20)]);
 if([users,memberships,controls,admins,workspaces,logs].some(x=>x.error))return json(500,{error:'Unable to load directory'});
 return json(200,{users:users.data.users.map(u=>({id:u.id,email:u.email,name:u.user_metadata?.full_name||'',last_sign_in_at:u.last_sign_in_at,member:memberships.data?.find(m=>m.user_id===u.id)||null,suspended:controls.data?.find(c=>c.user_id===u.id)?.suspended||false,protected:admins.data?.some(a=>a.user_id===u.id)||false})),workspaces:workspaces.data?.map(w=>({id:w.owner_id,email:memberships.data?.find(m=>m.user_id===w.owner_id)?.email||w.owner_id})),logs:logs.data,more:users.data.users.length===100});
 }
 const password=typeof b.password==='string'?b.password:'';
 if(action==='create'){
 const email=String(b.email||'').trim().toLowerCase(),name=String(b.full_name||'').trim(),role=String(b.role||'');
 if(!name||name.length>120||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||password.length<12||new TextEncoder().encode(password).length>72||!['owner','admin','member','viewer'].includes(role))return json(400,{error:'Invalid name, email, password or role'});
 if(role!=='owner') {const w=await db.from('suanjai_workspaces').select('owner_id').eq('owner_id',String(b.workspace_owner_id||'')).maybeSingle();if(w.error||!w.data)return json(400,{error:'Workspace not found'});}
 const created=await db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:name}});
 if(created.error||!created.data.user)return json(409,{error:'Cannot create account; verify email and password policy (email may already exist)'});
 const id=created.data.user.id;
 const provision=await db.rpc('suanjai_provision_account',{p_actor:actor,p_user:id,p_email:email,p_role:role,p_workspace:role==='owner'?id:b.workspace_owner_id});
 if(provision.error){const cleanup=await db.auth.admin.deleteUser(id);return json(500,{error:cleanup.error?'Provision failed; cleanup failed. Contact system administrator.':'Provision failed; account rolled back'});}
 return json(200,{ok:true,user_id:id});
 }
 const id=String(b.user_id||''); if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||id===actor)return json(400,{error:'Invalid or protected account'});
 const targetAdmin=await db.from('suanjai_platform_admins').select('user_id').eq('user_id',id).maybeSingle();
 if(targetAdmin.error||targetAdmin.data)return json(403,{error:'Protected account'});
 const target=await db.auth.admin.getUserById(id);if(target.error||!target.data.user)return json(404,{error:'Account not found'});
 if(['suspend','activate','role'].includes(action)){
 const result=await db.rpc('suanjai_manage_account',{p_actor:actor,p_user:id,p_action:action,p_role:action==='role'?String(b.role):null});
 return result.error?json(400,{error:'Account update rejected'}):json(200,{ok:true});
 }
 if(action==='reset'||action==='edit'){
 const name=String(b.full_name||'').trim();
 if(action==='reset'&&(password.length<12||new TextEncoder().encode(password).length>72)||action==='edit'&&(!name||name.length>120))return json(400,{error:'Invalid input'});
 const audit=await db.from('suanjai_admin_audit_logs').insert({actor_user_id:actor,target_user_id:id,action:action==='reset'?'password_reset':'profile_updated',details:{phase:'requested'}});
 if(audit.error)return json(500,{error:'Audit unavailable'});
 const updated=await db.auth.admin.updateUserById(id,action==='reset'?{password}:{user_metadata:{full_name:name}});
 if(updated.error)return json(400,{error:'Account update failed'});
 const done=await db.from('suanjai_admin_audit_logs').insert({actor_user_id:actor,target_user_id:id,action:action==='reset'?'password_reset':'profile_updated',details:{phase:'completed'}});
 return done.error?json(500,{error:'Account updated but completion audit failed; do not retry blindly'}):json(200,{ok:true});
 }
 return json(400,{error:'Unknown action'});
 }catch{return json(500,{error:'Request failed'});}
});
