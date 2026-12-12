/* Explanation renderer: the eight "hops" from reading the question to testing understanding. */
(function () {
  const CCNA = window.CCNA; const { h, esc, md, store } = CCNA;

  CCNA.renderRead = function (r) {
    if (!r) return null;
    const dl = h('dl', { class: 'label-row' });
    const row = (k, v) => { if (!v || (Array.isArray(v) && !v.length)) return; dl.append(h('dt', null, k), h('dd', { html: Array.isArray(v) ? v.map((x) => md(x)).join('') : md(v) })); };
    row('What it is really asking', r.goal);
    row('Concept being tested', r.tests);
    row('You are expected to', r.expect);
    const box = h('div', null, dl);
    if (r.clues && r.clues.length) box.append(h('h3', null, 'Clues that matter'), ...r.clues.map((c) => h('div', { class: 'clue', html: md(c) })));
    if (r.noise && r.noise.length) box.append(h('h3', { style: 'margin-top:12px' }, 'Noise and possible traps'), ...r.noise.map((c) => h('div', { class: 'noise', html: md(c) })));
    if (r.keywords && r.keywords.length) box.append(h('h3', { style: 'margin-top:12px' }, 'Keywords to notice'), h('div', { class: 'kw' }, r.keywords.map((k) => h('span', { class: 'chip aqua' }, k))));
    if (r.plain) box.prepend(h('p', { html: '<b>In plain words:</b> ' + CCNA.inline(r.plain) }));
    return box;
  };

  CCNA.renderConceptFoundation = function (q, x, opts) {
    opts = opts || {};
    const box = h('div');
    if (x && x.assumptions) box.append(h('div', { class: 'flag-note', html: '<b>Assumption:</b> ' + md(x.assumptions) }));
    if (x && x.concept) box.append(h('div', { html: md(x.concept) }));
    (x && x.viz || []).forEach((spec) => { const v = CCNA.viz.render(spec); if (v) box.append(v); });
    const ids = (x && x.conceptIds) || CCNA.conceptsForSub(q.s);
    ids.forEach((cid, i) => {
      const c = CCNA.concepts[cid]; if (!c) return;
      const body = CCNA.renderConceptModule(c, { withViz: !(x && x.viz && x.viz.length) || i > 0, compact: opts.compact });
      box.append(h('details', { class: 'helper', open: !x || (!x.concept && i === 0) ? true : null },
        h('summary', null, `Fundamentals: ${c.title}`), h('div', { class: 'helper-body' }, body)));
    });
    return box.childNodes.length ? box : null;
  };

  CCNA.renderConceptModule = function (c, opts) {
    opts = opts || {};
    const el = h('div', { class: 'concept-body' });
    if (c.summary) el.append(h('p', { html: '<b>' + CCNA.inline(c.summary) + '</b>' }));
    el.append(h('div', { html: md(c.body) }));
    if (opts.withViz !== false) (c.viz || []).forEach((spec) => { const v = CCNA.viz.render(spec); if (v) el.append(v); });
    if (c.cli) el.append(h('h4', null, 'On a Cisco device'), h('div', { html: md(c.cli) }));
    if (c.keyPoints && !opts.compact) el.append(h('h4', null, 'Key points'), h('ul', { html: c.keyPoints.map((k) => `<li>${CCNA.inline(k)}</li>`).join('') }));
    return el;
  };

  function hop(n, title, body, opts) {
    opts = opts || {};
    const node = h('div', { class: 'hop-node', 'aria-hidden': 'true' }, String(n));
    const btn = h('button', { class: 'hop-head', type: 'button', 'aria-expanded': opts.open === false ? 'false' : 'true' },
      h('h2', null, title), opts.sub ? h('span', { class: 'sub' }, opts.sub) : null, h('span', { class: 'chev', html: CCNA.icon('chev') }));
    const sec = h('section', { class: 'hop revealed' + (opts.key ? ' key' : ''), 'data-open': opts.open === false ? 'false' : 'true' }, node,
      h('div', { class: 'hop-card' }, btn, h('div', { class: 'hop-body' }, body)));
    btn.onclick = () => { const o = sec.dataset.open !== 'true'; sec.dataset.open = String(o); btn.setAttribute('aria-expanded', String(o)); };
    return sec;
  }

  function checksBlock(q, x) {
    const own = (x && x.checks) || [];
    const bank = [];
    ((x && x.conceptIds) || CCNA.conceptsForSub(q.s)).forEach((cid) => { const c = CCNA.concepts[cid]; if (c && c.checks) bank.push(...c.checks); });
    // deterministic pick from the topic bank so different questions show different checks
    let seed = 0; for (const ch of q.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const extra = []; const want = Math.max(0, 3 - own.length);
    for (let i = 0; i < bank.length && extra.length < want; i++) { const c = bank[(seed + i * 7) % bank.length]; if (!extra.includes(c) && !own.some((o) => o.q === c.q)) extra.push(c); }
    const all = own.concat(extra);
    if (!all.length) return null;
    const saved = (store.state.checks[q.id]) || {};
    return h('div', null, all.map((c, i) => {
      const fb = h('div', { class: 'cfeedback', 'aria-live': 'polite' });
      const opts = h('div', { class: 'copts' });
      c.o.forEach((o, oi) => {
        const b = h('button', { class: 'copt', type: 'button' }, o);
        b.onclick = () => {
          CCNA.$$('.copt', opts).forEach((x2, k) => { x2.disabled = true; if (k === c.a) x2.classList.add('correct'); });
          const ok = oi === c.a; if (!ok) b.classList.add('wrong');
          fb.innerHTML = `<b>${ok ? 'Right.' : 'Not this one.'}</b> ` + md(c.e).replace(/^<p>|<\/p>$/g, '');
          store.recordCheck(q.id, i, ok);
        };
        opts.append(b);
      });
      const card = h('div', { class: 'check' }, h('div', { class: 'cq', html: CCNA.inline(c.q) }), opts, fb);
      if (saved[i] != null) card.append(h('div', { class: 'muted', style: 'font-size:.8rem;margin-top:6px' }, `Previously answered ${saved[i] ? 'correctly' : 'incorrectly'}`));
      return card;
    }));
  }

  CCNA.renderExplanation = function (q, x, opts) {
    opts = opts || {};
    const wrap = h('div', { class: 'hops', 'aria-label': 'Explanation' });
    let n = 0;
    if (!x) {
      wrap.append(hop(++n, 'Understand the concept before answering', CCNA.renderConceptFoundation(q, null) || h('p', null, 'No concept notes for this subtopic yet.'), { sub: CCNA.subById[q.s].name.replace(/ \(.*\)$/, '') }));
      const cb = checksBlock(q, null); if (cb) wrap.append(hop(++n, 'Test your understanding', cb));
      wrap.append(h('div', { class: 'flag-note' }, 'The instructor walk-through for this question (reading the question, step-by-step solution and why each option is right or wrong) has not been written yet. Its progress is tracked in data/explanations/tracker.json.'));
      return wrap;
    }
    const ans = x.answer || '';
    wrap.append(hop(++n, 'Let\'s understand what the question is asking', CCNA.renderRead(x.read)));
    const cf = CCNA.renderConceptFoundation(q, x); if (cf) wrap.append(hop(++n, 'Understand the concept before answering', cf));
    wrap.append(hop(++n, 'Let\'s solve this step by step', h('ol', { class: 'steps', html: (x.steps || []).map((s) => `<li>${md(s).replace(/^<p>|<\/p>$/g, '')}</li>`).join('') })));
    // why correct
    const wc = h('div', { class: 'why-correct' });
    if (q.options.length && !x.dd) {
      ans.split('').forEach((l) => { const o = q.options.find((oo) => oo.l === l); if (o) wc.append(h('p', { style: 'font-weight:700;margin-bottom:.4em;white-space:pre-line' }, `${l}. ${o.t}`)); });
    } else if (x.dd) {
      const t = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Item'), h('th', null, 'Belongs to'))),
        h('tbody', null, x.dd.items.map((it, i) => h('tr', null, h('td', null, it), h('td', null, x.dd.answer[i] === -1 ? 'Not used' : x.dd.targets[x.dd.answer[i]].name)))));
      wc.append(h('div', { class: 'table-wrap' }, t));
    }
    wc.append(h('div', { html: md(x.why) }));
    wrap.append(hop(++n, 'Why is this the correct answer?', wc, { key: true }));
    // other options
    if (x.options && Object.keys(x.options).length) {
      const oa = h('div', { class: 'opt-analysis' });
      const letters = q.options.length ? q.options.map((o) => o.l) : Object.keys(x.options);
      letters.forEach((l) => {
        if (!q.options.length || x.dd) { oa.append(h('div', { class: 'oa', style: 'grid-template-columns:1fr' }, h('div', null, h('div', { class: 'otitle' }, l), h('div', { html: md(x.options[l]) })))); return; }
        const o = q.options.find((oo) => oo.l === l); const right = ans.includes(l);
        if (right && q.options.length) return;
        const code = o && CCNA.looksLikeCli(o.t);
        oa.append(h('div', { class: 'oa' + (right ? ' right' : '') }, h('span', { class: 'letter' }, l),
          h('div', null, o ? h('div', { class: 'otitle' + (code ? ' codeish' : '') }, o.t) : null, h('div', { html: md(x.options[l]) }))));
      });
      wrap.append(hop(++n, q.options.length && !x.dd ? 'Why are the other options incorrect?' : 'Common mistakes on this task', oa));
    }
    if (x.real) wrap.append(hop(++n, 'How does this work in a real network?', h('div', { html: md(x.real) })));
    if (x.remember && x.remember.length) wrap.append(hop(++n, 'Remember these key points', h('ul', { class: 'remember', html: x.remember.map((r) => /^TRAP:/i.test(r) ? `<li class="trap">${CCNA.inline(r.replace(/^TRAP:\s*/i, ''))}</li>` : `<li>${CCNA.inline(r)}</li>`).join('') })));
    const cb = checksBlock(q, x); if (cb) wrap.append(hop(++n, 'Test your understanding', cb));
    // light the trace as hops scroll into view
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.25 });
      setTimeout(() => CCNA.$$('.hop', wrap).forEach((el) => io.observe(el)), 0);
    }
    return wrap;
  };
})();
