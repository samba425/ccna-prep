/* Module 6, part 1: telemetry, logging, diagnosis and pyATS (blueprint 3.1 to 3.4). Source: Guide 3 sections 1 to 3 and Guide 2 section 7. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['model-driven-telemetry'] = {
  id: 'model-driven-telemetry',
  hook: "Polling asks \"are you OK?\" every few minutes. Telemetry lets the device say \"here is the data you asked for\" the moment it matters.",

  what: [
    "**Model-driven telemetry (MDT)** is **push-based streaming**. A device sends the data you subscribed to, as it changes or at a set interval, in a format defined by a **YANG model**. It is the modern alternative to **SNMP**, which is **pull-based**: a poller asks for values, typically every 60 to 300 seconds, and the device can also send traps.",
    "MDT gives near real-time data with low overhead on the device. Applications **subscribe to exactly the data they need**. SNMP uses predefined MIB objects, has no native subscriptions, and its data can be stale or create polling bottlenecks. MDT uses the protocols **NETCONF, gRPC and gNMI**.",
    "A **subscription** is a contract. It defines **what** data (a stream and an XPath filter on a YANG model), **when** to send it (periodic cadence or on-change) and **how and where** (encoding, receivers and transport). The main roles are the **publisher** (the device), the **receiver** (gets the stream), the **subscriber** (creates the subscription) and the controller. Definitions of the roles are general knowledge in these study pages.",
    "There are two ways to set up the connection. **Dial-in** (dynamic): the subscriber connects to the device. **Dial-out** (configured): the device connects to the receiver."
  ],
  why: [
    "Dial-in and dial-out are among the most tested contrasts in the operations domain. A mix-up leads to a subscription that disappears after a reboot, or that cannot be modified. Knowing which is which also tells you the protocol: dial-in is NETCONF or gNMI, dial-out is gRPC.",
    "Telemetry also feeds dashboards and alerts. Choosing periodic or on-change, and the right encoding, decides how much data your collector must handle."
  ],
  how: [
    "**Periodic (cadence-driven)** sends data at a configured interval and gives rich history. **On-change (event-driven)** sends only when the state changes, which means less data at the receiver. A given subscription is periodic **or** on-change, not both.",
    "Pick an **encoding**: **Compact GPB** is compressed and not self-describing, so you need a `.proto` file per sensor path. **Self-describing GPB (key-value GPB or kvGPB)** lets one `telemetry.proto` decode any path, with larger messages. **JSON** is human-readable. **XML** is used over NETCONF.",
    "On **dial-in**, the subscription is **dynamic**. It is created over a session, is not in the running configuration, and its lifetime is tied to that session. After a reboot or a high-availability control-plane failover, it must be created again. Its subscription ID is generated dynamically (for example 2147483650). It cannot be modified. Data goes only to the subscriber that created it. Transports are NETCONF (XML) and gNMI (yang-push, JSON or PROTO).",
    "On **dial-out**, the subscription is **configured** and part of the running configuration. It persists and automatically reconnects. The ID is fixed and chosen by you (for example 101). You can create, modify or delete it at any time. There can be several receivers, but **only the first valid receiver is used**, and the next one is used if the first is removed. The transport is gRPC with key-value GPB.",
    "On Cisco IOS XE, find the available **streams** by querying `Cisco-IOS-XE-mdt-oper-v2` `mdt-streams`. Streams include `native` (not for general use), `yang-push` and `yang-notif-native`. **yang-push** is the standard stream of YANG datastore data. It supports an **xpath-filter** and is periodic or on-change. **yang-notif-native** carries YANG notifications from native events, and it is **on-change only**, so the dampening interval must be **0**.",
    "In a NETCONF dial-in subscription, the **period is in centiseconds**, so `1000` means 10 seconds. To remove subscriptions: a dynamic one ends when you close the session or use `clear telemetry subscription dynamic <id>`, and a configured one is removed with `no telemetry ietf subscription <id>`. Delete configured subscriptions **only through the configuration interface**, not with the `delete-subscription` or `kill-subscription` RPCs."
  ],
  tables: [
    { title: 'MDT versus SNMP', head: ['Aspect', 'MDT', 'SNMP'], rows: [
      ['Model', 'Push-based streaming', 'Pull-based polling (typically 60 to 300 s) plus traps'],
      ['Data definition', 'YANG models (a contract)', 'Predefined MIB objects'],
      ['Freshness and scale', 'Near real-time, low device overhead', 'Can be stale, polling bottlenecks'],
      ['Subscriptions', 'Apps subscribe to exactly the data needed', 'No native subscriptions'],
      ['Protocols', 'NETCONF, gRPC, gNMI', 'SNMP']
    ] },
    { title: 'Dial-in versus dial-out', head: ['', 'Dial-in (dynamic)', 'Dial-out (configured)'], rows: [
      ['Who connects', 'Subscriber connects to the device', 'Device connects to the receiver'],
      ['Where it lives', 'Created over a session. Not in running-config. Lifetime = session', 'Part of the running config. Persists'],
      ['Reboot or switchover', 'Must be re-initiated', 'Persists and reconnects automatically'],
      ['Subscription ID', 'Dynamic (for example 2147483650)', 'Fixed, configured (for example 101)'],
      ['Modify', 'Cannot be modified. Close the session to end it', 'Create, modify or delete at any time'],
      ['Receivers', 'Only the subscriber that created it', 'One or more, but only the first valid receiver is used'],
      ['Transports', 'NETCONF (XML), gNMI (yang-push)', 'gRPC (key-value GPB)']
    ] }
  ],
  analogy: { title: 'Newspaper delivery versus checking the shop', text: "SNMP is walking to the shop every few minutes to see whether a new edition has arrived. Telemetry is a subscription. Dial-in is like you phoning the publisher each time to ask them to start sending today's paper: if the phone call ends, so does the delivery. Dial-out is a standing order on file at the publisher: they call you, they start again after a holiday by themselves, and you can change the order at any time." },
  steps: [
    { t: 'Choose the data', d: 'Pick the YANG model and an XPath filter for exactly what you need.' },
    { t: 'Choose when', d: 'Periodic for history and graphs, on-change for events and a smaller data volume.' },
    { t: 'Choose the encoding', d: 'kvGPB for flexible decoding, compact GPB for size, JSON for readability, XML over NETCONF.' },
    { t: 'Choose dial-in or dial-out', d: 'Dial-in for ad hoc sessions. Dial-out for permanent feeds that survive reloads.' },
    { t: 'Create the subscription', d: 'Use NETCONF, gNMI or CLI as the mode requires.' },
    { t: 'Verify and consume', d: 'Check with show telemetry ietf subscription all and send the stream to Kafka, Telegraf, InfluxDB, Prometheus or Grafana.' }
  ],
  cli: [
    { cmd: `<establish-subscription xmlns="urn:ietf:params:xml:ns:yang:ietf-event-notifications"
    xmlns:yp="urn:ietf:params:xml:ns:yang:ietf-yang-push">
  <stream>yp:yang-push</stream>
  <yp:xpath-filter>/mdt-oper:mdt-oper-data/mdt-subscriptions</yp:xpath-filter>
  <yp:period>1000</yp:period>
</establish-subscription>`, mode: 'NETCONF · dial-in, periodic', explain: 'A dynamic subscription over NETCONF. The period is 1000 centiseconds, so the device sends every 10 seconds. For on-change, use yp:dampening-period set to 0 instead of period.' },
    { cmd: `telemetry ietf subscription 101
 encoding encode-kvgpb
 filter xpath /memory-ios-xe-oper:memory-statistics/memory-statistic
 stream yang-push
 update-policy periodic 6000
 source-vrf Mgmt-intf
 receiver ip address 10.28.35.45 57555 protocol grpc-tcp`, mode: 'IOS XE CLI · dial-out', explain: 'A configured subscription with a fixed ID. The device sends kvGPB every 60 seconds (6000 centiseconds) to the receiver over gRPC.' },
    { cmd: `show telemetry ietf subscription all`, mode: 'IOS XE CLI · view', explain: 'Lists dynamic and configured subscriptions and their state.' },
    { cmd: `clear telemetry subscription dynamic 2147483650
no telemetry ietf subscription 101`, mode: 'IOS XE CLI · remove', explain: 'clear removes a dynamic subscription. no removes a configured one. Do not use delete-subscription or kill-subscription for configured subscriptions.' },
    { cmd: `[[inputs.cisco_telemetry_mdt]]
  transport = "grpc"
  service_address = ":57555"`, mode: 'Telegraf · receiver', explain: 'Telegraf has a cisco_telemetry_mdt input that receives dial-out streams, which can then go to InfluxDB or Prometheus. Example config is general knowledge, not from your pages.' }
  ],
  useCases: [
    { t: 'Interface error trending', d: 'Periodic dial-out every 30 seconds into a time series database gives a graph with history.' },
    { t: 'Alert on state change', d: 'On-change subscriptions send only when an interface or neighbour changes, so alerts are fast and data is small.' },
    { t: 'Ad hoc troubleshooting', d: 'A dial-in NETCONF subscription from your laptop streams data during a case and disappears when you close the session.' },
    { t: 'Replace SNMP polling', d: 'A subscription for memory statistics removes the need to poll every minute.' }
  ],
  mistakes: [
    { t: 'Thinking dial-in subscriptions survive a reboot', d: 'They live with the session. After a reboot or HA failover you must create them again.' },
    { t: 'Entering the period in seconds', d: 'NETCONF period is in centiseconds. 1000 is 10 seconds.' },
    { t: 'Trying to delete a configured subscription with an RPC', d: 'Use the configuration interface, for example no telemetry ietf subscription.' },
    { t: 'Using a non-zero dampening with yang-notif-native', d: 'It is on-change only, so the dampening interval must be 0.' }
  ],
  troubleshooting: [
    { symptom: 'A dial-in stream stopped after a switchover', check: 'Was the subscription dynamic and tied to the old session?', fix: 'Re-establish the subscription, or use dial-out for a permanent feed.' },
    { symptom: 'No data reaches the receiver', check: 'Is the receiver address, port, protocol and source VRF right, and is it the first valid receiver?', fix: 'Fix the receiver line. Only the first valid receiver is used.' },
    { symptom: 'The stream is ten times slower than planned', check: 'Was the period typed in seconds?', fix: 'Convert to centiseconds, for example 1000 for 10 seconds.' }
  ],
  exam: [
    "MDT is **push with YANG models** over NETCONF, gRPC, gNMI. SNMP is **pull** (60 to 300 s) with MIB objects, plus traps.",
    "**Dial-in**: subscriber connects, **dynamic**, tied to the session, **NETCONF or gNMI**, lost on reboot, **cannot be modified**.",
    "**Dial-out**: device connects, **configured**, persistent, **gRPC (kvGPB)**, **only the first valid receiver is used**.",
    "A subscription is **periodic or on-change, not both**. NETCONF period is in **centiseconds**.",
    "**yang-push** supports xpath-filter. **yang-notif-native** is **on-change only** with **dampening 0**. Discover streams with **Cisco-IOS-XE-mdt-oper-v2 mdt-streams**.",
    "Encodings: **compact GPB** (needs .proto), **kvGPB** (self-describing), **JSON**, **XML** over NETCONF.",
    "Remove a configured subscription with **no telemetry ietf subscription**, not with delete-subscription or kill-subscription."
  ],
  quiz: [
    { q: 'Which subscription type is created over a session and lost when the session ends?', options: ['Dial-out', 'Dial-in (dynamic)', 'Configured gRPC', 'A syslog target'], answer: 1, why: 'Dial-in subscriptions are dynamic. They are not in running-config and last as long as the session.' },
    { q: 'In a NETCONF yang-push subscription, what does <yp:period>1000</yp:period> mean?', options: ['1000 seconds', '1000 milliseconds', '10 seconds', '1000 minutes'], answer: 2, why: 'The period is in centiseconds, so 1000 centiseconds is 10 seconds.' },
    { q: 'Which transport does dial-out telemetry normally use?', options: ['NETCONF over SSH', 'gRPC', 'SNMP', 'Telnet'], answer: 1, why: 'Dial-out subscriptions send key-value GPB over gRPC. Dial-in uses NETCONF or gNMI.' },
    { q: 'A subscription to yang-notif-native is on-change only. What must the dampening interval be?', options: ['0', '100', '6000', 'Any value'], answer: 0, why: 'yang-notif-native is on-change only, so the dampening interval must be 0.' },
    { q: 'You configured dial-out subscription 101 and want to delete it. What is correct?', options: ['Send kill-subscription over NETCONF', 'Use no telemetry ietf subscription 101 in configuration', 'Reboot the device', 'Close the NETCONF session'], answer: 1, why: 'Configured subscriptions are removed through the configuration interface, not with delete-subscription or kill-subscription.' }
  ],
  flash: [
    { q: 'MDT versus SNMP in four words?', a: 'Push and YANG versus pull and MIB.' },
    { q: 'Dial-in in one line?', a: 'Subscriber connects, dynamic, session-bound, NETCONF or gNMI.' },
    { q: 'Dial-out in one line?', a: 'Device connects, configured, persistent, gRPC.' },
    { q: 'NETCONF period unit?', a: 'Centiseconds. 1000 = 10 seconds.' },
    { q: 'Which stream is on-change only?', a: 'yang-notif-native, with dampening 0.' },
    { q: 'How many dial-out receivers are used?', a: 'Only the first valid receiver.' }
  ],
  glossary: [
    { term: 'MDT', def: 'Model-driven telemetry: streaming of YANG-modelled data from a device.' },
    { term: 'Subscription', def: 'A contract that defines what data, when it is sent and where.' },
    { term: 'Dial-in', def: 'A subscriber-initiated, session-bound subscription.' },
    { term: 'Dial-out', def: 'A device-initiated, configured subscription that persists.' },
    { term: 'kvGPB', def: 'Key-value Google Protocol Buffers, a self-describing encoding.' },
    { term: 'gNMI', def: 'A gRPC-based network management interface used for telemetry and config.' }
  ],
  conceptual: false,
};

Z2H.L['logging-strategy'] = {
  id: 'logging-strategy',
  hook: "A script that only prints to the screen has no memory, so when it fails at 3 a.m. nobody can tell what it did.",

  what: [
    "**print()** shows status while you watch a script run. It has no timestamps, no severity, no persistence and sets no exit code. A script that uses only print() can look fine even when a device returned a 401 error, because Python treats a 401 response as ordinary data.",
    "Production automation needs **structured logging**: timestamps, severity levels and a persistent or central destination. Python's **logging** module provides this with five levels: **DEBUG** (detailed diagnostics), **INFO** (normal events), **WARNING** (unexpected, still running, and the default threshold), **ERROR** (a serious problem, part of the program failed) and **CRITICAL** (severe, may stop the program).",
    "Setting `level=INFO` shows INFO and everything more severe, without changing any other code. Syslog severities are numbered 0 to 7, from Emergency to Debug, and lower is more severe. That is general knowledge, not from your pages.",
    "Logs go to **destinations**: stdout and stderr, a file, a syslog server, or an HTTP endpoint such as Splunk, Elasticsearch, Datadog or Loki. **Ansible** has its own logging tools that do not use Python's logging module."
  ],
  why: [
    "Logs are the evidence you use to diagnose a failure after it happened. They also provide a record for audit and for security investigations. With a central destination, logs from scripts join device logs on one server, which makes correlation easy.",
    "The exam asks which handler sends logs where, what the default level is, and how logging is done in Ansible, which is different from Python."
  ],
  how: [
    "Configure Python logging once with `logging.basicConfig(level=..., format=..., handlers=[...])`. The format string adds time, level and message. Use `logging.error()` for failures and include the device name and code, such as `sw7: FAILED - HTTP 401`.",
    "**stdout and stderr** is the simplest destination because the platform captures it: `docker logs`, `kubectl logs`, `journalctl -u`, CI job output, cron redirects and cloud functions. `basicConfig()` writes to stderr by default.",
    "A **FileHandler** writes to a file, and you must handle log rotation yourself. A **SysLogHandler** (`logging.handlers.SysLogHandler(address=('syslog.company.com', 514))`) sends to a syslog server on the standard port 514. An **HTTPHandler** (`logging.handlers.HTTPHandler(host, url, method='POST')`) posts to a log platform. In practice many organisations write files or syslog and use agents such as the Splunk Universal Forwarder or Filebeat to ship them.",
    "In **Ansible**, control verbosity with `-v` (return values), `-vv` (plus connection details) and `-vvv` (everything, including raw commands and requests). Persist output with the `ANSIBLE_LOG_PATH` environment variable or `log_path` in `ansible.cfg`. The output goes to the console and the file and appends. For custom visibility use the `debug` module (`msg:` or `var:`), `register` to capture a task's output, return code and changed flag, and `failed_when` for a custom failure condition.",
    "Remember the boundary: `SysLogHandler` and `basicConfig()` are Python mechanisms. They do **not** apply inside Ansible playbooks."
  ],
  tables: [
    { title: 'Python logging levels', head: ['Level', 'Meaning'], rows: [
      ['DEBUG', 'Detailed diagnostic information'],
      ['INFO', 'Normal events that confirm things work'],
      ['WARNING', 'Unexpected or potential issue, still running. Default threshold'],
      ['ERROR', 'Serious problem. Part of the program failed'],
      ['CRITICAL', 'Severe. May stop the program']
    ] },
    { title: 'Where logs go', head: ['Destination', 'How', 'Note'], rows: [
      ['stdout and stderr', 'Default for basicConfig (stderr)', 'Platform captures it: docker logs, journalctl, CI output'],
      ['File', 'FileHandler', 'You must handle rotation'],
      ['Syslog', 'SysLogHandler, port 514', 'Scripts join device logs on one server'],
      ['HTTP(S) endpoint', 'HTTPHandler (POST)', 'Splunk, Elasticsearch, Datadog, Loki. Agents are common in practice']
    ] },
    { title: 'Ansible logging tools', head: ['Tool', 'Use'], rows: [
      ['-v, -vv, -vvv', 'More detail: return values, connection details, raw commands and requests'],
      ['ANSIBLE_LOG_PATH or log_path', 'Write output to a file as well as the console (appends)'],
      ['debug module', 'Print a message or a variable'],
      ['register', 'Capture a task output, rc and changed'],
      ['failed_when', 'Define a custom failure condition']
    ] }
  ],
  analogy: { title: 'A flight recorder', text: "print() is the pilot saying things aloud: useful while somebody is listening, gone afterwards. The logging module is the flight recorder. Every event has a time and a severity, it keeps going whether or not anyone watches, and you can read it after an incident. Different destinations are like sending copies of the recording to the cockpit display (stdout), a local box (file), the airline's operations centre (syslog) or an analysis platform (HTTP). Ansible has its own recorder with its own switches." },
  steps: [
    { t: 'Replace print() with logging', d: 'Call logging.info, logging.warning and logging.error with clear messages.' },
    { t: 'Set the level', d: 'Start with INFO. Switch to DEBUG when you investigate.' },
    { t: 'Add a good format', d: 'Include timestamp, level and message. Add the device name to each line.' },
    { t: 'Pick destinations', d: 'stdout for containers and CI, a file with rotation for hosts, syslog for central collection.' },
    { t: 'For Ansible use its own tools', d: 'Raise verbosity with -v, set ANSIBLE_LOG_PATH, add debug and register where needed.' },
    { t: 'Ship and retain', d: 'Forward logs to a central platform, and decide how long to keep them.' }
  ],
  cli: [
    { cmd: `import logging
logging.basicConfig(level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[logging.FileHandler('automation.log'), logging.StreamHandler()])
logging.error(f"{name}: FAILED - HTTP {code}")`, mode: 'Python · basic setup', explain: 'Logs INFO and above to a file and to the console, with a timestamp and level on every line.' },
    { cmd: `import logging.handlers
log = logging.getLogger("net")
log.addHandler(logging.handlers.SysLogHandler(address=('syslog.company.com', 514)))`, mode: 'Python · syslog', explain: 'Sends records to a central syslog server on the standard port 514.' },
    { cmd: `h = logging.handlers.HTTPHandler('logs.example.com', '/ingest', method='POST')
log.addHandler(h)`, mode: 'Python · HTTP handler', explain: 'Posts each record to a log platform endpoint. Organisations often use a shipping agent instead of posting directly.' },
    { cmd: `ansible-playbook site.yml -vvv
export ANSIBLE_LOG_PATH=/var/log/ansible.log`, mode: 'Shell · Ansible logging', explain: '-vvv prints everything including raw requests. ANSIBLE_LOG_PATH writes the output to a file as well.' },
    { cmd: `- name: Check version
  cisco.ios.ios_command:
    commands: show version
  register: result
  failed_when: "'Cisco IOS' not in result.stdout[0]"
- debug:
    var: result.stdout_lines`, mode: 'Ansible · register, failed_when, debug', explain: 'Captures output with register, defines a custom failure and prints a variable. These are the Ansible equivalents of logging.' }
  ],
  useCases: [
    { t: 'Nightly backup job', d: 'A file log shows which devices failed and when. Warnings flag slow responses.' },
    { t: 'Central audit trail', d: 'Script events go to syslog, so they appear next to device logs during an investigation.' },
    { t: 'Container-based automation', d: 'Log to stdout and let Docker or Kubernetes collect it.' },
    { t: 'Playbook debugging', d: 'Run with -vvv and ANSIBLE_LOG_PATH to keep a full record of a failed run.' }
  ],
  mistakes: [
    { t: 'Using print() in production', d: 'No levels, no timestamps, no persistence, no exit code.' },
    { t: 'Expecting basicConfig or SysLogHandler to work in Ansible', d: 'They are Python mechanisms. Ansible uses verbosity flags, ANSIBLE_LOG_PATH and debug.' },
    { t: 'Logging to a file without rotation', d: 'The file grows until the disk fills. You must handle rotation.' },
    { t: 'Logging at DEBUG in production by default', d: 'It floods storage and can expose sensitive data. Use INFO and raise it when needed.' }
  ],
  troubleshooting: [
    { symptom: 'A script failed but the log shows nothing', check: 'Is the logger configured, and is the level high enough to show the message?', fix: 'Call basicConfig early and use ERROR for failures. Log exceptions in except blocks.' },
    { symptom: 'The Ansible log file is empty', check: 'Is ANSIBLE_LOG_PATH or log_path set, and is the path writable?', fix: 'Set the variable or config entry and check file permissions.' },
    { symptom: 'Logs from scripts and devices are hard to correlate', check: 'Are they in different places with different time formats?', fix: 'Send both to central syslog or a log platform and use consistent timestamps.' }
  ],
  exam: [
    "**print()** has no timestamps, severity or persistence and does not set exit codes. A 401 is **data** to Python, so the script can look successful.",
    "Levels: **DEBUG, INFO, WARNING (default threshold), ERROR, CRITICAL**. level=INFO shows INFO and above.",
    "Destinations: **stdout and stderr, FileHandler (you handle rotation), SysLogHandler (port 514), HTTPHandler (POST)**. Agents such as Splunk Universal Forwarder or Filebeat ship files.",
    "Ansible: **-v, -vv, -vvv**, **ANSIBLE_LOG_PATH** or **log_path**, **debug**, **register**, **failed_when**.",
    "**SysLogHandler and basicConfig() do not apply inside Ansible playbooks.**",
    "basicConfig() writes to **stderr** by default.",
    "Log what happened, with the device name and code. Do not log secrets."
  ],
  quiz: [
    { q: 'What is the default threshold level of Python logging?', options: ['DEBUG', 'INFO', 'WARNING', 'CRITICAL'], answer: 2, why: 'The default threshold is WARNING. Use basicConfig(level=...) to change it.' },
    { q: 'Which handler sends log records to a central syslog server on port 514?', options: ['FileHandler', 'SysLogHandler', 'StreamHandler', 'HTTPHandler'], answer: 1, why: 'SysLogHandler with an address such as (host, 514) sends records over syslog.' },
    { q: 'Which statement about Ansible logging is correct?', options: ['basicConfig() configures it', 'SysLogHandler is used inside playbooks', 'Verbosity flags and ANSIBLE_LOG_PATH control it', 'Ansible cannot log to files'], answer: 2, why: 'Ansible uses -v, -vv, -vvv, ANSIBLE_LOG_PATH or log_path, debug and register.' },
    { q: 'Why can a script that only uses print() appear to succeed while a device returned 401?', options: ['Python treats a 401 response as data and print() sets no exit code', 'print() raises exceptions', '401 means success', 'The logging module hides it'], answer: 0, why: 'A 401 response is valid data for the HTTP library. Nothing raises an error or sets a non-zero exit code unless you do.' },
    { q: 'What must you handle yourself when you use FileHandler?', options: ['Timestamps', 'Log rotation', 'Syslog priorities', 'HTTP encoding'], answer: 1, why: 'FileHandler appends to a file without rotating it. You must manage rotation or use a rotating handler.' }
  ],
  flash: [
    { q: 'Five Python log levels?', a: 'DEBUG, INFO, WARNING, ERROR, CRITICAL.' },
    { q: 'Default logging threshold?', a: 'WARNING.' },
    { q: 'Syslog port?', a: '514.' },
    { q: 'Persist Ansible logs?', a: 'ANSIBLE_LOG_PATH or log_path in ansible.cfg.' },
    { q: 'Ansible verbosity levels?', a: '-v return values, -vv connection details, -vvv everything including raw commands.' },
    { q: 'Do SysLogHandler and basicConfig work inside playbooks?', a: 'No. They are Python mechanisms.' }
  ],
  glossary: [
    { term: 'Log level', def: 'A severity label that lets you filter log output.' },
    { term: 'Handler', def: 'A logging component that sends records to a destination.' },
    { term: 'Syslog', def: 'A standard protocol and port (514) for sending log messages to a central server.' },
    { term: 'register', def: 'An Ansible keyword that stores a task result in a variable.' },
    { term: 'failed_when', def: 'An Ansible keyword that defines a custom failure condition.' },
    { term: 'Log rotation', def: 'Starting new log files and removing old ones so the disk does not fill.' }
  ],
  conceptual: false,
};

Z2H.L['diagnosing-failures'] = {
  id: 'diagnosing-failures',
  hook: "A VLAN change missed twelve of forty switches and the pipeline still said \"success\", so learn how a script must report failure.",

  what: [
    "When automation fails, you diagnose from **API responses, exceptions, Ansible output and exit codes**. Each one gives a different piece of evidence, and the exam asks you to read each.",
    "HTTP status codes follow a simple pattern: **2xx** is success, **4xx** means a problem with your request or configuration, and **5xx** means a problem on the server side. Common ones: **200** and **204** success (204 has no content), **401** unauthorised (bad credentials or token), **403** authenticated but not allowed, **404** wrong endpoint or resource, **429** rate limit, and **5xx** server or API down.",
    "An **exception** is Python's way to signal an error. An uncaught exception prints a **traceback** (read it from the bottom up) and stops the script. If you **catch** it, you decide what to do: continue with other devices, roll back, or stop.",
    "An **exit code** is the number a program returns when it ends. A CI/CD pipeline decides pass or fail from the exit code, not by reading logs. **0** is success and **non-zero** (usually **1**) is failure."
  ],
  why: [
    "This lesson explains the course's opening scenario: a VLAN change that missed 12 of 40 switches while the pipeline showed success. Errors were not turned into a non-zero exit code and were not logged. A pipeline that always says success is worse than no pipeline.",
    "The exam asks which code means what, what a script must do to fail a job, and how Ansible handles exit codes and overrides."
  ],
  how: [
    "Read API responses by status. **200 or 204**: continue. **401**: refresh the token or alert, and check credentials. **403**: check permissions. **404**: check the URL. **429**: back off and retry. **5xx**: retry with exponential backoff because the server side is down.",
    "Catch specific exceptions around network calls: `requests.exceptions.ConnectTimeout` (device not responding) and `requests.exceptions.ConnectionError` (check the IP and network). Log the device name and IP with the message. **Always set a timeout** so a call cannot hang. Lab examples sometimes use `verify=False`, but in production you must verify certificates.",
    "Read **Ansible output** by status. **ok** means it ran and nothing changed. **changed** means it ran and changed something. **failed** means the task failed, so read the `msg` (for example Authentication failed). **unreachable** means Ansible could not connect at all. The **PLAY RECAP** summarises ok, changed, unreachable and failed per host. If the message is not enough, rerun with `-vvv`.",
    "For **exit codes**: **0** is success and the pipeline continues, and non-zero fails the pipeline. Common values: **1** general failure, **2** misuse of a command, **126** permission denied, **127** command not found. In Python, call `sys.exit(1)` on failure and `sys.exit(0)` at the end. **Python does not automatically return non-zero for an HTTP 401.** You must check and exit yourself.",
    "**Ansible** manages exit codes itself: a failed task gives a non-zero exit. You can override this with `ignore_errors: yes` (continue despite the failure) and `failed_when` (a custom failure condition, for example `\"'Cisco IOS' not in result.stdout[0]\"`)."
  ],
  tables: [
    { title: 'Reading API status codes', head: ['Code', 'Meaning', 'Handling'], rows: [
      ['200 / 204', 'Success / success with no content', 'Continue'],
      ['401', 'Unauthorized: bad credentials or token', 'Refresh the token or alert. Check credentials'],
      ['403', 'Authenticated but not allowed', 'Check permissions'],
      ['404', 'Wrong endpoint or resource', 'Check the URL'],
      ['429', 'Rate limit', 'Back off and retry'],
      ['5xx', 'Server or API is down', 'Retry with exponential backoff']
    ] },
    { title: 'Ansible task results', head: ['Status', 'Meaning'], rows: [
      ['ok', 'Ran, nothing changed'],
      ['changed', 'Ran and changed something'],
      ['failed', 'The task failed. Read the msg'],
      ['unreachable', 'Could not connect at all']
    ] },
    { title: 'Common exit codes', head: ['Code', 'Meaning'], rows: [
      ['0', 'Success'],
      ['1', 'General failure'],
      ['2', 'Misuse of command'],
      ['126', 'Permission denied (cannot execute)'],
      ['127', 'Command not found']
    ] }
  ],
  analogy: { title: 'A delivery driver and a signed receipt', text: "The pipeline is the shop owner who only looks at one thing: the signed receipt at the end. If the driver delivers to 28 of 40 houses and hands back a receipt that says 'done', the owner is happy and twelve customers wait. The exit code is that receipt. Reading the log is like phoning each customer afterwards. A good driver marks the receipt 'incomplete' and writes down which houses were missed. That is exactly what sys.exit(1) and a log line do." },
  steps: [
    { t: 'Set a timeout', d: 'Every network call gets a timeout so nothing can hang the job.' },
    { t: 'Catch specific exceptions', d: 'Handle ConnectTimeout and ConnectionError and log the device.' },
    { t: 'Check the status code', d: 'Treat 401, 403, 404, 429 and 5xx on purpose.' },
    { t: 'Count failures', d: 'Keep a list of failed devices as the loop runs.' },
    { t: 'Exit with the right code', d: 'sys.exit(1) if any device failed. sys.exit(0) only if all succeeded.' },
    { t: 'Rerun with more detail', d: 'In Ansible, use -vvv and read the PLAY RECAP and msg.' }
  ],
  cli: [
    { cmd: `try:
    r = requests.patch(url, json=data, headers=h, timeout=10)
except requests.exceptions.ConnectTimeout:
    logging.error(f"{n} ({ip}): Connection timed out - device not responding")
except requests.exceptions.ConnectionError:
    logging.error(f"{n} ({ip}): Connection failed - check IP and network")`, mode: 'Python · catch exceptions', explain: 'Catches the two usual network problems, logs the device name and IP, and lets the loop continue with other devices.' },
    { cmd: `failed = []
for dev in devices:
    r = push(dev)
    if r.status_code >= 400:
        logging.error(f"{dev.name}: FAILED - HTTP {r.status_code}")
        failed.append(dev.name)
sys.exit(1 if failed else 0)`, mode: 'Python · exit code', explain: 'Counts failures and ends with a non-zero exit code if any device failed. This is what makes the pipeline fail when it should.' },
    { cmd: `PLAY RECAP *****************************************
sw1 : ok=3 changed=1 unreachable=0 failed=0
sw2 : ok=1 changed=0 unreachable=1 failed=0
sw3 : ok=2 changed=0 unreachable=0 failed=1`, mode: 'Ansible · recap', explain: 'sw2 could not be reached at all. sw3 had a task that failed. Read the failed task msg for sw3 and rerun with -vvv if it is not enough.' },
    { cmd: `- name: Check platform
  cisco.ios.ios_command:
    commands: show version
  register: result
  failed_when: "'Cisco IOS' not in result.stdout[0]"
  ignore_errors: yes`, mode: 'Ansible · failed_when and ignore_errors', explain: 'failed_when defines when the task is a failure. ignore_errors lets the play continue even if it fails.' },
    { cmd: `echo $?
# 0 success, 1 failure, 2 misuse, 126 not executable, 127 command not found`, mode: 'Shell · read the exit code', explain: 'The shell variable $? holds the exit code of the last command. CI systems use the same value to decide pass or fail.' }
  ],
  useCases: [
    { t: 'Rolling out a VLAN to 40 switches', d: 'The script logs each failure, continues, and exits 1 at the end so the pipeline reports the incomplete change.' },
    { t: 'Rate-limited cloud API', d: 'A 429 triggers a backoff and retry. A 401 triggers a token refresh or an alert.' },
    { t: 'Playbook partly unreachable', d: 'PLAY RECAP shows unreachable=1. You check connectivity for that host and rerun.' },
    { t: 'Custom check in a playbook', d: 'failed_when marks a task as failed if the output does not contain the expected platform string.' }
  ],
  mistakes: [
    { t: 'Assuming Python exits non-zero on HTTP 401', d: 'A 401 is data. You must test it and call sys.exit(1).' },
    { t: 'Swallowing exceptions silently', d: 'Catch them, log the device and set a failure flag.' },
    { t: 'Not setting timeouts', d: 'A call without a timeout can hang a job forever.' },
    { t: 'Confusing unreachable with failed in Ansible', d: 'unreachable means no connection. failed means a task ran and failed.' }
  ],
  troubleshooting: [
    { symptom: 'The pipeline is green but some devices are not configured', check: 'Does the script exit non-zero when any device fails?', fix: 'Collect failures, log them and call sys.exit(1) at the end.' },
    { symptom: 'A script crashes with a long traceback', check: 'Read the traceback from the bottom up. Which exception and which line?', fix: 'Catch that specific exception where it happens and decide to continue, roll back or stop.' },
    { symptom: 'An Ansible task fails with an unclear message', check: 'Look at the failed msg and the PLAY RECAP.', fix: 'Rerun with -vvv. Fix credentials, connection or module options as shown.' }
  ],
  exam: [
    "**2xx** success, **4xx** your request or configuration, **5xx** server side.",
    "**401** bad credentials or token (refresh, check credentials). **403** not allowed (permissions). **404** wrong URL. **429** back off. **5xx** retry with exponential backoff.",
    "**Pipelines decide pass or fail from the exit code**: 0 success, non-zero failure. 1 general, 2 misuse, 126 permission denied, 127 command not found.",
    "Python: **sys.exit(1)** on failure. **Python does not return non-zero for an HTTP 401.**",
    "Ansible results: **ok, changed, failed, unreachable**. **PLAY RECAP** per host. Use **-vvv** for more detail.",
    "Ansible overrides: **ignore_errors: yes** and **failed_when**.",
    "Always set a **timeout**. A traceback is read **bottom-up**."
  ],
  quiz: [
    { q: 'A script receives HTTP 401 from 12 of 40 devices but the pipeline passes. What is the most likely cause?', options: ['401 means success', 'The script does not turn errors into a non-zero exit code', 'The pipeline ignores exit codes', 'The devices were upgraded'], answer: 1, why: 'Python treats a 401 as data. Without an explicit check and sys.exit(1), the script ends with 0 and the pipeline passes.' },
    { q: 'Which Ansible status means Ansible could not connect to the host at all?', options: ['failed', 'changed', 'unreachable', 'ok'], answer: 2, why: 'unreachable means no connection. failed means the connection worked but a task failed.' },
    { q: 'Which HTTP code tells you to back off and retry because of rate limiting?', options: ['401', '403', '404', '429'], answer: 3, why: '429 Too Many Requests is the rate limit response.' },
    { q: 'Which exit code means command not found?', options: ['0', '1', '126', '127'], answer: 3, why: '127 is command not found. 126 is permission denied or not executable.' },
    { q: 'Which Ansible keyword defines a custom failure condition?', options: ['failed_when', 'ignore_errors', 'register', 'gather_facts'], answer: 0, why: 'failed_when sets when a task counts as failed. ignore_errors lets the play continue after a failure.' }
  ],
  flash: [
    { q: 'What decides pipeline pass or fail?', a: 'The exit code: 0 pass, non-zero fail.' },
    { q: 'What does 403 mean?', a: 'Authenticated but not allowed. Check permissions.' },
    { q: 'What does 401 mean?', a: 'Unauthorized: bad credentials or token.' },
    { q: 'How do you read a traceback?', a: 'From the bottom up.' },
    { q: 'Ansible override keywords?', a: 'ignore_errors and failed_when.' },
    { q: 'What exit code is command not found?', a: '127.' }
  ],
  glossary: [
    { term: 'Exit code', def: 'A number a program returns when it ends. 0 means success.' },
    { term: 'Exception', def: 'A Python error signal that can be caught and handled.' },
    { term: 'Traceback', def: 'The list of calls that led to an uncaught exception.' },
    { term: 'PLAY RECAP', def: 'The Ansible summary of ok, changed, unreachable and failed per host.' },
    { term: 'Timeout', def: 'A limit on how long a call may wait before it fails.' },
    { term: 'Unreachable', def: 'An Ansible status meaning no connection could be made.' }
  ],
  conceptual: false,
};

Z2H.L['pyats-validation'] = {
  id: 'pyats-validation',
  hook: "\"What changed?\" is the hardest question in operations, and pyATS answers it with two snapshots and one command.",

  what: [
    "**pyATS** is a Python test framework for networks, and **Genie** is its library of parsers and models. Together they turn CLI text into **structured dictionaries** using OS-specific **parsers**. If no parser exists for a command, for example `show running-config`, the parse fails with `Could not find parser`.",
    "Two kinds of state matter. **Configuration state** is the intended running-config lines. **Operational state** is live behaviour: interface up or down, routes and neighbours. A good validation checks both.",
    "A **testbed** YAML file stores every device's details in one place: name, type, OS, credentials and connections. pyATS commands and scripts load it.",
    "For formal tests, **AEtest** is pyATS's test framework. A **job file** is the launcher that names the testbed and the test script. The test logic lives in the AEtest script."
  ],
  why: [
    "Validation turns \"it seems fine\" into evidence. Before and after a change you can prove that nothing else changed, and in an outage you can find the one difference between healthy and broken.",
    "The exam asks you to name the commands in the snapshot and diff workflow, the structure of an AEtest script, and what a job file is for."
  ],
  how: [
    "The **what changed** workflow has three steps: snapshot a healthy baseline, snapshot the fault, then diff. The commands: `pyats learn config --testbed-file devices.yaml --output working`, `pyats learn interface routing --testbed-file devices.yaml --output working` for operational state, then later `pyats learn config --testbed-file devices.yaml --output broken`, and finally `pyats diff working/ broken/`. Each feature produces a `diff_*.txt` file. In the course example, the config diff shows the default route next hop changed and the routing diff shows the old route no longer active.",
    "To parse one command from many devices, use `pyats parse \"show ip interface brief\" --testbed-file devices.yaml --output snapshot`, which saves raw console output and parsed files.",
    "In Python, load the testbed with `genie.testbed.load`, connect to a device, call `device.parse(\"show ip interface brief\")` and test the returned dictionary. For example, check that `status` and `protocol` for GigabitEthernet1 are both `up` and print PASS or FAIL. Always disconnect.",
    "An **AEtest** script has a **CommonSetup**, one or more **Testcases** and a **CommonCleanup**. Methods are marked with decorators: `@aetest.subsection` for setup and cleanup steps and `@aetest.test` for tests. In a testcase you call `self.passed(...)` or `self.failed(...)`.",
    "The **job file** is the launcher. It imports `run` from `pyats.easypy` and calls `run(testscript=\"change_checks.py\", testbed=runtime.testbed)`. You run it with `pyats run job change_validation_job.py --testbed-file devices.yaml`. Wire this command into the **Test stage** of your CI pipeline so every change is validated automatically."
  ],
  tables: [
    { title: 'pyATS commands', head: ['Command', 'Purpose'], rows: [
      ['pyats parse "<cmd>" --testbed-file devices.yaml --output snapshot', 'Save raw and parsed output for one command'],
      ['pyats learn config --testbed-file devices.yaml --output working', 'Snapshot configuration state'],
      ['pyats learn interface routing --testbed-file devices.yaml --output working', 'Snapshot operational state'],
      ['pyats diff working/ broken/', 'Compare two snapshot folders, one diff_*.txt per feature'],
      ['pyats run job job.py --testbed-file devices.yaml', 'Run an AEtest job']
    ] },
    { title: 'Parts of an AEtest script', head: ['Part', 'Purpose', 'Decorator'], rows: [
      ['CommonSetup', 'Connect to devices and prepare', '@aetest.subsection'],
      ['Testcase', 'Checks, calling self.passed or self.failed', '@aetest.test'],
      ['CommonCleanup', 'Disconnect and clean up', '@aetest.subsection'],
      ['Job file', 'Launcher: names the testbed and the test script', 'run(testscript=..., testbed=...)']
    ] }
  ],
  analogy: { title: 'Before and after photographs of a room', text: "A property inspector takes photographs of a room when you move in (the working snapshot) and again when you leave (the broken snapshot). A software tool then lays the two photographs over each other and highlights only what is different: a new dent in the wall, a missing lamp. pyATS does exactly this for a network. You do not need to compare thousands of lines by eye, because the diff shows the one default route that changed." },
  steps: [
    { t: 'Write the testbed', d: 'List devices, OS, credentials and connections in devices.yaml.' },
    { t: 'Take the baseline', d: 'Run pyats learn config and pyats learn interface routing with --output working.' },
    { t: 'Make the change or wait for the fault', d: 'Let the change or the incident happen.' },
    { t: 'Take the second snapshot', d: 'Run the same commands with --output broken.' },
    { t: 'Diff the snapshots', d: 'pyats diff working/ broken/ and read each diff_*.txt file.' },
    { t: 'Automate the checks', d: 'Write an AEtest script and a job file, then run it in the CI Test stage.' }
  ],
  cli: [
    { cmd: `pyats learn config --testbed-file devices.yaml --output working
pyats learn interface routing --testbed-file devices.yaml --output working
pyats learn config --testbed-file devices.yaml --output broken
pyats diff working/ broken/`, mode: 'Shell · snapshot and diff', explain: 'Capture a healthy baseline, capture again after the fault, then compare. Each feature yields a diff_*.txt file.' },
    { cmd: `from genie.testbed import load
device = load("devices.yaml").devices["R1"]
device.connect(log_stdout=False)
gi1 = device.parse("show ip interface brief")["interface"].get("GigabitEthernet1", {})
print("PASS" if gi1.get("status") == "up" and gi1.get("protocol") == "up" else "FAIL")
device.disconnect()`, mode: 'Python · parse and test', explain: 'Loads the testbed, parses a command into a dictionary and tests two fields. Disconnect when done.' },
    { cmd: `# change_validation_job.py  (the launcher)
from pyats.easypy import run
def main(runtime):
    run(testscript="change_checks.py", testbed=runtime.testbed)
# run: pyats run job change_validation_job.py --testbed-file devices.yaml`, mode: 'pyATS · job file', explain: 'The job file only says which testbed and which test script to run. The test logic lives in the AEtest script.' },
    { cmd: `from pyats import aetest
class CommonSetup(aetest.CommonSetup):
    @aetest.subsection
    def connect_to_device(self, testbed):
        self.device = testbed.devices['R1']; self.device.connect()
class VerifyRoutingTable(aetest.Testcase):
    @aetest.test
    def check_route(self):
        if '0.0.0.0/0' in self.parent.device.parse('show ip route'):
            self.passed("Default route present")
        else:
            self.failed("Default route missing")
class CommonCleanup(aetest.CommonCleanup):
    @aetest.subsection
    def disconnect(self): self.parent.device.disconnect()`, mode: 'pyATS · AEtest script', explain: 'Common Setup connects, the testcase checks for a default route, and Common Cleanup disconnects.' },
    { cmd: `testbed:
  name: iosxe-lab
  devices:
    R1:
      os: iosxe
      type: router
      connections:
        cli: {protocol: ssh, ip: 192.0.2.10}`, mode: 'YAML · testbed.yaml', explain: 'Minimal testbed file. Keep credentials in environment variables or a vault, not in the file.' }
  ],
  useCases: [
    { t: 'Post-change validation', d: 'After a change window, a job checks interfaces, routes and neighbours and fails the pipeline if anything is off.' },
    { t: 'Outage diagnosis', d: 'Compare a baseline from last week with the current state to find the single changed route.' },
    { t: 'Compliance snapshots', d: 'Learn configuration on a schedule and store snapshots as evidence.' },
    { t: 'Pre-deploy lab test', d: 'The CI Test stage runs pyats run job against a CML lab before production is touched.' }
  ],
  mistakes: [
    { t: 'Expecting a parser for every command', d: 'show running-config has no parser. The parse fails with Could not find parser. Use learn config instead.' },
    { t: 'Mixing config state and operational state', d: 'Config state is intended lines. Operational state is live behaviour such as interface status and routes.' },
    { t: 'Putting test logic in the job file', d: 'The job file is the launcher. Tests belong in the AEtest script.' },
    { t: 'Forgetting to disconnect', d: 'Leave sessions open and you can exhaust device VTY lines.' }
  ],
  troubleshooting: [
    { symptom: 'Could not find parser', check: 'Does Genie support this command for this OS?', fix: 'Use pyats learn config for configuration or choose a command that has a parser.' },
    { symptom: 'pyats diff shows nothing, but you know something changed', check: 'Were both snapshots taken with the same commands and features?', fix: 'Repeat both snapshots with the same learn command and folder structure.' },
    { symptom: 'Connection fails for one device only', check: 'Is the device name, IP and connection name correct in the testbed?', fix: 'Fix the testbed entry. The connection name cli matches the pyATS default SSH expectation.' }
  ],
  exam: [
    "pyATS/Genie turn CLI text into **dictionaries** with OS-specific **parsers**. No parser means **Could not find parser** (for example show running-config).",
    "**Configuration state** = intended running-config lines. **Operational state** = live behaviour (interfaces, routes, neighbours).",
    "Workflow: **pyats learn ... --output working**, later **--output broken**, then **pyats diff working/ broken/**.",
    "**Job file** is the **launcher**: run(testscript=..., testbed=...). Test logic is in the **AEtest** script.",
    "AEtest order: **Common Setup, Testcases, Common Cleanup**. Decorators: **@aetest.subsection** and **@aetest.test**.",
    "Run: **pyats run job job.py --testbed-file devices.yaml**. Wire it into the CI **Test stage**.",
    "A **testbed YAML** keeps all device details in one place."
  ],
  quiz: [
    { q: 'Which command compares two snapshot folders created by pyats learn?', options: ['pyats parse', 'pyats diff working/ broken/', 'pyats run job', 'pyats create testbed'], answer: 1, why: 'pyats diff compares two directories and writes diff_*.txt for each feature.' },
    { q: 'What is the role of a pyATS job file?', options: ['It contains the test logic', 'It is the launcher that names the testbed and the test script', 'It stores device passwords', 'It parses CLI output'], answer: 1, why: 'The job file calls run with the test script and testbed. The logic lives in the AEtest script.' },
    { q: 'Which AEtest decorator marks a test method inside a Testcase?', options: ['@aetest.subsection', '@aetest.test', '@aetest.job', '@aetest.parse'], answer: 1, why: '@aetest.test marks test methods. @aetest.subsection marks setup and cleanup steps.' },
    { q: 'show running-config fails with "Could not find parser". What does this mean?', options: ['The device is down', 'No Genie parser exists for that command on that OS', 'The testbed is wrong', 'The credentials expired'], answer: 1, why: 'Parsers exist for specific commands. Use learn config for configuration snapshots.' },
    { q: 'Which describes operational state?', options: ['The intended running-config lines', 'Live behaviour such as interface status, routes and neighbours', 'A Git branch', 'A Jinja2 template'], answer: 1, why: 'Operational state is what the device is doing now. Configuration state is what it is told to do.' }
  ],
  flash: [
    { q: 'Snapshot commands?', a: 'pyats learn config and pyats learn interface routing, with --testbed-file and --output.' },
    { q: 'Compare snapshots?', a: 'pyats diff dirA/ dirB/' },
    { q: 'What is a testbed?', a: 'A YAML file that holds all device details in one place.' },
    { q: 'AEtest structure?', a: 'Common Setup, Testcases, Common Cleanup.' },
    { q: 'Run a job?', a: 'pyats run job job.py --testbed-file devices.yaml' },
    { q: 'Config state versus operational state?', a: 'Intended running-config lines versus live behaviour.' }
  ],
  glossary: [
    { term: 'pyATS', def: 'A Python framework for testing networks.' },
    { term: 'Genie', def: 'The pyATS library of parsers and models.' },
    { term: 'Testbed', def: 'A YAML file describing the devices to test.' },
    { term: 'AEtest', def: 'The pyATS test framework with setup, testcases and cleanup.' },
    { term: 'Job file', def: 'The launcher script that runs a test script against a testbed.' },
    { term: 'Parser', def: 'Code that turns CLI text into a structured dictionary.' }
  ],
  conceptual: false,
};
