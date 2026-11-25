/* Study notes: learning path, chapters, lesson text, cheat sheets and the study plan. Works offline; no PDFs needed. */
(function () {
  const CCNA = window.CCNA; const { h, icon, esc, md } = CCNA;
  const D = window.CCNA_NOTES; const LESSONS = window.CCNA_LESSONS || [];
  const HAS_L = LESSONS.length > 0;
  if (!D) return;
  const V = CCNA.views;

  const byN = {}; D.chapters.forEach((c) => { byN[c.n] = c; });
  const partOf = {}; D.parts.forEach((p, i) => p.ch.forEach((n) => { partOf[n] = i; }));
  const lessonsOf = (n) => LESSONS.filter((l) => l.ch === n);
  const lessonById = {}; LESSONS.forEach((l) => { lessonById[l.id] = l; });
  const CH_HREF = (n) => `#/notes/ch/${String(n).padStart(2, '0')}`;

  /* ---------- progress, kept in its own key ---------- */
  const KEY = 'ccna-3d.notes.v1';
  const S = (function () {
    const blank = { done: {}, read: {}, plan: {}, last: null, recent: [] };
    try { return Object.assign(blank, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return blank; }
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be unavailable */ } };
  const remember = (href, label, ic) => {
    S.last = { href, label };
    S.recent = [{ href, label, ic }, ...(S.recent || []).filter((r) => r.href !== href)].slice(0, 5);
    save();
  };
  /* Chapter that covers a practice subtopic, used by the dashboard. */
  CCNA.notesFor = (sub) => { const c = D.chapters.find((x) => x.subs.includes(sub)); return c ? { href: CH_HREF(c.n), label: `${c.n}. ${c.title.split(':')[0]}` } : null; };
  CCNA.notesProgress = () => ({ done: Object.keys(S.done).length, total: D.chapters.length, last: S.last });

  const pageHead = (title, lede, actions) => h('div', { class: 'page-head' }, h('div', null, h('h1', null, title), lede ? h('p', { class: 'lede' }, lede) : null), actions && actions.filter(Boolean).length ? h('div', { class: 'actions' }, actions) : null);
  const crumb = (...bits) => h('nav', { class: 'crumb', 'aria-label': 'Breadcrumb' }, bits.flatMap((b, i) => (i ? [h('span', { 'aria-hidden': 'true' }, '›'), b] : [b])));
  const PART_ICONS = ['rocket', 'layers', 'terminal', 'route', 'switch', 'gear', 'shield', 'globe', 'cpu'];
  const CH_ICONS = { 2: 'flask', 3: 'layers', 4: 'terminal', 5: 'send', 6: 'hash', 7: 'grid', 8: 'branch', 9: 'link', 10: 'cable', 11: 'server', 12: 'mail', 13: 'search', 14: 'sliders', 15: 'save', 16: 'route', 17: 'revise', 18: 'activity', 19: 'compass', 20: 'topics', 21: 'stack', 22: 'switch', 23: 'tag', 24: 'copy', 25: 'loop', 26: 'merge', 27: 'lock', 28: 'filter', 29: 'swap', 30: 'cube', 31: 'globe', 32: 'bug', 33: 'key', 34: 'monitor', 35: 'gauge', 36: 'cloud', 37: 'wifi', 38: 'code', 39: 'sparkles' };
  const chIcon = (n) => CH_ICONS[n] || 'notes';
  const SEC_ICONS = { must: 'bolt', try: 'play', traps: 'warn', check: 'help', practice: 'target', lessons: 'book' };
  const secIcon = (id, title) => SEC_ICONS[id] || (/config|command|verif|show |troubleshoot/i.test(title) ? 'terminal' : /table|fact|value|number|timer/i.test(title) ? 'table' : 'info');
  const tile = (name, cls) => h('span', { class: 'h-ic ' + (cls || ''), html: icon(name) });
  /* Copy button on every CLI block: copies the commands without the prompt. */
  function addCopy(root) {
    CCNA.$$('pre.cli', root).forEach((pre) => {
      if (pre.querySelector('.copy-btn')) return;
      const b = h('button', { type: 'button', class: 'copy-btn', 'aria-label': 'Copy commands', title: 'Copy commands', html: icon('copy') });
      b.onclick = () => {
        const txt = pre.textContent.split('\n').filter((l) => l.trim() && !/^\s*!/.test(l)).map((l) => l.replace(/^[\w\-.]+(\([\w\-\/.]+\))?[#>]\s?/, '')).join('\n');
        const done = () => { CCNA.toast('Commands copied'); b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => CCNA.toast('Copy is not available here'));
        else CCNA.toast('Copy is not available here');
      };
      pre.append(b);
    });
  }
  const stat = (val, label, href, ic) => {
    const inner = [ic ? h('span', { class: 'stat-ic', html: icon(ic) }) : null, h('div', { class: 'v' }, String(val)), h('div', { class: 'k' }, label)];
    return href ? h('a', { class: 'stat', href, style: 'text-decoration:none;color:inherit' }, inner) : h('div', { class: 'stat' }, inner);
  };
  const readMin = (c) => Math.max(2, Math.round(strip([c.must, c.traps, ...c.sections.map((x) => x.md), ...c.checks.map((k) => k.q + k.e)].join(' ')).split(' ').length / 190));
  const doneIn = (ns) => ns.filter((n) => S.done[n]).length;
  const nextChapter = () => D.order.find((n) => !S.done[n] && byN[n]) || D.order[0];
  const qCount = (c) => c.subs.reduce((a, s) => a + (CCNA.lists.sub(s) || []).length, 0);
  /* ---------- search over chapters, cheat sheets and lessons ---------- */
  let idx = null;
  const strip = (s) => String(s).replace(/[`*|_]/g, ' ').replace(/\s+/g, ' ');
  function buildIdx() {
    idx = {
      ch: D.chapters.map((c) => ({ c, title: (c.title + ' ' + c.course).toLowerCase(), text: strip([c.summary, c.must, c.traps, ...c.sections.map((s) => s.h + ' ' + s.md), ...c.checks.map((k) => k.q + ' ' + k.o.join(' ') + ' ' + k.e)].join(' ')) })),
      ck: D.cheats.map((c) => ({ c, title: c.t.toLowerCase(), text: strip(c.t + ' ' + c.d + ' ' + c.md) })),
      ls: !HAS_L ? [] : LESSONS.map((l) => ({ l, title: l.t.toLowerCase(), text: l.p.flat().map((x) => x.replace(/^[\u0001\u0002]/, '')).join(' ').replace(/\s+/g, ' ') })),
    };
    [...idx.ch, ...idx.ck, ...idx.ls].forEach((x) => { x.lc = x.text.toLowerCase(); });
  }
  function hits(list, terms, max) {
    const out = [];
    list.forEach((x) => {
      let s = 0;
      for (const t of terms) {
        const inTitle = x.title.includes(t), inText = x.lc.includes(t);
        if (!inTitle && !inText) return;
        s += (inTitle ? 12 : 0) + (inText ? 2 : 0);
      }
      out.push([s, x]);
    });
    return out.sort((a, b) => b[0] - a[0]).slice(0, max).map((r) => r[1]);
  }
  function snippet(x, terms) {
    const lc = x.lc; let at = -1;
    for (const t of terms) { const i = lc.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
    if (at < 0) at = 0;
    let start = Math.max(0, at - 50);
    if (start) { const sp = x.text.indexOf(' ', start); if (sp > 0 && sp < at) start = sp + 1; }
    const raw = (start ? '… ' : '') + x.text.slice(start, start + 170) + (start + 170 < x.text.length ? ' …' : '');
    let html = esc(raw);
    terms.filter((t) => t.length > 1).forEach((t) => { html = html.replace(new RegExp(esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`); });
    return html;
  }
  function renderResults(host, q) {
    host.innerHTML = '';
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!idx) buildIdx();
    const ch = hits(idx.ch, terms, 8), ck = hits(idx.ck, terms, 5), ls = hits(idx.ls, terms, 14);
    if (!ch.length && !ck.length && !ls.length) { host.append(h('div', { class: 'empty' }, h('h3', null, 'No notes match'), h('p', null, 'Try a shorter word, such as "ospf", "native vlan" or "dhcp".'))); return; }
    const group = (title, rows) => rows.length ? h('section', { class: 'panel' }, h('h2', null, title), h('ul', { class: 'nresults' }, rows)) : null;
    host.append(
      group('Chapters', ch.map((x) => h('li', null, h('a', { href: CH_HREF(x.c.n) }, h('b', null, `${x.c.n}. ${x.c.title}`), h('span', { class: 'snip', html: snippet(x, terms) }))))),
      group('Cheat sheets', ck.map((x) => h('li', null, h('a', { href: '#/notes?tab=cheats&open=' + x.c.id }, h('b', null, x.c.t), h('span', { class: 'snip', html: snippet(x, terms) }))))),
      group('Course lesson text', ls.map((x) => h('li', null, h('a', { href: `#/notes/lesson/${x.l.id}` }, h('b', null, `${x.l.id}  ${x.l.t}`), h('span', { class: 'snip', html: snippet(x, terms) }))))),
    );
  }

  /* ---------- home ---------- */
  const TABS = [['path', 'Learning path', 'route'], ['cheats', 'Cheat sheets', 'table'], ['plan', 'Study plan', 'calendar']];

  function home(v, params) {
    const tab = TABS.some((t) => t[0] === params.get('tab')) ? params.get('tab') : 'path';
    const nxt = nextChapter(); const last = S.last;
    const done = Object.keys(S.done).length;
    v.append(pageHead('Study notes', `${D.chapters.length} chapters in one end-to-end path, with interactive diagrams, commands, exam traps and quick checks, plus cheat sheets and a seven-week plan.`));
    const nc = byN[nxt]; const total = D.chapters.length;
    v.append(h('section', { class: 'panel np-card' },
      h('div', { class: 'np-ring', html: CCNA.ring(100 * done / total, 104, `${done}/${total}`) }),
      h('div', { class: 'np-next' },
        h('div', { class: 'eyebrow' }, done ? 'Next up' : 'Start here'),
        h('h2', null, `${nc.n}. ${nc.title}`), h('p', { class: 'muted' }, nc.summary),
        h('div', { class: 'np-actions' }, h('a', { class: 'btn primary', href: CH_HREF(nxt) }, done ? 'Continue the path' : 'Start chapter ' + nxt, h('span', { html: icon('arrowRight') })),
          last && last.href !== CH_HREF(nxt) ? h('a', { class: 'btn', href: last.href }, 'Resume: ' + last.label) : null)),
      h('div', { class: 'np-stats' },
        stat(D.chapters.reduce((a2, c) => a2 + c.checks.length, 0), 'quick checks', null, 'help'), stat(D.chapters.reduce((a2, c) => a2 + c.viz.length, 0), 'interactive diagrams', null, 'play'),
        stat(D.cheats.length, 'cheat sheets', '#/notes?tab=cheats', 'table'), stat(D.plan.length, 'week study plan', '#/notes?tab=plan', 'calendar'))));
    const rec = (S.recent || []).filter((r) => r.href !== CH_HREF(nxt)).slice(0, 4);
    if (rec.length) v.append(h('div', { class: 'recent' }, h('span', { class: 'muted' }, 'Recently opened'), rec.map((r) => h('a', { class: 'chip', href: r.href }, h('span', { html: icon(r.ic || 'notes') }), r.label))));
    const results = h('div', { class: 'nresults-host', hidden: true });
    const input = h('input', { type: 'search', placeholder: 'Search all notes and lesson text, e.g. "hello timer", "trunk", "RADIUS"', 'aria-label': 'Search notes' });
    let t;
    input.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { const q = input.value.trim(); results.hidden = q.length < 2; body.hidden = q.length >= 2; if (q.length >= 2) renderResults(results, q); }, 140);
    });
    v.append(h('div', { class: 'filters notes-search' }, h('span', { class: 'ns-ic', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' }), input));
    const seg = h('div', { class: 'seg notes-tabs', role: 'tablist', 'aria-label': 'Notes sections' }, TABS.map(([k, label, ic]) => h('button', { type: 'button', role: 'tab', 'aria-pressed': k === tab ? 'true' : 'false', onclick: () => CCNA.go('#/notes' + (k === 'path' ? '' : '?tab=' + k)) }, h('span', { html: icon(ic) }), label)));
    v.append(seg, results);
    const body = h('div', { class: 'notes-body' });
    v.append(body);
    ({ path: tabPath, cheats: tabCheats, plan: tabPlan })[tab](body, params);
  }

  function tabPath(host) {
    D.parts.forEach((p, i) => {
      const d = doneIn(p.ch);
      host.append(h('section', { class: 'panel part' },
        h('div', { class: 'part-head' }, tile(PART_ICONS[i] || 'layers', 'lg'), h('div', { class: 'part-t' }, h('div', { class: 'eyebrow' }, `Part ${i + 1}`), h('h2', null, p.t), h('p', { class: 'muted' }, p.d)),
          h('div', { class: 'part-prog', title: `${d} of ${p.ch.length} chapters finished` }, h('span', { html: CCNA.ring(100 * d / p.ch.length, 52) }), h('span', { class: 'muted' }, `${d}/${p.ch.length}`))),
        h('div', { class: 'chap-list' }, p.ch.map((n) => {
          const c = byN[n];
          return h('a', { class: 'chap' + (S.done[n] ? ' done' : ''), href: CH_HREF(n) },
            h('span', { class: 'chap-n' }, h('span', { html: icon(chIcon(n)) }), h('i', { html: S.done[n] ? icon('check') : String(n) })),
            h('span', { class: 'chap-t' }, h('b', null, c.title), h('span', null, c.summary)),
            h('span', { class: 'chap-m' }, c.viz.length ? h('span', { class: 'chip blue' }, c.viz.length > 1 ? c.viz.length + ' diagrams' : 'diagram') : null, h('span', { class: 'chip' }, c.checks.length + (c.checks.length === 1 ? ' check' : ' checks'))),
            h('span', { class: 'chap-go', html: icon('right') }));
        }))));
    });
  }

  function tabCheats(host, params) {
    const jump = h('div', { class: 'jump' }, D.cheats.map((c) => h('button', { type: 'button', class: 'chip', onclick: () => { const el = document.getElementById('cheat-' + c.id); if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } } }, c.t)));
    host.append(h('p', { class: 'muted' }, 'The numbers and facts the exam keeps asking for. Open a sheet to read it; every table scrolls sideways on small screens.'), jump);
    const openId = params.get('open');
    D.cheats.forEach((c) => {
      const el = h('details', { class: 'panel cheat', id: 'cheat-' + c.id }, h('summary', null, h('h2', null, c.t), c.d ? h('span', { class: 'muted' }, c.d) : null), h('div', { class: 'concept-body', html: md(c.md) }));
      if (!openId ? D.cheats.indexOf(c) < 2 : c.id === openId) el.open = true;
      host.append(el);
    });
    if (openId) requestAnimationFrame(() => { const el = document.getElementById('cheat-' + openId); if (el) el.scrollIntoView({ block: 'start' }); });
  }

  function tabPlan(host) {
    const days = []; D.plan.forEach((w, wi) => w.days.forEach((d, di) => { if (d) days.push(`${wi}-${di}`); }));
    const sum = h('b'); const bar = h('span'); const head = h('div', { class: 'plan-sum' }, sum, h('div', { class: 'bar green' }, bar));
    const update = () => { const n = days.filter((k) => S.plan[k]).length; sum.textContent = `${n} of ${days.length} study days done`; bar.style.width = (100 * n / days.length).toFixed(0) + '%'; };
    const reset = h('button', { class: 'btn small ghost', type: 'button', onclick: () => { if (confirm('Clear all ticks in the study plan?')) { S.plan = {}; save(); CCNA.route(); } } }, 'Clear ticks');
    host.append(h('div', { class: 'panel' }, h('h2', null, 'Seven-week plan'),
      h('p', { class: 'muted' }, 'A seven-week schedule built around the chapters. Minutes are rough study time for the day (reading plus labs); adjust to your own pace and tick each day as you finish it.'), head, h('div', null, reset)));
    D.plan.forEach((w, wi) => {
      const mins = w.days.reduce((a, d) => a + (d ? d.min : 0), 0);
      const grid = h('div', { class: 'plan-week' });
      w.days.forEach((d, di) => {
        if (!d) { grid.append(h('div', { class: 'plan-day rest' }, h('span', { class: 'pd-n' }, 'Day ' + (di + 1)), h('span', { class: 'pd-t' }, 'Rest day'))); return; }
        const k = `${wi}-${di}`;
        const cb = h('input', { type: 'checkbox', 'aria-label': `Week ${wi + 1} day ${di + 1} done` }); cb.checked = !!S.plan[k];
        const cell = h('div', { class: 'plan-day' + (cb.checked ? ' on' : '') },
          h('label', null, cb, h('span', { class: 'pd-n' }, 'Day ' + (di + 1)), h('span', { class: 'pd-t' }, d.t)),
          h('div', { class: 'pd-m' }, d.min ? h('span', { class: 'muted' }, d.min + ' min') : null, d.ch.map((n) => (byN[n] ? h('a', { class: 'chip blue', href: CH_HREF(n), title: byN[n].title }, 'Notes ' + n) : null))));
        cb.onchange = () => { if (cb.checked) S.plan[k] = 1; else delete S.plan[k]; cell.classList.toggle('on', cb.checked); save(); update(); };
        grid.append(cell);
      });
      host.append(h('section', { class: 'plan-block' }, h('div', { class: 'plan-title' }, h('h3', null, `${w.w}: ${w.t}`), mins ? h('span', { class: 'chip' }, `about ${mins} min`) : null), grid));
    });
    update();
  }

  /* ---------- chapter ---------- */
  const chapterHead = (c, actions) => h('div', { class: 'page-head ch-head' }, h('span', { class: 'h-ic xl', html: icon(chIcon(c.n)) }),
    h('div', null, h('div', { class: 'eyebrow' }, `Chapter ${c.n}`), h('h1', null, c.title), h('p', { class: 'lede' }, c.summary)), h('div', { class: 'actions' }, actions.filter(Boolean)));
  function chapter(v, c) {
    v.className = 'view narrow';
    const part = D.parts[partOf[c.n]]; const pos = D.order.indexOf(c.n);
    const prev = byN[D.order[pos - 1]], next = byN[D.order[pos + 1]];
    remember(CH_HREF(c.n), `${c.n}. ${c.title.split(':')[0]}`, chIcon(c.n));
    const first = c.subs.find((s) => (CCNA.lists.sub(s) || []).length);
    const doneBtn = h('button', { class: 'btn' + (S.done[c.n] ? '' : ' primary'), type: 'button' });
    const paintDone = () => { doneBtn.innerHTML = ''; doneBtn.append(h('span', { html: icon('check') }), S.done[c.n] ? 'Finished (click to undo)' : 'Mark chapter as finished'); doneBtn.classList.toggle('primary', !S.done[c.n]); };
    doneBtn.onclick = () => { if (S.done[c.n]) delete S.done[c.n]; else { S.done[c.n] = 1; CCNA.toast('Chapter ' + c.n + ' finished'); } save(); paintDone(); };
    paintDone();

    v.append(crumb(h('a', { href: '#/notes' }, 'Study notes'), h('span', null, part.t)));
    v.append(chapterHead(c, [first ? h('a', { class: 'btn', href: `#/list/sub/${first}` }, `Practise ${qCount(c)} questions`) : null, doneBtn]));
    v.append(h('div', { class: 'chips-row' }, h('span', { class: 'chip aqua' }, h('span', { html: icon('clock') }), `${readMin(c)} min read`), h('span', { class: 'chip' }, `Chapter ${pos + 1} of ${D.order.length}`), c.viz.length ? h('span', { class: 'chip blue' }, c.viz.length + (c.viz.length > 1 ? ' interactive diagrams' : ' interactive diagram')) : null));

    const nav = []; const mk = (id, label) => { nav.push([id, label]); return id; };
    const sec = (id, title, ...kids) => { mk(id, title); return h('section', { class: 'panel', id: 'ns-' + id }, h('h2', null, tile(secIcon(id, title)), title), ...kids); };
    const blocks = [];
    if (c.must) blocks.push(sec('must', 'Must know', h('div', { class: 'concept-body', html: md(c.must) })));
    if (c.viz.length) { mk('try', 'Try it yourself'); blocks.push(h('section', { class: 'viz-sec', id: 'ns-try' }, h('h2', { class: 'sec-title' }, tile('play'), 'Try it yourself'), c.viz.map((spec) => CCNA.viz.render(spec)))); }
    c.sections.forEach((s, i) => blocks.push(sec('s' + i, s.h, h('div', { class: 'concept-body', html: md(s.md) }))));
    if (c.traps) {
      const items = c.traps.split('\n').filter((l) => /^\s*[-•]\s+/.test(l)).map((l) => l.replace(/^\s*[-•]\s+/, ''));
      blocks.push(sec('traps', 'Exam traps', items.length ? h('ul', { class: 'remember' }, items.map((t) => h('li', { class: 'trap', html: CCNA.inline(t) }))) : h('div', { class: 'concept-body', html: md(c.traps) })));
    }
    if (c.checks.length) blocks.push(sec('check', 'Quick check', c.checks.map((k, i) => CCNA.checkCard({ q: k.q, o: k.o, a: k.a, e: k.e }, `notes-${c.n}-${i}`))));
    const subRows = c.subs.map((s) => { const ids = CCNA.lists.sub(s) || []; if (!ids.length) return null; const att = ids.filter((id) => CCNA.store.answer(id)).length; return h('a', { class: 'link-row', href: `#/list/sub/${s}` }, h('span', null, CCNA.subById[s].name), h('span', { class: 'muted' }, `${att}/${ids.length} attempted`)); }).filter(Boolean);
    if (subRows.length) blocks.push(sec('practice', 'Practise this topic', h('div', { class: 'link-rows' }, subRows)));
    const ls = HAS_L ? lessonsOf(c.n) : [];
    if (ls.length) blocks.push(sec('lessons', 'Course lesson text', h('p', { class: 'muted' }, 'The full lesson write-ups for this chapter, cleaned for reading.'),
      h('div', { class: 'link-rows' }, ls.map((l) => h('a', { class: 'link-row' + (S.read[l.id] ? ' read' : ''), href: `#/notes/lesson/${l.id}` }, h('span', null, h('b', null, l.id), '  ', l.t), h('span', { class: 'muted' }, S.read[l.id] ? 'read' : l.n + (l.n === 1 ? ' page' : ' pages')))))));
    if (nav.length > 3) v.append(h('div', { class: 'on-page', role: 'navigation', 'aria-label': 'On this page' }, h('span', { class: 'muted' }, 'On this page'), nav.map(([id, label]) => h('button', { type: 'button', class: 'chip', onclick: () => { const el = document.getElementById('ns-' + id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, label))));
    blocks.forEach((b) => v.append(b));
    addCopy(v);
    CCNA.keyHandler = (e) => {
      if (e.target.closest && e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowLeft' && prev) CCNA.go(CH_HREF(prev.n)); else if (e.key === 'ArrowRight' && next) CCNA.go(CH_HREF(next.n));
    };
    v.append(h('div', { class: 'pager' },
      prev ? h('a', { class: 'btn', href: CH_HREF(prev.n) }, h('span', { html: icon('left') }), `${prev.n}. ${prev.title.split(':')[0]}`) : h('span'),
      next ? h('a', { class: 'btn primary', href: CH_HREF(next.n) }, `${next.n}. ${next.title.split(':')[0]}`, h('span', { html: icon('right') })) : h('a', { class: 'btn primary', href: '#/mock' }, 'Take a mock exam')),
      h('p', { class: 'kbd-hint muted' }, h('kbd', null, '←'), ' ', h('kbd', null, '→'), ' move between chapters'));
  }

  /* ---------- lesson text ---------- */
  function lesson(v, l) {
    v.className = 'view narrow';
    const c = byN[l.ch]; const sib = lessonsOf(l.ch); const i = sib.indexOf(l);
    remember(`#/notes/lesson/${l.id}`, `${l.id} ${l.t}`);
    const readBtn = h('button', { class: 'btn', type: 'button' });
    const paint = () => { readBtn.innerHTML = ''; readBtn.append(h('span', { html: icon('check') }), S.read[l.id] ? 'Read (click to undo)' : 'Mark as read'); readBtn.classList.toggle('primary', !S.read[l.id]); };
    readBtn.onclick = () => { if (S.read[l.id]) delete S.read[l.id]; else { S.read[l.id] = 1; CCNA.toast('Marked as read'); } save(); paint(); };
    paint();
    v.append(crumb(h('a', { href: '#/notes' }, 'Study notes'), c ? h('a', { href: CH_HREF(c.n) }, `${c.n}. ${c.title.split(':')[0]}`) : h('span', null, 'Section ' + l.ch)));
    v.append(pageHead(l.t, `Lesson ${l.id}. Plain text only: pictures and diagrams from the original slides are not included, so use the interactive diagrams in the chapter notes.`, [readBtn]));

    const doc = h('article', { class: 'lesson-doc' });
    l.p.forEach((items) => {
      const box = h('div', { class: 'slide-block' }); let cli = null;
      const flush = () => { if (cli) { box.append(h('pre', { class: 'cli' }, h('code', { html: CCNA.highlightCli(cli.join('\n')) }))); cli = null; } };
      items.forEach((it) => {
        const k = it[0];
        if (k === '\u0001') { (cli = cli || []).push(it.slice(1)); return; }
        flush();
        if (k === '\u0002') box.append(h('h3', null, it.slice(1)));
        else box.append(h('p', { html: CCNA.inline(it).replace(/(https?:\/\/[^\s<)]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>') }));
      });
      flush(); doc.append(box);
    });
    v.append(h('section', { class: 'panel' }, doc)); addCopy(v);

    v.append(h('div', { class: 'pager' },
      sib[i - 1] ? h('a', { class: 'btn', href: `#/notes/lesson/${sib[i - 1].id}` }, h('span', { html: icon('left') }), sib[i - 1].t) : (c ? h('a', { class: 'btn', href: CH_HREF(c.n) }, h('span', { html: icon('left') }), 'Chapter notes') : h('span')),
      sib[i + 1] ? h('a', { class: 'btn primary', href: `#/notes/lesson/${sib[i + 1].id}` }, sib[i + 1].t, h('span', { html: icon('right') })) : (c ? h('a', { class: 'btn primary', href: CH_HREF(c.n) }, 'Back to the chapter notes') : h('span'))));
  }

  /* ---------- route entry ---------- */
  V.notes = function (v, parts, params) {
    const k = parts[0];
    if (k === 'ch' && byN[+parts[1]]) return chapter(v, byN[+parts[1]]);
    if (k === 'lesson' && lessonById[parts[1]]) return lesson(v, lessonById[parts[1]]);
    return home(v, params);
  };

  /* extra entries for the quick-jump search */
  CCNA.notesIndex = function () {
    const out = [{ kind: 'Pages', label: 'Study notes', hint: 'learning path, cheat sheets, study plan', href: '#/notes', ic: 'notes' }];
    D.chapters.forEach((c) => out.push({ kind: 'Study notes', label: `${c.n}. ${c.title}`, hint: c.summary, href: CH_HREF(c.n), ic: chIcon(c.n) }));
    D.cheats.forEach((c) => out.push({ kind: 'Cheat sheets', label: c.t, hint: c.d, href: '#/notes?tab=cheats&open=' + c.id, ic: 'list' }));
    return out;
  };
})();
