# Mini Social — A Mini Social Media Platform

A full-stack social media web app built with vanilla HTML/CSS/JavaScript on the frontend and Express.js + SQLite on the backend. Users can create profiles, publish posts, comment, like, and follow each other in a clean, modern interface.

![Node](https://img.shields.io/badge/node-%3E%3D18-339933) ![Express](https://img.shields.io/badge/express-4.x-000000) ![SQLite](https://img.shields.io/badge/database-SQLite-003B57)


---

- **Live demo:** http://localhost:3000 (after running locally)

---

## Features

- User authentication (register/login/logout)
- Profile management with bio, location, website
- Create, edit, delete posts with image/video uploads
- Like and comment on posts
- Follow/unfollow users
- Feed with infinite scroll
- Trending posts sidebar
- User search (debounced)
- Dark/light theme (persisted)
- Fully responsive (desktop → mobile bottom nav)
- Video posts with scroll-to-autoplay

---

## Tech Stack

| Layer | Tools |
|-------|-------|
| Frontend | HTML5, CSS3, vanilla JS |
| Backend | Node.js, Express |
| Database | SQLite (better-sqlite3) |
| Auth | express-session + bcrypt |
| File upload | multer |

---

## Quick Start

```bash
# Clone & install
npm install

# Start server (DB auto-seeds on first run)
npm start
```

Open `http://localhost:3000`

**Demo credentials:**
```
Email: ava.thompson@example.com
Password: password123
```
(All seeded users share `password123`)

---

## Folder Structure

```
social-app/
├── server/
│   ├── app.js
│   ├── db/              # SQLite + seed
│   ├── middleware/      # auth guard, upload config
│   └── routes/          # auth, users, posts, comments
├── public/
│   ├── css/             # main, layout, components, animations, responsive
│   ├── js/              # utils, main, feed, posts, profile, auth
│   ├── uploads/         # user-uploaded media (generated)
│   ├── videos/          # sample video clips for seed data
│   └── pages/           # HTML pages
├── .env.example
└── package.json
```

---

## API Overview

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Create account |
| `/api/auth/login` | POST | Log in |
| `/api/auth/logout` | POST | Log out |
| `/api/auth/me` | GET | Current user |
| `/api/users/:username` | GET | Profile data |
| `/api/users/search?q=` | GET | Search users |
| `/api/posts` | GET | Paginated feed |
| `/api/posts` | POST | Create post (multipart) |
| `/api/posts/:id` | GET | Single post + comments |
| `/api/posts/:id/like` | POST | Toggle like |
| `/api/posts/:id/comments` | POST | Add comment |
| `/api/users/:username/follow` | POST | Toggle follow |

Full details in the [API Endpoints](#api-endpoints) section below.

---

## Environment Variables

```env
PORT=3000
SESSION_SECRET=your-secret-key  # change in production
```

---

## Database Schema

- `users` — authentication, profile data
- `posts` — caption, media path/type, author
- `comments` — body, post reference
- `likes` — unique (post, user) pairs
- `follows` — unique (follower, following) pairs

---

## Known Issues

**Windows:** If `better-sqlite3` fails to install, use Node.js LTS (v20 or v22). Prebuilt binaries are available for all LTS versions.

---

## License

MIT
