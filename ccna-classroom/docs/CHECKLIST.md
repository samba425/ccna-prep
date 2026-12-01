# Build checklist (CCNA_PROMPT phases 1 to 7)

Status is only "done" when it was verified by an automated check or a browser run. Re-run everything with the commands at the bottom.

## Phase 1: analyse and plan
- [x] 39 chapters / 209 PDFs analysed, text extracted where available
- [x] 8 modules, 46 lessons, topic-wise order (`content/curriculum.js`, `docs/CURRICULUM.md`)
- [x] Compared with the official CCNA 200-301 v1.1 blueprint: 53 of 53 top-level topics covered (`node tools/validate-content.js --coverage`)
- [x] Source mapping and gap notes (`docs/CURRICULUM.md`)

## Phase 2: dashboard and UI
- [x] Dashboard, roadmap, lessons, animations, subnetting, CLI, labs, flashcards, practice, mock exams, revision, bookmarks and notes, progress and settings
- [x] Dark and light themes, gradients, animated aurora and starfield, responsive layout down to phone width
- [x] Search across lessons, commands and glossary terms (Ctrl+K or /)
- [x] No build step, works from `file://`, no network, no paid APIs

## Phase 3: notes
- [x] 46 lessons, each with what, why, how, analogy, steps, CLI, use cases, mistakes, troubleshooting, exam points, quiz, flashcards, glossary (validator enforces all sections, word counts, no placeholder text)
- [x] Content kept separate from the app (`content/` vs `assets/js/`)
- [ ] Human technical review. The authors flagged a few items from memory (see the final report), so a Cisco-trained reviewer should spot check them.

## Phase 4: animated diagrams
- [x] Play, pause, restart, previous, next, speed, step pills, clickable devices, auto-pause off screen
- [x] 13 shared scenes, 3 interactive widgets (OSI, binary, subnet), plus an inline scene in most lessons: 47 animations in the gallery
- [x] Required topics covered: OSI and encapsulation, host communication, switch forwarding, router forwarding, ARP, DHCP DORA, DNS, VLAN and trunk, STP, OSPF, NAT, subnetting
- [x] Every animation mounted, stepped, and inspected in the browser test

## Phase 5: subnetting, CLI and labs
- [x] Subnet calculator, VLSM planner, practice drill (3 levels), binary trainer, visualiser. Math checked against Python `ipaddress`
- [x] IOS CLI simulator with modes, abbreviations, `?`, Tab, `no`, `do`, errors, 46 show command forms, labelled as an educational simulator
- [x] 12 guided labs (first steps, interfaces, VLANs, router-on-a-stick, static routes, OSPF, DHCP, NAT/PAT, ACL, SSH hardening, port security, troubleshooting). Each task starts incomplete and the model solution completes it (`node tools/test-labs.js`)

## Phase 6: quizzes, flashcards, mock exams
- [x] 241 questions with explanations, 706 flashcards and glossary cards
- [x] Spaced repetition (Leitner), weak-topic detection, incorrect-answer review
- [x] Timed mock exams (20, 40, 60 questions) weighted by blueprint domain, flagging, results by domain, history
- [x] Daily goal, streak, XP, progress saved in localStorage, export and import

## Phase 7: test and fix
- [x] CLI unit tests: 50 passing (`node tools/test-cli.js`)
- [x] Lab tests: 12 of 12 (`node tools/test-labs.js`)
- [x] Content validator: 46 of 46 lessons OK (`node tools/validate-content.js --strict-all --coverage`)
- [x] Browser smoke test: all routes, all 46 lessons, 47 animations, 12 labs through the real terminal, quiz, flashcards, mock exam, search, theme, mobile overflow (`cd tools/e2e && npm i && node smoke.js`)
- [x] Visual review of dark, light and mobile screenshots

## Known limits (stated honestly)
- The CLI is a simulator. It models common commands and output, not every IOS feature or exact output formatting of every platform.
- Lab device state resets on page reload (task completion and XP are saved).
- Question bank is original but only 241 questions. It is a study aid, not a copy of any exam.
- Cisco does not publish the passing score, so the mock exam shows targets, not a guaranteed result.
