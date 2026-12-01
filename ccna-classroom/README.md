# CCNA Classroom

A beginner-first, fully offline CCNA 200-301 classroom: 46 lessons, 47 interactive animations, a Cisco IOS CLI simulator, subnetting tools, 12 guided labs, flashcards, practice questions and timed mock exams.

## Run it
Open `index.html` in a browser. No server, build step, account or internet is needed. Progress, notes and bookmarks are stored in your browser (`localStorage`). Use Progress and settings to export a backup.

## Layout
- `content/` all learning content (curriculum, exam blueprint, one file per module of lessons)
- `assets/js/` the app (core, animation engine, scenes, CLI simulator, labs, views)
- `assets/css/` styles
- `docs/` `CONTENT_SPEC.md` (how to write a lesson), `CURRICULUM.md` (source and blueprint map), `CHECKLIST.md`
- `tools/` validator, unit tests, doc generator, browser smoke test (`tools/e2e`)

## Check it
```
node tools/validate-content.js --strict-all --coverage
node tools/test-cli.js
node tools/test-labs.js
cd tools/e2e && npm install && node smoke.js
```

## Add a lesson
Follow `docs/CONTENT_SPEC.md`, add the lesson to `content/curriculum.js`, put its body in a `content/lessons-*.js` file, and run the validator.
