/* Curriculum: modules and the ordered lesson list for the CCNP Automation (AUTOCOR 350-901) classroom.
   Built from the four study guides in this folder (Domain 1 network automation, Domain 2 IaC,
   Domain 3 operations and security, Domain 4 AI in automation) and mapped to the topic numbers
   those guides use (see blueprint.js). Lesson BODIES live in content/lessons-*.js. */
(function () {
  const Z = (window.Z2H = window.Z2H || {});

  Z.modules = [
    { id: 'tools', n: 1, title: 'Choosing Tools and Python', hue: 262, icon: 'cpu',
      blurb: 'Pick the right automation approach, then automate devices and parse their output with Python.' },
    { id: 'config', n: 2, title: 'Ansible and Terraform', hue: 190, icon: 'layers',
      blurb: 'Configuration management and infrastructure provisioning: playbooks, roles, providers, state.' },
    { id: 'apis', n: 3, title: 'APIs and Data Models', hue: 38, icon: 'globe',
      blurb: 'YANG, RESTCONF, NETCONF and REST APIs: authentication, pagination, retries and rate limits.' },
    { id: 'iac', n: 4, title: 'Infrastructure as Code and Git', hue: 152, icon: 'notes',
      blurb: 'Source of truth, desired versus actual state, drift, and Git for network change tracking.' },
    { id: 'cicd', n: 5, title: 'CI/CD, Labs and Containers', hue: 322, icon: 'refresh',
      blurb: 'GitLab pipelines, .gitlab-ci.yml, failed-pipeline debugging, Cisco Modeling Labs, Docker Compose.' },
    { id: 'ops', n: 6, title: 'Operations and Security', hue: 2, icon: 'shield',
      blurb: 'Telemetry, logging, exit codes, pyATS validation, TLS certificates, secure coding and secrets.' },
    { id: 'ai', n: 7, title: 'AI in Network Automation', hue: 172, icon: 'sparkles',
      blurb: 'LLMs, prompt engineering, AI-written code and its risks, RAG, agents, local LLMs and MCP.' },
  ];

  /* id, module, title, summary, minutes, sources (guide and section), bp (topics covered),
     anim (shared animation id: a scene in scenes-auto.js or a widget in widgets.js), anims (extra),
     lab (shell lab id), tool (related tool route) */
  Z.curriculum = [
    // ---- Module 1: Choosing tools and Python
    { id: 'automation-approaches', module: 'tools', title: 'Choosing an automation approach', minutes: 14,
      summary: 'CLI scripting, model-driven APIs, Ansible, Terraform and controllers: what each is best at, and where each breaks.',
      sources: ['Guide 1 §1, §8'], bp: ['1.5'], anim: 'tool-landscape' },
    { id: 'python-cli-automation', module: 'tools', title: 'Python for CLI automation: Netmiko and pyATS', minutes: 14,
      summary: 'Connect to devices over SSH, run show and config commands, and keep credentials out of your code.',
      sources: ['Guide 1 §2'], bp: ['1.4'], anim: 'netmiko-session' },
    { id: 'python-parsing-data', module: 'tools', title: 'Parsing CLI output and Python data types', minutes: 14,
      summary: 'Keyword search, regex, TextFSM and Genie turn text into dictionaries you can test.',
      sources: ['Guide 1 §2'], bp: ['1.4'], anim: 'parse-pipeline' },

    // ---- Module 2: Ansible and Terraform
    { id: 'ansible-basics', module: 'config', title: 'Ansible: playbooks, modules and idempotency', minutes: 16,
      summary: 'Agentless YAML automation: plays, tasks, modules, collections, and why you can run a playbook five times.',
      sources: ['Guide 1 §3'], bp: ['1.1'], anim: 'ansible-run', lab: 'ansible-idempotent' },
    { id: 'ansible-vars-roles', module: 'config', title: 'Ansible inventory, variables, precedence and roles', minutes: 15,
      summary: 'Where variables live, which one wins, and how roles package reusable automation.',
      sources: ['Guide 1 §3'], bp: ['1.1'], anim: 'ansible-precedence' },
    { id: 'terraform-basics', module: 'config', title: 'Terraform: HCL, providers and state', minutes: 15,
      summary: 'Declarative infrastructure: blocks, providers, state, drift, and the write, plan, apply cycle.',
      sources: ['Guide 1 §4'], bp: ['1.2'], anim: 'terraform-flow' },
    { id: 'terraform-workflow', module: 'config', title: 'Terraform in practice: variables, commands and backends', minutes: 15,
      summary: 'Variable sources, for_each, modules, init/plan/apply/refresh-only, and remote state.',
      sources: ['Guide 1 §4'], bp: ['1.2'], anim: 'terraform-drift', anims: ['tf-plan'], lab: 'terraform-cycle' },

    // ---- Module 3: APIs and data models
    { id: 'yang-models', module: 'apis', title: 'YANG data modelling', minutes: 14,
      summary: 'Containers, lists, leaves and types: the schema that tells a device what its data looks like.',
      sources: ['Guide 1 §5'], bp: ['1.3', '2.7'], anim: 'yang-to-wire', anims: ['yang-json'] },
    { id: 'restconf-netconf', module: 'apis', title: 'RESTCONF and model-driven APIs', minutes: 16,
      summary: 'Build RESTCONF URIs, pick GET, POST, PUT, PATCH or DELETE, and read the error codes.',
      sources: ['Guide 1 §6'], bp: ['1.3'], anim: 'restconf-call', lab: 'restconf-curl', tool: 'api' },
    { id: 'rest-apis-auth', module: 'apis', title: 'REST APIs: documentation and authentication', minutes: 14,
      summary: 'OpenAPI and Swagger, API keys, Basic, bearer tokens and OAuth 2.0.',
      sources: ['Guide 1 §7'], bp: ['1.6'], anim: 'oauth-bearer', anims: ['http-codes'], tool: 'api' },
    { id: 'api-resilience', module: 'apis', title: 'Pagination, retries, backoff and rate limits', minutes: 14,
      summary: 'Read every page, retry only what is safe, back off with jitter, and respect 429.',
      sources: ['Guide 1 §7'], bp: ['1.6'], anim: 'api-retry', anims: ['backoff'], tool: 'api' },

    // ---- Module 4: IaC and Git
    { id: 'iac-state', module: 'iac', title: 'Infrastructure as Code and state enforcement', minutes: 15,
      summary: 'Source of truth, desired versus actual state, idempotency, the closed loop, and drift gates in CI.',
      sources: ['Guide 2 §1'], bp: ['2.6'], anim: 'iac-loop', anims: ['tf-plan'] },
    { id: 'git-workflow', module: 'iac', title: 'Git for network change tracking', minutes: 15,
      summary: 'What belongs in the repo, the daily workflow, branches, and merge requests.',
      sources: ['Guide 2 §2'], bp: ['2.1'], anim: 'git-flow', lab: 'git-basics' },
    { id: 'git-merge-undo', module: 'iac', title: 'Merging, conflicts and undoing changes', minutes: 14,
      summary: 'Fast-forward versus merge, resolve conflicts, and choose revert, reset, restore, stash or cherry-pick.',
      sources: ['Guide 2 §2'], bp: ['2.1'], anim: 'git-undo', lab: 'git-basics' },

    // ---- Module 5: CI/CD, labs, containers
    { id: 'gitlab-cicd', module: 'cicd', title: 'GitLab and CI/CD concepts', minutes: 14,
      summary: 'Jobs, stages, pipelines and runners, the three-stage network pipeline, and pipeline triggers.',
      sources: ['Guide 2 §3'], bp: ['2.2'], anim: 'ci-pipeline' },
    { id: 'gitlab-ci-yaml', module: 'cicd', title: 'Writing .gitlab-ci.yml', minutes: 15,
      summary: 'stages, variables, rules (first match wins), when, allow_failure, retry, artifacts and secrets.',
      sources: ['Guide 2 §4'], bp: ['2.3'], anim: 'ci-rules' },
    { id: 'pipeline-troubleshooting', module: 'cicd', title: 'Troubleshooting failed pipelines', minutes: 12,
      summary: 'Four families of failure and the log message that points to each.',
      sources: ['Guide 2 §5'], bp: ['2.2'], anim: 'pipeline-fail', tool: 'clinic' },
    { id: 'cml-labs', module: 'cicd', title: 'Cisco Modeling Labs', minutes: 13,
      summary: 'Real network operating systems in a lab you can build and tear down from code.',
      sources: ['Guide 2 §6'], bp: ['2.4'], anim: 'cml-ci' },
    { id: 'docker-compose', module: 'cicd', title: 'Docker Compose for automation tools', minutes: 15,
      summary: 'Services, networks, volumes, depends_on, health checks, profiles and secrets in one YAML file.',
      sources: ['Guide 3 §6'], bp: ['2.5'], anim: 'compose-net', lab: 'compose-stack' },

    // ---- Module 6: Operations and security
    { id: 'model-driven-telemetry', module: 'ops', title: 'Model-driven telemetry', minutes: 16,
      summary: 'Push instead of poll: subscriptions, dial-in versus dial-out, streams, encodings and collectors.',
      sources: ['Guide 3 §1'], bp: ['3.1'], anim: 'telemetry-modes' },
    { id: 'logging-strategy', module: 'ops', title: 'Logging strategy for automation', minutes: 14,
      summary: 'From print() to the logging module, log destinations, and logging inside Ansible.',
      sources: ['Guide 3 §2'], bp: ['3.2'], anim: 'logging-sinks' },
    { id: 'diagnosing-failures', module: 'ops', title: 'Diagnosing failures: status codes, exceptions and exit codes', minutes: 15,
      summary: 'Read API responses, catch exceptions, understand Ansible output, and make CI fail when it should.',
      sources: ['Guide 3 §3'], bp: ['3.3'], anim: 'exit-codes', tool: 'clinic' },
    { id: 'pyats-validation', module: 'ops', title: 'pyATS: network state validation', minutes: 15,
      summary: 'Snapshot, diff and test: config state versus operational state, testbeds, parsers and AEtest.',
      sources: ['Guide 2 §7'], bp: ['3.4'], anim: 'pyats-diff', lab: 'pyats-diff' },
    { id: 'tls-certificates', module: 'ops', title: 'CA-signed TLS certificates', minutes: 15,
      summary: 'Why self-signed certificates hurt automation, the CSR workflow, trust chains and revocation.',
      sources: ['Guide 3 §4'], bp: ['3.5'], anim: 'tls-handshake', lab: 'tls-csr' },
    { id: 'secure-coding-input', module: 'ops', title: 'Secure coding: validating input', minutes: 13,
      summary: 'Risks, principles, and validation in Python, Ansible and YANG before anything reaches a device.',
      sources: ['Guide 3 §5'], bp: ['3.6'], anim: 'secure-validate' },
    { id: 'secrets-log-safety', module: 'ops', title: 'Secrets, least privilege and safe logging', minutes: 13,
      summary: 'Environment variables, Ansible Vault, HashiCorp Vault, CI secrets, and redacting logs.',
      sources: ['Guide 3 §5'], bp: ['3.6'], anim: 'secrets-flow' },

    // ---- Module 7: AI in network automation
    { id: 'llm-fundamentals', module: 'ai', title: 'LLM fundamentals and deployment choices', minutes: 13,
      summary: 'Tokens, context windows, training phases, strengths and weaknesses, cloud versus local.',
      sources: ['Guide 4 §1'], bp: ['4.1', '4.5'], anim: 'llm-basics' },
    { id: 'prompt-engineering', module: 'ai', title: 'Prompt engineering: PCTC, few-shot, CoT and chaining', minutes: 13,
      summary: 'Write prompts that work: persona, context, task and constraint, and when to use each technique.',
      sources: ['Guide 4 §2'], bp: ['4.1'], anim: 'prompt-chain' },
    { id: 'ai-code-risks', module: 'ai', title: 'AI-assisted coding and its risks', minutes: 15,
      summary: 'The generate-test-analyse loop, the subnetting trap, hallucination, injection and supply-chain risk.',
      sources: ['Guide 4 §3, §4'], bp: ['4.1', '4.2', '4.5'], anim: 'code-loop' },
    { id: 'rag', module: 'ai', title: 'Retrieval-Augmented Generation (RAG)', minutes: 13,
      summary: 'Retrieve first, then generate: vectors, vector databases, limits, and RAG versus agents.',
      sources: ['Guide 4 §5'], bp: ['4.2', '4.5'], anim: 'rag-flow' },
    { id: 'ai-agents', module: 'ai', title: 'AI agents for network operations', minutes: 15,
      summary: 'Tools, task state, guardrails, approvals and standard outputs for a safe network agent.',
      sources: ['Guide 4 §6'], bp: ['4.4'], anim: 'agent-loop' },
    { id: 'llm-python-local', module: 'ai', title: 'Python LLM clients and local LLMs with Ollama', minutes: 14,
      summary: 'One client wrapper, backoff, cost control, structured output, and running a model locally.',
      sources: ['Guide 4 §7, §8'], bp: ['4.4'], anim: 'llm-client' },
    { id: 'mcp-concepts', module: 'ai', title: 'Model Context Protocol (MCP)', minutes: 14,
      summary: 'Host, client and server, JSON-RPC, STDIO and Streamable HTTP, and tools, resources and prompts.',
      sources: ['Guide 4 §9'], bp: ['4.3'], anim: 'mcp-arch' },
    { id: 'fastmcp-server', module: 'ai', title: 'Building an MCP server with FastMCP', minutes: 14,
      summary: 'Expose pyATS data as an MCP tool, a resource and a prompt, with safe read-only guardrails.',
      sources: ['Guide 4 §10'], bp: ['4.3'], anim: 'fastmcp-flow' },
  ];

  /* Shell labs (defined in labs.js) shown in the Labs tab. */
  Z.labIds = ['git-basics', 'ansible-idempotent', 'terraform-cycle', 'restconf-curl', 'pyats-diff', 'tls-csr', 'compose-stack'];
})();
