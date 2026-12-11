/* Module 5: CI/CD, labs and containers (blueprint 2.2, 2.3, 2.4, 2.5). Source: Guide 2 sections 3 to 6 and Guide 3 section 6. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['gitlab-cicd'] = {
  id: 'gitlab-cicd',
  hook: "A pipeline turns \"I think this change is safe\" into \"these checks passed\", and for networks that difference is the whole point of CI/CD.",

  what: [
    "**GitLab** hosts Git projects (private, internal or public) and adds reviews through **merge requests**, issues and built-in **CI/CD**. A merge-request pipeline can **block the merge until the checks pass**. GitLab CE is open source. Self-hosted GitLab needs **your own runners**. GitHub Actions is proprietary and cloud-only, and its YAML is similar to GitLab's but not identical.",
    "The vocabulary builds up in one chain. A **commit** triggers a **pipeline**. A pipeline is made of **jobs**, which are sets of instructions for a runner, and the jobs are grouped in **stages**. A **runner** is the machine that actually executes a job. **Stages run in order, and jobs in the same stage run in parallel.**",
    "CI/CD (continuous integration and continuous delivery or deployment) brings four benefits to a network team: **speed**, **consistency**, **traceability** (change, commit, review and deployment are linked) and **safety** (validation, approval gates and lab testing before production)."
  ],
  why: [
    "Without CI, validation depends on each engineer remembering to run the checks. With CI, every change runs the same checks automatically, and production is touched only after those checks pass.",
    "The exam tests the pipeline vocabulary, the purpose of the three typical stages and the list of triggers. These are quick marks if you have the structure in mind."
  ],
  how: [
    "A typical network pipeline has **three stages**. **Validate** runs yamllint, ansible-lint and syntax checks. A failure here stops the pipeline, and it is the cheapest and safest place to catch errors, so prioritise it. **Test** spins up a clean lab (for example in Cisco Modeling Labs) with the current configuration, applies the change and runs tests. **Deploy** rolls the change out to production, often with `when: manual` so a person approves it.",
    "A pipeline can start in several ways. **Push** to a branch. A **merge request** created or updated. A **tag** pushed. A **schedule** (set under Build, Pipeline schedules, using an interval or cron). A **manual** run, where `when: manual` shows a Play button. An **API trigger**, which uses a trigger token and a ref through the Pipeline Triggers API. A **downstream or multi-project** pipeline started by another pipeline.",
    "To skip a pipeline for one commit, include `[skip ci]` in the commit message.",
    "The pipeline definition is a YAML file named `.gitlab-ci.yml` in the repository root. The next lesson covers how to write it.",
    "Because merge-request pipelines can block the merge, the checks become a **gate**. A broken change cannot reach main until the validation and tests pass, which is exactly what you want for network configuration."
  ],
  tables: [
    { title: 'CI/CD vocabulary', head: ['Term', 'Meaning'], rows: [
      ['Commit', 'The change that starts a pipeline'],
      ['Job', 'Instructions for a runner (for example yamllint .)'],
      ['Stage', 'A group of jobs. Stages run in order, and jobs in one stage run in parallel'],
      ['Pipeline', 'All the jobs and stages for one run'],
      ['Runner', 'The machine that executes jobs. Self-hosted GitLab needs your own']
    ] },
    { title: 'The three-stage network pipeline', head: ['Stage', 'Purpose'], rows: [
      ['Validate', 'yamllint, ansible-lint, syntax checks. A failure stops the pipeline. Cheapest and safest place to catch errors'],
      ['Test', 'Spin up a clean lab such as CML with the current config, apply the change and run tests'],
      ['Deploy', 'Roll out to production, often with when: manual for approval']
    ] },
    { title: 'Pipeline triggers', head: ['Trigger', 'Note'], rows: [
      ['Push to a branch', 'The default way to start a pipeline'],
      ['Merge request created or updated', 'Can block the merge until checks pass'],
      ['Tag pushed', 'Often used for releases'],
      ['Schedule', 'Build, Pipeline schedules. Interval or cron'],
      ['Manual', 'when: manual shows a Play button'],
      ['API trigger', 'Token plus ref through the Pipeline Triggers API'],
      ['Downstream or multi-project', 'One pipeline starts another']
    ] }
  ],
  analogy: { title: 'Airport security before boarding', text: "Think of each change as a passenger and production as the aircraft. The validate stage is the document check, which is quick and catches obvious problems. The test stage is the full security scan in a safe area. The deploy stage is the boarding gate where a staff member gives final approval before the passenger gets on. Passengers who fail an early check never reach the plane, and that is why you put the cheapest checks first." },
  steps: [
    { t: 'Push a branch', d: 'A commit or a merge request starts a pipeline automatically.' },
    { t: 'Validate stage runs', d: 'Lint and syntax checks run in parallel. Any failure stops the pipeline.' },
    { t: 'Test stage runs', d: 'A clean lab is built, the change is applied and tests check the result.' },
    { t: 'Review the results', d: 'The merge request shows pass or fail and the job logs.' },
    { t: 'Approve the deploy job', d: 'A person clicks Play on the manual deploy job. It runs on a runner.' },
    { t: 'Merge and clean up', d: 'After success the branch is merged and the pipeline history stays as evidence.' }
  ],
  cli: [
    { cmd: `stages: [Validate, Test, Deploy]`, mode: '.gitlab-ci.yml · stage order', explain: 'Defines the order. Jobs in the same stage run in parallel. A stage starts only when the previous stage succeeded.' },
    { cmd: `git commit -m "Update ACL [skip ci]"`, mode: 'Git · skip a pipeline', explain: 'Including [skip ci] in the commit message prevents a pipeline from starting for that commit.' },
    { cmd: `curl --request POST \\
  --form token=$TRIGGER_TOKEN \\
  --form ref=main \\
  "https://gitlab.example.com/api/v4/projects/42/trigger/pipeline"`, mode: 'API · trigger a pipeline', explain: 'The Pipeline Triggers API needs a trigger token and the ref (branch or tag) to run. Keep the token in a secret store.' },
    { cmd: `deploy_to_production:
  stage: Deploy
  script: [ansible-playbook -i "$PRODUCTION_INVENTORY" "$PLAYBOOK_PATH"]
  when: manual`, mode: '.gitlab-ci.yml · manual approval', explain: 'The job waits until a person clicks Play, which makes human approval part of the pipeline.' },
    { cmd: `validate_yaml:
  stage: Validate
  script: [yamllint .]`, mode: '.gitlab-ci.yml · validate job', explain: 'A cheap job that runs first. If yamllint fails, no later stage starts.' }
  ],
  useCases: [
    { t: 'Block bad YAML from merging', d: 'The merge-request pipeline runs yamllint and ansible-lint. The merge button stays locked until they pass.' },
    { t: 'Nightly compliance run', d: 'A scheduled pipeline runs a drift check against production every night.' },
    { t: 'Release by tag', d: 'A tag starts a pipeline that builds and publishes a versioned set of playbooks.' },
    { t: 'Chained automation', d: 'A downstream pipeline in another project is triggered after a successful deploy to update documentation.' }
  ],
  mistakes: [
    { t: 'Putting slow tests before cheap validation', d: 'Validate first. It is the cheapest and safest place to catch errors.' },
    { t: 'Assuming GitHub Actions and GitLab CI use identical YAML', d: 'They are similar, not identical.' },
    { t: 'Forgetting that self-hosted GitLab needs runners', d: 'Without a runner, jobs sit pending forever.' },
    { t: 'Deploying automatically to production with no gate', d: 'Use when: manual or protected branch rules for approval.' }
  ],
  troubleshooting: [
    { symptom: 'A job stays in the pending state', check: 'Is a runner available that matches the job tags?', fix: 'Register a runner for the project, or remove the tag mismatch.' },
    { symptom: 'No pipeline starts for a push', check: 'Is .gitlab-ci.yml in the repository root, and does the commit message include [skip ci]?', fix: 'Move the file to the root and remove [skip ci] when you want a run.' },
    { symptom: 'Later jobs never start', check: 'Did a job in an earlier stage fail?', fix: 'Read the failed job log. Stages run in order and a failure stops later stages by default.' }
  ],
  exam: [
    "Chain: **commit, job, pipeline (jobs in stages), runner**. **Same-stage jobs run in parallel. Stages run in order.**",
    "**Validate** (yamllint, ansible-lint, syntax) is cheapest and safest. **Test** uses a clean lab. **Deploy** often uses **when: manual**.",
    "Triggers: **push, merge request, tag, schedule, manual, API trigger, downstream or multi-project**.",
    "**[skip ci]** in the commit message skips a pipeline.",
    "Merge-request pipelines can **block the merge until checks pass**.",
    "Self-hosted GitLab needs **your own runners**. GitLab CE is open source. GitHub Actions is proprietary and cloud-only.",
    "CI/CD benefits for networks: **speed, consistency, traceability, safety**."
  ],
  quiz: [
    { q: 'Which stage of a typical network pipeline is the cheapest and safest place to catch errors?', options: ['Deploy', 'Validate', 'Test', 'Archive'], answer: 1, why: 'Validate runs linters and syntax checks before any lab or device is touched.' },
    { q: 'What runs the jobs in a GitLab pipeline?', options: ['A runner', 'A merge request', 'A branch', 'A tag'], answer: 0, why: 'Runners are the machines that execute the jobs of a pipeline. A merge request, branch and tag only describe or trigger the work.' },
    { q: 'Two jobs are defined in the same stage. How do they run?', options: ['One after the other in alphabetical order', 'In parallel', 'Only the first one runs', 'Only when manually triggered'], answer: 1, why: 'Jobs in the same stage run in parallel. Stages run in order.' },
    { q: 'How do you stop a pipeline from starting for one commit?', options: ['Add [skip ci] to the commit message', 'Rename the branch', 'Delete the runner', 'Add a tag'], answer: 0, why: '[skip ci] in the commit message tells GitLab not to create a pipeline.' },
    { q: 'Which trigger uses a trigger token and a ref?', options: ['Schedule', 'API trigger', 'Tag push', 'Merge request'], answer: 1, why: 'The Pipeline Triggers API needs a token and a ref to start a pipeline.' }
  ],
  flash: [
    { q: 'Three typical stages?', a: 'Validate, Test, Deploy.' },
    { q: 'What is a runner?', a: 'The machine that executes pipeline jobs.' },
    { q: 'Same-stage jobs?', a: 'They run in parallel. Stages run in order.' },
    { q: 'How to skip CI?', a: '[skip ci] in the commit message.' },
    { q: 'Pipeline file name and place?', a: '.gitlab-ci.yml in the repository root.' },
    { q: 'What does when: manual add?', a: 'A Play button, so a person approves the job.' }
  ],
  glossary: [
    { term: 'Pipeline', def: 'The set of jobs and stages that run for a change.' },
    { term: 'Job', def: 'A unit of work with a script, run by a runner.' },
    { term: 'Stage', def: 'A group of jobs that run in parallel, in a fixed order with other stages.' },
    { term: 'Runner', def: 'The machine that runs jobs.' },
    { term: 'Merge request', def: 'A request to merge a branch, with review and pipeline results.' },
    { term: 'Trigger', def: 'An event that starts a pipeline.' }
  ],
  conceptual: false,
};

Z2H.L['gitlab-ci-yaml'] = {
  id: 'gitlab-ci-yaml',
  hook: "Rules are checked top to bottom and the first match wins, which is why the last line of a rules list is usually \"when: never\".",

  what: [
    "A pipeline is defined in **.gitlab-ci.yml** in the repository root. The file lists **stages**, **variables**, and **jobs**. A job has a `stage`, a `script` and optional keys such as `rules`, `when`, `allow_failure`, `retry` and `artifacts`.",
    "The `default:` section sets values for every job, such as the container `image` and a `before_script` that installs tools like Ansible and yamllint. The `stages:` list sets the execution order. `variables:` holds named values you refer to in scripts, such as inventory paths.",
    "**rules** decide whether a job is created and with which `when` value. Rules are evaluated **in order and the first match wins**. `only` and `except` are deprecated for new configurations.",
    "The `when` keyword controls timing: `on_success` (the default), `on_failure`, `always`, `manual`, `delayed` and `never`. Note that `never` is valid only inside `rules`, usually as the last catch-all."
  ],
  why: [
    "Small keyword mistakes change what runs in production. A misunderstood `when` can deploy at the wrong moment, and a missing masked variable can leak a password into a log.",
    "The exam shows a snippet and asks what happens, or asks which keyword gives a particular behaviour. Knowing each keyword in one line is enough."
  ],
  how: [
    "Write the skeleton: `default` (image and before_script), `stages: [Validate, Test, Deploy]`, and `variables`. Add one job per check. For example `validate_yaml` runs `yamllint .` in the Validate stage.",
    "The **Test** job applies the change to a test inventory in check mode (`--check --diff`) and then runs your own test script. The **Deploy** job runs the real playbook against the production inventory, and has `when: manual` so a person must click Play.",
    "Add `rules` to decide when a job exists. In the guide's example, a push to main runs the job `on_success`, a merge-request event makes it `manual`, and a final `when: never` rule makes sure nothing else creates it. `rules: - changes: [policies/**]` runs a job only when files under those paths change.",
    "For **error handling**, `allow_failure: true` makes a job show a warning while the pipeline continues. `retry: N` runs extra attempts and suits SSH or NETCONF timeouts and API throttling. A job with `when: on_failure` runs only when an earlier job failed, which is handy for logs, diagnostics and clean-up. Inside a script, `command1 || echo \"failed, continuing\"` stops a failing command from failing the whole job, because by default a failing command stops the job.",
    "Use `artifacts: paths:` to keep job output, such as a report or a saved plan, after the job ends.",
    "Keep **secrets** out of the file. Define them in Settings, CI/CD, **variables**, and mark them **masked** (or masked and hidden). At scale, use an external provider such as HashiCorp Vault, Google Cloud Secret Manager, Azure Key Vault or AWS Secrets Manager for auditing, rotation and central control. Never hardcode a secret in `script:`."
  ],
  tables: [
    { title: 'The when keyword', head: ['Value', 'Runs'], rows: [
      ['on_success (default)', 'Only if earlier jobs succeeded or were skipped'],
      ['on_failure', 'Only if an earlier job failed (logs, diagnostics, clean-up)'],
      ['always', 'Regardless of earlier status'],
      ['manual', 'Waits for a user to click Play'],
      ['delayed', 'After a start_in delay'],
      ['never', 'Never created. Valid only inside rules, usually the last catch-all']
    ] },
    { title: 'Error handling keywords', head: ['Keyword', 'Effect'], rows: [
      ['allow_failure: true', 'Job shows a warning and the pipeline continues'],
      ['retry: N', 'N extra attempts. Good for SSH or NETCONF timeouts and API throttling'],
      ['when: on_failure job', 'Runs only after a failure, for logs and clean-up'],
      ['cmd || echo "failed, continuing"', 'Script-level: stops a failing command from failing the job']
    ] }
  ],
  analogy: { title: 'A set of bouncer instructions at a club door', text: "The rules list is a set of instructions given to a doorman. He reads them top to bottom and acts on the first one that matches the person in front of him. If the first says 'staff on the guest list go straight in', the staff member is in, and he never reads the rest. The final instruction, 'everyone else is turned away', is the when: never rule, so that anyone who matches nothing else cannot get in by accident." },
  steps: [
    { t: 'Set defaults', d: 'Choose an image and a before_script to install tools such as ansible and yamllint.' },
    { t: 'List the stages', d: 'stages: [Validate, Test, Deploy] sets the order.' },
    { t: 'Add variables', d: 'Define inventory and playbook paths once, and reuse them in scripts.' },
    { t: 'Write the jobs', d: 'One job per check or action, each with a stage and a script.' },
    { t: 'Control with rules', d: 'Order rules carefully. First match wins. End with a catch-all when: never.' },
    { t: 'Secure secrets', d: 'Use masked CI/CD variables or an external vault. Never put secrets in script.' }
  ],
  cli: [
    { cmd: `default:
  image: python:3.14
  before_script:
    - pip install --upgrade pip
    - pip install ansible yamllint
stages: [Validate, Test, Deploy]
variables:
  PRODUCTION_INVENTORY: inventories/prod.yml
  TESTING_INVENTORY: inventories/test.yml
  PLAYBOOK_PATH: playbooks/deploy_playbook.yml`, mode: '.gitlab-ci.yml · top section', explain: 'Shared image and setup, the stage order and the variables the jobs reuse.' },
    { cmd: `validate_yaml:
  stage: Validate
  script: [yamllint .]
deploy_to_test_env_and_run_tests:
  stage: Test
  script:
    - ansible-playbook -i "$TESTING_INVENTORY" "$PLAYBOOK_PATH" --check --diff
    - python3 network_tests.py`, mode: '.gitlab-ci.yml · validate and test jobs', explain: 'Lints first. The test job does a dry run with --check --diff and then runs the test script. A non-zero exit in either command fails the job.' },
    { cmd: `deploy_to_production:
  stage: Deploy
  script: [ansible-playbook -i "$PRODUCTION_INVENTORY" "$PLAYBOOK_PATH"]
  rules:
    - if: '$CI_COMMIT_BRANCH == "main" && $CI_PIPELINE_SOURCE == "push"'
      when: on_success
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
      when: manual
    - when: never`, mode: '.gitlab-ci.yml · rules', explain: 'Rules are read in order. A push to main runs on success. A merge request waits for a click. Anything else matches the last rule and never runs.' },
    { cmd: `backup_job:
  script: [./backup.sh]
  retry: 2
  allow_failure: true
cleanup:
  script: [./collect_logs.sh]
  when: on_failure
  artifacts:
    paths: [logs/]`, mode: '.gitlab-ci.yml · error handling', explain: 'retry repeats on flaky failures. allow_failure keeps the pipeline going. on_failure collects logs only when something broke. artifacts keeps the logs.' },
    { cmd: `compliance:
  script: [./check_policies.sh]
  rules:
    - changes: [policies/**]`, mode: '.gitlab-ci.yml · rules:changes', explain: 'The job is created only when files under policies/ changed in the commit.' }
  ],
  useCases: [
    { t: 'Manual production approval', d: 'when: manual on the deploy job makes the pipeline pause until a person clicks Play.' },
    { t: 'Flaky lab SSH', d: 'retry: 2 handles occasional timeouts without a person rerunning the job.' },
    { t: 'Policy checks only when needed', d: 'rules:changes runs a heavy check only when policy files change.' },
    { t: 'Evidence after failure', d: 'A when: on_failure job uploads logs as artifacts so the failure can be investigated later.' }
  ],
  mistakes: [
    { t: 'Putting when: never outside rules', d: 'never is valid only inside rules, usually as the last catch-all.' },
    { t: 'Ordering rules badly', d: 'The first match wins, so a broad rule placed early hides the narrower rules below it.' },
    { t: 'Using only and except in new files', d: 'They are deprecated. Use rules.' },
    { t: 'Hardcoding credentials in script', d: 'Use masked CI/CD variables or an external secret provider.' }
  ],
  troubleshooting: [
    { symptom: 'A job never appears in the pipeline', check: 'Do the rules match? Is the last rule when: never catching it?', fix: 'Reorder or correct the rules so that the intended case matches first.' },
    { symptom: 'The pipeline stops on a flaky timeout', check: 'Is the failure a transient SSH or API problem?', fix: 'Add retry: 2 to that job, or allow_failure if it is not critical.' },
    { symptom: 'A secret shows up in the job log', check: 'Is the variable masked, and was it echoed?', fix: 'Mark the variable masked, stop printing it and rotate the secret.' }
  ],
  exam: [
    "File: **.gitlab-ci.yml** in the **repository root**. Keywords: default, stages, variables, jobs.",
    "**rules** are evaluated **in order; first match wins**. **only and except are deprecated.**",
    "**when**: on_success (default), on_failure, always, manual, delayed, **never (only inside rules)**.",
    "**allow_failure: true** = warning, pipeline continues. **retry: N** = extra attempts. **when: on_failure** job = diagnostics and clean-up.",
    "By default a failing command **stops the job**. Use **cmd || echo** to continue.",
    "**artifacts: paths** keep job output. **rules: changes** run only when listed paths change.",
    "Secrets: **masked CI/CD variables** or an external vault (HashiCorp Vault, Google Secret Manager, Azure Key Vault, AWS Secrets Manager). **Never in script.**"
  ],
  quiz: [
    { q: 'In a rules list, two rules both match a pipeline. Which one applies?', options: ['The last one', 'The first one', 'Both, merged', 'The one with the longest condition'], answer: 1, why: 'Rules are evaluated in order and the first match wins.' },
    { q: 'Which when value runs a job only if an earlier job failed?', options: ['on_success', 'always', 'on_failure', 'delayed'], answer: 2, why: 'on_failure suits diagnostics, logs and clean-up after a failure.' },
    { q: 'Where is when: never valid?', options: ['Anywhere in a job', 'Only inside rules', 'Only in default', 'Only in artifacts'], answer: 1, why: 'never is valid inside rules and is usually used as the last catch-all.' },
    { q: 'A job often fails with a transient SSH timeout. Which keyword helps?', options: ['retry', 'artifacts', 'stages', 'image'], answer: 0, why: 'retry runs extra attempts, which suits timeouts and API throttling.' },
    { q: 'Where should the device password for a pipeline be stored?', options: ['In the script section', 'As a masked CI/CD variable or external secret provider', 'In the image name', 'In README.md'], answer: 1, why: 'Masked variables (or an external vault) keep secrets out of the repository and logs.' }
  ],
  flash: [
    { q: 'Which keywords are deprecated for new configs?', a: 'only and except. Use rules.' },
    { q: 'Rule evaluation?', a: 'In order, first match wins.' },
    { q: 'allow_failure: true does what?', a: 'The job shows a warning and the pipeline continues.' },
    { q: 'What does when: manual add?', a: 'A Play button that waits for approval.' },
    { q: 'What does retry: N do?', a: 'Runs N extra attempts after a failure.' },
    { q: 'Where do secrets go?', a: 'Masked CI/CD variables or an external secret provider.' }
  ],
  glossary: [
    { term: 'rules', def: 'A list of conditions that decide whether a job is created and how it runs.' },
    { term: 'Artifact', def: 'A file or folder kept after a job finishes.' },
    { term: 'Masked variable', def: 'A CI variable whose value is hidden in job logs.' },
    { term: 'before_script', def: 'Commands that run before each job script, such as installing tools.' },
    { term: 'allow_failure', def: 'A setting that lets the pipeline continue if the job fails.' },
    { term: 'retry', def: 'A setting that reruns a failed job a set number of times.' }
  ],
  conceptual: false,
};

Z2H.L['pipeline-troubleshooting'] = {
  id: 'pipeline-troubleshooting',
  hook: "Most failed pipelines fall into four families, and the first line of the job log tells you which one you are in.",

  what: [
    "When a pipeline fails, always **start with the job log**. The failure message usually tells you which of four families of problems you have: a YAML or schema problem, a missing CI variable, a missing file or wrong path, or an SSH or API connectivity problem.",
    "A **YAML or schema** problem is caught before the pipeline even starts. The messages look like `root: unknown keys: stags` or `mapping values are not allowed here`.",
    "A **missing or misnamed variable** appears as `NETBOX_TOKEN: unbound variable`, `'NET_ANSIBLE_USER' is undefined` or a Python `KeyError`.",
    "A **missing file or wrong path** shows as `cannot open inventory file`, `No such file or directory` or `FileNotFoundError`. A **connectivity** problem shows as `Permission denied (publickey,password)`, `No route to host`, `Connection timed out`, `NetMikoTimeoutException` or `ConnectionError`."
  ],
  why: [
    "Reading the message correctly saves hours. A wrongly diagnosed failure sends you to edit YAML when the real problem is that the runner has no route to the device.",
    "The exam gives a log line and asks what to do. Each family has a typical message and a typical fix, so you can answer quickly."
  ],
  how: [
    "For **YAML and schema** errors, check indentation and spelling of keywords. Lint the file in your IDE and in CI, and split a long file with `include` and `extends` so it is easier to read.",
    "For **missing variables**, define the variable in the project, group or pipeline settings. The names must match exactly, including case. Protected variables are available only on protected branches, which is a common cause of a variable that exists but is not visible.",
    "For **missing files or wrong paths**, ask whether the file is committed to the branch the pipeline is running on, and whether the job runs in the right working directory. Prefer relative paths.",
    "For **connectivity**, test from your workstation first. Verify credentials, keys or tokens, then check reachability, routing and firewalls. Raise timeouts or add retries when the failure is intermittent.",
    "Remember the key distinction: a runner that says `command not found`, or a device that cannot be reached, is an **environment problem**, not a YAML problem. A missing tool means the image does not contain it. An unreachable device means the runner has no route. If you cannot reach the device from your own workstation, the runner will not be able to either."
  ],
  tables: [
    { title: 'The four families', head: ['Cause', 'Typical message', 'Fix'], rows: [
      ['YAML syntax or schema', 'root: unknown keys: stags; mapping values are not allowed here', 'Check indentation and keyword spelling. Lint in IDE or CI. Split with include or extends'],
      ['Missing or misnamed CI variables', 'NETBOX_TOKEN: unbound variable; \'NET_ANSIBLE_USER\' is undefined; KeyError', 'Define in project, group or pipeline settings. Names must match exactly'],
      ['Missing files or wrong paths', 'cannot open inventory file; No such file or directory; FileNotFoundError', 'Is the file committed to the pipeline branch? Right working directory? Prefer relative paths'],
      ['SSH or API connectivity', 'Permission denied (publickey,password); No route to host; Connection timed out; NetMikoTimeoutException; ConnectionError', 'Test from your workstation, verify credentials, check reachability, routing and firewalls, raise timeouts or add retries']
    ] }
  ],
  analogy: { title: 'A car that will not start', text: "A mechanic does not replace the engine as a first step. They listen first. A click means the battery, silence means the starter, a cough means fuel. The job log is the sound of the car. A YAML error is a bad blueprint, a missing variable is a missing key, a missing file is a missing part, and a connectivity error is a broken road. If the road is closed for your own car at home, it will be closed for the delivery truck (the runner) too." },
  steps: [
    { t: 'Open the failed job log', d: 'Read the last lines first, then scroll up to the first error.' },
    { t: 'Name the family', d: 'YAML, variable, file or connectivity. The wording of the message tells you.' },
    { t: 'Reproduce locally', d: 'Run the same command or the same lint on your workstation.' },
    { t: 'Apply the family fix', d: 'Use the fix column from the table above.' },
    { t: 'Push a small fix', d: 'One change per commit so the next pipeline result is easy to read.' },
    { t: 'Add a guard', d: 'Add linting, a variable check or a retry so the same failure is caught earlier next time.' }
  ],
  cli: [
    { cmd: `root config contains unknown keys: stags`, mode: 'Job log · YAML family', explain: 'The pipeline never started. The key stages is misspelled. Fix the spelling and lint the file.' },
    { cmd: `fatal: [sw1]: FAILED! => {"msg": "'NET_ANSIBLE_USER' is undefined"}`, mode: 'Job log · variable family', explain: 'A variable that the playbook expects is not defined in the pipeline. Add it to CI/CD settings with exactly this name.' },
    { cmd: `[WARNING]: Unable to parse inventories/prod.yml as an inventory source
ERROR! No such file or directory`, mode: 'Job log · file family', explain: 'The path is wrong or the file is not committed to this branch. Check the path and the working directory.' },
    { cmd: `netmiko.exceptions.NetmikoTimeoutException: TCP connection to device failed.`, mode: 'Job log · connectivity family', explain: 'The runner cannot reach the device. Test from a workstation, then check routing, firewalls and credentials.' },
    { cmd: `/bin/sh: ansible-lint: command not found`, mode: 'Job log · environment', explain: 'The image has no ansible-lint. Install it in before_script or use an image that includes it. This is not a YAML mistake.' }
  ],
  useCases: [
    { t: 'First pipeline in a new repo', d: 'Most failures are a misspelled key or a variable that was defined only in a different project.' },
    { t: 'Pipeline that suddenly times out', d: 'A firewall change blocked the runner from the management network.' },
    { t: 'Works on a laptop, fails in CI', d: 'The runner image lacks a tool, or a file was never committed.' },
    { t: 'Flaky lab jobs', d: 'Occasional SSH timeouts are fixed with retry and longer timeouts, not by rewriting the playbook.' }
  ],
  mistakes: [
    { t: 'Editing YAML for a network problem', d: 'If the device is unreachable from your workstation, no YAML change will fix it.' },
    { t: 'Using absolute paths from a laptop', d: 'The runner has a different file system. Use relative paths from the repository root.' },
    { t: 'Misnaming a variable by one letter or case', d: 'Variable names must match exactly.' },
    { t: 'Changing several things at once', d: 'You will not know which change fixed or broke the pipeline.' }
  ],
  troubleshooting: [
    { symptom: 'Pipeline fails instantly with no jobs', check: 'Look for a YAML or schema error in the pipeline editor or lint tool.', fix: 'Correct indentation and keyword spelling, then push again.' },
    { symptom: 'Variable is defined but the job says it is undefined', check: 'Is the variable protected and the branch not protected, or is the name different?', fix: 'Match the name exactly and make the branch protected, or unprotect the variable if it is safe.' },
    { symptom: 'Permission denied (publickey,password)', check: 'Are the key or password in the CI variables correct, and does the device accept them?', fix: 'Test the same login from your workstation, then fix the secret or the device account.' }
  ],
  exam: [
    "Four families: **YAML or schema, missing variables, missing files or paths, SSH or API connectivity**. Start with the **job log**.",
    "YAML errors are **caught before the pipeline starts**: unknown keys, mapping values are not allowed here.",
    "Variable errors: **unbound variable, is undefined, KeyError**. Names must match exactly.",
    "File errors: **No such file or directory, FileNotFoundError, cannot open inventory file**. Prefer relative paths.",
    "Connectivity: **Permission denied (publickey,password), No route to host, Connection timed out, NetMikoTimeoutException, ConnectionError**.",
    "**Command not found** or an unreachable device is an **environment** problem, not YAML.",
    "If you cannot reach the device from your workstation, **the runner cannot either**."
  ],
  quiz: [
    { q: 'The log says "root config contains unknown keys: stags". Which family is this?', options: ['Connectivity', 'YAML or schema', 'Missing variable', 'Missing file'], answer: 1, why: 'An unknown or misspelled keyword is a YAML or schema problem, caught before the pipeline starts.' },
    { q: 'A job fails with "No route to host" for a switch. What is the best first step?', options: ['Rewrite the playbook', 'Test reachability from your workstation and check routing and firewalls', 'Change the YAML indentation', 'Add a new stage'], answer: 1, why: 'This is a connectivity or environment problem. If the workstation cannot reach it, the runner cannot either.' },
    { q: 'The log shows "NET_ANSIBLE_USER is undefined". What is the likely fix?', options: ['Rename the stage', 'Define a CI/CD variable with exactly that name', 'Increase the timeout', 'Delete the runner'], answer: 1, why: 'The pipeline is missing a variable. Define it in project, group or pipeline settings.' },
    { q: 'A job prints "ansible-lint: command not found". What kind of problem is this?', options: ['A YAML syntax error', 'An environment problem: the image lacks the tool', 'A DNS problem', 'A Git conflict'], answer: 1, why: 'A missing tool means the runner image does not include it. Install it or change the image.' },
    { q: 'Where do you look first when a pipeline fails?', options: ['The job log', 'The Git history', 'The device console', 'The README'], answer: 0, why: 'The job log shows the exact error and points to the family.' }
  ],
  flash: [
    { q: 'Name the four failure families.', a: 'YAML or schema, missing variables, missing files or paths, SSH or API connectivity.' },
    { q: 'Which family is caught before the pipeline starts?', a: 'YAML or schema errors.' },
    { q: 'Meaning of command not found?', a: 'An environment problem: the tool is missing from the image.' },
    { q: 'Where to start debugging?', a: 'The job log.' },
    { q: 'Unbound variable means?', a: 'A CI variable is missing or misnamed.' },
    { q: 'Cannot reach device from runner?', a: 'Test from your workstation first. If it fails there, it fails on the runner too.' }
  ],
  glossary: [
    { term: 'Job log', def: 'The text output of a job, including the error message.' },
    { term: 'Schema error', def: 'A problem with the structure or keys of the CI file.' },
    { term: 'Unbound variable', def: 'A variable that was referenced but never defined.' },
    { term: 'include', def: 'A keyword that pulls another YAML file into the pipeline definition.' },
    { term: 'extends', def: 'A keyword that reuses a job template.' },
    { term: 'Environment problem', def: 'A failure caused by the runner setup rather than the code.' }
  ],
  conceptual: false,
};

Z2H.L['cml-labs'] = {
  id: 'cml-labs',
  hook: "A lab that is built from code can be created, tested and thrown away on every commit, which is exactly what CI needs.",

  what: [
    "**Cisco Modeling Labs (CML)** runs network nodes as **virtual machines with real Cisco operating systems**. Available images include Catalyst 8000v, CSR1000v, IOS XRv 9000, IOSv, Catalyst 9000v, NX-OS 9000v, IOSvL2, FTDv, FMCv, ASAv and ISE, plus Ubuntu and Alpine hosts, TRex, ThousandEyes and Splunk. You can also bring your own images.",
    "Because the nodes run real operating systems, they pass **real traffic**: real OSPF link-state advertisements, real ICMP, and you can capture packets on links. They expose the same interfaces and APIs as production devices, so Ansible, Python and RESTCONF work exactly as they will in production.",
    "You can deploy CML on **bare metal** or as a **VM**. In the VM case, the lab nodes run as nested VMs.",
    "There are **four ways to build and control a topology**: the **web UI** (drag and drop), the **REST API** (the Swagger docs are in the CML server under the TOOLS menu), the **Python library `virl2_client`**, and the **`cmlutils` command line tool**."
  ],
  why: [
    "A safe lab is the best place to test a change before production. A lab that can be driven by code can be part of a pipeline: build, test and destroy it on every push.",
    "The exam asks you to list the ways to automate CML, name the important library call (`start(wait=True)`), and tell NAT mode from bridge mode for external connectors."
  ],
  how: [
    "With `virl2_client` you connect to the server, create a lab, add nodes, create links, set initial configuration and start the lab. `lab.start(wait=True)` **blocks until the nodes are ready**, which is key for CI because the next step must not run before the nodes are up.",
    "For reuse, **save the topology and configurations to YAML and import it**. `client.import_lab_from_path(\"production-replica.yaml\", title=\"Clone\")` makes a copy. This is the best practice for repeatable labs.",
    "In CI, each push to GitLab can **spin up the lab, apply the change, run checks and tear it down**. The pipeline result comes from the exit code of the test step.",
    "**External connectors** link a lab to the outside world. In **NAT mode** the connector is a DHCP server on a fixed 192.168.255.0/24 network that cannot be changed. It installs a default route and uses source NAT behind the CML server address. It is **outbound only**, so lab devices can reach the internet, APIs and packages. In **bridge mode** devices appear on the external layer 2 network, so traffic is **two-way**. Addressing comes from external DHCP or is static, and you must avoid addresses already in use. A preconfigured bridge named `bridge0` exists, and from CML 2.6 BPDUs are filtered by default. Use bridge mode when automation tools such as Ansible, Terraform or Python need to reach lab devices over SSH, NETCONF or RESTCONF.",
    "The **Breakout Tool** is a single binary that runs on your machine. It uses one HTTPS connection to the CML controller and exposes the node consoles and GUIs on localhost."
  ],
  tables: [
    { title: 'Four ways to control a CML topology', head: ['Method', 'Use it for'], rows: [
      ['Web UI', 'Drag and drop design and manual exploration'],
      ['REST API', 'Any language. Swagger docs under the TOOLS menu'],
      ['virl2_client (Python)', 'Scripts and CI jobs. pip install virl2-client'],
      ['cmlutils CLI', 'Command line management']
    ] },
    { title: 'External connector modes', head: ['', 'NAT mode', 'Bridge mode'], rows: [
      ['Direction', 'Outbound only', 'Two-way, devices appear on the external layer 2 network'],
      ['Addressing', 'Connector is DHCP server, fixed 192.168.255.0/24, installs default route, source NAT', 'External DHCP or static. Avoid addresses already in use. Preconfigured bridge0. BPDUs filtered by default from CML 2.6'],
      ['Use', 'Lab devices reach the internet, APIs and packages', 'Automation tools reach lab devices over SSH, NETCONF or RESTCONF']
    ] }
  ],
  analogy: { title: 'A flight simulator', text: "A flight simulator is not a drawing of a plane. It runs the real flight software with realistic controls, so pilots practise safely and the instructors can reset it after every session. CML is the same for networks: the routers run the real operating system, so what you learn and test is true in production, and the whole 'cockpit' can be built, used and cleared away with a script." },
  steps: [
    { t: 'Connect to the server', d: 'Create a ClientLibrary object with the CML address, user and password.' },
    { t: 'Create the lab and nodes', d: 'Create the lab, add routers or switches, and add links between interfaces.' },
    { t: 'Set the day-0 config', d: 'Assign the initial CLI to node.config so nodes boot ready to automate.' },
    { t: 'Start and wait', d: 'lab.start(wait=True) so tests do not run before the nodes are up.' },
    { t: 'Reach it from tools', d: 'Attach an external connector in bridge mode if Ansible or Terraform must reach the nodes.' },
    { t: 'Test and tear down', d: 'Run checks, report the exit code, then stop and remove the lab.' }
  ],
  cli: [
    { cmd: `from virl2_client import ClientLibrary          # pip install virl2-client
client = ClientLibrary("https://10.1.1.20", "student", "pw", ssl_verify=False)
lab = client.create_lab(title="Routers Test")`, mode: 'Python · connect and create', explain: 'Connects to the CML server and creates an empty lab. ssl_verify=False appears in lab examples. In production, verify certificates.' },
    { cmd: `r1 = lab.create_node("R1", "cat8000v", 250, 100)
r2 = lab.create_node("R2", "cat8000v", 500, 100)
lab.create_link(r1.create_interface(), r2.create_interface())
r1.config = "hostname router1"`, mode: 'Python · nodes, link, day-0 config', explain: 'Adds two Catalyst 8000v routers, connects them and sets the initial CLI config for R1.' },
    { cmd: `lab.start(wait=True)`, mode: 'Python · start and wait', explain: 'Starts all nodes and blocks until they are ready. This is essential in CI so that tests run against running nodes.' },
    { cmd: `lab2 = client.import_lab_from_path("production-replica.yaml", title="Clone")`, mode: 'Python · import a saved topology', explain: 'Rebuilds a saved topology YAML, which is the best practice for reusing a lab.' },
    { cmd: `lab.stop()
lab.wipe()
lab.remove()`, mode: 'Python · tear down', explain: 'Stops the nodes, clears their state and deletes the lab so the next CI run starts from scratch. General library knowledge, not from your pages.' }
  ],
  useCases: [
    { t: 'Test a BGP change before production', d: 'Import a topology YAML that mirrors production, apply the playbook and check the routes.' },
    { t: 'Per-push CI lab', d: 'Every push creates the lab, runs the change and tests, and tears the lab down.' },
    { t: 'Training and demos', d: 'Students launch the same lab from a file and reset it after each class.' },
    { t: 'Packet capture on a link', d: 'Because traffic is real, capture on a link to study how a protocol behaves.' }
  ],
  mistakes: [
    { t: 'Running tests before the nodes are ready', d: 'Use lab.start(wait=True), not just start().' },
    { t: 'Using NAT mode when tools must reach the lab', d: 'NAT is outbound only. Use bridge mode so Ansible, Terraform or Python can connect in.' },
    { t: 'Building the same lab by hand each time', d: 'Save the topology to YAML and import it.' },
    { t: 'Leaving ssl_verify=False in production', d: 'It appears in lab examples. In production use verified certificates.' }
  ],
  troubleshooting: [
    { symptom: 'Ansible cannot reach lab devices', check: 'Is the external connector in NAT mode, which allows outbound traffic only?', fix: 'Use bridge mode and set addresses that are free on the external network.' },
    { symptom: 'Tests fail randomly at the start of a CI job', check: 'Does the script wait for the nodes to be ready?', fix: 'Call lab.start(wait=True) before any test step.' },
    { symptom: 'Lab devices cannot reach the internet', check: 'Is there an external connector, and is it in NAT mode with a default route?', fix: 'Add a NAT connector. It acts as DHCP server and installs the default route.' }
  ],
  exam: [
    "CML nodes are **VMs running real Cisco operating systems**. They pass real traffic and expose the same APIs as production.",
    "Four ways to control CML: **web UI, REST API, virl2_client Python library, cmlutils CLI**.",
    "**lab.start(wait=True)** blocks until nodes are ready, which is key for CI.",
    "Reuse labs by **saving topology and configs to YAML and importing** them (import_lab_from_path).",
    "**NAT mode**: outbound only, connector is DHCP on **192.168.255.0/24**, default route, source NAT. **Bridge mode**: two-way on the external L2 network, preconfigured **bridge0**.",
    "Use **bridge mode** when Ansible, Terraform or Python must reach lab devices over SSH, NETCONF or RESTCONF.",
    "**Breakout Tool**: one HTTPS connection to the controller, exposes consoles and GUIs on localhost."
  ],
  quiz: [
    { q: 'Which call makes a CI job wait until all lab nodes are ready?', options: ['lab.create_link()', 'lab.start(wait=True)', 'client.create_lab()', 'node.config = ...'], answer: 1, why: 'start(wait=True) blocks until the nodes are ready, so the next step does not run too early.' },
    { q: 'Ansible on your workstation must reach devices inside a CML lab over SSH. Which connector mode do you need?', options: ['NAT mode', 'Bridge mode', 'Neither, it is not possible', 'Loopback only'], answer: 1, why: 'Bridge mode is two-way and places devices on the external layer 2 network. NAT is outbound only.' },
    { q: 'Which of these is NOT one of the four ways to control a CML topology?', options: ['Web UI', 'REST API', 'virl2_client', 'SNMP walk'], answer: 3, why: 'The four ways are the web UI, REST API, the virl2_client Python library and cmlutils.' },
    { q: 'What is the best practice for reusing a lab?', options: ['Rebuild it by hand each time', 'Save the topology and configs to YAML and import it', 'Clone the VM disk', 'Use a screenshot'], answer: 1, why: 'A saved topology YAML can be imported again and again with import_lab_from_path.' },
    { q: 'What do CML nodes run?', options: ['Simulated command parsers', 'Real Cisco operating systems in VMs', 'Only Linux containers', 'Packet generators only'], answer: 1, why: 'CML nodes are VMs running real network operating systems, so they pass real traffic.' }
  ],
  flash: [
    { q: 'What are CML nodes?', a: 'VMs running real Cisco operating systems.' },
    { q: 'Four ways to build a topology?', a: 'Web UI, REST API, virl2_client, cmlutils.' },
    { q: 'How to wait for nodes in CI?', a: 'lab.start(wait=True)' },
    { q: 'NAT versus bridge?', a: 'NAT: outbound only, 192.168.255.0/24. Bridge: two-way on the external L2 network (bridge0).' },
    { q: 'How do you reuse a topology?', a: 'Save to YAML and import it.' },
    { q: 'What is the Breakout Tool?', a: 'A binary that exposes node consoles and GUIs on localhost over one HTTPS connection.' }
  ],
  glossary: [
    { term: 'CML', def: 'Cisco Modeling Labs, a platform that runs real network operating systems as VMs.' },
    { term: 'virl2_client', def: 'The Python library for controlling CML.' },
    { term: 'Day-0 config', def: 'The initial configuration a node boots with.' },
    { term: 'External connector', def: 'A lab element that links nodes to the outside network, in NAT or bridge mode.' },
    { term: 'Topology YAML', def: 'A saved description of nodes, links and configs that can be imported.' },
    { term: 'Nested virtualisation', def: 'Running VMs inside a VM, as when CML itself runs as a VM.' }
  ],
  conceptual: false,
};

Z2H.L['docker-compose'] = {
  id: 'docker-compose',
  hook: "depends_on decides the start order, not the readiness, and that one detail causes more broken Compose stacks than anything else.",

  what: [
    "**Docker Compose** describes a multi-container environment in a single YAML file named `docker-compose.yml` or `compose.yml`. The top-level **`services`** section is always required. The sections **`networks`**, **`volumes`** and **`configs`** are optional maps of named objects. Each can be blank, `{}` or hold settings.",
    "Compose creates a **default network** named `<project>_default`. Inside it, **service names resolve as host names**, so one container can reach another at `http://netbox:8080`. The old **links** feature (`docker run --link`) is not needed.",
    "Containers are **ephemeral**. When you remove them, their data goes too. **Named volumes** are managed by Docker and survive `down` and `up`. A **bind mount** maps a host path into the container and is useful for development code and configuration.",
    "Compose is how many teams run their automation tools (for example NetBox, a database and a Python tool) in a repeatable way on a laptop or a server."
  ],
  why: [
    "A Compose file is reproducible documentation of how your tool stack runs. Anyone can start the same stack with one command. It also lets you split services onto different networks, much like VLANs or VRFs.",
    "The exam asks which keyword gives a behaviour, what depends_on really guarantees, how networks segment services and how secrets should be handled."
  ],
  how: [
    "In a service, `image` selects a prebuilt image (always pin a tag in practice), or `build` builds from a Dockerfile. `ports` maps `\"host:container\"` and you can bind to loopback with `127.0.0.1:8080:8080` to restrict access. `environment` sets variables and supports `${VAR}` substitution from the shell or a `.env` file, and the **shell wins over `.env`**.",
    "`volumes` entries that start with a host path are bind mounts, and entries with a name are Docker-managed volumes. Add `:ro` for read-only. `restart: unless-stopped` controls behaviour after a crash or reboot. `container_name` sets a fixed name, but use it sparingly because it blocks running multiple instances.",
    "**depends_on** controls **start order only**: the container is started, but the application inside may not be ready. To wait for readiness, add a **healthcheck** to the dependency and use `condition: service_healthy`.",
    "**Networks** segment services like VLANs or VRFs. Services on different networks cannot talk to each other. In the guide's example, the database joins only `backend`, so it is unreachable from outside. NetBox joins both `frontend` and `backend`, so it bridges them. The automation container joins `backend` only.",
    "**Profiles** make a service optional. A service with `profiles: [monitoring]` starts only when you run with `--profile monitoring`.",
    "The main commands: `docker compose up -d` starts detached, and running it again after an edit recreates only the changed services. `docker compose down` stops and removes. `docker compose exec` runs a command inside a running container, which is faster, while `docker compose run` starts a new one-off container. For secrets, keep them in `.env` (which is in `.gitignore`) and share a `.env.example` with example values."
  ],
  tables: [
    { title: 'Key service properties', head: ['Property', 'Meaning'], rows: [
      ['image / build', 'Use an image, or build from a Dockerfile'],
      ['ports', '"host:container" mapping. 127.0.0.1 restricts to the local host'],
      ['environment', 'Variables with ${VAR} substitution from shell or .env (shell wins)'],
      ['volumes', 'Host path = bind mount. Name = Docker-managed volume. :ro = read-only'],
      ['depends_on', 'Start order only. Add healthcheck and condition: service_healthy for readiness'],
      ['restart', 'Behaviour after crash or reboot, for example unless-stopped'],
      ['networks', 'Segment services like VLANs or VRFs. Different networks cannot talk'],
      ['profiles', 'Optional services started on demand'],
      ['container_name', 'Fixed name. Use sparingly because it blocks multiple instances']
    ] },
    { title: 'Compose commands', head: ['Command', 'Use'], rows: [
      ['docker compose up -d', 'Start detached. Re-run after edits to recreate only changed services'],
      ['docker compose down', 'Stop and remove containers and networks. Named volumes remain'],
      ['docker compose exec', 'Run a command in a running container'],
      ['docker compose run', 'Start a new one-off container']
    ] }
  ],
  analogy: { title: 'Staging a restaurant opening', text: "Compose is the opening checklist for a restaurant. It lists the kitchen, the dining room and the stockroom (services), the corridors between them (networks) and the freezers that keep food overnight (volumes). depends_on is 'open the kitchen door before the waiters come in', but it does not promise the ovens are hot. A health check is the cook saying 'ovens ready', and condition: service_healthy is the waiter waiting for that call before taking orders. The stockroom door is only reachable from the kitchen, never from the street." },
  steps: [
    { t: 'List the services', d: 'Define each container with an image, ports, environment and volumes.' },
    { t: 'Design the networks', d: 'Put the database on backend only. Put the front-facing app on both networks.' },
    { t: 'Persist data', d: 'Use named volumes for databases and bind mounts for configuration, read-only where you can.' },
    { t: 'Add health checks', d: 'Give the database a healthcheck and use service_healthy in depends_on.' },
    { t: 'Keep secrets in .env', d: 'Add .env to .gitignore and share .env.example with example values.' },
    { t: 'Start and inspect', d: 'docker compose up -d, then docker compose exec to test connectivity by service name.' }
  ],
  cli: [
    { cmd: `services:
  netbox:
    image: netboxcommunity/netbox:latest      # always pin a tag in practice
    ports: ["127.0.0.1:8080:8080"]            # "host:container"; loopback restricts it
    environment:
      DB_PASSWORD: \${DB_PASSWORD}             # from shell or .env
    volumes:
      - ./config:/etc/netbox/config:ro        # bind mount, read-only
      - netbox-media:/opt/netbox/netbox/media # named volume
    networks: [frontend, backend]
    depends_on:
      netbox-db: {condition: service_healthy}
    restart: unless-stopped`, mode: 'Compose · netbox service', explain: 'Binds only to loopback, reads the password from the environment, mixes a bind mount and a named volume, joins two networks and waits for a healthy database.' },
    { cmd: `  netbox-db:
    image: postgres:15-alpine
    volumes: [db-data:/var/lib/postgresql/data]
    networks: [backend]
    healthcheck: {test: ["CMD-SHELL", "pg_isready -U netbox"], interval: 10s, timeout: 5s, retries: 5}
  prometheus:
    image: prom/prometheus:latest
    profiles: [monitoring]`, mode: 'Compose · database and profile', explain: 'The database is on backend only and reports readiness with pg_isready. Prometheus starts only with the monitoring profile.' },
    { cmd: `networks: {frontend: {}, backend: {}}
volumes: {db-data: {}, netbox-media: {}}`, mode: 'Compose · top-level sections', explain: 'Named networks and volumes are optional maps. Empty braces mean default settings.' },
    { cmd: `docker compose up -d
docker compose exec netbox curl -s http://netbox-db:5432
docker compose --profile monitoring up -d
docker compose down`, mode: 'Shell · common commands', explain: 'Start detached, test name resolution from inside a container, start with an optional profile, and stop everything. Named volumes stay after down.' },
    { cmd: `DB_PASSWORD=change-me
# .env.example holds example values only
# .env is listed in .gitignore`, mode: '.env · secrets', explain: 'Keep real secrets in .env, never committed. Share .env.example with example values so others know which variables to set.' }
  ],
  useCases: [
    { t: 'Local source of truth', d: 'Run NetBox with its database and cache on a laptop with one command.' },
    { t: 'Segmented automation stack', d: 'Database on backend only, UI on frontend, automation tool on backend. Mirrors network segmentation.' },
    { t: 'Optional monitoring', d: 'A Prometheus service in a profile that starts only when needed.' },
    { t: 'Reproducible CI environment', d: 'The same Compose file recreates the environment in a pipeline job.' }
  ],
  mistakes: [
    { t: 'Believing depends_on waits for readiness', d: 'It only orders container start. Use healthcheck with condition: service_healthy.' },
    { t: 'Publishing the database port', d: 'Keep it on the backend network and do not publish it to the host.' },
    { t: 'Committing .env', d: 'Add it to .gitignore and share .env.example with example values instead.' },
    { t: 'Using latest tags in production', d: 'Pin the image tag so a rebuild does not change behaviour.' }
  ],
  troubleshooting: [
    { symptom: 'The app crashes at start with a database connection error', check: 'Did the app start before the database was ready?', fix: 'Add a healthcheck to the database and depends_on with condition: service_healthy.' },
    { symptom: 'One service cannot reach another by name', check: 'Are both services on the same network?', fix: 'Add the services to a common network. Services on different networks cannot talk.' },
    { symptom: 'Data disappears after docker compose down', check: 'Is the data in a named volume or only inside the container?', fix: 'Mount a named volume at the data path. Named volumes persist across down and up.' }
  ],
  exam: [
    "**services** is always required. **networks, volumes, configs** are optional.",
    "Default network **<project>_default**. **Service names resolve as hostnames** (http://netbox:8080). Links are not needed.",
    "**depends_on = start order only**. For readiness add a **healthcheck** and **condition: service_healthy**.",
    "**Host path = bind mount** (dev code and config). **Name = Docker-managed volume** (persistent data). **:ro** read-only.",
    "**Networks segment services** like VLANs or VRFs. Different networks cannot talk. DB on backend only, NetBox on both, automation on backend.",
    "**profiles** start optional services on demand. **docker compose up -d** recreates only changed services. **exec** runs in a running container, **run** starts a new one.",
    "**Shell environment wins over .env.** Keep secrets in .env (in .gitignore) and share .env.example."
  ],
  quiz: [
    { q: 'What does depends_on guarantee by itself?', options: ['The dependency is fully ready', 'The dependency container is started first', 'The dependency is restarted on failure', 'Nothing starts without it'], answer: 1, why: 'depends_on controls start order only. For readiness, add a healthcheck and condition: service_healthy.' },
    { q: 'How can netbox reach the database service in the same Compose network?', options: ['By container IP only', 'By its service name as a hostname', 'Only through published ports', 'It cannot'], answer: 1, why: 'Compose gives each service a DNS name equal to its service name on the shared network.' },
    { q: 'Which volume type keeps database data across docker compose down and up?', options: ['A bind mount of /tmp', 'A named volume', 'The container writable layer', 'An environment variable'], answer: 1, why: 'Named volumes are managed by Docker and persist beyond container removal.' },
    { q: 'Which keyword lets a service start only when you pass --profile monitoring?', options: ['depends_on', 'profiles', 'restart', 'networks'], answer: 1, why: 'profiles marks optional services that start on demand.' },
    { q: 'Where should real passwords for a Compose stack be kept?', options: ['In the docker-compose.yml', 'In .env that is listed in .gitignore, with a .env.example for dummy values', 'In the image name', 'In the service name'], answer: 1, why: 'Keep secrets out of the committed file. Share only an example file with dummy values.' }
  ],
  flash: [
    { q: 'Which top-level section is required?', a: 'services.' },
    { q: 'Does depends_on wait for readiness?', a: 'No. It only orders start. Use healthcheck and condition: service_healthy.' },
    { q: 'Bind mount versus named volume?', a: 'Bind mount: host path. Named volume: Docker-managed and persistent.' },
    { q: 'How do services find each other?', a: 'By service name as a DNS hostname on the shared network.' },
    { q: 'What do profiles do?', a: 'Make services optional so they start only with --profile.' },
    { q: 'exec versus run?', a: 'exec runs in a running container. run starts a new one-off container.' }
  ],
  glossary: [
    { term: 'Service', def: 'A container definition in a Compose file.' },
    { term: 'Volume', def: 'Persistent storage managed by Docker.' },
    { term: 'Bind mount', def: 'A host folder mapped into a container.' },
    { term: 'Healthcheck', def: 'A command that tells Docker whether a container is ready.' },
    { term: 'Profile', def: 'A tag that makes a service optional.' },
    { term: 'Compose project', def: 'A named set of services started together.' }
  ],
  conceptual: false,
};
