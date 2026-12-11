/* Module 6, part 2: TLS, secure coding and secrets (blueprint 3.5, 3.6). Source: Guide 3 sections 4 and 5. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['tls-certificates'] = {
  id: 'tls-certificates',
  hook: "Every time a script says verify=False, it throws away the one check that proves it is talking to the real server.",

  what: [
    "Many internal tools start with **self-signed certificates**. They cause browser warnings and push scripts to turn verification off: `curl -k`, `verify=False` in Python, or `validate_certs` off in Ansible. That removes the protection TLS gives you. The fix is a certificate from a **trusted CA**: a public CA for internet-facing services, or an internal CA for internal tools such as GitLab and Cisco ISE, with the **root CA certificate distributed to clients** by Group Policy, MDM or configuration management.",
    "Key parts of a **PKI** (public key infrastructure): the **CA** (certificate authority) verifies the requester and signs certificates. Public examples are DigiCert, Let's Encrypt and Sectigo. Internal examples are AD CS, EJBCA, Smallstep step-ca and HashiCorp Vault PKI. A **RA** (registration authority) validates requests separately from signing in larger deployments. A **certificate** (X.509v3) holds the subject, public key, issuer, validity (not-before and not-after), serial number and the CA signature. The **private key** stays secret on the server and never leaves it. The **trust store** holds trusted root CA certificates (the Windows store, macOS Keychain or Linux `/etc/ssl/certs`).",
    "**Trust chain**: a **root CA** (self-signed, key kept offline or in an HSM) signs **intermediate CAs** (online, used for daily signing), which sign **end-entity** server certificates. Intermediates add security, policy flexibility and damage control, because you can revoke one intermediate and not the root."
  ],
  why: [
    "Disabling verification exposes automation to man-in-the-middle attacks, and credentials sent over such a connection can be stolen. A proper CA-signed certificate lets scripts and tools verify the server and keep verification turned on.",
    "The exam asks for the CSR workflow in order, what the CN and SAN fields do, the difference between CRL and OCSP, which protocols automate enrolment, and the TLS validation steps."
  ],
  how: [
    "The **certificate signing workflow** has five steps: **generate a key pair** (RSA or ECDSA) on the server, **create a CSR** (certificate signing request) containing the public key and identity (CN as the host name, plus O, OU, L, ST, C), **submit the CSR** to the CA, the **CA verifies and signs** it (adding a serial number, validity and extensions), then **install** the signed certificate with the private key and the intermediate chain.",
    "With OpenSSL: `openssl genrsa -out server.key 4096` creates the key, and `openssl req -new -key server.key -out server.csr` creates the CSR and asks for C, ST, L, O, OU and CN. The **CN must match how users reach the server**. For several names or wildcards, use **Subject Alternative Names (SANs)**.",
    "**Automated enrolment** removes manual work: **SCEP** is used by network devices and ISE, **EST** is the more secure successor, and **ACME** is used by Let's Encrypt, step-ca and EJBCA, with 90-day certificates and automated renewal. A **bundle** combines your certificate with the intermediates so clients can build the full chain.",
    "**Revocation** has two methods. A **CRL** (certificate revocation list) is a signed list of revoked serial numbers that clients download and check. **OCSP** is a real-time query to a responder that answers **good**, **revoked** or **unknown**.",
    "**TLS validation** over HTTPS (port 443): Client Hello, then Server Hello with the certificate (and intermediates), then **PKI validation** (signature, trusted root, host name, validity period and revocation), then key exchange, then symmetric-encrypted data. Failures are **name mismatch**, **expired**, **unknown CA** and **self-signed**.",
    "Every certificate expires. Track expiry (for example with Prometheus HTTPS probes) and automate renewal with ACME. If a private key is compromised, **revoke and reissue**."
  ],
  tables: [
    { title: 'PKI components', head: ['Component', 'Role'], rows: [
      ['CA', 'Verifies the requester and signs certificates. Public or internal'],
      ['RA', 'Validates requests separately from signing in large deployments'],
      ['Certificate (X.509v3)', 'Subject, public key, issuer, validity, serial number, CA signature'],
      ['Private key', 'Stays secret on the server. Never leaves it'],
      ['Trust store', 'Trusted root CA certificates on the client']
    ] },
    { title: 'CRL versus OCSP, and enrolment protocols', head: ['Item', 'What it is'], rows: [
      ['CRL', 'A signed list of revoked serial numbers that clients download and check'],
      ['OCSP', 'A real-time query to a responder: good, revoked or unknown'],
      ['SCEP', 'Automated enrolment for network devices and ISE'],
      ['EST', 'A more secure successor to SCEP'],
      ['ACME', 'Let\'s Encrypt, step-ca, EJBCA. 90-day certificates and automated renewal']
    ] }
  ],
  analogy: { title: 'A passport office', text: "A server certificate is like a passport. The CA is the passport office that checked who you are before issuing it. The trust store is the list of passport offices that a border officer (the client) trusts. The officer checks the photo and signature (signature), that the name matches the person in front of them (host name), that it has not expired (validity), and that it is not on the stolen-passports list (CRL) or a phone call to the office (OCSP). A homemade passport (self-signed) is refused, so people who disable the check just wave everyone through." },
  steps: [
    { t: 'Generate a key pair', d: 'RSA or ECDSA, created on the server. The private key stays there.' },
    { t: 'Create the CSR', d: 'Include the public key and identity. The CN must match the host name, and add SANs for extra names.' },
    { t: 'Submit to the CA', d: 'Use the manual web or CLI process, or automate with SCEP, EST or ACME.' },
    { t: 'CA signs', d: 'The CA verifies identity and returns a signed certificate and the intermediate chain.' },
    { t: 'Install the bundle', d: 'Install the certificate with the intermediates and the private key.' },
    { t: 'Track expiry and renew', d: 'Monitor expiry dates and automate renewal. Revoke and reissue if a key is compromised.' }
  ],
  cli: [
    { cmd: `openssl genrsa -out server.key 4096
openssl req -new -key server.key -out server.csr`, mode: 'OpenSSL · key and CSR', explain: 'Creates a 4096-bit RSA key, then a CSR. The second command prompts for C, ST, L, O, OU and CN. Send only the CSR to the CA, never the key.' },
    { cmd: `openssl req -noout -text -in server.csr`, mode: 'OpenSSL · inspect a CSR', explain: 'Prints the subject and public key of the request so you can check the CN before you submit it. General OpenSSL knowledge.' },
    { cmd: `openssl x509 -noout -subject -issuer -dates -in server.crt`, mode: 'OpenSSL · inspect a certificate', explain: 'Shows who the certificate was issued to, by whom, and the not-before and not-after dates.' },
    { cmd: `curl --cacert internal-root-ca.pem https://gitlab.example.com/api/v4/version`, mode: 'curl · verify with an internal CA', explain: 'Keeps verification on by telling curl to trust the internal root CA. This is the safe alternative to curl -k.' },
    { cmd: `requests.get(url, verify="/etc/ssl/certs/internal-root-ca.pem", timeout=10)`, mode: 'Python · verify with a CA bundle', explain: 'Instead of verify=False, point verify at the CA bundle that contains your internal root.' }
  ],
  useCases: [
    { t: 'Internal GitLab and ISE', d: 'Issue certificates from an internal CA and push its root to all clients so tools verify normally.' },
    { t: 'Network devices', d: 'Use SCEP or EST for automated enrolment so devices get and renew certificates without manual steps.' },
    { t: 'Public web services', d: 'Use ACME with 90-day certificates and automated renewal.' },
    { t: 'Expiry monitoring', d: 'A Prometheus HTTPS probe alerts before a certificate expires.' }
  ],
  mistakes: [
    { t: 'Fixing certificate errors with verify=False or curl -k', d: 'That disables the security check. Install a trusted certificate or add the internal root CA.' },
    { t: 'Sending the private key to the CA', d: 'Only the CSR goes to the CA. The private key never leaves the server.' },
    { t: 'Using a CN that does not match the host name', d: 'Clients reject the certificate with a name mismatch. Use the real name and SANs.' },
    { t: 'Forgetting the intermediate certificates', d: 'Without the chain clients cannot build a path to a trusted root.' }
  ],
  troubleshooting: [
    { symptom: 'Name mismatch error', check: 'Does the CN or a SAN match the host name the client uses?', fix: 'Reissue the certificate with the right CN and SANs.' },
    { symptom: 'Unknown CA error from a script', check: 'Is the issuing root or intermediate in the client trust store?', fix: 'Install the root CA on the client or point the library to a CA bundle.' },
    { symptom: 'Certificate expired', check: 'Check the not-after date. Was renewal automated?', fix: 'Renew and install the certificate. Add expiry monitoring and ACME automation.' }
  ],
  exam: [
    "Self-signed certificates push people to disable verification (**curl -k, verify=False, validate_certs off**). Fix with certificates from a **public or internal CA** and distribute the **root CA**.",
    "CSR workflow: **generate key, create CSR, submit, CA signs, install cert + private key + intermediate chain.** The **private key never leaves the server.**",
    "**CN must match** the way users reach the server. Use **SANs** for multiple names or wildcards.",
    "Chain: **Root CA (offline) to Intermediate CA(s) to end-entity**. Revoke an intermediate without losing the root.",
    "**CRL** = signed list of revoked serials. **OCSP** = real-time query: good, revoked, unknown.",
    "Enrolment: **SCEP** (devices, ISE), **EST** (more secure successor), **ACME** (Let's Encrypt, 90-day, automated renewal).",
    "TLS validation checks **signature, trusted root, host name, validity, revocation**. Failures: **name mismatch, expired, unknown CA, self-signed**."
  ],
  quiz: [
    { q: 'What do you send to the CA to get a signed certificate?', options: ['The private key', 'The CSR containing the public key and identity', 'The trust store', 'The CRL'], answer: 1, why: 'The CSR holds the public key and identity. The private key must never leave the server.' },
    { q: 'Which revocation method gives a real-time answer of good, revoked or unknown?', options: ['CRL', 'OCSP', 'SCEP', 'SAN'], answer: 1, why: 'OCSP is a real-time query to a responder. A CRL is a downloaded list.' },
    { q: 'Which protocol is the more secure successor to SCEP for automated enrolment?', options: ['ACME', 'EST', 'NTP', 'SNMP'], answer: 1, why: 'EST is the more secure successor to SCEP. ACME is the protocol used by Let\'s Encrypt and similar CAs.' },
    { q: 'A script uses verify=False because the server uses a self-signed certificate. What is the best fix?', options: ['Keep verify=False', 'Use a certificate from a trusted CA and keep verification on', 'Switch to HTTP', 'Disable the firewall'], answer: 1, why: 'Install a CA-signed certificate (public or internal) and distribute the root, so verification can stay on.' },
    { q: 'Which field must match how users reach the server?', options: ['Serial number', 'CN, with SANs for extra names', 'Issuer', 'Not-before date'], answer: 1, why: 'The CN (and any SANs) are compared with the host name the client used.' }
  ],
  flash: [
    { q: 'CSR flow in order?', a: 'Key, CSR, CA signs, install cert and chain.' },
    { q: 'Where does the private key stay?', a: 'On the server. It never leaves.' },
    { q: 'CRL versus OCSP?', a: 'CRL is a list of revoked serials. OCSP is a real-time query.' },
    { q: 'What are SANs for?', a: 'Several names or wildcards in one certificate.' },
    { q: 'Which enrolment protocols exist?', a: 'SCEP, EST and ACME.' },
    { q: 'Common TLS failures?', a: 'Name mismatch, expired, unknown CA, self-signed.' }
  ],
  glossary: [
    { term: 'CA', def: 'Certificate authority: verifies identity and signs certificates.' },
    { term: 'CSR', def: 'Certificate signing request: public key plus identity, sent to the CA.' },
    { term: 'SAN', def: 'Subject Alternative Name: extra names a certificate is valid for.' },
    { term: 'CRL', def: 'A signed list of revoked certificate serial numbers.' },
    { term: 'OCSP', def: 'A real-time protocol for checking whether a certificate was revoked.' },
    { term: 'Trust store', def: 'The set of root CA certificates a client trusts.' }
  ],
  conceptual: false,
};

Z2H.L['secure-coding-input'] = {
  id: 'secure-coding-input',
  hook: "The cheapest security control in network automation is refusing bad input before it ever becomes a command.",

  what: [
    "**Secure coding** for network automation protects devices, data and credentials from mistakes and attacks. The **risks** named in the course are: credential leaks (hardcoded, logged or in Git), configuration corruption from unvalidated pushes, critical operation failures from unhandled exceptions across many devices, exposure in logs and debug output, and compliance and regulatory impact.",
    "The **principles** are: **least privilege**, **never hardcode secrets**, **validate every input**, **sanitise logs**, and use **secure defaults and fail-safes**, which means failing safely rather than pushing on at all costs.",
    "**Input validation** means checking data before you use it. Inputs include spreadsheets, API fields, user choices and even data from \"internal\" systems. Validation checks the type, the range, the format and whether the value is on an approved list."
  ],
  why: [
    "A wrong VLAN number or an unchecked interface name that is pasted into a command can break the network or run a command you did not intend (command injection). Validation is the first and cheapest control.",
    "The exam asks which technique fits Python, Ansible and YANG, and which common mistakes make validation useless, such as validating too late or trusting internal data."
  ],
  how: [
    "In **Python**, use the `ipaddress` module for IP addresses, **regular expressions** for host names, **allow-lists** for fixed choices such as interface names, **type and range checks** such as `1 <= vlan <= 4094`, validation of every row and structure in CSV, YAML and JSON, rejection of unknown fields, and **schema libraries** such as Cerberus, voluptuous or pydantic.",
    "In **Ansible**, use the `assert` module with `that:` and `fail_msg`. A failed assertion **stops the playbook**. Use the `validate:` parameter on modules such as `template` to run a checking command on the generated file before it is applied.",
    "For **YANG**, validate your intended configuration against the schema before deployment. **`pyang --lint`** validates the model itself. **`yanglint -p /models -m module.yang config.xml`** validates data against the model. Stop immediately on failure.",
    "Avoid three traps. **Validating only after the CLI is generated** is too late, because the command string already contains the bad value. **Trusting internal inputs** is a mistake because internal systems have errors too. **Lenient failure** means continuing with guessed or default values, which turns a small error into an outage.",
    "Prefer **fail-safe** behaviour: when validation fails, stop, log the reason and report a failure through the exit code. Do not send a partial or guessed configuration to devices."
  ],
  tables: [
    { title: 'Validation techniques by tool', head: ['Tool', 'Techniques'], rows: [
      ['Python', 'ipaddress, regex, allow-lists, type and range checks, validate CSV/YAML/JSON rows, reject unknown fields, Cerberus, voluptuous, pydantic'],
      ['Ansible', 'assert with that and fail_msg (stops the playbook), validate: parameter (for example on template)'],
      ['YANG', 'pyang --lint (the model), yanglint -p /models -m module.yang config.xml (data against the model)']
    ] },
    { title: 'Traps to avoid', head: ['Trap', 'Why it fails'], rows: [
      ['Validating only after the CLI is generated', 'Too late: the bad value is already inside the command'],
      ['Trusting internal inputs', 'Internal data has mistakes and can be tampered with'],
      ['Lenient failure', 'Continuing with guessed or default values turns an error into an outage']
    ] }
  ],
  analogy: { title: 'A security checkpoint before the factory floor', text: "Imagine deliveries to a factory floor. Without a checkpoint, a wrong part goes straight into a machine and can break it. A good checkpoint checks the type of part, the size range and whether it is on the approved parts list, and turns away anything else before it enters. When a part is rejected, the checkpoint writes it down and stops the delivery. It does not try to guess which part the driver meant." },
  steps: [
    { t: 'List every input', d: 'CSV files, API fields, user choices and values from other systems.' },
    { t: 'Define what is valid', d: 'Type, range, format and allowed values for each input.' },
    { t: 'Validate first', d: 'Run checks before you build any command or payload.' },
    { t: 'Reject unknown fields', d: 'Anything not in the schema is an error.' },
    { t: 'Fail safely', d: 'Stop, log the reason and exit non-zero.' },
    { t: 'Validate against the model', d: 'Use pyang and yanglint to check config against YANG before deployment.' }
  ],
  cli: [
    { cmd: `import ipaddress, re
def is_valid_ip(ip):
    try: ipaddress.ip_address(ip); return True
    except ValueError: return False
def is_valid_hostname(h):
    return re.match(r"^(?!-)[A-Za-z0-9-]{1,63}(?<!-)$", h) is not None`, mode: 'Python · IP and host name', explain: 'ipaddress rejects malformed IPs. The regex limits a host name label to letters, digits and hyphens, up to 63 characters, with no leading or trailing hyphen.' },
    { cmd: `if iface not in ["GigabitEthernet0/1", "Loopback0"]:
    raise ValueError("interface not in approved list")
vlan = int(vlan_str)
assert 1 <= vlan <= 4094`, mode: 'Python · allow-list and range', explain: 'An allow-list blocks anything unexpected, including injection text. A numeric check enforces the valid VLAN range.' },
    { cmd: `- name: Validate input
  ansible.builtin.assert:
    that:
      - vlan_id | int >= 1
      - vlan_id | int <= 4094
    fail_msg: "VLAN ID must be 1-4094"`, mode: 'Ansible · assert', explain: 'If any condition is false, the playbook stops with the fail_msg and no change is made.' },
    { cmd: `- name: Render config and check it first
  ansible.builtin.template:
    src: acl.j2
    dest: /tmp/acl.cfg
    validate: /usr/local/bin/check_acl %s`, mode: 'Ansible · validate parameter', explain: 'The validate command runs on the generated file before it replaces the target. If it fails, the file is not applied.' },
    { cmd: `pyang --lint acme-module.yang
yanglint -p /models -m acme-module.yang config.xml`, mode: 'Shell · YANG validation', explain: 'pyang --lint checks the model. yanglint checks a configuration file against it. Stop the deployment if either fails.' }
  ],
  useCases: [
    { t: 'Bulk VLAN import from a spreadsheet', d: 'Every row is checked for type, range and unknown columns before any template is rendered.' },
    { t: 'Interface changes from a web form', d: 'An allow-list of approved interfaces blocks injection like Gi0/1; reload.' },
    { t: 'Playbook guard rails', d: 'An assert at the top stops the play if required variables are missing or out of range.' },
    { t: 'Model-checked RESTCONF payloads', d: 'Validate the JSON or XML against YANG with yanglint before sending.' }
  ],
  mistakes: [
    { t: 'Validating after generating the command', d: 'By then the bad value is in the string. Validate the raw input first.' },
    { t: 'Trusting data because it is internal', d: 'Internal sources have errors and can be changed by others.' },
    { t: 'Continuing with a default after a failed check', d: 'Lenient failure hides the problem and can push a wrong change widely.' },
    { t: 'Building commands with f-strings from raw input', d: 'This invites command injection. Validate first and use an allow-list.' }
  ],
  troubleshooting: [
    { symptom: 'A bad value reached a device', check: 'Where does the first validation happen: before or after the command is built?', fix: 'Move validation to the point where input enters the script.' },
    { symptom: 'A playbook continued after a bad variable', check: 'Is there an assert with that and fail_msg at the start?', fix: 'Add assert tasks. A failed assert stops the play.' },
    { symptom: 'yanglint reports errors on your config file', check: 'Does the XML or JSON follow the model, with the right namespace and types?', fix: 'Correct the data against the model before deployment.' }
  ],
  exam: [
    "Risks: **credential leaks, configuration corruption, critical operation failures, exposure in logs, compliance impact**.",
    "Principles: **least privilege, never hardcode secrets, validate every input, sanitise logs, secure defaults and fail-safes**.",
    "Python: **ipaddress, regex, allow-lists, type and range checks**, schema libraries (**Cerberus, voluptuous, pydantic**).",
    "Ansible: **assert with that and fail_msg** (stops the playbook) and the **validate:** parameter.",
    "YANG: **pyang --lint** validates the model. **yanglint -p /models -m module.yang config.xml** validates data.",
    "Traps: **validating only after CLI is generated, trusting internal inputs, lenient failure**.",
    "Fail safely: stop on failure rather than push on with guessed values."
  ],
  quiz: [
    { q: 'Which Ansible module stops a playbook when a validation condition is false?', options: ['debug', 'assert', 'register', 'set_fact'], answer: 1, why: 'assert with that and fail_msg stops the playbook when a condition fails.' },
    { q: 'Which is the best way to protect a command that uses an interface name from user input?', options: ['Add a comment', 'Compare it with an allow-list of approved interfaces', 'Log it', 'Convert it to lowercase'], answer: 1, why: 'An allow-list accepts only approved values, which also blocks command injection.' },
    { q: 'Which tool validates a configuration data file against a YANG model?', options: ['pyang --lint', 'yanglint', 'ansible-lint', 'yamllint'], answer: 1, why: 'yanglint validates data against a model. pyang --lint checks the model itself.' },
    { q: 'What is lenient failure?', options: ['Stopping safely at the first error', 'Continuing with guessed or default values after a failed check', 'Logging a warning and exiting', 'Using stricter validation'], answer: 1, why: 'Lenient failure hides the problem and can push a wrong configuration to many devices.' },
    { q: 'When should input validation happen?', options: ['After the CLI command is generated', 'Before any command or payload is built', 'Only for external inputs', 'Only in production'], answer: 1, why: 'Validating after generation is too late. Validate at the point where data enters, and for every source, including internal ones.' }
  ],
  flash: [
    { q: 'Five secure coding principles?', a: 'Least privilege, no hardcoded secrets, validate input, sanitise logs, secure defaults and fail-safes.' },
    { q: 'Python modules for validation?', a: 'ipaddress, re, and schema libraries such as pydantic, Cerberus, voluptuous.' },
    { q: 'Ansible validation?', a: 'assert with that and fail_msg, and the validate: parameter.' },
    { q: 'pyang versus yanglint?', a: 'pyang --lint checks the model. yanglint checks data against the model.' },
    { q: 'Three validation traps?', a: 'Validate too late, trust internal input, lenient failure.' },
    { q: 'What is an allow-list?', a: 'A list of approved values. Anything else is rejected.' }
  ],
  glossary: [
    { term: 'Allow-list', def: 'A list of explicitly approved values. Everything else is rejected.' },
    { term: 'Command injection', def: 'Input that changes the meaning of a command that your script builds.' },
    { term: 'Fail-safe', def: 'Stopping safely when something is wrong instead of continuing.' },
    { term: 'Schema', def: 'A formal description of valid data fields and types.' },
    { term: 'pydantic', def: 'A Python library that validates data against declared types.' },
    { term: 'Least privilege', def: 'Giving an account only the access it needs.' }
  ],
  conceptual: false,
};

Z2H.L['secrets-log-safety'] = {
  id: 'secrets-log-safety',
  hook: "Bots scan public repositories for leaked keys within minutes, so the only safe secret is the one that never touches your code.",

  what: [
    "A **secret** is any value that grants access: a password, token, API key, SNMP community or private key. Handling secrets well means choosing where they live, who can read them, how they reach the script, and keeping them out of logs.",
    "Common storage methods: **environment variables** (`os.getenv(\"DEVICE_PASS\")`, and fail if it is missing), a **`.env` file with python-dotenv** (local development only, never committed), **Ansible Vault**, a **central secret store** (HashiCorp Vault, AWS Secrets Manager or OpenBao), and the **CI/CD platform's secret store** (GitLab protected and masked variables).",
    "**Least privilege** means a dedicated automation account (not a personal one) with the minimum scope. For example a read-only account for `show` commands and GET calls (such as `auto_readonly`) and a separate `auto_config` account without reload or password-reset rights. Use separate credentials for lab, staging and production, rotate them regularly and immediately after a suspected leak.",
    "**Log and error sanitisation** means that logs and error messages must not reveal secrets. Sensitive data includes passwords, tokens, SNMP communities, full configs and API responses (internal IPs, VRFs, customer IDs, ACLs)."
  ],
  why: [
    "One leaked token can give an attacker the same power as your automation. Because bots scan repositories within minutes, a secret that is committed must be treated as compromised.",
    "The exam asks which storage fits each situation, how to inject secrets in CI, how to log safely and what to do after a leak."
  ],
  how: [
    "In **Python**, read secrets at run time from the environment: `os.getenv(\"DEVICE_PASS\")`. Fail if it is missing. For local development, python-dotenv reads a `.env` file, and you add `.env`, `*.env`, `secrets.yml` and `vault_pass.txt` to `.gitignore`.",
    "**Ansible Vault** encrypts data before it reaches Git: `ansible-vault create group_vars/all/vault.yml`, or `ansible-vault encrypt_string 'S3cret!' --name 'ansible_password'` for a single value. Commit the encrypted file and never the vault password.",
    "A **central secret store** keeps secrets in one place and gives automation a limited token or role that retrieves them at run time. In Python use the `hvac` client for HashiCorp Vault. In Ansible use the `community.hashi_vault.hashi_vault` lookup.",
    "In **CI/CD**, use the platform secret store. In GitLab that means **protected and masked variables**, which are injected as environment variables at run time. Never put credentials in pipeline YAML. Never echo them. Never print the environment with `printenv`.",
    "To **log safely**, record that an action happened, not the secret: `logger.info(\"Connecting to device=%s using account=%s\", host, user)`. Use a **logging filter** to mask patterns before output, a `redact()` function that walks dictionaries and lists and replaces sensitive keys with `***`, and **never log whole objects** such as `f\"{device}\"`. Build a log-safe subset instead.",
    "**Tracebacks** can reveal secrets, so catch exceptions at the top level, log a short message and keep the full traceback for controlled debug use. Keep logs only as long as needed, give log systems least-privilege access, and sample logs to look for leaks. If a secret is found in logs: **restrict access, delete or destroy exposed files and rotate the credential.**"
  ],
  tables: [
    { title: 'Where secrets can live', head: ['Method', 'Notes'], rows: [
      ['Environment variables', 'os.getenv("DEVICE_PASS"). Fail if missing'],
      ['.env with python-dotenv', 'Local development only. Never commit. Add .env, *.env, secrets.yml, vault_pass.txt to .gitignore'],
      ['Ansible Vault', 'ansible-vault create or encrypt_string. Encrypted before it reaches Git'],
      ['Central secret store', 'HashiCorp Vault, AWS Secrets Manager, OpenBao. Limited token, retrieve at run time (hvac, hashi_vault lookup)'],
      ['CI/CD', 'GitLab protected and masked variables. Inject as environment variables. Never in YAML, never echo or printenv']
    ] },
    { title: 'Log sanitisation tools', head: ['Tool', 'What it does'], rows: [
      ['Logging filter', 'Masks patterns such as password= or token= before output'],
      ['redact()', 'Walks dicts and lists, replacing sensitive keys with ***'],
      ['Log-safe subset', 'Log chosen fields, never a whole object'],
      ['Top-level exception handler', 'Logs a message. Full traceback only in controlled debug']
    ] }
  ],
  analogy: { title: 'Hotel room keys', text: "A hard-coded password is a master key taped to the front door of the hotel. A secret store is the front desk: it hands out a key card for one room and one night, and it keeps a record of who asked. Least privilege is the card that opens only your room. A log sanitiser is a receptionist who writes 'guest checked in to room 412' in the ledger but never writes down the card code. If a card is lost, you cancel it and issue a new one, which is credential rotation." },
  steps: [
    { t: 'Choose the store', d: 'Environment variable for simple cases, a vault for shared secrets, masked variables in CI.' },
    { t: 'Create limited accounts', d: 'Use dedicated read-only and config accounts with separate credentials per environment.' },
    { t: 'Fetch at run time', d: 'Read the secret when the job starts. Never write it into code or YAML.' },
    { t: 'Keep it out of Git', d: 'Add .env and vault password files to .gitignore. Encrypt with Ansible Vault.' },
    { t: 'Sanitise logs', d: 'Log account names, not passwords. Add a masking filter and a redact() function.' },
    { t: 'Rotate and respond', d: 'Rotate on a schedule. After a leak, restrict access, delete exposed files and rotate immediately.' }
  ],
  cli: [
    { cmd: `import os, sys
password = os.getenv("DEVICE_PASS")
if not password:
    sys.exit("DEVICE_PASS is not set")`, mode: 'Python · environment variable', explain: 'Reads the secret from the environment and fails fast if it is missing. Nothing is written in the code.' },
    { cmd: `ansible-vault create group_vars/all/vault.yml
ansible-vault encrypt_string 'S3cret!' --name 'ansible_password'`, mode: 'Shell · Ansible Vault', explain: 'Creates an encrypted file, or encrypts one value so it can be pasted into a variable file. Commit the encrypted data, never the vault password.' },
    { cmd: `client = hvac.Client(url=VAULT_ADDR, token=VAULT_TOKEN)
s = client.secrets.kv.read_secret_version(path="network/edge-routers")
user = s["data"]["data"]["username"]
pw   = s["data"]["data"]["password"]`, mode: 'Python · HashiCorp Vault (hvac)', explain: 'Retrieves a secret from a central store at run time with a limited token. The secret is held in memory only.' },
    { cmd: `class SecretFilter(logging.Filter):
    PAT = re.compile(r"(password|token)=\\S+", re.I)
    def filter(self, record):
        record.msg = self.PAT.sub(r"\\1=***", record.getMessage())
        record.args = ()
        return True
logger.addFilter(SecretFilter())`, mode: 'Python · logging filter', explain: 'Masks password= and token= values in every log record before they are written.' },
    { cmd: `logger.info("Connecting to device=%s using account=%s", host, user)
# never: logger.info(f"{device}")`, mode: 'Python · log safely', explain: 'Log the action, the device and the account name. Never log a whole device dictionary, because it may include the password.' }
  ],
  useCases: [
    { t: 'Pipeline that logs in to devices', d: 'Device credentials live in masked CI variables and are injected as environment variables for the job only.' },
    { t: 'Shared team playbooks', d: 'Passwords are in an Ansible Vault file in Git. The vault password is supplied separately.' },
    { t: 'Large estate', d: 'Automation requests a short-lived token from HashiCorp Vault and reads edge router credentials at run time.' },
    { t: 'Incident after a leaked token', d: 'Restrict access to the logs, delete the exposed files and rotate the credential at once.' }
  ],
  mistakes: [
    { t: 'Committing .env or a vault password file', d: 'Add them to .gitignore and rotate if committed.' },
    { t: 'Logging the whole connection dictionary', d: 'It includes the password. Log a safe subset.' },
    { t: 'Using one personal account for automation', d: 'Use dedicated accounts with the minimum scope and separate credentials per environment.' },
    { t: 'Printing the environment in CI', d: 'printenv shows every secret in the job log.' }
  ],
  troubleshooting: [
    { symptom: 'A password appears in a CI job log', check: 'Is the variable masked, and did a command print it?', fix: 'Mask the variable, remove the echo or printenv, delete the log and rotate the secret.' },
    { symptom: 'A script cannot find DEVICE_PASS in CI', check: 'Is the variable defined, protected and available on this branch?', fix: 'Define it in CI settings and make the branch protected if the variable is protected.' },
    { symptom: 'A secret was committed to Git', check: 'Is it in history and was it pushed?', fix: 'Rotate it now, then purge it from history. A pre-commit hook can redact secrets in future.' }
  ],
  exam: [
    "Storage: **environment variables, .env (dev only, never commit), Ansible Vault, central stores (HashiCorp Vault, AWS Secrets Manager, OpenBao), CI/CD masked and protected variables**.",
    "**Never commit** .env, *.env, secrets.yml, vault_pass.txt. Commit **encrypted** Vault files, never the vault password.",
    "**Least privilege**: dedicated automation accounts, read-only for show and GET (auto_readonly), separate auto_config, **separate credentials per environment, rotate regularly and after a leak**.",
    "CI: **protected and masked variables**, injected as environment variables. **Never** put credentials in pipeline YAML, **never echo**, **never printenv**.",
    "Log **that an action happened, not the secret**. Use a **logging filter**, a **redact()** function, and **never log whole objects**.",
    "**Tracebacks** can reveal secrets: catch at the top level, full traceback only in controlled debug.",
    "Secret in logs: **restrict access, delete exposed files, rotate the credential.**"
  ],
  quiz: [
    { q: 'Which way of providing a device password to a CI job is safest?', options: ['Hardcode it in script:', 'A masked and protected CI/CD variable injected as an environment variable', 'Put it in the pipeline YAML', 'Print it with printenv to check it'], answer: 1, why: 'Masked, protected variables are injected at run time and hidden in logs. Never put credentials in YAML or echo them.' },
    { q: 'What do you commit when you use Ansible Vault?', options: ['The encrypted file only, never the vault password', 'The vault password only', 'Both', 'Neither'], answer: 0, why: 'Commit the encrypted data. The vault password must be kept separately.' },
    { q: 'Which logging practice is correct?', options: ['logger.info(f"{device}")', 'logger.info("Connecting to device=%s using account=%s", host, user)', 'print(os.environ)', 'logger.debug(password)'], answer: 1, why: 'Log the action, host and account. Never log whole objects or secrets.' },
    { q: 'A secret has been found in a log file. What is the right response?', options: ['Ignore it', 'Restrict access, delete the exposed files and rotate the credential', 'Rename the log file', 'Lower the log level'], answer: 1, why: 'The credential must be treated as compromised. Contain the exposure and rotate it.' },
    { q: 'What is least privilege for an automation account that only runs show commands?', options: ['A personal admin account', 'A dedicated read-only account such as auto_readonly', 'A shared root account', 'No account'], answer: 1, why: 'Use dedicated accounts with the minimum scope. Keep write access in a separate account.' }
  ],
  flash: [
    { q: 'Where may .env be used?', a: 'Local development only. Never commit it.' },
    { q: 'What do you never commit with Ansible Vault?', a: 'The vault password.' },
    { q: 'GitLab secret storage?', a: 'Protected and masked CI/CD variables.' },
    { q: 'Never do in CI?', a: 'Put credentials in YAML, echo them or print the environment.' },
    { q: 'How to log safely?', a: 'Log the action and account, not the secret. Use filters and redact().' },
    { q: 'After a secret leak?', a: 'Restrict access, delete exposed files and rotate the credential.' }
  ],
  glossary: [
    { term: 'Secret', def: 'A value that grants access, such as a password, token or key.' },
    { term: 'Ansible Vault', def: 'An Ansible feature that encrypts files and values.' },
    { term: 'Masked variable', def: 'A CI variable whose value is hidden in job logs.' },
    { term: 'Rotation', def: 'Replacing a credential with a new one.' },
    { term: 'Redaction', def: 'Replacing sensitive values in output with a mask such as ***.' },
    { term: 'OpenBao', def: 'An open-source secret store compatible with the Vault API.' }
  ],
  conceptual: false,
};
