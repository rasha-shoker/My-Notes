const KEY = 'mynote.v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
}
function saveAll(notes) {
  localStorage.setItem(KEY, JSON.stringify(notes));
}

// Toolbar buttons (including list by number/symbol)
$$('.toolbar .btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const cmd = btn.dataset.cmd;
    const val = btn.dataset.val || null;
    if (cmd === 'formatBlock' && val)
      document.execCommand('formatBlock', false, val);
    else
      document.execCommand(cmd, false, val);
    $('#content').focus();
  });
});

$('#clear').addEventListener('click', () => {
  $('#title').value = '';
  $('#content').innerHTML = '';
  currentId = null;
});

let currentId = null;

$('#save').addEventListener('click', () => {
  const title = $('#title').value.trim() || 'Untitled';
  const html = $('#content').innerHTML.trim();
  if (!html && !title) return;

  const when = new Date().toISOString();
  const notes = load();

  if (currentId) {
    const idx = notes.findIndex(n => n.id === currentId);
    if (idx > -1)
      notes[idx] = { ...notes[idx], title, html, updatedAt: when };
  } else {
    const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
    notes.unshift({ id, title, html, createdAt: when, updatedAt: when });
    currentId = id;
  }

  saveAll(notes);
  render();
});

function render() {
  const notes = load();
  const searchTerm = $('#search').value.toLowerCase();
  const list = $('#notes');
  list.innerHTML = '';

  const filtered = notes.filter(n => n.title.toLowerCase().includes(searchTerm));

  if (!filtered.length) {
    list.innerHTML =
      '<div class="note"><div class="meta">No notes found.</div></div>';
    return;
  }

  for (const n of filtered) {
    const el = document.createElement('article');
    el.className = 'note';
    el.innerHTML = `
      <h3>${escapeHtml(n.title)}</h3>
      <div class="meta">${formatDate(n.updatedAt)}</div>
      <div class="preview">${truncate(stripHtml(n.html), 200)}</div>
      <div class="actions">
        <button class="btn" data-act="edit">Edit</button>
        <button class="btn danger" data-act="del">Delete</button>
      </div>
    `;

    el.querySelector('[data-act="edit"]').onclick = () => {
      currentId = n.id;
      $('#title').value = n.title;
      $('#content').innerHTML = n.html;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    el.querySelector('[data-act="del"]').onclick = () => {
      const newNotes = load().filter(x => x.id !== n.id);
      saveAll(newNotes);
      if (currentId === n.id) currentId = null;
      render();
    };

    list.appendChild(el);
  }
}

$('#wipe').addEventListener('click', () => {
  if (confirm('Delete all notes?')) {
    localStorage.removeItem(KEY);
    currentId = null;
    render();
  }
});

$('#search').addEventListener('input', render);

function stripHtml(html = '') {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function escapeHtml(s = '') {
  return s.replace(/[&<>\"']/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])
  );
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

render();
