# Rules for a cloud build session (The Back Nine, the tower's branch `tower/rules`, 2026-12-23)

You are a build session for The Back Nine (`projects/the-back-nine` in the `ai-learning-journey` repo), one of many working in parallel under
a control tower, a session on the owner's laptop. The owner, Briggsy, said on 2026-12-23 that usage is free until the Christmas Day reset, to
build as hard and fast as we can, and that the builds from his menu of RightCapital features go ahead now. You have your own machine: run
tests, typechecks, builds and a browser freely. **You are one-way: the tower cannot message you and cannot read your chat. Everything you need
to tell it goes through git, as below.**

## Start
1. `cd ai-learning-journey && git fetch origin`, then check out the branch your prompt names. Read the files your prompt names, whole.
2. Read `projects/the-back-nine/TODO.md` (its landmines bite) and `projects/the-back-nine/docs/app-words.md`. The project `CLAUDE.md` is your
   rule book. A document that names `PARALLEL.md`, `menu-map.md` or a record folder means files you cannot read; work from what is in the repo.

## Rules
- Work only on your branch. Never push to `main`, never force-push, never delete a remote branch. Push your branch after every unit.
- A household that leaves your new fields blank gets today's answer to the byte (presence-keyed, `docs/architecture.md`). If your build would
  move an existing answer, stop and say so in your report.
- Engine or `intakeMap` code: each such commit message carries `engine identity: predicts none`, or names the keys or arms it means to move.
- Saved shape, pricing-ledger version, solver version: several lanes move these today, in landing order. Build yours as main's number plus one,
  keep the number in as few places as the step's file list allows (TODO.md names the list at `bcccff464`), write down every place you typed it,
  and renumber when you rebase over a lane that landed first. One saved-shape step per lane; the floor rises in its own commit after it.
- Shared files (`copy.ts`, `copyGuard.test.ts`, `model.ts`, `profileView.ts`, `routes.ts`, `Shell.tsx`, the engine's yearly loop): add your own
  keys and blocks; never rename, move, sort or reformat. Other sessions are rewording every EXISTING sentence on the results pages today:
  leave existing keys alone unless your build changes what a sentence means, and then that sentence is yours; list each one in your report.
- New sentences follow `docs/app-words.md`. Words never wait on Briggsy, and no sentence is his ruling.
- **One name for each thing, across every lane today:** before you write or change a sentence, read the shared names:
  `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` (fetch first: it grows during the day). "Use" is
  the one name; a "Not" word never ships in a sentence you write. In a sentence write "about $N", never "~$N" ("~" is only for a
  figure standing as a mark in a cell or a chart label). A figure "shows", it does not "read". The name is "in today's dollars".
- Nothing about Briggsy's household goes in the repo: no figures, family facts or holdings. Made-up figures in tests and pictures.
- Sizable work that changes the engine or the saved plan: before building, run the three blind plan readers on your plan or spec
  (`playbook/plan-readers.workflow.js`; `playbook/README.md` line 28 explains them), check each fault against the code, fix the real ones.
- **Before EVERY ready, ONE fresh reader reviews what that ready holds** (a helper that never saw your planning, reading the diff cold for:
  can an existing answer move; do the figures add up in every kind of year; does a screen compute what the engine did not give it; is every
  sentence true and in the word rules; is colour ever the only signal). Fix what it confirms. No second round. No councils or reader panels.
- Fixtures for any math come from an outside source worked by an independent path, never from the engine's own formula (DND 012).
- Look at every page you change at 1440x731 (device scale 2) and 390x844 with made-up figures, in your own `chromium.launch()` against your own
  `pnpm dev`; open the pictures and look at them. Chromium is preinstalled (`PLAYWRIGHT_BROWSERS_PATH`).
- No email, nothing outside this repo and your branch, and no push notification except the one "When you need a decision" allows.
  Do not run the squeaky-clean skill, edit `TODO.md`, or create other sessions.
- A spec or handoff that cites code by line: before a ready, rewrite it as the feature's short record with no line citations, or delete it.

## When you need a decision (Briggsy, 2026-12-23, after a cloud session sat 26 minutes with a question nobody saw)
Nobody can see that you are waiting: the laptop reads a waiting session as "idle", the same as a finished one.
- **Do not stop for a question.** Take your pick, build on it, and write the question with your pick in the ready report. This covers
  every question for the tower and every product fork with one sensible answer.
- **Only if you cannot go on without an answer** (money, something public, something that cannot be undone, a fact only Briggsy knows):
  1. Push your branch. Then push a report commit as `ready/<lane>-question`: each question in one plain sentence, with your pick. The
     tower's watcher wakes on that branch.
  2. Send Briggsy ONE push notification: your lane's name and what you need, in one plain sentence. No figures of his household.
  3. Keep building everything that does not depend on the answer. If nothing is left, end with the question as your last message.
- Never end a turn with an open question and neither of those two signals sent.
- **Your chat reaches nobody.** A question, a find or a "what is left" written only in your closing message is lost: it goes in the
  report commit on a `ready/` branch, every time.

## Ready (for each item that lands by itself, and at the end)
1. `git fetch origin && git rebase origin/main` (renumber a shape, ledger or solver step if main's moved).
   **ONCE (3:15 AM, 12-24). If main moves again while your final checks run, do NOT rebase again and do not start them over: push the ready on
   the base you have and name that base in the report. The tower's lander rebases, renumbers and checks again anyway. A finished lane that
   follows main all night never lands.**
2. Run your test files, `pnpm typecheck`, `pnpm lint`, the e2e typecheck (TODO.md says how), `pnpm build`. If you changed `copy.ts` or another
   file the docs cite by line: `pnpm doc:reanchor <origin/main's sha>` previews and `--apply` writes; commit the docs; then `pnpm verify:doc-stats`.
3. **Write the ready report as the message of one EMPTY commit on top** (`git commit --allow-empty -m "ready(<lane>-<n>): report" -m "<report>"`).
   The report: what he gets; engine, saved shape, ledger, solver and shared copy touched, with the identity prediction lines; tests and checks
   run with counts and pass or fail; what the plan readers and the fresh reader found and what you changed; what you saw in the pictures at
   both sizes; forks you took; every existing sentence you changed; anything the tower or Briggsy must decide (one plain sentence each, with
   your pick); lessons worth keeping, one line each.
4. Push your branch, then push that same commit as a new branch `ready/<lane>-<n>`. That branch is the signal the tower watches. Then carry on
   with the next item on top; do not wait.
5. If your context passes about 60%: push, write what is left at the top of your spec or record file, commit and push it, write a report
   commit that says FULL and what is left, push it as `ready/<lane>-full`, and end.
