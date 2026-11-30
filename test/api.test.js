// Integration tests: authentication, CRUD and ownership. Run with: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { signToken } from '../server/auth.js';

// Test-only values; the real ones come from environment variables.
const config = {
  jwtSecret: 'test-only-secret-that-is-long-enough-123456',
  githubClientId: 'test-id',
  githubClientSecret: 'test-secret',
  appUrl: 'http://localhost',
};
const alice = `token=${signToken({ id: 1, username: 'alice' }, config.jwtSecret)}`;
const bob = `token=${signToken({ id: 2, username: 'bob' }, config.jwtSecret)}`;
const sample = { project_name: 'Demo', prompt_title: 'Title', prompt_text: 'Text' };

let server, base, db;

before(async () => {
  db = openDatabase(':memory:');
  server = createApp(config, db).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  db.close();
});

function call(method, path, { cookie, body, raw } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (body || raw) headers['Content-Type'] = 'application/json';
  return fetch(base + path, {
    method,
    headers,
    body: raw ?? (body && JSON.stringify(body)),
    redirect: 'manual',
  });
}

test('health check is public', async () => {
  const res = await call('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('every capsule route rejects missing, fake, forged and expired tokens', async () => {
  const forged = jwt.sign({}, 'a-different-secret-a-different-secret', {
    subject: '1', issuer: 'ai-capsule',
  });
  const expired = jwt.sign({ exp: 1 }, config.jwtSecret, {
    subject: '1', issuer: 'ai-capsule',
  });
  const cookies = [undefined, 'token=fake-token-123', `token=${forged}`, `token=${expired}`];
  const routes = [
    ['GET', '/api/capsules'],
    ['POST', '/api/capsules'],
    ['PUT', '/api/capsules/1'],
    ['DELETE', '/api/capsules/1'],
  ];
  for (const cookie of cookies) {
    for (const [method, path] of routes) {
      const res = await call(method, path, { cookie });
      assert.equal(res.status, 401, `${method} ${path} with ${cookie}`);
    }
  }
});

test('full CRUD cycle with ownership enforced', async () => {
  const created = await call('POST', '/api/capsules', {
    cookie: alice,
    body: { ...sample, user_id: '2', reviewed: true },
  });
  assert.equal(created.status, 201);
  const record = await created.json();
  assert.equal(record.user_id, '1', 'user_id from the browser must be ignored');
  assert.equal(record.reviewed, 1);
  const path = `/api/capsules/${record.id}`;

  const aliceList = await (await call('GET', '/api/capsules', { cookie: alice })).json();
  assert.equal(aliceList.length, 1);
  const bobList = await (await call('GET', '/api/capsules', { cookie: bob })).json();
  assert.equal(bobList.length, 0);

  const bobUpdate = await call('PUT', path, { cookie: bob, body: sample });
  assert.equal(bobUpdate.status, 404);
  const bobDelete = await call('DELETE', path, { cookie: bob });
  assert.equal(bobDelete.status, 404);

  const updated = await call('PUT', path, {
    cookie: alice,
    body: { ...sample, prompt_title: 'New title' },
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).prompt_title, 'New title');

  assert.equal((await call('DELETE', path, { cookie: alice })).status, 204);
  assert.deepEqual(await (await call('GET', '/api/capsules', { cookie: alice })).json(), []);
});

test('invalid input is rejected', async () => {
  const bad = [
    {},
    { ...sample, prompt_title: '   ' },
    { ...sample, screenshot_url: 'javascript:alert(1)' },
    { ...sample, reviewed: 'yes' },
  ];
  for (const body of bad) {
    const res = await call('POST', '/api/capsules', { cookie: alice, body });
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  const broken = await call('POST', '/api/capsules', { cookie: alice, raw: '{oops' });
  assert.equal(broken.status, 400);
});

test('dashboard redirects visitors who are not signed in', async () => {
  const res = await call('GET', '/dashboard');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('login redirects to GitHub with state in a Secure HttpOnly cookie', async () => {
  const res = await call('GET', '/auth/github');
  assert.match(res.headers.get('location'), /^https:\/\/github\.com\/login\/oauth\/authorize\?/);
  const cookie = res.headers.get('set-cookie');
  assert.match(cookie, /oauth_state=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
});

test('OAuth callback with a wrong state issues no token', async () => {
  const res = await call('GET', '/auth/github/callback?code=x&state=wrong');
  assert.equal(res.headers.get('location'), '/login?error=state');
  assert.doesNotMatch(res.headers.get('set-cookie') || '', /(^|, )token=/);
});
