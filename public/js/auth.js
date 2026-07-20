function showFormError(formEl, message) {
  const banner = formEl.querySelector('.banner-message');
  banner.textContent = message;
  banner.className = 'banner-message error show';
}

function setButtonLoading(btn, loading, label) {
  btn.disabled = loading;
  btn.innerHTML = loading ? `<span class="spinner"></span>` : label;
}

async function redirectIfLoggedIn() {
  try {
    const { user } = await api.get('/api/auth/me');
    if (user) window.location.href = '/pages/index.html';
  } catch (e) { /* not logged in, stay */ }
}

function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;
  redirectIfLoggedIn();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const password = form.password.value;
    const btn = form.querySelector('button[type="submit"]');

    setButtonLoading(btn, true);
    try {
      await api.post('/api/auth/login', { email, password });
      showToast('Welcome back!', 'success');
      setTimeout(() => window.location.href = '/pages/index.html', 400);
    } catch (err) {
      showFormError(form, err.message);
      setButtonLoading(btn, false, 'Log in');
    }
  });
}

function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;
  redirectIfLoggedIn();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const username = form.username.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;
    const btn = form.querySelector('button[type="submit"]');

    if (password !== confirmPassword) {
      return showFormError(form, 'Passwords do not match.');
    }

    setButtonLoading(btn, true);
    try {
      await api.post('/api/auth/register', { name, username, email, password });
      showToast('Account created! Welcome to the community.', 'success');
      setTimeout(() => window.location.href = '/pages/index.html', 500);
    } catch (err) {
      showFormError(form, err.message);
      setButtonLoading(btn, false, 'Create account');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initLoginForm();
  initRegisterForm();
});
