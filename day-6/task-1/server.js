require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const ORGANIZER_EMAIL = process.env.ORGANIZER_EMAIL;
const ORGANIZER_PASSWORD = process.env.ORGANIZER_PASSWORD;
const PORT = process.env.PORT || 3000;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Error: JWT_SECRET must be set and at least 32 characters long.');
  process.exit(1);
}

if (!ORGANIZER_EMAIL || !ORGANIZER_PASSWORD) {
  console.error('Error: ORGANIZER_EMAIL and ORGANIZER_PASSWORD must be set in .env.');
  process.exit(1);
}

const app = express();
app.use(express.json());

const users = [];
const events = [];
const registrations = [];
let nextUserId = 1;
let nextEventId = 1;
let nextRegId = 1;

// Seed one organizer from environment variables
users.push({
  id: nextUserId++,
  name: 'Campus Organizer',
  email: ORGANIZER_EMAIL.trim().toLowerCase(),
  passwordHash: bcrypt.hashSync(ORGANIZER_PASSWORD, 10),
  role: 'organizer'
});

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'Forbidden: insufficient role' });
    }
    next();
  };
}

// POST /auth/register - always creates a student
app.post('/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email is required' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: nextUserId++,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'student'
  };

  users.push(user);
  return res.status(201).json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  });
});

// POST /auth/login - generic error prevents user enumeration
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || typeof password !== 'string') {
    return res.status(401).json({ error: 'invalid email or password' });
  }

  const user = users.find((u) => u.email === String(email).trim().toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'invalid email or password' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'invalid email or password' });
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN }
  );

  return res.status(200).json({ token });
});

// POST /events - organizer only
app.post('/events', requireAuth, requireRole('organizer'), (req, res) => {
  const { title, capacity } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Event title is required' });
  }
  if (!Number.isInteger(capacity) || capacity <= 0) {
    return res.status(400).json({ error: 'Capacity must be a positive integer' });
  }

  const event = {
    id: nextEventId++,
    title: title.trim(),
    capacity,
    createdBy: req.user.id
  };

  events.push(event);
  return res.status(201).json(event);
});

// POST /events/:id/register - any logged-in user
app.post('/events/:id/register', requireAuth, (req, res) => {
  const eventId = Number(req.params.id);
  const event = events.find((e) => e.id === eventId);

  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const alreadyRegistered = registrations.some(
    (r) => r.eventId === eventId && r.userId === req.user.id
  );
  if (alreadyRegistered) {
    return res.status(409).json({ error: 'Already registered for this event' });
  }

  const confirmedCount = registrations.filter(
    (r) => r.eventId === eventId && r.status === 'confirmed'
  ).length;

  const status = confirmedCount < event.capacity ? 'confirmed' : 'waitlisted';
  const registration = {
    id: nextRegId++,
    eventId,
    userId: req.user.id,
    status,
    createdAt: new Date().toISOString()
  };

  registrations.push(registration);
  return res.status(201).json(registration);
});

// DELETE /registrations/:id - owner or organizer only; promotes oldest waitlisted
app.delete('/registrations/:id', requireAuth, (req, res) => {
  const regId = Number(req.params.id);
  const index = registrations.findIndex((r) => r.id === regId);

  if (index === -1) {
    return res.status(404).json({ error: 'Registration not found' });
  }

  const reg = registrations[index];
  if (reg.userId !== req.user.id && req.user.role !== 'organizer') {
    return res.status(403).json({ error: 'Forbidden: you do not own this registration' });
  }

  registrations.splice(index, 1);

  let promoted = null;
  if (reg.status === 'confirmed') {
    promoted = registrations.find(
      (r) => r.eventId === reg.eventId && r.status === 'waitlisted'
    );
    if (promoted) {
      promoted.status = 'confirmed';
    }
  }

  return res.status(200).json({
    message: 'Registration cancelled',
    promotedRegistrationId: promoted ? promoted.id : null
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
