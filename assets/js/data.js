/* Question bank indexes, explanation lazy-loading and grading. */
(function () {
  const CCNA = window.CCNA;
  const Q = (CCNA.questions = window.CCNA_QUESTIONS || []);
  const T = (CCNA.topics = window.CCNA_TOPICS || { domains: [] });
  CCNA.byId = {}; CCNA.indexOf = {};
  Q.forEach((q, i) => { CCNA.byId[q.id] = q; CCNA.indexOf[q.id] = i; });
  CCNA.domainById = {}; CCNA.subById = {};
  T.domains.forEach((d) => { CCNA.domainById[d.id] = d; d.subtopics.forEach((s) => { CCNA.subById[s.id] = Object.assign({ domain: d.id }, s); }); });
  CCNA.srcName = { ET: 'ExamTopics', ED: 'EasyDumps set 31.0' };

  /* Explanation batches are plain <script> files so the app works from file:// without a server. */
  const loading = {};
  CCNA.loadExplanation = function (q) {
    if (!q || !q.xb) return Promise.resolve(null);
    if (CCNA.explanations[q.id]) return Promise.resolve(CCNA.explanations[q.id]);
    if (!loading[q.xb]) {
      loading[q.xb] = new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = `data/explanations/${q.xb}.js`;
        s.onload = () => resolve(); s.onerror = () => { delete loading[q.xb]; resolve(); };
        document.head.append(s);
      });
    }
    return loading[q.xb].then(() => CCNA.explanations[q.id] || null);
  };

  /* The validated (instructor) answer wins; the source key is used only when no validation exists yet. */
  CCNA.answerOf = (q) => (q.ans || q.key || '').replace(/[^A-F]/g, '');
  CCNA.isMulti = (q) => q.type === 'multiple-select' || CCNA.answerOf(q).length > 1;
  CCNA.needCount = (q) => {
    const a = CCNA.answerOf(q).length; if (a) return a;
    const m = /choose (two|three|four)/i.exec(q.stem); return m ? { two: 2, three: 3, four: 4 }[m[1].toLowerCase()] : 1;
  };
  CCNA.grade = function (q, sel) {
    const ans = CCNA.answerOf(q); if (!ans) return null;
    return sel.split('').sort().join('') === ans.split('').sort().join('');
  };
  CCNA.gradable = (q) => !!CCNA.answerOf(q) && q.options.length > 0;
  CCNA.statusOf = function (id) {
    const a = CCNA.store.answer(id); if (!a) return 'n';
    return a.ok === true ? 'c' : a.ok === false ? 'w' : 'u';
  };
  CCNA.qLabel = (q) => `Q${q.seq}`;
  CCNA.srcRef = (q) => `${CCNA.srcName[q.src]} ${q.id.includes('-SIM') ? 'Simulation ' : 'Q'}${q.num} · ${q.file} p.${q.pages.join(', ')}`;

  /* Lists for navigation context */
  CCNA.lists = {
    all: () => Q.map((q) => q.id),
    domain: (d) => Q.filter((q) => q.d === d).map((q) => q.id),
    sub: (s) => Q.filter((q) => q.s === s).map((q) => q.id),
    bookmarks: () => Q.filter((q) => CCNA.store.flag('bookmarks', q.id)).map((q) => q.id),
    difficult: () => Q.filter((q) => CCNA.store.flag('difficult', q.id)).map((q) => q.id),
    incorrect: () => Q.filter((q) => { const a = CCNA.store.answer(q.id); return a && (a.ok === false || (a.everWrong && !CCNA.store.flag('understood', q.id))); }).map((q) => q.id),
    unattempted: () => Q.filter((q) => !CCNA.store.answer(q.id)).map((q) => q.id),
    explained: () => Q.filter((q) => q.xb).map((q) => q.id),
    flagged: () => Q.filter((q) => q.ks === 'corrected' || q.ks === 'ambiguous').map((q) => q.id),
    revision: () => {
      const st = CCNA.store.state; const ids = new Set([...Object.keys(st.bookmarks), ...Object.keys(st.difficult)]);
      Q.forEach((q) => { const a = st.answers[q.id]; if (a && (a.ok === false || a.everWrong)) ids.add(q.id); });
      return Q.filter((q) => ids.has(q.id) && !st.understood[q.id]).map((q) => q.id);
    },
  };
  CCNA.listTitle = function (kind, arg) {
    return ({ all: 'All questions', domain: CCNA.domainById[arg] && CCNA.domainById[arg].name, sub: CCNA.subById[arg] && CCNA.subById[arg].name.replace(/ \(.*\)$/, ''),
      bookmarks: 'Bookmarked', difficult: 'Marked difficult', incorrect: 'Answered incorrectly', unattempted: 'Not attempted', explained: 'With full explanations',
      flagged: 'Answer key corrected or disputed', revision: 'Revision queue' })[kind] || 'Questions';
  };
})();
