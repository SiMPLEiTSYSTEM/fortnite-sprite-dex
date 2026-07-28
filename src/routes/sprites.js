const express = require('express');
const { db } = require('../db');

const router = express.Router();

// Auth middleware
router.use((req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not logged in.' });
  }
  next();
});

// GET /api/sprites
router.get('/', (req, res) => {
  const userId = req.session.userId;

  const sprites = db.prepare(`
    SELECT s.*, COALESCE(us.level, 0) AS level
    FROM sprites s
    LEFT JOIN user_sprites us ON us.sprite_id = s.id AND us.user_id = ?
    ORDER BY s.sort_order ASC
  `).all(userId);

  // Normalise booleans
  for (const s of sprites) {
    s.is_released = !!s.is_released;
  }

  const totalReleased = sprites.filter(s => s.is_released).length;
  const ownedCount = sprites.filter(s => s.is_released && s.level >= 1).length;
  const masteredCount = sprites.filter(s => s.is_released && s.level >= 5).length;

  res.json({
    sprites,
    summary: {
      total_released: totalReleased,
      owned_count: ownedCount,
      mastered_count: masteredCount
    }
  });
});

// PATCH /api/sprites/:id/level
router.patch('/:id/level', (req, res) => {
  const userId = req.session.userId;
  const spriteId = parseInt(req.params.id, 10);
  let { level } = req.body || {};
  level = parseInt(level, 10);

  if (isNaN(level) || level < 0 || level > 5) {
    return res.status(400).json({ error: 'Level must be between 0 and 5.' });
  }

  const sprite = db.prepare('SELECT id FROM sprites WHERE id = ?').get(spriteId);
  if (!sprite) {
    return res.status(404).json({ error: 'Sprite not found.' });
  }

  db.prepare(`
    INSERT INTO user_sprites (user_id, sprite_id, level, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, sprite_id)
    DO UPDATE SET level = excluded.level, updated_at = CURRENT_TIMESTAMP
  `).run(userId, spriteId, level);

  res.json({ success: true, level });
});

module.exports = router;
