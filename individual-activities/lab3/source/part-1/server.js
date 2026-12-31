const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let users = [];
let nextId = 1;

const findUserByEmail = (email) =>
  users.find(u => u.email.toLowerCase() === String(email).toLowerCase());

const sanitizeUser = (user) => {
  const { password, ...safe } = user;
  return safe;
};

app.get('/api/users', (req, res) => {
  res.json(users.map(sanitizeUser));
});

app.post('/api/users', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format.' });
  }
  if (findUserByEmail(email)) {
    return res.status(409).json({ error: 'Email already registered.' });
  }

  const hashed = await bcrypt.hash(password, 10);

  const newUser = {
    id: nextId++,
    name,
    email,
    password: hashed,
    role: ['admin', 'staff'].includes(role) ? role : 'user'
  };
  users.push(newUser);
  res.status(201).json(sanitizeUser(newUser));
});

app.get('/', (req, res) => res.redirect('/login.html'));

app.get('/api/users/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID.' });

  const user = users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  res.json(sanitizeUser(user));
});

app.put('/api/users/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID.' });

  const { name, email, password, role } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format.' });
  }

  const user = users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const existing = findUserByEmail(email);
  if (existing && existing.id !== id) {
    return res.status(409).json({ error: 'Email already registered.' });
  }

  user.name = name;
  user.email = email;
  if (password) user.password = await bcrypt.hash(password, 10);
  if (['admin', 'staff', 'user'].includes(role)) user.role = role;

  res.json(sanitizeUser(user));
});

app.delete('/api/users/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID.' });

  const index = users.findIndex(u => u.id === id);
  if (index === -1) return res.status(404).json({ error: 'User not found.' });

  users.splice(index, 1);
  res.status(204).send();
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = findUserByEmail(email);
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: 'Invalid email or password.' });

  let redirectTo = '/user.html';
  if (user.role === 'admin') redirectTo = '/admin.html';
  else if (user.role === 'staff') redirectTo = '/staff.html';

  res.json({ message: 'Login successful', user: sanitizeUser(user), redirectTo });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Login page: http://localhost:${PORT}/login.html`);
});