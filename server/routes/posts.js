const express = require('express');
const path = require('path');
const fs = require('fs');
const { db } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { upload, mediaTypeFor } = require('../middleware/upload');

const router = express.Router();

function handleUpload(req, res, next) {
  upload.single('media')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Could not upload file.' });
    next();
  });
}

function serializePost(row, viewerId) {
  const likeCount = db.prepare('SELECT COUNT(*) as c FROM likes WHERE post_id = ?').get(row.id).c;
  const commentCount = db.prepare('SELECT COUNT(*) as c FROM comments WHERE post_id = ?').get(row.id).c;
  const isLiked = viewerId
    ? !!db.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(row.id, viewerId)
    : false;
  return {
    id: row.id,
    caption: row.caption,
    imageSeed: row.image_seed,
    mediaUrl: row.media_path || null,
    mediaType: row.media_type || (row.image_seed ? 'image' : null),
    createdAt: row.created_at,
    likeCount,
    commentCount,
    isLiked,
    author: {
      id: row.user_id,
      name: row.name,
      username: row.username,
      avatarColor: row.avatar_color
    }
  };
}

const feedSelect = `
  SELECT posts.*, users.name, users.username, users.avatar_color
  FROM posts JOIN users ON users.id = posts.user_id
`;

// GET /api/posts?page=1&limit=10  -> main feed, newest first
router.get('/', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, parseInt(req.query.limit) || 10);
  const offset = (page - 1) * limit;

  const rows = db.prepare(`${feedSelect} ORDER BY posts.created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const total = db.prepare('SELECT COUNT(*) as c FROM posts').get().c;

  res.json({
    posts: rows.map(r => serializePost(r, req.session.userId)),
    hasMore: offset + rows.length < total,
    page
  });
});

// GET /api/posts/trending -> most liked posts
router.get('/trending', (req, res) => {
  const rows = db.prepare(`
    ${feedSelect}
    LEFT JOIN (SELECT post_id, COUNT(*) as lc FROM likes GROUP BY post_id) l ON l.post_id = posts.id
    ORDER BY COALESCE(l.lc, 0) DESC, posts.created_at DESC
    LIMIT 8
  `).all();
  res.json({ posts: rows.map(r => serializePost(r, req.session.userId)) });
});

// GET /api/posts/user/:username -> a user's posts
router.get('/user/:username', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const rows = db.prepare(`${feedSelect} WHERE posts.user_id = ? ORDER BY posts.created_at DESC`).all(user.id);
  res.json({ posts: rows.map(r => serializePost(r, req.session.userId)) });
});

// GET /api/posts/:id -> single post with comments
router.get('/:id', (req, res) => {
  const row = db.prepare(`${feedSelect} WHERE posts.id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Post not found.' });

  const comments = db.prepare(`
    SELECT comments.*, users.name, users.username, users.avatar_color
    FROM comments JOIN users ON users.id = comments.user_id
    WHERE post_id = ?
    ORDER BY comments.created_at ASC
  `).all(req.params.id).map(c => ({
    id: c.id,
    body: c.body,
    createdAt: c.created_at,
    author: { id: c.user_id, name: c.name, username: c.username, avatarColor: c.avatar_color }
  }));

  res.json({ post: serializePost(row, req.session.userId), comments });
});

// POST /api/posts -> create (multipart/form-data: caption + optional media file)
router.post('/', requireAuth, handleUpload, (req, res) => {
  const caption = (req.body.caption || '').trim();
  const file = req.file;

  if (!caption && !file) {
    return res.status(400).json({ error: 'Write a caption or attach a photo/video.' });
  }
  if (caption.length > 500) {
    return res.status(400).json({ error: 'Caption is too long (max 500 characters).' });
  }

  let mediaPath = null;
  let mediaType = null;
  if (file) {
    mediaPath = `/uploads/${file.filename}`;
    mediaType = mediaTypeFor(file.mimetype);
  }

  const info = db.prepare(`
    INSERT INTO posts (user_id, caption, media_path, media_type) VALUES (?, ?, ?, ?)
  `).run(req.session.userId, caption, mediaPath, mediaType);

  const row = db.prepare(`${feedSelect} WHERE posts.id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ post: serializePost(row, req.session.userId) });
});

// PUT /api/posts/:id -> edit own post
router.put('/:id', requireAuth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  if (post.user_id !== req.session.userId) return res.status(403).json({ error: 'You can only edit your own posts.' });
  const caption = (req.body.caption || '').trim();
  const hasMedia = !!(post.media_path || post.image_seed);
  if (!caption && !hasMedia) return res.status(400).json({ error: 'Caption cannot be empty.' });
  db.prepare('UPDATE posts SET caption = ? WHERE id = ?').run(caption, req.params.id);
  const row = db.prepare(`${feedSelect} WHERE posts.id = ?`).get(req.params.id);
  res.json({ post: serializePost(row, req.session.userId) });
});

// DELETE /api/posts/:id -> delete own post
router.delete('/:id', requireAuth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  if (post.user_id !== req.session.userId) return res.status(403).json({ error: 'You can only delete your own posts.' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  if (post.media_path && post.media_path.startsWith('/uploads/')) {
    const filePath = path.join(__dirname, '..', '..', 'public', post.media_path);
    fs.unlink(filePath, () => {}); // best-effort cleanup, ignore errors
  }
  res.json({ success: true });
});

// POST /api/posts/:id/like -> toggle like
router.post('/:id/like', requireAuth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });

  const existing = db.prepare('SELECT * FROM likes WHERE post_id = ? AND user_id = ?')
    .get(req.params.id, req.session.userId);

  if (existing) {
    db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(req.params.id, req.session.userId);
  }
  const likeCount = db.prepare('SELECT COUNT(*) as c FROM likes WHERE post_id = ?').get(req.params.id).c;
  res.json({ liked: !existing, likeCount });
});

// POST /api/posts/:id/comments -> add comment
router.post('/:id/comments', requireAuth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const { body } = req.body;
  if (!body || !body.trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
  if (body.length > 300) return res.status(400).json({ error: 'Comment is too long (max 300 characters).' });

  const info = db.prepare('INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)')
    .run(req.params.id, req.session.userId, body.trim());
  const c = db.prepare(`
    SELECT comments.*, users.name, users.username, users.avatar_color
    FROM comments JOIN users ON users.id = comments.user_id
    WHERE comments.id = ?
  `).get(info.lastInsertRowid);

  res.status(201).json({
    comment: {
      id: c.id,
      body: c.body,
      createdAt: c.created_at,
      author: { id: c.user_id, name: c.name, username: c.username, avatarColor: c.avatar_color }
    }
  });
});

module.exports = router;
