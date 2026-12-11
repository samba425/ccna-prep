/* Exam topics for AUTOCOR 350-901 v2.0 as numbered and described in the four study guides in this folder.
   The guides give the topic numbers and what each one covers; the wording below is a short description of
   that coverage. Cisco's published percentage weights are NOT in the guides, so `pct` here is only the share
   of mock-exam questions each domain gets (proportional to its number of topics). Check the official exam
   topics page on cisco.com for the current wording and weights before you sit the exam. */
(function () {
  const Z = (window.Z2H = window.Z2H || {});
  Z.blueprint = [
    { d: 1, name: 'Network Automation', pct: 25, topics: [
      ['1.1', 'Ansible: playbooks, modules, collections, inventory, variables, roles'],
      ['1.2', 'Terraform: HCL, providers, state, plan and apply, variables, modules'],
      ['1.3', 'Model-driven APIs: YANG, RESTCONF and NETCONF'],
      ['1.4', 'Python for network automation: Netmiko, pyATS, parsing CLI output'],
      ['1.5', 'Choosing an automation approach (CLI, APIs, Ansible, Terraform, controllers)'],
      ['1.6', 'REST APIs: documentation, authentication, pagination, resilience'] ] },
    { d: 2, name: 'Infrastructure as Code', pct: 29, topics: [
      ['2.1', 'Git for network change tracking'],
      ['2.2', 'GitLab CI/CD pipelines and troubleshooting failed pipelines'],
      ['2.3', 'Writing .gitlab-ci.yml'],
      ['2.4', 'Cisco Modeling Labs (CML)'],
      ['2.5', 'Docker Compose for automation tools'],
      ['2.6', 'Source of truth, desired versus actual state, drift and enforcement'],
      ['2.7', 'YANG data modelling as the foundation for model-driven configuration'] ] },
    { d: 3, name: 'Operations', pct: 25, topics: [
      ['3.1', 'Model-driven telemetry'],
      ['3.2', 'Logging strategy for automation scripts and playbooks'],
      ['3.3', 'Diagnosing failures from logs, status codes and exit codes'],
      ['3.4', 'Network state validation with pyATS'],
      ['3.5', 'CA-signed TLS certificates and PKI'],
      ['3.6', 'Secure coding: validation, secrets, least privilege, safe logging'] ] },
    { d: 4, name: 'AI in Automation', pct: 21, topics: [
      ['4.1', 'Generative AI, prompt engineering and AI-assisted code development'],
      ['4.2', 'Connecting LLMs to data (RAG) and the security risks of AI code'],
      ['4.3', 'Model Context Protocol (MCP) and building an MCP server'],
      ['4.4', 'AI agents, Python LLM integration and local LLMs'],
      ['4.5', 'LLM fundamentals, limits and risks'] ] },
  ];
})();
