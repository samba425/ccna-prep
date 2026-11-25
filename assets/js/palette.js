/* Quick-jump search (Ctrl/⌘+K or "/"), collapsible sidebar, reading progress and back-to-top. */
(function () {
  const CCNA = window.CCNA;
  const { h, icon, esc } = CCNA;
  const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const SIDEBAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/></svg>';
  const UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const SIDE_KEY = 'ccna-3d.sidebar-collapsed';

  const PAGES = [
    ['Dashboard', '#/dashboard', 'dash'], ['Study notes', '#/notes', 'notes'], ['Cheat sheets', '#/notes?tab=cheats', 'list'], ['Seven-week study plan', '#/notes?tab=plan', 'timer'], ['All questions', '#/list/all', 'list'], ['Topics', '#/topics', 'topics'],
    ['Concept library', '#/concepts', 'book'], ['Bookmarked', '#/list/bookmarks', 'bookmark'], ['Marked difficult', '#/list/difficult', 'flag'],
    ['Incorrectly answered', '#/list/incorrect', 'x'], ['Not attempted yet', '#/list/unattempted', 'list'], ['Revision mode', '#/revision', 'revise'],
    ['Mock exam', '#/mock', 'timer'], ['Progress and statistics', '#/stats', 'chart'],
  ];

  /* ---------- search index ---------- */
  let index = null;
  function buildIndex() {
    const subs = [];
    (CCNA.topics.domains || []).forEach((d) => {
      subs.push({ kind: 'Domains', label: `${d.num}. ${d.name}`, hint: `${d.weight}% of the exam`, href: `#/list/domain/${d.id}`, ic: 'topics' });
      d.subtopics.forEach((s) => subs.push({ kind: 'Topics', label: s.name, hint: d.name, href: `#/list/sub/${s.id}`, ic: 'topics' }));
    });
    const concepts = Object.entries(CCNA.concepts || {}).map(([id, c]) => ({ kind: 'Concepts', label: c.title, hint: c.summary || '', href: `#/concepts/${id}`, ic: 'book' }));
    const pages = PAGES.map(([label, href, ic]) => ({ kind: 'Pages', label, hint: '', href, ic }));
    const qs = CCNA.questions.map((q) => ({ kind: 'Questions', q, label: q.stem.replace(/\s+/g, ' '), hint: `Q${q.seq}`, href: CCNA.qHash(q.id), ic: 'list' }));
    const notes = (CCNA.notesIndex ? CCNA.notesIndex() : []).filter((n) => n.kind !== 'Pages');
    index = { pages, subs, concepts, qs, notes };
    [...pages, ...subs, ...concepts, ...notes, ...qs].forEach((it) => { it.lc = (it.label + ' ' + (it.kind === 'Questions' ? '' : it.hint)).toLowerCase(); });
  }

  function score(it, terms) {
    let s = 0;
    for (const t of terms) {
      const i = it.lc.indexOf(t);
      if (i < 0) return -1;
      s += i === 0 ? 30 : it.lc[i - 1] === ' ' ? 15 : 5;
    }
    return s - it.lc.length / 200;
  }
  function top(list, terms, n) {
    const out = [];
    for (const it of list) { const s = score(it, terms); if (s >= 0) out.push([s, it]); }
    return out.sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
  }

  function search(raw) {
    if (!index) buildIndex();
    const q = raw.trim().toLowerCase();
    if (!q) {
      const next = CCNA.questions.find((x) => !CCNA.store.answer(x.id));
      const extra = next ? [{ kind: 'Suggested', label: `Continue with Q${next.seq}`, hint: 'next question you have not attempted', href: CCNA.qHash(next.id), ic: 'play' }] : [];
      return [...extra, ...index.pages];
    }
    const num = /^(?:q|question)?\s*#?(\d{1,4})$/.exec(q);
    const exact = num ? CCNA.questions.filter((x) => x.seq === +num[1]).map((x) => ({ kind: 'Go to question', q: x, label: x.stem.replace(/\s+/g, ' '), hint: `Q${x.seq}`, href: CCNA.qHash(x.id), ic: 'right' })) : [];
    const terms = q.split(/\s+/).filter(Boolean);
    return [
      ...exact,
      ...top(index.pages, terms, 4),
      ...top(index.notes, terms, 5),
      ...top(index.subs, terms, 5),
      ...top(index.concepts, terms, 4),
      ...top(index.qs, terms, num ? 4 : 8),
    ];
  }

  function mark(text, terms, max) {
    let t = text;
    if (max && t.length > max) {
      const first = terms.length ? t.toLowerCase().indexOf(terms[0]) : -1;
      let start = first > 50 ? first - 30 : 0;
      if (start) { const sp = t.indexOf(' ', start); if (sp > 0 && sp < first) start = sp + 1; }
      t = (start ? '…' : '') + t.slice(start, start + max) + (start + max < text.length ? '…' : '');
    }
    let html = esc(t);
    terms.filter((x) => x.length > 1).forEach((term) => {
      html = html.replace(new RegExp(esc(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
    });
    return html;
  }

  /* ---------- palette UI ---------- */
  let overlay = null, input, list, items = [], active = 0, lastFocus = null;

  function render() {
    const raw = input.value; const terms = raw.trim().toLowerCase().split(/\s+/).filter(Boolean);
    items = search(raw); active = 0; list.innerHTML = '';
    if (!items.length) { list.append(h('div', { class: 'cmdk-empty' }, 'No matches. Try a question number like ', h('kbd', null, '42'), ' or a topic like ', h('kbd', null, 'ospf'), '.')); return; }
    let group = '';
    items.forEach((it, i) => {
      if (it.kind !== group) { group = it.kind; list.append(h('div', { class: 'cmdk-group', role: 'presentation' }, group)); }
      const status = it.q ? CCNA.statusOf(it.q.id) : '';
      const row = h('a', { class: 'cmdk-item', href: it.href, role: 'option', id: 'cmdk-' + i, 'data-i': i, 'aria-selected': i === 0 ? 'true' : 'false' },
        h('span', { class: 'cmdk-ic', html: icon(it.ic) }),
        h('span', { class: 'cmdk-text' },
          h('span', { class: 'cmdk-label' + (it.q ? ' two' : ''), html: mark(it.label, terms, it.q ? 150 : 0) }),
          it.hint && !it.q ? h('span', { class: 'cmdk-hint', html: mark(it.hint, terms, 90) }) : null),
        it.q ? h('span', { class: 'cmdk-meta' }, status === 'c' || status === 'w' ? h('span', { class: 'status-dot ' + status }) : null, it.hint) : null);
      list.append(row);
    });
    input.setAttribute('aria-activedescendant', 'cmdk-0');
  }

  function setActive(i) {
    if (!items.length) return;
    active = (i + items.length) % items.length;
    list.querySelectorAll('.cmdk-item').forEach((el) => el.setAttribute('aria-selected', +el.dataset.i === active ? 'true' : 'false'));
    const el = list.querySelector(`[data-i="${active}"]`);
    if (el) { el.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', el.id); }
  }

  function choose(i) {
    const it = items[i]; if (!it) return;
    close();
    CCNA.go(it.href, true);
  }

  function build() {
    input = h('input', { type: 'text', class: 'cmdk-input', placeholder: 'Search questions, topics, concepts or pages…', 'aria-label': 'Search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cmdk-list', autocomplete: 'off', spellcheck: 'false' });
    list = h('div', { class: 'cmdk-list', id: 'cmdk-list', role: 'listbox' });
    const box = h('div', { class: 'cmdk', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Quick search' },
      h('div', { class: 'cmdk-head' }, h('span', { class: 'cmdk-search', html: SEARCH }), input, h('kbd', { class: 'cmdk-esc' }, 'Esc')),
      list,
      h('div', { class: 'cmdk-foot' },
        h('span', null, h('kbd', null, '↑'), h('kbd', null, '↓'), ' move'), h('span', null, h('kbd', null, '↵'), ' open'),
        h('span', null, 'Type a number to jump to that question')));
    overlay = h('div', { class: 'cmdk-overlay', hidden: true }, box);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
    input.addEventListener('input', render);
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') e.preventDefault();
    });
    list.addEventListener('mousemove', (e) => { const el = e.target.closest('.cmdk-item'); if (el && +el.dataset.i !== active) setActive(+el.dataset.i); });
    list.addEventListener('click', (e) => { const el = e.target.closest('.cmdk-item'); if (el) { e.preventDefault(); choose(+el.dataset.i); } });
    document.body.append(overlay);
  }

  function open() {
    if (!overlay) build();
    if (!overlay.hidden) return;
    lastFocus = document.activeElement;
    overlay.hidden = false; document.documentElement.classList.add('cmdk-open');
    input.value = ''; render();
    requestAnimationFrame(() => input.focus());
  }
  function close() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true; document.documentElement.classList.remove('cmdk-open');
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  CCNA.openSearch = open;

  /* ---------- sidebar collapse ---------- */
  function setCollapsed(on) {
    const app = CCNA.$('.app');
    app.classList.toggle('side-collapsed', on);
    try { localStorage.setItem(SIDE_KEY, on ? '1' : '0'); } catch (e) { /* storage may be unavailable */ }
    CCNA.$$('.nav a').forEach((a) => { if (on) a.title = a.textContent.replace(/\d+$/, '').trim(); else a.removeAttribute('title'); });
    const b = CCNA.$('.collapse-btn');
    if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'Expand sidebar' : 'Collapse sidebar'); }
  }

  /* ---------- reading progress + back to top ---------- */
  function scrollFx(bar, topBtn) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      const long = max > innerHeight * 0.6;
      bar.style.setProperty('--p', long ? Math.min(1, scrollY / max).toFixed(4) : 0);
      topBtn.classList.toggle('show', scrollY > 900);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('hashchange', () => setTimeout(update, 50));
    update();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const tb = CCNA.$('.topbar'), right = CCNA.$('.tb-right');
    if (!tb || !right) return;

    const sbtn = h('button', { type: 'button', class: 'search-btn', 'aria-label': 'Search (' + (mac ? '⌘' : 'Ctrl+') + 'K)', onclick: open },
      h('span', { html: SEARCH }), h('span', { class: 'search-txt' }, 'Search'), h('kbd', null, mac ? '⌘K' : 'Ctrl K'));
    right.prepend(sbtn);

    const cbtn = h('button', { type: 'button', class: 'icon-btn collapse-btn', 'aria-label': 'Collapse sidebar', 'aria-pressed': 'false', html: SIDEBAR,
      onclick: () => setCollapsed(!CCNA.$('.app').classList.contains('side-collapsed')) });
    tb.prepend(cbtn);
    let saved = false; try { saved = localStorage.getItem(SIDE_KEY) === '1'; } catch (e) { /* ignore */ }
    if (saved) requestAnimationFrame(() => setCollapsed(true));

    const bar = h('span', { class: 'read-progress', 'aria-hidden': 'true' });
    tb.append(bar);
    const topBtn = h('button', { type: 'button', class: 'to-top', 'aria-label': 'Back to top', html: UP, onclick: () => scrollTo({ top: 0, behavior: 'smooth' }) });
    document.body.append(topBtn);
    scrollFx(bar, topBtn);

    addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === 'k') { e.preventDefault(); e.stopPropagation(); overlay && !overlay.hidden ? close() : open(); return; }
      if (k === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input, textarea, select, [contenteditable]')) { e.preventDefault(); e.stopPropagation(); open(); }
      if (k === '[' && !e.metaKey && !e.ctrlKey && !e.target.closest('input, textarea, select')) setCollapsed(!CCNA.$('.app').classList.contains('side-collapsed'));
    }, true);
  });
})();
