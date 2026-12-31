/**
 * AccessBridge — SIA 101 Laboratory Activity 4
 * Full-stack RBAC with MySQL, bcrypt, JWT, Redis Pub/Sub and Socket.IO.
 *
 * Request/response routes (registration, CRUD, profile) are synchronous HTTP.
 * Login alerts and announcements use asynchronous Redis channels:
 *   user_login_events -> Socket.IO "user_logged_in"  -> admin dashboard
 *   admin_broadcast   -> Socket.IO "new_announcement" -> dashboards
 */
'use strict';

require('dotenv').config();
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const redis = require('redis');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT || 3000);
const DB_NAME = process.env.DB_NAME || 'role_login_db';
const JWT_SECRET = process.env.JWT_SECRET;
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS || 10);
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is missing. Copy .env.example to .env and set a secret.');
}
if (!DB_NAME || !/^[a-zA-Z0-9_]+$/.test(DB_NAME)) {
  throw new Error('DB_NAME must contain only letters, numbers and underscores.');
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });

app.disable('x-powered-by');
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true
});

// RESP2 keeps the client compatible with Redis, Memurai, and the local fallback broker.
const redisPublisher = redis.createClient({ url: REDIS_URL, RESP: 2 });
const redisSubscriber = redis.createClient({ url: REDIS_URL, RESP: 2 });
for (const [name, client] of [['publisher', redisPublisher], ['subscriber', redisSubscriber]]) {
  client.on('error', (err) => console.error(`Redis ${name} error: ${err.message}`));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['admin', 'staff', 'user'];
const clean = (value) => (typeof value === 'string' ? value.trim() : '');
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  created_at: u.created_at, updated_at: u.updated_at
});
const signToken = (u) => jwt.sign(
  { id: u.id, name: u.name, email: u.email, role: u.role },
  JWT_SECRET,
  { expiresIn: '1h' }
);

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
function authenticateToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Access denied: no token provided.' });
  }
  return jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = decoded;
    return next();
  });
}
function isAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required.' });
  }
  return next();
}
function isStaff(req, res, next) {
  if (req.user?.role !== 'staff') {
    return res.status(403).json({ error: 'Staff privileges required.' });
  }
  return next();
}

// ---------------------------------------------------------------------------
// Health and authentication (Request-Response)
// ---------------------------------------------------------------------------
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    const redisReady = redisPublisher.isReady && redisSubscriber.isReady;
    res.json({
      status: 'ok',
      mysql: 'connected',
      redis: redisReady ? 'connected' : 'not connected',
      time: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.post('/api/register', async (req, res, next) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required.' });
  }
  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
  }
  if (!EMAIL_RE.test(email) || email.length > 100) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must contain at least 6 characters.' });
  }
  try {
    const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
    // Role is deliberately never read from req.body: public signup is least-privilege.
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashed, 'user']
    );
    return res.status(201).json({
      message: 'Registration successful.',
      user: { id: result.insertId, name, email, role: 'user' }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'That email is already registered.' });
    }
    return next(err);
  }
});

app.post('/api/login', async (req, res, next) => {
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const [logResult] = await pool.execute('INSERT INTO login_logs (user_id) VALUES (?)', [user.id]);
    const token = signToken(user);
    const loginEvent = {
      log_id: logResult.insertId,
      user_id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      time: new Date().toISOString()
    };
    // Publish after the DB writes. Redis fans this out to the Socket.IO layer.
    await redisPublisher.publish('user_login_events', JSON.stringify(loginEvent));
    return res.json({
      message: 'Login successful.',
      token,
      user: publicUser(user),
      redirectTo: `/${user.role}.html`
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// Self-service profile (current user comes from the verified JWT, not the URL)
// ---------------------------------------------------------------------------
app.get('/api/profile', authenticateToken, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Account not found.' });
    return res.json(rows[0]);
  } catch (err) { return next(err); }
});

app.put('/api/profile', authenticateToken, async (req, res, next) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  if (name.length < 2 || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Enter a valid name and email address.' });
  }
  if (newPassword && newPassword.length < 6) {
    return res.status(400).json({ error: 'The new password must contain at least 6 characters.' });
  }
  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const user = rows[0];
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    let sql = 'UPDATE users SET name = ?, email = ? WHERE id = ?';
    let params = [name, email, req.user.id];
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to set a new password.' });
      }
      const verified = await bcrypt.compare(currentPassword, user.password);
      if (!verified) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      const hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
      sql = 'UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?';
      params = [name, email, hash, req.user.id];
    }
    await pool.execute(sql, params);
    const updated = { ...user, name, email, role: user.role };
    return res.json({
      message: newPassword ? 'Profile and password updated successfully.' : 'Profile updated successfully.',
      user: publicUser(updated),
      token: signToken(updated)
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'That email is already in use.' });
    }
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// Admin user management — full CRUD
// ---------------------------------------------------------------------------
app.get('/api/users', authenticateToken, isAdmin, async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users ORDER BY id'
    );
    return res.json(rows);
  } catch (err) { return next(err); }
});

app.get('/api/users/:id', authenticateToken, isAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found.' });
    return res.json(rows[0]);
  } catch (err) { return next(err); }
});

app.post('/api/users', authenticateToken, isAdmin, async (req, res, next) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const role = clean(req.body.role || 'user');
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name || !email || password.length < 6 || !ROLES.includes(role)) {
    return res.status(400).json({ error: 'Valid name, email, role and a 6+ character password are required.' });
  }
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  try {
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hash, role]
    );
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?',
      [result.insertId]
    );
    return res.status(201).json({ message: 'User created.', user: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That email already exists.' });
    return next(err);
  }
});

app.put('/api/users/:id', authenticateToken, isAdmin, async (req, res, next) => {
  const id = Number(req.params.id);
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const role = clean(req.body.role);
  if (!Number.isInteger(id) || !name || !email || !ROLES.includes(role)) {
    return res.status(400).json({ error: 'Valid name, email and role (admin, staff or user) are required.' });
  }
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (id === req.user.id && role !== 'admin') {
    return res.status(403).json({ error: 'You cannot remove your own administrator role.' });
  }
  try {
    const [existing] = await pool.execute('SELECT id FROM users WHERE id = ?', [id]);
    if (!existing[0]) return res.status(404).json({ error: 'User not found.' });
    await pool.execute('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?', [name, email, role, id]);
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?', [id]
    );
    return res.json({ message: 'User updated successfully.', user: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That email already belongs to another user.' });
    return next(err);
  }
});

app.delete('/api/users/:id', authenticateToken, isAdmin, async (req, res, next) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(403).json({ error: 'You cannot delete your own admin account.' });
  }
  try {
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found.' });
    return res.status(204).send();
  } catch (err) { return next(err); }
});

// ---------------------------------------------------------------------------
// Redis Pub/Sub: announcements and live login activity
// ---------------------------------------------------------------------------
app.get('/api/announcements', authenticateToken, async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT a.id, a.message, a.created_by, a.created_at, u.name AS author_name
       FROM announcements a LEFT JOIN users u ON u.id = a.created_by
       ORDER BY a.id DESC LIMIT 30`
    );
    return res.json(rows);
  } catch (err) { return next(err); }
});

app.post('/api/broadcast', authenticateToken, isAdmin, async (req, res, next) => {
  const message = clean(req.body.message);
  if (!message) return res.status(400).json({ error: 'Broadcast message cannot be empty.' });
  if (message.length > 1000) return res.status(400).json({ error: 'Broadcast message must be 1000 characters or fewer.' });
  try {
    const [result] = await pool.execute(
      'INSERT INTO announcements (message, created_by) VALUES (?, ?)', [message, req.user.id]
    );
    const [rows] = await pool.execute(
      `SELECT a.id, a.message, a.created_by, a.created_at, u.name AS author_name
       FROM announcements a LEFT JOIN users u ON u.id = a.created_by WHERE a.id = ?`,
      [result.insertId]
    );
    const announcement = rows[0];
    // This runs through Redis (not a direct io.emit) to demonstrate Pub/Sub.
    await redisPublisher.publish('admin_broadcast', JSON.stringify(announcement));
    return res.status(201).json(announcement);
  } catch (err) { return next(err); }
});

app.get('/api/login-logs', authenticateToken, isAdmin, async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT l.id AS log_id, l.user_id, u.name, u.email, u.role, l.login_time AS time
       FROM login_logs l JOIN users u ON u.id = l.user_id
       ORDER BY l.id DESC LIMIT 30`
    );
    return res.json(rows);
  } catch (err) { return next(err); }
});

// Extra Credit — Option C: only a token carrying the staff role passes.
app.get('/api/staff/data', authenticateToken, isStaff, (req, res) => {
  return res.json({
    message: `Hello ${req.user.name}, this data is only for staff.`,
    role: 'staff',
    operations: [
      { module: 'Front Desk', status: '3 rooms ready for guest arrival' },
      { module: 'Housekeeping', status: '7 rooms cleaned; 2 inspections pending' },
      { module: 'Night Audit', status: '0 exceptions in the last run' }
    ]
  });
});

// API and browser fallbacks
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
app.use((_req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  console.error('Unhandled error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
});

// ---------------------------------------------------------------------------
// Socket.IO is the real-time delivery layer. Redis is the message broker behind it.
// ---------------------------------------------------------------------------
io.on('connection', (socket) => {
  socket.emit('broker_status', { connected: redisPublisher.isReady && redisSubscriber.isReady });
});

async function start() {
  await pool.query('SELECT 1');
  console.log(`MySQL pool ready for database ${DB_NAME}`);
  await redisPublisher.connect();
  await redisSubscriber.connect();
  await redisSubscriber.subscribe('user_login_events', (message) => {
    try { io.emit('user_logged_in', JSON.parse(message)); }
    catch (err) { console.error('Invalid login event:', err.message); }
  });
  await redisSubscriber.subscribe('admin_broadcast', (message) => {
    try { io.emit('new_announcement', JSON.parse(message)); }
    catch (err) { console.error('Invalid announcement event:', err.message); }
  });
  console.log(`Redis Pub/Sub connected at ${REDIS_URL}`);
  server.listen(PORT, () => {
    console.log(`AccessBridge Lab 4 server running at http://localhost:${PORT}`);
  });
}

async function stop() {
  await new Promise((resolve) => server.close(resolve));
  await Promise.allSettled([
    redisPublisher.isOpen ? redisPublisher.quit() : Promise.resolve(),
    redisSubscriber.isOpen ? redisSubscriber.quit() : Promise.resolve(),
    pool.end()
  ]);
}

if (require.main === module) {
  start().catch((err) => {
    console.error('STARTUP ERROR:', err.message);
    console.error('Check MySQL, REDIS_URL and .env before starting the server.');
    process.exit(1);
  });
  process.on('SIGINT', async () => { await stop(); process.exit(0); });
  process.on('SIGTERM', async () => { await stop(); process.exit(0); });
}

module.exports = { app, server, io, pool, redisPublisher, redisSubscriber, start, stop };
