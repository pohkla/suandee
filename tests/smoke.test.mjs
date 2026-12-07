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

test('dashboard period shows Thai months and Buddhist years with Gregorian filter values', async () => {
  const { runInNewContext } = await import('node:vm');
  const html = readFileSync('public/index.html', 'utf8');
  const setup = html.match(/function setupDashboardPeriod\(\)\{[\s\S]*?\n\}/)[0];
  const fields = Object.fromEntries(['dashMonthNumber','dashYear','dashCurrentMonth'].map(id=>[id,{
    options:[], add(option){this.options.push(option);}
  }]));
  let renders=0;
  runInNewContext(setup+'\nsetupDashboardPeriod()', {
    $:id=>fields[id], today:()=>'2026-12-07', pad:n=>String(n).padStart(2,'0'),
    Option:function(label,value){this.label=label;this.value=value;},
    renderDashboard(){renders++;}
  });
  assert.equal(fields.dashMonthNumber.options[11].label,'ธันวาคม');
  assert.equal(fields.dashYear.options.find(option=>option.value==='2026').label,'2569');
  fields.dashMonthNumber.value='01';
  fields.dashCurrentMonth.onclick();
  assert.equal(fields.dashMonthNumber.value,'12');
  assert.equal(fields.dashYear.value,'2026');
  assert.equal(renders,1);
});
