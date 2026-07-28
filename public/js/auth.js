const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const form = document.getElementById('auth-form');
const submitBtn = document.getElementById('submit-btn');
const errorEl = document.getElementById('error');
const passwordInput = document.getElementById('password');

let mode = 'login';

function setMode(newMode) {
  mode = newMode;
  errorEl.textContent = '';
  if (mode === 'login') {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    submitBtn.textContent = 'Login';
    passwordInput.setAttribute('autocomplete', 'current-password');
  } else {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    submitBtn.textContent = 'Register';
    passwordInput.setAttribute('autocomplete', 'new-password');
  }
}

tabLogin.addEventListener('click', () => setMode('login'));
tabRegister.addEventListener('click', () => setMode('register'));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.textContent = '';
  const username = document.getElementById('username').value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    errorEl.textContent = 'Please enter a username and password.';
    return;
  }

  const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
      errorEl.textContent = data.error || 'Something went wrong.';
      return;
    }
    window.location.href = '/catalog.html';
  } catch (err) {
    errorEl.textContent = 'Network error. Please try again.';
  }
});

// Redirect if already logged in
(async () => {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) window.location.href = '/catalog.html';
  } catch (err) { /* ignore */ }
})();
