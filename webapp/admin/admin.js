// CodeClub Arena admin dashboard. Plain ES module; the DOM is built with textContent only (names are user input).
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
const root = document.getElementById('app');

const h = (tag, props, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
};

const S = { sum: null, rows: [], total: 0, source: 'all', batch: '', q: '', sort: 'new', full: !!(tg && tg.isFullscreen), updated: null, loading: false, error: null };
const PAGE = 30;

async function api(path, method) {
  const r = await fetch('/api/admin' + path, { method: method || 'GET', headers: { Authorization: 'tma ' + (tg ? tg.initData : '') } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(body.error || 'error'); e.code = body.error; e.status = r.status; throw e; }
  return body;
}
const msgFor = (e) =>
  e.code === 'not_admin' ? 'Only admins can open this page.'
  : e.status === 401 ? 'Open this page from the bot with /dashboard.'
  : 'Something went wrong. Pull to refresh or try again.';

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const via = (s) => (s === 'qr' ? 'QR code' : 'Bot link');

function query(offset) {
  const p = new URLSearchParams({ source: S.source, limit: String(PAGE), offset: String(offset) });
  if (S.batch) p.set('batch', S.batch);
  if (S.q.trim()) p.set('q', S.q.trim());
  return '/members?' + p;
}

async function loadSummary() {
  try { S.sum = await api('/summary'); S.error = null; S.updated = new Date(); } catch (e) { S.error = msgFor(e); }
  render();
}
async function loadMembers(more) {
  if (S.loading) return;
  S.loading = true; if (!more) { S.rows = []; } render();
  try {
    const r = await api(query(more ? S.rows.length : 0));
    S.rows = more ? S.rows.concat(r.rows) : r.rows;
    S.total = r.total; S.error = null;
  } catch (e) { S.error = msgFor(e); }
  S.loading = false; render();
}
const reload = () => { loadSummary(); loadMembers(false); loadReview(); };

let timer;
function onSearch(e) {
  S.q = e.target.value;
  clearTimeout(timer);
  timer = setTimeout(() => loadMembers(false), 350);
}

function stat(label, value, cls) { return h('div', { class: 'stat' }, h('strong', null, value), h('span', { class: cls }, label)); }

function summaryView() {
  const s = S.sum;
  if (!s) return h('div', { class: 'skel' });
  return h('div', { class: 'stats five' },
    stat('Members', s.total),
    stat('Joined with a QR code', s.qr),
    stat('Joined with the bot link', s.link),
    stat('Last 24 hours', s.last24h),
    stat('Last 7 days', s.last7d));
}

function batchView() {
  const s = S.sum;
  if (!s || !s.byBatch.length) return null;
  return h('section', { class: 'card' },
    h('h3', { class: 'sub' }, 'By batch'),
    h('div', { class: 'legend' }, h('span', null, h('b', { style: 'background:var(--good)' }), 'QR code'), h('span', null, h('b', { style: 'background:var(--metal)' }), 'Bot link')),
    h('div', { class: 'bybatch' }, s.byBatch.map((b) => {
      const pct = (n) => (b.total ? (n / b.total) * 100 : 0) + '%';
      return h('div', { class: 'row', onclick: () => { S.batch = String(b.batchYear); loadMembers(false); window.scrollTo({ top: document.body.scrollHeight * 0.45, behavior: 'smooth' }); } },
        h('div', { class: 'grow' },
          h('div', { class: 'name' }, `Batch ${b.batchYear}`),
          h('div', { class: 'bar2' }, h('i', { class: 'q', style: 'width:' + pct(b.qr) }), h('i', { class: 'l', style: 'width:' + pct(b.link) })),
          h('div', { class: 'small' }, `${b.qr} QR code · ${b.link} bot link`)),
        h('span', { class: 'tag' }, b.total));
    })));
}

function qrView() {
  const s = S.sum;
  if (!s) return null;
  return h('section', { class: 'card' },
    h('h3', { class: 'sub' }, 'QR codes'),
    s.qrCodes.length
      ? h('div', { class: 'list' }, s.qrCodes.map((q) =>
          h('div', { class: 'row' },
            h('div', { class: 'grow' }, h('div', { class: 'name' }, `QR #${q.id}`), h('div', { class: 'small' }, `${q.uses} of ${q.maxUses} used · made ${when(q.createdAt)}`)),
            h('span', { class: 'tag ' + (q.state === 'active' ? 'qr' : 'warn') }, q.state))))
      : h('p', { class: 'muted' }, 'No QR code has been made yet. Send /qr to the bot.'));
}

function memberRow(m) {
  const who = [`Batch ${m.batchYear}`, m.username ? '@' + m.username : null, when(m.joinedAt)].filter(Boolean).join(' · ');
  return h('div', { class: 'row mrow' },
    h('div', { class: 'grow' }, h('div', { class: 'name' }, m.name), h('div', { class: 'small meta' }, who)),
    h('span', { class: 'c c-batch' }, m.batchYear),
    h('span', { class: 'c c-user' }, m.username ? '@' + m.username : ''),
    h('span', { class: 'c c-when' }, when(m.joinedAt)),
    h('span', { class: 'c c-tags' },
      m.status !== 'active' ? h('span', { class: 'tag warn' }, m.status) : null,
      h('span', { class: 'tag ' + m.source }, via(m.source))));
}

const SORTS = { new: 'Newest first', old: 'Oldest first', name: 'Name A to Z', batch: 'Batch' };
function sortedRows() {
  const r = S.rows.slice();
  const t = (m) => new Date(m.joinedAt).getTime();
  if (S.sort === 'old') r.sort((a, b) => t(a) - t(b));
  else if (S.sort === 'name') r.sort((a, b) => a.name.localeCompare(b.name));
  else if (S.sort === 'batch') r.sort((a, b) => a.batchYear - b.batchYear || a.name.localeCompare(b.name));
  else r.sort((a, b) => t(b) - t(a));
  return r;
}
const th = (label, key, alt) => h('button', { class: 'th', 'aria-pressed': String(S.sort === key || S.sort === alt), onclick: () => { S.sort = S.sort === key && alt ? alt : key; render(); } }, label);

async function loadReview() {
  try { S.review = await api('/review'); } catch (e) { S.review = null; }
  render();
}
async function verify(r) {
  if (!window.confirm(`Verify ${r.name}? Only after you met them and saw them solve questions without help.`)) return;
  try { await api('/verify/' + r.telegramId, 'POST'); toast('Verified'); } catch (e) { toast(msgFor(e)); }
  loadReview();
}
function toast(t) { const el = h('div', { class: 'toast', role: 'status' }, t); document.body.append(el); setTimeout(() => el.remove(), 2200); }

function reviewView() {
  const rv = S.review;
  if (!rv) return null;
  const who = (r) => h('div', { class: 'grow' }, h('div', { class: 'name' }, r.name, r.username ? ' @' + r.username : ''), h('div', { class: 'small' }, `Batch ${r.batchYear} · ${r.xp.toLocaleString()} XP`));
  return h('section', { class: 'card' },
    h('h3', { class: 'sub' }, 'Review'),
    h('p', { class: 'small muted' }, 'A signal, not proof. Meet them before you decide.'),
    h('h4', { class: 'small' }, `Waiting for an in-person check (${rv.pending.length})`),
    rv.pending.length
      ? h('div', { class: 'list' }, rv.pending.slice(0, 10).map((r) => h('div', { class: 'row' }, who(r), h('button', { class: 'btn ghost small', onclick: () => verify(r) }, 'Verify'))))
      : h('p', { class: 'muted small' }, 'Nobody is waiting.'),
    h('h4', { class: 'small' }, `Worth a quick check (${rv.flags.length})`),
    rv.flags.length
      ? h('div', { class: 'list' }, rv.flags.slice(0, 10).map((r) => h('div', { class: 'row' }, who(r), h('div', { class: 'small', style: 'max-width:55%' }, r.flag.reasons.join(', ')), h('span', { class: 'tag ' + (r.flag.level === 'high' ? 'warn' : '') }, r.flag.level))))
      : h('p', { class: 'muted small' }, 'Nobody stands out.'));
}

function membersView() {
  const batches = S.sum ? S.sum.byBatch.map((b) => b.batchYear) : [];
  const seg = (v, label) => h('button', { 'aria-pressed': String(S.source === v), onclick: () => { S.source = v; loadMembers(false); } }, label);
  return h('section', { class: 'card' },
    h('h3', { class: 'sub' }, `Members${S.total ? ` (${S.total})` : ''}`),
    h('div', { class: 'filters' },
      h('div', { class: 'seg' }, seg('all', 'All'), seg('qr', 'QR code'), seg('link', 'Bot link')),
      h('div', { class: 'two three' },
        h('select', { 'aria-label': 'Sort', onchange: (e) => { S.sort = e.target.value; render(); } },
          Object.entries(SORTS).map(([k, v]) => h('option', { value: k, selected: k === S.sort }, v))),
        h('select', { 'aria-label': 'Batch', onchange: (e) => { S.batch = e.target.value; loadMembers(false); } },
          h('option', { value: '' }, 'All batches'),
          batches.map((y) => h('option', { value: String(y), selected: String(y) === S.batch }, `Batch ${y}`))),
        h('input', { type: 'search', placeholder: 'Search name or @username', value: S.q, oninput: onSearch, 'aria-label': 'Search' }))),
    S.rows.length
      ? h('div', { class: 'list' },
          h('div', { class: 'thead' }, th('Name', 'name'), th('Batch', 'batch'), h('span', null, 'Username'), th('Joined', 'new', 'old'), h('span', null, 'How')),
          sortedRows().map(memberRow))
      : (S.loading ? h('div', { class: 'skel' }) : h('p', { class: 'muted' }, 'Nobody matches these filters.')),
    S.rows.length < S.total
      ? h('button', { class: 'btn ghost block', disabled: S.loading, onclick: () => loadMembers(true) }, S.loading ? 'Loading…' : `Show more (${S.total - S.rows.length} left)`)
      : null,
    h('p', { class: 'small muted' }, 'Need a spreadsheet? Send /members to the bot and it replies with a CSV file.'));
}

const canFull = !!(tg && tg.requestFullscreen);
function toggleFull() {
  try { if (!tg) return; if (tg.isFullscreen) tg.exitFullscreen(); else if (canFull) tg.requestFullscreen(); else tg.expand(); } catch { /* older Telegram */ }
}
if (tg) {
  try {
    tg.onEvent('fullscreenChanged', () => { S.full = !!tg.isFullscreen; render(); });
    tg.onEvent('safeAreaChanged', render);
    tg.onEvent('contentSafeAreaChanged', render);
  } catch { /* older Telegram */ }
}

function render() {
  const hm = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  root.replaceChildren(
    h('main', { class: 'screen adm' + (S.full ? ' full' : '') },
      h('div', { class: 'adm-head' },
        h('div', null, h('h1', null, 'Admin dashboard'), S.updated ? h('div', { class: 'small muted' }, 'Updated ' + hm(S.updated) + ' · refreshes every minute') : null),
        h('div', { class: 'adm-actions' },
          canFull ? h('button', { class: 'btn ghost small', onclick: toggleFull }, S.full ? 'Exit full screen' : 'Full screen') : null,
          h('button', { class: 'btn ghost small', onclick: reload }, 'Refresh'))),
      S.error ? h('div', { class: 'empty' }, h('p', null, S.error)) : null,
      summaryView(),
      h('div', { class: 'adm-grid' }, h('div', { class: 'adm-side' }, reviewView(), batchView(), qrView()), membersView())));
}

if (!tg || !tg.initData) {
  root.append(h('main', { class: 'screen' }, h('div', { class: 'empty' }, h('h2', { class: 'title' }, 'Open from Telegram'), h('p', null, 'Send /dashboard to the bot and tap the button.'))));
} else {
  render();
  reload();
  setInterval(() => { if (!document.hidden) loadSummary(); }, 60000);
}
