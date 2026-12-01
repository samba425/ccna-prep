/* Subnetting tools, CLI sandbox, hands-on labs. */
(function () {
  const Z = window.Z2H, h = Z.h, N = Z.net, S = () => Z.store.state;
  const tabsBar = (items, cur, base) => h('div', { class: 'filters' }, items.map(([k, t]) => h('a', { class: 'fchip' + (cur === k ? ' on' : ''), href: base + k }, t)));

  /* ================= subnetting ================= */
  Z.views.subnet = function (host, p) {
    const tab = p.params.get('t') || 'calc'; const box = h('div');
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Subnetting tools'), h('p', { class: 'muted' }, 'Calculate, plan, practise, and see the bits. Every result shows the working so you learn the method, not just the answer.'))),
      tabsBar([['calc', 'Calculator'], ['vlsm', 'VLSM planner'], ['drill', 'Practice drill'], ['binary', 'Binary trainer'], ['visual', 'Visualiser']], tab, '#/subnet?t='), box);
    ({ calc, vlsm, drill, binary: () => Z.customAnims.binary.mount(box), visual: () => Z.customAnims.subnet.mount(box) }[tab] || calc)(box);
  };

  function bitsRow(c) {
    const b = N.bin32(c.ip); const cells = [];
    for (let i = 0; i < 32; i++) { cells.push(h('span', { class: 'bt ' + (i < c.prefix ? 'net' : 'host') }, b[i])); if (i % 8 === 7 && i < 31) cells.push(h('span', { class: 'bdot' }, '.')); }
    return h('div', { class: 'bits-row', 'aria-label': 'Binary address, network bits then host bits' }, cells);
  }
  function calc(box) {
    const inp = h('input', { class: 'inp lg', value: '192.168.10.77/26', 'aria-label': 'IP address with prefix, for example 192.168.10.77/26', spellcheck: 'false', autocomplete: 'off' }), out = h('div');
    const run = () => {
      out.innerHTML = ''; let t = inp.value.trim(), ip, pre;
      const m = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*(?:\/\s*(\d{1,2})|\s+(\d{1,3}(?:\.\d{1,3}){3}))$/);
      if (!m) { out.append(h('p', { class: 'err' }, 'Enter an address like 192.168.10.77/26 or 192.168.10.77 255.255.255.192')); return; }
      ip = m[1]; pre = m[2] != null ? Number(m[2]) : N.maskToPrefix(m[3]);
      if (!N.valid(ip) || pre == null || pre > 32) { out.append(h('p', { class: 'err' }, pre == null ? 'That subnet mask is not contiguous (ones then zeros).' : 'Check the address and prefix.')); return; }
      const c = N.calc(ip, pre), D = N.dotted, bits = 32 - pre;
      const cell = (k, v, s) => h('div', { class: 'res' }, h('small', null, k), h('b', null, v), s ? h('span', null, s) : null);
      out.append(bitsRow(c), h('div', { class: 'legend' }, h('span', { class: 'lgd net' }, 'Network bits (' + pre + ')'), h('span', { class: 'lgd host' }, 'Host bits (' + bits + ')')),
        h('div', { class: 'res-grid' }, cell('Network address', D(c.net)), cell('Broadcast address', D(c.bcast)), cell('First usable host', D(c.first)), cell('Last usable host', D(c.last)), cell('Usable hosts', c.hosts.toLocaleString(), '2^' + bits + ' - 2'), cell('Subnet mask', D(c.mask), '/' + pre), cell('Wildcard mask', D(c.wildcard), 'used in OSPF and ACLs'), cell('Block size', String(c.block), 'in the interesting octet'), cell('Class / type', 'Class ' + c.cls, (N.isPrivate(c.ip) ? 'Private (RFC 1918)' : 'Public or special'))));
      const rows = []; const size = Math.pow(2, bits), parentPre = Math.max(8, pre >= 24 ? 24 : pre >= 16 ? 16 : 8), parentBase = (c.net - (c.net % Math.pow(2, 32 - parentPre))) >>> 0, count = Math.pow(2, pre - parentPre);
      if (pre > parentPre && count <= 4096) { const start = Math.max(0, Math.min(count - 8, Math.floor((c.net - parentBase) / size) - 3)); for (let i = start; i < Math.min(count, start + 8); i++) { const n = parentBase + i * size, cc = N.calc(D(n), pre); rows.push(h('tr', { class: n === c.net ? 'hit' : '' }, h('td', null, String(i + 1)), h('td', null, D(n) + '/' + pre), h('td', null, D(cc.first) + ' to ' + D(cc.last)), h('td', null, D(cc.bcast)))); } }
      const steps = [['Write the mask in binary', `/${pre} means ${pre} ones then ${bits} zeros: ${N.bin32(c.mask).replace(/(.{8})(?=.)/g, '$1.')}`], ['Find the block size', `The interesting octet has block size ${c.block} (${bits >= 8 ? 'whole octets are 256' : '256 - ' + (256 - c.block)}). Subnets in that octet start at multiples of ${c.block}.`], ['Network address', `Keep the network bits, set host bits to 0: ${D(c.net)}.`], ['Broadcast address', `Set all host bits to 1: ${D(c.bcast)}.`], ['Usable hosts', `Everything between them: ${D(c.first)} to ${D(c.last)}, which is 2^${bits} - 2 = ${c.hosts.toLocaleString()} hosts.`]];
      out.append(h('div', { class: 'cols' }, h('section', { class: 'glass pad' }, h('h3', null, 'How to get this by hand'), h('ol', { class: 'steps' }, steps.map((s, i) => h('li', null, h('span', { class: 'sn' }, String(i + 1)), h('div', null, h('b', null, s[0]), h('p', null, s[1])))))),
        rows.length ? h('section', { class: 'glass pad' }, h('h3', null, 'Neighbouring /' + pre + ' subnets in ' + D(parentBase) + '/' + parentPre), h('div', { class: 'tbl-s' }, h('table', null, h('thead', null, h('tr', null, ['#', 'Subnet', 'Usable range', 'Broadcast'].map((x) => h('th', null, x)))), h('tbody', null, rows)))) : null));
    };
    inp.addEventListener('input', run);
    box.append(h('div', { class: 'glass pad' }, h('label', { class: 'fl' }, 'IP address with prefix or mask'), inp, h('div', { class: 'row wrap eg' }, ['10.1.1.130/27', '172.16.45.9/20', '192.168.1.200 255.255.255.240', '203.0.113.77/30'].map((e) => h('button', { class: 'chip plain', onclick: () => { inp.value = e; run(); } }, e)))), out); run();
  }

  function vlsm(box) {
    let rows = [{ name: 'Sales', hosts: 60 }, { name: 'Engineering', hosts: 28 }, { name: 'Guest', hosts: 12 }, { name: 'WAN link', hosts: 2 }];
    const base = h('input', { class: 'inp', value: '192.168.10.0/24', 'aria-label': 'Address block' }), list = h('div', { class: 'vl-rows' }), out = h('div');
    const draw = () => { list.innerHTML = ''; rows.forEach((r, i) => list.append(h('div', { class: 'vl-r' }, h('input', { class: 'inp', value: r.name, 'aria-label': 'Network name', oninput: (e) => { r.name = e.target.value; calc2(); } }), h('input', { class: 'inp sm', type: 'number', min: 1, value: r.hosts, 'aria-label': 'Hosts needed', oninput: (e) => { r.hosts = Number(e.target.value); calc2(); } }), h('button', { class: 'icon-btn sm', 'aria-label': 'Remove', onclick: () => { rows.splice(i, 1); draw(); calc2(); }, html: Z.icon('trash') })))); };
    const calc2 = () => {
      out.innerHTML = ''; const r = N.vlsm(base.value, rows);
      if (r.error) out.append(h('p', { class: 'err' }, r.error));
      if (r.rows && r.rows.length) out.append(h('div', { class: 'glass pad' }, h('h3', null, 'Allocation (largest first, so blocks stay aligned)'), h('div', { class: 'tbl-s' }, h('table', null, h('thead', null, h('tr', null, ['Network', 'Needed', 'Subnet', 'Mask', 'Usable range', 'Broadcast', 'Spare'].map((c) => h('th', null, c)))), h('tbody', null, r.rows.map((x) => h('tr', null, h('td', null, x.name), h('td', null, String(x.need)), h('td', null, x.net + '/' + x.prefix), h('td', null, x.mask), h('td', null, x.first + ' to ' + x.last), h('td', null, x.bcast), h('td', null, String(x.spare))))))),
        !r.error ? h('p', { class: 'muted' }, 'Used ' + r.used + ' of ' + r.total + ' addresses.' + (r.freeFrom ? ' Free space starts at ' + r.freeFrom + ' (' + r.freeCount + ' addresses).' : ' The block is full.')) : null));
    };
    box.append(h('div', { class: 'glass pad' }, h('p', { class: 'muted' }, 'VLSM gives each network only the space it needs. Enter your block and the number of hosts each network needs. The planner sorts by size and aligns every subnet to its boundary.'), h('label', { class: 'fl' }, 'Address block'), base, h('label', { class: 'fl' }, 'Networks (name and hosts needed)'), list, h('button', { class: 'btn sm', onclick: () => { rows.push({ name: 'LAN ' + (rows.length + 1), hosts: 10 }); draw(); calc2(); } }, h('span', { html: Z.icon('check') }), 'Add network')), out);
    base.addEventListener('input', calc2); draw(); calc2();
  }

  function drill(box) {
    let level = 1, q = null, ok = 0, tot = 0, run = 0, best = 0;
    const area = h('div');
    const next = () => { q = N.question(level); draw(); };
    const draw = (res) => {
      area.innerHTML = '';
      const inp = h('input', { class: 'inp lg', placeholder: q.kind === 'hosts' ? 'Type a number' : 'Type the dotted decimal answer', 'aria-label': 'Your answer', spellcheck: 'false', autocomplete: 'off' });
      const check = () => { if (res || !inp.value.trim()) return; const good = N.checkAnswer(q, inp.value); tot++; if (good) { ok++; run++; best = Math.max(best, run); } else run = 0; Z.award('quiz', good ? 3 : 1); draw({ good, given: inp.value }); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
      area.append(h('div', { class: 'glass pad' }, h('div', { class: 'row between wrap' }, h('div', { class: 'seg' }, [[1, 'Easy: /25 to /30'], [2, 'Medium'], [3, 'Hard: any prefix']].map(([k, t]) => h('button', { class: 'fchip' + (level === k ? ' on' : ''), onclick: () => { level = k; next(); } }, t))), h('span', { class: 'muted small' }, ok + ' of ' + tot + ' correct · streak ' + run + ' · best ' + best)),
        h('div', { class: 'drill-q' }, h('span', { class: 'chip' }, 'Question'), h('p', null, q.prompt)),
        res ? h('div', { class: 'why ' + (res.good ? 'good' : 'bad') }, h('b', null, res.good ? 'Correct. ' : 'Not quite. The answer is ' + q.answer + '. '), h('span', null, q.why)) : null,
        res ? h('button', { class: 'btn primary', onclick: next }, 'Next question', h('span', { html: Z.icon('arrowRight') })) : h('div', { class: 'row' }, inp, h('button', { class: 'btn primary', onclick: check }, 'Check answer'), h('button', { class: 'btn ghost', onclick: () => { tot++; run = 0; draw({ good: false, given: '' }); } }, 'Show answer'))));
      if (!res) setTimeout(() => inp.focus(), 0);
    };
    box.append(area); next();
  }

  /* ================= CLI sandbox ================= */
  const SB = {};
  function sandboxDevice(kind) {
    if (SB[kind]) return SB[kind];
    const G = (n) => 'GigabitEthernet0/' + n, F = (n) => 'FastEthernet0/' + n;
    SB[kind] = kind === 'switch'
      ? Z.CLI.createDevice({ type: 'switch', hostname: 'Switch', interfaces: [F(1), F(2), F(3), F(4), F(5), F(6), G(1), G(2)] })
      : Z.CLI.createDevice({ type: 'router', hostname: 'Router', interfaces: [G(0), G(1), G(2)], peers: [{ name: 'PC1', ip: '192.168.1.10', via: G(0), mac: '0001.4a11.0001' }, { name: 'R2', ip: '10.0.12.2', via: G(1), reaches: ['10.2.2.0/24'], ospf: { area: 0, rid: '2.2.2.2', nets: ['10.2.2.0/24', '10.0.12.0/30'], p2p: true, cost: 1 } }, { name: 'ISP', ip: '203.0.113.1', via: G(2), default: true, back: ['203.0.113.0/30'] }] });
    return SB[kind];
  }
  const TRY = {
    router: [['Get into config mode', ['enable', 'configure terminal', 'hostname R1']], ['Address Gi0/0 (PC1 is 192.168.1.10)', ['interface g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown', 'exit']], ['Address Gi0/1 (R2 is 10.0.12.2)', ['interface g0/1', 'ip address 10.0.12.1 255.255.255.252', 'no shutdown', 'exit']],
      ['Check and test', ['end', 'show ip interface brief', 'ping 192.168.1.10', 'show ip route']], ['Add OSPF', ['configure terminal', 'router ospf 1', 'network 10.0.12.0 0.0.0.3 area 0', 'end', 'show ip ospf neighbor', 'show ip route']], ['Save', ['copy running-config startup-config', 'show running-config']]],
    switch: [['Get into config mode', ['enable', 'configure terminal', 'hostname SW1']], ['Create VLANs', ['vlan 10', 'name SALES', 'exit', 'vlan 20', 'name HR', 'exit']], ['Assign ports', ['interface range fa0/1 - 2', 'switchport mode access', 'switchport access vlan 10', 'exit', 'interface fa0/3', 'switchport mode access', 'switchport access vlan 20', 'exit']], ['Make a trunk', ['interface g0/1', 'switchport mode trunk', 'switchport trunk allowed vlan 10,20', 'end']], ['Verify', ['show vlan brief', 'show interfaces trunk', 'show running-config']]],
  };
  Z.views.cli = function (host, p) {
    const kind = p.params.get('d') === 'switch' ? 'switch' : 'router'; const d = sandboxDevice(kind);
    const term = h('div', { class: 'term-host' }); let api;
    const reset = () => { delete SB[kind]; Z.go('#/cli?d=' + kind); };
    const tryList = h('div', { class: 'try' }, TRY[kind].map(([t, cmds]) => h('div', { class: 'try-g' }, h('b', null, t), h('div', { class: 'try-cmds' }, cmds.map((c) => h('button', { class: 'try-c', title: 'Run this command', onclick: () => { api.run(c); api.focus(); } }, c))), h('button', { class: 'btn sm', onclick: () => { cmds.forEach((c, i) => setTimeout(() => api.run(c), i * 260)); } }, h('span', { html: Z.icon('play') }), 'Run all'))));
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Cisco CLI simulator'), h('p', { class: 'muted' }, 'An educational simulator of Cisco IOS. It models common commands and their output, but it is not a real device and does not cover every IOS feature.'))),
      tabsBar([['router', 'Router'], ['switch', 'Switch']], kind, '#/cli?d='),
      h('div', { class: 'cli-grid' }, h('div', null, term, h('div', { class: 'row wrap cli-foot' }, h('span', { class: 'muted small' }, h('kbd', null, 'Tab'), ' complete · ', h('kbd', null, '?'), ' help · ', h('kbd', null, 'Up'), ' history · ', h('kbd', null, 'Ctrl+Z'), ' exit to enable mode · abbreviations such as ', h('code', null, 'sh ip int br'), ' work'), h('span', { class: 'grow' }), h('button', { class: 'btn sm', onclick: reset }, h('span', { html: Z.icon('refresh') }), 'Reset device'))),
        h('aside', { class: 'glass pad' }, h('h3', null, 'Try these'), h('p', { class: 'muted small' }, 'Click a command to type it for you, or run a group.'), tryList)));
    api = Z.CLI.mount(term, d, {}); api.focus();
  };

  /* ================= labs ================= */
  Z.views.labs = function (host) {
    const done = Z.labs.filter((l) => Z.labProgress(l.id).done).length;
    host.append(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Hands-on labs'), h('p', { class: 'muted' }, Z.labs.length + ' guided labs on the CLI simulator. Each task is checked against the simulated device, so you get real feedback. ' + done + ' of ' + Z.labs.length + ' completed.'))));
    host.append(h('div', { class: 'lgrid' }, Z.labs.map((l, i) => { const pr = Z.labProgress(l.id); return h('a', { class: 'lcard' + (pr.done ? ' done' : ''), href: '#/lab/' + l.id }, h('span', { class: 'ln-n' }, pr.done ? h('span', { html: Z.icon('check') }) : String(i + 1)), h('div', { class: 'lc-b' }, h('b', null, l.title), h('small', null, l.goal), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, l.level), h('span', { class: 'chip plain' }, l.minutes + ' min'), h('span', { class: 'chip plain' }, l.tasks.length + ' tasks'), pr.best ? h('span', { class: 'chip plain' }, 'Best ' + pr.best + '/' + l.tasks.length) : null))); })));
  };

  Z.views.lab = function (host, p) {
    const lab = Z.labById[p.parts[1]];
    if (!lab) { host.append(h('div', { class: 'empty' }, h('h2', null, 'Lab not found'), h('a', { class: 'btn', href: '#/labs' }, 'All labs'))); return; }
    const pr = Z.labProgress(lab.id); const idx = Z.labs.indexOf(lab); let d = Z.labDevice(lab), cmds = [], api, usedSol = false, finished = false;
    const taskList = h('ol', { class: 'tasks' }), prog = h('div', { class: 'bar' }, h('i')), pcount = h('b'); const term = h('div', { class: 'term-host' });
    const hints = {};
    const evalTasks = () => {
      let n = 0; lab.tasks.forEach((t, i) => { let ok = false; try { ok = !!t.check(d, cmds); } catch (e) { ok = false; } const li = taskList.children[i]; li.classList.toggle('ok', ok); if (ok) n++; });
      pcount.textContent = n + ' of ' + lab.tasks.length + ' tasks'; prog.firstChild.style.width = (100 * n / lab.tasks.length) + '%'; pr.best = Math.max(pr.best || 0, n);
      if (n === lab.tasks.length && !finished) { finished = true; if (!usedSol) { if (!pr.done) { pr.done = true; Z.award('lab', 60); Z.toast('Lab complete! +60 XP', 'good'); Z.confetti(); } } else Z.toast('All tasks pass. Solution was shown, so no XP or completion this time.'); }
      Z.store.save();
    };
    lab.tasks.forEach((t, i) => { const hb = h('p', { class: 'hint', hidden: true }, 'Hint: ' + t.hint); hints[i] = hb; taskList.append(h('li', { class: 'task' }, h('span', { class: 'tk' }, h('span', { html: Z.icon('check') })), h('div', null, h('span', { html: Z.inline(t.t) }), hb), h('button', { class: 'btn ghost sm', onclick: () => { hb.hidden = !hb.hidden; } }, 'Hint'))); });
    const solBox = h('div', { class: 'sol', hidden: true }, h('p', { class: 'muted small' }, 'These are the commands for the model solution. Try to solve it yourself first.'), h('pre', null, lab.solution.join('\n')),
      h('button', { class: 'btn sm', onclick: () => { usedSol = true; lab.solution.forEach((c, i) => setTimeout(() => { api.run(c); }, i * 240)); } }, h('span', { html: Z.icon('play') }), 'Type the solution for me'));
    const reset = () => { d = Z.labDevice(lab); cmds = []; finished = false; usedSol = false; api = Z.CLI.mount(term, d, { onCommand: onCmd }); evalTasks(); api.focus(); };
    const onCmd = (line) => { cmds.push(line); evalTasks(); };
    const dl = h('details', { class: 'glass pad' }, h('summary', null, 'Stuck? Show the model solution'), solBox); dl.addEventListener('toggle', () => { solBox.hidden = !dl.open; });
    host.append(h('div', { class: 'page-h' }, h('div', null, h('a', { class: 'crumb', href: '#/labs' }, h('span', { html: Z.icon('arrowLeft') }), 'All labs'), h('h1', null, 'Lab ' + (idx + 1) + ': ' + lab.title), h('p', { class: 'muted' }, lab.goal), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, lab.level), h('span', { class: 'chip plain' }, lab.minutes + ' min'), lab.lessons.map((id) => Z.lessonById[id] ? h('a', { class: 'chip plain', href: '#/lesson/' + id }, 'Lesson: ' + Z.lessonById[id].title) : null)))));
    const topoHost = h('div'); setTimeout(() => Z.Anim.mount(topoHost, lab.topo, { static: true, manual: true }), 0);
    host.append(h('div', { class: 'lab-grid' },
      h('div', { class: 'lab-l' }, h('section', { class: 'glass pad' }, h('h3', null, 'Briefing'), lab.brief.map((t) => h('p', { html: Z.inline(t) })), topoHost, h('p', { class: 'muted small' }, 'Other devices in the diagram are simulated. Only the router or switch in the terminal is yours to configure. Progress resets if you reload the page.')),
        h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h3', null, 'Tasks'), pcount), prog, taskList), dl),
      h('div', { class: 'lab-r' }, term, h('div', { class: 'row wrap cli-foot' }, h('button', { class: 'btn sm', onclick: reset }, h('span', { html: Z.icon('refresh') }), 'Reset lab'), h('span', { class: 'grow' }), h('span', { class: 'muted small' }, 'Tip: type ', h('code', null, '?'), ' anywhere for help. Tab completes.')),
        h('section', { class: 'glass pad wrapup' }, h('h3', null, 'What you should take away'), h('p', { html: Z.inline(lab.wrap) })))));
    api = Z.CLI.mount(term, d, { onCommand: onCmd }); evalTasks();
  };
})();
