---
title: Parallel agents in ONE working tree couple through the tree itself — vitest collects a teammate's scratch probe, a whole-file rewrite flips a file's EOL, and sibling tests pin an edit that hasn't landed
date: 2026-07-12
phase: Act 3 follow-up (the ask-for-Medicare-extras unit — the parallel seed-tuner, session 2026-07-11; reconstructed from the tuner transcript at the closeout review)
modules: [e2e, ui, process]
tags: [parallel-agents, shared-working-tree, scratch-fixtures, vitest-globs, eol, crlf, coordination, decide-before-dispatch, seed-tuning, hmr-reload, test-results, dev-server, lf-to-crlf, python-text-mode, new-file-eol, git-ls-files-eol, git-bash-grep, line-endings, builder-agent, file-list, slot-runner, rt-sh, tsbuildinfo, private-copy, planted-faults, before-after-figures, neighbours-half, lead-commits]
---

## Problem

The extras build ran a parallel **seed-tuner** agent in the SAME working tree as the
coordinator (building the engine/intake halves) and a sibling test-writer. The tuner's work was
excellent — drift recorded before re-tune, six knobs landed, 24/24 pins green — but the
transcript records three coupling surfaces:

1. **The collected scratch probe.** The tuner wrote its drift-capture probe as a temp test at
   the project root — its own words: *"reliably picked up by vitest."* Reliably-collected cuts
   both ways: for as long as that probe existed, EVERY other agent's `vitest`/lint run in the
   shared tree would collect a throwaway fixture that must never ship — and its mid-window
   deletion makes a teammate's two runs silently non-comparable.
2. **The EOL flip.** The tuner's python rewrite of `devSeeds.ts` silently converted CRLF→LF —
   a 914/873-line whole-file diff hiding six real edits. This repo has no single
   line-ending convention — endings are per file, mostly LF, and `devSeeds.ts` is one of the few
   CRLF files (`git ls-files --eol <path>` shows which) — and with `core.autocrlf=false` nothing
   auto-restores either ending; the tuner burned a round-trip diagnosing its own diff before
   converting back in binary mode.
3. **Fixture pins on a pending edit.** The tuner found `staleness.test.ts` already referencing
   `medicareExtrasByPerson: [...]` on the retired seed — *"confirming the parallel team coded
   the sibling tests expecting exactly my retired edit."* The coordination HELD, but only by
   shared context at dispatch: two agents held write-expectations over one fixture surface with
   no mechanism making the expectation binding.

## Root Cause

Agents sharing one tree interfere through the tree itself — and no agent's own green gates can
see any of it.

## Fix

- Scratch probes live OUTSIDE the collected globs — the session scratchpad (outside the project
  tree) or a Workflow `isolation: 'worktree'` — never a path vitest/eslint collect in the shared
  tree. `temp/` is NOT outside them for a test-named file: ESLint ignores `temp/`
  (`eslint.config.js`), but Vitest does not — `vite.config.ts` excludes only
  `[...configDefaults.exclude, 'e2e/**']`, so Vitest's default include collects any
  `*.test.*` / `*.spec.*` under `temp/` (the 2026-09-10 landmine: a throwaway Playwright spec
  there broke `vitest list` and with it `verify:doc-stats`). A non-test-named scratch script in
  `temp/` is safe; a held Playwright instrument that must stay in the tree goes in `e2e/held/`
  (vitest-excluded, and in the CSP harness's `testIgnore` — insight 128). If
  a probe MUST be collected to run, the agent's charter includes delete-before-handoff AND the
  join point re-runs the pinned suites (the tuner's own caveat, institutionalized: re-run
  `devSeeds.test.ts` once at the merge before the single commit).
- Whole-file writers detect and preserve each file's own EOL byte-for-byte
  (`raw.includes('\r\n') ? '\r\n' : '\n'`; python `newline=''` / binary mode) — never assume
  either ending; on this repo, anything else turns a six-line edit into an unreviewable
  whole-file diff.
- A fixture surface two agents both touch is a DECIDE-BEFORE-DISPATCH fact (the delegated-build
  laws): the dispatch names who owns the seed values and what the sibling tests may pin, so
  the coordination is carried by the charter, not by luck.

## Key Insight

Agents don't only couple through the code they hand off — they couple through the WORKING TREE
as a shared runtime: test-collection globs, line-ending conventions, lint sweeps, and fixture
expectations are all channels where one agent's scratch state becomes another agent's input.
Before dispatching parallel builders into one tree, enumerate the tree-level channels the way
you'd enumerate API contracts — and give any agent that mints collected artifacts (tests,
fixtures, probes) either an isolated tree or a hygiene clause with a join-point re-verify.
(The review-fleet scratch-file sweep in memory `review-workflow-agents-leave-scratch-files` is
this lesson's earlier sibling; the seed-tuner adds the collected-by-DESIGN probe and the
EOL channel.)

## Extended (2026-11-23): two more channels through the tree, the dev server's HMR and the shared test-results folder

`pnpm verify:fit` is served by `pnpm dev` (`playwright.fit.config.ts`'s web server, port 4190), so a `src` edit by ANY
session triggers a hot reload that falsely fails a waiting arm (final-tier timeouts, a vanished
`[data-caddie-scroller]`, b9-5's lanes). And every Playwright run cleans the one shared `test-results/`, so two runs
side by side delete each other's traces. Both couple sessions that never touch the same file. Run e2e gates on a quiet
tree (or a no-HMR server with its own scratch `cacheDir`), one harness at a time (`docs/landmines.md`, the fit gate's
section).

## Extended (2026-11-24, Act 6's RC4a): the EOL channel runs the other way too, and Git Bash's `\r` grep cannot see it

The seed-tuner's Python rewrite turned a CRLF file into LF. RC4a's builder (b9-5) edited through Python scripts in text
mode, which on Windows writes every `\n` as `\r\n`, so 42 changed files and 7 new ones came back CRLF in a repo where
most of `src` is LF. The orchestrator normalized the 42, which showed as whole-file diffs, but checked the 7 new files
with a Git Bash `grep $'\r'` and trusted it; they went into the commit CRLF (`7f56682e`, put back to LF in `10da60f2`).
A new file has no diff to give it away, and in Git Bash `grep -c $'\r'` counts every line, because the pattern
collapses to empty.

The check that works: `git ls-files --eol` on changed files (no `i/lf` beside `w/crlf`), and each untracked file read
as bytes (in node, `readFileSync(p).includes(13)`). Normalize with a script that detects and keeps each file's own
ending. `docs/landmines.md` (*Windows and the shell*) carries it, and the Act 6 plan's builder brief (section 7.1) now
names that section.

## Extended (2027-01-02): three builders in one tree can test beside each other, and their figures carry each other's work

Three builders fixed the 19 findings of the typed stops' review side by side in one tree (`1c13c71fe` on `ready/typed-stops`,
66 files). Each owned a list of files ([[157]]), and only the lead committed. What let them also check their work at once:

- One runner for tests: one named file, one worker, three at a time at most ([[246]]).
- A typecheck cache file each, and errors in another builder's half-made files ignored.
- Planted faults in a private copy, never in the shared tree.
- A line needed in someone else's file goes by message. Three lines for one builder went into another's `intakeMap.ts` that way.

What it adds: figures couple through the tree too. One builder's odds sat a little under the reviewers', because a neighbour's
fix was already in the files. A before-and-after table from a shared tree names what else was in it, or comes from a frozen
copy ([[148]]).
