/* Interactive visualizations, part 2: OSPF, FHRP, services, security, IPv6, wireless, automation. */
(function () {
  const CCNA = window.CCNA; const { h, esc } = CCNA; const V = CCNA.viz; const s = V.s;

  /* ---------- OSPF neighbor states ---------- */
  V.types['ospf-states'] = function (spec) {
    const F = V.frame('OSPF: from Down to Full adjacency');
    const svg = V.svg(640, 190, 'Two OSPF routers');
    svg.append(V.link(150, 95, 490, 95), V.device('router', 120, 95, 'R1', { sub: 'RID 1.1.1.1' }), V.device('router', 520, 95, 'R2', { sub: 'RID 2.2.2.2' }));
    const st1 = V.text(120, 30, 'Down', { 'font-weight': 700, fill: 'var(--aqua)' }), st2 = V.text(520, 30, 'Down', { 'font-weight': 700, fill: 'var(--aqua)' });
    svg.append(st1, st2); F.body.append(svg);
    const S = [
      ['Down', 'Down', null, 'No Hellos received yet. OSPF sends Hellos to 224.0.0.5 every 10 s on broadcast/point-to-point links (dead interval 40 s).'],
      ['Init', 'Down', ['Hello', 1], 'R2 receives R1\'s Hello but does not see its own RID listed in it yet: R2 is in <b>Init</b>.'],
      ['2-Way', '2-Way', ['Hello (sees 1.1.1.1)', 2], 'Each router sees its own RID in the other\'s Hello: <b>2-Way</b>. On broadcast segments DR/BDR election happens here, and DROTHERs stay 2-Way with each other.'],
      ['ExStart', 'ExStart', ['DBD (master?)', 1], '<b>ExStart</b>: they agree who is master (higher RID) and the starting sequence number. MTU mismatch typically stalls adjacencies here or in Exchange.'],
      ['Exchange', 'Exchange', ['DBD summaries', 2], '<b>Exchange</b>: Database Description packets list the LSA headers each router has.'],
      ['Loading', 'Loading', ['LSR / LSU', 1], '<b>Loading</b>: each asks for LSAs it is missing (LS Request) and receives them (LS Update), acknowledged with LSAck.'],
      ['Full', 'Full', ['LSAck', 2], '<b>Full</b>: link-state databases are identical. Each router runs SPF (Dijkstra) and installs best routes (AD 110).'],
    ];
    let k = 0;
    async function go(i) {
      const [a, b, pkt, txt] = S[i]; st1.textContent = a; st2.textContent = b; F.say(txt);
      if (pkt) await V.packet(svg, pkt[1] === 1 ? 150 : 490, 95, pkt[1] === 1 ? 490 : 150, 95, { label: pkt[0], color: i === 6 ? 'var(--green)' : 'var(--aqua)' });
    }
    F.ctrls.append(V.btn('Next state', () => { if (k < S.length - 1) go(++k); }, 'primary'), V.btn('Reset', () => { k = 0; go(0); }));
    go(0); return F.el;
  };

  /* ---------- OSPF DR/BDR election ---------- */
  V.types['ospf-dr'] = function (spec) {
    const F = V.frame('OSPF DR/BDR election on a broadcast segment');
    const R = (spec.routers || [{ n: 'R1', pri: 1, rid: '1.1.1.1' }, { n: 'R2', pri: 1, rid: '2.2.2.2' }, { n: 'R3', pri: 1, rid: '3.3.3.3' }, { n: 'R4', pri: 0, rid: '4.4.4.4' }]).map((r) => Object.assign({}, r));
    const wrap = h('div', { class: 'table-wrap' }); F.body.append(wrap);
    const ridN = (r) => V.ip2n(r.rid);
    function draw() {
      const elig = R.filter((r) => +r.pri > 0).sort((a, b) => b.pri - a.pri || ridN(b) - ridN(a));
      const dr = elig[0], bdr = elig[1];
      wrap.innerHTML = '';
      const tb = h('tbody');
      R.forEach((r) => {
        const pri = h('input', { type: 'number', min: 0, max: 255, value: r.pri, style: 'width:70px', 'aria-label': `${r.n} priority` });
        const rid = h('input', { type: 'text', value: r.rid, style: 'width:110px', 'aria-label': `${r.n} router ID` });
        pri.onchange = () => { r.pri = +pri.value; draw(); }; rid.onchange = () => { r.rid = rid.value.trim(); draw(); };
        const role = r === dr ? 'DR' : r === bdr ? 'BDR' : +r.pri === 0 ? 'DROTHER (priority 0: never DR)' : 'DROTHER';
        tb.append(h('tr', { class: r === dr ? 'win' : r === bdr ? 'match' : '' }, h('td', null, r.n), h('td', null, pri), h('td', null, rid), h('td', null, role)));
      });
      wrap.append(h('table', { class: 'rt' }, h('thead', null, h('tr', null, ['Router', 'Priority', 'Router ID', 'Role'].map((t) => h('th', null, t)))), tb));
      F.say(`Highest <b>priority</b> wins (default 1, 0 = ineligible); a tie goes to the highest <b>router ID</b>. DR: <b>${dr ? dr.n : 'none'}</b>, BDR: <b>${bdr ? bdr.n : 'none'}</b>. The election is <b>not preemptive</b>: a better router added later waits until the DR fails or OSPF is reset.`);
    }
    draw(); return F.el;
  };

  /* ---------- OSPF neighbor checklist ---------- */
  V.types['ospf-match'] = function () {
    const F = V.frame('What must match for two OSPF routers to become neighbors?');
    const items = [['Area ID', true, 'Both interfaces must be in the same area.'], ['Hello and dead timers', true, 'Must be identical (default 10/40 on broadcast and point-to-point).'], ['Subnet and mask', true, 'Interfaces must be in the same IP subnet with the same mask (broadcast/p2p networks).'], ['Authentication', true, 'Type and key must match if configured.'], ['Stub area flag', true, 'Both must agree whether the area is a stub.'], ['MTU', true, 'Mismatch: neighbors stick in ExStart/Exchange.'], ['Unique router ID', true, 'Duplicate RIDs break adjacency.'], ['Network type compatibility', true, 'e.g. broadcast vs point-to-point changes timers and DR election and can prevent Full.'], ['Process ID', false, 'Locally significant: R1 can run OSPF 1 and R2 OSPF 10 and still neighbor.'], ['Interface cost / reference bandwidth', false, 'Affects path choice, not adjacency.'], ['Priority', false, 'Only influences DR/BDR election.']];
    const ul = h('div', { style: 'display:grid;gap:6px' });
    items.forEach(([n, must, why]) => ul.append(h('div', { class: must ? 'clue' : 'noise' }, h('b', null, (must ? 'Must match: ' : 'Does not need to match: ') + n), ' — ', why)));
    F.body.append(ul); F.say('Exam favourite: the <b>process ID</b> does not need to match; area, timers, subnet, authentication and MTU do.');
    return F.el;
  };

  /* ---------- FHRP / HSRP failover ---------- */
  V.types.fhrp = function (spec) {
    const F = V.frame('First hop redundancy: one virtual gateway, two routers');
    const vip = spec.vip || '192.168.1.254';
    const svg = V.svg(640, 260, 'HSRP pair');
    svg.append(V.link(320, 200, 200, 80), V.link(320, 200, 440, 80), V.link(200, 80, 320, 20), V.link(440, 80, 320, 20));
    const r1 = V.device('router', 200, 80, 'R1', { sub: 'priority 110' }), r2 = V.device('router', 440, 80, 'R2', { sub: 'priority 100' });
    svg.append(V.device('cloud', 320, 22, ''), r1, r2, V.device('switch', 320, 200, 'SW'), V.device('pc', 120, 225, 'Host', { sub: `gateway ${vip}` }), V.link(140, 220, 292, 205));
    const t1 = V.text(200, 132, 'Active', { 'font-weight': 700, fill: 'var(--green)' }), t2 = V.text(440, 132, 'Standby', { 'font-weight': 700, fill: 'var(--muted)' });
    svg.append(t1, t2); F.body.append(svg);
    let r1up = true; const R = V.runner();
    async function send() { const t = R.start(); const to = r1up ? 200 : 440; await V.packet(svg, 120, 222, 320, 200, { label: `to ${vip}` }); if (!R.live(t)) return; await V.packet(svg, 320, 200, to, 85, { label: 'VIP', color: 'var(--green)' }); }
    function draw() {
      r1.style.opacity = r1up ? 1 : .3; t1.textContent = r1up ? 'Active' : 'Failed'; t1.setAttribute('style', `fill:${r1up ? 'var(--green)' : 'var(--red)'}`);
      t2.textContent = r1up ? 'Standby' : 'Active'; t2.setAttribute('style', `fill:${r1up ? 'var(--muted)' : 'var(--green)'}`);
      F.say(r1up ? `Hosts use the <b>virtual IP ${vip}</b> (virtual MAC 0000.0c07.acXX for HSRPv1) as their default gateway. R1 has the higher priority, so it is <b>active</b> and answers for the VIP.` : 'R1 stopped sending Hellos (hold time 10 s by default). R2 becomes <b>active</b> and takes over the same virtual IP and MAC, so hosts change nothing. With <code>standby preempt</code>, R1 takes back the role when it returns.');
    }
    F.ctrls.append(V.btn('Host sends traffic', send, 'primary'), V.btn('Fail / restore R1', () => { r1up = !r1up; draw(); }));
    draw(); return F.el;
  };

  /* ---------- ACL ---------- */
  V.types.acl = function (spec) {
    const F = V.frame(spec.title || 'Access list: top-down, first match wins');
    const entries = (spec.entries || ['permit 10.1.1.0 0.0.0.255', 'deny any']).map((e) => parseAce(typeof e === 'string' ? e : `${e.a || e.action || ''} ${e.m || e.match || ''}`));
    const pkt = Object.assign({ src: '10.1.1.25', dst: '192.168.10.5', proto: 'tcp', port: 80 }, spec.packet && typeof spec.packet === 'object' ? spec.packet : {});
    const src = h('input', { type: 'text', value: pkt.src, 'aria-label': 'Source IP' }), dst = h('input', { type: 'text', value: pkt.dst, 'aria-label': 'Destination IP' });
    const proto = h('select', { 'aria-label': 'Protocol' }, ['ip', 'tcp', 'udp', 'icmp'].map((p) => h('option', null, p))); proto.value = pkt.proto;
    const port = h('input', { type: 'number', value: pkt.port, min: 0, max: 65535, 'aria-label': 'Destination port', style: 'width:90px' });
    F.body.append(h('div', { class: 'pkt-form' }, 'Packet: src', src, 'dst', dst, proto, 'port', port, V.btn('Test packet', run, 'primary')));
    const tbl = h('table', { class: 'rt' }); const tb = h('tbody'); tbl.append(tb);
    const rows = entries.map((e, i) => { const tr = h('tr', null, h('td', null, String((i + 1) * 10)), h('td', null, e.raw)); tb.append(tr); return tr; });
    const imp = h('tr', { class: 'muted' }, h('td', null, '—'), h('td', null, 'deny any (implicit, invisible)')); tb.append(imp);
    F.body.append(h('div', { class: 'table-wrap' }, tbl));
    const R = V.runner();
    async function run() {
      const t = R.start(); const p = { src: src.value.trim(), dst: dst.value.trim(), proto: proto.value, port: +port.value };
      [...rows, imp].forEach((r) => (r.className = ''));
      for (let i = 0; i < entries.length; i++) {
        if (!R.live(t)) return; rows[i].className = 'scan'; await V.wait(420);
        if (matches(entries[i], p)) { rows[i].className = entries[i].action === 'permit' ? 'win' : 'match'; F.say(`Matches line ${(i + 1) * 10}: <b>${entries[i].action.toUpperCase()}</b>. Processing stops — later lines are never checked.`); return; }
        rows[i].className = 'nomatch';
      }
      imp.className = 'match'; F.say('No line matched, so the <b>implicit deny any</b> at the end drops the packet. An ACL with only deny lines blocks everything.');
    }
    F.say('Wildcard mask bits: <b>0 = must match</b>, 1 = ignore. <code>host x</code> = wildcard 0.0.0.0, <code>any</code> = 255.255.255.255.');
    return F.el;
  };
  function parseAddr(tok, i) {
    if (tok[i] === 'any') return [{ a: '0.0.0.0', w: '255.255.255.255' }, i + 1];
    if (tok[i] === 'host') return [{ a: tok[i + 1], w: '0.0.0.0' }, i + 2];
    if (/^\d+\.\d+\.\d+\.\d+$/.test(tok[i + 1] || '')) return [{ a: tok[i], w: tok[i + 1] }, i + 2];
    return [{ a: tok[i], w: '0.0.0.0' }, i + 1];
  }
  function parseAce(raw) {
    const tok = raw.trim().split(/\s+/); const e = { raw, action: tok[0] }; let i = 1;
    if (['ip', 'tcp', 'udp', 'icmp'].includes(tok[1])) { e.proto = tok[1]; i = 2; [e.src, i] = parseAddr(tok, i); [e.dst, i] = parseAddr(tok, i); if (tok[i] === 'eq') e.port = +({ www: 80, telnet: 23, ssh: 22, ftp: 21, domain: 53, smtp: 25, snmp: 161, tftp: 69, bootps: 67, ntp: 123 }[tok[i + 1]] || tok[i + 1]); }
    else { [e.src, i] = parseAddr(tok, i); }
    return e;
  }
  const wmatch = (ip, m) => ((V.ip2n(ip) ^ V.ip2n(m.a)) & ~V.ip2n(m.w)) >>> 0 === 0;
  function matches(e, p) {
    if (!e.proto) return wmatch(p.src, e.src);
    if (e.proto !== 'ip' && e.proto !== p.proto) return false;
    if (!wmatch(p.src, e.src) || !wmatch(p.dst, e.dst)) return false;
    if (e.port != null && e.port !== p.port) return false;
    return true;
  }
  V.aclMatch = matches; V.parseAce = parseAce;

  /* ---------- DHCP DORA ---------- */
  V.types.dhcp = function (spec) {
    const F = V.frame(spec.relay ? 'DHCP across a router: the relay agent' : 'DHCP: Discover, Offer, Request, Acknowledge');
    const svg = V.svg(640, 200, 'DHCP exchange');
    const relay = !!spec.relay; const cx = 90, sx = 560, rx = 320;
    svg.append(V.link(cx, 100, sx, 100));
    svg.append(V.device('pc', cx, 100, 'Client', { sub: '0.0.0.0 (no IP yet)' }));
    if (relay) svg.append(V.device('router', rx, 100, 'R1', { sub: 'ip helper-address' }));
    svg.append(V.device('server', sx, 95, 'DHCP server', { sub: '10.0.0.5' }));
    F.body.append(svg);
    const msgs = relay ? [
      ['Discover', cx, rx, 'Client broadcasts DHCPDISCOVER (src 0.0.0.0:68 → 255.255.255.255:67). Routers do not forward broadcasts…'],
      ['Discover', rx, sx, '…so R1, configured with <code>ip helper-address 10.0.0.5</code> on the client-facing interface, relays it as <b>unicast</b> to the server and fills in the giaddr (gateway address) so the server picks the right pool.'],
      ['Offer', sx, rx, 'Server unicasts DHCPOFFER to the relay with a proposed address, mask, gateway, DNS and lease time.'],
      ['Offer', rx, cx, 'R1 passes the offer to the client.'],
      ['Request', cx, rx, 'Client broadcasts DHCPREQUEST for the offered address (this also tells other servers their offers were declined).'],
      ['Request', rx, sx, 'Relayed to the server.'],
      ['Ack', sx, rx, 'Server confirms with DHCPACK.'],
      ['Ack', rx, cx, 'Client configures the address. It renews at 50% of the lease (T1) directly with the server.'],
    ] : [
      ['Discover', cx, sx, '<b>D</b>iscover: client broadcasts from 0.0.0.0 UDP 68 to 255.255.255.255 UDP 67 — "is there a DHCP server?"'],
      ['Offer', sx, cx, '<b>O</b>ffer: server proposes an address plus mask, default gateway, DNS server and lease time.'],
      ['Request', cx, sx, '<b>R</b>equest: client asks for the offered address (broadcast, so other servers learn their offers were declined).'],
      ['Ack', sx, cx, '<b>A</b>cknowledge: server confirms. The client may ARP-probe the address, then uses it. Renewal starts at 50% of the lease.'],
    ];
    let k = -1; const R = V.runner();
    async function step() { if (k >= msgs.length - 1) { k = -1; F.say('Restarted. Press <b>Next message</b>.'); return; } const m = msgs[++k]; const t = R.start(); F.say(m[3]); await V.packet(svg, m[1], 100, m[2], 100, { label: m[0], color: /Ack/.test(m[0]) ? 'var(--green)' : /Offer/.test(m[0]) ? 'var(--aqua)' : 'var(--amber)' }); }
    F.ctrls.append(V.btn('Next message', step, 'primary')); F.say('Step through the four messages (remember <b>DORA</b>).');
    return F.el;
  };

  /* ---------- DNS ---------- */
  V.types.dns = function () {
    const F = V.frame('DNS: resolving www.example.com');
    const svg = V.svg(660, 250, 'DNS resolution');
    const P = { c: [70, 125], r: [240, 125], root: [470, 35], tld: [580, 125], auth: [470, 215] };
    svg.append(V.link(...P.c, ...P.r), V.link(...P.r, ...P.root), V.link(...P.r, ...P.tld), V.link(...P.r, ...P.auth));
    svg.append(V.device('pc', ...P.c, 'Client'), V.device('server', ...P.r, 'Resolver', { sub: 'ip name-server' }), V.device('server', ...P.root, 'Root (.)'), V.device('server', ...P.tld, '.com TLD'), V.device('server', ...P.auth, 'example.com'));
    F.body.append(svg);
    const steps = [[P.c, P.r, 'A?', 'Client sends a query (UDP 53) for the A record of www.example.com to its configured DNS server.'], [P.r, P.root, 'query', 'The resolver does not have it cached, so it asks a root server…'], [P.root, P.r, 'refer .com', '…which refers it to the .com TLD servers.'], [P.r, P.tld, 'query', 'Resolver asks a .com server…'], [P.tld, P.r, 'refer', '…which refers it to example.com\'s authoritative servers.'], [P.r, P.auth, 'query', 'Resolver asks the authoritative server…'], [P.auth, P.r, 'A 93.184.216.34', '…which answers with the A record and a TTL.'], [P.r, P.c, 'answer', 'The resolver caches the answer for the TTL and replies. A = IPv4, AAAA = IPv6, CNAME = alias, MX = mail, PTR = reverse lookup.']];
    let k = -1;
    F.ctrls.append(V.btn('Next step', async () => { if (k >= steps.length - 1) k = -1; const [a, b, l, t] = steps[++k]; F.say(t); await V.packet(svg, a[0], a[1], b[0], b[1], { label: l, color: k === steps.length - 1 ? 'var(--green)' : 'var(--aqua)' }); }, 'primary'));
    F.say('Press <b>Next step</b> to follow a recursive lookup.');
    return F.el;
  };

  /* ---------- NAT / PAT ---------- */
  V.types.nat = function (spec) {
    const F = V.frame(spec.pat === false ? 'Static / dynamic NAT translation' : 'PAT (NAT overload): many inside hosts share one public address');
    const pub = spec.public || '203.0.113.5';
    const svg = V.svg(660, 230, 'NAT router');
    svg.append(V.link(90, 60, 300, 115), V.link(90, 170, 300, 115), V.link(330, 115, 560, 115));
    svg.append(V.device('pc', 90, 60, 'PC1', { sub: '10.1.1.10' }), V.device('pc', 90, 170, 'PC2', { sub: '10.1.1.11' }), V.device('router', 315, 115, 'R1', { sub: `outside ${pub}` }), V.device('server', 570, 110, 'Web server', { sub: '198.51.100.7' }));
    svg.append(V.text(200, 30, 'inside', { fill: 'var(--muted)' }), V.text(450, 30, 'outside', { fill: 'var(--muted)' }));
    F.body.append(svg);
    const tbl = h('table', { class: 'rt' }, h('thead', null, h('tr', null, ['Inside local', 'Inside global', 'Outside global'].map((t) => h('th', null, t)))));
    const tb = h('tbody'); tbl.append(tb); F.body.append(h('div', { class: 'table-wrap' }, tbl));
    const pat = spec.pat !== false; let n = 0;
    async function send(i) {
      const [x, y, ip] = i === 0 ? [90, 60, '10.1.1.10'] : [90, 170, '10.1.1.11'];
      const sp = 50000 + i * 11 + n++; const gport = pat ? 1024 + n : sp;
      await V.packet(svg, x, y, 315, 115, { label: `${ip}:${sp}` });
      const il = `${ip}:${sp}`, ig = pat ? `${pub}:${gport}` : `${i === 0 ? '203.0.113.10' : '203.0.113.11'}`;
      tb.append(h('tr', { class: 'match' }, h('td', null, il), h('td', null, ig), h('td', null, '198.51.100.7:443')));
      F.say(`R1 rewrites the <b>source</b>: inside local <b>${il}</b> becomes inside global <b>${ig}</b>${pat ? ' — PAT tells flows apart by port number' : ''}. Replies to ${ig} are translated back using this table.`);
      await V.packet(svg, 315, 115, 560, 115, { label: ig, color: 'var(--aqua)' });
    }
    F.ctrls.append(V.btn('PC1 opens a session', () => send(0), 'primary'), V.btn('PC2 opens a session', () => send(1)), V.btn('Clear', () => { tb.innerHTML = ''; }));
    F.say('<b>Inside local</b> = real private address. <b>Inside global</b> = what the outside sees. <b>Outside global</b> = the real public address of the remote host.');
    return F.el;
  };

  /* ---------- TCP vs UDP ---------- */
  V.types.tcp = function () {
    const F = V.frame('TCP three-way handshake versus UDP');
    const svg = V.svg(640, 300, 'Client and server timelines');
    svg.append(V.text(140, 24, 'Client', { 'font-weight': 700 }), V.text(500, 24, 'Server', { 'font-weight': 700 }), s('line', { x1: 140, y1: 34, x2: 140, y2: 290, stroke: 'var(--line-strong)', 'stroke-width': 2 }), s('line', { x1: 500, y1: 34, x2: 500, y2: 290, stroke: 'var(--line-strong)', 'stroke-width': 2 }));
    F.body.append(svg); const drawn = [];
    function arrow(y, ltr, label, col) { const x1 = ltr ? 140 : 500, x2 = ltr ? 500 : 140; const g = s('g', { class: 'revealed' }); g.append(s('line', { x1, y1: y, x2, y2: y + 26, stroke: col, 'stroke-width': 2.5 })); g.append(s('circle', { cx: x2, cy: y + 26, r: 4, fill: col })); g.append(V.text(320, y + 8, label, { 'font-size': 12, 'font-weight': 700, fill: col })); svg.append(g); drawn.push(g); }
    const clear = () => drawn.splice(0).forEach((g) => g.remove());
    async function tcp() { clear(); const seq = [['SYN  seq=100', 1], ['SYN-ACK  seq=300 ack=101', 0], ['ACK  ack=301', 1], ['data (seq 101…)', 1], ['ACK (window grows)', 0]]; for (let i = 0; i < seq.length; i++) { arrow(44 + i * 48, seq[i][1], seq[i][0], i < 3 ? 'var(--blue)' : 'var(--aqua)'); await V.wait(500); } F.say('<b>TCP</b> (protocol 6) is connection-oriented: SYN, SYN-ACK, ACK before data; sequence numbers, acknowledgments, retransmission, windowing (flow control) and ordered delivery. Header 20+ bytes. Used by HTTP/S, SSH, Telnet, FTP, SMTP.'); }
    async function udp() { clear(); for (let i = 0; i < 4; i++) { arrow(44 + i * 48, 1, `datagram ${i + 1}`, 'var(--amber)'); await V.wait(300); } F.say('<b>UDP</b> (protocol 17) just sends: no handshake, no acknowledgments, no retransmission, no ordering. 8-byte header, low latency. Used by DNS queries, DHCP, TFTP, SNMP, syslog, VoIP/RTP.'); }
    F.ctrls.append(V.btn('Show TCP', tcp, 'primary'), V.btn('Show UDP', udp));
    F.say('Compare how each protocol starts sending.'); return F.el;
  };

  /* ---------- OSI encapsulation ---------- */
  V.types.osi = function () {
    const F = V.frame('OSI and TCP/IP: encapsulation layer by layer');
    const L = [['7 Application', 'Data', 'HTTP, DNS, DHCP, SSH, SNMP', 'Application'], ['6 Presentation', 'Data', 'Encoding, encryption (TLS), compression', 'Application'], ['5 Session', 'Data', 'Session setup and teardown', 'Application'], ['4 Transport', 'Segment / datagram', 'TCP, UDP — ports, reliability', 'Transport'], ['3 Network', 'Packet', 'IPv4, IPv6, ICMP, OSPF — routers', 'Internet'], ['2 Data link', 'Frame', 'Ethernet, 802.11, MAC addresses — switches', 'Network access'], ['1 Physical', 'Bits', 'Cables, signals, connectors, hubs', 'Network access']];
    const box = h('div', { style: 'display:grid;gap:5px' });
    const rows = L.map(([n, pdu, ex, tcp], i) => { const r = h('button', { class: 'dd-item', type: 'button', style: 'display:grid;grid-template-columns:150px 140px 1fr;gap:8px;cursor:pointer' }, h('b', null, n), h('span', { class: 'mono' }, pdu), h('span', { class: 'muted' }, ex)); r.onclick = () => { rows.forEach((x) => x.classList.remove('sel')); r.classList.add('sel'); F.say(`<b>${n}</b> — PDU: ${pdu}. TCP/IP layer: <b>${tcp}</b>. Examples: ${ex}.`); }; box.append(r); return r; });
    F.body.append(box);
    F.ctrls.append(V.btn('Animate encapsulation', async () => { for (let i = 3; i < 7; i++) { rows.forEach((x) => x.classList.remove('sel')); rows[i].classList.add('sel'); F.say(['Transport adds source/destination <b>ports</b> → segment.', 'Network adds source/destination <b>IP addresses</b> → packet.', 'Data link adds source/destination <b>MAC addresses</b> and FCS trailer → frame.', 'Physical sends the frame as <b>bits</b> on the medium.'][i - 3]); await V.wait(1100); } }, 'primary'));
    F.say('Click a layer. Mnemonic top-down: <i>All People Seem To Need Data Processing</i>.'); return F.el;
  };

  /* ---------- IPv6: EUI-64 + compression ---------- */
  V.types.eui64 = function (spec) {
    const F = V.frame('EUI-64: building an interface ID from a MAC address');
    const mac = h('input', { type: 'text', value: spec.mac || '0050.3e12.ab34', 'aria-label': 'MAC address', style: 'width:150px' });
    const pre = h('input', { type: 'text', value: spec.prefix || '2001:db8:1:1::/64', 'aria-label': 'IPv6 /64 prefix', style: 'width:170px' });
    F.ctrls.append('MAC', mac, 'Prefix', pre, V.btn('Derive', draw, 'primary'));
    const out = h('div', { style: 'display:grid;gap:8px' }); F.body.append(out);
    function draw() {
      const m = mac.value.toLowerCase().replace(/[^0-9a-f]/g, '');
      if (m.length !== 12) { F.say('Enter a 48-bit MAC (12 hex digits).'); return; }
      const first = parseInt(m.slice(0, 2), 16), flipped = (first ^ 0x02).toString(16).padStart(2, '0');
      const id = flipped + m.slice(2, 6) + 'fffe' + m.slice(6);
      const groups = id.match(/.{4}/g).map((g) => g.replace(/^0+(?=.)/, ''));
      const p = pre.value.split('/')[0].replace(/::$/, '').split(':').filter(Boolean);
      const full = p.concat(groups).join(':');
      out.innerHTML = '';
      const row = (k, v) => out.append(h('div', { class: 'fact' }, h('div', { class: 'k' }, k), h('div', { class: 'v', html: v })));
      row('1. Split the MAC in half', `${m.slice(0, 6)} | ${m.slice(6)}`);
      row('2. Insert FFFE in the middle', `${m.slice(0, 6)}<b style="color:var(--aqua)">fffe</b>${m.slice(6)}`);
      row(`3. Flip the 7th bit (U/L) of the first byte: ${m.slice(0, 2)} = ${first.toString(2).padStart(8, '0')} → ${parseInt(flipped, 16).toString(2).padStart(8, '0')}`, `<b style="color:var(--aqua)">${flipped}</b>${id.slice(2)}`);
      row('4. Interface ID (64 bits)', groups.join(':'));
      row('5. Prefix + interface ID', full);
      F.say('Configured with <code>ipv6 address ' + esc(pre.value) + ' eui-64</code>. SLAAC hosts may use EUI-64 too, though most OSes now randomise the interface ID for privacy.');
    }
    draw(); return F.el;
  };
  V.types.ipv6 = function (spec) {
    const F = V.frame('IPv6 address: compress, expand and identify the type');
    const inp = h('input', { type: 'text', value: spec.addr || '2001:0db8:0000:0000:0000:ff00:0042:8329', 'aria-label': 'IPv6 address', style: 'width:330px;max-width:100%' });
    F.ctrls.append(inp, V.btn('Analyse', draw, 'primary'));
    const out = h('div', { class: 'subnet-facts' }); F.body.append(out);
    function expand(a) { a = a.toLowerCase().split('/')[0]; let [l, r] = a.split('::'); const L = l ? l.split(':') : [], Rr = r != null ? (r ? r.split(':') : []) : null; const fill = Rr ? Array(8 - L.length - Rr.length).fill('0') : []; return (Rr ? L.concat(fill, Rr) : L).map((g) => g.padStart(4, '0')); }
    function compress(g) { const s2 = g.map((x) => x.replace(/^0+(?=.)/, '')); let best = [-1, 0]; for (let i = 0; i < 8;) { if (s2[i] === '0') { let j = i; while (j < 8 && s2[j] === '0') j++; if (j - i > best[1]) best = [i, j - i]; i = j; } else i++; } if (best[1] < 2) return s2.join(':'); return (s2.slice(0, best[0]).join(':') + '::' + s2.slice(best[0] + best[1]).join(':')).replace(/^:(?=:)/, '').replace(/(?<=:):$/, ''); }
    function type(g) { const f = parseInt(g[0], 16); if (g.every((x) => x === '0000')) return 'Unspecified (::)'; if (g.slice(0, 7).every((x) => x === '0000') && g[7] === '0001') return 'Loopback (::1)'; if ((f & 0xffc0) === 0xfe80) return 'Link-local unicast (FE80::/10) — never routed'; if ((f & 0xfe00) === 0xfc00) return 'Unique local (FC00::/7, in practice FD00::/8) — private, routable inside the organisation'; if ((f & 0xff00) === 0xff00) return 'Multicast (FF00::/8)' + (g[0] === 'ff02' ? ' — link-local scope' : ''); if ((f & 0xe000) === 0x2000) return 'Global unicast (2000::/3) — publicly routable'; return 'Other / reserved'; }
    function draw() {
      const v = inp.value.trim(); if (!/^[0-9a-fA-F:]+(\/\d+)?$/.test(v) || (v.match(/::/g) || []).length > 1) { F.say('That is not a valid IPv6 address. <b>::</b> may appear only once.'); return; }
      const g = expand(v); if (g.length !== 8) { F.say('An IPv6 address has exactly eight 16-bit groups.'); return; }
      out.innerHTML = '';
      [['Full form', g.join(':')], ['Compressed', compress(g)], ['Type', type(g)], ['Prefix (first 64 bits)', g.slice(0, 4).join(':')], ['Interface ID', g.slice(4).join(':')]].forEach(([k, val]) => out.append(h('div', { class: 'fact' }, h('div', { class: 'k' }, k), h('div', { class: 'v' }, val))));
      F.say('Rules: drop <b>leading</b> zeros in each group (never trailing ones), and replace <b>one</b> longest run of all-zero groups with <code>::</code>.');
    }
    draw(); return F.el;
  };

  /* ---------- wireless channels ---------- */
  V.types.channels = function () {
    const F = V.frame('2.4 GHz channels: why 1, 6 and 11');
    const svg = V.svg(660, 220, '2.4 GHz channel overlap');
    const x = (ch) => 40 + (ch - 1) * 46;
    for (let ch = 1; ch <= 13; ch++) {
      const key = [1, 6, 11].includes(ch);
      svg.append(s('path', { d: `M${x(ch) - 100} 180 Q ${x(ch)} ${key ? 30 : 70} ${x(ch) + 100} 180`, fill: 'none', stroke: key ? 'var(--blue)' : 'var(--line-strong)', 'stroke-width': key ? 3 : 1.5, opacity: key ? 1 : .8, class: 'fade', 'data-ch': ch }));
      svg.append(V.text(x(ch), 200, String(ch), { 'font-size': 12, 'font-weight': key ? 700 : 400 }));
    }
    svg.append(s('line', { x1: 0, y1: 180, x2: 660, y2: 180, stroke: 'var(--ink-2)', 'stroke-width': 1.5 }));
    F.body.append(svg);
    F.say('Each 2.4 GHz channel is ~22 MHz wide but centres are only 5 MHz apart, so neighbours overlap. In most regions only <b>1, 6 and 11</b> do not overlap. 5 GHz offers many more non-overlapping 20 MHz channels (and 6 GHz with Wi-Fi 6E even more), which is why it suits dense deployments.');
    return F.el;
  };

  /* ---------- CAPWAP / split MAC ---------- */
  V.types.capwap = function () {
    const F = V.frame('Lightweight AP and WLC: CAPWAP and split MAC');
    const svg = V.svg(660, 210, 'AP to WLC tunnel');
    svg.append(V.link(110, 110, 330, 110), V.link(330, 110, 550, 110));
    svg.append(V.device('ap', 110, 110, 'Lightweight AP', { sub: 'access port' }), V.device('switch', 330, 110, 'Campus network', { sub: 'routed L3' }), V.device('wlc', 550, 110, null));
    const tun = s('path', { d: 'M120 92 C 260 40, 420 40, 545 92', fill: 'none', stroke: 'var(--aqua)', 'stroke-width': 3, class: 'flow' }); svg.append(tun);
    svg.append(V.text(330, 42, 'CAPWAP tunnel: control UDP 5246 (DTLS) · data UDP 5247', { 'font-size': 12, fill: 'var(--aqua)', 'font-weight': 700 }));
    F.body.append(svg);
    const tbl = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Done by the AP (real-time)'), h('th', null, 'Done by the WLC (management)'))),
      h('tbody', null, [['Beacons and probe responses', 'Authentication and association'], ['Frame acknowledgments and retransmits', 'Security policy, 802.1X / RADIUS'], ['Encryption / decryption of frames', 'RF management, channel and power'], ['Queuing and prioritisation', 'Roaming between APs, QoS policy']].map(([a, b]) => h('tr', null, h('td', null, a), h('td', null, b)))));
    F.body.append(h('div', { class: 'table-wrap' }, tbl));
    F.say('<b>Split MAC</b>: 802.11 MAC duties are divided between AP and WLC. In <b>local mode</b> all client traffic is tunnelled to the WLC; in <b>FlexConnect</b> the AP can switch traffic locally at a branch if the WAN to the WLC fails.');
    return F.el;
  };

  /* ---------- SDN planes ---------- */
  V.types.sdn = function () {
    const F = V.frame('Controller-based networking: planes and APIs');
    const svg = V.svg(660, 300, 'SDN architecture');
    const box = (y, hgt, label, col, sub) => { const g = s('g', { class: 'fade', style: 'cursor:pointer' }); g.append(s('rect', { x: 120, y, width: 420, height: hgt, rx: 10, fill: 'var(--surface)', stroke: col, 'stroke-width': 2 })); g.append(V.text(330, y + hgt / 2 + 1, label, { 'font-weight': 700, fill: col })); if (sub) g.append(V.text(330, y + hgt / 2 + 18, sub, { 'font-size': 11, fill: 'var(--muted)' })); svg.append(g); return g; };
    const apps = box(14, 46, 'Applications / scripts / Ansible', 'var(--ink-2)', 'ask the controller for intent');
    const ctrl = box(112, 60, 'SDN controller (Catalyst Center, APIC)', 'var(--blue)', 'centralised control plane, network-wide view');
    const devs = box(232, 54, 'Network devices', 'var(--aqua)', 'data plane: forward frames and packets');
    const nb = s('line', { x1: 330, y1: 60, x2: 330, y2: 112, stroke: 'var(--green)', 'stroke-width': 3, class: 'flow' }), sb = s('line', { x1: 330, y1: 172, x2: 330, y2: 232, stroke: 'var(--amber)', 'stroke-width': 3, class: 'flow' });
    svg.append(nb, sb, V.text(470, 92, 'Northbound API (REST, JSON)', { 'font-size': 12, fill: 'var(--green)', 'font-weight': 700 }), V.text(480, 206, 'Southbound API (NETCONF, OpenFlow, OpFlex, CLI/SNMP)', { 'font-size': 11.5, fill: 'var(--amber)', 'font-weight': 700 }));
    F.body.append(svg);
    apps.onclick = () => F.say('Applications sit above the controller and use the <b>northbound</b> API, usually REST over HTTPS with JSON.');
    ctrl.onclick = () => F.say('The controller centralises the <b>control plane</b> decisions and the management view, so policy is defined once and pushed everywhere.');
    devs.onclick = () => F.say('Devices keep the <b>data plane</b> (forwarding). The <b>management plane</b> (SSH, SNMP) and some control functions may remain local.');
    F.say('Click each layer. <b>Northbound</b> = controller ↔ apps. <b>Southbound</b> = controller ↔ devices.');
    return F.el;
  };

  /* ---------- JSON explorer ---------- */
  V.types.json = function (spec) {
    const F = V.frame('JSON: objects, arrays, keys and values');
    const src = spec.text || '{\n  "device": "SW1",\n  "interfaces": [\n    {"name": "Gi1/0/1", "vlan": 10, "enabled": true},\n    {"name": "Gi1/0/2", "vlan": 20, "enabled": false}\n  ],\n  "location": null\n}';
    const pre = h('pre', { class: 'cli', style: 'white-space:pre-wrap' });
    let html = ''; const re = /("(?:[^"\\]|\\.)*")(\s*:)?|(\btrue\b|\bfalse\b|\bnull\b)|(-?\d+(?:\.\d+)?)|([{}\[\]])|([,:])|(\s+)|(.)/g; let m;
    while ((m = re.exec(src))) {
      if (m[1] && m[2]) html += `<span class="k" data-t="key" title="key (always a string in double quotes)">${esc(m[1])}</span>${esc(m[2])}`;
      else if (m[1]) html += `<span class="n" data-t="string value" title="string value">${esc(m[1])}</span>`;
      else if (m[3]) html += `<span class="n" data-t="${m[3] === 'null' ? 'null value' : 'boolean value'}" title="value">${m[3]}</span>`;
      else if (m[4]) html += `<span class="n" data-t="number value" title="number value">${m[4]}</span>`;
      else if (m[5]) html += `<span class="p" data-t="${'{}'.includes(m[5]) ? 'object delimiter { } — an unordered set of key:value pairs' : 'array delimiter [ ] — an ordered list of values'}" style="font-weight:700;cursor:help">${m[5]}</span>`;
      else html += esc(m[0]);
    }
    pre.innerHTML = html; F.body.append(pre);
    pre.addEventListener('click', (e) => { const t = e.target.closest('[data-t]'); if (t) F.say(`<code>${esc(t.textContent)}</code> is a <b>${t.dataset.t}</b>.`); });
    F.say('Click any token. Keys are strings in double quotes; values can be string, number, true/false, null, object { } or array [ ].');
    return F.el;
  };

  /* ---------- REST ---------- */
  V.types.rest = function () {
    const F = V.frame('REST: CRUD operations and HTTP');
    const rows = [['Create', 'POST', '201 Created'], ['Read', 'GET', '200 OK'], ['Update (replace)', 'PUT', '200 OK / 204'], ['Update (partial)', 'PATCH', '200 OK'], ['Delete', 'DELETE', '200 / 204 No Content']];
    const t = h('table', { class: 'rt' }, h('thead', null, h('tr', null, ['CRUD', 'HTTP verb', 'Typical success'].map((x) => h('th', null, x)))), h('tbody', null, rows.map((r) => h('tr', null, r.map((c) => h('td', null, c)))))); F.body.append(h('div', { class: 'table-wrap' }, t));
    F.body.append(h('pre', { class: 'cli', html: CCNA.highlightCli('$ curl -X GET https://controller/api/v1/devices \\\n    -H "Accept: application/json" -H "X-Auth-Token: eyJ0..."\nHTTP/1.1 200 OK\nContent-Type: application/json') }));
    F.say('REST is <b>stateless</b> client-server over HTTP(S); each request carries its own authentication (token or basic auth). Errors: <b>400</b> bad request, <b>401</b> unauthenticated, <b>403</b> forbidden, <b>404</b> not found, <b>500</b> server error.');
    return F.el;
  };

  /* ---------- QoS policing vs shaping ---------- */
  V.types.qos = function () {
    const F = V.frame('Policing versus shaping');
    const svg = V.svg(660, 220, 'Traffic rate over time');
    const data = [3, 7, 9, 4, 8, 10, 3, 2, 9, 6, 4, 8];
    const X = (i) => 50 + i * 48, Y = (v) => 190 - v * 15, cir = 6;
    svg.append(s('line', { x1: 40, y1: 190, x2: 640, y2: 190, stroke: 'var(--ink-2)' }), s('line', { x1: 40, y1: Y(cir), x2: 640, y2: Y(cir), stroke: 'var(--red)', 'stroke-dasharray': '6 5', 'stroke-width': 2 }), V.text(600, Y(cir) - 6, 'CIR', { 'font-size': 12, fill: 'var(--red)', 'font-weight': 700 }));
    const g = s('g'); svg.append(g); F.body.append(svg);
    function draw(mode) {
      g.innerHTML = ''; let carry = 0;
      data.forEach((v, i) => {
        let out = v, drop = 0;
        if (mode === 'police') { out = Math.min(v, cir); drop = v - out; }
        if (mode === 'shape') { const want = v + carry; out = Math.min(want, cir); carry = want - out; }
        g.append(s('rect', { x: X(i), y: Y(out), width: 30, height: 190 - Y(out), rx: 3, fill: 'var(--blue)', class: 'fade' }));
        if (drop) g.append(s('rect', { x: X(i), y: Y(v), width: 30, height: Y(out) - Y(v), rx: 3, fill: 'var(--red)', opacity: .35 }));
        if (mode === 'shape' && carry) g.append(V.text(X(i) + 15, Y(out) - 6, `+${carry}`, { 'font-size': 10, fill: 'var(--amber)' }));
      });
      F.say(mode === 'police' ? '<b>Policing</b> drops (or re-marks) traffic above the rate immediately — the red parts are lost. No added delay. Used inbound or by providers to enforce contracts; TCP will retransmit.' : mode === 'shape' ? '<b>Shaping</b> buffers the excess and sends it later (numbers show queued data). Smooth output, no drops until the buffer fills, but adds delay. Used outbound, e.g. to match a provider\'s CIR.' : 'Offered traffic. The dashed line is the committed information rate (CIR).');
    }
    F.ctrls.append(V.btn('Offered', () => draw('none')), V.btn('Police', () => draw('police'), 'primary'), V.btn('Shape', () => draw('shape')));
    draw('none'); return F.el;
  };

  /* ---------- Port security ---------- */
  V.types.portsec = function () {
    const F = V.frame('Port security violation modes');
    const mode = h('select', { 'aria-label': 'Violation mode' }, ['shutdown', 'restrict', 'protect'].map((m) => h('option', null, m)));
    F.ctrls.append('violation', mode, V.btn('Unknown MAC sends a frame', run, 'primary'));
    const svg = V.svg(640, 170, 'Port security'); svg.append(V.link(110, 85, 320, 85)); svg.append(V.device('pc', 110, 85, 'Rogue PC', { sub: 'MAC not allowed' }), V.device('switch', 340, 85, 'SW1', { sub: 'Gi0/5 maximum 1' }));
    const led = s('circle', { cx: 300, cy: 85, r: 7, fill: 'var(--green)' }); svg.append(led); F.body.append(svg);
    async function run() {
      led.setAttribute('style', 'fill:var(--green)');
      await V.packet(svg, 110, 85, 290, 85, { label: 'frame', color: 'var(--red)' });
      const m = mode.value;
      if (m === 'shutdown') { led.setAttribute('style', 'fill:var(--red)'); F.say('<b>shutdown</b> (default): the port goes <b>err-disabled</b>, a syslog/SNMP message is sent and the violation counter increments. Recover with <code>shutdown</code> / <code>no shutdown</code> or errdisable recovery.'); }
      else if (m === 'restrict') { led.setAttribute('style', 'fill:var(--amber)'); F.say('<b>restrict</b>: offending frames are dropped, the port stays up, <b>syslog/SNMP</b> messages are sent and the <b>violation counter increments</b>.'); }
      else { led.setAttribute('style', 'fill:var(--amber)'); F.say('<b>protect</b>: offending frames are silently dropped. Port stays up, <b>no log and no counter</b> increase.'); }
    }
    F.say('Pick a mode and send a frame from an unauthorised MAC.'); return F.el;
  };

  /* ---------- IPsec modes ---------- */
  V.types.ipsec = function () {
    const F = V.frame('IPsec ESP: tunnel mode versus transport mode');
    const row = (cells) => h('div', { style: 'display:flex;gap:3px;flex-wrap:wrap;margin:6px 0' }, cells.map(([t, enc, col]) => h('span', { style: `padding:7px 10px;border-radius:6px;font-size:.85rem;font-weight:700;background:${enc ? 'var(--aqua-soft)' : 'var(--surface-2)'};border:1.5px ${enc ? 'solid var(--aqua)' : 'solid var(--line)'};color:${col || 'var(--ink)'}` }, t)));
    F.body.append(h('div', null, h('b', null, 'Original packet'), row([['IP header', 0], ['TCP/UDP', 0], ['Data', 0]])),
      h('div', null, h('b', null, 'Tunnel mode (site-to-site VPNs)'), row([['New IP header', 0, 'var(--blue)'], ['ESP header', 0], ['Original IP header', 1], ['TCP/UDP', 1], ['Data', 1], ['ESP trailer + auth', 0]])),
      h('div', null, h('b', null, 'Transport mode (host-to-host, GRE over IPsec)'), row([['Original IP header', 0], ['ESP header', 0], ['TCP/UDP', 1], ['Data', 1], ['ESP trailer + auth', 0]])));
    F.say('Shaded = encrypted. <b>Tunnel mode</b> encrypts the whole original packet and adds a new outer IP header (gateway to gateway). <b>Transport mode</b> keeps the original IP header and protects only the payload. ESP (protocol 50) encrypts; AH (protocol 51) authenticates only; IKE negotiates keys on UDP 500.');
    return F.el;
  };
})();
