/* Dashboard, lists, topics, concept library, revision and statistics views. */
(function () {
  const CCNA = window.CCNA; const { h, esc, icon, md, store } = CCNA;
  const V = (CCNA.views = {});
  CCNA.lists.custom = () => (store.setting('custom') || {}).ids || [];
  const _lt = CCNA.listTitle; CCNA.listTitle = (k, a) => (k === 'custom' ? (store.setting('custom') || {}).title || 'Filtered list' : _lt(k, a));

  function domainStats(ids) {
    const st = store.state.answers; let att = 0, ok = 0;
    ids.forEach((id) => { const a = st[id]; if (a) { att++; if (a.ok) ok++; } });
    return { total: ids.length, att, ok, acc: att ? Math.round(100 * ok / att) : null };
  }
  CCNA.domainStats = domainStats;
  const pageHead = (title, lede, actions) => h('div', { class: 'page-head' }, h('div', null, h('h1', null, title), lede ? h('p', { class: 'lede' }, lede) : null), actions ? h('div', { class: 'actions' }, actions) : null);

  /* ---------- dashboard ---------- */
  V.dashboard = function (v) {
    const st = store.state; const Q = CCNA.questions;
    const att = Object.keys(st.answers).length, ok = Object.values(st.answers).filter((a) => a.ok).length;
    const last = st.settings.last && CCNA.byId[st.settings.last];
    const nextNew = Q.find((q) => !st.answers[q.id] && q.xb) || Q.find((q) => !st.answers[q.id]);
    v.append(pageHead(att ? 'Welcome back' : 'Start studying for CCNA 200-301',
      att ? `You have worked through ${att} of ${Q.length} questions.` : `${Q.length} questions, organised by the six exam domains. Each one opens on its own page with an instructor walk-through.`,
      [h('a', { class: 'btn', href: '#/notes' }, h('span', { html: icon('notes') }), 'Study notes'),
       last ? h('a', { class: 'btn', href: CCNA.qHash(last.id) }, `Continue at ${CCNA.qLabel(last)}`) : null,
       nextNew ? h('a', { class: 'btn primary', href: CCNA.qHash(nextNew.id) }, att ? 'Next new question' : 'Start with question 1') : null]));
    const ex = Q.filter((q) => q.xb).length;
    v.append(h('div', { class: 'stats' },
      stat(att, 'questions attempted', null, 'target'), stat(att ? Math.round(100 * ok / att) + '%' : '–', 'accuracy so far', null, 'chart'),
      stat(CCNA.lists.incorrect().length, 'incorrect to review', '#/list/incorrect', 'x'), stat(Object.keys(st.bookmarks).length, 'bookmarked', '#/list/bookmarks', 'bookmark'),
      stat(ex, 'with full explanations', '#/list/explained', 'book')));
    const cols = h('div', { class: 'two-col' });
    const dp = h('section', { class: 'panel' }, h('h2', null, 'Progress by exam domain'));
    CCNA.topics.domains.forEach((d) => {
      const s = domainStats(CCNA.lists.domain(d.id));
      dp.append(h('a', { class: 'domain-row', href: `#/list/domain/${d.id}` },
        h('span', { class: 'dname' }, `${d.num}. ${d.name}`), h('span', { class: 'dmeta' }, `${s.att}/${s.total}${s.acc != null ? ' · ' + s.acc + '%' : ''}`),
        h('div', { class: 'bar' }, h('span', { style: `width:${(100 * s.att / Math.max(1, s.total)).toFixed(1)}%` })),
        h('span', { class: 'muted', style: 'font-size:.8rem' }, `${d.weight}% of the exam`)));
    });
    cols.append(dp);
    const side = h('div');
    const np = CCNA.notesProgress && CCNA.notesProgress();
    if (np) {
      const pct = 100 * np.done / np.total;
      side.append(h('section', { class: 'panel np-mini' }, h('span', { html: CCNA.ring(pct, 64) }),
        h('div', null, h('h2', null, 'Study notes'), h('p', { class: 'muted' }, `${np.done} of ${np.total} chapters finished.`),
          h('a', { class: 'btn small primary', href: np.last ? np.last.href : '#/notes' }, np.last ? 'Continue reading' : 'Start reading'))));
    }
    const mocks = st.mocks.slice(0, 4);
    side.append(h('section', { class: 'panel' }, h('h2', null, 'Mock exams'),
      mocks.length ? h('ul', { style: 'padding-left:1.1em;margin:0 0 10px' }, mocks.map((m) => h('li', null, `${new Date(m.at).toLocaleDateString()}: ${m.pct}% (${m.correct}/${m.total})`))) : h('p', { class: 'muted' }, 'No mock exams taken yet.'),
      h('a', { class: 'btn small', href: '#/mock' }, 'Set up a mock exam')));
    {
      const weak = [];
      CCNA.topics.domains.forEach((d) => d.subtopics.forEach((sb) => { const x = domainStats(CCNA.lists.sub(sb.id)); if (x.att >= 3 && x.acc < 70) weak.push({ sb, x }); }));
      weak.sort((a, b) => a.x.acc - b.x.acc);
      const sec = h('section', { class: 'panel attention' }, h('h2', null, h('span', { class: 'h-ic amber', html: icon('target') }), 'Needs attention'));
      if (!weak.length) sec.append(h('p', { class: 'muted' }, 'After about three answers in a topic, any topic under 70% shows up here with a link to its notes.'));
      weak.slice(0, 5).forEach(({ sb, x }) => {
        const nf = CCNA.notesFor && CCNA.notesFor(sb.id);
        sec.append(h('div', { class: 'weak-row' }, h('div', null, h('b', null, sb.name.replace(/ \(.*\)$/, '')), h('span', { class: 'chip red' }, x.acc + '%')),
          h('div', { class: 'weak-links' }, nf ? h('a', { href: nf.href }, 'Review notes') : null, h('a', { href: `#/list/sub/${sb.id}` }, 'Practise'))));
      });
      side.append(sec);
    }
    const rq = CCNA.lists.revision().length;
    side.append(h('section', { class: 'panel' }, h('h2', null, 'Revision queue'),
      h('p', null, rq ? `${rq} question${rq > 1 ? 's' : ''} you bookmarked, marked difficult or got wrong.` : 'Questions you bookmark, mark difficult or get wrong collect here.'),
      h('a', { class: 'btn small', href: '#/revision' }, 'Open revision mode')));
    cols.append(side); v.append(cols);
    v.append(portPanel(Q.map((q) => q.id), 'Every question at a glance', 'Each square is one question, in order. Click any square to open it.'));
  };
  function stat(val, label, href, ic) {
    const inner = [ic ? h('span', { class: 'stat-ic', html: icon(ic) }) : null, h('div', { class: 'v' }, String(val)), h('div', { class: 'k' }, label)];
    return href ? h('a', { class: 'stat', href, style: 'text-decoration:none;color:inherit' }, inner) : h('div', { class: 'stat' }, inner);
  }
  function portPanel(ids, title, lede, ctx) {
    const st = store.state;
    const grid = h('div', { class: 'ports', role: 'list' });
    const frag = document.createDocumentFragment();
    ids.forEach((id) => {
      const q = CCNA.byId[id]; const a = st.answers[id];
      const cls = 'port' + (a ? (a.ok === true ? ' c' : a.ok === false ? ' w' : ' u') : st.bookmarks[id] ? ' mk' : '');
      const b = document.createElement('a'); b.className = cls; b.href = CCNA.qHash(id, ctx); b.title = `${CCNA.qLabel(q)}: ${q.stem.slice(0, 90)}`; b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', `${CCNA.qLabel(q)} ${a ? (a.ok ? 'correct' : 'incorrect') : 'not attempted'}`);
      frag.append(b);
    });
    grid.append(frag);
    return h('section', { class: 'panel' }, h('h2', null, title), lede ? h('p', { class: 'muted' }, lede) : null, grid,
      h('div', { class: 'legend' }, h('span', { style: '--c:var(--green)' }, 'Correct'), h('span', { style: '--c:var(--red)' }, 'Incorrect'), h('span', { style: '--c:var(--amber)' }, 'Bookmarked'), h('span', { style: '--c:var(--surface-2)' }, 'Not attempted')));
  }
  CCNA.portPanel = portPanel;

  /* ---------- question lists ---------- */
  V.list = function (v, kind, arg) {
    const base = (CCNA.lists[kind] || CCNA.lists.all)(arg);
    const title = CCNA.listTitle(kind, arg);
    const st = store.state;
    const search = h('input', { type: 'search', placeholder: 'Search question text, e.g. "native vlan" or 10.10.13', 'aria-label': 'Search questions' });
    const dsel = h('select', { 'aria-label': 'Domain' }, h('option', { value: '' }, 'All domains'), CCNA.topics.domains.map((d) => h('option', { value: d.id }, `${d.num}. ${d.name}`)));
    const ssel = h('select', { 'aria-label': 'Status' }, ['All statuses', 'Not attempted', 'Correct', 'Incorrect', 'With full explanation', 'Explanation pending', 'Key corrected or disputed'].map((t, i) => h('option', { value: i }, t)));
    const tsel = h('select', { 'aria-label': 'Question type' }, [['', 'All types'], ['single', 'Single answer'], ['multiple-select', 'Multiple select'], ['drag-drop', 'Drag and drop'], ['lab', 'Lab simulation']].map(([v2, t]) => h('option', { value: v2 }, t)));
    const ssrc = h('select', { 'aria-label': 'Question source' }, [['', 'All sources'], ['ET', 'ExamTopics'], ['ED', 'EasyDumps']].map(([v2, t]) => h('option', { value: v2 }, t)));
    if (kind === 'domain') { dsel.value = arg; dsel.disabled = true; }
    const ul = h('ul', { class: 'qlist' }); const count = h('span', { class: 'muted' });
    const more = h('button', { class: 'btn more-btn' }, 'Show more');
    const useBtn = h('button', { class: 'btn primary' }, 'Study these in order');
    let shown = 60, filtered = base;
    function apply() {
      const t = search.value.trim().toLowerCase(); const d = dsel.value, s = +ssel.value, ty = tsel.value, sr = ssrc.value;
      filtered = base.filter((id) => {
        const q = CCNA.byId[id]; const a = st.answers[id];
        if (d && q.d !== d) return false; if (ty && q.type !== ty) return false; if (sr && q.src !== sr) return false;
        if (s === 1 && a) return false; if (s === 2 && !(a && a.ok)) return false; if (s === 3 && !(a && a.ok === false)) return false;
        if (s === 4 && !q.xb) return false; if (s === 5 && q.xb) return false; if (s === 6 && !(q.ks === 'corrected' || q.ks === 'ambiguous')) return false;
        if (t && !(q.stem.toLowerCase().includes(t) || q.options.some((o) => o.t.toLowerCase().includes(t)) || CCNA.qLabel(q).toLowerCase() === t || q.id.toLowerCase() === t)) return false;
        return true;
      });
      shown = 60; draw();
    }
    const filteredCtx = () => (filtered.length === base.length ? { kind, arg } : { kind: 'custom' });
    function draw() {
      ul.innerHTML = ''; count.textContent = `${filtered.length} question${filtered.length === 1 ? '' : 's'}`;
      if (filtered.length !== base.length) store.setting('custom', { ids: filtered, title: `${title} (filtered)` });
      const ctx = filteredCtx();
      filtered.slice(0, shown).forEach((id) => {
        const q = CCNA.byId[id]; const a = st.answers[id];
        ul.append(h('li', null, h('a', { href: CCNA.qHash(id, ctx) },
          h('span', { class: 'qn' }, h('span', { class: 'status-dot ' + (a ? (a.ok ? 'c' : a.ok === false ? 'w' : '') : ''), style: 'margin-right:7px' }), CCNA.qLabel(q)),
          h('span', { class: 'qs' }, q.stem.replace(/\s+/g, ' ')),
          h('span', { class: 'qflags' }, st.bookmarks[id] ? h('span', { class: 'chip blue' }, 'Bookmarked') : null, q.ks === 'corrected' ? h('span', { class: 'chip red' }, 'Key corrected') : null,
            q.xb ? null : h('span', { class: 'chip' }, 'Pending'), h('span', { class: 'chip' }, CCNA.subById[q.s].name.replace(/ \(.*\)$/, '').slice(0, 28))))));
      });
      more.hidden = filtered.length <= shown;
      if (!filtered.length) ul.append(h('li', { class: 'empty', style: 'border:0' }, kind === 'bookmarks' ? 'No bookmarks yet. Use "Bookmark" on any question to save it here.' : kind === 'incorrect' ? 'Nothing here yet. Questions you answer incorrectly appear here until you mark them as understood.' : kind === 'difficult' ? 'Mark questions as difficult to collect them here.' : 'No questions match these filters.'));
    }
    [search].forEach((e) => e.addEventListener('input', apply)); [dsel, ssel, tsel, ssrc].forEach((e) => e.addEventListener('change', apply));
    more.onclick = () => { shown += 100; draw(); };
    useBtn.onclick = () => { if (filtered.length) CCNA.go(CCNA.qHash(filtered[0], filteredCtx())); };
    const lede = kind === 'sub' ? `Subtopic of ${CCNA.domainById[CCNA.subById[arg].domain].name}.` : kind === 'domain' ? `${CCNA.domainById[arg].weight}% of the CCNA exam.` : null;
    v.append(pageHead(title, lede, [useBtn]));
    if (kind === 'sub' && CCNA.conceptsForSub(arg).length) v.append(h('p', null, h('a', { href: `#/concepts/${CCNA.conceptsForSub(arg)[0]}` }, 'Read the fundamentals for this subtopic first')));
    v.append(h('div', { class: 'filters' }, search, kind === 'domain' ? null : dsel, ssel, tsel, ssrc, count), ul, more);
    draw();
  };

  /* ---------- topics ---------- */
  V.topics = function (v) {
    v.append(pageHead('Topics', 'Questions are grouped by the official CCNA 200-301 exam domains and their subtopics.'));
    const grid = h('div', { class: 'topic-grid' });
    CCNA.topics.domains.forEach((d) => {
      const ds = domainStats(CCNA.lists.domain(d.id));
      const card = h('section', { class: 'topic-card' }, h('h3', null, h('a', { href: `#/list/domain/${d.id}`, style: 'color:inherit;text-decoration:none' }, `${d.num}. ${d.name}`)),
        h('div', { class: 'muted', style: 'font-size:.85rem' }, `${ds.total} questions · ${d.weight}% of the exam · ${ds.att} attempted`),
        h('div', { class: 'bar', style: 'margin-top:8px' }, h('span', { style: `width:${(100 * ds.att / Math.max(1, ds.total)).toFixed(1)}%` })));
      const ul = h('ul');
      d.subtopics.forEach((s) => {
        const ids = CCNA.lists.sub(s.id); if (!ids.length) return;
        const ss = domainStats(ids);
        ul.append(h('li', null, h('a', { href: `#/list/sub/${s.id}` }, h('span', null, s.name), h('span', { class: 'n' }, `${ss.att}/${ss.total}`))));
      });
      card.append(ul); grid.append(card);
    });
    v.append(grid);
  };

  /* ---------- concept library ---------- */
  V.concepts = function (v, parts) {
    const id = parts[0];
    if (id && CCNA.concepts[id]) {
      const c = CCNA.concepts[id];
      v.className = 'view narrow';
      const subs = c.subs || [];
      v.append(h('p', null, h('a', { href: '#/concepts' }, 'Concept library')),
        pageHead(c.title, subs.map((s) => CCNA.subById[s] && CCNA.subById[s].name).filter(Boolean).join('; '),
          subs[0] ? [h('a', { class: 'btn primary', href: `#/list/sub/${subs[0]}` }, `Practise ${CCNA.lists.sub(subs[0]).length} questions`)] : null));
      v.append(h('div', { class: 'panel' }, CCNA.renderConceptModule(c, { withViz: true })));
      if (c.checks && c.checks.length) {
        const fake = { id: 'concept-' + id, s: subs[0] || 'components' };
        const host = h('section', { class: 'panel' }, h('h2', null, 'Test your understanding'));
        c.checks.forEach((ch) => host.append(CCNA.checkCard(ch, fake.id)));
        v.append(host);
      }
      return;
    }
    v.append(pageHead('Concept library', 'Fundamentals for each exam topic, with interactive diagrams. Every question links to the concepts it needs.'));
    const grid = h('div', { class: 'topic-grid' });
    CCNA.topics.domains.forEach((d) => {
      const items = Object.entries(CCNA.concepts).filter(([, c]) => c.domain === d.id);
      if (!items.length) return;
      grid.append(h('section', { class: 'topic-card' }, h('h3', null, `${d.num}. ${d.name}`),
        h('ul', null, items.map(([cid, c]) => h('li', null, h('a', { href: `#/concepts/${cid}` }, h('span', null, c.title), h('span', { class: 'n' }, c.viz && c.viz.length ? 'interactive' : '')))))));
    });
    v.append(grid);
  };
  CCNA.checkCard = function (c, key) {
    const fb = h('div', { class: 'cfeedback', 'aria-live': 'polite' }); const opts = h('div', { class: 'copts' });
    c.o.forEach((o, oi) => {
      const b = h('button', { class: 'copt', type: 'button' }, o);
      b.onclick = () => { CCNA.$$('.copt', opts).forEach((x, k) => { x.disabled = true; if (k === c.a) x.classList.add('correct'); }); if (oi !== c.a) b.classList.add('wrong'); fb.innerHTML = `<b>${oi === c.a ? 'Right.' : 'Not this one.'}</b> ` + CCNA.inline(c.e); };
      opts.append(b);
    });
    return h('div', { class: 'check' }, h('div', { class: 'cq', html: CCNA.inline(c.q) }), opts, fb);
  };

  /* ---------- revision ---------- */
  V.revision = function (v) {
    const st = store.state; const rq = CCNA.lists.revision();
    v.append(pageHead('Revision mode', 'Focus on what you flagged or got wrong, then skim the formulas, commands and numbers that the exam keeps testing.',
      rq.length ? [h('a', { class: 'btn primary', href: CCNA.qHash(rq[0], { kind: 'revision' }) }, `Start revision queue (${rq.length})`)] : null));
    const counts = [['incorrect', 'Answered incorrectly'], ['difficult', 'Marked difficult'], ['bookmarks', 'Bookmarked']];
    v.append(h('div', { class: 'stats' }, counts.map(([k, l]) => stat(CCNA.lists[k]().length, l, `#/list/${k}`))));
    if (rq.length) {
      const ul = h('ul', { class: 'qlist' });
      rq.slice(0, 40).forEach((id) => {
        const q = CCNA.byId[id]; const a = st.answers[id];
        const why = [a && a.everWrong ? 'answered wrong' : null, st.difficult[id] ? 'difficult' : null, st.bookmarks[id] ? 'bookmarked' : null].filter(Boolean).join(', ');
        ul.append(h('li', null, h('a', { href: CCNA.qHash(id, { kind: 'revision' }) }, h('span', { class: 'qn' }, CCNA.qLabel(q)), h('span', { class: 'qs' }, q.stem.replace(/\s+/g, ' ')), h('span', { class: 'qflags' }, h('span', { class: a && a.everWrong ? 'chip red' : 'chip' }, why)))));
      });
      v.append(h('section', { class: 'panel' }, h('h2', null, 'Your revision queue'), h('p', { class: 'muted' }, 'Marking a question as understood removes it from the queue.'), ul));
    } else v.append(h('div', { class: 'empty', style: 'margin-bottom:20px' }, h('h3', null, 'Your revision queue is empty'), h('p', null, 'Bookmark questions, mark them difficult, or answer a few — anything you miss lands here.')));
    v.append(h('section', { class: 'panel' }, h('h2', null, 'Quick revision sheet'), h('div', { class: 'concept-body', html: md(CCNA.revisionSheet || '') })));
  };

  /* ---------- stats ---------- */
  V.stats = function (v) {
    const st = store.state;
    v.append(pageHead('Progress and statistics', 'Everything here is stored in this browser only. Export it to move to another browser or computer.'));
    const all = domainStats(CCNA.questions.map((q) => q.id));
    v.append(h('div', { class: 'stats' }, stat(all.att, 'attempted'), stat(all.total - all.att, 'not attempted'), stat(all.ok, 'correct'), stat(all.att - all.ok, 'incorrect'),
      stat(Object.keys(st.understood).length, 'marked understood'), stat(st.mocks.length, 'mock exams')));
    const tbl = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Domain / subtopic', 'Questions', 'Attempted', 'Correct', 'Accuracy'].map((t) => h('th', null, t)))));
    const tb = h('tbody');
    CCNA.topics.domains.forEach((d) => {
      const s = domainStats(CCNA.lists.domain(d.id));
      tb.append(h('tr', { style: 'font-weight:700' }, h('td', null, `${d.num}. ${d.name}`), h('td', null, s.total), h('td', null, s.att), h('td', null, s.ok), h('td', null, s.acc == null ? '–' : s.acc + '%')));
      d.subtopics.forEach((sb) => {
        const ids = CCNA.lists.sub(sb.id); if (!ids.length) return; const x = domainStats(ids);
        const weak = x.acc != null && x.att >= 3 && x.acc < 70;
        tb.append(h('tr', null, h('td', { style: 'padding-left:16px' }, h('a', { href: `#/list/sub/${sb.id}` }, sb.name.replace(/ \(.*\)$/, ''))), h('td', null, x.total), h('td', null, x.att), h('td', null, x.ok),
          h('td', null, x.acc == null ? '–' : h('span', { class: weak ? 'chip red' : 'chip green' }, x.acc + '%'))));
      });
    });
    tbl.append(tb);
    v.append(h('section', { class: 'panel' }, h('h2', null, 'Topic-wise performance'), h('p', { class: 'muted' }, 'Subtopics under 70% accuracy (after at least 3 attempts) are highlighted.'), h('div', { class: 'table-wrap' }, tbl)));
    if (st.mocks.length) v.append(h('section', { class: 'panel' }, h('h2', null, 'Mock exam history'),
      h('div', { class: 'table-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Date', 'Score', 'Correct', 'Time used'].map((t) => h('th', null, t)))),
        h('tbody', null, st.mocks.map((m) => h('tr', null, h('td', null, new Date(m.at).toLocaleString()), h('td', null, m.pct + '%'), h('td', null, `${m.correct}/${m.total}`), h('td', null, CCNA.fmtTime(m.used)))))))));
    const exp = h('button', { class: 'btn' }, h('span', { html: icon('download') }), 'Export progress');
    exp.onclick = () => { const a = h('a', { href: URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' })), download: `ccna-progress-${new Date().toISOString().slice(0, 10)}.json` }); document.body.append(a); a.click(); a.remove(); };
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    const imp = h('button', { class: 'btn' }, h('span', { html: icon('upload') }), 'Import progress');
    imp.onclick = () => file.click();
    file.onchange = () => { const f = file.files[0]; if (!f) return; f.text().then((t) => { try { store.importJSON(t); CCNA.toast('Progress imported'); CCNA.route(); } catch (e) { CCNA.toast('Import failed: ' + e.message); } }); };
    const rst = h('button', { class: 'btn ghost', style: 'color:var(--red)' }, 'Reset all progress');
    rst.onclick = () => { if (confirm('Delete all answers, bookmarks, flags and mock exam results stored in this browser?')) { store.reset(); CCNA.toast('Progress reset'); CCNA.route(); } };
    v.append(h('section', { class: 'panel' }, h('h2', null, 'Your data'), h('div', { class: 'qactions', style: 'margin:0' }, exp, imp, file, rst)));
  };
})();
