#!/usr/bin/env node
/**
 * End-to-end API, database and Pub/Sub smoke test for Lab 4.
 * Start the server (and Redis/Memurai or `npm run broker`) first, then: npm test
 */
'use strict';
require('dotenv').config();
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const redis = require('redis');

const BASE = process.env.TEST_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
const stamp = Date.now();
const adminEmail = `smoke.admin.${stamp}@lab.com`;
const userEmail = `smoke.user.${stamp}@lab.com`;
const adminPassword = 'SmokeAdmin123';
const userPassword = 'User1234';
const newPassword = 'NewPass456';
let passed = 0;
const events = { login: [], broadcast: [] };

async function req(method, path, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  return { status: response.status, data, text };
}
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`PASS ${String(passed).padStart(2, '0')}  ${name}`);
}
async function waitFor(predicate, label, timeout = 2500) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  throw new Error(`Timed out waiting for ${label}`);
}

(async () => {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'role_login_db'
  });
  const sub = redis.createClient({ url: process.env.REDIS_URL || 'redis://127.0.0.1:6379', RESP: 2 });
  sub.on('error', () => {});
  await sub.connect();
  await sub.subscribe('user_login_events', (message) => events.login.push(JSON.parse(message)));
  await sub.subscribe('admin_broadcast', (message) => events.broadcast.push(JSON.parse(message)));

  let adminToken, staffToken, userToken, adminId, userId, announcementId;
  try {
    await test('health reports MySQL and Redis connected', async () => {
      const r = await req('GET', '/api/health');
      assert.equal(r.status, 200); assert.equal(r.data.mysql, 'connected'); assert.equal(r.data.redis, 'connected');
    });

    await test('public registration creates a least-privilege user even if role=admin is injected', async () => {
      const r = await req('POST', '/api/register', { body: { name: 'Smoke Admin', email: adminEmail, password: adminPassword, role: 'admin' } });
      assert.equal(r.status, 201); assert.equal(r.data.user.role, 'user'); adminId = r.data.user.id;
      const r2 = await req('POST', '/api/register', { body: { name: 'Smoke User', email: userEmail, password: userPassword } });
      assert.equal(r2.status, 201); assert.equal(r2.data.user.role, 'user'); userId = r2.data.user.id;
    });

    await test('MySQL stores a bcrypt hash, not the plain password', async () => {
      const [rows] = await db.execute('SELECT password, role FROM users WHERE email = ?', [adminEmail]);
      assert.match(rows[0].password, /^\$2[aby]\$/); assert.notEqual(rows[0].password, adminPassword);
      assert.equal(await bcrypt.compare(adminPassword, rows[0].password), true); assert.equal(rows[0].role, 'user');
    });

    await test('promoting the first admin directly in MySQL enables admin login', async () => {
      await db.execute("UPDATE users SET role='admin' WHERE email=?", [adminEmail]);
      const r = await req('POST', '/api/login', { body: { email: adminEmail, password: adminPassword } });
      assert.equal(r.status, 200); assert.equal(r.data.user.role, 'admin'); assert.equal(r.data.redirectTo, '/admin.html');
      adminToken = r.data.token; assert.ok(adminToken.split('.').length === 3);
      await waitFor(() => events.login.length >= 1, 'admin login event');
      assert.equal(events.login[0].name, 'Smoke Admin');
    });

    await test('login event is delivered through Redis Pub/Sub', async () => {
      const r = await req('POST', '/api/login', { body: { email: userEmail, password: userPassword } });
      assert.equal(r.status, 200); assert.equal(r.data.redirectTo, '/user.html');
      await waitFor(() => events.login.some((e) => e.name === 'Smoke User'), 'user login event');
      assert.ok(events.login.every((e) => e.role));
    });

    await test('wrong password is rejected with 401', async () => {
      const r = await req('POST', '/api/login', { body: { email: userEmail, password: 'wrong-password' } });
      assert.equal(r.status, 401);
    });

    await test('GET /api/users without a token returns 401', async () => {
      const r = await req('GET', '/api/users'); assert.equal(r.status, 401);
    });

    await test('regular user token cannot access admin user management (403)', async () => {
      const login = await req('POST', '/api/login', { body: { email: userEmail, password: userPassword } });
      userToken = login.data.token;
      const r = await req('GET', '/api/users', { token: userToken }); assert.equal(r.status, 403);
    });

    await test('admin token lists users and never exposes password hashes', async () => {
      const r = await req('GET', '/api/users', { token: adminToken });
      assert.equal(r.status, 200); assert.ok(r.data.length >= 2);
      r.data.forEach((u) => { assert.equal('password' in u, false); assert.equal(typeof u.name, 'string'); });
    });

    await test('admin can update a user name, email and role', async () => {
      const r = await req('PUT', `/api/users/${userId}`, { token: adminToken, body: { name: 'Smoke Staff', email: userEmail, role: 'staff' } });
      assert.equal(r.status, 200); assert.equal(r.data.user.role, 'staff');
      const [rows] = await db.execute('SELECT name, role FROM users WHERE id=?', [userId]);
      assert.equal(rows[0].name, 'Smoke Staff'); assert.equal(rows[0].role, 'staff');
    });

    await test('a promoted staff account signs in and is redirected to staff.html', async () => {
      const r = await req('POST', '/api/login', { body: { email: userEmail, password: userPassword } });
      assert.equal(r.status, 200); assert.equal(r.data.user.role, 'staff'); assert.equal(r.data.redirectTo, '/staff.html');
      staffToken = r.data.token;
    });

    await test('Extra Credit C: isStaff allows staff only; admin and user tokens get 403', async () => {
      const staff = await req('GET', '/api/staff/data', { token: staffToken });
      assert.equal(staff.status, 200); assert.match(staff.data.message, /only for staff/i);
      const admin = await req('GET', '/api/staff/data', { token: adminToken }); assert.equal(admin.status, 403);
      // The token captured before promotion still carries role=user and must be denied.
      const user = await req('GET', '/api/staff/data', { token: userToken }); assert.equal(user.status, 403);
    });

    await test('profile password change rejects an incorrect current password (401)', async () => {
      const r = await req('PUT', '/api/profile', { token: staffToken, body: { name: 'Smoke Staff', email: userEmail, currentPassword: 'wrong', newPassword } });
      assert.equal(r.status, 401);
    });

    await test('profile update with the correct current password succeeds and hashes the new password', async () => {
      const r = await req('PUT', '/api/profile', { token: staffToken, body: { name: 'Smoke Staff Updated', email: userEmail, currentPassword: userPassword, newPassword } });
      assert.equal(r.status, 200); assert.equal(r.data.user.name, 'Smoke Staff Updated'); assert.ok(r.data.token);
      const [rows] = await db.execute('SELECT name, password FROM users WHERE id=?', [userId]);
      assert.equal(rows[0].name, 'Smoke Staff Updated'); assert.equal(await bcrypt.compare(newPassword, rows[0].password), true);
      staffToken = r.data.token;
    });

    await test('old password no longer works; new password works', async () => {
      const old = await req('POST', '/api/login', { body: { email: userEmail, password: userPassword } }); assert.equal(old.status, 401);
      const fresh = await req('POST', '/api/login', { body: { email: userEmail, password: newPassword } }); assert.equal(fresh.status, 200);
      staffToken = fresh.data.token;
    });

    await test('admin cannot delete their own account (403)', async () => {
      const r = await req('DELETE', `/api/users/${adminId}`, { token: adminToken });
      assert.equal(r.status, 403); assert.match(r.data.error, /cannot delete your own admin account/i);
    });

    await test('staff/user cannot broadcast (403); admin broadcast is stored and delivered through Redis', async () => {
      const denied = await req('POST', '/api/broadcast', { token: staffToken, body: { message: 'Unauthorized' } }); assert.equal(denied.status, 403);
      const invalid = await req('POST', '/api/broadcast', { token: adminToken, body: { message: '   ' } }); assert.equal(invalid.status, 400);
      const message = `Smoke test broadcast ${stamp}`;
      const r = await req('POST', '/api/broadcast', { token: adminToken, body: { message } });
      assert.equal(r.status, 201); announcementId = r.data.id; assert.equal(r.data.message, message);
      await waitFor(() => events.broadcast.some((e) => e.id === announcementId), 'broadcast Pub/Sub event');
      assert.equal(events.broadcast.find((e) => e.id === announcementId).message, message);
      const feed = await req('GET', '/api/announcements', { token: staffToken });
      assert.equal(feed.status, 200); assert.ok(feed.data.some((a) => a.id === announcementId));
    });

    await test('admin deletion returns 204 and removes the MySQL row', async () => {
      const r = await req('DELETE', `/api/users/${userId}`, { token: adminToken }); assert.equal(r.status, 204);
      const [rows] = await db.execute('SELECT id FROM users WHERE id=?', [userId]); assert.equal(rows.length, 0);
    });

    await test('login logs remain consistent and the public/static pages are served', async () => {
      const [logs] = await db.execute('SELECT COUNT(*) AS c FROM login_logs WHERE user_id=?', [adminId]);
      assert.ok(logs[0].c >= 1);
      const page = await req('GET', '/login.html'); assert.equal(page.status, 200); assert.match(page.text, /AccessBridge/);
      const denied = await req('GET', '/api/staff/data'); assert.equal(denied.status, 401);
    });

    console.log(`\n${passed} checks passed. API, MySQL, JWT roles, profile update and Redis Pub/Sub are working.`);
  } finally {
    // Restore the test database. Cascades remove login logs; the test announcement is removed explicitly.
    if (announcementId) await db.execute('DELETE FROM announcements WHERE id=?', [announcementId]);
    await db.execute('DELETE FROM users WHERE email IN (?, ?)', [adminEmail, userEmail]);
    await sub.quit(); await db.end();
  }
})().catch((err) => {
  console.error('\nTEST FAILURE:', err.message);
  process.exitCode = 1;
});
