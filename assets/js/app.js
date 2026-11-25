/* Router, shell (sidebar + top bar), theme and study-mode switching. */
(function () {
  const CCNA = window.CCNA; const { h, icon, store } = CCNA;
  const view = () => CCNA.$('#view');

  CCNA.qHash = (id, ctx) => `#/q/${id}` + (ctx && ctx.kind && ctx.kind !== 'all' ? `?l=${ctx.kind}${ctx.arg ? '&a=' + encodeURIComponent(ctx.arg) : ''}` : '');
  CCNA.go = function (hash, force) { if (location.hash === hash && force) route(); else location.hash = hash; };

  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?'); const params = new URLSearchParams(qs || '');
    return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params };
  }
  function listCtx(kind, arg) {
    kind = kind || 'all';
    const fn = CCNA.lists[kind] || CCNA.lists.all;
    let ids = fn(arg);
    return { kind, arg, ids, title: CCNA.listTitle(kind, arg) };
  }
  CCNA.listCtx = listCtx;

  async function route() {
    const { parts, params } = parse();
    const v = view(); v.innerHTML = ''; v.className = 'view'; CCNA.keyHandler = null; CCNA.stopTimers && CCNA.stopTimers();
    CCNA.$('.app').classList.remove('nav-open');
    const p0 = parts[0] || 'dashboard';
    let nav = p0;
    /* Lite copy (no question bank): only the notes pages are available. */
    if (CCNA.lite && p0 === 'dashboard') { location.hash = '#/notes'; return; }
    try {
      if (CCNA.lite && !LITE_OK.includes(p0)) {
        v.append(h('div', { class: 'empty' }, h('h3', null, 'Practice questions are not in this copy'),
          h('p', null, 'The study notes, cheat sheets and study plan work on their own. ', h('a', { href: '#/notes' }, 'Open the study notes'))));
      } else if (p0 === 'q') {
        const ctx = listCtx(params.get('l'), params.get('a'));
        if (!ctx.ids.includes(parts[1])) { const all = listCtx('all'); Object.assign(ctx, all); }
        nav = ctx.kind === 'all' ? 'list-all' : 'list-' + ctx.kind;
        if (ctx.kind === 'sub' || ctx.kind === 'domain') nav = 'topics';
        if (ctx.kind === 'revision') nav = 'revision';
        await CCNA.renderQuestion(v, parts[1], ctx);
      } else if (p0 === 'list') {
        nav = parts[1] === 'sub' || parts[1] === 'domain' ? 'topics' : 'list-' + (parts[1] || 'all');
        CCNA.views.list(v, parts[1] || 'all', parts[2]);
      } else if (CCNA.views[p0]) { CCNA.views[p0](v, parts.slice(1), params); }
      else CCNA.views.dashboard(v);
    } catch (err) {
      console.error(err);
      v.append(h('div', { class: 'empty' }, h('h3', null, 'This page failed to load'), h('p', null, String(err.message || err))));
    }
    if (p0 !== 'q') CCNA.setTopbar(null);
    CCNA.$$('.nav a').forEach((a) => a.setAttribute('aria-current', a.dataset.nav === nav ? 'page' : 'false'));
    window.scrollTo(0, 0);
    v.focus({ preventScroll: true });
  }
  CCNA.route = route;

  /* ---- sidebar ---- */
  const NAV = [
    ['dashboard', '#/dashboard', 'dash', 'Dashboard'],
    'Learn',
    ['notes', '#/notes', 'notes', 'Study notes'],
    ['concepts', '#/concepts', 'book', 'Concept library'],
    ['topics', '#/topics', 'topics', 'Topics'],
    'Practice',
    ['list-all', '#/list/all', 'list', 'All questions', () => CCNA.questions.length],
    ['list-bookmarks', '#/list/bookmarks', 'bookmark', 'Bookmarked', () => Object.keys(store.state.bookmarks).length],
    ['list-difficult', '#/list/difficult', 'flag', 'Marked difficult', () => Object.keys(store.state.difficult).length],
    ['list-incorrect', '#/list/incorrect', 'x', 'Incorrectly answered', () => CCNA.lists.incorrect().length],
    'Exam prep',
    ['revision', '#/revision', 'revise', 'Revision mode'],
    ['mock', '#/mock', 'timer', 'Mock exam'],
    ['stats', '#/stats', 'chart', 'Progress and statistics'],
  ];
  const LITE_OK = ['notes', 'concepts'];
  /* Lite copy keeps the full sidebar; practice pages show a notice instead of questions. */
  const NAV_LITE = NAV;
  function buildSidebar() {
    const nav = CCNA.$('.nav'); nav.innerHTML = '';
    (CCNA.lite ? NAV_LITE : NAV).forEach((n) => {
      if (typeof n === 'string') { nav.append(h('div', { class: 'nav-label' }, n)); return; }
      const [key, href, ic, label, count] = n;
      nav.append(h('a', { href, 'data-nav': key }, h('span', { html: icon(ic) }), label, count ? h('span', { class: 'count', 'data-count': key }, String(count())) : null));
    });
  }
  CCNA.refreshNav = function () {
    if (CCNA.lite) return;
    NAV.forEach((n) => { if (Array.isArray(n) && n[4]) { const el = CCNA.$(`[data-count="${n[0]}"]`); if (el) el.textContent = String(n[4]()); } });
    const st = store.state; const tried = Object.keys(st.answers).length;
    const el = CCNA.$('#overall'); if (el) { el.querySelector('span').style.width = (100 * tried / CCNA.questions.length).toFixed(1) + '%'; }
    const lb = CCNA.$('#overall-label'); if (lb && !CCNA._tbq) lb.innerHTML = `<b>${tried}</b> of ${CCNA.questions.length} attempted`;
  };

  /* ---- top bar ---- */
  CCNA.setTopbar = function (info) {
    CCNA._tbq = info;
    const lb = CCNA.$('#overall-label'), topic = CCNA.$('#tb-topic');
    if (info) {
      lb.innerHTML = `Question <b>${info.pos + 1}</b> of <b>${info.total}</b>` + (info.listTitle && info.listTitle !== 'All questions' ? ` · ${CCNA.esc(info.listTitle)}` : '');
      const s = CCNA.subById[info.q.s]; const subIds = CCNA.lists.sub(info.q.s);
      const done = subIds.filter((id) => store.answer(id)).length;
      topic.innerHTML = '';
      topic.append(h('a', { href: `#/list/sub/${info.q.s}`, class: 'tb-label', style: 'text-decoration:none' }, s.name.replace(/ \(.*\)$/, ''), ' ', h('b', null, `${done}/${subIds.length}`)),
        h('div', { class: 'bar aqua', style: 'width:90px', title: 'Topic progress' }, h('span', { style: `width:${(100 * done / subIds.length).toFixed(0)}%` })));
      CCNA.$('#overall span').style.width = ((info.pos + 1) / info.total * 100).toFixed(1) + '%';
    } else { topic.innerHTML = ''; CCNA.refreshNav(); }
  };

  function applyTheme(t) {
    if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    CCNA.$('#theme-btn').innerHTML = icon(dark ? 'sun' : 'moon');
    CCNA.$('#theme-btn').setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  function modeSwitch() {
    const seg = CCNA.$('#mode-seg');
    const set = (m) => { store.setting('mode', m); CCNA.$$('button', seg).forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false')); };
    CCNA.$$('button', seg).forEach((b) => b.addEventListener('click', () => {
      const m = b.dataset.m;
      if (m === 'revision') { CCNA.go('#/revision'); return; }
      if (m === 'mock') { CCNA.go('#/mock'); return; }
      set(m); if (location.hash.startsWith('#/q/')) route();
      CCNA.toast(m === 'learn' ? 'Learning mode: full explanations and hints' : 'Practice mode: quick feedback, explanation on demand');
    }));
    set(store.setting('mode') || 'learn');
  }

  document.addEventListener('DOMContentLoaded', () => {
    CCNA.lite = !CCNA.questions.length;
    buildSidebar(); modeSwitch();
    if (CCNA.lite) CCNA.$('#overall-label').textContent = 'CCNA 200-301 study notes';
    applyTheme(store.setting('theme') || 'dark');
    CCNA.$('#theme-btn').onclick = () => {
      const cur = document.documentElement.getAttribute('data-theme') || 'dark';
      const nxt = cur === 'dark' ? 'light' : 'dark'; store.setting('theme', nxt); applyTheme(nxt);
    };
    CCNA.$('.menu-btn').onclick = () => CCNA.$('.app').classList.toggle('nav-open');
    CCNA.$('.app').addEventListener('click', (e) => { if (e.target === CCNA.$('.app') ) CCNA.$('.app').classList.remove('nav-open'); });
    document.addEventListener('keydown', (e) => { if (CCNA.keyHandler && !e.altKey) CCNA.keyHandler(e); });
    window.addEventListener('hashchange', route);
    const ex = CCNA.questions.filter((q) => q.xb).length;
    CCNA.$('#foot').textContent = `${CCNA.questions.length} questions · ${ex} with full explanations`;
    route();
  });
})();
