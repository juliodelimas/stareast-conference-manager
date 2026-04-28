const express = require('express');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

function safeUser(user) {
  const { password, ...rest } = user;
  return rest;
}

// GET /api/speakers/:id — public: speaker profile
router.get('/:id', (req, res) => {
  const speaker = db.users.find(u => u.id === req.params.id && u.role === 'speaker');
  if (!speaker) return res.status(404).json({ error: 'Speaker not found' });

  return res.json({ speaker: safeUser(speaker) });
});

// GET /api/speakers/:id/talks — public: list talks assigned to speaker
router.get('/:id/talks', (req, res) => {
  const speaker = db.users.find(u => u.id === req.params.id && u.role === 'speaker');
  if (!speaker) return res.status(404).json({ error: 'Speaker not found' });

  const talks = db.talks.filter(t => t.speakerId === req.params.id);
  return res.json({ talks, total: talks.length });
});

// GET /api/speakers/:id/ratings — speaker can view ratings on own talks
router.get('/:id/ratings', authenticate, (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ error: 'You can only view ratings for your own talks' });
  }

  const speaker = db.users.find(u => u.id === id && u.role === 'speaker');
  if (!speaker) return res.status(404).json({ error: 'Speaker not found' });

  const speakerTalkIds = db.talks.filter(t => t.speakerId === id).map(t => t.id);
  const ratings = db.ratings.filter(r => speakerTalkIds.includes(r.talkId));

  const enriched = ratings.map(r => {
    const talk = db.talks.find(t => t.id === r.talkId);
    return { ...r, talkTitle: talk ? talk.title : null };
  });

  return res.json({ ratings: enriched, total: enriched.length });
});

module.exports = router;
