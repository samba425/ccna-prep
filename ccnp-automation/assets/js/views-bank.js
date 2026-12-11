/* Video question bank: every question from the AUTOCOR practice video, with a one-line explanation after each answer.
   Text questions and exhibit questions are answered by clicking. Drag and drop items are revealed, then self-rated. */
(function () {
  const Z = window.Z2H, h = Z.h, S = () => Z.store.state;
  const KINDS = { mc: 'Text question', img: 'Exhibit question', dnd: 'Drag and drop' };
  const F = { kind: '', domain: '', lesson: '', status: '', text: '' };
  let cache = null;
  const all = () => cache || (cache = (Z.videoQ || []).map((q) => { const l = Z.lessonById[q.lesson]; return Object.assign({ domain: l ? Z.domainOf(l) : 0, key: 'v:' + q.n }, q); }));
  const rec = () => (S().bank = S().bank || {});
  const letter = (i) => String.fromCharCode(65 + i);
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const domName = (d) => { const b = (Z.blueprint || []).find((x) => x.d === d); return b ? d + '. ' + b.name : 'Other'; };

  function save(e, ok, picked) {
    rec()[e.n] = { ok: !!ok, picked: picked || [], ts: Date.now() };
    Z.recordAnswer(e.key, ok);
  }
  function zoom(src, alt) {
    const ov = h('div', { class: 'bk-zoom', role: 'dialog', 'aria-label': 'Enlarged picture', tabindex: '0', onclick: () => ov.remove() }, h('img', { src, alt }), h('span', { class: 'bk-zoom-x' }, 'Click or press Escape to close'));
    const esc = (ev) => { if (ev.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', esc); } };
    document.addEventListener('keydown', esc); document.body.append(ov); ov.focus();
  }
  const pic = (s, alt) => { const src = 'assets/qimg/' + s + '.webp'; return h('img', { class: 'bk-img', src, alt, loading: 'lazy', title: 'Click to enlarge', onclick: () => zoom(src, alt) }); };
  const pics = (list, alt) => (list.length ? h('div', { class: 'bk-pics' }, list.map((s, i) => pic(s, alt + (list.length > 1 ? ' (part ' + (i + 1) + ')' : '')))) : null);

  function explain(e, good, correctText) {
    const l = Z.lessonById[e.lesson];
    return h('div', { class: 'bk-fb' },
      h('div', { class: 'why ' + (good ? 'good' : 'bad') }, h('b', null, (good ? 'Correct. ' : 'Not quite. ') + (correctText ? correctText + ' ' : '')), h('span', { html: Z.inline(e.why) })),
      e.note ? h('div', { class: 'why warn' }, h('b', null, 'About the video: '), h('span', { html: Z.inline(e.note) })) : null,
      l ? h('a', { class: 'small', href: '#/lesson/' + l.id }, 'Study the lesson: ' + l.title) : null);
  }

  /* text and exhibit multiple choice share one answer engine */
  function choices(e, fb, done) {
    const multi = e.answer.length > 1, count = e.kind === 'mc' ? e.options.length : e.nopt;
    const correct = e.kind === 'mc' ? e.answer : e.answer.map((a) => a.charCodeAt(0) - 65); let picks = [], locked = false;
    const wrap = h('div', { class: e.kind === 'mc' ? 'qz-opts' : 'bk-letters' }); const btns = [];
    const finish = () => {
      locked = true; const good = sameSet(picks, correct); btns.forEach((b, k) => { b.disabled = true; if (correct.includes(k)) b.classList.add('ok'); else if (picks.includes(k)) b.classList.add('bad'); b.classList.remove('picked'); });
      save(e, good, picks); check && check.remove();
      fb.innerHTML = ''; fb.append(explain(e, good, 'Answer: ' + correct.map(letter).join(' and ') + '.')); done(good);
    };
    for (let k = 0; k < count; k++) {
      const label = e.kind === 'mc' ? [h('span', { class: 'opt-k' }, letter(k)), h('span', { html: Z.inline(e.options[k]) })] : [h('span', { class: 'opt-k' }, letter(k))];
      const b = h('button', { class: 'opt' + (e.kind === 'mc' ? '' : ' bk-l'), 'aria-label': 'Option ' + letter(k), onclick: () => {
        if (locked) return;
        if (!multi) { picks = [k]; finish(); return; }
        picks = picks.includes(k) ? picks.filter((x) => x !== k) : picks.concat(k); b.classList.toggle('picked', picks.includes(k)); check.disabled = picks.length === 0;
      } }, label);
      btns.push(b); wrap.append(b);
    }
    const check = multi ? h('button', { class: 'btn primary', disabled: true, onclick: () => { if (picks.length) finish(); } }, 'Check answer') : null;
    return h('div', null, multi ? h('p', { class: 'muted small' }, 'Choose ' + e.answer.length + ' answers, then press Check answer.') : null, wrap, check);
  }

  function dnd(e, fb, done) {
    const box = h('div'); const reveal = h('button', { class: 'btn primary', onclick: () => {
      reveal.remove(); box.append(h('div', { class: 'bk-sol' }, h('b', null, 'Answer'), h('ul', { class: 'bul' }, e.sol.map((s) => h('li', { html: Z.inline(s) }))),
        e.rev.length ? h('details', { class: 'bk-vid' }, h('summary', null, 'Show the answer picture from the video'), pics(e.rev, 'Video answer for question ' + e.label)) : null));
      const rate = (good) => { save(e, good, []); rt.remove(); fb.innerHTML = ''; fb.append(explain(e, good, '')); done(good); };
      const rt = h('div', { class: 'row wrap bk-rate' }, h('span', { class: 'muted' }, 'How did you do?'), h('button', { class: 'btn sm', onclick: () => rate(true) }, h('span', { html: Z.icon('check') }), 'I had it right'), h('button', { class: 'btn sm', onclick: () => rate(false) }, h('span', { html: Z.icon('x') }), 'I need more practice'));
      box.append(rt);
    } }, h('span', { html: Z.icon('eye') }), 'Reveal answer');
    box.append(h('p', { class: 'muted small' }, 'Work out the placement first, then reveal the answer and rate yourself honestly.'), reveal); return box;
  }

  Z.views.bank = function (host, p) {
    const data = all(); let list = [], cur = 0;
    if (p.params.get('lesson')) { F.lesson = p.params.get('lesson'); }
    const stats = h('div', { class: 'bk-stats' }), card = h('div', { class: 'glass pad bk-card' }), bar = h('div', { class: 'ctl bk-filters' });
    const status = (e) => { const r = rec()[e.n]; return r ? (r.ok ? 'ok' : 'bad') : 'new'; };
    const apply = (keep) => {
      const t = F.text.trim().toLowerCase(), was = list[cur] && list[cur].n;
      list = data.filter((e) => (!F.kind || e.kind === F.kind) && (!F.domain || String(e.domain) === F.domain) && (!F.lesson || e.lesson === F.lesson) && (!F.status || status(e) === F.status) &&
        (!t || (e.label + ' ' + (e.q || '') + ' ' + (e.options || []).join(' ') + ' ' + e.why + ' ' + (e.sol || []).join(' ')).toLowerCase().includes(t)));
      const at = keep && was != null ? list.findIndex((e) => e.n === was) : -1; cur = at >= 0 ? at : 0; drawStats(); draw();
    };
    function drawStats() {
      const r = rec(), done = data.filter((e) => r[e.n]).length, ok = data.filter((e) => r[e.n] && r[e.n].ok).length;
      stats.innerHTML = ''; stats.append(
        h('div', { class: 'bx' }, h('b', null, String(data.length)), h('small', null, 'Questions')), h('div', { class: 'bx' }, h('b', null, String(done)), h('small', null, 'Answered')),
        h('div', { class: 'bx' }, h('b', null, done ? Math.round(100 * ok / done) + '%' : 'None'), h('small', null, 'Correct so far')), h('div', { class: 'bx' }, h('b', null, String(data.length - done)), h('small', null, 'Still unseen')));
    }
    function sel(label, key, opts) { return h('label', null, label + ' ', h('select', { 'aria-label': label, onchange: (ev) => { F[key] = ev.target.value; apply(false); } }, opts.map(([v, t]) => h('option', { value: v, selected: F[key] === v }, t)))); }
    const lessonsUsed = Z.lessonList.filter((l) => data.some((e) => e.lesson === l.id));
    bar.append(sel('Type', 'kind', [['', 'All types'], ['mc', KINDS.mc], ['img', KINDS.img], ['dnd', KINDS.dnd]]),
      sel('Domain', 'domain', [['', 'All domains']].concat((Z.blueprint || []).map((b) => [String(b.d), b.d + '. ' + b.name]))),
      sel('Lesson', 'lesson', [['', 'All lessons']].concat(lessonsUsed.map((l) => [l.id, l.n + '. ' + l.title]))),
      sel('Status', 'status', [['', 'All'], ['new', 'Unanswered'], ['bad', 'Answered wrong'], ['ok', 'Answered right']]),
      h('input', { class: 'inp', type: 'search', placeholder: 'Search the bank...', 'aria-label': 'Search the question bank', value: F.text, oninput: (ev) => { F.text = ev.target.value; apply(false); } }),
      h('label', null, 'Go to # ', h('input', { class: 'inp sm', type: 'number', min: '1', 'aria-label': 'Jump to question number', onchange: (ev) => { const v = ev.target.value, k = list.findIndex((e) => e.label === v || String(e.n) === v); if (k >= 0) { cur = k; draw(); } else Z.toast('Question ' + v + ' is not in the current filter', 'warn'); } })));
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Question bank'), h('p', { class: 'muted' }, data.length + ' questions from the AUTOCOR 350-901 practice video (it numbers them 1 to 405 but skips 62, 111, 280 and 345), with a one-line explanation after every answer. The explanations are written for this site. Where the video\'s own answer looks wrong, the card says so.'))), stats, bar, card);

    function draw() {
      card.innerHTML = '';
      if (!list.length) { card.append(h('div', { class: 'empty' }, h('h3', null, 'No questions match'), h('p', { class: 'muted' }, 'Clear a filter or the search box.'), h('button', { class: 'btn', onclick: () => { Object.assign(F, { kind: '', domain: '', lesson: '', status: '', text: '' }); host.innerHTML = ''; Z.views.bank(host, { params: new URLSearchParams() }); } }, 'Clear all filters'))); return; }
      const e = list[cur], r = rec()[e.n], l = Z.lessonById[e.lesson]; let answered = false;
      const fb = h('div', { class: 'qz-fb', 'aria-live': 'polite' });
      const next = h('div', { class: 'row between bk-nav' },
        h('div', { class: 'row' }, h('button', { class: 'btn', disabled: cur === 0, onclick: () => go(-1) }, h('span', { html: Z.icon('arrowLeft') }), 'Previous'),
          h('button', { class: 'btn primary', disabled: cur >= list.length - 1, onclick: () => go(1) }, 'Next', h('span', { html: Z.icon('arrowRight') }))),
        h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => { const k = list.findIndex((x, i) => i > cur && !rec()[x.n]); const j = k >= 0 ? k : list.findIndex((x) => !rec()[x.n]); if (j >= 0) { cur = j; draw(); } else Z.toast('Every question in this filter has been answered', 'good'); } }, 'Next unanswered'),
          h('button', { class: 'btn sm', onclick: () => { cur = Math.floor(Math.random() * list.length); draw(); } }, 'Random')));
      card.append(h('div', { class: 'bk-head' }, h('span', { class: 'chip' }, 'Question ' + e.label), h('span', { class: 'chip plain' }, KINDS[e.kind]), l ? h('a', { class: 'chip plain', href: '#/lesson/' + l.id }, l.title) : null,
        r ? h('span', { class: 'chip ' + (r.ok ? 'good' : 'bad') }, r.ok ? 'Last time: right' : 'Last time: wrong') : null, h('span', { class: 'muted small bk-pos' }, (cur + 1) + ' of ' + list.length)));
      if (e.kind === 'mc') card.append(h('div', { class: 'qz-q', html: Z.inline(e.q) }), choices(e, fb, () => { answered = true; drawStats(); }));
      else if (e.kind === 'img') card.append(pics(e.imgs, 'Question ' + e.label), choices(e, fb, () => {
        answered = true; drawStats(); if (e.rev.length) fb.append(h('details', { class: 'bk-vid' }, h('summary', null, 'Show the answer picture from the video'), pics(e.rev, 'Video answer for question ' + e.label)));
      }));
      else card.append(pics(e.imgs, 'Question ' + e.label), dnd(e, fb, () => { answered = true; drawStats(); }));
      card.append(fb, next); card.dataset.q = e.n;
      void answered;
    }
    function go(d) { cur = Math.max(0, Math.min(list.length - 1, cur + d)); draw(); card.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    const keys = (ev) => { if (ev.target.closest('input,textarea,select') || ev.ctrlKey || ev.metaKey) return; if (ev.key === 'ArrowRight') go(1); else if (ev.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', keys); Z.onLeave(() => document.removeEventListener('keydown', keys));
    const jump = p.params.get('n'); apply(false); if (jump) { const k = list.findIndex((e) => e.label === jump || String(e.n) === jump); if (k >= 0) { cur = k; draw(); } }
  };
})();
