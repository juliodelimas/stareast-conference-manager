const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function getUserRoadmap(userId) {
  if (!db.roadmaps[userId]) db.roadmaps[userId] = [];
  return db.roadmaps[userId];
}

function detectConflicts(talkIds) {
  const conflicts = [];
  const talks = talkIds.map(id => db.talks.find(t => t.id === id)).filter(Boolean);

  for (let i = 0; i < talks.length; i++) {
    for (let j = i + 1; j < talks.length; j++) {
      const a = talks[i];
      const b = talks[j];
      if (a.day !== b.day) continue;

      const aStart = a.startTime, aEnd = a.endTime;
      const bStart = b.startTime, bEnd = b.endTime;

      if (aStart < bEnd && bStart < aEnd) {
        conflicts.push({ talkA: { id: a.id, title: a.title }, talkB: { id: b.id, title: b.title } });
      }
    }
  }
  return conflicts;
}

// GET /api/roadmap — view own roadmap
router.get('/', authenticate, (req, res) => {
  const talkIds = getUserRoadmap(req.user.id);
  const talks = talkIds.map(id => db.talks.find(t => t.id === id)).filter(Boolean);
  const conflicts = detectConflicts(talkIds);

  return res.json({ talks, conflicts, total: talks.length });
});

// POST /api/roadmap/talks/:talkId — add talk to roadmap
router.post('/talks/:talkId', authenticate, (req, res) => {
  const { talkId } = req.params;

  const talk = db.talks.find(t => t.id === talkId);
  if (!talk) return res.status(404).json({ error: 'Talk not found' });

  const roadmap = getUserRoadmap(req.user.id);
  if (roadmap.includes(talkId)) {
    return res.status(409).json({ error: 'Talk already in your roadmap' });
  }

  roadmap.push(talkId);

  const updatedTalks = roadmap.map(id => db.talks.find(t => t.id === id)).filter(Boolean);
  const conflicts = detectConflicts(roadmap);

  return res.status(201).json({ message: 'Talk added to roadmap', talks: updatedTalks, conflicts });
});

// DELETE /api/roadmap/talks/:talkId — remove talk from roadmap
router.delete('/talks/:talkId', authenticate, (req, res) => {
  const { talkId } = req.params;
  const roadmap = getUserRoadmap(req.user.id);

  const idx = roadmap.indexOf(talkId);
  if (idx === -1) return res.status(404).json({ error: 'Talk not found in your roadmap' });

  roadmap.splice(idx, 1);
  return res.json({ message: 'Talk removed from roadmap' });
});

module.exports = router;
