/* Animated network diagrams: renders a scene (nodes, links, steps) in SVG with play, pause,
   restart, step back/forward, speed, clickable devices, live device tables and header inspectors.
   Scene format is documented in docs/CONTENT_SPEC.md. */
(function () {
  const Z = window.Z2H, h = Z.h, esc = Z.esc;
  const NS = 'http://www.w3.org/2000/svg';
  const PCOL = { blue: '#4f8cff', green: '#34d399', amber: '#fbbf24', red: '#fb5a73', violet: '#a98bff', cyan: '#22d3ee', pink: '#ff6bb0' };
  const TYPE_NAME = { pc: 'Computer', laptop: 'Laptop', server: 'Server', switch: 'Switch (Layer 2)', l3switch: 'Layer 3 switch', router: 'Router', firewall: 'Firewall', ap: 'Wireless access point', wlc: 'Wireless LAN controller', cloud: 'Cloud / internet', phone: 'IP phone', controller: 'Controller', user: 'Person', db: 'Database', box: 'Concept' };
  const TYPE_INFO = {
    pc: 'An end device. It sends and receives data for the user.', laptop: 'An end device, usually connected by Wi-Fi.', server: 'A computer that offers a service (web pages, DNS, files) to other devices.',
    switch: 'Connects devices in the same network. It forwards frames using MAC addresses.', l3switch: 'A switch that can also route between VLANs using IP addresses.', router: 'Connects different networks and forwards packets using IP addresses.',
    firewall: 'Filters traffic using security rules and blocks what is not allowed.', ap: 'Gives wireless devices a connection to the wired network.', wlc: 'Manages many access points from one place.',
    cloud: 'A network or service that we do not manage ourselves, such as the internet.', phone: 'A voice device that gets power and data from the switch.', controller: 'Central software that manages many network devices.',
    user: 'A person using the network.', db: 'Stores data for applications.', box: 'An idea or a process in this diagram.',
  };

  /* ---- device icons, drawn around (0,0), roughly 64 x 56 ---- */
  const ICON = {
    pc: () => '<rect class="f" x="-24" y="-26" width="48" height="33" rx="5"/><rect class="scr" x="-19" y="-21" width="38" height="23" rx="2"/><path class="s" d="M-6 7v9h12V7 M-15 17h30"/><circle class="led" cx="0" cy="-9" r="3"/>',
    laptop: () => '<rect class="f" x="-22" y="-26" width="44" height="30" rx="4"/><rect class="scr" x="-18" y="-22" width="36" height="22" rx="2"/><path class="f" d="M-32 8h64l-5 10h-54z"/><path class="s" d="M-8 13h16"/>',
    server: () => [-27, -9, 9].map((y, i) => `<rect class="f" x="-25" y="${y}" width="50" height="16" rx="3.5"/><circle class="led" cx="-17" cy="${y + 8}" r="2.4"/><path class="s" d="M-8 ${y + 8}h22"/>`).join(''),
    switch: () => '<rect class="f" x="-33" y="-15" width="66" height="30" rx="6"/><path class="s" d="M-22 -4h14 M-12 -8l4 4-4 4 M22 -4h-14 M12 -8l-4 4 4 4"/>' + [-22, -10, 2, 14].map((x) => `<rect class="port" x="${x}" y="4" width="8" height="6" rx="1.5"/>`).join(''),
    l3switch: () => ICON.switch() + '<circle class="badge" cx="29" cy="-16" r="9"/><text class="bt" x="29" y="-12.6" text-anchor="middle">L3</text>',
    router: () => '<circle class="f" cx="0" cy="0" r="27"/><path class="s" d="M0 -17v34 M-17 0h34 M-4 -13l4 -4 4 4 M-4 13l4 4 4 -4 M-13 -4l-4 4 4 4 M13 -4l4 4 -4 4"/>',
    firewall: () => '<rect class="f" x="-30" y="-24" width="60" height="48" rx="5"/><path class="s" d="M-30 -8h60 M-30 8h60 M-10 -24v16 M10 -8v16 M-10 8v16 M-20 -8v16 M20 8v16 M0 -8v16"/><path class="flame" d="M0 -20c3 4 7 6 7 11a7 7 0 0 1-14 0c0-2 1-4 3-5 0 2 1 3 2 3 0-3-1-5 2-9z" transform="translate(0 10) scale(.5)"/>',
    ap: () => '<path class="f" d="M-26 12a26 24 0 0 1 52 0z"/><path class="s" d="M-14 -12a20 20 0 0 1 28 0 M-22 -20a32 32 0 0 1 44 0 M-6 -4a9 9 0 0 1 12 0"/><circle class="led" cx="0" cy="6" r="2.6"/><rect class="f" x="-30" y="12" width="60" height="8" rx="4"/>',
    wlc: () => '<rect class="f" x="-28" y="-14" width="56" height="34" rx="6"/><path class="s" d="M-16 -4a14 14 0 0 1 20 0 M-12 1a8 8 0 0 1 12 0 M12 -2h10 M12 4h10 M12 10h10"/><circle class="led" cx="-8" cy="8" r="2.6"/><path class="s" d="M0 -14v-9 M-8 -23h16"/>',
    cloud: () => '<path class="f" d="M-22 16a13 13 0 0 1-1-26 18 18 0 0 1 34-5 15 15 0 0 1 8 31z"/>',
    phone: () => '<rect class="f" x="-17" y="-27" width="34" height="54" rx="8"/><rect class="scr" x="-12" y="-21" width="24" height="17" rx="3"/>' + [[-7, 4], [0, 4], [7, 4], [-7, 11], [0, 11], [7, 11], [-7, 18], [0, 18], [7, 18]].map(([x, y]) => `<circle class="led" cx="${x}" cy="${y}" r="1.7"/>`).join(''),
    controller: () => '<rect class="f" x="-30" y="-22" width="60" height="44" rx="10"/><circle class="s" cx="0" cy="0" r="9"/><path class="s" d="M0 -16v7 M0 9v7 M-16 0h7 M9 0h7 M-11 -11l5 5 M11 11l-5 -5 M11 -11l-5 5 M-11 11l5 -5"/><circle class="led" cx="0" cy="0" r="3"/>',
    user: () => '<circle class="f" cx="0" cy="-12" r="11"/><path class="f" d="M-22 24a22 19 0 0 1 44 0z"/>',
    db: () => '<path class="f" d="M-22 -18v34c0 6 10 10 22 10s22-4 22-10v-34"/><ellipse class="f" cx="0" cy="-18" rx="22" ry="9"/><path class="s" d="M-22 -4c0 6 10 10 22 10s22-4 22-10 M-22 9c0 6 10 10 22 10s22-4 22-10"/>',
  };
  const HALF = { pc: 28, laptop: 28, server: 28, switch: 18, l3switch: 18, router: 28, firewall: 26, ap: 28, wlc: 24, cloud: 24, phone: 28, controller: 24, user: 26, db: 30, box: 22 };

  /* ---- shared control bar ---- */
  Z.Anim = { PCOL, ICON };
  Z.Anim.controls = function (api, titles) {
    const speedSel = h('select', { class: 'sp', 'aria-label': 'Animation speed', onchange: (e) => api.speed(parseFloat(e.target.value)) }, [0.5, 1, 1.5, 2].map((v) => h('option', { value: v, selected: v === 1 }, v + 'x')));
    const bPlay = h('button', { class: 'cb play', title: 'Play or pause (Space)', 'aria-label': 'Play', onclick: () => api.toggle() });
    const bRe = h('button', { class: 'cb', title: 'Restart', 'aria-label': 'Restart', onclick: () => api.restart(), html: Z.icon('refresh') });
    const bPrev = h('button', { class: 'cb', title: 'Previous step (Left arrow)', 'aria-label': 'Previous step', onclick: () => api.prev(), html: Z.icon('skipBack') });
    const bNext = h('button', { class: 'cb', title: 'Next step (Right arrow)', 'aria-label': 'Next step', onclick: () => api.next(), html: Z.icon('skipFwd') });
    const bar = h('div', { class: 'an-bar' }, h('i'));
    const pills = h('div', { class: 'an-pills' }, titles.map((t, i) => h('button', { class: 'pill', title: t, onclick: () => api.goto(i) }, String(i + 1))));
    const el = h('div', { class: 'an-ctrl' }, h('div', { class: 'cb-row' }, bRe, bPrev, bPlay, bNext, h('label', { class: 'sp-l' }, 'Speed', speedSel)), bar, pills);
    return {
      el,
      update(i, playing, n) {
        bPlay.innerHTML = Z.icon(playing ? 'pause' : 'play'); bPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play'); bPlay.classList.toggle('on', playing);
        bar.firstChild.style.width = (n > 1 ? 100 * Math.max(0, i) / (n - 1) : 0) + '%';
        Z.$$('.pill', pills).forEach((p, k) => { p.classList.toggle('cur', k === i); p.classList.toggle('past', k < i); });
        bPrev.disabled = i <= 0; bNext.disabled = i >= n - 1;
      },
    };
  };

  /* ---- the scene player ---- */
  Z.Anim.mount = function (host, scene, opts) {
    opts = opts || {}; const uid = 'an' + Math.random().toString(36).slice(2, 7);
    const nodes = scene.nodes, steps = scene.steps, N = steps.length, byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const st = { i: -1, t: 0, running: false, auto: false, speed: 1, sel: null, pk: [], raf: 0, last: 0, tabs: {}, marks: {}, lastTables: {} };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const linkKey = (a, b) => [a, b].sort().join('|');

    /* DOM skeleton */
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 800 400'); svg.setAttribute('class', 'an-svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', scene.title || 'Network diagram');
    svg.innerHTML = `<defs><linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--node-fill-a)"/><stop offset="1" style="stop-color:var(--node-fill-b)"/></linearGradient><filter id="${uid}s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".35"/></filter></defs><g class="gridbg">${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 60} 0V400"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 60}H800"/>`).join('')}</g><g class="layer-links"></g><g class="layer-nodes"></g><g class="layer-say"></g><g class="layer-pkts"></g>`;
    const gLinks = svg.querySelector('.layer-links'), gNodes = svg.querySelector('.layer-nodes'), gSay = svg.querySelector('.layer-say'), gPk = svg.querySelector('.layer-pkts');
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || gLinks).append(e); return e; };

    const linkEls = {};
    (scene.links || []).forEach((l) => {
      const a = byId[l[0]], b = byId[l[1]]; if (!a || !b) return;
      const g = mk('g', { class: 'lk' }); const ln = mk('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }, g); const flow = mk('line', { class: 'flow', x1: a.x, y1: a.y, x2: b.x, y2: b.y }, g);
      const x = mk('g', { class: 'xmark', transform: `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})` }, g); mk('circle', { r: 11 }, x); mk('path', { d: 'M-4.5 -4.500l9 9M4.500 -4.500l-9 9' }, x);
      if (l[2]) { const tx = (a.x + b.x) / 2, ty = (a.y + b.y) / 2 - 10; const w = String(l[2]).length * 5.6 + 12; const lg = mk('g', { class: 'lklbl', transform: `translate(${tx} ${ty})` }, g); mk('rect', { x: -w / 2, y: -8, width: w, height: 15, rx: 7 }, lg); const t = mk('text', { y: 3, 'text-anchor': 'middle' }, lg); t.textContent = l[2]; }
      linkEls[linkKey(l[0], l[1])] = g;
    });

    const nodeEls = {};
    nodes.forEach((n) => {
      const g = mk('g', { class: 'n n-' + n.type, transform: `translate(${n.x} ${n.y})`, tabindex: 0, role: 'button', 'aria-label': (n.label || n.id) + ', ' + (TYPE_NAME[n.type] || '') }, gNodes);
      const ic = mk('g', { class: 'ic', filter: `url(#${uid}s)` }, g);
      if (n.type === 'box') {
        const w = n.w || 120; ic.innerHTML = `<rect class="f" x="${-w / 2}" y="-20" width="${w}" height="40" rx="12"/>`;
        const t = mk('text', { class: 'lbl in', y: 5, 'text-anchor': 'middle' }, g); t.textContent = n.label;
        if (n.sub) { const s = mk('text', { class: 'sub', y: 37, 'text-anchor': 'middle' }, g); s.textContent = n.sub; }
      } else {
        ic.innerHTML = (ICON[n.type] || ICON.pc)();
        const y0 = (HALF[n.type] || 28) + 14;
        const t = mk('text', { class: 'lbl', y: y0, 'text-anchor': 'middle' }, g); t.textContent = n.label;
        if (n.sub) { const s = mk('text', { class: 'sub', y: y0 + 14, 'text-anchor': 'middle' }, g); s.textContent = n.sub; }
      }
      const pick = () => select(st.sel === n.id ? null : n.id);
      g.addEventListener('click', pick); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      nodeEls[n.id] = g;
    });
    // paint the shape fill gradient and stroke through CSS using the uid gradient
    svg.style.setProperty('--ng', `url(#${uid}g)`);

    const elText = h('p', { class: 'an-text' }), elTitle = h('div', { class: 'an-st' }), elHdr = h('div', { class: 'an-hdr' }), elInsp = h('div', { class: 'an-insp' });
    const elTables = h('div', { class: 'an-tables' });
    const ctrl = Z.Anim.controls({
      toggle: () => (st.running && st.auto ? pause() : play()), restart: () => { st.auto = true; goto(0, true); }, prev: () => goto(Math.max(0, st.i - 1), true, false), next: () => goto(Math.min(N - 1, st.i + 1), true, false), goto: (i) => goto(i, true, false),
      speed: (v) => { st.speed = v; },
    }, steps.map((s) => s.title));

    const root = h('div', { class: 'an', tabindex: 0, 'aria-label': 'Animated diagram. Press Space to play, arrow keys to step.' },
      h('div', { class: 'an-head' }, h('b', null, scene.title || 'Animated diagram'), h('span', { class: 'an-hint' }, h('span', { html: Z.icon('mouse') }), 'Click any device to inspect it')),
      h('div', { class: 'an-main' }, h('div', { class: 'an-stage' }, svg), h('aside', { class: 'an-side' }, elTitle, elText, elHdr, elInsp)),
      elTables, ctrl.el);
    host.innerHTML = ''; host.append(root);
    root.addEventListener('keydown', (e) => {
      if (e.target.closest('select,input,textarea')) return;
      if (e.key === ' ' && !e.target.closest('.n')) { e.preventDefault(); ctrl_toggle(); } else if (e.key === 'ArrowRight') { goto(Math.min(N - 1, st.i + 1), true, false); } else if (e.key === 'ArrowLeft') { goto(Math.max(0, st.i - 1), true, false); }
    });
    const ctrl_toggle = () => (st.running && st.auto ? pause() : play());

    /* ---- state helpers ---- */
    function cum(i) { // cumulative tables and marks up to step i
      const tables = {}, marks = {};
      for (let k = 0; k <= i; k++) { const s = steps[k]; Object.keys(s.tables || {}).forEach((id) => { tables[id] = s.tables[id]; }); (s.mark || []).forEach((m) => { marks[linkKey(m[0], m[1])] = m[2]; }); }
      return { tables, marks };
    }
    function select(id) {
      st.sel = id; Object.keys(nodeEls).forEach((k) => nodeEls[k].classList.toggle('sel', k === id));
      elInsp.innerHTML = '';
      if (!id) return; const n = byId[id];
      const tbl = cum(st.i).tables[id];
      elInsp.append(h('div', { class: 'insp-h' }, h('b', null, n.label), h('span', { class: 'chip plain' }, TYPE_NAME[n.type] || n.type), n.sub ? h('code', null, n.sub) : null),
        h('p', null, n.info || TYPE_INFO[n.type] || ''),
        tbl ? tableEl(n, tbl, false) : null);
    }
    function tableEl(n, t, fresh, newRows) {
      return h('div', { class: 'an-tbl' + (fresh ? ' fresh' : '') }, h('div', { class: 'tt' }, h('b', null, n.label), ' ', t.title || 'Table'),
        h('table', null, h('thead', null, h('tr', null, t.head.map((c) => h('th', null, c)))), h('tbody', null, t.rows.map((r, ri) => h('tr', { class: newRows && newRows[ri] ? 'new' : '' }, r.map((c) => h('td', null, String(c))))))));
    }
    function render() {
      const s = steps[st.i], c = cum(st.i);
      elTitle.innerHTML = st.i < 0 ? '<span>Ready</span>' : `<span>Step ${st.i + 1} of ${N}</span> ${esc(s.title)}`;
      elText.textContent = st.i < 0 ? 'Press Play to watch it happen, or use the step buttons to go at your own pace. Click any device to see what it does.' : s.text;
      elHdr.innerHTML = '';
      if (s && s.hdr) elHdr.append(h('div', { class: 'hdr-t' }, h('span', { html: Z.icon('layers') }), s.hdr.title || 'Header'), h('dl', null, s.hdr.fields.map((f) => [h('dt', null, f[0]), h('dd', null, String(f[1]))])));
      nodes.forEach((n) => { nodeEls[n.id].classList.toggle('focus', !!(s && (s.focus || []).includes(n.id))); });
      Object.keys(linkEls).forEach((k) => { linkEls[k].classList.remove('m-ok', 'm-blocked', 'm-hot'); if (c.marks[k]) linkEls[k].classList.add('m-' + c.marks[k]); });
      gSay.innerHTML = '';
      if (s && s.say) Object.keys(s.say).forEach((id) => { const n = byId[id]; if (!n) return; const txt = String(s.say[id]); const w = txt.length * 6.3 + 22; const y = n.y - (HALF[n.type] || 28) - 30;
        const g = mk('g', { class: 'say', transform: `translate(${Math.max(w / 2 + 6, Math.min(800 - w / 2 - 6, n.x))} ${Math.max(18, y)})` }, gSay); mk('rect', { x: -w / 2, y: -13, width: w, height: 24, rx: 12 }, g); mk('path', { class: 'tail', d: 'M-5 11l5 7 5-7z' }, g); const t = mk('text', { y: 4, 'text-anchor': 'middle' }, g); t.textContent = txt; });
      // tables panel
      const prev = st.lastTables, now = c.tables; elTables.innerHTML = '';
      Object.keys(now).forEach((id) => { const t = now[id], p = prev[id]; const changed = !p || JSON.stringify(p.rows) !== JSON.stringify(t.rows); const newRows = t.rows.map((r) => !p || !p.rows.some((q) => JSON.stringify(q) === JSON.stringify(r))); elTables.append(tableEl(byId[id], t, changed, changed ? newRows : null)); });
      elTables.hidden = !Object.keys(now).length; st.lastTables = JSON.parse(JSON.stringify(now));
      if (st.sel) select(st.sel);
      ctrl.update(st.i, st.running && st.auto, N);
    }

    /* ---- packets ---- */
    const HOP = 760, HOLD0 = 900;
    function holdFor(s) { return Math.max(HOLD0, Math.min(5200, 900 + String(s.text).length * 16)); }
    function buildPackets(s) {
      st.pk.forEach((p) => p.g.remove()); st.pk = []; gPk.innerHTML = '';
      (s.pkts || []).forEach((p) => {
        const pts = p.path.map((id) => byId[id]).filter(Boolean); if (pts.length < 2) return;
        const col = PCOL[p.color] || PCOL.blue; const g = mk('g', { class: 'pkt' + (p.drop ? ' drop' : ''), opacity: 0 }, gPk);
        const w = Math.max(40, String(p.label).length * 5.9 + 16);
        g.innerHTML = `<rect class="pbody" x="-9" y="-6.500" width="18" height="13" rx="3" fill="${col}"/><path d="M-9 -6.500l9 7 9-7" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.200"/><g class="plab" transform="translate(0 -20)"><rect x="${-w / 2}" y="-9" width="${w}" height="17" rx="8.500" fill="${col}"/><text y="3.300" text-anchor="middle">${esc(p.label)}</text></g>`;
        st.pk.push({ g, pts, delay: (p.delay || 0) * 1000, drop: !!p.drop, done: false, touched: {} });
      });
    }
    const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    function placePackets(t) {
      const sp = reduce ? 0.001 : 1;
      let allDone = true;
      st.pk.forEach((p) => {
        const hops = p.pts.length - 1, lt = t - p.delay;
        if (lt < 0) { p.g.setAttribute('opacity', 0); allDone = false; return; }
        const total = hops * HOP, k = Math.min(hops - 1, Math.floor(lt / HOP)), f = Math.min(1, (lt - k * HOP) / HOP);
        const a = p.pts[k], b = p.pts[k + 1], e = ease(f);
        const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e;
        let op = 1; if (lt >= total) { const fade = (lt - total) / 450; op = p.drop ? 1 : Math.max(0, 1 - fade); } else if (lt < 150) op = lt / 150;
        p.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); p.g.setAttribute('opacity', op.toFixed(2));
        for (let q = 1; q <= Math.min(hops, k + (f > .85 ? 1 : 0)); q++) { const id = p.pts[q].id; if (!p.touched[q]) { p.touched[q] = 1; const el = nodeEls[id]; if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 500); } } }
        if (lt >= total) { if (p.drop && !p.xdone) { p.xdone = 1; p.g.classList.add('dead'); } } else allDone = false;
        if (lt < total + 500) allDone = false;
      });
      return allDone;
    }
    function stepDuration(s) { let d = 0; (s.pkts || []).forEach((p) => { d = Math.max(d, (p.delay || 0) * 1000 + (p.path.length - 1) * HOP + 500); }); return d; }

    /* ---- playback ---- */
    function tick(ts) {
      if (!st.running) { st.raf = 0; return; }
      if (!st.last) st.last = ts; const dt = Math.min(80, ts - st.last) * st.speed; st.last = ts; st.t += dt;
      const s = steps[st.i]; if (s) {
        placePackets(st.t); const move = stepDuration(s);
        if (st.t >= move + holdFor(s) / (st.auto ? 1 : 99)) {
          if (st.auto && st.i < N - 1) { goto(st.i + 1, true, true); return; }
          st.running = false; st.auto = false; ctrl.update(st.i, false, N); st.raf = 0; return;
        }
      }
      st.raf = requestAnimationFrame(tick);
    }
    function start() { st.last = 0; if (!st.raf) st.raf = requestAnimationFrame(tick); }
    function goto(i, run, keepAuto) {
      st.i = i; st.t = 0; st.running = !!run; if (keepAuto !== true) st.auto = keepAuto === false ? false : st.auto; if (i < 0) { st.auto = false; }
      render(); buildPackets(steps[i] || {});
      if (steps[i]) placePackets(0);
      if (run) start();
      ctrl.update(st.i, st.running && st.auto, N);
    }
    function play() {
      if (st.i >= N - 1 && !st.running) { st.auto = true; goto(0, true, true); return; }
      st.auto = true; st.running = true; if (st.i < 0) goto(0, true, true); else start(); ctrl.update(st.i, true, N);
    }
    function pause() { st.running = false; st.auto = false; ctrl.update(st.i, false, N); }

    const api = { play, pause, goto: (i) => goto(i, true, false), destroy() { st.running = false; cancelAnimationFrame(st.raf); } };
    if (opts.static) { root.classList.add('static'); ctrl.el.hidden = true; goto(0, false); } else { goto(-1, false); ctrl.update(-1, false, N); }
    if (!opts.manual && 'IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (!es[0].isIntersecting && st.running) pause(); }, { threshold: 0.05 }); io.observe(root); }
    return api;
  };
})();
