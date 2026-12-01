# Content spec for lessons (read this before writing any lesson)

The site is a beginner-first CCNA 200-301 textbook. Content lives in `content/lessons-*.js` and is
completely separate from the application code. Every lesson is one JS object registered as
`Z2H.L['<lesson-id>'] = { ... }`. The ids, titles, modules, source files and blueprint topics
are fixed in `content/curriculum.js` (do not edit that file).

Reference lesson to copy the quality bar and shape from: `content/lessons-00-osi.js`.

## Voice and rules
- The reader knows NOTHING about networking. Short sentences, simple English. Explain every technical term the first time it appears (and add it to `glossary`).
- Original wording only. Use the course PDFs as the factual source, but do not copy sentences. Do not copy exam-dump questions; write your own questions.
- Technically accurate for CCNA 200-301 v1.1. Where the PDFs are thin (see the gap list in your brief), fill the gap from standard CCNA knowledge, correctly.
- No placeholders: no "TODO", "TBD", "lorem", "coming soon", "..." as content, no empty sections, no fake commands. Every CLI command must be real Cisco IOS syntax and the sample output must look like real IOS output.
- Use `**bold**` and `` `code` `` inside strings. No other markup, no HTML.
- Do not use em dashes or the word "delve". Write like a patient teacher.
- Real-world analogies should be concrete (post office, school, road system, airport).

## Lesson object

```js
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {})['lesson-id'] = {
  id: 'lesson-id',                 // must match curriculum.js
  hook: 'One friendly sentence that makes a beginner want to read on.',

  what: ['paragraph', 'paragraph'],        // 1. What is it?            (2-4 paragraphs)
  why:  ['paragraph', 'paragraph'],        // 2. Why do we need it?     (1-3 paragraphs)
  how:  ['paragraph', 'paragraph'],        // 3. How does it work?      (2-5 paragraphs)
  tables: [ { title: 'Comparison', head: ['A','B','C'], rows: [['..','..','..']] } ],  // 0-3 tables, optional
  analogy: { title: 'Real-world picture', text: 'A concrete everyday example (3-6 sentences).' },  // 4.
  steps: [ { t: 'Short title', d: 'One or two sentences.' } ],   // 5. Step-by-step (4-8 steps, in order)

  // 6. Animated network diagram: use the shared animation id from curriculum.js if the lesson has `anim`
  //    (then you do NOT need `scene`), otherwise you MUST write an inline `scene` (format below).
  scene: { ... },

  cli: [ { cmd: 'show ip interface brief', mode: 'Privileged EXEC (Router#)', explain: 'What it does and when to use it.',
           output: 'real looking multi-line output (optional)' } ],   // 7. Cisco CLI (3-8 entries). conceptual: true allows []
  useCases:  [ { t: 'Title', d: 'Where this is used in real networks.' } ],      // 8. (2-4)
  mistakes:  [ { t: 'The mistake', d: 'Why people make it and how to avoid it.' } ],   // 9. (3-5)
  troubleshooting: [ { symptom: 'What the user sees', check: 'What to check (commands)', fix: 'The fix' } ],   // 10. (2-4)
  exam: ['Important exam point (one line each)'],     // 11. (5-9 bullets, the facts and traps the exam likes)

  quiz: [ { q: 'Question?', options: ['A','B','C','D'], answer: 2, why: 'Explanation of the right answer (and why the others are wrong).' } ],   // 12. exactly 5, or 6 for big lessons
  flash: [ { q: 'Front of card', a: 'Back of card (short)' } ],   // 5-8 cards
  glossary: [ { term: 'MAC address', def: 'Plain-English definition, one sentence.' } ],   // 4-10 terms
  conceptual: false,   // set true only if there are genuinely no IOS commands (cli may then be [])
};
```

Quiz rules: 4 options each, `answer` is the 0-based index of the correct option, vary the correct position
across questions, questions should test understanding (not just recall), include one scenario question,
and the `why` must teach.

The minimum quality bar is checked by `node tools/validate-content.js` (counts, answer ranges, scene
integrity, forbidden words). Run it and fix every error before you finish.

## Inline animated scene format

The viewer draws the scene in an 800 x 400 box and gives the learner Play, Pause, Restart, Step
forward/back, a speed control, a step list, and clickable devices. You supply the data only.

```js
scene: {
  title: 'How a switch learns MAC addresses',
  nodes: [
    { id: 'pcA', type: 'pc',     x: 110, y: 120, label: 'PC-A', sub: '192.168.1.10',
      info: 'Clickable explanation of this device (1-3 sentences, plain English).' },
    { id: 'sw1', type: 'switch', x: 400, y: 200, label: 'SW1' },
  ],
  links: [ ['pcA', 'sw1'], ['sw1', 'pcB', 'Fa0/2'] ],     // optional 3rd item = small label on the link
  steps: [
    { title: 'PC-A sends a frame',                          // short step title
      text: 'Plain English: what is happening and why (1-3 sentences).',
      focus: ['pcA'],                                        // devices that glow in this step
      pkts: [ { path: ['pcA', 'sw1'], label: 'Frame A to B', color: 'blue' } ],
      say: { sw1: 'Learns A' },                              // short speech bubbles above devices (<= 26 chars)
      tables: { sw1: { title: 'MAC table', head: ['MAC', 'Port'], rows: [['AAAA', 'Fa0/1']] } },
      mark: [ ['sw1', 'pcB', 'blocked'] ],                   // optional link states: ok | blocked | hot
      hdr: { title: 'Ethernet frame', fields: [['Dst MAC', 'BBBB'], ['Src MAC', 'AAAA'], ['Type', '0x0800']] } },
  ],
}
```

Rules for scenes
- Node `type` is one of: `pc`, `laptop`, `server`, `switch`, `l3switch`, `router`, `firewall`, `ap`, `wlc`, `cloud`, `phone`, `controller`, `user`, `db`, `box`.
  `box` is a labelled rounded rectangle for ideas (a policy, a process); it may take `w` (width, default 120).
- Coordinates: x between 60 and 740, y between 50 and 340. Keep at least 120 px between devices horizontally
  and 90 px vertically so labels do not overlap. Put labels short (<= 12 characters), `sub` <= 18 characters.
- 3 to 9 nodes. 4 to 9 steps. Every step needs `title` and `text`.
- `pkts[].path` is a list of node ids that are connected by `links` (consecutive ids must be linked, in either order).
  A packet visits each node in order. Use several pkts in one step for floods and replies; give the later ones
  `delay` (seconds, 0 to 1.5) when they should start after the first.
- pkts options: `label` (<= 22 chars), `color` (`blue` `green` `amber` `red` `violet` `cyan` `pink`), `delay`,
  `drop: true` (packet stops at the last node with a red X; use for ACL deny, STP blocked, firewall block).
- `tables` is cumulative: a table stays visible until you replace it with a new one for the same node.
  Each table has `title`, `head` (array) and `rows` (array of arrays, max 6 rows, each cell short).
- `mark` is cumulative per link pair and is replaced when you mark the same pair again.
- `hdr` shows a packet-header inspector for that step (max 7 fields); optional.
- The scene must teach one real concept correctly, not decorate. The steps must follow the real protocol order.
- If a lesson has an `anim` id in curriculum.js, the shared scene already exists; add `scene` only if you
  want an additional diagram.

## What `validate-content.js` checks (so you can self-check)
Required fields and counts per section, quiz answer range and 4 options, flash/glossary counts,
at least 700 words of teaching text, forbidden words (TODO, TBD, lorem, placeholder, coming soon, em dash),
scene integrity (known node types, ids unique, coordinates in range, link endpoints exist, every
packet path hop is linked, step fields present), and that each lesson id exists in curriculum.js.

## A complete, valid scene (copy the shape, change the idea)

```js
scene: {
  title: 'A router forwards between two networks',
  nodes: [
    { id: 'pc',  type: 'pc',     x: 110, y: 200, label: 'PC',  sub: '192.168.1.10', info: 'The sender. Its default gateway is the router.' },
    { id: 'r1',  type: 'router', x: 400, y: 200, label: 'R1',  sub: 'Gi0/0 .1 | Gi0/1 .1', info: 'Connects two networks and forwards packets between them.' },
    { id: 'srv', type: 'server', x: 690, y: 200, label: 'Server', sub: '10.0.0.50', info: 'Lives in a different network (10.0.0.0/24).' },
  ],
  links: [['pc', 'r1', 'Gi0/0'], ['r1', 'srv', 'Gi0/1']],
  steps: [
    { title: 'The PC sends to its gateway', text: 'The server is on another network, so the PC sends the packet to its default gateway (the router).',
      focus: ['pc'], pkts: [{ path: ['pc', 'r1'], label: 'To 10.0.0.50', color: 'blue' }],
      hdr: { title: 'Frame leaving the PC', fields: [['Dst MAC', 'Router Gi0/0'], ['Src MAC', 'PC'], ['Src IP', '192.168.1.10'], ['Dst IP', '10.0.0.50']] } },
    { title: 'The router looks in its routing table', text: 'The router finds that 10.0.0.0/24 is directly connected to Gi0/1.',
      focus: ['r1'], say: { r1: 'Route found: Gi0/1' },
      tables: { r1: { title: 'Routing table', head: ['Network', 'Exit'], rows: [['192.168.1.0/24', 'Gi0/0'], ['10.0.0.0/24', 'Gi0/1']] } } },
    { title: 'A new frame is built', text: 'The router removes the old frame and builds a new one for the next link. The IP addresses stay the same.',
      focus: ['r1', 'srv'], pkts: [{ path: ['r1', 'srv'], label: 'To 10.0.0.50', color: 'green' }],
      hdr: { title: 'Frame leaving the router', fields: [['Dst MAC', 'Server'], ['Src MAC', 'Router Gi0/1'], ['Src IP', '192.168.1.10'], ['Dst IP', '10.0.0.50']] } },
    { title: 'The server answers', text: 'The reply follows the same path in reverse.',
      focus: ['srv'], pkts: [{ path: ['srv', 'r1', 'pc'], label: 'Reply', color: 'amber' }] },
  ],
}
```
