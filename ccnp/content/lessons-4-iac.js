/* Module 4: Infrastructure as Code and Git (blueprint 2.1, 2.6). Source: Guide 2 sections 1 and 2. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['iac-state'] = {
  id: 'iac-state',
  hook: "Infrastructure as Code means the repo is right and the device is wrong whenever they disagree, and your job is to notice and fix that gap.",

  what: [
    "**Infrastructure as Code (IaC)** means you keep your network intent in **human-readable files**, such as YAML, JSON, HCL or CSV. These files are the **source of truth**. Tools read them and work out how to reach that state. This is **declarative** (what you want), unlike an imperative CLI script (the steps to take).",
    "An IaC setup has three components: the **source of truth files**, a **deployment engine** (Terraform, Ansible, Nornir, Python or a vendor controller), and the **workflow** around them. The tool can change over time. The approach does not.",
    "**Desired state** is what the files say. **Actual state** is what the live devices have. **Configuration drift** is the gap between them, caused by manual fixes or by failed deployments. IaC lets you detect that gap, and close it by applying the files again.",
    "**State enforcement** is the process that closes the gap: **read** the desired state, **discover** the current state, **calculate the difference**, **apply** only what is needed, and **verify**. It depends on **idempotency**, which means the same operation repeated gives the same result."
  ],
  why: [
    "Manual changes are fast but leave no record, and nobody can say what the network should look like. IaC gives you review, history, repeatability and an easy rollback: revert the file and apply again.",
    "On the exam, \"network state\" in this topic means intended configuration, not counters or logs. Questions test the closed-loop workflow, the choice of data format, how each engine enforces state, and how to gate a pipeline on drift."
  ],
  how: [
    "The **closed-loop workflow** has five steps: edit the versioned files, plan or dry-run, review, apply (to dev or staging first, then production), and monitor for drift. Then the loop starts again.",
    "Choose the data format to fit the job. **CSV** suits spreadsheets and bulk edits but is flat. **YAML** is the most readable and supports comments and hierarchy, and it is native to Ansible variables, but it is whitespace-sensitive. **JSON** is strict and maps one to one to RESTCONF and YANG payloads, but it is verbose and has no comments. **HCL** is native to Terraform with plan, diff and apply, but it is only for Terraform. Terraform can also read other formats with `jsondecode(file())`, `yamldecode` and `csvdecode`.",
    "Each engine enforces state in its own way. **Ansible** modules read the current state and compute the change. With `state: present`, the item must exist and match, but nothing else is pruned. With `state: replaced`, the configuration must match exactly and undeclared items are pruned (the exact behaviour depends on the module). **Terraform** does a three-way compare: **desired** (.tf files), **observed** (what the provider reads) and **known** (the state file). **Python** loads the desired data, fetches the observed data over RESTCONF, NETCONF or an API, uses set differences (desired minus current to add, current minus desired to remove) and applies the minimal change.",
    "Drift gates in CI turn detection into a hard stop. `ansible-playbook --check --diff` makes no changes and prints line differences. Grep the output for `changed=` greater than zero and exit with 2 when it is found. `terraform plan -detailed-exitcode` returns **0** when in sync, **2** when there are changes or drift, and **1** on error.",
    "Set clear **ownership boundaries** so enforcement never prunes things outside your team's scope. Avoid the named pitfalls: treating IaC as \"CLI in a wrapper\", skipping plan review, changing devices by hand and overloading one repository structure."
  ],
  tables: [
    { title: 'Choosing a data format', head: ['Format', 'Strengths', 'Weaknesses'], rows: [
      ['CSV', 'Spreadsheets, bulk edits, non-technical users', 'Flat and tabular only, no hierarchy'],
      ['YAML', 'Most readable, comments, hierarchy, native to Ansible variables', 'Whitespace-sensitive: use a linter or schema'],
      ['JSON', 'Strict and universal, maps one to one to RESTCONF and YANG payloads', 'Verbose, no comments'],
      ['HCL', 'Terraform-native: plan, diff, apply, comments, variables, modules', 'Terraform only, needs provider support, not a general data format']
    ] },
    { title: 'How each engine enforces state', head: ['Engine', 'How it enforces'], rows: [
      ['Ansible', 'Modules read current state and compute the change. present does not prune. replaced matches exactly and prunes (module-dependent)'],
      ['Terraform', 'Three-way compare of desired (.tf), observed (provider reads) and known (state file). Handles creates, updates and removals'],
      ['Python', 'Load desired, fetch observed, use set differences to add and remove, apply the minimal change']
    ] },
    { title: 'Drift gate exit codes', head: ['Tool', 'Command', 'Result'], rows: [
      ['Terraform', 'terraform plan -detailed-exitcode', '0 in sync, 2 changes or drift, 1 error'],
      ['Ansible', 'ansible-playbook --check --diff', 'Prints changes without applying. Script the check on changed count']
    ] }
  ],
  analogy: { title: 'A library with a catalogue', text: "The catalogue is the source of truth: it says which books should be on which shelf. A librarian walks the shelves, compares them with the catalogue, and moves only the books that are out of place. If a visitor puts a book back in the wrong spot (a manual change), the next walk-through finds the drift and fixes it. If the catalogue itself was wrong, you correct the catalogue first, because the catalogue, not the shelf, is what you trust." },
  steps: [
    { t: 'Describe intent in files', d: 'Write the VLANs, ACLs or routing settings you want in YAML, JSON, HCL or CSV.' },
    { t: 'Commit and plan', d: 'Open a merge request. CI runs a dry run (plan or --check --diff) and shows the result.' },
    { t: 'Review the plan', d: 'A person reads what will change. Skipping this is a named pitfall.' },
    { t: 'Apply in stages', d: 'Apply to dev or staging first and production after that.' },
    { t: 'Verify and monitor', d: 'Check the result and run a scheduled drift check that fails when the plan is not empty.' },
    { t: 'Roll back by reverting', d: 'If a change is bad, revert the file in Git and apply again.' }
  ],
  cli: [
    { cmd: `ansible-playbook -i inventory enforce_acl.yml --check --diff | tee /tmp/ans.out
grep -Eq "changed=([1-9][0-9]*)" /tmp/ans.out && exit 2`, mode: 'Shell · Ansible drift gate', explain: '--check makes no changes. --diff shows line differences. If the recap shows any changed count above zero, the script exits with code 2 so the pipeline fails.' },
    { cmd: `terraform plan -detailed-exitcode -out=tfplan
echo $?`, mode: 'Shell · Terraform drift gate', explain: 'Exit code 0 means in sync. 2 means changes or drift. 1 means an error. A pipeline can treat 2 as a failure.' },
    { cmd: `desired = set(load_yaml("vlans.yml"))
current = set(fetch_vlans_restconf())
to_add = desired - current
to_remove = current - desired`, mode: 'Python · set differences', explain: 'The Python enforcement pattern: compute what to add and what to remove, then apply only that minimal change.' },
    { cmd: `- name: Enforce ACL exactly
  cisco.ios.ios_acls:
    config: "{{ desired_acls }}"
    state: replaced`, mode: 'Ansible · replaced', explain: 'state: replaced makes the device match exactly and removes undeclared entries, depending on the module. present would add but not prune.' },
    { cmd: `locals {
  vlans = yamldecode(file("vlans.yml"))
}`, mode: 'Terraform · read YAML', explain: 'Terraform can read other data formats with yamldecode, jsondecode and csvdecode, so one data file can drive the whole plan.' }
  ],
  useCases: [
    { t: 'Nightly drift report', d: 'Run terraform plan -detailed-exitcode on a schedule. Exit 2 raises an alert that someone changed a device by hand.' },
    { t: 'Standard ACL enforcement', d: 'An Ansible playbook with state replaced keeps ACLs exactly as the repo says, for a clearly owned set of ACLs.' },
    { t: 'Fast rollback', d: 'A bad VLAN change is reverted in Git and re-applied, instead of retyping the old commands.' },
    { t: 'Bulk site onboarding', d: 'A CSV of sites feeds a Terraform or Python loop so non-technical staff can submit changes in a spreadsheet.' }
  ],
  mistakes: [
    { t: 'Treating IaC as a CLI script in a wrapper', d: 'The point is intent in files and enforced state, not the same commands run from a different place.' },
    { t: 'Skipping plan review', d: 'A plan exists so a person can catch a surprise before it reaches the network.' },
    { t: 'Changing devices by hand', d: 'Manual changes create drift and break trust in the repo.' },
    { t: 'Using replaced without ownership boundaries', d: 'Pruning can remove items that belong to another team. Define exactly what your automation owns.' }
  ],
  troubleshooting: [
    { symptom: 'The drift job fails every night', check: 'Read the diff. Did someone change a device by hand, or is the plan not idempotent?', fix: 'Either re-apply the repo, or commit the manual change if it was correct. Fix any non-idempotent code.' },
    { symptom: 'A replaced task removed settings you wanted to keep', check: 'Was the desired state complete for everything in that scope?', fix: 'Add the missing items to the source of truth, or narrow the scope so another team is not affected.' },
    { symptom: 'YAML data loads but behaves strangely', check: 'Is there an indentation or type problem such as an unquoted value?', fix: 'Lint the YAML and validate it against a schema before it reaches the deployment engine.' }
  ],
  exam: [
    "IaC source of truth lives in **version-controlled, human-readable files**. Declarative means **what**, imperative CLI scripts mean **how**.",
    "Three components: **source of truth, deployment engine, workflow**. Closed loop: **edit, plan, review, apply (dev first), monitor drift**.",
    "**Drift** is live config that diverges from the version-controlled intent. **Rollback = revert the file and re-apply.**",
    "Enforcement: **read, discover, diff, apply only what is needed, verify.** It rests on **idempotency**.",
    "Ansible **present** = exists and matches, no pruning. **replaced** = match exactly and prune (module-dependent).",
    "Terraform compares **desired (.tf), observed (provider), known (state)**.",
    "**terraform plan -detailed-exitcode**: 0 in sync, 2 changes or drift, 1 error. **ansible-playbook --check --diff** for dry-run drift."
  ],
  quiz: [
    { q: 'What does terraform plan -detailed-exitcode return when it finds drift?', options: ['0', '1', '2', '127'], answer: 2, why: 'Exit code 2 means changes or drift. 0 means in sync and 1 means an error.' },
    { q: 'Which Terraform comparison best describes how it enforces state?', options: ['Local file against remote file', 'Desired (.tf) against observed (provider) against known (state file)', 'Git branch against Git tag', 'Syslog against SNMP'], answer: 1, why: 'Terraform performs a three-way compare of desired, observed and known state.' },
    { q: 'You need a CSV that non-technical staff can edit for bulk changes. What is the main limitation of CSV?', options: ['It is flat, with no hierarchy', 'It cannot be edited in a spreadsheet', 'It is whitespace-sensitive', 'It only works with Terraform'], answer: 0, why: 'CSV is tabular only. YAML and JSON are used when you need hierarchy.' },
    { q: 'Which Ansible state matches the device exactly and prunes items you did not declare (module-dependent)?', options: ['present', 'merged', 'replaced', 'gathered'], answer: 2, why: 'replaced makes the configuration match what you declared and removes the rest. present does not prune.' },
    { q: 'A change goes wrong in production. What is the IaC rollback approach?', options: ['Type the old commands by hand', 'Revert the file in Git and apply again', 'Reboot the device', 'Delete the repository'], answer: 1, why: 'Because the files are the source of truth, reverting them and re-applying restores the previous state.' }
  ],
  flash: [
    { q: 'What is configuration drift?', a: 'Live configuration that no longer matches the version-controlled intent.' },
    { q: 'Closed-loop workflow?', a: 'Edit versioned files, plan, review, apply (dev first), monitor for drift.' },
    { q: 'Ansible present versus replaced?', a: 'present: no pruning. replaced: match exactly and prune (module-dependent).' },
    { q: 'terraform plan -detailed-exitcode meaning?', a: '0 in sync, 2 changes or drift, 1 error.' },
    { q: 'Ansible dry-run command?', a: 'ansible-playbook --check --diff' },
    { q: 'Which data format maps one to one to RESTCONF payloads?', a: 'JSON.' }
  ],
  glossary: [
    { term: 'Source of truth', def: 'The files that define the intended state of the network.' },
    { term: 'Desired state', def: 'The state described in the source of truth.' },
    { term: 'Actual state', def: 'The state the live devices really have.' },
    { term: 'Drift', def: 'The difference between desired and actual state.' },
    { term: 'Idempotency', def: 'Repeating an operation gives the same result.' },
    { term: 'Declarative', def: 'Describing the result you want, not the steps.' }
  ],
  conceptual: false,
};

Z2H.L['git-workflow'] = {
  id: 'git-workflow',
  hook: "Git is the audit trail for your network: every change, who made it, when, and why, as long as you commit the right things.",

  what: [
    "**Git** is a distributed version control system. For network automation it stores your **intent**: YAML, JSON and CSV data, Jinja2 templates, ACL and VLAN files, playbooks, roles, `group_vars` and `host_vars`, inventories and RESTCONF payloads.",
    "A **repository** (repo) holds the files and their full history. A **commit** is a snapshot with a message. A **branch** is a movable line of commits. **origin** is just the default name Git gives the remote repository when you clone it. In a fork workflow you also add a second remote, often called `upstream`.",
    "The **staging area** (also called the index) lets you choose exactly which changes go into the next commit. The working directory is where you edit files.",
    "Some things must **never** be committed. For Terraform, commit the `*.tf` files, modules, variables and `terraform.lock.hcl`, but never the state files or the `.terraform` directory. For Ansible Vault, commit the encrypted files but never the vault password. Never commit plaintext secrets. If one leaks, **rotate it and purge history**."
  ],
  why: [
    "Git gives you traceability: each network change is linked to a commit, a review and a deployment. It lets teams work in parallel on branches and merge safely, and it makes rollback simple.",
    "The exam tests the daily commands, what belongs in the repo, how a merge request flows, and safe syncing. They are straightforward when you know the workflow."
  ],
  how: [
    "Start a project with `git clone <url>`, or create one with `git init` and then `git remote add origin <url>`. Check what changed with `git status` and `git diff`. Stage a file with `git add <file>`. Record it with `git commit -m \"message\"`. Look at history with `git log --oneline -n 5`.",
    "Publish with `git push -u origin main`. The first push with `-u` sets the upstream so later you can use plain `git push` and `git pull`. Use `git fetch` to download remote changes without merging them. Use `git pull --ff-only` to sync safely: it only fast-forwards, and it fails if your history has diverged, which stops surprise merges.",
    "Use **one branch per change**. `git switch -c feature/guest-vlan` (or the older `git checkout -b`) creates and switches to a new branch. The standard flow is: branch, make small commits, push, open a **merge request** for review, merge, and delete the branch.",
    "To change a remote from HTTPS to SSH, run `git remote set-url origin git@host:group/repo.git`.",
    "Keep full device-config snapshots, such as `snapshots/<site>/<device>/<date>/running-config.txt`, in a separate folder or repository as **read-only evidence**. Change the network only by editing intent files, never by editing the snapshots."
  ],
  tables: [
    { title: 'Daily Git commands', head: ['Command', 'What it does'], rows: [
      ['git clone <url>', 'Copy a remote repo and set origin'],
      ['git status, git diff', 'See what changed'],
      ['git add <file>', 'Stage a file for the next commit'],
      ['git commit -m "msg"', 'Record a snapshot locally'],
      ['git log --oneline -n 5', 'Show recent history briefly'],
      ['git push -u origin main', 'Publish and set upstream on the first push'],
      ['git pull --ff-only', 'Safest sync: fast-forward only, fails if diverged'],
      ['git fetch', 'Download changes without merging'],
      ['git switch -c <branch>', 'Create and switch to a new branch']
    ] },
    { title: 'What goes in the repo', head: ['Commit it', 'Never commit it'], rows: [
      ['Playbooks, roles, templates, inventories, group_vars, host_vars', 'Plaintext secrets and passwords'],
      ['Terraform *.tf, modules, variables, terraform.lock.hcl', 'terraform.tfstate and the .terraform directory'],
      ['Ansible Vault encrypted files', 'The vault password'],
      ['RESTCONF payloads, YAML, JSON, CSV intent', 'Edited copies of device snapshots']
    ] }
  ],
  analogy: { title: 'A shared notebook with sticky notes', text: "The main branch is the official shared notebook. A branch is a photocopy you take to your desk so you can make changes without disturbing anybody. Each commit is a dated page with a note on what you changed. When you are ready, you hand your pages to a reviewer, who checks them and glues them into the official notebook. Because every page is dated and signed, you can always see who changed what, and you can undo one page without throwing away the book." },
  steps: [
    { t: 'Get the repo', d: 'git clone <url>, or git init and git remote add origin <url>.' },
    { t: 'Create a branch', d: 'git switch -c feature/guest-vlan so your work is isolated.' },
    { t: 'Edit, stage, commit', d: 'git add the files you choose and git commit with a clear message. Keep commits small.' },
    { t: 'Push the branch', d: 'git push -u origin feature/guest-vlan the first time.' },
    { t: 'Open a merge request', d: 'The pipeline runs. A reviewer approves. Checks can block the merge until they pass.' },
    { t: 'Sync and clean up', d: 'git switch main, git pull --ff-only, then delete the finished branch.' }
  ],
  cli: [
    { cmd: `git clone git@gitlab.example.com:net/automation.git
cd automation
git switch -c feature/guest-vlan`, mode: 'Git · start a change', explain: 'Copies the repo, then creates and switches to a new branch for this one change.' },
    { cmd: `git status
git diff
git add vlans.yml
git commit -m "Add guest VLAN 150"
git log --oneline -n 5`, mode: 'Git · stage and commit', explain: 'Check what changed, stage only vlans.yml, record it with a message, and show the last five commits.' },
    { cmd: `git push -u origin feature/guest-vlan
git pull --ff-only
git fetch`, mode: 'Git · publish and sync', explain: 'The first push sets the upstream. pull --ff-only fails if history diverged. fetch downloads without merging.' },
    { cmd: `git remote set-url origin git@gitlab.example.com:net/automation.git`, mode: 'Git · HTTPS to SSH', explain: 'Changes the URL of origin so pushes and pulls use SSH keys instead of an HTTPS password or token.' },
    { cmd: `*.tfstate
*.tfstate.*
.terraform/
.env
vault_pass.txt`, mode: '.gitignore · never commit', explain: 'Keeps Terraform state, local provider data, environment files and the vault password out of Git.' }
  ],
  useCases: [
    { t: 'Peer review of a VLAN change', d: 'The change is a small diff in a merge request. A teammate reads it before the pipeline deploys it.' },
    { t: 'Finding who changed an ACL', d: 'git log and the merge request history show who, when and why.' },
    { t: 'Evidence for audits', d: 'Read-only device snapshots stored by site, device and date show what the network looked like.' },
    { t: 'Working in parallel', d: 'Two engineers change different files on separate branches and merge both without clashing.' }
  ],
  mistakes: [
    { t: 'Committing the state file or .terraform directory', d: 'State can hold secrets and is not meant for Git. Use a remote backend.' },
    { t: 'Committing a plaintext password', d: 'If it leaks, rotate the secret and purge history. Deleting it in a later commit is not enough.' },
    { t: 'Using git pull when you want a safe sync', d: 'git pull --ff-only fails instead of creating a surprise merge.' },
    { t: 'Editing the snapshots to change the network', d: 'Snapshots are evidence. Change the network only by editing intent files.' }
  ],
  troubleshooting: [
    { symptom: 'git pull --ff-only fails', check: 'Has your branch diverged from the remote?', fix: 'Run git fetch, review the differences, then merge or rebase deliberately.' },
    { symptom: 'git push is rejected', check: 'Does the remote have commits you do not have, or is the upstream unset?', fix: 'Fetch and integrate the remote changes, or use git push -u origin <branch> the first time.' },
    { symptom: 'A secret was committed', check: 'Is it in the history and has it been pushed?', fix: 'Rotate the secret immediately, then purge it from history. A pre-commit hook can redact secrets in future.' }
  ],
  exam: [
    "Repo stores **intent** (YAML, JSON, CSV, templates, playbooks, inventories). Keep snapshots in a **separate, read-only** place.",
    "Terraform: commit ***.tf, modules, variables, terraform.lock.hcl**. **Never** commit state files or **.terraform**.",
    "Ansible Vault: commit **encrypted** files, **never the vault password**. Leaked secret: **rotate and purge history**.",
    "**git pull --ff-only** is the safest sync. **git fetch** downloads without merging. **git push -u origin main** sets upstream on the first push.",
    "**git switch -c** (or checkout -b) makes a branch. One branch per change.",
    "**origin** is the default remote label from git clone. A fork flow adds **upstream**.",
    "Flow: branch, small commits, push, merge request and review, merge, delete branch. The **staging area** picks what goes into the next commit."
  ],
  quiz: [
    { q: 'Which of these should NOT be committed to the repo?', options: ['A Jinja2 template', 'terraform.lock.hcl', 'terraform.tfstate', 'group_vars/all.yml'], answer: 2, why: 'State files can hold secrets and should live in a remote backend. The lock file, templates and variable files belong in Git.' },
    { q: 'What is the safest way to sync your branch with the remote?', options: ['git pull --ff-only', 'git reset --hard', 'git push --force', 'git stash drop'], answer: 0, why: 'ff-only fast-forwards if possible and fails if history diverged, so you never get a surprise merge.' },
    { q: 'What does the first push with -u do?', options: ['Deletes the remote branch', 'Sets the upstream so later push and pull need no arguments', 'Uploads secrets', 'Rewrites history'], answer: 1, why: 'git push -u origin main sets the upstream branch for the local branch.' },
    { q: 'A password was committed and pushed to the repo. What is the correct response?', options: ['Delete the file in a new commit and move on', 'Rotate the secret and purge history', 'Rename the branch', 'Nothing, the repo is private'], answer: 1, why: 'Anyone with history access can read the old commit. Rotate the secret first and then purge history.' },
    { q: 'What is origin?', options: ['A required branch name', 'The default label for the remote created by git clone', 'A merge strategy', 'A Terraform provider'], answer: 1, why: 'origin is just the default remote name. It is not special to Git beyond that convention.' }
  ],
  flash: [
    { q: 'Create a new branch and switch to it?', a: 'git switch -c feature/name (or git checkout -b).' },
    { q: 'What is the staging area?', a: 'The index. It holds exactly the changes that will go into the next commit.' },
    { q: 'What is origin?', a: 'The default name of the remote created by git clone.' },
    { q: 'Never commit what from Terraform?', a: 'terraform.tfstate and the .terraform directory.' },
    { q: 'Safe sync command?', a: 'git pull --ff-only' },
    { q: 'Where do device snapshots go?', a: 'A separate read-only folder or repo, such as snapshots/<site>/<device>/<date>/.' }
  ],
  glossary: [
    { term: 'Commit', def: 'A snapshot of staged changes with a message.' },
    { term: 'Branch', def: 'A movable line of commits used to isolate work.' },
    { term: 'Merge request', def: 'A GitLab review step before a branch is merged.' },
    { term: 'Staging area', def: 'The index where you choose what goes into the next commit.' },
    { term: 'Remote', def: 'A copy of the repo on a server, such as origin.' },
    { term: 'Fast-forward', def: 'Moving a branch pointer forward without creating a merge commit.' }
  ],
  conceptual: false,
};

Z2H.L['git-merge-undo'] = {
  id: 'git-merge-undo',
  hook: "One wrong undo command on a shared branch can erase your teammates' work, so choose between revert, reset, restore, stash and cherry-pick on purpose.",

  what: [
    "A **merge** combines the work of two branches. When the target branch has not moved since you branched, Git can do a **fast-forward** merge: it just moves the branch pointer, and no merge commit is created. A regular merge creates a **new commit** that joins both histories.",
    "A **conflict** happens when two branches change the same lines. Git stops, writes **conflict markers** into the file and asks you to decide. The markers are `<<<<<<<` (your current branch version), `=======` (the separator) and `>>>>>>>` (the incoming branch version).",
    "Git has several ways to undo work, and they behave very differently. **reset** moves a branch back and **rewrites history**. **revert** adds a new commit that inverts an old one and **keeps history**. **restore** brings back or discards one file. **stash** shelves uncommitted edits. **cherry-pick** copies one commit onto the current branch.",
    "A **squash merge** (`git merge --squash`, or the squash option in a GitLab merge request) collapses all the commits of a branch into a single commit on the target."
  ],
  why: [
    "Mistakes happen, and the right undo depends on whether the commit has been shared. A rewrite of shared history causes confusing failures for everyone who already pulled it.",
    "The exam describes a situation (a bad commit on main, a hotfix that must go to production, work in progress that must be set aside) and asks which command fits. The decision rules are short."
  ],
  how: [
    "To merge: `git switch main`, `git pull`, `git merge feature/acl-fix`. If Git reports a conflict, open the file, keep the lines you want, delete the three marker lines, then run `git add <file>` and `git merge --continue`.",
    "For undoing a **pushed** bad commit on main, use `git revert <sha>`. It creates a new commit that inverts the old one, so the history and audit trail stay intact. Do not use reset on a shared branch.",
    "For cleaning up **local** commits before you push, use `git reset <sha>`. The mode matters: `--soft` moves the branch but keeps the index and the files, `--mixed` (the default) also resets the index, and `--hard` also discards edits in the working tree. This is standard Git behaviour that is worth learning even though some courses show it only in tabs.",
    "To bring back or discard a single file, use `git restore <file>`, or `git restore --source=<ref> <file>` to recover it from another commit. The older form is `git checkout -- <path>`. No commit is created until you make one.",
    "To switch branches while you are in the middle of work, use `git stash`. Then `git stash list` shows the stack, `git stash pop` applies the newest entry and removes it, `git stash apply` applies without removing, and `git stash drop` deletes an entry.",
    "To copy one commit to another branch, find its SHA with `git log --oneline` and run `git cherry-pick <sha>`. This is meant for **hotfixes** to staging or production without merging other work, not for routine feature flow."
  ],
  tables: [
    { title: 'Which undo command?', head: ['Command', 'Effect', 'Use when'], rows: [
      ['git revert <sha>', 'New commit that inverts an earlier one, history intact', 'Undo on shared or pushed branches, audit trail kept'],
      ['git reset <sha>', 'Moves the branch back and rewrites history (--soft, --mixed, --hard)', 'Local clean-up before pushing. Never on shared branches'],
      ['git restore [--source=<ref>] <file>', 'Discard or recover one file', 'Single-file rollback'],
      ['git stash / pop / list / apply / drop', 'Shelve uncommitted edits on a stack', 'Switch branches in the middle of work'],
      ['git cherry-pick <sha>', 'Copy one commit onto the current branch', 'Hotfix without merging other work']
    ] },
    { title: 'git reset modes', head: ['Mode', 'Branch pointer', 'Index', 'Working files'], rows: [
      ['--soft', 'Moves', 'Kept', 'Kept'],
      ['--mixed (default)', 'Moves', 'Reset', 'Kept'],
      ['--hard', 'Moves', 'Reset', 'Discarded']
    ] }
  ],
  analogy: { title: 'Correcting a shared document', text: "Imagine a document that the whole team has already read. If you find a mistake, you do not secretly rewrite the old pages (reset), because people have copies. Instead you add a new page that says the earlier page is cancelled (revert), so everyone can follow what happened. If the mistake is still only in your private draft, you can tear up pages without telling anyone (reset). A stash is a drawer where you put half-finished pages while you deal with something urgent." },
  steps: [
    { t: 'Decide: pushed or local?', d: 'Shared history is never rewritten. Local-only history can be tidied.' },
    { t: 'Pushed bad commit: revert', d: 'Run git revert <sha> and push the new commit.' },
    { t: 'Local mistake: reset', d: 'Use git reset with --soft, --mixed or --hard depending on how much you want to keep.' },
    { t: 'One file: restore', d: 'git restore <file> discards changes, or use --source to recover an older version.' },
    { t: 'Interrupted: stash', d: 'git stash, switch branches, fix the urgent issue, switch back and git stash pop.' },
    { t: 'Hotfix: cherry-pick', d: 'Copy the single fix commit to the release branch with git cherry-pick <sha>.' }
  ],
  cli: [
    { cmd: `git switch main
git pull
git merge feature/acl-fix`, mode: 'Git · merge', explain: 'Merges the feature branch into main. If histories are linear it fast-forwards. Otherwise it creates a merge commit.' },
    { cmd: `<<<<<<< HEAD
permit tcp any host 10.0.0.5 eq 443
=======
permit tcp any host 10.0.0.5 eq 8443
>>>>>>> feature/acl-fix`, mode: 'File · conflict markers', explain: 'The first block is your current branch. The second is the incoming branch. Keep what you want and delete the three marker lines.' },
    { cmd: `git add acl.yml
git merge --continue`, mode: 'Git · finish the merge', explain: 'After fixing the file, stage it to mark the conflict as resolved, then continue the merge.' },
    { cmd: `git revert 3f2a9c1
git reset --soft HEAD~1
git restore --source=HEAD~1 vlans.yml`, mode: 'Git · undo options', explain: 'revert adds an inverse commit (safe on shared branches). reset --soft undoes the last local commit but keeps the changes staged. restore brings back one file from an older commit.' },
    { cmd: `git stash
git switch hotfix
git cherry-pick 3f2a9c1
git switch feature/x
git stash pop`, mode: 'Git · stash and cherry-pick', explain: 'Shelve unfinished work, copy one commit onto another branch as a hotfix, come back, and restore the shelved work.' }
  ],
  useCases: [
    { t: 'Bad ACL pushed to main', d: 'git revert keeps the evidence and restores the previous ACL through a normal pipeline.' },
    { t: 'Committed to the wrong local branch', d: 'reset --soft HEAD~1 undoes the commit and keeps the work staged so you can commit it on the right branch.' },
    { t: 'Urgent fix while mid-task', d: 'Stash your work, fix the issue, then pop the stash to continue.' },
    { t: 'Production hotfix', d: 'Cherry-pick the single fix commit to the production branch without bringing in unfinished features.' }
  ],
  mistakes: [
    { t: 'Using reset on a pushed branch', d: 'It rewrites history that others already have. Use revert on shared branches.' },
    { t: 'Using cherry-pick as the normal feature flow', d: 'It is meant for hotfixes. Normal work is merged by merge request.' },
    { t: 'Leaving conflict markers in the file', d: 'The three marker lines must be deleted, or the file is broken YAML or config.' },
    { t: 'Confusing reset --hard with --soft', d: '--hard discards working files. --soft keeps them.' }
  ],
  troubleshooting: [
    { symptom: 'Git says CONFLICT after a merge', check: 'Run git status to list the conflicted files, then open each one.', fix: 'Edit to keep the wanted lines, remove markers, git add the file, then git merge --continue.' },
    { symptom: 'You ran reset --hard and lost edits', check: 'Were the changes committed at any point?', fix: 'Committed work can often be found in git reflog. Uncommitted edits are gone, so prefer --soft or --mixed when unsure.' },
    { symptom: 'git stash pop reports a conflict', check: 'Did the branch change in the area you stashed?', fix: 'Resolve the conflict like a merge conflict, then drop the stash entry if it still exists.' }
  ],
  exam: [
    "**Fast-forward** only moves the branch pointer (no merge commit). A regular merge creates a **new commit** combining both histories.",
    "Conflict finish: **edit, git add, git merge --continue**. Markers: **<<<<<<< HEAD**, **=======**, **>>>>>>>**.",
    "Pushed bad commit on main: **git revert**, not reset. **reset rewrites history**.",
    "Reset modes: **--soft** keeps index and files, **--mixed** (default) resets the index, **--hard** also discards working-tree edits.",
    "**git restore [--source=<ref>] <file>** discards or recovers one file. **git stash / pop / list / apply / drop** shelves uncommitted work.",
    "**git cherry-pick <sha>** copies one commit: for hotfixes, not routine flow.",
    "**git merge --squash** (or GitLab squash option) collapses a branch into one commit."
  ],
  quiz: [
    { q: 'A bad commit has already been pushed to main. Which command is the right way to undo it?', options: ['git reset --hard', 'git revert <sha>', 'git stash', 'git restore .'], answer: 1, why: 'revert adds a new commit that inverts the bad one, so the shared history stays intact.' },
    { q: 'What does a fast-forward merge do?', options: ['Creates a merge commit', 'Moves the branch pointer without creating a merge commit', 'Deletes the source branch and its history', 'Squashes commits'], answer: 1, why: 'A fast-forward just moves the pointer when no divergence exists.' },
    { q: 'Which command copies one commit from another branch for a hotfix?', options: ['git stash pop', 'git cherry-pick <sha>', 'git reset --soft', 'git fetch'], answer: 1, why: 'cherry-pick copies a single commit onto the current branch.' },
    { q: 'Which reset mode also discards the edits in your working files?', options: ['--soft', '--mixed', '--hard', 'None, reset never touches files'], answer: 2, why: '--hard resets the index and also discards working-tree changes.' },
    { q: 'You are mid-task and must switch branches. What is the clean way to set aside uncommitted work?', options: ['git stash', 'git revert', 'git merge --abort', 'git push --force'], answer: 0, why: 'git stash shelves uncommitted edits so you can restore them later with pop.' }
  ],
  flash: [
    { q: 'Undo on a shared branch?', a: 'git revert <sha> (a new inverting commit).' },
    { q: 'Finish a conflict?', a: 'Edit the file, git add it, then git merge --continue.' },
    { q: 'What do the three conflict markers mean?', a: '<<<<<<< is the current branch, ======= separates, >>>>>>> is the incoming branch.' },
    { q: 'Cherry-pick is for what?', a: 'Hotfixes: copying one commit to another branch.' },
    { q: 'Shelve uncommitted work?', a: 'git stash, later git stash pop.' },
    { q: 'What is a squash merge?', a: 'A merge that collapses the branch commits into a single commit.' }
  ],
  glossary: [
    { term: 'Fast-forward', def: 'A merge that only moves the branch pointer.' },
    { term: 'Conflict', def: 'A situation where two branches change the same lines and Git needs your decision.' },
    { term: 'Revert', def: 'A new commit that undoes an earlier commit while keeping history.' },
    { term: 'Reset', def: 'Moves a branch back, rewriting history.' },
    { term: 'Stash', def: 'A shelf for uncommitted changes.' },
    { term: 'Cherry-pick', def: 'Copying a single commit onto the current branch.' }
  ],
  conceptual: false,
};
