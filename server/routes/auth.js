const express = require('express');
const bcrypt = require('bcrypt');
const { db } = require('../db/database');
const { publicUser, isValidEmail, isValidUsername } = require('../helpers');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    if (name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!isValidUsername(username)) {
      return res.status(400).json({ error: 'Username must be 3-20 characters: letters, numbers, dots, underscores only.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const existingUsername = db.prepare('SELECT id FROM users WHERE username = ?').get(username.toLowerCase());
    if (existingUsername) {
      return res.status(409).json({ error: 'This username is already taken.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const colors = ['#6C5CE7', '#00B894', '#0984E3', '#E17055', '#FD79A8', '#FDCB6E', '#00CEC9'];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];
    const coverColor = colors[Math.floor(Math.random() * colors.length)];

    const info = db.prepare(`
      INSERT INTO users (name, username, email, password, avatar_color, cover_color)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name.trim(), username.toLowerCase(), email.toLowerCase(), hash, avatarColor, coverColor);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    req.session.userId = user.id;
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    req.session.userId = user.id;
    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

router.get('/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  res.json({ user: publicUser(user) });
});

module.exports = router;
