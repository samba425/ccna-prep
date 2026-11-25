/* Question view: one question per page, answer selection/submission, drag-and-drop, navigation. */
(function () {
  const CCNA = window.CCNA; const { h, esc, icon, md, store } = CCNA;

  function metaChips(q, x) {
    const d = CCNA.domainById[q.d], s = CCNA.subById[q.s];
    const chips = [
      h('span', { class: 'chip blue', title: 'CCNA 200-301 domain' }, `${d.num}. ${d.name}`),
      h('span', { class: 'chip', title: 'Subtopic' }, s.name.replace(/ \(.*\)$/, '')),
      h('span', { class: 'chip ' + ({ easy: 'green', medium: 'aqua', hard: 'amber' }[q.diff] || '') }, q.diff[0].toUpperCase() + q.diff.slice(1)),
      h('span', { class: 'chip' }, ({ single: 'Single answer', 'multiple-select': `Choose ${CCNA.needCount(q)}`, 'drag-drop': 'Drag and drop', lab: 'Lab simulation', unknown: 'Exhibit only' })[q.type] || q.type),
    ];
    if (q.ks === 'confirmed') chips.push(h('span', { class: 'chip green', title: 'Source answer key independently validated' }, h('span', { class: 'dot' }), 'Key validated'));
    else if (q.ks === 'corrected') chips.push(h('span', { class: 'chip red', title: 'The original source answer key was wrong and has been corrected' }, h('span', { class: 'dot' }), q.type === 'lab' ? 'Solution corrected' : 'Key corrected'));
    else if (q.ks === 'ambiguous') chips.push(h('span', { class: 'chip amber', title: 'Answer depends on interpretation; see note' }, h('span', { class: 'dot' }), 'Needs verification'));
    else if (q.ks === 'derived') chips.push(h('span', { class: 'chip aqua', title: 'The source had no key; the answer was derived by the instructor' }, h('span', { class: 'dot' }), 'Answer derived'));
    else chips.push(h('span', { class: 'chip', title: 'Instructor explanation not written yet; source key shown' }, 'Explanation pending'));
    return h('div', { class: 'qmeta' }, chips);
  }

  function stemNode(text) {
    const wrap = h('div', { class: 'stem' });
    // Split on blank lines; render CLI-looking chunks as code blocks.
    const chunks = text.split(/\n(?=\s*[\w\-]+(?:\(config[\w\-]*\))?#)/);
    if (chunks.length > 1 || (CCNA.looksLikeCli(text) && /#/.test(text))) {
      wrap.innerHTML = chunks.map((c, i) => (i === 0 && !/^[\w\-]+(\(config[\w\-]*\))?#/.test(c) ? `<p>${esc(c)}</p>` : `<pre class="cli"><code>${CCNA.highlightCli(c)}</code></pre>`)).join('');
    } else wrap.textContent = text;
    return wrap;
  }

  function exhibits(list, caption) {
    if (!list || !list.length) return null;
    return h('div', { class: 'exhibits' }, list.map((f, i) => {
      const img = h('img', { src: `assets/images/exhibits/${f}`, alt: `${caption} ${i + 1}`, loading: 'lazy' });
      img.onload = () => { const k = f.startsWith('ed') ? 2.3 : 1.75; img.style.setProperty('--w', Math.round(img.naturalWidth / k) + 'px'); img.classList.add('sized'); };
      img.onerror = () => { fig.replaceWith(h('div', { class: 'flag-note' }, `Image ${f} is missing from assets/images/exhibits.`)); };
      const fig = h('figure', { class: 'exhibit', tabindex: '0', role: 'button', 'aria-label': `Enlarge ${caption.toLowerCase()} ${i + 1}` }, img, h('figcaption', null, `${caption}${list.length > 1 ? ' ' + (i + 1) : ''} · click to enlarge`));
      const open = () => CCNA.lightbox(img.src);
      fig.addEventListener('click', open); fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      fig.style.margin = '0';
      return fig;
    }));
  }
  CCNA.exhibits = exhibits;
  CCNA.lightbox = function (src) {
    const lb = h('div', { class: 'lightbox', role: 'dialog', 'aria-label': 'Enlarged exhibit', tabindex: '-1' }, h('img', { src, alt: 'Exhibit enlarged' }));
    const close = () => { lb.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    lb.addEventListener('click', close); document.addEventListener('keydown', onKey);
    document.body.append(lb); lb.focus();
  };

  /* ---- options (single / multiple select) ---- */
  /* Some questions print their options as images (one per option, after the exhibits). */
  CCNA.optionImages = function (q) {
    const n = q.options.length;
    return n && q.options.every((o) => !o.t.trim()) && q.img.length >= n ? q.img.slice(-n) : null;
  };
  function optionsBlock(q, state, onChange) {
    const multi = CCNA.isMulti(q); const oimgs = CCNA.optionImages(q);
    const ul = h('div', { class: 'opts' + (multi ? ' multi' : ''), role: multi ? 'group' : 'radiogroup', 'aria-label': 'Answer options' });
    q.options.forEach((o) => {
      const code = CCNA.looksLikeCli(o.t) && /\n|#|ip |interface|switchport|access-list/.test(o.t);
      const b = h('button', { class: 'opt', type: 'button', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false', 'data-l': o.l },
        h('span', { class: 'letter' }, o.l), oimgs ? h('span', { class: 'otext' }, h('img', { src: `assets/images/exhibits/${oimgs[q.options.indexOf(o)]}`, alt: `Option ${o.l}`, style: 'max-width:100%;max-height:340px;background:#fff;border-radius:6px' })) : h('span', { class: 'otext' + (code ? ' codeish' : '') }, o.t), h('span', { class: 'verdict' }));
      b.addEventListener('click', () => {
        if (state.locked) return;
        if (multi) { state.sel.has(o.l) ? state.sel.delete(o.l) : state.sel.add(o.l); }
        else { state.sel.clear(); state.sel.add(o.l); }
        CCNA.$$('.opt', ul).forEach((x) => x.setAttribute('aria-checked', state.sel.has(x.dataset.l) ? 'true' : 'false'));
        onChange();
      });
      ul.append(b);
    });
    return ul;
  }
  function markOptions(ul, q, sel) {
    const ans = CCNA.answerOf(q);
    CCNA.$$('.opt', ul).forEach((b) => {
      const l = b.dataset.l, chosen = sel.includes(l), right = ans.includes(l);
      b.disabled = true;
      b.classList.toggle('correct', right && chosen); b.classList.toggle('wrong', chosen && !right); b.classList.toggle('missed', right && !chosen);
      b.querySelector('.verdict').textContent = right && chosen ? 'Correct' : chosen ? 'Your pick' : right ? 'Correct answer' : '';
    });
  }

  /* ---- drag and drop (when the instructor has transcribed the items) ---- */
  function dragDrop(dd, state, onChange) {
    // dd: {items:[str], targets:[{name, n}], answer:[targetIndex|-1 per item]}
    const place = state.place = state.place || dd.items.map(() => -2); // -2 = in pool
    const root = h('div', { class: 'dd' });
    const pool = h('div', { class: 'dd-pool', 'data-t': '-2', 'aria-label': 'Items to place' });
    const targets = h('div', { class: 'dd-targets' });
    let picked = null;
    function itemBtn(i) {
      const b = h('button', { class: 'dd-item', type: 'button', draggable: 'true', 'data-i': i }, dd.items[i]);
      b.addEventListener('click', (e) => { e.stopPropagation(); if (state.locked) return; picked = picked === i ? null : i; draw(); });
      b.addEventListener('dragstart', (e) => { if (state.locked) return e.preventDefault(); e.dataTransfer.setData('text/plain', String(i)); picked = i; });
      return b;
    }
    function zone(el, t) {
      el.addEventListener('click', () => { if (picked == null || state.locked) return; move(picked, t); });
      el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over'); });
      el.addEventListener('dragleave', () => el.classList.remove('over'));
      el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('over'); const i = +e.dataTransfer.getData('text/plain'); if (!isNaN(i)) move(i, t); });
    }
    function move(i, t) {
      if (t >= 0) { const cap = dd.targets[t].n || 99; const inT = place.filter((p) => p === t).length; if (inT >= cap && place[i] !== t) { CCNA.toast(`"${dd.targets[t].name}" already has ${cap} item${cap > 1 ? 's' : ''}`); return; } }
      place[i] = t; picked = null; draw(); onChange();
    }
    zone(pool, -2);
    const tEls = dd.targets.map((t, ti) => { const el = h('div', { class: 'dd-target', 'data-t': ti }); zone(el, ti); targets.append(el); return el; });
    function draw() {
      pool.innerHTML = ''; pool.append(h('div', { class: 'slots-note muted', style: 'font-size:.82rem;margin-bottom:4px' }, state.locked ? 'Items left unplaced' : 'Pick an item, then pick where it goes (or drag it).'));
      tEls.forEach((el, ti) => { el.innerHTML = ''; el.append(h('h4', null, dd.targets[ti].name), h('div', { class: 'slots-note' }, dd.targets[ti].n ? `${place.filter((p) => p === ti).length} of ${dd.targets[ti].n}` : '')); });
      dd.items.forEach((_, i) => {
        const b = itemBtn(i); if (picked === i) b.classList.add('sel');
        if (state.locked) {
          const ok = dd.answer[i] === (place[i] === -2 ? -1 : place[i]);
          b.classList.add(ok ? (place[i] === -2 ? 'unused-ok' : 'correct') : 'wrong'); b.draggable = false;
          if (!ok) b.title = dd.answer[i] === -1 ? 'Not used' : `Belongs in: ${dd.targets[dd.answer[i]].name}`;
          if (!ok) b.append(h('span', { class: 'muted', style: 'display:block;font-size:.8rem' }, dd.answer[i] === -1 ? '→ not used' : `→ ${dd.targets[dd.answer[i]].name}`));
        }
        (place[i] === -2 ? pool : tEls[place[i]]).append(b);
      });
    }
    draw();
    root.append(pool, targets);
    state.ddCount = () => place.filter((p) => p !== -2).length;
    state.ddNeeded = dd.answer.filter((a) => a !== -1).length;
    state.ddGrade = () => dd.items.every((_, i) => dd.answer[i] === (place[i] === -2 ? -1 : place[i]));
    state.ddRedraw = draw;
    return root;
  }

  CCNA.dragDrop = dragDrop; CCNA.optionsBlock = optionsBlock; CCNA.markOptions = markOptions; CCNA.stemNode = stemNode;

  /* ---- the page ---- */
  CCNA.renderQuestion = async function (view, id, ctx) {
    const q = CCNA.byId[id]; if (!q) { view.append(h('div', { class: 'empty' }, h('h3', null, 'Question not found'), h('p', null, `There is no question with id ${id}.`))); return; }
    store.setting('last', id);
    const mode = store.setting('mode') || 'learn';
    const x = await CCNA.loadExplanation(q);
    const ids = ctx.ids, pos = ids.indexOf(id);
    CCNA.setTopbar({ q, pos, total: ids.length, listTitle: ctx.title });

    const state = { sel: new Set(), locked: false };
    const prev = store.answer(id);
    const isDD = !!(x && x.dd);
    const card = h('section', { class: 'qcard', 'aria-labelledby': 'qh' });

    // header
    const flags = h('div', { class: 'qactions', style: 'margin:0 0 4px' },
      toggleBtn('bookmarks', id, 'bookmark', 'Bookmark', 'bm'), toggleBtn('difficult', id, 'flag', 'Mark as difficult', ''), toggleBtn('understood', id, 'check', 'Mark as understood', 'ok'));
    const head = h('div', null,
      h('div', { class: 'qtitle' }, h('h1', { id: 'qh' }, `Question ${pos + 1} of ${ids.length}`), h('span', { class: 'ref' }, `${CCNA.qLabel(q)} · ${CCNA.srcRef(q)}`)),
      metaChips(q, x), flags);
    view.append(head);
    if (q.also && q.also.length) view.append(h('p', { class: 'muted', style: 'font-size:.86rem;margin:-2px 0 10px' }, `Also appears as: ${q.also.map((a) => `${CCNA.srcName[a.id.slice(0, 2)]} Q${a.num} (p.${a.pages[0]})`).join('; ')}`));

    card.append(stemNode(q.stem));
    const isBoard = !!(x && x.dd) && q.img.length > 0;
    const oimgs = CCNA.optionImages(q);
    const mainImgs = isBoard ? q.img.slice(0, -1) : oimgs ? q.img.slice(0, q.img.length - oimgs.length) : q.img;
    const ex = exhibits(mainImgs, 'Exhibit'); if (ex) card.append(ex);
    if (isBoard) card.append(h('details', { class: 'helper', style: 'margin:0 0 12px' }, h('summary', null, 'Show the original drag-and-drop board from the source'), h('div', { class: 'helper-body' }, exhibits(q.img.slice(-1), 'Original board'))));

    let optsEl = null, ddEl = null;
    const submit = h('button', { class: 'btn primary', type: 'button', disabled: true }, 'Submit answer');
    const reveal = h('button', { class: 'btn ghost', type: 'button' }, h('span', { html: icon('eye') }), 'Reveal answer');
    const retry = h('button', { class: 'btn ghost', type: 'button', hidden: true }, h('span', { html: icon('reset') }), 'Try again');
    const actions = h('div', { class: 'qactions' }, submit, reveal, retry, h('span', { class: 'spacer' }));
    const resultBox = h('div');

    const need = CCNA.needCount(q);
    const onChange = () => {
      if (isDD) submit.disabled = state.ddCount() === 0;
      else submit.disabled = state.sel.size === 0;
    };
    if (isDD) {
      card.append(h('p', { class: 'choose-hint' }, 'Interactive version of the drag-and-drop task. Items marked "not used" belong nowhere.'));
      ddEl = dragDrop(x.dd, state, onChange); card.append(ddEl);
    } else if (q.options.length) {
      if (CCNA.isMulti(q)) card.append(h('p', { class: 'choose-hint' }, `Select ${need} answers.`));
      optsEl = optionsBlock(q, state, onChange); card.append(optsEl);
    } else {
      card.append(h('p', { class: 'choose-hint' }, q.type === 'lab' ? 'This is a hands-on lab. Write your configuration on paper or in a lab (Packet Tracer or CML), then reveal the published solution and read the worked configuration below.' : 'This task is given as an image in the source. Work it out on paper, then reveal the published answer layout and compare.'));
      submit.hidden = true;
    }
    card.append(actions, resultBox);
    view.append(card);

    // pre-answer helpers (Learning mode)
    const helpers = h('div');
    view.append(helpers);
    if (mode === 'learn' && x && x.read) {
      helpers.append(CCNA.helperDetails('Let\'s understand what the question is asking', CCNA.renderRead(x.read), false));
    }
    if (mode === 'learn') {
      const cbody = CCNA.renderConceptFoundation(q, x, { compact: true });
      if (cbody) helpers.append(CCNA.helperDetails('Understand the concept before answering', cbody, false));
    }

    const explHost = h('div');
    view.append(explHost);

    function finish(selStr, ok, revealed) {
      state.locked = true; submit.hidden = true; reveal.hidden = true; retry.hidden = false;
      if (optsEl) markOptions(optsEl, q, selStr);
      if (isDD) state.ddRedraw();
      resultBox.innerHTML = '';
      const ans = CCNA.answerOf(q);
      if (revealed && (q.options.length || isDD)) resultBox.append(banner('info', 'eye', isDD ? 'Answer revealed on the board' : `Answer revealed: ${ans || 'see below'}`, 'Study the explanation, then use Try again to answer it from memory.'));
      else if (ok === true) resultBox.append(banner('ok', 'check', 'Correct', x ? 'Read on to confirm your reasoning matches the instructor\'s.' : ''));
      else if (ok === false) resultBox.append(banner('bad', 'x', revealed ? `Answer: ${ans || 'see below'}` : `Not quite — the correct answer is ${isDD ? 'shown on the board' : ans}`, 'Work through the explanation below, then try a concept check.'));
      else if (revealed && !q.options.length && !isDD) { /* image DD */ }
      else resultBox.append(banner('info', 'info', 'No answer key available', 'This question has no usable key in the source and has not been validated yet.'));
      if (!q.options.length && !isDD) {
        const ae = exhibits(q.aimg, q.type === 'lab' ? 'Published solution' : 'Published answer');
        if (q.sol) resultBox.append(h('div', { class: 'panel sol' }, h('h3', null, 'Published solution (as printed in the original source)'), h('pre', { class: 'cli' }, h('code', null, q.sol))));
        if (ae) resultBox.append(ae);
        else if (!q.sol) resultBox.append(h('div', { class: 'flag-note' }, 'The source shows no answer for this drag-and-drop item. Use the concept explanation to work it out, and treat it as unverified.'));
        if (!prev || revealed) {
          const isLab = q.type === 'lab';
          const yes = h('button', { class: 'btn small' }, isLab ? 'My configuration matched' : 'I matched them all'), no = h('button', { class: 'btn small' }, isLab ? 'I missed some steps' : 'I got some wrong');
          const done = (v) => { store.recordAnswer(id, 'self', v); CCNA.refreshNav(); yes.disabled = no.disabled = true; CCNA.toast(v ? 'Recorded as correct' : 'Added to your incorrect list'); };
          yes.onclick = () => done(true); no.onclick = () => done(false);
          resultBox.append(h('div', { class: 'qactions' }, h('span', { class: 'muted' }, 'How did you do?'), yes, no));
        }
      }
      if (x && x.keyStatus === 'corrected') resultBox.append(h('div', { class: 'flag-note', html: q.type === 'lab' ? `<b>Published solution corrected.</b> The solution printed in the original source has errors; the worked configuration in the explanation below is the corrected version. ${md(x.keyNote || '')}` : x.dd || !q.options.length ? `<b>Published answer corrected.</b> The answer layout printed in the original source is wrong; the board above shows the technically correct placement. ${md(x.keyNote || '')}` : `<b>Answer key corrected.</b> The original source marks <b>${esc(q.key || 'nothing')}</b>; the technically correct answer is <b>${esc(x.answer)}</b>. ${md(x.keyNote || '')}` }));
      else if (x && x.keyStatus === 'ambiguous') resultBox.append(h('div', { class: 'flag-note', html: `<b>Needs verification.</b> ${md(x.keyNote || '')}` }));
      else if (x && x.keyStatus === 'confirmed' && q.type === 'lab') resultBox.append(h('div', { class: 'flag-note ok' }, 'Published solution checked: it completes every task. The explanation below walks through it.'))
      else if (x && x.keyStatus === 'derived') resultBox.append(h('div', { class: 'flag-note', html: `<b>No key in the source.</b> The answer shown was derived from Cisco documentation. ${md(x.keyNote || '')}` }));
      else if (!x && q.key) resultBox.append(h('div', { class: 'flag-note' }, 'This answer comes from the original source and has not been independently validated yet.'));
      // explanation
      explHost.innerHTML = '';
      if (mode === 'practice' && x) {
        const short = h('div', { class: 'panel revealed', style: 'margin-top:18px' }, h('h2', null, 'In short'), h('div', { html: md(x.why) }));
        const more = h('button', { class: 'btn', type: 'button' }, 'Show full explanation');
        more.onclick = () => { short.remove(); more.remove(); explHost.append(CCNA.renderExplanation(q, x, { skipRead: false })); };
        explHost.append(short, more);
      } else explHost.append(CCNA.renderExplanation(q, x, { skipRead: false }));
      helpers.hidden = true;
      CCNA.refreshNav();
    }
    submit.onclick = () => {
      let selStr, ok;
      if (isDD) { ok = state.ddGrade(); selStr = 'dd'; }
      else {
        selStr = [...state.sel].sort().join('');
        if (CCNA.isMulti(q) && state.sel.size !== need) { CCNA.toast(`Select ${need} answers`); return; }
        ok = CCNA.grade(q, selStr);
      }
      store.recordAnswer(id, selStr, ok);
      finish(selStr, ok, false);
    };
    reveal.onclick = () => {
      if (!q.options.length && !isDD) { finish('', null, true); return; }
      if (isDD) { x.dd.answer.forEach((a, i) => (state.place[i] = a === -1 ? -2 : a)); finish('dd', false, true); return; }
      const ans = CCNA.answerOf(q); finish('', ans ? false : null, true);
      if (optsEl) markOptions(optsEl, q, '');
    };
    retry.onclick = () => CCNA.go(location.hash, true);

    if (prev) {
      const when = new Date(prev.at).toLocaleDateString();
      resultBox.append(h('p', { class: 'muted', style: 'font-size:.88rem;margin:12px 0 0' },
        `Last attempt on ${when}: ${prev.ok === true ? 'correct' : prev.ok === false ? 'incorrect' : 'not graded'} (${prev.tries} attempt${prev.tries > 1 ? 's' : ''}).`));
    }

    // pager
    const prevId = ids[pos - 1], nextId = ids[pos + 1];
    const jumpIn = h('input', { type: 'number', min: 1, max: ids.length, value: pos + 1, 'aria-label': 'Question number in this list' });
    jumpIn.addEventListener('change', () => { const n = Math.min(ids.length, Math.max(1, +jumpIn.value || 1)); CCNA.go(CCNA.qHash(ids[n - 1], ctx)); });
    view.append(h('nav', { class: 'pager', 'aria-label': 'Question navigation' },
      h('a', { class: 'btn', href: prevId ? CCNA.qHash(prevId, ctx) : null, 'aria-disabled': !prevId, style: prevId ? null : 'opacity:.4;pointer-events:none' }, h('span', { html: icon('left') }), 'Previous'),
      h('label', { class: 'jump' }, 'Go to', jumpIn, `of ${ids.length}`),
      h('a', { class: 'btn primary', href: nextId ? CCNA.qHash(nextId, ctx) : null, style: nextId ? null : 'opacity:.4;pointer-events:none' }, 'Next', h('span', { html: icon('right') }))));
    view.append(h('p', { class: 'keyhelp' }, 'Keyboard: ', h('kbd', null, '←'), ' ', h('kbd', null, '→'), ' previous/next · ', h('kbd', null, 'A'), '–', h('kbd', null, 'F'), ' select · ', h('kbd', null, 'Enter'), ' submit · ', h('kbd', null, 'K'), ' bookmark'));

    CCNA.keyHandler = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight' && nextId) CCNA.go(CCNA.qHash(nextId, ctx));
      else if (e.key === 'ArrowLeft' && prevId) CCNA.go(CCNA.qHash(prevId, ctx));
      else if (e.key === 'Enter' && !submit.disabled && !submit.hidden && !e.target.closest('button')) submit.click();
      else if (/^[a-fA-F]$/.test(e.key) && optsEl && !state.locked && !e.metaKey && !e.ctrlKey) { const b = optsEl.querySelector(`[data-l="${e.key.toUpperCase()}"]`); if (b) b.click(); }
      else if (e.key === 'k' || e.key === 'K') CCNA.$('[data-flag="bookmarks"]').click();
    };
  };

  function banner(kind, ic, title, text) {
    return h('div', { class: `result-banner ${kind}`, role: 'status' }, h('span', { html: icon(ic) }), h('div', null, h('b', null, title), text ? h('span', null, text) : null));
  }
  function toggleBtn(kind, id, ic, label, cls) {
    const b = h('button', { class: `btn small toggle ${cls}`, type: 'button', 'aria-pressed': store.flag(kind, id) ? 'true' : 'false', 'data-flag': kind }, h('span', { html: icon(ic) }), label);
    b.onclick = () => { const v = store.toggle(kind, id); b.setAttribute('aria-pressed', v ? 'true' : 'false'); CCNA.refreshNav(); };
    return b;
  }
  CCNA.helperDetails = function (title, body, open) {
    return h('details', { class: 'helper', open: open || null }, h('summary', null, title), h('div', { class: 'helper-body' }, body));
  };
})();
