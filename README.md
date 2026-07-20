# Mini Social — A Mini Social Media Platform

A full-stack social media web app built with vanilla HTML/CSS/JavaScript on the frontend and Express.js + SQLite on the backend. Users can create profiles, publish posts, comment, like, and follow each other in a clean, modern interface.

![Node](https://img.shields.io/badge/node-%3E%3D18-339933) ![Express](https://img.shields.io/badge/express-4.x-000000) ![SQLite](https://img.shields.io/badge/database-SQLite-003B57)

---

## Features

**Authentication**
- Register / log in / log out with session-based auth
- Passwords hashed with bcrypt
- Duplicate email/username validation, clear inline error messages
- Protected routes (posting, liking, commenting, following, editing profile all require login)

**User Profiles**
- Cover banner + avatar (auto-generated from name initials & a color, no external images needed)
- Bio, location, website, join date
- Followers / following / posts counters — click to view the full list in a modal
- Edit profile (name, bio, location, website) and change password, both in-modal
- Posts grid for each user

**Posts**
- Create, edit, and delete your own posts
- Attach a real photo (JPG/PNG/GIF/WEBP) or video (MP4/WEBM/MOV) from your device, with a live preview before posting — files are uploaded via `multer` and stored in `public/uploads/`
- Emoji picker in the composer (inserts at cursor position)
- Post either a caption, media, or both
- Each post shows the author, caption, timestamp, and attached media
- Optimistic like button with a heart-pop animation
- Share button (copies a direct link to the post)
- Post options menu (edit/delete) for the post's owner only — deleting a post also removes its uploaded file from disk

**Comments**
- Add comments to any post
- Delete your own comments
- Live comment + like counters

**Follow System**
- Follow / unfollow with one click, no page reload
- Followers and following lists
- "Suggested for you" sidebar (users you don't already follow)

**Explore & Discovery**
- Live user search in the navbar (debounced, dropdown results)
- Trending sidebar (posts ranked by likes)

**UX polish**
- Loading skeletons while data fetches
- Toast notifications for actions (success/error)
- Button ripple effect, hover animations, fade-in transitions
- Infinite scroll + "Load more" fallback on the feed
- Empty states for no posts / no comments / no search results
- Custom confirm dialogs (no browser `confirm()`) for deletes
- Fully responsive: desktop sidebar layout collapses to a mobile bottom nav + floating action button
- Custom 404 page
- **Dark / light theme toggle** — persists via `localStorage`, respects system preference on first visit, no flash-of-wrong-theme on load
- **TikTok-style video posts** — when a post has an attached photo or video, it gets a floating action rail (like/comment/share) over the media; videos autoplay muted as they scroll into view and pause when they scroll out, with a tap-to-unmute control and a manual tap-to-play/pause fallback. The seed data includes 10 short sample video clips generated locally with `ffmpeg` and bundled in `public/videos/` — no external CDN dependency, so they play reliably offline and won't break if a third-party host changes or blocks access.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES6) |
| Backend | Node.js, Express.js |
| Database | SQLite (via `better-sqlite3`) |
| File uploads | `multer` (saved to `public/uploads/`) |
| Auth | `express-session` + `bcrypt` |

No frontend framework, no build step, no bundler — open the pages and they work.

---

## Folder Structure

```
social-app/
├── README.md
├── package.json
├── .env.example
├── server/
│   ├── app.js                 # Express app entry point
│   ├── helpers.js              # shared serialization/validation helpers
│   ├── db/
│   │   ├── database.js         # SQLite connection + schema
│   │   ├── database.sqlite     # the database file (generated)
│   │   └── seed.js             # demo data seeder (20 users, 50 posts, 100 comments)
│   ├── middleware/
│   │   ├── auth.js             # requireAuth guard
│   │   └── upload.js           # multer config for post media (images/videos)
│   └── routes/
│       ├── auth.js             # register / login / logout / me
│       ├── users.js            # profile, follow, followers/following, search
│       ├── posts.js            # feed, CRUD, likes, comments-on-post
│       └── comments.js         # delete comment
└── public/
    ├── css/
    │   ├── main.css             # variables, reset, typography
    │   ├── layout.css           # navbar, page grids, sidebars
    │   ├── components.css       # buttons, cards, forms, modals, avatars
    │   ├── animations.css       # keyframes & transitions
    │   └── responsive.css       # breakpoints
    ├── js/
    │   ├── utils.js             # API wrapper, toasts, time formatting, modals, emoji picker
    │   ├── main.js              # navbar, auth state, search, follow buttons
    │   ├── posts.js             # post card rendering + like/comment/edit/delete logic
    │   ├── feed.js               # homepage feed, composer (with media upload), trending, suggestions
    │   ├── auth.js               # login/register form handling
    │   └── profile.js            # profile page, edit modal, followers/following modal
    ├── uploads/                   # user-uploaded post images/videos (created at runtime)
    ├── videos/                    # bundled sample video clips used by the seed data
    └── pages/
        ├── index.html            # home feed
        ├── login.html
        ├── register.html
        ├── profile.html           # profile.html?username=<username>
        ├── post.html              # post.html?id=<postId>
        └── 404.html
```

---

## Installation

```bash
# 1. Install dependencies
npm install

# 2. (Optional) copy the env example — defaults work fine for local dev
cp .env.example .env

# 3. Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

The database is created and **automatically seeded with demo data** the first time you run the server — no extra setup step required. If you ever want to reset it, delete `server/db/database.sqlite` and restart the server (or run `npm run seed` after clearing it).

### Demo login
Any seeded user's email works, e.g.:
```
Email: ava.thompson@example.com
Password: password123
```
(All 20 seeded users share the password `password123`.)

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Port the server listens on | `3000` |
| `SESSION_SECRET` | Secret used to sign session cookies | dev fallback (change in production) |

---

## Database

SQLite, via `better-sqlite3`. Tables:

- **users** — name, username, email, hashed password, bio, location, website, avatar/cover colors
- **posts** — caption, image seed, author, timestamp
- **comments** — body, post, author, timestamp
- **likes** — unique (post, user) pairs
- **follows** — unique (follower, following) pairs

Sessions are stored in memory by `express-session` (fine for local/demo use — swap in a store like `connect-sqlite3` for production).

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Current logged-in user (or `null`) |

### Users
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/search?q=` | Search users by name/username |
| GET | `/api/users/suggestions` | Suggested users to follow (auth required) |
| GET | `/api/users/:username` | Profile + counts |
| GET | `/api/users/:username/followers` | Followers list |
| GET | `/api/users/:username/following` | Following list |
| PUT | `/api/users/me` | Update own profile (auth required) |
| PUT | `/api/users/me/password` | Change password (auth required) |
| POST | `/api/users/:username/follow` | Toggle follow (auth required) |

### Posts
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/posts?page=&limit=` | Paginated feed |
| GET | `/api/posts/trending` | Top-liked posts |
| GET | `/api/posts/user/:username` | A user's posts |
| GET | `/api/posts/:id` | Single post + its comments |
| POST | `/api/posts` | Create a post — `multipart/form-data` with fields `caption` (optional) and `media` (optional image/video file); at least one is required (auth required) |
| PUT | `/api/posts/:id` | Edit own post (auth required) |
| DELETE | `/api/posts/:id` | Delete own post (auth required) |
| POST | `/api/posts/:id/like` | Toggle like (auth required) |
| POST | `/api/posts/:id/comments` | Add a comment (auth required) |

### Comments
| Method | Endpoint | Description |
|---|---|---|
| DELETE | `/api/comments/:id` | Delete own comment (auth required) |

---

## How to Run

```bash
npm install
npm start
```
Visit `http://localhost:3000`. Register a new account or log in with any seeded demo user.

To reseed manually:
```bash
rm server/db/database.sqlite
npm run seed
```

---

## Troubleshooting

**`npm install` fails on `better-sqlite3` with a `node-gyp` / Visual Studio error (Windows)**

This happens when npm can't find a prebuilt binary for your exact Node.js version and falls back to compiling `better-sqlite3` from source, which requires the "Desktop development with C++" workload in Visual Studio. Two fixes, in order of preference:

1. **Update dependencies and reinstall** — prebuilt binaries are added for new Node releases over time. Delete `node_modules` and `package-lock.json`, then run `npm install` again:
   ```bash
   rmdir /s /q node_modules
   del package-lock.json
   npm install
   ```
2. **Use an LTS Node version** (e.g. 20 or 22 instead of a brand-new release) — prebuilds are published for LTS versions first and most reliably:
   ```bash
   nvm install 22
   nvm use 22
   npm install
   ```
   If you don't have `nvm-windows`, download an LTS installer from [nodejs.org](https://nodejs.org).

If neither works, installing the Visual Studio Build Tools ("Desktop development with C++" workload) will let `node-gyp` compile the module locally as a last resort.

---

## Future Improvements

- Notifications feed (likes/comments/new followers)
- Explore page with hashtags and category filters
- Saved/bookmarked posts
- Nested (threaded) comment replies
- Persistent session store (Redis/SQLite) for production deployments
- Rate limiting on auth endpoints
- Automated test suite (Jest + Supertest)

---

Built as a learning project — mini social platform demonstrating full-stack fundamentals: sessions, hashed auth, relational data modeling, REST APIs, and a framework-free but polished frontend.
