/* Interactive visualizations, part 1: core helpers, addressing, routing and switching.
   Each visualizer is CCNA.viz.types[name](spec) -> {title, el}. Specs come from explanations
   or concept modules, e.g. {type:'subnet', ip:'10.10.13.214', prefix:29}. */
(function () {
  const CCNA = window.CCNA; const { h, esc } = CCNA;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = (CCNA.viz = { types: {} });

  /* ---------- helpers ---------- */
  const STYLE_KEYS = new Set(['fill', 'stroke', 'stroke-width', 'opacity', 'stroke-dasharray', 'font-size', 'font-weight']);
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(NS, tag); let style = '';
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null) continue;
      if (STYLE_KEYS.has(k) && String(v).includes('var(')) style += `${k}:${v};`;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') style += v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    if (style) el.setAttribute('style', style);
    kids.flat().forEach((c) => c && el.append(c));
    return el;
  }
  V.s = s;
  V.svg = (w, hgt, label) => s('svg', { viewBox: `0 0 ${w} ${hgt}`, role: 'img', 'aria-label': label || 'diagram' });
  V.wait = (ms) => new Promise((r) => setTimeout(r, reduce() ? Math.min(ms, 60) : ms));
  V.text = (x, y, t, o) => s('text', Object.assign({ x, y, 'text-anchor': 'middle', 'font-size': 13 }, o || {}), t);
  /* Device icons, drawn schematically. */
  V.device = function (kind, x, y, label, o) {
    o = o || {}; const g = s('g', { transform: `translate(${x},${y})`, class: 'fade' });
    const col = o.color || 'var(--blue)';
    if (kind === 'router') {
      g.append(s('ellipse', { cx: 0, cy: 0, rx: 26, ry: 17, fill: 'var(--surface)', stroke: col, 'stroke-width': 2.2 }));
      g.append(s('path', { d: 'M-12 -3 l7 -5 M-12 -3 l7 4 M12 3 l-7 -4 M12 3 l-7 5 M-12 -3h11 M12 3h-11', stroke: col, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }));
    } else if (kind === 'switch' || kind === 'l3switch') {
      g.append(s('rect', { x: -28, y: -15, width: 56, height: 30, rx: 5, fill: 'var(--surface)', stroke: col, 'stroke-width': 2.2 }));
      g.append(s('path', { d: 'M-16 -5h26 l-5 -4 M16 5h-26 l5 4', stroke: col, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      if (kind === 'l3switch') g.append(s('circle', { cx: 21, cy: -8, r: 4, fill: col }));
    } else if (kind === 'pc') {
      g.append(s('rect', { x: -16, y: -14, width: 32, height: 21, rx: 3, fill: 'var(--surface)', stroke: o.color || 'var(--ink-2)', 'stroke-width': 2 }));
      g.append(s('path', { d: 'M-7 12h14 M0 7v5', stroke: o.color || 'var(--ink-2)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
    } else if (kind === 'server') {
      g.append(s('rect', { x: -14, y: -20, width: 28, height: 40, rx: 3, fill: 'var(--surface)', stroke: o.color || 'var(--ink-2)', 'stroke-width': 2 }));
      g.append(s('path', { d: 'M-8 -10h16 M-8 -2h16 M-8 6h16', stroke: o.color || 'var(--ink-2)', 'stroke-width': 1.6 }));
    } else if (kind === 'cloud') {
      g.append(s('path', { d: 'M-30 10 a12 12 0 0 1 4 -23 a16 16 0 0 1 30 -4 a13 13 0 0 1 24 10 a11 11 0 0 1 -3 17z', fill: 'var(--surface-2)', stroke: 'var(--line-strong)', 'stroke-width': 2 }));
    } else if (kind === 'ap') {
      g.append(s('circle', { cx: 0, cy: 4, r: 9, fill: 'var(--surface)', stroke: col, 'stroke-width': 2 }));
      g.append(s('path', { d: 'M-12 -8 a16 16 0 0 1 24 0 M-7 -3 a9 9 0 0 1 14 0', stroke: col, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }));
    } else if (kind === 'wlc') {
      g.append(s('rect', { x: -30, y: -13, width: 60, height: 26, rx: 4, fill: 'var(--surface)', stroke: col, 'stroke-width': 2.2 }));
      g.append(V.text(0, 4.5, 'WLC', { 'font-size': 12, 'font-weight': 700, fill: col }));
    } else if (kind === 'firewall') {
      g.append(s('rect', { x: -20, y: -17, width: 40, height: 34, rx: 3, fill: 'var(--surface)', stroke: 'var(--red)', 'stroke-width': 2 }));
      g.append(s('path', { d: 'M-20 -6h40 M-20 5h40 M-6 -17v11 M8 -6v11 M-6 5v12', stroke: 'var(--red)', 'stroke-width': 1.5 }));
    }
    if (label) g.append(V.text(0, (kind === 'server' ? 36 : kind === 'cloud' ? 6 : 34), label, { 'font-size': 12.5, 'font-weight': 700 }));
    if (o.sub) g.append(V.text(0, (kind === 'server' ? 50 : 48), o.sub, { 'font-size': 11, fill: 'var(--muted)', class: 'mono' }));
    return g;
  };
  V.link = (x1, y1, x2, y2, o) => s('line', Object.assign({ x1, y1, x2, y2, stroke: 'var(--line-strong)', 'stroke-width': 2.5, class: 'fade' }, o || {}));
  /* Move a packet glyph from (x1,y1) to (x2,y2). */
  V.packet = async function (svg, x1, y1, x2, y2, o) {
    o = o || {}; const dur = reduce() ? 60 : o.dur || 900;
    const g = s('g', { class: 'pktg' });
    const w = Math.max(30, (o.label || '').length * 7 + 12);
    g.append(s('rect', { x: -w / 2, y: -10, width: w, height: 20, rx: 5, fill: o.color || 'var(--amber)', stroke: 'var(--surface)', 'stroke-width': 1.5 }));
    if (o.label) g.append(V.text(0, 4.5, o.label, { 'font-size': 11, 'font-weight': 700, fill: '#fff' }));
    if (o.tag) { g.append(s('rect', { x: w / 2 - 2, y: -10, width: 34, height: 20, rx: 4, fill: 'var(--ink)' })); g.append(V.text(w / 2 + 15, 4, o.tag, { 'font-size': 10, fill: 'var(--bg)', 'font-weight': 700 })); }
    svg.append(g);
    const t0 = performance.now();
    await new Promise((res) => {
      function step(t) {
        const k = Math.min(1, (t - t0) / dur); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        g.setAttribute('transform', `translate(${x1 + (x2 - x1) * e},${y1 + (y2 - y1) * e})`);
        if (k < 1) requestAnimationFrame(step); else res();
      }
      requestAnimationFrame(step);
    });
    if (!o.keep) g.remove();
    return g;
  };
  /* Standard frame around a visualizer */
  V.frame = function (title, opts) {
    opts = opts || {};
    const ctrls = h('div', { class: 'ctrls' });
    const body = h('div', { class: 'viz-body' });
    const cap = h('div', { class: 'viz-caption', 'aria-live': 'polite' }, opts.caption || '');
    const el = h('figure', { class: 'viz', style: 'margin:14px 0' }, h('div', { class: 'viz-head' }, h('h4', null, title), ctrls), body, cap);
    return { el, ctrls, body, cap, say: (t) => { cap.innerHTML = t; } };
  };
  V.btn = (label, fn, cls) => { const b = h('button', { class: 'btn small ' + (cls || ''), type: 'button' }, label); b.onclick = fn; return b; };
  V.render = function (spec) {
    if (!spec || !V.types[spec.type]) return null;
    try { return V.types[spec.type](spec); } catch (e) { console.error('viz failed', spec, e); return h('div', { class: 'flag-note' }, `Diagram "${spec.type}" could not be drawn.`); }
  };
  /* sequenced runner: prevents overlapping animations */
  V.runner = function () { let token = 0; return { start() { return ++token; }, live(t) { return t === token; } }; };

  /* ---------- IPv4 math ---------- */
  const ip2n = (ip) => ip.split('.').reduce((a, o) => (a * 256) + (+o), 0) >>> 0;
  const n2ip = (n) => [24, 16, 8, 0].map((b) => (n >>> b) & 255).join('.');
  const maskN = (p) => (p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);
  V.ip2n = ip2n; V.n2ip = n2ip; V.maskN = maskN;
  V.inPrefix = (ip, net, p) => ((ip2n(ip) & maskN(p)) >>> 0) === ((ip2n(net) & maskN(p)) >>> 0);
  V.subnetFacts = function (ip, p) {
    const n = ip2n(ip), m = maskN(p), net = (n & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0;
    const hosts = p >= 31 ? (p === 31 ? 2 : 1) : Math.pow(2, 32 - p) - 2;
    return { mask: n2ip(m), wildcard: n2ip(~m >>> 0), net: n2ip(net), bc: n2ip(bc), first: p >= 31 ? n2ip(net) : n2ip(net + 1), last: p >= 31 ? n2ip(bc) : n2ip(bc - 1), hosts, block: Math.pow(2, (32 - p) % 8 || 8) };
  };

  /* ---------- subnet: binary view with movable prefix ---------- */
  V.types.subnet = function (spec) {
    const F = V.frame('Subnet explorer: network bits versus host bits');
    let ip = spec.ip || '192.168.1.130', p = spec.prefix != null ? +spec.prefix : 26;
    const ipIn = h('input', { type: 'text', value: ip, 'aria-label': 'IPv4 address', style: 'width:140px' });
    const pIn = h('input', { type: 'range', min: 0, max: 32, value: p, 'aria-label': 'Prefix length' });
    const pLab = h('b', { class: 'mono' }, '/' + p);
    F.ctrls.append(ipIn, pIn, pLab, V.btn('Animate', animate));
    const bits = h('div', { class: 'bits' }); const facts = h('div', { class: 'subnet-facts' }); const blocks = h('div', { class: 'blocks', 'aria-hidden': 'true' }); const blkCap = h('div', { class: 'muted', style: 'font-size:.85rem;margin-top:6px' });
    F.body.append(bits, facts, blocks, blkCap);
    function valid(x) { return /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(x) && x.split('.').every((o) => +o <= 255); }
    function draw(flipAt) {
      bits.innerHTML = '';
      const n = ip2n(ip);
      for (let o = 0; o < 4; o++) {
        const row = h('div', { class: 'bitrow' }); const oct = (n >>> (24 - 8 * o)) & 255;
        for (let b = 0; b < 8; b++) {
          const i = o * 8 + b; const v = (oct >> (7 - b)) & 1;
          row.append(h('span', { class: 'bit ' + (i < p ? 'n' : 'h') + (flipAt === i ? ' flip' : ''), title: i < p ? 'network bit' : 'host bit' }, String(v)));
        }
        bits.append(h('div', { class: 'octet' }, row, h('span', { class: 'dec' }, String(oct))));
      }
      const f = V.subnetFacts(ip, p);
      facts.innerHTML = '';
      [['Prefix / mask', `/${p} = ${f.mask}`], ['Wildcard mask', f.wildcard], ['Network address', f.net], ['Broadcast address', f.bc], ['Usable host range', p >= 31 ? (p === 31 ? `${f.first} – ${f.last} (RFC 3021 point-to-point)` : `${f.first} (host route)`) : `${f.first} – ${f.last}`], ['Usable hosts', p >= 31 ? String(f.hosts) : `2^${32 - p} − 2 = ${f.hosts.toLocaleString()}`]]
        .forEach(([k, v]) => facts.append(h('div', { class: 'fact' }, h('div', { class: 'k' }, k), h('div', { class: 'v' }, v))));
      // blocks within the "interesting" octet
      blocks.innerHTML = ''; blkCap.textContent = '';
      if (p > 0 && p < 32) {
        const oi = Math.min(3, Math.floor(p / 8 === 4 ? 3 : (p % 8 === 0 ? p / 8 - 1 : Math.floor(p / 8))));
        const inOct = p - oi * 8; const count = Math.pow(2, inOct); const size = 256 / count;
        const val = (n >>> (24 - 8 * oi)) & 255;
        if (count <= 64) {
          for (let k = 0; k < count; k++) blocks.append(h('div', { class: k * size <= val && val < (k + 1) * size ? 'hit' : '' }, count <= 16 ? String(k * size) : ''));
          blkCap.textContent = `Octet ${oi + 1} is split into ${count} block${count > 1 ? 's' : ''} of ${size}. ${ip} falls in the block starting at ${Math.floor(val / size) * size}.`;
        } else blkCap.textContent = `Octet ${oi + 1} is split into ${count} blocks of ${size}; ${ip} falls in the block starting at ${Math.floor(val / size) * size}.`;
      }
      pLab.textContent = '/' + p;
      F.say(`<b>Rule:</b> network address = IP AND mask (host bits all 0). Broadcast = host bits all 1. Block size in the interesting octet = 256 − ${f.mask.split('.').find((o) => +o < 255) || 255} = ${f.block}.`);
    }
    async function animate() {
      const target = p; const start = target <= 8 ? 0 : target <= 16 ? 8 : target <= 24 ? 16 : 24;
      for (let k = start; k <= target; k++) { p = k; pIn.value = k; draw(k - 1); await V.wait(180); }
    }
    ipIn.addEventListener('change', () => { if (valid(ipIn.value.trim())) { ip = ipIn.value.trim(); draw(); } else CCNA.toast('Enter a valid IPv4 address'); });
    pIn.addEventListener('input', () => { p = +pIn.value; draw(); });
    draw();
    return F.el;
  };

  /* ---------- lpm: routing-table lookup ---------- */
  V.types.lpm = function (spec) {
    const F = V.frame('Routing table lookup: longest prefix match');
    const routes = (spec.routes || []).map((r) => { const [net, pl] = r.p.split('/'); return Object.assign({ net, pl: +pl }, r); });
    let dest = spec.dest || '10.10.13.10';
    const dIn = h('input', { type: 'text', value: dest, 'aria-label': 'Destination IP', style: 'width:140px' });
    F.ctrls.append(h('span', { class: 'muted', style: 'font-size:.85rem' }, 'Destination'), dIn, V.btn('Run lookup', run, 'primary'));
    const tbl = h('table', { class: 'rt' }, h('thead', null, h('tr', null, ['Code', 'Prefix', '[AD/metric]', 'Next hop / interface', 'Match?'].map((t) => h('th', null, t)))));
    const tb = h('tbody'); tbl.append(tb);
    const rows = routes.map((r) => { const res = h('td'); const tr = h('tr', null, h('td', null, r.c || ''), h('td', null, r.p), h('td', null, r.ad != null ? `[${r.ad}/${r.m != null ? r.m : 0}]` : ''), h('td', null, [r.via ? 'via ' + r.via : '', r.i || ''].filter(Boolean).join(', ')), res); tb.append(tr); return { tr, res, r }; });
    F.body.append(h('div', { class: 'table-wrap' }, tbl));
    const R = V.runner();
    async function run() {
      dest = dIn.value.trim(); const t = R.start();
      rows.forEach((x) => { x.tr.className = ''; x.res.textContent = ''; });
      F.say(`Comparing <b>${esc(dest)}</b> against every entry. A route matches when the destination's first <i>n</i> bits equal the route's first <i>n</i> bits.`);
      const matches = [];
      for (const x of rows) {
        if (!R.live(t)) return;
        x.tr.className = 'scan'; await V.wait(420);
        const ok = V.inPrefix(dest, x.r.net, x.r.pl);
        x.tr.className = ok ? 'match' : 'nomatch'; x.res.textContent = ok ? `yes, /${x.r.pl}` : 'no';
        if (ok) matches.push(x);
      }
      await V.wait(300);
      if (!matches.length) { F.say('No route matches and there is no default route, so the router drops the packet (and may send ICMP unreachable).'); return; }
      matches.sort((a, b) => b.r.pl - a.r.pl || (a.r.ad ?? 0) - (b.r.ad ?? 0) || (a.r.m ?? 0) - (b.r.m ?? 0));
      const win = matches[0]; win.tr.className = 'win';
      const tie = matches.filter((m) => m.r.pl === win.r.pl);
      F.say(`<b>${matches.length}</b> matching route${matches.length > 1 ? 's' : ''}. The most specific is <b>${esc(win.r.p)}</b>` + (tie.length > 1 ? ` — several share /${win.r.pl}, so the lower administrative distance, then metric, decides.` : '.') + ` The packet leaves ${win.r.via ? 'via ' + esc(win.r.via) : ''} ${esc(win.r.i || '')}.`);
    }
    if (spec.auto) setTimeout(run, 400); else F.say('Press <b>Run lookup</b> to watch the router compare the destination with each route.');
    return F.el;
  };

  /* ---------- ad: administrative distance tie-break ---------- */
  const ADS = [['Connected', 0], ['Static', 1], ['eBGP', 20], ['EIGRP (internal)', 90], ['OSPF', 110], ['IS-IS', 115], ['RIP', 120], ['EIGRP (external)', 170], ['iBGP', 200], ['Unknown / unusable', 255]];
  V.types.ad = function (spec) {
    const F = V.frame('Same prefix from several sources: administrative distance decides');
    const on = new Set(spec.sources || ['OSPF', 'RIP', 'EIGRP (internal)']);
    const list = h('div', { class: 'checks-inline' });
    const out = h('div', { style: 'margin-top:12px' });
    ADS.forEach(([n, ad]) => { const c = h('input', { type: 'checkbox', checked: on.has(n) }); c.onchange = () => { c.checked ? on.add(n) : on.delete(n); draw(); }; list.append(h('label', null, c, `${n} (${ad})`)); });
    if (spec.floating) { const c = h('input', { type: 'checkbox' }); c.onchange = () => { c.checked ? on.add('Static (floating, AD ' + spec.floating + ')') : on.delete('Static (floating, AD ' + spec.floating + ')'); draw(); }; list.append(h('label', null, c, `Floating static (${spec.floating})`)); }
    F.body.append(h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:.9rem' }, `Tick the sources that know the same prefix${spec.prefix ? ' ' + spec.prefix : ''}:`), list, out);
    function draw() {
      const arr = [...on].map((n) => [n, n.startsWith('Static (floating') ? +spec.floating : (ADS.find((a) => a[0] === n) || [0, 999])[1]]).sort((a, b) => a[1] - b[1]);
      out.innerHTML = '';
      if (!arr.length) { F.say('No source selected.'); return; }
      const t = h('table', { class: 'rt' }, h('tbody', null, arr.map(([n, ad], i) => h('tr', { class: i === 0 ? 'win' : 'nomatch' }, h('td', null, n), h('td', null, `AD ${ad}`), h('td', null, i === 0 ? 'installed in the routing table' : 'kept as backup (not installed)')))));
      out.append(t);
      F.say(`Lower AD = more trusted. <b>${arr[0][0]}</b> wins. AD only matters between routes to the <b>same prefix length</b>; a longer prefix always wins first.`);
    }
    draw(); return F.el;
  };

  /* ---------- floating static failover ---------- */
  V.types.floating = function (spec) {
    const F = V.frame('Floating static route: backup that appears only on failure');
    const primary = spec.primary || { name: 'Primary (static, AD 1)', ad: 1, via: '10.0.0.2' };
    const backup = spec.backup || { name: 'Backup (static, AD 5)', ad: 5, via: '10.0.1.2' };
    const svg = V.svg(640, 220, 'Router with primary and backup paths');
    svg.append(V.device('router', 90, 110, 'R1'), V.device('router', 330, 50, 'Primary next hop', { sub: primary.via }), V.device('router', 330, 175, 'Backup next hop', { sub: backup.via }), V.device('cloud', 560, 110, 'Destination'));
    const l1 = V.link(116, 100, 304, 55), l2 = V.link(116, 120, 304, 172, { 'stroke-dasharray': '6 6' }), l3 = V.link(356, 55, 525, 105), l4 = V.link(356, 172, 525, 118);
    svg.prepend(l1, l2, l3, l4);
    let up = true; const tbl = h('table', { class: 'rt' });
    F.body.append(svg, tbl);
    function draw() {
      l1.setAttribute('style', up ? 'stroke:var(--green);stroke-width:3' : 'stroke:var(--red);stroke-dasharray:4 5;stroke-width:3');
      l2.setAttribute('style', !up ? 'stroke:var(--green);stroke-width:3' : 'stroke:var(--line-strong);stroke-width:2.5;stroke-dasharray:6 6');
      tbl.innerHTML = '';
      tbl.append(h('tbody', null,
        h('tr', { class: up ? 'win' : 'nomatch' }, h('td', null, primary.name), h('td', null, `via ${primary.via}`), h('td', null, up ? 'in routing table' : 'removed: next hop unreachable')),
        h('tr', { class: up ? 'nomatch' : 'win' }, h('td', null, backup.name), h('td', null, `via ${backup.via}`), h('td', null, up ? 'waiting (higher AD)' : 'installed now'))));
      F.say(up ? `Both routes point at the same prefix. The lower AD (${primary.ad}) wins, so the backup with AD ${backup.ad} stays out of the table.` : `The primary path failed, so its route is withdrawn and the floating route with AD ${backup.ad} is installed automatically.`);
    }
    F.ctrls.append(V.btn('Fail / restore primary link', () => { up = !up; draw(); }, 'primary'));
    draw(); return F.el;
  };

  /* ---------- switching: MAC learning, flooding, forwarding ---------- */
  V.types.switching = function (spec) {
    const F = V.frame('How a switch learns MAC addresses and forwards frames');
    const svg = V.svg(640, 270, 'Switch with four hosts');
    const hosts = [['PC-A', 'AAAA', 80, 60, 'Gi0/1'], ['PC-B', 'BBBB', 80, 210, 'Gi0/2'], ['PC-C', 'CCCC', 560, 60, 'Gi0/3'], ['PC-D', 'DDDD', 560, 210, 'Gi0/4']];
    hosts.forEach(([n, mac, x, y, port]) => { svg.append(V.link(x, y, 320, 135)); svg.append(V.device('pc', x, y, n, { sub: mac + ' · ' + port })); });
    svg.append(V.device('switch', 320, 135, 'SW1'));
    const table = {}; const tbl = h('table', { class: 'rt' });
    F.body.append(svg, h('h4', { style: 'margin:8px 0 4px' }, 'MAC address table'), tbl);
    const R = V.runner();
    function drawTable(hl) { tbl.innerHTML = ''; tbl.append(h('thead', null, h('tr', null, h('th', null, 'MAC'), h('th', null, 'Port')))); const tb = h('tbody'); Object.entries(table).forEach(([m, p]) => tb.append(h('tr', { class: m === hl ? 'match' : '' }, h('td', null, m), h('td', null, p)))); if (!Object.keys(table).length) tb.append(h('tr', null, h('td', { colspan: 2, class: 'muted' }, 'empty — the switch has learned nothing yet'))); tbl.append(tb); }
    async function send(si, di) {
      const t = R.start(); const src = hosts[si]; const bcast = di < 0; const dst = bcast ? null : hosts[di];
      const label = bcast ? 'FFFF' : dst[1];
      await V.packet(svg, src[2], src[3], 320, 135, { label: `${src[1]}→${label}` }); if (!R.live(t)) return;
      const learned = !table[src[1]]; table[src[1]] = src[4]; drawTable(src[1]);
      const known = !bcast && table[dst[1]];
      F.say(`${learned ? `Learned <b>${src[1]}</b> on ${src[4]} from the <b>source</b> address. ` : ''}` + (bcast ? 'Broadcast: flooded out every port except the one it arrived on.' : known ? `Destination ${dst[1]} is in the table on ${table[dst[1]]}: <b>forwarded</b> out that port only.` : `Destination ${dst[1]} is unknown: <b>flooded</b> out every port except ${src[4]} (unknown unicast).`));
      const outs = known ? [hosts.find((x) => x[4] === table[dst[1]])] : hosts.filter((x) => x !== src);
      await Promise.all(outs.map((o) => V.packet(svg, 320, 135, o[2], o[3], { label: `${src[1]}→${label}`, color: known ? 'var(--green)' : 'var(--amber)' })));
    }
    F.ctrls.append(V.btn('A → C', () => send(0, 2)), V.btn('C → A', () => send(2, 0)), V.btn('B → A', () => send(1, 0)), V.btn('D broadcasts', () => send(3, -1)), V.btn('Clear table', () => { for (const k in table) delete table[k]; drawTable(); F.say('Table cleared (like after a reload or aging timeout of 300 s).'); }));
    drawTable(); F.say('Send frames in order: <b>A → C</b> first (flooded), then <b>C → A</b> (forwarded, because A was learned).');
    return F.el;
  };

  /* ---------- vlan: logical separation + 802.1Q tagging ---------- */
  V.types.vlan = function (spec) {
    const F = V.frame('VLANs: separate broadcast domains across a trunk');
    const native = spec.native || 1;
    const svg = V.svg(660, 280, 'Two switches joined by an 802.1Q trunk');
    const C = { 10: 'var(--blue)', 20: 'var(--aqua)', [native]: 'var(--muted)' };
    const pcs = [['PC1', 10, 70, 70, 'SW1'], ['PC2', 20, 70, 210, 'SW1'], ['PC3', 10, 590, 70, 'SW2'], ['PC4', 20, 590, 210, 'SW2']];
    svg.append(V.link(230, 140, 430, 140, { 'stroke-width': 5, stroke: 'var(--ink-2)' }));
    svg.append(V.text(330, 128, '802.1Q trunk', { 'font-size': 12, fill: 'var(--muted)' }), V.text(330, 165, `native VLAN ${native} (untagged)`, { 'font-size': 11, fill: 'var(--muted)' }));
    pcs.forEach(([n, vl, x, y, sw]) => { const sx = sw === 'SW1' ? 230 : 430; svg.append(V.link(x, y, sx, 140, { stroke: C[vl], 'stroke-width': 3 })); svg.append(V.device('pc', x, y, n, { color: C[vl], sub: `VLAN ${vl} · access` })); });
    svg.append(V.device('switch', 230, 140, 'SW1'), V.device('switch', 430, 140, 'SW2'));
    F.body.append(svg);
    const R = V.runner();
    async function bcast(i) {
      const t = R.start(); const [n, vl, x, y, sw] = pcs[i]; const sx = sw === 'SW1' ? 230 : 430, ox = sw === 'SW1' ? 430 : 230;
      F.say(`${n} sends a broadcast. The access port accepts it <b>untagged</b> and the switch assigns it to VLAN ${vl}.`);
      await V.packet(svg, x, y, sx, 140, { label: 'bcast', color: C[vl] }); if (!R.live(t)) return;
      const same = pcs.filter((p) => p[1] === vl && p !== pcs[i]);
      const local = same.filter((p) => p[4] === sw);
      F.say(`On the trunk the frame carries a 4-byte 802.1Q tag with <b>VLAN ID ${vl}</b>${vl === native ? ' — except this is the native VLAN, so it travels <b>untagged</b>' : ''}. Ports in other VLANs never see it.`);
      await Promise.all([V.packet(svg, sx, 140, ox, 140, { label: 'bcast', color: C[vl], tag: vl === native ? null : 'VID ' + vl }), ...local.map((p) => V.packet(svg, sx, 140, p[2], p[3], { label: 'bcast', color: C[vl] }))]);
      if (!R.live(t)) return;
      const far = same.filter((p) => p[4] !== sw);
      await Promise.all(far.map((p) => V.packet(svg, ox, 140, p[2], p[3], { label: 'bcast', color: C[vl] })));
      F.say(`SW2 reads the tag, strips it, and delivers the frame only to VLAN ${vl} access ports. ${n} and the VLAN ${vl === 10 ? 20 : 10} PCs are in <b>different broadcast domains</b>: to talk they need a router or Layer 3 switch.`);
    }
    F.ctrls.append(V.btn('PC1 broadcasts (VLAN 10)', () => bcast(0)), V.btn('PC2 broadcasts (VLAN 20)', () => bcast(1)));
    F.say('Each colour is a VLAN. Send a broadcast and watch where it is allowed to go.');
    return F.el;
  };

  /* ---------- stp: root election and port roles ---------- */
  V.types.stp = function (spec) {
    const F = V.frame('Spanning Tree: electing the root and choosing port roles');
    const B = (spec.bridges || [{ n: 'SW1', p: 32769, mac: '0019.aaaa.0001' }, { n: 'SW2', p: 32769, mac: '0019.aaaa.0002' }, { n: 'SW3', p: 24577, mac: '0019.aaaa.0003' }]).map((b, i) => Object.assign({ i }, b));
    const ring = B.length === 2 ? [[0, 1, 4]] : B.map((_, i) => [i, (i + 1) % B.length, 4]);
    const L = (spec.links || (B.length === 3 ? [[0, 1, 4], [1, 2, 4], [0, 2, 4]] : ring)).map(([a, b, c], k) => ({ a, b, c, k }));
    const pos = spec.pos || (B.length === 2 ? [[140, 160], [500, 160]] : B.length === 3 ? [[140, 70], [500, 70], [320, 250]] : [[140, 70], [500, 70], [500, 260], [140, 260]]);
    const svg = V.svg(640, 320, 'Switched topology with redundant links');
    const linkEls = L.map((l) => { const [x1, y1] = pos[l.a], [x2, y2] = pos[l.b]; const e = V.link(x1, y1, x2, y2, { 'stroke-width': 3 }); svg.append(e); svg.append(V.text((x1 + x2) / 2, (y1 + y2) / 2 - 8, `cost ${l.c}`, { 'font-size': 11, fill: 'var(--muted)' })); return e; });
    const portLabels = [];
    B.forEach((b, i) => svg.append(V.device('switch', pos[i][0], pos[i][1], b.n, { sub: `${b.p} · ${b.mac.slice(-4)}` })));
    F.body.append(svg);
    const macN = (b) => parseInt(b.mac.replace(/[.:\-]/g, ''), 16); const cmp = (x, y) => x.p - y.p || macN(x) - macN(y);
    // compute
    const root = B.slice().sort(cmp)[0];
    const dist = B.map(() => Infinity); dist[root.i] = 0;
    for (let k = 0; k < B.length; k++) L.forEach((l) => { if (dist[l.a] + l.c < dist[l.b]) dist[l.b] = dist[l.a] + l.c; if (dist[l.b] + l.c < dist[l.a]) dist[l.a] = dist[l.b] + l.c; });
    const rootPort = {}; // switch -> link
    B.forEach((b) => {
      if (b === root) return;
      const cands = L.filter((l) => l.a === b.i || l.b === b.i).map((l) => { const o = l.a === b.i ? l.b : l.a; return { l, cost: dist[o] + l.c, nb: B[o] }; }).sort((x, y) => x.cost - y.cost || cmp(x.nb, y.nb) || x.l.k - y.l.k);
      rootPort[b.i] = cands[0].l;
    });
    const desig = {}; // link -> switch index
    L.forEach((l) => { const ca = dist[l.a], cb = dist[l.b]; desig[l.k] = ca < cb || (ca === cb && cmp(B[l.a], B[l.b]) < 0) ? l.a : l.b; });
    function mark(x, y, txt, col) { const g = s('g', { class: 'fade' }); g.append(s('rect', { x: x - 14, y: y - 10, width: 28, height: 19, rx: 5, fill: col })); g.append(V.text(x, y + 4.5, txt, { 'font-size': 10.5, 'font-weight': 700, fill: '#fff' })); svg.append(g); portLabels.push(g); }
    const near = (i, l, f) => { const o = l.a === i ? l.b : l.a; return [pos[i][0] + (pos[o][0] - pos[i][0]) * f, pos[i][1] + (pos[o][1] - pos[i][1]) * f]; };
    let step = 0;
    const steps = [
      () => { F.say('Every switch starts by claiming to be root and sends BPDUs with its <b>bridge ID</b> = priority (+VLAN ID with extended system ID) + MAC address.'); },
      () => { F.say(`<b>Step 1 — root bridge:</b> lowest bridge ID wins. Compare priority first, then MAC. <b>${root.n}</b> (${root.p}, ${root.mac}) becomes root. All its ports are designated.`); mark(pos[root.i][0] + 52, pos[root.i][1] - 22, 'ROOT', 'var(--green)'); },
      () => { Object.entries(rootPort).forEach(([i, l]) => { const [x, y] = near(+i, l, 0.34); mark(x, y, 'RP', 'var(--blue)'); }); F.say('<b>Step 2 — root ports:</b> each non-root switch picks the port with the lowest total cost to the root. Ties: lowest neighbour bridge ID, then lowest neighbour port ID.'); },
      () => { L.forEach((l) => { const d = desig[l.k]; const [x, y] = near(d, l, 0.34); if (rootPort[d] !== l) mark(x, y, 'DP', 'var(--aqua)'); }); F.say('<b>Step 3 — designated ports:</b> on every segment, the switch with the lowest cost to root (then lowest bridge ID) owns the designated port, which forwards.'); },
      () => { L.forEach((l, k) => { [l.a, l.b].forEach((i) => { if (rootPort[i] === l || desig[l.k] === i) return; const [x, y] = near(i, l, 0.34); mark(x, y, 'BLK', 'var(--red)'); linkEls[k].setAttribute('style', 'stroke:var(--red);stroke-dasharray:5 6;stroke-width:3'); }); }); F.say('<b>Step 4 — everything else blocks</b> (an <i>alternate</i> port in RSTP). The loop is broken but the link stays ready as a backup.'); },
    ];
    function reset() { portLabels.splice(0).forEach((g) => g.remove()); linkEls.forEach((e) => e.setAttribute('style', 'stroke:var(--line-strong);stroke-width:3')); step = 0; steps[0](); }
    F.ctrls.append(V.btn('Next step', () => { if (step < steps.length - 1) steps[++step](); }, 'primary'), V.btn('Reset', reset));
    reset(); return F.el;
  };

  /* ---------- etherchannel: negotiation matrix ---------- */
  V.types.etherchannel = function (spec) {
    const F = V.frame('EtherChannel: will the bundle form?');
    const modes = ['on', 'active', 'passive', 'desirable', 'auto'];
    const a = h('select', { 'aria-label': 'SW1 mode' }, modes.map((m) => h('option', null, m))); const b = h('select', { 'aria-label': 'SW2 mode' }, modes.map((m) => h('option', null, m)));
    a.value = spec.a || 'active'; b.value = spec.b || 'passive';
    F.ctrls.append('SW1', a, 'SW2', b);
    const svg = V.svg(640, 200, 'Two switches with four parallel links');
    const lines = [0, 1, 2, 3].map((k) => { const y = 70 + k * 20; const l = V.link(150, y, 490, y, { 'stroke-width': 3 }); svg.append(l); return l; });
    const po = s('rect', { x: 190, y: 58, width: 260, height: 84, rx: 14, fill: 'none', stroke: 'var(--green)', 'stroke-width': 2.5, 'stroke-dasharray': '7 5', class: 'fade' });
    const poLab = V.text(320, 50, 'Port-channel 1 (one logical link)', { 'font-size': 12, 'font-weight': 700, fill: 'var(--green)' });
    svg.append(po, poLab, V.device('switch', 110, 100, 'SW1'), V.device('switch', 530, 100, 'SW2'));
    F.body.append(svg);
    function result(x, y) {
      const lacp = ['active', 'passive'], pagp = ['desirable', 'auto'];
      if (x === 'on' && y === 'on') return [true, 'Both <b>on</b>: bundled unconditionally with no negotiation protocol. Works, but a misconfiguration on one side is not detected.'];
      if (x === 'on' || y === 'on') return [false, '<b>on</b> sends no negotiation packets, so it only bundles with another <b>on</b>. The other side waits for LACP/PAgP that never comes.'];
      if ((lacp.includes(x) && pagp.includes(y)) || (pagp.includes(x) && lacp.includes(y))) return [false, 'One side speaks <b>LACP</b> (IEEE 802.3ad) and the other <b>PAgP</b> (Cisco). They cannot negotiate with each other.'];
      if (x === 'passive' && y === 'passive') return [false, 'Two <b>passive</b> LACP ports both wait for the other to start. Nobody sends first, so no bundle.'];
      if (x === 'auto' && y === 'auto') return [false, 'Two <b>auto</b> PAgP ports both wait. Nothing forms.'];
      return [true, `${lacp.includes(x) ? 'LACP' : 'PAgP'} negotiation succeeds: at least one side actively initiates (<b>${lacp.includes(x) ? 'active' : 'desirable'}</b>).`];
    }
    function draw() {
      const [ok, why] = result(a.value, b.value);
      po.style.opacity = ok ? 1 : 0; poLab.style.opacity = ok ? 1 : 0;
      lines.forEach((l, k) => l.setAttribute('style', ok ? 'stroke:var(--green);stroke-width:3' : k === 0 ? 'stroke:var(--line-strong);stroke-width:3' : 'stroke:var(--red);stroke-width:3;stroke-dasharray:4 6'));
      F.say((ok ? '<b>Channel forms.</b> ' : '<b>No channel.</b> ') + why + (ok ? ' Traffic is spread across members by a hash of MAC/IP/port fields; one flow always uses one link.' : ' STP would block the redundant links instead.'));
    }
    a.onchange = draw; b.onchange = draw; draw();
    return F.el;
  };

  /* ---------- arp ---------- */
  V.types.arp = function (spec) {
    const F = V.frame('ARP: finding the MAC address for an IPv4 address');
    const svg = V.svg(640, 220, 'ARP between hosts');
    svg.append(V.link(100, 110, 320, 110), V.link(320, 110, 540, 60), V.link(320, 110, 540, 170));
    svg.append(V.device('pc', 100, 110, 'Host A', { sub: '10.1.1.10' }), V.device('switch', 320, 110, 'SW'), V.device('pc', 540, 60, 'Host B', { sub: '10.1.1.20' }), V.device('pc', 540, 170, 'Host C', { sub: '10.1.1.30' }));
    F.body.append(svg);
    const R = V.runner();
    async function run() {
      const t = R.start();
      F.say('Host A wants to send to 10.1.1.20 (same subnet) but has no MAC for it. It broadcasts an <b>ARP request</b>: "Who has 10.1.1.20? Tell 10.1.1.10" to FFFF.FFFF.FFFF.');
      await V.packet(svg, 100, 110, 320, 110, { label: 'ARP req' }); if (!R.live(t)) return;
      await Promise.all([V.packet(svg, 320, 110, 540, 60, { label: 'ARP req' }), V.packet(svg, 320, 110, 540, 170, { label: 'ARP req' })]); if (!R.live(t)) return;
      F.say('Every host receives the broadcast; only Host B owns that IP. B replies with a <b>unicast ARP reply</b> containing its MAC.');
      await V.packet(svg, 540, 60, 320, 110, { label: 'ARP reply', color: 'var(--green)' }); await V.packet(svg, 320, 110, 100, 110, { label: 'ARP reply', color: 'var(--green)' });
      F.say('A caches 10.1.1.20 → B\'s MAC (<code>arp -a</code> / <code>show ip arp</code>). For a destination in <b>another</b> subnet, A ARPs for its <b>default gateway</b> instead.');
    }
    F.ctrls.append(V.btn('Run ARP', run, 'primary')); F.say('Press <b>Run ARP</b>.');
    return F.el;
  };
})();
