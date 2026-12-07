import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/admin-users.js';

test('only the verified admin can create a confirmed owner without an invitation', async t => {
  const values = {
    SUPABASE_URL: 'https://test-ref.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_TEST',
    SUPABASE_SECRET_KEY: 'sb_secret_TEST',
    SUANDEE_ADMIN_USER_ID: 'admin-id'
  };
  for (const [key, value] of Object.entries(values)) {
    const prior = process.env[key];
    process.env[key] = value;
    t.after(() => { if (prior === undefined) delete process.env[key]; else process.env[key] = prior; });
  }

  let verifiedId = 'other-owner';
  let create;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/auth/v1/user')) {
      assert.equal(options.headers.apikey, values.SUPABASE_PUBLISHABLE_KEY);
      return Response.json({ id: verifiedId });
    }
    assert.ok(url.endsWith('/auth/v1/admin/users'));
    assert.equal(options.headers.apikey, values.SUPABASE_SECRET_KEY);
    create = JSON.parse(options.body);
    return Response.json({ id: 'new-owner' }, { status: 201 });
  });
  const req = { method: 'POST', headers: {}, body: {
    email: 'owner@example.test', password: 'test-password'
  } };
  const response = { setHeader(name, value) { assert.equal(value, 'no-store'); },
    status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
  await handler(req, response);
  assert.equal(response.code, 401);
  req.headers.authorization = 'Bearer mock-user';
  await handler(req, response);
  assert.equal(response.code, 403);
  assert.equal(create, undefined);
  verifiedId = 'admin-id';
  await handler(req, response);
  assert.equal(response.code, 201);
  assert.deepEqual(create, { ...req.body, email_confirm: true });
  assert.deepEqual(response.body, { created: true });
});
