/* Animated scenes, part C: modules 6 and 7 (operations, security, AI in automation).
   Same format as the other scenes, see docs/CONTENT_SPEC.md. Lessons reference them by id via `anim`. */
(function () {
  const Z = (window.Z2H = window.Z2H || {}); const S = (Z.scenes = Z.scenes || {});
  const n = (id, type, x, y, label, sub, info, w) => { const o = { id, type, x, y, label, info }; if (sub) o.sub = sub; if (w) o.w = w; return o; };
  const p = (path, label, color, more) => Object.assign({ path, label, color: color || 'blue' }, more || {});

  S['telemetry-modes'] = {
    title: 'Pull with SNMP, push with model-driven telemetry',
    nodes: [
      n('nms', 'server', 110, 310, 'SNMP poller', 'every 60-300 s', 'Asks the device for values on a timer. Data can be stale between polls and polling can become a bottleneck.'),
      n('dev', 'router', 390, 190, 'Router', 'publisher', 'The publisher. It generates data and streams it when a subscription tells it to.'),
      n('sub', 'laptop', 110, 70, 'Subscriber', 'creates the sub', 'The client that creates the subscription. In dial-in it connects to the device.'),
      n('rcv', 'server', 670, 70, 'Receiver', 'collector', 'Gets the stream. In dial-out the device connects to it, over gRPC.'),
      n('tsdb', 'db', 670, 310, 'Time series DB', 'Kafka, Telegraf', 'Consumers such as Kafka, Telegraf, InfluxDB, Prometheus and Grafana store and show the data.', 110),
    ],
    links: [['nms', 'dev'], ['sub', 'dev'], ['dev', 'rcv'], ['rcv', 'tsdb']],
    steps: [
      { title: 'SNMP is pull', text: 'A poller asks every 60 to 300 seconds. It uses predefined MIB objects and has no native subscriptions.', focus: ['nms', 'dev'], pkts: [p(['nms', 'dev'], 'GET every 60-300 s', 'amber'), p(['dev', 'nms'], 'value', 'amber')] },
      { title: 'MDT is push, defined by YANG', text: 'Apps subscribe to exactly the data they need. The device streams it near real time with low overhead. Protocols are NETCONF, gRPC and gNMI.', focus: ['dev'], say: { dev: 'pushes YANG data' } },
      { title: 'Dial-in: subscriber connects', text: 'The subscriber opens a session to the device over NETCONF or gNMI. The subscription is dynamic, not in running-config, and ends with the session. It must be created again after a reboot.', focus: ['sub', 'dev'], pkts: [p(['sub', 'dev'], 'establish-subscription', 'violet'), p(['dev', 'sub'], 'stream: yang-push', 'green')] },
      { title: 'Dial-out: device connects', text: 'The device starts the connection to the receiver using gRPC. The subscription is configured, persists, and reconnects by itself. Only the first valid receiver is used.', focus: ['dev', 'rcv'], pkts: [p(['dev', 'rcv'], 'gRPC kvGPB', 'green')] },
      { title: 'Periodic or on-change', text: 'A subscription is periodic or on-change, not both. In NETCONF the period is in centiseconds, so 1000 means 10 seconds. yang-notif-native is on-change only, with dampening 0.', focus: ['rcv', 'tsdb'], pkts: [p(['rcv', 'tsdb'], 'store and graph', 'cyan')] },
    ],
  };

  S['logging-sinks'] = {
    title: 'One logger, several destinations',
    nodes: [
      n('app', 'laptop', 100, 190, 'Script', 'logging.info()', 'Your automation script. It logs events with a level instead of print().'),
      n('lg', 'box', 300, 190, 'logging', 'level filter', 'Python logging adds a timestamp and a level, and filters by threshold. level=INFO shows INFO and above.', 100),
      n('out', 'box', 540, 60, 'stdout/stderr', 'simplest', 'The platform captures it: docker logs, journalctl, CI job output. basicConfig writes to stderr by default.', 120),
      n('fil', 'db', 540, 150, 'File', 'FileHandler', 'A log file on disk. You must handle log rotation.'),
      n('sys', 'server', 540, 240, 'Syslog', 'port 514', 'SysLogHandler sends records to a central syslog server on the standard port 514.'),
      n('web', 'cloud', 540, 330, 'HTTP endpoint', 'Splunk, Loki', 'HTTPHandler posts to a log platform. In practice agents such as Filebeat ship files for you.', 110),
    ],
    links: [['app', 'lg'], ['lg', 'out'], ['lg', 'fil'], ['lg', 'sys'], ['lg', 'web']],
    steps: [
      { title: 'Why not print()', text: 'print() has no timestamp, no severity, no persistence and sets no exit code. A script can look fine while a device returned 401.', focus: ['app'], pkts: [p(['app', 'lg'], 'log record', 'blue')] },
      { title: 'Levels filter noise', text: 'DEBUG, INFO, WARNING, ERROR, CRITICAL. The default threshold is WARNING. Change the level without changing code.', focus: ['lg'], say: { lg: 'INFO and above' } },
      { title: 'stdout and files', text: 'stdout is simplest in containers and CI. A FileHandler writes a file, and you must rotate it.', focus: ['lg', 'out', 'fil'], pkts: [p(['lg', 'out'], 'stderr', 'cyan'), p(['lg', 'fil'], 'automation.log', 'cyan')] },
      { title: 'Central destinations', text: 'SysLogHandler sends to syslog on port 514 so script logs join device logs. HTTPHandler or an agent ships to Splunk, Elastic, Datadog or Loki.', focus: ['lg', 'sys', 'web'], pkts: [p(['lg', 'sys'], 'syslog 514', 'green'), p(['lg', 'web'], 'POST', 'green')] },
      { title: 'Ansible is different', text: 'SysLogHandler and basicConfig do not apply inside playbooks. Ansible uses -v, -vv, -vvv, ANSIBLE_LOG_PATH, the debug module and register.', focus: ['app'], say: { app: 'Ansible: -vvv, log_path' } },
    ],
  };

  S['exit-codes'] = {
    title: 'Why the pipeline said success when 12 switches failed',
    nodes: [
      n('run', 'laptop', 110, 190, 'Script', 'python', 'Your automation script. It loops over 40 switches.'),
      n('api', 'server', 340, 70, 'Device API', 'returns 401', 'Twelve devices answer 401 Unauthorized. Python treats a 401 as data, not as an error.'),
      n('log', 'db', 340, 310, 'Log', 'who failed', 'Where failures must be recorded so someone can find them later.'),
      n('code', 'box', 560, 190, 'Exit code', '0 or non-zero', 'The only thing the pipeline reads. 0 means success and non-zero means failure.', 100),
      n('ci', 'server', 700, 70, 'CI pipeline', 'pass or fail', 'Decides pass or fail from the exit code, not by reading logs.'),
    ],
    links: [['run', 'api'], ['run', 'log'], ['run', 'code'], ['code', 'ci']],
    steps: [
      { title: 'The script calls the API', text: 'Twelve of forty devices return 401. The HTTP call itself worked, so Python does not raise an error.', focus: ['run', 'api'], pkts: [p(['run', 'api'], 'PATCH vlan', 'blue'), p(['api', 'run'], '401', 'red')] },
      { title: 'Nothing logged, nothing raised', text: 'The script ends normally. No failure was written to a log and no exit code was set.', focus: ['run', 'log'], mark: [['run', 'log', 'blocked']] },
      { title: 'The pipeline passes', text: 'The script returns exit code 0, so the pipeline shows success. This is the course opening scenario: errors were not turned into a non-zero exit code.', focus: ['code', 'ci'], pkts: [p(['run', 'code'], 'exit 0', 'green'), p(['code', 'ci'], 'job passed', 'green')] },
      { title: 'The fix: check and log', text: 'Check the status code, log device name and code, and count failures. Always set a timeout and catch ConnectTimeout and ConnectionError.', focus: ['run', 'log'], pkts: [p(['run', 'log'], 'sw7: FAILED HTTP 401', 'amber')] },
      { title: 'The fix: exit non-zero', text: 'End with sys.exit(1) if anything failed, and sys.exit(0) only if all succeeded. The pipeline now stops and the team looks at the log.', focus: ['code', 'ci'], pkts: [p(['run', 'code'], 'sys.exit(1)', 'red'), p(['code', 'ci'], 'job failed', 'red')], mark: [['code', 'ci', 'blocked']] },
    ],
  };

  S['pyats-diff'] = {
    title: 'What changed? Snapshot, snapshot, diff',
    nodes: [
      n('tb', 'box', 110, 70, 'testbed.yaml', 'devices', 'One file that holds all device details. pyATS reads it to connect.', 110),
      n('py', 'laptop', 340, 190, 'pyATS / Genie', 'learn and parse', 'Connects, runs commands and turns the text into structured data with parsers.'),
      n('dev', 'router', 110, 310, 'R1', 'network device', 'The device being checked. Configuration state is intent. Operational state is live behaviour.'),
      n('ok', 'db', 570, 70, 'working/', 'healthy baseline', 'Snapshot taken while everything was fine.'),
      n('bad', 'db', 570, 310, 'broken/', 'after the fault', 'Snapshot taken after the fault appeared.'),
      n('dif', 'box', 710, 190, 'pyats diff', 'diff_*.txt', 'Compares the two folders and writes one diff file per feature.', 100),
    ],
    links: [['tb', 'py'], ['py', 'dev'], ['py', 'ok'], ['py', 'bad'], ['ok', 'dif'], ['bad', 'dif']],
    steps: [
      { title: 'The testbed tells pyATS where to connect', text: 'devices.yaml lists the devices, their OS, credentials and connection details.', focus: ['tb', 'py'], pkts: [p(['tb', 'py'], 'load testbed', 'violet')] },
      { title: 'Baseline snapshot', text: 'pyats learn config and pyats learn interface routing, with --output working, capture a healthy network as parsed data.', focus: ['py', 'dev', 'ok'], pkts: [p(['py', 'dev'], 'show commands', 'blue'), p(['py', 'ok'], 'learn: working', 'green')] },
      { title: 'Snapshot after the fault', text: 'Run the same learn commands later with --output broken. Same commands, same format, so the files can be compared.', focus: ['py', 'bad'], pkts: [p(['py', 'bad'], 'learn: broken', 'red')] },
      { title: 'Diff the folders', text: 'pyats diff working/ broken/ writes diff_*.txt for each feature. Only the differences are shown.', focus: ['ok', 'bad', 'dif'], pkts: [p(['ok', 'dif'], 'working', 'green'), p(['bad', 'dif'], 'broken', 'red')] },
      { title: 'Read the diff', text: 'In the course example the config diff shows the default route next hop changed, and the routing diff shows the old route is no longer active.', focus: ['dif'], say: { dif: 'default route next hop' } },
    ],
  };

  S['tls-handshake'] = {
    title: 'TLS: how a client decides to trust a server certificate',
    nodes: [
      n('cli', 'laptop', 110, 190, 'Client', 'browser or script', 'The client wants to talk HTTPS on port 443 without disabling verification.'),
      n('trust', 'db', 110, 60, 'Trust store', 'root CAs', 'The trusted root CA certificates on the client.'),
      n('srv', 'server', 420, 190, 'Server', 'cert + key', 'Holds the signed certificate and keeps the private key secret.'),
      n('ca', 'controller', 420, 60, 'CA', 'signs certs', 'A public or internal CA. It verified the server identity and signed its certificate.'),
      n('rev', 'box', 690, 320, 'CRL or OCSP', 'revoked?', 'CRL is a signed list of revoked serials. OCSP is a real-time good, revoked or unknown answer.', 110),
    ],
    links: [['cli', 'srv'], ['cli', 'trust'], ['ca', 'srv'], ['cli', 'rev']],
    steps: [
      { title: 'Client Hello', text: 'The client starts the handshake on port 443 and lists what it supports.', focus: ['cli', 'srv'], pkts: [p(['cli', 'srv'], 'Client Hello', 'blue')] },
      { title: 'Server Hello and certificate', text: 'The server answers with its certificate and the intermediate certificates so the client can build the whole chain.', focus: ['srv', 'cli'], pkts: [p(['srv', 'cli'], 'cert + intermediates', 'violet')] },
      { title: 'Validate the chain', text: 'The client checks the signature, that the root is in its trust store, the host name, the validity dates and revocation.', focus: ['cli', 'trust'], pkts: [p(['cli', 'trust'], 'is the root trusted?', 'amber')] },
      { title: 'Check revocation', text: 'The client looks at a CRL or asks an OCSP responder whether the certificate was revoked.', focus: ['cli', 'rev'], pkts: [p(['cli', 'rev'], 'status?', 'amber'), p(['rev', 'cli'], 'good', 'green')] },
      { title: 'Key exchange, then encrypted data', text: 'If every check passes, the client and server agree on keys and send symmetric-encrypted data. Failures are name mismatch, expired, unknown CA or self-signed.', focus: ['cli', 'srv'], pkts: [p(['cli', 'srv'], 'encrypted data', 'green')], mark: [['cli', 'srv', 'ok']] },
    ],
  };

  S['secure-validate'] = {
    title: 'Validate input before it can become a device command',
    nodes: [
      n('src', 'box', 100, 190, 'Input', 'CSV, API, user', 'Any outside data: a spreadsheet row, an API field or a user choice. Never trust it, even if it is internal.', 100),
      n('val', 'box', 300, 190, 'Validate', 'type, range, list', 'ipaddress, regex, allow-lists, int ranges, schema checks, and rejecting unknown fields.', 110),
      n('gen', 'box', 520, 80, 'Build config', 'template', 'Only validated values reach the template that builds the command or payload.', 110),
      n('dev', 'router', 700, 80, 'Device', 'safe change', 'The device receives only a checked, approved change.'),
      n('err', 'box', 520, 310, 'Reject and log', 'stop safely', 'Fail safely. Log what failed and stop. Do not continue with guessed or default values.', 120),
    ],
    links: [['src', 'val'], ['val', 'gen'], ['gen', 'dev'], ['val', 'err']],
    steps: [
      { title: 'Untrusted data arrives', text: 'A CSV row says VLAN 5000 and interface "Gi0/1; reload". Both are wrong, and the second is a command injection attempt.', focus: ['src'], pkts: [p(['src', 'val'], 'VLAN 5000, Gi0/1;reload', 'amber')] },
      { title: 'Check type and range', text: 'int(vlan) and 1 <= vlan <= 4094. ipaddress.ip_address() for IPs. Regex for host names. These run before any CLI is generated.', focus: ['val'], say: { val: 'VLAN must be 1-4094' } },
      { title: 'Use an allow-list', text: 'Compare the interface with an approved list such as GigabitEthernet0/1 and Loopback0. Anything else is rejected.', focus: ['val', 'err'], pkts: [p(['val', 'err'], 'not in allow-list', 'red')], mark: [['val', 'err', 'blocked']] },
      { title: 'Good data continues', text: 'Valid rows go to the template. In Ansible, assert with that and fail_msg stops the play, and validate: checks a file before it is applied.', focus: ['val', 'gen'], pkts: [p(['val', 'gen'], 'VLAN 150, Gi0/1', 'green')] },
      { title: 'Validate against YANG too', text: 'pyang --lint checks the model. yanglint checks data against it. A failure stops everything before the device is touched.', focus: ['gen', 'dev'], pkts: [p(['gen', 'dev'], 'validated change', 'green')], mark: [['gen', 'dev', 'ok']] },
    ],
  };

  S['secrets-flow'] = {
    title: 'Keeping secrets out of code, Git and logs',
    nodes: [
      n('dev', 'laptop', 100, 100, 'Engineer', 'writes code', 'Writes the automation. Must never type a real password into a file that gets committed.'),
      n('git', 'server', 100, 300, 'Git repo', 'never secrets', 'Bots scan public repos for leaked keys within minutes. A leak means rotate the secret and purge history.'),
      n('vault', 'db', 380, 100, 'Secret store', 'Vault, env', 'HashiCorp Vault, AWS Secrets Manager, OpenBao, Ansible Vault or masked CI variables.'),
      n('ci', 'server', 380, 300, 'CI job', 'limited token', 'Gets a limited token or role, and retrieves the secret at run time.'),
      n('net', 'router', 660, 300, 'Device', 'least privilege', 'The automation account is read-only for show, with a separate account for config.'),
      n('log', 'box', 660, 100, 'Log', 'redacted', 'Logs that an action happened, never the secret itself.', 100),
    ],
    links: [['dev', 'git'], ['dev', 'vault'], ['vault', 'ci'], ['git', 'ci'], ['ci', 'net'], ['ci', 'log']],
    steps: [
      { title: 'The wrong way', text: 'A password in the script goes to Git with the commit. Anyone with repo access, and any bot, can read it from the history.', focus: ['dev', 'git'], pkts: [p(['dev', 'git'], 'password=Cisco123', 'red')], mark: [['dev', 'git', 'blocked']] },
      { title: 'Store it centrally', text: 'Put the secret in a secret store. For local work use environment variables or Ansible Vault with the password file in .gitignore.', focus: ['dev', 'vault'], pkts: [p(['dev', 'vault'], 'store secret', 'green')] },
      { title: 'Give the job a limited token', text: 'CI gets a token or role with minimal rights. It fetches the secret at run time and never writes it to the pipeline YAML.', focus: ['vault', 'ci'], pkts: [p(['vault', 'ci'], 'short-lived secret', 'green')] },
      { title: 'Use least privilege on the device', text: 'A dedicated automation account, read-only for show commands. A separate account for config without reload or password-reset rights. Different credentials per environment.', focus: ['ci', 'net'], pkts: [p(['ci', 'net'], 'auth_readonly', 'blue')] },
      { title: 'Log safely', text: 'Log device and account, not the secret. Use a logging filter or redact() to mask patterns. If a secret is found in logs, restrict access and rotate it.', focus: ['ci', 'log'], pkts: [p(['ci', 'log'], 'user=admin pw=***', 'amber')] },
    ],
  };

  S['llm-basics'] = {
    title: 'What an LLM is, and where to run it',
    nodes: [
      n('you', 'user', 100, 190, 'You', 'prompt', 'You send a prompt. It is split into tokens.'),
      n('llm', 'controller', 380, 190, 'LLM', 'predicts text', 'A very large model with billions of parameters. It predicts the next token from patterns it learned.'),
      n('out', 'box', 660, 190, 'Answer', 'may be wrong', 'Fluent text or code. It may be a confident hallucination.', 100),
      n('cld', 'cloud', 380, 60, 'Cloud API', 'strong, external', 'No infrastructure and the strongest models, but data leaves your environment and each token costs money.'),
      n('loc', 'server', 380, 320, 'Local model', 'private', 'Complete data privacy, works offline and has no per-request cost, but needs hardware and uses smaller models.'),
    ],
    links: [['you', 'llm'], ['llm', 'out'], ['cld', 'llm'], ['loc', 'llm']],
    steps: [
      { title: 'Next-text prediction', text: 'An LLM is a pattern-recognition system. It works with tokens (words, word parts, characters) inside a context window. About 100 tokens is 75 words.', focus: ['you', 'llm'], pkts: [p(['you', 'llm'], 'tokens', 'blue')] },
      { title: 'How it was trained', text: 'Pre-training learns language and code patterns. Fine-tuning adds instructions or domain skill such as networking. Alignment makes it helpful, honest and harmless. Most engineers only use pre-trained models.', focus: ['llm'] },
      { title: 'Strong at language tasks', text: 'Understanding text, generating code, log analysis, documentation, format transformation, API-call generation and config translation such as IOS to Junos.', focus: ['llm', 'out'], pkts: [p(['llm', 'out'], 'draft config', 'green')] },
      { title: 'Weak at exact logic', text: 'Precise math such as subnetting, real-time state, deterministic logic and guaranteed correctness. LLMs hallucinate, so you verify the output.', focus: ['out'], pkts: [p(['llm', 'out'], 'hallucination?', 'red')], mark: [['llm', 'out', 'hot']] },
      { title: 'Cloud or local?', text: 'Decide by task complexity, context size, response time, cost, data sensitivity and integration. Configs, credentials and proprietary logic point to on-premises.', focus: ['cld', 'loc'], pkts: [p(['loc', 'llm'], 'data stays inside', 'green'), p(['cld', 'llm'], 'data leaves site', 'amber')] },
    ],
  };

  S['prompt-chain'] = {
    title: 'PCTC prompts, chain-of-thought and prompt chaining',
    nodes: [
      n('you', 'user', 100, 190, 'You', 'PCTC prompt', 'Persona, Context, Task, Constraint. Not every prompt needs equal weight on all four.'),
      n('llm', 'controller', 330, 190, 'LLM', 'one model', 'The same model can be used once with chain-of-thought or many times in a chain.'),
      n('s1', 'box', 570, 70, 'Extract', 'step 1', 'First prompt: pull the facts out of the logs.', 100),
      n('s2', 'box', 570, 190, 'Analyse', 'step 2', 'Second prompt: use the extracted facts to find the cause.', 100),
      n('s3', 'box', 570, 310, 'Remediate', 'step 3', 'Third prompt: propose a fix based on the analysis.', 100),
    ],
    links: [['you', 'llm'], ['llm', 's1'], ['s1', 's2'], ['s2', 's3']],
    steps: [
      { title: 'Build the prompt with PCTC', text: 'Persona (role and level), Context (environment, config, symptoms), Task (the specific deliverable) and Constraint (format, length, approach).', focus: ['you', 'llm'], pkts: [p(['you', 'llm'], 'P + C + T + C', 'violet')] },
      { title: 'Zero-shot or few-shot', text: 'Zero-shot gives only the query. Few-shot adds input and output examples, which helps with consistent format and organisation conventions.', focus: ['llm'], say: { llm: 'examples fix the format' } },
      { title: 'Chain-of-thought: one prompt', text: 'Add think step by step. The model shows its reasoning in one reply. Good for troubleshooting and root cause. It costs more tokens and time.', focus: ['llm', 's2'], pkts: [p(['llm', 's1'], 'think step by step', 'cyan')] },
      { title: 'Prompt chaining: several prompts', text: 'Each output feeds the next prompt: extract, analyse, remediate. More latency and tokens, but you can look at each step.', focus: ['s1', 's2', 's3'], pkts: [p(['s1', 's2'], 'facts', 'green'), p(['s2', 's3'], 'cause', 'green')] },
      { title: 'Why chaining helps debugging', text: 'If the final answer is wrong, inspect the intermediate output to find which step failed. CoT is one prompt that reasons. Chaining is several linked prompts.', focus: ['s2'], mark: [['s1', 's2', 'ok'], ['s2', 's3', 'hot']], say: { s3: 'wrong? check step 2' } },
    ],
  };

  S['code-loop'] = {
    title: 'The generate, test, analyse, refine loop for AI-written code',
    nodes: [
      n('llm', 'controller', 110, 190, 'LLM', 'junior developer', 'Treat the LLM like a junior developer. It drafts. You review and test.'),
      n('gen', 'box', 310, 70, 'Generate', 'PCTC prompt', 'Write a complete prompt and ask for code. Redact secrets and public IPs first.', 100),
      n('tst', 'box', 530, 70, 'Test', 'lab or mock', 'Run the code in a lab or against a mock data set. Never straight to production.', 90),
      n('lab', 'router', 700, 190, 'Lab device', 'safe target', 'Real device models and firmware catch problems a mock cannot.'),
      n('ana', 'box', 530, 310, 'Analyse', 'why it failed', 'Read the error and find the cause. Give the model the traceback and the input line.', 100),
      n('ref', 'box', 310, 310, 'Refine', 'feedback', 'Send the failure back with the code and ask the model to think step by step.', 100),
    ],
    links: [['llm', 'gen'], ['gen', 'tst'], ['tst', 'lab'], ['lab', 'ana'], ['ana', 'ref'], ['ref', 'llm']],
    steps: [
      { title: 'Generate', text: 'Use a full PCTC prompt. Before pasting configs, replace passwords with ******, public IPs with x.x.x.x, and remove SNMP strings and user hashes.', focus: ['llm', 'gen'], pkts: [p(['llm', 'gen'], 'draft script', 'violet')] },
      { title: 'Test', text: 'Run it in a lab or on a mock data set. Check happy paths and edge cases. AI code needs more testing than hand-written code.', focus: ['tst', 'lab'], pkts: [p(['gen', 'tst'], 'run it', 'blue'), p(['tst', 'lab'], 'apply', 'blue')] },
      { title: 'Analyse', text: 'When it fails, find out why. Typical causes are hallucinated APIs, wrong parameter order, outdated patterns or wrong constants.', focus: ['lab', 'ana'], pkts: [p(['lab', 'ana'], 'traceback', 'red')] },
      { title: 'Refine and repeat', text: 'Send the code, the traceback and the input that crashed back to the model. Generate again and repeat until the tests pass.', focus: ['ana', 'ref', 'llm'], pkts: [p(['ana', 'ref'], 'failure details', 'amber'), p(['ref', 'llm'], 'fix it', 'amber')] },
      { title: 'The subnetting trap', text: 'LLMs guess at binary arithmetic, even with chain-of-thought. Ask for code that computes it, such as the ipaddress module, and not for the answer itself.', focus: ['llm'], say: { llm: 'ask for code, not math' } },
    ],
  };

  S['rag-flow'] = {
    title: 'RAG: retrieve first, then generate',
    nodes: [
      n('src', 'server', 110, 70, 'Docs, configs', 'your sources', 'Runbooks, device configs, tickets. They are chunked and kept under their source access rules.'),
      n('emb', 'box', 320, 70, 'Embedding', 'text to vector', 'An embedding model turns each chunk into a vector that represents its meaning.', 100),
      n('vdb', 'db', 540, 70, 'Vector DB', 'semantic index', 'Stores the vectors. Semantic search finds close vectors, so link is slow matches high latency and interface errors.'),
      n('q', 'user', 110, 310, 'Question', 'user asks', 'The user asks in plain language.'),
      n('llm', 'controller', 400, 310, 'LLM', 'generates', 'Answers using only the retrieved text as its grounding.'),
      n('ans', 'box', 660, 310, 'Answer', 'grounded', 'An answer based on your network data, not on guesses.', 100),
    ],
    links: [['src', 'emb'], ['emb', 'vdb'], ['q', 'vdb'], ['vdb', 'llm'], ['q', 'llm'], ['llm', 'ans']],
    steps: [
      { title: 'Prepare the data', text: 'Chunk the documents, embed each chunk as a vector and store it in a vector database. Re-index when data changes, or it goes stale.', focus: ['src', 'emb', 'vdb'], pkts: [p(['src', 'emb'], 'chunks', 'violet'), p(['emb', 'vdb'], 'vectors', 'violet')] },
      { title: 'Phase 1: retrieval', text: 'The question is searched in the vector database by meaning, and only the most relevant chunks are returned.', focus: ['q', 'vdb'], pkts: [p(['q', 'vdb'], 'link is slow', 'cyan'), p(['vdb', 'llm'], 'top matches', 'green')] },
      { title: 'Phase 2: generation', text: 'The LLM receives the question plus the retrieved text and writes the answer from that context.', focus: ['q', 'llm', 'ans'], pkts: [p(['q', 'llm'], 'question', 'blue'), p(['llm', 'ans'], 'grounded answer', 'green')] },
      { title: 'Where RAG goes wrong', text: 'Retrieval errors poison the context. Extra search steps add latency. The index can be stale. There is a pipeline to operate. Access control must follow the source systems.', focus: ['vdb'], mark: [['vdb', 'llm', 'hot']], say: { vdb: 'wrong snippet, wrong answer' } },
      { title: 'RAG is not an agent', text: 'RAG suits static or semi-static data. If you need live data, such as running a CLI command, the model calls a tool. That is agentic AI.', focus: ['llm'] },
    ],
  };

  S['agent-loop'] = {
    title: 'A safe network agent: evidence first, approval for changes',
    nodes: [
      n('eng', 'user', 100, 190, 'Engineer', 'states intent', 'Gives the goal in plain language, for example check why the uplink is slow.'),
      n('ag', 'controller', 330, 190, 'Agent', 'LLM workflow', 'An LLM wrapped in a multi-step workflow with tools, state and feedback.'),
      n('tl', 'box', 550, 70, 'Tool layer', 'validate, RBAC', 'Layer 1: structured calls, input validation, RBAC and allow-lists, error handling.', 110),
      n('net', 'router', 700, 200, 'Network', 'the truth', 'Truth lives in the network, not in the model.'),
      n('st', 'db', 330, 320, 'Task state', 'working memory', 'Structured record of devices checked, tools called, evidence and timestamps. Like a runbook log.'),
      n('ap', 'box', 550, 310, 'Approval', 'for writes', 'Any write tool needs explicit approval. Start with a read-only allow-list.', 100),
    ],
    links: [['eng', 'ag'], ['ag', 'tl'], ['tl', 'net'], ['ag', 'st'], ['ag', 'ap'], ['ap', 'tl']],
    steps: [
      { title: 'Frame the task', text: 'The agent turns the goal into a plan: what to check, with which tools, and what a good result looks like.', focus: ['eng', 'ag'], pkts: [p(['eng', 'ag'], 'uplink is slow', 'blue')] },
      { title: 'Collect evidence', text: 'Read-only tools gather facts. Inputs that become device commands are validated, and only allow-listed commands run.', focus: ['ag', 'tl', 'net'], pkts: [p(['ag', 'tl'], 'show interface', 'cyan'), p(['tl', 'net'], 'allowed read', 'cyan')] },
      { title: 'Keep task state', text: 'Every call and result goes into task state, so the work can be audited and repeated. Tool output is data, not instructions.', focus: ['ag', 'st'], pkts: [p(['ag', 'st'], 'evidence + time', 'violet')] },
      { title: 'Interpret and report', text: 'Keep evidence separate from interpretation. Use standard outputs such as an incident update, a health snapshot or a change proposal.', focus: ['ag', 'eng'], pkts: [p(['ag', 'eng'], 'evidence and assessment', 'green')] },
      { title: 'Propose, then wait for approval', text: 'A change proposal has actions, impact, rollback and who must approve. The write tool runs only after explicit approval.', focus: ['ag', 'ap', 'tl'], pkts: [p(['ag', 'ap'], 'change proposal', 'amber'), p(['ap', 'tl'], 'approved write', 'green')], mark: [['ap', 'tl', 'ok']] },
    ],
  };

  S['llm-client'] = {
    title: 'One LLM client wrapper for auth, retries and cost',
    nodes: [
      n('app', 'laptop', 100, 190, 'Your app', 'agent or script', 'Calls one wrapper function instead of scattering raw API calls.'),
      n('env', 'box', 330, 60, 'API key', 'env variable', 'The key is a bearer token. Read it from an environment variable or a secret store. Never hardcode or log it.', 100),
      n('wr', 'box', 330, 190, 'LLM client', 'wrapper', 'Handles auth, timeouts, retries, 429 backoff, output limits and usage logging.', 100),
      n('log', 'db', 330, 320, 'Usage log', 'tokens', 'Records token usage per request and metadata, not full prompts.'),
      n('cld', 'cloud', 620, 80, 'Cloud LLM', 'OpenAI style', 'Strong models, per-token cost, rate limits and internet dependency.'),
      n('loc', 'server', 620, 300, 'Ollama', 'localhost:11434', 'Local server. REST on port 11434 with /api/generate and /api/chat. Data stays inside.'),
    ],
    links: [['app', 'wr'], ['env', 'wr'], ['wr', 'log'], ['wr', 'cld'], ['wr', 'loc']],
    steps: [
      { title: 'One wrapper', text: 'Build one client wrapper. It handles auth, timeouts, retries, backoff, output limits and usage logging in one place.', focus: ['app', 'wr'], pkts: [p(['app', 'wr'], 'ask()', 'blue')] },
      { title: 'Secure the key', text: 'The API key comes from an environment variable in development and a CI secret store or vault in production. Never print it or dump the environment.', focus: ['env', 'wr'], pkts: [p(['env', 'wr'], 'bearer key', 'amber')] },
      { title: 'Retry with backoff', text: 'On 429 wait and retry with exponential backoff and jitter. Retry transient errors. After a few attempts raise a clear error.', focus: ['wr', 'cld'], pkts: [p(['wr', 'cld'], 'request', 'blue'), p(['cld', 'wr'], '429 slow down', 'red')] },
      { title: 'Control cost', text: 'Keep the model job narrow, cap the input (for example 20k characters with a [TRUNCATED] marker), bound the output, log tokens and use cheaper models for routine work.', focus: ['wr', 'log'], pkts: [p(['wr', 'log'], 'tokens used', 'violet')] },
      { title: 'Switch backends', text: 'An env var such as AGENT_LLM_BACKEND chooses ollama or openai without rewriting the agent. Local by default, cloud as a fallback for hard tasks.', focus: ['wr', 'loc'], pkts: [p(['wr', 'loc'], 'ollama chat', 'green')] },
    ],
  };

  S['mcp-arch'] = {
    title: 'MCP: one host, one client per server',
    nodes: [
      n('host', 'laptop', 100, 190, 'Host app', 'IDE or assistant', 'The AI application. It runs one client per server, like a browser with one tab per site.'),
      n('c1', 'box', 310, 90, 'Client 1', '1:1 session', 'A host-managed connection to exactly one server. It handles session and requests.', 100),
      n('c2', 'box', 310, 290, 'Client 2', '1:1 session', 'A second client for a second server. Host with 3 servers has 3 clients.', 100),
      n('s1', 'server', 520, 90, 'MCP server A', 'tools', 'Exposes capabilities, runs actions and returns structured results.'),
      n('s2', 'server', 520, 290, 'MCP server B', 'resources', 'A second server. It may run locally as a child process or remotely as a shared service.'),
      n('sys', 'router', 700, 190, 'Network', 'target systems', 'The APIs, CLIs, databases or devices that servers reach for you.'),
    ],
    links: [['host', 'c1'], ['host', 'c2'], ['c1', 's1'], ['c2', 's2'], ['s1', 'sys'], ['s2', 'sys']],
    steps: [
      { title: 'Host, client, server', text: 'The host is the AI app. For each server it starts one client with a one-to-one connection. The server sits between the AI app and the target systems.', focus: ['host', 'c1', 'c2'], pkts: [p(['host', 'c1'], 'client 1', 'violet'), p(['host', 'c2'], 'client 2', 'violet')] },
      { title: 'JSON-RPC data layer', text: 'Messages use JSON-RPC 2.0. A session starts with initialize and capability negotiation and ends with termination.', focus: ['c1', 's1'], pkts: [p(['c1', 's1'], 'initialize', 'blue'), p(['s1', 'c1'], 'capabilities', 'green')] },
      { title: 'Two transports', text: 'STDIO: the host launches the server as a child process and talks over stdin and stdout. Streamable HTTP: JSON-RPC by HTTP POST, local or remote. SSE is only an optional response format inside it, not a third transport.', focus: ['c2', 's2'], pkts: [p(['c2', 's2'], 'HTTP POST', 'cyan')] },
      { title: 'Three primitives', text: 'Tools are callable functions. Resources are read-only data with URIs. Prompts are reusable templates for a workflow.', focus: ['s1', 's2'], say: { s1: 'tools', s2: 'resources and prompts' } },
      { title: 'Prefer narrow tools', text: 'Bounded read-only tools limit data exposure and improve auditing. Avoid generic run any command tools. Changes need approval or deterministic automation.', focus: ['s1', 'sys'], pkts: [p(['s1', 'sys'], 'read-only check', 'green')], mark: [['s1', 'sys', 'ok']] },
    ],
  };

  S['fastmcp-flow'] = {
    title: 'FastMCP: three decorators expose pyATS to an AI assistant',
    nodes: [
      n('ai', 'laptop', 100, 190, 'AI assistant', 'MCP client', 'The host application. It lists the server tools, resources and prompts, and calls them.'),
      n('mcp', 'server', 330, 190, 'FastMCP server', 'mcp_server.py', 'A Python server built with the FastMCP framework. Run it with python mcp_server.py.'),
      n('tool', 'box', 560, 60, '@mcp.tool', 'show_version', 'Tool name is the function name and the description is the docstring. Type hints become the input schema.', 100),
      n('res', 'box', 560, 160, '@mcp.resource', 'lab://inventory', 'Read-only data addressed by a URI. Returns str, bytes or ResourceResult.', 110),
      n('pr', 'box', 560, 260, '@mcp.prompt', 'recipe', 'A reusable prompt template. The returned string is the content.', 100),
      n('dev', 'router', 700, 340, 'pyATS device', 'dist-sw-1', 'Found in testbed.yaml. The tool connects with the cli connection, parses show version and disconnects.'),
    ],
    links: [['ai', 'mcp'], ['mcp', 'tool'], ['mcp', 'res'], ['mcp', 'pr'], ['tool', 'dev']],
    steps: [
      { title: 'Decorators define the surface', text: '@mcp.tool, @mcp.resource("uri") and @mcp.prompt turn plain Python functions into MCP features. mcp.run chooses the transport.', focus: ['mcp', 'tool', 'res', 'pr'] },
      { title: 'The assistant discovers them', text: 'After initialisation the client lists what the server offers, including the tool schema built from type hints.', focus: ['ai', 'mcp'], pkts: [p(['ai', 'mcp'], 'list tools', 'blue'), p(['mcp', 'ai'], 'tool schema', 'green')] },
      { title: 'A resource gives context', text: 'The assistant reads lab://inventory to confirm that the device exists, before it calls any tool.', focus: ['mcp', 'res'], pkts: [p(['ai', 'mcp'], 'read lab://inventory', 'cyan')] },
      { title: 'A tool does the work', text: 'show_version("dist-sw-1") looks up the device in the testbed, connects, parses show version with Genie and returns a dictionary.', focus: ['tool', 'dev'], pkts: [p(['mcp', 'tool'], 'show_version', 'violet'), p(['tool', 'dev'], 'parse show version', 'blue')] },
      { title: 'Keep it safe', text: 'Start with narrow read-only tools. Validate inputs, keep secrets in environment variables or a vault (not in testbed.yaml), use least privilege, audit-log calls and gate any write tool.', focus: ['mcp', 'dev'], mark: [['tool', 'dev', 'ok']] },
    ],
  };
})();
