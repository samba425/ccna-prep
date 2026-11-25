/* Persistent progress in localStorage (per browser). Falls back to memory when storage is blocked. */
(function () {
  const CCNA = window.CCNA;
  const KEY = 'ccna-prep.progress.v1';
  const blank = () => ({ v: 1, answers: {}, bookmarks: {}, difficult: {}, understood: {}, checks: {}, mocks: [], activeMock: null, settings: { mode: 'learn', theme: null, last: null } });
  let mem = null;
  function load() {
    if (mem) return mem;
    try {
      const raw = localStorage.getItem(KEY);
      mem = raw ? Object.assign(blank(), JSON.parse(raw)) : blank();
    } catch (e) { mem = blank(); }
    mem.settings = Object.assign(blank().settings, mem.settings || {});
    return mem;
  }
  let timer = null;
  function save() {
    clearTimeout(timer);
    timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* storage full or blocked: progress stays in memory */ } }, 120);
  }
  const S = (CCNA.store = {
    get state() { return load(); },
    save,
    answer(id) { return load().answers[id]; },
    recordAnswer(id, sel, ok) {
      const st = load(); const prev = st.answers[id] || { tries: 0, correct: 0 };
      st.answers[id] = { sel, ok, at: Date.now(), tries: prev.tries + 1, correct: prev.correct + (ok ? 1 : 0), everWrong: prev.everWrong || !ok };
      save();
    },
    clearAnswer(id) { delete load().answers[id]; save(); },
    flag(kind, id) { return !!load()[kind][id]; },
    toggle(kind, id, on) {
      const st = load(); const v = on == null ? !st[kind][id] : on;
      if (v) st[kind][id] = Date.now(); else delete st[kind][id];
      save(); return v;
    },
    recordCheck(id, i, ok) { const st = load(); (st.checks[id] = st.checks[id] || {})[i] = ok; save(); },
    setting(k, v) { const st = load(); if (v === undefined) return st.settings[k]; st.settings[k] = v; save(); },
    addMock(m) { const st = load(); st.mocks.unshift(m); st.mocks = st.mocks.slice(0, 50); save(); },
    setActiveMock(m) { load().activeMock = m; save(); },
    exportJSON() { return JSON.stringify(load(), null, 1); },
    importJSON(text) { const data = JSON.parse(text); if (!data || data.v !== 1) throw new Error('Not a CCNA progress file'); mem = Object.assign(blank(), data); save(); },
    reset() { mem = blank(); try { localStorage.removeItem(KEY); } catch (e) {} },
  });
  window.addEventListener('beforeunload', () => { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch (e) {} });
})();
