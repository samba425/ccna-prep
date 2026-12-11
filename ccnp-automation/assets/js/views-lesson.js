/* Lesson page: 14 sections, sticky table of contents, animation tabs, CLI blocks, quiz, flashcards, notes. */
(function () {
  const Z = window.Z2H, h = Z.h, S = () => Z.store.state;

  /* ---- shared flip card (used by lessons and the flashcard trainer) ---- */
  Z.flipCard = function (card, onRate) {
    let flipped = false; const rated = { v: false };
    const face = (cls, label, txt) => h('div', { class: 'fc-face ' + cls }, h('span', { class: 'fc-tag' }, label), h('div', { class: 'fc-txt', html: Z.inline(txt) }));
    const inner = h('div', { class: 'fc-in' }, face('front', card.kind === 'term' ? 'Term' : 'Question', card.q), face('back', 'Answer', card.a));
    const root = h('div', { class: 'fc', tabindex: 0, role: 'button', 'aria-label': 'Flashcard. Press Enter or Space to flip.' }, inner);
    const flip = () => { flipped = !flipped; root.classList.toggle('flipped', flipped); };
    root.addEventListener('click', flip); root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    const wrap = h('div', { class: 'fc-wrap' }, root);
    if (onRate) wrap.append(h('div', { class: 'fc-rate' },
      h('button', { class: 'btn', onclick: () => { if (!rated.v) { rated.v = true; onRate(false); } } }, h('span', { html: Z.icon('refresh') }), 'Show again soon'),
      h('button', { class: 'btn primary', onclick: () => { if (!rated.v) { rated.v = true; onRate(true); } } }, h('span', { html: Z.icon('check') }), 'I knew it')));
    return wrap;
  };

  /* ---- animations for a lesson ---- */
  Z.animsFor = function (l, b) {
    const out = [];
    if (b && b.scene && typeof b.scene === 'object') out.push({ key: 'lesson', title: b.scene.title || 'Animated diagram', scene: b.scene });
    const ids = [l.anim].concat(l.anims || []).filter(Boolean);
    ids.forEach((id) => {
      if (Z.customAnims[id]) out.push({ key: id, title: Z.customAnims[id].title, custom: Z.customAnims[id] });
      else if (Z.scenes[id]) out.push({ key: id, title: Z.scenes[id].title || id, scene: Z.scenes[id] });
    });
    return out;
  };
  Z.mountAnim = function (host, a) { if (a.custom) a.custom.mount(host); else Z.Anim.mount(host, a.scene); };
  Z.animTabs = function (list) {
    const holder = h('div', { class: 'anim-holder' }), mounted = {};
    const show = (i) => { Z.$$('.tabs button', root).forEach((b, k) => b.classList.toggle('on', k === i)); holder.innerHTML = ''; const host = h('div'); holder.append(host); Z.mountAnim(host, list[i]); };
    const root = h('div', { class: 'anim-tabs' }, list.length > 1 ? h('div', { class: 'tabs' }, list.map((a, i) => h('button', { class: i ? '' : 'on', onclick: () => show(i) }, a.title))) : null, holder);
    show(0); return root;
  };

  /* ---- helpers ---- */
  const tbl = (t, terms, used) => h('div', { class: 'tbl-wrap' }, t.title ? h('div', { class: 'tbl-t' }, t.title) : null,
    h('div', { class: 'tbl-s' }, h('table', null, h('thead', null, h('tr', null, t.head.map((c) => h('th', null, c)))), h('tbody', null, t.rows.map((r) => h('tr', null, r.map((c, i) => h('td', { html: Z.inline(c) }))))))));
  const para = (t, terms, used) => h('p', { html: Z.inline(t, terms, used) });
  const copy = (txt, btn) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => {}).finally(() => { const o = btn.innerHTML; btn.innerHTML = Z.icon('check'); setTimeout(() => (btn.innerHTML = o), 1100); }); };

  Z.views.lesson = function (host, p) {
    const id = p.parts[1]; const l = Z.lessonById[id];
    if (!l) { host.append(h('div', { class: 'empty' }, h('h2', null, 'Lesson not found'), h('a', { class: 'btn', href: '#/learn' }, 'Back to the roadmap'))); return; }
    const b = Z.body(id); const mod = Z.modById[l.module]; host.style.setProperty('--hue', mod.hue);
    const st = S(); st.last = id; st.read[id] = st.read[id] || Date.now(); Z.store.save();
    if (!b) { host.append(h('div', { class: 'empty' }, h('h2', null, l.title), h('p', { class: 'muted' }, 'This lesson file did not load. Check that content/ is intact.'))); return; }
    const used = new Set(), terms = b.glossary || [];
    const secs = [];
    const sec = (key, icon, title, ...kids) => { const el = h('section', { class: 'lsec', id: 's-' + key }, h('h2', null, h('span', { class: 'si', html: Z.icon(icon) }), title), ...kids); secs.push({ key, title, icon, el }); return el; };

    /* header */
    const bm = h('button', { class: 'btn ghost', onclick: () => { st.bookmarks[id] ? delete st.bookmarks[id] : (st.bookmarks[id] = Date.now()); Z.store.save(); paint(); Z.refreshChrome(); Z.toast(st.bookmarks[id] ? 'Bookmarked' : 'Bookmark removed'); } });
    const dn = h('button', { class: 'btn primary', onclick: (e) => { if (Z.isDone(id)) Z.markDone(id, false); else { Z.markDone(id); const r = e.currentTarget.getBoundingClientRect(); Z.confetti(r.left + r.width / 2, r.top); Z.toast('Lesson complete. +30 XP', 'good'); } paint(); } });
    const paint = () => { bm.innerHTML = Z.icon('bookmark') + (st.bookmarks[id] ? 'Bookmarked' : 'Bookmark'); bm.classList.toggle('on', !!st.bookmarks[id]); dn.innerHTML = Z.icon('check') + (Z.isDone(id) ? 'Completed (click to undo)' : 'Mark as complete'); dn.classList.toggle('done', Z.isDone(id)); };
    const bps = (l.bp || []).map((x) => h('span', { class: 'chip plain', title: 'AUTOCOR 350-901 exam topic' }, 'Topic ' + x));
    host.append(h('div', { class: 'l-head' },
      h('a', { class: 'crumb', href: '#/learn' }, h('span', { html: Z.icon('arrowLeft') }), 'Roadmap'), h('span', { class: 'crumb-sep' }, '/'), h('span', { class: 'crumb' }, 'Module ' + mod.n + ': ' + mod.title),
      h('div', { class: 'l-title' }, h('span', { class: 'l-ico', html: Z.icon(mod.icon) }), h('div', null, h('h1', null, l.n + '. ' + l.title), h('p', { class: 'l-sum' }, l.summary))),
      h('div', { class: 'l-meta' }, h('span', { class: 'chip' }, h('span', { html: Z.icon('clock') }), l.minutes + ' min'), b.conceptual ? h('span', { class: 'chip plain' }, 'Concept lesson') : h('span', { class: 'chip plain' }, 'Includes code'), bps, h('span', { class: 'grow' }), bm, dn)));
    paint();
    host.append(h('div', { class: 'l-hook' }, h('span', { html: Z.icon('sparkles') }), h('p', { html: Z.inline(b.hook) })));

    /* sections */
    const what = sec('what', 'bulb', 'What is it?', (b.what || []).map((t) => para(t, terms, used)));
    const why = sec('why', 'target', 'Why does it matter?', (b.why || []).map((t) => para(t, terms, used)));
    const how = sec('how', 'cpu', 'How does it work?', (b.how || []).map((t) => para(t, terms, used)), (b.tables || []).map((t) => tbl(t)));
    const ana = b.analogy && sec('analogy', 'sparkles', 'Real-world analogy', h('div', { class: 'analogy' }, h('b', null, b.analogy.title), h('p', { html: Z.inline(b.analogy.text) })));
    const steps = sec('steps', 'list', 'Step by step', h('ol', { class: 'steps' }, (b.steps || []).map((s, i) => h('li', null, h('span', { class: 'sn' }, String(i + 1)), h('div', null, h('b', null, s.t), h('p', { html: Z.inline(s.d) }))))));
    const anims = Z.animsFor(l, b);
    let animSec = null;
    if (anims.length) {
      animSec = sec('anim', 'play', 'Watch it happen (animated diagram)', h('p', { class: 'muted small' }, 'Press play, or use the step buttons. Click any device to inspect it.'), h('div', { class: 'anim-slot' }));
      const slot = Z.$('.anim-slot', animSec); let on = false;
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && !on) { on = true; slot.append(Z.animTabs(anims)); io.disconnect(); } }, { rootMargin: '300px' }); io.observe(slot);
    }
    const cliSec = (b.cli || []).length ? sec('cli', 'terminal', 'Commands and code', h('p', { class: 'muted small' }, 'Real syntax you can copy into a lab. Try the ', h('a', { href: '#/labs' }, 'shell labs'), ' and the ', h('a', { href: '#/api' }, 'API console'), ' to practise. Output shown is typical.'),
      (b.cli || []).map((c) => { const btn = h('button', { class: 'icon-btn sm', title: 'Copy', 'aria-label': 'Copy code', html: Z.icon('copy') }); btn.onclick = () => copy(c.cmd, btn);
        return h('div', { class: 'cli-card' }, h('div', { class: 'cli-top' }, h('span', { class: 'chip plain' }, c.mode), btn), h('pre', { class: 'cli-cmd' }, h('code', null, c.cmd)), h('p', { html: Z.inline(c.explain) }), c.output ? h('pre', { class: 'cli-out' }, c.output) : null); })) : null;
    /* use cases and mistakes are { t: title, d: description } items; plain strings are accepted too */
    const titled = (x) => (x && typeof x === 'object') ? h('li', null, h('b', { class: 'bul-t', html: Z.inline(x.t || '') }), x.d ? h('p', { class: 'bul-d', html: Z.inline(x.d) }) : null) : h('li', { html: Z.inline(String(x)) });
    const use = sec('use', 'globe', 'Real-world use cases', h('ul', { class: 'bul' }, (b.useCases || []).map(titled)));
    const mis = sec('mistakes', 'alert', 'Common mistakes', h('ul', { class: 'bul bad' }, (b.mistakes || []).map(titled)));
    const tr = sec('trouble', 'flask', 'Troubleshooting', (b.troubleshooting || []).map((t) => h('div', { class: 'tshoot' }, h('div', { class: 'ts-s' }, h('span', { html: Z.icon('alert') }), h('b', { html: Z.inline(t.symptom) })), h('div', { class: 'ts-c' }, h('span', null, 'Check'), h('p', { html: Z.inline(t.check) })), h('div', { class: 'ts-f' }, h('span', null, 'Fix'), h('p', { html: Z.inline(t.fix) })))));
    const ex = sec('exam', 'flag', 'Exam points', h('ul', { class: 'bul exam' }, (b.exam || []).map((t) => h('li', { html: Z.inline(t) }))));

    const qs = (b.quiz || []).map((q, i) => Z.shuffleQ(Object.assign({}, q, { key: id + '#' + i })));
    const quiz = sec('quiz', 'help', 'Practice questions (' + qs.length + ')', h('p', { class: 'muted small' }, 'Pick an answer to see the explanation straight away. Your results feed the weak-topic report.'),
      Z.quizBlock(qs, { onDone: (ok, n) => { if (ok / n >= 0.8 && !Z.isDone(id)) Z.toast('Great score. Mark the lesson complete when you are ready.', 'good'); }, extra: h('a', { class: 'btn', href: '#/practice?lesson=' + id }, 'More practice') }));

    const cards = (b.flash || []).map((f, i) => ({ key: id + '~f' + i, kind: 'card', q: f.q, a: f.a, lesson: id }));
    let ci = 0; const deck = h('div', { class: 'deck' }); const cnt = h('span', { class: 'chip plain' });
    const drawCard = () => { deck.innerHTML = ''; cnt.textContent = 'Card ' + (ci + 1) + ' of ' + cards.length; deck.append(Z.flipCard(cards[ci], (good) => { Z.rateCard(cards[ci].key, good); ci = (ci + 1) % cards.length; drawCard(); })); };
    const fl = sec('flash', 'layers', 'Flashcards', h('p', { class: 'muted small' }, 'Click the card to flip it. Rate yourself honestly: cards you miss come back sooner in the ', h('a', { href: '#/flashcards' }, 'flashcard trainer'), '.'), cnt, deck); drawCard();
    const gl = sec('glossary', 'book', 'Glossary', h('dl', { class: 'gloss' }, terms.map((g) => [h('dt', null, g.term), h('dd', { html: Z.inline(g.def) })])));

    const ta = h('textarea', { class: 'notes', placeholder: 'Write your own notes here. They are saved on this device as you type.', 'aria-label': 'My notes' }, st.notes[id] || ''); let nt = 0;
    ta.addEventListener('input', () => { clearTimeout(nt); nt = setTimeout(() => { if (ta.value.trim()) st.notes[id] = ta.value; else delete st.notes[id]; Z.store.save(); }, 400); });
    const nots = sec('notes', 'edit', 'My notes', ta);

    const body = h('article', { class: 'l-body' }, [what, why, how, ana, steps, animSec, cliSec, use, mis, tr, ex, quiz, fl, gl, nots].filter(Boolean));
    const toc = h('nav', { class: 'toc', 'aria-label': 'On this page' }, h('b', null, 'On this page'), secs.map((s) => h('a', { href: 'javascript:void 0', 'data-k': s.key, onclick: (e) => { e.preventDefault(); s.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, h('span', { html: Z.icon(s.icon) }), s.title.replace(/ \(.*\)$/, ''))));
    const related = [];
    if (l.lab && Z.labById[l.lab]) related.push(h('a', { class: 'rel', href: '#/lab/' + l.lab }, h('span', { html: Z.icon('flask') }), h('div', null, h('b', null, 'Hands-on lab'), h('small', null, Z.labById[l.lab].title))));
    if (l.tool === 'api') related.push(h('a', { class: 'rel', href: '#/api' }, h('span', { html: Z.icon('terminal') }), h('div', null, h('b', null, 'API console'), h('small', null, 'Send RESTCONF and REST calls'))));
    if (l.tool === 'clinic') related.push(h('a', { class: 'rel', href: '#/clinic' }, h('span', { html: Z.icon('alert') }), h('div', null, h('b', null, 'Troubleshooting clinic'), h('small', null, 'Diagnose real-looking failures'))));
    related.push(h('a', { class: 'rel', href: '#/revision?t=cmd' }, h('span', { html: Z.icon('notes') }), h('div', null, h('b', null, 'Revision notes'), h('small', null, 'Exam points and code in one place'))));
    host.append(h('div', { class: 'l-grid' }, h('aside', { class: 'l-side' }, toc, h('div', { class: 'rel-box' }, related)), body));

    const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { Z.$$('.toc a', toc).forEach((a) => a.classList.toggle('on', a.dataset.k === e.target.id.slice(2))); } }), { rootMargin: '-20% 0px -70% 0px' });
    secs.forEach((s) => io2.observe(s.el));
    if (p.params.get('s')) { const t = Z.$('#s-' + p.params.get('s'), host); if (t) setTimeout(() => t.scrollIntoView({ behavior: 'smooth' }), 120); }

    const i = l.idx, prev = Z.lessonList[i - 1], next = Z.lessonList[i + 1];
    host.append(h('div', { class: 'l-nav' },
      prev ? h('a', { class: 'ln', href: '#/lesson/' + prev.id }, h('span', { html: Z.icon('arrowLeft') }), h('div', null, h('small', null, 'Previous'), h('b', null, prev.title))) : h('span'),
      next ? h('a', { class: 'ln next', href: '#/lesson/' + next.id }, h('div', null, h('small', null, 'Next lesson'), h('b', null, next.title)), h('span', { html: Z.icon('arrowRight') })) : h('a', { class: 'ln next', href: '#/mock' }, h('div', null, h('small', null, 'You reached the end'), h('b', null, 'Try a mock exam')), h('span', { html: Z.icon('arrowRight') }))));
  };
})();
