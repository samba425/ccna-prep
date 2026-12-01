/* Educational Cisco IOS command-line simulator (NOT a real Cisco device).
   Engine: createDevice, exec, prompt, help, complete, serialize.  Terminal UI: Z.CLI.mount.
   Pure data + functions so it can be unit tested without a browser. */
(function () {
  const Z = (window.Z2H = window.Z2H || {}), CLI = (Z.CLI = {});
  const U = (n) => n >>> 0;
  const ip2n = (s) => String(s).split('.').reduce((a, o) => a * 256 + Number(o), 0);
  const n2ip = (n) => [24, 16, 8, 0].map((s) => (U(n) >>> s) & 255).join('.');
  const okIp = (s) => /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(s) && s.split('.').every((x) => Number(x) <= 255);
  const m2p = (m) => { const b = U(ip2n(m)).toString(2).padStart(32, '0'); return /^1*0*$/.test(b) ? (b.indexOf('0') < 0 ? 32 : b.indexOf('0')) : -1; };
  const p2m = (p) => (p <= 0 ? 0 : U(0xFFFFFFFF << (32 - p)));
  const inNet = (ip, net, pre) => (U(ip) & p2m(pre)) === (U(net) & p2m(pre));
  const wcHit = (ip, net, wc) => (U(ip2n(ip)) & U(~ip2n(wc))) === (U(ip2n(net)) & U(~ip2n(wc)));
  const pad = (s, n) => String(s).padEnd(n, ' ');
  const INV = (tok, line) => '% Invalid input detected at \'^\' marker.';
  const FULL = { gi: 'GigabitEthernet', gig: 'GigabitEthernet', gigabitethernet: 'GigabitEthernet', fa: 'FastEthernet', fast: 'FastEthernet', fastethernet: 'FastEthernet', se: 'Serial', serial: 'Serial', lo: 'Loopback', loopback: 'Loopback', vl: 'Vlan', vlan: 'Vlan', po: 'Port-channel', 'port-channel': 'Port-channel', tu: 'Tunnel', tunnel: 'Tunnel', eth: 'Ethernet', e: 'Ethernet', g: 'GigabitEthernet', f: 'FastEthernet', s: 'Serial', te: 'TenGigabitEthernet' };
  const SHORT = (n) => n.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Serial', 'Se').replace('Loopback', 'Lo').replace('Port-channel', 'Po').replace('TenGigabitEthernet', 'Te');
  const PORTS = { www: 80, http: 80, https: 443, ssh: 22, telnet: 23, ftp: 21, 'ftp-data': 20, smtp: 25, domain: 53, pop3: 110, snmp: 161, tftp: 69, ntp: 123, syslog: 514, bootps: 67, bootpc: 68 };

  /* ---------------- device ---------------- */
  CLI.createDevice = function (def) {
    const d = {
      type: def.type || 'router', hostname: def.hostname || (def.type === 'switch' ? 'Switch' : 'Router'), mode: 'user', ctx: {}, history: [],
      interfaces: {}, order: [], vlans: { 1: { name: 'default' }, 1002: { name: 'fddi-default' }, 1003: { name: 'token-ring-default' }, 1004: { name: 'fddinet-default' }, 1005: { name: 'trnet-default' } },
      statics: [], ospf: null, dhcp: { pools: {}, excluded: [] }, acls: {}, nat: { inside: [], outside: [], rules: [], statics: [], pools: {} },
      lines: { con: { pw: '', login: false, sync: false, exec: '' }, vty: { pw: '', login: false, localLogin: false, transport: 'all', exec: '', acl: '' } },
      users: {}, enable: { pw: '', secret: '' }, banner: '', domain: '', ssh: { v2: false, keys: false }, pwEnc: false, routing: def.type !== 'switch', cdp: true, lldp: false, defaultGw: '', logging: [], ntp: [], stpMode: 'pvst', stpPrio: {}, portfast: false, minLen: 0, blockFor: '',
      peers: JSON.parse(JSON.stringify(def.peers || [])), saved: null, flags: {}, pings: {}, version: '15.2(4)M', modelName: def.type === 'switch' ? 'WS-C2960-24TT-L' : 'CISCO2911/K9', serial: 'FTX1234ABCD', noDomainLookup: false, mgmtVlan: 1,
    };
    (def.interfaces || []).forEach((i) => addIface(d, i));
    if (def.pre && def.pre.length) { d.mode = 'priv'; def.pre.forEach((l) => CLI.exec(d, l)); }
    d.mode = 'user'; d.ctx = {}; d.flags = {}; d.history = []; d.saved = def.saveConfig ? CLI.genConfig(d) : null;
    return d;
  };
  function addIface(d, i) {
    const name = typeof i === 'string' ? i : i.name; const o = typeof i === 'string' ? {} : i;
    d.interfaces[name] = Object.assign({ name, ip: '', mask: '', shutdown: d.type === 'router' && !/^(Loopback|Vlan)/.test(name), cabled: true, desc: '', speed: 'auto', duplex: 'auto', sw: d.type === 'switch' && /^(Fast|Gig|Ten)/.test(name), swmode: 'dynamic auto', vlan: 1, allowed: 'all', native: 1, nonegotiate: false, ps: { on: false, max: 1, viol: 'shutdown', sticky: false }, nat: '', aclIn: '', aclOut: '', helper: [], encap: '', cost: 0, prio: 1, ospfArea: null, ospfPid: null, ospfNet: '', ch: null, chMode: '', dhcp: false, bpduguard: false, portfast: false, cdp: true, stdby: null, voice: 0 }, o);
    if (!d.order.includes(name)) d.order.push(name);
    return d.interfaces[name];
  }
  CLI.addIface = addIface;
  const sortIfaces = (d) => d.order.slice();

  CLI.prompt = (d) => {
    const m = d.mode, h = d.hostname;
    return h + ({ user: '>', priv: '#', config: '(config)#', if: d.ctx.range ? '(config-if-range)#' : /\./.test((d.ctx.ifs || [''])[0]) ? '(config-subif)#' : '(config-if)#', line: '(config-line)#', vlan: '(config-vlan)#', ospf: '(config-router)#', dhcp: '(dhcp-config)#', acl: d.ctx.aclType === 'standard' ? '(config-std-nacl)#' : '(config-ext-nacl)#' }[m] || '#');
  };

  /* ---------------- interface name parsing ---------------- */
  function parseIf(d, tok, rest) {
    let t = String(tok || '') + (rest ? ' ' + rest : ''); t = t.replace(/\s+/g, '');
    const m = t.match(/^([a-zA-Z\-]+?)(\d[\d\/\.]*)$/); if (!m) return null;
    const pre = FULL[m[1].toLowerCase()]; if (!pre) return null; const name = pre + m[2];
    if (d.interfaces[name]) return name;
    if (/^(Loopback|Vlan|Port-channel|Tunnel)\d+$/.test(name)) { addIface(d, { name, shutdown: pre === 'Vlan' ? true : false, cabled: true }); return name; }
    const sub = name.match(/^(.+?)\.(\d+)$/);
    if (sub && d.interfaces[sub[1]] && d.type === 'router') { addIface(d, { name, shutdown: false, sub: sub[1] }); return name; }
    return null;
  }
  function rangeOf(d, text) {
    const parts = text.split(',').map((s) => s.trim()).filter(Boolean); const out = [];
    for (const p of parts) {
      const m = p.replace(/\s+/g, '').match(/^([a-zA-Z\-]+)(\d+\/)?(\d+)(?:-(?:[a-zA-Z\-]*\d+\/)?(\d+))?$/); if (!m) return null;
      const pre = FULL[m[1].toLowerCase()]; if (!pre) return null; const slot = m[2] || ''; const a = Number(m[3]), b = m[4] != null ? Number(m[4]) : a;
      for (let i = a; i <= b; i++) { const n = pre + slot + i; if (!d.interfaces[n]) return null; out.push(n); }
    }
    return out.length ? out : null;
  }

  /* ---------------- routing ---------------- */
  const ifUp = (i) => !i.shutdown && i.cabled !== false && (!i.sub || true);
  function lineUp(d, i) { if (i.shutdown) return false; if (i.sub) { const p = d.interfaces[i.sub]; return !!(p && !p.shutdown && p.cabled !== false && i.encap); } if (/^(Vlan|Loopback|Port-channel)/.test(i.name)) return true; return i.cabled !== false; }
  CLI.ospfNeighbors = function (d) {
    const out = []; if (!d.ospf) return out;
    d.peers.forEach((p) => {
      if (!p.ospf || !p.via) return; const i = d.interfaces[p.via]; if (!i || !i.ip || !lineUp(d, i) || d.ospf.passive.includes(i.name)) return;
      const pre = m2p(i.mask); if (!inNet(ip2n(p.ip), ip2n(i.ip), pre)) return;
      const cover = d.ospf.networks.find((n) => wcHit(i.ip, n.net, n.wc));
      const viaIf = i.ospfArea != null && i.ospfPid === d.ospf.pid;
      const area = viaIf ? i.ospfArea : cover ? cover.area : null;
      if (area == null || String(area) !== String(p.ospf.area)) return;
      out.push({ id: p.ospf.rid, addr: p.ip, iface: i.name, pri: 1, state: p.ospf.p2p ? 'FULL/  -' : 'FULL/DR', peer: p });
    });
    return out;
  };
  const ifCost = (i) => i.cost || (/^(Fast|Gig|Ten)/.test(i.name) ? 1 : 64);
  CLI.routes = function (d) {
    const r = [];
    Object.values(d.interfaces).forEach((i) => { if (i.ip && lineUp(d, i)) { const p = m2p(i.mask); r.push({ code: 'C', net: n2ip(U(ip2n(i.ip) & p2m(p))), pre: p, iface: i.name, ad: 0, metric: 0 }); r.push({ code: 'L', net: i.ip, pre: 32, iface: i.name, ad: 0, metric: 0 }); } });
    d.statics.forEach((s) => {
      let nhIface = s.iface || ''; let ok = true;
      if (s.nh) { const c = r.find((x) => x.code === 'C' && inNet(ip2n(s.nh), ip2n(x.net), x.pre)); if (!c) ok = false; else nhIface = c.iface; } else { const ii = d.interfaces[s.iface]; ok = !!(ii && lineUp(d, ii)); }
      if (ok) r.push({ code: 'S', net: s.net, pre: s.pre, nh: s.nh, iface: nhIface, ad: s.ad, metric: 0 });
    });
    CLI.ospfNeighbors(d).forEach((nb) => { (nb.peer.ospf.nets || []).forEach((cidr) => { const [n, pp] = cidr.split('/'); const pre = Number(pp); if (!r.some((x) => x.code === 'C' && x.net === n && x.pre === pre)) r.push({ code: 'O', net: n, pre, nh: nb.addr, iface: nb.iface, ad: 110, metric: ifCost(d.interfaces[nb.iface]) + (nb.peer.ospf.cost || 1) }); }); });
    return r;
  };
  CLI.lookup = function (d, ipS) {
    const ip = ip2n(ipS); let best = null;
    CLI.routes(d).forEach((r) => { if (r.code === 'L') { if (r.net === ipS) best = best && best.pre === 32 ? best : r; return; } if (!inNet(ip, ip2n(r.net), r.pre)) return; if (!best || r.pre > best.pre || (r.pre === best.pre && (r.ad < best.ad || (r.ad === best.ad && r.metric < best.metric)))) best = r; });
    return best;
  };
  /* returns {ok, ch: '!' | '.' | 'U'} for one echo */
  CLI.reach = function (d, dest, srcOverride) {
    if (!okIp(dest)) return { ch: '.', why: 'bad' };
    const own = Object.values(d.interfaces).find((i) => i.ip === dest && lineUp(d, i)); if (own) return { ch: '!', local: true };
    const r = CLI.lookup(d, dest); if (!r) return { ch: '.', why: 'noroute' };
    if (r.code === 'C' || (r.code === 'S' && !r.nh)) {
      const peer = d.peers.find((p) => p.ip === dest && p.via === r.iface && p.up !== false); return peer ? { ch: '!', peer, iface: r.iface } : { ch: '.', why: 'noarp', iface: r.iface };
    }
    const nh = d.peers.find((p) => p.ip === r.nh && p.up !== false && (p.via === r.iface || !p.via)); if (!nh) return { ch: '.', why: 'nonh', route: r };
    const i = d.interfaces[r.iface]; const srcNet = i && i.ip ? n2ip(U(ip2n(i.ip) & p2m(m2p(i.mask)))) + '/' + m2p(i.mask) : '';
    const reachesDest = nh.default || (nh.reaches || []).some((c) => { const [n, p] = c.split('/'); return inNet(ip2n(dest), ip2n(n), Number(p)); });
    if (!reachesDest) return { ch: 'U', why: 'unreach', route: r, peer: nh };
    const back = nh.back === undefined ? true : nh.back.some((c) => { const [n, p] = c.split('/'); return i && i.ip && inNet(ip2n(i.ip), ip2n(n), Number(p)); });
    return back ? { ch: '!', route: r, peer: nh, srcNet } : { ch: '.', why: 'noback', route: r, peer: nh };
  };
  /* ACL matching (for labs that test traffic) */
  const portNum = (t) => (PORTS[t] != null ? PORTS[t] : Number(t));
  function parseHostSpec(tok, i) { // returns [spec, nextIndex]
    if (tok[i] === 'any') return [{ any: true }, i + 1]; if (tok[i] === 'host') return [{ ip: ip2n(tok[i + 1]), wc: 0 }, i + 2];
    if (okIp(tok[i]) && okIp(tok[i + 1] || '')) return [{ ip: ip2n(tok[i]), wc: ip2n(tok[i + 1]) }, i + 2];
    if (okIp(tok[i])) return [{ ip: ip2n(tok[i]), wc: 0 }, i + 1]; return [null, i];
  }
  CLI.parseAclRule = function (text, std) {
    const t = text.trim().split(/\s+/); let i = 0; const seq = /^\d+$/.test(t[0]) && (t[1] === 'permit' || t[1] === 'deny') ? Number(t[i++]) : null;
    const action = t[i++]; if (!['permit', 'deny', 'remark'].includes(action)) return null;
    if (action === 'remark') return { action, text: t.slice(i).join(' '), seq };
    const r = { action, seq, raw: t.slice(i - 1).join(' ') };
    if (std) { const [s, j] = parseHostSpec(t, i); if (!s) return null; r.src = s; r.proto = 'ip'; return r; }
    r.proto = t[i++]; if (!['ip', 'tcp', 'udp', 'icmp', 'ospf', 'eigrp', 'gre', 'esp'].includes(r.proto)) return null;
    let [s, j] = parseHostSpec(t, i); if (!s) return null; r.src = s; i = j;
    if (['eq', 'gt', 'lt', 'neq'].includes(t[i]) && (r.proto === 'tcp' || r.proto === 'udp')) { r.sp = { op: t[i], p: portNum(t[i + 1]) }; i += 2; }
    [s, j] = parseHostSpec(t, i); if (!s) return null; r.dst = s; i = j;
    if (['eq', 'gt', 'lt', 'neq'].includes(t[i])) { r.dp = { op: t[i], p: portNum(t[i + 1]) }; i += 2; } else if (t[i] === 'range') { r.dp = { op: 'range', p: portNum(t[i + 1]), p2: portNum(t[i + 2]) }; i += 3; }
    return r;
  };
  const specHit = (s, ip) => s.any || (U(ip) & U(~s.wc)) === (U(s.ip) & U(~s.wc));
  const portHit = (c, p) => !c || (c.op === 'eq' ? p === c.p : c.op === 'gt' ? p > c.p : c.op === 'lt' ? p < c.p : c.op === 'neq' ? p !== c.p : p >= c.p && p <= c.p2);
  CLI.aclPermits = function (d, name, pkt) { // pkt {proto, src, dst, dport}
    const a = d.acls[name]; if (!a) return true;
    for (const r of a.rules) { if (r.action === 'remark') continue; const std = a.type === 'standard';
      if (!specHit(r.src, ip2n(pkt.src))) continue;
      if (!std) { if (r.proto !== 'ip' && r.proto !== pkt.proto) continue; if (!specHit(r.dst, ip2n(pkt.dst))) continue; if (r.dp && !portHit(r.dp, pkt.dport)) continue; }
      return r.action === 'permit'; }
    return false;
  };
  CLI.ifacePermits = (d, ifName, dir, pkt) => { const i = d.interfaces[ifName]; const acl = i && (dir === 'in' ? i.aclIn : i.aclOut); return !acl || CLI.aclPermits(d, acl, pkt); };

  /* ---------------- command registry ---------------- */
  const REG = [];
  function C(modes, pattern, help, fn, opt) {
    const toks = pattern.split(' ').map((w) => (w[0] === '<' ? { arg: true, name: w.replace(/[<>*?]/g, ''), rest: w.includes('*'), opt: w.endsWith('?>') } : { kw: w.toLowerCase() }));
    REG.push(Object.assign({ modes: modes.split(','), toks, help, fn, pattern }, opt || {}));
  }
  const MODEGROUP = { config: ['config', 'if', 'line', 'vlan', 'ospf', 'dhcp', 'acl'] };

  function matchCmd(cmd, typed) {
    const a = {}; let i = 0;
    for (; i < typed.length; i++) {
      const p = cmd.toks[i]; if (!p) { const last = cmd.toks[cmd.toks.length - 1]; if (last && last.rest) { a[last.name] = typed.slice(cmd.toks.length - 1).join(' '); i = typed.length; break; } return null; }
      if (p.rest) { a[p.name] = typed.slice(i).join(' '); i = typed.length; break; }
      if (p.arg) { a[p.name] = typed[i]; continue; }
      if (!p.kw.startsWith(typed[i].toLowerCase())) return null;
    }
    const need = cmd.toks.filter((t) => !(t.arg && t.opt)).length; let exact = 0; typed.forEach((t, k) => { if (cmd.toks[k] && cmd.toks[k].kw === t.toLowerCase()) exact++; });
    const consumed = Math.min(typed.length, cmd.toks.length);
    return { a, full: typed.length >= need, exact, n: consumed, cmd };
  }
  function candidates(d, typed) {
    const group = d.mode === 'user' ? ['user'] : d.mode === 'priv' ? ['priv', 'user'] : [d.mode, 'config'];
    const out = []; REG.forEach((cmd) => { const ok = cmd.modes.some((m) => group.includes(m)); if (!ok) return; if (cmd.router && d.type === 'switch' && cmd.router === 'only') return; if (cmd.sw && d.type !== 'switch') return; const m = matchCmd(cmd, typed); if (m) { m.prio = group.indexOf(cmd.modes.find((x) => group.includes(x))); out.push(m); } });
    return out;
  }
  function resolve(d, typed) {
    const cs = candidates(d, typed); if (!cs.length) return { err: INV() };
    const full = cs.filter((c) => c.full);
    const pool = full.length ? full : cs;
    const best = Math.max(...pool.map((c) => c.exact)); let top = pool.filter((c) => c.exact === best);
    const minPrio = Math.min(...top.map((c) => c.prio)); top = top.filter((c) => c.prio === minPrio);
    const kw = typed.map((t, k) => top.map((c) => (c.cmd.toks[k] && c.cmd.toks[k].kw) || '*'));
    const distinct = new Set(top.map((c) => c.cmd.toks.map((t) => t.kw || '*').slice(0, typed.length).join(' ')));
    if (distinct.size > 1 && !top.some((c) => c.exact === typed.length && c.full)) return { err: '% Ambiguous command:  "' + typed.join(' ') + '"' };
    if (!full.length) return { err: '% Incomplete command.' };
    top.sort((a, b) => b.n - a.n || a.cmd.toks.length - b.cmd.toks.length); return { m: top[0] };
  }

  /* ---------------- execute ---------------- */
  CLI.exec = function (d, line) {
    line = String(line).replace(/\s+$/, ''); if (!line.trim()) return '';
    d.history.push(line);
    if (line.trim().startsWith('!')) return '';
    let toks = line.trim().split(/\s+/), neg = false, doPrefix = false;
    if (toks[0].toLowerCase() === 'do' && d.mode !== 'user' && d.mode !== 'priv') { doPrefix = true; toks = toks.slice(1); if (!toks.length) return '% Incomplete command.'; }
    if (toks[0].toLowerCase() === 'no' && toks.length > 1 && 'no'.startsWith(toks[0].toLowerCase())) { neg = true; toks = toks.slice(1); }
    const saveMode = d.mode, saveCtx = d.ctx; let r;
    if (doPrefix) { d.mode = 'priv'; }
    r = resolve(d, toks);
    if (doPrefix) { d.mode = saveMode; d.ctx = saveCtx; }
    if (r.err) return r.err;
    const cmd = r.m.cmd; if (neg && !cmd.no) return INV();
    if (doPrefix) { d.mode = 'priv'; const o = cmd.fn(d, r.m.a, neg, toks); d.mode = saveMode; return o == null ? '' : o; }
    const out = cmd.fn(d, r.m.a, neg, toks); return out == null ? '' : out;
  };

  /* context help for "?" */
  CLI.help = function (d, text) {
    const endsSpace = /\s$/.test(text) || text === ''; const toks = text.trim() ? text.trim().split(/\s+/) : []; let neg = false;
    if (toks[0] === 'no') { neg = true; toks.shift(); }
    const prefix = endsSpace ? '' : toks.pop() || ''; const items = new Map();
    const doP = toks[0] === 'do' && d.mode !== 'priv' && d.mode !== 'user'; if (doP) toks.shift();
    const sm = d.mode; if (doP) d.mode = 'priv';
    if (!neg && toks.length && toks[0].length >= 2 && 'show'.startsWith(toks[0].toLowerCase())) { // show sub-commands come from the SH table
      const sub = toks.slice(1), its = new Map();
      SH.forEach((s) => {
        for (let i = 0; i < sub.length; i++) { const w = s.pat[i]; if (!w || w === '<rest*>') break; if (w[0] !== '<' && !w.startsWith(sub[i].toLowerCase())) return; }
        const nxt = s.pat[sub.length]; if (!nxt) { its.set('<cr>', ''); return; }
        if (nxt[0] !== '<' && prefix && !nxt.startsWith(prefix.toLowerCase())) return;
        its.set(nxt[0] === '<' ? '<' + nxt.replace(/[<>*?]/g, '') + '>' : nxt, '');
      });
      if (its.size) { if (!endsSpace && prefix) return [...its.keys()].join('  '); return [...its.keys()].sort((a, b) => (a === '<cr>') - (b === '<cr>') || a.localeCompare(b)).map((k) => '  ' + k).join('\n'); }
    }
    const cs = candidates(d, toks); d.mode = sm;
    cs.forEach((m) => { const nxt = m.cmd.toks[toks.length]; if (neg && !m.cmd.no) return; if (!nxt) { items.set('<cr>', ''); return; } const key = nxt.kw || '<' + nxt.name + '>'; if (nxt.kw && prefix && !nxt.kw.startsWith(prefix.toLowerCase())) return; if (!items.has(key)) items.set(key, m.cmd.help && m.cmd.toks.length === toks.length + 1 ? m.cmd.help : (nxt.kw ? '' : 'Value')); else if (!items.get(key) && m.cmd.toks.length === toks.length + 1) items.set(key, m.cmd.help); });
    if (!items.size) return '% Unrecognized command';
    if (!endsSpace && prefix) return [...items.keys()].join('  ');
    return [...items.entries()].sort(([a], [b]) => (a === '<cr>') - (b === '<cr>') || a.localeCompare(b)).map(([k, v]) => '  ' + pad(k, 18) + v).join('\n');
  };
  CLI.complete = function (d, text) {
    const m = text.match(/^(.*?)(\S*)$/); const head = m[1], last = m[2]; if (!last) return null;
    const toks = head.trim() ? head.trim().split(/\s+/) : []; const sm = d.mode; if (toks[0] === 'do') { toks.shift(); d.mode = 'priv'; }
    const neg = toks[0] === 'no'; if (neg) toks.shift(); const cs = candidates(d, toks); d.mode = sm; const set = new Set();
    cs.forEach((c) => { const t = c.cmd.toks[toks.length]; if (t && t.kw && t.kw.startsWith(last.toLowerCase())) set.add(t.kw); });
    return set.size === 1 ? head + [...set][0] + ' ' : null;
  };

  /* ---------------- mode helpers ---------------- */
  const setMode = (d, m, ctx) => { d.mode = m; d.ctx = ctx || {}; };
  const toConfig = (d) => { if (d.mode !== 'config') setMode(d, 'config'); };
  const curIfs = (d) => (d.ctx.ifs || []).map((n) => d.interfaces[n]);
  const hashFor = (s) => '$1$mERr$' + btoa(unescape(encodeURIComponent(s))).replace(/[^A-Za-z0-9]/g, '').slice(0, 22).padEnd(22, 'x');
  const t7 = (s) => Array.from(s).map((c, i) => ((c.charCodeAt(0) ^ (0x64 + i)) & 255).toString(16).toUpperCase().padStart(2, '0')).join('').padStart(12, '0').slice(0, 24);
  const needIf = (d) => (d.mode === 'if' ? null : INV());

  /* ---- navigation ---- */
  C('user', 'enable', 'Turn on privileged commands', (d) => { d.mode = 'priv'; d.flags.priv = true; });
  C('priv,user', 'disable', 'Turn off privileged commands', (d) => { d.mode = 'user'; });
  C('user,priv', 'exit', 'Exit from the EXEC', (d) => { if (d.mode === 'priv') d.mode = 'user'; return d.mode === 'user' ? '' : ''; });
  C('priv', 'configure terminal', 'Configure from the terminal', (d) => { setMode(d, 'config'); d.flags.config = true; return 'Enter configuration commands, one per line.  End with CNTL/Z.'; });
  C('priv', 'configure', 'Configuration', (d) => { setMode(d, 'config'); d.flags.config = true; return 'Configuring from terminal, memory, or network [terminal]? \nEnter configuration commands, one per line.  End with CNTL/Z.'; });
  C('config,if,line,vlan,ospf,dhcp,acl', 'exit', 'Exit from current mode', (d) => { if (d.mode === 'config') d.mode = 'priv'; else setMode(d, 'config'); });
  C('config,if,line,vlan,ospf,dhcp,acl', 'end', 'Return to privileged EXEC', (d) => setMode(d, 'priv'));
  C('priv', 'terminal <rest*>', 'Terminal settings', () => '');
  C('priv', 'clear <rest*>', 'Clear counters or tables', (d, a) => { if (/^ip nat tr/.test(a.rest)) { d.flags.natCleared = true; return ''; } return ''; });
  C('user,priv', 'ping <ip>', 'Send echo messages', (d, a) => doPing(d, a.ip));
  C('user,priv', 'traceroute <ip>', 'Trace route to destination', (d, a) => doTrace(d, a.ip));
  C('priv', 'copy running-config startup-config', 'Save the configuration', (d) => { d.saved = genConfig(d); d.flags.saved = true; return 'Destination filename [startup-config]?\nBuilding configuration...\n[OK]'; });
  C('priv', 'write memory', 'Save the configuration', (d) => { d.saved = genConfig(d); d.flags.saved = true; return 'Building configuration...\n[OK]'; });
  C('priv', 'write', 'Write running configuration to memory', (d) => { d.saved = genConfig(d); d.flags.saved = true; return 'Building configuration...\n[OK]'; });
  C('priv', 'erase startup-config', 'Erase the saved configuration', (d) => { d.saved = null; return 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]\n[OK]\nErase of nvram: complete'; });
  C('priv', 'reload', 'Halt and perform a cold restart', () => 'Reload is not simulated here. Use "copy running-config startup-config" to save your work.');
  C('priv', 'clock <rest*>', 'Manage the system clock', () => '');
  C('user,priv', 'show <rest*>', 'Show running system information', (d, a) => INV());

  function doPing(d, dest) {
    if (!okIp(dest)) return '% Unrecognized host or address, or protocol not running.';
    const res = [0, 1, 2, 3, 4].map(() => CLI.reach(d, dest)); const chars = res.map((r) => r.ch); const ok = chars.filter((c) => c === '!').length;
    const first = res[0]; if (first.ch === '!' && ok) d.pings[dest] = true; else d.pings[dest] = false;
    const rtt = first.local ? '1/1/1' : '1/' + (2 + (dest.charCodeAt(dest.length - 1) % 3)) + '/' + (4 + (dest.length % 3));
    return 'Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ' + dest + ', timeout is 2 seconds:\n' + chars.join('') + '\nSuccess rate is ' + Math.round(ok * 20) + ' percent (' + ok + '/5)' + (ok ? ', round-trip min/avg/max = ' + rtt + ' ms' : '');
  }
  function doTrace(d, dest) {
    if (!okIp(dest)) return '% Unrecognized host or address or protocol not running.';
    const r = CLI.reach(d, dest); const L = ['Type escape sequence to abort.', 'Tracing the route to ' + dest, 'VRF info: (vrf in name/id, vrf out name/id)'];
    const ms = (n) => (n % 3 + 1) + ' msec ' + (n % 2 + 1) + ' msec ' + (n % 4 + 1) + ' msec';
    if (r.ch === '.' && (r.why === 'noroute' || r.why === 'bad')) return L.concat(['  1  *  *  *', '  2  *  *  *', '  3  *  *  *']).join('\n');
    if (r.local) return L.concat(['  1 ' + dest + ' ' + ms(1)]).join('\n');
    if (r.peer && r.route) { L.push('  1 ' + r.peer.ip + ' ' + ms(2)); if (r.ch === '!' && r.peer.ip !== dest) L.push('  2 ' + dest + ' ' + ms(3)); else if (r.ch !== '!') L.push('  2  *  *  *'); return L.join('\n'); }
    if (r.ch === '!') return L.concat(['  1 ' + dest + ' ' + ms(1)]).join('\n'); return L.concat(['  1  *  *  *', '  2  *  *  *']).join('\n');
  }

  /* ---- global configuration ---- */
  C('config', 'hostname <name>', 'Set the system hostname', (d, a, n) => { d.hostname = n ? (d.type === 'switch' ? 'Switch' : 'Router') : a.name; }, { no: true });
  C('config', 'enable secret <pw>', 'Set the enable secret (hashed)', (d, a, n) => { d.enable.secret = n ? '' : a.pw.replace(/^\d\s/, ''); }, { no: true });
  C('config', 'enable secret <lvl> <pw>', 'Set the enable secret with encryption type', (d, a, n) => { d.enable.secret = n ? '' : a.pw; }, { no: true });
  C('config', 'enable password <pw>', 'Set the enable password (not hashed)', (d, a, n) => { d.enable.pw = n ? '' : a.pw; }, { no: true });
  C('config', 'service password-encryption', 'Encrypt plain passwords in the config', (d, a, n) => { d.pwEnc = !n; }, { no: true });
  C('config', 'banner motd <rest*>', 'Set the message of the day', (d, a, n) => { if (n) { d.banner = ''; return; } const t = a.rest; const dl = t[0]; const body = t.slice(1); const end = body.lastIndexOf(dl); d.banner = (end >= 0 ? body.slice(0, end) : body).trim(); if (!d.banner) return '% Incomplete command.'; }, { no: true });
  C('config', 'ip domain-name <name>', 'Set the default domain name', (d, a, n) => { d.domain = n ? '' : a.name; }, { no: true });
  C('config', 'ip domain-lookup', 'Enable DNS lookup', (d, a, n) => { d.noDomainLookup = !!n; }, { no: true });
  C('config', 'ip domain lookup', 'Enable DNS lookup', (d, a, n) => { d.noDomainLookup = !!n; }, { no: true });
  C('config', 'ip name-server <ip>', 'Specify a DNS server', (d, a, n) => { d.dns = n ? '' : a.ip; }, { no: true });
  C('config', 'ip host <name> <ip>', 'Add a static host entry', () => '', { no: true });
  C('config', 'username <u> secret <pw>', 'Create a local user (hashed password)', (d, a, n) => { if (n) delete d.users[a.u]; else d.users[a.u] = Object.assign(d.users[a.u] || { priv: 1 }, { secret: a.pw }); }, { no: true });
  C('config', 'username <u> password <pw>', 'Create a local user (plain password)', (d, a, n) => { if (n) delete d.users[a.u]; else d.users[a.u] = Object.assign(d.users[a.u] || { priv: 1 }, { pw: a.pw }); }, { no: true });
  C('config', 'username <u> privilege <lvl> secret <pw>', 'Create a local user with a privilege level', (d, a, n) => { if (n) delete d.users[a.u]; else d.users[a.u] = { priv: Number(a.lvl), secret: a.pw }; }, { no: true });
  C('config', 'username <u> privilege <lvl> password <pw>', 'Create a local user with a privilege level', (d, a, n) => { if (n) delete d.users[a.u]; else d.users[a.u] = { priv: Number(a.lvl), pw: a.pw }; }, { no: true });
  C('config', 'crypto key generate rsa <rest*?>', 'Generate RSA keys for SSH', (d, a) => { if (!d.domain) return '% Please define a domain-name first.'; d.ssh.keys = true; const bits = (a.rest || '').match(/modulus\s+(\d+)/); d.ssh.bits = bits ? Number(bits[1]) : 512; return 'The name for the keys will be: ' + d.hostname + '.' + d.domain + '\n% The key modulus size is ' + d.ssh.bits + ' bits\n% Generating ' + d.ssh.bits + ' bit RSA keys, keys will be non-exportable...\n[OK] (elapsed time was 1 seconds)'; });
  C('config', 'crypto key zeroize rsa', 'Remove RSA keys', (d) => { d.ssh.keys = false; return '% Keys to be removed are named ' + d.hostname + '.' + d.domain + '\n[OK]'; });
  C('config', 'ip ssh version <v>', 'Set the SSH version', (d, a, n) => { d.ssh.v2 = !n && a.v === '2'; return d.ssh.keys ? '' : 'Please create RSA keys (of at least 768 bits size) to enable SSH v2.'; }, { no: true });
  C('config', 'ip ssh <rest*>', 'SSH options', () => '', { no: true });
  C('config', 'security passwords min-length <n>', 'Minimum password length', (d, a, n) => { d.minLen = n ? 0 : Number(a.n); }, { no: true });
  C('config', 'login block-for <s> attempts <n> within <w>', 'Quiet mode after failed logins', (d, a, n) => { d.blockFor = n ? '' : 'login block-for ' + a.s + ' attempts ' + a.n + ' within ' + a.w; }, { no: true });
  C('config', 'ip routing', 'Enable IP routing', (d, a, n) => { d.routing = !n; }, { no: true });
  C('config', 'ip default-gateway <ip>', 'Set the default gateway (switch)', (d, a, n) => { d.defaultGw = n ? '' : a.ip; }, { no: true });
  C('config', 'cdp run', 'Enable CDP globally', (d, a, n) => { d.cdp = !n; }, { no: true });
  C('config', 'lldp run', 'Enable LLDP globally', (d, a, n) => { d.lldp = !n; }, { no: true });
  C('config', 'logging host <ip>', 'Send logs to a syslog server', (d, a, n) => { d.logging = n ? d.logging.filter((x) => x !== a.ip) : d.logging.concat(a.ip); }, { no: true });
  C('config', 'logging <rest*>', 'Logging options', () => '', { no: true });
  C('config', 'ntp server <ip>', 'Use an NTP server', (d, a, n) => { d.ntp = n ? d.ntp.filter((x) => x !== a.ip) : d.ntp.concat(a.ip); }, { no: true });
  C('config', 'ntp master <rest*?>', 'Act as an NTP master', (d, a, n) => { d.ntpMaster = !n; }, { no: true });
  C('config', 'snmp-server <rest*>', 'SNMP options', () => '', { no: true });
  C('config', 'service <rest*>', 'Service options', () => '', { no: true });
  C('config', 'spanning-tree mode <m>', 'Set the STP mode', (d, a, n) => { d.stpMode = n ? 'pvst' : a.m; }, { no: true, sw: true });
  C('config', 'spanning-tree vlan <v> priority <p>', 'Set the bridge priority', (d, a, n) => { d.stpPrio[a.v] = n ? 32768 : Number(a.p); if (!n && Number(a.p) % 4096) return '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440'; }, { no: true, sw: true });
  C('config', 'spanning-tree vlan <v> root <role>', 'Make this switch the root', (d, a, n) => { d.stpPrio[a.v] = n ? 32768 : a.role.startsWith('p') ? 24576 : 28672; }, { no: true, sw: true });
  C('config', 'spanning-tree portfast default', 'PortFast on all access ports', (d, a, n) => { d.portfast = !n; }, { no: true, sw: true });
  C('config', 'spanning-tree portfast bpduguard default', 'BPDU guard on PortFast ports', (d, a, n) => { d.bpduguardDefault = !n; }, { no: true, sw: true });
  C('config', 'spanning-tree <rest*>', 'Spanning tree options', () => '', { no: true, sw: true });
  C('config', 'errdisable recovery <rest*>', 'Err-disable recovery', () => '', { no: true });
  C('config', 'port-channel load-balance <m>', 'Load-balancing method', () => '', { no: true });
  C('config', 'ip dhcp snooping <rest*?>', 'DHCP snooping', (d, a, n) => { d.snoop = d.snoop || { on: false, vlans: [] }; if (!a.rest) d.snoop.on = !n; else if (/^vlan/.test(a.rest)) d.snoop.vlans.push(a.rest.replace('vlan ', '')); return ''; }, { no: true, sw: true });
  C('config', 'ip arp inspection <rest*>', 'Dynamic ARP inspection', (d, a, n) => { d.dai = !n; }, { no: true, sw: true });
  C('config', 'ip dhcp excluded-address <lo> <hi?>', 'Exclude addresses from the DHCP pools', (d, a, n) => { const r = a.hi ? a.lo + ' ' + a.hi : a.lo; if (!okIp(a.lo) || (a.hi && !okIp(a.hi))) return INV(); d.dhcp.excluded = n ? d.dhcp.excluded.filter((x) => x !== r) : d.dhcp.excluded.concat(r); }, { no: true });
  C('config', 'ip dhcp pool <name>', 'Configure a DHCP pool', (d, a, n) => { if (n) { delete d.dhcp.pools[a.name]; return; } d.dhcp.pools[a.name] = d.dhcp.pools[a.name] || { net: '', mask: '', gw: '', dns: '', lease: '1', domain: '' }; setMode(d, 'dhcp', { pool: a.name }); }, { no: true });
  C('config', 'ip dhcp <rest*>', 'DHCP options', () => '', { no: true });
  C('config', 'router ospf <pid>', 'Enable OSPF', (d, a, n) => { if (d.type === 'switch' && !d.routing) return INV(); if (n) { d.ospf = null; return; } d.ospf = d.ospf && d.ospf.pid === a.pid ? d.ospf : { pid: a.pid, rid: '', networks: [], passive: [], passiveDefault: false, defOrig: false, refbw: 100, maxPaths: 4 }; setMode(d, 'ospf'); }, { no: true, router: 1 });
  C('config', 'router <rest*>', 'Enable a routing process', () => '% Only OSPF is simulated in this trainer. Try "router ospf 1".', { no: true });
  C('config', 'ip route <net> <mask> <nh> <ad?>', 'Establish a static route', (d, a, n) => {
    if (!okIp(a.net) || !okIp(a.mask) || m2p(a.mask) < 0) return INV(); const pre = m2p(a.mask); const net = n2ip(U(ip2n(a.net) & p2m(pre)));
    const isIp = okIp(a.nh); const iface = isIp ? '' : parseIf(d, a.nh); if (!isIp && !iface) return INV();
    const ad = a.ad ? Number(a.ad) : 1; const same = (s) => s.net === net && s.pre === pre && s.nh === (isIp ? a.nh : '') && s.iface === iface;
    if (n) { d.statics = d.statics.filter((s) => !same(s)); return; } if (!d.statics.some(same)) d.statics.push({ net, pre, nh: isIp ? a.nh : '', iface, ad });
    if (d.type === 'switch' && !d.routing) return '';
  }, { no: true });
  C('config', 'ip nat pool <name> <lo> <hi> netmask <mask>', 'Define a NAT address pool', (d, a, n) => { if (n) { delete d.nat.pools[a.name]; return; } d.nat.pools[a.name] = { lo: a.lo, hi: a.hi, mask: a.mask }; }, { no: true });
  C('config', 'ip nat inside source list <acl> interface <if> overload', 'PAT using an interface address', (d, a, n) => { const ifn = parseIf(d, a.if); if (!ifn) return INV(); d.nat.rules = d.nat.rules.filter((r) => r.acl !== a.acl); if (!n) d.nat.rules.push({ acl: a.acl, iface: ifn, overload: true }); }, { no: true });
  C('config', 'ip nat inside source list <acl> pool <pool> overload', 'PAT using a pool', (d, a, n) => { d.nat.rules = d.nat.rules.filter((r) => r.acl !== a.acl); if (!n) d.nat.rules.push({ acl: a.acl, pool: a.pool, overload: true }); }, { no: true });
  C('config', 'ip nat inside source list <acl> pool <pool>', 'Dynamic NAT using a pool', (d, a, n) => { d.nat.rules = d.nat.rules.filter((r) => r.acl !== a.acl); if (!n) d.nat.rules.push({ acl: a.acl, pool: a.pool, overload: false }); }, { no: true });
  C('config', 'ip nat inside source static <local> <global>', 'Static NAT', (d, a, n) => { d.nat.statics = d.nat.statics.filter((s) => s.local !== a.local); if (!n) d.nat.statics.push({ local: a.local, global: a.global }); }, { no: true });
  C('config', 'vlan <id>', 'Create or edit a VLAN', (d, a, n) => { if (d.type !== 'switch') return INV(); const id = Number(a.id); if (!(id >= 1 && id <= 4094)) return '% Bad VLAN list - character #1 is a non-numeric or out of range.'; if (n) { delete d.vlans[id]; return; } if (id >= 1002 && id <= 1005) return '%Default VLAN ' + id + ' may not be modified.'; if (!d.vlans[id]) d.vlans[id] = { name: 'VLAN' + String(id).padStart(4, '0') }; setMode(d, 'vlan', { vlan: id }); }, { no: true, sw: true });
  C('vlan', 'name <n>', 'Name the VLAN', (d, a) => { d.vlans[d.ctx.vlan].name = a.n; });
  C('config', 'interface range <rest*>', 'Configure a range of interfaces', (d, a) => { const r = rangeOf(d, a.rest); if (!r) return INV(); setMode(d, 'if', { ifs: r, range: true }); });
  C('config', 'interface <name> <num?>', 'Select an interface', (d, a, n, toks) => { const nm = parseIf(d, a.name, a.num); if (!nm) return INV(); if (n) { if (/^(Loopback|Vlan|Port-channel)/.test(nm) || /\./.test(nm)) { delete d.interfaces[nm]; d.order = d.order.filter((x) => x !== nm); return ''; } return INV(); } setMode(d, 'if', { ifs: [nm] }); }, { no: true });
  C('config', 'line console 0', 'Console line', (d) => setMode(d, 'line', { line: 'con' }));
  C('config', 'line vty <a> <b?>', 'Virtual terminal lines', (d, a) => setMode(d, 'line', { line: 'vty' }));
  C('config', 'line <rest*>', 'Configure a terminal line', (d, a) => { if (/^con/.test(a.rest)) { setMode(d, 'line', { line: 'con' }); return ''; } if (/^vty/.test(a.rest)) { setMode(d, 'line', { line: 'vty' }); return ''; } return INV(); });
  C('config', 'access-list <num> <rest*>', 'Numbered access list', (d, a, n) => {
    const num = Number(a.num); const std = (num >= 1 && num <= 99) || (num >= 1300 && num <= 1999); if (!std && !((num >= 100 && num <= 199) || (num >= 2000 && num <= 2699))) return INV();
    if (n) { delete d.acls[a.num]; return ''; } const r = CLI.parseAclRule(a.rest, std); if (!r) return INV(); const acl = (d.acls[a.num] = d.acls[a.num] || { type: std ? 'standard' : 'extended', rules: [] }); acl.rules.push(r);
  }, { no: true });
  C('config', 'ip access-list <kind> <name>', 'Named access list', (d, a, n) => { if (!['standard', 'extended'].includes(a.kind)) return INV(); if (n) { delete d.acls[a.name]; return ''; } d.acls[a.name] = d.acls[a.name] || { type: a.kind, rules: [] }; setMode(d, 'acl', { acl: a.name, aclType: a.kind }); }, { no: true });
  C('acl', 'permit <rest*>', 'Specify packets to forward', (d, a) => addAclRule(d, 'permit ' + a.rest)); C('acl', 'deny <rest*>', 'Specify packets to reject', (d, a) => addAclRule(d, 'deny ' + a.rest));
  C('acl', 'remark <rest*>', 'ACL entry comment', (d, a) => addAclRule(d, 'remark ' + a.rest));
  C('acl', '<seq> <act> <rest*>', 'Sequenced entry', (d, a) => /^\d+$/.test(a.seq) ? addAclRule(d, a.seq + ' ' + a.act + ' ' + a.rest) : INV());
  function addAclRule(d, text) { const acl = d.acls[d.ctx.acl]; const r = CLI.parseAclRule(text, acl.type === 'standard'); if (!r) return INV(); if (r.seq != null) { acl.rules.push(r); acl.rules.sort((x, y) => (x.seq || 1e9) - (y.seq || 1e9)); } else acl.rules.push(r); acl.rules.forEach((x, i) => { if (x.seq == null) x.seq = (i + 1) * 10; }); }

  /* ---- router ospf ---- */
  C('ospf', 'router-id <id>', 'Set the router ID', (d, a, n) => { if (!okIp(a.id)) return INV(); d.ospf.rid = n ? '' : a.id; }, { no: true });
  C('ospf', 'network <net> <wc> area <area>', 'Enable OSPF on interfaces', (d, a, n) => { if (!okIp(a.net) || !okIp(a.wc)) return INV(); d.ospf.networks = d.ospf.networks.filter((x) => !(x.net === a.net && x.wc === a.wc)); if (!n) d.ospf.networks.push({ net: a.net, wc: a.wc, area: a.area }); }, { no: true });
  C('ospf', 'passive-interface default', 'Make all interfaces passive', (d, a, n) => { d.ospf.passiveDefault = !n; if (!n) d.ospf.passive = Object.keys(d.interfaces); else d.ospf.passive = []; }, { no: true });
  C('ospf', 'passive-interface <name> <num?>', 'Suppress OSPF on an interface', (d, a, n) => { const nm = parseIf(d, a.name, a.num); if (!nm) return INV(); d.ospf.passive = d.ospf.passive.filter((x) => x !== nm); if (!n) d.ospf.passive.push(nm); }, { no: true });
  C('ospf', 'default-information originate <rest*?>', 'Advertise a default route', (d, a, n) => { d.ospf.defOrig = !n; }, { no: true });
  C('ospf', 'auto-cost reference-bandwidth <bw>', 'Reference bandwidth in Mbps', (d, a, n) => { d.ospf.refbw = n ? 100 : Number(a.bw); }, { no: true });
  C('ospf', 'maximum-paths <n>', 'Equal-cost paths', (d, a, n) => { d.ospf.maxPaths = n ? 4 : Number(a.n); }, { no: true });
  C('ospf', 'log-adjacency-changes <rest*?>', 'Log neighbour changes', () => '', { no: true });
  C('dhcp', 'network <net> <mask>', 'Network number and mask of the pool', (d, a, n) => { if (!okIp(a.net) || !okIp(a.mask)) return INV(); const p = d.dhcp.pools[d.ctx.pool]; p.net = n ? '' : a.net; p.mask = n ? '' : a.mask; }, { no: true });
  C('dhcp', 'default-router <ip>', 'Default gateway for clients', (d, a, n) => { d.dhcp.pools[d.ctx.pool].gw = n ? '' : a.ip; }, { no: true });
  C('dhcp', 'dns-server <ip>', 'DNS server for clients', (d, a, n) => { d.dhcp.pools[d.ctx.pool].dns = n ? '' : a.ip; }, { no: true });
  C('dhcp', 'domain-name <n>', 'Domain name for clients', (d, a, n) => { d.dhcp.pools[d.ctx.pool].domain = n ? '' : a.n; }, { no: true });
  C('dhcp', 'lease <rest*>', 'Lease duration', (d, a) => { d.dhcp.pools[d.ctx.pool].lease = a.rest; }, { no: true });

  /* ---- line config ---- */
  const L = (d) => d.lines[d.ctx.line];
  C('line', 'password <pw>', 'Set the line password', (d, a, n) => { L(d).pw = n ? '' : a.pw; }, { no: true });
  C('line', 'login local', 'Use the local user database', (d, a, n) => { L(d).login = true; L(d).localLogin = !n; }, { no: true });
  C('line', 'login', 'Require a login', (d, a, n) => { L(d).login = !n; L(d).localLogin = false; }, { no: true });
  C('line', 'transport input <what>', 'Allowed incoming protocols', (d, a, n) => { if (d.ctx.line !== 'vty') return INV(); L(d).transport = n ? 'all' : a.what; }, { no: true });
  C('line', 'exec-timeout <m> <s?>', 'Idle timeout', (d, a, n) => { L(d).exec = n ? '' : a.m + ' ' + (a.s || '0'); }, { no: true });
  C('line', 'logging synchronous', 'Keep log messages from interrupting typing', (d, a, n) => { L(d).sync = !n; }, { no: true });
  C('line', 'access-class <acl> in', 'Restrict who can connect', (d, a, n) => { L(d).acl = n ? '' : a.acl; }, { no: true });
  C('line', 'privilege level <n>', 'Privilege level', () => '', { no: true });

  /* ---- interface config ---- */
  const eachIf = (d, f) => { const out = []; curIfs(d).forEach((i) => { const r = f(i); if (r) out.push(r); }); return out.join('\n'); };
  C('if', 'description <rest*>', 'Interface description', (d, a, n) => eachIf(d, (i) => { i.desc = n ? '' : a.rest; }), { no: true });
  C('if', 'shutdown', 'Shut down the interface', (d, a, n) => eachIf(d, (i) => { i.shutdown = !n; }), { no: true });
  C('if', 'ip address dhcp', 'Get an address from DHCP', (d, a, n) => eachIf(d, (i) => { i.dhcp = !n; if (n) i.ip = ''; }), { no: true });
  C('if', 'ip address <ip> <mask>', 'Set the IP address', (d, a, n) => { if (n) return eachIf(d, (i) => { i.ip = ''; i.mask = ''; }); if (!okIp(a.ip) || !okIp(a.mask) || m2p(a.mask) < 0) return INV(); const nm = d.ctx.ifs[0]; const clash = Object.values(d.interfaces).find((x) => x.name !== nm && x.ip && x.mask && inNet(ip2n(a.ip), ip2n(x.ip), Math.min(m2p(x.mask), m2p(a.mask)))); if (clash) return '% ' + a.ip + ' overlaps with ' + clash.name; return eachIf(d, (i) => { i.ip = a.ip; i.mask = a.mask; i.dhcp = false; }); }, { no: true });
  C('if', 'ip helper-address <ip>', 'DHCP relay address', (d, a, n) => eachIf(d, (i) => { i.helper = n ? i.helper.filter((x) => x !== a.ip) : i.helper.concat(a.ip); }), { no: true });
  C('if', 'ip nat <side>', 'NAT interface role', (d, a, n) => { if (!['inside', 'outside'].includes(a.side)) return INV(); return eachIf(d, (i) => { i.nat = n ? '' : a.side; }); }, { no: true });
  C('if', 'ip access-group <acl> <dir>', 'Apply an ACL to the interface', (d, a, n) => { if (!['in', 'out'].includes(a.dir)) return INV(); return eachIf(d, (i) => { if (a.dir === 'in') i.aclIn = n ? '' : a.acl; else i.aclOut = n ? '' : a.acl; }); }, { no: true });
  C('if', 'ip ospf <pid> area <area>', 'Enable OSPF on this interface', (d, a, n) => eachIf(d, (i) => { i.ospfPid = n ? null : a.pid; i.ospfArea = n ? null : a.area; }), { no: true });
  C('if', 'ip ospf cost <c>', 'Interface cost', (d, a, n) => eachIf(d, (i) => { i.cost = n ? 0 : Number(a.c); }), { no: true });
  C('if', 'ip ospf priority <p>', 'DR election priority', (d, a, n) => eachIf(d, (i) => { i.prio = n ? 1 : Number(a.p); }), { no: true });
  C('if', 'ip ospf network <t>', 'OSPF network type', (d, a, n) => eachIf(d, (i) => { i.ospfNet = n ? '' : a.t; }), { no: true });
  C('if', 'ip <rest*>', 'IP interface commands', () => '', { no: true });
  C('if', 'ipv6 <rest*>', 'IPv6 interface commands', () => '', { no: true });
  C('if', 'speed <s>', 'Set the speed', (d, a, n) => eachIf(d, (i) => { i.speed = n ? 'auto' : a.s; }), { no: true });
  C('if', 'duplex <m>', 'Set the duplex', (d, a, n) => eachIf(d, (i) => { i.duplex = n ? 'auto' : a.m; }), { no: true });
  C('if', 'bandwidth <k>', 'Set the bandwidth metric', () => '', { no: true });
  C('if', 'clock rate <r>', 'DCE clock rate', () => '', { no: true });
  C('if', 'cdp enable', 'Enable CDP on the interface', (d, a, n) => eachIf(d, (i) => { i.cdp = !n; }), { no: true });
  C('if', 'encapsulation dot1Q <vid>', 'Set the 802.1Q VLAN for the subinterface', (d, a, n) => eachIf(d, (i) => { if (!i.sub) return INV(); i.encap = n ? '' : a.vid; }), { no: true });
  C('if', 'encapsulation <rest*>', 'Set encapsulation', () => '', { no: true });
  C('if', 'no switchport', 'Make the port a routed port', (d) => eachIf(d, (i) => { i.sw = false; i.shutdown = false; }), { sw: true });
  C('if', 'switchport mode <m>', 'Set the port mode', (d, a, n) => { if (d.type !== 'switch') return INV(); return eachIf(d, (i) => { i.swmode = n ? 'dynamic auto' : a.m.startsWith('a') ? 'access' : a.m.startsWith('t') ? 'trunk' : a.m.startsWith('dynamic') ? a.m : 'dynamic auto'; }); }, { no: true, sw: true });
  C('if', 'switchport mode dynamic <m>', 'Dynamic mode', (d, a) => eachIf(d, (i) => { i.swmode = 'dynamic ' + a.m; }), { sw: true });
  C('if', 'switchport access vlan <v>', 'Assign the access VLAN', (d, a, n) => { const v = Number(a.v); return eachIf(d, (i) => { i.vlan = n ? 1 : v; if (!n && !d.vlans[v]) { d.vlans[v] = { name: 'VLAN' + String(v).padStart(4, '0') }; return '% Access VLAN does not exist. Creating vlan ' + v; } }); }, { no: true, sw: true });
  C('if', 'switchport voice vlan <v>', 'Voice VLAN', (d, a, n) => eachIf(d, (i) => { i.voice = n ? 0 : Number(a.v); }), { no: true, sw: true });
  C('if', 'switchport trunk encapsulation <e>', 'Trunk encapsulation', () => '', { no: true, sw: true });
  C('if', 'switchport trunk native vlan <v>', 'Native VLAN', (d, a, n) => eachIf(d, (i) => { i.native = n ? 1 : Number(a.v); }), { no: true, sw: true });
  C('if', 'switchport trunk allowed vlan <rest*>', 'Allowed VLANs on the trunk', (d, a, n) => eachIf(d, (i) => { let t = a.rest.trim(); if (n) { i.allowed = 'all'; return; } if (/^add\s/.test(t)) { const cur = i.allowed === 'all' ? '' : i.allowed; i.allowed = (cur ? cur + ',' : '') + t.slice(4).trim(); } else if (/^remove\s/.test(t)) { i.allowed = 'all'; } else i.allowed = t.replace(/^(none|all)$/, '$1'); }), { no: true, sw: true });
  C('if', 'switchport nonegotiate', 'Disable DTP', (d, a, n) => eachIf(d, (i) => { i.nonegotiate = !n; }), { no: true, sw: true });
  C('if', 'switchport port-security', 'Enable port security', (d, a, n) => eachIf(d, (i) => { if (i.swmode !== 'access' && i.swmode !== 'trunk') return 'Command rejected: ' + i.name + ' is a dynamic port.'; i.ps.on = !n; }), { no: true, sw: true });
  C('if', 'switchport port-security maximum <n>', 'Maximum secure MAC addresses', (d, a, n) => eachIf(d, (i) => { i.ps.max = n ? 1 : Number(a.n); }), { no: true, sw: true });
  C('if', 'switchport port-security violation <v>', 'Violation mode', (d, a, n) => { if (!['shutdown', 'restrict', 'protect'].includes(a.v)) return INV(); return eachIf(d, (i) => { i.ps.viol = n ? 'shutdown' : a.v; }); }, { no: true, sw: true });
  C('if', 'switchport port-security mac-address sticky', 'Learn MACs dynamically and keep them', (d, a, n) => eachIf(d, (i) => { i.ps.sticky = !n; }), { no: true, sw: true });
  C('if', 'switchport port-security mac-address <mac>', 'Static secure MAC', () => '', { no: true, sw: true });
  C('if', 'switchport <rest*>', 'Switchport options', () => '', { no: true, sw: true });
  C('if', 'spanning-tree portfast', 'Enable PortFast', (d, a, n) => eachIf(d, (i) => { i.portfast = !n; }), { no: true, sw: true });
  C('if', 'spanning-tree bpduguard <st>', 'BPDU guard', (d, a, n) => eachIf(d, (i) => { i.bpduguard = !n && a.st === 'enable'; }), { no: true, sw: true });
  C('if', 'spanning-tree <rest*>', 'Spanning tree interface options', () => '', { no: true, sw: true });
  C('if', 'channel-group <n> mode <m>', 'Add the port to an EtherChannel', (d, a, n) => { if (!['active', 'passive', 'on', 'desirable', 'auto'].includes(a.m)) return INV(); const chM = (i) => i.chMode; const cur = Object.values(d.interfaces).find((x) => x.ch === a.n && x.name !== d.ctx.ifs[0]); if (cur && cur.chMode && ((['active', 'passive'].includes(cur.chMode) && ['desirable', 'auto'].includes(a.m)) || (['desirable', 'auto'].includes(cur.chMode) && ['active', 'passive'].includes(a.m)))) return 'Command rejected: the interface can not be added to the channel group: protocol mismatch'; if (!n && !d.interfaces['Port-channel' + a.n]) addIface(d, { name: 'Port-channel' + a.n, shutdown: false }); return eachIf(d, (i) => { i.ch = n ? null : a.n; i.chMode = n ? '' : a.m; }); }, { no: true });
  C('if', 'standby <rest*>', 'HSRP', (d, a, n) => eachIf(d, (i) => { i.stdby = i.stdby || {}; const t = a.rest.split(/\s+/); if (/^\d+$/.test(t[0])) { if (t[1] === 'ip') i.stdby.ip = n ? '' : t[2]; else if (t[1] === 'priority') i.stdby.prio = Number(t[2]); else if (t[1] === 'preempt') i.stdby.preempt = !n; } }), { no: true, router: 1 });
  C('if', 'mdix <rest*>', 'MDIX', () => '', { no: true });
  C('if', 'exit', 'Exit', (d) => setMode(d, 'config'));
  C('if', 'switchport', 'Set switching mode characteristics', (d, a, n) => eachIf(d, (i) => { i.sw = !n; }), { no: true, sw: true });

  /* ---------------- show commands ---------------- */
  const SH = [];
  function show(pattern, fn, modes) { SH.push({ pat: pattern.split(' '), fn }); }
  function showDispatch(d, rest) {
    const t = (rest || '').split(/\s+/).filter(Boolean); if (!t.length) return '% Incomplete command.';
    let best = null;
    SH.forEach((s) => {
      let ok = true, exact = 0, restHit = false;
      for (let i = 0; i < s.pat.length; i++) {
        const w = s.pat[i];
        if (w === '<rest*>') { restHit = true; break; }
        if (t[i] === undefined) { if (w.endsWith('?>')) continue; ok = false; break; }
        if (w[0] === '<') continue;
        const x = t[i].toLowerCase(); if (w === x) exact++; else if (!w.startsWith(x)) { ok = false; break; }
      }
      if (!ok) return;
      if (!restHit && t.length > s.pat.length) return;
      const score = exact * 100 + s.pat.length;
      if (!best || score > best.score) best = { s, score };
    });
    return best ? best.s.fn(d, null, t) : INV();
  }
  /* replace the generic show with the dispatcher */
  REG.splice(REG.findIndex((c) => c.pattern === 'show <rest*>'), 1);
  C('user,priv', 'show <rest*>', 'Show running system information', (d, a) => { if (d.mode === 'user' && !/^(ip int|version|clock|users|history|cdp|vlan|interfaces)/.test(a.rest)) return INV(); return showDispatch(d, a.rest); });

  const stat = (d, i) => (i.shutdown ? 'administratively down' : lineUp(d, i) ? 'up' : 'down');
  const proto = (d, i) => (i.shutdown ? 'down' : lineUp(d, i) ? 'up' : 'down');
  const swPortFirst = (d) => d.order.filter((n) => d.interfaces[n].sw);
  show('ip interface brief', (d) => {
    const L = [pad('Interface', 23) + pad('IP-Address', 16) + 'OK? Method Status                Protocol'];
    d.order.forEach((n) => { const i = d.interfaces[n]; if (i.sw) { L.push(pad(n, 23) + pad('unassigned', 16) + 'YES unset  ' + pad(stat(d, i), 22) + proto(d, i)); return; } L.push(pad(n, 23) + pad(i.ip || 'unassigned', 16) + 'YES ' + pad(i.ip ? (i.dhcp ? 'DHCP  ' : 'manual') : 'unset ', 7) + pad(stat(d, i), 22) + proto(d, i)); });
    return L.join('\n');
  });
  show('ip route', (d) => routeText(d)); show('ip route <proto>', (d, _r, t) => routeText(d, t[2]));
  function routeText(d, only) {
    const codeOf = only ? { ospf: 'O', static: 'S', connected: 'C' }[Object.keys({ ospf: 1, static: 1, connected: 1 }).find((k) => k.startsWith(only.toLowerCase())) || ''] : null; if (only && !codeOf) return INV();
    const all = CLI.routes(d); const rs = codeOf ? all.filter((r) => r.code === codeOf) : all; const gw = rs.filter((r) => r.pre === 0 && r.code === 'S').sort((a, b) => a.ad - b.ad)[0];
    const L = ['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP', '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area', '       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2', '       E1 - OSPF external type 1, E2 - OSPF external type 2', '       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2', '       ia - IS-IS inter area, * - candidate default, U - per-user static route', '       o - ODR, P - periodic downloaded static route, H - NHRP, l - LISP', '       + - replicated route, % - next hop override', ''];
    L.push('Gateway of last resort is ' + (gw ? (gw.nh || gw.iface) + ' to network 0.0.0.0' : 'not set'), '');
    if (!rs.length) return L.join('\n').replace(/\n$/, '');
    const groups = {}; rs.forEach((r) => { const cls = ip2n(r.net) >>> 24 < 128 ? 8 : ip2n(r.net) >>> 24 < 192 ? 16 : 24; const key = r.pre === 0 ? 'def' : n2ip(U(ip2n(r.net) & p2m(cls))) + '/' + cls; (groups[key] = groups[key] || []).push(r); });
    Object.keys(groups).forEach((k) => {
      const g = groups[k].sort((a, b) => ip2n(a.net) - ip2n(b.net) || a.pre - b.pre);
      if (k === 'def') { g.forEach((r) => L.push('S*    0.0.0.0/0 ' + (r.nh ? '[' + r.ad + '/0] via ' + r.nh : 'is directly connected, ' + r.iface))); return; }
      const subs = new Set(g.map((r) => r.pre)); const hdr = '      ' + k;
      if (subs.size > 1) L.push(hdr + ' is variably subnetted, ' + g.length + ' subnets, ' + subs.size + ' masks');
      else L.push('      ' + k.split('/')[0] + '/' + [...subs][0] + ' is subnetted, ' + g.length + ' subnets');
      g.forEach((r) => { const base = pad(r.code, 9) + r.net + '/' + r.pre; if (r.code === 'C' || r.code === 'L') L.push(base + ' is directly connected, ' + r.iface); else L.push(base + ' [' + r.ad + '/' + r.metric + '] via ' + r.nh + (r.code === 'O' ? ', 00:01:12, ' + r.iface : '')); });
    });
    return L.join('\n');
  }
  show('ip ospf neighbor', (d) => { if (!d.ospf) return ''; const ns = CLI.ospfNeighbors(d); if (!ns.length) return ''; return pad('Neighbor ID', 16) + pad('Pri', 6) + pad('State', 14) + pad('Dead Time', 11) + pad('Address', 16) + 'Interface\n' + ns.map((n) => pad(n.id, 16) + pad(n.pri, 6) + pad(n.state, 14) + pad('00:00:34', 11) + pad(n.addr, 16) + n.iface).join('\n'); });
  show('ip ospf interface brief', (d) => { if (!d.ospf) return ''; const rows = Object.values(d.interfaces).filter((i) => i.ip && lineUp(d, i) && d.ospf.networks.some((n) => (U(ip2n(i.ip)) & U(~ip2n(n.wc))) === (U(ip2n(n.net)) & U(~ip2n(n.wc))))); return pad('Interface', 12) + pad('PID', 6) + pad('Area', 16) + pad('IP Address/Mask', 20) + pad('Cost', 6) + pad('State', 7) + 'Nbrs F/C\n' + rows.map((i) => { const n = d.ospf.networks.find((x) => (U(ip2n(i.ip)) & U(~ip2n(x.wc))) === (U(ip2n(x.net)) & U(~ip2n(x.wc)))); const nb = CLI.ospfNeighbors(d).filter((x) => x.iface === i.name).length; return pad(SHORT(i.name), 12) + pad(d.ospf.pid, 6) + pad(n.area, 16) + pad(i.ip + '/' + m2p(i.mask), 20) + pad(ifCost(i), 6) + pad(nb ? 'DR' : 'DR', 7) + nb + '/' + nb; }).join('\n'); });
  show('ip ospf', (d) => (d.ospf ? ' Routing Process "ospf ' + d.ospf.pid + '" with ID ' + (d.ospf.rid || autoRid(d)) + '\n Supports only single TOS(TOS0) routes\n Number of areas in this router is ' + new Set(d.ospf.networks.map((n) => n.area)).size + '. ' + new Set(d.ospf.networks.map((n) => n.area)).size + ' normal 0 stub 0 nssa\n Reference bandwidth unit is ' + d.ospf.refbw + ' mbps\n' : '%OSPF: No router process is running'));
  function autoRid(d) { const lo = Object.values(d.interfaces).filter((i) => /^Loopback/.test(i.name) && i.ip).map((i) => ip2n(i.ip)).sort((a, b) => b - a)[0]; if (lo != null) return n2ip(lo); const ips = Object.values(d.interfaces).filter((i) => i.ip && lineUp(d, i)).map((i) => ip2n(i.ip)).sort((a, b) => b - a)[0]; return ips != null ? n2ip(ips) : '0.0.0.0'; }
  show('ip protocols', (d) => { if (!d.ospf) return '*** IP Routing is NSF aware ***\n'; const nets = d.ospf.networks.map((n) => '    ' + n.net + ' ' + n.wc + ' area ' + n.area).join('\n'); const pass = d.ospf.passive.filter((n) => d.interfaces[n] && !/^Vlan/.test(n)); return 'Routing Protocol is "ospf ' + d.ospf.pid + '"\n  Outgoing update filter list for all interfaces is not set\n  Incoming update filter list for all interfaces is not set\n  Router ID ' + (d.ospf.rid || autoRid(d)) + '\n  Number of areas in this router is ' + new Set(d.ospf.networks.map((n) => n.area)).size + '. ' + new Set(d.ospf.networks.map((n) => n.area)).size + ' normal 0 stub 0 nssa\n  Maximum path: ' + d.ospf.maxPaths + '\n  Routing for Networks:\n' + nets + (pass.length ? '\n  Passive Interface(s):\n' + pass.map((n) => '    ' + n).join('\n') : '') + '\n  Routing Information Sources:\n    Gateway         Distance      Last Update\n' + CLI.ospfNeighbors(d).map((n) => '    ' + pad(n.id, 16) + pad('110', 14) + '00:00:21').join('\n') + '\n  Distance: (default is 110)'; });
  show('ip dhcp binding', (d) => { const b = dhcpBindings(d); return 'Bindings from all pools not associated with VRF:\nIP address      Client-ID/              Lease expiration        Type\n                Hardware address/\n                User name' + (b.length ? '\n' + b.map((x) => pad(x.ip, 16) + pad(x.cid, 24) + pad('Dec 02 2026 10:15 AM', 24) + 'Automatic').join('\n') : ''); });
  show('ip dhcp pool', (d) => Object.keys(d.dhcp.pools).map((k) => { const p = d.dhcp.pools[k]; const used = dhcpBindings(d).filter((b) => b.pool === k).length; return 'Pool ' + k + ' :\n Utilization mark (high/low)    : 100 / 0\n Subnet size (first/next)       : 0 / 0 \n Total addresses                : ' + (p.mask ? Math.pow(2, 32 - m2p(p.mask)) - 2 : 0) + '\n Leased addresses               : ' + used + '\n Excluded addresses             : ' + d.dhcp.excluded.length + '\n'; }).join('\n') || '');
  show('ip dhcp <rest*>', () => INV());
  function dhcpBindings(d) {
    const out = []; const taken = new Set(Object.values(d.interfaces).map((i) => i.ip).filter(Boolean));
    const isEx = (ip) => d.dhcp.excluded.some((e) => { const [a, b] = e.split(' '); const v = ip2n(ip); return v >= ip2n(a) && v <= ip2n(b || a); });
    d.peers.filter((p) => p.dhcpClient).forEach((p) => { const i = d.interfaces[p.via]; if (!i || !i.ip || !lineUp(d, i)) return; const pool = Object.keys(d.dhcp.pools).find((k) => { const q = d.dhcp.pools[k]; return q.net && q.mask && inNet(ip2n(i.ip), ip2n(q.net), m2p(q.mask)); }); if (!pool) return; const q = d.dhcp.pools[pool]; const base = U(ip2n(q.net) & p2m(m2p(q.mask))); const last = base + Math.pow(2, 32 - m2p(q.mask)) - 2;
      for (let a = base + 1; a <= last; a++) { const s = n2ip(a); if (taken.has(s) || isEx(s) || out.some((o) => o.ip === s)) continue; out.push({ ip: s, cid: '0100.' + p.mac.replace(/\./g, '').slice(0, 4) + '.' + p.mac.replace(/\./g, '').slice(4, 8) + '.' + p.mac.replace(/\./g, '').slice(8) + '01', pool, peer: p, gw: q.gw, dns: q.dns }); break; } });
    return out;
  }
  CLI.dhcpBindings = dhcpBindings;
  show('ip nat translations', (d) => { const t = natTable(d); return t.length ? pad('Pro Inside global', 28) + pad('Inside local', 24) + pad('Outside local', 22) + 'Outside global\n' + t.map((x) => pad(x.pro + ' ' + x.ig, 28) + pad(x.il, 24) + pad(x.ol, 22) + x.og).join('\n') : ''; });
  show('ip nat statistics', (d) => { const t = natTable(d); return 'Total active translations: ' + t.length + ' (' + d.nat.statics.length + ' static, ' + (t.length - d.nat.statics.length) + ' dynamic; ' + t.length + ' extended)\nPeak translations: ' + t.length + '\nOutside interfaces:\n  ' + Object.values(d.interfaces).filter((i) => i.nat === 'outside').map((i) => i.name).join(', ') + '\nInside interfaces:\n  ' + Object.values(d.interfaces).filter((i) => i.nat === 'inside').map((i) => i.name).join(', ') + '\nHits: ' + t.length * 4 + '  Misses: ' + t.length; });
  function natTable(d) {
    const out = []; const inside = Object.values(d.interfaces).filter((i) => i.nat === 'inside' && lineUp(d, i)), outside = Object.values(d.interfaces).filter((i) => i.nat === 'outside' && lineUp(d, i));
    d.nat.statics.forEach((s) => out.push({ pro: '---', ig: s.global, il: s.local, ol: '---', og: '---' }));
    if (!inside.length || !outside.length) return out; let port = 1024;
    d.peers.filter((p) => p.natClient).forEach((p) => { const inI = inside.find((i) => i.name === p.via); if (!inI) return; const rule = d.nat.rules.find((r) => { const a = d.acls[r.acl]; if (!a) return false; return a.rules.some((x) => x.action === 'permit' && specHit(x.src, ip2n(p.ip))); }); if (!rule || !rule.overload) return; const ig = rule.iface ? d.interfaces[rule.iface] && d.interfaces[rule.iface].ip : (d.nat.pools[rule.pool] || {}).lo; if (!ig) return;
      [['icmp', '8.8.8.8', 0], ['tcp', '198.51.100.10', 80]].forEach(([pro, dst, dp]) => { out.push({ pro, ig: ig + ':' + port, il: p.ip + ':' + (pro === 'tcp' ? 51000 + p.ip.split('.')[3] % 50 : port), ol: dst + ':' + (dp || port), og: dst + ':' + (dp || port) }); port++; }); });
    return out;
  }
  CLI.natTable = natTable;
  show('access-lists', (d) => aclText(d, null)); show('ip access-lists', (d) => aclText(d, null));
  show('access-lists <n>', (d, rest, t) => aclText(d, t[1])); show('ip access-lists <n>', (d, rest, t) => aclText(d, t[2]));
  function aclText(d, only) { const names = Object.keys(d.acls).filter((k) => !only || k === only); if (only && !names.length) return '%ACL ' + only + ' not found'; return names.map((k) => { const a = d.acls[k]; return (a.type === 'standard' ? 'Standard' : 'Extended') + ' IP access list ' + k + '\n' + a.rules.map((r, i) => '    ' + (r.seq != null ? r.seq : (i + 1) * 10) + ' ' + (r.action === 'remark' ? 'remark ' + r.text : r.raw)).join('\n'); }).join('\n'); }
  show('ip interface <if> <num?>', (d, rest, t) => { const nm = parseIf(d, t[2], t[3]); if (!nm) return INV(); const i = d.interfaces[nm]; return nm + ' is ' + stat(d, i) + ', line protocol is ' + proto(d, i) + '\n' + (i.ip ? '  Internet address is ' + i.ip + '/' + m2p(i.mask) : '  Internet protocol processing disabled') + '\n  Helper address is ' + (i.helper.length ? i.helper.join(', ') : 'not set') + '\n  Outgoing access list is ' + (i.aclOut || 'not set') + '\n  Inbound  access list is ' + (i.aclIn || 'not set') + '\n  Proxy ARP is enabled\n  IP fast switching is enabled'; });
  show('vlan brief', (d) => {
    if (d.type !== 'switch') return INV();
    const L = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
    Object.keys(d.vlans).map(Number).sort((a, b) => a - b).forEach((v) => {
      const ports = swPortFirst(d).filter((n) => { const i = d.interfaces[n]; return !i.ch && (i.swmode === 'access' || i.swmode.startsWith('dynamic')) && i.vlan === v && v < 1002 && !i.shutdown || (!i.ch && (i.swmode === 'access' || i.swmode.startsWith('dynamic')) && i.vlan === v && v < 1002); }).map(SHORT);
      const st = v >= 1002 ? 'act/unsup' : 'active'; const first = ports.slice(0, 4).join(', ') + (ports.length > 4 ? ',' : ''); L.push(pad(v, 5) + pad(d.vlans[v].name, 33) + pad(st, 10) + first);
      for (let k = 4; k < ports.length; k += 4) L.push(pad('', 48) + ports.slice(k, k + 4).join(', ') + (k + 4 < ports.length ? ',' : ''));
    }); return L.join('\n');
  });
  show('vlan', (d) => showDispatch(d, 'vlan brief'));
  show('interfaces trunk', (d) => {
    const trunks = swPortFirst(d).map((n) => d.interfaces[n]).filter((i) => i.swmode === 'trunk' || (i.swmode.startsWith('dynamic') && i.trunkUp)); if (!trunks.length) return '';
    const L = [pad('Port', 12) + pad('Mode', 9) + pad('Encapsulation', 15) + pad('Status', 14) + 'Native vlan']; trunks.forEach((i) => L.push(pad(SHORT(i.name), 12) + pad('on', 9) + pad('802.1q', 15) + pad(lineUp(d, i) ? 'trunking' : 'not-trunking', 14) + i.native));
    L.push('', pad('Port', 12) + 'Vlans allowed on trunk'); trunks.forEach((i) => L.push(pad(SHORT(i.name), 12) + (i.allowed === 'all' ? '1-4094' : i.allowed)));
    L.push('', pad('Port', 12) + 'Vlans allowed and active in management domain'); trunks.forEach((i) => L.push(pad(SHORT(i.name), 12) + activeAllowed(d, i)));
    L.push('', pad('Port', 12) + 'Vlans in spanning tree forwarding state and not pruned'); trunks.forEach((i) => L.push(pad(SHORT(i.name), 12) + activeAllowed(d, i))); return L.join('\n');
  });
  function expandVlans(s) { const o = []; String(s).split(',').forEach((p) => { const m = p.trim().match(/^(\d+)(?:-(\d+))?$/); if (!m) return; for (let v = Number(m[1]); v <= Number(m[2] || m[1]); v++) o.push(v); }); return o; }
  function activeAllowed(d, i) { const all = Object.keys(d.vlans).map(Number).filter((v) => v < 1002); const al = i.allowed === 'all' ? all : expandVlans(i.allowed).filter((v) => d.vlans[v]); return al.length ? compress(al) : 'none'; }
  function compress(a) { a = a.slice().sort((x, y) => x - y); const o = []; let s = a[0], p = a[0]; for (let k = 1; k <= a.length; k++) { if (a[k] === p + 1) { p = a[k]; continue; } o.push(s === p ? String(s) : s + '-' + p); s = a[k]; p = a[k]; } return o.join(','); }
  show('interfaces status', (d) => { if (d.type !== 'switch') return INV(); return pad('Port', 10) + pad('Name', 19) + pad('Status', 13) + pad('Vlan', 11) + pad('Duplex', 8) + pad('Speed', 7) + 'Type\n' + swPortFirst(d).map((n) => { const i = d.interfaces[n]; return pad(SHORT(n), 10) + pad(i.desc.slice(0, 18), 19) + pad(i.shutdown ? 'disabled' : i.psErr ? 'err-disabled' : lineUp(d, i) ? 'connected' : 'notconnect', 13) + pad(i.swmode === 'trunk' ? 'trunk' : i.vlan, 11) + pad(i.duplex === 'auto' ? 'a-full' : i.duplex, 8) + pad(i.speed === 'auto' ? 'a-100' : i.speed, 7) + '10/100BaseTX'; }).join('\n'); });
  show('interfaces switchport', (d) => swPortFirst(d).slice(0, 2).map((n) => { const i = d.interfaces[n]; return 'Name: ' + SHORT(n) + '\nSwitchport: Enabled\nAdministrative Mode: ' + i.swmode + '\nOperational Mode: ' + (i.swmode === 'trunk' ? 'trunk' : 'static access') + '\nAccess Mode VLAN: ' + i.vlan + ' (' + (d.vlans[i.vlan] ? d.vlans[i.vlan].name : 'inactive') + ')\nTrunking Native Mode VLAN: ' + i.native + '\nVoice VLAN: ' + (i.voice || 'none') + '\n'; }).join('\n'));
  show('interfaces <if> <num?>', (d, rest, t) => { const nm = parseIf(d, t[1], t[2]); if (!nm) return INV(); const i = d.interfaces[nm]; return nm + ' is ' + stat(d, i) + ', line protocol is ' + proto(d, i) + (i.psErr ? ' (err-disabled)' : '') + '\n  Hardware is ' + (d.type === 'switch' ? 'Fast Ethernet' : 'CN Gigabit Ethernet') + ', address is ' + hwAddr(d, nm) + ' (bia ' + hwAddr(d, nm) + ')\n' + (i.desc ? '  Description: ' + i.desc + '\n' : '') + (i.ip ? '  Internet address is ' + i.ip + '/' + m2p(i.mask) + '\n' : '') + '  MTU 1500 bytes, BW ' + (/^Gig/.test(nm) ? '1000000' : '100000') + ' Kbit/sec, DLY 10 usec,\n     reliability 255/255, txload 1/255, rxload 1/255\n  Encapsulation ' + (i.encap ? '802.1Q Virtual LAN, Vlan ID ' + i.encap : 'ARPA') + ', loopback not set\n  ' + (i.duplex === 'half' ? 'Half' : 'Full') + '-duplex, ' + (i.speed === 'auto' ? (/^Gig/.test(nm) ? '1000Mb/s' : '100Mb/s') : i.speed + 'Mb/s') + ', media type is RJ45\n     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored\n     0 output errors, 0 collisions, 0 interface resets'; });
  const hwAddr = (d, nm) => '0050.7966.' + (6800 + (d.order.indexOf(nm) + 1)).toString(16).padStart(4, '0');
  show('mac address-table', (d) => { if (d.type !== 'switch') return INV(); const rows = d.peers.filter((p) => p.mac && p.via).map((p) => ({ v: (d.interfaces[p.via] || {}).vlan || 1, mac: p.mac, port: SHORT(p.via) })); return '          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n' + rows.map((r) => pad(r.v, 8) + pad(r.mac, 18) + pad('DYNAMIC', 12) + r.port).join('\n') + '\nTotal Mac Addresses for this criterion: ' + rows.length; });
  show('arp', (d) => { const rows = d.peers.filter((p) => p.mac && p.via && d.interfaces[p.via] && lineUp(d, d.interfaces[p.via])); return 'Protocol  Address          Age (min)  Hardware Addr   Type   Interface\n' + Object.values(d.interfaces).filter((i) => i.ip && lineUp(d, i)).map((i) => pad('Internet', 10) + pad(i.ip, 17) + pad('-', 11) + pad(hwAddr(d, i.name), 16) + pad('ARPA', 7) + i.name).concat(rows.map((p) => pad('Internet', 10) + pad(p.ip, 17) + pad('3', 11) + pad(p.mac, 16) + pad('ARPA', 7) + p.via)).join('\n'); });
  show('ip arp', (d) => showDispatch(d, 'arp'));
  show('cdp neighbors', (d) => { if (!d.cdp) return '% CDP is not enabled'; const ns = d.peers.filter((p) => p.cdp && d.interfaces[p.via] && lineUp(d, d.interfaces[p.via]) && d.interfaces[p.via].cdp); return 'Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge\n                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone\n\n' + pad('Device ID', 17) + pad('Local Intrfce', 15) + pad('Holdtme', 9) + pad('Capability', 12) + pad('Platform', 12) + 'Port ID\n' + ns.map((p) => pad(p.name || p.id, 17) + pad(SHORT(p.via).replace(/^(\D+)/, '$1 '), 15) + pad('150', 9) + pad(p.cdp.cap || 'R', 12) + pad(p.cdp.platform || 'CISCO2911', 12) + (p.cdp.port || 'Gig 0/0')).join('\n'); });
  show('cdp', (d) => 'Global CDP information:\n\tSending CDP packets every 60 seconds\n\tSending a holdtime value of 180 seconds\n\tSending CDPv2 advertisements is  enabled');
  show('lldp neighbors', (d) => (d.lldp ? 'Capability codes:\n    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device\n    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other\n\nDevice ID           Local Intf     Hold-time  Capability      Port ID\n' + d.peers.filter((p) => p.cdp && d.interfaces[p.via]).map((p) => pad(p.name || p.id, 20) + pad(SHORT(p.via), 15) + pad('120', 11) + pad('R', 16) + (p.cdp.port || 'Gi0/0')).join('\n') : '% LLDP is not enabled'));
  show('port-security', (d) => { const ps = swPortFirst(d).map((n) => d.interfaces[n]).filter((i) => i.ps.on); if (!ps.length) return 'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action\n                (Count)       (Count)          (Count)\n---------------------------------------------------------------------------\nTotal Addresses in System (excluding one mac per port)     : 0\nMax Addresses limit in System (excluding one mac per port) : 8192'; return 'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action\n                (Count)       (Count)          (Count)\n---------------------------------------------------------------------------\n' + ps.map((i) => pad(SHORT(i.name), 14) + pad(i.ps.max, 14) + pad(i.ps.sticky ? 1 : 0, 13) + pad(0, 19) + cap1(i.ps.viol)).join('\n') + '\n---------------------------------------------------------------------------\nTotal Addresses in System (excluding one mac per port)     : 0\nMax Addresses limit in System (excluding one mac per port) : 8192'; });
  const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
  show('port-security interface <if> <num?>', (d, rest, t) => { const nm = parseIf(d, t[2], t[3]); if (!nm || !d.interfaces[nm].sw) return INV(); const i = d.interfaces[nm]; return 'Port Security              : ' + (i.ps.on ? 'Enabled' : 'Disabled') + '\nPort Status                : ' + (i.psErr ? 'Secure-shutdown' : i.ps.on ? 'Secure-up' : 'Secure-down') + '\nViolation Mode             : ' + cap1(i.ps.viol) + '\nAging Time                 : 0 mins\nAging Type                 : Absolute\nSecureStatic Address Aging : Disabled\nMaximum MAC Addresses      : ' + i.ps.max + '\nTotal MAC Addresses        : ' + (i.ps.sticky ? 1 : 0) + '\nConfigured MAC Addresses   : 0\nSticky MAC Addresses       : ' + (i.ps.sticky ? 1 : 0) + '\nLast Source Address:Vlan   : 0000.0000.0000:0\nSecurity Violation Count   : 0'; });
  show('spanning-tree', (d) => { if (d.type !== 'switch') return INV(); const vids = Object.keys(d.vlans).map(Number).filter((v) => v < 1002 && swPortFirst(d).some((n) => d.interfaces[n].vlan === v || d.interfaces[n].swmode === 'trunk')).slice(0, 3); return vids.map((v) => { const pr = d.stpPrio[v] != null ? d.stpPrio[v] : 32768; const bid = pr + v; return 'VLAN' + String(v).padStart(4, '0') + '\n  Spanning tree enabled protocol ' + (d.stpMode === 'rapid-pvst' ? 'rstp' : 'ieee') + '\n  Root ID    Priority    ' + bid + '\n             Address     0050.7966.6801\n             This bridge is the root\n             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec\n\n  Bridge ID  Priority    ' + bid + '  (priority ' + pr + ' sys-id-ext ' + v + ')\n             Address     0050.7966.6801\n\nInterface           Role Sts Cost      Prio.Nbr Type\n------------------- ---- --- --------- -------- --------------------------------\n' + swPortFirst(d).filter((n) => d.interfaces[n].vlan === v || d.interfaces[n].swmode === 'trunk').filter((n) => lineUp(d, d.interfaces[n]) && !d.interfaces[n].shutdown).slice(0, 4).map((n) => pad(SHORT(n), 20) + 'Desg FWD 19        128.' + (d.order.indexOf(n) + 1) + '   P2p').join('\n'); }).join('\n\n'); });
  show('etherchannel summary', (d) => { const ports = Object.values(d.interfaces).filter((i) => i.ch); const groups = [...new Set(ports.map((i) => i.ch))]; return 'Flags:  D - down        P - bundled in port-channel\n        I - stand-alone s - suspended\n        H - Hot-standby (LACP only)\n        R - Layer3      S - Layer2\n        U - in use      f - failed to allocate aggregator\n\nNumber of channel-groups in use: ' + groups.length + '\nNumber of aggregators:           ' + groups.length + '\n\nGroup  Port-channel  Protocol    Ports\n------+-------------+-----------+-----------------------------------------------\n' + groups.map((g) => { const m = ports.filter((i) => i.ch === g); const pr = m[0].chMode === 'on' ? '-' : ['active', 'passive'].includes(m[0].chMode) ? 'LACP' : 'PAgP'; return pad(g, 7) + pad('Po' + g + '(SU)', 14) + pad(pr, 12) + m.map((i) => SHORT(i.name) + '(P)').join('  '); }).join('\n'); });
  show('version', (d) => 'Cisco IOS Software, ' + d.modelName + ' Software, Version ' + d.version + ', RELEASE SOFTWARE (fc2)\nTechnical Support: http://www.cisco.com/techsupport\nCopyright (c) 1986-2016 by Cisco Systems, Inc.\n\nROM: System Bootstrap, Version 15.0(1r)M16, RELEASE SOFTWARE (fc1)\n\n' + d.hostname + ' uptime is 1 hour, 12 minutes\nSystem image file is "flash:' + (d.type === 'switch' ? 'c2960-lanbasek9-mz.150-2.SE4.bin' : 'c2900-universalk9-mz.SPA.152-4.M3.bin') + '"\n\nProcessor board ID ' + d.serial + '\n' + (d.type === 'switch' ? '24 FastEthernet interfaces\n2 Gigabit Ethernet interfaces' : '3 Gigabit Ethernet interfaces') + '\nConfiguration register is 0x2102\n\n(This is an educational simulator, not a real Cisco device.)');
  show('clock', () => '*' + new Date().toTimeString().slice(0, 8) + '.000 UTC ' + new Date().toDateString().replace(/^(\w+) (\w+) (\d+) (\d+)$/, '$1 $2 $3 $4'));
  show('users', (d) => '    Line       User       Host(s)              Idle       Location\n*  0 con 0                idle                 00:00:00\n\n  Interface    User               Mode         Idle     Peer Address');
  show('history', (d) => d.history.slice(-10).join('\n'));
  show('flash:', (d) => '-#- --length-- -----date/time------ path\n  1   33591768 Mar 01 2023 00:01:52 +00:00 ' + (d.type === 'switch' ? 'c2960-lanbasek9-mz.150-2.SE4.bin' : 'c2900-universalk9-mz.SPA.152-4.M3.bin') + '\n\n64016384 bytes available (33591768 bytes used)');
  show('ip ssh', (d) => (d.ssh.keys || d.ssh.v2 ? 'SSH ' + (d.ssh.keys ? 'Enabled' : 'Disabled') + ' - version ' + (d.ssh.v2 ? '2.0' : '1.99') + '\nAuthentication timeout: 120 secs; Authentication retries: 3' : 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of at least 768 bits for SSH v2).'));
  show('startup-config', (d) => (d.saved ? d.saved : 'startup-config is not present'));
  show('running-config', (d) => genConfig(d));
  show('run', (d) => genConfig(d));
  show('ipv6 <rest*>', () => '');
  show('standby brief', (d) => 'Interface   Grp  Pri P State   Active          Standby         Virtual IP\n' + Object.values(d.interfaces).filter((i) => i.stdby && i.stdby.ip).map((i) => pad(SHORT(i.name), 12) + pad('1', 5) + pad(i.stdby.prio || 100, 4) + pad(i.stdby.preempt ? 'P' : '', 2) + pad('Active', 8) + pad('local', 16) + pad('unknown', 16) + i.stdby.ip).join('\n'));
  show('logging', (d) => 'Syslog logging: enabled (0 messages dropped, 0 flushes, 0 overruns)\n    Console logging: level debugging\n    Monitor logging: level debugging\n    Buffer logging: disabled\n' + d.logging.map((h) => '    Logging to ' + h).join('\n'));
  show('ntp status', (d) => (d.ntp.length || d.ntpMaster ? 'Clock is ' + (d.ntpMaster ? 'synchronized, stratum 8, reference is 127.127.1.1' : 'synchronized, stratum 3, reference is ' + d.ntp[0]) : 'Clock is unsynchronized, stratum 16, no reference clock'));
  show('ntp associations', (d) => 'address         ref clock       st   when   poll reach  delay  offset   disp\n' + d.ntp.map((s) => '*~' + pad(s, 15) + pad('.GPS.', 16) + '2     14     64   377   1.231   0.512  0.044').join('\n'));
  show('ip ssh version', (d) => '');
  show('ntp <rest*>', () => '');

  /* ---------------- running-config ---------------- */
  function genConfig(d) {
    const L = ['Building configuration...', '', 'Current configuration : ' + (800 + d.order.length * 60) + ' bytes', '!', 'version 15.2', d.pwEnc ? 'service password-encryption' : 'no service password-encryption', '!', 'hostname ' + d.hostname, '!'];
    if (d.enable.secret) L.push('enable secret 5 ' + hashFor(d.enable.secret), '!'); if (d.enable.pw) L.push('enable password ' + (d.pwEnc ? '7 ' + t7(d.enable.pw) : d.enable.pw), '!');
    if (d.minLen) L.push('security passwords min-length ' + d.minLen); if (d.blockFor) L.push(d.blockFor);
    if (d.noDomainLookup) L.push('no ip domain lookup'); if (d.domain) L.push('ip domain-name ' + d.domain); if (d.dns) L.push('ip name-server ' + d.dns);
    if (d.type === 'router' && d.routing === false) L.push('no ip routing'); if (!d.cdp) L.push('no cdp run'); if (d.lldp) L.push('lldp run');
    if (d.ssh.v2) L.push('ip ssh version 2'); d.dhcp.excluded.forEach((e) => L.push('ip dhcp excluded-address ' + e));
    Object.keys(d.dhcp.pools).forEach((k) => { const p = d.dhcp.pools[k]; L.push('!', 'ip dhcp pool ' + k); if (p.net) L.push(' network ' + p.net + ' ' + p.mask); if (p.gw) L.push(' default-router ' + p.gw); if (p.dns) L.push(' dns-server ' + p.dns); if (p.domain) L.push(' domain-name ' + p.domain); });
    Object.keys(d.nat.pools).forEach((k) => { const p = d.nat.pools[k]; L.push('ip nat pool ' + k + ' ' + p.lo + ' ' + p.hi + ' netmask ' + p.mask); });
    Object.keys(d.users).forEach((u) => { const x = d.users[u]; L.push('username ' + u + (x.priv && x.priv !== 1 ? ' privilege ' + x.priv : '') + (x.secret ? ' secret 5 ' + hashFor(x.secret) : ' password ' + (d.pwEnc ? '7 ' + t7(x.pw) : x.pw))); });
    if (d.snoop && d.snoop.on) { L.push('ip dhcp snooping'); d.snoop.vlans.forEach((v) => L.push('ip dhcp snooping vlan ' + v)); }
    if (d.type === 'switch') { L.push('spanning-tree mode ' + d.stpMode); Object.keys(d.stpPrio).forEach((v) => L.push('spanning-tree vlan ' + v + ' priority ' + d.stpPrio[v])); if (d.portfast) L.push('spanning-tree portfast default'); }
    L.push('!');
    if (d.type === 'switch') Object.keys(d.vlans).map(Number).filter((v) => v > 1 && v < 1002).sort((a, b) => a - b).forEach((v) => L.push('vlan ' + v, ' name ' + d.vlans[v].name, '!'));
    d.order.forEach((n) => { const i = d.interfaces[n]; L.push('interface ' + n); if (i.sub && i.encap) L.push(' encapsulation dot1Q ' + i.encap); if (i.desc) L.push(' description ' + i.desc);
      if (i.sw) { if (i.swmode === 'access' || i.swmode === 'trunk') { if (i.swmode === 'trunk') L.push(' switchport trunk encapsulation dot1q'); if (i.swmode === 'access' && i.vlan !== 1) L.push(' switchport access vlan ' + i.vlan); if (i.swmode === 'trunk' && i.native !== 1) L.push(' switchport trunk native vlan ' + i.native); if (i.swmode === 'trunk' && i.allowed !== 'all') L.push(' switchport trunk allowed vlan ' + i.allowed); L.push(' switchport mode ' + i.swmode); } else if (i.swmode !== 'dynamic auto') L.push(' switchport mode ' + i.swmode); if (i.voice) L.push(' switchport voice vlan ' + i.voice); if (i.nonegotiate) L.push(' switchport nonegotiate');
        if (i.ps.on) { L.push(' switchport port-security'); if (i.ps.max > 1) L.push(' switchport port-security maximum ' + i.ps.max); if (i.ps.viol !== 'shutdown') L.push(' switchport port-security violation ' + i.ps.viol); if (i.ps.sticky) L.push(' switchport port-security mac-address sticky'); } if (i.portfast) L.push(' spanning-tree portfast'); if (i.bpduguard) L.push(' spanning-tree bpduguard enable'); if (i.ch) L.push(' channel-group ' + i.ch + ' mode ' + i.chMode); }
      else if (d.type === 'switch' && /^(Fast|Gig)/.test(n)) L.push(' no switchport');
      if (i.ip) L.push(' ip address ' + i.ip + ' ' + i.mask); else if (i.dhcp) L.push(' ip address dhcp'); else if (!i.sw && !/^Port-channel/.test(n)) L.push(' no ip address');
      i.helper.forEach((hlp) => L.push(' ip helper-address ' + hlp)); if (i.nat) L.push(' ip nat ' + i.nat); if (i.aclIn) L.push(' ip access-group ' + i.aclIn + ' in'); if (i.aclOut) L.push(' ip access-group ' + i.aclOut + ' out');
      if (i.ospfPid != null) L.push(' ip ospf ' + i.ospfPid + ' area ' + i.ospfArea); if (i.cost) L.push(' ip ospf cost ' + i.cost); if (i.ospfNet) L.push(' ip ospf network ' + i.ospfNet);
      if (i.stdby) { if (i.stdby.ip) L.push(' standby 1 ip ' + i.stdby.ip); if (i.stdby.prio) L.push(' standby 1 priority ' + i.stdby.prio); if (i.stdby.preempt) L.push(' standby 1 preempt'); }
      if (i.speed !== 'auto') L.push(' speed ' + i.speed); if (i.duplex !== 'auto') L.push(' duplex ' + i.duplex); if (i.shutdown && !/^(Loopback)/.test(n)) L.push(' shutdown'); L.push('!'); });
    if (d.ospf) { L.push('router ospf ' + d.ospf.pid); if (d.ospf.rid) L.push(' router-id ' + d.ospf.rid); if (d.ospf.refbw !== 100) L.push(' auto-cost reference-bandwidth ' + d.ospf.refbw); if (d.ospf.passiveDefault) L.push(' passive-interface default'); else d.ospf.passive.forEach((p) => L.push(' passive-interface ' + p)); d.ospf.networks.forEach((n) => L.push(' network ' + n.net + ' ' + n.wc + ' area ' + n.area)); if (d.ospf.defOrig) L.push(' default-information originate'); L.push('!'); }
    L.push('ip classless'); d.statics.forEach((s) => L.push('ip route ' + s.net + ' ' + n2ip(p2m(s.pre)) + ' ' + (s.nh || s.iface) + (s.ad !== 1 ? ' ' + s.ad : ''))); if (d.defaultGw) L.push('ip default-gateway ' + d.defaultGw);
    d.nat.statics.forEach((s) => L.push('ip nat inside source static ' + s.local + ' ' + s.global)); d.nat.rules.forEach((r) => L.push('ip nat inside source list ' + r.acl + (r.iface ? ' interface ' + r.iface : ' pool ' + r.pool) + (r.overload ? ' overload' : ''))); L.push('!');
    Object.keys(d.acls).forEach((k) => { const a = d.acls[k]; if (/^\d+$/.test(k)) a.rules.forEach((r) => L.push('access-list ' + k + ' ' + (r.action === 'remark' ? 'remark ' + r.text : r.raw))); else { L.push('ip access-list ' + a.type + ' ' + k); a.rules.forEach((r) => L.push(' ' + (r.action === 'remark' ? 'remark ' + r.text : r.raw))); } L.push('!'); });
    if (d.banner) L.push('banner motd ^C' + d.banner + '^C', '!');
    const ln = (title, o, isVty) => { L.push(title); if (o.exec) L.push(' exec-timeout ' + o.exec); if (o.pw) L.push(' password ' + (d.pwEnc ? '7 ' + t7(o.pw) : o.pw)); if (o.sync) L.push(' logging synchronous'); if (o.acl) L.push(' access-class ' + o.acl + ' in'); if (o.login) L.push(o.localLogin ? ' login local' : ' login'); if (isVty && o.transport !== 'all') L.push(' transport input ' + o.transport); };
    ln('line con 0', d.lines.con); ln('line vty 0 4', d.lines.vty, true); L.push('!', 'end'); return L.join('\n');
  }
  CLI.genConfig = genConfig;

  /* ---------------- persistence ---------------- */
  CLI.serialize = (d) => JSON.stringify(d);
  CLI.restore = (txt) => JSON.parse(txt);

  /* ---------------- terminal UI ---------------- */
  CLI.mount = function (host, d, opts) {
    opts = opts || {}; const h = Z.h;
    const out = h('div', { class: 'term-out', role: 'log', 'aria-live': 'polite' }), inp = h('input', { class: 'term-in', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'Terminal input' }), pr = h('span', { class: 'term-pr' });
    const row = h('div', { class: 'term-row' }, pr, inp);
    const term = h('div', { class: 'term', onclick: (e) => { if (!window.getSelection().toString()) inp.focus(); } }, h('div', { class: 'term-bar' }, h('i', { style: { background: '#ff5f56' } }), h('i', { style: { background: '#ffbd2e' } }), h('i', { style: { background: '#27c93f' } }), h('span', null, d.hostname + ' · Educational simulator, not a real Cisco device')), out, row);
    host.innerHTML = ''; host.append(term);
    let hist = [], hp = 0; const setPr = () => { pr.textContent = CLI.prompt(d); };
    const hl = (s) => Z.esc(s).replace(/(\bup\b)/g, '<span class="t-ok">$1</span>').replace(/(administratively down|\bdown\b|err-disabled|% [^\n]*)/g, '<span class="t-bad">$1</span>');
    const print = (txt, cls) => { if (txt === '' || txt == null) return; const el = h('div', { class: 'term-line ' + (cls || ''), html: cls === 'cmd' ? txt : hl(txt) }); out.append(el); out.scrollTop = out.scrollHeight; };
    const echo = (line, extra) => print('<span class="t-pr">' + Z.esc(CLI.prompt(d)) + '</span>' + Z.esc(line) + (extra || ''), 'cmd');
    CLI.print = null;
    function run(line) {
      echo(line); const r = CLI.exec(d, line); print(r); if (line.trim()) { hist.push(line); hp = hist.length; } setPr(); opts.onCommand && opts.onCommand(line, r); out.scrollTop = out.scrollHeight;
    }
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; run(v); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hp > 0) inp.value = hist[--hp]; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); inp.value = hp < hist.length - 1 ? hist[++hp] : ((hp = hist.length), ''); }
      else if (e.key === 'Tab') { e.preventDefault(); const c = CLI.complete(d, inp.value); if (c) inp.value = c; }
      else if (e.key === '?' ) { e.preventDefault(); echo(inp.value + '?'); print(CLI.help(d, inp.value)); out.scrollTop = out.scrollHeight; }
      else if ((e.key === 'z' || e.key === 'c') && e.ctrlKey) { e.preventDefault(); echo(inp.value + '^' + e.key.toUpperCase()); inp.value = ''; if (e.key === 'z' && d.mode !== 'user' && d.mode !== 'priv') { d.mode = 'priv'; d.ctx = {}; } setPr(); }
    });
    setPr(); print('User Access Verification\n(Educational Cisco IOS simulator: commands behave like IOS, but this is not a real device.)\nType ? for help, Tab to complete.\n');
    return { run, focus: () => inp.focus(), print, refresh: setPr, clear: () => { out.innerHTML = ''; } };
  };
})();
