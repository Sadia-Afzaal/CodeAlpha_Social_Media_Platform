let feedPage = 1;
let feedLoading = false;
let feedHasMore = true;

async function initFeedPage() {
  renderComposer();
  await loadFeed();
  await loadTrending();
  await loadSuggestions();
  initInfiniteScroll();

  const loadMoreBtn = document.getElementById('loadMoreBtn');
  if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => loadFeed());

  if (window.location.hash === '#compose') {
    setTimeout(() => document.getElementById('composerTextarea')?.focus(), 300);
  }
}

let composerFile = null;

function renderComposer() {
  const el = document.getElementById('composerSlot');
  if (!el) return;

  if (!window.currentUser) {
    // wait for navbar init to know auth state
    setTimeout(() => renderComposer(), 150);
    return;
  }

  composerFile = null;
  el.innerHTML = `
    <div class="card panel composer-card">
      <div class="composer">
        ${avatarHtml(window.currentUser, 'md')}
        <div class="composer-body">
          <textarea id="composerTextarea" placeholder="What's on your mind, ${escapeHtml(window.currentUser.name.split(' ')[0])}?" maxlength="500"></textarea>
          <div id="composerMediaPreview"></div>
          <input type="file" id="composerFileInput" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,video/quicktime" style="display:none">
          <div class="composer-footer">
            <div class="composer-tools">
              <button type="button" id="composerImageBtn" title="Add photo or video">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
              </button>
              <button type="button" id="composerEmojiBtn" data-emoji-id="composer" title="Add emoji">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
              </button>
            </div>
            <button class="btn btn-primary btn-sm" id="composerSubmitBtn">Post</button>
          </div>
        </div>
      </div>
    </div>
  `;
  attachRippleToAll('#composerSubmitBtn');
  document.getElementById('composerSubmitBtn').addEventListener('click', submitComposer);

  const fileInput = document.getElementById('composerFileInput');
  document.getElementById('composerImageBtn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      showToast('File is too large (max 25MB).', 'error');
      fileInput.value = '';
      return;
    }
    composerFile = file;
    renderComposerMediaPreview(file);
  });

  document.getElementById('composerEmojiBtn').addEventListener('click', (e) => {
    toggleEmojiPicker(e.currentTarget, (emoji) => {
      insertAtCursor(document.getElementById('composerTextarea'), emoji);
    });
  });
}

function renderComposerMediaPreview(file) {
  const wrap = document.getElementById('composerMediaPreview');
  const url = URL.createObjectURL(file);
  const isVideo = file.type.startsWith('video');
  wrap.innerHTML = `
    <div class="composer-media-preview">
      ${isVideo ? `<video src="${url}" controls></video>` : `<img src="${url}" alt="Preview">`}
      <button type="button" class="composer-media-remove" id="composerMediaRemoveBtn" aria-label="Remove media">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
  `;
  document.getElementById('composerMediaRemoveBtn').addEventListener('click', () => {
    composerFile = null;
    document.getElementById('composerFileInput').value = '';
    wrap.innerHTML = '';
  });
}

async function submitComposer() {
  const textarea = document.getElementById('composerTextarea');
  const caption = textarea.value.trim();
  if (!caption && !composerFile) return showToast('Write something or attach a photo/video.', 'error');

  const btn = document.getElementById('composerSubmitBtn');
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span>`;

  try {
    const formData = new FormData();
    formData.append('caption', caption);
    if (composerFile) formData.append('media', composerFile);

    const { post } = await api.postForm('/api/posts', formData);
    textarea.value = '';
    composerFile = null;
    document.getElementById('composerFileInput').value = '';
    document.getElementById('composerMediaPreview').innerHTML = '';
    const list = document.querySelector('[data-feed-list]');
    list.insertAdjacentHTML('afterbegin', renderPostCard(post));
    document.querySelector('.empty-state')?.remove();
    wireMediaObservers(list);
    showToast('Post published!', 'success');
  } catch (e) {
    showToast(e.message || 'Could not publish post.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Post';
  }
}

async function loadFeed() {
  if (feedLoading || !feedHasMore) return;
  feedLoading = true;
  const list = document.querySelector('[data-feed-list]');
  const loadMoreWrap = document.getElementById('loadMoreWrap');

  if (feedPage === 1) {
    list.innerHTML = renderPostSkeleton() + renderPostSkeleton();
  } else if (loadMoreWrap) {
    loadMoreWrap.querySelector('button').innerHTML = `<span class="spinner dark"></span>`;
  }

  try {
    const { posts, hasMore } = await api.get(`/api/posts?page=${feedPage}&limit=6`);
    if (feedPage === 1) list.innerHTML = '';

    if (posts.length === 0 && feedPage === 1) {
      list.innerHTML = `
        <div class="empty-state card">
          <div class="empty-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14l-4-3H6a2 2 0 0 1-2-2z"/></svg>
          </div>
          <h3>No posts yet</h3>
          <p>Be the first to share something with the community.</p>
        </div>
      `;
    } else {
      list.insertAdjacentHTML('beforeend', posts.map(p => renderPostCard(p)).join(''));
    }

    wireMediaObservers(list);

    feedHasMore = hasMore;
    feedPage += 1;

    if (loadMoreWrap) {
      loadMoreWrap.style.display = feedHasMore ? 'flex' : 'none';
      const btn = loadMoreWrap.querySelector('button');
      if (btn) btn.innerHTML = 'Load more';
    }
  } catch (e) {
    list.innerHTML = `<div class="empty-state card"><h3>Couldn't load the feed</h3><p>${escapeHtml(e.message || '')}</p></div>`;
  } finally {
    feedLoading = false;
  }
}

function initInfiniteScroll() {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const scrollBottom = window.innerHeight + window.scrollY;
      if (scrollBottom >= document.body.offsetHeight - 600) {
        loadFeed();
      }
      ticking = false;
    });
  });
}

async function loadTrending() {
  const el = document.getElementById('trendingList');
  if (!el) return;
  try {
    const { posts } = await api.get('/api/posts/trending');
    if (posts.length === 0) {
      el.innerHTML = `<p class="text-tertiary" style="font-size:13px">Nothing trending yet.</p>`;
      return;
    }
    el.innerHTML = posts.slice(0, 5).map(p => `
      <a class="user-row" href="/pages/post.html?id=${p.id}">
        <span class="avatar avatar-sm" style="background:${p.author.avatarColor}">${escapeHtml(initials(p.author.name))}</span>
        <div class="user-row-info">
          <div class="user-row-name" style="font-weight:600">${escapeHtml(p.caption.slice(0, 38))}${p.caption.length > 38 ? '…' : ''}</div>
          <div class="user-row-handle">❤️ ${p.likeCount} · 💬 ${p.commentCount}</div>
        </div>
      </a>
    `).join('');
  } catch (e) {
    el.innerHTML = `<p class="text-tertiary" style="font-size:13px">Couldn't load trending posts.</p>`;
  }
}

async function loadSuggestions() {
  const el = document.getElementById('suggestionsList');
  if (!el) return;
  if (!window.currentUser) {
    setTimeout(loadSuggestions, 150);
    return;
  }
  try {
    const { users } = await api.get('/api/users/suggestions');
    if (users.length === 0) {
      el.innerHTML = `<p class="text-tertiary" style="font-size:13px">You're following everyone already!</p>`;
      return;
    }
    el.innerHTML = users.map(u => `
      <div class="user-row">
        <a href="/pages/profile.html?username=${encodeURIComponent(u.username)}">${avatarHtml(u, 'sm')}</a>
        <div class="user-row-info">
          <a class="user-row-name" href="/pages/profile.html?username=${encodeURIComponent(u.username)}">${escapeHtml(u.name)}</a>
          <div class="user-row-handle">@${escapeHtml(u.username)}</div>
        </div>
        ${followButtonHtml(u)}
      </div>
    `).join('');
  } catch (e) {
    el.innerHTML = `<p class="text-tertiary" style="font-size:13px">Couldn't load suggestions.</p>`;
  }
}

document.addEventListener('follow-changed', (e) => {
  if (e.detail.following) {
    const row = document.querySelector(`#suggestionsList [data-username="${CSS.escape(e.detail.username)}"]`)?.closest('.user-row');
    if (row) {
      row.style.transition = 'opacity 0.3s ease';
      row.style.opacity = '0';
      setTimeout(() => { row.remove(); loadSuggestions(); }, 300);
    }
  }
});

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('[data-feed-list]')) {
    setTimeout(initFeedPage, 60);
  }
});
