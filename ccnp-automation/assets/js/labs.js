/* Guided shell labs. Each lab runs on the simulated shell (mock-device.js) with a small model of the real tool.
   Tasks are checked against the simulated state after every command, not against typed text only.
   Everything here is a teaching simulator: nothing is executed on your computer and no network calls are made. */
(function () {
  const Z = window.Z2H, Sh = Z.Shell, E = Sh.err;
  Z.customAnims = Z.customAnims || {};
  Z.labProgress = (id) => (Z.store.state.labs[id] = Z.store.state.labs[id] || { done: false, best: 0, tasks: {} });
  const ran = (s, re) => Sh.ran(s, re);
  const topo = (title, nodes, links) => ({ title, nodes, links, steps: [{ title: 'Topology', text: 'This is the lab setup. Click any item to see what it does. You type commands in the terminal on the right.', pkts: [], focus: [nodes[0].id] }] });
  const tfvar = (txt, k) => { const m = (txt || '').match(new RegExp('^\\s*' + k + '\\s*=\\s*"?([^"\\n]+?)"?\\s*$', 'm')); return m ? m[1] : null; };
  const hasFile = (s, re) => Object.keys(s.fs).some((k) => re.test(s.fs[k]));

  /* ================= LAB 1: Git basics ================= */
  const gitLab = {
    id: 'git-basics', title: 'Git: commit, branch, merge, revert', level: 'Beginner', minutes: 15, lessons: ['git-workflow', 'git-merge-undo'],
    goal: 'Put a network config file under version control, change it on a branch, merge it, then undo a change safely.',
    brief: ['You manage `vlans.yml` for the lab network. Today you will add VLAN 30 on a **feature branch** so `main` always stays safe, then merge it.',
      'Finish by using `git revert`, which undoes a commit by adding a new commit. This is the safe way to undo shared history. Check the state often with `git status` and `git log --oneline`.'],
    topo: topo('Lab: one local repository', [{ id: 'you', type: 'laptop', label: 'Your laptop', sub: 'working folder', x: 150, y: 190 }, { id: 'repo', type: 'db', label: 'Git repo', sub: 'history', x: 400, y: 190 }, { id: 'remote', type: 'cloud', label: 'GitLab', sub: 'remote (later)', x: 650, y: 190 }], [['you', 'repo', 'commit'], ['repo', 'remote', 'push']]),
    make: () => Sh.create({ files: { 'vlans.yml': 'vlans:\n  - id: 10\n    name: SALES\n  - id: 20\n    name: HR\n', 'README.md': '# network-config\n' }, git: { name: 'Student', email: 'student@example.com' },
      banner: 'You are in ~/lab. There is no repository yet. Files: vlans.yml, README.md', help: 'Git: init status add commit log branch switch checkout merge diff restore reset revert\nFiles: ls cat echo (use >> to append) sed -i touch rm' }),
    tasks: [
      { t: 'Create a repository in this folder.', hint: 'git init', check: (s) => s.git.init },
      { t: 'Stage both files and make the first commit on main.', hint: 'git add . then git commit -m "Initial VLANs"', check: (s) => !!s.git.tips.main && Object.keys(s.git.commits[s.git.tips.main].files).includes('vlans.yml') },
      { t: 'Create and switch to a branch called feature/vlan30.', hint: 'git switch -c feature/vlan30', check: (s) => !!s.git.tips['feature/vlan30'] },
      { t: 'Append VLAN 30 (name GUEST) to vlans.yml and commit it on that branch.', hint: 'echo "  - id: 30" >> vlans.yml, then another echo for the name line, then git commit -am "Add VLAN 30".', check: (s) => { const t = s.git.tips['feature/vlan30']; return !!t && /id: 30/.test(s.git.commits[t].files['vlans.yml'] || '') && t !== s.git.tips.main; } },
      { t: 'Switch back to main and merge the feature branch.', hint: 'git switch main, then git merge feature/vlan30', check: (s) => { const m = s.git.tips.main; return !!m && [...s.git.ancestors(m)].some((k) => /id: 30/.test(s.git.commits[k].files['vlans.yml'] || '')); } },
      { t: 'Undo the merged change safely with git revert.', hint: 'git revert HEAD. If HEAD is a merge, revert the VLAN commit instead using the id from git log --oneline.', check: (s) => Object.keys(s.git.commits).some((k) => /^Revert /.test(s.git.commits[k].msg)) },
    ],
    solution: ['git init', 'git add .', 'git commit -m "Initial VLANs"', 'git switch -c feature/vlan30', 'echo "  - id: 30" >> vlans.yml', 'echo "    name: GUEST" >> vlans.yml', 'git commit -am "Add VLAN 30"', 'git switch main', 'git merge feature/vlan30', 'git revert HEAD', 'git log --oneline'],
    wrap: 'A branch is just a movable pointer to a commit. Merge brings branches together, and **revert** undoes by adding a new commit, so shared history is never rewritten. `reset --hard` rewrites history and should stay local.',
  };

  /* ================= LAB 2: Ansible idempotency ================= */
  function ansibleSession() {
    const s = Sh.create({ files: { 'inventory.ini': '[switches]\nsw1 ansible_host=192.0.2.11\nsw2 ansible_host=192.0.2.12\n', 'site.yml': '---\n- name: Configure VLANs\n  hosts: switches\n  gather_facts: false\n  vars:\n    vlan_id: 10\n    vlan_name: SALES\n  tasks:\n    - name: Ensure VLAN exists\n      cisco.ios.ios_vlans:\n        config:\n          - vlan_id: "{{ vlan_id }}"\n            name: "{{ vlan_name }}"\n        state: merged\n' },
      banner: 'Control node. Files: inventory.ini (two switches) and site.yml (one play, one task).', help: 'ansible all -i inventory.ini -m ping\nansible-inventory -i inventory.ini --graph\nansible-playbook -i inventory.ini site.yml [--check] [--syntax-check] [-e var=value]\nFiles: ls cat echo sed -i' });
    s.state.dev = { sw1: {}, sw2: {} }; s.state.runs = [];
    const hosts = () => (s.fs['inventory.ini'].match(/^\w+(?=\s+ansible_host)/gm) || []);
    s.cmds.ansible = (_, a) => {
      if (!a.includes('-m') || a[a.indexOf('-m') + 1] !== 'ping') return E('This lab supports: ansible all -i inventory.ini -m ping');
      if (!a.includes('-i')) return E('[WARNING]: No inventory was parsed, only implicit localhost is available\n[WARNING]: provided hosts list is empty, only localhost is available.');
      return hosts().map((h) => h + ' | SUCCESS => {\n    "changed": false,\n    "ping": "pong"\n}').join('\n');
    };
    s.cmds['ansible-inventory'] = () => '@all:\n  |--@ungrouped:\n  |--@switches:\n' + hosts().map((h) => '  |  |--' + h).join('\n');
    s.cmds['ansible-playbook'] = (_, a) => {
      const file = a.filter((x) => /\.ya?ml$/.test(x)).pop(); if (!file) return E('ERROR! You must specify a playbook file to run');
      if (s.fs[file] == null) return E('ERROR! the playbook: ' + file + ' could not be found');
      if (a.includes('--syntax-check')) return 'playbook: ' + file;
      if (!a.includes('-i')) return E('[WARNING]: No inventory was parsed, only implicit localhost is available\n[WARNING]: provided hosts list is empty');
      const check = a.includes('--check') || a.includes('-C'); const v = {}; const play = s.fs[file];
      v.vlan_id = (play.match(/vlan_id:\s*(\d+)\s*$/m) || [])[1] || '10'; v.vlan_name = (play.match(/vlan_name:\s*(\S+)/) || [])[1] || 'SALES';
      a.forEach((x, i) => { if ((x === '-e' || x === '--extra-vars') && a[i + 1]) a[i + 1].split(/\s+/).forEach((kv) => { const m = kv.split('='); if (m[0] && m[1] != null) v[m[0]] = m[1]; }); });
      const out = ['', 'PLAY [Configure VLANs] ' + '*'.repeat(40), '', 'TASK [Ensure VLAN exists] ' + '*'.repeat(36)]; let changed = 0; const per = {};
      hosts().forEach((h) => { const cur = s.state.dev[h] || (s.state.dev[h] = {}); const same = cur[v.vlan_id] === v.vlan_name; per[h] = same ? 0 : 1; if (!same) { changed++; if (!check) cur[v.vlan_id] = v.vlan_name; } out.push((same ? 'ok: [' : 'changed: [') + h + ']' + (a.includes('-v') && !same ? ' => {"commands": ["vlan ' + v.vlan_id + '", "name ' + v.vlan_name + '"]}' : '')); });
      out.push('', 'PLAY RECAP ' + '*'.repeat(50)); hosts().forEach((h) => out.push(h.padEnd(12) + ': ok=1    changed=' + per[h] + '    unreachable=0    failed=0' + (check ? '    (check mode)' : '')));
      s.state.runs.push({ check, changed, vars: v, extra: a.includes('-e') || a.includes('--extra-vars') }); return out.join('\n');
    };
    return s;
  }
  const ansibleLab = {
    id: 'ansible-idempotent', title: 'Ansible: run twice, change once', level: 'Beginner', minutes: 12, lessons: ['ansible-basics', 'ansible-vars-roles'],
    goal: 'See idempotency in action: the first run changes the switches, the second run changes nothing, and a variable override changes them again.',
    brief: ['The control node has an inventory with two switches and a playbook that makes sure a VLAN exists. Both switches start without that VLAN.',
      'Remember: `--check` is a dry run, `ok` means already correct, `changed` means the task acted. A good playbook shows `changed=0` on the second run. Extra vars (`-e`) have very high precedence and beat variables in the play.'],
    topo: topo('Lab: control node and two switches', [{ id: 'cn', type: 'laptop', label: 'Control node', sub: 'ansible', x: 130, y: 190 }, { id: 'sw1', type: 'switch', label: 'sw1', sub: '192.0.2.11', x: 560, y: 110 }, { id: 'sw2', type: 'switch', label: 'sw2', sub: '192.0.2.12', x: 560, y: 280 }], [['cn', 'sw1', 'SSH'], ['cn', 'sw2', 'SSH']]),
    make: ansibleSession,
    tasks: [
      { t: 'Check connectivity to every switch with the ping module.', hint: 'ansible all -i inventory.ini -m ping', check: (s) => ran(s, /^ansible all .*-m ping/) },
      { t: 'Do a dry run with --check. Nothing should change on the switches.', hint: 'ansible-playbook -i inventory.ini site.yml --check', check: (s) => s.state.runs.some((r) => r.check) },
      { t: 'Run the playbook for real. Both switches should report changed.', hint: 'ansible-playbook -i inventory.ini site.yml', check: (s) => s.state.runs.some((r) => !r.check && r.changed === 2) },
      { t: 'Run it again and confirm changed=0 (idempotent).', hint: 'Run the same command a second time.', check: (s) => { const i = s.state.runs.findIndex((r) => !r.check && r.changed === 2); return i >= 0 && s.state.runs.slice(i + 1).some((r) => !r.check && r.changed === 0); } },
      { t: 'Override the VLAN name with an extra variable and see both switches change.', hint: 'ansible-playbook -i inventory.ini site.yml -e vlan_name=ENGINEERING', check: (s) => s.state.runs.some((r) => r.extra && !r.check && r.changed === 2 && r.vars.vlan_name === 'ENGINEERING') },
    ],
    solution: ['ansible all -i inventory.ini -m ping', 'ansible-playbook -i inventory.ini site.yml --check', 'ansible-playbook -i inventory.ini site.yml', 'ansible-playbook -i inventory.ini site.yml', 'ansible-playbook -i inventory.ini site.yml -e vlan_name=ENGINEERING'],
    wrap: 'Idempotent means the playbook describes the **end state**, so running it again only changes what is out of line. Always use `--check` first on real devices, and remember that extra vars win over play vars.',
  };

  /* ================= LAB 3: Terraform cycle ================= */
  function tfSession() {
    const s = Sh.create({ files: { 'main.tf': 'terraform {\n  required_providers {\n    lab = { source = "example/lab" }\n  }\n}\n\nresource "lab_vlan" "sales" {\n  vlan_id = var.vlan_id\n  name    = var.vlan_name\n}\n', 'variables.tf': 'variable "vlan_id" { type = number }\nvariable "vlan_name" { type = string }\n', 'terraform.tfvars': 'vlan_id   = 10\nvlan_name = "SALES"\n' },
      banner: 'A Terraform project folder. Files: main.tf, variables.tf, terraform.tfvars', help: 'terraform init | validate | fmt | plan | apply [-auto-approve] | show | state list | destroy [-auto-approve]\nFiles: ls cat echo sed -i  (edit values in terraform.tfvars)' });
    s.state.tf = { init: false, applied: null, plans: [] };
    const want = () => ({ id: tfvar(s.fs['terraform.tfvars'], 'vlan_id'), name: tfvar(s.fs['terraform.tfvars'], 'vlan_name') });
    const calc = () => {
      const w = want(), a = s.state.tf.applied; if (w.id == null || w.name == null) return { err: 'Error: No value for required variable\n\n  on variables.tf line 1:\n   1: variable "vlan_id" { type = number }\n\nThe root module input variable "vlan_id" is not set.' };
      if (!a) return { kind: 'add', text: 'Terraform will perform the following actions:\n\n  # lab_vlan.sales will be created\n  + resource "lab_vlan" "sales" {\n      + name    = "' + w.name + '"\n      + vlan_id = ' + w.id + '\n    }\n\nPlan: 1 to add, 0 to change, 0 to destroy.' };
      if (a.id !== w.id) return { kind: 'replace', text: 'Terraform will perform the following actions:\n\n  # lab_vlan.sales must be replaced\n-/+ resource "lab_vlan" "sales" {\n      ~ name    = "' + a.name + '" -> "' + w.name + '"\n      ~ vlan_id = ' + a.id + ' -> ' + w.id + ' # forces replacement\n    }\n\nPlan: 1 to add, 0 to change, 1 to destroy.' };
      if (a.name !== w.name) return { kind: 'change', text: 'Terraform will perform the following actions:\n\n  # lab_vlan.sales will be updated in-place\n  ~ resource "lab_vlan" "sales" {\n      ~ name    = "' + a.name + '" -> "' + w.name + '"\n        vlan_id = ' + a.id + '\n    }\n\nPlan: 0 to add, 1 to change, 0 to destroy.' };
      return { kind: 'none', text: 'lab_vlan.sales: Refreshing state...\n\nNo changes. Your infrastructure matches the configuration.' };
    };
    const needInit = () => (s.state.tf.init ? null : E('Error: Could not load plugin\n\nPlugin reinitialization required. Please run "terraform init".'));
    const doApply = () => { const c = calc(); const w = want(); const had = s.state.tf.applied; s.state.tf.applied = { id: w.id, name: w.name }; s.fs['terraform.tfstate'] = JSON.stringify({ version: 4, resources: [{ type: 'lab_vlan', name: 'sales', instances: [{ attributes: s.state.tf.applied }] }] }, null, 2) + '\n'; s.state.tf.applies = (s.state.tf.applies || 0) + 1; return 'lab_vlan.sales: ' + (!had ? 'Creating...\nlab_vlan.sales: Creation complete after 0s [id=' + w.id + ']' : c.kind === 'replace' ? 'Destroying... then Creating...\nlab_vlan.sales: Creation complete after 1s [id=' + w.id + ']' : 'Modifying...\nlab_vlan.sales: Modifications complete after 0s [id=' + w.id + ']') + '\n\nApply complete! Resources: ' + (c.kind === 'add' ? '1 added, 0 changed, 0 destroyed.' : c.kind === 'change' ? '0 added, 1 changed, 0 destroyed.' : '1 added, 0 changed, 1 destroyed.'); };
    s.cmds.terraform = (_, a) => {
      const sub = a[0]; const auto = a.includes('-auto-approve');
      if (!sub) return 'Usage: terraform [-version] <command> [args]\nMain commands: init validate plan apply destroy';
      if (sub === '-version' || sub === 'version') return 'Terraform v1.9.0 (lab simulator)';
      if (sub === 'init') { s.state.tf.init = true; s.fs['.terraform.lock.hcl'] = '# provider lock file\n'; return 'Initializing the backend...\nInitializing provider plugins...\n- Finding example/lab versions...\n- Installing example/lab v1.0.0...\n\nTerraform has been successfully initialized!'; }
      if (sub === 'fmt') return 'main.tf';
      if (sub === 'validate') { const n = needInit(); if (n) return n; return 'Success! The configuration is valid.'; }
      if (sub === 'plan') { const n = needInit(); if (n) return n; const c = calc(); if (c.err) return E(c.err); return c.text; }
      if (sub === 'apply' || sub === 'destroy') {
        const n = needInit(); if (n) return n; const destroy = sub === 'destroy';
        if (destroy) { if (!s.state.tf.applied) return 'No changes. No objects need to be destroyed.'; const go = () => { s.state.tf.applied = null; s.fs['terraform.tfstate'] = ''; return 'lab_vlan.sales: Destroying...\n\nDestroy complete! Resources: 1 destroyed.'; }; if (auto) return go(); return { out: 'Terraform will destroy:\n  - lab_vlan.sales\n\nDo you really want to destroy all resources?\n  Only "yes" will be accepted to confirm.\n', pending: { prompt: 'Enter a value: ', fn: (l) => (l.trim() === 'yes' ? go() : 'Destroy cancelled.') } }; }
        const c = calc(); if (c.err) return E(c.err); if (c.kind === 'none') return 'No changes. Your infrastructure matches the configuration.\n\nApply complete! Resources: 0 added, 0 changed, 0 destroyed.';
        if (auto) return c.text + '\n\n' + doApply();
        return { out: c.text + '\n\nDo you want to perform these actions?\n  Terraform will perform the actions described above.\n  Only "yes" will be accepted to approve.\n', pending: { prompt: 'Enter a value: ', fn: (l) => (l.trim() === 'yes' ? doApply() : 'Apply cancelled.') } };
      }
      if (sub === 'show') return s.state.tf.applied ? '# lab_vlan.sales:\nresource "lab_vlan" "sales" {\n    id      = "' + s.state.tf.applied.id + '"\n    name    = "' + s.state.tf.applied.name + '"\n    vlan_id = ' + s.state.tf.applied.id + '\n}' : 'The state file is empty. No resources are represented.';
      if (sub === 'state' && a[1] === 'list') return s.state.tf.applied ? 'lab_vlan.sales' : '';
      return E('terraform: "' + sub + '" is not available in this lab. Try init, validate, plan, apply, show, state list, destroy.');
    };
    return s;
  }
  const tfLab = {
    id: 'terraform-cycle', title: 'Terraform: init, plan, apply, change', level: 'Beginner', minutes: 15, lessons: ['terraform-basics', 'terraform-workflow'],
    goal: 'Run the full Terraform loop and learn to read a plan: create, update in place, and replace.',
    brief: ['The project declares one VLAN resource whose values come from `terraform.tfvars`. Terraform compares three things: your configuration, the **state** file, and the real world.',
      'Read every plan. `+` create, `~` update in place, `-/+` destroy and recreate (when a field forces replacement, like the VLAN ID here). You can edit the values with `sed -i` or by writing the file with `echo`.'],
    topo: topo('Lab: configuration, state and the target device', [{ id: 'cfg', type: 'laptop', label: 'main.tf', sub: 'desired state', x: 120, y: 190 }, { id: 'st', type: 'db', label: 'tfstate', sub: 'what Terraform knows', x: 400, y: 190 }, { id: 'dev', type: 'switch', label: 'Switch', sub: 'real world', x: 670, y: 190 }], [['cfg', 'st', 'plan'], ['st', 'dev', 'apply']]),
    make: tfSession,
    tasks: [
      { t: 'Initialise the working directory.', hint: 'terraform init', check: (s) => s.state.tf.init },
      { t: 'Validate the configuration.', hint: 'terraform validate', check: (s) => ran(s, /^terraform validate/) },
      { t: 'Run a plan and confirm it shows 1 to add.', hint: 'terraform plan', check: (s) => Sh.ranOut(s, /^terraform plan/, /Plan: 1 to add, 0 to change, 0 to destroy/) },
      { t: 'Apply the plan (answer yes, or use -auto-approve).', hint: 'terraform apply, then type yes at the prompt.', check: (s) => !!s.state.tf.applied },
      { t: 'Plan again. It should say there are no changes.', hint: 'terraform plan', check: (s) => Sh.ranOut(s, /^terraform plan/, /No changes/) && !!s.state.tf.applied },
      { t: 'Change vlan_name to ENGINEERING in terraform.tfvars and plan. It should be 1 to change.', hint: 'sed -i "s/SALES/ENGINEERING/" terraform.tfvars, then terraform plan.', check: (s) => Sh.ranOut(s, /^terraform plan/, /Plan: 0 to add, 1 to change, 0 to destroy/) },
      { t: 'Apply the change and list the resources in state.', hint: 'terraform apply -auto-approve, then terraform state list.', check: (s) => !!s.state.tf.applied && s.state.tf.applied.name === 'ENGINEERING' && ran(s, /^terraform state list/) },
    ],
    solution: ['terraform init', 'terraform validate', 'terraform plan', 'terraform apply -auto-approve', 'terraform plan', 'sed -i "s/SALES/ENGINEERING/" terraform.tfvars', 'terraform plan', 'terraform apply -auto-approve', 'terraform state list'],
    wrap: 'The loop is **init, plan, apply**. Terraform only acts on the difference between configuration and state. Read plans carefully: `-/+` means destroy and recreate, which can cause an outage on real networks.',
  };

  /* ================= LAB 4: RESTCONF with curl ================= */
  function restconfSession() {
    const s = Sh.create({ files: {}, banner: 'You are on an automation host. The device sw1 (192.0.2.10) offers RESTCONF over HTTPS. Credentials: admin / admin. It uses a self-signed certificate.', help: 'curl [-k] [-i] [-u user:pass] [-X METHOD] [-H "Header: value"] [-d \'{json}\'] URL\nRESTCONF root: https://192.0.2.10/restconf/data/\nTip: use -i to see the HTTP status code.' });
    s.state.ifs = { GigabitEthernet1: { name: 'GigabitEthernet1', description: 'uplink to core', type: 'iana-if-type:ethernetCsmacd', enabled: true }, GigabitEthernet2: { name: 'GigabitEthernet2', description: '', type: 'iana-if-type:ethernetCsmacd', enabled: false } };
    s.state.calls = [];
    const errBody = (tag, msg) => JSON.stringify({ 'ietf-restconf:errors': { error: [{ 'error-type': 'protocol', 'error-tag': tag, 'error-message': msg }] } }, null, 2);
    const REASON = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 404: 'Not Found', 409: 'Conflict', 415: 'Unsupported Media Type' };
    s.cmds.curl = (_, a) => {
      let method = 'GET', url = null, user = null, body = null, insecure = false, showHdr = false; const hdr = {};
      for (let i = 0; i < a.length; i++) {
        const x = a[i];
        if (x === '-X' || x === '--request') method = (a[++i] || '').toUpperCase(); else if (x === '-u' || x === '--user') user = a[++i]; else if (x === '-H' || x === '--header') { const m = (a[++i] || '').match(/^([^:]+):\s*(.*)$/); if (m) hdr[m[1].toLowerCase()] = m[2]; }
        else if (x === '-d' || x === '--data' || x === '--data-raw') { body = a[++i]; if (method === 'GET') method = 'POST'; } else if (x === '-k' || x === '--insecure') insecure = true; else if (x === '-i' || x === '--include') showHdr = true; else if (x[0] === '-') { /* ignore -s -v etc */ } else url = x;
      }
      if (!url) return E('curl: try \'curl --help\' for more information');
      const m = url.match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/); if (!m) return E('curl: (3) URL rejected: Bad URL format');
      if (m[2] !== '192.0.2.10') return E('curl: (6) Could not resolve host: ' + m[2]);
      if (m[1] === 'http') return E('curl: (7) Failed to connect to 192.0.2.10 port 80: Connection refused. RESTCONF here uses https.');
      if (!insecure) return E('curl: (60) SSL certificate problem: self-signed certificate\nThe device certificate is not signed by a trusted CA. In a lab you may add -k to skip the check. In production install a trusted certificate instead.');
      const path = m[4] || '/'; let status = 200, resp = '', extra = '';
      const reply = (st, b) => { status = st; resp = b || ''; };
      if (!user || user !== 'admin:admin') { reply(401, errBody('access-denied', 'User authentication failed')); extra = 'WWW-Authenticate: Basic realm="restconf"\n'; }
      else if (!/^\/restconf\/data\//.test(path)) reply(404, errBody('invalid-value', 'Unknown path. Use /restconf/data/<module>:<container>'));
      else {
        const rp = path.replace('/restconf/data/', ''); const mAll = rp === 'ietf-interfaces:interfaces', mOne = rp.match(/^ietf-interfaces:interfaces\/interface=([^/]+)$/);
        const ct = (hdr['content-type'] || ''); let parsed = null, bad = false;
        if (body != null) { try { parsed = JSON.parse(body); } catch (e) { bad = true; } }
        if (!mAll && !mOne) reply(404, errBody('invalid-value', 'Unknown resource: ' + rp));
        else if (method === 'GET') {
          if (mAll) reply(200, JSON.stringify({ 'ietf-interfaces:interfaces': { interface: Object.values(s.state.ifs) } }, null, 2));
          else if (s.state.ifs[mOne[1]]) reply(200, JSON.stringify({ 'ietf-interfaces:interface': [s.state.ifs[mOne[1]]] }, null, 2));
          else reply(404, errBody('invalid-value', 'Interface ' + mOne[1] + ' does not exist'));
        } else if (['POST', 'PUT', 'PATCH'].includes(method)) {
          if (body == null) reply(400, errBody('malformed-message', 'A request body is required'));
          else if (!/yang-data\+json/.test(ct)) reply(415, errBody('invalid-value', 'Set -H "Content-Type: application/yang-data+json"'));
          else if (bad) reply(400, errBody('malformed-message', 'The body is not valid JSON'));
          else {
            const obj = parsed['ietf-interfaces:interface']; if (!obj || typeof obj !== 'object') reply(400, errBody('malformed-message', 'Expected the top key "ietf-interfaces:interface"'));
            else if (method === 'POST') { if (!mAll) reply(400, errBody('invalid-value', 'POST creates a child. Send it to .../ietf-interfaces:interfaces')); else if (!obj.name) reply(400, errBody('missing-element', 'name is required')); else if (s.state.ifs[obj.name]) reply(409, errBody('data-exists', 'Interface ' + obj.name + ' already exists')); else { s.state.ifs[obj.name] = Object.assign({ description: '', enabled: true, type: 'iana-if-type:ethernetCsmacd' }, obj); reply(201, ''); extra = 'Location: https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=' + obj.name + '\n'; } }
            else if (!mOne) reply(400, errBody('invalid-value', method + ' targets one interface: .../interface=NAME'));
            else if (obj.name && obj.name !== mOne[1]) reply(400, errBody('invalid-value', 'The name in the body must match the name in the URL'));
            else if (method === 'PATCH') { if (!s.state.ifs[mOne[1]]) reply(404, errBody('invalid-value', 'Interface does not exist')); else { Object.assign(s.state.ifs[mOne[1]], obj); reply(204, ''); } }
            else { const had = !!s.state.ifs[mOne[1]]; s.state.ifs[mOne[1]] = Object.assign({ name: mOne[1] }, obj); reply(had ? 204 : 201, ''); }
          }
        } else if (method === 'DELETE') { if (mOne && s.state.ifs[mOne[1]]) { delete s.state.ifs[mOne[1]]; reply(204, ''); } else reply(404, errBody('invalid-value', 'Nothing to delete')); }
        else reply(400, errBody('operation-not-supported', method + ' is not supported here'));
      }
      s.state.calls.push({ method, path, status, user: !!user });
      const head = 'HTTP/1.1 ' + status + ' ' + (REASON[status] || '') + '\n' + extra + (resp ? 'Content-Type: application/yang-data+json\n' : '') + '\n';
      const o = (showHdr ? head : '') + resp; return { out: o.replace(/\n$/, ''), fail: false };
    };
    return s;
  }
  const rcLab = {
    id: 'restconf-curl', title: 'RESTCONF with curl: read, patch, create, delete', level: 'Intermediate', minutes: 15, lessons: ['restconf-netconf', 'rest-apis-auth'],
    goal: 'Use curl against a RESTCONF device: read data, see a 401, patch a value, create and delete a resource, and read the status codes.',
    brief: ['The device `sw1` serves RESTCONF at `https://192.0.2.10/restconf/data/`. The model is `ietf-interfaces`. Add `-k` (self-signed lab certificate), `-u admin:admin`, and `-i` to see the status code.',
      'A RESTCONF URL names a data node: `ietf-interfaces:interfaces/interface=GigabitEthernet1`. Bodies must be JSON with `-H "Content-Type: application/yang-data+json"` and the module-prefixed top key `"ietf-interfaces:interface"`.'],
    topo: topo('Lab: a client and one RESTCONF device', [{ id: 'cli', type: 'laptop', label: 'curl', sub: 'your host', x: 150, y: 190 }, { id: 'sw', type: 'switch', label: 'sw1', sub: '192.0.2.10 RESTCONF', x: 600, y: 190 }], [['cli', 'sw', 'HTTPS 443']]),
    make: restconfSession,
    tasks: [
      { t: 'Read all interfaces and get HTTP 200.', hint: 'curl -k -i -u admin:admin https://192.0.2.10/restconf/data/ietf-interfaces:interfaces', check: (s) => s.state.calls.some((c) => c.method === 'GET' && /interfaces$/.test(c.path) && c.status === 200) },
      { t: 'Call the device without credentials and observe HTTP 401.', hint: 'Repeat the GET but leave out -u admin:admin.', check: (s) => s.state.calls.some((c) => c.status === 401) },
      { t: 'Read only GigabitEthernet1 using the interface=NAME path.', hint: 'Append /interface=GigabitEthernet1 to the URL.', check: (s) => s.state.calls.some((c) => c.method === 'GET' && /interface=GigabitEthernet1$/.test(c.path) && c.status === 200) },
      { t: 'PATCH a new description on GigabitEthernet2 and get 204.', hint: 'curl -k -i -u admin:admin -X PATCH -H "Content-Type: application/yang-data+json" -d \'{"ietf-interfaces:interface":{"name":"GigabitEthernet2","description":"to access switch"}}\' .../interface=GigabitEthernet2', check: (s) => s.state.calls.some((c) => c.method === 'PATCH' && c.status === 204) },
      { t: 'Verify the change by reading GigabitEthernet2 again.', hint: 'A GET on interface=GigabitEthernet2 should show your description.', check: (s) => { const i = s.state.calls.findIndex((c) => c.method === 'PATCH' && c.status === 204); return i >= 0 && s.state.calls.slice(i + 1).some((c) => c.method === 'GET' && /GigabitEthernet2$/.test(c.path) && c.status === 200); } },
      { t: 'Create Loopback100 with POST and get 201.', hint: 'POST to .../ietf-interfaces:interfaces with body {"ietf-interfaces:interface":{"name":"Loopback100","type":"iana-if-type:softwareLoopback","enabled":true}}', check: (s) => s.state.calls.some((c) => c.method === 'POST' && c.status === 201) },
      { t: 'Delete Loopback100 and get 204.', hint: 'curl -k -i -u admin:admin -X DELETE .../interface=Loopback100', check: (s) => s.state.calls.some((c) => c.method === 'DELETE' && c.status === 204) },
    ],
    solution: ['curl -k -i -u admin:admin https://192.0.2.10/restconf/data/ietf-interfaces:interfaces', 'curl -k -i https://192.0.2.10/restconf/data/ietf-interfaces:interfaces', 'curl -k -i -u admin:admin https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet1',
      'curl -k -i -u admin:admin -X PATCH -H "Content-Type: application/yang-data+json" -d \'{"ietf-interfaces:interface":{"name":"GigabitEthernet2","description":"to access switch"}}\' https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet2',
      'curl -k -u admin:admin https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet2',
      'curl -k -i -u admin:admin -X POST -H "Content-Type: application/yang-data+json" -d \'{"ietf-interfaces:interface":{"name":"Loopback100","type":"iana-if-type:softwareLoopback","enabled":true}}\' https://192.0.2.10/restconf/data/ietf-interfaces:interfaces',
      'curl -k -i -u admin:admin -X DELETE https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=Loopback100'],
    wrap: 'GET reads, POST creates a child, PUT replaces, PATCH merges, DELETE removes. Success codes seen here: 200, 201 (created) and 204 (done, no body). A 401 means credentials, a 404 a wrong path, a 415 a wrong Content-Type.',
  };

  /* ================= LAB 5: pyATS snapshot and diff ================= */
  function pyatsSession() {
    const s = Sh.create({ files: { 'testbed.yaml': 'testbed:\n  name: lab\ndevices:\n  dist-sw-1:\n    os: iosxe\n    type: switch\n    connections:\n      cli: {protocol: ssh, ip: 192.0.2.10}\n' },
      banner: 'A pyATS workspace for device dist-sw-1. Files: testbed.yaml', help: 'pyats learn interface --testbed-file testbed.yaml --output NAME\npyats diff NAME1 NAME2\nlab-change shutdown|noshutdown Gi1/0/3   (simulates an engineer changing the device)\nFiles: ls cat echo' });
    s.state.dev = { 'GigabitEthernet1/0/1': { enabled: true, oper_status: 'up' }, 'GigabitEthernet1/0/2': { enabled: true, oper_status: 'up' }, 'GigabitEthernet1/0/3': { enabled: true, oper_status: 'up' } }; s.state.snaps = {}; s.state.diffs = [];
    const longName = (n) => { const m = String(n).match(/^(?:Gi|GigabitEthernet)(\d+\/\d+\/\d+)$/i); return m ? 'GigabitEthernet' + m[1] : null; };
    const dump = (o) => Object.keys(o).sort().map((i) => ' ' + i + ':\n   enabled: ' + (o[i].enabled ? 'True' : 'False') + '\n   oper_status: ' + o[i].oper_status).join('\n');
    s.cmds['lab-change'] = (_, a) => {
      const ifn = longName(a[1]); if (!['shutdown', 'noshutdown'].includes(a[0]) || !ifn || !s.state.dev[ifn]) return E('usage: lab-change shutdown|noshutdown Gi1/0/N   (N is 1, 2 or 3)');
      const up = a[0] === 'noshutdown'; s.state.dev[ifn] = { enabled: up, oper_status: up ? 'up' : 'down' }; return '[lab] ' + ifn + ' is now administratively ' + (up ? 'up' : 'down') + '. (This stands in for a real change on the device.)';
    };
    s.cmds.pyats = (_, a) => {
      if (a[0] === 'learn') {
        if (a[1] !== 'interface') return E('This lab supports: pyats learn interface --testbed-file testbed.yaml --output NAME');
        const oi = a.indexOf('--output'), name = oi >= 0 ? a[oi + 1] : null; if (!name) return E('Please add --output NAME so the snapshot is saved.'); if (!a.includes('--testbed-file')) return E('Error: --testbed-file is required');
        s.state.snaps[name] = JSON.parse(JSON.stringify(s.state.dev)); s.fs[name + '/interface_iosxe_dist-sw-1_ops.txt'] = 'info:\n' + dump(s.state.dev) + '\n';
        return 'Learning \'[\'interface\']\' on devices \'[\'dist-sw-1\']\'\n+----------------------------------------------+\n| Learning interface on dist-sw-1             |\n+----------------------------------------------+\nLearn Passed. Snapshot saved to ' + name + '/';
      }
      if (a[0] === 'diff') {
        const A = a[1], B = a[2]; if (!s.state.snaps[A] || !s.state.snaps[B]) return E('Error: snapshot directory not found. Run pyats learn with --output first.');
        const o = ['--- ' + A + '/interface_iosxe_dist-sw-1_ops.txt', '+++ ' + B + '/interface_iosxe_dist-sw-1_ops.txt']; let n = 0;
        Object.keys(s.state.snaps[A]).sort().forEach((i) => { const x = s.state.snaps[A][i], y = s.state.snaps[B][i]; const lines = []; if (x.enabled !== y.enabled) { lines.push('-   enabled: ' + (x.enabled ? 'True' : 'False'), '+   enabled: ' + (y.enabled ? 'True' : 'False')); } if (x.oper_status !== y.oper_status) { lines.push('-   oper_status: ' + x.oper_status, '+   oper_status: ' + y.oper_status); } if (lines.length) { n++; o.push(' ' + i + ':', ...lines); } });
        s.state.diffs.push({ A, B, n }); return n ? o.join('\n') : 'No difference found between ' + A + ' and ' + B + '.';
      }
      return E('pyats: this lab supports learn and diff.');
    };
    return s;
  }
  const pyLab = {
    id: 'pyats-diff', title: 'pyATS: snapshot, change, diff', level: 'Intermediate', minutes: 12, lessons: ['pyats-validation'],
    goal: 'Capture the operational state before and after a change and let a diff show exactly what moved.',
    brief: ['Validation after a change should compare **state**, not just trust that a command ran. You will learn the interface state, simulate a change, learn it again, and diff the two snapshots.',
      'The helper command `lab-change` stands in for an engineer or pipeline changing the device, because this lab has no real switch. Real pyATS reads the device through the testbed file.'],
    topo: topo('Lab: pyATS compares two snapshots', [{ id: 'py', type: 'laptop', label: 'pyATS', sub: 'testbed.yaml', x: 130, y: 190 }, { id: 'sw', type: 'switch', label: 'dist-sw-1', sub: '192.0.2.10', x: 400, y: 190 }, { id: 'df', type: 'box', label: 'Diff', sub: 'before vs after', x: 670, y: 190 }], [['py', 'sw', 'learn'], ['py', 'df', 'diff']]),
    make: pyatsSession,
    tasks: [
      { t: 'Learn the interface state and save it as "before".', hint: 'pyats learn interface --testbed-file testbed.yaml --output before', check: (s) => !!s.state.snaps.before },
      { t: 'Simulate a change: shut down GigabitEthernet1/0/3.', hint: 'lab-change shutdown Gi1/0/3', check: (s) => s.state.dev['GigabitEthernet1/0/3'].enabled === false },
      { t: 'Learn the state again and save it as "after".', hint: 'Same command as before, with --output after.', check: (s) => !!s.state.snaps.after },
      { t: 'Diff before against after and read the result.', hint: 'pyats diff before after', check: (s) => s.state.diffs.some((d) => d.A === 'before' && d.B === 'after' && d.n > 0) },
      { t: 'Write the name of the changed interface into a file called changed.txt.', hint: 'echo "GigabitEthernet1/0/3" > changed.txt', check: (s) => /1\/0\/3/.test(s.fs['changed.txt'] || '') },
    ],
    solution: ['pyats learn interface --testbed-file testbed.yaml --output before', 'lab-change shutdown Gi1/0/3', 'pyats learn interface --testbed-file testbed.yaml --output after', 'pyats diff before after', 'echo "GigabitEthernet1/0/3" > changed.txt'],
    wrap: 'A snapshot diff proves what really changed on the device, including side effects you did not intend. Take a **before** snapshot, change, take an **after** snapshot, and let the diff be the evidence.',
  };

  /* ================= LAB 6: TLS keys, CSR, certificate ================= */
  function tlsSession() {
    const s = Sh.create({ files: {}, banner: 'A workspace for a switch certificate. The openssl here is a simulator: keys and certificates are placeholders, never real secrets.', help: 'openssl genrsa -out key.pem 2048\nopenssl req -new -key key.pem -out sw1.csr -subj "/CN=sw1.lab.local/O=Lab"\nopenssl req -in sw1.csr -noout -text\nopenssl x509 -req -in sw1.csr -signkey key.pem -out sw1.crt -days 365\nopenssl x509 -in sw1.crt -noout -subject -issuer -dates\nopenssl verify -CAfile sw1.crt sw1.crt\nchmod 600 key.pem | ls -l' });
    s.state.o = [];
    const val = (a, f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
    s.cmds.openssl = (_, a) => {
      const sub = a[0];
      if (sub === 'genrsa') {
        const out = val(a, '-out'); const bits = a.find((x) => /^\d+$/.test(x)) || '2048'; if (!out) return E('Please add -out key.pem so the key is saved to a file and not printed.');
        s.fs[out] = '-----BEGIN PRIVATE KEY-----\n(lab placeholder, ' + bits + ' bit)\n-----END PRIVATE KEY-----\n'; s.perms[out] = '-rw-r--r--'; s.state.o.push('key:' + bits); return 'Generating RSA private key, ' + bits + ' bit long modulus\n(this lab file is a placeholder, not a real key)';
      }
      if (sub === 'req' && a.includes('-new')) {
        const key = val(a, '-key'), out = val(a, '-out'), subj = val(a, '-subj'); if (!key || s.fs[key] == null) return E('Could not open file or uri for loading private key from ' + key);
        if (!subj) return E('This lab needs -subj "/CN=name/O=org" so no interactive questions are asked.'); if (!out) return E('Add -out sw1.csr to save the request.');
        const cn = (subj.match(/CN=([^/]+)/) || [])[1]; if (!cn) return E('The subject must contain CN=<hostname>.');
        s.fs[out] = '-----BEGIN CERTIFICATE REQUEST-----\nsubject=' + subj + '\n(lab placeholder)\n-----END CERTIFICATE REQUEST-----\n'; s.state.o.push('csr:' + cn); return '';
      }
      if (sub === 'req') {
        const inn = val(a, '-in'); if (!inn || s.fs[inn] == null) return E('Could not open file ' + inn); const subj = (s.fs[inn].match(/subject=(.*)/) || [])[1] || '';
        if (a.includes('-verify')) return 'verify OK';
        if (a.includes('-text')) { s.state.o.push('csr-text'); return 'Certificate Request:\n    Data:\n        Version: 1 (0x0)\n        Subject: ' + subj.replace(/^\//, '').replace(/\//g, ', ') + '\n        Subject Public Key Info:\n            Public Key Algorithm: rsaEncryption\n                Public-Key: (2048 bit)\n    Signature Algorithm: sha256WithRSAEncryption'; }
        return 'subject=' + subj;
      }
      if (sub === 'x509' && a.includes('-req')) {
        const inn = val(a, '-in'), key = val(a, '-signkey'), out = val(a, '-out'), days = Number(val(a, '-days') || 30); if (!inn || s.fs[inn] == null) return E('Could not open the request file ' + inn); if (!key || s.fs[key] == null) return E('Could not open the signing key ' + key); if (!out) return E('Add -out sw1.crt to save the certificate.');
        const subj = (s.fs[inn].match(/subject=(.*)/) || [])[1] || ''; s.fs[out] = '-----BEGIN CERTIFICATE-----\nsubject=' + subj + '\nissuer=' + subj + '\ndays=' + days + '\n(lab placeholder, self-signed)\n-----END CERTIFICATE-----\n'; s.state.o.push('cert'); return 'Certificate request self-signature ok\nsubject=' + subj.replace(/^\//, '').replace(/\//g, ', ');
      }
      if (sub === 'x509') {
        const inn = val(a, '-in'); if (!inn || s.fs[inn] == null) return E('Could not open certificate ' + inn); const t = s.fs[inn]; const subj = (t.match(/subject=(.*)/) || [])[1] || '', iss = (t.match(/issuer=(.*)/) || [])[1] || '', days = Number((t.match(/days=(\d+)/) || [])[1] || 30); const o = [];
        const pretty = (x) => x.replace(/^\//, '').replace(/\//g, ', ');
        if (a.includes('-subject')) o.push('subject=' + pretty(subj)); if (a.includes('-issuer')) o.push('issuer=' + pretty(iss)); if (a.includes('-dates')) { o.push('notBefore=Dec 11 09:00:00 2026 GMT', 'notAfter=' + (days >= 365 ? 'Dec ' + (11 - 0) + ' 09:00:00 ' + (2026 + Math.floor(days / 365)) : 'Jan 10 09:00:00 2027') + ' GMT'); s.state.o.push('dates'); }
        if (subj === iss) o.push('# note: subject equals issuer, so this certificate is self-signed'); return o.join('\n');
      }
      if (sub === 'verify') { const f = a[a.length - 1]; if (s.fs[f] == null) return E('Error loading file ' + f); s.state.o.push('verify'); return f + ': OK'; }
      return E('openssl: this lab supports genrsa, req, x509 and verify.');
    };
    return s;
  }
  const tlsLab = {
    id: 'tls-csr', title: 'TLS: key, CSR and certificate', level: 'Intermediate', minutes: 12, lessons: ['tls-certificates'],
    goal: 'Create a private key, protect it, build a certificate signing request, make a self-signed certificate and inspect it.',
    brief: ['A switch needs an HTTPS certificate. The flow is: **private key** (stays secret) then **CSR** (public request with the name) then **certificate** (signed by a CA). In a lab you can self-sign, in production a CA signs the CSR.',
      'This is a simulator, so key and certificate files contain placeholder text. The commands and the reasoning match real openssl.'],
    topo: topo('Lab: key, CSR, CA, certificate', [{ id: 'key', type: 'laptop', label: 'Private key', sub: 'never shared', x: 130, y: 190 }, { id: 'csr', type: 'box', label: 'CSR', sub: 'name + public key', x: 400, y: 190 }, { id: 'ca', type: 'server', label: 'CA', sub: 'signs it', x: 670, y: 190 }], [['key', 'csr', 'req'], ['csr', 'ca', 'sign']]),
    make: tlsSession,
    tasks: [
      { t: 'Generate a 2048-bit RSA private key into key.pem.', hint: 'openssl genrsa -out key.pem 2048', check: (s) => s.state.o.includes('key:2048') },
      { t: 'Restrict the key so only the owner can read it (mode 600).', hint: 'chmod 600 key.pem, then ls -l to confirm.', check: (s) => s.perms['key.pem'] === '-rw-------' },
      { t: 'Create a CSR for sw1.lab.local.', hint: 'openssl req -new -key key.pem -out sw1.csr -subj "/CN=sw1.lab.local/O=Lab"', check: (s) => s.state.o.includes('csr:sw1.lab.local') },
      { t: 'Inspect the CSR as text and find the subject.', hint: 'openssl req -in sw1.csr -noout -text', check: (s) => s.state.o.includes('csr-text') },
      { t: 'Sign the CSR with your own key to create sw1.crt valid for 365 days.', hint: 'openssl x509 -req -in sw1.csr -signkey key.pem -out sw1.crt -days 365', check: (s) => s.state.o.includes('cert') },
      { t: 'Show the certificate subject, issuer and validity dates.', hint: 'openssl x509 -in sw1.crt -noout -subject -issuer -dates', check: (s) => s.state.o.includes('dates') },
      { t: 'Verify the certificate against itself (self-signed trust).', hint: 'openssl verify -CAfile sw1.crt sw1.crt', check: (s) => s.state.o.includes('verify') },
    ],
    solution: ['openssl genrsa -out key.pem 2048', 'chmod 600 key.pem', 'openssl req -new -key key.pem -out sw1.csr -subj "/CN=sw1.lab.local/O=Lab"', 'openssl req -in sw1.csr -noout -text', 'openssl x509 -req -in sw1.csr -signkey key.pem -out sw1.crt -days 365', 'openssl x509 -in sw1.crt -noout -subject -issuer -dates', 'openssl verify -CAfile sw1.crt sw1.crt'],
    wrap: 'The private key never leaves the device owner and should be mode 600. The CSR carries the name and public key. Subject equal to issuer means self-signed, which clients will not trust unless they are told to.',
  };

  /* ================= LAB 7: Docker Compose ================= */
  function composeSession() {
    const s = Sh.create({ files: { 'compose.yaml': 'services:\n  web:\n    image: nginx:1.27\n    ports:\n      - "8080:80"\n    networks: [front]\n    depends_on: [db]\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: ${DB_PASSWORD}\n    networks: [front]\nnetworks:\n  front: {}\n' },
      banner: 'A small web and database stack. File: compose.yaml (the project name is "lab").', help: 'docker compose config | up -d | ps [-a] | logs [service] | down\ndocker ps   docker network ls   curl http://localhost:8080\nFiles: ls cat echo (create .env with echo)' });
    s.state.c = { up: false, web: 'none', db: 'none', net: false, recreated: false };
    const pw = () => { const m = (s.fs['.env'] || '').match(/^DB_PASSWORD=(\S+)/m); return m ? m[1] : ''; };
    const table = (all) => { const r = []; if (s.state.c.web !== 'none') r.push(['lab-web-1', 'nginx:1.27', s.state.c.web === 'running' ? 'Up 5 seconds' : 'Exited (0)', '0.0.0.0:8080->80/tcp', 'web']); if (s.state.c.db !== 'none') r.push(['lab-db-1', 'postgres:16', s.state.c.db === 'running' ? 'Up 5 seconds' : 'Exited (1) 4 seconds ago', '5432/tcp', 'db']); return r.filter((x) => all || /^Up/.test(x[2])); };
    s.cmds.docker = (_, a) => {
      if (a[0] === 'ps') { const t = table(a.includes('-a')); return 'CONTAINER NAME    IMAGE         STATUS                     PORTS\n' + t.map((x) => x[0].padEnd(17) + ' ' + x[1].padEnd(13) + ' ' + x[2].padEnd(26) + ' ' + x[3]).join('\n'); }
      if (a[0] === 'network' && a[1] === 'ls') return 'NETWORK ID     NAME        DRIVER\nb1c2d3e4f5a6   bridge      bridge' + (s.state.c.net ? '\n9f8e7d6c5b4a   lab_front   bridge' : '');
      if (a[0] !== 'compose') return E('docker: this lab supports docker compose, docker ps and docker network ls.');
      const sub = a[1];
      if (sub === 'config') { const warn = pw() ? '' : 'WARN[0000] The "DB_PASSWORD" variable is not set. Defaulting to a blank string.\n'; s.state.c.checked = true; return warn + 'name: lab\nservices:\n  db:\n    environment:\n      POSTGRES_PASSWORD: "' + pw() + '"\n    image: postgres:16\n  web:\n    image: nginx:1.27\n    ports:\n      - "8080:80"'; }
      if (sub === 'up') {
        const recreate = s.state.c.db !== 'none' && s.state.c.pw !== pw(); const o = ['[+] Running ' + (s.state.c.net ? '2/2' : '3/3')]; if (!s.state.c.net) o.push(' ✔ Network lab_front   Created'); s.state.c.net = true;
        s.state.c.pw = pw(); s.state.c.db = pw() ? 'running' : 'exited'; s.state.c.web = 'running'; s.state.c.up = true; if (s.state.c.db === 'running') s.state.bothUp = true; s.state.c.upCount = (s.state.c.upCount || 0) + 1; if (recreate) s.state.c.recreated = true;
        o.push(' ✔ Container lab-db-1    ' + (recreate ? 'Recreated' : 'Started'), ' ✔ Container lab-web-1   Started'); return o.join('\n');
      }
      if (sub === 'ps') { const t = table(a.includes('-a')); return 'NAME        IMAGE         SERVICE   STATUS                     PORTS\n' + t.map((x) => x[0].padEnd(11) + ' ' + x[1].padEnd(13) + ' ' + x[4].padEnd(9) + ' ' + x[2].padEnd(26) + ' ' + x[3]).join('\n'); }
      if (sub === 'logs') {
        const svc = a[2]; if (svc === 'db') { if (s.state.c.db === 'none') return E('no such service or no logs yet'); if (s.state.c.db === 'exited') { s.state.c.sawLogs = true; return 'lab-db-1  | Error: Database is uninitialized and superuser password is not specified.\nlab-db-1  |        You must specify POSTGRES_PASSWORD to a non-empty value for the superuser.'; } return 'lab-db-1  | database system is ready to accept connections'; }
        if (svc === 'web') return s.state.c.web === 'none' ? E('no such service or no logs yet') : 'lab-web-1 | nginx: ready for start up';
        return s.state.c.up ? 'lab-web-1 | nginx: ready for start up\nlab-db-1  | ' + (s.state.c.db === 'running' ? 'database system is ready to accept connections' : 'Error: Database is uninitialized and superuser password is not specified.') : E('Nothing is running yet. Try docker compose up -d first.');
      }
      if (sub === 'down') { if (!s.state.c.up) return 'Nothing to stop.'; s.state.c = { up: false, web: 'none', db: 'none', net: false, downed: true, checked: s.state.c.checked, sawLogs: s.state.c.sawLogs, recreated: s.state.c.recreated }; return '[+] Running 3/3\n ✔ Container lab-web-1  Removed\n ✔ Container lab-db-1   Removed\n ✔ Network lab_front    Removed'; }
      return E('docker compose: this lab supports config, up -d, ps, logs and down.');
    };
    s.cmds.curl = (_, a) => { const u = a.find((x) => /^http/.test(x)) || ''; if (!/localhost:8080|127\.0\.0\.1:8080/.test(u)) return E('curl: (7) Failed to connect. This lab only has a web service on localhost:8080.'); if (s.state.c.web !== 'running') return E('curl: (7) Failed to connect to localhost port 8080: Connection refused'); s.state.curled = true; return '<!DOCTYPE html>\n<html><head><title>Welcome to nginx!</title></head>\n<body><h1>Welcome to nginx!</h1></body></html>'; };
    return s;
  }
  const composeLab = {
    id: 'compose-stack', title: 'Docker Compose: bring up a stack', level: 'Intermediate', minutes: 15, lessons: ['docker-compose'],
    goal: 'Start a two-service stack, find why the database exits, fix the missing variable, and bring everything up.',
    brief: ['`compose.yaml` defines a web server and a database on one network. The database password comes from a variable `${DB_PASSWORD}`, which Compose reads from the shell or from a `.env` file next to the compose file.',
      'You will see a warning, a failing container, and logs that explain it. Then fix the cause, not the symptom.'],
    topo: topo('Lab: two services on one network', [{ id: 'web', type: 'server', label: 'web', sub: 'nginx :8080', x: 150, y: 190 }, { id: 'net', type: 'switch', label: 'lab_front', sub: 'network', x: 400, y: 190 }, { id: 'db', type: 'db', label: 'db', sub: 'postgres', x: 650, y: 190 }], [['web', 'net', 'front'], ['net', 'db', 'front']]),
    make: composeSession,
    tasks: [
      { t: 'Read the compose file and spot the variable.', hint: 'cat compose.yaml', check: (s) => ran(s, /^cat compose\.ya?ml/) },
      { t: 'Render the final config and notice the warning about DB_PASSWORD.', hint: 'docker compose config', check: (s) => Sh.ranOut(s, /^docker compose config/, /DB_PASSWORD/) },
      { t: 'Start the stack and look at the status including exited containers.', hint: 'docker compose up -d, then docker compose ps -a', check: (s) => ran(s, /^docker compose up/) && ran(s, /^docker compose ps/) },
      { t: 'Read the db logs to find the reason it exited.', hint: 'docker compose logs db', check: (s) => !!s.state.c.sawLogs },
      { t: 'Fix it: create a .env file that sets DB_PASSWORD.', hint: 'echo "DB_PASSWORD=labpass" > .env', check: (s) => /^DB_PASSWORD=\S+/m.test(s.fs['.env'] || '') },
      { t: 'Bring the stack up again so both services run.', hint: 'docker compose up -d, then docker compose ps', check: (s) => !!s.state.bothUp },
      { t: 'Check the web service answers on port 8080.', hint: 'curl http://localhost:8080', check: (s) => !!s.state.curled },
      { t: 'Tear everything down.', hint: 'docker compose down', check: (s) => !!s.state.c.downed },
    ],
    solution: ['cat compose.yaml', 'docker compose config', 'docker compose up -d', 'docker compose ps -a', 'docker compose logs db', 'echo "DB_PASSWORD=labpass" > .env', 'docker compose up -d', 'docker compose ps', 'curl http://localhost:8080', 'docker compose down'],
    wrap: 'Compose creates a network and gives each service a DNS name, so `web` can reach `db` by name. Missing variables are a common cause of containers that exit. Read the logs, fix the input (`.env`), and `up` again. Keep real secrets out of the compose file and out of Git.',
  };

  Z.labs = [gitLab, ansibleLab, tfLab, rcLab, pyLab, tlsLab, composeLab];
  Z.labById = Object.fromEntries(Z.labs.map((l) => [l.id, l]));
  Z.labDevice = (lab) => lab.make();
})();
