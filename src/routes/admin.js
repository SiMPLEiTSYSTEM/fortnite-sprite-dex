const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');

const router = express.Router();

// Admin middleware
router.use((req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not logged in.' });
  }
  if (!req.session.isAdmin) {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
});

// GET /api/admin/users
router.get('/users', (req, res) => {
  const users = db.prepare(`
    SELECT
      u.id,
      u.username,
      u.is_admin,
      u.created_at,
      (SELECT COUNT(*) FROM user_sprites us
        JOIN sprites s ON s.id = us.sprite_id
        WHERE us.user_id = u.id AND us.level >= 1 AND s.is_released = 1) AS owned_count,
      (SELECT COUNT(*) FROM user_sprites us
        JOIN sprites s ON s.id = us.sprite_id
        WHERE us.user_id = u.id AND us.level >= 5 AND s.is_released = 1) AS mastered_count
    FROM users u
    ORDER BY u.id ASC
  `).all();

  for (const u of users) u.is_admin = !!u.is_admin;
  res.json({ users });
});

// POST /api/admin/users
router.post('/users', (req, res) => {
  const { username, password, isAdmin } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.status(409).json({ error: 'That username is already taken.' });
  }
  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (username, password, is_admin) VALUES (?, ?, ?)')
    .run(username, hash, isAdmin ? 1 : 0);
  res.json({ id: info.lastInsertRowid, username, isAdmin: !!isAdmin });
});

// PATCH /api/admin/users/:id/password
router.patch('/users/:id/password', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { password } = req.body || {};
  if (!password) {
    return res.status(400).json({ error: 'Password is required.' });
  }
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const hash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, id);
  res.json({ success: true });
});

// PATCH /api/admin/users/:id/admin  (toggle admin status)
router.patch('/users/:id/admin', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const user = db.prepare('SELECT id, is_admin FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const newStatus = user.is_admin ? 0 : 1;
  db.prepare('UPDATE users SET is_admin = ? WHERE id = ?').run(newStatus, id);

  // Keep current session in sync if the admin toggled themselves
  if (id === req.session.userId) {
    req.session.isAdmin = !!newStatus;
  }
  res.json({ success: true, isAdmin: !!newStatus });
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (id === req.session.userId) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ success: true });
});

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const totalOwned = db.prepare(`
    SELECT COUNT(*) AS c FROM user_sprites us
    JOIN sprites s ON s.id = us.sprite_id
    WHERE us.level >= 1 AND s.is_released = 1
  `).get().c;
  const totalMastered = db.prepare(`
    SELECT COUNT(*) AS c FROM user_sprites us
    JOIN sprites s ON s.id = us.sprite_id
    WHERE us.level >= 5 AND s.is_released = 1
  `).get().c;
  const totalSprites = db.prepare('SELECT COUNT(*) AS c FROM sprites WHERE is_released = 1').get().c;

  res.json({
    total_users: totalUsers,
    total_owned: totalOwned,
    total_mastered: totalMastered,
    total_sprites: totalSprites
  });
});

module.exports = router;
