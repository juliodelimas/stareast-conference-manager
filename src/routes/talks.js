const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

function enrichTalk(talk) {
  const speaker = db.users.find(u => u.id === talk.speakerId);
  const ratings = db.ratings.filter(r => r.talkId === talk.id);
  const avgRating = ratings.length
    ? parseFloat((ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(2))
    : null;

  return {
    ...talk,
    speaker: speaker ? { id: speaker.id, name: speaker.name, photo: speaker.photo } : null,
    averageRating: avgRating,
    ratingCount: ratings.length,
  };
}

// GET /api/talks — public, optional ?title=&speakerId=&track=&day=
router.get('/', (req, res) => {
  const { title, speakerId, track, day } = req.query;
  let talks = db.talks;

  if (title) talks = talks.filter(t => t.title.toLowerCase().includes(title.toLowerCase()));
  if (speakerId) talks = talks.filter(t => t.speakerId === speakerId);
  if (track) talks = talks.filter(t => t.track.toLowerCase().includes(track.toLowerCase()));
  if (day) talks = talks.filter(t => t.day === day);

  return res.json({ talks: talks.map(enrichTalk), total: talks.length });
});

// GET /api/talks/schedule — public, grid by day and time slot
router.get('/schedule', (req, res) => {
  const schedule = {};

  for (const talk of db.talks) {
    if (!schedule[talk.day]) schedule[talk.day] = [];
    schedule[talk.day].push(enrichTalk(talk));
  }

  for (const day of Object.keys(schedule)) {
    schedule[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  return res.json({ schedule });
});

// GET /api/talks/:id — public
router.get('/:id', (req, res) => {
  const talk = db.talks.find(t => t.id === req.params.id);
  if (!talk) return res.status(404).json({ error: 'Talk not found' });

  return res.json({ talk: enrichTalk(talk) });
});

// POST /api/talks — admin only
router.post('/', authenticate, authorize('admin'), (req, res) => {
  const { title, description, speakerId, track, room, startTime, endTime, day } = req.body;

  if (!title || !day || !startTime || !endTime || !room) {
    return res.status(400).json({ error: 'title, day, startTime, endTime, and room are required' });
  }

  if (speakerId && !db.users.find(u => u.id === speakerId && u.role === 'speaker')) {
    return res.status(400).json({ error: 'speakerId does not reference a valid speaker' });
  }

  const talk = {
    id: uuidv4(),
    title,
    description: description || null,
    speakerId: speakerId || null,
    track: track || null,
    room,
    startTime,
    endTime,
    day,
    createdAt: new Date().toISOString(),
  };

  db.talks.push(talk);
  return res.status(201).json({ talk: enrichTalk(talk) });
});

// PUT /api/talks/:id — admin only
router.put('/:id', authenticate, authorize('admin'), (req, res) => {
  const talk = db.talks.find(t => t.id === req.params.id);
  if (!talk) return res.status(404).json({ error: 'Talk not found' });

  const { title, description, speakerId, track, room, startTime, endTime, day } = req.body;

  if (speakerId && !db.users.find(u => u.id === speakerId && u.role === 'speaker')) {
    return res.status(400).json({ error: 'speakerId does not reference a valid speaker' });
  }

  if (title !== undefined) talk.title = title;
  if (description !== undefined) talk.description = description;
  if (speakerId !== undefined) talk.speakerId = speakerId;
  if (track !== undefined) talk.track = track;
  if (room !== undefined) talk.room = room;
  if (startTime !== undefined) talk.startTime = startTime;
  if (endTime !== undefined) talk.endTime = endTime;
  if (day !== undefined) talk.day = day;

  return res.json({ talk: enrichTalk(talk) });
});

// DELETE /api/talks/:id — admin only
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const idx = db.talks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Talk not found' });

  db.talks.splice(idx, 1);

  // Clean up roadmaps and ratings
  for (const userId of Object.keys(db.roadmaps)) {
    db.roadmaps[userId] = db.roadmaps[userId].filter(id => id !== req.params.id);
  }
  db.ratings = db.ratings.filter(r => r.talkId !== req.params.id);

  return res.status(204).send();
});

// PATCH /api/talks/:id/speaker — admin only
router.patch('/:id/speaker', authenticate, authorize('admin'), (req, res) => {
  const talk = db.talks.find(t => t.id === req.params.id);
  if (!talk) return res.status(404).json({ error: 'Talk not found' });

  const { speakerId } = req.body;
  if (!speakerId) return res.status(400).json({ error: 'speakerId is required' });

  const speaker = db.users.find(u => u.id === speakerId && u.role === 'speaker');
  if (!speaker) return res.status(400).json({ error: 'speakerId does not reference a valid speaker' });

  talk.speakerId = speakerId;
  return res.json({ talk: enrichTalk(talk) });
});

module.exports = router;
