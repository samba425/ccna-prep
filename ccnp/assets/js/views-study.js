/* Flashcards (spaced repetition), practice questions, timed mock exams, revision notes. */
(function () {
  const Z = window.Z2H, h = Z.h, S = () => Z.store.state;
  const pct = (x) => Math.round(x * 100);
  const scopeSelect = (cur, onchange, withAll, noLessons) => h('select', { 'aria-label': 'Choose scope', onchange: (e) => onchange(e.target.value) },
    h('option', { value: '' }, withAll || 'All modules'), Z.modules.map((m) => h('option', { value: 'm:' + m.id, selected: cur === 'm:' + m.id }, 'Module ' + m.n + ': ' + m.title)),
    noLessons ? null : h('optgroup', { label: 'Single lesson' }, Z.lessonList.map((l) => h('option', { value: 'l:' + l.id, selected: cur === 'l:' + l.id }, l.n + '. ' + l.title))));
  const inScope = (x, sc) => !sc || (sc.startsWith('m:') ? x.module === sc.slice(2) : x.lesson === sc.slice(2));

  /* ---------------- flashcards ---------------- */
  Z.views.flashcards = function (host, p) {
    let scope = p.params.get('lesson') ? 'l:' + p.params.get('lesson') : p.params.get('m') ? 'm:' + p.params.get('m') : '', dueOnly = p.params.get('mode') !== 'all';
    const body = h('div');
    const controls = h('div', { class: 'ctl' }, h('label', null, 'Scope ', scopeSelect(scope, (v) => { scope = v; start(); })),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: dueOnly, onchange: (e) => { dueOnly = e.target.checked; start(); } }), 'Due cards only'));
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Flashcards'), h('p', { class: 'muted' }, 'Flip the card, then rate yourself honestly. Cards you miss return tomorrow, cards you know return after 2, 4, 8 and 16 days (Leitner boxes).'))), controls, body);
    function start() {
      body.innerHTML = '';
      const all = Z.cards().filter((c) => inScope(c, scope)), due = all.filter((c) => { const s = Z.cardState(c.key); return !s.due || s.due <= Date.now(); });
      const pool = dueOnly ? due : all; const queue = Z.shuffle(pool).slice(0, 25); let i = 0, good = 0;
      const boxes = [0, 0, 0, 0, 0, 0]; all.forEach((c) => { boxes[Z.cardState(c.key).box]++; });
      body.append(h('div', { class: 'boxes' }, ['New', 'Box 1', 'Box 2', 'Box 3', 'Box 4', 'Mastered'].map((n, k) => h('div', { class: 'bx' }, h('b', null, String(boxes[k])), h('small', null, n)))));
      if (!queue.length) { body.append(h('div', { class: 'empty' }, h('h3', null, dueOnly ? 'No cards due in this scope' : 'No cards in this scope'), h('p', { class: 'muted' }, dueOnly ? 'You are all caught up. Come back later, or turn off "Due cards only" to review everything.' : ''), dueOnly ? h('button', { class: 'btn', onclick: () => { dueOnly = false; start(); } }, 'Review all cards anyway') : null)); return; }
      const area = h('div'); body.append(area);
      const draw = () => {
        area.innerHTML = '';
        if (i >= queue.length) { area.append(h('div', { class: 'glass pad done-card' }, h('div', { html: Z.ring(good / queue.length, 120, good + '/' + queue.length, 'known') }), h('div', null, h('h2', null, 'Session finished'), h('p', { class: 'muted' }, 'You rated ' + good + ' of ' + queue.length + ' cards as known. Missed cards are scheduled again for tomorrow.'), h('button', { class: 'btn primary', onclick: start }, 'Start another session')))); return; }
        const c = queue[i]; const l = Z.lessonById[c.lesson];
        area.append(h('div', { class: 'fc-top' }, h('span', { class: 'chip plain' }, 'Card ' + (i + 1) + ' of ' + queue.length), h('div', { class: 'qz-bar' }, h('i', { style: { width: (100 * i / queue.length) + '%' } })), h('a', { class: 'chip', href: '#/lesson/' + c.lesson }, l.title)));
        area.append(Z.flipCard(c, (ok) => { if (ok) good++; Z.rateCard(c.key, ok); i++; draw(); }));
      };
      draw();
    }
    start();
  };

  /* ---------------- practice ---------------- */
  Z.views.practice = function (host, p) {
    const st = S(); let scope = p.params.get('lesson') ? 'l:' + p.params.get('lesson') : p.params.get('m') ? 'm:' + p.params.get('m') : '', mode = p.params.get('mode') || 'scope', count = 10;
    const body = h('div');
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Practice questions'), h('p', { class: 'muted' }, Z.questions().length + ' questions with an explanation for every answer, including the single-answer video questions. Choices are shuffled each time. The full video set, with exhibits and drag and drop, is in the Question bank.'))), body);
    const weakIds = () => new Set(Z.weakLessons().map((w) => w.id));
    function pool() {
      let q = Z.questions();
      if (mode === 'weak') { const w = weakIds(); q = q.filter((x) => w.has(x.lesson)); } else if (mode === 'wrong') q = q.filter((x) => st.qans[x.key] && st.qans[x.key].last === false); else if (mode === 'new') q = q.filter((x) => !st.qans[x.key]);
      return q.filter((x) => inScope(x, scope));
    }
    function setup() {
      body.innerHTML = '';
      const modes = [['scope', 'Mixed', 'All questions in the scope'], ['new', 'Unseen', 'Questions you have not tried'], ['weak', 'Weak topics', 'Lessons under 70% accuracy'], ['wrong', 'Review incorrect', 'Last answer was wrong']];
      const info = h('p', { class: 'muted' }), go = h('button', { class: 'btn primary lg' }, h('span', { html: Z.icon('play') }), 'Start practice');
      const refresh = () => { const n = pool().length; info.textContent = n + ' question' + (n === 1 ? '' : 's') + ' available' + (n ? '. This round: ' + Math.min(n, count || n) + '.' : '. Try another mode or scope.'); go.disabled = !n; Z.$$('.mode', body).forEach((m) => m.classList.toggle('on', m.dataset.k === mode)); };
      body.append(h('div', { class: 'glass pad' }, h('h2', null, 'Choose what to practise'),
        h('div', { class: 'modes' }, modes.map(([k, t, d]) => h('button', { class: 'mode', 'data-k': k, onclick: () => { mode = k; refresh(); } }, h('b', null, t), h('small', null, d)))),
        h('div', { class: 'ctl' }, h('label', null, 'Scope ', scopeSelect(scope, (v) => { scope = v; refresh(); })), h('label', null, 'Questions ', h('select', { onchange: (e) => { count = Number(e.target.value); refresh(); } }, [[10, '10'], [20, '20'], [0, 'All']].map(([v, t]) => h('option', { value: v, selected: v === count }, t))))),
        info, go));
      go.onclick = () => run(pool()); refresh();
    }
    function run(q) {
      const qs = Z.pick(q, count || q.length).map((x) => Z.shuffleQ(x)); body.innerHTML = '';
      body.append(h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: setup }, h('span', { html: Z.icon('arrowLeft') }), 'Change settings')), h('div', { class: 'glass pad' }, Z.quizBlock(qs, { extra: h('button', { class: 'btn primary', onclick: setup }, 'New round') })));
    }
    setup();
  };

  /* ---------------- mock exam ---------------- */
  const SIZES = [[20, 25], [40, 50], [60, 75]];
  Z.views.mock = function (host) {
    const body = h('div'); let timer = 0; Z.onLeave && Z.onLeave(() => clearInterval(timer));
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Mock exams'), h('p', { class: 'muted' }, 'Timed practice exams built from every lesson quiz plus the bonus guide questions, mixed across the four domains. Answers and explanations appear only after you submit.'))), body);
    const W = Z.blueprint.map((d) => ({ d: d.d, pct: d.pct, name: d.name }));
    function setup() {
      clearInterval(timer); body.innerHTML = ''; const last = S().mocks;
      body.append(h('div', { class: 'glass pad' }, h('h2', null, 'Start an exam'),
        h('div', { class: 'sizes' }, SIZES.map(([n, mins]) => h('button', { class: 'size', onclick: () => begin(n, mins) }, h('b', null, n + ' questions'), h('span', null, mins + ' minutes'), h('small', null, n === 20 ? 'Quick check' : n === 40 ? 'Half exam' : 'Full-length practice')))),
        h('p', { class: 'muted small' }, 'Questions are mixed across the four domains (' + W.map((w) => w.name + ' ' + w.pct + '%').join(', ') + '). Cisco does not publish the passing score for most exams, so aim for 80 to 85% or more in practice.')));
      if (last.length) body.append(h('div', { class: 'glass pad' }, h('h2', null, 'Your recent scores'), h('div', { class: 'hist' }, last.slice(-10).map((m) => h('div', { class: 'hist-b', title: m.ok + '/' + m.n }, h('i', { style: { height: Math.max(4, m.pct) + '%' }, class: m.pct >= 82 ? 'hit' : '' }), h('small', null, m.pct + '%'))))));
    }
    function build(n) { // weighted by blueprint domain, topped up from the rest if a domain is short
      const bank = Z.questions(); const picked = []; const used = new Set();
      W.forEach((w) => { const want = Math.round(n * w.pct / 100); Z.pick(bank.filter((q) => q.domain === w.d), want).forEach((q) => { picked.push(q); used.add(q.key); }); });
      if (picked.length < n) Z.pick(bank.filter((q) => !used.has(q.key)), n - picked.length).forEach((q) => picked.push(q));
      return Z.shuffle(picked).slice(0, n).map((q) => Z.shuffleQ(q));
    }
    function begin(n, mins) {
      const qs = build(n), ans = new Array(qs.length).fill(-1), flag = new Set(); let i = 0, left = mins * 60; const t0 = Date.now();
      const bar = h('div', { class: 'mk-top' }), grid = h('div', { class: 'mk-grid' }), area = h('div', { class: 'glass pad' }), time = h('b', { class: 'mk-time' });
      body.innerHTML = ''; body.append(bar, h('div', { class: 'mk-cols' }, area, h('aside', { class: 'glass pad mk-side' }, h('b', null, 'Questions'), grid, h('div', { class: 'legend' }, h('span', { class: 'lgd a' }, 'Answered'), h('span', { class: 'lgd f' }, 'Flagged'), h('span', { class: 'lgd' }, 'Open')), h('button', { class: 'btn primary', onclick: () => confirmSubmit() }, 'Submit exam'))));
      const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      const tick = () => { left--; time.textContent = fmt(Math.max(0, left)); time.classList.toggle('low', left < 300); if (left <= 0) { clearInterval(timer); finish(true); } };
      timer = setInterval(tick, 1000);
      const drawGrid = () => { grid.innerHTML = ''; qs.forEach((_, k) => grid.append(h('button', { class: 'gq' + (ans[k] >= 0 ? ' a' : '') + (flag.has(k) ? ' f' : '') + (k === i ? ' c' : ''), onclick: () => { i = k; draw(); } }, String(k + 1)))); };
      const drawBar = () => { bar.innerHTML = ''; bar.append(h('span', { class: 'chip' }, 'Question ' + (i + 1) + ' of ' + qs.length), h('div', { class: 'qz-bar' }, h('i', { style: { width: (100 * ans.filter((a) => a >= 0).length / qs.length) + '%' } })), h('span', { class: 'muted small' }, ans.filter((a) => a >= 0).length + ' answered'), h('span', { class: 'mk-clock' }, h('span', { html: Z.icon('timer') }), time)); time.textContent = fmt(Math.max(0, left)); };
      function draw() {
        const q = qs[i]; area.innerHTML = ''; drawBar(); drawGrid();
        area.append(h('div', { class: 'qz-q', html: Z.inline(q.q) }), h('div', { class: 'qz-opts' }, q.options.map((o, k) => h('button', { class: 'opt' + (ans[i] === k ? ' picked' : ''), onclick: () => { ans[i] = k; draw(); } }, h('span', { class: 'opt-k' }, String.fromCharCode(65 + k)), h('span', { html: Z.inline(o) })))),
          h('div', { class: 'row between' }, h('div', { class: 'row' }, h('button', { class: 'btn', disabled: i === 0, onclick: () => { i--; draw(); } }, h('span', { html: Z.icon('arrowLeft') }), 'Previous'), h('button', { class: 'btn' + (flag.has(i) ? ' on' : ''), onclick: () => { flag.has(i) ? flag.delete(i) : flag.add(i); draw(); } }, h('span', { html: Z.icon('flag') }), flag.has(i) ? 'Unflag' : 'Flag for review')),
            i < qs.length - 1 ? h('button', { class: 'btn primary', onclick: () => { i++; draw(); } }, 'Next', h('span', { html: Z.icon('arrowRight') })) : h('button', { class: 'btn primary', onclick: () => confirmSubmit() }, 'Finish and submit')));
      }
      function confirmSubmit() { const open = ans.filter((a) => a < 0).length; if (!open || confirm('You still have ' + open + ' unanswered question' + (open === 1 ? '' : 's') + '. Submit anyway?')) { clearInterval(timer); finish(false); } }
      function finish(timedOut) {
        const secs = Math.min(mins * 60, Math.round((Date.now() - t0) / 1000)); let ok = 0; const dom = {}; const wrong = [];
        qs.forEach((q, k) => { const good = ans[k] === q.answer; if (good) ok++; if (ans[k] >= 0) Z.recordAnswer(q.key, good); else if (q.key) { /* unanswered counts as a miss for weak topics */ Z.recordAnswer(q.key, false); } const d = (dom[q.domain] = dom[q.domain] || { ok: 0, n: 0 }); d.n++; if (good) d.ok++; if (!good) wrong.push({ q, k }); });
        const score = pct(ok / qs.length); S().mocks.push({ ts: Date.now(), n: qs.length, ok, pct: score, secs, dom }); Z.store.save(); Z.award('mock', 40);
        body.innerHTML = '';
        const verdict = score >= 85 ? ['Excellent', 'You are scoring at a strong passing level. Keep revising your weakest domain.'] : score >= 70 ? ['Getting close', 'Review the missed questions and the lessons linked below, then try another exam.'] : ['Keep studying', 'Work through the lessons linked below, then retake a short exam.'];
        body.append(h('div', { class: 'glass pad res' }, h('div', { html: Z.ring(ok / qs.length, 150, score + '%', ok + ' of ' + qs.length) }), h('div', null, h('h2', null, verdict[0] + (timedOut ? ' (time ran out)' : '')), h('p', { class: 'muted' }, verdict[1]), h('p', { class: 'muted small' }, 'Time used: ' + Math.floor(secs / 60) + ' min ' + (secs % 60) + ' s. Unanswered questions count as wrong.'), h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', onclick: setup }, 'Back to exams'), h('button', { class: 'btn', onclick: () => begin(n, mins) }, 'Retake a new ' + n + ' question exam')))));
        if (score >= 80) Z.confetti();
        body.append(h('div', { class: 'glass pad' }, h('h2', null, 'Score by domain'), W.map((w) => { const d = dom[w.d] || { ok: 0, n: 0 }; const v = d.n ? d.ok / d.n : 0; return h('div', { class: 'bar-row' }, h('div', { class: 'br-l' }, h('b', null, w.d + '. ' + w.name), h('small', null, d.n + ' questions')), h('div', { class: 'bar' + (d.n && v < 0.7 ? ' weak' : '') }, h('i', { style: { width: pct(v) + '%' } })), h('span', { class: 'br-v' }, d.n ? pct(v) + '%' : 'n/a')); })));
        const wl = {}; wrong.forEach((w) => { wl[w.q.lesson] = (wl[w.q.lesson] || 0) + 1; });
        const ids = Object.keys(wl).sort((a, b) => wl[b] - wl[a]);
        if (ids.length) body.append(h('div', { class: 'glass pad' }, h('h2', null, 'Weak topics from this exam'), h('div', { class: 'list' }, ids.map((id) => h('a', { class: 'row-link', href: '#/lesson/' + id }, h('div', null, h('b', null, Z.lessonById[id].title), h('small', null, wl[id] + ' missed')), h('span', { html: Z.icon('chevR') }))))));
        body.append(h('div', { class: 'glass pad' }, h('h2', null, 'Review every question'), qs.map((q, k) => { const good = ans[k] === q.answer; return h('div', { class: 'rv ' + (good ? 'good' : 'bad') }, h('div', { class: 'rv-h' }, h('span', { class: 'chip ' + (good ? '' : 'plain') }, (k + 1) + (good ? ' Correct' : ans[k] < 0 ? ' Unanswered' : ' Incorrect')), h('a', { class: 'small', href: '#/lesson/' + q.lesson }, Z.lessonById[q.lesson].title)),
          h('p', { class: 'rv-q', html: Z.inline(q.q) }), h('ul', { class: 'rv-o' }, q.options.map((o, m) => h('li', { class: (m === q.answer ? 'ok ' : '') + (m === ans[k] && !good ? 'bad' : '') }, String.fromCharCode(65 + m) + '. ', h('span', { html: Z.inline(o) })))), h('p', { class: 'rv-w', html: Z.inline(q.why) })); })));
      }
      draw();
    }
    setup();
  };

  /* ---------------- revision notes ---------------- */
  Z.views.revision = function (host, p) {
    let scope = p.params.get('m') ? 'm:' + p.params.get('m') : '', tab = p.params.get('t') || 'exam', text = '';
    const out = h('div');
    const tabs = h('div', { class: 'filters' });
    const draw = () => {
      tabs.innerHTML = ''; [['exam', 'Exam points'], ['cmd', 'Commands and code'], ['term', 'Glossary']].forEach(([k, t]) => tabs.append(h('button', { class: 'fchip' + (tab === k ? ' on' : ''), onclick: () => { tab = k; draw(); } }, t)));
      out.innerHTML = ''; const q = text.trim().toLowerCase(); let n = 0;
      Z.lessonList.filter((l) => !scope || l.module === scope.slice(2)).forEach((l) => {
        const b = Z.body(l.id); if (!b) return; let items = [];
        if (tab === 'exam') items = (b.exam || []).map((t) => h('li', { html: Z.inline(t) })).filter((_, i) => !q || (b.exam[i] + ' ' + l.title).toLowerCase().includes(q));
        else if (tab === 'cmd') items = (b.cli || []).filter((c) => !q || (c.cmd + ' ' + c.explain).toLowerCase().includes(q)).map((c) => h('li', { class: 'cmd-li' }, h('code', null, c.cmd.split('\n')[0] + (c.cmd.includes('\n') ? ' (+' + (c.cmd.split('\n').length - 1) + ' lines)' : '')), h('span', { html: Z.inline(c.explain) })));
        else items = (b.glossary || []).filter((g) => !q || (g.term + ' ' + g.def).toLowerCase().includes(q)).map((g) => h('li', null, h('b', null, g.term + ': '), h('span', { html: Z.inline(g.def) })));
        if (!items.length) return; n += items.length;
        out.append(h('section', { class: 'glass pad rev', style: { '--hue': Z.modById[l.module].hue } }, h('div', { class: 'sec-h' }, h('h3', null, l.n + '. ' + l.title), h('a', { class: 'small', href: '#/lesson/' + l.id }, 'Open lesson')), h('ul', { class: 'bul exam' }, items)));
      });
      if (!n) out.append(h('div', { class: 'empty' }, h('h3', null, 'No matches'), h('p', { class: 'muted' }, 'Try a shorter search or another module.')));
    };
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Revision notes'), h('p', { class: 'muted' }, 'Everything you need the night before the exam: the exam points from every lesson, all code examples, and every glossary term.'))),
      h('div', { class: 'ctl' }, h('label', null, 'Module ', scopeSelect(scope, (v) => { scope = v; draw(); }, 'All modules', true)), h('input', { class: 'inp', type: 'search', placeholder: 'Filter this page...', 'aria-label': 'Filter revision notes', oninput: (e) => { text = e.target.value; draw(); } })), tabs, out);
    draw();
  };
})();
