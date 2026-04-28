const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// POST /api/talks/:id/ratings — attendee must have talk in roadmap
router.post('/talks/:id/ratings', authenticate, authorize('attendee'), (req, res) => {
  const { id: talkId } = req.params;
  const { stars, comment } = req.body;

  const talk = db.talks.find(t => t.id === talkId);
  if (!talk) return res.status(404).json({ error: 'Talk not found' });

  if (!stars || stars < 1 || stars > 5 || !Number.isInteger(stars)) {
    return res.status(400).json({ error: 'stars must be an integer between 1 and 5' });
  }

  const roadmap = db.roadmaps[req.user.id] || [];
  if (!roadmap.includes(talkId)) {
    return res.status(403).json({ error: 'You must save this talk to your roadmap before rating it' });
  }

  if (db.ratings.find(r => r.userId === req.user.id && r.talkId === talkId)) {
    return res.status(409).json({ error: 'You have already rated this talk' });
  }

  const rating = {
    id: uuidv4(),
    userId: req.user.id,
    talkId,
    stars,
    comment: comment || null,
    createdAt: new Date().toISOString(),
  };

  db.ratings.push(rating);
  return res.status(201).json({ rating });
});

// PUT /api/ratings/:id — edit own rating
router.put('/:id', authenticate, authorize('attendee'), (req, res) => {
  const rating = db.ratings.find(r => r.id === req.params.id);
  if (!rating) return res.status(404).json({ error: 'Rating not found' });

  if (rating.userId !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own ratings' });
  }

  const { stars, comment } = req.body;

  if (stars !== undefined) {
    if (stars < 1 || stars > 5 || !Number.isInteger(stars)) {
      return res.status(400).json({ error: 'stars must be an integer between 1 and 5' });
    }
    rating.stars = stars;
  }

  if (comment !== undefined) rating.comment = comment;

  return res.json({ rating });
});

// DELETE /api/ratings/:id — delete own rating
router.delete('/:id', authenticate, authorize('attendee'), (req, res) => {
  const idx = db.ratings.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Rating not found' });

  if (db.ratings[idx].userId !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own ratings' });
  }

  db.ratings.splice(idx, 1);
  return res.status(204).send();
});

module.exports = router;
