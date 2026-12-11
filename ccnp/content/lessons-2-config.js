/* Module 2: Ansible and Terraform (blueprint 1.1, 1.2). Source: Guide 1 sections 3 and 4. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['ansible-basics'] = {
  id: 'ansible-basics',
  hook: "Run the same playbook five times and the network changes once: that single idea, idempotency, explains most of Ansible.",

  what: [
    "**Ansible** is a configuration management tool. You write a **playbook** in YAML that describes the state you want, and Ansible makes your existing devices match it. It is **agentless**, which means nothing is installed on the switch or router. Ansible runs on a control node and connects out, usually over SSH or an API.",
    "A playbook is a list of **plays**. Each play names the **hosts** it targets (taken from an inventory), whether to gather facts, which **connection** to use (for network devices this is often `network_cli`), and an ordered list of **tasks**. Each task calls one **module**, such as `cisco.ios.ios_vlans`, and gives it the options it needs.",
    "A **module** does one job. There are modules for VLANs, interfaces, BGP, OSPF, ACLs and much more. A **collection** is a package that bundles related modules, plugins and documentation. Examples are `cisco.ios`, `cisco.nxos`, `cisco.aci`, `cisco.catalystcenter`, `cisco.fmcansible` and `ansible.netcommon`.",
    "The most tested property is **idempotency**. A module first checks the current state of the device and only changes what is different. If the device already matches, the task reports ok and does nothing. That is why you can run a playbook five times and change the device once."
  ],
  why: [
    "Ansible gives you consistency at scale. Hundreds of devices receive the same described state, and the playbook is a readable file that you can review, store in Git and run again later. You do not need to write custom code for common jobs.",
    "The exam asks you to decide when Ansible is the right tool, and to read short playbooks. If you know the structure (play, task, module, collection) and the idempotent behaviour, most questions become easy."
  ],
  how: [
    "You keep an **inventory** that lists the devices and groups them, for example a group called `switches`. The play says `hosts: switches`, so Ansible reads the inventory and finds every device in that group.",
    "For each device, Ansible opens a connection using the method set in the play. With `connection: network_cli` it uses an SSH session to the device CLI. With `gather_facts: no` it skips collecting facts, which is common for network devices because the network modules do their own checking.",
    "Each task runs in order. The module reads the current state, compares it with the state you described, and applies only the difference. The result is shown per device as **ok** (already correct), **changed** (the module did something), or **failed**.",
    "The `state` option tells the module how to treat the data you gave. `merged` adds your settings to what is there. Other states such as replaced, overridden and deleted give stronger control. Always read the module options with `ansible-doc` before you pick one.",
    "You run it with `ansible-playbook -i inventory.yml configure_vlans.yml`. Install a missing collection with `ansible-galaxy collection install cisco.nxos`, and read options and examples with `ansible-doc cisco.ios.ios_bgp_global`."
  ],
  tables: [
    { title: 'Building blocks of Ansible', head: ['Term', 'What it is', 'Example'], rows: [
      ['Inventory', 'The list of devices and groups', 'inventory.yml with a group called switches'],
      ['Playbook', 'A YAML file with one or more plays', 'configure_vlans.yml'],
      ['Play', 'Targets hosts and holds tasks', 'hosts: switches, connection: network_cli'],
      ['Task', 'One call to a module, with options', 'Create VLANs 100 and 200'],
      ['Module', 'Code that does one job and is idempotent', 'cisco.ios.ios_vlans'],
      ['Collection', 'A package of modules, plugins and docs', 'cisco.ios, ansible.netcommon']
    ] },
    { title: 'What the task result means', head: ['Result', 'Meaning', 'Typical cause'], rows: [
      ['ok', 'Device already matched, nothing sent', 'Second run of the same playbook'],
      ['changed', 'The module changed the device', 'First run, or someone changed the device by hand'],
      ['failed', 'The module could not finish', 'Wrong credentials, bad option, connection problem']
    ] }
  ],
  analogy: { title: 'A thermostat', text: "A thermostat does not heat the house for a set number of minutes. You tell it you want 21 degrees, and it checks the room first. If the room is already at 21, it does nothing. If it is cold, it heats just enough. An Ansible module works the same way: you state the result you want, it measures the current state, and it acts only on the gap. Running the playbook again on a warm room changes nothing." },
  steps: [
    { t: 'List your devices', d: 'Put every device in an inventory and group them, for example switches and routers.' },
    { t: 'Write a play', d: 'Name the hosts group, set the connection to network_cli and turn off fact gathering if the modules do not need it.' },
    { t: 'Add tasks with modules', d: 'Pick the module from the right collection and describe the end state in its options.' },
    { t: 'Choose the state', d: 'Use merged to add settings. Check ansible-doc for replaced, overridden or deleted when you need to be stricter.' },
    { t: 'Run the playbook', d: 'Use ansible-playbook with -i for the inventory. Read the recap: ok, changed and failed per host.' },
    { t: 'Run it again', d: 'The second run should show changed=0. If it does not, find out why: something is not idempotent or someone edited the device.' }
  ],
  cli: [
    { cmd: `- name: Configure VLANs on switches
  hosts: switches
  gather_facts: no
  connection: network_cli
  tasks:
    - name: Create VLANs 100 and 200
      cisco.ios.ios_vlans:
        config:
          - {vlan_id: 100, name: Engineering}
          - {vlan_id: 200, name: Marketing}
        state: merged`, mode: 'Ansible · playbook', explain: 'One play against the switches group. The module reads current VLANs first and adds only what is missing.' },
    { cmd: `ansible-playbook -i inventory.yml configure_vlans.yml`, mode: 'Shell · run', explain: 'Runs the playbook against the hosts in inventory.yml. The recap at the end shows ok, changed and failed counts for each device.' },
    { cmd: `ansible-galaxy collection install cisco.nxos`, mode: 'Shell · collections', explain: 'Installs a collection of modules and plugins from Galaxy. You need the collection before you can use its modules.' },
    { cmd: `ansible-doc cisco.ios.ios_bgp_global`, mode: 'Shell · documentation', explain: 'Shows the options, accepted values and examples of one module in the terminal. Use it instead of guessing option names.' },
    { cmd: `PLAY RECAP *********************************
sw1 : ok=1 changed=1 failed=0
sw2 : ok=1 changed=0 failed=0`, mode: 'Ansible · output', explain: 'Typical recap after the first run: sw1 needed the VLAN, sw2 already had it. On the next run both would show changed=0.' }
  ],
  useCases: [
    { t: 'Same VLANs on every access switch', d: 'One playbook and one inventory group. Switches that already match report ok and are not touched.' },
    { t: 'Routine BGP or OSPF settings', d: 'Use the matching module so the settings are described as data, not typed as commands one by one.' },
    { t: 'Compliance check before a change window', d: 'Run in check mode first to see what would change, then run for real after review.' },
    { t: 'Setting up many devices from a new standard', d: 'Update the playbook once and roll it to the whole group in one run.' }
  ],
  mistakes: [
    { t: 'Thinking Ansible creates infrastructure like Terraform', d: 'Ansible configures things that already exist. Terraform provisions resources and tracks them in state.' },
    { t: 'Expecting a state file in Ansible', d: 'There is none. Each module reads the device again on every run.' },
    { t: 'Guessing module option names', d: 'Modules are black boxes with fixed options. Read ansible-doc and the collection documentation.' },
    { t: 'Forgetting to install the collection', d: 'A playbook that uses cisco.nxos modules fails until you run ansible-galaxy collection install cisco.nxos.' }
  ],
  troubleshooting: [
    { symptom: 'A task says "couldn\'t resolve module/action"', check: 'Is the collection installed and is the module name fully qualified, such as cisco.ios.ios_vlans?', fix: 'Install the collection with ansible-galaxy collection install, and use the full name.' },
    { symptom: 'Every run reports changed even when nothing differs', check: 'Is the task using a module that is idempotent, or a raw command task that always runs?', fix: 'Replace raw commands with a proper resource module, or add a condition that checks state first.' },
    { symptom: 'Connection fails for all hosts', check: 'Are connection, username, password or key and the inventory entry correct for the device type?', fix: 'Set connection: network_cli (or the right plugin) and supply credentials through variables kept outside the playbook.' }
  ],
  exam: [
    "Ansible is **agentless, YAML-based and idempotent**: run it five times, change once.",
    "Structure: **playbook, plays, tasks, modules**. A play has hosts, gather_facts, connection and tasks.",
    "A **collection** packages modules, plugins and docs: cisco.ios, cisco.nxos, cisco.aci, cisco.catalystcenter, cisco.fmcansible, ansible.netcommon.",
    "Install a collection with **ansible-galaxy collection install**. Read module docs with **ansible-doc**.",
    "Run with **ansible-playbook -i inventory playbook.yml**.",
    "Ansible = **configuration management**. Terraform = **orchestration and provisioning**.",
    "Ansible's limit: modules are black boxes. Unsupported cases need a workaround or a custom module."
  ],
  quiz: [
    { q: 'What does it mean that an Ansible module is idempotent?', options: ['It always changes the device on every run', 'It checks current state and only changes what is different', 'It requires an agent on the device', 'It can only run once per device'], answer: 1, why: 'Idempotent modules compare current and desired state. If they match, nothing is sent, so repeated runs give the same result.' },
    { q: 'Which command installs a collection of Cisco NX-OS modules?', options: ['ansible-doc cisco.nxos', 'ansible-playbook cisco.nxos', 'ansible-galaxy collection install cisco.nxos', 'pip install ansible-nxos-state'], answer: 2, why: 'ansible-galaxy collection install downloads a collection. ansible-doc only displays documentation.' },
    { q: 'In a playbook, which field names the group of devices a play targets?', options: ['connection', 'gather_facts', 'tasks', 'hosts'], answer: 3, why: 'hosts selects devices from the inventory. connection chooses how to connect, and tasks lists the work.' },
    { q: 'Which statement best separates Ansible from Terraform?', options: ['Ansible configures existing devices, Terraform provisions resources and keeps state', 'Ansible needs agents, Terraform does not', 'Terraform is only for servers, Ansible only for switches', 'They are the same tool with different file formats'], answer: 0, why: 'Ansible is configuration management. Terraform is orchestration with a state file. They are commonly used together.' },
    { q: 'A playbook is run twice. The second run reports changed=0 for every host. What does that show?', options: ['The playbook failed', 'The devices already matched the described state', 'The inventory is empty', 'The connection plugin is wrong'], answer: 1, why: 'changed=0 means every module found the device already correct. This is the idempotent result you want.' }
  ],
  flash: [
    { q: 'What does agentless mean for Ansible?', a: 'No software is installed on the device. Ansible connects over SSH or an API.' },
    { q: 'What is a collection?', a: 'A package of related modules, plugins and documentation, such as cisco.ios.' },
    { q: 'Command to run a playbook?', a: 'ansible-playbook -i inventory.yml playbook.yml' },
    { q: 'Command to see a module\'s options?', a: 'ansible-doc followed by the module name, for example ansible-doc cisco.ios.ios_bgp_global.' },
    { q: 'What does state: merged do?', a: 'It adds your settings to the existing configuration instead of replacing everything.' },
    { q: 'Ansible limit to remember?', a: 'Modules are black boxes. An unsupported case needs a workaround or a custom module.' }
  ],
  glossary: [
    { term: 'Playbook', def: 'A YAML file that lists plays for Ansible to run.' },
    { term: 'Play', def: 'A section of a playbook that targets hosts and holds an ordered list of tasks.' },
    { term: 'Task', def: 'One call to a module with specific options.' },
    { term: 'Module', def: 'Code that performs one job and checks state before it acts.' },
    { term: 'Collection', def: 'A distribution package of modules, plugins and documentation.' },
    { term: 'network_cli', def: 'A connection method where Ansible opens an SSH session to the device CLI.' }
  ],
  conceptual: false,
};

Z2H.L['ansible-vars-roles'] = {
  id: 'ansible-vars-roles',
  hook: "A variable defined in six places has one winner, and the exam asks which one, so learn the order before you need it.",

  what: [
    "A real Ansible project is more than one playbook. The usual layout has an `ansible.cfg` file for defaults (inventory path, timeouts, host key checking, fact gathering), an `inventories` folder with one inventory per environment such as production and lab, a `playbooks` folder, and variable folders called `group_vars` and `host_vars`.",
    "An **inventory** lists devices in INI or YAML format and supports nested groups. For example a group `routers` can contain `core_routers` and `edge_routers`. Variables can attach to a device, to a group or to all devices.",
    "**Variables** can live in several places: in the play under `vars`, in files loaded with `vars_files`, in the inventory, in `group_vars/`, in `host_vars/`, in a role, or on the command line with `-e`. Because the same name can be defined in more than one place, Ansible has a **precedence** order to decide the winner.",
    "A **role** is a reusable package. It holds tasks, variables, templates written in Jinja2, static files and handlers in a fixed folder structure. You include a role in a play with `roles:` and reuse it in many projects."
  ],
  why: [
    "Good variable design keeps playbooks short and the data separate from the logic. The same playbook can serve production and lab because only the inventory and its variables change.",
    "The exam asks which value wins when a variable appears in two places, what order pre_tasks, roles and tasks run in, and where role variables go. These are small facts that decide whether a question is easy or confusing."
  ],
  how: [
    "Remember the simple rule: **more specific beats more general**. A value set for one host in `host_vars` beats a value set for its group in `group_vars`. Play variables beat inventory files. **Extra vars passed with `-e` always win** over everything else.",
    "Inside a role, there are two variable folders. **`defaults/`** holds the lowest-priority values among the role-related places, so users can override them easily. **`vars/`** holds values you want to enforce, because they are harder to override. Use defaults for settings people may change, and vars for fixed values.",
    "Create the role skeleton with `ansible-galaxy init roles/backup`. This builds folders for tasks, handlers, templates, files, vars, defaults, meta and tests. Ansible loads the file named `main.yml` in each folder automatically.",
    "In a play, the order is **pre_tasks, then roles, then tasks**. Roles run before the play's own tasks, so the work in a role is already done when `tasks:` starts.",
    "You can override a role variable for one play by writing the role as a dictionary with `vars:` under it, or by setting it in inventory. The magic variable `inventory_hostname` gives the name of the current host exactly as it is written in the inventory.",
    "Keep credentials in separate files that are encrypted and never committed in plain text. The topic of secrets is covered again in the security module."
  ],
  tables: [
    { title: 'Where does the winner come from? (simplified order, weakest to strongest)', head: ['Place', 'Relative strength', 'Note'], rows: [
      ['Role defaults/', 'Weakest of the role levels', 'Meant to be overridden'],
      ['Inventory and group_vars', 'Weak to medium', 'Applies to every host in the group'],
      ['host_vars', 'Beats group_vars', 'One device only'],
      ['Play vars and vars_files', 'Beats inventory files', 'Defined in the play itself'],
      ['Role vars/', 'Strong', 'Use to enforce a value'],
      ['Extra vars (-e)', 'Always wins', 'Command line, one-off overrides']
    ] },
    { title: 'Role folders', head: ['Folder', 'Holds'], rows: [
      ['tasks/', 'The work the role does, main.yml loads automatically'],
      ['handlers/', 'Actions triggered by changes, such as a service restart'],
      ['templates/', 'Jinja2 files that become device config or files'],
      ['files/', 'Static files copied as they are'],
      ['defaults/', 'Easy-to-override default variables'],
      ['vars/', 'Variables you want to enforce'],
      ['meta/ and tests/', 'Role metadata and tests']
    ] }
  ],
  analogy: { title: 'Dress code instructions', text: "Imagine a company dress code with layers. The company handbook says wear a shirt (role defaults). Your department says wear a blue shirt (group_vars). Your own manager says wear a white shirt on Fridays (host_vars). For a special event, the invitation says wear a suit (extra vars). The most specific and most recent instruction wins, and a note handed to you at the door (the -e option) overrides everything else." },
  steps: [
    { t: 'Create the project folders', d: 'Add ansible.cfg, inventories, playbooks, group_vars and host_vars so every file has a clear home.' },
    { t: 'Group your devices', d: 'Use nested groups in the inventory, for example routers containing core_routers and edge_routers.' },
    { t: 'Put shared values in group_vars', d: 'Settings that apply to the whole group, such as NTP servers, go here.' },
    { t: 'Override per device in host_vars', d: 'Only differences go here. A single file per device keeps changes visible in Git.' },
    { t: 'Package reusable work in a role', d: 'Run ansible-galaxy init roles/backup and fill tasks, templates and defaults.' },
    { t: 'Use extra vars for one-off changes', d: 'Pass -e on the command line when you need a temporary override without editing files.' }
  ],
  cli: [
    { cmd: `network-automation/
├── ansible.cfg
├── inventories/ (production.yml, lab.yml)
├── playbooks/configure_bgp.yml
└── group_vars/ (all.yml, routers/...)   host_vars/<host>.yml`, mode: 'Project layout', explain: 'A typical project. ansible.cfg sets defaults. Inventories are per environment. group_vars and host_vars hold variables.' },
    { cmd: `ansible-galaxy init roles/backup`, mode: 'Shell · role skeleton', explain: 'Creates the role folders tasks, handlers, templates, files, vars, defaults, meta and tests. Each main.yml is loaded automatically.' },
    { cmd: `- hosts: routers
  pre_tasks:
    - debug: msg="runs first"
  roles:
    - role: backup
      vars:
        backup_dir: /srv/backups
  tasks:
    - debug: msg="runs last on \{{ inventory_hostname }}"`, mode: 'Ansible · order and role vars', explain: 'Order is pre_tasks, roles, then tasks. The role variable backup_dir is overridden for this play only.' },
    { cmd: `ansible-playbook -i inventories/lab.yml playbooks/configure_bgp.yml -e "bgp_as=65001"`, mode: 'Shell · extra vars', explain: 'bgp_as passed with -e beats every other definition of bgp_as, including host_vars.' },
    { cmd: `[routers:children]
core_routers
edge_routers`, mode: 'Inventory · nested groups', explain: 'In INI format, the children suffix builds a group out of other groups. A play against routers reaches both subgroups.' }
  ],
  useCases: [
    { t: 'One playbook, two environments', d: 'Run with the lab inventory for tests and the production inventory for real changes. Only the data changes.' },
    { t: 'A site with one odd device', d: 'Keep the group value in group_vars and write a host_vars file just for the exception.' },
    { t: 'Reusable backup routine', d: 'A role named backup is used by many playbooks. Defaults let each team change the backup folder.' },
    { t: 'Emergency override', d: 'During an incident, pass -e to force a value without touching committed files, then fix the files afterwards.' }
  ],
  mistakes: [
    { t: 'Putting overridable settings in vars/', d: 'vars/ is hard to override. Use defaults/ for anything users may want to change.' },
    { t: 'Assuming group_vars beats host_vars', d: 'Specific beats general, so host_vars wins for that one device.' },
    { t: 'Storing passwords in plain text in group_vars', d: 'Keep credentials in separate encrypted files that are not committed unencrypted.' },
    { t: 'Expecting tasks to run before roles', d: 'The order is pre_tasks, roles, tasks. Roles always run before the play tasks.' }
  ],
  troubleshooting: [
    { symptom: 'A variable has an unexpected value on one host', check: 'Look for the name in host_vars, group_vars, play vars and any -e option on the command line.', fix: 'Remove the stray definition or move the value to the right level. Remember that -e always wins.' },
    { symptom: 'A role variable change in defaults/ seems ignored', check: 'Is the same name also defined in inventory, group_vars or the role vars/ folder?', fix: 'Defaults are the weakest level. Move the value to a stronger level or delete the conflicting definition.' },
    { symptom: 'A role task does not run when expected', check: 'Is the task inside the right main.yml, and does the play list the role under roles:?', fix: 'Fix the path and remember that roles run after pre_tasks and before tasks.' }
  ],
  exam: [
    "**Specific beats general**: host_vars beats group_vars. **Extra vars (-e) always win.**",
    "Role **defaults/** are the lowest of the role-related levels. Use defaults for overridable settings and **vars/** for values you want to enforce.",
    "Play order: **pre_tasks, then roles, then tasks.**",
    "Create a role with **ansible-galaxy init roles/name**. main.yml in each folder is loaded automatically.",
    "**inventory_hostname** is the name of the host as written in inventory.",
    "Inventory can be INI or YAML with nested groups. Keep credentials in separate, encryptable, untracked files.",
    "ansible.cfg holds defaults such as inventory path, timeouts, host key checking and fact gathering."
  ],
  quiz: [
    { q: 'The variable ntp_server is set in group_vars for the group routers and also in host_vars for router1. Which value does router1 use?', options: ['The group_vars value', 'The host_vars value', 'The one defined first alphabetically', 'Neither, Ansible raises an error'], answer: 1, why: 'More specific beats more general, so host_vars wins over group_vars for that host.' },
    { q: 'Which option always overrides every other variable definition?', options: ['vars_files', 'role defaults/', 'Extra vars with -e', 'group_vars/all.yml'], answer: 2, why: 'Extra variables passed on the command line have the highest precedence.' },
    { q: 'In which role folder should you put a value that you want users to be able to override easily?', options: ['defaults/', 'vars/', 'templates/', 'handlers/'], answer: 0, why: 'defaults/ is the lowest-priority place and is intended to be overridden. vars/ is for values you want to enforce.' },
    { q: 'What is the execution order inside a play that has pre_tasks, roles and tasks?', options: ['tasks, roles, pre_tasks', 'roles, pre_tasks, tasks', 'pre_tasks, roles, tasks', 'roles, tasks, pre_tasks'], answer: 2, why: 'pre_tasks run first, then roles, then the play tasks.' },
    { q: 'Which command creates the folder skeleton for a role called backup?', options: ['ansible-playbook init backup', 'ansible-galaxy init roles/backup', 'ansible-doc roles/backup', 'ansible-vault create backup'], answer: 1, why: 'ansible-galaxy init builds the standard role structure with tasks, handlers, templates, files, vars, defaults, meta and tests.' }
  ],
  flash: [
    { q: 'Rule for variable precedence?', a: 'More specific beats more general. host_vars beats group_vars. Extra vars (-e) always win.' },
    { q: 'defaults/ versus vars/ in a role?', a: 'defaults/ is easy to override. vars/ is for values you want to enforce.' },
    { q: 'Order of play sections?', a: 'pre_tasks, then roles, then tasks.' },
    { q: 'What does inventory_hostname give you?', a: 'The host name exactly as written in the inventory.' },
    { q: 'Where do variable files for a single device go?', a: 'host_vars/<hostname>.yml' },
    { q: 'What does ansible.cfg hold?', a: 'Defaults such as inventory path, timeouts, host key checking and fact gathering.' }
  ],
  glossary: [
    { term: 'Inventory', def: 'The list of managed devices and the groups they belong to.' },
    { term: 'group_vars', def: 'A folder of variable files that apply to every host in a group.' },
    { term: 'host_vars', def: 'A folder of variable files that apply to a single host.' },
    { term: 'Role', def: 'A reusable package of tasks, variables, templates, files and handlers.' },
    { term: 'Extra vars', def: 'Variables passed with -e on the command line. They always win.' },
    { term: 'Jinja2', def: 'The template language used for variables and config templates in Ansible.' }
  ],
  conceptual: false,
};

Z2H.L['terraform-basics'] = {
  id: 'terraform-basics',
  hook: "Terraform does not just run commands: it remembers what it built, and that memory is the reason plan, drift and import exist.",

  what: [
    "**Terraform** is declarative infrastructure as code. You describe the end state in files written in **HCL** (HashiCorp Configuration Language). Terraform is agentless: the command line tool talks to APIs through plug-ins called **providers**. A provider turns your resource blocks into API calls. The IOS XE provider, for example, uses RESTCONF.",
    "Terraform keeps a **state** file, normally `terraform.tfstate`. State maps every resource you declared to a real object that Terraform created. Without it Terraform would not know which objects it owns.",
    "**Drift** is what happens when the real infrastructure no longer matches your configuration or your state, for example when someone deletes a VLAN by hand on the device. Terraform finds drift when you run `plan`.",
    "The normal cycle is **write, plan, apply**. You write the files, you run plan to preview, and you run apply to make the changes. OpenTofu is a fork of Terraform created after HashiCorp moved Terraform to the Business Source License in August 2023. OpenTofu uses the MPL-2.0 licence."
  ],
  why: [
    "Network teams use Terraform to create new resources in a controlled way and to remove them cleanly later. The plan shows exactly what will happen before it happens, which reduces surprise changes.",
    "The exam asks what a plan compares, what each block does, why state matters and what happens after a manual change. Knowing the model makes these questions short."
  ],
  how: [
    "A `terraform` block sets the required version and the **required providers**, each with a source and a version constraint. A `provider` block configures one provider, for example a URL and credentials for a device.",
    "A `resource` block creates and manages a thing, such as `iosxe_vlan`. A `data` block only **reads** something that already exists, such as an interface. A `variable` block defines an input and can include a **validation** rule. An `output` block prints a value after apply.",
    "To manage more than one device with the same provider, give each configuration an **alias** such as `branch1`, and select it in the resource with `provider = iosxe.branch1`. To create many similar objects, use `count` or `for_each`. With `for_each` over a map of objects you read `each.key` and `each.value`.",
    "An **import** block brings an existing object under Terraform management, so Terraform does not try to create a duplicate. A **module** is simply a folder of `.tf` files. The folder where you run commands is the **root module**. Splitting config across many files is only cosmetic, because Terraform reads all the files as one document.",
    "When you run `terraform plan`, Terraform reads three things: your **configuration**, the **state** and the **real infrastructure**. It changes nothing, it only prints what it would do. When you run `apply` it executes the plan and updates the state. A plan run right afterwards should say that no changes are needed.",
    "Check the provider documentation for resource names and arguments. Arguments depend on the provider, so never guess them."
  ],
  tables: [
    { title: 'The main Terraform blocks', head: ['Block', 'Purpose', 'Example'], rows: [
      ['terraform', 'Required Terraform version and providers', 'required_providers { iosxe = { source = "CiscoDevNet/iosxe" } }'],
      ['provider', 'Configure a provider (URL, credentials)', 'provider "iosxe" { url = var.device_url }'],
      ['resource', 'Create and manage a real object', 'resource "iosxe_vlan" "office_vlan" { ... }'],
      ['data', 'Read something that already exists', 'data "iosxe_interface_ethernet" "uplink"'],
      ['variable', 'An input value, optionally validated', 'variable "vlan_id" { type = number }'],
      ['output', 'A value shown after apply', 'output "configured_vlan"'],
      ['import', 'Adopt an existing object', 'import { to = ..., id = ... }']
    ] },
    { title: 'Three sources a plan compares', head: ['Source', 'What it is', 'Who changes it'], rows: [
      ['Configuration', 'Your .tf files: what you want', 'You'],
      ['State', 'What Terraform believes it built', 'Terraform, after apply'],
      ['Real infrastructure', 'What is actually on the device', 'Anyone, including manual changes']
    ] }
  ],
  analogy: { title: 'A building inspector with a ledger', text: "You give an architect a drawing of the building you want (the config). The inspector keeps a ledger of what has been built so far (the state). Before any work, the inspector walks through the real building (the real infrastructure) and compares the drawing, the ledger and what stands there. The plan is the report of differences. If a neighbour knocked down a wall without telling anyone, the inspector notices on the next walk-through. That is drift." },
  steps: [
    { t: 'Write the configuration', d: 'Declare providers, resources and variables in .tf files.' },
    { t: 'Run terraform init', d: 'Download the providers and modules, and record the chosen versions in the lock file.' },
    { t: 'Validate and format', d: 'terraform validate checks syntax and references. terraform fmt cleans up the style.' },
    { t: 'Run terraform plan', d: 'Read the plan carefully. It compares config, state and reality and changes nothing.' },
    { t: 'Run terraform apply', d: 'Terraform executes the plan through the provider and updates state.' },
    { t: 'Plan again', d: 'After a clean apply, the next plan should report no changes. If it does not, investigate drift or non-idempotent behaviour.' }
  ],
  cli: [
    { cmd: `terraform {
  required_providers {
    iosxe = { source = "CiscoDevNet/iosxe", version = "~> 0.9" }
  }
  required_version = ">= 1.10.0"
}
provider "iosxe" {
  url      = var.device_url
  username = var.device_user
  password = var.device_pass
}`, mode: 'Terraform · terraform and provider blocks', explain: 'Pins the provider source and version and configures how to reach the device. Keep the password in a variable fed from a secret, not in the file.' },
    { cmd: `resource "iosxe_vlan" "office_vlan" {
  vlan_id  = 123
  name     = "BranchOffice"
  shutdown = false
}`, mode: 'Terraform · resource', explain: 'Declares a VLAN. Terraform creates it, stores it in state and tracks it from now on.' },
    { cmd: `data "iosxe_interface_ethernet" "uplink" {
  name = "GigabitEthernet1"
}
output "configured_vlan" {
  value = iosxe_vlan.office_vlan.vlan_id
}`, mode: 'Terraform · data and output', explain: 'A data block reads an existing object and never changes it. The output prints a value after apply.' },
    { cmd: `provider "iosxe" {
  alias = "branch1"
  url   = "https://10.1.1.1"
}
resource "iosxe_vlan" "v" {
  provider = iosxe.branch1
  vlan_id  = 20
}`, mode: 'Terraform · alias', explain: 'An alias lets one provider talk to a second device. The resource picks it with provider = iosxe.branch1.' },
    { cmd: `import {
  to = aci_tenant.demo_tenant
  id = "uni/tn-DemoTenant"
}`, mode: 'Terraform · import', explain: 'Brings an object that already exists on the platform under Terraform management instead of creating a duplicate.' }
  ],
  useCases: [
    { t: 'Standing up a branch site', d: 'Declare VLANs and interfaces for the branch, apply, and keep the state so the branch can be removed cleanly with destroy.' },
    { t: 'Managing ACI tenants as code', d: 'Use the ACI provider and import any tenants that already exist so you do not create duplicates.' },
    { t: 'Two similar devices', d: 'Use provider aliases and for_each to create the same VLAN set on both devices.' },
    { t: 'Detecting manual changes', d: 'Run plan on a schedule. A non-empty plan with no code change means someone changed the device by hand.' }
  ],
  mistakes: [
    { t: 'Guessing resource argument names', d: 'Arguments depend on the provider. Check the provider docs or schema.' },
    { t: 'Editing the device by hand', d: 'Manual changes create drift. The next plan tries to put things back, for example it recreates a deleted VLAN.' },
    { t: 'Losing or sharing the local state file', d: 'State is how Terraform knows what it owns. Protect it and use a remote backend for teams.' },
    { t: 'Treating plan as a change', d: 'Plan is a dry run. It reads config, state and reality and changes nothing.' }
  ],
  troubleshooting: [
    { symptom: 'Plan wants to create an object that already exists on the device', check: 'Is that object in state? Run terraform state list.', fix: 'Use an import block so Terraform adopts the existing object.' },
    { symptom: 'Plan wants to recreate something you did not change', check: 'Was it deleted or edited by hand on the device?', fix: 'Either apply to restore it, or run apply -refresh-only and update the config if the manual change is correct.' },
    { symptom: 'terraform init fails to find the provider', check: 'Is the source address and version constraint in required_providers correct?', fix: 'Correct the source (for example CiscoDevNet/iosxe) and version, then run init again.' }
  ],
  exam: [
    "Terraform is **declarative, agentless, uses HCL and providers**. The IOS XE provider uses RESTCONF.",
    "**State** maps declared resources to real objects. **Drift** is when reality no longer matches config or state.",
    "Workflow: **write, plan, apply**. A plan compares **config, state and real infrastructure** and changes nothing.",
    "Blocks: terraform, provider, resource, **data (read-only lookup)**, variable (with validation), output, import.",
    "**Aliases** run several instances of one provider. **count and for_each** create many similar objects.",
    "A **module** is a folder of .tf files. The directory you run commands in is the **root module**. File splitting is cosmetic.",
    "OpenTofu is the MPL-2.0 fork created after HashiCorp moved Terraform to the Business Source License (August 2023)."
  ],
  quiz: [
    { q: 'What does terraform plan compare?', options: ['Only the config and the state', 'Config, state and the real infrastructure', 'Only the real infrastructure and the provider docs', 'Two Git branches'], answer: 1, why: 'Plan reads all three sources, reports differences and changes nothing.' },
    { q: 'Someone deletes a VLAN directly on the device. What will the next terraform plan most likely show?', options: ['No changes', 'A proposal to recreate the VLAN', 'An error that state is corrupt', 'A request to destroy the provider'], answer: 1, why: 'The config and state still list the VLAN, so Terraform sees the missing real object and plans to create it again.' },
    { q: 'Which block reads an existing object without managing it?', options: ['resource', 'data', 'output', 'provider'], answer: 1, why: 'A data block is a read-only lookup. A resource block creates and manages an object.' },
    { q: 'You need to bring an existing ACI tenant under Terraform control without creating a duplicate. What do you use?', options: ['An output block', 'A count argument', 'An import block', 'terraform fmt'], answer: 2, why: 'An import block (or import command) adopts an existing object into state.' },
    { q: 'Which statement about Terraform and OpenTofu is correct?', options: ['OpenTofu is the MPL-2.0 fork made after Terraform moved to the Business Source License', 'OpenTofu is Cisco\'s version of Terraform', 'Terraform has never changed its licence', 'OpenTofu does not support providers'], answer: 0, why: 'HashiCorp moved Terraform to the Business Source License in August 2023, and OpenTofu is the open-source fork under MPL-2.0.' }
  ],
  flash: [
    { q: 'What is state?', a: 'A file (terraform.tfstate by default) that maps declared resources to real objects.' },
    { q: 'What is drift?', a: 'Real infrastructure no longer matches the config or state, for example after a manual change.' },
    { q: 'Terraform cycle?', a: 'Write, plan, apply.' },
    { q: 'What does a provider do?', a: 'Translates HCL resources into API calls. The IOS XE provider uses RESTCONF.' },
    { q: 'How do you run two devices with one provider?', a: 'Use aliases, then select one with provider = iosxe.branch1.' },
    { q: 'What is the root module?', a: 'The directory where you run Terraform commands.' }
  ],
  glossary: [
    { term: 'HCL', def: 'HashiCorp Configuration Language, the syntax of Terraform files.' },
    { term: 'Provider', def: 'A plug-in that talks to an API on behalf of Terraform.' },
    { term: 'State', def: 'Terraform\'s record of which real objects belong to which resources.' },
    { term: 'Drift', def: 'The difference between real infrastructure and what config or state say.' },
    { term: 'Data source', def: 'A data block that reads existing information without managing it.' },
    { term: 'Module', def: 'A folder of .tf files, reusable as a unit.' }
  ],
  conceptual: false,
};

Z2H.L['terraform-workflow'] = {
  id: 'terraform-workflow',
  hook: "Five ways to set one variable, one way to refresh state, and one rule for where state should live: the practical Terraform facts the exam loves.",

  what: [
    "Once the Terraform model makes sense, the exam turns to daily use: how to give variables their values, which commands do what, and where to keep state. These are short facts, but they are easy to mix up.",
    "A **variable** can get its value from the default in `variables.tf`, from a file named `terraform.tfvars` or any `*.auto.tfvars` (loaded automatically), from a custom file passed with `-var-file`, from a single `-var` option, or from an environment variable named `TF_VAR_name`. Environment variables are popular in CI/CD and for sensitive values.",
    "Terraform has a small set of commands. **init** downloads providers and modules. **validate** and **fmt** check and format. **plan** previews. **apply** makes changes. **destroy** removes managed resources. **show** and **state list** inspect state. And `apply -refresh-only` updates the state to match changes made outside Terraform.",
    "By default state is stored in a local file. For teams you should use a **remote backend** such as Terraform Cloud, S3 with a DynamoDB lock, or the GitLab HTTP backend. Remote state gives collaboration, encryption, locking, versioning and recovery."
  ],
  why: [
    "A wrong variable source or a lost state file causes real outages. If two engineers apply at the same time without locking, they can damage each other's changes. Knowing the right tool for each of these situations keeps your pipeline safe.",
    "The exam often describes a scenario, for example a custom-named variable file that is not being picked up, and asks for the fix. Learn the automatic-loading rule and you can answer in seconds."
  ],
  how: [
    "Variable values are resolved from several sources. Know which ones are **automatic** (default values, `terraform.tfvars`, `*.auto.tfvars`, `TF_VAR_` environment variables) and which need to be **passed explicitly** (a custom-named file needs `-var-file=\"branch1.tfvars\"`, and `-var` is typed on the command line).",
    "Add a **validation** block to a variable to reject bad values early, for example a VLAN ID outside 1 to 4094. The error message is shown before anything touches a device.",
    "Use `count` or `for_each` for repeated resources. `for_each` over a map of objects such as VLAN names and IDs gives each instance a stable key, so adding or removing one item does not renumber the others.",
    "A normal change flows like this: edit files, `terraform fmt`, `terraform validate`, `terraform plan`, review, `terraform apply`. In CI the plan output is saved and a person approves it before apply.",
    "If somebody changed the device by hand and the change is correct, run `terraform apply -refresh-only` so the state matches reality, then update the configuration so a normal plan shows no changes. If the change is wrong, run a normal apply to put things back.",
    "For state, choose a **remote backend** for any shared work. It protects against two applies at once through locking, keeps old versions for recovery, and can encrypt the data."
  ],
  tables: [
    { title: 'Ways to set a variable', head: ['Method', 'Loaded automatically?', 'Note'], rows: [
      ['default in variables.tf', 'Yes', 'Fallback value'],
      ['terraform.tfvars, *.auto.tfvars', 'Yes', 'Loaded when present in the working directory'],
      ['-var-file="branch1.tfvars"', 'No', 'A custom-named file must be passed explicitly'],
      ['-var="vlan_id=200"', 'No', 'Quick one-off override'],
      ['TF_VAR_vlan_id=300', 'Yes (if exported)', 'Good for CI/CD and sensitive values']
    ] },
    { title: 'Terraform commands', head: ['Command', 'Purpose'], rows: [
      ['init', 'Download providers and modules, record versions in .terraform.lock.hcl'],
      ['validate / fmt', 'Check syntax and references / format the files'],
      ['plan', 'Dry run: compares config, state and real infrastructure, changes nothing'],
      ['apply (-auto-approve)', 'Executes the plan and updates state. A following plan should say no changes'],
      ['destroy', 'Removes managed resources'],
      ['show, state list', 'Inspect state'],
      ['apply -refresh-only', 'Update state to match changes made outside Terraform']
    ] }
  ],
  analogy: { title: 'A shared online document', text: "Local state is like keeping the project plan on one person's laptop. If that laptop breaks, or two people edit their own copies, the plan is wrong. Remote state is like a shared online document with edit locking, history and backups: only one person can edit at a time, every version is saved, and you can recover an earlier one. The variable files are like settings forms: some are filled in for you automatically, and others you must hand in yourself." },
  steps: [
    { t: 'Decide where values come from', d: 'Defaults for safe fallbacks, tfvars for per-environment values, TF_VAR_ environment variables for secrets in CI.' },
    { t: 'Add validation', d: 'Reject impossible values early, such as VLAN IDs outside 1 to 4094.' },
    { t: 'Format and validate', d: 'Run terraform fmt and terraform validate before every plan.' },
    { t: 'Plan and review', d: 'Read every line. A plan that wants to destroy something should be questioned.' },
    { t: 'Apply', d: 'Run apply. Then plan again and confirm that no changes remain.' },
    { t: 'Choose a remote backend', d: 'Use a backend with locking, versioning and encryption before the second person joins the project.' }
  ],
  cli: [
    { cmd: `variable "vlan_id" {
  type = number
  validation {
    condition     = var.vlan_id >= 1 && var.vlan_id <= 4094
    error_message = "VLAN ID must be 1-4094."
  }
}`, mode: 'Terraform · validation', explain: 'Rejects an out-of-range VLAN ID with a clear message at plan time, before any API call.' },
    { cmd: `terraform plan -var-file="branch1.tfvars" -var="vlan_id=200"
export TF_VAR_vlan_id=300`, mode: 'Shell · variable sources', explain: 'A custom file must be passed with -var-file. -var overrides one value. TF_VAR_ environment variables are read automatically.' },
    { cmd: `terraform init
terraform fmt
terraform validate
terraform plan
terraform apply`, mode: 'Shell · normal flow', explain: 'The standard sequence. After a good apply, a new plan should report that infrastructure matches the configuration.' },
    { cmd: `terraform apply -refresh-only`, mode: 'Shell · sync state', explain: 'Updates the state file to match changes made outside Terraform. It does not change real infrastructure.' },
    { cmd: `variable "vlans" {
  type = map(object({ id = number }))
}
resource "iosxe_vlan" "v" {
  for_each = var.vlans
  vlan_id  = each.value.id
  name     = each.key
}`, mode: 'Terraform · for_each', explain: 'Creates one VLAN for each entry in the map. each.key is the map key and each.value is the object.' }
  ],
  useCases: [
    { t: 'Same code, many branches', d: 'One module with a different tfvars file per branch, passed with -var-file in the pipeline.' },
    { t: 'Safe secrets in CI', d: 'Store the device password as a protected CI variable exported as TF_VAR_device_pass.' },
    { t: 'Team collaboration', d: 'A remote backend with locking stops two engineers from applying at the same time.' },
    { t: 'Accepting an emergency fix', d: 'After a manual hotfix is approved, apply -refresh-only brings state in line, then code is updated.' }
  ],
  mistakes: [
    { t: 'Naming a variable file branch1.tfvars and expecting it to load', d: 'Only terraform.tfvars and *.auto.tfvars load automatically. Others need -var-file.' },
    { t: 'Using local state for a team', d: 'No locking and no recovery. Use a remote backend.' },
    { t: 'Using -auto-approve without a reviewed plan', d: 'It applies immediately. Use it only after a plan has been approved elsewhere in the pipeline.' },
    { t: 'Confusing refresh-only with apply', d: 'refresh-only updates state to match reality. A normal apply makes reality match your config.' }
  ],
  troubleshooting: [
    { symptom: 'A variable keeps its default and ignores your tfvars file', check: 'Is the file named terraform.tfvars or *.auto.tfvars, or did you pass it with -var-file?', fix: 'Rename the file to an automatic name or add -var-file to the command.' },
    { symptom: 'Two pipelines applied at once and state looks broken', check: 'Is state local or in a backend without locking?', fix: 'Move to a remote backend with locking, for example S3 with a DynamoDB table or Terraform Cloud.' },
    { symptom: 'Plan after apply still shows changes', check: 'Run plan again and read which attribute differs. Is the provider normalising a value?', fix: 'Align the configuration with the value the device reports, or check the provider documentation.' }
  ],
  exam: [
    "Automatic variable files: **terraform.tfvars** and ***.auto.tfvars**. A custom-named file needs **-var-file**.",
    "**TF_VAR_name** environment variables suit CI/CD and sensitive values. **-var** is a quick override.",
    "**init** downloads providers and writes .terraform.lock.hcl. **plan** is a dry run. **apply** changes things. **destroy** removes them.",
    "**apply -refresh-only** syncs state to out-of-band changes. It does not change real devices.",
    "Remote backends (Terraform Cloud, S3 with DynamoDB lock, GitLab HTTP) give collaboration, encryption, locking, versioning and recovery.",
    "Deleting an object by hand causes **drift**. The next plan tries to recreate it.",
    "A **validation** block on a variable catches bad input early."
  ],
  quiz: [
    { q: 'A file named branch1.tfvars is not being applied. What is the most likely reason?', options: ['Terraform ignores all tfvars files', 'Custom-named variable files must be passed with -var-file', 'The file must be JSON', 'Variables only come from environment variables'], answer: 1, why: 'Only terraform.tfvars and *.auto.tfvars load automatically. Others require -var-file.' },
    { q: 'Which command updates the state file to match a change made outside Terraform, without changing devices?', options: ['terraform destroy', 'terraform init', 'terraform apply -refresh-only', 'terraform fmt'], answer: 2, why: 'apply -refresh-only synchronises state with real infrastructure and does not modify devices.' },
    { q: 'What is the best place to keep state for a team of engineers?', options: ['A local file on one laptop', 'A shared network drive without locking', 'A remote backend with locking and versioning', 'Inside the .tf files'], answer: 2, why: 'Remote backends provide locking, encryption, versioning and recovery for shared use.' },
    { q: 'Which variable source is best suited to sensitive values in a CI/CD job?', options: ['TF_VAR_ environment variables', 'Hardcoded default in variables.tf', 'A tfvars file committed to Git', 'The output block'], answer: 0, why: 'Environment variables can be injected as protected CI variables and are not stored in the repo.' },
    { q: 'What does terraform init do?', options: ['Applies the plan', 'Downloads providers and modules and records versions in a lock file', 'Destroys all resources', 'Formats the code'], answer: 1, why: 'init prepares the working directory by downloading providers and modules and writing .terraform.lock.hcl.' }
  ],
  flash: [
    { q: 'Which variable files load automatically?', a: 'terraform.tfvars and *.auto.tfvars.' },
    { q: 'How do you load branch1.tfvars?', a: 'terraform plan -var-file="branch1.tfvars"' },
    { q: 'What does apply -refresh-only do?', a: 'Updates state to match changes made outside Terraform.' },
    { q: 'What file records provider versions?', a: '.terraform.lock.hcl, written by init.' },
    { q: 'Why use a remote backend?', a: 'Collaboration, encryption, locking, versioning and recovery.' },
    { q: 'Which command is a dry run?', a: 'terraform plan' }
  ],
  glossary: [
    { term: 'tfvars', def: 'A file that supplies values for Terraform variables.' },
    { term: 'Backend', def: 'The place where Terraform stores its state.' },
    { term: 'Lock file', def: '.terraform.lock.hcl, which records the exact provider versions chosen by init.' },
    { term: 'for_each', def: 'A meta-argument that creates one instance of a resource for each item in a map or set.' },
    { term: 'refresh-only', def: 'A mode that updates state from reality without changing infrastructure.' },
    { term: 'Validation', def: 'A rule on a variable that rejects bad input early.' }
  ],
  conceptual: false,
};
