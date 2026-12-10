import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const cloudScript = readFileSync('public/index.html', 'utf8').match(/const Cloud=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/)[0];
const url = 'https://test-ref.supabase.co';
const cache = 'suanjai-v2.2:' + url + ':data:owner';
const local = { gardens: [{ id: 'local' }], records: [] };
const remote = { revision: 2, last_op: 'remote', payload: { gardens: [{ id: 'remote' }], records: [] } };

async function boot(raw, { failBackup = false, fetchLogout } = {}) {
  const storage = new Map([
    [cache, raw],
    ['suanjai-v2.2:' + url + ':session', JSON.stringify({
      user: { id: 'owner' }, access_token: 'mock', refresh_token: 'mock', expires_at: 9999999999
    })]
  ]);
  const elements = new Map();
  let requests = 0;
  let startup;
  const cloud = runInNewContext(cloudScript + '\nCloud', {
    window: { SUANJAI_CONFIG: { url, publishableKey: 'sb_publishable_TEST' }, addEventListener() {} },
    document: { querySelectorAll: () => [], addEventListener() {}, hidden: false },
    location: { hash: '', origin: 'https://app.test', pathname: '/', search: '' },
    history: { replaceState() {} },
    URL, URLSearchParams,
    navigator: { onLine: true, locks: { request: (_, __, callback) => {
      startup = callback({});
      return startup;
    } } },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) {
        if (failBackup && key.endsWith(':conflict-backup')) throw Error('Quota');
        storage.set(key, value);
      },
      removeItem: key => storage.delete(key)
    },
    fetch: async path => {
      requests++;
      if (path.includes('/logout')) return fetchLogout();
      let rows = [];
      if (String(path).includes('/rest/v1/suanjai_workspaces')) rows = [remote];
      if (String(path).includes('/rest/v1/suanjai_workspace_memberships')) rows = [{workspace_owner_id:'owner',role:'owner'}];
      return { ok: true, text: async () => JSON.stringify(rows) };
    },
    AbortController, clearTimeout, setTimeout, setInterval() {},
    gardens: [], records: [], deliveries: [], expenses: [], tasks: [], storageOK: true,
    refreshGardens() {}, renderDashboard() {}, renderTaskAlert() {},
    renderHistory() {}, renderGardens() {}, renderCustomers() {}, renderFinance() {}, renderCalendar() {},
    uid: () => 'new-op', confirm: () => true, notify() {},
    validState: data => Array.isArray(data?.gardens),
    $: id => {
      if (!elements.has(id)) elements.set(id, { hidden: true });
      return elements.get(id);
    }
  });
  cloud.restore();
  await cloud.start();
  await new Promise(resolve => setTimeout(resolve, 10));
  return { cloud, storage, elements, get requests() { return requests; } };
}

test('startup and manual sync preserve unreadable pending cache', async () => {
  const state = await boot('{"dirty":true,');
  const requestsAfterStartup = state.requests;
  await state.elements.get('cloudSync').onclick();
  assert.equal(state.requests, requestsAfterStartup);
  assert.equal(state.storage.get(cache), '{"dirty":true,');
});

test('conflict resolution writes and verifies a complete local/cloud backup before accepting either side', () => {
  const source = readFileSync('public/index.html', 'utf8');
  const resolveBody = source.match(/async function resolve\(useLocal\)\{[\s\S]*?\n/)[0];
  assert.match(resolveBody, /localStorage\.setItem\(backupKey,JSON\.stringify\(backup\)\)/);
  assert.match(resolveBody, /const verified=JSON\.parse\(localStorage\.getItem\(backupKey\)\|\|'null'\)/);
  assert.ok(resolveBody.indexOf('localStorage.setItem(backupKey') < resolveBody.indexOf('acceptRemote(latest)'));
  assert.match(resolveBody, /ข้อมูลเดิมยังไม่ถูกแทนที่/);
});

test('conflict resolution fails closed when backup storage throws', () => {
  const source = readFileSync('public/index.html', 'utf8');
  const resolveBody = source.match(/async function resolve\(useLocal\)\{[\s\S]*?\n/)[0];
  assert.match(resolveBody, /catch\(e\)\{status\('แก้ไขข้อขัดแย้งไม่สำเร็จ/);
  assert.match(resolveBody, /localStorage\.setItem\(backupKey/);
  assert.match(resolveBody, /if\(!verified\|\|!validState/);
});

test('logout blocks mutation while awaiting server and unlocks after failure', async () => {
  let respond;
  const raw = JSON.stringify({ base: 2, op: 'remote', dirty: false, data: local });
  const state = await boot(raw, { fetchLogout: () => new Promise(resolve => { respond = resolve; }) });
  const logout = state.elements.get('cloudLogout').onclick();
  assert.equal(state.cloud.persistData(local), false);
  assert.equal(state.storage.get(cache), raw);
  await new Promise(resolve => setTimeout(resolve, 10));
  respond({ ok: false, status: 503, text: async () => '' });
  await logout;
  assert.equal(state.cloud.persistData(local), true);
  assert.equal(JSON.parse(state.storage.get(cache)).dirty, true);
});
