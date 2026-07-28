let me = null;
const toast = document.getElementById('toast');

(async function init() {
  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) { window.location.href = '/'; return; }
    me = await res.json();
    if (!me.isAdmin) { window.location.href = '/catalog.html'; return; }
  } catch (err) {
    window.location.href = '/';
    return;
  }

  document.getElementById('logout-btn').addEventListener('click', logout);
  document.getElementById('create-form').addEventListener('submit', createUser);

  await loadStats();
  await loadUsers();
})();

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}

async function loadStats() {
  const res = await fetch('/api/admin/stats');
  const s = await res.json();
  document.getElementById('stat-users').textContent = s.total_users;
  document.getElementById('stat-sprites').textContent = s.total_sprites;
  document.getElementById('stat-owned').textContent = s.total_owned;
  document.getElementById('stat-mastered').textContent = s.total_mastered;
}

async function loadUsers() {
  const res = await fetch('/api/admin/users');
  const { users } = await res.json();
  const body = document.getElementById('users-body');
  body.innerHTML = '';

  for (const u of users) {
    const tr = document.createElement('tr');
    const created = u.created_at ? u.created_at.split(' ')[0] : '';
    const isSelf = u.id === me.id;
    tr.innerHTML = `
      <td><b>${escapeHtml(u.username)}</b>${isSelf ? ' <span class="tag-user">(you)</span>' : ''}</td>
      <td>${u.is_admin ? '<span class="tag-admin">Admin</span>' : '<span class="tag-user">User</span>'}</td>
      <td>${u.owned_count}</td>
      <td>${u.mastered_count}</td>
      <td>${created}</td>
      <td></td>
    `;
    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const resetBtn = mkBtn('Reset Password', 'btn-sm', () => resetPassword(u));
    actions.appendChild(resetBtn);

    const toggleBtn = mkBtn(u.is_admin ? 'Revoke Admin' : 'Make Admin', 'btn-sm btn-admin', () => toggleAdmin(u));
    actions.appendChild(toggleBtn);

    if (!isSelf) {
      const delBtn = mkBtn('Delete', 'btn-sm btn-danger', () => deleteUser(u));
      actions.appendChild(delBtn);
    }

    tr.querySelector('td:last-child').appendChild(actions);
    body.appendChild(tr);
  }
}

function mkBtn(label, cls, handler) {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = label;
  b.addEventListener('click', handler);
  return b;
}

async function createUser(e) {
  e.preventDefault();
  const errEl = document.getElementById('create-error');
  errEl.textContent = '';
  const username = document.getElementById('new-username').value.trim();
  const password = document.getElementById('new-password').value;
  const isAdmin = document.getElementById('new-admin').checked;

  const res = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, isAdmin })
  });
  const data = await res.json();
  if (!res.ok) { errEl.textContent = data.error || 'Failed to create user.'; return; }

  document.getElementById('new-username').value = '';
  document.getElementById('new-password').value = '';
  document.getElementById('new-admin').checked = false;
  showToast('✓ User created');
  await loadStats();
  await loadUsers();
}

async function resetPassword(u) {
  const newPass = prompt(`Enter a new password for "${u.username}":`);
  if (!newPass) return;
  const res = await fetch(`/api/admin/users/${u.id}/password`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: newPass })
  });
  if (res.ok) showToast('✓ Password reset');
  else showToast('✕ Failed');
}

async function toggleAdmin(u) {
  const res = await fetch(`/api/admin/users/${u.id}/admin`, { method: 'PATCH' });
  if (res.ok) { showToast('✓ Role updated'); await loadUsers(); }
  else showToast('✕ Failed');
}

async function deleteUser(u) {
  if (!confirm(`Delete user "${u.username}"? This removes all their progress and cannot be undone.`)) return;
  const res = await fetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
  const data = await res.json().catch(() => ({}));
  if (res.ok) { showToast('✓ User deleted'); await loadStats(); await loadUsers(); }
  else showToast('✕ ' + (data.error || 'Failed'));
}

let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
