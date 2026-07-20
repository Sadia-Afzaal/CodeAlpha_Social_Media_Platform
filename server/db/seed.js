const bcrypt = require('bcrypt');
const { db } = require('./database');

const names = [
  'Ava Thompson', 'Liam Carter', 'Sophia Reyes', 'Noah Bennett', 'Isabella Cruz',
  'Mason Ford', 'Mia Alvarez', 'Ethan Brooks', 'Amelia Ross', 'Lucas Bailey',
  'Harper Diaz', 'Elijah Stone', 'Ella Morgan', 'James Coleman', 'Grace Fisher',
  'Benjamin Ward', 'Chloe Sanders', 'Henry Powell', 'Zoe Simmons', 'Daniel Hayes'
];

const colors = ['#6C5CE7', '#00B894', '#0984E3', '#E17055', '#FD79A8', '#FDCB6E', '#00CEC9', '#D63031'];

const bios = [
  'Coffee first, code second. Building things on the internet.',
  'Photographer chasing golden hour. Based in the city, dreaming of the coast.',
  'Product designer who loves clean interfaces and weird fonts.',
  'Full-time dreamer, part-time realist. Sharing my journey here.',
  'Runner, reader, occasional overthinker.',
  'Making things that make people smile.',
  'Traveling one city at a time. Currently: unpacking.',
  'Music is my love language. Second is good food.',
  'Trying to leave things better than I found them.',
  'Small business owner. Big dreams. Bigger coffee.'
];

const captions = [
  'Sunset hit different tonight 🌅',
  'New project just dropped — feeling proud of this one.',
  'Weekend hike, zero regrets, all the blisters.',
  'Coffee shop coding session. Productive kind of day.',
  'Finally organized my workspace and I feel like a new person.',
  'Throwback to the best trip of the summer.',
  'Small wins count too. Celebrating today.',
  'Rainy days are made for good books.',
  'Tried a new recipe tonight, would 10/10 make again.',
  'Studio session ran late but it was worth it.',
  'Nothing beats a walk with good music and no destination.',
  'Grateful for this little community I get to build here.',
  'Working on something exciting, can\'t wait to share more soon.',
  'Sometimes the simple moments are the best ones.',
  'New city, same energy. Loving this adventure.'
];

const commentBodies = [
  'This is amazing!', 'Love this so much 😍', 'Absolutely stunning',
  'Great work as always', 'This made my day', 'So proud of you!',
  'Where was this taken?', 'Need this recipe asap', 'Goals honestly',
  'Can relate to this so much', 'Keep it up 🔥', 'This is beautiful',
  'Saving this for later', 'Well deserved!', 'You always inspire me'
];

// Locally-bundled sample videos (public/videos/), generated once with ffmpeg.
// Served from our own server instead of an external CDN, so the feed always
// has playable video content with no dependency on a third-party host.
const videoUrls = [
  '/videos/clip1.mp4',
  '/videos/clip2.mp4',
  '/videos/clip3.mp4',
  '/videos/clip4.mp4',
  '/videos/clip5.mp4',
  '/videos/clip6.mp4',
  '/videos/clip7.mp4',
  '/videos/clip8.mp4'
];

const videoCaptions = [
  'Shot this over the weekend, still can\'t believe how it turned out 🎬',
  'A little something I put together — full sound on for this one 🔊',
  'Behind the scenes of today\'s shoot. More coming soon!',
  'This clip lives in my head rent free 😂',
  'POV: it\'s Friday and the weekend just started',
  'Testing out the new camera setup, thoughts?',
  'Couldn\'t stop laughing while filming this one',
  'Quick edit from this morning — turn your sound on',
  'Saving this moment forever',
  'When the vibe is just right 🎥'
];

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function seed() {
  const existing = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (existing.c > 0) {
    console.log('Database already seeded. Skipping.');
    return;
  }

  console.log('Seeding database...');
  const passwordHash = bcrypt.hashSync('password123', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (name, username, email, password, bio, location, website, avatar_color, cover_color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const userIds = [];
  names.forEach((name, i) => {
    const username = name.toLowerCase().replace(' ', '.') + (i > 0 ? '' : '');
    const email = `${username}@example.com`;
    const info = insertUser.run(
      name, username, email, passwordHash,
      rand(bios), rand(['New York, NY', 'Austin, TX', 'Seattle, WA', 'Lahore, PK', 'Gujrat, PK', 'London, UK', 'Toronto, CA', '']),
      Math.random() > 0.5 ? `https://${username}.dev` : '',
      rand(colors), rand(colors)
    );
    userIds.push(info.lastInsertRowid);
  });

  const insertPost = db.prepare(`
    INSERT INTO posts (user_id, caption, image_seed, media_path, media_type, created_at) VALUES (?, ?, ?, ?, ?, ?)
  `);
  const postIds = [];
  for (let i = 0; i < 50; i++) {
    const userId = rand(userIds);
    const daysAgo = randInt(0, 20);
    const createdAt = new Date(Date.now() - daysAgo * 86400000 - randInt(0, 80000) * 1000).toISOString();
    const info = insertPost.run(userId, rand(captions), `seed-${i}-${randInt(1, 999)}`, null, 'image', createdAt);
    postIds.push(info.lastInsertRowid);
  }

  // Video posts, so the feed feels real from the first run (not just images).
  // Cycle through the local clips so post count (10) can exceed file count.
  const VIDEO_POST_COUNT = 10;
  for (let i = 0; i < VIDEO_POST_COUNT; i++) {
    const userId = rand(userIds);
    const daysAgo = randInt(0, 15);
    const createdAt = new Date(Date.now() - daysAgo * 86400000 - randInt(0, 80000) * 1000).toISOString();
    const url = videoUrls[i % videoUrls.length];
    const info = insertPost.run(userId, videoCaptions[i % videoCaptions.length], null, url, 'video', createdAt);
    postIds.push(info.lastInsertRowid);
  }

  const insertComment = db.prepare(`
    INSERT INTO comments (post_id, user_id, body, created_at) VALUES (?, ?, ?, ?)
  `);
  for (let i = 0; i < 100; i++) {
    const postId = rand(postIds);
    const userId = rand(userIds);
    const daysAgo = randInt(0, 19);
    const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString();
    insertComment.run(postId, userId, rand(commentBodies), createdAt);
  }

  const insertLike = db.prepare(`
    INSERT OR IGNORE INTO likes (post_id, user_id) VALUES (?, ?)
  `);
  postIds.forEach(postId => {
    const likeCount = randInt(0, 12);
    const likers = new Set();
    while (likers.size < likeCount) likers.add(rand(userIds));
    likers.forEach(uid => insertLike.run(postId, uid));
  });

  const insertFollow = db.prepare(`
    INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)
  `);
  userIds.forEach(uid => {
    const followCount = randInt(2, 8);
    const following = new Set();
    while (following.size < followCount) {
      const target = rand(userIds);
      if (target !== uid) following.add(target);
    }
    following.forEach(fid => insertFollow.run(uid, fid));
  });

  console.log(`Seeded ${userIds.length} users, ${postIds.length} posts (${VIDEO_POST_COUNT} videos), 100 comments, likes & follows.`);
  console.log('Demo login: any seeded email (e.g. ava.thompson@example.com) / password: password123');
}

module.exports = { seed };

// Allow running directly via `npm run seed` / `node server/db/seed.js`
if (require.main === module) {
  seed();
}
