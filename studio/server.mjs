import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { INITIAL_ROADMAP_ITEMS } from './seed-roadmap.mjs';
import { scanAllFeeds, DEFAULT_FEEDS } from './feeds.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(__dirname, 'public');
const STUDIO_DATA_DIR = path.join(ROOT_DIR, 'studio-data');
const NOTES_DIR = path.join(ROOT_DIR, 'notes');
const POSTS_DIR = path.join(ROOT_DIR, 'src', 'content', 'posts');

const ROADMAP_FILE = path.join(STUDIO_DATA_DIR, 'roadmap-queue.json');
const FEED_CACHE_FILE = path.join(STUDIO_DATA_DIR, 'feed-cache.json');
const PORT = Number(process.env.STUDIO_PORT || 4322);
const HOST = '127.0.0.1';

fs.mkdirSync(STUDIO_DATA_DIR, { recursive: true });
fs.mkdirSync(NOTES_DIR, { recursive: true });
fs.mkdirSync(POSTS_DIR, { recursive: true });

// ---- Helpers ----

function sendJson(res, status, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function safeFilePath(baseDir, rawName) {
  const cleanName = path.basename(rawName);
  if (!cleanName || cleanName !== rawName || !cleanName.endsWith('.md')) {
    throw new Error('Invalid markdown filename');
  }
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(path.resolve(baseDir) + path.sep)) {
    throw new Error('Path traversal blocked');
  }
  return resolved;
}

// ---- Roadmap State ----

function loadRoadmapState() {
  if (!fs.existsSync(ROADMAP_FILE)) {
    const initial = {
      todayFocus: {
        title: INITIAL_ROADMAP_ITEMS[0].title,
        track: INITIAL_ROADMAP_ITEMS[0].track,
        sourceName: INITIAL_ROADMAP_ITEMS[0].sourceName,
        sourceUrl: INITIAL_ROADMAP_ITEMS[0].sourceUrl,
        tags: INITIAL_ROADMAP_ITEMS[0].tags,
        type: 'lesson',
        roadmapItemId: INITIAL_ROADMAP_ITEMS[0].id,
      },
      items: INITIAL_ROADMAP_ITEMS,
    };
    fs.writeFileSync(ROADMAP_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(ROADMAP_FILE, 'utf8'));
}

function saveRoadmapState(state) {
  fs.writeFileSync(ROADMAP_FILE, JSON.stringify(state, null, 2), 'utf8');
}

// ---- Frontmatter Parser & Serializer for Astro Posts ----

function unquote(val = '') {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return s;
}

function quoteYaml(val = '') {
  return `"${String(val).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function parsePostMarkdown(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return {
      frontmatter: {
        title: '',
        description: '',
        type: 'lesson',
        pubDate: new Date().toISOString().slice(0, 10),
        track: 1,
        tags: [],
        actions: [],
        sources: [],
        draft: true,
      },
      body: raw,
    };
  }

  const yamlText = match[1];
  const body = match[2].replace(/^\r?\n/, '');
  const lines = yamlText.split(/\r?\n/);

  const fm = {
    title: '',
    description: '',
    type: 'lesson',
    pubDate: new Date().toISOString().slice(0, 10),
    track: 1,
    tags: [],
    actions: [],
    sources: [],
    draft: false,
  };

  let section = null;
  let currentObj = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    // Top-level key
    const topMatch = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (topMatch) {
      const [, key, rest] = topMatch;
      currentObj = null;
      if (key === 'tags' || key === 'actions' || key === 'sources') {
        section = key;
        if (rest.trim() === '[]') section = null;
      } else {
        section = null;
        const val = unquote(rest);
        if (key === 'track') fm.track = Number.parseInt(val, 10) || 1;
        else if (key === 'draft') fm.draft = val === 'true';
        else if (key === 'type') fm.type = val === 'alert' ? 'alert' : 'lesson';
        else if (key in fm) fm[key] = val;
      }
      continue;
    }

    // List item inside tags / actions / sources
    if (section === 'tags') {
      const tagMatch = line.match(/^\s*-\s*(.+)$/);
      if (tagMatch) fm.tags.push(unquote(tagMatch[1]));
    } else if (section === 'actions' || section === 'sources') {
      const itemStart = line.match(/^\s*-\s+([a-zA-Z0-9_]+):\s*(.*)$/);
      if (itemStart) {
        currentObj = { [itemStart[1]]: unquote(itemStart[2]) };
        fm[section].push(currentObj);
      } else if (currentObj) {
        const propMatch = line.match(/^\s+([a-zA-Z0-9_]+):\s*(.*)$/);
        if (propMatch) {
          currentObj[propMatch[1]] = unquote(propMatch[2]);
        }
      }
    }
  }

  return { frontmatter: fm, body };
}

function serializePostMarkdown(fm, body) {
  const tags = Array.isArray(fm.tags) && fm.tags.length > 0 ? fm.tags : ['basics'];
  const actions = Array.isArray(fm.actions) ? fm.actions.filter((a) => a.text && a.text.trim()) : [];
  const sources = Array.isArray(fm.sources) ? fm.sources.filter((s) => s.title && s.url) : [];

  const lines = [
    '---',
    `title: ${quoteYaml(fm.title || 'Untitled Post')}`,
    `description: ${quoteYaml(fm.description || 'Practical takeaways and actionable steps.')}`,
    `type: ${quoteYaml(fm.type === 'alert' ? 'alert' : 'lesson')}`,
    `pubDate: ${fm.pubDate || new Date().toISOString().slice(0, 10)}`,
    `track: ${Math.min(7, Math.max(1, Number(fm.track) || 1))}`,
    'tags:',
    ...tags.map((t) => `  - ${String(t).trim().toLowerCase()}`),
  ];

  if (actions.length > 0) {
    lines.push('actions:');
    actions.forEach((a, idx) => {
      const id = (a.id || `action-${idx + 1}`).trim();
      lines.push(`  - id: ${quoteYaml(id)}`);
      lines.push(`    text: ${quoteYaml(a.text.trim())}`);
      lines.push(`    effort: ${quoteYaml(a.effort || 'Quick Win')}`);
      lines.push(`    impact: ${quoteYaml(a.impact || 'Essential')}`);
    });
  } else {
    lines.push('actions: []');
  }

  if (sources.length > 0) {
    lines.push('sources:');
    sources.forEach((s) => {
      lines.push(`  - title: ${quoteYaml(s.title.trim())}`);
      lines.push(`    url: ${quoteYaml(s.url.trim())}`);
    });
  } else {
    lines.push('sources: []');
  }

  lines.push(`draft: ${Boolean(fm.draft)}`);
  lines.push('---', '', (body || '').trimEnd(), '');

  return lines.join('\n');
}

// ---- Git & Build Helpers ----

async function runAstroBuild() {
  const astroBin = path.join(ROOT_DIR, 'node_modules', 'astro', 'astro.js');
  return execFileAsync(process.execPath, [astroBin, 'build'], {
    cwd: ROOT_DIR,
    timeout: 120000,
  });
}

async function getGitStatus() {
  try {
    const { stdout: statusOut } = await execFileAsync('git', ['status', '--short'], { cwd: ROOT_DIR });
    let branch = '';
    try {
      const { stdout: branchOut } = await execFileAsync('git', ['branch', '--show-current'], { cwd: ROOT_DIR });
      branch = branchOut.trim();
    } catch {
      branch = '';
    }
    let remote = '';
    try {
      const { stdout: remoteOut } = await execFileAsync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT_DIR });
      remote = remoteOut.trim();
    } catch {
      remote = '';
    }
    return {
      isRepo: true,
      branch,
      remote,
      changes: statusOut
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter(Boolean),
    };
  } catch {
    return { isRepo: false, branch: '', remote: '', changes: [] };
  }
}

// ---- Static File Serving ----

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

function serveStatic(reqPath, res) {
  const target = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const fullPath = path.resolve(PUBLIC_DIR, target);
  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(fullPath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

// ---- HTTP Router ----

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    // --- Roadmap APIs ---
    if (pathname === '/api/roadmap' && method === 'GET') {
      return sendJson(res, 200, loadRoadmapState());
    }

    if (pathname === '/api/roadmap/focus' && method === 'POST') {
      const body = await readJsonBody(req);
      const state = loadRoadmapState();
      state.todayFocus = {
        title: String(body.title || '').trim(),
        track: Math.min(7, Math.max(1, Number(body.track) || 1)),
        sourceName: String(body.sourceName || '').trim(),
        sourceUrl: String(body.sourceUrl || '').trim(),
        tags: Array.isArray(body.tags) ? body.tags : [],
        type: body.type === 'alert' ? 'alert' : 'lesson',
        roadmapItemId: body.roadmapItemId || null,
      };
      saveRoadmapState(state);
      return sendJson(res, 200, state);
    }

    if (pathname === '/api/roadmap/item' && method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.title || !String(body.title).trim()) {
        return sendJson(res, 400, { error: 'Title is required' });
      }
      const state = loadRoadmapState();
      const newItem = {
        id: `custom-${Date.now()}`,
        track: Math.min(7, Math.max(1, Number(body.track) || 1)),
        title: String(body.title).trim(),
        sourceName: String(body.sourceName || 'Personal Topic').trim(),
        sourceUrl: String(body.sourceUrl || '').trim(),
        kind: body.kind || 'custom',
        tags: Array.isArray(body.tags) ? body.tags : [],
        status: 'proposed',
      };
      state.items.unshift(newItem);
      saveRoadmapState(state);
      return sendJson(res, 201, state);
    }

    const roadmapItemMatch = pathname.match(/^\/api\/roadmap\/item\/([^/]+)$/);
    if (roadmapItemMatch && method === 'PATCH') {
      const id = decodeURIComponent(roadmapItemMatch[1]);
      const body = await readJsonBody(req);
      const state = loadRoadmapState();
      const item = state.items.find((i) => i.id === id);
      if (!item) return sendJson(res, 404, { error: 'Item not found' });
      if (['proposed', 'done', 'skipped'].includes(body.status)) {
        item.status = body.status;
      }
      saveRoadmapState(state);
      return sendJson(res, 200, state);
    }

    if (roadmapItemMatch && method === 'DELETE') {
      const id = decodeURIComponent(roadmapItemMatch[1]);
      const state = loadRoadmapState();
      state.items = state.items.filter((i) => i.id !== id);
      saveRoadmapState(state);
      return sendJson(res, 200, state);
    }

    // --- Live News & YouTube Feed Scanner APIs ---
    if (pathname === '/api/feeds' && method === 'GET') {
      if (fs.existsSync(FEED_CACHE_FILE)) {
        return sendJson(res, 200, JSON.parse(fs.readFileSync(FEED_CACHE_FILE, 'utf8')));
      }
      return sendJson(res, 200, {
        scannedAt: null,
        sources: DEFAULT_FEEDS.map((f) => ({ feed: f.name, ok: null, count: 0 })),
        items: [],
      });
    }

    if (pathname === '/api/feeds/scan' && method === 'POST') {
      const data = await scanAllFeeds(DEFAULT_FEEDS);
      fs.writeFileSync(FEED_CACHE_FILE, JSON.stringify(data, null, 2), 'utf8');
      return sendJson(res, 200, data);
    }

    // --- Private Notes APIs (notes/*.md) ---
    if (pathname === '/api/notes' && method === 'GET') {
      const files = fs
        .readdirSync(NOTES_DIR)
        .filter((f) => f.endsWith('.md'))
        .map((name) => {
          const stat = fs.statSync(path.join(NOTES_DIR, name));
          return { name, updatedAt: stat.mtime.toISOString(), size: stat.size };
        })
        .sort((a, b) => b.name.localeCompare(a.name));
      return sendJson(res, 200, { notes: files });
    }

    const noteMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (noteMatch) {
      const filename = decodeURIComponent(noteMatch[1]);
      const fullPath = safeFilePath(NOTES_DIR, filename);

      if (method === 'GET') {
        if (!fs.existsSync(fullPath)) return sendJson(res, 404, { error: 'Note not found' });
        return sendJson(res, 200, { name: filename, content: fs.readFileSync(fullPath, 'utf8') });
      }
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        fs.writeFileSync(fullPath, String(body.content ?? ''), 'utf8');
        return sendJson(res, 200, { ok: true, name: filename });
      }
      if (method === 'DELETE') {
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- Blog Posts APIs (src/content/posts/*.md) ---
    if (pathname === '/api/posts' && method === 'GET') {
      const files = fs
        .readdirSync(POSTS_DIR)
        .filter((f) => f.endsWith('.md'))
        .map((name) => {
          const raw = fs.readFileSync(path.join(POSTS_DIR, name), 'utf8');
          const { frontmatter } = parsePostMarkdown(raw);
          return {
            name,
            title: frontmatter.title || name,
            type: frontmatter.type,
            track: frontmatter.track,
            pubDate: frontmatter.pubDate,
            draft: frontmatter.draft,
            actionCount: frontmatter.actions.length,
          };
        })
        .sort((a, b) => String(b.pubDate).localeCompare(String(a.pubDate)) || b.name.localeCompare(a.name));
      return sendJson(res, 200, { posts: files });
    }

    const postMatch = pathname.match(/^\/api\/posts\/([^/]+)$/);
    if (postMatch) {
      const filename = decodeURIComponent(postMatch[1]);
      const fullPath = safeFilePath(POSTS_DIR, filename);

      if (method === 'GET') {
        if (!fs.existsSync(fullPath)) return sendJson(res, 404, { error: 'Post not found' });
        const raw = fs.readFileSync(fullPath, 'utf8');
        const parsed = parsePostMarkdown(raw);
        return sendJson(res, 200, { name: filename, ...parsed });
      }
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        const markdown = serializePostMarkdown(body.frontmatter || {}, body.body || '');
        fs.writeFileSync(fullPath, markdown, 'utf8');
        return sendJson(res, 200, { ok: true, name: filename });
      }
      if (method === 'DELETE') {
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- Git & Build APIs ---
    if (pathname === '/api/git/status' && method === 'GET') {
      return sendJson(res, 200, await getGitStatus());
    }

    if (pathname === '/api/git/build' && method === 'POST') {
      try {
        const { stdout, stderr } = await runAstroBuild();
        return sendJson(res, 200, { ok: true, output: `${stdout}\n${stderr}`.trim() });
      } catch (err) {
        return sendJson(res, 400, {
          ok: false,
          output: `${err.stdout || ''}\n${err.stderr || err.message || 'Build failed'}`.trim(),
        });
      }
    }

    if (pathname === '/api/git/publish' && method === 'POST') {
      const body = await readJsonBody(req);
      const commitMessage = String(body.message || '').trim() || `Update My CyberSec Journey (${new Date().toISOString().slice(0, 10)})`;
      const log = [];

      const status = await getGitStatus();
      if (!status.isRepo) {
        return sendJson(res, 400, { ok: false, output: 'Git is not initialized yet. Follow the 3-step setup commands below first.' });
      }
      if (!status.remote) {
        return sendJson(res, 400, { ok: false, output: 'No GitHub remote ("origin") configured yet. Add your GitHub repo remote first.' });
      }

      // 1. Pre-flight Astro build check
      try {
        log.push('▶ Running pre-flight build check (astro build)...');
        const buildRes = await runAstroBuild();
        log.push('✓ Build passed cleanly!');
        if (buildRes.stdout) log.push(buildRes.stdout.trim().split('\n').slice(-4).join('\n'));
      } catch (err) {
        log.push('✗ Build failed — push cancelled so broken content is not published.');
        log.push(`${err.stdout || ''}\n${err.stderr || err.message}`.trim());
        return sendJson(res, 400, { ok: false, output: log.join('\n') });
      }

      // 2. git add, commit, push
      try {
        log.push('\n▶ Staging changes (notes/ and studio-data/ remain ignored)...');
        await execFileAsync('git', ['add', '-A'], { cwd: ROOT_DIR });

        const { stdout: staged } = await execFileAsync('git', ['status', '--short'], { cwd: ROOT_DIR });
        if (!staged.trim()) {
          log.push('Nothing new to commit — working tree is already clean.');
          return sendJson(res, 200, { ok: true, output: log.join('\n') });
        }

        log.push(`▶ Committing: "${commitMessage}"`);
        const commitRes = await execFileAsync('git', ['commit', '-m', commitMessage], { cwd: ROOT_DIR });
        log.push(commitRes.stdout.trim());

        log.push('\n▶ Pushing to GitHub...');
        const pushRes = await execFileAsync('git', ['push'], { cwd: ROOT_DIR, timeout: 60000 });
        log.push(`${pushRes.stdout || ''}\n${pushRes.stderr || ''}`.trim() || '✓ Pushed to GitHub!');
        log.push('\n🎉 Done! GitHub Actions will automatically update your live GitHub Pages site.');

        return sendJson(res, 200, { ok: true, output: log.join('\n') });
      } catch (err) {
        log.push(`✗ Git error: ${err.stderr || err.stdout || err.message}`);
        return sendJson(res, 500, { ok: false, output: log.join('\n') });
      }
    }

    // --- Static Studio Frontend ---
    if (method === 'GET') {
      return serveStatic(pathname, res);
    }

    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : 'Internal error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n✨ My CyberSec Journey — Local Writing & Learning Studio`);
  console.log(`   Open in your browser: http://${HOST}:${PORT}`);
  console.log(`   Local-only (127.0.0.1) — never deployed to GitHub Pages.\n`);
});
