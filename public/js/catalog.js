let allSprites = [];
let summary = { total_released: 0, owned_count: 0, mastered_count: 0 };
let currentUser = null;

const LEVEL_LABELS = ['Unowned', '1', '2', '3', '4', '★'];

// ---------- Sprite image helpers ----------
// Slug must match the bundled/override PNG filenames, e.g. "batman", "batman-gold".
function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
function imageSlug(s) {
  const base = slugify(s.type || s.name);
  return s.variant ? `${base}-${slugify(s.variant)}` : base;
}
function spriteImageUrl(s) {
  return `/sprite-image/${imageSlug(s)}`;
}

const filters = {
  search: '',
  type: '',
  variant: '',
  rarity: '',
  status: 'all',
  includeUnreleased: false
};

// ---------- Elements ----------
const grid = document.getElementById('grid');
const ownedCountEl = document.getElementById('owned-count');
const masteredCountEl = document.getElementById('mastered-count');
const userPill = document.getElementById('user-pill');
const adminBtn = document.getElementById('admin-btn');
const toast = document.getElementById('toast');

// ---------- Init ----------
(async function init() {
  try {
    const meRes = await fetch('/api/auth/me');
    if (!meRes.ok) { window.location.href = '/'; return; }
    currentUser = await meRes.json();
    userPill.textContent = '👤 ' + currentUser.username;
    if (currentUser.isAdmin) adminBtn.classList.remove('hidden');
  } catch (err) {
    window.location.href = '/';
    return;
  }

  await loadSprites();
  buildFilterOptions();
  wireEvents();
  render();
  maybeShowMasteryMonday();
})();

async function loadSprites() {
  const res = await fetch('/api/sprites');
  const data = await res.json();
  allSprites = data.sprites;
  summary = data.summary;
  updateCounters();
}

function updateCounters() {
  ownedCountEl.textContent = `${summary.owned_count} / ${summary.total_released}`;
  masteredCountEl.textContent = `${summary.mastered_count} / ${summary.total_released}`;
}

function recomputeSummary() {
  const released = allSprites.filter(s => s.is_released);
  summary.total_released = released.length;
  summary.owned_count = released.filter(s => s.level >= 1).length;
  summary.mastered_count = released.filter(s => s.level >= 5).length;
  updateCounters();
}

// ---------- Filter options ----------
function buildFilterOptions() {
  const types = [...new Set(allSprites.map(s => s.type))].sort();
  const variants = [...new Set(allSprites.map(s => s.variant).filter(Boolean))].sort();
  const rarities = ['Rare', 'Epic', 'Legendary', 'Mythic', 'Special'];

  const typeSel = document.getElementById('filter-type');
  types.forEach(t => typeSel.add(new Option(t, t)));

  const varSel = document.getElementById('filter-variant');
  varSel.add(new Option('Base (No Variant)', '__base__'));
  variants.forEach(v => varSel.add(new Option(v, v)));

  const rarSel = document.getElementById('filter-rarity');
  rarities.forEach(r => rarSel.add(new Option(r, r)));
}

// ---------- Events ----------
function wireEvents() {
  document.getElementById('search').addEventListener('input', (e) => { filters.search = e.target.value.toLowerCase(); render(); });
  document.getElementById('filter-type').addEventListener('change', (e) => { filters.type = e.target.value; render(); });
  document.getElementById('filter-variant').addEventListener('change', (e) => { filters.variant = e.target.value; render(); });
  document.getElementById('filter-rarity').addEventListener('change', (e) => { filters.rarity = e.target.value; render(); });
  document.getElementById('include-unreleased').addEventListener('change', (e) => { filters.includeUnreleased = e.target.checked; render(); });

  document.querySelectorAll('#status-group button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#status-group button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filters.status = btn.dataset.status;
      render();
    });
  });

  document.getElementById('clear-filters').addEventListener('click', clearFilters);
  document.getElementById('logout-btn').addEventListener('click', logout);
  adminBtn.addEventListener('click', () => { window.location.href = '/admin.html'; });

  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  document.getElementById('mm-dismiss').addEventListener('click', dismissMasteryMonday);
}

function clearFilters() {
  filters.search = ''; filters.type = ''; filters.variant = ''; filters.rarity = '';
  filters.status = 'all'; filters.includeUnreleased = false;
  document.getElementById('search').value = '';
  document.getElementById('filter-type').value = '';
  document.getElementById('filter-variant').value = '';
  document.getElementById('filter-rarity').value = '';
  document.getElementById('include-unreleased').checked = false;
  document.querySelectorAll('#status-group button').forEach(b => b.classList.remove('active'));
  document.querySelector('#status-group button[data-status="all"]').classList.add('active');
  render();
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}

// ---------- Filtering ----------
function passesFilters(s) {
  if (!filters.includeUnreleased && !s.is_released) return false;
  if (filters.search) {
    const hay = (s.name + ' ' + s.type + ' ' + (s.variant || '') + ' ' + s.ability).toLowerCase();
    if (!hay.includes(filters.search)) return false;
  }
  if (filters.type && s.type !== filters.type) return false;
  if (filters.variant) {
    if (filters.variant === '__base__') { if (s.variant) return false; }
    else if (s.variant !== filters.variant) return false;
  }
  if (filters.rarity && s.rarity !== filters.rarity) return false;
  if (filters.status === 'owned' && !(s.level >= 1)) return false;
  if (filters.status === 'unmastered' && s.level >= 5) return false;
  if (filters.status === 'mastered' && s.level < 5) return false;
  return true;
}

// ---------- Render ----------
function render() {
  const list = allSprites.filter(passesFilters);
  grid.innerHTML = '';

  if (list.length === 0) {
    grid.innerHTML = '<div class="empty-state">No sprites match your filters. 🔍</div>';
    return;
  }

  for (const s of list) {
    grid.appendChild(buildCard(s));
  }
}

function buildCard(s) {
  const card = document.createElement('div');
  card.className = `card rarity-${s.rarity}`;
  if (!s.is_released) card.classList.add('unreleased');

  const top = document.createElement('div');
  top.className = 'card-top';
  top.innerHTML = `<span class="rarity-badge ${s.rarity}">${s.rarity}</span>` +
    (s.variant ? `<span class="variant-badge">${s.variant}</span>` : '<span></span>');
  card.appendChild(top);

  if (!s.is_released) {
    const ribbon = document.createElement('div');
    ribbon.className = 'ribbon';
    ribbon.textContent = 'Coming Soon';
    card.appendChild(ribbon);
  }

  const art = document.createElement('div');
  art.className = 'card-art';
  const img = document.createElement('img');
  img.className = 'card-img';
  img.loading = 'lazy';
  img.alt = s.name;
  img.src = spriteImageUrl(s);
  const emoji = document.createElement('div');
  emoji.className = 'card-emoji';
  emoji.textContent = s.emoji || '❔';
  emoji.style.display = 'none';
  // If the real sprite image is missing, fall back to the emoji icon.
  img.addEventListener('error', () => {
    img.style.display = 'none';
    emoji.style.display = '';
  });
  art.appendChild(img);
  art.appendChild(emoji);
  card.appendChild(art);

  const name = document.createElement('div');
  name.className = 'card-name';
  name.textContent = s.name;
  card.appendChild(name);

  const ability = document.createElement('div');
  ability.className = 'card-ability';
  ability.textContent = s.ability;
  card.appendChild(ability);

  // Level buttons
  const levels = document.createElement('div');
  levels.className = 'levels';
  for (let lvl = 0; lvl <= 5; lvl++) {
    const b = document.createElement('button');
    b.className = 'lvl-btn';
    if (lvl === 0) b.classList.add('unowned');
    if (lvl === 5) b.classList.add('star');
    if (s.level === lvl) b.classList.add('active');
    b.textContent = LEVEL_LABELS[lvl];
    b.title = lvl === 0 ? 'Unowned' : (lvl === 5 ? 'Mastered' : 'Level ' + lvl);
    b.addEventListener('click', () => setLevel(s, lvl));
    levels.appendChild(b);
  }
  card.appendChild(levels);

  const footer = document.createElement('div');
  footer.className = 'card-footer';
  const info = document.createElement('button');
  info.className = 'info-btn';
  info.textContent = 'ℹ';
  info.title = 'Details';
  info.addEventListener('click', () => openModal(s));
  footer.appendChild(info);
  card.appendChild(footer);

  return card;
}

// ---------- Level set (auto-save) ----------
async function setLevel(sprite, level) {
  const prev = sprite.level;
  if (prev === level) return;
  sprite.level = level;
  recomputeSummary();
  render();

  try {
    const res = await fetch(`/api/sprites/${sprite.id}/level`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level })
    });
    if (!res.ok) throw new Error('save failed');
    showToast('✓ Saved');
  } catch (err) {
    sprite.level = prev;
    recomputeSummary();
    render();
    showToast('✕ Save failed');
  }
}

let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

// ---------- Modal ----------
function openModal(s) {
  const overlay = document.getElementById('modal-overlay');
  const modal = document.getElementById('modal');

  let levelTable = '';
  if (s.ability_levels) {
    const parts = s.ability_levels.split('|').map(p => p.trim()).filter(Boolean);
    let rows = '';
    parts.forEach((p, idx) => {
      const m = p.match(/^L?(\d)\s*:\s*(.*)$/i);
      let label, effect;
      if (m) {
        const n = parseInt(m[1], 10);
        label = n === 5 ? 'Mastered' : ('Level ' + n);
        effect = m[2];
      } else {
        label = (idx === parts.length - 1) ? 'Mastered' : ('Level ' + (idx + 1));
        effect = p;
      }
      rows += `<tr><td>${label}</td><td>${escapeHtml(effect)}</td></tr>`;
    });
    levelTable = `<table class="lvl-table"><thead><tr><th>Level</th><th>Effect</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  const meta = [];
  if (s.summon_cost) meta.push(`<div>Summon Cost: <b>${s.summon_cost}</b></div>`);
  if (s.drop_rate) meta.push(`<div>Drop Rate: <b>${escapeHtml(s.drop_rate)}</b></div>`);
  if (s.variant) meta.push(`<div>Variant: <b>${escapeHtml(s.variant)}</b></div>`);
  if (!s.is_released) meta.push(`<div><b style="color:var(--accent-purple)">Coming Soon</b></div>`);

  modal.innerHTML = `
    <div class="modal-head">
      <div class="modal-art">
        <img class="modal-img" alt="${escapeHtml(s.name)}" src="${spriteImageUrl(s)}"
             onerror="this.style.display='none';this.nextElementSibling.style.display=''">
        <div class="modal-emoji" style="display:none">${s.emoji || '❔'}</div>
      </div>
      <div>
        <div class="modal-title">${escapeHtml(s.name)}</div>
        <span class="rarity-badge ${s.rarity}">${s.rarity}</span>
      </div>
      <button class="modal-close" id="modal-close">×</button>
    </div>
    <div class="modal-ability">${escapeHtml(s.ability)}</div>
    ${levelTable}
    <div class="modal-meta">${meta.join('')}</div>
  `;
  document.getElementById('modal-close').addEventListener('click', closeModal);
  overlay.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ---------- Mastery Monday ----------
function getMondayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `masteryMondayDismissed_${y}-${m}-${d}`;
}

function maybeShowMasteryMonday() {
  if (new Date().getDay() !== 1) return;
  if (localStorage.getItem(getMondayKey())) return;
  setTimeout(() => {
    document.getElementById('mm-overlay').classList.remove('hidden');
  }, 500);
}

function dismissMasteryMonday() {
  localStorage.setItem(getMondayKey(), '1');
  document.getElementById('mm-overlay').classList.add('hidden');
}
