/* App shell: router, navigation, theme, search palette, daily goal and streak chrome, starfield. */
(function () {
  const Z = window.Z2H, h = Z.h, $ = Z.$;

  /* ---------- page leave hooks (timers etc.) ---------- */
  let leave = [];
  Z.onLeave = (fn) => leave.push(fn);

  /* ---------- theme ---------- */
  const THEMES = ['cream', 'dark', 'light'], THEME_BG = { cream: '#fbf5e6', dark: '#0b0d1a', light: '#f4f5fb' };
  Z.setTheme = (t) => { if (!THEMES.includes(t)) t = 'dark'; document.documentElement.setAttribute('data-theme', t); Z.store.setting('theme', t); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = THEME_BG[t]; paintTheme(); };
  const paintTheme = () => { const t = Z.store.setting('theme'), nx = THEMES[(THEMES.indexOf(t) + 1) % THEMES.length]; $('#theme-btn').innerHTML = Z.icon(nx === 'dark' ? 'moon' : 'sun'); $('#theme-btn').setAttribute('aria-label', 'Theme: ' + t + '. Click to switch to ' + nx); $('#theme-btn').title = 'Theme: ' + t + ' (click for ' + nx + ')'; };

  /* ---------- navigation ---------- */
  const NAV = [
    ['Learn', [['home', '#/', 'Dashboard', 'home'], ['learn', '#/learn', 'Roadmap and lessons', 'map'], ['animations', '#/animations', 'Animated diagrams', 'grid'], ['cheats', '#/cheats', 'Cheat sheets', 'list'], ['revision', '#/revision', 'Revision notes', 'notes']]],
    ['Practise', [['flashcards', '#/flashcards', 'Flashcards', 'layers'], ['practice', '#/practice', 'Practice questions', 'help'], ['bank', '#/bank', 'Question bank', 'list'], ['clinic', '#/clinic', 'Troubleshooting clinic', 'alert'], ['mock', '#/mock', 'Mock exams', 'timer']]],
    ['Tools', [['labs', '#/labs', 'Hands-on shell labs', 'flask'], ['api', '#/api', 'API console', 'terminal'], ['formats', '#/formats', 'Data format lab', 'hash']]],
    ['Me', [['bookmarks', '#/bookmarks', 'Bookmarks and notes', 'bookmark'], ['progress', '#/progress', 'Progress and settings', 'chart']]],
  ];
  const navEls = {};
  function buildNav() {
    const nav = $('#nav'); nav.innerHTML = '';
    NAV.forEach(([g, items]) => { nav.append(h('div', { class: 'nav-g' }, g)); items.forEach(([k, href, label, ic]) => { const badge = h('span', { class: 'nb' }); const a = h('a', { class: 'nav-i', href, 'data-k': k }, h('span', { class: 'ni', html: Z.icon(ic) }), h('span', { class: 'nl' }, label), badge); navEls[k] = { a, badge }; nav.append(a); }); });
  }
  const routeKey = (r) => ({ '': 'home', lesson: 'learn', lab: 'labs' }[r] || r);

  /* ---------- chrome (goal, streak, badges) ---------- */
  Z.refreshChrome = function () {
    const xp = Z.dayXp(), goal = Z.store.setting('goal'), p = Z.progress();
    const g = $('#goal'); if (g) g.innerHTML = Z.ring(Math.min(1, xp / goal), 40, '', '') + '<span class="g-t"><b>' + xp + '/' + goal + '</b><small>XP today</small></span>';
    const s = $('#streak'); if (s) { const n = Z.streakNow(); s.innerHTML = Z.icon('flame') + '<b>' + n + '</b>'; s.classList.toggle('on', n > 0); }
    if (navEls.learn) { navEls.learn.badge.textContent = p.done + '/' + p.total; const due = Z.dueCards().length; navEls.flashcards.badge.textContent = due ? String(due) : ''; navEls.flashcards.badge.classList.toggle('hot', due > 0); const bm = Object.keys(Z.store.state.bookmarks).length; navEls.bookmarks.badge.textContent = bm ? String(bm) : ''; const ld = Z.labs.filter((l) => Z.labProgress(l.id).done).length; navEls.labs.badge.textContent = ld + '/' + Z.labs.length; }
  };

  /* ---------- router ---------- */
  const routes = { '': 'home', learn: 'learn', lesson: 'lesson', animations: 'animations', cheats: 'cheats', api: 'api', formats: 'formats', clinic: 'clinic', labs: 'labs', lab: 'lab', flashcards: 'flashcards', practice: 'practice', bank: 'bank', mock: 'mock', revision: 'revision', bookmarks: 'bookmarks', progress: 'progress' };
  const TITLES = { home: 'Dashboard', learn: 'Roadmap', animations: 'Animated diagrams', cheats: 'Cheat sheets', api: 'API console', formats: 'Data format lab', clinic: 'Troubleshooting clinic', labs: 'Shell labs', lab: 'Lab', flashcards: 'Flashcards', practice: 'Practice', bank: 'Question bank', mock: 'Mock exams', revision: 'Revision notes', bookmarks: 'Bookmarks and notes', progress: 'Progress' };
  function render() {
    leave.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); leave = [];
    const p = Z.parse(), key = p.parts[0] || '', view = routes[key]; const host = $('#view');
    host.innerHTML = ''; host.style.removeProperty('--hue'); host.classList.remove('enter'); void host.offsetWidth; host.classList.add('enter');
    Object.keys(navEls).forEach((k) => navEls[k].a.classList.toggle('on', k === routeKey(key)));
    try {
      if (!view || !Z.views[view]) { host.append(h('div', { class: 'empty' }, h('h2', null, 'Page not found'), h('p', { class: 'muted' }, 'That address does not exist.'), h('a', { class: 'btn primary', href: '#/' }, 'Go to the dashboard'))); document.title = 'Not found · AUTOCOR Classroom'; }
      else { Z.views[view](host, p); const l = key === 'lesson' && Z.lessonById[p.parts[1]]; document.title = (l ? l.title : TITLES[view]) + ' · AUTOCOR Classroom'; }
    } catch (err) {
      console.error(err); host.innerHTML = ''; host.append(h('div', { class: 'empty' }, h('h2', null, 'Something went wrong on this page'), h('p', { class: 'muted' }, String(err && err.message || err)), h('a', { class: 'btn', href: '#/' }, 'Back to the dashboard')));
    }
    window.scrollTo(0, 0); closeMenu(); Z.refreshChrome();
  }

  /* ---------- mobile menu ---------- */
  const openMenu = () => document.body.classList.add('menu-open'), closeMenu = () => document.body.classList.remove('menu-open');

  /* ---------- search palette ---------- */
  let sel = 0, results = [];
  const pal = () => $('#palette');
  function openPal() { pal().hidden = false; const i = $('#pal-input'); i.value = ''; i.focus(); drawPal(); }
  function closePal() { pal().hidden = true; }
  function drawPal() {
    const q = $('#pal-input').value, list = $('#pal-list'); list.innerHTML = '';
    results = q.trim() ? Z.search(q, 12) : Z.searchIndex().filter((e) => e.type === 'Page').slice(0, 12); sel = 0;
    if (!results.length) { list.append(h('div', { class: 'pal-empty' }, 'No results for "' + q + '". Try a tool name like Terraform, a term like idempotent, or a topic like RESTCONF.')); return; }
    results.forEach((e, i) => list.append(h('a', { class: 'pal-i' + (i === 0 ? ' on' : ''), href: e.href, onclick: closePal, onmousemove: () => mark(i) }, h('span', { class: 'pi', html: Z.icon(e.ic) }), h('div', null, h('b', null, e.title.length > 70 ? e.title.slice(0, 70) + '...' : e.title), e.sub ? h('small', null, e.sub.length > 90 ? e.sub.slice(0, 90) + '...' : e.sub) : null), h('span', { class: 'chip plain' }, e.type))));
  }
  function mark(i) { sel = i; Z.$$('.pal-i').forEach((a, k) => a.classList.toggle('on', k === i)); const a = Z.$$('.pal-i')[i]; if (a) a.scrollIntoView({ block: 'nearest' }); }

  /* ---------- starfield ---------- */
  function stars() {
    const c = $('#stars'); if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const x = c.getContext('2d'); let w, hgt, pts = [], raf = 0;
    const size = () => { w = c.width = innerWidth; hgt = c.height = innerHeight; pts = Array.from({ length: Math.min(90, Math.round(w * hgt / 22000)) }, () => ({ x: Math.random() * w, y: Math.random() * hgt, r: Math.random() * 1.3 + .3, s: Math.random() * .25 + .05, t: Math.random() * 6 })); };
    const frame = (ts) => { x.clearRect(0, 0, w, hgt); const th = document.documentElement.getAttribute('data-theme'), dark = th === 'dark'; pts.forEach((p) => { p.y -= p.s; if (p.y < -2) { p.y = hgt + 2; p.x = Math.random() * w; } const a = .35 + .35 * Math.sin(ts / 900 + p.t); x.fillStyle = dark ? 'rgba(200,210,255,' + a + ')' : th === 'cream' ? 'rgba(190,120,60,' + a * .55 + ')' : 'rgba(90,100,200,' + a * .6 + ')'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); }); raf = requestAnimationFrame(frame); };
    size(); addEventListener('resize', size); document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame); }); raf = requestAnimationFrame(frame);
  }

  /* ---------- boot ---------- */
  function boot() {
    $('#logo').innerHTML = '<svg viewBox="0 0 32 32"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset=".55" stop-color="#22d3ee"/><stop offset="1" stop-color="#ff5fa2"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M12 10l-6 6 6 6M20 10l6 6-6 6M17.500 8l-3 16" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
    $('#menu-btn').innerHTML = Z.icon('menu'); $('#search-ico').innerHTML = Z.icon('search'); $('#pal-ico').innerHTML = Z.icon('search');
    buildNav(); paintTheme();
    $('#theme-btn').onclick = () => Z.setTheme(THEMES[(THEMES.indexOf(Z.store.setting('theme')) + 1) % THEMES.length]);
    $('#menu-btn').onclick = openMenu; $('#scrim').onclick = closeMenu; $('#search-btn').onclick = openPal;
    $('#goal').onclick = () => Z.go('#/progress'); $('#streak').onclick = () => Z.go('#/progress');
    $('#pal-input').addEventListener('input', drawPal);
    $('#pal-input').addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(results.length - 1, sel + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, sel - 1)); } else if (e.key === 'Enter' && results[sel]) { e.preventDefault(); location.hash = results[sel].href; closePal(); } });
    pal().addEventListener('mousedown', (e) => { if (e.target === pal()) closePal(); });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal().hidden ? openPal() : closePal(); }
      else if (e.key === 'Escape') { if (!pal().hidden) closePal(); else closeMenu(); }
      else if (e.key === '/' && !e.target.closest('input,textarea,select') && pal().hidden) { e.preventDefault(); openPal(); }
    });
    window.addEventListener('hashchange', render);
    window.addEventListener('beforeunload', () => Z.store.flush());
    stars(); render();
  }
  boot();
})();
