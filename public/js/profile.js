let profileUsername = null;
let profileUserCache = null;

async function initProfilePage() {
  profileUsername = getQueryParam('username');
  if (!profileUsername) {
    if (!window.currentUser) {
      setTimeout(initProfilePage, 150);
      return;
    }
    profileUsername = window.currentUser.username;
  }

  await loadProfile();
  wireProfileTabs();
  wireEditProfile();
  wireFollowersModal();
}

async function loadProfile() {
  const root = document.getElementById('profileRoot');
  try {
    const { user } = await api.get(`/api/users/${encodeURIComponent(profileUsername)}`);
    profileUserCache = user;
    renderProfileHeader(user);
    loadProfilePosts(user.username);
  } catch (e) {
    root.innerHTML = `
      <div class="empty-state card">
        <h3>User not found</h3>
        <p>The profile "@${escapeHtml(profileUsername)}" doesn't exist.</p>
        <a href="/pages/index.html" class="btn btn-primary btn-sm" style="margin-top:14px">Back to feed</a>
      </div>
    `;
  }
}

function renderProfileHeader(user) {
  const isOwnProfile = window.currentUser && window.currentUser.username === user.username;
  document.title = `${user.name} (@${user.username}) · Mini Social`;

  document.getElementById('profileHeaderSlot').innerHTML = `
    <div class="profile-cover fade-in" style="background:linear-gradient(135deg, ${user.coverColor || user.cover_color}, ${user.avatarColor || user.avatar_color})"></div>
    <div class="profile-header fade-in">
      <span class="avatar avatar-xl" style="background:${user.avatarColor || user.avatar_color}">${escapeHtml(initials(user.name))}</span>
      <div class="profile-header-info">
        <h2>${escapeHtml(user.name)}</h2>
        <div class="text-tertiary" style="font-size:14px">@${escapeHtml(user.username)}</div>
      </div>
      <div>
        ${isOwnProfile
          ? `<button class="btn btn-outline btn-sm" id="editProfileBtn">Edit profile</button>`
          : followButtonHtml(user)}
      </div>
    </div>

    ${user.bio ? `<p style="padding:0 8px;margin-top:14px;font-size:14.5px;line-height:1.5">${escapeHtml(user.bio)}</p>` : ''}

    <div class="profile-meta-row">
      ${user.location ? `<span>📍 ${escapeHtml(user.location)}</span>` : ''}
      ${user.website ? `<span>🔗 <a href="${escapeHtml(user.website)}" target="_blank" rel="noopener" style="color:var(--color-primary)">${escapeHtml(user.website.replace(/^https?:\/\//, ''))}</a></span>` : ''}
      <span>📅 Joined ${new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
    </div>

    <div class="profile-stats">
      <div class="profile-stat"><strong>${user.postsCount}</strong><span>Posts</span></div>
      <div class="profile-stat" data-open-modal="followers"><strong>${user.followers}</strong><span>Followers</span></div>
      <div class="profile-stat" data-open-modal="following"><strong>${user.following}</strong><span>Following</span></div>
    </div>
  `;

  if (isOwnProfile) {
    document.getElementById('editProfileBtn').addEventListener('click', () => openEditProfileModal(user));
  }
  attachRippleToAll('#editProfileBtn');
}

async function loadProfilePosts(username) {
  const grid = document.getElementById('profilePostsGrid');
  grid.innerHTML = Array.from({ length: 6 }).map(() => `<div class="skeleton posts-grid-item"></div>`).join('');

  try {
    const { posts } = await api.get(`/api/posts/user/${encodeURIComponent(username)}`);
    if (posts.length === 0) {
      grid.outerHTML = `
        <div class="empty-state card" id="profilePostsGrid">
          <div class="empty-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          </div>
          <h3>No posts yet</h3>
          <p>${escapeHtml(username)} hasn't shared anything yet.</p>
        </div>
      `;
      return;
    }
    grid.className = 'posts-grid stagger';
    grid.innerHTML = posts.map(p => `
      <a class="posts-grid-item" href="/pages/post.html?id=${p.id}">
        ${postThumbHtml(p)}
      </a>
    `).join('');
  } catch (e) {
    grid.innerHTML = `<p class="text-tertiary">Couldn't load posts.</p>`;
  }
}

function wireProfileTabs() {
  document.querySelectorAll('.profile-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });
}

/* ===== Edit profile modal ===== */
function wireEditProfile() {
  const form = document.getElementById('editProfileForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    setButtonLoading(btn, true);
    try {
      const { user } = await api.put('/api/users/me', {
        name: form.name.value.trim(),
        bio: form.bio.value.trim(),
        location: form.location.value.trim(),
        website: form.website.value.trim()
      });
      window.currentUser = { ...window.currentUser, ...user };
      closeModal('editProfileModal');
      showToast('Profile updated!', 'success');
      loadProfile();
      initNavbar();
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setButtonLoading(btn, false, 'Save changes');
    }
  });

  const pwForm = document.getElementById('changePasswordForm');
  if (pwForm) {
    pwForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = pwForm.querySelector('button[type="submit"]');
      if (pwForm.newPassword.value !== pwForm.confirmNewPassword.value) {
        return showToast('New passwords do not match.', 'error');
      }
      setButtonLoading(btn, true);
      try {
        await api.put('/api/users/me/password', {
          currentPassword: pwForm.currentPassword.value,
          newPassword: pwForm.newPassword.value
        });
        showToast('Password changed successfully.', 'success');
        pwForm.reset();
      } catch (err) {
        showToast(err.message || 'Could not change password.', 'error');
      } finally {
        setButtonLoading(btn, false, 'Update password');
      }
    });
  }
}

function openEditProfileModal(user) {
  const form = document.getElementById('editProfileForm');
  form.name.value = user.name || '';
  form.bio.value = user.bio || '';
  form.location.value = user.location || '';
  form.website.value = user.website || '';
  openModal('editProfileModal');
}

/* ===== Followers / Following modal ===== */
function wireFollowersModal() {
  document.addEventListener('click', async (e) => {
    const trigger = e.target.closest('[data-open-modal]');
    if (!trigger) return;
    const type = trigger.dataset.openModal;
    const title = type === 'followers' ? 'Followers' : 'Following';
    document.getElementById('userListModalTitle').textContent = title;
    const body = document.getElementById('userListModalBody');
    body.innerHTML = `<div style="padding:20px 0;text-align:center"><span class="spinner dark"></span></div>`;
    openModal('userListModal');

    try {
      const { users } = await api.get(`/api/users/${encodeURIComponent(profileUsername)}/${type}`);
      body.innerHTML = users.length ? users.map(u => `
        <div class="user-row">
          <a href="/pages/profile.html?username=${encodeURIComponent(u.username)}">${avatarHtml(u, 'sm')}</a>
          <div class="user-row-info">
            <a class="user-row-name" href="/pages/profile.html?username=${encodeURIComponent(u.username)}">${escapeHtml(u.name)}</a>
            <div class="user-row-handle">@${escapeHtml(u.username)}</div>
          </div>
          ${followButtonHtml(u)}
        </div>
      `).join('') : `<div class="modal-list-empty">No ${title.toLowerCase()} yet.</div>`;
    } catch (e2) {
      body.innerHTML = `<div class="modal-list-empty">Couldn't load this list.</div>`;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('profileRoot')) {
    setTimeout(initProfilePage, 60);
  }
});
