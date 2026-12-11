/* Core: DOM helpers, icons, storage, progress, question and card banks, search index, router. */
(function () {
  const Z = (window.Z2H = window.Z2H || {});
  Z.views = Z.views || {};

  /* ---------- DOM helpers ---------- */
  Z.$ = (s, r) => (r || document).querySelector(s);
  Z.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  Z.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Z.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  };
  const h = Z.h;

  /* ---------- icons ---------- */
  const P = {
    home: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 19V5 M8 7h7', play: 'M7 4.5v15l12-7.5z', pause: 'M8 5v14 M16 5v14',
    skipBack: 'M19 5v14L8 12z M5 5v14', skipFwd: 'M5 5v14l11-7z M19 5v14', grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
    hash: 'M5 9h14 M4 15h14 M10 3L8 21 M16 3l-2 18', terminal: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M7 10l3 2.5L7 15 M12 15h5',
    flask: 'M9 3h6 M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3 M7.5 14h9', layers: 'M12 3l9 5-9 5-9-5z M3 12.500l9 5 9-5 M3 17l9 5 9-5',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M9.500 9.500a2.500 2.500 0 1 1 3.600 2.200c-.7.4-1.100.9-1.100 1.800 M12 17h.01', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 9v4l2.500 2 M9 2h6',
    notes: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7 M9 17h7', bookmark: 'M6 3h12v18l-6-4.500L6 21z', chart: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M21 21l-4.500-4.500', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 2v2 M12 20v2 M4.900 4.900l1.400 1.400 M17.700 17.700l1.400 1.400 M2 12h2 M20 12h2 M4.900 19.100l1.400-1.400 M17.700 6.300l1.400-1.400',
    moon: 'M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z', flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z',
    check: 'M5 12.500l4.500 4.500L19 7.500', x: 'M6 6l12 12 M18 6L6 18', chevR: 'M9 6l6 6-6 6', chevD: 'M6 9l6 6 6-6', arrowRight: 'M5 12h14 M13 6l6 6-6 6', arrowLeft: 'M19 12H5 M11 6l-6 6 6 6',
    copy: 'M9 9h11v11H9z M5 15V4h11', menu: 'M4 6h16 M4 12h16 M4 18h16', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
    switch: 'M3 8h18v8H3z M7 12h.01 M11 12h.01 M15 12h.01 M19 12h.01', route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M8 17h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6',
    server: 'M4 4h16v6H4z M4 14h16v6H4z M8 7h.01 M8 17h.01', shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z M9 12l2 2 4-4',
    cloud: 'M7 18a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500-1A4.500 4.500 0 0 1 17 18z', star: 'M12 3l2.800 5.800 6.200.9-4.500 4.400 1 6.200L12 17.300 6.500 20.300l1-6.200L3 9.700l6.200-.9z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 12h.01', refresh: 'M20 11a8 8 0 0 0-14.500-3.500L4 9 M4 4v5h5 M4 13a8 8 0 0 0 14.500 3.500L20 15 M20 20v-5h-5',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', trophy: 'M8 4h8v5a4 4 0 0 1-8 0z M8 6H4a3 3 0 0 0 4 4 M16 6h4a3 3 0 0 1-4 4 M12 13v4 M8 21h8 M10 17h4',
    bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.900.4-1.600 1-2.100A6 6 0 0 0 12 3z', alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
    download: 'M12 4v12 M7 11l5 5 5-5 M4 20h16', upload: 'M12 20V8 M7 13l5-5 5 5 M4 4h16', lock: 'M6 11h12v10H6z M8 11V8a4 4 0 0 1 8 0v3', cpu: 'M7 7h10v10H7z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
    wifi: 'M2 9a15 15 0 0 1 20 0 M5 12.500a11 11 0 0 1 14 0 M8.500 16a6 6 0 0 1 7 0 M12 19.500h.01', list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0', edit: 'M4 20h4L19 9l-4-4L4 16z', sparkles: 'M12 3l1.800 4.700 4.700 1.800-4.700 1.800L12 16l-1.800-4.700L5.500 9.500l4.700-1.800z M19 15l.8 2.200 2.200.8-2.200.8L19 21l-.8-2.200-2.200-.8 2.200-.8z',
    trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2', mouse: 'M8 3h8a3 3 0 0 1 3 3v8a7 7 0 0 1-14 0V6a3 3 0 0 1 3-3z M12 3v6',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v6 M12 7.500h.01', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    link: 'M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700L12 6.300 M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700L12 17.700', flag: 'M5 21V4 M5 4h12l-2 4 2 4H5',
  };
  Z.icon = (n, cls) => `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(P[n] || P.info).split(' M').map((d, i) => `<path d="${i ? 'M' + d : d}"/>`).join('')}</svg>`;

  /* ---------- curriculum + lessons ---------- */
  Z.modById = Object.fromEntries(Z.modules.map((m) => [m.id, m]));
  Z.lessonList = Z.curriculum.map((c, i) => Object.assign({ idx: i, n: i + 1 }, c));
  Z.lessonById = Object.fromEntries(Z.lessonList.map((l) => [l.id, l]));
  Z.body = (id) => (Z.L || {})[id] || null;
  Z.lessonsOf = (modId) => Z.lessonList.filter((l) => l.module === modId);
  Z.domainOf = (l) => { const b = (l.bp || [])[0]; return b ? Number(String(b).split('.')[0]) : 0; };

  /* ---------- storage ---------- */
  const KEY = 'auto.v1';
  const DEF = () => ({ done: {}, read: {}, bookmarks: {}, notes: {}, qans: {}, quiz: {}, flash: {}, daily: {}, xp: 0, streak: { last: '', count: 0, best: 0 }, mocks: [], labs: {}, settings: { theme: 'dark', goal: 60 }, last: null, seenAnim: {} });
  let S; try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEF(); }
  S.settings = Object.assign({ theme: 'dark', goal: 60 }, S.settings);
  if (S.settings.themeV !== 3) { S.settings.theme = 'dark'; S.settings.themeV = 3; } /* v3: dark is the default theme */
  let saveT = 0;
  const store = Z.store = {
    state: S,
    save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }, 200); },
    flush() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} },
    setting(k, v) { if (v === undefined) return S.settings[k]; S.settings[k] = v; store.save(); },
    exportJSON() { return JSON.stringify(S, null, 1); },
    importJSON(txt) { const o = JSON.parse(txt); if (typeof o !== 'object' || !o) throw new Error('Not a progress file'); Object.assign(S, DEF(), o); store.flush(); },
    reset() { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, DEF()); store.flush(); },
  };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  Z.today = today;
  const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  /* XP drives the daily goal and streak. Kinds: lesson, quiz, flash, lab, mock, anim */
  Z.award = function (kind, xp) {
    const t = today(), d = (S.daily[t] = S.daily[t] || { xp: 0, lessons: 0, quiz: 0, flash: 0, lab: 0, mock: 0 });
    const before = d.xp; d.xp += xp; S.xp += xp; d[kind] = (d[kind] || 0) + 1;
    if (S.streak.last !== t) { S.streak.count = S.streak.last && dayDiff(S.streak.last, t) === 1 ? S.streak.count + 1 : 1; S.streak.last = t; S.streak.best = Math.max(S.streak.best, S.streak.count); }
    store.save(); Z.refreshChrome && Z.refreshChrome();
    const goal = S.settings.goal; if (before < goal && d.xp >= goal) { Z.toast('Daily goal reached! +' + d.xp + ' XP today', 'good'); Z.confetti && Z.confetti(); }
  };
  Z.dayXp = () => (S.daily[today()] || { xp: 0 }).xp;
  Z.streakNow = () => { const t = today(); if (!S.streak.last) return 0; const g = dayDiff(S.streak.last, t); return g <= 1 ? S.streak.count : 0; };

  /* ---------- progress ---------- */
  Z.isDone = (id) => !!S.done[id];
  Z.markDone = function (id, on) {
    if (on === false) { delete S.done[id]; store.save(); Z.refreshChrome && Z.refreshChrome(); return; }
    if (!S.done[id]) { S.done[id] = Date.now(); Z.award('lessons', 30); }
    store.save(); Z.refreshChrome && Z.refreshChrome();
  };
  Z.progress = function () {
    const total = Z.lessonList.length, done = Z.lessonList.filter((l) => S.done[l.id]).length;
    const byMod = Z.modules.map((m) => { const ls = Z.lessonsOf(m.id), d = ls.filter((l) => S.done[l.id]).length; return { id: m.id, total: ls.length, done: d, pct: ls.length ? d / ls.length : 0 }; });
    return { total, done, pct: total ? done / total : 0, byMod };
  };
  Z.nextLesson = () => Z.lessonList.find((l) => !S.done[l.id] && Z.body(l.id)) || null;
  Z.minutesLeft = () => Z.lessonList.filter((l) => !S.done[l.id]).reduce((n, l) => n + (l.minutes || 10), 0);

  /* ---------- question bank (from lesson quizzes) and card bank ---------- */
  let QB = null, CB = null;
  Z.questions = function () {
    if (QB) return QB; QB = [];
    Z.lessonList.forEach((l) => { const b = Z.body(l.id); if (!b || !b.quiz) return; b.quiz.forEach((q, i) => QB.push({ key: l.id + '#' + i, lesson: l.id, module: l.module, domain: Z.domainOf(l), q: q.q, options: q.options, answer: q.answer, why: q.why })); });
    (Z.guideQ || []).forEach((q, i) => { const l = Z.lessonById[q.lesson]; if (l) QB.push({ key: 'g:' + q.lesson + '#' + i, lesson: q.lesson, module: l.module, domain: Z.domainOf(l), q: q.q, options: q.options, answer: q.answer, why: q.why, guide: true }); });
    (Z.videoQ || []).forEach((q) => { if (q.kind !== 'mc' || q.answer.length !== 1 || q.repeat) return; const l = Z.lessonById[q.lesson]; if (l) QB.push({ key: 'v:' + q.n, lesson: q.lesson, module: l.module, domain: Z.domainOf(l), q: q.q, options: q.options, answer: q.answer[0], why: q.why + (q.note ? ' ' + q.note : ''), video: true }); });
    return QB;
  };
  Z.cards = function () {
    if (CB) return CB; CB = [];
    Z.lessonList.forEach((l) => { const b = Z.body(l.id); if (!b) return;
      (b.flash || []).forEach((f, i) => CB.push({ key: l.id + '~f' + i, lesson: l.id, module: l.module, kind: 'card', q: f.q, a: f.a }));
      (b.glossary || []).forEach((g, i) => CB.push({ key: l.id + '~g' + i, lesson: l.id, module: l.module, kind: 'term', q: 'What does "' + g.term + '" mean?', a: g.def, term: g.term })); });
    return CB;
  };
  Z.recordAnswer = function (key, ok) {
    const a = (S.qans[key] = S.qans[key] || { ok: 0, bad: 0, last: null, ts: 0 });
    if (ok) a.ok++; else a.bad++; a.last = !!ok; a.ts = Date.now(); store.save(); Z.award('quiz', ok ? 4 : 2);
  };
  /* topic accuracy used for weak-topic detection */
  Z.accuracy = function () {
    const out = {}; Z.questions().forEach((q) => { const a = S.qans[q.key]; if (!a) return; const o = (out[q.lesson] = out[q.lesson] || { ok: 0, bad: 0 }); o.ok += a.ok; o.bad += a.bad; });
    return out;
  };
  Z.weakLessons = function () {
    const acc = Z.accuracy(); return Object.keys(acc).map((id) => ({ id, ...acc[id], n: acc[id].ok + acc[id].bad, pct: acc[id].ok / (acc[id].ok + acc[id].bad) }))
      .filter((a) => a.n >= 2 && a.pct < 0.7).sort((a, b) => a.pct - b.pct);
  };
  /* Leitner boxes for flashcards: box 0 new, 1..5, due in days [0,1,2,4,8,16] */
  const LEIT = [0, 1, 2, 4, 8, 16];
  Z.cardState = (k) => S.flash[k] || { box: 0, due: 0 };
  Z.rateCard = function (k, good) {
    const c = S.flash[k] || { box: 0, due: 0 }; c.box = good ? Math.min(5, c.box + 1) : 1; c.due = Date.now() + LEIT[c.box] * 864e5 * (good ? 1 : 0); S.flash[k] = c; store.save(); Z.award('flash', 2);
  };
  Z.dueCards = () => Z.cards().filter((c) => { const s = S.flash[c.key]; return !s || s.due <= Date.now(); });

  /* ---------- text rendering ---------- */
  /* **bold**, `code`, and optional glossary tooltips (first occurrence of each term). */
  Z.inline = function (s, terms, used) {
    let t = Z.esc(s); const codes = [];
    t = t.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return '\u0003' + (codes.length - 1) + '\u0004'; });
    t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    const tips = [];
    if (terms && terms.length) {
      for (const g of terms) {
        if (used && used.has(g.term.toLowerCase())) continue;
        const re = new RegExp('(^|[^\\w>])(' + g.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\w])', 'i');
        const m = re.exec(t); if (!m) continue;
        const i = m.index + m[1].length; tips.push({ term: m[2], def: g.def });
        t = t.slice(0, i) + '\u0001' + (tips.length - 1) + '\u0002' + t.slice(i + m[2].length);
        if (used) used.add(g.term.toLowerCase());
      }
    }
    t = t.replace(/\u0001(\d+)\u0002/g, (m, i) => `<span class="gterm" tabindex="0" data-def="${Z.esc(tips[i].def)}">${tips[i].term}</span>`);
    t = t.replace(/\u0003(\d+)\u0004/g, (m, i) => '<code>' + codes[i] + '</code>');
    return t;
  };

  /* ---------- toast, confetti ---------- */
  Z.toast = function (msg, kind) {
    const el = h('div', { class: 'toast ' + (kind || '') }, msg); Z.$('#toasts').append(el);
    setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
  };
  Z.confetti = function (x, y) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cx = x == null ? innerWidth / 2 : x, cy = y == null ? innerHeight / 3 : y, cols = ['#7c5cff', '#22d3ee', '#ff5fa2', '#fbbf24', '#34d399'];
    const root = h('div', { class: 'confetti' }); document.body.append(root);
    for (let i = 0; i < 46; i++) {
      const p = h('i'); const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      p.style.cssText = `left:${cx}px;top:${cy}px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v - 120}px;--rot:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * .08}s`;
      root.append(p);
    }
    setTimeout(() => root.remove(), 1700);
  };

  /* ---------- progress ring ---------- */
  Z.ring = function (pct, size, label, sub) {
    const r = 42, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 100 100"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset=".6" stop-color="#22d3ee"/><stop offset="1" stop-color="#ff5fa2"/></linearGradient></defs><circle class="ring-bg" cx="50" cy="50" r="${r}"/><circle class="ring-fg" cx="50" cy="50" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p)).toFixed(1)}"/></svg><div class="ring-t"><b>${label != null ? label : Math.round(p * 100) + '%'}</b>${sub ? '<small>' + sub + '</small>' : ''}</div></div>`;
  };

  /* ---------- search index ---------- */
  let IDX = null;
  Z.searchIndex = function () {
    if (IDX) return IDX; IDX = [];
    const pages = [['Dashboard', '#/', 'home'], ['Roadmap and lessons', '#/learn', 'map'], ['Animated diagrams', '#/animations', 'grid'], ['Cheat sheets', '#/cheats', 'list'], ['Revision notes', '#/revision', 'notes'], ['Flashcards', '#/flashcards', 'layers'], ['Practice questions', '#/practice', 'help'], ['Question bank (video questions)', '#/bank', 'list'], ['Mock exams', '#/mock', 'timer'], ['Troubleshooting clinic', '#/clinic', 'alert'], ['Hands-on shell labs', '#/labs', 'flask'], ['API console', '#/api', 'terminal'], ['Data format lab', '#/formats', 'hash'], ['Bookmarks and notes', '#/bookmarks', 'bookmark'], ['Progress and settings', '#/progress', 'chart']];
    pages.forEach(([t, href, ic]) => IDX.push({ type: 'Page', title: t, sub: '', href, ic, hay: t.toLowerCase() }));
    Z.lessonList.forEach((l) => {
      const b = Z.body(l.id); const hay = [l.title, l.summary, b && b.hook, b && [].concat(b.what || [], b.why || [], b.how || []).join(' ')].filter(Boolean).join(' ').toLowerCase();
      IDX.push({ type: 'Lesson', title: l.title, sub: Z.modById[l.module].title, href: '#/lesson/' + l.id, ic: 'book', hay, w: 3 });
      if (!b) return;
      (b.cli || []).forEach((c) => IDX.push({ type: 'Code', title: c.cmd.split('\n')[0], sub: l.title, href: '#/lesson/' + l.id + '?s=cli', ic: 'terminal', hay: (c.cmd + ' ' + c.explain).toLowerCase(), w: 2 }));
      (b.glossary || []).forEach((g) => IDX.push({ type: 'Term', title: g.term, sub: g.def, href: '#/lesson/' + l.id + '?s=glossary', ic: 'bulb', hay: (g.term + ' ' + g.def).toLowerCase(), w: 2 }));
    });
    return IDX;
  };
  Z.search = function (q, max) {
    q = q.trim().toLowerCase(); if (!q) return [];
    const words = q.split(/\s+/); const out = [];
    Z.searchIndex().forEach((e) => {
      const t = e.title.toLowerCase(); let sc = 0;
      if (t === q) sc += 100; else if (t.startsWith(q)) sc += 60; else if (t.includes(q)) sc += 40;
      if (words.every((w) => e.hay.includes(w))) sc += 10 + (e.w || 0) * 2; else if (!sc) return;
      out.push({ e, sc });
    });
    return out.sort((a, b) => b.sc - a.sc).slice(0, max || 10).map((o) => o.e);
  };

  /* ---------- router ---------- */
  Z.parse = function () {
    const raw = (location.hash || '#/').slice(1); const [path, qs] = raw.split('?');
    return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(qs || '') };
  };
  Z.go = (hash) => { if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = hash; };

  /* ---------- shared quiz block (used by lessons, practice and revision) ---------- */
  /* qs: [{key,q,options,answer,why}], opts: {onDone(score,total), showWhyOnly:false} */
  Z.quizBlock = function (qs, opts) {
    opts = opts || {}; let i = 0, ok = 0; const answered = [];
    const root = h('div', { class: 'qz' });
    const draw = () => {
      root.innerHTML = '';
      if (i >= qs.length) {
        const pct = Math.round((100 * ok) / qs.length);
        root.append(h('div', { class: 'qz-done' }, h('div', { html: Z.ring(ok / qs.length, 110, ok + '/' + qs.length, 'correct') }),
          h('div', null, h('h3', null, pct >= 80 ? 'Excellent work' : pct >= 60 ? 'Good progress' : 'Keep practising'),
            h('p', { class: 'muted' }, pct >= 80 ? 'You understand this topic well. Review any you missed below.' : 'Re-read the lesson sections for the questions you missed, then try again.'),
            h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { i = 0; ok = 0; answered.length = 0; draw(); } }, h('span', { html: Z.icon('refresh') }), 'Try again'), opts.extra || null))));
        const miss = answered.filter((a) => !a.ok); if (miss.length) root.append(h('div', { class: 'qz-miss' }, h('h4', null, 'Review the ones you missed'), miss.map((a) => h('div', { class: 'qz-m' }, h('b', null, a.q.q), h('p', { class: 'muted' }, 'Answer: ' + a.q.options[a.q.answer] + '. ' + a.q.why)))));
        opts.onDone && opts.onDone(ok, qs.length); return;
      }
      const q = qs[i]; let picked = -1;
      root.append(h('div', { class: 'qz-top' }, h('span', { class: 'chip plain' }, 'Question ' + (i + 1) + ' of ' + qs.length), h('div', { class: 'qz-bar' }, h('i', { style: { width: (100 * i / qs.length) + '%' } }))));
      root.append(h('div', { class: 'qz-q', html: Z.inline(q.q) }));
      const opt = h('div', { class: 'qz-opts' }); const fb = h('div', { class: 'qz-fb' });
      q.options.forEach((o, k) => opt.append(h('button', { class: 'opt', onclick: () => {
        if (picked >= 0) return; picked = k; const good = k === q.answer; if (good) ok++;
        answered.push({ q, ok: good }); if (q.key) Z.recordAnswer(q.key, good);
        Z.$$('.opt', opt).forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('ok'); else if (j === k) b.classList.add('bad'); });
        fb.innerHTML = ''; fb.append(h('div', { class: 'why ' + (good ? 'good' : 'bad') }, h('b', null, good ? 'Correct. ' : 'Not quite. '), h('span', { html: Z.inline(q.why) })),
          h('button', { class: 'btn primary sm', onclick: () => { i++; draw(); } }, i + 1 >= qs.length ? 'See result' : 'Next question', h('span', { html: Z.icon('arrowRight') })));
        if (good && opts.celebrate !== false) { const r = opt.children[k].getBoundingClientRect(); Z.confetti(r.left + r.width / 2, r.top); }
      } }, h('span', { class: 'opt-k' }, String.fromCharCode(65 + k)), h('span', { html: Z.inline(o) }))));
      root.append(opt, fb);
    };
    draw(); return root;
  };
  Z.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  Z.pick = (a, n) => Z.shuffle(a).slice(0, n);
  /* shuffle options but keep the answer index right (so correct is not always in one place) */
  Z.shuffleQ = (q) => { const idx = Z.shuffle(q.options.map((_, i) => i)); return Object.assign({}, q, { options: idx.map((i) => q.options[i]), answer: idx.indexOf(q.answer) }); };
})();
