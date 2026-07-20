const express = require('express');
const session = require('express-session');
const path = require('path');
const { db, isNewDb } = require('./db/database');
const { seed } = require('./db/seed');

if (isNewDb) {
  seed();
}

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'mini-social-dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    httpOnly: true
  }
}));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);

// Static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/pages', express.static(path.join(__dirname, '..', 'public', 'pages')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'pages', 'index.html'));
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  res.status(404).sendFile(path.join(__dirname, '..', 'public', 'pages', '404.html'));
});

app.listen(PORT, () => {
  console.log(`\n  Mini Social running → http://localhost:${PORT}\n`);
});
