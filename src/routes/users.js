const express = require('express');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

function safeUser(user) {
  const { password, ...rest } = user;
  return rest;
}

// GET /api/users — admin only, optional ?search=
router.get('/', authenticate, authorize('admin'), (req, res) => {
  const { search, role } = req.query;
  let users = db.users.map(safeUser);

  if (search) {
    const q = search.toLowerCase();
    users = users.filter(u =>
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }

  if (role) {
    users = users.filter(u => u.role === role);
  }

  return res.json({ users, total: users.length });
});

// GET /api/users/:id — admin or self
router.get('/:id', authenticate, (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  const user = db.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  return res.json({ user: safeUser(user) });
});

// PUT /api/users/:id — update own profile (name, bio, photo, socialLinks)
router.put('/:id', authenticate, (req, res) => {
  const { id } = req.params;

  if (req.user.id !== id) {
    return res.status(403).json({ error: 'You can only update your own profile' });
  }

  const user = db.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { name, bio, photo, socialLinks } = req.body;

  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (photo !== undefined) user.photo = photo;
  if (socialLinks !== undefined) user.socialLinks = socialLinks;

  return res.json({ user: safeUser(user) });
});

// PATCH /api/users/:id/role — admin only, promote attendee to speaker
router.patch('/:id/role', authenticate, authorize('admin'), (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role || !['speaker', 'attendee'].includes(role)) {
    return res.status(400).json({ error: 'role must be "speaker" or "attendee"' });
  }

  const user = db.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (user.role === 'admin') {
    return res.status(400).json({ error: 'Cannot change the role of an admin' });
  }

  user.role = role;
  return res.json({ user: safeUser(user) });
});

module.exports = router;
