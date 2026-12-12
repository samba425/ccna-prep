/* Mock exam: timed, weighted by exam domain, no explanations until submitted. Survives a page refresh. */
(function () {
  const CCNA = window.CCNA; const { h, icon, store } = CCNA;
  let tick = null;
  CCNA.stopTimers = () => { clearInterval(tick); tick = null; };
  const gradable = (q) => (q.options.length && CCNA.answerOf(q)) || (q.xb && q.type === 'drag-drop' && q.ans === 'dd');

  function pick(n, domains, onlyExplained, src) {
    const pool = CCNA.questions.filter((q) => gradable(q) && domains.includes(q.d) && (!onlyExplained || q.xb) && (!src || q.src === src));
    const byD = {}; pool.forEach((q) => (byD[q.d] = byD[q.d] || []).push(q.id));
    const weights = CCNA.topics.domains.filter((d) => domains.includes(d.id));
    const wsum = weights.reduce((a, d) => a + d.weight, 0);
    let chosen = [];
    weights.forEach((d) => { const k = Math.round(n * d.weight / wsum); chosen.push(...CCNA.shuffle(byD[d.id] || []).slice(0, k)); });
    const rest = CCNA.shuffle(pool.map((q) => q.id).filter((id) => !chosen.includes(id)));
    while (chosen.length < n && rest.length) chosen.push(rest.pop());
    chosen = chosen.slice(0, n);
    return CCNA.shuffle(chosen);
  }

  CCNA.views.mock = function (v, parts) {
    const m = store.state.activeMock;
    if (m && !m.done) return exam(v, m);
    if (parts[0] === 'result' && store.state.mocks[0]) return results(v, store.state.mocks[0]);
    setup(v);
  };

  function setup(v) {
    const n = h('input', { type: 'number', min: 5, max: 200, value: 100 });
    const t = h('input', { type: 'number', min: 5, max: 300, value: 120 });
    const src = h('select', null, [['', 'Both sources'], ['ET', 'ExamTopics only'], ['ED', 'EasyDumps only']].map(([a, b]) => h('option', { value: a }, b)));
    const only = h('input', { type: 'checkbox' });
    const dchecks = CCNA.topics.domains.map((d) => { const c = h('input', { type: 'checkbox', checked: true, value: d.id }); return [c, h('label', null, c, `${d.num}. ${d.name} (${d.weight}%)`)]; });
    const avail = h('p', { class: 'muted' });
    const upd = () => { const ds = dchecks.filter(([c]) => c.checked).map(([c]) => c.value); avail.textContent = `${CCNA.questions.filter((q) => gradable(q) && ds.includes(q.d) && (!only.checked || q.xb) && (!src.value || q.src === src.value)).length} gradable questions available for this selection.`; };
    [only, src, ...dchecks.map((x) => x[0])].forEach((e) => e.addEventListener('change', upd)); upd();
    const start = h('button', { class: 'btn primary' }, h('span', { html: icon('play') }), 'Start mock exam');
    start.onclick = () => {
      const ds = dchecks.filter(([c]) => c.checked).map(([c]) => c.value);
      const ids = pick(Math.max(5, +n.value || 100), ds, only.checked, src.value);
      if (!ids.length) { CCNA.toast('No questions match that selection'); return; }
      store.setActiveMock({ ids, answers: {}, review: {}, cur: 0, start: Date.now(), duration: Math.max(5, +t.value || 120) * 60, done: false });
      CCNA.route();
    };
    v.className = 'view narrow';
    v.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Mock exam'), h('p', { class: 'lede' }, 'A timed run in exam conditions: no hints or explanations until you submit. Questions are drawn in proportion to the official domain weights.'))));
    v.append(h('section', { class: 'panel' },
      h('div', { class: 'form-grid' }, h('label', null, 'Number of questions', n), h('label', null, 'Time limit (minutes)', t), h('label', null, 'Source', src)),
      h('h3', null, 'Domains'), h('div', { class: 'checks-inline', style: 'margin-bottom:12px' }, dchecks.map((x) => x[1])),
      h('div', { class: 'checks-inline' }, h('label', null, only, 'Only questions with full explanations (so every mistake can be reviewed in depth)')),
      avail, h('p', { class: 'muted', style: 'font-size:.88rem' }, 'The real CCNA 200-301 has roughly 100 questions in 120 minutes and Cisco does not publish a fixed pass mark. Aim for 85% or better here. Image-only drag-and-drop items are left out because they cannot be scored automatically.'),
      start));
    const hist = store.state.mocks;
    if (hist.length) v.append(h('section', { class: 'panel' }, h('h2', null, 'Previous attempts'), h('ul', { style: 'padding-left:1.1em' }, hist.slice(0, 8).map((m, i) => h('li', null, `${new Date(m.at).toLocaleString()}: ${m.pct}% (${m.correct}/${m.total}) `, i === 0 ? h('a', { href: '#/mock/result' }, 'view results') : null)))));
  }

  function exam(v, m) {
    v.className = 'view narrow';
    const timer = h('span', { class: 'timer', 'aria-live': 'off' });
    const answered = h('span', { class: 'muted' });
    const submitBtn = h('button', { class: 'btn primary small' }, 'Submit exam');
    const gridBtn = h('button', { class: 'btn small' }, 'Question grid');
    const bar = h('div', { class: 'mock-bar' }, h('span', { html: icon('timer') }), timer, answered, h('span', { style: 'flex:1' }), gridBtn, submitBtn);
    const grid = h('div', { class: 'panel', hidden: true }, h('h2', null, 'Jump to a question'), h('div', { class: 'mock-grid' }));
    const body = h('div');
    v.append(bar, grid, body);
    const remaining = () => m.duration - (Date.now() - m.start) / 1000;
    const drawTimer = () => { const r = remaining(); timer.textContent = CCNA.fmtTime(r); timer.classList.toggle('low', r < 300); if (r <= 0) finish(true); };
    drawTimer(); tick = setInterval(drawTimer, 1000);
    gridBtn.onclick = () => { grid.hidden = !grid.hidden; drawGrid(); };
    submitBtn.onclick = () => {
      const left = m.ids.length - Object.keys(m.answers).length;
      if (confirm(left ? `${left} question${left > 1 ? 's are' : ' is'} unanswered. Submit anyway?` : 'Submit the exam and see your results?')) finish(false);
    };
    function drawGrid() {
      const g = grid.querySelector('.mock-grid'); g.innerHTML = '';
      m.ids.forEach((id, i) => { const b = h('button', { class: (m.answers[id] ? 'ans ' : '') + (m.review[id] ? 'rev ' : '') + (i === m.cur ? 'cur' : ''), 'aria-label': `Question ${i + 1}` }, String(i + 1)); b.onclick = () => { m.cur = i; save(); draw(); }; g.append(b); });
    }
    const save = () => store.setActiveMock(m);
    function draw() {
      body.innerHTML = '';
      answered.textContent = `${Object.keys(m.answers).length} of ${m.ids.length} answered`;
      const id = m.ids[m.cur], q = CCNA.byId[id];
      body.append(h('div', { class: 'qtitle' }, h('h1', null, `Question ${m.cur + 1} of ${m.ids.length}`), h('span', { class: 'ref' }, CCNA.domainById[q.d].name)));
      const card = h('section', { class: 'qcard' }, CCNA.stemNode(q.stem));
      const oi = CCNA.optionImages(q); const ex = CCNA.exhibits(oi ? q.img.slice(0, q.img.length - oi.length) : q.img, 'Exhibit'); if (ex) card.append(ex);
      const state = { sel: new Set((typeof m.answers[id] === 'string' ? m.answers[id] : '').split('').filter(Boolean)), locked: false };
      if (q.type === 'drag-drop' && q.ans === 'dd') {
        CCNA.loadExplanation(q).then((x) => {
          if (!x || !x.dd) return; state.place = Array.isArray(m.answers[id]) ? m.answers[id].slice() : null;
          card.insertBefore(CCNA.dragDrop(x.dd, state, () => { m.answers[id] = state.place.slice(); save(); answered.textContent = `${Object.keys(m.answers).length} of ${m.ids.length} answered`; }), card.querySelector('.qactions'));
        });
      } else {
        if (CCNA.isMulti(q)) card.append(h('p', { class: 'choose-hint' }, `Select ${CCNA.needCount(q)} answers.`));
        const opts = CCNA.optionsBlock(q, state, () => { const s = [...state.sel].sort().join(''); if (s) m.answers[id] = s; else delete m.answers[id]; save(); answered.textContent = `${Object.keys(m.answers).length} of ${m.ids.length} answered`; });
        CCNA.$$('.opt', opts).forEach((b) => b.setAttribute('aria-checked', state.sel.has(b.dataset.l) ? 'true' : 'false'));
        card.append(opts);
      }
      const rev = h('button', { class: 'btn small toggle', 'aria-pressed': m.review[id] ? 'true' : 'false' }, h('span', { html: icon('flag') }), 'Mark for review');
      rev.onclick = () => { if (m.review[id]) delete m.review[id]; else m.review[id] = 1; rev.setAttribute('aria-pressed', m.review[id] ? 'true' : 'false'); save(); };
      card.append(h('div', { class: 'qactions' }, rev));
      body.append(card);
      const prev = h('button', { class: 'btn', disabled: m.cur === 0 }, h('span', { html: icon('left') }), 'Previous');
      const next = h('button', { class: 'btn primary', disabled: m.cur === m.ids.length - 1 }, 'Next', h('span', { html: icon('right') }));
      prev.onclick = () => { m.cur--; save(); draw(); window.scrollTo(0, 0); }; next.onclick = () => { m.cur++; save(); draw(); window.scrollTo(0, 0); };
      body.append(h('nav', { class: 'pager' }, prev, h('span', { class: 'muted' }, Object.keys(m.review).length ? `${Object.keys(m.review).length} marked for review` : ''), next));
      if (!grid.hidden) drawGrid();
      CCNA.keyHandler = (e) => {
        if (e.key === 'ArrowRight' && m.cur < m.ids.length - 1) next.click(); else if (e.key === 'ArrowLeft' && m.cur > 0) prev.click();
        else if (/^[a-fA-F]$/.test(e.key) && !e.metaKey && !e.ctrlKey) { const b = body.querySelector(`.opt[data-l="${e.key.toUpperCase()}"]`); if (b) b.click(); }
      };
    }
    function finish(timeUp) {
      CCNA.stopTimers(); if (m.done) return; m.done = true;
      let correct = 0; const byDomain = {}; const per = {};
      m.ids.forEach((id) => {
        const q = CCNA.byId[id]; const a = m.answers[id]; let ok = false;
        if (Array.isArray(a)) { const x = CCNA.explanations[id]; ok = !!(x && x.dd && x.dd.items.every((_, i) => x.dd.answer[i] === (a[i] === -2 ? -1 : a[i]))); }
        else if (a) ok = CCNA.grade(q, a) === true;
        per[id] = { a: Array.isArray(a) ? 'dd' : a || '', ok };
        const d = (byDomain[q.d] = byDomain[q.d] || { t: 0, c: 0 }); d.t++; if (ok) { d.c++; correct++; }
        if (a) store.recordAnswer(id, Array.isArray(a) ? 'dd' : a, ok);
      });
      const res = { at: Date.now(), total: m.ids.length, correct, pct: Math.round(100 * correct / m.ids.length), used: Math.min(m.duration, (Date.now() - m.start) / 1000), byDomain, per, ids: m.ids, review: m.review, timeUp };
      store.addMock(res); store.setActiveMock(null);
      CCNA.go('#/mock/result');
    }
    draw();
  }

  function results(v, r) {
    v.className = 'view narrow';
    const wrong = r.ids.filter((id) => !r.per[id].ok);
    const pass = r.pct >= 85;
    const C = 2 * Math.PI * 54;
    const ring = `<svg class="score-ring" viewBox="0 0 130 130" role="img" aria-label="Score ${r.pct}%"><circle cx="65" cy="65" r="54" fill="none" stroke="var(--surface-2)" stroke-width="12"/><circle cx="65" cy="65" r="54" fill="none" stroke="${pass ? 'var(--green)' : r.pct >= 70 ? 'var(--amber)' : 'var(--red)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * r.pct / 100} ${C}" transform="rotate(-90 65 65)"/><text x="65" y="72" text-anchor="middle" font-size="26" font-weight="700" fill="var(--ink)">${r.pct}%</text></svg>`;
    v.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Mock exam results'), h('p', { class: 'lede' }, `${new Date(r.at).toLocaleString()} · ${r.correct} of ${r.total} correct · ${CCNA.fmtTime(r.used)} used${r.timeUp ? ' (time ran out)' : ''}`)),
      h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/mock' }, 'New mock exam'))));
    v.append(h('section', { class: 'panel', style: 'display:flex;gap:24px;align-items:center;flex-wrap:wrap' }, h('div', { html: ring }),
      h('div', { style: 'flex:1;min-width:240px' }, h('h2', null, pass ? 'Exam-ready pace on this set' : r.pct >= 70 ? 'Close — tighten up the weak domains' : 'Keep building the fundamentals'),
        h('p', null, pass ? 'You cleared the 85% target. Review the misses below so they stay fixed.' : 'Review every miss below. Each opens the full walk-through, and all of them are now in your revision queue.'))));
    const tb = h('tbody');
    CCNA.topics.domains.forEach((d) => { const x = r.byDomain[d.id]; if (!x) return; const p = Math.round(100 * x.c / x.t); tb.append(h('tr', null, h('td', null, `${d.num}. ${d.name}`), h('td', null, `${x.c}/${x.t}`), h('td', null, h('div', { class: 'bar ' + (p >= 85 ? 'green' : ''), style: 'width:140px;display:inline-block;vertical-align:middle;margin-right:8px' }, h('span', { style: `width:${p}%` })), `${p}%`))); });
    v.append(h('section', { class: 'panel' }, h('h2', null, 'By domain'), h('div', { class: 'table-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Domain'), h('th', null, 'Correct'), h('th', null, 'Score'))), tb))));
    if (wrong.length) {
      store.setting('custom', { ids: wrong, title: 'Mock exam mistakes' });
      const ul = h('ul', { class: 'qlist' });
      wrong.forEach((id) => { const q = CCNA.byId[id]; const p = r.per[id]; ul.append(h('li', null, h('a', { href: CCNA.qHash(id, { kind: 'custom' }) }, h('span', { class: 'qn' }, CCNA.qLabel(q)), h('span', { class: 'qs' }, q.stem.replace(/\s+/g, ' ')), h('span', { class: 'qflags' }, h('span', { class: 'chip red' }, p.a ? `You: ${p.a === 'dd' ? 'board' : p.a}` : 'Unanswered'), q.options.length ? h('span', { class: 'chip green' }, `Answer: ${CCNA.answerOf(q)}`) : null)))); });
      v.append(h('section', { class: 'panel' }, h('h2', null, `Review ${wrong.length} incorrect or unanswered`), h('p', null, h('a', { class: 'btn primary small', href: CCNA.qHash(wrong[0], { kind: 'custom' }) }, 'Review them one by one')), ul));
    }
  }
})();
