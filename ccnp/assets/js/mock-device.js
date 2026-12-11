/* Simulated lab shell: a tiny virtual file system, a safe command parser, and a working model of Git.
   This is an educational simulator. It is not a real shell and runs nothing on your computer.
   Other lab tools (ansible, terraform, curl, pyats, openssl, docker) are added per lab in labs.js. */
(function () {
  const Z = window.Z2H, h = Z.h;
  const Sh = (Z.Shell = {});

  /* ---------- parsing ---------- */
  Sh.tokenize = function (line) {
    const out = []; let cur = '', has = false, qd = false, q = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === q) q = null;
        else if (c === '\\' && q === '"' && i + 1 < line.length && '"\\$'.includes(line[i + 1])) cur += line[++i];
        else cur += c;
        continue;
      }
      if (c === '"' || c === "'") { q = c; has = true; qd = true; continue; }
      if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; continue; }
      if (/\s/.test(c)) { if (has) { out.push({ v: cur, q: qd }); cur = ''; has = false; qd = false; } continue; }
      cur += c; has = true;
    }
    if (q) return { error: 'syntax error: unexpected end of input while looking for a matching ' + q };
    if (has) out.push({ v: cur, q: qd });
    return out;
  };
  const E = (m) => ({ out: m, fail: true });
  Sh.err = E;

  /* ---------- tiny hash for commit ids ---------- */
  const hex = (str) => { let a = 5381, b = 52711; for (let i = 0; i < str.length; i++) { a = ((a * 33) ^ str.charCodeAt(i)) >>> 0; b = ((b * 31) + str.charCodeAt(i) * 7) >>> 0; } return (a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0')); };

  /* ---------- session ---------- */
  Sh.create = function (opts) {
    opts = opts || {};
    const s = {
      user: opts.user || 'student', host: opts.host || 'lab', dir: opts.dir || '~/lab',
      fs: Object.assign({}, opts.files || {}), perms: {}, log: [], flags: {}, cmds: {}, pending: null, state: {}, git: null,
      banner: opts.banner || '', helpText: opts.help || '',
    };
    s.prompt = () => (s.pending ? s.pending.prompt : s.user + '@' + s.host + ':' + s.dir + '$ ');
    Object.keys(core).forEach((k) => (s.cmds[k] = core[k]));
    if (opts.git) Sh.addGit(s, opts.git === true ? {} : opts.git);
    s.exec = (line) => run(s, line);
    return s;
  };

  function run(s, line) {
    if (s.pending) { const p = s.pending; s.pending = null; const r = p.fn(line); return finish(s, line, r); }
    line = line.trim(); if (!line) return '';
    const toks = Sh.tokenize(line);
    if (toks.error) return finish(s, line, E(toks.error));
    if (toks.some((t) => !t.q && t.v === '|')) return finish(s, line, E('This lab shell does not support pipes. Run each command on its own line.'));
    // split on unquoted &&
    const groups = [[]]; toks.forEach((t) => { if (!t.q && t.v === '&&') groups.push([]); else groups[groups.length - 1].push(t); });
    let outAll = [], fail = false;
    for (const g of groups) {
      if (!g.length) continue;
      let redir = null; const args = [];
      for (let i = 0; i < g.length; i++) { const t = g[i]; if (!t.q && (t.v === '>' || t.v === '>>')) { redir = { op: t.v, file: g[i + 1] && g[i + 1].v }; i++; } else args.push(t.v); }
      if (redir && !redir.file) { outAll.push('syntax error: missing file name after ' + redir.op); fail = true; break; }
      const name = args[0], fn = s.cmds[name];
      let r;
      if (!fn) r = E(name + ': command not found. Type help to see what this lab supports.');
      else { try { r = fn(s, args.slice(1), line); } catch (e) { r = E('internal error: ' + (e && e.message)); } }
      if (r && r.pending) { s.pending = r.pending; r = r.out || ''; }
      const o = r && typeof r === 'object' ? r.out : r; const f = !!(r && typeof r === 'object' && r.fail);
      if (redir && !f) {
        const prev = redir.op === '>>' && s.fs[redir.file] != null ? s.fs[redir.file] : '';
        s.fs[redir.file] = prev + (o == null ? '' : String(o)) + (o ? '\n' : '');
      } else if (o != null && o !== '') outAll.push(String(o));
      if (f) { fail = true; break; }
    }
    return finish(s, line, { out: outAll.join('\n'), fail, clear: groups.length === 1 && args0(groups[0]) === 'clear' });
  }
  const args0 = (g) => (g[0] ? g[0].v : '');
  function finish(s, line, r) {
    const out = r && typeof r === 'object' ? r.out : r; const fail = !!(r && r.fail);
    s.log.push({ line: line.trim(), out: out == null ? '' : String(out), fail });
    return { out: out == null ? '' : String(out), fail, clear: !!(r && r.clear) };
  }
  Sh.ran = (s, re) => s.log.some((c) => re.test(c.line) && !c.fail);
  Sh.ranOut = (s, re, outRe) => s.log.some((c) => re.test(c.line) && !c.fail && outRe.test(c.out));

  /* ---------- core commands ---------- */
  const esc = (str) => String(str).replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  const core = {
    help: (s) => s.helpText || 'Commands: ls, cat, echo, touch, rm, pwd, clear, sed, grep, chmod',
    pwd: (s) => '/home/' + s.user + '/' + s.dir.replace('~/', ''),
    whoami: (s) => s.user,
    clear: () => '',
    ls: (s, a) => {
      const long = a.some((x) => /^-\w*l/.test(x)); const names = Object.keys(s.fs).filter((n) => n.indexOf('/') < 0 || true).sort();
      const showAll = a.some((x) => /^-\w*a/.test(x)); const vis = names.filter((n) => showAll || n[0] !== '.');
      if (!vis.length) return '';
      if (!long) return vis.join('  ');
      return 'total ' + vis.length * 4 + '\n' + vis.map((n) => (s.perms[n] || '-rw-r--r--') + ' 1 ' + s.user + ' ' + s.user + ' ' + String(s.fs[n].length).padStart(5) + ' Dec 11 09:00 ' + n).join('\n');
    },
    cat: (s, a) => { if (!a.length) return E('cat: missing file name'); const o = []; for (const f of a) { if (s.fs[f] == null) return E('cat: ' + f + ': No such file or directory'); o.push(s.fs[f].replace(/\n$/, '')); } return o.join('\n'); },
    echo: (s, a) => { let nl = true, interp = false; while (a[0] === '-n' || a[0] === '-e') { if (a[0] === '-n') nl = false; else interp = true; a = a.slice(1); } const t = a.join(' '); return interp ? esc(t) : t; },
    printf: (s, a) => { if (!a.length) return ''; let i = 1; return esc(a[0]).replace(/%s/g, () => (a[i++] == null ? '' : a[i - 1])).replace(/\n$/, ''); },
    touch: (s, a) => { if (!a.length) return E('touch: missing file operand'); a.forEach((f) => { if (s.fs[f] == null) s.fs[f] = ''; }); return ''; },
    rm: (s, a) => { const f = a.filter((x) => x[0] !== '-'); if (!f.length) return E('rm: missing operand'); for (const x of f) { if (s.fs[x] == null) return E("rm: cannot remove '" + x + "': No such file or directory"); delete s.fs[x]; delete s.perms[x]; } return ''; },
    chmod: (s, a) => {
      if (a.length < 2) return E('chmod: missing operand');
      const m = a[0], f = a[1]; if (s.fs[f] == null) return E("chmod: cannot access '" + f + "': No such file or directory");
      const oct = { 0: '---', 1: '--x', 2: '-w-', 3: '-wx', 4: 'r--', 5: 'r-x', 6: 'rw-', 7: 'rwx' };
      if (/^[0-7]{3}$/.test(m)) s.perms[f] = '-' + m.split('').map((d) => oct[d]).join('');
      else return E("chmod: invalid mode: '" + m + "'. This lab supports numeric modes such as 600.");
      return '';
    },
    grep: (s, a) => {
      const p = a.filter((x) => x[0] !== '-'); if (p.length < 2) return E('usage: grep PATTERN FILE'); const re = new RegExp(p[0], a.includes('-i') ? 'i' : '');
      if (s.fs[p[1]] == null) return E('grep: ' + p[1] + ': No such file or directory');
      const m = s.fs[p[1]].split('\n').filter((l) => re.test(l)); return m.length ? m.join('\n') : { out: '', fail: true };
    },
    sed: (s, a) => {
      const inplace = a.includes('-i'); const rest = a.filter((x) => x !== '-i');
      if (rest.length < 2) return E("usage: sed -i 's/old/new/' FILE");
      const m = rest[0].match(/^s(.)(.*?)\1(.*?)\1(g?)$/); if (!m) return E("sed: only the form 's/old/new/' is supported in this lab");
      const f = rest[1]; if (s.fs[f] == null) return E('sed: can\'t read ' + f + ': No such file or directory');
      let re; try { re = new RegExp(m[2], m[4] ? 'g' : ''); } catch (e) { return E('sed: bad pattern'); }
      const res = s.fs[f].split('\n').map((l) => l.replace(re, m[3])).join('\n');
      if (inplace) { s.fs[f] = res; return ''; } return res.replace(/\n$/, '');
    },
  };
  Sh.core = core;

  /* ---------- Git model ---------- */
  Sh.addGit = function (s, o) {
    const G = (s.git = { init: !!o.init, branch: 'main', tips: {}, commits: {}, seq: 0, idx: {}, merging: null, conflicts: [], remote: null, pushed: {}, cfg: { name: o.name || '', email: o.email || '' }, detached: false });
    const snap = (id) => (id ? G.commits[id].files : {});
    const tip = () => G.tips[G.branch] || null;
    const head = () => snap(tip());
    const short = (id) => id.slice(0, 7);
    const dirtyTracked = () => { const hs = head(); return Object.keys(Object.assign({}, G.idx, hs)).some((f) => G.idx[f] !== hs[f]) || Object.keys(G.idx).some((f) => s.fs[f] !== G.idx[f]); };
    const ancestors = (id) => { const seen = new Set(), st = [id]; while (st.length) { const c = st.pop(); if (!c || seen.has(c)) continue; seen.add(c); const k = G.commits[c]; st.push(k.p1, k.p2); } return seen; };
    const needRepo = () => (G.init ? null : E('fatal: not a git repository (or any of the parent directories): .git'));
    const newCommit = (msg, files, p1, p2) => {
      G.seq++; const k = msg + '|' + G.seq + '|' + JSON.stringify(files) + (p1 || ''); const id = (hex(k) + hex(k + 'a') + hex(k + 'b')).slice(0, 40); G.commits[id] = { id, msg, files: Object.assign({}, files), p1: p1 || null, p2: p2 || null, n: G.seq }; return id;
    };
    const setTree = (files) => { const old = head(); Object.keys(old).forEach((f) => { delete s.fs[f]; }); Object.keys(files).forEach((f) => { s.fs[f] = files[f]; }); G.idx = Object.assign({}, files); };
    const status = () => {
      const hs = head(), staged = [], unst = [], untr = [];
      Object.keys(Object.assign({}, G.idx, hs)).sort().forEach((f) => { if (G.idx[f] !== hs[f]) staged.push((hs[f] == null ? 'new file:   ' : G.idx[f] == null ? 'deleted:    ' : 'modified:   ') + f); });
      Object.keys(G.idx).sort().forEach((f) => { if (G.conflicts.includes(f)) return; if (s.fs[f] == null) unst.push('deleted:    ' + f); else if (s.fs[f] !== G.idx[f]) unst.push('modified:   ' + f); });
      Object.keys(s.fs).sort().forEach((f) => { if (G.idx[f] == null && hs[f] == null && !G.ignored(f)) untr.push(f); });
      return { staged, unst, untr };
    };
    G.ignored = (f) => /^\.env$/.test(f) && s.fs['.gitignore'] && /(^|\n)\.env(\n|$)/.test(s.fs['.gitignore']);
    const rel = (str) => { const m = str.match(/^HEAD~(\d+)$/); if (str === 'HEAD') return tip(); if (m) { let c = tip(); for (let i = 0; i < Number(m[1]) && c; i++) c = G.commits[c].p1; return c; } if (G.tips[str]) return G.tips[str]; const hit = Object.keys(G.commits).find((i) => i.startsWith(str)); return hit || null; };
    const lineDiff = (a, b) => { const A = (a || '').split('\n'), B = (b || '').split('\n'); const o = []; A.forEach((l) => { if (!B.includes(l) && l !== '') o.push('-' + l); }); B.forEach((l) => { if (!A.includes(l) && l !== '') o.push('+' + l); }); return o; };

    const cmds = {
      init: () => { if (G.init) return 'Reinitialized existing Git repository in ' + s.dir + '/.git/'; G.init = true; return 'Initialized empty Git repository in ' + s.dir + '/.git/\nhint: the default branch is named main in this lab.'; },
      config: (a) => { const f = a.filter((x) => x !== '--global'); if (f[0] === 'user.name') { if (f[1] == null) return G.cfg.name; G.cfg.name = f[1]; return ''; } if (f[0] === 'user.email') { if (f[1] == null) return G.cfg.email; G.cfg.email = f[1]; return ''; } return ''; },
      status: () => {
        const r = needRepo(); if (r) return r; const st = status(); const o = ['On branch ' + G.branch];
        if (!tip()) o.push('', 'No commits yet');
        if (G.merging) o.push('You have unmerged paths.' + (G.conflicts.length ? '\n  (fix conflicts and run "git commit")\n\nUnmerged paths:\n' + G.conflicts.map((f) => '\tboth modified:   ' + f).join('\n') : '\n  (all conflicts fixed: run "git commit")'));
        if (st.staged.length) o.push('', 'Changes to be committed:', ...st.staged.map((x) => '\t' + x));
        if (st.unst.length) o.push('', 'Changes not staged for commit:', ...st.unst.map((x) => '\t' + x));
        if (st.untr.length) o.push('', 'Untracked files:', ...st.untr.map((x) => '\t' + x));
        if (!st.staged.length && !st.unst.length && !st.untr.length && !G.merging) o.push(tip() ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
        return o.join('\n');
      },
      add: (a) => {
        const r = needRepo(); if (r) return r; if (!a.length) return 'Nothing specified, nothing added.';
        for (const f of a) {
          if (f === '.' || f === '-A' || f === '--all') { Object.keys(s.fs).forEach((x) => { if (!G.ignored(x)) G.idx[x] = s.fs[x]; }); Object.keys(G.idx).forEach((x) => { if (s.fs[x] == null) delete G.idx[x]; }); G.conflicts = []; }
          else if (s.fs[f] != null) { G.idx[f] = s.fs[f]; G.conflicts = G.conflicts.filter((c) => c !== f); }
          else if (G.idx[f] != null) delete G.idx[f];
          else return E("fatal: pathspec '" + f + "' did not match any files");
        }
        return '';
      },
      commit: (a) => {
        const r = needRepo(); if (r) return r;
        if (G.conflicts.length) return E('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use "git add" to mark resolution.');
        let msg = null; const all = a.some((x) => /^-\w*a/.test(x) && x !== '-m');
        const mi = a.findIndex((x) => x === '-m' || x === '-am'); if (mi >= 0) msg = a[mi + 1];
        if (all) Object.keys(G.idx).forEach((f) => { if (s.fs[f] == null) delete G.idx[f]; else G.idx[f] = s.fs[f]; });
        const hs = head(); const same = Object.keys(Object.assign({}, G.idx, hs)).every((f) => G.idx[f] === hs[f]);
        if (G.merging) { msg = msg || "Merge branch '" + G.merging + "'"; const p2 = G.tips[G.merging]; const id = newCommit(msg, G.idx, tip(), p2); G.tips[G.branch] = id; G.merging = null; return '[' + G.branch + ' ' + short(id) + '] ' + msg; }
        if (same) return E(tip() ? 'On branch ' + G.branch + '\nnothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
        if (!msg) return E('Aborting commit due to empty commit message. Use: git commit -m "your message"');
        const n = Object.keys(G.idx).filter((f) => G.idx[f] !== hs[f]).length; const id = newCommit(msg, G.idx, tip());
        G.tips[G.branch] = id; return '[' + G.branch + (n && !hs.length && Object.keys(hs).length === 0 && G.commits[id].p1 == null ? ' (root-commit)' : '') + ' ' + short(id) + '] ' + msg + '\n ' + n + ' file' + (n === 1 ? '' : 's') + ' changed';
      },
      log: (a) => {
        const r = needRepo(); if (r) return r; if (!tip()) return E("fatal: your current branch '" + G.branch + "' does not have any commits yet");
        const ids = [...ancestors(tip())].map((i) => G.commits[i]).sort((x, y) => y.n - x.n);
        const dec = (id) => { const t = Object.keys(G.tips).filter((b) => G.tips[b] === id).map((b) => (b === G.branch ? 'HEAD -> ' + b : b)); if (G.tips[G.branch] === id) t.sort((x) => (x.startsWith('HEAD') ? -1 : 1)); return t.length ? ' (' + t.join(', ') + ')' : ''; };
        if (a.includes('--oneline') || a.includes('--graph')) return ids.map((c) => (a.includes('--graph') ? (c.p2 ? '*   ' : '* ') : '') + short(c.id) + dec(c.id) + ' ' + c.msg).join('\n');
        return ids.map((c) => 'commit ' + c.id + dec(c.id) + '\nAuthor: ' + (G.cfg.name || 'Student') + ' <' + (G.cfg.email || 'student@example.com') + '>\nDate:   Fri Dec 11 09:00:00 2026\n\n    ' + c.msg + '\n').join('\n');
      },
      branch: (a) => {
        const r = needRepo(); if (r) return r; const f = a.filter((x) => x[0] !== '-');
        if (a.includes('-d') || a.includes('-D')) { const b = f[0]; if (!G.tips[b]) return E("error: branch '" + b + "' not found."); if (b === G.branch) return E('error: Cannot delete branch \'' + b + '\' checked out'); delete G.tips[b]; return 'Deleted branch ' + b + '.'; }
        if (!f.length) { if (!tip()) return '* ' + G.branch; return Object.keys(G.tips).sort().map((b) => (b === G.branch ? '* ' : '  ') + b).join('\n'); }
        if (!tip()) return E('fatal: not a valid object name: \'' + G.branch + '\'.'); if (G.tips[f[0]]) return E("fatal: a branch named '" + f[0] + "' already exists");
        G.tips[f[0]] = tip(); return '';
      },
      checkout: (a, sw) => {
        const r = needRepo(); if (r) return r; const f = a.filter((x) => x[0] !== '-'); const make = a.includes('-b') || a.includes('-c');
        if (a.includes('--') || (!make && f.length && !G.tips[f[0]] && s.fs[f[0]] != null)) { f.forEach((x) => { if (G.idx[x] != null) s.fs[x] = G.idx[x]; }); return ''; }
        if (!f.length) return E('error: switch: missing branch name');
        const b = f[0];
        if (make) { if (G.tips[b]) return E("fatal: a branch named '" + b + "' already exists"); if (!tip()) { G.branch = b; return "Switched to a new branch '" + b + "'"; } G.tips[b] = tip(); G.branch = b; return "Switched to a new branch '" + b + "'"; }
        if (!G.tips[b]) return E("error: pathspec '" + b + "' did not match any file(s) known to git" + (sw ? '\nfatal: invalid reference: ' + b : ''));
        if (b === G.branch) return "Already on '" + b + "'";
        const target = snap(G.tips[b]); const hs = head();
        const dirty = Object.keys(G.idx).some((x) => (s.fs[x] !== G.idx[x] || G.idx[x] !== hs[x]) && target[x] !== hs[x]);
        if (dirty) return E('error: Your local changes would be overwritten by checkout.\nPlease commit your changes or stash them before you switch branches.');
        const keepDirty = {}; Object.keys(G.idx).forEach((x) => { if (s.fs[x] !== G.idx[x]) keepDirty[x] = s.fs[x]; });
        setTree(target); Object.keys(keepDirty).forEach((x) => { if (target[x] == null) s.fs[x] = keepDirty[x]; }); G.branch = b; return "Switched to branch '" + b + "'";
      },
      switch: (a) => cmds.checkout(a.map((x) => (x === '-c' ? '-b' : x)), true),
      merge: (a) => {
        const r = needRepo(); if (r) return r; const b = a.filter((x) => x[0] !== '-')[0]; if (!b) return E('fatal: no branch specified');
        if (!G.tips[b]) return E('merge: ' + b + ' - not something we can merge');
        if (dirtyTracked()) return E('error: Your local changes would be overwritten by merge.\nCommit or stash your changes first.');
        const ours = tip(), theirs = G.tips[b]; if (ours === theirs || ancestors(ours).has(theirs)) return 'Already up to date.';
        if (ancestors(theirs).has(ours)) { setTree(snap(theirs)); G.tips[G.branch] = theirs; return 'Updating ' + short(ours) + '..' + short(theirs) + '\nFast-forward'; }
        const A = ancestors(ours), B = ancestors(theirs); const common = [...A].filter((i) => B.has(i)).sort((x, y) => G.commits[y].n - G.commits[x].n)[0];
        const base = snap(common), os = snap(ours), ts = snap(theirs), out = {}, conf = [];
        Object.keys(Object.assign({}, base, os, ts)).forEach((f) => {
          const bb = base[f], oo = os[f], tt = ts[f];
          if (oo === tt) { if (oo != null) out[f] = oo; } else if (oo === bb) { if (tt != null) out[f] = tt; } else if (tt === bb) { if (oo != null) out[f] = oo; }
          else { conf.push(f); out[f] = '<<<<<<< HEAD\n' + (oo || '').replace(/\n$/, '') + '\n=======\n' + (tt || '').replace(/\n$/, '') + '\n>>>>>>> ' + b + '\n'; }
        });
        if (conf.length) {
          Object.keys(out).forEach((f) => { s.fs[f] = out[f]; }); G.idx = Object.assign({}, os); Object.keys(out).forEach((f) => { if (!conf.includes(f)) G.idx[f] = out[f]; });
          G.merging = b; G.conflicts = conf; return E(conf.map((f) => 'Auto-merging ' + f + '\nCONFLICT (content): Merge conflict in ' + f).join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.');
        }
        const id = newCommit("Merge branch '" + b + "'", out, ours, theirs); G.tips[G.branch] = id; setTree(out);
        return "Merge made by the 'ort' strategy.\n " + Object.keys(out).length + ' files in the tree';
      },
      diff: (a) => {
        const r = needRepo(); if (r) return r; const staged = a.includes('--staged') || a.includes('--cached'); const o = [];
        if (staged) { const hs = head(); Object.keys(Object.assign({}, G.idx, hs)).sort().forEach((f) => { if (G.idx[f] !== hs[f]) o.push('diff --git a/' + f + ' b/' + f, ...lineDiff(hs[f], G.idx[f])); }); }
        else Object.keys(G.idx).sort().forEach((f) => { if (s.fs[f] !== G.idx[f]) o.push('diff --git a/' + f + ' b/' + f, ...lineDiff(G.idx[f], s.fs[f])); });
        return o.join('\n');
      },
      restore: (a) => {
        const r = needRepo(); if (r) return r; const st = a.includes('--staged'); const f = a.filter((x) => x[0] !== '-'); if (!f.length) return E('fatal: you must specify path(s) to restore');
        for (const x of f) { if (st) { const hv = head()[x]; if (hv == null) delete G.idx[x]; else G.idx[x] = hv; } else { if (G.idx[x] == null) return E("error: pathspec '" + x + "' did not match any file(s) known to git"); s.fs[x] = G.idx[x]; } }
        return '';
      },
      reset: (a) => {
        const r = needRepo(); if (r) return r; const mode = a.includes('--hard') ? 'hard' : a.includes('--soft') ? 'soft' : 'mixed'; const t = a.filter((x) => x[0] !== '-')[0] || 'HEAD';
        const f = a.filter((x) => x[0] !== '-' && s.fs[x] != null);
        if (f.length && !a.some((x) => /^HEAD/.test(x))) { f.forEach((x) => { const hv = head()[x]; if (hv == null) delete G.idx[x]; else G.idx[x] = hv; }); return ''; }
        const id = rel(t); if (!id) return E("fatal: ambiguous argument '" + t + "': unknown revision");
        G.tips[G.branch] = id; if (mode !== 'soft') G.idx = Object.assign({}, snap(id)); if (mode === 'hard') { Object.keys(s.fs).forEach((x) => { if (G.idx[x] == null && (head()[x] != null || true) && Object.keys(G.commits).some((k) => G.commits[k].files[x] != null)) delete s.fs[x]; }); Object.keys(G.idx).forEach((x) => { s.fs[x] = G.idx[x]; }); }
        return 'HEAD is now at ' + short(id) + ' ' + G.commits[id].msg;
      },
      revert: (a) => {
        const r = needRepo(); if (r) return r; const t = a.filter((x) => x[0] !== '-')[0] || 'HEAD'; const id = rel(t); if (!id) return E("fatal: bad revision '" + t + "'");
        if (dirtyTracked()) return E('error: your local changes would be overwritten by revert.');
        const c = G.commits[id], p = snap(c.p1), cur = Object.assign({}, head());
        Object.keys(Object.assign({}, c.files, p)).forEach((f) => { if (c.files[f] !== p[f]) { if (p[f] == null) delete cur[f]; else cur[f] = p[f]; } });
        const nid = newCommit('Revert "' + c.msg + '"', cur, tip()); G.tips[G.branch] = nid; setTree(cur);
        return '[' + G.branch + ' ' + short(nid) + '] Revert "' + c.msg + '"\n This reverts commit ' + id + '.';
      },
      remote: (a) => {
        const r = needRepo(); if (r) return r; if (a[0] === 'add') { G.remote = { name: a[1], url: a[2] }; return ''; }
        if (a[0] === '-v' || a[0] === 'show' || !a.length) return G.remote ? G.remote.name + '\t' + G.remote.url + ' (fetch)\n' + G.remote.name + '\t' + G.remote.url + ' (push)' : '';
        return '';
      },
      push: (a) => {
        const r = needRepo(); if (r) return r; if (!G.remote) return E('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>');
        if (!tip()) return E('error: src refspec ' + G.branch + ' does not match any');
        const first = !G.pushed[G.branch]; G.pushed[G.branch] = tip();
        return 'Enumerating objects: 5, done.\nWriting objects: 100% (3/3), done.\nTo ' + G.remote.url + '\n ' + (first ? '* [new branch]      ' : '   ' + short(tip()) + '  ') + G.branch + ' -> ' + G.branch + (a.includes('-u') ? "\nbranch '" + G.branch + "' set up to track '" + G.remote.name + '/' + G.branch + "'." : '');
      },
      show: () => { const r = needRepo(); if (r) return r; const c = G.commits[tip()]; return c ? 'commit ' + c.id + '\n\n    ' + c.msg : E('fatal: your current branch has no commits'); },
    };
    G.cmds = cmds; G.status = status; G.short = short; G.tip = tip; G.head = head; G.ancestors = ancestors;
    s.cmds.git = (sess, a) => { const sub = a[0]; if (!sub) return 'usage: git <command> [<args>]\nCommon: init status add commit log branch checkout switch merge diff restore reset revert remote push'; if (!cmds[sub]) return E("git: '" + sub + "' is not a git command in this lab. Try: init status add commit log branch checkout merge diff restore reset revert."); return cmds[sub](a.slice(1)); };
    return G;
  };

  /* ---------- terminal UI ---------- */
  Sh.mount = function (host, s, opts) {
    opts = opts || {};
    const out = h('div', { class: 'term-out', role: 'log', 'aria-live': 'polite' }), inp = h('input', { class: 'term-in', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'Terminal input' }), pr = h('span', { class: 'term-pr' });
    const term = h('div', { class: 'term', onclick: () => { if (!window.getSelection().toString()) inp.focus(); } },
      h('div', { class: 'term-bar' }, h('i', { style: { background: '#ff5f56' } }), h('i', { style: { background: '#ffbd2e' } }), h('i', { style: { background: '#27c93f' } }), h('span', null, (opts.title || 'lab shell') + ' · simulated, runs nothing on your computer')), out, h('div', { class: 'term-row' }, pr, inp));
    host.innerHTML = ''; host.append(term);
    const hist = []; let hp = 0; const setPr = () => { pr.textContent = s.prompt(); };
    const hl = (t) => Z.esc(t).replace(/(^|\n)(\s*)(fatal:|error:|Error:|Error\b|ERROR|FAILED!|fatal: \[|CONFLICT|HTTP\/1\.1 [45]\d\d[^\n]*)/g, '$1$2<span class="t-bad">$3</span>').replace(/(Apply complete!|Plan:[^\n]*|changed=\d+|ok=\d+|HTTP\/1\.1 [23]\d\d[^\n]*|Verified OK|Switched to[^\n]*)/g, '<span class="t-ok">$1</span>').replace(/(^|\n)(\s*)([+]\s[^\n]*)/g, '$1$2<span class="t-ok">$3</span>').replace(/(^|\n)(\s*)([-]\s[^\n]*)/g, '$1$2<span class="t-bad">$3</span>');
    const print = (txt, cls) => { if (txt === '' || txt == null) return; out.append(h('div', { class: 'term-line ' + (cls || ''), html: cls === 'cmd' ? txt : hl(txt) })); out.scrollTop = out.scrollHeight; };
    const runLine = (line) => {
      print('<span class="t-pr">' + Z.esc(s.prompt()) + '</span>' + Z.esc(line), 'cmd');
      const r = s.exec(line); if (r.clear) out.innerHTML = ''; else print(r.out);
      if (line.trim()) { hist.push(line); hp = hist.length; } setPr(); opts.onCommand && opts.onCommand(line, r); out.scrollTop = out.scrollHeight;
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; runLine(v); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hp > 0) inp.value = hist[--hp]; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); inp.value = hp < hist.length - 1 ? hist[++hp] : ((hp = hist.length), ''); }
      else if (e.key === 'Tab') { e.preventDefault(); const w = inp.value.split(/\s+/).pop(); const c = Object.keys(s.fs).filter((f) => f.startsWith(w) && w); if (c.length === 1) inp.value = inp.value.slice(0, inp.value.length - w.length) + c[0]; }
    });
    setPr(); print((s.banner || 'Lab shell ready.') + '\nType help to see the commands in this lab. Use Up for history and Tab to complete file names.\n');
    return { run: runLine, focus: () => inp.focus(), print, clear: () => { out.innerHTML = ''; } };
  };
})();
