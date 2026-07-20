const express = require('express');
const { db } = require('../db/database');
const { publicUser, isValidEmail } = require('../helpers');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function withCounts(user, viewerId) {
  if (!user) return null;
  const followers = db.prepare('SELECT COUNT(*) as c FROM follows WHERE following_id = ?').get(user.id).c;
  const following = db.prepare('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?').get(user.id).c;
  const postsCount = db.prepare('SELECT COUNT(*) as c FROM posts WHERE user_id = ?').get(user.id).c;
  const isFollowing = viewerId
    ? !!db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, user.id)
    : false;
  return { ...publicUser(user), followers, following, postsCount, isFollowing };
}

// Search users (must come before /:username)
router.get('/search', (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json({ users: [] });
  const rows = db.prepare(`
    SELECT * FROM users
    WHERE name LIKE ? OR username LIKE ?
    ORDER BY name ASC LIMIT 20
  `).all(`%${q}%`, `%${q}%`);
  res.json({ users: rows.map(publicUser) });
});

// Suggested users (not already followed, excluding self)
router.get('/suggestions', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM users
    WHERE id != ?
    AND id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
    ORDER BY RANDOM() LIMIT 5
  `).all(req.session.userId, req.session.userId);
  res.json({ users: rows.map(publicUser) });
});

router.get('/:username', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user: withCounts(user, req.session.userId) });
});

router.get('/:username/followers', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const rows = db.prepare(`
    SELECT u.* FROM users u
    JOIN follows f ON f.follower_id = u.id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
  `).all(user.id);
  res.json({ users: rows.map(u => ({ ...publicUser(u), isFollowing: isFollowingViewer(u.id, req.session.userId) })) });
});

router.get('/:username/following', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const rows = db.prepare(`
    SELECT u.* FROM users u
    JOIN follows f ON f.following_id = u.id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
  `).all(user.id);
  res.json({ users: rows.map(u => ({ ...publicUser(u), isFollowing: isFollowingViewer(u.id, req.session.userId) })) });
});

function isFollowingViewer(targetId, viewerId) {
  if (!viewerId) return false;
  return !!db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, targetId);
}

router.put('/me', requireAuth, (req, res) => {
  const { name, bio, location, website } = req.body;
  if (name !== undefined && name.trim().length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  db.prepare(`
    UPDATE users SET name = ?, bio = ?, location = ?, website = ? WHERE id = ?
  `).run(
    name !== undefined ? name.trim() : current.name,
    bio !== undefined ? bio.trim() : current.bio,
    location !== undefined ? location.trim() : current.location,
    website !== undefined ? website.trim() : current.website,
    req.session.userId
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  res.json({ user: publicUser(updated) });
});

router.put('/me/password', requireAuth, async (req, res) => {
  const bcrypt = require('bcrypt');
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) return res.status(401).json({ error: 'Current password is incorrect.' });
  const hash = await bcrypt.hash(newPassword, 10);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, req.session.userId);
  res.json({ success: true });
});

router.post('/:username/follow', requireAuth, (req, res) => {
  const target = db.prepare('SELECT * FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!target) return res.status(404).json({ error: 'User not found.' });
  if (target.id === req.session.userId) {
    return res.status(400).json({ error: "You can't follow yourself." });
  }

  const existing = db.prepare('SELECT * FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.session.userId, target.id);

  if (existing) {
    db.prepare('DELETE FROM follows WHERE id = ?').run(existing.id);
    res.json({ following: false });
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.session.userId, target.id);
    res.json({ following: true });
  }
});

module.exports = router;
