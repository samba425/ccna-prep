/* Module 1: Choosing tools and Python (blueprint 1.4, 1.5). Source: Guide 1 sections 1, 2 and 8. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['automation-approaches'] = {
  id: 'automation-approaches',
  hook: "Pick the wrong tool and a one-day job takes a month, so learn what each automation approach is good at before you write any code.",

  what: [
    "**Network automation** means letting software do the work that engineers used to do by hand: logging in to devices, typing commands, checking results and fixing problems. There is no single tool for this. There are five common **approaches**, and the exam expects you to know the strengths and limits of each one.",
    "The first two approaches talk to devices directly. **CLI scripting** (for example Python with Netmiko or pyATS) sends the same commands a person would type and reads the text that comes back. **Model-driven APIs** (NETCONF and RESTCONF) skip the command line. They exchange structured data (XML or JSON) that follows a YANG model, and they return proper error codes.",
    "The next two approaches describe the result you want instead of the steps to get there. **Ansible** is a configuration management tool: you write YAML playbooks and it makes existing devices match them. **Terraform** is an orchestration and provisioning tool: you write a declarative description of the end state, and it creates, changes or removes resources to match, while keeping a record called **state**.",
    "The fifth approach is a **controller platform** such as Catalyst Center, ISE, Meraki Dashboard or ACI. You tell the controller your intent (for example, a guest network for a group of stores) and the controller handles the device connections, retries and audit logs. You reach it through its **northbound API**, the one that faces your applications. The links from the controller down to the devices are **southbound**."
  ],
  why: [
    "Real networks are too big and change too fast for hand typing. One wrong command on one of forty switches is hard to find. Automation gives you speed, the same result every time, and a record of what changed.",
    "The tool you choose decides how fragile your automation is. Scripts that read human text break when a software upgrade changes one word in the output. Tools that use models and APIs survive upgrades better. The exam tests this reasoning with short scenarios, so you need a way to choose, not a list to memorise."
  ],
  how: [
    "Start with the job. If you need a **quick task** on a few devices, where you already know the commands and only a little output must be read, CLI scripting is fast and enough. It is also the only choice when a task needs interactive prompts (such as reload or an upgrade) or full debug access.",
    "If you need **structured data** with create, read, update and delete operations and clear error codes, use a model-driven API. **NETCONF** is transactional: a change is applied all together or not at all. The cost is that the device must support YANG and you must learn the model.",
    "If you need **consistency at scale** with readable files and no custom code, use Ansible. It is **agentless** (nothing is installed on the device) and **idempotent** (running it again changes nothing if the device already matches). Its limit is that each module is a black box: if a module does not support your case, you work around it or write your own module.",
    "If you need to **create resources and track them**, use Terraform. It compares your files, its state file and the real world, and shows a **plan** before it changes anything. Its limits are provider maturity, how it imports existing objects, protecting the state file, and handling drift.",
    "Most companies mix tools. A controller handles standard operations, Terraform provisions, Ansible configures, and Python fills the gaps. This is normal, so do not look for a single winner. Remember the pair that the exam loves: **Ansible configures what already exists, Terraform provisions what does not exist yet**. Terraform does have provisioners that can run configuration, but HashiCorp recommends purpose-built configuration tools instead."
  ],
  tables: [
    { title: 'The five approaches side by side', head: ['Approach', 'Best when', 'Limits'], rows: [
      ['CLI scripting (Netmiko, pyATS)', 'Quick tasks, known commands, little output to parse, interactive prompts, full CLI and debug access', 'Output is human text. An upgrade can change the wording and break your parser'],
      ['Model-driven APIs (NETCONF, RESTCONF)', 'Structured XML or JSON, CRUD, error codes. NETCONF is transactional (all or nothing)', 'Needs YANG-capable devices and knowledge of the model'],
      ['Ansible', 'Consistency at scale, readable YAML, no custom code, agentless, idempotent', 'Modules are black boxes. An unsupported case needs a workaround or your own module'],
      ['Terraform', 'Declarative end state with state tracking, plan before apply, agentless through providers', 'Depends on provider maturity, import behaviour, state protection and drift handling'],
      ['Controllers (Catalyst Center, ISE, Meraki, ACI)', 'Express intent once. The controller handles connections, retries and audit logs', 'Cost, missing features, a learning curve']
    ] },
    { title: 'Ansible compared with Terraform', head: ['Question', 'Ansible', 'Terraform'], rows: [
      ['Main job', 'Configuration management (configure what exists)', 'Orchestration and provisioning (create resources)'],
      ['Language', 'YAML playbooks', 'HCL files'],
      ['Remembers what it built?', 'No state file. Modules read the device each run', 'Yes. State maps declared resources to real objects'],
      ['Shows a preview?', 'Dry run with --check --diff', 'terraform plan'],
      ['Needs an agent on the device?', 'No (agentless)', 'No (talks to provider APIs)']
    ] }
  ],
  analogy: { title: 'A restaurant kitchen', text: "CLI scripting is a cook who follows an order by hand, one dish at a time: fast for one table, tiring for a hundred. A model-driven API is a printed order slip with fixed boxes, so nothing is misread. Ansible is a recipe card that makes sure every dish on the counter tastes the same. Terraform is the shopping and set-up plan that decides which stoves and tables the kitchen needs and remembers what is already installed. A controller is the head chef: you say 'make the guest menu for all stores' and the kitchen handles the rest." },
  steps: [
    { t: 'Write down the job', d: 'Is it a one-off task, a repeatable change on many devices, or building new resources? The answer points to a family of tools.' },
    { t: 'Check what the device offers', d: 'Does it support RESTCONF or NETCONF with YANG? If yes, structured APIs are available. If not, you fall back to the CLI.' },
    { t: 'Decide how much state you need', d: 'If you must remember what you built and detect drift, choose Terraform. If you only need devices to match a description, choose Ansible.' },
    { t: 'Look for a controller', d: 'If the network already has Catalyst Center, Meraki or ACI, its northbound API may replace hundreds of lines of device-by-device code.' },
    { t: 'Think about breakage', d: 'Ask what happens after the next software upgrade. Parsed text is fragile. Models and APIs are more stable.' },
    { t: 'Mix tools on purpose', d: 'Use controllers for standard work, Terraform to provision, Ansible to configure, and Python for the rest.' }
  ],
  cli: [
    { cmd: `from netmiko import ConnectHandler
conn = ConnectHandler(device_type='cisco_ios', host='10.1.1.1', username='admin', password=os.getenv('NET_PASS'))
print(conn.send_command('show ip interface brief'))`, mode: 'CLI scripting · Python + Netmiko', explain: 'Sends a show command over SSH and returns plain text. Fast to write, but the text can change between software releases.' },
    { cmd: `curl -k -u cisco:cisco -H "Accept: application/yang-data+json" \\
  https://10.1.1.1/restconf/data/ietf-interfaces:interfaces`, mode: 'Model-driven API · RESTCONF', explain: 'Reads structured JSON that follows the ietf-interfaces YANG model. The same call works on any device that supports the model.' },
    { cmd: `- name: Create VLANs
  cisco.ios.ios_vlans:
    config:
      - {vlan_id: 100, name: Engineering}
    state: merged`, mode: 'Ansible · task', explain: 'Describes the VLAN you want. The module checks the device first and only changes it if needed.' },
    { cmd: `resource "iosxe_vlan" "office" {
  vlan_id = 123
  name    = "BranchOffice"
}`, mode: 'Terraform · HCL', explain: 'Declares one VLAN resource. Terraform records it in state and shows a plan before it creates anything.' },
    { cmd: `curl -X POST https://catalyst.example.com/dna/system/api/v1/auth/token -u admin:***`, mode: 'Controller · northbound API', explain: 'First call to a controller: trade credentials for a token, then use the token for intent-level requests. Example from general knowledge, not from your pages.' }
  ],
  useCases: [
    { t: 'Quick audit on a handful of switches', d: 'A short Netmiko script that runs one show command and counts the lines that say "line protocol is up" is quicker than any framework.' },
    { t: 'Standard VLANs on hundreds of switches', d: 'An Ansible playbook with an inventory gives every switch the same VLAN list and shows "changed" only where a switch was different.' },
    { t: 'New branch site from nothing', d: 'Terraform creates the resources, tracks them in state, and can remove them cleanly later with destroy.' },
    { t: 'Guest Wi-Fi policy for every store', d: 'A controller applies one intent to a group of stores and keeps an audit log, so you do not script each device.' }
  ],
  mistakes: [
    { t: 'Using Terraform provisioners as the main configuration tool', d: 'They exist, but HashiCorp itself recommends a purpose-built configuration management tool. Pair Terraform with Ansible instead.' },
    { t: 'Building everything on screen-scraped CLI text', d: 'It works until an upgrade changes one word. That fragility is exactly why model-driven APIs were created.' },
    { t: 'Looking for one tool to replace all the others', d: 'Real teams mix controllers, Terraform, Ansible and Python. Choose per job.' },
    { t: 'Ignoring the controller you already own', d: 'One northbound API call can replace hundreds of lines of per-device code, so check the controller before you script.' }
  ],
  troubleshooting: [
    { symptom: 'A script that parsed show output worked yesterday and fails after a software upgrade', check: 'Run the show command by hand and compare the text with what your regex or template expects.', fix: 'Update the parser, move to a Genie or TextFSM parser, or switch the task to a model-driven API that returns structured data.' },
    { symptom: 'An Ansible module does not support the option you need', check: 'Read the module options with ansible-doc and check the collection version.', fix: 'Upgrade the collection, use a different module, or write a small custom module. Remember modules are black boxes.' },
    { symptom: 'Terraform wants to recreate a device object that exists', check: 'Is the object in state? Look at terraform state list and the provider documentation.', fix: 'Use an import block to bring the existing object under management instead of creating a duplicate.' }
  ],
  exam: [
    "**Ansible = configuration management** (configure what exists). **Terraform = orchestration and provisioning** (create resources). They are used together.",
    "CLI scripting is best for quick tasks, interactive prompts and full debug access. Its weakness is that output is human text and can change between releases.",
    "**NETCONF is transactional** (all or nothing). Model-driven APIs need YANG-capable devices.",
    "Ansible is **agentless and idempotent**. Terraform is **agentless through providers** and **stateful**.",
    "Ansible limit: modules are black boxes. Terraform limits: provider maturity, import behaviour, state protection, drift handling.",
    "Controllers (Catalyst Center, ISE, Meraki Dashboard, ACI) take **intent** and use **northbound** APIs toward your apps. Southbound goes toward devices.",
    "Controller drawbacks: cost, capability gaps and a learning curve."
  ],
  quiz: [
    { q: 'A team must create a new set of VLAN resources, track them over time and be able to remove them cleanly later. Which tool fits best?', options: ['Netmiko script', 'Terraform', 'A single show command', 'SNMP polling'], answer: 1, why: 'Terraform provisions resources and keeps state, so it can track what it built and destroy it later. Netmiko only sends commands and keeps no record.' },
    { q: 'Which statement about NETCONF is correct?', options: ['It parses human text from show commands', 'It is transactional: a change is applied completely or not at all', 'It requires an agent on every device', 'It only works with Ansible'], answer: 1, why: 'NETCONF is a model-driven protocol with transactions, so partial changes are avoided. It uses structured XML, not parsed text, and needs no Ansible.' },
    { q: 'Which approach is most likely to break after a software upgrade changes one word in command output?', options: ['RESTCONF with a YANG model', 'A controller northbound API', 'A regex that parses show command text', 'Terraform with a provider'], answer: 2, why: 'Parsing human text depends on the exact wording. Model-driven APIs return structured data that follows a model, so they are more stable.' },
    { q: 'An engineer says Ansible and Terraform do the same job, so only one is needed. What is the best response?', options: ['Correct, they are identical', 'Ansible configures existing devices and Terraform provisions resources, and organisations often use both', 'Terraform is only for servers', 'Ansible needs state files and Terraform does not'], answer: 1, why: 'They solve different problems. Ansible is configuration management, Terraform is orchestration with state. Many teams combine them.' },
    { q: 'In a controller design, which API faces your own applications?', options: ['Southbound API', 'Northbound API', 'Console port', 'Out-of-band SNMP'], answer: 1, why: 'The northbound API is where your scripts and apps call the controller. The southbound side is how the controller talks to devices.' }
  ],
  flash: [
    { q: 'Ansible versus Terraform in one line?', a: 'Ansible configures existing devices (configuration management). Terraform provisions resources (orchestration) and keeps state.' },
    { q: 'Why is CLI parsing fragile?', a: 'Output is human text, and a software upgrade can change the wording.' },
    { q: 'What makes NETCONF special?', a: 'It is transactional: all changes apply, or none do.' },
    { q: 'Name the five automation approaches.', a: 'CLI scripting, model-driven APIs, Ansible, Terraform, controller platforms.' },
    { q: 'What does agentless mean?', a: 'Nothing is installed on the managed device. The tool connects over SSH or an API.' },
    { q: 'Controller API direction toward your apps?', a: 'Northbound (toward applications). Southbound is toward the devices.' }
  ],
  glossary: [
    { term: 'Idempotent', def: 'An operation that gives the same result no matter how many times you run it.' },
    { term: 'Agentless', def: 'A tool that manages devices without installing software on them.' },
    { term: 'Northbound API', def: 'The API a controller offers to your applications and scripts.' },
    { term: 'Southbound', def: 'The connection from a controller down to the network devices.' },
    { term: 'Provisioning', def: 'Creating the resources that do not exist yet.' },
    { term: 'Declarative', def: 'Describing the end result you want instead of the steps to reach it.' }
  ],
  conceptual: false,
};

Z2H.L['python-cli-automation'] = {
  id: 'python-cli-automation',
  hook: "Python is the glue of network automation: a few lines can log in to fifty devices and run the same command on each.",

  what: [
    "**Python** is the most common language for network automation because the syntax is easy to read and a huge library collection is available on PyPI, the Python package index. You install a library with `pip install`, for example `pip install netmiko` or `pip install \"pyats[full]\"`.",
    "**Netmiko** is a library that connects to a device over SSH, understands the prompts of many vendors, and gives you simple functions to send commands. It handles vendor-specific prompts, command timing and the session for you. You pick the right driver with the `device_type` value, such as `cisco_ios`.",
    "**pyATS** (with its Genie library) is a testing and automation framework from Cisco. Instead of typing each device address in your script, you describe all devices in one **testbed** YAML file. Genie parsers then turn CLI text into Python dictionaries, so your code can check values instead of searching text."
  ],
  why: [
    "Many production devices are only reachable by CLI, and many tasks need only a few known commands. A short Python script can run them on every device and collect the results, which is faster and safer than hand typing.",
    "The exam also checks that you handle credentials properly. Passwords in the script are a classic mistake. You must know the safe pattern: read secrets from environment variables or an encrypted store."
  ],
  how: [
    "A Netmiko script follows four steps. First it builds a dictionary with the device details. Then `ConnectHandler(**dev)` opens the SSH session. Next it calls `send_command()` for show commands, or `send_config_set()` for configuration. Finally it closes the session.",
    "`send_command()` runs one show command and returns the text. `send_config_set()` takes a list of commands and enters and leaves configuration mode for you, so you do not type `configure terminal` or `end`. `send_config_from_file()` does the same with commands read from a file.",
    "With pyATS you load the testbed with `load('testbed.yaml')`, pick a device from `tb.devices`, then call `connect()`. `execute()` returns raw text, and `parse()` returns a structured dictionary when a Genie parser exists for that command.",
    "Keep secrets out of your code. Read them from **environment variables** (`os.getenv`) or from an encrypted store. Never hardcode a password in a script that you commit to Git. A testbed file that holds credentials should also stay out of the repository, or use a secret reference."
  ],
  tables: [
    { title: 'Netmiko compared with pyATS', head: ['Point', 'Netmiko', 'pyATS / Genie'], rows: [
      ['Device list', 'A Python dictionary per device', 'A testbed YAML file for all devices'],
      ['Run a command', 'send_command()', 'device.execute()'],
      ['Structured output', 'TextFSM templates (optional)', 'device.parse() with Genie parsers'],
      ['Configure', 'send_config_set(), send_config_from_file()', 'device.configure()'],
      ['Best for', 'Quick scripts and one-off tasks', 'Testing, validation, large testbeds']
    ] }
  ],
  analogy: { title: 'A remote control and a phone book', text: "Netmiko is a remote control: you press one button (a command) and the device answers. The device_type setting is the brand of the remote, so the buttons match the television. pyATS adds a phone book, the testbed file, that lists every television in the building and how to reach it. Genie is a translator who reads the answer on the screen and writes it into a neat table you can check with code." },
  steps: [
    { t: 'Install the library', d: 'Run pip install netmiko, or pip install "pyats[full]", ideally inside a virtual environment.' },
    { t: 'Describe the device', d: 'Build the dev dictionary with device_type, host, username and password. Read the password from an environment variable.' },
    { t: 'Open the session', d: 'Call ConnectHandler(**dev). Netmiko logs in and handles the vendor prompts for you.' },
    { t: 'Send commands', d: 'Use send_command() for show commands and send_config_set() for configuration lines.' },
    { t: 'Handle the result', d: 'Print it, parse it, or compare it with what you expect.' },
    { t: 'Disconnect and log', d: 'Close the session and log what happened. In a CI job, return a non-zero exit code on failure.' }
  ],
  cli: [
    { cmd: `from netmiko import ConnectHandler
dev = {'device_type': 'cisco_ios', 'host': '10.1.1.1', 'username': 'admin',
       'password': os.getenv('NET_PASS'), 'secret': os.getenv('NET_SECRET')}
conn = ConnectHandler(**dev)
print(conn.send_command('show ip interface brief'))`, mode: 'Python · Netmiko', explain: 'Connects with the cisco_ios driver and prints a show command. Secrets come from environment variables.' },
    { cmd: `conn.send_config_set(['interface vlan 100', 'description Guest'])`, mode: 'Python · Netmiko', explain: 'Netmiko enters and exits configuration mode for you. You only send the lines you need.' },
    { cmd: `conn.send_config_from_file('vlan_config.txt')`, mode: 'Python · Netmiko', explain: 'Sends the commands stored in a text file. Good for a reviewed, version-controlled change.' },
    { cmd: `from genie.testbed import load
tb = load('testbed.yaml'); d = tb.devices['router1']
d.connect(); out = d.execute('show version')
parsed = d.parse('show interfaces GigabitEthernet0/1')`, mode: 'Python · pyATS', explain: 'Loads the testbed, connects, runs a command for raw text, and parses another command into a dictionary.' },
    { cmd: `pip install netmiko
pip install "pyats[full]"`, mode: 'Shell · pip', explain: 'Installs the two libraries from PyPI.' }
  ],
  useCases: [
    { t: 'Daily interface check', d: 'A script logs in to every access switch, runs show ip interface brief and flags interfaces that are down.' },
    { t: 'Standard banner or description change', d: 'send_config_from_file() pushes the same reviewed lines to a list of devices.' },
    { t: 'Pre and post change facts', d: 'pyATS collects structured facts before and after a change so you can compare them.' }
  ],
  mistakes: [
    { t: 'Hardcoding credentials in the script', d: 'Anyone with the code gets the password. Use environment variables or an encrypted store.' },
    { t: 'Choosing the wrong device_type', d: 'The prompts will not match, and commands time out or hang. Pick the driver that matches the platform.' },
    { t: 'Typing configure terminal inside send_config_set()', d: 'Netmiko already enters and exits configuration mode. Send only the real configuration lines.' },
    { t: 'No error handling', d: 'An unreachable device raises an exception and stops the script. Catch errors per device and log them.' }
  ],
  troubleshooting: [
    { symptom: 'Script stops with NetMikoTimeoutException', check: 'Can you SSH to the device from the same machine? Check IP, route, firewall and credentials.', fix: 'Fix reachability first, then raise the timeout or add a retry. If you cannot connect by hand, the script cannot either.' },
    { symptom: 'parse() says Could not find parser', check: 'Does Genie have a parser for that exact command and OS? Commands such as show running-config have no parser.', fix: 'Use execute() and handle the text yourself, or choose a command that has a parser.' }
  ],
  exam: [
    "Netmiko handles vendor-specific prompts, command timing and session management. Pick the driver with **device_type**.",
    "`send_command()` runs show commands. `send_config_set()` enters and exits config mode for you. `send_config_from_file()` reads commands from a file.",
    "pyATS uses a **testbed YAML** for all device details. Genie parsers convert CLI text into dictionaries.",
    "Never hardcode credentials. Use **environment variables** or an encrypted store.",
    "If no parser exists (for example show running-config), parse fails with **Could not find parser**.",
    "Install with `pip install netmiko` and `pip install \"pyats[full]\"`."
  ],
  quiz: [
    { q: 'What does send_config_set() do that a plain SSH library does not?', options: ['It parses the output into a dictionary', 'It enters and leaves configuration mode for you', 'It encrypts the password', 'It rolls back the change on error'], answer: 1, why: 'Netmiko sends your list of lines inside configuration mode and exits afterwards. It does not parse, encrypt or roll back by itself.' },
    { q: 'Where should the device password come from in a script you commit to Git?', options: ['A string in the script', 'An environment variable or encrypted store', 'A comment next to the code', 'The device description'], answer: 1, why: 'Secrets in code leak with the repository. Environment variables or a secret store keep them out of version control.' },
    { q: 'A pyATS parse() call fails with Could not find parser. What is the most likely reason?', options: ['The SSH key is wrong', 'Genie has no parser for that command', 'The testbed is empty', 'Python is outdated'], answer: 1, why: 'Genie parsers exist for specific commands and operating systems. Commands without one, such as show running-config, cannot be parsed.' },
    { q: 'Your Netmiko script times out. From your workstation you cannot SSH to the device either. What should you do first?', options: ['Increase the timeout to 10 minutes', 'Fix reachability or credentials', 'Rewrite the script in Ansible', 'Disable verification'], answer: 1, why: 'If a person cannot connect, the script cannot connect. Fix the network path or credentials before touching the code.' },
    { q: 'Where does pyATS keep the list of devices and how to reach them?', options: ['In the Python script', 'In a testbed YAML file', 'In the device running-config', 'In the Git history'], answer: 1, why: 'The testbed YAML collects all device details in one place, and load() builds Python objects from it.' }
  ],
  flash: [
    { q: 'What does device_type do in Netmiko?', a: 'Selects the driver for the platform, such as cisco_ios.' },
    { q: 'send_command versus send_config_set?', a: 'send_command runs show commands. send_config_set sends configuration lines and handles config mode.' },
    { q: 'What is a pyATS testbed?', a: 'A YAML file listing all devices and how to connect to them.' },
    { q: 'Safe place for passwords in scripts?', a: 'Environment variables or an encrypted secret store, never the code.' },
    { q: 'What does Genie parse() return?', a: 'A structured Python dictionary built from CLI text.' },
    { q: 'Which command installs pyATS?', a: 'pip install "pyats[full]"' }
  ],
  glossary: [
    { term: 'Netmiko', def: 'A Python library that connects to network devices over SSH and sends commands.' },
    { term: 'pyATS', def: 'A Cisco framework for testing and automating network devices with Python.' },
    { term: 'Genie', def: 'The pyATS library of parsers that turn CLI text into dictionaries.' },
    { term: 'Testbed', def: 'A YAML file that describes all the devices and how to connect to them.' },
    { term: 'PyPI', def: 'The Python Package Index, where pip downloads libraries from.' }
  ],
  conceptual: false,
};

Z2H.L['python-parsing-data'] = {
  id: 'python-parsing-data',
  hook: "A show command gives you a wall of text, and your script needs numbers it can compare, so parsing is how text becomes facts.",

  what: [
    "**Parsing** means turning raw CLI text into structured data. Text such as `GigabitEthernet0/1 is up, line protocol is up` is easy for a person but hard for code. After parsing, the same fact might be `{'GigabitEthernet0/1': {'status': 'up', 'protocol': 'up'}}`, which code can test.",
    "There are three levels of parsing, from simple to robust. The simplest is **keyword search**: check if a phrase is in the output, or count how many times it appears. The next is **regular expressions** (the `re` module), which extract values such as a version number. The most robust are **template or parser tools**: Netmiko with **TextFSM** templates, and pyATS **Genie** parsers.",
    "You also need to recognise the Python **data types**: `str`, `int`, `bool`, `list`, `dict` and `None`. The `dict` is the workhorse of automation. Device inventories, parsed output and testbeds are all dictionaries or lists of dictionaries. `None` means no value, for example when a device did not respond or the parse found nothing."
  ],
  why: [
    "Without parsing you can only print text and read it yourself. With parsing you can make decisions: raise an alert if an interface is down, count flaps, or compare the software version with the approved one.",
    "The exam also tests the weakness of parsing. CLI output formats change between software releases, so text parsing is fragile. That fragility is the reason model-driven APIs were created."
  ],
  how: [
    "**Keyword search** uses simple Python: `'line protocol is up' in output` or `output.count('flapped')`. It is quick and fine for presence checks, but it cannot extract values.",
    "**Regex** pulls values out. For example `re.search(r\"Version\\s+([\\d\\.]+\\w*)\", output)` finds a version string and `group(1)` returns it. The risk is that the pattern is tied to the exact wording of the text.",
    "**TextFSM** and **Genie** use maintained parsers or templates, so you do not write the regex yourself. Netmiko can apply a TextFSM template when you pass `use_textfsm=True` (this needs the ntc-templates package). Genie does it with `device.parse('show version')` and returns a dictionary.",
    "When you write code that reads parsed data, remember that keys may be missing. Use `.get('key', {})` so a missing interface gives an empty value, not a crash. Test the structure with `if` statements and decide what the script does on `None`."
  ],
  tables: [
    { title: 'Parsing options from simple to robust', head: ['Technique', 'Use it for', 'Weak point'], rows: [
      ['Keyword search or .count()', 'Presence checks such as line protocol is up, or counting events such as flaps', 'Cannot extract values'],
      ['Regex (re)', 'Pulling one value, for example the software version', 'Tied to exact wording; hard to maintain'],
      ['TextFSM (Netmiko)', 'Template-based structured output', 'Needs the right template for the command and OS'],
      ['Genie (pyATS)', 'Parsed dictionaries for many commands', 'No parser means parse() fails']
    ] }
  ],
  analogy: { title: 'Reading a paper form', text: "Imagine a clerk who gets handwritten forms. Keyword search is checking whether the word 'urgent' appears anywhere. A regex is using a stencil to cut out the box where the date sits. A parser is a scanner that reads the whole form and fills in a spreadsheet, so you can sort and filter it. If the form layout changes, the stencil breaks first and the scanner is updated by its maker." },
  steps: [
    { t: 'Collect the raw text', d: 'Run the command with send_command() or execute().' },
    { t: 'Pick the lightest technique that works', d: 'Keyword for presence, regex for one value, parser for many fields.' },
    { t: 'Convert to a dictionary', d: 'Store values with clear keys such as status and protocol.' },
    { t: 'Handle missing data', d: 'Use .get() with defaults and treat None as no answer.' },
    { t: 'Make a decision', d: 'Compare values with expected ones and print PASS or FAIL.' },
    { t: 'Re-test after upgrades', d: 'Run the parser against new software output to catch format changes.' }
  ],
  cli: [
    { cmd: `if 'line protocol is up' in output:
    print('interface is up')
flaps = output.count('flapped')`, mode: 'Python · keyword search', explain: 'The simplest check. Good for presence tests and counting events.' },
    { cmd: `import re
m = re.search(r"Version\\s+([\\d\\.]+\\w*)", output)
version = m.group(1) if m else None`, mode: 'Python · regex', explain: 'Extracts the software version. Returns None if the pattern does not match, so the script can react.' },
    { cmd: `parsed = device.parse('show ip interface brief')
gi1 = parsed['interface'].get('GigabitEthernet1', {})
print('PASS' if gi1.get('status') == 'up' and gi1.get('protocol') == 'up' else 'FAIL')`, mode: 'Python · Genie', explain: 'Parses into a dictionary, then tests the status and protocol of one interface. .get() avoids a crash if the key is missing.' },
    { cmd: `out = conn.send_command('show version', use_textfsm=True)`, mode: 'Python · Netmiko + TextFSM', explain: 'Asks Netmiko to apply a TextFSM template. Requires the ntc-templates package. General knowledge, not from your pages.' }
  ],
  useCases: [
    { t: 'Software version compliance', d: 'Regex or a parser extracts the version, and the script reports every device that is not on the approved release.' },
    { t: 'Interface health report', d: 'Parse show ip interface brief on all devices and write a table of up and down interfaces.' },
    { t: 'Flap detection', d: 'Count log lines that say flapped and alert when a device passes a limit.' }
  ],
  mistakes: [
    { t: 'Using regex when a parser exists', d: 'You will spend time maintaining patterns that Genie or TextFSM already maintain.' },
    { t: 'Assuming a key always exists', d: 'parsed["interface"]["Gi1"] raises KeyError when Gi1 is missing. Use .get().' },
    { t: 'Treating None as a string', d: 'None means no value. Test it with is None before you format it into a message.' },
    { t: 'Not testing after an upgrade', d: 'Output formats change. Re-run your parsers against the new release before you trust them.' }
  ],
  troubleshooting: [
    { symptom: 'Regex returns None on some devices only', check: 'Compare the raw output from a device that works and one that fails. Look for extra words or different spacing.', fix: 'Loosen the pattern, or switch to a Genie or TextFSM parser that covers both formats.' },
    { symptom: 'KeyError when reading a parsed dictionary', check: 'Print the dictionary and see which key is missing for that device.', fix: 'Use .get() with a default, and handle the missing case explicitly.' }
  ],
  exam: [
    "Parsing options from simple to robust: **keyword/.count()**, **regex (re)**, **TextFSM/Genie**.",
    "Keyword search is for presence checks such as `line protocol is up` or counting flaps.",
    "Regex example for a version: `r\"Version\\s+([\\d\\.]+\\w*)\"`.",
    "`dict` is the workhorse type for inventories, parsed output and testbeds. `None` means no value.",
    "**Exam trap:** parsing CLI is fragile because output formats change between releases, and that is why model-driven APIs exist."
  ],
  quiz: [
    { q: 'You only need to know whether the text line protocol is up appears in the output. Which technique is enough?', options: ['A Genie parser', 'A keyword check with in', 'A RESTCONF call', 'A Terraform data source'], answer: 1, why: 'A presence check needs no parsing. The in operator is the lightest tool that solves the problem.' },
    { q: 'What does None mean in a parsed result?', options: ['The number zero', 'No value, for example the device did not respond', 'An empty string', 'The boolean false'], answer: 1, why: 'None is Python for no value. It is different from 0, an empty string and False.' },
    { q: 'A script uses parsed["interface"]["Gi1"] and crashes on one router. What is the safer pattern?', options: ['Wrap it in print()', 'Use .get() with a default value', 'Delete the key', 'Convert it to a list'], answer: 1, why: '.get() returns a default if the key is missing, so you can handle the missing case instead of raising KeyError.' },
    { q: 'Why was model-driven programmability created, in relation to parsing?', options: ['CLI text is encrypted', 'Text output formats change between releases and break parsers', 'Python cannot read text', 'SSH is slow'], answer: 1, why: 'Parsing human text is fragile. Models and APIs return structured data with a stable contract.' },
    { q: 'Which is the most robust option for turning show output into dictionaries?', options: ['count()', 'A hand-written regex', 'A maintained parser such as Genie or TextFSM', 'print()'], answer: 2, why: 'Maintained parsers are tested against many outputs and updated, so they are sturdier than one regex you write yourself.' }
  ],
  flash: [
    { q: 'Parsing techniques from simple to robust?', a: 'Keyword/.count(), regex, then TextFSM or Genie.' },
    { q: 'Which Python type is the workhorse of automation?', a: 'dict (inventories, parsed output, testbeds).' },
    { q: 'What does None mean?', a: 'No value (device did not respond or parse found nothing).' },
    { q: 'Why is CLI parsing fragile?', a: 'Output wording changes between releases.' },
    { q: 'How to avoid KeyError on parsed data?', a: 'Use .get(key, default).' }
  ],
  glossary: [
    { term: 'Parsing', def: 'Turning raw text into structured data your code can test.' },
    { term: 'Regex', def: 'A pattern language for finding and extracting text, used through the re module.' },
    { term: 'TextFSM', def: 'A template-based parser that converts CLI text into rows of fields.' },
    { term: 'Dictionary', def: 'A Python collection of key and value pairs, written as dict.' },
    { term: 'None', def: 'The Python value that means no value.' }
  ],
  conceptual: false,
};
