#!/usr/bin/env node
/* For every lab: all tasks must be incomplete at the start, and complete after running the model solution. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const sandbox = { console, btoa, atob, unescape, escape, encodeURIComponent, decodeURIComponent };
sandbox.window = sandbox; vm.createContext(sandbox);
['cli-sim.js', 'labs.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', f), 'utf8'), sandbox));
const Z = sandbox.Z2H, CLI = Z.CLI;
let bad = 0;
const ids = vm.runInContext('0', sandbox) === 0 && fs.readFileSync(path.join(__dirname, '../content/curriculum.js'), 'utf8').match(/labIds = \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
if (JSON.stringify(ids) !== JSON.stringify(Z.labs.map((l) => l.id))) { console.log('FAIL lab ids differ from curriculum labIds', ids, Z.labs.map((l) => l.id)); bad++; }
Z.labs.forEach((lab) => {
  const d = Z.labDevice(lab); const cmds = [];
  const pre = lab.tasks.map((t) => { try { return !!t.check(d, cmds); } catch (e) { return 'ERR ' + e.message; } });
  pre.forEach((r, i) => { if (r !== false) { console.log(`FAIL ${lab.id} task ${i + 1} should start incomplete (got ${r}): ${lab.tasks[i].t}`); bad++; } });
  const log = [];
  lab.solution.forEach((c) => { cmds.push(c); const out = CLI.exec(d, c); log.push(c + ' => ' + String(out || '').split('\n')[0]); if (/^% (Invalid|Ambiguous|Incomplete)/.test(out || '')) { console.log(`FAIL ${lab.id}: solution line rejected: "${c}" -> ${out}`); bad++; } });
  lab.tasks.forEach((t, i) => { let r; try { r = !!t.check(d, cmds); } catch (e) { r = 'ERR ' + e.message; } if (r !== true) { console.log(`FAIL ${lab.id} task ${i + 1} not satisfied by solution: ${t.t} (${r})`); bad++; } });
  if (!lab.tasks.length || !lab.solution.length || !lab.brief.length) { console.log('FAIL empty lab ' + lab.id); bad++; }
  console.log((bad ? '' : 'ok   ') + lab.id + ' (' + lab.tasks.length + ' tasks)');
});
console.log(bad ? `\n${bad} problem(s)` : '\nAll labs verified: tasks start incomplete and the solution completes them.');
process.exit(bad ? 1 : 0);
