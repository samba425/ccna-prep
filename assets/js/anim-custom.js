/* Custom interactive animations: OSI encapsulation, binary conversion, subnet bit-strip.
   Each has play / pause / restart / step controls like the diagram player. */
(function () {
  const Z = window.Z2H, h = Z.h; Z.customAnims = {};

  /* Generic step player used by the custom widgets */
  function player(titles, onStep, holdMs) {
    const st = { i: -1, auto: false, speed: 1, timer: 0 };
    let ctrl;
    const go = (i, auto) => { clearTimeout(st.timer); st.i = Math.max(0, Math.min(titles.length - 1, i)); onStep(st.i); st.auto = !!auto; ctrl.update(st.i, st.auto, titles.length); sched(); };
    const sched = () => { clearTimeout(st.timer); if (!st.auto) return; st.timer = setTimeout(() => { if (st.i >= titles.length - 1) { st.auto = false; ctrl.update(st.i, false, titles.length); return; } go(st.i + 1, true); }, (holdMs || 3200) / st.speed); };
    const api = { toggle() { if (st.auto) { st.auto = false; clearTimeout(st.timer); ctrl.update(st.i, false, titles.length); } else if (st.i >= titles.length - 1) go(0, true); else go(st.i < 0 ? 0 : st.i + 1, true); },
      restart() { go(0, true); }, prev() { go(st.i - 1, false); }, next() { go(st.i + 1, false); }, goto(i) { go(i, false); }, speed(v) { st.speed = v; sched(); } };
    ctrl = Z.Anim.controls(api, titles); ctrl.update(-1, false, titles.length);
    return { el: ctrl.el, api, st };
  }

  /* ---------- OSI model ---------- */
  const LAYERS = [
    { n: 7, name: 'Application', c: '#ff6b8b', pdu: 'Data', job: 'Gives network services to programs such as browsers and email clients.', proto: 'HTTP, HTTPS, DNS, DHCP, SSH, SNMP', dev: 'Firewall (Layer 7), proxy', add: 'Application data (no network header)' },
    { n: 6, name: 'Presentation', c: '#ff9f43', pdu: 'Data', job: 'Translates, compresses and encrypts data so both sides understand it.', proto: 'TLS/SSL, JPEG, ASCII, MPEG', dev: '(software only)', add: 'Formatting or encryption of the data' },
    { n: 5, name: 'Session', c: '#fbbf24', pdu: 'Data', job: 'Opens, manages and closes conversations between two programs.', proto: 'NetBIOS, RPC, SQL sessions', dev: '(software only)', add: 'Session information' },
    { n: 4, name: 'Transport', c: '#34d399', pdu: 'Segment (TCP) or datagram (UDP)', job: 'Splits data into segments, adds port numbers, and can add reliability.', proto: 'TCP, UDP', dev: 'Firewall (Layer 4)', add: 'TCP header: source and destination port, sequence number' },
    { n: 3, name: 'Network', c: '#22d3ee', pdu: 'Packet', job: 'Gives logical (IP) addresses and chooses paths between networks.', proto: 'IPv4, IPv6, ICMP, OSPF', dev: 'Router, Layer 3 switch', add: 'IP header: source and destination IP address, TTL' },
    { n: 2, name: 'Data Link', c: '#60a5fa', pdu: 'Frame', job: 'Delivers frames on one local link using MAC addresses and checks for errors.', proto: 'Ethernet, 802.11 Wi-Fi, PPP', dev: 'Switch, access point, NIC', add: 'Ethernet header (MAC addresses) plus a trailer (FCS)' },
    { n: 1, name: 'Physical', c: '#a78bfa', pdu: 'Bits', job: 'Sends raw bits as electrical, light or radio signals.', proto: 'Ethernet cabling, fiber, radio', dev: 'Cables, hubs, repeaters, NIC', add: 'Nothing is added. The frame is turned into signals' },
  ];
  const OSI_STEPS = [
    { t: 'Data is created', x: 'The browser creates the request "GET /index.html". It lives at Layer 7, the Application layer.', s: 7, pdu: ['data'], name: 'Data' },
    { t: 'Layer 6 prepares it', x: 'The Presentation layer encodes the data and, for HTTPS, encrypts it with TLS so only the server can read it.', s: 6, pdu: ['data'], name: 'Data (encrypted)' },
    { t: 'Layer 5 tracks the conversation', x: 'The Session layer makes sure this exchange is tied to one session between the two programs.', s: 5, pdu: ['data'], name: 'Data' },
    { t: 'Layer 4 adds a TCP header', x: 'Transport adds the source port (51514) and destination port (443). The unit is now called a segment.', s: 4, pdu: ['tcp', 'data'], name: 'Segment' },
    { t: 'Layer 3 adds an IP header', x: 'Network adds the source and destination IP addresses. The unit is now a packet.', s: 3, pdu: ['ip', 'tcp', 'data'], name: 'Packet' },
    { t: 'Layer 2 adds a frame header and trailer', x: 'Data Link adds source and destination MAC addresses at the front and an error check (FCS) at the end. The unit is now a frame.', s: 2, pdu: ['eth', 'ip', 'tcp', 'data', 'fcs'], name: 'Frame' },
    { t: 'Layer 1 sends bits', x: 'Physical turns the frame into electrical pulses, light or radio waves and sends it down the wire.', s: 1, pdu: ['bits'], name: 'Bits', wire: true },
    { t: 'The receiver gets the bits', x: 'The receiving network card turns the signals back into a frame.', r: 1, pdu: ['eth', 'ip', 'tcp', 'data', 'fcs'], name: 'Frame' },
    { t: 'Layer 2 checks and strips', x: 'Data Link checks the FCS for errors, confirms the destination MAC is its own, then removes the Ethernet header and trailer.', r: 2, pdu: ['ip', 'tcp', 'data'], name: 'Packet' },
    { t: 'Layer 3 checks and strips', x: 'Network confirms the destination IP address is its own and removes the IP header.', r: 3, pdu: ['tcp', 'data'], name: 'Segment' },
    { t: 'Layer 4 uses the port', x: 'Transport reads port 443 to find the right program (the web server) and removes the TCP header.', r: 4, pdu: ['data'], name: 'Data' },
    { t: 'The application gets the data', x: 'Layers 5, 6 and 7 hand the request to the web server program. De-encapsulation is complete.', r: 7, pdu: ['data'], name: 'Data', allUp: true },
  ];
  const CHIP = { eth: ['Ethernet header', '#60a5fa'], ip: ['IP header', '#22d3ee'], tcp: ['TCP header', '#34d399'], data: ['DATA', '#8b93d6'], fcs: ['FCS', '#60a5fa'], bits: ['0101 1100 1010 ...', '#a78bfa'] };
  Z.customAnims.osi = { title: 'OSI model: encapsulation and de-encapsulation', mount(host) {
    const sender = h('div', { class: 'osi-col' }, h('h5', null, 'Sender (your PC)')), receiver = h('div', { class: 'osi-col' }, h('h5', null, 'Receiver (web server)'));
    const lays = { s: {}, r: {} };
    LAYERS.forEach((L) => ['s', 'r'].forEach((side) => {
      const el = h('div', { class: 'lay', style: { '--lc': L.c }, tabindex: 0, role: 'button', onclick: () => show(L), onkeydown: (e) => { if (e.key === 'Enter') show(L); } }, h('span', { class: 'no' }, String(L.n)), L.name, h('small', null, L.pdu.split(' ')[0]));
      lays[side][L.n] = el; (side === 's' ? sender : receiver).append(el);
    }));
    const chips = h('div', { class: 'chips' }), pduName = h('div', { class: 'pdu-lbl' }), wire = h('div', { class: 'wire' }, h('i'));
    const mid = h('div', { class: 'osi-mid' }, h('h5', { style: { margin: 0, fontSize: '.76rem', textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--text-3)' } }, 'Data unit'), chips, pduName, wire);
    const info = h('div', { class: 'osi-info' }); const cap = h('div', { class: 'an-text', style: { margin: '.8rem 0 0' } });
    let sel = null;
    function show(L) { sel = L; info.innerHTML = ''; info.append(h('b', null, 'Layer ' + L.n + ': ' + L.name), h('dl', null, [['Job', L.job], ['Data unit (PDU)', L.pdu], ['Protocols', L.proto], ['Devices', L.dev], ['What is added', L.add]].map(([k, v]) => [h('dt', null, k), h('dd', null, v)]))); Object.values(lays).forEach((o) => Object.entries(o).forEach(([n, el]) => el.classList.toggle('sel', Number(n) === L.n))); }
    function draw(i) {
      const s = OSI_STEPS[i];
      ['s', 'r'].forEach((side) => Object.values(lays[side]).forEach((el) => el.classList.remove('act')));
      if (s.s) lays.s[s.s].classList.add('act');
      if (s.r) { lays.r[s.r].classList.add('act'); if (s.allUp) { lays.r[6].classList.add('act'); lays.r[5].classList.add('act'); } }
      chips.innerHTML = ''; s.pdu.forEach((k) => chips.append(h('span', { class: 'chip-pdu', style: { '--cc': CHIP[k][1] } }, CHIP[k][0])));
      pduName.innerHTML = ''; pduName.append(s.name, h('small', null, s.s ? 'Sending: Layer ' + s.s : 'Receiving: Layer ' + s.r));
      wire.classList.remove('go'); void wire.offsetWidth; if (s.wire) wire.classList.add('go');
      cap.innerHTML = '<b style="color:var(--accent)">Step ' + (i + 1) + ' of ' + OSI_STEPS.length + ': ' + Z.esc(s.t) + '.</b> ' + Z.esc(s.x);
      show(LAYERS.find((l) => l.n === (s.s || s.r)));
    }
    const pl = player(OSI_STEPS.map((s) => s.t), draw, 3600);
    const root = h('div', { class: 'an' }, h('div', { class: 'an-head' }, h('b', null, 'OSI model: encapsulation and de-encapsulation'), h('span', { class: 'an-hint' }, h('span', { html: Z.icon('mouse') }), 'Click any layer to learn about it')),
      h('div', { class: 'cw' }, h('div', { class: 'osi' }, sender, mid, receiver), info, cap), pl.el);
    host.innerHTML = ''; host.append(root); show(LAYERS[0]);
    chips.append(h('span', { class: 'chip-pdu', style: { '--cc': '#8b93d6' } }, 'Press Play'));
    return { destroy() { clearTimeout(pl.st.timer); } };
  } };

  /* ---------- binary converter ---------- */
  const PV = [128, 64, 32, 16, 8, 4, 2, 1];
  Z.customAnims.binary = { title: 'Binary and decimal: converting an IPv4 address', mount(host) {
    let octs = [192, 168, 10, 5];
    const input = h('input', { type: 'text', value: octs.join('.'), 'aria-label': 'IPv4 address', class: 'inp', style: { width: '170px', fontFamily: 'var(--mono)' }, onkeydown: (e) => { if (e.key === 'Enter') apply(); } });
    const rowEl = h('div', { class: 'bits' }); const line = h('div', { class: 'calc-line' }); const cap = h('div', { class: 'an-text', style: { margin: '0 0 .8rem' } });
    const bitEls = [], decEls = [], opEls = [];
    for (let o = 0; o < 4; o++) {
      const dec = h('div', { class: 'dec' }, '0', h('small', null, 'OCTET ' + (o + 1))); const row = h('div', { class: 'bitrow' }); bitEls[o] = [];
      PV.forEach((pv, b) => { const el = h('div', { class: 'bit', title: 'Click to flip this bit (value ' + pv + ')', onclick: () => { octs[o] ^= pv; paint(o, true); explain(o); } }, h('div', { class: 'pv' }, String(pv)), h('div', { class: 'bv' }, '0')); bitEls[o][b] = el; row.append(el); });
      const box = h('div', { class: 'oct' }, dec, row); opEls[o] = box; decEls[o] = dec; rowEl.append(box);
    }
    function paint(o, quick) { PV.forEach((pv, b) => { const on = (octs[o] & pv) !== 0; bitEls[o][b].classList.toggle('on', on); bitEls[o][b].lastChild.textContent = on ? '1' : '0'; }); decEls[o].firstChild.textContent = String(octs[o]); }
    function explain(o) {
      const v = octs[o], parts = PV.filter((pv) => (v & pv)); line.innerHTML = 'Octet ' + (o + 1) + ': ' + (parts.length ? parts.join(' + ') + ' = <b>' + v + '</b>' : '<b>0</b> (all bits off)');
    }
    function reveal(o, quickly) { // animate: decide each bit left to right with the subtract method
      let rem = octs[o]; const target = octs[o]; octs[o] = 0; paint(o); let b = 0; const lines = [];
      const stepBit = () => {
        if (b >= 8) { octs[o] = target; paint(o); explain(o); return; }
        const pv = PV[b]; bitEls[o][b].classList.add('test'); const yes = rem >= pv;
        lines.push(pv + (yes ? ' fits: bit = 1, remainder ' + (rem - pv) : ' is too big: bit = 0'));
        line.innerHTML = '<b>' + target + '</b> to binary. ' + Z.esc(lines[lines.length - 1]);
        setTimeout(() => { bitEls[o][b].classList.remove('test'); if (yes) { octs[o] |= pv; rem -= pv; } paint(o); b++; setTimeout(stepBit, quickly ? 40 : 330 / pl.st.speed); }, quickly ? 30 : 360 / pl.st.speed);
      };
      stepBit();
    }
    let titles = ['Pick an address', 'Octet 1', 'Octet 2', 'Octet 3', 'Octet 4', 'The full binary address'];
    function onStep(i) {
      opEls.forEach((el, k) => el.classList.toggle('cur', k === i - 1));
      if (i === 0) { octs.forEach((_, o) => paint(o)); line.textContent = 'An IPv4 address is 4 numbers (octets). Each is 8 bits, and each bit is worth 128, 64, 32, 16, 8, 4, 2 or 1.'; cap.textContent = 'Computers only understand 1 (on) and 0 (off). To read an address like a computer, add up the values of the bits that are on. Click any bit to flip it, or press Play to watch the conversion.'; }
      else if (i <= 4) { const o = i - 1; cap.innerHTML = 'Start from the left. If the place value fits into what is left, write <b>1</b> and subtract it. Otherwise write <b>0</b>. Do this for all 8 bits of <b>' + octs[o] + '</b>.'; reveal(o, false); }
      else { const bin = octs.map((v) => v.toString(2).padStart(8, '0')).join('.'); line.innerHTML = '<b style="font-family:var(--mono)">' + bin + '</b>'; const f = octs[0]; const cls = f < 128 ? 'A (starts with 0)' : f < 192 ? 'B (starts with 10)' : f < 224 ? 'C (starts with 110)' : f < 240 ? 'D, multicast (starts with 1110)' : 'E, reserved (starts with 1111)'; cap.innerHTML = 'The address <b>' + octs.join('.') + '</b> is <b>' + bin + '</b> in binary. Because the first octet is ' + f + ', this is a <b>Class ' + cls + '</b> address.'; octs.forEach((_, o) => paint(o)); }
    }
    function apply() {
      const m = input.value.trim().split('.').map(Number); if (m.length !== 4 || m.some((x) => !(x >= 0 && x <= 255) || !Number.isInteger(x))) { Z.toast('Enter an IPv4 address like 172.16.5.9', 'bad'); return; }
      octs = m; pl.api.goto(0); octs.forEach((_, o) => paint(o));
    }
    const pl = player(titles, onStep, 4200);
    const tools = h('div', { class: 'slider-row', style: { justifyContent: 'center' } }, h('label', { class: 'muted' }, 'IPv4 address '), input, h('button', { class: 'btn sm', onclick: apply }, 'Convert'), h('button', { class: 'btn sm ghost', onclick: () => { input.value = [10, 172, 192].map((a) => a)[Math.floor(Math.random() * 3)] + '.' + (Math.random() * 256 | 0) + '.' + (Math.random() * 256 | 0) + '.' + (Math.random() * 256 | 0); apply(); } }, h('span', { html: Z.icon('refresh') }), 'Random'));
    const root = h('div', { class: 'an' }, h('div', { class: 'an-head' }, h('b', null, 'Binary and decimal: converting an IPv4 address'), h('span', { class: 'an-hint' }, h('span', { html: Z.icon('mouse') }), 'Click a bit to flip it')), h('div', { class: 'cw' }, tools, cap, rowEl, line), pl.el);
    host.innerHTML = ''; host.append(root); onStep(0);
    return { destroy() { clearTimeout(pl.st.timer); } };
  } };

  /* ---------- subnet bit strip ---------- */
  Z.customAnims.subnet = { title: 'Subnetting visualiser', mount(host) {
    const N = () => Z.net;
    let ip = '192.168.10.77', pre = 26;
    const inp = h('input', { type: 'text', value: ip, class: 'inp', 'aria-label': 'IPv4 address', style: { width: '160px', fontFamily: 'var(--mono)' }, onchange: () => { if (N().valid(inp.value)) { ip = inp.value.trim(); redo(); } else Z.toast('Enter an IPv4 address like 192.168.10.77', 'bad'); } });
    const out = h('output', { class: 'chip' }, '/' + pre);
    const sl = h('input', { type: 'range', min: 8, max: 30, value: pre, 'aria-label': 'Prefix length', oninput: () => { pre = Number(sl.value); out.textContent = '/' + pre; redo(); } });
    const rows = h('div'), res = h('div', { class: 'res-grid' }), cap = h('div', { class: 'an-text', style: { margin: '0 0 .6rem' } });
    const ST = ['The address in binary', 'The mask in binary', 'AND: the network address', 'Host bits all 1: broadcast', 'First and last usable host', 'How many hosts and subnets'];
    let cur = 0;
    function strip(label, v, cls) { // cls(bit index) returns 'net' or 'host'
      const bits = N().bin32(v); const wrap = h('div', null, h('div', { class: 'strip-l' }, h('span', null, label), h('span', null, N().dotted(v))), h('div', { class: 'strip' }, bits.split('').map((b, k) => h('span', { class: (cls(k) || '') + (k && k % 8 === 0 ? ' sep' : '') }, b)))); return wrap;
    }
    function draw(i) {
      cur = i; const c = N().calc(ip, pre); rows.innerHTML = ''; res.innerHTML = '';
      const cl = (k) => (k < pre ? 'net' : 'host');
      if (i >= 0) rows.append(strip('IP address', c.ip, cl));
      if (i >= 1) rows.append(strip('Subnet mask  (' + pre + ' ones, then zeros)', c.mask, cl));
      if (i >= 2) rows.append(strip('Network address = IP AND mask', c.net, cl));
      if (i >= 3) rows.append(strip('Broadcast = network with all host bits set to 1', c.bcast, cl));
      const R = (k, v, on, hl) => on ? res.append(h('div', { class: 'res' + (hl ? ' hl' : '') }, h('small', null, k), h('b', null, v))) : null;
      R('Subnet mask', N().dotted(c.mask), i >= 1, i === 1); R('Network address', N().dotted(c.net), i >= 2, i === 2); R('Broadcast address', N().dotted(c.bcast), i >= 3, i === 3);
      R('First usable host', c.first ? N().dotted(c.first) : 'none', i >= 4, i === 4); R('Last usable host', c.last ? N().dotted(c.last) : 'none', i >= 4, i === 4);
      R('Host bits', String(32 - pre), i >= 5, i === 5); R('Usable hosts', c.hosts.toLocaleString(), i >= 5, i === 5); R('Block size (last used octet)', String(c.block), i >= 5, i === 5);
      if (i >= 5 && c.subnetsOfClass) R('Subnets from the classful network', c.subnetsOfClass, true, true);
      const T = [
        'Write the address as 32 bits. The first ' + pre + ' bits (purple) are the NETWORK part and the last ' + (32 - pre) + ' bits (orange) are the HOST part.',
        'The mask is ' + pre + ' ones followed by ' + (32 - pre) + ' zeros. Ones mark the network part, zeros mark the host part. Written in dotted form it is ' + N().dotted(c.mask) + '.',
        'Do a bitwise AND of the address and the mask. Every host bit becomes 0. The result, ' + N().dotted(c.net) + ', is the network address (the name of the subnet).',
        'Turn every host bit to 1 and you get the broadcast address ' + N().dotted(c.bcast) + '. A message sent to it reaches every host in this subnet.',
        'The usable hosts are everything between the network address and the broadcast address: ' + (c.first ? N().dotted(c.first) + ' to ' + N().dotted(c.last) : 'none at this prefix') + '.',
        'With ' + (32 - pre) + ' host bits there are 2^' + (32 - pre) + ' = ' + Math.pow(2, 32 - pre).toLocaleString() + ' addresses, minus 2 (network and broadcast) = ' + c.hosts.toLocaleString() + ' usable hosts. ' + (c.subnetsOfClass ? 'Compared with the classful default, this borrows ' + c.borrowed + ' bit(s), giving ' + c.subnetsOfClass + ' subnets.' : ''),
      ];
      cap.innerHTML = '<b style="color:var(--accent)">Step ' + (i + 1) + ' of 6: ' + ST[i] + '.</b> ' + Z.esc(T[i]);
    }
    const pl = player(ST, draw, 4200);
    function redo() { draw(Math.max(0, cur)); }
    const root = h('div', { class: 'an' }, h('div', { class: 'an-head' }, h('b', null, 'Subnetting visualiser'), h('span', { class: 'an-hint' }, h('span', { html: Z.icon('mouse') }), 'Change the IP address or slide the prefix')),
      h('div', { class: 'cw' }, h('div', { class: 'slider-row' }, h('label', { class: 'muted' }, 'IP address'), inp, h('label', { class: 'muted' }, 'Prefix'), sl, out), cap, rows, res), pl.el);
    host.innerHTML = ''; host.append(root); draw(5); pl.api.goto(0);
    return { destroy() { clearTimeout(pl.st.timer); } };
  } };
})();
