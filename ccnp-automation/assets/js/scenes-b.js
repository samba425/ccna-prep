/* Animated scenes, part B: modules 4 and 5 (IaC, Git, CI/CD, CML, Docker Compose).
   Same format as the other scenes, see docs/CONTENT_SPEC.md. Lessons reference them by id via `anim`. */
(function () {
  const Z = (window.Z2H = window.Z2H || {}); const S = (Z.scenes = Z.scenes || {});
  const n = (id, type, x, y, label, sub, info, w) => { const o = { id, type, x, y, label, info }; if (sub) o.sub = sub; if (w) o.w = w; return o; };
  const p = (path, label, color, more) => Object.assign({ path, label, color: color || 'blue' }, more || {});

  S['iac-loop'] = {
    title: 'The closed loop of Infrastructure as Code',
    nodes: [
      n('git', 'db', 110, 190, 'Git repo', 'source of truth', 'Version-controlled, human-readable files (YAML, JSON, HCL, CSV) that state the intent.'),
      n('plan', 'box', 310, 70, 'Plan', 'dry run', 'Shows what would change without changing anything.', 90),
      n('rev', 'user', 540, 70, 'Review', 'a person', 'A second pair of eyes reads the plan before anything is applied.'),
      n('app', 'box', 700, 190, 'Apply', 'dev, then prod', 'Runs the change. Dev and staging come first, then production.', 100),
      n('net', 'router', 540, 310, 'Network', 'actual state', 'The live devices, which hold the actual state.'),
      n('mon', 'box', 310, 310, 'Drift check', 'monitor', 'Compares live state to the repo on a schedule and in CI.', 110),
    ],
    links: [['git', 'plan'], ['plan', 'rev'], ['rev', 'app'], ['app', 'net'], ['net', 'mon'], ['mon', 'git']],
    steps: [
      { title: 'Edit versioned files', text: 'Intent lives in files that anyone can read. You change the file, not the device. This is the source of truth.', focus: ['git'], pkts: [p(['git', 'plan'], 'edit intent files', 'violet')] },
      { title: 'Plan or dry run', text: 'terraform plan or ansible-playbook --check --diff shows the difference between desired and actual state and changes nothing.', focus: ['plan'], pkts: [p(['git', 'plan'], 'desired state', 'cyan')] },
      { title: 'Review', text: 'A person reads the plan in a merge request. Skipping plan review is a named pitfall.', focus: ['rev'], pkts: [p(['plan', 'rev'], 'plan output', 'amber')] },
      { title: 'Apply carefully', text: 'Apply to dev or staging first, then to production. Only what differs is changed, which is idempotency at work.', focus: ['app', 'net'], pkts: [p(['rev', 'app'], 'approved', 'green'), p(['app', 'net'], 'minimal change', 'blue')] },
      { title: 'Monitor for drift', text: 'Drift is live config that no longer matches the repo, for example after a manual fix. A scheduled check finds it.', focus: ['net', 'mon'], pkts: [p(['net', 'mon'], 'read actual state', 'amber')] },
      { title: 'Close the loop', text: 'Fix drift by re-applying the repo, or by committing the manual change if it was right. To roll back, revert the file and apply again.', focus: ['mon', 'git'], pkts: [p(['mon', 'git'], 'drift found', 'red')], mark: [['mon', 'git', 'hot']] },
    ],
  };

  S['git-flow'] = {
    title: 'The daily Git flow from edit to merged',
    nodes: [
      n('wd', 'laptop', 100, 190, 'Working dir', 'your files', 'The files you edit. Git sees them as modified until you stage them.'),
      n('idx', 'box', 300, 80, 'Staging area', 'git add', 'The index. It holds exactly the changes that go into the next commit.', 110),
      n('loc', 'db', 300, 300, 'Local commits', 'git commit', 'Your local history. Commits are snapshots with a message.'),
      n('org', 'server', 520, 190, 'origin', 'GitLab remote', 'The default name for the remote server. Created by git clone.'),
      n('rev', 'user', 700, 90, 'Reviewer', 'merge request', 'Reads the diff and the pipeline result in the merge request.'),
      n('main', 'db', 700, 300, 'main', 'merged', 'The shared branch. A merge request merges your branch into it.'),
    ],
    links: [['wd', 'idx'], ['idx', 'loc'], ['loc', 'org'], ['org', 'rev'], ['rev', 'main'], ['org', 'main']],
    steps: [
      { title: 'Branch for the change', text: 'git switch -c feature/guest-vlan makes one branch per change, so your work stays separate from main.', focus: ['wd'], say: { wd: 'feature/guest-vlan' } },
      { title: 'Stage what you choose', text: 'git add moves chosen files into the staging area. You decide exactly what goes into the next commit.', focus: ['wd', 'idx'], pkts: [p(['wd', 'idx'], 'git add vlan.yml', 'cyan')] },
      { title: 'Commit small', text: 'git commit -m records a snapshot locally. Small commits with clear messages are easy to review and to undo.', focus: ['idx', 'loc'], pkts: [p(['idx', 'loc'], 'git commit -m', 'violet')] },
      { title: 'Push to origin', text: 'git push -u origin feature/guest-vlan publishes the branch. The first push sets the upstream.', focus: ['loc', 'org'], pkts: [p(['loc', 'org'], 'git push -u origin', 'blue')] },
      { title: 'Review in a merge request', text: 'The reviewer reads the diff. The pipeline can block the merge until checks pass.', focus: ['org', 'rev'], pkts: [p(['org', 'rev'], 'merge request', 'amber')] },
      { title: 'Merge and clean up', text: 'After approval the branch is merged into main and then deleted. Locally, git pull --ff-only is the safest way to sync.', focus: ['rev', 'main'], pkts: [p(['rev', 'main'], 'merge', 'green')], mark: [['rev', 'main', 'ok']] },
    ],
  };

  S['git-undo'] = {
    title: 'Which undo command? Ask whether the commit was shared',
    nodes: [
      n('bad', 'box', 100, 190, 'A mistake', 'in Git', 'Something needs to be undone. First decide how far it has travelled.', 100),
      n('loc', 'box', 310, 80, 'Local only', 'not pushed', 'Nobody else has these commits yet, so rewriting history is acceptable.', 110),
      n('pub', 'box', 310, 300, 'Already pushed', 'shared branch', 'Others may have pulled it. Do not rewrite shared history.', 120),
      n('rst', 'box', 530, 80, 'git reset', 'rewrites history', 'Moves the branch back. --soft keeps index and files, --mixed resets the index, --hard also discards working files.', 110),
      n('rev', 'box', 530, 300, 'git revert', 'new commit', 'Adds a new commit that inverts an earlier one. History and audit trail stay intact.', 110),
      n('fil', 'box', 710, 190, 'git restore', 'one file', 'Discards or recovers a single file. Nothing is committed until you do it yourself.', 110),
    ],
    links: [['bad', 'loc'], ['bad', 'pub'], ['loc', 'rst'], ['pub', 'rev'], ['bad', 'fil']],
    steps: [
      { title: 'Ask: was it pushed?', text: 'This one question picks the tool. Local history can be rewritten. Shared history should not be.', focus: ['bad', 'loc', 'pub'] },
      { title: 'Local only: reset', text: 'git reset <sha> moves the branch back and rewrites history. Use it for local clean-up before you push, never on shared branches.', focus: ['loc', 'rst'], pkts: [p(['loc', 'rst'], 'git reset --soft', 'amber')] },
      { title: 'Pushed: revert', text: 'git revert <sha> creates a new commit that undoes the old one. The audit trail stays, so it is the safe choice on main.', focus: ['pub', 'rev'], pkts: [p(['pub', 'rev'], 'git revert <sha>', 'green')], mark: [['pub', 'rev', 'ok']] },
      { title: 'One file: restore', text: 'git restore --source=<ref> <file> brings back one file. The older form is git checkout -- path.', focus: ['bad', 'fil'], pkts: [p(['bad', 'fil'], 'git restore file', 'cyan')] },
      { title: 'Other tools to remember', text: 'git stash shelves uncommitted edits when you switch branches. git cherry-pick <sha> copies one commit onto another branch, which is meant for hotfixes.', focus: ['bad'] },
    ],
  };

  S['ci-pipeline'] = {
    title: 'A three-stage network pipeline: validate, test, deploy',
    nodes: [
      n('dev', 'laptop', 100, 310, 'Engineer', 'git push', 'Pushes a change or opens a merge request. That starts a pipeline.'),
      n('repo', 'server', 110, 150, 'GitLab repo', '.gitlab-ci.yml', 'Holds the code and the pipeline file in the repository root.'),
      n('val', 'box', 310, 150, 'Validate', 'lint, syntax', 'yamllint, ansible-lint and syntax checks. The cheapest, safest place to catch errors.', 100),
      n('tst', 'box', 490, 150, 'Test', 'clean lab', 'Spin up a clean lab, apply the change and run tests.', 90),
      n('dep', 'box', 670, 150, 'Deploy', 'when: manual', 'Roll out to production, often with a manual approval.', 100),
      n('run', 'server', 400, 320, 'Runner', 'executes jobs', 'The machine that runs each job. Self-hosted GitLab needs your own runners.'),
    ],
    links: [['dev', 'repo'], ['repo', 'val'], ['val', 'tst'], ['tst', 'dep'], ['run', 'val'], ['run', 'tst'], ['run', 'dep']],
    steps: [
      { title: 'A push starts a pipeline', text: 'A commit starts a pipeline. A pipeline is jobs grouped in stages. Stages run in order. Jobs in the same stage run in parallel.', focus: ['dev', 'repo'], pkts: [p(['dev', 'repo'], 'git push', 'blue')] },
      { title: 'Validate first', text: 'Lint and syntax checks run first. A failure here stops the pipeline before anything touches a device.', focus: ['val', 'run'], pkts: [p(['repo', 'val'], 'start pipeline', 'violet'), p(['run', 'val'], 'yamllint .', 'cyan')] },
      { title: 'Test in a clean lab', text: 'The test stage builds a lab from scratch, applies the change with --check --diff or for real, then runs checks.', focus: ['tst', 'run'], pkts: [p(['val', 'tst'], 'validate passed', 'green'), p(['run', 'tst'], 'run tests', 'cyan')] },
      { title: 'Deploy with approval', text: 'Production deploy waits for a person to click Play when it uses when: manual. Rules can allow it only on main.', focus: ['dep'], pkts: [p(['tst', 'dep'], 'tests passed', 'green')], say: { dep: 'waiting for Play' } },
      { title: 'Why it matters', text: 'Networks gain speed, consistency, traceability from change to commit to review to deployment, and safety from validation and approval gates.', focus: ['val', 'tst', 'dep'], mark: [['val', 'tst', 'ok'], ['tst', 'dep', 'ok']] },
    ],
  };

  S['pipeline-fail'] = {
    title: 'Four families of pipeline failure, found in the job log',
    nodes: [
      n('log', 'box', 110, 200, 'Job log', 'start here', 'Always read the job log first. The message points to one of four families.', 100),
      n('yml', 'box', 390, 60, 'YAML or schema', 'before it starts', 'Syntax or keyword mistakes caught before the pipeline runs. Example: unknown keys: stags.', 130),
      n('var', 'box', 390, 150, 'Missing var', 'undefined', 'A CI variable is not defined or misnamed. Example: NETBOX_TOKEN: unbound variable.', 130),
      n('fil', 'box', 390, 240, 'Missing file', 'wrong path', 'A file is not committed to the branch or the path is wrong. Example: No such file or directory.', 130),
      n('net', 'router', 390, 330, 'Connectivity', 'SSH or API', 'The runner cannot reach the device. Example: Connection timed out.', 130),
      n('eng', 'user', 680, 200, 'Engineer', 'applies the fix', 'Match the message to the family, then apply the fix for that family.'),
    ],
    links: [['log', 'yml'], ['log', 'var'], ['log', 'fil'], ['log', 'net'], ['yml', 'eng'], ['var', 'eng'], ['fil', 'eng'], ['net', 'eng']],
    steps: [
      { title: 'Read the job log', text: 'The log shows the exact error line. Match it to a family before you change anything.', focus: ['log'] },
      { title: 'YAML and schema', text: 'Look for mapping values are not allowed here or unknown keys. Fix indentation and spelling, and lint in the IDE or CI.', focus: ['yml', 'eng'], pkts: [p(['log', 'yml'], 'unknown keys: stags', 'red')] },
      { title: 'Missing variables', text: 'Messages such as is undefined, unbound variable or KeyError mean a CI variable is missing. Define it in project, group or pipeline settings with the exact name.', focus: ['var', 'eng'], pkts: [p(['log', 'var'], 'is undefined', 'red')] },
      { title: 'Missing files or wrong paths', text: 'Is the file committed to the pipeline branch? Is the working directory right? Prefer relative paths.', focus: ['fil', 'eng'], pkts: [p(['log', 'fil'], 'No such file', 'red')] },
      { title: 'Connectivity', text: 'Permission denied, No route to host and timeouts are environment problems, not YAML problems. If you cannot reach the device from your workstation, the runner cannot either.', focus: ['net', 'eng'], pkts: [p(['log', 'net'], 'Connection timed out', 'red')] },
    ],
  };

  S['cml-ci'] = {
    title: 'Build, test and tear down a lab on every push',
    nodes: [
      n('push', 'laptop', 100, 190, 'git push', 'a change', 'A change is pushed to GitLab and triggers the pipeline.'),
      n('ci', 'server', 300, 190, 'CI runner', 'Python job', 'Runs a script that uses the CML Python library.'),
      n('cml', 'server', 490, 80, 'CML server', 'REST API', 'Cisco Modeling Labs controller. Builds labs from API calls or imported YAML.'),
      n('lab', 'router', 690, 80, 'R1 and R2', 'real NOS VMs', 'Virtual nodes running real Cisco operating systems. They pass real traffic.'),
      n('tst', 'box', 490, 300, 'Run tests', 'Ansible, pyATS', 'Apply the change and check the result against expected state.', 110),
      n('end', 'box', 690, 300, 'Tear down', 'stop and wipe', 'Remove the lab so the next run starts clean.', 100),
    ],
    links: [['push', 'ci'], ['ci', 'cml'], ['cml', 'lab'], ['ci', 'tst'], ['tst', 'lab'], ['tst', 'end']],
    steps: [
      { title: 'A push starts the job', text: 'The pipeline runs a Python script on a runner. The script connects to the CML server.', focus: ['push', 'ci'], pkts: [p(['push', 'ci'], 'pipeline starts', 'blue')] },
      { title: 'Create or import the lab', text: 'virl2_client creates nodes and links, or imports a saved topology YAML. Importing a saved file is the best way to reuse a lab.', focus: ['ci', 'cml'], pkts: [p(['ci', 'cml'], 'create_lab()', 'violet')] },
      { title: 'Add day-0 config and start', text: 'Set node.config for the initial CLI, then lab.start(wait=True). The wait is key for CI because it blocks until nodes are ready.', focus: ['cml', 'lab'], pkts: [p(['cml', 'lab'], 'start nodes', 'cyan')] },
      { title: 'Apply the change and test', text: 'Ansible, Python or RESTCONF reach the lab as they would production, because CML nodes run real operating systems with the same APIs.', focus: ['tst', 'lab'], pkts: [p(['tst', 'lab'], 'apply and verify', 'green')] },
      { title: 'Tear it down', text: 'Report pass or fail through the exit code, then stop and wipe the lab so the next run is clean.', focus: ['tst', 'end'], pkts: [p(['tst', 'end'], 'exit 0, clean up', 'green')], mark: [['tst', 'end', 'ok']] },
    ],
  };

  S['compose-net'] = {
    title: 'Docker Compose: services, networks and start order',
    nodes: [
      n('you', 'user', 100, 80, 'Your browser', 'localhost:8080', 'Reaches the app through the published port. Bind to 127.0.0.1 to keep it local only.'),
      n('nb', 'server', 380, 80, 'netbox', 'frontend + backend', 'Joins both networks, so it bridges the outside and the database.'),
      n('db', 'db', 380, 300, 'netbox-db', 'backend only', 'The database joins only the backend network, so it is unreachable from outside.'),
      n('auto', 'laptop', 660, 190, 'automation', 'backend only', 'The automation container joins backend only. It reaches netbox and the db by service name.'),
      n('vol', 'db', 130, 300, 'db-data', 'named volume', 'A Docker-managed volume. Data survives docker compose down and up.'),
    ],
    links: [['you', 'nb'], ['nb', 'db'], ['auto', 'nb'], ['auto', 'db'], ['vol', 'db']],
    steps: [
      { title: 'One file, many services', text: 'docker-compose.yml (or compose.yml) defines services. The services section is always required. Networks, volumes and configs are optional.', focus: ['nb', 'db', 'auto'] },
      { title: 'Service names are hostnames', text: 'Compose creates a default network and each service name resolves by DNS, for example http://netbox:8080. Old links are not needed.', focus: ['auto', 'nb'], pkts: [p(['auto', 'nb'], 'http://netbox:8080', 'cyan')] },
      { title: 'Networks segment services', text: 'Custom networks work like VLANs. The DB sits only on backend. NetBox joins both. Services on different networks cannot talk.', focus: ['nb', 'db'], pkts: [p(['nb', 'db'], 'backend network', 'violet')], mark: [['you', 'nb', 'ok']] },
      { title: 'Start order is not readiness', text: 'depends_on only controls start order. Add a healthcheck on the database and condition: service_healthy so NetBox waits until it is really ready.', focus: ['db', 'nb'], pkts: [p(['db', 'nb'], 'healthy: pg_isready', 'green')] },
      { title: 'Volumes persist data', text: 'Containers are ephemeral. Put data in a named volume and it survives down and up. A bind mount, such as ./config:/etc/x:ro, shares a host folder, here read-only.', focus: ['vol', 'db'], pkts: [p(['vol', 'db'], 'persistent data', 'amber')] },
    ],
  };
})();
