/* Tools: shell labs, API console, data format lab, troubleshooting clinic, cheat sheets. All simulated, fully offline. */
(function () {
  const Z = window.Z2H, h = Z.h, S = () => Z.store.state;
  const tabsBar = (items, cur, base) => h('div', { class: 'filters' }, items.map(([k, t]) => h('a', { class: 'fchip' + (cur === k ? ' on' : ''), href: base + k }, t)));
  const DOM = (d) => (Z.blueprint.find((b) => b.d === d) || { name: 'Domain ' + d }).name;
  const pageHead = (t, sub) => h('div', { class: 'page-h' }, h('div', null, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null));
  const copyBtn = (getText, label) => h('button', { class: 'btn sm ghost', onclick: (e) => { const t = getText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => Z.toast('Copied'), () => Z.toast('Select the text and copy it')); }, title: 'Copy' }, h('span', { html: Z.icon('copy') }), label || 'Copy');

  /* ================= labs ================= */
  Z.views.labs = function (host) {
    const done = Z.labs.filter((l) => Z.labProgress(l.id).done).length;
    host.append(pageHead('Hands-on shell labs', Z.labs.length + ' guided labs in a simulated terminal with a model of Git, Ansible, Terraform, curl and RESTCONF, pyATS, openssl and Docker Compose. Each task is checked against the simulated state. ' + done + ' of ' + Z.labs.length + ' completed.'));
    host.append(h('div', { class: 'lgrid' }, Z.labs.map((l, i) => { const pr = Z.labProgress(l.id); return h('a', { class: 'lcard' + (pr.done ? ' done' : ''), href: '#/lab/' + l.id }, h('span', { class: 'ln-n' }, pr.done ? h('span', { html: Z.icon('check') }) : String(i + 1)), h('div', { class: 'lc-b' }, h('b', null, l.title), h('small', null, l.goal), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, l.level), h('span', { class: 'chip plain' }, l.minutes + ' min'), h('span', { class: 'chip plain' }, l.tasks.length + ' tasks'), pr.best ? h('span', { class: 'chip plain' }, 'Best ' + pr.best + '/' + l.tasks.length) : null))); })));
  };

  Z.views.lab = function (host, p) {
    const lab = Z.labById[p.parts[1]];
    if (!lab) { host.append(h('div', { class: 'empty' }, h('h2', null, 'Lab not found'), h('a', { class: 'btn', href: '#/labs' }, 'All labs'))); return; }
    const pr = Z.labProgress(lab.id), idx = Z.labs.indexOf(lab); let d = Z.labDevice(lab), api, usedSol = false, finished = false;
    const taskList = h('ol', { class: 'tasks' }), prog = h('div', { class: 'bar' }, h('i')), pcount = h('b'), term = h('div', { class: 'term-host' }), hints = {};
    const evalTasks = () => {
      let n = 0; lab.tasks.forEach((t, i) => { let ok = false; try { ok = !!t.check(d); } catch (e) { ok = false; } taskList.children[i].classList.toggle('ok', ok); if (ok) n++; });
      pcount.textContent = n + ' of ' + lab.tasks.length + ' tasks'; prog.firstChild.style.width = (100 * n / lab.tasks.length) + '%'; pr.best = Math.max(pr.best || 0, n);
      if (n === lab.tasks.length && !finished) { finished = true; if (!usedSol) { if (!pr.done) { pr.done = true; Z.award('lab', 60); Z.toast('Lab complete! +60 XP', 'good'); Z.confetti(); } } else Z.toast('All tasks pass. The solution was typed for you, so no XP this time.'); }
      Z.store.save();
    };
    lab.tasks.forEach((t, i) => { const hb = h('p', { class: 'hint', hidden: true }, 'Hint: ' + t.hint); hints[i] = hb; taskList.append(h('li', { class: 'task' }, h('span', { class: 'tk' }, h('span', { html: Z.icon('check') })), h('div', null, h('span', { html: Z.inline(t.t) }), hb), h('button', { class: 'btn ghost sm', onclick: () => { hb.hidden = !hb.hidden; } }, 'Hint'))); });
    const solBox = h('div', { class: 'sol', hidden: true }, h('p', { class: 'muted small' }, 'This is a model solution. Try to solve it yourself first.'), h('pre', null, lab.solution.join('\n')),
      h('button', { class: 'btn sm', onclick: () => { usedSol = true; const run = (i) => { if (i >= lab.solution.length) return; api.run(lab.solution[i]); if (d.pending) setTimeout(() => { api.run('yes'); setTimeout(() => run(i + 1), 160); }, 160); else setTimeout(() => run(i + 1), 220); }; run(0); } }, h('span', { html: Z.icon('play') }), 'Type the solution for me'));
    const onCmd = () => evalTasks();
    const reset = () => { d = Z.labDevice(lab); finished = false; usedSol = false; api = Z.Shell.mount(term, d, { onCommand: onCmd, title: lab.id }); evalTasks(); api.focus(); };
    const dl = h('details', { class: 'glass pad' }, h('summary', null, 'Stuck? Show the model solution'), solBox); dl.addEventListener('toggle', () => { solBox.hidden = !dl.open; });
    host.append(h('div', { class: 'page-h' }, h('div', null, h('a', { class: 'crumb', href: '#/labs' }, h('span', { html: Z.icon('arrowLeft') }), 'All labs'), h('h1', null, 'Lab ' + (idx + 1) + ': ' + lab.title), h('p', { class: 'muted' }, lab.goal), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, lab.level), h('span', { class: 'chip plain' }, lab.minutes + ' min'), lab.lessons.map((id) => Z.lessonById[id] ? h('a', { class: 'chip plain', href: '#/lesson/' + id }, 'Lesson: ' + Z.lessonById[id].title) : null)))));
    const topoHost = h('div'); setTimeout(() => Z.Anim.mount(topoHost, lab.topo, { static: true, manual: true }), 0);
    host.append(h('div', { class: 'lab-grid' },
      h('div', { class: 'lab-l' }, h('section', { class: 'glass pad' }, h('h3', null, 'Briefing'), lab.brief.map((t) => h('p', { html: Z.inline(t) })), topoHost, h('p', { class: 'muted small' }, 'Everything here is simulated and runs nothing on your computer. Progress in a lab resets if you reload the page.')),
        h('section', { class: 'glass pad' }, h('div', { class: 'sec-h' }, h('h3', null, 'Tasks'), pcount), prog, taskList), dl),
      h('div', { class: 'lab-r' }, term, h('div', { class: 'row wrap cli-foot' }, h('button', { class: 'btn sm', onclick: reset }, h('span', { html: Z.icon('refresh') }), 'Reset lab'), h('span', { class: 'grow' }), h('span', { class: 'muted small' }, 'Type ', h('code', null, 'help'), ' for the commands. Up arrow repeats a command.')),
        h('section', { class: 'glass pad wrapup' }, h('h3', null, 'What you should take away'), h('p', { html: Z.inline(lab.wrap) })))));
    api = Z.Shell.mount(term, d, { onCommand: onCmd, title: lab.id }); evalTasks();
  };

  /* ================= API console ================= */
  const REST = { token: 'lab-token-abc123', next: 3, hits: 0, limit: false, devices: [{ id: 1, hostname: 'core-sw-1', role: 'core', mgmt_ip: '192.0.2.1' }, { id: 2, hostname: 'edge-r1', role: 'edge', mgmt_ip: '192.0.2.2' }] };
  const resetRest = () => { REST.next = 3; REST.hits = 0; REST.devices = [{ id: 1, hostname: 'core-sw-1', role: 'core', mgmt_ip: '192.0.2.1' }, { id: 2, hostname: 'edge-r1', role: 'edge', mgmt_ip: '192.0.2.2' }]; };
  function restApi(req) {
    const J = (st, o, hd) => ({ status: st, headers: Object.assign({ 'Content-Type': 'application/json' }, hd || {}), body: o == null ? '' : JSON.stringify(o, null, 2) });
    const path = req.path.split('?')[0], hd = req.headers; let body = null, bad = false;
    if (req.body && req.body.trim()) { try { body = JSON.parse(req.body); } catch (e) { bad = true; } }
    const needBody = () => (bad ? J(400, { error: 'invalid_json', message: 'The request body is not valid JSON' }) : null);
    const ctype = (hd['content-type'] || '');
    if (path === '/auth/token' && req.method === 'POST') {
      if (!/json/.test(ctype)) return J(415, { error: 'unsupported_media_type', message: 'Send Content-Type: application/json' });
      const b = needBody(); if (b) return b; if (!body || body.username !== 'admin' || body.password !== 'lab-pass') return J(401, { error: 'invalid_credentials' });
      return J(200, { access_token: REST.token, token_type: 'Bearer', expires_in: 3600 });
    }
    if (!/^\/v1\/devices(\/\d+)?$/.test(path)) return J(404, { error: 'not_found', message: 'Try /auth/token or /v1/devices' });
    if (hd.authorization !== 'Bearer ' + REST.token) return J(401, { error: 'unauthorized', message: 'Missing or invalid bearer token. Get one from POST /auth/token' }, { 'WWW-Authenticate': 'Bearer' });
    if (REST.limit && ++REST.hits % 3 === 0) return J(429, { error: 'rate_limited', message: 'Slow down' }, { 'Retry-After': '2' });
    const m = path.match(/^\/v1\/devices\/(\d+)$/), dev = m ? REST.devices.find((x) => x.id === Number(m[1])) : null;
    if (!m) {
      if (req.method === 'GET') return J(200, { count: REST.devices.length, items: REST.devices });
      if (req.method === 'POST') {
        if (!/json/.test(ctype)) return J(415, { error: 'unsupported_media_type', message: 'Send Content-Type: application/json' }); const b = needBody(); if (b) return b;
        const errs = []; if (!body || typeof body.hostname !== 'string' || !body.hostname) errs.push({ field: 'hostname', message: 'required string' }); if (!body || !['core', 'edge', 'access'].includes(body.role)) errs.push({ field: 'role', message: 'must be core, edge or access' });
        if (errs.length) return J(422, { errors: errs }); if (REST.devices.some((x) => x.hostname === body.hostname)) return J(409, { error: 'conflict', message: 'hostname already exists' });
        const nd = { id: REST.next++, hostname: body.hostname, role: body.role, mgmt_ip: body.mgmt_ip || '192.0.2.' + (10 + REST.next) }; REST.devices.push(nd); return J(201, nd, { Location: '/v1/devices/' + nd.id });
      }
      return J(405, { error: 'method_not_allowed' }, { Allow: 'GET, POST' });
    }
    if (!dev) return J(404, { error: 'not_found', message: 'No device with id ' + m[1] });
    if (req.method === 'GET') return J(200, dev);
    if (req.method === 'DELETE') { REST.devices = REST.devices.filter((x) => x !== dev); return J(204, null); }
    if (req.method === 'PATCH' || req.method === 'PUT') { if (!/json/.test(ctype)) return J(415, { error: 'unsupported_media_type' }); const b = needBody(); if (b) return b; if (!body) return J(400, { error: 'body_required' }); if (req.method === 'PUT') { const keep = dev.id; Object.keys(dev).forEach((k) => delete dev[k]); Object.assign(dev, { id: keep }, body); } else Object.assign(dev, body, { id: dev.id }); return J(200, dev); }
    return J(405, { error: 'method_not_allowed' }, { Allow: 'GET, PATCH, PUT, DELETE' });
  }

  const PRESETS = [
    { g: 'REST API (api.lab.local)', t: '1. Get a token', m: 'POST', u: 'https://api.lab.local/auth/token', hd: 'Content-Type: application/json', b: '{"username": "admin", "password": "lab-pass"}', n: 'Authentication first. Copy the access_token for the next calls.' },
    { g: 'REST API (api.lab.local)', t: '2. List devices (needs token)', m: 'GET', u: 'https://api.lab.local/v1/devices', hd: 'Authorization: Bearer lab-token-abc123\nAccept: application/json', b: '', n: 'Remove the Authorization line to see a 401.' },
    { g: 'REST API (api.lab.local)', t: '3. Create a device', m: 'POST', u: 'https://api.lab.local/v1/devices', hd: 'Authorization: Bearer lab-token-abc123\nContent-Type: application/json', b: '{"hostname": "access-sw-3", "role": "access"}', n: 'Send it twice to get 409. Change the role to "wan" to get 422.' },
    { g: 'REST API (api.lab.local)', t: '4. Update with PATCH', m: 'PATCH', u: 'https://api.lab.local/v1/devices/1', hd: 'Authorization: Bearer lab-token-abc123\nContent-Type: application/json', b: '{"mgmt_ip": "192.0.2.100"}', n: 'PATCH merges, so other fields stay.' },
    { g: 'REST API (api.lab.local)', t: '5. Delete', m: 'DELETE', u: 'https://api.lab.local/v1/devices/2', hd: 'Authorization: Bearer lab-token-abc123', b: '', n: '204 means success with no body.' },
    { g: 'RESTCONF (192.0.2.10)', t: 'GET all interfaces', m: 'GET', u: 'https://192.0.2.10/restconf/data/ietf-interfaces:interfaces', hd: 'Authorization: Basic YWRtaW46YWRtaW4=\nAccept: application/yang-data+json', b: '', n: 'Basic auth for admin:admin. This is the RESTCONF data tree.' },
    { g: 'RESTCONF (192.0.2.10)', t: 'GET one interface', m: 'GET', u: 'https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet1', hd: 'Authorization: Basic YWRtaW46YWRtaW4=\nAccept: application/yang-data+json', b: '', n: 'The list key goes in the URL after the equals sign.' },
    { g: 'RESTCONF (192.0.2.10)', t: 'PATCH a description', m: 'PATCH', u: 'https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet2', hd: 'Authorization: Basic YWRtaW46YWRtaW4=\nContent-Type: application/yang-data+json', b: '{"ietf-interfaces:interface": {"name": "GigabitEthernet2", "description": "to access switch"}}', n: 'Change Content-Type to application/json to get a 415.' },
  ];
  Z.views.api = function (host) {
    const rc = Z.labById['restconf-curl'].make(); let last = null;
    const url = h('input', { class: 'inp', value: PRESETS[0].u, spellcheck: 'false', 'aria-label': 'URL' }), meth = h('select', { 'aria-label': 'Method' }, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => h('option', { value: m }, m)));
    const hdr = h('textarea', { class: 'inp', rows: 4, spellcheck: 'false', 'aria-label': 'Headers, one per line' }), body = h('textarea', { class: 'inp', rows: 6, spellcheck: 'false', 'aria-label': 'Request body' });
    const resp = h('div', { class: 'api-resp' }, h('p', { class: 'muted' }, 'Press Send to see the response.')), snip = h('div'), note = h('p', { class: 'muted small' });
    const rl = h('input', { type: 'checkbox', onchange: (e) => { REST.limit = e.target.checked; REST.hits = 0; } });
    const load = (p) => { meth.value = p.m; url.value = p.u; hdr.value = p.hd; body.value = p.b; note.textContent = p.n; };
    const parseHdr = () => { const o = {}; hdr.value.split('\n').forEach((l) => { const m = l.match(/^\s*([^:\s][^:]*):\s*(.*)$/); if (m) o[m[1].trim().toLowerCase()] = m[2].trim(); }); return o; };
    function send() {
      const req = { method: meth.value, url: url.value.trim(), headers: parseHdr(), body: body.value }; let r;
      const m = req.url.match(/^(https?):\/\/([^/:]+)(?::\d+)?(\/[^#]*)?$/);
      if (!m) r = { status: 0, headers: {}, body: 'The URL must look like https://host/path' };
      else if (m[2] === 'api.lab.local') { req.path = m[3] || '/'; r = restApi(req); }
      else if (m[2] === '192.0.2.10') {
        const args = ['-k', '-i', '-X', req.method]; const au = req.headers.authorization; if (au && /^basic /i.test(au)) { try { args.push('-u', atob(au.slice(6))); } catch (e) { /* bad base64 */ } }
        Object.keys(req.headers).forEach((k) => { if (k !== 'authorization') args.push('-H', k + ': ' + req.headers[k]); }); if (req.body.trim()) args.push('-d', req.body); args.push(req.url);
        const out = rc.cmds.curl(rc, args); const txt = typeof out === 'object' ? out.out : out; const mm = txt.match(/^HTTP\/1\.1 (\d+)[^\n]*\n([\s\S]*?)\n\n?([\s\S]*)$/);
        if (mm) { const hs = {}; mm[2].split('\n').forEach((l) => { const x = l.split(': '); if (x[0] && x[1]) hs[x[0]] = x[1]; }); r = { status: Number(mm[1]), headers: hs, body: mm[3] || '' }; } else r = { status: 0, headers: {}, body: txt };
      } else r = { status: 0, headers: {}, body: 'Could not resolve host: ' + (m[2]) + '. This console knows api.lab.local and 192.0.2.10 only.' };
      last = { req, r }; paint(); Z.award('quiz', 1);
    }
    function paint() {
      const { r } = last; resp.innerHTML = ''; const cls = r.status >= 200 && r.status < 300 ? 'good' : r.status >= 400 || r.status === 0 ? 'bad' : 'warn';
      const REASON = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests' };
      resp.append(h('div', { class: 'api-st ' + cls }, h('b', null, r.status ? r.status + ' ' + (REASON[r.status] || '') : 'No response')), Object.keys(r.headers).length ? h('pre', { class: 'wg-code' }, h('code', null, Object.keys(r.headers).map((k) => k + ': ' + r.headers[k]).join('\n'))) : null, h('pre', { class: 'wg-code' }, h('code', null, r.body || '(empty body)')));
      if (r.status === 429) resp.append(h('p', { class: 'why warn' }, 'Rate limited. A real script would wait for Retry-After seconds and retry with backoff.'));
      const q = last.req; const hs = Object.keys(q.headers).map((k) => '-H "' + k + ': ' + q.headers[k] + '"').join(' \\\n  ');
      const curl = 'curl -k -X ' + q.method + ' \\\n  ' + (hs ? hs + ' \\\n  ' : '') + (q.body.trim() ? "-d '" + q.body.replace(/\n/g, '') + "' \\\n  " : '') + '"' + q.url + '"';
      const py = 'import requests\n\nresp = requests.request(\n    "' + q.method + '",\n    "' + q.url + '",\n    headers=' + JSON.stringify(Object.fromEntries(Object.entries(q.headers).map(([k, v]) => [k.replace(/(^|-)(\w)/g, (a, b, c) => b + c.toUpperCase()), v]))) + ',\n' + (q.body.trim() ? '    data=\'' + q.body.replace(/\n/g, '').replace(/'/g, "\\'") + '\',\n' : '') + '    timeout=10,\n    verify=False,  # lab only; keep True in production\n)\nresp.raise_for_status()\nprint(resp.status_code, resp.text)';
      snip.innerHTML = ''; snip.append(h('details', { class: 'glass pad' }, h('summary', null, 'The same request as curl and Python'), h('h5', null, 'curl'), h('pre', { class: 'wg-code' }, h('code', null, curl)), h('h5', null, 'Python requests'), h('pre', { class: 'wg-code' }, h('code', null, py))));
    }
    const groups = {}; PRESETS.forEach((p) => (groups[p.g] = groups[p.g] || []).push(p));
    host.append(pageHead('API console', 'Practise REST and RESTCONF calls without a network. Pick an example, change it, and read the status codes. Two simulated services: api.lab.local (token and devices) and a RESTCONF switch at 192.0.2.10.'),
      h('div', { class: 'glass pad' }, Object.keys(groups).map((g) => h('div', { class: 'preset-g' }, h('b', null, g), h('div', { class: 'row wrap' }, groups[g].map((p) => h('button', { class: 'chip plain btn-chip', onclick: () => load(p) }, p.t))))), note),
      h('div', { class: 'cols' }, h('section', { class: 'glass pad' }, h('h3', null, 'Request'), h('div', { class: 'row' }, meth, url), h('label', { class: 'fl' }, 'Headers (one per line)'), hdr, h('label', { class: 'fl' }, 'Body'), body,
        h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', onclick: send }, h('span', { html: Z.icon('play') }), 'Send'), h('label', { class: 'row small muted' }, rl, ' Simulate rate limit (every 3rd call returns 429)'), h('button', { class: 'btn ghost sm', onclick: () => { resetRest(); Z.toast('Server data reset'); } }, 'Reset server data'))),
        h('section', { class: 'glass pad' }, h('h3', null, 'Response'), resp)), snip);
    load(PRESETS[0]);
  };

  /* ================= data format lab ================= */
  function scalar(s) {
    s = s.trim(); if (s === '' || s === '~' || s === 'null') return null; if (s === 'true') return true; if (s === 'false') return false; if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if (/^".*"$/.test(s)) { try { return JSON.parse(s); } catch (e) { return s.slice(1, -1); } } if (/^'.*'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
    if (s[0] === '[' && s[s.length - 1] === ']') { const i = s.slice(1, -1).trim(); return i ? i.split(',').map(scalar) : []; }
    if (s[0] === '{' && s[s.length - 1] === '}') { const o = {}; const i = s.slice(1, -1).trim(); if (i) i.split(',').forEach((kv) => { const k = kv.indexOf(':'); if (k < 0) throw new Error('bad inline map: ' + kv); o[kv.slice(0, k).trim()] = scalar(kv.slice(k + 1)); }); return o; }
    return s;
  }
  function yamlParse(src) {
    const raw = src.split('\n'), L = [];
    raw.forEach((ln, i) => { if (/^[ ]*\t/.test(ln)) throw new Error('line ' + (i + 1) + ': YAML does not allow tabs for indentation. Use spaces.'); const t = ln.replace(/\s+#.*$/, '').replace(/^\s*#.*$/, ''); if (!t.trim() || /^---\s*$/.test(t.trim())) return; L.push({ n: i + 1, ind: t.match(/^ */)[0].length, t: t.trim() }); });
    let i = 0;
    function block(ind) {
      if (i >= L.length) return null; if (L[i].t === '-' || L[i].t.startsWith('- ')) return list(L[i].ind); return map(L[i].ind);
    }
    function list(ind) {
      const out = [];
      while (i < L.length && L[i].ind === ind && (L[i].t === '-' || L[i].t.startsWith('- '))) {
        const rest = L[i].t === '-' ? '' : L[i].t.slice(2).trim();
        if (!rest) { i++; out.push(i < L.length && L[i].ind > ind ? block(L[i].ind) : null); }
        else if (/^[^"'\[{][^:]*:(\s|$)/.test(rest)) { L[i] = { n: L[i].n, ind: ind + 2, t: rest }; out.push(map(ind + 2)); }
        else { out.push(scalar(rest)); i++; }
      }
      if (i < L.length && L[i].ind > ind) throw new Error('line ' + L[i].n + ': unexpected indentation');
      return out;
    }
    function map(ind) {
      const o = {};
      while (i < L.length && L[i].ind === ind) {
        const l = L[i]; const m = l.t.match(/^("[^"]*"|'[^']*'|[^:]+?):(?:\s+(.*))?$/); if (!m) throw new Error('line ' + l.n + ': expected "key: value" but found "' + l.t + '"');
        const key = String(scalar(m[1])); const val = m[2]; i++;
        if (val == null || val === '') { if (i < L.length && L[i].ind > ind) o[key] = block(L[i].ind); else if (i < L.length && L[i].ind === ind && L[i].t.startsWith('- ')) o[key] = list(ind); else o[key] = null; }
        else o[key] = scalar(val);
      }
      if (i < L.length && L[i].ind > ind) throw new Error('line ' + L[i].n + ': unexpected indentation (check that sibling keys line up)');
      return o;
    }
    if (!L.length) return null; const r = block(L[0].ind); if (i < L.length) throw new Error('line ' + L[i].n + ': could not parse "' + L[i].t + '"'); return r;
  }
  const yq = (s) => (s === '' || /^[\s]|[\s]$|^[-?:,\[\]{}#&*!|>'"%@`]|: |\s#/.test(s) || /^(true|false|null|~|yes|no)$/i.test(s) || /^-?\d+(\.\d+)?$/.test(s) ? JSON.stringify(s) : s);
  function yamlDump(v, ind) {
    ind = ind || 0; const pad = ' '.repeat(ind);
    if (Array.isArray(v)) { if (!v.length) return pad + '[]'; return v.map((x) => { if (x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length) { const d = yamlDump(x, ind + 2).split('\n'); d[0] = pad + '- ' + d[0].trim(); return d.join('\n'); } return pad + '- ' + (x && typeof x === 'object' ? JSON.stringify(x) : yval(x)); }).join('\n'); }
    if (v && typeof v === 'object') { const k = Object.keys(v); if (!k.length) return pad + '{}'; return k.map((key) => { const x = v[key]; if (x && typeof x === 'object' && (Array.isArray(x) ? x.length : Object.keys(x).length)) return pad + yq(key) + ':\n' + yamlDump(x, ind + 2); return pad + yq(key) + ': ' + (x && typeof x === 'object' ? (Array.isArray(x) ? '[]' : '{}') : yval(x)); }).join('\n'); }
    return pad + yval(v);
  }
  const yval = (x) => (x === null ? 'null' : typeof x === 'string' ? yq(x) : String(x));
  function xmlParse(src) {
    const doc = new DOMParser().parseFromString(src, 'application/xml'); const er = doc.getElementsByTagName('parsererror'); if (er.length) throw new Error('XML is not well-formed: ' + er[0].textContent.split('\n')[0].replace(/^.*?error[^:]*:\s*/i, '').slice(0, 160));
    const conv = (el) => { const kids = Array.from(el.children), o = {}; Array.from(el.attributes).forEach((a) => { if (!/^xmlns/.test(a.name)) o['@' + a.name] = a.value; }); if (!kids.length) { const t = el.textContent.trim(); return Object.keys(o).length ? Object.assign(o, t ? { '#text': t } : {}) : t; } kids.forEach((k) => { const v = conv(k); if (k.localName in o) { if (!Array.isArray(o[k.localName])) o[k.localName] = [o[k.localName]]; o[k.localName].push(v); } else o[k.localName] = v; }); return o; };
    const r = doc.documentElement; return { [r.localName]: conv(r) };
  }
  const xesc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function xmlDump(v, name, ind) {
    ind = ind || 0; const pad = '  '.repeat(ind);
    if (Array.isArray(v)) return v.map((x) => xmlDump(x, name, ind)).join('\n');
    if (v && typeof v === 'object') { const attrs = Object.keys(v).filter((k) => k[0] === '@').map((k) => ' ' + k.slice(1) + '="' + xesc(v[k]) + '"').join(''); const kids = Object.keys(v).filter((k) => k[0] !== '@' && k !== '#text'); if (!kids.length && v['#text'] == null) return pad + '<' + name + attrs + '/>'; return pad + '<' + name + attrs + '>' + (v['#text'] != null ? xesc(v['#text']) : '') + (kids.length ? '\n' + kids.map((k) => xmlDump(v[k], k, ind + 1)).join('\n') + '\n' + pad : '') + '</' + name + '>'; }
    return pad + '<' + name + '>' + (v === null ? '' : xesc(v)) + '</' + name + '>';
  }
  const SAMPLE = { interface: { name: 'GigabitEthernet2', description: 'to access switch', enabled: true, ipv4: { address: [{ ip: '192.0.2.2', prefix_length: 24 }] } } };
  const BAD = [
    { fmt: 'JSON', code: '{\n  "name": "Gi1",\n  "enabled": true,\n}', q: 'Why does a JSON parser reject this?', o: ['A trailing comma after the last item', 'true must be in quotes', 'Keys need single quotes'], a: 0, why: 'JSON does not allow a comma after the last member. Remove it.' },
    { fmt: 'JSON', code: "{'name': 'Gi1', 'vlan': 10}", q: 'What is wrong here?', o: ['Numbers cannot be used', 'JSON requires double quotes for strings and keys', 'There must be a root array'], a: 1, why: 'JSON strings and keys use double quotes only. Single quotes are not valid JSON.' },
    { fmt: 'YAML', code: 'interfaces:\n\t- name: Gi1\n\t  vlan: 10', q: 'What breaks this YAML?', o: ['Dashes are not allowed in lists', 'Tabs used for indentation', 'vlan must be quoted'], a: 1, why: 'YAML forbids tab characters for indentation. Use spaces (two per level is common).' },
    { fmt: 'YAML', code: 'device:\n  name: sw1\n   role: access', q: 'What is the problem?', o: ['role is a reserved word', 'The second key is indented one space too far, so siblings do not line up', 'name must be uppercase'], a: 1, why: 'Keys at the same level must use exactly the same indentation. The extra space makes the structure ambiguous.' },
    { fmt: 'XML', code: '<interface>\n  <name>Gi1</name>\n</interface', q: 'What is wrong with this XML?', o: ['The closing tag is incomplete (missing >)', 'XML needs a version attribute on every tag', 'name must be an attribute'], a: 0, why: 'Every tag must be closed properly. The closing tag is missing its ending bracket.' },
    { fmt: 'XML', code: '<Interface>\n  <name>Gi1</name>\n</interface>', q: 'Why is this not well-formed?', o: ['Tag names are case sensitive, so Interface and interface do not match', 'XML cannot have child elements', 'The name tag is reserved'], a: 0, why: 'XML is case sensitive. The opening and closing tag names must match exactly.' },
  ];
  Z.views.formats = function (host, p) {
    const tab = p.params.get('t') || 'convert'; const box = h('div');
    host.append(pageHead('Data format lab', 'JSON, YAML and XML carry the same data in different clothes. Convert between them, and learn to spot the common syntax mistakes.'), tabsBar([['convert', 'Convert'], ['spot', 'Spot the error']], tab, '#/formats?t='), box);
    if (tab === 'spot') { spot(box); return; }
    const inp = h('textarea', { class: 'inp', rows: 16, spellcheck: 'false', 'aria-label': 'Input data' }), out = h('textarea', { class: 'inp', rows: 16, spellcheck: 'false', readonly: true, 'aria-label': 'Converted output' }), err = h('p', { class: 'err' });
    const from = h('select', { 'aria-label': 'Input format' }, ['auto', 'JSON', 'YAML', 'XML'].map((x) => h('option', { value: x }, x === 'auto' ? 'Detect format' : x))), to = h('select', { 'aria-label': 'Output format' }, ['JSON', 'YAML', 'XML'].map((x) => h('option', { value: x }, x)));
    const detect = (t) => { t = t.trim(); return t[0] === '<' ? 'XML' : (t[0] === '{' || t[0] === '[') ? 'JSON' : 'YAML'; };
    const convert = () => {
      err.textContent = ''; out.value = ''; const t = inp.value; if (!t.trim()) return; const f = from.value === 'auto' ? detect(t) : from.value; let data;
      try { data = f === 'JSON' ? JSON.parse(t) : f === 'YAML' ? yamlParse(t) : xmlParse(t); } catch (e) { err.textContent = f + ' problem: ' + e.message; return; }
      const o = to.value; if (o === 'JSON') out.value = JSON.stringify(data, null, 2); else if (o === 'YAML') out.value = yamlDump(data) + '\n'; else { if (data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 1) out.value = xmlDump(data[Object.keys(data)[0]], Object.keys(data)[0]) + '\n'; else out.value = xmlDump(data, 'root') + '\n'; }
      Z.store.state.seenFmt = 1;
    };
    inp.addEventListener('input', convert); from.addEventListener('change', convert); to.addEventListener('change', convert);
    const sample = (f) => { inp.value = f === 'JSON' ? JSON.stringify(SAMPLE, null, 2) : f === 'YAML' ? yamlDump(SAMPLE) + '\n' : xmlDump(SAMPLE.interface, 'interface') + '\n'; from.value = f; if (to.value === f) to.value = f === 'JSON' ? 'YAML' : 'JSON'; convert(); };
    box.append(h('div', { class: 'glass pad' }, h('div', { class: 'row wrap' }, h('span', { class: 'muted' }, 'Load a sample:'), ['JSON', 'YAML', 'XML'].map((f) => h('button', { class: 'chip plain btn-chip', onclick: () => sample(f) }, f)), h('span', { class: 'grow' }), h('label', { class: 'small muted' }, 'From '), from, h('label', { class: 'small muted' }, 'To '), to), err),
      h('div', { class: 'cols' }, h('section', { class: 'glass pad' }, h('h3', null, 'Input'), inp), h('section', { class: 'glass pad' }, h('div', { class: 'row between' }, h('h3', null, 'Output'), copyBtn(() => out.value)), out)),
      h('div', { class: 'glass pad' }, h('h3', null, 'Things to remember'), h('ul', { class: 'bul' }, [
        'JSON: double quotes only, no trailing commas, no comments. Types: string, number, boolean, null, object, array.', 'YAML: indentation with spaces (never tabs), `- ` for list items, `key: value` for maps. Easy to read, easy to indent wrongly.', 'XML: every tag must close, tags are case sensitive, and everything is text unless a schema says otherwise (so XML cannot tell 10 from "10").', 'NETCONF uses XML. RESTCONF can use JSON or XML. Ansible and CI files are YAML.'].map((t) => h('li', { html: Z.inline(t) })))));
    sample('JSON');
  };
  function spot(box) {
    let i = 0, ok = 0; const order = Z.shuffle(BAD), area = h('div');
    const draw = () => {
      area.innerHTML = ''; if (i >= order.length) { area.append(h('div', { class: 'glass pad' }, h('h3', null, 'Done: ' + ok + ' of ' + order.length), h('button', { class: 'btn', onclick: () => { i = 0; ok = 0; Z.shuffle(order); draw(); } }, 'Try again'))); return; }
      const q = order[i]; const fb = h('div'); const opts = q.o.map((t, k) => ({ t, k })); const sh = Z.shuffle(opts);
      area.append(h('div', { class: 'glass pad' }, h('span', { class: 'chip plain' }, q.fmt + ' · ' + (i + 1) + ' of ' + order.length), h('pre', { class: 'wg-code' }, h('code', null, q.code)), h('p', null, h('b', null, q.q)),
        h('div', { class: 'qz-opts' }, sh.map((o, n) => h('button', { class: 'opt', onclick: (e) => { const good = o.k === q.a; if (good) ok++; Z.award('quiz', good ? 3 : 1); Z.$$('.opt', area).forEach((b) => { b.disabled = true; }); e.currentTarget.classList.add(good ? 'ok' : 'bad'); fb.append(h('div', { class: 'why ' + (good ? 'good' : 'bad') }, h('b', null, good ? 'Correct. ' : 'Not quite. '), q.why), h('button', { class: 'btn primary sm', onclick: () => { i++; draw(); } }, 'Next')); } }, h('span', { class: 'opt-k' }, String.fromCharCode(65 + n)), h('span', null, o.t)))), fb));
    };
    box.append(area); draw();
  }

  /* ================= troubleshooting clinic ================= */
  Z.views.clinic = function (host, p) {
    const list = Z2H_clinic(); const cur = list.find((c) => c.id === p.params.get('s')); const st = (S().clinic = S().clinic || {});
    if (cur) { scenario(host, cur, st); return; }
    const dom = Number(p.params.get('d') || 0); const solved = list.filter((c) => st[c.id] && st[c.id].ok).length;
    host.append(pageHead('Troubleshooting clinic', list.length + ' realistic failures. Read the evidence, choose the root cause, then study the fix. ' + solved + ' solved so far. The exam loves "what went wrong" questions.'),
      h('div', { class: 'filters' }, [[0, 'All']].concat(Z.blueprint.map((b) => [b.d, b.name])).map(([k, t]) => h('a', { class: 'fchip' + (dom === k ? ' on' : ''), href: '#/clinic' + (k ? '?d=' + k : '') }, t))),
      h('div', { class: 'lgrid' }, list.filter((c) => !dom || c.domain === dom).map((c) => { const r = st[c.id]; return h('a', { class: 'lcard' + (r && r.ok ? ' done' : ''), href: '#/clinic?s=' + c.id }, h('span', { class: 'ln-n' }, r && r.ok ? h('span', { html: Z.icon('check') }) : h('span', { html: Z.icon('alert') })), h('div', { class: 'lc-b' }, h('b', null, c.title), h('small', null, c.context), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, DOM(c.domain)), r ? h('span', { class: 'chip plain' }, r.ok ? 'Solved' : 'Tried') : null))); })));
  };
  const Z2H_clinic = () => (Z.clinic || window.Z2H.clinic || []);
  function scenario(host, c, st) {
    const q = Z.shuffleQ({ options: c.options, answer: c.answer }); const fb = h('div');
    host.append(h('div', { class: 'page-h' }, h('div', null, h('a', { class: 'crumb', href: '#/clinic' }, h('span', { html: Z.icon('arrowLeft') }), 'All scenarios'), h('h1', null, c.title), h('p', { class: 'muted' }, c.context), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, DOM(c.domain)), Z.lessonById[c.lesson] ? h('a', { class: 'chip plain', href: '#/lesson/' + c.lesson }, 'Lesson: ' + Z.lessonById[c.lesson].title) : null))));
    host.append(h('section', { class: 'glass pad' }, h('h3', null, 'Evidence'), h('pre', { class: 'wg-code' }, h('code', null, c.evidence))),
      h('section', { class: 'glass pad' }, h('h3', null, c.q), h('div', { class: 'qz-opts' }, q.options.map((o, k) => h('button', { class: 'opt', onclick: (e) => {
        const good = k === q.answer; st[c.id] = { ok: good || (st[c.id] && st[c.id].ok), n: ((st[c.id] && st[c.id].n) || 0) + 1 }; Z.award('quiz', good ? 5 : 2); Z.store.save();
        Z.$$('.opt', host).forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('ok'); else if (j === k) b.classList.add('bad'); }); if (good) { const r = e.currentTarget.getBoundingClientRect(); Z.confetti(r.left + r.width / 2, r.top); }
        fb.append(h('div', { class: 'why ' + (good ? 'good' : 'bad') }, h('b', null, good ? 'Correct. ' : 'Not quite. '), c.why), h('h4', null, 'How to fix it'), h('ol', { class: 'bul' }, c.fix.map((f) => h('li', null, f))), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/clinic?s=' + c.id }, 'Try again'), (() => { const all = Z2H_clinic(), i = all.indexOf(c), n = all[i + 1]; return n ? h('a', { class: 'btn primary', href: '#/clinic?s=' + n.id }, 'Next scenario', h('span', { html: Z.icon('arrowRight') })) : h('a', { class: 'btn primary', href: '#/clinic' }, 'All scenarios'); })()));
      } }, h('span', { class: 'opt-k' }, String.fromCharCode(65 + k)), h('span', { html: Z.inline(o) })))), fb));
  }

  /* ================= cheat sheets ================= */
  Z.views.cheats = function (host, p) {
    const sheets = Z.cheats || window.Z2H.cheats || []; const dom = Number(p.params.get('d') || 0); let cover = true;
    const wrap = h('div'), search = h('input', { class: 'inp', placeholder: 'Filter rows, for example "idempotent" or "429"', 'aria-label': 'Filter cheat sheet rows' });
    const draw = () => {
      wrap.innerHTML = ''; const q = search.value.trim().toLowerCase();
      sheets.filter((s) => !dom || s.domain === dom).forEach((s) => {
        const rows = s.rows.filter((r) => !q || (r[0] + ' ' + r[1]).toLowerCase().includes(q)); if (!rows.length) return;
        wrap.append(h('section', { class: 'glass pad cheat' }, h('div', { class: 'row between wrap' }, h('h3', null, s.title), h('div', { class: 'row wrap' }, h('span', { class: 'chip plain' }, DOM(s.domain)), Z.lessonById[s.lesson] ? h('a', { class: 'chip plain', href: '#/lesson/' + s.lesson }, 'Lesson') : null)),
          h('div', { class: 'tbl-s' }, h('table', null, h('tbody', null, rows.map((r) => h('tr', null, h('th', { scope: 'row' }, r[0]), h('td', { class: 'ans' + (cover ? ' cov' : ''), tabindex: 0, title: 'Click to reveal or hide', onclick: (e) => e.currentTarget.classList.toggle('cov'), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.classList.toggle('cov'); } } }, r[1]))))))));
      });
      if (!wrap.children.length) wrap.append(h('div', { class: 'empty' }, h('p', { class: 'muted' }, 'No rows match that filter.')));
    };
    search.addEventListener('input', draw);
    host.append(pageHead('Cheat sheets', 'Quick facts for every exam domain. The answers are covered: say the answer out loud, then click the row to check yourself.'),
      h('div', { class: 'row wrap' }, h('div', { class: 'filters grow' }, [[0, 'All']].concat(Z.blueprint.map((b) => [b.d, b.name])).map(([k, t]) => h('a', { class: 'fchip' + (dom === k ? ' on' : ''), href: '#/cheats' + (k ? '?d=' + k : '') }, t))),
        h('button', { class: 'btn sm', onclick: () => { cover = !cover; draw(); } }, h('span', { html: Z.icon('eye') }), 'Cover or show all'), search), wrap); draw();
  };
})();
