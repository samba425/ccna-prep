/* Dashboard, roadmap, animation gallery, bookmarks and notes, progress and settings. */
(function () {
  const Z = window.Z2H, h = Z.h, S = () => Z.store.state;
  const pct = (x) => Math.round(x * 100) + '%';
  const lessonLink = (l, extra) => h('a', { class: 'row-link', href: '#/lesson/' + l.id }, h('span', { class: 'rl-ico', style: { '--hue': Z.modById[l.module].hue }, html: Z.icon(Z.modById[l.module].icon) }), h('div', null, h('b', null, l.n + '. ' + l.title), h('small', null, extra || Z.modById[l.module].title)), h('span', { html: Z.icon('chevR') }));

  /* last 7 days of XP as small bars */
  const week = () => {
    const out = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); out.push({ k, xp: (S().daily[k] || { xp: 0 }).xp, label: d.toLocaleDateString(undefined, { weekday: 'short' }) }); }
    return out;
  };
  const weekChart = () => { const w = week(), goal = S().settings.goal, max = Math.max(goal, ...w.map((x) => x.xp)) || 1;
    return h('div', { class: 'wk' }, w.map((x, i) => h('div', { class: 'wk-c' + (i === 6 ? ' today' : '') }, h('div', { class: 'wk-b', title: x.xp + ' XP' }, h('i', { style: { height: Math.max(3, 100 * x.xp / max) + '%' }, class: x.xp >= goal ? 'hit' : '' })), h('small', null, x.label)))); };

  /* blueprint domain coverage: a topic counts as covered when every lesson that teaches it is complete */
  const domainProgress = () => Z.blueprint.map((d) => {
    const topics = d.topics.map((t) => { const ls = Z.lessonList.filter((l) => (l.bp || []).includes(t[0])); return { code: t[0], name: t[1], lessons: ls, done: ls.length > 0 && ls.every((l) => Z.isDone(l.id)) }; });
    return { d: d.d, name: d.name, pct: d.pct, topics, done: topics.filter((t) => t.done).length };
  });

  Z.views.home = function (host) {
    const pr = Z.progress(), next = Z.nextLesson(), st = S(), goal = st.settings.goal, xp = Z.dayXp();
    const qs = Z.questions(), answered = Object.keys(st.qans).length, acc = (() => { let ok = 0, n = 0; Object.values(st.qans).forEach((a) => { ok += a.ok; n += a.ok + a.bad; }); return n ? ok / n : null; })();
    const weak = Z.weakLessons().slice(0, 4), due = Z.dueCards().length, bestMock = st.mocks.reduce((m, x) => Math.max(m, x.pct), 0);
    const hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    host.append(h('section', { class: 'hero' },
      h('div', { class: 'hero-l' }, h('span', { class: 'eyebrow' }, greet + '. AUTOCOR 350-901 Classroom'),
        h('h1', null, pr.done ? 'Keep going. ' : 'Your path to the ', h('span', { class: 'grad-text' }, pr.done ? pct(pr.pct) + ' complete' : 'CCNP Automation exam')),
        h('p', { class: 'lead' }, pr.done ? 'You have finished ' + pr.done + ' of ' + pr.total + ' lessons. About ' + Math.round(Z.minutesLeft() / 60 * 10) / 10 + ' hours of reading are left.' : 'A study course for the CCNP Automation core exam: ' + pr.total + ' lessons built from your four study guides, animated diagrams, ' + Z.labs.length + ' hands-on shell labs, an API console, a troubleshooting clinic, cheat sheets and mock exams.'),
        h('div', { class: 'row wrap' }, next ? h('a', { class: 'btn primary lg', href: '#/lesson/' + next.id }, h('span', { html: Z.icon('play') }), (pr.done ? 'Continue: ' : 'Start: ') + next.title) : h('a', { class: 'btn primary lg', href: '#/mock' }, 'All lessons done. Take a mock exam'),
          h('a', { class: 'btn lg', href: '#/learn' }, h('span', { html: Z.icon('map') }), 'See the roadmap'))),
      h('div', { class: 'hero-r' }, h('div', { class: 'glass ring-card' }, h('div', { html: Z.ring(pr.pct, 150, pct(pr.pct), 'course') }), h('div', { class: 'rc-t' }, h('b', null, pr.done + ' / ' + pr.total), h('small', null, 'lessons completed'))))));

    host.append(h('section', { class: 'stats' },
      stat('bolt', xp + ' / ' + goal, 'XP today', 'Goal ' + (xp >= goal ? 'reached' : 'in progress'), xp / goal),
      stat('flame', Z.streakNow() + (Z.streakNow() === 1 ? ' day' : ' days'), 'Study streak', 'Best ' + st.streak.best + ' days'),
      stat('help', acc == null ? 'No data' : pct(acc), 'Quiz accuracy', answered + ' of ' + qs.length + ' questions tried'),
      stat('layers', String(due), 'Flashcards due', Z.cards().length + ' cards in total'),
      stat('trophy', bestMock ? bestMock + '%' : 'None yet', 'Best mock exam', st.mocks.length + ' attempts')));

    host.append(h('div', { class: 'cols' },
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Jump back in'), h('a', { href: '#/learn' }, 'All lessons')),
        h('div', { class: 'list' }, [next, ...Z.lessonList.filter((l) => !Z.isDone(l.id) && l !== next).slice(0, 3)].filter(Boolean).map((l) => lessonLink(l, l.minutes + ' min · ' + l.summary.slice(0, 70) + (l.summary.length > 70 ? '...' : ''))),
          !next ? h('p', { class: 'muted' }, 'Every lesson is marked complete. Use revision and mock exams to stay sharp.') : null)),
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'This week'), h('span', { class: 'muted small' }, 'XP per day, goal ' + goal)), weekChart(),
        h('p', { class: 'muted small' }, 'XP: lesson 30, quiz answer 2 or 4, flashcard 2, lab and mock bonuses. Reach the goal daily to grow your streak.'))));

    host.append(h('section', { class: 'quick' }, h('h2', null, 'Practise now'),
      h('div', { class: 'qgrid' }, [
        ['layers', 'Flashcards', due ? due + ' due now' : 'Spaced repetition', '#/flashcards', 262], ['help', 'Practice questions', qs.length + ' with explanations', '#/practice', 190],
        ['list', 'Question bank', (Z.videoQ || []).length + ' video questions with exhibits', '#/bank', 280],
        ['timer', 'Mock exam', 'Timed, mixed across domains', '#/mock', 322], ['alert', 'Troubleshooting clinic', 'Diagnose broken pipelines and calls', '#/clinic', 38],
        ['terminal', 'API console', 'RESTCONF and REST practice', '#/api', 152], ['flask', 'Shell labs', Z.labs.length + ' guided labs', '#/labs', 215],
        ['list', 'Cheat sheets', 'Cover the answer and test yourself', '#/cheats', 2], ['grid', 'Animated diagrams', 'Watch concepts move', '#/animations', 172]]
        .map(([ic, t, s, href, hue]) => h('a', { class: 'qcard', href, style: { '--hue': hue } }, h('span', { class: 'qi', html: Z.icon(ic) }), h('b', null, t), h('small', null, s))))));

    const dp = domainProgress();
    host.append(h('div', { class: 'cols' },
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Exam blueprint coverage'), h('span', { class: 'muted small' }, Z.blueprint.reduce((n, d) => n + d.topics.length, 0) + ' exam topics, all taught')),
        dp.map((d) => h('div', { class: 'bar-row' }, h('div', { class: 'br-l' }, h('b', null, d.d + '. ' + d.name), h('small', null, d.pct + '% of mock exam')), h('div', { class: 'bar' }, h('i', { style: { width: (100 * d.done / d.topics.length) + '%' } })), h('span', { class: 'br-v' }, d.done + '/' + d.topics.length)))),
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Weak topics')),
        weak.length ? h('div', { class: 'list' }, weak.map((w) => lessonLink(Z.lessonById[w.id], pct(w.pct) + ' correct over ' + w.n + ' answers'))) : h('p', { class: 'muted' }, answered ? 'No weak topics yet. Topics below 70% accuracy, with at least 2 answers, appear here.' : 'Answer some practice questions and your weakest topics will show up here.'),
        weak.length ? h('a', { class: 'btn sm', href: '#/practice?mode=weak' }, 'Practise weak topics') : null)));

    host.append(h('section', { class: 'mods' }, h('div', { class: 'sec-h' }, h('h2', null, 'Course modules')),
      h('div', { class: 'mgrid' }, Z.modules.map((m) => { const p = pr.byMod.find((x) => x.id === m.id); return h('a', { class: 'mcard', href: '#/learn?m=' + m.id, style: { '--hue': m.hue } }, h('span', { class: 'mi', html: Z.icon(m.icon) }), h('b', null, m.n + '. ' + m.title), h('small', null, m.blurb), h('div', { class: 'bar' }, h('i', { style: { width: pct(p.pct) } })), h('span', { class: 'muted small' }, p.done + ' of ' + p.total + ' lessons')); }))));
  };
  function stat(ic, v, l, sub, p) { return h('div', { class: 'stat' }, h('span', { class: 'st-i', html: Z.icon(ic) }), h('div', null, h('b', null, v), h('span', null, l), h('small', null, sub), p != null ? h('div', { class: 'bar thin' }, h('i', { style: { width: Math.min(100, p * 100) + '%' } })) : null)); }

  /* ---------------- roadmap ---------------- */
  Z.views.learn = function (host, p) {
    const flt = p.params.get('f') || 'all', only = p.params.get('m');
    const pr = Z.progress();
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Learning roadmap'), h('p', { class: 'muted' }, 'Follow the modules in order. Each lesson takes about 10 to 20 minutes and ends with questions, flashcards and your own notes.')),
      h('div', { class: 'ring-s', html: Z.ring(pr.pct, 84, pct(pr.pct)) })));
    const chips = h('div', { class: 'filters' }, [['all', 'All lessons'], ['todo', 'Not done'], ['done', 'Completed'], ['bm', 'Bookmarked'], ['anim', 'With diagrams'], ['lab', 'With labs']].map(([k, t]) => h('a', { class: 'fchip' + (flt === k ? ' on' : ''), href: '#/learn?f=' + k + (only ? '&m=' + only : '') }, t)));
    host.append(chips);
    const ok = (l) => ({ all: true, todo: !Z.isDone(l.id), done: Z.isDone(l.id), bm: !!S().bookmarks[l.id], anim: Z.animsFor(l, Z.body(l.id)).length > 0, lab: !!l.lab }[flt]);
    const road = h('div', { class: 'road' });
    Z.modules.filter((m) => !only || m.id === only).forEach((m) => {
      const ls = Z.lessonsOf(m.id).filter(ok), mp = pr.byMod.find((x) => x.id === m.id); if (!ls.length) return;
      road.append(h('section', { class: 'mod', style: { '--hue': m.hue }, id: 'm-' + m.id },
        h('div', { class: 'mod-h' }, h('span', { class: 'mi', html: Z.icon(m.icon) }), h('div', null, h('h2', null, 'Module ' + m.n + ': ' + m.title), h('p', { class: 'muted' }, m.blurb)), h('div', { class: 'mod-p' }, h('b', null, mp.done + '/' + mp.total), h('div', { class: 'bar thin' }, h('i', { style: { width: pct(mp.pct) } })))),
        h('div', { class: 'les' }, ls.map((l) => { const done = Z.isDone(l.id), bm = !!S().bookmarks[l.id], an = Z.animsFor(l, Z.body(l.id)).length;
          return h('a', { class: 'les-i' + (done ? ' done' : ''), href: '#/lesson/' + l.id }, h('span', { class: 'dot' }, done ? h('span', { html: Z.icon('check') }) : String(l.n)),
            h('div', { class: 'li-b' }, h('b', null, l.title), h('small', null, l.summary)),
            h('div', { class: 'li-t' }, an ? h('span', { class: 'chip plain', title: 'Animated diagram' }, h('span', { html: Z.icon('play') }), 'Diagram') : null, l.lab ? h('span', { class: 'chip plain' }, h('span', { html: Z.icon('flask') }), 'Lab') : null, bm ? h('span', { class: 'chip', title: 'Bookmarked' }, h('span', { html: Z.icon('bookmark') })) : null, h('span', { class: 'chip plain' }, l.minutes + ' min')));
        }))));
    });
    if (!road.children.length) road.append(h('div', { class: 'empty' }, h('h3', null, 'Nothing matches this filter'), h('p', { class: 'muted' }, flt === 'bm' ? 'Bookmark a lesson from its page and it will appear here.' : 'Try another filter.'), h('a', { class: 'btn', href: '#/learn' }, 'Show all lessons')));
    host.append(road);
  };

  /* ---------------- animation gallery ---------------- */
  Z.animCatalog = function () {
    const out = [], seen = new Set();
    const add = (key, a, l, desc) => { out.push({ key, title: a.title || key, a, lesson: l, mod: l ? l.module : null, desc }); };
    Z.lessonList.forEach((l) => { Z.animsFor(l, Z.body(l.id)).forEach((a) => { const k = a.custom ? 'c:' + a.key : a.scene === (Z.scenes || {})[a.key] ? 's:' + a.key : 'i:' + l.id; if (seen.has(k)) return; seen.add(k); add(k, a, l); }); });
    return out;
  };
  Z.views.animations = function (host, p) {
    const cat = Z.animCatalog(); const viewer = h('div', { class: 'glass pad viewer' }), grid = h('div', { class: 'agrid' });
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Animated diagrams'), h('p', { class: 'muted' }, cat.length + ' interactive animations. Each has play, pause, restart, step buttons and a speed control, and every device is clickable.'))), viewer, grid);
    let cur = null;
    const open = (it, scroll) => { cur = it; viewer.innerHTML = ''; const top = h('div', { class: 'v-top' }, h('div', null, h('span', { class: 'chip' }, it.lesson ? Z.modById[it.lesson.module].title : 'Animation'), h('h2', null, it.title)), it.lesson ? h('a', { class: 'btn sm', href: '#/lesson/' + it.lesson.id }, 'Read the lesson', h('span', { html: Z.icon('arrowRight') })) : null);
      const slot = h('div'); viewer.append(top, slot); Z.mountAnim(slot, it.a); S().seenAnim[it.key] = 1; Z.store.save(); Z.$$('.acard', grid).forEach((c) => c.classList.toggle('on', c.dataset.k === it.key)); if (scroll) viewer.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    cat.forEach((it) => grid.append(h('button', { class: 'acard', 'data-k': it.key, style: { '--hue': it.mod ? Z.modById[it.mod].hue : 262 }, onclick: () => open(it, true) },
      h('span', { class: 'ac-i', html: Z.icon(it.a.custom ? 'sparkles' : 'play') }), h('b', null, it.title), h('small', null, (it.lesson ? it.lesson.title : '') + (it.a.custom ? ' · interactive widget' : '')), S().seenAnim[it.key] ? h('span', { class: 'seen' }, 'Watched') : null)));
    const want = p.params.get('a'); open(cat.find((c) => c.key === want) || cat.find((c) => c.key === 's:life-of-packet') || cat[0], false);
  };

  /* ---------------- bookmarks and notes ---------------- */
  Z.views.bookmarks = function (host) {
    const st = S(), bms = Z.lessonList.filter((l) => st.bookmarks[l.id]), notes = Z.lessonList.filter((l) => st.notes[l.id]);
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Bookmarks and notes'), h('p', { class: 'muted' }, 'Lessons you saved and the notes you wrote. Stored only on this device.'))));
    host.append(h('div', { class: 'cols' },
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Bookmarked lessons (' + bms.length + ')')), bms.length ? h('div', { class: 'list' }, bms.map((l) => lessonLink(l))) : h('p', { class: 'muted' }, 'No bookmarks yet. Open a lesson and press Bookmark.')),
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'My notes (' + notes.length + ')')), notes.length ? h('div', { class: 'list' }, notes.map((l) => h('a', { class: 'note-i', href: '#/lesson/' + l.id + '?s=notes' }, h('b', null, l.title), h('p', null, st.notes[l.id].slice(0, 220) + (st.notes[l.id].length > 220 ? '...' : ''))))) : h('p', { class: 'muted' }, 'You have not written any notes. Each lesson has a notes box at the bottom.'))));
  };

  /* ---------------- progress and settings ---------------- */
  Z.views.progress = function (host) {
    const st = S(), pr = Z.progress(), acc = Z.accuracy(), dp = domainProgress();
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Progress and settings'), h('p', { class: 'muted' }, 'Everything here is computed from what you actually completed. Nothing is pre-filled.'))));
    host.append(h('section', { class: 'stats' }, stat('check', pr.done + ' / ' + pr.total, 'Lessons complete', pct(pr.pct)), stat('bolt', st.xp + ' XP', 'Total XP', 'Today ' + Z.dayXp()), stat('flame', Z.streakNow() + (Z.streakNow() === 1 ? ' day' : ' days'), 'Current streak', 'Best ' + st.streak.best), stat('flask', Object.values(st.labs).filter((x) => x.done).length + ' / ' + Z.labs.length, 'Labs complete', ''), stat('timer', st.mocks.length + '', 'Mock exams taken', st.mocks.length ? 'Last ' + st.mocks[st.mocks.length - 1].pct + '%' : 'None yet')));
    host.append(h('div', { class: 'cols' },
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'By module')), pr.byMod.map((m) => { const mod = Z.modById[m.id]; return h('div', { class: 'bar-row', style: { '--hue': mod.hue } }, h('div', { class: 'br-l' }, h('b', null, mod.title)), h('div', { class: 'bar' }, h('i', { style: { width: pct(m.pct) } })), h('span', { class: 'br-v' }, m.done + '/' + m.total)); })),
      h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'By exam domain')), dp.map((d) => h('div', { class: 'bar-row' }, h('div', { class: 'br-l' }, h('b', null, d.d + '. ' + d.name), h('small', null, d.pct + '% of mock')), h('div', { class: 'bar' }, h('i', { style: { width: (100 * d.done / d.topics.length) + '%' } })), h('span', { class: 'br-v' }, d.done + '/' + d.topics.length))))));
    const rows = Object.keys(acc).map((id) => ({ id, n: acc[id].ok + acc[id].bad, p: acc[id].ok / (acc[id].ok + acc[id].bad) })).sort((a, b) => a.p - b.p);
    host.append(h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Accuracy by lesson'), h('span', { class: 'muted small' }, 'Weak means under 70% with at least 2 answers')),
      rows.length ? h('div', { class: 'acc' }, rows.map((r) => h('a', { class: 'acc-r' + (r.p < 0.7 && r.n >= 2 ? ' weak' : ''), href: '#/lesson/' + r.id }, h('span', null, Z.lessonById[r.id].title), h('div', { class: 'bar thin' }, h('i', { style: { width: pct(r.p) } })), h('b', null, pct(r.p) + ' (' + r.n + ')')))) : h('p', { class: 'muted' }, 'No answers recorded yet. Do some practice questions first.')));
    if (st.mocks.length) host.append(h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Mock exam history')), h('div', { class: 'tbl-s' }, h('table', null, h('thead', null, h('tr', null, ['Date', 'Questions', 'Score', 'Time', 'Result'].map((c) => h('th', null, c)))), h('tbody', null, st.mocks.slice().reverse().map((m) => h('tr', null, h('td', null, new Date(m.ts).toLocaleString()), h('td', null, String(m.n)), h('td', null, m.ok + '/' + m.n + ' (' + m.pct + '%)'), h('td', null, Math.round(m.secs / 60) + ' min'), h('td', null, m.pct >= 82 ? 'Strong pass level' : m.pct >= 70 ? 'Borderline' : 'Needs work'))))))));

    const file = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { Z.store.importJSON(t); Z.toast('Progress imported', 'good'); Z.go('#/progress'); Z.refreshChrome(); } catch (err) { Z.toast('That file is not a valid progress export', 'bad'); } }); } });
    host.append(h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h2', null, 'Settings and data')),
      h('div', { class: 'set' }, h('label', null, 'Theme', h('select', { onchange: (e) => { Z.setTheme(e.target.value); } }, ['cream', 'dark', 'light'].map((t) => h('option', { value: t, selected: st.settings.theme === t }, t[0].toUpperCase() + t.slice(1))))),
        h('label', null, 'Daily goal (XP)', h('select', { onchange: (e) => { Z.store.setting('goal', Number(e.target.value)); Z.refreshChrome(); Z.toast('Daily goal set to ' + e.target.value + ' XP'); } }, [30, 60, 100, 150, 250].map((g) => h('option', { value: g, selected: st.settings.goal === g }, g + ' XP' + (g === 60 ? ' (about 15 minutes)' : ''))))),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([Z.store.exportJSON()], { type: 'application/json' })), download: 'autocor-progress-' + Z.today() + '.json' }); document.body.append(a); a.click(); a.remove(); } }, h('span', { html: Z.icon('download') }), 'Export progress'),
          h('button', { class: 'btn', onclick: () => file.click() }, h('span', { html: Z.icon('upload') }), 'Import progress'), file,
          h('button', { class: 'btn danger', onclick: () => { if (confirm('Erase all progress, notes, bookmarks and scores on this device? This cannot be undone.')) { Z.store.reset(); Z.toast('All progress erased'); Z.go('#/'); Z.refreshChrome(); } } }, h('span', { html: Z.icon('trash') }), 'Reset everything')))));
  };
})();
