/* Module 7, part 2: agents, Python LLM clients, Ollama, MCP and FastMCP (blueprint 4.3, 4.4). Source: Guide 4 sections 6 to 10. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['ai-agents'] = {
  id: 'ai-agents',
  hook: "The truth lives in the network, not in the model, so a safe agent gathers evidence with read-only tools and asks before it changes anything.",

  what: [
    "An **LLM on its own** takes text in and gives text out. It has no side effects and it is stateless unless you resend the context. An **AI agent** is an LLM wrapped in a **multi-step workflow**. It calls **tools** (APIs and CLI), keeps **state or task memory**, reacts to feedback and can orchestrate several systems.",
    "An agent coordinates three things: **Intent** (the goal), **Evidence** (CLI output, APIs, monitoring and inventory) and **Output** (a ticket update, a checklist or proposed commands). The key rule: **truth lives in the network, not in the model.** Use the LLM as a reasoning and writing component, and keep tool-gathered evidence separate from the model's interpretation.",
    "The recommended design has **two layers**. **Layer 1, the tool interface**, offers structured function calls, input validation, **RBAC and allow-lists**, and error and retry handling. **Layer 2, the tool implementations**, does the real work: device access, automation and data sources. Because of this split you can swap the LLM without touching the tools.",
    "Every tool needs clear inputs, clear outputs and predictable, structured failure behaviour. Typical tool types: device facts, inventory (NetBox or a CMDB), telemetry (Prometheus or SNMP), configuration versions (Git diffs) and output sinks (tickets, markdown, chat)."
  ],
  why: [
    "An agent that can touch the network is powerful and risky. The design choices decide whether it behaves like a careful operator or like a creative writer with a keyboard. Guardrails and standard output formats are what make it safe to trust.",
    "The exam asks you to name the layers, the context types, the safe privileges for a first agent and the key rule about tool output."
  ],
  how: [
    "An agent works in **phases**: **frame the task**, **collect evidence**, **interpret and produce output**, and optionally **propose changes** (a command list or diff, a validation plan, a **rollback** strategy and an approval step). Agentic means it iterates: it can ask for missing details and keep gathering evidence.",
    "**Context management** uses three layers. **Session context** is the recent conversation and is short-lived. **Task state** is explicit, structured working memory for one run: devices checked, tools called, evidence returned and timestamps. It works like a runbook log and aids audit and repeatability. **Reference context** is stable information such as naming conventions, device roles, output formats and escalation rules.",
    "A **rule** to remember: the agent must not treat the conversation as truth. If someone says the uplink is always congested, it must **recheck telemetry**. Stale assumptions cause outages.",
    "**Guardrails** address two named implementation risks, **tool misuse** and **instruction conflict**, where the agent is tricked into the wrong tool or an unsafe use of the right one. Treat **tool outputs as data, not instructions** and label them untrusted. **Validate tool inputs**, especially anything that becomes a device command. **Allow-list read-only commands first.** Require **explicit approval for any write tool**. Use **capability flags**: start with an \"observer\" mode and then an \"advisor\" mode that generates proposals.",
    "Use **standard output formats** so the agent acts like an operator, not a creative writer: an **incident update** (observed impact, evidence, status, next actions), a **health snapshot** (per-device status, protocol status, assessment, primary risk) and a **change proposal** (actions, impact and risk, rollback, approval required)."
  ],
  tables: [
    { title: 'LLM alone versus AI agent', head: ['LLM alone', 'AI agent'], rows: [
      ['Text in, text out. No side effects', 'LLM in a multi-step workflow that calls tools (API or CLI)'],
      ['Stateless unless context is resent', 'Keeps state and task memory'],
      ['Cannot react to feedback by itself', 'Reacts to feedback and orchestrates systems']
    ] },
    { title: 'Three context layers', head: ['Layer', 'Content'], rows: [
      ['Session context', 'Recent conversation, short-lived'],
      ['Task state', 'Structured working memory for one run: devices checked, tools called, evidence, timestamps'],
      ['Reference context', 'Stable information: naming conventions, device roles, output formats, escalation rules']
    ] },
    { title: 'Standard output formats', head: ['Format', 'Contains'], rows: [
      ['Incident update', 'Observed impact, evidence, status, next actions'],
      ['Health snapshot', 'Per-device status, protocol status, assessment, primary risk'],
      ['Change proposal', 'Actions, impact and risk, rollback, approval required']
    ] }
  ],
  analogy: { title: 'A junior on-call engineer with a runbook', text: "A careful on-call engineer does not guess. They write down the problem, run read-only checks, note each result with the time in an incident log, and separate 'what I saw' from 'what I think it means'. They never change production without approval, and they always have a rollback plan ready. The tool layer is the locked cabinet of approved commands, and the log is the task state. A colleague saying 'the uplink is always congested' is not evidence: the engineer checks the graph again." },
  steps: [
    { t: 'Frame the task', d: 'Turn the intent into a plan of checks and a definition of a good result.' },
    { t: 'Collect evidence with read-only tools', d: 'Call allow-listed, validated tools. Record each result in task state.' },
    { t: 'Interpret', d: 'Keep evidence separate from hypothesis. Mark tool output as untrusted data.' },
    { t: 'Report in a standard format', d: 'Use an incident update or health snapshot.' },
    { t: 'Propose a change', d: 'Include actions, impact, rollback and who must approve.' },
    { t: 'Execute only after approval', d: 'Write tools run only with explicit approval, then verify the result.' }
  ],
  cli: [
    { cmd: `ALLOWED_COMMANDS = {"show version", "show interfaces", "show ip route"}

def run_readonly(device, command):
    if command not in ALLOWED_COMMANDS:
        raise PermissionError(f"command not allowed: {command}")
    return device.execute(command)`, mode: 'Python · read-only allow-list', explain: 'Layer 1 of an agent tool: an allow-list of read-only commands. Anything else is refused before it reaches a device.' },
    { cmd: `task_state = {
  "task": "uplink slow on SW1",
  "devices_checked": ["SW1"],
  "tool_calls": [{"tool": "show_interfaces", "time": "2026-12-11T09:10:00Z"}],
  "evidence": {"SW1.Gi1/0/48": "input errors 5421, CRC 5400"},
}`, mode: 'Python · task state', explain: 'Explicit, structured working memory for the run. It supports audit and repeatability like a runbook log.' },
    { cmd: `Incident update
- Observed impact: users on VLAN 20 report slow access
- Evidence: Gi1/0/48 on SW1 has 5400 CRC errors in 10 minutes
- Assessment: likely physical layer fault (hypothesis, medium confidence)
- Next actions: replace the patch cable, recheck counters in 15 minutes`, mode: 'Output · incident update', explain: 'A standard format separates evidence from hypothesis and ends with next actions. This makes the agent behave like an operator.' },
    { cmd: `Change proposal
- Actions: shut and no shut Gi1/0/48 after cable replacement
- Impact and risk: one user port, low risk
- Rollback: restore the previous interface state
- Approval required: yes (network on-call)`, mode: 'Output · change proposal', explain: 'Writes are only proposed here. A person approves, and a write tool runs after explicit approval.' },
    { cmd: `CAPABILITY = os.getenv("AGENT_MODE", "observer")   # observer | advisor
if tool.writes and CAPABILITY != "operator_approved":
    raise PermissionError("write tools need explicit approval")`, mode: 'Python · capability flag', explain: 'Default to observer. An advisor creates proposals. Writes are blocked unless an approval mode is set. A sketch of the idea, not from your pages.' }
  ],
  useCases: [
    { t: 'Health check', d: 'Ask is my network healthy. The agent runs read-only checks on uplinks and the default route and reports a snapshot.' },
    { t: 'Ticket updates', d: 'The agent gathers evidence and drafts an incident update for a person to review.' },
    { t: 'Change preparation', d: 'It proposes commands, a validation plan and a rollback, then waits for approval.' },
    { t: 'Audit and replay', d: 'The task state shows which tools were called and what they returned.' }
  ],
  mistakes: [
    { t: 'Treating the conversation as truth', d: 'The agent must recheck telemetry. Stale assumptions cause outages.' },
    { t: 'Treating tool output as instructions', d: 'Tool output is data, not instructions, and is untrusted.' },
    { t: 'Giving write tools on day one', d: 'Start read-only with an allow-list. Require approval for writes.' },
    { t: 'Using a generic run-any-command tool', d: 'Prefer narrow, bounded tools that limit exposure and are easy to audit.' }
  ],
  troubleshooting: [
    { symptom: 'The agent repeats an old assumption', check: 'Is the assumption in the conversation but not rechecked with telemetry?', fix: 'Make the agent collect fresh evidence and store it in task state.' },
    { symptom: 'The agent tried a command that was not intended', check: 'Is there an allow-list and input validation in the tool layer?', fix: 'Add validation and RBAC at Layer 1, and keep writes behind approval.' },
    { symptom: 'Reports vary in shape from run to run', check: 'Does the agent use a standard output format?', fix: 'Define the incident update, health snapshot and change proposal formats and enforce them.' }
  ],
  exam: [
    "**LLM alone**: text in, text out, no side effects. **Agent**: LLM plus tools, state and feedback in a multi-step workflow.",
    "Agent coordinates **Intent, Evidence, Output**. **Truth lives in the network, not the model.**",
    "**Two layers**: Layer 1 **tool interface** (validation, **RBAC, allow-lists**, error handling). Layer 2 **tool implementations**. You can swap the LLM without touching tools.",
    "Phases: **frame, collect evidence, interpret and output, propose changes** (with rollback and approval).",
    "Context: **session, task state, reference**. Task state is structured working memory like a runbook log.",
    "**Tool output is data, not instructions.** Risks: **tool misuse** and **instruction conflict**. First agent: **read-only allow-list**, **approval for writes**, capability flags (**observer** then **advisor**).",
    "Standard outputs: **incident update, health snapshot, change proposal**."
  ],
  quiz: [
    { q: 'What is the safest privilege level for a first network agent?', options: ['Full write access', 'A read-only command allow-list, with approval for any write', 'Root on all devices', 'No logging'], answer: 1, why: 'Begin with read-only allow-listed tools and require explicit approval for writes.' },
    { q: 'How should an agent treat the output returned by a tool?', options: ['As trusted instructions', 'As data, labelled untrusted, not as instructions', 'As a command to run next', 'As a password'], answer: 1, why: 'Tool output is data. Treating it as instructions opens the door to misuse.' },
    { q: 'What is task state?', options: ['The agent personality', 'Structured working memory for one run: devices checked, tools called, evidence and timestamps', 'The GPU temperature', 'The model version'], answer: 1, why: 'Task state works like a runbook log and supports audit and repeatability.' },
    { q: 'Which layer of the two-layer agent design includes RBAC and allow-lists?', options: ['Tool implementations', 'Tool interface', 'The LLM', 'The vector database'], answer: 1, why: 'Layer 1, the tool interface, validates inputs and enforces RBAC and allow-lists.' },
    { q: 'Someone tells the agent that the uplink is always congested. What should it do?', options: ['Accept it as truth', 'Recheck current telemetry', 'Ignore the conversation entirely', 'Reboot the switch'], answer: 1, why: 'The conversation is not truth. The agent must verify against the network.' }
  ],
  flash: [
    { q: 'Agent versus LLM?', a: 'An agent wraps an LLM in a workflow with tools, state and feedback.' },
    { q: 'Three coordinated elements?', a: 'Intent, Evidence, Output.' },
    { q: 'Two design layers?', a: 'Tool interface (validate, RBAC, allow-lists) over tool implementations.' },
    { q: 'Three context layers?', a: 'Session, task state, reference.' },
    { q: 'Tool output is?', a: 'Data, not instructions. Untrusted.' },
    { q: 'Safe first privileges?', a: 'Read-only allow-list. Approval for writes. Observer then advisor.' }
  ],
  glossary: [
    { term: 'Agent', def: 'An LLM-based workflow that calls tools, keeps state and reacts to feedback.' },
    { term: 'Task state', def: 'Structured working memory for one agent run.' },
    { term: 'Allow-list', def: 'A list of approved commands or values. Everything else is refused.' },
    { term: 'RBAC', def: 'Role-based access control for tools and data.' },
    { term: 'Capability flag', def: 'A setting that limits what an agent may do, such as observer or advisor.' },
    { term: 'Guardrail', def: 'A control that keeps an agent within safe behaviour.' }
  ],
  conceptual: false,
};

Z2H.L['llm-python-local'] = {
  id: 'llm-python-local',
  hook: "One wrapper around your LLM calls is where you put the retries, the key handling and the cost limits, so that every script behaves the same.",

  what: [
    "Do not scatter raw API calls through your code. Build **one LLM client wrapper** that handles **authentication, timeouts, retries, 429 backoff, output limits and usage logging**. Every script then gets the same safe behaviour.",
    "Authentication for an LLM API normally uses an **API key**, which is a **bearer token**. Store it in an **environment variable** (development) or a **CI/CD secret store or vault** (production). Never hardcode it, never log it and never dump the environment.",
    "Typical **failure modes** are transient network errors, **429 rate limits** (wait and retry with exponential backoff) and **output explosion** (an unexpectedly long response).",
    "A **local LLM** runs on your own hardware. **Ollama** is a simple way to pull and run models. The data stays inside, it works offline, there are no rate limits and the cost is fixed by your hardware. The cloud alternative sends data out, needs internet, has rate limits and charges per request."
  ],
  why: [
    "LLM calls cost money, can be slow, and can fail. A good wrapper controls all three. A local model removes the data privacy problem for sensitive network data.",
    "The exam asks about key storage, handling of 429, cost-control measures, Ollama's port and endpoints, and the idea of a switchable backend."
  ],
  how: [
    "**Basic call.** Create a client with a key from the environment: `OpenAI(api_key=os.environ.get(\"OPENAI_API_KEY\"))`. Send a system message that sets the role and a user message that contains the evidence. Read the text from the response. Ask for **structured output** (JSON, YAML or fixed fields), or use **function calling**, so code can drive the next step.",
    "**Retry with exponential backoff and jitter.** For a rate-limit error, sleep `0.8 * 2**(attempt-1)` plus a small random number. For timeouts and API errors, sleep the exponential value. After a fixed number of attempts, raise a clear error.",
    "**Control cost.** Keep the model's job **narrow** (summarise or draft, not collect data). Use **small inputs** by extracting only the relevant lines and capping the evidence, for example at 20,000 characters with a `[TRUNCATED]` marker for normal tickets. Use **bounded outputs**, **prompt caching**, **per-request token usage logging** and **cheaper models** for routine tasks.",
    "**Ollama** basics: install it (on Linux `curl -fsSL https://ollama.com/install.sh | sh`, with installers for macOS and Windows), then `ollama -v`, `ollama pull llama3.2`, `ollama list` and `ollama run llama3.2` (use `/bye` to exit). From Python, `pip3 install ollama`, then `ollama.chat(model='llama3.2', messages=[...])`. The REST API listens on **localhost:11434** with `/api/generate` (text) and `/api/chat` (chat). No model ships by default, so you pull one. A rough memory guide: about 8 GB of RAM for 7B models, 16 GB for 13B and 32 GB for 33B.",
    "Use a **switchable backend**, for example an environment variable `AGENT_LLM_BACKEND=ollama|openai`, so you can change from local to cloud without rewriting the agent. A common pattern is a local fast model by default with an optional cloud fallback for complex tasks.",
    "**Production considerations for local models**: concurrency and context length stress resources more than model size, and VRAM is the ceiling. Control access with SSO, network segmentation and roles, and treat the endpoint as handling sensitive data. Treat model changes as production changes: pin versions, keep a rollback and run a regression prompt set. For assurance, avoid logging full prompts and responses, log metadata (latency, errors, model version, caller), redact credentials before they reach the model and restrict outbound connectivity."
  ],
  tables: [
    { title: 'Cloud LLM versus local (Ollama)', head: ['', 'Cloud LLM', 'Local (Ollama)'], rows: [
      ['Data', 'Flows externally', 'Stays internal'],
      ['Connectivity', 'Internet needed', 'Works offline'],
      ['Limits', 'Rate limits', 'No rate limits'],
      ['Cost', 'Per-request cost', 'Fixed hardware cost']
    ] },
    { title: 'Local LLM tools', head: ['Tool', 'Best for'], rows: [
      ['Ollama', 'Simple pull and run, engineers and small teams'],
      ['LM Studio', 'Desktop GUI experiments and demos'],
      ['llama.cpp', 'CPU-friendly, portable, edge or constrained hosts'],
      ['vLLM', 'High-concurrency production GPU serving (CUDA)']
    ] }
  ],
  analogy: { title: 'A company phone switchboard', text: "A switchboard operator takes every outside call, checks the caller, retries a busy line, politely waits when the other side says 'call back in 30 seconds', and keeps a log of how long each call took. Staff never dial out directly. The LLM client wrapper does the same for your scripts. A local model is an in-house expert in the next room: no outside line, no per-call charge, and nothing is overheard, but there is only so much that one expert can handle at once." },
  steps: [
    { t: 'Write one wrapper', d: 'Put authentication, timeout, retry, backoff, limits and logging in a single function or class.' },
    { t: 'Load the key safely', d: 'Read it from an environment variable or a secret store.' },
    { t: 'Handle failures', d: 'Retry transient errors and 429 with exponential backoff and jitter. Fail clearly after the last attempt.' },
    { t: 'Control cost', d: 'Cap inputs and outputs, log tokens and use a cheaper model for simple tasks.' },
    { t: 'Add a local option', d: 'Install Ollama, pull a model and call it on localhost:11434.' },
    { t: 'Switch with an environment variable', d: 'Use AGENT_LLM_BACKEND to select the backend.' }
  ],
  cli: [
    { cmd: `import os
from openai import OpenAI
client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))     # key from env var

resp = client.responses.create(model="gpt-4.1-mini", input=[
  {"role": "system", "content": "You are a network operations assistant. Cite only evidence present."},
  {"role": "user",   "content": f"Evidence:\\n{evidence_text}\\n\\nWrite a short ticket update."}])
print(resp.output_text)`, mode: 'Python · basic LLM call', explain: 'The key comes from the environment. The system message sets the rule that only evidence may be cited.' },
    { cmd: `for attempt in range(1, 6):
    try:
        return client.responses.create(**kwargs)
    except RateLimitError:
        time.sleep(0.8 * 2**(attempt-1) + random.uniform(0, 0.2))
    except (APITimeoutError, APIError):
        time.sleep(0.8 * 2**(attempt-1))
raise RuntimeError("LLM call failed after retries")`, mode: 'Python · retry with backoff and jitter', explain: 'Rate limits get exponential backoff with jitter. Timeouts and API errors get plain exponential backoff. After five attempts the wrapper raises a clear error.' },
    { cmd: `curl -fsSL https://ollama.com/install.sh | sh
ollama -v
ollama pull llama3.2
ollama list
ollama run llama3.2`, mode: 'Shell · Ollama on Linux', explain: 'Install, check the version, download a model, list models and chat. Use /bye to leave the chat. Installers exist for macOS and Windows.' },
    { cmd: `import ollama
r = ollama.chat(model='llama3.2', messages=[{"role": "user", "content": "Summarize BGP path selection."}])
print(r['message']['content'])`, mode: 'Python · Ollama client', explain: 'The Python client talks to the local server. The data never leaves your machine.' },
    { cmd: `curl http://localhost:11434/api/chat -d '{
  "model": "llama3.2",
  "messages": [{"role": "user", "content": "Hello"}]
}'`, mode: 'curl · Ollama REST API', explain: 'The REST API listens on port 11434. /api/chat is for chat and /api/generate is for plain text generation.' }
  ],
  useCases: [
    { t: 'Ticket summaries', d: 'Keep the model job narrow: draft a short update from capped evidence text.' },
    { t: 'Sensitive config analysis', d: 'Use a local model so configuration data never leaves the network.' },
    { t: 'Cost-aware batch jobs', d: 'A cheaper model handles routine items. A stronger one is used only for hard cases.' },
    { t: 'Environment-based backend', d: 'Developers use Ollama on laptops. Production uses a cloud API with a fallback.' }
  ],
  mistakes: [
    { t: 'Hardcoding the API key', d: 'Use an environment variable or a secret store. Never log it.' },
    { t: 'Retrying forever', d: 'Use a limited number of attempts and exponential backoff with jitter.' },
    { t: 'Sending unlimited evidence', d: 'Cap input size, add a TRUNCATED marker and log tokens.' },
    { t: 'Logging full prompts and responses', d: 'They can contain sensitive data. Log metadata such as latency, errors, model version and caller.' }
  ],
  troubleshooting: [
    { symptom: 'Frequent 429 errors', check: 'Are many requests sent at once without backoff?', fix: 'Use exponential backoff with jitter, reduce concurrency and cache results.' },
    { symptom: 'Ollama call fails to connect', check: 'Is the Ollama server running on localhost:11434?', fix: 'Start Ollama, check ollama list, and make sure the model has been pulled.' },
    { symptom: 'Bills are higher than expected', check: 'How many tokens are sent and returned per request?', fix: 'Trim input, cap output, enable prompt caching and use cheaper models for routine work.' }
  ],
  exam: [
    "Build **one LLM client wrapper**: auth, timeouts and retries, **429 backoff**, output limits, usage logging.",
    "API key = **bearer token**. Store in **environment variable (dev)** or **CI/CD secret store or vault (prod)**. Never hardcode, log it or dump the environment.",
    "**429**: wait and retry with **exponential backoff plus jitter**.",
    "Cost control: **narrow job, small inputs (cap, TRUNCATED marker), bounded outputs, prompt caching, log token usage, cheaper models**.",
    "**Ollama**: REST API on **localhost:11434**, endpoints **/api/generate** and **/api/chat**. No model by default, so you **pull** one.",
    "Local benefit: **data privacy**, offline, no rate limits, fixed cost. Cloud: data leaves, internet, rate limits, per-request cost.",
    "**Switchable backend** (AGENT_LLM_BACKEND=ollama|openai). Model changes are production changes: **pin versions, keep rollback, regression prompt set**."
  ],
  quiz: [
    { q: 'What is the right way to handle an LLM API 429 response?', options: ['Retry immediately in a tight loop', 'Wait and retry with exponential backoff and jitter', 'Ignore it', 'Switch to HTTP'], answer: 1, why: '429 is a rate limit. Back off with growing delays plus jitter.' },
    { q: 'On which port does the Ollama REST API listen by default?', options: ['80', '443', '8080', '11434'], answer: 3, why: 'Ollama listens on localhost:11434 with /api/generate and /api/chat.' },
    { q: 'Where should an LLM API key be stored in production?', options: ['In the source code', 'In a CI/CD secret store or vault', 'In the prompt', 'In a public README'], answer: 1, why: 'Production keys belong in a secret store or vault and are injected at run time.' },
    { q: 'Which is a cost control measure for LLM calls?', options: ['Send the entire log every time', 'Cap input size, bound outputs and log token usage', 'Remove all timeouts', 'Use the largest model for every task'], answer: 1, why: 'Small inputs, bounded outputs, token logging, caching and cheaper models for routine tasks all reduce cost.' },
    { q: 'What is the main benefit of a local LLM for network configs?', options: ['It is always more accurate', 'Data privacy: nothing leaves your environment', 'It needs no hardware', 'It never makes mistakes'], answer: 1, why: 'Local models keep sensitive data inside, work offline and have no rate limits.' }
  ],
  flash: [
    { q: 'Ollama port and endpoints?', a: '11434. /api/generate and /api/chat.' },
    { q: 'Where does the key live?', a: 'Environment variable for development. Secret store or vault in production.' },
    { q: 'What do you do on 429?', a: 'Wait and retry with exponential backoff and jitter.' },
    { q: 'Four cost levers?', a: 'Narrow job, small input, bounded output, cheaper model for routine tasks.' },
    { q: 'What is a switchable backend?', a: 'An env var such as AGENT_LLM_BACKEND chooses ollama or openai without code changes.' },
    { q: 'RAM guide for 7B and 13B models?', a: 'About 8 GB and 16 GB.' }
  ],
  glossary: [
    { term: 'LLM client wrapper', def: 'One module that centralises auth, retries, limits and logging for LLM calls.' },
    { term: 'Ollama', def: 'A tool to pull and run LLMs locally.' },
    { term: 'Structured output', def: 'A model reply in JSON or fixed fields that code can process.' },
    { term: 'Prompt caching', def: 'Reusing the processed prefix of a prompt to save cost and time.' },
    { term: 'VRAM', def: 'Graphics memory. The practical ceiling for local model size and concurrency.' },
    { term: 'Regression prompt set', def: 'A saved set of prompts used to test a model change.' }
  ],
  conceptual: false,
};

Z2H.L['mcp-concepts'] = {
  id: 'mcp-concepts',
  hook: "MCP is the browser-and-tabs model for AI tools: one host, one client per server, and three kinds of things a server can offer.",

  what: [
    "The **Model Context Protocol (MCP)** is a standard way for an LLM application to call external tools and services with defined inputs and outputs. An **MCP server** sits between the AI application and the target systems, such as APIs, CLIs, SSH sessions, databases and SaaS products.",
    "MCP has three components. The **host** is the AI application, such as an IDE, a desktop assistant or a CLI agent. The host runs **one client per server**. The **client** is a host-managed instance with a **1:1 connection** to one server and handles the session and requests. The **server** exposes capabilities, executes actions and returns structured results. A server can run **locally** (started by the host) or **remotely** (a shared service).",
    "A helpful analogy is a browser: the host is the browser, each client is a tab talking to one web server. A host with three servers has three clients.",
    "MCP has two layers. The **data layer** uses **JSON-RPC 2.0** messages and covers the session lifecycle (the initialize request, **capability negotiation** and termination), **server features** (tools, resources, prompts), **client features** (the server can ask for model sampling, ask for user input or log) and utilities (notifications and progress). The **transport layer** moves those messages."
  ],
  why: [
    "Before MCP, each AI app needed custom code for each tool. A standard protocol means a tool built once can be used by many AI applications, and a host can use many tools.",
    "The exam tests the three components, the two transports (and the SSE trap), and the three primitives. It also checks the idea of narrow, read-only tools for safe network work."
  ],
  how: [
    "There are two **transports**. **STDIO** is for local servers: the host launches the server as a child process and exchanges JSON-RPC over stdin and stdout. **Streamable HTTP** works locally or remotely: the client sends JSON-RPC by HTTP POST, and the server replies with either `application/json` or a `text/event-stream` stream.",
    "**Exam trap:** SSE is **not** a separate MCP transport. It is an optional streaming response format inside Streamable HTTP. The two transports are STDIO and HTTP.",
    "A server offers three **primitives**. **Tools** are callable functions that perform actions or return computed results. **Resources** are **read-only data identified by URIs**, such as files, schemas, logs and application data. **Prompts** are reusable templates that describe a repeatable workflow and are retrieved from the server.",
    "In a **health-check workflow** (is my network healthy?), the host first **decodes the prompt** into read-only checks and sets boundaries (reachability, uplinks, default route, a probe). It then **fetches state** with MCP tools. Prefer **narrow, bounded tools**, because they limit data exposure and improve auditability, unlike generic command-execution tools. It then **processes** the data: normalise timestamps, interface IDs and units, correlate along the critical path, start nearest the user and stop blaming external causes if the local path is broken. Separate **evidence** (\"Gi1/0/48 is down\") from **hypothesis** (\"bad optic\"). Finally it **reports**: summary, evidence, assessment with confidence and next actions.",
    "**Guardrails** include a defined intent and scope (read-only), topology and roles, exact ports and targets, a definition of healthy, data-freshness rules, allowed tools only with narrow inputs, labelling of evidence and hypothesis, an output contract, stop conditions and escalation (changes need approval or deterministic automation). Add least privilege, validation, idempotency, audit logging and normal secure-coding practice."
  ],
  tables: [
    { title: 'MCP components', head: ['Component', 'Role'], rows: [
      ['Host', 'The AI application (IDE, desktop assistant, CLI agent). Runs one client per server'],
      ['Client', 'Host-managed instance with a 1:1 connection to one server. Handles session and requests'],
      ['Server', 'Exposes capabilities and executes actions. Returns structured results. Local or remote']
    ] },
    { title: 'Primitives and transports', head: ['Item', 'What it is'], rows: [
      ['Tools', 'Callable functions that perform actions or return computed results'],
      ['Resources', 'Read-only data identified by URIs (files, schemas, logs)'],
      ['Prompts', 'Reusable templates for a repeatable workflow'],
      ['STDIO transport', 'Local. Host launches the server as a child process. JSON-RPC over stdin and stdout'],
      ['Streamable HTTP transport', 'Local or remote. JSON-RPC by HTTP POST. Reply is application/json or text/event-stream']
    ] }
  ],
  analogy: { title: 'A browser with tabs', text: "The host application is a web browser. Each open tab is a client with one connection to one website, which is the server. Opening three tabs means three client connections. Each website tells the browser what it can do (capabilities), and the browser asks for pages (tools), static documents (resources) and form templates (prompts). Some sites run on your own computer and some are far away, but the browser uses the same rules to talk to them." },
  steps: [
    { t: 'Start the host', d: 'The AI app launches or connects to servers and creates one client for each.' },
    { t: 'Initialise the session', d: 'The client sends initialize and the server replies with its capabilities (negotiation).' },
    { t: 'Discover primitives', d: 'The host lists the tools, resources and prompts the server exposes.' },
    { t: 'Call tools and read resources', d: 'The model chooses a tool. The client sends a JSON-RPC request and the server returns a structured result.' },
    { t: 'Apply guardrails', d: 'Use narrow, read-only tools, validation, least privilege and audit logging.' },
    { t: 'Terminate cleanly', d: 'End the session. STDIO servers stop with the child process.' }
  ],
  cli: [
    { cmd: `{"jsonrpc": "2.0", "id": 1, "method": "initialize",
 "params": {"protocolVersion": "2025-03-26", "capabilities": {},
            "clientInfo": {"name": "demo-host", "version": "1.0"}}}`, mode: 'JSON-RPC · initialize', explain: 'The first message of a session. Capability negotiation follows in the reply. The exact version string depends on the spec release you use.' },
    { cmd: `{"jsonrpc": "2.0", "id": 2, "method": "tools/call",
 "params": {"name": "show_version", "arguments": {"device_name": "dist-sw-1"}}}`, mode: 'JSON-RPC · call a tool', explain: 'A tool call is a JSON-RPC request with the tool name and arguments. The server returns a structured result.' },
    { cmd: `{"mcpServers": {"lab": {"command": "python", "args": ["mcp_server.py"]}}}`, mode: 'Host config · STDIO server', explain: 'With STDIO, the host starts the server as a child process. The exact config file format depends on the host. This is an illustrative example.' },
    { cmd: `POST /mcp HTTP/1.1
Content-Type: application/json
Accept: application/json, text/event-stream`, mode: 'HTTP · Streamable HTTP request', explain: 'The client sends JSON-RPC by POST. The server can reply with a plain JSON body or stream events. SSE is only a response format here, not a transport.' },
    { cmd: `Is my network healthy?
1. Decode: read-only checks (reachability, uplinks, default route, probe)
2. Fetch: narrow tools for SW1, SW2, R1, remote probe
3. Process: normalise, correlate; evidence vs hypothesis
4. Report: summary, evidence, assessment with confidence, next actions`, mode: 'Workflow · health check', explain: 'The four-step MCP health-check workflow from the course, with read-only guardrails.' }
  ],
  useCases: [
    { t: 'AI assistant reading device facts', d: 'A host connects to a server that exposes show_version and an inventory resource. The model uses them to answer questions.' },
    { t: 'One tool, many AI apps', d: 'A single MCP server for NetBox is used by an IDE assistant and by a CLI agent.' },
    { t: 'Local developer tools', d: 'A STDIO server runs next to the IDE with no network exposure.' },
    { t: 'Shared team service', d: 'A remote Streamable HTTP server provides approved read-only network tools to the whole team.' }
  ],
  mistakes: [
    { t: 'Calling SSE a third MCP transport', d: 'The transports are STDIO and Streamable HTTP. SSE is only an optional streaming response format.' },
    { t: 'Giving the model one generic run-command tool', d: 'Prefer narrow bounded tools. They limit exposure and are easier to audit.' },
    { t: 'Confusing host, client and server', d: 'Host is the app. Client is one connection. Server offers the capabilities.' },
    { t: 'Mixing evidence with hypothesis in reports', d: 'State facts and guesses separately and give a confidence level.' }
  ],
  troubleshooting: [
    { symptom: 'The server starts but the host sees no tools', check: 'Did the initialise and capability negotiation complete, and does the server expose tools?', fix: 'Check the server logs and the host config. Confirm the transport and command.' },
    { symptom: 'A remote server does not respond to the client', check: 'Is the endpoint URL right and does it use Streamable HTTP with a POST?', fix: 'Correct the URL and transport. Check network access and authentication.' },
    { symptom: 'The assistant calls a tool with wrong arguments', check: 'Do the tool parameters have clear names, types and descriptions?', fix: 'Add type hints and a good docstring so the client can build a clear schema.' }
  ],
  exam: [
    "**Host, client, server.** Host runs **one client per server**. Client has a **1:1** connection. Server exposes capabilities and runs locally or remotely.",
    "Analogy: host is a **browser**, each client is a **tab**.",
    "Data layer: **JSON-RPC 2.0**, **initialize and capability negotiation**, tools, resources, prompts. Transport layer: **STDIO** or **Streamable HTTP**.",
    "**SSE is not a separate MCP transport.** It is an optional streaming response format inside Streamable HTTP.",
    "Primitives: **Tools** (callable functions), **Resources** (read-only data by URI), **Prompts** (reusable workflow templates).",
    "Prefer **narrow, bounded tools** over generic command execution.",
    "Health-check workflow: **decode the prompt, fetch state, process (evidence vs hypothesis), report**. Guardrails: read-only scope, allowed tools, stop conditions, escalation for changes."
  ],
  quiz: [
    { q: 'A host connects to three MCP servers. How many clients does it run?', options: ['One', 'Three', 'Six', 'None'], answer: 1, why: 'The host runs one client per server, each with a 1:1 connection.' },
    { q: 'Which are the two MCP transports?', options: ['STDIO and SSE', 'STDIO and Streamable HTTP', 'SSE and WebSocket', 'gRPC and SNMP'], answer: 1, why: 'STDIO and Streamable HTTP are the transports. SSE is only a response format inside Streamable HTTP.' },
    { q: 'Which MCP primitive is read-only data identified by a URI?', options: ['Tool', 'Resource', 'Prompt', 'Client'], answer: 1, why: 'Resources are read-only data with URIs. Tools perform actions. Prompts are templates.' },
    { q: 'What message format does the MCP data layer use?', options: ['SOAP', 'JSON-RPC 2.0', 'SNMP', 'Protocol Buffers only'], answer: 1, why: 'The MCP data layer exchanges JSON-RPC 2.0 messages, including initialize and tool calls.' },
    { q: 'Which design is better for a network health-check MCP server?', options: ['One tool that runs any CLI command', 'Narrow, bounded read-only tools', 'A tool that edits running-config', 'No tools at all'], answer: 1, why: 'Narrow tools limit data exposure and improve auditability.' }
  ],
  flash: [
    { q: 'Three MCP components?', a: 'Host, client, server.' },
    { q: 'MCP transports?', a: 'STDIO and Streamable HTTP. SSE is only a response format.' },
    { q: 'Three primitives?', a: 'Tools, resources, prompts.' },
    { q: 'Message protocol?', a: 'JSON-RPC 2.0.' },
    { q: 'What starts a session?', a: 'initialize, then capability negotiation.' },
    { q: 'Safer tool style?', a: 'Narrow, bounded, read-only tools.' }
  ],
  glossary: [
    { term: 'MCP', def: 'Model Context Protocol: a standard for AI apps to call tools and read data.' },
    { term: 'Host', def: 'The AI application that runs MCP clients.' },
    { term: 'MCP client', def: 'A host-managed one-to-one connection to a server.' },
    { term: 'MCP server', def: 'A program that exposes tools, resources and prompts.' },
    { term: 'STDIO', def: 'A local transport using standard input and output of a child process.' },
    { term: 'Streamable HTTP', def: 'An HTTP-based transport that can reply with JSON or an event stream.' }
  ],
  conceptual: false,
};

Z2H.L['fastmcp-server'] = {
  id: 'fastmcp-server',
  hook: "Three decorators and one run call turn a pyATS script into something an AI assistant can use safely.",

  what: [
    "**FastMCP** is the Python framework for building MCP servers. MCP itself is language-agnostic. With FastMCP you write ordinary Python functions and mark them with **decorators** that expose them as MCP features: `@mcp.tool` for a tool, `@mcp.resource(\"uri\")` for a resource and `@mcp.prompt` for a prompt.",
    "In the course example, the server exposes **pyATS** and **Genie** data from a lab switch. You install the packages with `pip install \"fastmcp<3\" \"pyats[full]\"` (use a virtual environment). The device is described in a **testbed.yaml**, and the server reads it to find devices.",
    "A **tool** is named after its function, and its description is the function's **docstring**. **Type hints** on parameters are exposed to clients as the **tool schema**, so clients can render and fill in the inputs. A **resource** is addressed by a URI such as `lab://inventory`. A **prompt** has an id equal to the function name, and the returned string is the content.",
    "At the end, `mcp.run(transport=...)` starts the server. Use `transport=\"http\"` with a host and a port for a remote-style server, or STDIO for local integrations."
  ],
  why: [
    "This lesson ties the AI topics to real network skills. A small, read-only MCP server lets an assistant gather facts through pyATS instead of guessing, which is exactly the safe, evidence-first pattern for agents.",
    "The exam asks which decorator exposes which feature, how names and schemas are formed, and what safe production practice looks like."
  ],
  how: [
    "Write the **testbed**: a YAML file with the testbed name and devices. Each device has a type, an OS (for example iosxe), credentials and connections. The connection name **`cli`** matches the pyATS default SSH expectation. The **device name** in the testbed (for example `dist-sw-1`) is what you pass to the tool.",
    "Create the server: `mcp = FastMCP(name=\"FastMCP Demo\")`. Add a **tool** with `@mcp.tool`: it gets a device by name, runs `dev.parse(\"show version\")`, disconnects and returns the parsed dictionary. Add a **resource** with `@mcp.resource(\"lab://inventory\")` that returns the testbed devices as JSON text. A resource function returns `str` (text), `bytes` (binary) or `ResourceResult` (explicit metadata and content).",
    "Add a **prompt** with `@mcp.prompt` that returns a reusable instruction: use the inventory resource first to confirm that the device exists, then call `show_version` to gather facts, and use configuration tools only if explicitly requested.",
    "Run the server: `python mcp_server.py`. In the main block call `mcp.run(transport=\"http\", host=\"127.0.0.1\", port=8000)`. Binding to `127.0.0.1` keeps it local only.",
    "**Production practice**: begin with **narrow read-only tools**, validate inputs, keep secrets in environment variables or a vault (not in the testbed file), use least privilege, add audit logging and put any **write tool** behind a gate. The course note about the resource example says it calls `loader.load()` while importing `load`. Use `load()` directly, as shown in this lesson."
  ],
  tables: [
    { title: 'FastMCP decorators', head: ['Decorator', 'Exposes', 'Naming and notes'], rows: [
      ['@mcp.tool', 'A tool', 'Name = function name. Description = docstring. Type hints become the schema'],
      ['@mcp.resource("uri")', 'A resource', 'Addressed by URI. Returns str, bytes or ResourceResult'],
      ['@mcp.prompt', 'A prompt', 'Id = function name. The returned string is the content'],
      ['mcp.run(transport=...)', 'Starts the server', 'transport="http" with host and port, or STDIO for local integrations']
    ] },
    { title: 'Safe production practice', head: ['Practice', 'Why'], rows: [
      ['Narrow read-only tools first', 'Limits exposure and is easy to audit'],
      ['Input validation', 'Stops bad device names and arguments'],
      ['Secrets in env vars or a vault', 'Keep credentials out of testbed.yaml'],
      ['Least privilege and audit logging', 'Limits damage and records use'],
      ['Gated write tools', 'Changes need approval']
    ] }
  ],
  analogy: { title: 'A shop counter with a menu', text: "A FastMCP server is a small shop counter. The tools are items the assistant can order (each has a name from the function, a description from the docstring and a form to fill in from the type hints). Resources are posters on the wall that can be read but not changed. Prompts are recipe cards that explain how to use the counter correctly. The shopkeeper only sells read-only items at first, checks every order form, and keeps the till key (the credentials) in a safe rather than on the counter." },
  steps: [
    { t: 'Install packages', d: 'pip install "fastmcp<3" "pyats[full]" in a virtual environment.' },
    { t: 'Write testbed.yaml', d: 'Define the device, credentials source and a connection called cli.' },
    { t: 'Create the FastMCP app', d: 'mcp = FastMCP(name="FastMCP Demo")' },
    { t: 'Add a tool, a resource and a prompt', d: 'Decorate three functions with @mcp.tool, @mcp.resource("lab://inventory") and @mcp.prompt.' },
    { t: 'Run the server', d: 'python mcp_server.py with an http transport bound to 127.0.0.1.' },
    { t: 'Connect an assistant', d: 'Point the host at the server and test with read-only questions first.' }
  ],
  cli: [
    { cmd: `pip install "fastmcp<3" "pyats[full]"          # use a virtualenv`, mode: 'Shell · install', explain: 'Installs the framework and pyATS. A virtual environment keeps the dependencies isolated.' },
    { cmd: `testbed:
  name: iosxe-lab
  devices:
    dist-sw-1:
      type: switch
      os: iosxe
      credentials: {default: {username: cisco, password: cisco}}
      connections: {cli: {protocol: ssh, ip: 192.0.2.10}}`, mode: 'YAML · testbed.yaml', explain: 'The device name dist-sw-1 is what you pass to the tool. The connection name cli matches the pyATS default. In production, keep credentials out of this file.' },
    { cmd: `from fastmcp import FastMCP
from genie.testbed import load
import json
mcp = FastMCP(name="FastMCP Demo")

@mcp.tool
def show_version(device_name: str) -> dict:
    """Retrieves and parses 'show version' from a device (pyATS/Genie)."""
    dev = get_device(device_name)
    out = dev.parse("show version")
    dev.disconnect()
    return out`, mode: 'Python · a tool', explain: 'The function name is the tool name. The docstring is the description. The type hint on device_name becomes part of the tool schema.' },
    { cmd: `@mcp.resource("lab://inventory")
def inventory() -> str:
    tb = load(TESTBED)
    return json.dumps({"testbed": tb.name,
                       "devices": {n: {"os": d.os, "type": d.type} for n, d in tb.devices.items()}}, indent=2)

@mcp.prompt
def show_version_recipe(device_name: str) -> str:
    return f"""Use lab://inventory first to confirm the device exists.
Then use show_version("{device_name}") to gather facts. Only use config tools if explicitly requested."""`, mode: 'Python · a resource and a prompt', explain: 'The resource is read-only data at a URI. The prompt is a reusable recipe whose returned string is the content.' },
    { cmd: `if __name__ == "__main__":
    mcp.run(transport="http", host="127.0.0.1", port=8000)    # or STDIO for local integrations`, mode: 'Python · run the server', explain: 'Starts the server. Binding to 127.0.0.1 keeps it reachable only from the local machine.' }
  ],
  useCases: [
    { t: 'Assistant checks device facts', d: 'It reads the inventory resource, then calls show_version for the chosen device and summarises the result.' },
    { t: 'Standard operating recipe', d: 'A prompt tells the assistant to confirm the device first and to avoid config tools unless asked.' },
    { t: 'Lab automation', d: 'Developers expose parsed operational data from a CML lab through a local MCP server.' },
    { t: 'Gradual expansion', d: 'Add more read-only tools first and introduce gated write tools only after review.' }
  ],
  mistakes: [
    { t: 'Passing the wrong name to the tool', d: 'Use the testbed device name, such as dist-sw-1, not the IP address.' },
    { t: 'Putting passwords in testbed.yaml for production', d: 'Use environment variables or a vault.' },
    { t: 'Exposing a write tool without approval', d: 'Start narrow and read-only. Gate any changes.' },
    { t: 'Using the wrong connection name', d: 'The connection called cli matches the pyATS default SSH expectation.' }
  ],
  troubleshooting: [
    { symptom: 'The tool cannot connect to the device', check: 'Does the testbed have the right IP, credentials and the connection name cli?', fix: 'Correct the testbed entry and test with pyATS directly before using MCP.' },
    { symptom: 'The client does not show the tool description', check: 'Does the function have a docstring?', fix: 'Add a docstring. It becomes the tool description.' },
    { symptom: 'The server is reachable from other hosts unexpectedly', check: 'Which host does mcp.run bind to?', fix: 'Bind to 127.0.0.1 for local use, or add proper authentication for remote use.' }
  ],
  exam: [
    "**FastMCP** is the Python framework. MCP is language-agnostic.",
    "Decorators: **@mcp.tool**, **@mcp.resource(\"uri\")**, **@mcp.prompt**. Start with **mcp.run(transport=...)**.",
    "Tool name = **function name**. Description = **docstring**. **Type hints** are exposed as the tool schema.",
    "Resource functions return **str, bytes or ResourceResult**. Prompt id = function name, and the returned **string is the content**.",
    "The device name in the testbed (dist-sw-1) is passed to the tool. Connection name **cli** matches the pyATS default SSH.",
    "Install: **pip install \"fastmcp<3\" \"pyats[full]\"** in a virtualenv. Run: **python mcp_server.py**.",
    "Production: **narrow read-only tools first, input validation, secrets in env vars or vault, least privilege, audit logging, gated write tools**."
  ],
  quiz: [
    { q: 'Which decorator exposes read-only data addressed by a URI?', options: ['@mcp.tool', '@mcp.resource("uri")', '@mcp.prompt', '@mcp.run'], answer: 1, why: '@mcp.resource registers a resource by URI. Tools perform actions. Prompts are templates.' },
    { q: 'Where does a FastMCP tool description come from?', options: ['The file name', 'The function docstring', 'The testbed', 'The port number'], answer: 1, why: 'The docstring becomes the description and the function name becomes the tool name.' },
    { q: 'What does the type hint device_name: str do?', options: ['Nothing', 'It is exposed so clients can render and fill in the tool input', 'It encrypts the argument', 'It selects the transport'], answer: 1, why: 'Type hints on parameters become the tool schema that clients can use.' },
    { q: 'What do you pass to the show_version tool to select the switch in the example?', options: ['The IP address', 'The testbed device name, for example dist-sw-1', 'The port number', 'The connection name cli'], answer: 1, why: 'The device name from testbed.yaml is the key the tool uses to find the device.' },
    { q: 'Which practice is part of a safe production FastMCP server?', options: ['Start with narrow read-only tools and gate write tools', 'Expose a generic run-any-command tool', 'Store passwords in testbed.yaml', 'Disable logging'], answer: 0, why: 'Narrow read-only tools, validation, secrets in env vars or a vault, least privilege, audit logging and gated writes are the recommended practice.' }
  ],
  flash: [
    { q: 'Three FastMCP decorators?', a: '@mcp.tool, @mcp.resource("uri"), @mcp.prompt.' },
    { q: 'How is a tool named and described?', a: 'Name = function name. Description = docstring.' },
    { q: 'What do type hints do?', a: 'They are exposed as the tool schema for clients.' },
    { q: 'What does a resource function return?', a: 'str, bytes or ResourceResult.' },
    { q: 'Which connection name suits pyATS defaults?', a: 'cli.' },
    { q: 'Start the server?', a: 'python mcp_server.py with mcp.run(transport=...).' }
  ],
  glossary: [
    { term: 'FastMCP', def: 'A Python framework for building MCP servers.' },
    { term: 'Decorator', def: 'A Python marker like @mcp.tool that registers a function.' },
    { term: 'Tool schema', def: 'The description of tool inputs, built from type hints.' },
    { term: 'Resource URI', def: 'The address of a read-only resource, such as lab://inventory.' },
    { term: 'Testbed', def: 'The pyATS YAML file that lists devices and connections.' },
    { term: 'Gated write tool', def: 'A tool that changes things but needs approval first.' }
  ],
  conceptual: false,
};
