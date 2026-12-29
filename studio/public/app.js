const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  roadmap: { todayFocus: null, items: [] },
  feeds: { scannedAt: null, sources: [], items: [] },
  feedFilter: 'all',
  trackFilter: 'all',
  notes: [],
  currentNote: null,
  posts: [],
  currentPostName: null,
  postActions: [],
  postSources: [],
};

// ---- Utilities ----

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2400);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json();
  if (!res.ok && !data.output) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return { ok: res.ok, data };
}

function switchTab(tabName) {
  $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
  if (tabName === 'publish') loadGitStatus();
}

$$('.tab-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

// ---- 15-Minute Habit Timer ----

let timerSeconds = 15 * 60;
let timerInterval = null;

function renderTimer() {
  const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const s = String(timerSeconds % 60).padStart(2, '0');
  $('#timer-display').textContent = `${m}:${s}`;
}

$('#timer-start').addEventListener('click', () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    $('#timer-start').textContent = 'Resume';
    return;
  }
  $('#timer-start').textContent = 'Pause';
  timerInterval = setInterval(() => {
    if (timerSeconds > 0) {
      timerSeconds -= 1;
      renderTimer();
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      $('#timer-start').textContent = 'Start 15m';
      toast('15-minute session complete! Great habit work.');
    }
  }, 1000);
});

$('#timer-reset').addEventListener('click', () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerSeconds = 15 * 60;
  $('#timer-start').textContent = 'Start 15m';
  renderTimer();
});

// ---- TAB 1: TODAY & ROLLING ROADMAP ----

async function loadRoadmap() {
  const { data } = await api('/api/roadmap');
  state.roadmap = data;
  renderFocus();
  renderRoadmapList();
}

function renderFocus() {
  const f = state.roadmap.todayFocus;
  if (!f) {
    $('#focus-title').textContent = 'Pick any topic below or scan the latest news!';
    $('#focus-meta').textContent = '';
    $('#focus-source-link').style.display = 'none';
    return;
  }
  $('#focus-title').textContent = f.title;
  $('#focus-meta').textContent = `Track ${f.track} · ${f.type === 'alert' ? 'Incident Alert' : 'Lesson'}${f.sourceName ? ` · Source: ${f.sourceName}` : ''}`;
  const link = $('#focus-source-link');
  if (f.sourceUrl) {
    link.href = f.sourceUrl;
    link.style.display = 'inline-flex';
  } else {
    link.style.display = 'none';
  }
  const doneBtn = $('#focus-mark-done');
  doneBtn.style.display = f.roadmapItemId ? 'inline-flex' : 'none';
}

function renderRoadmapList() {
  const container = $('#roadmap-list');
  const activeId = state.roadmap.todayFocus?.roadmapItemId;
  const filtered = state.roadmap.items.filter(
    (item) => state.trackFilter === 'all' || String(item.track) === state.trackFilter
  );

  if (filtered.length === 0) {
    container.innerHTML = '<div class="muted">No items in this track yet—add one above!</div>';
    return;
  }

  container.innerHTML = filtered
    .map(
      (item) => `
      <div class="list-item ${item.status === 'done' ? 'done' : ''} ${item.id === activeId ? 'focused' : ''}">
        <div class="row between" style="margin-bottom: 0.35rem;">
          <div class="row">
            <span class="badge badge-muted">Track ${item.track}</span>
            ${item.id === activeId ? '<span class="badge badge-sage">Active Today</span>' : ''}
            ${item.kind === 'crypto-code' ? '<span class="badge badge-ochre">Crypto + Code</span>' : ''}
            ${item.status === 'done' ? '<span class="badge badge-sage">Done</span>' : ''}
            ${item.status === 'skipped' ? '<span class="badge badge-muted">Skipped</span>' : ''}
          </div>
          <span class="muted" style="font-size: 0.8rem;">${escapeHtml(item.sourceName || '')}</span>
        </div>
        <div style="font-weight: 600; margin-bottom: 0.45rem;">${escapeHtml(item.title)}</div>
        <div class="row">
          <button type="button" class="btn btn-sage btn-sm" data-pick-item="${escapeHtml(item.id)}">Pick for Today</button>
          <button type="button" class="btn btn-sm" data-toggle-done="${escapeHtml(item.id)}">
            ${item.status === 'done' ? 'Mark Proposed' : 'Mark Done'}
          </button>
          ${item.sourceUrl ? `<a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="text-decoration:none;">Source ↗</a>` : ''}
        </div>
      </div>`
    )
    .join('');

  container.querySelectorAll('[data-pick-item]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const item = state.roadmap.items.find((i) => i.id === btn.dataset.pickItem);
      if (!item) return;
      const { data } = await api('/api/roadmap/focus', {
        method: 'POST',
        body: JSON.stringify({
          title: item.title,
          track: item.track,
          sourceName: item.sourceName,
          sourceUrl: item.sourceUrl,
          tags: item.tags,
          type: 'lesson',
          roadmapItemId: item.id,
        }),
      });
      state.roadmap = data;
      renderFocus();
      renderRoadmapList();
      toast('Updated Today’s Focus!');
    })
  );

  container.querySelectorAll('[data-toggle-done]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const item = state.roadmap.items.find((i) => i.id === btn.dataset.toggleDone);
      if (!item) return;
      const nextStatus = item.status === 'done' ? 'proposed' : 'done';
      const { data } = await api(`/api/roadmap/item/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      state.roadmap = data;
      renderRoadmapList();
    })
  );
}

$('#roadmap-track-filter').addEventListener('change', (e) => {
  state.trackFilter = e.target.value;
  renderRoadmapList();
});

$('#add-roadmap-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('#custom-topic-title').value.trim();
  const track = Number($('#custom-topic-track').value) || 1;
  if (!title) return;
  const { data } = await api('/api/roadmap/item', {
    method: 'POST',
    body: JSON.stringify({ title, track }),
  });
  state.roadmap = data;
  $('#custom-topic-title').value = '';
  renderRoadmapList();
  toast('Added to rolling roadmap');
});

// ---- Live Cyber News & YouTube Feed Scanner ----

async function loadCachedFeeds() {
  const { data } = await api('/api/feeds');
  state.feeds = data;
  renderFeeds();
}

function renderFeeds() {
  const meta = $('#feed-scan-meta');
  if (state.feeds.scannedAt) {
    meta.textContent = `Last scanned: ${new Date(state.feeds.scannedAt).toLocaleString()}`;
  } else {
    meta.textContent = 'Press Scan to fetch fresh cyber news & YouTube videos.';
  }

  const okSources = (state.feeds.sources || []).filter((s) => s.ok).length;
  const totalSources = (state.feeds.sources || []).length;
  $('#feed-status-bar').textContent = state.feeds.scannedAt
    ? `${okSources}/${totalSources} feeds reachable · ${state.feeds.items.length} recent items`
    : '';

  const filtered = (state.feeds.items || []).filter(
    (i) => state.feedFilter === 'all' || i.category === state.feedFilter
  );

  const list = $('#feed-list');
  if (filtered.length === 0) {
    list.innerHTML =
      '<div class="muted">No items yet. Click <strong>Scan Latest News &amp; Channels</strong> above to pull fresh feeds.</div>';
    return;
  }

  list.innerHTML = filtered
    .slice(0, 35)
    .map(
      (item) => `
      <div class="list-item">
        <div class="row between" style="margin-bottom: 0.3rem;">
          <span class="badge ${item.category === 'youtube' ? 'badge-ochre' : 'badge-alert'}">
            ${escapeHtml(item.sourceName)}
          </span>
          <span class="muted" style="font-size: 0.78rem;">${new Date(item.publishedAt).toLocaleDateString()}</span>
        </div>
        <div style="font-weight: 600; margin-bottom: 0.3rem;">
          <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" style="color: var(--text); text-decoration: none;">
            ${escapeHtml(item.title)} ↗
          </a>
        </div>
        ${item.summary ? `<div class="muted" style="font-size: 0.84rem; margin-bottom: 0.45rem;">${escapeHtml(item.summary)}...</div>` : ''}
        <div class="row">
          <button type="button" class="btn btn-sage btn-sm" data-study-feed="${escapeHtml(item.id)}">Study Today</button>
          <button type="button" class="btn btn-primary btn-sm" data-alert-feed="${escapeHtml(item.id)}">Draft Incident Alert</button>
        </div>
      </div>`
    )
    .join('');

  list.querySelectorAll('[data-study-feed]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const item = state.feeds.items.find((i) => i.id === btn.dataset.studyFeed);
      if (!item) return;
      const { data } = await api('/api/roadmap/focus', {
        method: 'POST',
        body: JSON.stringify({
          title: item.title,
          track: item.category === 'youtube' ? 4 : 7,
          sourceName: item.sourceName,
          sourceUrl: item.url,
          tags: item.category === 'youtube' ? ['learning'] : ['incident-alert', 'scams'],
          type: item.category === 'youtube' ? 'lesson' : 'alert',
        }),
      });
      state.roadmap = data;
      renderFocus();
      toast('Set as Today’s Focus!');
    })
  );

  list.querySelectorAll('[data-alert-feed]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const item = state.feeds.items.find((i) => i.id === btn.dataset.alertFeed);
      if (!item) return;
      startNewPost('alert', {
        title: `Incident Alert: ${item.title}`,
        description: item.summary || 'Key takeaways and immediate steps to stay protected.',
        track: 7,
        tags: ['scams', 'alert'],
        sources: [{ title: `${item.sourceName} — ${item.title}`, url: item.url }],
      });
      switchTab('blog');
      toast('Pre-filled Incident Alert draft!');
    })
  );
}

$('#scan-feeds-btn').addEventListener('click', async () => {
  const btn = $('#scan-feeds-btn');
  btn.disabled = true;
  btn.textContent = 'Scanning feeds...';
  try {
    const { data } = await api('/api/feeds/scan', { method: 'POST' });
    state.feeds = data;
    renderFeeds();
    toast(`Scanned ${data.items.length} fresh stories & videos!`);
  } catch (err) {
    toast(`Scan error: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Scan Latest News & Channels';
  }
});

$$('.feed-filter').forEach((btn) =>
  btn.addEventListener('click', () => {
    state.feedFilter = btn.dataset.feedCat;
    $$('.feed-filter').forEach((b) => b.classList.toggle('btn-sage', b === btn));
    renderFeeds();
  })
);

// Focus quick-jump buttons
$('#focus-open-note').addEventListener('click', () => {
  createTodaysNoteFromFocus();
  switchTab('notes');
});

$('#focus-start-post').addEventListener('click', () => {
  const f = state.roadmap.todayFocus;
  startNewPost(f?.type || 'lesson', {
    title: f?.title || '',
    track: f?.track || 1,
    tags: f?.tags?.length ? f.tags : ['basics'],
    sources: f?.sourceUrl ? [{ title: f.sourceName || f.title, url: f.sourceUrl }] : [],
  });
  switchTab('blog');
});

$('#focus-mark-done').addEventListener('click', async () => {
  const activeId = state.roadmap.todayFocus?.roadmapItemId;
  if (!activeId) return;
  const { data } = await api(`/api/roadmap/item/${encodeURIComponent(activeId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'done' }),
  });
  state.roadmap = data;
  const nextItem = state.roadmap.items.find((i) => i.status === 'proposed');
  if (nextItem) {
    const focusRes = await api('/api/roadmap/focus', {
      method: 'POST',
      body: JSON.stringify({
        title: nextItem.title,
        track: nextItem.track,
        sourceName: nextItem.sourceName,
        sourceUrl: nextItem.sourceUrl,
        tags: nextItem.tags,
        type: 'lesson',
        roadmapItemId: nextItem.id,
      }),
    });
    state.roadmap = focusRes.data;
    toast('Marked done and queued your next proposed topic!');
  } else {
    toast('Marked done!');
  }
  renderFocus();
  renderRoadmapList();
});

// ---- TAB 2: DAILY NOTES ----

async function loadNotes() {
  const { data } = await api('/api/notes');
  state.notes = data.notes || [];
  renderNotesSidebar();
}

function renderNotesSidebar() {
  const el = $('#notes-sidebar');
  if (state.notes.length === 0) {
    el.innerHTML = '<div class="muted" style="font-size:0.85rem;">No notes yet—click "+ Today\'s Note"!</div>';
    return;
  }
  el.innerHTML = state.notes
    .map(
      (n) => `
      <button type="button" class="sidebar-item ${state.currentNote === n.name ? 'active' : ''}" data-note-name="${escapeHtml(n.name)}">
        <div style="font-size:0.88rem; word-break:break-word;">${escapeHtml(n.name)}</div>
      </button>`
    )
    .join('');

  el.querySelectorAll('[data-note-name]').forEach((btn) =>
    btn.addEventListener('click', () => openNote(btn.dataset.noteName))
  );
}

async function openNote(name) {
  const { data } = await api(`/api/notes/${encodeURIComponent(name)}`);
  state.currentNote = data.name;
  $('#note-filename').value = data.name;
  $('#note-editor').value = data.content;
  renderNotesSidebar();
}

function createTodaysNoteFromFocus() {
  const f = state.roadmap.todayFocus;
  const slug = slugify(f?.title || 'daily-study');
  const filename = `${todayIso()}-${slug || 'study'}.md`;
  state.currentNote = filename;
  $('#note-filename').value = filename;
  $('#note-editor').value = `# ${f?.title || 'Daily Study Note'}

- **Date:** ${todayIso()}
- **Track:** ${f?.track || 1}
- **Source:** ${f?.sourceUrl ? `[${f.sourceName || 'Source'}](${f.sourceUrl})` : f?.sourceName || ''}

## Raw Takeaways
- 
- 

## Plain-English Analogy (How I'd explain this to a friend)
> 

## Actionable Steps I Can Take (and Share)
- [ ] 
- [ ] 

## Code / Pseudocode Idea (if Cryptography or Engineering)
\`\`\`python
# Optional snippet
\`\`\`
`;
  renderNotesSidebar();
}

$('#new-note-btn').addEventListener('click', createTodaysNoteFromFocus);

async function saveCurrentNote() {
  let name = $('#note-filename').value.trim();
  if (!name) name = `${todayIso()}-study-note.md`;
  if (!name.endsWith('.md')) name += '.md';
  $('#note-filename').value = name;

  await api(`/api/notes/${encodeURIComponent(name)}`, {
    method: 'PUT',
    body: JSON.stringify({ content: $('#note-editor').value }),
  });
  state.currentNote = name;
  await loadNotes();
  toast(`Saved private note: ${name}`);
}

$('#save-note-btn').addEventListener('click', saveCurrentNote);

$('#delete-note-btn').addEventListener('click', async () => {
  const name = $('#note-filename').value.trim();
  if (!name) return;
  if (!confirm(`Permanently delete private note "${name}"?`)) return;
  await api(`/api/notes/${encodeURIComponent(name)}`, { method: 'DELETE' });
  state.currentNote = null;
  $('#note-filename').value = '';
  $('#note-editor').value = '';
  await loadNotes();
  toast(`Deleted note: ${name}`);
});

$('#promote-note-btn').addEventListener('click', () => {
  const raw = $('#note-editor').value.trim();
  const firstHeading = raw.match(/^#\s+(.+)$/m)?.[1] || state.roadmap.todayFocus?.title || 'New Learning Post';
  const f = state.roadmap.todayFocus;
  startNewPost(f?.type || 'lesson', {
    title: firstHeading,
    track: f?.track || 1,
    tags: f?.tags?.length ? f.tags : ['basics'],
    sources: f?.sourceUrl ? [{ title: f.sourceName || firstHeading, url: f.sourceUrl }] : [],
    body: `## Why This Matters Today\n\n\n## What I Learned (In Plain English)\n\n${raw}\n\n## Actionable Steps You Can Take Right Now\n\n1. \n\n## How I Applied This - and You Can Too\n\n`,
  });
  switchTab('blog');
  toast('Promoted notes into a new Blog Draft!');
});

// ---- TAB 3: BLOG STUDIO ----

async function loadPosts() {
  const { data } = await api('/api/posts');
  state.posts = data.posts || [];
  renderPostsSidebar();
}

function renderPostsSidebar() {
  const el = $('#posts-sidebar');
  el.innerHTML = state.posts
    .map(
      (p) => `
      <button type="button" class="sidebar-item ${state.currentPostName === p.name ? 'active' : ''}" data-post-name="${escapeHtml(p.name)}">
        <div class="row" style="gap:0.35rem; margin-bottom:0.2rem;">
          <span class="badge ${p.type === 'alert' ? 'badge-alert' : 'badge-sage'}">${p.type === 'alert' ? 'Alert' : 'Lesson'}</span>
          ${p.draft ? '<span class="badge badge-ochre">Draft</span>' : '<span class="badge badge-muted">Live</span>'}
        </div>
        <div style="font-size:0.86rem; line-height:1.3;">${escapeHtml(p.title)}</div>
      </button>`
    )
    .join('');

  el.querySelectorAll('[data-post-name]').forEach((btn) =>
    btn.addEventListener('click', () => openPost(btn.dataset.postName))
  );
}

async function openPost(name) {
  const { data } = await api(`/api/posts/${encodeURIComponent(name)}`);
  state.currentPostName = data.name;
  const fm = data.frontmatter;
  $('#post-filename').value = data.name;
  $('#post-title').value = fm.title || '';
  $('#post-description').value = fm.description || '';
  $('#post-type').value = fm.type || 'lesson';
  $('#post-track').value = String(fm.track || 1);
  $('#post-date').value = String(fm.pubDate || todayIso()).slice(0, 10);
  $('#post-tags').value = (fm.tags || []).join(', ');
  $('#post-draft').checked = Boolean(fm.draft);
  $('#post-body').value = data.body || '';
  state.postActions = (fm.actions || []).map((a) => ({ ...a }));
  state.postSources = (fm.sources || []).map((s) => ({ ...s }));
  renderActionsEditor();
  renderSourcesEditor();
  renderPostsSidebar();
  renderPreview();
}

function startNewPost(type = 'lesson', prefill = {}) {
  const title = prefill.title || '';
  const date = todayIso();
  const slug = slugify(title) || (type === 'alert' ? 'incident-alert' : 'new-lesson');
  state.currentPostName = `${date}-${slug}.md`;
  $('#post-filename').value = state.currentPostName;
  $('#post-title').value = title;
  $('#post-description').value = prefill.description || '';
  $('#post-type').value = type;
  $('#post-track').value = String(prefill.track || (type === 'alert' ? 7 : 1));
  $('#post-date').value = date;
  $('#post-tags').value = (prefill.tags || [type === 'alert' ? 'scams' : 'basics']).join(', ');
  $('#post-draft').checked = true;
  state.postActions = [
    { id: `${slug}-step-1`, text: '', effort: 'Quick Win', impact: 'Essential' },
  ];
  state.postSources = prefill.sources || [];
  $('#post-body').value =
    prefill.body ||
    (type === 'alert'
      ? `## What's Happening Right Now\n\n\n## How to Spot It\n\n- \n\n## What to Do Right Now\n\n1. \n\n## How I Applied This - and You Can Too\n\n`
      : `## Why This Matters Today\n\n\n## What I Learned (In Plain English)\n\n\n## Actionable Steps You Can Take Right Now\n\n1. \n\n## How I Applied This - and You Can Too\n\n`);
  renderActionsEditor();
  renderSourcesEditor();
  renderPostsSidebar();
  renderPreview();
}

function renderActionsEditor() {
  const el = $('#actions-editor-list');
  el.innerHTML = state.postActions
    .map(
      (a, idx) => `
      <div class="list-item stack" style="gap: 0.45rem; padding: 0.6rem;">
        <input type="text" placeholder="Actionable step (verb-first, plain English)..." value="${escapeHtml(a.text || '')}" data-act-text="${idx}" />
        <div class="row">
          <select data-act-impact="${idx}" style="width: auto;">
            <option value="Essential" ${a.impact === 'Essential' ? 'selected' : ''}>Essential</option>
            <option value="Recommended" ${a.impact === 'Recommended' ? 'selected' : ''}>Recommended</option>
          </select>
          <select data-act-effort="${idx}" style="width: auto;">
            <option value="Quick Win" ${a.effort === 'Quick Win' ? 'selected' : ''}>Quick Win</option>
            <option value="Standard" ${a.effort === 'Standard' ? 'selected' : ''}>Standard</option>
            <option value="Deep Dive" ${a.effort === 'Deep Dive' ? 'selected' : ''}>Deep Dive</option>
          </select>
          <button type="button" class="btn btn-sm" data-act-del="${idx}" style="margin-left:auto;">Remove</button>
        </div>
      </div>`
    )
    .join('');

  el.querySelectorAll('[data-act-text]').forEach((inp) =>
    inp.addEventListener('input', () => {
      const i = Number(inp.dataset.actText);
      state.postActions[i].text = inp.value;
      if (!state.postActions[i].id) state.postActions[i].id = slugify(inp.value) || `step-${i + 1}`;
      renderPreview();
    })
  );
  el.querySelectorAll('[data-act-impact]').forEach((sel) =>
    sel.addEventListener('change', () => {
      state.postActions[Number(sel.dataset.actImpact)].impact = sel.value;
      renderPreview();
    })
  );
  el.querySelectorAll('[data-act-effort]').forEach((sel) =>
    sel.addEventListener('change', () => {
      state.postActions[Number(sel.dataset.actEffort)].effort = sel.value;
      renderPreview();
    })
  );
  el.querySelectorAll('[data-act-del]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.postActions.splice(Number(btn.dataset.actDel), 1);
      renderActionsEditor();
      renderPreview();
    })
  );
}

function renderSourcesEditor() {
  const el = $('#sources-editor-list');
  el.innerHTML = state.postSources
    .map(
      (s, idx) => `
      <div class="row" style="gap: 0.45rem;">
        <input type="text" placeholder="Source title" value="${escapeHtml(s.title || '')}" data-src-title="${idx}" style="flex:1;" />
        <input type="url" placeholder="https://..." value="${escapeHtml(s.url || '')}" data-src-url="${idx}" style="flex:1;" />
        <button type="button" class="btn btn-sm" data-src-del="${idx}">✕</button>
      </div>`
    )
    .join('');

  el.querySelectorAll('[data-src-title]').forEach((inp) =>
    inp.addEventListener('input', () => {
      state.postSources[Number(inp.dataset.srcTitle)].title = inp.value;
    })
  );
  el.querySelectorAll('[data-src-url]').forEach((inp) =>
    inp.addEventListener('input', () => {
      state.postSources[Number(inp.dataset.srcUrl)].url = inp.value;
    })
  );
  el.querySelectorAll('[data-src-del]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.postSources.splice(Number(btn.dataset.srcDel), 1);
      renderSourcesEditor();
    })
  );
}

$('#add-action-row').addEventListener('click', () => {
  state.postActions.push({
    id: `${slugify($('#post-title').value || 'step')}-${state.postActions.length + 1}`,
    text: '',
    effort: 'Quick Win',
    impact: 'Essential',
  });
  renderActionsEditor();
});

$('#add-source-row').addEventListener('click', () => {
  state.postSources.push({ title: '', url: '' });
  renderSourcesEditor();
});

$('#new-lesson-btn').addEventListener('click', () => startNewPost('lesson'));
$('#new-alert-btn').addEventListener('click', () => startNewPost('alert'));

$('#insert-code-dive-btn').addEventListener('click', () => {
  const snippet = `\n<details class="deep-dive">\n  <summary>Under the Hood: Code &amp; Pseudocode (for developers &amp; curious minds)</summary>\n\n\`\`\`python\n# Your cryptography or security snippet here\n\`\`\`\n\n</details>\n`;
  const ta = $('#post-body');
  ta.value = `${ta.value.trimEnd()}\n${snippet}`;
  renderPreview();
  toast('Inserted collapsible Code block');
});

function markdownToPreviewHtml(md = '') {
  // Lightweight safe preview supporting headings, code fences, details.deep-dive, lists, bold, links
  const blocks = [];
  let text = md.replace(/```(\w*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = blocks.length;
    blocks.push(`<pre><code>${escapeHtml(code.trimEnd())}</code></pre>`);
    return `@@BLOCK_${idx}@@`;
  });

  text = text
    .replace(/<details class="deep-dive">/g, '@@DETAILS_OPEN@@')
    .replace(/<\/details>/g, '@@DETAILS_CLOSE@@')
    .replace(/<summary>([\s\S]*?)<\/summary>/g, (_, s) => `@@SUMMARY_OPEN@@${s}@@SUMMARY_CLOSE@@`);

  let html = escapeHtml(text)
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/\n{2,}/g, '</p><p>');

  html = `<p>${html}</p>`
    .replace(/@@DETAILS_OPEN@@/g, '<details class="deep-dive" open>')
    .replace(/@@DETAILS_CLOSE@@/g, '</details>')
    .replace(/@@SUMMARY_OPEN@@/g, '<summary>')
    .replace(/@@SUMMARY_CLOSE@@/g, '</summary>')
    .replace(/@@BLOCK_(\d+)@@/g, (_, i) => blocks[Number(i)] || '');

  return html;
}

function renderPreview() {
  const title = $('#post-title').value || 'Untitled Post';
  const desc = $('#post-description').value || '';
  const actionsHtml = state.postActions
    .filter((a) => a.text && a.text.trim())
    .map(
      (a) =>
        `<div style="padding:0.45rem;border:1px solid var(--border);border-radius:8px;margin-top:0.35rem;background:#fff;">☐ ${escapeHtml(a.text)} <span class="badge badge-sage">${escapeHtml(a.impact)}</span></div>`
    )
    .join('');

  $('#post-preview').innerHTML = `
    <h1 style="margin-top:0;font-size:1.5rem;">${escapeHtml(title)}</h1>
    <p class="muted">${escapeHtml(desc)}</p>
    ${actionsHtml ? `<div style="border:2px solid var(--sage);border-radius:10px;padding:0.65rem;margin-bottom:1rem;background:var(--sage-soft);"><strong>Actionable Steps</strong>${actionsHtml}</div>` : ''}
    ${markdownToPreviewHtml($('#post-body').value)}
  `;
}

['#post-title', '#post-description', '#post-body'].forEach((sel) =>
  $(sel).addEventListener('input', renderPreview)
);

$('#preview-phone-btn').addEventListener('click', () => {
  $('#preview-shell').classList.add('phone-mode');
  $('#preview-phone-btn').classList.add('btn-sage');
  $('#preview-desktop-btn').classList.remove('btn-sage');
});

$('#preview-desktop-btn').addEventListener('click', () => {
  $('#preview-shell').classList.remove('phone-mode');
  $('#preview-desktop-btn').classList.add('btn-sage');
  $('#preview-phone-btn').classList.remove('btn-sage');
});

async function saveCurrentPost() {
  let name = $('#post-filename').value.trim();
  if (!name) {
    name = `${$('#post-date').value || todayIso()}-${slugify($('#post-title').value) || 'post'}.md`;
  }
  if (!name.endsWith('.md')) name += '.md';
  $('#post-filename').value = name;

  const tags = $('#post-tags')
    .value.split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const frontmatter = {
    title: $('#post-title').value.trim() || 'Untitled Post',
    description: $('#post-description').value.trim() || 'Practical cybersecurity takeaways.',
    type: $('#post-type').value,
    pubDate: $('#post-date').value || todayIso(),
    track: Number($('#post-track').value) || 1,
    tags: tags.length ? tags : ['basics'],
    actions: state.postActions.filter((a) => a.text && a.text.trim()),
    sources: state.postSources.filter((s) => s.title && s.url),
    draft: $('#post-draft').checked,
  };

  await api(`/api/posts/${encodeURIComponent(name)}`, {
    method: 'PUT',
    body: JSON.stringify({ frontmatter, body: $('#post-body').value }),
  });

  state.currentPostName = name;
  await loadPosts();
  toast(`Saved post: ${name}`);
}

$('#save-post-btn').addEventListener('click', saveCurrentPost);

$('#delete-post-btn').addEventListener('click', async () => {
  const name = $('#post-filename').value.trim();
  if (!name) return;
  if (!confirm(`Permanently delete post "${name}"? (Tip: check "Draft" instead if you only want to hide it from the live site.)`)) {
    return;
  }
  await api(`/api/posts/${encodeURIComponent(name)}`, { method: 'DELETE' });
  state.currentPostName = null;
  await loadPosts();
  if (state.posts.length > 0) {
    await openPost(state.posts[0].name);
  } else {
    startNewPost('lesson');
  }
  toast(`Deleted post: ${name}`);
});

// Ctrl+S shortcut for active editor
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    const activeTab = $('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'notes') {
      e.preventDefault();
      saveCurrentNote();
    } else if (activeTab === 'blog') {
      e.preventDefault();
      saveCurrentPost();
    }
  }
});

// ---- TAB 4: PUBLISH TO GITHUB ----

async function loadGitStatus() {
  const { data } = await api('/api/git/status');
  const box = $('#git-status-box');
  const hint = $('#git-setup-hint');

  if (!data.isRepo || !data.remote) {
    box.innerHTML = `<strong>Status:</strong> ${!data.isRepo ? 'Git repository not initialized yet.' : 'Git initialized, but no GitHub "origin" remote set yet.'}`;
    hint.style.display = 'block';
    $('#publish-push-btn').disabled = true;
    return;
  }

  hint.style.display = 'none';
  $('#publish-push-btn').disabled = false;
  box.innerHTML = `
    <div><strong>Branch:</strong> ${escapeHtml(data.branch || 'main')} · <strong>Remote:</strong> ${escapeHtml(data.remote)}</div>
    <div class="muted">${data.changes.length === 0 ? 'Working tree is clean (no unpublished changes).' : `${data.changes.length} changed file(s) ready to publish:`}</div>
    ${data.changes.length ? `<pre class="terminal-out" style="margin:0.35rem 0 0; max-height:140px;">${escapeHtml(data.changes.join('\n'))}</pre>` : ''}
  `;
}

$('#refresh-git-btn').addEventListener('click', loadGitStatus);

$('#build-check-btn').addEventListener('click', async () => {
  const btn = $('#build-check-btn');
  btn.disabled = true;
  $('#publish-log').textContent = 'Running astro build...';
  try {
    const { ok, data } = await api('/api/git/build', { method: 'POST' });
    $('#publish-log').textContent = data.output || (ok ? 'Build succeeded!' : 'Build failed.');
    toast(ok ? 'Build passed cleanly!' : 'Build failed — check log');
  } finally {
    btn.disabled = false;
  }
});

$('#publish-push-btn').addEventListener('click', async () => {
  const btn = $('#publish-push-btn');
  btn.disabled = true;
  $('#publish-log').textContent = 'Running build check, committing, and pushing to GitHub...';
  try {
    const message = $('#commit-message').value.trim();
    const { ok, data } = await api('/api/git/publish', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    $('#publish-log').textContent = data.output || '';
    if (ok) {
      $('#commit-message').value = '';
      toast('Published to GitHub!');
      loadGitStatus();
    } else {
      toast('Publish stopped — see output log');
    }
  } finally {
    btn.disabled = false;
  }
});

// ---- Initial Boot ----

async function boot() {
  renderTimer();
  await Promise.all([loadRoadmap(), loadCachedFeeds(), loadNotes(), loadPosts()]);
  if (state.posts.length > 0) {
    await openPost(state.posts[0].name);
  }
}

boot();
