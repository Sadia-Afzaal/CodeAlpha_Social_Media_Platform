/* ===== Rendering ===== */
function renderPostSkeleton() {
  return `
    <div class="card skeleton-post">
      <div class="sk-row">
        <div class="skeleton sk-avatar"></div>
        <div style="flex:1">
          <div class="skeleton sk-line" style="width:40%;margin-bottom:8px"></div>
          <div class="skeleton sk-line" style="width:25%"></div>
        </div>
      </div>
      <div class="skeleton sk-line" style="width:90%;margin-bottom:8px"></div>
      <div class="skeleton sk-line" style="width:60%;margin-bottom:14px"></div>
      <div class="skeleton sk-img"></div>
    </div>
  `;
}

function renderPostCard(post, options = {}) {
  const isOwner = window.currentUser && window.currentUser.id === post.author.id;
  const showImage = options.showImage !== false;
  const isVideo = post.mediaType === 'video' && post.mediaUrl;
  const mediaSrc = post.mediaUrl || (post.imageSeed ? postImageUrl(post.imageSeed) : null);
  const hasMedia = showImage && mediaSrc;

  const actionRail = `
    <div class="media-action-rail">
      <button class="rail-btn ${post.isLiked ? 'liked' : ''}" data-like-btn>
        <span class="rail-btn-circle"><span class="heart-pop">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="${post.isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
        </span></span>
        <span class="rail-count" data-like-count>${post.likeCount}</span>
      </button>
      <button class="rail-btn" data-comment-toggle>
        <span class="rail-btn-circle"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg></span>
        <span class="rail-count" data-comment-count>${post.commentCount}</span>
      </button>
      <button class="rail-btn" data-share-post>
        <span class="rail-btn-circle"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg></span>
        <span class="rail-count">Share</span>
      </button>
    </div>
  `;

  const flatActions = `
    <div class="post-card-actions">
      <button class="icon-btn ${post.isLiked ? 'liked' : ''}" data-like-btn>
        <span class="heart-pop">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="${post.isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
        </span>
        <span data-like-count>${post.likeCount}</span>
      </button>
      <button class="icon-btn" data-comment-toggle>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
        <span data-comment-count>${post.commentCount}</span>
      </button>
      <button class="icon-btn" data-share-post>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg>
        Share
      </button>
      <span class="spacer"></span>
    </div>
  `;

  return `
    <article class="card post-card fade-in" data-post-id="${post.id}">
      <div class="post-card-header">
        <a class="post-card-author" href="/pages/profile.html?username=${encodeURIComponent(post.author.username)}">
          ${avatarHtml(post.author, 'md')}
          <div>
            <div class="post-card-author-name">${escapeHtml(post.author.name)}</div>
            <div class="post-card-author-meta">@${escapeHtml(post.author.username)} · ${timeAgo(post.createdAt)}</div>
          </div>
        </a>
        ${isOwner ? `
          <div class="dropdown">
            <button class="post-card-menu-btn" data-dropdown-trigger aria-label="Post options">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
            </button>
            <div class="dropdown-menu">
              <button data-edit-post>✏️ Edit post</button>
              <button data-delete-post class="danger">🗑️ Delete post</button>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="post-card-caption-wrap">
        <p class="post-card-caption" data-caption>${escapeHtml(post.caption)}</p>
      </div>

      ${hasMedia ? `
        <div class="post-card-image-wrap ${isVideo ? 'is-video' : ''}" ${isVideo ? 'data-video-wrap' : ''}>
          ${isVideo ? `
            <video src="${mediaSrc}" loop muted playsinline preload="metadata" data-autoplay-video></video>
            <button type="button" data-video-toggle aria-label="Play or pause video"
                    style="position:absolute;inset:0;width:100%;height:100%;background:transparent;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2;">
              <span data-play-icon style="width:60px;height:60px;border-radius:50%;background:rgba(20,20,30,0.5);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;color:white;transition:opacity 0.15s ease;">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
              </span>
              <span data-video-error style="display:none;color:white;font-size:13px;font-weight:600;background:rgba(20,20,30,0.6);padding:10px 16px;border-radius:10px;">
                Video unavailable — check your connection
              </span>
            </button>
            <button class="media-mute-btn" data-mute-toggle aria-label="Toggle sound" style="z-index:3">
              <svg class="icon-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
              <svg class="icon-unmuted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>
            </button>
          ` : `
            <img loading="lazy" src="${mediaSrc}" alt="Post image" onload="this.classList.add('loaded')">
          `}
          ${actionRail}
        </div>
      ` : flatActions}

      <div class="comments-section" data-comments-section>
        <div data-comments-list></div>
        ${window.currentUser ? `
          <form class="comment-form" data-comment-form>
            <input type="text" placeholder="Add a comment…" maxlength="300" data-comment-input required>
            <button type="submit" class="btn btn-primary btn-sm">Post</button>
          </form>
        ` : `<p class="text-tertiary" style="font-size:13px;padding-top:6px">
              <a href="/pages/login.html" style="color:var(--color-primary);font-weight:600">Log in</a> to comment.
            </p>`}
      </div>
    </article>
  `;
}

function renderComment(c) {
  const isOwner = window.currentUser && window.currentUser.id === c.author.id;
  return `
    <div class="comment-item" data-comment-id="${c.id}">
      <a href="/pages/profile.html?username=${encodeURIComponent(c.author.username)}">${avatarHtml(c.author, 'sm')}</a>
      <div class="comment-bubble">
        <div>
          <a class="comment-author" href="/pages/profile.html?username=${encodeURIComponent(c.author.username)}">${escapeHtml(c.author.name)}</a>
          <span class="comment-text">${escapeHtml(c.body)}</span>
        </div>
        <div class="comment-meta">
          <span>${timeAgo(c.createdAt)}</span>
          ${isOwner ? `<button data-delete-comment>Delete</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

/* ===== Interaction (event delegation, wired once globally) ===== */
function findPostCard(el) {
  return el.closest('[data-post-id]');
}

async function handleLikeClick(btn) {
  if (!requireLogin('like posts')) return;
  const card = findPostCard(btn);
  const postId = card.dataset.postId;
  const countEl = card.querySelector('[data-like-count]');
  const wasLiked = btn.classList.contains('liked');

  // optimistic update
  btn.classList.toggle('liked');
  countEl.textContent = parseInt(countEl.textContent) + (wasLiked ? -1 : 1);
  card.querySelector('.heart-pop').classList.remove('animate');
  void card.querySelector('.heart-pop').offsetWidth;
  card.querySelector('.heart-pop').classList.add('animate');

  try {
    const { liked, likeCount } = await api.post(`/api/posts/${postId}/like`);
    countEl.textContent = likeCount;
    btn.classList.toggle('liked', liked);
  } catch (e) {
    // revert on failure
    btn.classList.toggle('liked', wasLiked);
    countEl.textContent = parseInt(countEl.textContent) + (wasLiked ? 1 : -1);
    showToast(e.message || 'Could not update like.', 'error');
  }
}

async function handleCommentToggle(btn) {
  const card = findPostCard(btn);
  const section = card.querySelector('[data-comments-section]');
  section.classList.toggle('open');
  if (section.classList.contains('open') && !section.dataset.loaded) {
    const list = section.querySelector('[data-comments-list]');
    list.innerHTML = `<div style="padding:10px 0"><span class="spinner dark"></span></div>`;
    try {
      const { comments } = await api.get(`/api/posts/${card.dataset.postId}`);
      section.dataset.loaded = '1';
      list.innerHTML = comments.length
        ? comments.map(renderComment).join('')
        : `<p class="text-tertiary" style="font-size:13px;padding:6px 0">No comments yet — be the first!</p>`;
    } catch (e) {
      list.innerHTML = `<p class="text-tertiary" style="font-size:13px">Couldn't load comments.</p>`;
    }
  }
}

async function handleCommentSubmit(form) {
  if (!requireLogin('comment')) return;
  const card = findPostCard(form);
  const input = form.querySelector('[data-comment-input]');
  const body = input.value.trim();
  if (!body) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { comment } = await api.post(`/api/posts/${card.dataset.postId}/comments`, { body });
    const list = card.querySelector('[data-comments-list]');
    const emptyMsg = list.querySelector('.text-tertiary');
    if (emptyMsg) emptyMsg.remove();
    list.insertAdjacentHTML('beforeend', renderComment(comment));
    input.value = '';
    const countEl = card.querySelector('[data-comment-count]');
    countEl.textContent = parseInt(countEl.textContent) + 1;
  } catch (e) {
    showToast(e.message || 'Could not post comment.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleDeleteComment(btn) {
  const commentEl = btn.closest('[data-comment-id]');
  const card = findPostCard(btn);
  const confirmed = await confirmDialog({
    title: 'Delete comment?',
    message: 'This comment will be permanently removed.',
    confirmLabel: 'Delete'
  });
  if (!confirmed) return;
  try {
    await api.delete(`/api/comments/${commentEl.dataset.commentId}`);
    commentEl.remove();
    const countEl = card.querySelector('[data-comment-count]');
    countEl.textContent = Math.max(0, parseInt(countEl.textContent) - 1);
    showToast('Comment deleted.', 'success');
  } catch (e) {
    showToast(e.message || 'Could not delete comment.', 'error');
  }
}

async function handleDeletePost(btn) {
  const card = findPostCard(btn);
  const confirmed = await confirmDialog({
    title: 'Delete post?',
    message: 'This action cannot be undone. Your post and its comments will be removed permanently.',
    confirmLabel: 'Delete post'
  });
  if (!confirmed) return;
  try {
    await api.delete(`/api/posts/${card.dataset.postId}`);
    const video = card.querySelector('video[data-autoplay-video]');
    if (video && mediaObserver) mediaObserver.unobserve(video);
    card.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.97)';
    setTimeout(() => {
      card.remove();
      maybeShowEmptyState();
    }, 250);
    showToast('Post deleted.', 'success');
  } catch (e) {
    showToast(e.message || 'Could not delete post.', 'error');
  }
}

function handleEditPost(btn) {
  const card = findPostCard(btn);
  const captionEl = card.querySelector('[data-caption]');
  if (card.querySelector('[data-edit-form]')) return;

  const original = captionEl.textContent;
  const wrap = card.querySelector('.post-card-caption-wrap');
  captionEl.style.display = 'none';
  wrap.insertAdjacentHTML('beforeend', `
    <form data-edit-form style="margin-bottom:6px">
      <textarea class="form-textarea" style="min-height:70px" maxlength="500">${escapeHtml(original)}</textarea>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button type="submit" class="btn btn-primary btn-sm">Save</button>
        <button type="button" class="btn btn-secondary btn-sm" data-cancel-edit>Cancel</button>
      </div>
    </form>
  `);

  const form = wrap.querySelector('[data-edit-form]');
  form.querySelector('[data-cancel-edit]').addEventListener('click', () => {
    form.remove();
    captionEl.style.display = '';
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newCaption = form.querySelector('textarea').value.trim();
    if (!newCaption) return showToast('Caption cannot be empty.', 'error');
    try {
      await api.put(`/api/posts/${card.dataset.postId}`, { caption: newCaption });
      captionEl.textContent = newCaption;
      form.remove();
      captionEl.style.display = '';
      showToast('Post updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update post.', 'error');
    }
  });
}

function handleSharePost(btn) {
  const card = findPostCard(btn);
  const url = `${window.location.origin}/pages/post.html?id=${card.dataset.postId}`;
  navigator.clipboard?.writeText(url).then(() => {
    showToast('Post link copied to clipboard!', 'success');
  }).catch(() => {
    showToast(url, 'default');
  });
}

function maybeShowEmptyState() {
  const container = document.querySelector('[data-feed-list]') || document.querySelector('[data-posts-container]');
  if (container && container.children.length === 0 && typeof window.onFeedEmpty === 'function') {
    window.onFeedEmpty();
  }
}

/* ===== Video autoplay-on-scroll (TikTok-style) ===== */
let mediaObserver = null;
function getMediaObserver() {
  if (mediaObserver) return mediaObserver;
  mediaObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const video = entry.target;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, { threshold: [0, 0.6, 1] });
  return mediaObserver;
}

function wireMediaObservers(root = document) {
  const observer = getMediaObserver();
  root.querySelectorAll('video[data-autoplay-video]:not([data-observed])').forEach(video => {
    video.dataset.observed = '1';
    observer.observe(video);

    const wrap = video.closest('[data-video-wrap]');
    const playIcon = wrap?.querySelector('[data-play-icon]');
    const errorLabel = wrap?.querySelector('[data-video-error]');

    const showPlayIcon = () => { if (playIcon) playIcon.style.opacity = '1'; };
    const hidePlayIcon = () => { if (playIcon) playIcon.style.opacity = '0'; };

    video.addEventListener('play', hidePlayIcon);
    video.addEventListener('pause', showPlayIcon);
    video.addEventListener('waiting', showPlayIcon);
    video.addEventListener('error', () => {
      if (playIcon) playIcon.style.display = 'none';
      if (errorLabel) errorLabel.style.display = 'block';
    });
    showPlayIcon(); // starts paused until the observer or a tap starts it
  });
}

function handleVideoToggle(btn) {
  const wrap = btn.closest('[data-video-wrap]');
  const video = wrap?.querySelector('video');
  if (!video) return;
  if (video.paused || video.ended) {
    video.play().catch(() => {
      const errorLabel = wrap.querySelector('[data-video-error]');
      const playIcon = wrap.querySelector('[data-play-icon]');
      if (errorLabel) { errorLabel.style.display = 'block'; }
      if (playIcon) { playIcon.style.display = 'none'; }
    });
  } else {
    video.pause();
  }
}

function handleMuteToggle(btn) {
  const wrap = btn.closest('.post-card-image-wrap');
  const video = wrap.querySelector('video');
  if (!video) return;
  video.muted = !video.muted;
  wrap.querySelector('.icon-muted').style.display = video.muted ? '' : 'none';
  wrap.querySelector('.icon-unmuted').style.display = video.muted ? 'none' : '';
}

/* Global delegated listeners — wired once */
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-like-btn]')) handleLikeClick(e.target.closest('[data-like-btn]'));
  else if (e.target.closest('[data-comment-toggle]')) handleCommentToggle(e.target.closest('[data-comment-toggle]'));
  else if (e.target.closest('[data-delete-comment]')) handleDeleteComment(e.target.closest('[data-delete-comment]'));
  else if (e.target.closest('[data-delete-post]')) handleDeletePost(e.target.closest('[data-delete-post]'));
  else if (e.target.closest('[data-edit-post]')) handleEditPost(e.target.closest('[data-edit-post]'));
  else if (e.target.closest('[data-share-post]')) handleSharePost(e.target.closest('[data-share-post]'));
  else if (e.target.closest('[data-mute-toggle]')) handleMuteToggle(e.target.closest('[data-mute-toggle]'));
  else if (e.target.closest('[data-video-toggle]')) handleVideoToggle(e.target.closest('[data-video-toggle]'));
});

document.addEventListener('submit', (e) => {
  if (e.target.matches('[data-comment-form]')) {
    e.preventDefault();
    handleCommentSubmit(e.target);
  }
});
