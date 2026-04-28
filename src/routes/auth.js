const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required' });
  }

  if (db.users.find(u => u.email === email)) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const user = {
    id: uuidv4(),
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    role: 'attendee',
    bio: null,
    photo: null,
    socialLinks: {},
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);

  const { password: _, ...safeUser } = user;
  return res.status(201).json({ user: safeUser });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = db.users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });

  const { password: _, ...safeUser } = user;
  return res.json({ token, user: safeUser });
});

// POST /api/auth/logout
router.post('/logout', authenticate, (req, res) => {
  db.blacklistedTokens.add(req.token);
  return res.json({ message: 'Logged out successfully' });
});

// POST /api/auth/reset-password
router.post('/reset-password', authenticate, (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'currentPassword and newPassword are required' });
  }

  if (!bcrypt.compareSync(currentPassword, req.user.password)) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  req.user.password = bcrypt.hashSync(newPassword, 10);
  return res.json({ message: 'Password reset successfully' });
});

module.exports = router;
