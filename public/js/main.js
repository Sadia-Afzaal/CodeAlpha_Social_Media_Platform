window.currentUser = null;

async function initNavbar() {
  try {
    const { user } = await api.get('/api/auth/me');
    window.currentUser = user;
  } catch (e) {
    window.currentUser = null;
  }

  const navAuth = document.getElementById('navAuthSlot');
  if (navAuth) {
    if (window.currentUser) {
      navAuth.innerHTML = `
        <button class="navbar-icon-btn" id="createPostNavBtn" title="Create post" aria-label="Create post">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
        <a class="navbar-avatar-link" href="/pages/profile.html?username=${encodeURIComponent(window.currentUser.username)}">
          ${avatarHtml(window.currentUser, 'sm')}
        </a>
        <button class="navbar-icon-btn" id="logoutBtn" title="Log out" aria-label="Log out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      `;
      document.getElementById('logoutBtn').addEventListener('click', handleLogout);
      const createBtn = document.getElementById('createPostNavBtn');
      if (createBtn) {
        createBtn.addEventListener('click', () => {
          if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
            document.getElementById('composerTextarea')?.focus();
            document.getElementById('composerTextarea')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else {
            window.location.href = '/pages/index.html#compose';
          }
        });
      }
    } else {
      navAuth.innerHTML = `
        <a href="/pages/login.html" class="btn btn-outline btn-sm">Log in</a>
        <a href="/pages/register.html" class="btn btn-primary btn-sm">Sign up</a>
      `;
    }
  }

  markActiveNav();
  attachRippleToAll('.btn');
}

async function handleLogout() {
  try {
    await api.post('/api/auth/logout');
    showToast('Logged out. See you soon!', 'success');
    setTimeout(() => window.location.href = '/pages/index.html', 500);
  } catch (e) {
    showToast('Could not log out. Try again.', 'error');
  }
}

function markActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.sidebar-nav-link, .mobile-nav a').forEach(link => {
    const href = link.getAttribute('href') || '';
    if (href && path.endsWith(href.split('/').pop())) {
      link.classList.add('active');
    }
  });
}

/* ===== Navbar search ===== */
function initNavSearch() {
  const input = document.getElementById('navSearchInput');
  const resultsBox = document.getElementById('navSearchResults');
  if (!input || !resultsBox) return;

  const runSearch = debounce(async () => {
    const q = input.value.trim();
    if (!q) {
      resultsBox.classList.remove('open');
      resultsBox.innerHTML = '';
      return;
    }
    try {
      const { users } = await api.get(`/api/users/search?q=${encodeURIComponent(q)}`);
      if (users.length === 0) {
        resultsBox.innerHTML = `<div class="modal-list-empty">No users found for "${escapeHtml(q)}"</div>`;
      } else {
        resultsBox.innerHTML = users.map(u => `
          <a class="search-result-item" href="/pages/profile.html?username=${encodeURIComponent(u.username)}">
            ${avatarHtml(u, 'sm')}
            <div class="user-row-info">
              <div class="user-row-name">${escapeHtml(u.name)}</div>
              <div class="user-row-handle">@${escapeHtml(u.username)}</div>
            </div>
          </a>
        `).join('');
      }
      resultsBox.classList.add('open');
    } catch (e) {
      resultsBox.classList.remove('open');
    }
  }, 280);

  input.addEventListener('input', runSearch);
  input.addEventListener('focus', () => { if (input.value.trim()) resultsBox.classList.add('open'); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.navbar-search')) resultsBox.classList.remove('open');
  });
}

/* Guard helper for actions that require auth */
function requireLogin(actionLabel = 'do that') {
  if (window.currentUser) return true;
  showToast(`Please log in to ${actionLabel}.`, 'error');
  setTimeout(() => window.location.href = '/pages/login.html', 900);
  return false;
}

/* Global dropdown-menu delegation (post options menus) */
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-dropdown-trigger]');
  document.querySelectorAll('.dropdown-menu.open').forEach(menu => {
    if (!trigger || menu !== trigger.parentElement.querySelector('.dropdown-menu')) {
      menu.classList.remove('open');
    }
  });
  if (trigger) {
    const menu = trigger.parentElement.querySelector('.dropdown-menu');
    if (menu) menu.classList.toggle('open');
  }
});

/* ===== Follow button (used on profile page, suggestions, followers/following lists) ===== */
function followButtonHtml(user) {
  if (window.currentUser && window.currentUser.username === user.username) return '';
  const following = !!user.isFollowing;
  return `
    <button class="btn btn-sm ${following ? 'btn-following' : 'btn-primary'}" data-follow-btn data-username="${escapeHtml(user.username)}" data-following="${following}">
      <span class="btn-following-label">${following ? 'Following' : 'Follow'}</span>
    </button>
  `;
}

async function handleFollowClick(btn) {
  if (!requireLogin('follow users')) return;
  const username = btn.dataset.username;
  const wasFollowing = btn.dataset.following === 'true';
  btn.disabled = true;
  try {
    const { following } = await api.post(`/api/users/${encodeURIComponent(username)}/follow`);
    btn.dataset.following = following;
    btn.classList.toggle('btn-following', following);
    btn.classList.toggle('btn-primary', !following);
    btn.querySelector('.btn-following-label').textContent = following ? 'Following' : 'Follow';
    document.dispatchEvent(new CustomEvent('follow-changed', { detail: { username, following } }));
    if (!wasFollowing) showToast(`You're now following @${username}.`, 'success');
  } catch (e) {
    showToast(e.message || 'Could not update follow status.', 'error');
  } finally {
    btn.disabled = false;
  }
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-follow-btn]');
  if (btn) handleFollowClick(btn);
});

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initNavSearch();
});
