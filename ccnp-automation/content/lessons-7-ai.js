/* Module 7, part 1: LLMs, prompting, AI-written code, RAG (blueprint 4.1, 4.2, 4.5). Source: Guide 4 sections 1 to 5. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['llm-fundamentals'] = {
  id: 'llm-fundamentals',
  hook: "An LLM is a very good guesser of the next word, which makes it great at drafting and dangerous as a calculator.",

  what: [
    "Network automation has used **rule-based AI** for years. **Intent-based networking** (Catalyst Center, SD-Access) is deterministic: the same intent gives the same configuration, and it can tell you which rule fired. A **large language model (LLM)** is different. It **predicts** a configuration from patterns it learned. That makes it flexible, but it cannot reliably explain why it chose a command.",
    "\"Large\" means billions of **parameters**, massive **training data** and heavy **compute**. LLMs are **pattern-recognition and next-text prediction** systems. They work on **tokens** (words, word parts or characters) inside a **context window**, which is the amount of text the model can consider at once. As a rule of thumb, 100 tokens are about 75 words.",
    "Models are built in three **training phases**: **pre-training** (learn language and code patterns), **fine-tuning** (learn instructions, dialogue or a domain such as networking) and **alignment** (be helpful, honest and harmless). Most engineers use pre-trained models and never train one. Examples named in the course are GPT-based models, Claude, Gemini, Llama, Mistral, Phi, DeepSeek and Qwen.",
    "You can run a model through a **cloud API** or **on-premises** (local). The choice depends on data sensitivity, cost, performance and the task."
  ],
  why: [
    "You need to know what an LLM is good at, so you use it where it adds value, and what it is bad at, so you never trust it blindly. Network work has strict correctness needs, such as IP arithmetic and exact syntax.",
    "The exam asks you to separate strengths from weaknesses, to define key terms and to choose between cloud and local models for a scenario."
  ],
  how: [
    "**Strengths**: understanding natural language, generating text and code, transforming formats, analysing logs, writing documentation, reviewing code, generating API calls, and translating configuration between platforms (for example IOS to Junos or EOS, which is high value and lower risk).",
    "**Weaknesses**: precise maths such as subnetting, real-time state (the model does not know what is on your network now), deterministic logic and guaranteed correctness. LLMs **hallucinate**, which means they produce confident but false or invented output because they predict plausible text, not verified truth.",
    "**Cloud API**: no infrastructure to run, the strongest models, automatic updates and high availability. Drawbacks: your data leaves your environment, you pay per token, you face rate limits and you depend on the internet. **On-premises or local**: complete data privacy, works offline and has no per-request cost. Drawbacks: you buy and maintain hardware, you update it yourself, and the models are smaller.",
    "To choose a model, weigh: **task complexity, context requirements, response time, cost, data sensitivity and integration needs**. Configs, credentials and proprietary logic are sensitive and point toward on-premises models.",
    "A practical rule: use the LLM for language and drafting, and use deterministic code or tools for anything that must be exactly right."
  ],
  tables: [
    { title: 'Strengths and weaknesses', head: ['Strong at', 'Weak at'], rows: [
      ['Understanding natural language, text and code generation', 'Precise math, such as subnetting'],
      ['Format transformation, log analysis, documentation', 'Real-time state of your network'],
      ['Code review, API-call generation', 'Deterministic logic'],
      ['Config translation (IOS to Junos or EOS)', 'Guaranteed correctness. They hallucinate']
    ] },
    { title: 'Cloud API versus on-premises', head: ['', 'Cloud API', 'On-premises or local'], rows: [
      ['Pros', 'No infrastructure, strongest models, automatic updates, high availability', 'Complete data privacy, offline, no per-request cost'],
      ['Cons', 'Data leaves your environment, per-token cost, rate limits, internet dependency', 'Hardware investment, you maintain and update, smaller models']
    ] }
  ],
  analogy: { title: 'A very well-read intern', text: "Imagine an intern who has read almost everything ever published about networking. Ask them to summarise a log, draft a runbook or translate a config to another vendor, and they will do it quickly and well. Ask them to compute a subnet in their head and they will confidently give you an answer that might be wrong, because they remember patterns rather than doing arithmetic. They also cannot see your network right now, only what you tell them. So you check their work on anything that matters." },
  steps: [
    { t: 'Describe the task', d: 'Is it language work (summary, draft, translate) or exact logic (maths, state)?' },
    { t: 'Match the task to strengths', d: 'Use the LLM for drafting and analysis. Use code and tools for exact logic and live state.' },
    { t: 'Check data sensitivity', d: 'Configs, credentials and proprietary logic point to a local model or careful redaction.' },
    { t: 'Choose the deployment', d: 'Cloud for strongest models and no hardware. Local for privacy, offline use and no per-request cost.' },
    { t: 'Keep context small', d: 'Send only the relevant lines. Mind the context window and the cost.' },
    { t: 'Verify the result', d: 'Treat outputs as drafts. Test and review before using them.' }
  ],
  cli: [
    { cmd: `Persona: You are a senior network engineer.
Task: Summarise this log in three bullet points and name the likely root cause.
Constraint: Plain text, under 80 words.`, mode: 'Prompt · a good use of an LLM', explain: 'Log analysis and summarising are strengths. The prompt gives a role, a task and limits.' },
    { cmd: `Translate this IOS interface configuration to Junos syntax.
Keep the same IP addresses and descriptions.`, mode: 'Prompt · config translation', explain: 'Translation between platforms is high value and lower risk, as long as you review the result and test it in a lab.' },
    { cmd: `import ipaddress
print(ipaddress.ip_network("10.50.0.0/24").num_addresses)`, mode: 'Python · let code do the maths', explain: 'For exact numbers, ask for code that computes the answer. LLMs guess at binary arithmetic.' },
    { cmd: `# rough token estimate: 100 tokens is about 75 words
words = 1500
print(int(words / 0.75), "tokens (approx)")`, mode: 'Python · token rule of thumb', explain: 'A quick estimate to see whether a document will fit in the context window. Real counts depend on the model tokenizer.' },
    { cmd: `AGENT_LLM_BACKEND=ollama   # local model: private, offline
AGENT_LLM_BACKEND=openai   # cloud API: strongest, data leaves the site`, mode: 'Environment · choose a backend', explain: 'A switchable backend lets you pick local or cloud without rewriting the application.' }
  ],
  useCases: [
    { t: 'Summarise noisy logs', d: 'Feed the relevant lines and ask for a short summary and probable cause. Verify before acting.' },
    { t: 'Draft documentation', d: 'Generate a first version of a runbook from a config and a few notes.' },
    { t: 'Translate configuration', d: 'Convert IOS configs to another vendor syntax for a migration plan, then test in a lab.' },
    { t: 'Privacy-sensitive analysis', d: 'Use a local model to analyse configs that must not leave the company network.' }
  ],
  mistakes: [
    { t: 'Asking an LLM to do subnet math', d: 'LLMs guess at binary arithmetic. Ask for code that computes it.' },
    { t: 'Believing an LLM knows your current network', d: 'It has no live state. Give it evidence from tools or a RAG system.' },
    { t: 'Treating confident output as correct', d: 'Hallucinations sound certain. Verify.' },
    { t: 'Pasting raw configs into a cloud service', d: 'Data leaves your environment. Redact secrets or use a local model.' }
  ],
  troubleshooting: [
    { symptom: 'The model gives a different answer each time for the same prompt', check: 'Is the task deterministic by nature, such as maths or exact syntax?', fix: 'Move that part to code. Use the LLM only for the language part.' },
    { symptom: 'The model ignores the end of a long prompt', check: 'Did the input exceed the context window?', fix: 'Send only relevant lines, or use retrieval to supply the needed context.' },
    { symptom: 'A cloud model is blocked by policy', check: 'Does the data include configs, credentials or proprietary logic?', fix: 'Use an on-premises model, or redact the data first.' }
  ],
  exam: [
    "Intent-based networking is **deterministic and explainable**. An LLM **predicts** from patterns and cannot reliably explain its choice.",
    "LLMs are **next-text prediction** systems working on **tokens** inside a **context window**. **100 tokens is about 75 words.**",
    "Training phases: **pre-training, fine-tuning, alignment**. Most engineers use pre-trained models.",
    "Strong: language, code generation, log analysis, documentation, **config translation**. Weak: **precise math (subnetting), real-time state, deterministic logic, guaranteed correctness**.",
    "**Hallucination** = confident, false or invented output.",
    "Cloud: strongest models, no infrastructure, but **data leaves your environment**, per-token cost, rate limits. Local: **data privacy**, offline, no per-request cost, but hardware and smaller models.",
    "Selection factors: **task complexity, context requirements, response time, cost, data sensitivity, integration needs**."
  ],
  quiz: [
    { q: 'Which task is an LLM least reliable at?', options: ['Summarising a log', 'Computing subnet boundaries in binary', 'Drafting documentation', 'Translating a config between vendors'], answer: 1, why: 'LLMs guess at precise arithmetic. Ask for code that computes it instead.' },
    { q: 'What is a hallucination?', options: ['A network outage', 'Confident but false or invented output from a model', 'A kind of token', 'A fine-tuning method'], answer: 1, why: 'The model predicts plausible text, not verified truth, so it can state invented facts with confidence.' },
    { q: 'Config text with credentials must stay inside the company. Which deployment fits?', options: ['A public cloud API with raw configs', 'An on-premises or local model', 'A browser extension', 'Email'], answer: 1, why: 'Data sensitivity points to an on-premises model. Cloud APIs send data out of your environment.' },
    { q: 'About how many words are 100 tokens?', options: ['10', '75', '500', '1000'], answer: 1, why: 'A common rule of thumb is that 100 tokens are about 75 words.' },
    { q: 'What is the difference between intent-based networking and an LLM?', options: ['They are identical', 'Intent-based networking is deterministic, an LLM predicts from learned patterns', 'LLMs are always more accurate', 'Intent-based networking uses no rules'], answer: 1, why: 'Intent-based systems give the same output for the same intent and can say which rule fired. An LLM predicts and cannot reliably explain why.' }
  ],
  flash: [
    { q: 'What is a token?', a: 'A word, word part or character that the model processes.' },
    { q: 'What is a context window?', a: 'The amount of text the model can consider at once.' },
    { q: 'Three training phases?', a: 'Pre-training, fine-tuning, alignment.' },
    { q: 'What do LLMs do badly?', a: 'Precise math, real-time state, deterministic logic, guaranteed correctness.' },
    { q: 'Cloud versus local in one line?', a: 'Cloud: strongest models, data leaves. Local: private, offline, smaller models.' },
    { q: 'What is hallucination?', a: 'Confident false or invented output.' }
  ],
  glossary: [
    { term: 'LLM', def: 'Large language model: a very large model that predicts text.' },
    { term: 'Token', def: 'The unit of text a model reads and writes.' },
    { term: 'Context window', def: 'The maximum amount of text a model can consider in one request.' },
    { term: 'Hallucination', def: 'Confident output that is false or invented.' },
    { term: 'Fine-tuning', def: 'Further training on instructions or domain data.' },
    { term: 'Parameters', def: 'The learned numbers inside a model. Large models have billions.' }
  ],
  conceptual: false,
};

Z2H.L['prompt-engineering'] = {
  id: 'prompt-engineering',
  hook: "Four letters, PCTC, turn a vague request into a prompt that works, and the exam wants you to know when to add examples, reasoning or a chain.",

  what: [
    "**Prompt engineering** is the skill of writing requests so that an LLM gives useful, reliable output. The **PCTC framework** is a simple recipe: **P**ersona (the role and level you want the model to take), **C**ontext (the environment, configuration and symptoms), **T**ask (the specific deliverable) and **C**onstraint (format, length and approach). Not every prompt needs equal weight on all four parts.",
    "Four techniques build on PCTC. **Zero-shot** gives the query only, with no examples. **Few-shot** adds one or more input and output examples. **Chain-of-Thought (CoT)** asks the model to think step by step in **one prompt**, and it shows its reasoning. **Prompt chaining** uses **several prompts**, where each output feeds the next, for example extract, then analyse, then remediate.",
    "Keep **reusable templates** for common tasks such as troubleshooting, config review, documentation and log analysis, so results stay consistent."
  ],
  why: [
    "A clear prompt saves time and reduces wrong answers. Choosing the right technique also controls cost, because CoT and chaining use more tokens and add latency.",
    "The exam's favourite trap is **CoT versus chaining**: one prompt that reasons step by step versus several sequential prompts. You also need to know when each technique is the best fit."
  ],
  how: [
    "Start with PCTC. A short example: Persona, \"You are a CCNP-level network engineer\". Context, \"Branch router, OSPF neighbour stuck in EXSTART, MTU on the link is 1500 on one side and 9000 on the other\". Task, \"Find the likely cause and suggest checks\". Constraint, \"Return a numbered list, no more than 5 items\".",
    "Use **zero-shot** when you need a standard format (JSON, CSV, markdown) or a factual answer and there are no organisation conventions. Use **few-shot** when you need a consistent format, you have organisation conventions, the task is ambiguous or zero-shot gave inconsistent results.",
    "Use **CoT** for troubleshooting, config analysis and root cause, where reasoning matters. It costs more tokens and time, so do not use it for simple lookups or high-volume automation.",
    "Use **prompt chaining** when there are distinct steps, when you need to debug each stage, or when different steps need different techniques. The price is more latency and token cost. The big benefit: you can inspect the **intermediate output** to find which step failed.",
    "Remember the contrast: **CoT is one prompt that reasons. Chaining is several linked prompts.** If a chained process gives a wrong answer, check each step's output in order."
  ],
  tables: [
    { title: 'Prompting techniques', head: ['Technique', 'What it is', 'Use when'], rows: [
      ['Zero-shot', 'Query only, no examples', 'Standard format (JSON, CSV, markdown), factual, no organisation conventions'],
      ['Few-shot', 'One or more input and output examples', 'Need consistent format or conventions, ambiguous task, zero-shot was inconsistent'],
      ['Chain-of-Thought', 'One prompt: think step by step, the model shows reasoning', 'Troubleshooting, config analysis, root cause. Costs more tokens and latency. Not for simple lookups or high-volume automation'],
      ['Prompt chaining', 'Several prompts, each output feeds the next', 'Distinct steps, need to debug each stage, different techniques per step. More latency and token cost']
    ] },
    { title: 'PCTC parts', head: ['Letter', 'Part', 'Example'], rows: [
      ['P', 'Persona', 'You are a senior network engineer'],
      ['C', 'Context', 'Environment, config, symptoms'],
      ['T', 'Task', 'Find the likely root cause'],
      ['C', 'Constraint', 'Numbered list, under 80 words, JSON only']
    ] }
  ],
  analogy: { title: 'Briefing a contractor', text: "A good brief to a contractor says who they are working as (persona), what the site looks like (context), what exactly must be built (task) and what rules apply (constraint). A sample of previous work is a few-shot example. Asking them to explain their reasoning aloud as they work is chain-of-thought. Splitting the job into survey, design and build, and checking each deliverable before the next starts, is prompt chaining. If the final building is wrong, you look at the survey and design deliverables to see where it went off track." },
  steps: [
    { t: 'Write the persona', d: 'Say who the model is and the level of detail you want.' },
    { t: 'Add the context', d: 'Include the environment, symptoms and any relevant configuration. Redact secrets.' },
    { t: 'State the task', d: 'Ask for one clear deliverable.' },
    { t: 'Add constraints', d: 'Specify the format, length and approach.' },
    { t: 'Choose a technique', d: 'Zero-shot, few-shot, CoT or chaining, based on the task.' },
    { t: 'Save a template', d: 'Keep working prompts for repeat use.' }
  ],
  cli: [
    { cmd: `Persona: You are a senior network engineer.
Context: Branch router R1, OSPF neighbour stuck in EXSTART. Link MTU is 1500 on R1 and 9000 on R2.
Task: Identify the most likely cause and list the checks to confirm it.
Constraint: Numbered list, maximum five items, no config changes.`, mode: 'Prompt · PCTC', explain: 'A complete PCTC prompt. Each part narrows what the model should produce.' },
    { cmd: `Convert each log line to JSON.
Example input:  Gi0/1 is down, line protocol is down
Example output: {"interface": "Gi0/1", "status": "down", "protocol": "down"}
Now convert: Gi0/2 is up, line protocol is up`, mode: 'Prompt · few-shot', explain: 'One example fixes the output format. Few-shot is useful when zero-shot results are inconsistent.' },
    { cmd: `Diagnose why this BGP session is flapping. Think step by step,
show your reasoning, then give the most likely cause.`, mode: 'Prompt · chain-of-thought', explain: 'One prompt. The model shows its reasoning in the same reply. Good for root cause analysis, at the cost of extra tokens.' },
    { cmd: `Step 1: Extract all interface errors from this log as a table.
Step 2: Using that table, decide which interface is most likely faulty.
Step 3: Using that decision, propose the safest fix and a rollback.`, mode: 'Prompt · chaining (three prompts)', explain: 'Each step is a separate prompt. The output of step 1 is the input of step 2, and so on. You can inspect each output.' },
    { cmd: `Fix this script. Think step by step.
Code:
<code here>
Traceback:
<traceback here>
Input line that crashed it:
<line here>`, mode: 'Prompt · fix-it template', explain: 'The debugging prompt gives code, traceback and the failing input and asks for step-by-step reasoning.' }
  ],
  useCases: [
    { t: 'Standard daily log summary', d: 'A saved few-shot template makes every summary look the same.' },
    { t: 'Root cause for a flapping link', d: 'CoT prompt asks the model to reason step by step over the symptoms and evidence.' },
    { t: 'Ticket automation', d: 'A chain extracts facts, classifies the issue and drafts the ticket update. Each step is logged.' },
    { t: 'Fast JSON output', d: 'Zero-shot with a clear format constraint is enough for a well known JSON schema.' }
  ],
  mistakes: [
    { t: 'Mixing up CoT and chaining', d: 'CoT is one prompt that reasons. Chaining is several sequential prompts.' },
    { t: 'Using CoT for every call', d: 'It costs more tokens and latency. Skip it for simple lookups and high-volume automation.' },
    { t: 'Leaving out the constraint', d: 'Without a format or length limit the answer can be long and hard to parse.' },
    { t: 'Sending secrets in the context', d: 'Redact passwords, public IPs and SNMP strings first.' }
  ],
  troubleshooting: [
    { symptom: 'The output format changes between runs', check: 'Is the prompt zero-shot with no examples?', fix: 'Switch to few-shot with one or two examples of the exact format.' },
    { symptom: 'A long multi-part task gives a wrong final answer', check: 'Was everything done in one prompt?', fix: 'Split it into a chain and inspect each intermediate output to find the failing step.' },
    { symptom: 'The answer is shallow on a hard problem', check: 'Did you ask the model to reason?', fix: 'Add think step by step (CoT) and give more context.' }
  ],
  exam: [
    "**PCTC = Persona, Context, Task, Constraint.**",
    "**Zero-shot**: no examples. **Few-shot**: examples, for consistent format or conventions.",
    "**Chain-of-Thought**: **one prompt**, think step by step. Best for troubleshooting, config analysis, root cause. More tokens and latency.",
    "**Prompt chaining**: **several prompts**, each output feeds the next (extract, analyse, remediate). Lets you **inspect intermediate output**.",
    "**CoT = one prompt that reasons. Chaining = several sequential prompts.**",
    "Keep **reusable templates** for troubleshooting, config review, documentation and log analysis.",
    "Do not use CoT for simple lookups or high-volume automation."
  ],
  quiz: [
    { q: 'What does PCTC stand for?', options: ['Prompt, Code, Test, Check', 'Persona, Context, Task, Constraint', 'Parse, Compile, Test, Commit', 'Protocol, Config, Topology, Command'], answer: 1, why: 'PCTC is Persona, Context, Task, Constraint: who the model is, what situation it is in, what to produce and which limits apply.' },
    { q: 'Which technique uses several sequential prompts so you can inspect each intermediate result?', options: ['Zero-shot', 'Few-shot', 'Chain-of-Thought', 'Prompt chaining'], answer: 3, why: 'Prompt chaining splits work into linked prompts. CoT is a single prompt that shows reasoning.' },
    { q: 'Zero-shot output keeps changing format. What is the best fix?', options: ['Few-shot with examples of the exact format', 'A longer persona only', 'Use a smaller model', 'Remove the constraint'], answer: 0, why: 'Few-shot examples teach the model the exact format and make results more consistent.' },
    { q: 'When is Chain-of-Thought a poor choice?', options: ['Root cause analysis', 'Troubleshooting a flapping link', 'A simple lookup or high-volume automation', 'Config analysis'], answer: 2, why: 'CoT costs tokens and latency. It is not worth it for simple, high-volume calls.' },
    { q: 'You need extract, analyse and remediate steps, and want to debug each. Which technique fits?', options: ['Prompt chaining', 'Zero-shot', 'Few-shot', 'Fine-tuning'], answer: 0, why: 'Chaining lets you inspect intermediate outputs and use different techniques for each step.' }
  ],
  flash: [
    { q: 'PCTC?', a: 'Persona, Context, Task, Constraint.' },
    { q: 'Few-shot means?', a: 'The prompt includes input and output examples.' },
    { q: 'CoT versus chaining?', a: 'CoT is one prompt with reasoning. Chaining is several linked prompts.' },
    { q: 'Downside of CoT and chaining?', a: 'More tokens and latency.' },
    { q: 'Why chain?', a: 'You can inspect each step to see where a failure happened.' },
    { q: 'Why keep templates?', a: 'Consistent results for common tasks such as troubleshooting and log analysis.' }
  ],
  glossary: [
    { term: 'Prompt', def: 'The input text you give to a model.' },
    { term: 'PCTC', def: 'Persona, Context, Task, Constraint: a framework for prompts.' },
    { term: 'Zero-shot', def: 'A prompt with no examples.' },
    { term: 'Few-shot', def: 'A prompt with one or more worked examples.' },
    { term: 'Chain-of-Thought', def: 'A prompt that asks the model to reason step by step.' },
    { term: 'Prompt chaining', def: 'Linking several prompts so each output feeds the next.' }
  ],
  conceptual: false,
};

Z2H.L['ai-code-risks'] = {
  id: 'ai-code-risks',
  hook: "Treat AI-written code like a pull request from a confident junior developer: useful, fast, and never merged without testing.",

  what: [
    "**AI-assisted coding** means using an LLM to draft scripts, parsers and templates. The recommended mindset is to treat the LLM like a **junior developer**. Prompt engineering focuses on the request. The iterative workflow focuses on the result.",
    "The **iterative loop** has five steps: **Generate** (with a complete PCTC prompt), **Test** (in a lab or on a mock dataset), **Analyse** why it failed, **Refine** (give the failure back as feedback) and **Repeat**.",
    "Two jobs suit AI well. As a **translation layer for reading state**, it writes parsers that turn CLI text into structured data (TextFSM, TTP, Genie). As a **translation layer for writing config**, it writes Jinja2 templates that turn structured data into CLI.",
    "AI code has specific **risks**: hallucinated or wrong logic, credential leakage, command injection, supply-chain problems (including **typosquatting**), insufficient testing and copyright concerns."
  ],
  why: [
    "Generated code can look right and still be wrong in a subtle way, for example a function that does not exist or a constant that is a bad assumption. In network automation a small error can touch many devices.",
    "The exam asks you to match a risk to its mitigation, and tests the subnetting trap: ask for code that computes the answer, not the answer."
  ],
  how: [
    "**Protect your data first.** Before pasting configurations into an LLM, replace passwords and secrets with `******`, public IP addresses with `x.x.x.x`, and remove SNMP strings and user hashes.",
    "**The subnetting trap**: LLMs guess at binary arithmetic, even with chain-of-thought. Ask for code, not the answer. For example, `ipaddress.ip_network(\"10.50.0.0/24\").subnets(new_prefix=26)` gives deterministic, verifiable results. This applies to IP maths, VLAN generation, bandwidth conversion, timers and any deterministic logic.",
    "For parsing, give the model **few-shot examples with edge cases**, such as wrapped long host names in `show cdp neighbors detail`, which a TextFSM `Next` transition handles. For writing config, use Jinja2 loops over structured data. For debugging, use a **fix-it prompt** with the code, the traceback and the input line that crashed it, and ask for step-by-step reasoning.",
    "**Hallucination and logic errors** include non-existent APIs (for example `from netmiko import validate_credentials`), wrong parameter order, mixed library versions, outdated patterns, incomplete error handling and wrong constants (such as assuming an OSPF reference bandwidth of 100 Mbps, dividing by zero, or no cost cap). **Mitigate** by verifying every call against the documentation, writing edge-case tests, testing on the real device models and firmware, getting expert review and rolling out gradually.",
    "**Credential leakage** (hardcoded passwords, logging connection dictionaries, committing secrets) is mitigated with environment variables or a vault, log sanitising, never committing secrets, and by checking the output yourself. **Command injection** (for example `f\"show interface {interface_name}\"` with user input) is mitigated by validating and allow-listing all inputs.",
    "**Supply chain** risk: vulnerable libraries, **typosquatting** (for example `netmico` instead of `netmiko`), unmaintained packages, version conflicts, transitive dependencies, HTTP instead of HTTPS and no TLS verification. Mitigate by **pinning versions** in `requirements.txt`, using **`pip-audit`**, and using HTTPS with certificate verification. **Insufficient testing** needs unit, integration, security and performance tests, more rigorous than for hand-written code. Other points: **copyright** issues can arise from reproduced patterns, and ownership and licensing of AI-generated code depends on the provider's terms and jurisdiction (general knowledge: check vendor terms and your organisation's policy). Critical systems that need absolute correctness (safety, specialised protocols, regulatory compliance) need manual implementation or extreme caution. Prompt injection is not named in the course pages. The closest guidance is to treat tool outputs as data, not instructions."
  ],
  tables: [
    { title: 'Risks and mitigations', head: ['Risk', 'Examples', 'Mitigation'], rows: [
      ['Hallucination or logic errors', 'Non-existent APIs, wrong parameter order, outdated patterns, wrong constants', 'Verify every call against the docs, edge-case tests, test on real models and firmware, expert review, incremental rollout'],
      ['Credential leakage', 'Hardcoded passwords, logged connection dicts, secrets in Git', 'Environment variables or vault, sanitise logs, never commit secrets'],
      ['Command injection', 'f"show interface {interface_name}" with user input', 'Validate and allow-list all inputs'],
      ['Supply chain', 'Vulnerable libs, typosquatting (netmico), unmaintained packages, HTTP, no TLS verification', 'Pin versions, pip-audit, HTTPS with certificate verification'],
      ['Insufficient testing', 'Plausible but wrong code, happy path only', 'Unit, integration, security and performance tests. More rigorous than hand-written code']
    ] },
    { title: 'What to redact before pasting into an LLM', head: ['Replace', 'With'], rows: [
      ['Passwords and secrets', '******'],
      ['Public IP addresses', 'x.x.x.x'],
      ['SNMP strings and user hashes', 'Remove them']
    ] }
  ],
  analogy: { title: 'A fast, confident apprentice', text: "A new apprentice can write a first draft of a wiring plan in minutes, and it often looks professional. But apprentices sometimes use a part that does not exist in the catalogue, forget a safety rule, or copy a design from somewhere without checking the licence. A good supervisor never signs off on the first draft. They test it on a bench, ask what went wrong when it fails, and tell the apprentice exactly what to change, then repeat. That is the generate, test, analyse, refine loop." },
  steps: [
    { t: 'Redact the input', d: 'Replace secrets, public IPs and SNMP strings before you paste anything.' },
    { t: 'Write a full PCTC prompt', d: 'Be specific about the library, version and the edge cases.' },
    { t: 'Generate the code', d: 'Treat the result as a draft from a junior developer.' },
    { t: 'Test in a lab', d: 'Run it on a mock dataset or lab devices before production.' },
    { t: 'Analyse failures and refine', d: 'Send the code, traceback and failing input back to the model.' },
    { t: 'Review and pin dependencies', d: 'Verify package names, pin versions in requirements.txt and run pip-audit.' }
  ],
  cli: [
    { cmd: `import ipaddress
subnets = list(ipaddress.ip_network("10.50.0.0/24").subnets(new_prefix=26))
print(subnets[2])    # 10.50.0.128/26  - deterministic, verifiable`, mode: 'Python · the subnetting fix', explain: 'Ask the model for this kind of code, not for the answer. The result is computed exactly and anyone can verify it.' },
    { cmd: `{% for vlan in vlans %}
vlan {{ vlan.id }}
 name {{ vlan.name }}
 state {{ vlan.state | default('active') }}
{% endfor %}`, mode: 'Jinja2 · write config from data', explain: 'Structured data in, CLI out. LLMs are good at drafting templates like this, which you then test.' },
    { cmd: `pip install pip-audit
pip-audit -r requirements.txt`, mode: 'Shell · dependency audit', explain: 'Scans pinned dependencies for known vulnerabilities. Use it with pinned versions to defend against supply chain risk.' },
    { cmd: `netmiko==4.4.0
requests==2.32.3`, mode: 'requirements.txt · pin versions', explain: 'Pinned versions prevent surprise upgrades. Verify the package names, because typosquatted names such as netmico are malicious.' },
    { cmd: `# unsafe: command injection
cmd = f"show interface {interface_name}"
# safer: allow-list first
if interface_name not in APPROVED_INTERFACES:
    raise ValueError("interface not allowed")
cmd = f"show interface {interface_name}"`, mode: 'Python · injection risk', explain: 'Never build commands from unvalidated input. An allow-list blocks input like Gi0/1; reload.' }
  ],
  useCases: [
    { t: 'First draft of a parser', d: 'Give the model a CLI sample with edge cases and ask for a TextFSM template, then test it against many outputs.' },
    { t: 'Config template for VLANs', d: 'Generate a Jinja2 loop from structured data, then render and review the output.' },
    { t: 'Debug a failing script', d: 'Paste code, traceback and the failing line with a step-by-step request.' },
    { t: 'Checking a generated import', d: 'Look up each function in the documentation before you run the code.' }
  ],
  mistakes: [
    { t: 'Trusting a function name because it sounds right', d: 'Hallucinated APIs such as netmiko.validate_credentials do not exist. Check the docs.' },
    { t: 'Asking the model for the answer to a maths problem', d: 'Ask for code that computes it.' },
    { t: 'Installing a package from a typo', d: 'netmico is a typosquat of netmiko. Verify names and pin versions.' },
    { t: 'Testing only the happy path', d: 'AI code that looks right may fail on edge cases such as zero division or missing fields.' }
  ],
  troubleshooting: [
    { symptom: 'ImportError for a function the model suggested', check: 'Does that function exist in the library version you installed?', fix: 'Check the docs and release notes. Ask the model again with the exact version and the documented API.' },
    { symptom: 'Script works on one device model and fails on another', check: 'Was it tested on the real models and firmware?', fix: 'Test on each model. Add edge-case handling and rerun the generate, test, analyse loop.' },
    { symptom: 'A password appears in application logs', check: 'Does the code log a connection dictionary?', fix: 'Remove it, log a safe subset, add a masking filter and rotate the credential.' }
  ],
  exam: [
    "Treat the LLM like a **junior developer**. Loop: **Generate, Test, Analyse, Refine, Repeat.**",
    "Before pasting configs: replace passwords with a mask such as six asterisks, public IPs with **x.x.x.x**, and remove **SNMP strings and user hashes**.",
    "**Subnetting trap**: ask for **code** (the ipaddress module), **not the answer**. Applies to any deterministic logic.",
    "Risks: **hallucination, credential leakage, command injection, supply chain (typosquatting), insufficient testing**, copyright.",
    "Mitigations: **verify against docs, tests, real firmware, review**; **env vars or vault**; **validate and allow-list inputs**; **pin versions, pip-audit, HTTPS with verification**.",
    "Parsers (**TextFSM, TTP, Genie**) read state. **Jinja2** writes config. Use **few-shot** with edge cases for parsers.",
    "**Fix-it prompt**: code snippet, traceback and the input line that crashed, with step-by-step reasoning."
  ],
  quiz: [
    { q: 'You need the third /26 subnet from 10.50.0.0/24. What is the best way to use an LLM?', options: ['Ask for the answer directly', 'Ask for Python using the ipaddress module that computes it', 'Ask it to guess in binary', 'Skip validation'], answer: 1, why: 'LLMs guess at binary math. Code using ipaddress is deterministic and can be verified.' },
    { q: 'What is typosquatting in the context of AI-generated code?', options: ['A fast typing technique', 'A malicious package with a name close to a real one, such as netmico', 'A Git branching mode', 'A regex flag'], answer: 1, why: 'Attackers publish packages with look-alike names. Verify names, pin versions and run pip-audit.' },
    { q: 'Which is the correct order of the iterative AI coding loop?', options: ['Test, Generate, Refine, Analyse', 'Generate, Test, Analyse, Refine, Repeat', 'Refine, Generate, Test', 'Analyse, Refine, Deploy'], answer: 1, why: 'Generate a draft, test it, analyse the failure, refine the prompt or code, and repeat.' },
    { q: 'What should you replace public IP addresses with before pasting configs into an LLM?', options: ['Nothing', 'x.x.x.x', 'Your real VPN address', 'A hash of the address'], answer: 1, why: 'Redact public IPs with x.x.x.x. Replace passwords with ****** and remove SNMP strings and user hashes.' },
    { q: 'Which mitigation applies to command injection through an interface name from user input?', options: ['Longer prompts', 'Validate and allow-list the input', 'Use a bigger model', 'Log the command'], answer: 1, why: 'Input validation with an allow-list stops injected command text.' }
  ],
  flash: [
    { q: 'The iterative loop?', a: 'Generate, Test, Analyse, Refine, Repeat.' },
    { q: 'What do you ask an LLM for to do subnetting?', a: 'Code that computes it (ipaddress), not the answer.' },
    { q: 'What to redact before pasting configs?', a: 'Passwords, public IPs, SNMP strings and user hashes.' },
    { q: 'Typosquatting defence?', a: 'Verify package names, pin versions, run pip-audit.' },
    { q: 'Command injection mitigation?', a: 'Validate and allow-list all inputs.' },
    { q: 'Parsers versus templates?', a: 'Parsers read state (TextFSM, TTP, Genie). Jinja2 templates write config.' }
  ],
  glossary: [
    { term: 'Hallucination', def: 'A confident but false or invented answer or API.' },
    { term: 'Typosquatting', def: 'Publishing a malicious package with a name close to a real one.' },
    { term: 'Supply chain risk', def: 'Risk from third-party libraries and their dependencies.' },
    { term: 'pip-audit', def: 'A tool that checks Python dependencies for known vulnerabilities.' },
    { term: 'Jinja2', def: 'A template language used to generate configuration from data.' },
    { term: 'Command injection', def: 'Untrusted input that changes the meaning of a command.' }
  ],
  conceptual: false,
};

Z2H.L['rag'] = {
  id: 'rag',
  hook: "RAG fixes the biggest problem of pasting configs into a prompt: it lets the model see only the few snippets that matter.",

  what: [
    "Pasting whole configs into a prompt does not scale. You hit **context limits**, the data goes **stale**, and it may be **sensitive**. **Retrieval-Augmented Generation (RAG)** solves this by **retrieving relevant data first and then generating** an answer with that context.",
    "RAG has two phases. **Phase 1, retrieval**, searches your sources for relevant material. **Phase 2, generation**, has the LLM answer using the retrieved text. The benefits are **scalability** (thousands of devices), **currency** (up-to-date data), **security** (only the needed data is retrieved) and **accuracy** (grounded in your own network).",
    "Under the hood, an **embedding model** turns text into **vectors**, which are lists of numbers that represent meaning. A **vector database** stores them. **Semantic search** finds vectors that are close in meaning, so a question about \"link is slow\" can match text about \"high latency\", \"congestion\" and \"interface errors\".",
    "RAG is not the same as an **agent**. RAG suits static or semi-static data. If you need live data, such as running a CLI command or a ping, the model must **call a tool**, and that is **agentic AI**. RAG complements large context windows. It does not replace them."
  ],
  why: [
    "A network has thousands of configs, tickets and runbooks. RAG lets an assistant answer questions about them without retraining a model and without exposing the whole data set in every prompt.",
    "The exam asks about the two phases, the role of vectors, the limitations and the difference between RAG and agents."
  ],
  how: [
    "**Prepare the data.** Split documents into chunks (this is called **chunking**), create an embedding for each chunk and store them in a vector database. The preparation step is a key building block.",
    "**Search.** Use keyword search, semantic search or structured search, or a mix of them (hybrid search), to find the best chunks for the question. The question is also embedded, and the closest vectors are returned.",
    "**Integrate.** An integration layer builds the final prompt from the question and the retrieved chunks, calls the LLM and returns the answer. Frameworks that help include **LangChain** (orchestration and multi-step agents), **LlamaIndex** (indexing and retrieval), **Haystack** (production pipelines and hybrid search) and **n8n** (low-code workflows).",
    "**Control access.** RAG must respect the permissions of the source systems, so people only see answers drawn from data they are allowed to read.",
    "Know the **limitations**: **retrieval errors** (wrong or irrelevant snippets lead to a wrong answer, which is called poisoning the context), **latency** (extra search steps are poor for sub-second decisions), **data freshness** (the index is stale until it is re-indexed) and **complexity** (you must operate a vector database and an embedding pipeline)."
  ],
  tables: [
    { title: 'RAG limitations', head: ['Limitation', 'Meaning'], rows: [
      ['Retrieval errors', 'Wrong or irrelevant snippets give a wrong answer (poisoning the context)'],
      ['Latency', 'Extra search steps. Poor for sub-second decisions'],
      ['Data freshness', 'The index is stale until it is re-indexed'],
      ['Complexity', 'A vector database and an embedding pipeline to operate']
    ] },
    { title: 'Frameworks for RAG and agents', head: ['Framework', 'Strength'], rows: [
      ['LangChain', 'Orchestration and multi-step agents'],
      ['LlamaIndex', 'Indexing and retrieval'],
      ['Haystack', 'Production pipelines and hybrid search'],
      ['n8n', 'Low-code workflows']
    ] }
  ],
  analogy: { title: 'An open-book exam with a librarian', text: "Without RAG, the model takes the exam from memory and may bluff. With RAG, a librarian first finds the three most relevant pages from your own library, based on the meaning of the question, and hands them to the student. The student then writes the answer from those pages. If the librarian brings the wrong pages, the answer will be wrong, and if the library has not been updated, the pages are out of date. And if the question is about what is happening right now, the librarian cannot help, and the student must go and look for themselves with a tool." },
  steps: [
    { t: 'Collect sources', d: 'Runbooks, configs, tickets and standards that the assistant may use.' },
    { t: 'Chunk the data', d: 'Split into pieces small enough to be relevant and to fit the context window.' },
    { t: 'Embed and store', d: 'Create vectors and store them in a vector database with the source permissions.' },
    { t: 'Retrieve', d: 'Embed the question, search by meaning, and fetch the best chunks.' },
    { t: 'Generate', d: 'Give the question and chunks to the LLM and ask it to answer only from them.' },
    { t: 'Refresh and monitor', d: 'Re-index on a schedule and watch for bad retrievals.' }
  ],
  cli: [
    { cmd: `chunks = [text[i:i+800] for i in range(0, len(text), 800)]`, mode: 'Python · chunking', explain: 'The simplest possible chunking: fixed-size slices. Real pipelines split on structure and add overlap. This is a sketch, not from your pages.' },
    { cmd: `vec = embed("interface Gi0/1 high latency and CRC errors")
store.add(id="doc-42", vector=vec, text=chunk_text)`, mode: 'Python · embed and store', explain: 'An embedding model turns text into a vector. The vector and the original text are stored together. The function names here are illustrative.' },
    { cmd: `q = embed("why is the link slow?")
hits = store.search(q, top_k=3)
context = "\\n".join(h.text for h in hits)`, mode: 'Python · retrieval', explain: 'The question is embedded and compared with stored vectors. Semantic search finds text about latency, congestion and errors.' },
    { cmd: `prompt = f"""Answer using only the context below.
If the answer is not in the context, say you do not know.

Context:
{context}

Question: why is the link slow?"""`, mode: 'Python · generation prompt', explain: 'Phase 2: the retrieved text is put into the prompt and the model is told to stay within it. This reduces hallucination.' },
    { cmd: `# RAG: static data from an index.
# Agent: live data via a tool call, e.g. run "show interface Gi0/1".`, mode: 'Note · RAG versus agent', explain: 'The exam distinction. RAG is for static or semi-static data. Fetching live device data is a tool call, which is agentic.' }
  ],
  useCases: [
    { t: 'Runbook assistant', d: 'Engineers ask questions and the assistant answers from approved runbooks and past tickets.' },
    { t: 'Config Q and A', d: 'Ask which devices use a specific ACL, with answers retrieved from stored configs.' },
    { t: 'Incident search', d: 'Link is slow retrieves past incidents about latency and interface errors.' },
    { t: 'Policy lookup', d: 'Answers are drawn from the latest approved standard, and access control hides restricted pages.' }
  ],
  mistakes: [
    { t: 'Using RAG for live state', d: 'RAG data can be stale. For live data use a tool call (agentic AI).' },
    { t: 'Skipping access control', d: 'RAG must respect source-system permissions.' },
    { t: 'Never re-indexing', d: 'The index is stale until it is refreshed.' },
    { t: 'Assuming RAG replaces big context windows', d: 'It complements them.' }
  ],
  troubleshooting: [
    { symptom: 'The assistant answers confidently with the wrong device details', check: 'Which chunks were retrieved? Were they relevant?', fix: 'Improve chunking and search (hybrid), and tell the model to answer only from the context.' },
    { symptom: 'Answers use outdated configuration', check: 'When was the index last rebuilt?', fix: 'Re-index on a schedule or on change events.' },
    { symptom: 'A user can see a document they should not', check: 'Does retrieval enforce the source-system permissions?', fix: 'Add access control to the retrieval layer.' }
  ],
  exam: [
    "RAG = **retrieve first, then generate**. **Phase 1 retrieval, Phase 2 generation.**",
    "Benefits: **scalability, currency, security, accuracy**.",
    "**Embedding model** makes **vectors**. **Vector database** stores them. **Semantic search** finds close meaning.",
    "Limitations: **retrieval errors (poisoning the context), latency, data freshness, complexity**.",
    "**Live data from a device** (run a command, ping) is an **agentic tool call**, not classic RAG.",
    "RAG **complements** large context windows. It does not replace them.",
    "Frameworks: **LangChain, LlamaIndex, Haystack, n8n**. RAG must respect **access control**."
  ],
  quiz: [
    { q: 'What are the two phases of RAG?', options: ['Training and fine-tuning', 'Retrieval and generation', 'Parsing and compiling', 'Encoding and decoding'], answer: 1, why: 'RAG first retrieves relevant data, then the LLM generates an answer from it.' },
    { q: 'What does a vector database store?', options: ['SNMP counters', 'Embeddings that represent the meaning of text chunks', 'Git commits', 'TLS certificates'], answer: 1, why: 'Vectors from an embedding model are stored so semantic search can find close meanings.' },
    { q: 'Which is a known RAG limitation?', options: ['It cannot use any data', 'Retrieval errors can poison the context', 'It needs no infrastructure', 'It always gives live data'], answer: 1, why: 'Wrong or irrelevant retrieved snippets lead to wrong answers. Other limits are latency, stale data and complexity.' },
    { q: 'An assistant must run show interface on a router to answer a question. What is that called?', options: ['Classic RAG', 'An agentic tool call', 'Fine-tuning', 'Tokenisation'], answer: 1, why: 'Fetching live data means the model calls a tool, which is agentic AI.' },
    { q: 'Why does RAG need access control?', options: ['To speed up search', 'So users only get answers drawn from data they are permitted to read', 'To reduce token cost', 'To train the model'], answer: 1, why: 'RAG must respect the permissions of the source systems.' }
  ],
  flash: [
    { q: 'What does RAG stand for?', a: 'Retrieval-Augmented Generation.' },
    { q: 'What turns text into vectors?', a: 'An embedding model.' },
    { q: 'Why can RAG be stale?', a: 'The index is not updated until it is re-indexed.' },
    { q: 'RAG versus agent?', a: 'RAG for static or semi-static data. Live data needs a tool call (agent).' },
    { q: 'Name three RAG frameworks.', a: 'LangChain, LlamaIndex, Haystack (also n8n for low-code).' },
    { q: 'What is poisoning the context?', a: 'Irrelevant or wrong retrieved snippets that lead to a wrong answer.' }
  ],
  glossary: [
    { term: 'RAG', def: 'Retrieval-Augmented Generation: retrieve relevant data, then generate.' },
    { term: 'Embedding', def: 'A vector that represents the meaning of text.' },
    { term: 'Vector database', def: 'A database that stores embeddings and finds the closest ones.' },
    { term: 'Chunking', def: 'Splitting documents into small pieces for indexing.' },
    { term: 'Semantic search', def: 'Searching by meaning rather than exact words.' },
    { term: 'Agentic AI', def: 'AI that calls tools and iterates to complete a task.' }
  ],
  conceptual: false,
};
