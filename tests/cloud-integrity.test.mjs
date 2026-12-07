import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const cloudScript = readFileSync('public/index.html', 'utf8').match(/const Cloud=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/)[0];
const url = 'https://test-ref.supabase.co';
const cache = 'suandee-v2:' + url + ':data:owner';
const local = { gardens: [{ id: 'local' }], records: [] };
const remote = { revision: 2, last_op: 'remote', payload: { gardens: [{ id: 'remote' }], records: [] } };

async function boot(raw, { failBackup = false, fetchLogout, signedOut = false, fetchSignup } = {}) {
  const storage = new Map([
    [cache, raw],
    ['suandee-v2:' + url + ':session', JSON.stringify({
      user: { id: 'owner' }, access_token: 'mock', refresh_token: 'mock', expires_at: 9999999999
    })]
  ]);
  if (signedOut) storage.delete('suandee-v2:' + url + ':session');
  const elements = new Map();
  let requests = 0;
  let startup;
  const cloud = runInNewContext(cloudScript + '\nCloud', {
    window: { SUANDEE_CONFIG: { url, publishableKey: 'sb_publishable_TEST' }, addEventListener() {} },
    document: { querySelectorAll: () => [], addEventListener() {} },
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
    fetch: async (path, options) => {
      requests++;
      if (path.endsWith('/signup')) return fetchSignup(options);
      if (path.includes('/logout')) return fetchLogout();
      return { ok: true, text: async () => JSON.stringify([remote]) };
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
  await new Promise(resolve => setImmediate(resolve));
  return { cloud, storage, elements, get requests() { return requests; } };
}

test('startup and manual sync preserve unreadable pending cache', async () => {
  const state = await boot('{"dirty":true,');
  await state.elements.get('cloudSync').onclick();
  assert.equal(state.requests, 0);
  assert.equal(state.storage.get(cache), '{"dirty":true,');
});

for (const failBackup of [false, true]) {
  test('cloud conflict resolution with backup failure=' + failBackup, async () => {
    const raw = JSON.stringify({ base: 1, op: 'local', dirty: true, data: local });
    const { storage, elements } = await boot(raw, { failBackup });
    await elements.get('cloudUseRemote').onclick();
    if (failBackup) {
      assert.equal(storage.get(cache), raw);
      assert.equal(elements.get('cloudConflict').hidden, false);
      return;
    }
    const backup = JSON.parse(storage.get(cache + ':conflict-backup'));
    assert.deepEqual(backup.local, local);
    assert.deepEqual(backup.cloud, remote.payload);
    assert.equal(JSON.parse(storage.get(cache)).base, 2);
    assert.equal(elements.get('cloudConflict').hidden, true);
  });
}

test('logout blocks mutation while awaiting server and unlocks after failure', async () => {
  let respond;
  const raw = JSON.stringify({ base: 2, op: 'remote', dirty: false, data: local });
  const state = await boot(raw, { fetchLogout: () => new Promise(resolve => { respond = resolve; }) });
  const logout = state.elements.get('cloudLogout').onclick();
  assert.equal(state.cloud.persistData(local), false);
  assert.equal(state.storage.get(cache), raw);
  await new Promise(resolve => setImmediate(resolve));
  respond({ ok: false, status: 503, text: async () => '' });
  await logout;
  assert.equal(state.cloud.persistData(local), true);
  assert.equal(JSON.parse(state.storage.get(cache)).dirty, true);
});

test('signed-out owner can request signup without saving an unconfirmed session', async () => {
  let submitted;
  const state = await boot(null, { signedOut: true, fetchSignup: async options => {
    submitted = JSON.parse(options.body);
    return { ok: true, text: async () => JSON.stringify({ id: 'new-owner' }) };
  } });
  const { elements, storage } = state;
  const email = { value: ' owner@example.test ' };
  const password = { value: 'test-password' };
  elements.set('cloudSignupEmail', email);
  elements.set('cloudSignupPassword', password);
  assert.equal(elements.get('cloudSignup').hidden, false);
  await elements.get('cloudSignupForm').onsubmit({ preventDefault() {} });
  assert.deepEqual(submitted, { email: 'owner@example.test', password: 'test-password' });
  assert.equal(password.value, '');
  assert.match(elements.get('cloudSignupMessage').textContent, /ยืนยันอีเมล/);
  assert.equal(storage.has('suandee-v2:' + url + ':session'), false);
});

test('owner with a stored session cannot submit signup', async () => {
  const state = await boot('{"dirty":true,');
  await state.elements.get('cloudSignupForm').onsubmit({ preventDefault() {} });
  assert.equal(state.requests, 0);
  assert.equal(state.storage.get(cache), '{"dirty":true,');
});
