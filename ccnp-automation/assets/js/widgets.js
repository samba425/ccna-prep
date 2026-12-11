/* Interactive widgets used inside lessons and on the Animated diagrams page. Each has a title and mount(host). */
(function () {
  const Z = window.Z2H, h = Z.h; Z.customAnims = Z.customAnims || {};
  const code = (t) => h('pre', { class: 'wg-code' }, h('code', null, t));
  const chipBtn = (label, on, fn) => h('button', { class: 'fchip' + (on ? ' on' : ''), onclick: fn }, label);

  /* ---------- exponential backoff ---------- */
  Z.customAnims.backoff = { title: 'Retry with exponential backoff and jitter', mount(host) {
    const st = { base: 0.8, tries: 6, okAt: 4, cap: 30, jitter: true };
    const out = h('div', { class: 'wg-out' }), num = (k, label, min, max, step) => { const v = h('b', null, String(st[k])); const i = h('input', { type: 'range', min, max, step, value: st[k], 'aria-label': label, oninput: (e) => { st[k] = Number(e.target.value); v.textContent = String(st[k]); draw(); } }); return h('label', { class: 'wg-ctl' }, h('span', null, label), i, v); };
    const jit = h('label', { class: 'wg-ctl' }, h('span', null, 'Add jitter (random extra wait)'), h('input', { type: 'checkbox', checked: true, onchange: (e) => { st.jitter = e.target.checked; draw(); } }));
    function draw() {
      out.innerHTML = ''; let total = 0, rows = [];
      for (let n = 1; n <= st.tries; n++) {
        const ok = n >= st.okAt; const wait = Math.min(st.cap, st.base * Math.pow(2, n - 1)); const j = st.jitter ? wait * 0.15 : 0;
        rows.push({ n, ok, wait, j }); if (ok) break; total += wait + j / 2;
      }
      const max = Math.max(1, ...rows.map((r) => r.wait + r.j));
      rows.forEach((r) => out.append(h('div', { class: 'wg-row' }, h('span', { class: 'wg-n' }, 'Attempt ' + r.n), h('span', { class: 'wg-badge ' + (r.ok ? 'ok' : 'bad') }, r.ok ? '200 OK' : '429 Too Many Requests'),
        r.ok ? h('span', { class: 'muted small' }, 'Success. Stop retrying.') : h('div', { class: 'wg-bar' }, h('i', { style: { width: (100 * r.wait / max) + '%' } }), st.jitter ? h('em', { style: { width: (100 * r.j / max) + '%' } }) : null), r.ok ? null : h('span', { class: 'wg-v' }, 'wait ' + r.wait.toFixed(1) + 's' + (st.jitter ? ' + up to ' + r.j.toFixed(1) + 's' : '')))));
      const last = rows[rows.length - 1];
      out.append(h('p', { class: last.ok ? 'why good' : 'why bad' }, last.ok ? 'Succeeded on attempt ' + last.n + ' after about ' + total.toFixed(1) + ' seconds of waiting.' : 'Gave up after ' + st.tries + ' attempts. Raise an error with a clear message instead of retrying forever.'),
        code('delay = min(cap, base * 2 ** (attempt - 1))   # 0.8, 1.6, 3.2, 6.4 ...\ntime.sleep(delay + random.uniform(0, delay * 0.15))   # jitter spreads clients out'));
    }
    host.append(h('div', { class: 'wg' }, h('p', { class: 'muted' }, 'The server answers 429 until a certain attempt. Drag the sliders and watch how the waits double. Jitter stops many clients from retrying at the same instant.'), h('div', { class: 'wg-ctls' }, num('base', 'Base delay (s)', 0.2, 2, 0.1), num('tries', 'Maximum attempts', 2, 8, 1), num('okAt', 'Server recovers on attempt', 1, 8, 1), num('cap', 'Delay cap (s)', 2, 60, 1), jit), out)); draw();
  } };

  /* ---------- terraform plan ---------- */
  Z.customAnims['tf-plan'] = { title: 'Terraform plan: config, state, real world', mount(host) {
    const SC = [
      { k: 'new', t: 'New resource', cfg: 'vlan 10 "SALES"', st: '(empty)', real: '(none)', sym: '+', plan: '  + resource "lab_vlan" "sales" {\n      + vlan_id = 10\n      + name    = "SALES"\n    }\n\nPlan: 1 to add, 0 to change, 0 to destroy.', why: 'It is in your code but not in state, so Terraform will create it.' },
      { k: 'name', t: 'Rename in code', cfg: 'vlan 10 "ENGINEERING"', st: 'vlan 10 "SALES"', real: 'vlan 10 "SALES"', sym: '~', plan: '  ~ resource "lab_vlan" "sales" {\n      ~ name    = "SALES" -> "ENGINEERING"\n        vlan_id = 10\n    }\n\nPlan: 0 to add, 1 to change, 0 to destroy.', why: 'Only a changeable field differs, so the update happens in place.' },
      { k: 'id', t: 'Change the VLAN ID', cfg: 'vlan 20 "SALES"', st: 'vlan 10 "SALES"', real: 'vlan 10 "SALES"', sym: '-/+', plan: '-/+ resource "lab_vlan" "sales" {\n      ~ vlan_id = 10 -> 20 # forces replacement\n        name    = "SALES"\n    }\n\nPlan: 1 to add, 0 to change, 1 to destroy.', why: 'The ID cannot change in place, so the object is destroyed and created again. This can cause an outage.' },
      { k: 'rm', t: 'Remove from code', cfg: '(nothing)', st: 'vlan 10 "SALES"', real: 'vlan 10 "SALES"', sym: '-', plan: '  - resource "lab_vlan" "sales" {\n      - vlan_id = 10\n      - name    = "SALES"\n    }\n\nPlan: 0 to add, 0 to change, 1 to destroy.', why: 'It is in state but no longer in code, so Terraform will delete it.' },
      { k: 'drift', t: 'Manual change on the device (drift)', cfg: 'vlan 10 "SALES"', st: 'vlan 10 "SALES"', real: 'vlan 10 "SALES-HACK"', sym: '~', plan: 'Note: Objects have changed outside of Terraform\n  ~ name = "SALES-HACK" -> "SALES"\n\nPlan: 0 to add, 1 to change, 0 to destroy.', why: 'Refresh reads the real device, notices the hand edit, and plans to put it back to match the code.' },
      { k: 'none', t: 'Nothing changed', cfg: 'vlan 10 "SALES"', st: 'vlan 10 "SALES"', real: 'vlan 10 "SALES"', sym: '', plan: 'No changes. Your infrastructure matches the configuration.', why: 'All three agree, so there is nothing to do.' },
    ];
    let cur = SC[0]; const body = h('div'), tabs = h('div', { class: 'filters' });
    function draw() {
      tabs.innerHTML = ''; SC.forEach((s) => tabs.append(chipBtn(s.t, s === cur, () => { cur = s; draw(); })));
      body.innerHTML = ''; const box = (title, txt, hot) => h('div', { class: 'wg-box' + (hot ? ' hot' : '') }, h('small', null, title), h('b', null, txt));
      body.append(h('div', { class: 'wg-three' }, box('1. Your code (.tf)', cur.cfg, cur.k === 'new' || cur.k === 'name' || cur.k === 'id' || cur.k === 'rm'), h('span', { class: 'wg-arr' }, '→'), box('2. State file', cur.st), h('span', { class: 'wg-arr' }, '→'), box('3. Real device', cur.real, cur.k === 'drift')),
        h('p', { class: 'muted small' }, 'Plan compares code with state, and refreshes state from the real device first.'), code('$ terraform plan\n' + cur.plan), h('p', { class: 'why good' }, cur.why));
    }
    host.append(h('div', { class: 'wg' }, tabs, body)); draw();
  } };

  /* ---------- HTTP status codes ---------- */
  Z.customAnims['http-codes'] = { title: 'HTTP status codes and what to do', mount(host) {
    const C = [
      [200, 'OK', 'ok', 'Request worked and there is a body.', 'Parse the body.'], [201, 'Created', 'ok', 'A new resource was created.', 'Read the Location header if present.'], [204, 'No Content', 'ok', 'It worked, and there is no body. Common for PATCH and DELETE.', 'Do not try to parse JSON.'],
      [400, 'Bad Request', 'bad', 'The server cannot understand the request: bad JSON or bad field.', 'Fix the request. Retrying will not help.'], [401, 'Unauthorized', 'bad', 'Missing or invalid credentials, or an expired token.', 'Authenticate again or refresh the token, then retry once.'], [403, 'Forbidden', 'bad', 'You are known, but not allowed to do this.', 'Check roles and permissions. Retrying will not help.'],
      [404, 'Not Found', 'bad', 'The path or resource does not exist.', 'Check the URL, IDs and API version.'], [409, 'Conflict', 'bad', 'The resource already exists or the state conflicts.', 'Use PUT or PATCH, or read the current state first.'], [415, 'Unsupported Media Type', 'bad', 'The Content-Type header is wrong.', 'Send the type the API asks for, such as application/yang-data+json.'],
      [429, 'Too Many Requests', 'warn', 'You hit the rate limit.', 'Wait (see Retry-After) and retry with exponential backoff.'], [500, 'Internal Server Error', 'warn', 'The server failed unexpectedly.', 'Retry a few times with backoff, then escalate.'], [503, 'Service Unavailable', 'warn', 'Overloaded or down for maintenance.', 'Retry with backoff.'],
    ];
    const SCN = [['The token expired an hour ago.', 401], ['You POST a VLAN that already exists.', 409], ['You sent Content-Type text/plain to RESTCONF.', 415], ['The API says slow down, 100 requests per minute.', 429], ['The path has a typo in the module name.', 404], ['PATCH succeeded and returned an empty body.', 204], ['The JSON body has a missing bracket.', 400], ['A read-only account tries to delete.', 403]];
    const detail = h('div', { class: 'wg-detail' }), grid = h('div', { class: 'wg-codes' }), quiz = h('div', { class: 'wg-quiz' });
    const show = (c) => { detail.innerHTML = ''; detail.append(h('h4', null, c[0] + ' ' + c[1]), h('p', null, c[3]), h('p', { class: 'why ' + (c[2] === 'ok' ? 'good' : c[2] === 'warn' ? 'warn' : 'bad') }, h('b', null, 'What to do: '), c[4])); Z.$$('.wg-c', grid).forEach((b) => b.classList.toggle('on', b.dataset.c === String(c[0]))); };
    C.forEach((c) => grid.append(h('button', { class: 'wg-c ' + c[2], 'data-c': c[0], onclick: () => show(c) }, h('b', null, String(c[0])), h('small', null, c[1]))));
    let qi = 0, score = 0, order = Z.shuffle(SCN);
    const drawQ = () => { quiz.innerHTML = ''; if (qi >= order.length) { quiz.append(h('p', { class: 'why good' }, 'Quiz done: ' + score + ' of ' + order.length + '.'), h('button', { class: 'btn sm', onclick: () => { qi = 0; score = 0; order = Z.shuffle(SCN); drawQ(); } }, 'Again')); return; }
      const q = order[qi]; const opts = Z.shuffle([q[1]].concat(Z.pick(C.map((c) => c[0]).filter((x) => x !== q[1]), 3)));
      quiz.append(h('p', null, h('b', null, 'Quick quiz (' + (qi + 1) + '/' + order.length + '): '), q[0]), h('div', { class: 'row wrap' }, opts.map((o) => h('button', { class: 'btn sm', onclick: (e) => { const good = o === q[1]; if (good) score++; e.target.classList.add(good ? 'primary' : 'ghost'); setTimeout(() => { qi++; drawQ(); }, 700); } }, String(o)))));
    };
    host.append(h('div', { class: 'wg' }, h('p', { class: 'muted' }, 'Click a code to learn what it means and what an automation script should do. Then test yourself below.'), grid, detail, h('hr'), quiz)); show(C[4]); drawQ();
  } };

  /* ---------- GitLab CI rules ---------- */
  Z.customAnims['ci-rules'] = { title: 'Which jobs run? CI rules', mount(host) {
    const EV = [
      { k: 'branch', t: 'Push to a feature branch', src: 'push', ref: 'feature/vlan30', mr: false, tag: false, main: false },
      { k: 'mr', t: 'Open a merge request', src: 'merge_request_event', ref: 'feature/vlan30', mr: true, tag: false, main: false },
      { k: 'main', t: 'Merge to main', src: 'push', ref: 'main', mr: false, tag: false, main: true },
      { k: 'tag', t: 'Push tag v1.2.0', src: 'push', ref: 'v1.2.0', mr: false, tag: true, main: false },
      { k: 'sched', t: 'Nightly schedule', src: 'schedule', ref: 'main', mr: false, tag: false, main: true, sched: true },
    ];
    const JOBS = [
      { n: 'lint', stage: 'test', rule: 'rules:\n  - when: always', run: () => true },
      { n: 'unit-test', stage: 'test', rule: 'rules:\n  - if: $CI_PIPELINE_SOURCE == "merge_request_event"\n  - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH', run: (e) => e.mr || e.main },
      { n: 'build-image', stage: 'build', rule: 'rules:\n  - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH\n  - if: $CI_COMMIT_TAG', run: (e) => e.main || e.tag },
      { n: 'deploy-lab', stage: 'deploy', rule: 'rules:\n  - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH\n    when: manual', run: (e) => e.main && !e.sched, manual: true },
      { n: 'compliance-scan', stage: 'test', rule: 'rules:\n  - if: $CI_PIPELINE_SOURCE == "schedule"', run: (e) => !!e.sched },
      { n: 'release', stage: 'deploy', rule: 'rules:\n  - if: $CI_COMMIT_TAG', run: (e) => e.tag },
    ];
    let cur = EV[0]; const tabs = h('div', { class: 'filters' }), body = h('div');
    const draw = () => {
      tabs.innerHTML = ''; EV.forEach((e) => tabs.append(chipBtn(e.t, e === cur, () => { cur = e; draw(); }))); body.innerHTML = '';
      body.append(h('p', { class: 'muted small' }, 'Pipeline source: ' + cur.src + ' · ref: ' + cur.ref));
      const stages = ['test', 'build', 'deploy']; const cols = h('div', { class: 'wg-stages' });
      stages.forEach((st) => cols.append(h('div', { class: 'wg-stage' }, h('h5', null, st), JOBS.filter((j) => j.stage === st).map((j) => { const on = j.run(cur); return h('div', { class: 'wg-job ' + (on ? 'on' : 'off'), title: 'Rules for ' + j.n }, h('b', null, j.n), h('small', null, on ? (j.manual ? 'runs, waits for a click (manual)' : 'runs') : 'skipped by rules'), h('pre', null, j.rule)); }))));
      body.append(cols, h('p', { class: 'why good' }, 'Jobs with no matching rule do not run. When a job has `rules:`, GitLab checks them top to bottom and uses the first match.'));
    };
    host.append(h('div', { class: 'wg' }, tabs, body)); draw();
  } };

  /* ---------- YANG to JSON/XML ---------- */
  Z.customAnims['yang-json'] = { title: 'YANG leaf to RESTCONF URL, JSON and XML', mount(host) {
    const st = { name: 'GigabitEthernet2', desc: 'to access switch', enabled: true, method: 'PATCH' };
    const out = h('div'), inp = (k, label) => h('label', { class: 'wg-ctl' }, h('span', null, label), h('input', { class: 'inp', value: st[k], oninput: (e) => { st[k] = e.target.value; draw(); }, 'aria-label': label }));
    const chk = h('label', { class: 'wg-ctl' }, h('span', null, 'enabled'), h('input', { type: 'checkbox', checked: true, onchange: (e) => { st.enabled = e.target.checked; draw(); } }));
    const meth = h('div', { class: 'filters' });
    const MD = { GET: 'Reads the interface. No body is sent.', PATCH: 'Merges the fields you send. Other leaves stay as they are.', PUT: 'Replaces the whole interface with exactly what you send.', POST: 'Creates a new child under the parent list. The URL ends at the list, not at one item.', DELETE: 'Removes the interface. No body is sent.' };
    function draw() {
      meth.innerHTML = ''; Object.keys(MD).forEach((m) => meth.append(chipBtn(m, st.method === m, () => { st.method = m; draw(); })));
      const n = st.name || 'GigabitEthernet2', body = { 'ietf-interfaces:interface': { name: n, description: st.desc, type: 'iana-if-type:ethernetCsmacd', enabled: !!st.enabled } };
      const noBody = st.method === 'GET' || st.method === 'DELETE', post = st.method === 'POST';
      const url = 'https://192.0.2.10/restconf/data/ietf-interfaces:interfaces' + (post ? '' : '/interface=' + encodeURIComponent(n));
      const xml = '<interface xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">\n  <name>' + Z.esc(n) + '</name>\n  <description>' + Z.esc(st.desc) + '</description>\n  <type xmlns:ianaift="urn:ietf:params:xml:ns:yang:iana-if-type">ianaift:ethernetCsmacd</type>\n  <enabled>' + (st.enabled ? 'true' : 'false') + '</enabled>\n</interface>';
      out.innerHTML = ''; out.append(h('p', { class: 'muted small' }, MD[st.method]), h('h5', null, 'RESTCONF request'), code(st.method + ' ' + url + '\nContent-Type: application/yang-data+json' + (noBody ? '' : '\n\n' + JSON.stringify(body, null, 2))),
        h('div', { class: 'cols' }, h('div', null, h('h5', null, 'YANG model (ietf-interfaces, simplified)'), code('module ietf-interfaces {\n  list interface {\n    key "name";\n    leaf name        { type string; }\n    leaf description { type string; }\n    leaf type        { type identityref; }\n    leaf enabled     { type boolean; }\n  }\n}')), h('div', null, h('h5', null, 'Same data in XML (NETCONF)'), code(xml))),
        h('p', { class: 'why good' }, 'The list key (name) goes in the URL as interface=NAME. The module prefix ietf-interfaces: appears on the top JSON key. YANG gives one model, and RESTCONF (JSON) and NETCONF (XML) are two ways to carry it.'));
    }
    host.append(h('div', { class: 'wg' }, h('div', { class: 'wg-ctls' }, inp('name', 'Interface name'), inp('desc', 'Description'), chk), meth, out)); draw();
  } };
})();
