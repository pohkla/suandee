import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
const files=['index.html','cloud-config.js','manifest.webmanifest','sw.js','icon-192.png','icon-512.png'];
const env={...process.env,SUPABASE_URL:'',SUPABASE_PUBLISHABLE_KEY:'',VERCEL_ENV:''};
test('assets exist and script syntax is valid',()=>{for(const f of files)assert.ok(existsSync('public/'+f),f);const h=readFileSync('public/index.html','utf8');const dir=mkdtempSync(join(tmpdir(),'suandee-'));for(const [i,m] of [...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].entries()){const f=join(dir,`${i}.js`);writeFileSync(f,m[1]);execFileSync(process.execPath,['--check',f]);}for(const f of ['sw.js','cloud-config.js'])execFileSync(process.execPath,['--check','public/'+f]);const manifest=JSON.parse(readFileSync('public/manifest.webmanifest'));for(const icon of manifest.icons)assert.ok(existsSync('public/'+icon.src));});
test('build local and cloud; production refuses missing config',()=>{execFileSync(process.execPath,['scripts/build.mjs'],{env});for(const f of files)assert.ok(existsSync('dist/'+f));assert.match(readFileSync('dist/cloud-config.js','utf8'),/"url":""/);assert.notEqual(spawnSync(process.execPath,['scripts/build.mjs'],{env:{...env,VERCEL_ENV:'production'}}).status,0);execFileSync(process.execPath,['scripts/build.mjs'],{env:{...env,VERCEL_ENV:'production',SUPABASE_URL:'https://test-ref.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_TEST_ONLY'}});assert.match(readFileSync('dist/cloud-config.js','utf8'),/test-ref/);execFileSync(process.execPath,['scripts/build.mjs'],{env});});

test('V2.2 keeps garden workflow hooks and responsive navigation',()=>{
 const h=readFileSync('public/index.html','utf8');
 for(const id of ['gardenTotal','gardenAreaTotal','gardenFruitTotal','gardenListCount','gardenForm','gardenList']) assert.match(h,new RegExp('id=\"'+id+'\"'));
 for(const page of ['dashboard','gardens','record','finance','calendar','history','customers','settings']) assert.match(h,new RegExp('data-page=\"'+page+'\"'));
 assert.match(h,/\.nav\{position:fixed;inset:0 auto 0 0;width:250px/);
 assert.match(h,/@media\(max-width:899px\)/);
 assert.match(h,/function renderGardens\(\)[\s\S]*gardenAreaTotal/);
 assert.match(readFileSync('public/sw.js','utf8'),/suanjai-v2\.2\.4-private-membership/);
});
