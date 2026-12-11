#!/usr/bin/env node
/* Validates lesson content against docs/CONTENT_SPEC.md and checks blueprint coverage.
   Usage:  node tools/validate-content.js [--files content/lessons-a.js,content/lessons-b.js] [--coverage] [--strict-all]
   - Without --files it loads every content/lessons-*.js.
   - Lessons that are not written yet are reported as "missing" (an error only with --strict-all). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] || true); };
const strictAll = args.includes('--strict-all'), coverage = args.includes('--coverage');

const sandbox = {}; sandbox.window = sandbox; vm.createContext(sandbox);   // global object doubles as `window`, like a browser
const load = (f) => vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
load(path.join(ROOT, 'content/curriculum.js')); load(path.join(ROOT, 'content/blueprint.js'));
const Z = () => sandbox.window.Z2H;

let files = opt('--files') ? String(opt('--files')).split(',').map((f) => path.resolve(ROOT, f))
  : fs.readdirSync(path.join(ROOT, 'content')).filter((f) => /^lessons-.*\.js$/.test(f)).map((f) => path.join(ROOT, 'content', f));
files.forEach((f) => { try { load(f); } catch (e) { console.error('LOAD ERROR', f, e.message); process.exitCode = 1; } });

const NODE_TYPES = ['pc', 'laptop', 'server', 'switch', 'l3switch', 'router', 'firewall', 'ap', 'wlc', 'cloud', 'phone', 'controller', 'user', 'db', 'box'];
const COLORS = ['blue', 'green', 'amber', 'red', 'violet', 'cyan', 'pink'];
const FORBID = /\b(TODO|TBD|lorem|placeholder|coming soon|delve)\b|\u2014|\.\.\.\s*['"`]|\bXXX\b/i;
const errs = [], warns = [];
const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
const isStr = (s) => typeof s === 'string' && s.trim().length > 0;

function textOf(v) { if (v == null) return ''; if (typeof v === 'string') return v; if (Array.isArray(v)) return v.map(textOf).join(' '); if (typeof v === 'object') return Object.values(v).map(textOf).join(' '); return ''; }

function checkScene(id, sc, where) {
  const E = (m) => errs.push(`${id}: ${where}: ${m}`);
  if (!sc || typeof sc !== 'object') return E('scene missing');
  if (!isStr(sc.title)) E('scene.title missing');
  const nodes = sc.nodes || [], ids = new Set();
  if (nodes.length < 3 || nodes.length > 9) E(`needs 3-9 nodes (has ${nodes.length})`);
  nodes.forEach((n) => {
    if (!isStr(n.id) || ids.has(n.id)) E(`bad or duplicate node id ${n.id}`); ids.add(n.id);
    if (!NODE_TYPES.includes(n.type)) E(`node ${n.id}: unknown type ${n.type}`);
    if (typeof n.x !== 'number' || n.x < 60 || n.x > 740 || typeof n.y !== 'number' || n.y < 50 || n.y > 340) E(`node ${n.id}: x/y out of range (x 60-740, y 50-340)`);
    if (!isStr(n.label) || n.label.length > 14) E(`node ${n.id}: label missing or > 14 chars`);
    if (n.sub && n.sub.length > 20) E(`node ${n.id}: sub > 20 chars`);
  });
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j]; if (Math.abs(a.x - b.x) < 100 && Math.abs(a.y - b.y) < 70) E(`nodes ${a.id} and ${b.id} are too close (labels will overlap)`);
  }
  const link = new Set();
  (sc.links || []).forEach((l) => { if (!ids.has(l[0]) || !ids.has(l[1])) E(`link ${l[0]}-${l[1]} uses unknown node`); link.add([l[0], l[1]].sort().join('|')); });
  if (!(sc.links || []).length) E('scene needs links');
  const steps = sc.steps || [];
  if (steps.length < 4 || steps.length > 9) E(`needs 4-9 steps (has ${steps.length})`);
  steps.forEach((s, si) => {
    const W = `step ${si + 1}`;
    if (!isStr(s.title)) E(`${W}: title missing`); if (!isStr(s.text)) E(`${W}: text missing`);
    (s.focus || []).forEach((f) => { if (!ids.has(f)) E(`${W}: focus unknown node ${f}`); });
    Object.keys(s.say || {}).forEach((k) => { if (!ids.has(k)) E(`${W}: say unknown node ${k}`); else if (String(s.say[k]).length > 28) E(`${W}: say for ${k} is longer than 28 chars`); });
    (s.pkts || []).forEach((p, pi) => {
      if (!Array.isArray(p.path) || p.path.length < 2) return E(`${W}: pkt ${pi} needs path of 2+ nodes`);
      p.path.forEach((n) => { if (!ids.has(n)) E(`${W}: pkt path unknown node ${n}`); });
      for (let k = 0; k < p.path.length - 1; k++) if (ids.has(p.path[k]) && ids.has(p.path[k + 1]) && !link.has([p.path[k], p.path[k + 1]].sort().join('|'))) E(`${W}: pkt hop ${p.path[k]}->${p.path[k + 1]} has no link`);
      if (p.color && !COLORS.includes(p.color)) E(`${W}: unknown color ${p.color}`);
      if (!isStr(p.label) || p.label.length > 24) E(`${W}: pkt label missing or > 24 chars`);
    });
    Object.keys(s.tables || {}).forEach((k) => { const t = s.tables[k]; if (!ids.has(k)) E(`${W}: table for unknown node ${k}`); else if (!t || !Array.isArray(t.head) || !Array.isArray(t.rows) || t.rows.length > 6) E(`${W}: table ${k} needs head[] and rows[] (max 6)`); });
    (s.mark || []).forEach((m) => { if (!ids.has(m[0]) || !ids.has(m[1]) || !['ok', 'blocked', 'hot'].includes(m[2])) E(`${W}: bad mark ${JSON.stringify(m)}`); });
    if (s.hdr && (!Array.isArray(s.hdr.fields) || s.hdr.fields.length > 7)) E(`${W}: hdr.fields max 7`);
  });
}

const curr = Z().curriculum, byId = Object.fromEntries(curr.map((c) => [c.id, c]));
const L = Z().L || {};
const present = Object.keys(L), missing = curr.filter((c) => !L[c.id]).map((c) => c.id);
const targets = opt('--files') ? present.filter((id) => files.some(() => true)) : present;

targets.forEach((id) => {
  const l = L[id], E = (m) => errs.push(`${id}: ${m}`), W = (m) => warns.push(`${id}: ${m}`), c = byId[id];
  if (!c) return E('id is not in curriculum.js');
  if (l.id !== id) E(`id field "${l.id}" does not match key`);
  if (!isStr(l.hook)) E('hook missing');
  const cnt = (k, min, max) => { const a = l[k]; if (!Array.isArray(a) || a.length < min || (max && a.length > max)) E(`${k}: needs ${min}${max ? '-' + max : '+'} items (has ${Array.isArray(a) ? a.length : 'none'})`); return Array.isArray(a) ? a : []; };
  cnt('what', 2, 4).forEach((p) => { if (!isStr(p)) E('what has empty paragraph'); });
  cnt('why', 1, 3); cnt('how', 2, 6);
  if (!l.analogy || !isStr(l.analogy.title) || words(l.analogy.text) < 30) E('analogy needs title and 30+ words text');
  cnt('steps', 4, 9).forEach((s) => { if (!isStr(s.t) || !isStr(s.d)) E('step needs t and d'); });
  if (!l.conceptual) cnt('cli', 3, 9).forEach((x) => { if (!isStr(x.cmd) || !isStr(x.explain) || !isStr(x.mode)) E(`cli entry needs cmd, mode, explain: ${x.cmd}`); });
  /* shape checks: every field the lesson page renders as text must really be a string (an object would show as [object Object]) */
  cnt('useCases', 2, 5).forEach((x) => { if (!x || !isStr(x.t) || !isStr(x.d)) E('useCases item needs string t (title) and d (description)'); });
  cnt('mistakes', 3, 6).forEach((x) => { if (!x || !isStr(x.t) || !isStr(x.d)) E('mistakes item needs string t (title) and d (description)'); });
  cnt('troubleshooting', 2, 5).forEach((t) => { if (!t || !isStr(t.symptom) || !isStr(t.check) || !isStr(t.fix)) E('troubleshooting needs string symptom, check, fix'); });
  cnt('exam', 5, 10).forEach((x) => { if (!isStr(x)) E('exam item must be a string'); });
  (l.why || []).forEach((x) => { if (!isStr(x)) E('why item must be a string'); }); (l.how || []).forEach((x) => { if (!isStr(x)) E('how item must be a string'); });
  (l.tables || []).forEach((t) => { if (!Array.isArray(t.head) || !t.head.every((c) => typeof c === 'string') || !Array.isArray(t.rows) || !t.rows.every((r) => Array.isArray(r) && r.every((c) => typeof c === 'string'))) E(`table "${t.title}" head and cells must all be strings`); });
  (l.quiz || []).forEach((q, i) => { if (Array.isArray(q.options) && !q.options.every(isStr)) E(`quiz ${i + 1}: every option must be a string`); });
  const quiz = cnt('quiz', 5, 6); const pos = {};
  quiz.forEach((q, i) => { if (!isStr(q.q) || !Array.isArray(q.options) || q.options.length !== 4) E(`quiz ${i + 1}: needs q and exactly 4 options`); else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) E(`quiz ${i + 1}: answer must be 0-3`); else pos[q.answer] = (pos[q.answer] || 0) + 1; if (!isStr(q.why) || words(q.why) < 8) E(`quiz ${i + 1}: why too short`); if (new Set((q.options || []).map((o) => String(o).trim())).size !== (q.options || []).length) E(`quiz ${i + 1}: duplicate options`); });
  if (Object.keys(pos).length < 3) W('quiz answers are not varied across positions');
  cnt('flash', 5, 9).forEach((f) => { if (!isStr(f.q) || !isStr(f.a)) E('flash needs q and a'); });
  cnt('glossary', 4, 10).forEach((g) => { if (!isStr(g.term) || !isStr(g.def)) E('glossary needs term and def'); });
  (l.tables || []).forEach((t) => { if (!t.head || !t.rows || t.rows.some((r) => r.length !== t.head.length)) E(`table "${t.title}" rows must match head length`); });
  const all = textOf([l.what, l.why, l.how, l.analogy, l.steps, l.useCases, l.mistakes, l.troubleshooting, l.exam, l.tables]);
  if (words(all) < 700) E(`teaching text too short: ${words(all)} words (need 700+)`);
  const whole = textOf(l);
  const m = whole.match(FORBID); if (m) E(`forbidden text found: "${m[0]}"`);
  if (/(^|\s)—(\s|$)/.test(whole)) E('em dash found');
  if (!c.anim && !l.scene) E('needs an inline `scene` (no shared anim id)');
  if (l.scene) checkScene(id, l.scene, 'scene');
  if (c.lab && !(Z().labIds || []).includes(c.lab)) E(`lab id ${c.lab} unknown`);
});

/* shared scenes (assets/js/scenes-*.js) must obey the same rules; custom widgets are named here and defined in widgets.js */
const WIDGETS = ['backoff', 'tf-plan', 'http-codes', 'ci-rules', 'yang-json'];
['scenes-a.js', 'scenes-b.js', 'scenes-c.js'].forEach((f) => { const p = path.join(ROOT, 'assets/js', f); if (fs.existsSync(p)) load(p); });
{
  const sc = Z().scenes || {};
  Object.keys(sc).forEach((k) => checkScene('shared:' + k, sc[k], 'scene'));
  const used = new Set();
  curr.forEach((c) => { [c.anim].concat(c.anims || []).filter(Boolean).forEach((a) => { used.add(a); if (!sc[a] && !WIDGETS.includes(a)) errs.push(`${c.id}: shared anim "${a}" has no scene or widget`); }); });
  Object.keys(sc).forEach((k) => { if (!used.has(k)) warns.push(`scene ${k} is not used by any lesson`); });
  console.log(`shared scenes checked: ${Object.keys(sc).length}`);
}
/* bonus question bank from the guides */
const gq = path.join(ROOT, 'content/guide-questions.js');
if (fs.existsSync(gq)) {
  load(gq); const g = Z().guideQ || [];
  g.forEach((q, i) => { if (!byId[q.lesson]) errs.push(`guideQ ${i}: unknown lesson ${q.lesson}`); if (!isStr(q.q) || !Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(isStr)) errs.push(`guideQ ${i}: needs q and 4 string options`); if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) errs.push(`guideQ ${i}: answer 0-3`); if (!isStr(q.why)) errs.push(`guideQ ${i}: why missing`); });
  console.log(`guide questions checked: ${g.length}`);
}
console.log(`lessons loaded: ${present.length}/${curr.length}`);
if (missing.length) { (strictAll ? errs : warns).push(`missing lessons: ${missing.join(', ')}`); }
if (coverage) {
  const covered = {}; curr.forEach((c) => (c.bp || []).forEach((b) => { (covered[b] = covered[b] || []).push(c.id); }));
  let uncovered = 0;
  Z().blueprint.forEach((d) => d.topics.forEach(([code, name]) => { if (!covered[code]) { uncovered++; console.log('NOT COVERED', code, name); } }));
  console.log(`blueprint topics covered: ${Z().blueprint.reduce((n, d) => n + d.topics.length, 0) - uncovered}/${Z().blueprint.reduce((n, d) => n + d.topics.length, 0)}`);
}
warns.forEach((w) => console.log('warn:', w));
errs.forEach((e) => console.log('ERROR:', e));
console.log(errs.length ? `FAILED with ${errs.length} error(s)` : 'OK');
process.exitCode = errs.length ? 1 : 0;
