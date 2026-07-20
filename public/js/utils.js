/* ===== API helper ===== */
const api = {
  async request(method, url, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin'
    };
    if (body !== undefined) opts.body = JSON.stringify(body);

    let res, data;
    try {
      res = await fetch(url, opts);
      data = await res.json().catch(() => ({}));
    } catch (err) {
      throw new Error('Network error — please check your connection.');
    }

    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong.');
      err.status = res.status;
      throw err;
    }
    return data;
  },
  get(url) { return this.request('GET', url); },
  post(url, body) { return this.request('POST', url, body); },
  put(url, body) { return this.request('PUT', url, body); },
  delete(url) { return this.request('DELETE', url); },
  async postForm(url, formData) {
    let res, data;
    try {
      res = await fetch(url, { method: 'POST', body: formData, credentials: 'same-origin' });
      data = await res.json().catch(() => ({}));
    } catch (err) {
      throw new Error('Network error — please check your connection.');
    }
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong.');
      err.status = res.status;
      throw err;
    }
    return data;
  }
};

/* ===== Toasts ===== */
function ensureToastContainer() {
  let el = document.querySelector('.toast-container');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast-container';
    document.body.appendChild(el);
  }
  return el;
}

function showToast(message, type = 'default') {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 260);
  }, 3200);
}

/* ===== Time formatting ===== */
function timeAgo(isoString) {
  const seconds = Math.floor((Date.now() - new Date(isoString + 'Z').getTime()) / 1000);
  if (isNaN(seconds)) return '';
  if (seconds < 5) return 'just now';
  const ranges = [
    ['y', 31536000], ['mo', 2592000], ['d', 86400], ['h', 3600], ['m', 60]
  ];
  for (const [label, secs] of ranges) {
    const val = Math.floor(seconds / secs);
    if (val >= 1) return `${val}${label} ago`;
  }
  return `${seconds}s ago`;
}

/* ===== Escaping ===== */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ===== Avatar / image helpers ===== */
function initials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const chars = parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2);
  return chars.toUpperCase();
}

function avatarHtml(user, size = 'md') {
  const color = user.avatarColor || user.avatar_color || '#6C5CE7';
  return `<span class="avatar avatar-${size}" style="background:${color}">${escapeHtml(initials(user.name))}</span>`;
}

function postImageUrl(seed, size = 700) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${size}/${size}`;
}

/* Grid thumbnail for a post: prioritizes real uploaded media, falls back to
   the legacy seeded placeholder, and renders something sensible for
   video posts and text-only posts (no image/video attached). */
function postThumbHtml(post) {
  if (post.mediaType === 'video' && post.mediaUrl) {
    return `
      <video src="${post.mediaUrl}" muted preload="metadata"></video>
      <span class="grid-play-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
      </span>
    `;
  }
  const imgSrc = post.mediaUrl || (post.imageSeed ? postImageUrl(post.imageSeed, 400) : null);
  if (imgSrc) {
    return `<img loading="lazy" src="${imgSrc}" alt="" onload="this.classList.add('loaded')">`;
  }
  return `<div class="posts-grid-item-text"><p>${escapeHtml((post.caption || '').slice(0, 90))}</p></div>`;
}

/* ===== Emoji picker ===== */
const EMOJI_SET = [
  '😀','😂','😍','🥰','😎','🤔','😢','😮','🔥','🎉','👍','👏','🙌','❤️','💯','✨',
  '😅','😊','🥳','😴','🤩','😇','🙃','😉','👀','💪','🙏','😁','🤗','😜','🥲','🚀'
];

function toggleEmojiPicker(anchorBtn, onPick) {
  const existing = document.querySelector('.emoji-picker-popover');
  if (existing) {
    const wasForThisButton = existing.dataset.anchor === anchorBtn.dataset.emojiId;
    existing.remove();
    if (wasForThisButton) return;
  }

  const popover = document.createElement('div');
  popover.className = 'emoji-picker-popover';
  popover.dataset.anchor = anchorBtn.dataset.emojiId || '';
  popover.innerHTML = EMOJI_SET.map(e => `<button type="button" class="emoji-option">${e}</button>`).join('');

  document.body.appendChild(popover);
  const rect = anchorBtn.getBoundingClientRect();
  popover.style.position = 'absolute';
  popover.style.top = `${window.scrollY + rect.bottom + 8}px`;
  popover.style.left = `${window.scrollX + rect.left}px`;

  popover.addEventListener('click', (e) => {
    const opt = e.target.closest('.emoji-option');
    if (opt) {
      onPick(opt.textContent);
      popover.remove();
    }
  });

  setTimeout(() => {
    document.addEventListener('click', function closeOnOutside(e) {
      if (!popover.contains(e.target) && e.target !== anchorBtn && !anchorBtn.contains(e.target)) {
        popover.remove();
        document.removeEventListener('click', closeOnOutside);
      }
    });
  }, 0);
}

function insertAtCursor(textarea, text) {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  textarea.value = textarea.value.slice(0, start) + text + textarea.value.slice(end);
  const newPos = start + text.length;
  textarea.focus();
  textarea.setSelectionRange(newPos, newPos);
}
function attachRipple(el) {
  el.addEventListener('click', function (e) {
    const rect = this.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
    this.style.position = this.style.position || 'relative';
    this.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
}

function attachRippleToAll(selector = '.btn') {
  document.querySelectorAll(selector).forEach(attachRipple);
}

/* ===== Debounce ===== */
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/* ===== Query param helper ===== */
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/* ===== Confirm dialog (replaces window.confirm) ===== */
function confirmDialog({ title = 'Are you sure?', message = '', confirmLabel = 'Confirm', danger = true }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open';
    overlay.innerHTML = `
      <div class="modal-box" style="max-width:380px">
        <div class="modal-header"><h3>${escapeHtml(title)}</h3></div>
        <p class="text-secondary" style="font-size:14px;line-height:1.5">${escapeHtml(message)}</p>
        <div class="confirm-actions">
          <button class="btn btn-secondary" data-action="cancel">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.dataset.action === 'cancel') {
        overlay.remove();
        resolve(false);
      } else if (e.target.dataset.action === 'confirm') {
        overlay.remove();
        resolve(true);
      }
    });
  });
}

/* ===== Modal open/close helpers ===== */
function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
  if (e.target.closest('[data-close-modal]')) {
    e.target.closest('.modal-overlay').classList.remove('open');
  }
});

/* ===== Theme (dark/light) ===== */
function getPreferredTheme() {
  const stored = localStorage.getItem('theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}
function initThemeToggle() {
  applyTheme(getPreferredTheme()); // defensive, in case the anti-flash inline script didn't run
  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    if (btn.dataset.wired) return;
    btn.dataset.wired = '1';
    btn.addEventListener('click', toggleTheme);
  });
}
document.addEventListener('DOMContentLoaded', initThemeToggle);
