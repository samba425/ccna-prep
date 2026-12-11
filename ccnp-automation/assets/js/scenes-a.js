/* Animated scenes, part A: modules 1 to 3 (tools, Python, Ansible, Terraform, APIs).
   Same format as inline lesson scenes, see docs/CONTENT_SPEC.md. Lessons reference them by id via `anim`. */
(function () {
  const Z = (window.Z2H = window.Z2H || {}); const S = (Z.scenes = Z.scenes || {});
  const n = (id, type, x, y, label, sub, info, w) => { const o = { id, type, x, y, label, info }; if (sub) o.sub = sub; if (w) o.w = w; return o; };
  const p = (path, label, color, more) => Object.assign({ path, label, color: color || 'blue' }, more || {});

  S['tool-landscape'] = {
    title: 'Five ways to automate: one engineer, one network',
    nodes: [
      n('eng', 'user', 90, 200, 'Engineer', '', 'The person who owns the change. The job decides which tool to use.'),
      n('cli', 'box', 390, 50, 'CLI script', '', 'Netmiko or pyATS. Sends the commands a person would type and reads text back.', 130),
      n('api', 'box', 390, 120, 'RESTCONF API', '', 'Model-driven APIs. Structured XML or JSON that follows a YANG model.', 150),
      n('ans', 'box', 390, 190, 'Ansible', '', 'Agentless YAML playbooks. Idempotent configuration management.', 110),
      n('tf', 'box', 390, 260, 'Terraform', '', 'Declarative HCL with state. Plan first, then apply. Provisioning and orchestration.', 110),
      n('ctl', 'controller', 390, 330, 'Controller', 'Catalyst, ACI', 'Takes intent through a northbound API and handles devices southbound.'),
      n('dev', 'switch', 690, 200, 'Devices', '', 'The routers and switches being managed.'),
    ],
    links: [['eng', 'cli'], ['eng', 'api'], ['eng', 'ans'], ['eng', 'tf'], ['eng', 'ctl'], ['cli', 'dev'], ['api', 'dev'], ['ans', 'dev'], ['tf', 'dev'], ['ctl', 'dev']],
    steps: [
      { title: 'One job, five approaches', text: 'The exam wants you to match a job to the approach that fits. Each approach below has a clear strength and a clear limit.', focus: ['eng', 'dev'] },
      { title: 'CLI scripting', text: 'Best for quick tasks, interactive prompts such as reload, and full debug access. The weakness: output is human text, so an upgrade can change the wording and break your parser.', focus: ['cli'], pkts: [p(['eng', 'cli', 'dev'], 'show commands', 'amber')], say: { cli: 'Text in, text out' } },
      { title: 'Model-driven APIs', text: 'NETCONF and RESTCONF exchange structured data with proper error codes. NETCONF is transactional, so a change applies fully or not at all. The device must support YANG.', focus: ['api'], pkts: [p(['eng', 'api', 'dev'], 'JSON / XML', 'cyan')], say: { api: 'Structured data' } },
      { title: 'Ansible', text: 'Ansible makes existing devices match a YAML description. It is agentless and idempotent. Modules are black boxes, so an unsupported case needs a workaround.', focus: ['ans'], pkts: [p(['eng', 'ans', 'dev'], 'playbook', 'green')], say: { ans: 'Configure what exists' } },
      { title: 'Terraform', text: 'Terraform creates and tracks resources. It compares your files, its state file and the real world, and shows a plan before it applies anything.', focus: ['tf'], pkts: [p(['eng', 'tf', 'dev'], 'plan, apply', 'violet')], say: { tf: 'Provision, keep state' }, tables: { tf: { title: 'State', head: ['Resource', 'Tracked'], rows: [['vlan 123', 'yes'], ['vlan 200', 'yes']] } } },
      { title: 'Controllers', text: 'You state intent once, for example a guest network for all stores. The controller handles connections, retries and audit logs. Cost, missing features and a learning curve are the trade-offs.', focus: ['ctl'], pkts: [p(['eng', 'ctl', 'dev'], 'intent', 'pink')], say: { ctl: 'Intent in, config out' } },
    ],
  };

  S['netmiko-session'] = {
    title: 'A Netmiko script: secrets, SSH, commands, logs',
    nodes: [
      n('env', 'box', 110, 80, 'Env vars', 'NET_PASS', 'Environment variables hold the password so it is never typed into the code or committed to Git.', 120),
      n('py', 'laptop', 110, 250, 'Python script', 'netmiko', 'Your automation script. It builds the device dictionary and calls ConnectHandler.'),
      n('rtr', 'router', 430, 160, 'Router', '10.1.1.1', 'The device. It accepts SSH and runs commands as if a person typed them.'),
      n('log', 'db', 430, 320, 'Log file', '', 'Where the script records what it did and what failed.'),
      n('out', 'box', 680, 160, 'Output text', '', 'Plain text returned by a show command. Parse it before you make decisions.', 120),
    ],
    links: [['env', 'py'], ['py', 'rtr', 'SSH'], ['py', 'log'], ['rtr', 'out']],
    steps: [
      { title: 'Secrets come from the environment', text: 'The script reads the password with os.getenv. Nothing secret is written in the code.', focus: ['env', 'py'], pkts: [p(['env', 'py'], 'NET_PASS', 'amber')], say: { py: 'No password in code' } },
      { title: 'Open the SSH session', text: 'ConnectHandler(**dev) uses device_type to pick the right driver, then logs in and handles the vendor prompts.', focus: ['py', 'rtr'], pkts: [p(['py', 'rtr'], 'SSH login', 'blue')], hdr: { title: 'The dev dictionary', fields: [['device_type', 'cisco_ios'], ['host', '10.1.1.1'], ['username', 'admin'], ['password', 'from env var']] } },
      { title: 'send_command for show', text: 'send_command runs one show command and returns the text. The text is human readable, so parse it before you test it.', focus: ['py', 'rtr', 'out'], pkts: [p(['py', 'rtr'], 'show ip int brief', 'blue'), p(['rtr', 'out'], 'text output', 'green', { delay: 1 })] },
      { title: 'send_config_set for changes', text: 'send_config_set enters and leaves configuration mode for you. You send only the lines you want, such as interface vlan 100.', focus: ['py', 'rtr'], pkts: [p(['py', 'rtr'], 'interface vlan 100', 'amber')], say: { rtr: 'Config mode handled' } },
      { title: 'Log the result', text: 'Write what happened to a log. In a CI job, finish with a non-zero exit code if any device failed.', focus: ['py', 'log'], pkts: [p(['py', 'log'], 'result: OK', 'green')] },
    ],
  };

  S['parse-pipeline'] = {
    title: 'From raw CLI text to a decision',
    nodes: [
      n('raw', 'box', 100, 200, 'Raw CLI text', '', 'What the device printed. Easy for people, hard for code.', 130),
      n('kw', 'box', 340, 70, 'Keyword', 'in, count', 'Presence checks and counting, such as line protocol is up or the number of flaps.', 110),
      n('rx', 'box', 340, 200, 'Regex', 're module', 'Pulls one value out of the text, such as the software version.', 100),
      n('gn', 'box', 340, 330, 'Genie/TextFSM', 'parser', 'Maintained parsers that turn many commands into dictionaries.', 140),
      n('dct', 'db', 590, 200, 'dict', '', 'Structured data in Python. Keys and values you can test.'),
      n('dec', 'box', 700, 330, 'PASS / FAIL', '', 'The script compares values with what you expect and decides.', 110),
    ],
    links: [['raw', 'kw'], ['raw', 'rx'], ['raw', 'gn'], ['kw', 'dct'], ['rx', 'dct'], ['gn', 'dct'], ['dct', 'dec']],
    steps: [
      { title: 'Start with raw text', text: 'A show command returns one long string. Your code cannot compare facts until it extracts them.', focus: ['raw'] },
      { title: 'Keyword search', text: 'Use `in` or `.count()` when you only need to know whether something is there, or how often.', focus: ['kw'], pkts: [p(['raw', 'kw'], 'line protocol is up?', 'amber')] },
      { title: 'Regex', text: 'Use re when you need one value, for example the version. The pattern is tied to the exact wording, so an upgrade can break it.', focus: ['rx'], pkts: [p(['raw', 'rx'], 'Version 17.9.4', 'cyan')] },
      { title: 'Parsers (Genie or TextFSM)', text: 'Maintained parsers return a full dictionary for supported commands. If no parser exists, parse fails with Could not find parser.', focus: ['gn'], pkts: [p(['raw', 'gn'], 'show ip int brief', 'green')] },
      { title: 'A dictionary you can test', text: 'All three roads end in Python data. Use .get() so a missing key gives a default, not a crash.', focus: ['dct'], pkts: [p(['gn', 'dct'], 'dict', 'green')], tables: { dct: { title: 'Gi1', head: ['key', 'value'], rows: [['status', 'up'], ['protocol', 'up']] } } },
      { title: 'Make the decision', text: 'Compare the values with the expected ones and print PASS or FAIL. In CI, fail the job when a check fails.', focus: ['dec'], pkts: [p(['dct', 'dec'], 'status == up', 'green')], say: { dec: 'PASS' } },
    ],
  };

  S['ansible-run'] = {
    title: 'One ansible-playbook run, from inventory to idempotent result',
    nodes: [
      n('inv', 'box', 120, 90, 'Inventory', 'hosts and groups', 'Lists the devices and the groups they belong to. The play picks its targets from here.', 110),
      n('pb', 'box', 120, 300, 'Playbook', 'YAML', 'Plays and tasks in order. You describe the end state, not the steps.', 110),
      n('ctl', 'controller', 370, 200, 'Control node', 'ansible', 'Where you run ansible-playbook. Nothing is installed on the devices (agentless).'),
      n('sw1', 'switch', 650, 110, 'sw1', 'VLAN 100 missing', 'First switch. It does not have VLAN 100 yet.'),
      n('sw2', 'switch', 650, 290, 'sw2', 'VLAN 100 present', 'Second switch. It already matches the playbook.'),
    ],
    links: [['inv', 'ctl'], ['pb', 'ctl'], ['ctl', 'sw1'], ['ctl', 'sw2']],
    steps: [
      { title: 'Load the inventory and the play', text: 'The play says hosts: switches. Ansible reads the inventory to find every device in that group.', focus: ['inv', 'pb', 'ctl'], pkts: [p(['inv', 'ctl'], 'hosts: switches', 'cyan'), p(['pb', 'ctl'], 'play and tasks', 'violet')] },
      { title: 'Connect without an agent', text: 'Ansible connects from the control node using the connection set in the play, such as network_cli over SSH. No software runs on the switch.', focus: ['ctl', 'sw1', 'sw2'], pkts: [p(['ctl', 'sw1'], 'network_cli SSH', 'blue'), p(['ctl', 'sw2'], 'network_cli SSH', 'blue')] },
      { title: 'Check the current state first', text: 'The module (ios_vlans, state merged) reads the current VLANs before it changes anything.', focus: ['sw1', 'sw2'], pkts: [p(['sw1', 'ctl'], 'VLAN 100: absent', 'amber'), p(['sw2', 'ctl'], 'VLAN 100: present', 'green')] },
      { title: 'Change only what differs', text: 'sw1 gets VLAN 100 and reports changed. sw2 already matches, so it reports ok and nothing is sent.', focus: ['sw1', 'sw2'], pkts: [p(['ctl', 'sw1'], 'create VLAN 100', 'amber')], mark: [['ctl', 'sw1', 'hot'], ['ctl', 'sw2', 'ok']], say: { sw1: 'changed', sw2: 'ok' } },
      { title: 'Run it again: idempotent', text: 'Both switches now match. The second run reports changed=0. Run it five times and the network changes once.', focus: ['ctl', 'sw1', 'sw2'], mark: [['ctl', 'sw1', 'ok'], ['ctl', 'sw2', 'ok']], say: { sw1: 'ok', sw2: 'ok' } },
    ],
  };

  S['ansible-precedence'] = {
    title: 'Which variable wins? More specific beats more general',
    nodes: [
      n('def', 'db', 120, 290, 'Role defaults', 'lowest', 'defaults/main.yml in a role. The easiest place to override. Use it for sensible settings people may change.'),
      n('grp', 'db', 290, 170, 'group_vars', 'whole group', 'Values for every host in a group, such as all routers.'),
      n('hst', 'db', 460, 290, 'host_vars', 'one host', 'Values for one host. These beat group_vars.'),
      n('play', 'box', 470, 90, 'Play vars', 'vars: in play', 'Variables written in the play itself.', 110),
      n('ext', 'cloud', 650, 190, 'Extra vars', 'ansible -e', 'Passed with -e on the command line. They always win.'),
    ],
    links: [['def', 'grp'], ['grp', 'hst'], ['hst', 'play'], ['play', 'ext'], ['hst', 'ext']],
    steps: [
      { title: 'The rule of thumb', text: 'Ansible has many variable levels, but the exam rule is simple: more specific beats more general, and extra vars always win.', focus: ['def', 'ext'] },
      { title: 'Role defaults are the weakest', text: 'Put overridable settings in defaults/. Anyone, anywhere, can override them. That is exactly their job.', focus: ['def'], pkts: [p(['def', 'grp'], 'backup_dir=/tmp', 'blue')], say: { def: 'lowest of the role levels' } },
      { title: 'group_vars, then host_vars', text: 'A value for the group applies to every member. A host_vars file for one device beats the group value for that device.', focus: ['grp', 'hst'], pkts: [p(['grp', 'hst'], 'host overrides group', 'violet')] },
      { title: 'Play vars sit higher', text: 'Variables defined in the play are more specific than inventory files, so they override them.', focus: ['hst', 'play'], pkts: [p(['hst', 'play'], 'play overrides inventory', 'amber')] },
      { title: 'Extra vars always win', text: 'ansible-playbook -e "vlan_id=200" beats everything else. Use it for one-off overrides. Use vars/ in a role for values you want to enforce.', focus: ['play', 'ext'], pkts: [p(['play', 'ext'], '-e wins', 'green')], mark: [['play', 'ext', 'ok']], say: { ext: 'highest precedence' } },
    ],
  };

  S['terraform-flow'] = {
    title: 'Terraform: write, plan, apply, and what it compares',
    nodes: [
      n('cfg', 'box', 110, 90, 'Config .tf', 'desired state', 'HCL files that describe what you want to exist.', 110),
      n('st', 'db', 110, 290, 'State file', 'terraform.tfstate', 'Maps each declared resource to a real object that Terraform created.'),
      n('tf', 'laptop', 370, 190, 'Terraform CLI', 'plan, apply', 'The engine. It compares the three sources and builds a plan.'),
      n('prov', 'box', 580, 90, 'Provider', 'iosxe, aci', 'A plug-in that turns resources into API calls (RESTCONF for the IOS XE provider).', 100),
      n('dev', 'router', 650, 290, 'Device', 'real world', 'The real infrastructure. It may have changed outside Terraform.'),
    ],
    links: [['cfg', 'tf'], ['st', 'tf'], ['tf', 'prov'], ['prov', 'dev'], ['tf', 'dev']],
    steps: [
      { title: 'Write', text: 'You declare resources in .tf files. You say what should exist, not the commands to create it.', focus: ['cfg'], pkts: [p(['cfg', 'tf'], 'resource iosxe_vlan', 'violet')] },
      { title: 'Init downloads providers', text: 'terraform init downloads the provider plug-ins and records versions in the lock file.', focus: ['tf', 'prov'], pkts: [p(['tf', 'prov'], 'init: get plug-in', 'cyan')] },
      { title: 'Plan reads three things', text: 'terraform plan compares your config, the state file and the real infrastructure. It is a dry run and changes nothing.', focus: ['cfg', 'st', 'dev', 'tf'], pkts: [p(['st', 'tf'], 'what we built', 'amber'), p(['dev', 'tf'], 'what is there now', 'green')] },
      { title: 'Apply makes the changes', text: 'terraform apply runs the plan through the provider, which calls the device API. State is updated afterwards.', focus: ['tf', 'prov', 'dev'], pkts: [p(['tf', 'prov'], 'create VLAN 123', 'blue'), p(['prov', 'dev'], 'RESTCONF PUT', 'blue')] },
      { title: 'Plan again: no changes', text: 'Right after a good apply, a new plan says No changes. Config, state and reality all agree.', focus: ['cfg', 'st', 'dev'], mark: [['tf', 'dev', 'ok']], say: { tf: 'No changes' } },
    ],
  };

  S['terraform-drift'] = {
    title: 'Drift: someone changed the device by hand',
    nodes: [
      n('cfg', 'box', 120, 100, 'Config .tf', 'VLAN 123', 'Says VLAN 123 should exist.', 110),
      n('st', 'db', 120, 290, 'State file', 'VLAN 123 known', 'Terraform still believes VLAN 123 exists.'),
      n('tf', 'laptop', 380, 190, 'terraform plan', '', 'Compares config, state and reality, then reports differences.'),
      n('eng', 'user', 650, 90, 'Engineer', 'at the CLI', 'A person who deleted the VLAN directly on the device.'),
      n('dev', 'switch', 650, 290, 'Switch', 'VLAN 123 gone', 'The real device. The VLAN has been removed by hand.'),
    ],
    links: [['cfg', 'tf'], ['st', 'tf'], ['tf', 'dev'], ['eng', 'dev']],
    steps: [
      { title: 'A manual change happens', text: 'Someone removes the VLAN on the switch. Terraform does not know. The state file and config still list it.', focus: ['eng', 'dev'], pkts: [p(['eng', 'dev'], 'no vlan 123', 'red')], say: { dev: 'VLAN 123 gone' } },
      { title: 'That gap is drift', text: 'Drift means the real infrastructure no longer matches the config or the state.', focus: ['st', 'dev'], mark: [['tf', 'dev', 'blocked']] },
      { title: 'Plan refreshes and compares', text: 'The next plan reads the real device, sees VLAN 123 is missing and proposes to create it again.', focus: ['tf', 'dev'], pkts: [p(['dev', 'tf'], 'VLAN 123 missing', 'amber')], say: { tf: '+ create vlan 123' } },
      { title: 'Choice one: enforce', text: 'Run apply. Terraform recreates the VLAN so reality matches your config again.', focus: ['tf', 'dev'], pkts: [p(['tf', 'dev'], 'recreate VLAN 123', 'green')], mark: [['tf', 'dev', 'ok']] },
      { title: 'Choice two: accept the change', text: 'If the manual change is right, run apply -refresh-only to update state to reality, then edit the config to match. Never leave the repo and the device disagreeing.', focus: ['st', 'tf'], pkts: [p(['tf', 'st'], 'refresh-only', 'cyan')] },
    ],
  };

  S['yang-to-wire'] = {
    title: 'From a YANG model to data on the wire',
    nodes: [
      n('yang', 'box', 110, 100, 'YANG model', 'the schema', 'Describes what data exists, its types and its structure. It is not a transport.', 110),
      n('dev', 'router', 110, 290, 'Device', 'implements model', 'The device supports certain YANG modules and exposes data that follows them.'),
      n('rc', 'box', 390, 100, 'RESTCONF', 'HTTP + JSON/XML', 'Carries model data over HTTPS using GET, POST, PUT, PATCH and DELETE.', 120),
      n('nc', 'box', 390, 290, 'NETCONF', 'SSH + XML RPC', 'Carries model data over SSH using XML RPCs. Supports transactions.', 120),
      n('app', 'laptop', 650, 190, 'Your script', 'client', 'The automation client that builds requests from the model.'),
    ],
    links: [['yang', 'dev'], ['dev', 'rc'], ['dev', 'nc'], ['rc', 'app'], ['nc', 'app']],
    steps: [
      { title: 'The model defines the shape', text: 'A YANG module defines containers, lists and leaves. The tree of the model is called the schema tree.', focus: ['yang'], pkts: [p(['yang', 'dev'], 'module + revision', 'violet')] },
      { title: 'The device implements it', text: 'A device advertises the modules it supports. If a module is not supported, requests that use it fail with 404.', focus: ['dev'], say: { dev: 'supports ietf-interfaces' } },
      { title: 'Two transports carry the data', text: 'YANG is only the model. NETCONF and RESTCONF (and gRPC) carry instances of that data as XML or JSON.', focus: ['rc', 'nc'] },
      { title: 'Client builds a request', text: 'Your script walks the schema tree to build a URI or an XML RPC, and the payload mirrors the YANG structure exactly.', focus: ['app', 'rc'], pkts: [p(['app', 'rc'], 'GET /restconf/data', 'blue'), p(['rc', 'dev'], 'read interfaces', 'blue')] },
      { title: 'Structured data comes back', text: 'The reply is structured XML or JSON with real error codes. That is the big win over parsing CLI text.', focus: ['dev', 'rc', 'app'], pkts: [p(['dev', 'rc'], 'JSON data', 'green'), p(['rc', 'app'], '200 OK + body', 'green')] },
    ],
  };

  S['restconf-call'] = {
    title: 'Anatomy of a RESTCONF request and its response codes',
    nodes: [
      n('cli', 'laptop', 100, 190, 'Client', 'curl or Python', 'Builds the URI, the verb, the headers and the body.'),
      n('uri', 'box', 330, 80, 'URI', '/restconf/data/...', 'The path walks the YANG tree: module:container/list=key/child.', 120),
      n('hdr', 'box', 330, 300, 'Headers', 'Accept, Content-Type', 'Accept asks for JSON with application/yang-data+json. Content-Type must match the body.', 130),
      n('rtr', 'router', 600, 190, 'Router', 'RESTCONF server', 'The device. It checks credentials, path, method and body against the model.'),
      n('code', 'box', 700, 320, 'Status code', '', 'The result: 2xx success, 401, 403, 404, 405, 409 or 500 with a meaning each.', 110),
    ],
    links: [['cli', 'uri'], ['cli', 'hdr'], ['uri', 'rtr'], ['hdr', 'rtr'], ['rtr', 'code']],
    steps: [
      { title: 'Choose the root and the path', text: '/restconf/data is config and state. /restconf/operations is for RPCs. /restconf/streams is for notifications. Then add module:container/list=key.', focus: ['cli', 'uri'], pkts: [p(['cli', 'uri'], 'ietf-interfaces:...', 'violet')] },
      { title: 'Choose the verb', text: 'GET reads. POST creates. PUT replaces completely. PATCH merges. DELETE removes.', focus: ['cli', 'rtr'], pkts: [p(['cli', 'uri', 'rtr'], 'PATCH (merge)', 'blue')] },
      { title: 'Set the headers', text: 'Default encoding is XML. Send Accept: application/yang-data+json for JSON, and a matching Content-Type for the body.', focus: ['hdr'], pkts: [p(['cli', 'hdr'], 'yang-data+json', 'cyan'), p(['hdr', 'rtr'], 'headers sent', 'cyan')] },
      { title: 'The router validates', text: 'Fields outside the schema or missing required fields are rejected. Best workflow: GET a working object, edit it, send it back.', focus: ['rtr'], say: { rtr: 'checks against YANG' } },
      { title: 'Read the status code', text: '401 bad login. 403 not allowed. 404 wrong path or unsupported module. 405 method not allowed. 409 conflict. 500 device failure.', focus: ['rtr', 'code'], pkts: [p(['rtr', 'code'], '404 Not Found', 'red')], mark: [['rtr', 'code', 'blocked']] },
    ],
  };

  S['oauth-bearer'] = {
    title: 'Bearer token flow: log in once, call many times, refresh when it expires',
    nodes: [
      n('cli', 'laptop', 100, 190, 'Script', 'client', 'Your automation script. It stores the token only in memory.'),
      n('auth', 'server', 380, 90, 'Auth server', 'token endpoint', 'Checks credentials and issues short-lived tokens, sometimes with scopes.'),
      n('api', 'server', 380, 300, 'API server', 'resource server', 'Serves data when it receives a valid token in the Authorization header.'),
      n('sec', 'db', 650, 90, 'Secret store', 'env or vault', 'Where the client ID and secret live. Never in the code or in Git.'),
      n('rsp', 'box', 650, 300, 'Response', '200 or 401', '200 with data, or 401 if the token expired or is wrong.', 110),
    ],
    links: [['cli', 'auth'], ['cli', 'api'], ['sec', 'cli'], ['sec', 'auth'], ['api', 'rsp']],
    steps: [
      { title: 'Load secrets safely', text: 'The script reads its credentials from a secret store or environment variables. Hardcoded secrets leak through Git and logs.', focus: ['sec', 'cli'], pkts: [p(['sec', 'cli'], 'client id and secret', 'amber')] },
      { title: 'Ask for a token', text: 'The script POSTs credentials to the auth endpoint. This is the only time the password is sent.', focus: ['cli', 'auth'], pkts: [p(['cli', 'auth'], 'POST /token', 'blue')] },
      { title: 'Receive a short-lived token', text: 'The reply has an access token, an expiry time and possibly scopes. Short life limits the damage if it leaks.', focus: ['auth', 'cli'], pkts: [p(['auth', 'cli'], 'access_token, expires_in', 'green')] },
      { title: 'Call the API with Bearer', text: 'Every call carries Authorization: Bearer plus the token. Basic auth, by contrast, sends user:password in base64 on every request.', focus: ['cli', 'api'], pkts: [p(['cli', 'api'], 'Authorization: Bearer', 'violet')] },
      { title: 'Refresh when it expires', text: 'A 401 means the token is expired or invalid. Get a new token (or use a refresh token) and retry once. OAuth 2.0 adds roles, scopes and revocation.', focus: ['api', 'rsp'], pkts: [p(['api', 'rsp'], '401 Unauthorized', 'red')], mark: [['api', 'rsp', 'blocked']] },
    ],
  };

  S['api-retry'] = {
    title: 'Pagination and retries in one API client',
    nodes: [
      n('cli', 'laptop', 110, 190, 'Client', 'requests', 'Your script. It uses a timeout on every call.'),
      n('api', 'server', 400, 100, 'API', 'paged results', 'Returns one page at a time with a next link or cursor.'),
      n('wait', 'box', 400, 300, 'Backoff wait', '1, 2, 4, 8 s', 'Exponential delay with jitter, capped, so many clients do not retry together.', 120),
      n('all', 'db', 680, 100, 'All results', 'list', 'The full list after every page has been read.'),
      n('rl', 'box', 680, 300, 'Rate limit', '429 + Retry-After', 'The server says slow down. Sleep for the Retry-After time.', 120),
    ],
    links: [['cli', 'api'], ['cli', 'wait'], ['api', 'all'], ['api', 'rl'], ['rl', 'wait']],
    steps: [
      { title: 'Read page one', text: 'The first request returns a slice of the data and a link to the next page. A client that reads only one page silently misses data.', focus: ['cli', 'api'], pkts: [p(['cli', 'api'], 'GET page 1', 'blue'), p(['api', 'all'], '50 items', 'green')] },
      { title: 'Follow the next link', text: 'Keep going until there is no next link. Cursor pagination is best when data changes fast. Page numbers and offsets can skip or repeat items.', focus: ['api', 'all'], pkts: [p(['api', 'all'], 'next page', 'green')] },
      { title: 'A transient error', text: '500, 502, 503, 504 and timeouts are transient. Retry them 2 to 5 times, only for safe (idempotent) calls. Never retry 400 or 401.', focus: ['api', 'wait'], pkts: [p(['api', 'rl'], '503', 'red')], mark: [['api', 'rl', 'blocked']] },
      { title: 'Back off with jitter', text: 'Wait 1, 2, 4, 8 seconds with a cap and some random jitter. This avoids the thundering herd problem.', focus: ['wait', 'cli'], pkts: [p(['wait', 'cli'], 'retry after 4s', 'amber')] },
      { title: 'Respect 429', text: '429 Too Many Requests means you are over the limit. Sleep for the Retry-After value and pace yourself with X-RateLimit-Remaining.', focus: ['rl', 'wait', 'cli'], pkts: [p(['rl', 'wait'], 'Retry-After: 30', 'amber')] },
    ],
  };
})();
