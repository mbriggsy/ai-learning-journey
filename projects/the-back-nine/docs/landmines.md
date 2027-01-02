# The Back Nine — landmines

The mechanical traps that keep costing hours: tool quirks, harness traps, process traps. They are grouped by the area
they bite, so a session about to touch an area reads that one section first. Engineering lessons live in
[`insights/`](insights/) (one file per lesson, surfaced by `/brief`); a landmine that teaches a general lesson also goes
on [`distill-candidates.md`](distill-candidates.md), so `/distill` can write it up.

**How entries come and go.** A session that hits a new trap files it here, under the area it bites, never under the
session that found it, except a trap that bites the next step, which the newest close block names until the next close
moves it here (squeaky's TODO step). Each entry keeps its origin tag, such as `(b9-6, 11-09)`, so its age shows. A
landmine whose cause is fixed is deleted, not kept as history: git has it. These entries moved here out of `TODO.md` on
2026-11-09; the ones an adversarially checked review found dead, already in an insight, or better kept as a distill lesson
were dropped then, and the contradictions the move met were reconciled in place (each marked *Reconciled 2026-11-09*).

## Git and the shared tree

- **(b9-sitdown-32, 12-24) Two branches that both typed "the next number" merge without a conflict, and two changes then share
  it.** Git sees one identical line. It happens to the saved shape (`CURRENT_SCHEMA_VERSION`, `src/shared/model.ts`), the
  pricing-ledger row (`src/engine/pricingVersion.ts`), `SOLVER_CODE_VERSION`, and the counts in the register's header:
  when both sides closed an entry, open ends one too high and closed one short. One session gives the numbers out, in landing
  order. After each rebase over a landing read every place by hand. A shape step is typed in `model.ts`,
  `src/shared/scenarioCodec.ts` (header, field finder, the step), `docs/architecture.md` §7.3 with its diagram,
  `docs/glossary.md`, and the codec, session, setupDraft and scenarioFromDraft tests; the floor (`schemaVersionFloor.test.ts`)
  rises in its own commit after it. Count the register from its body, never from either side's header.
- **(b9-sitdown-32, 12-24) `.gitignore` does not cover a LINKED `node_modules`.** Both files say `node_modules/`, which matches a
  folder and not a link, so `git add -A` in a copy whose `node_modules` is a link commits the link, and a checkout of that branch
  replaces the real folder. Add files by path in such a copy. `ready/lane-move-65-b26-1` on GitHub holds one: never check it
  out or merge it.
- **(b9-cloud-30, 12-08) A cloud clone can start on a detached HEAD with a stale local `main`** (19 commits behind here):
  `git push -u origin main` pushes that stale ref and is refused as behind, while the new commits sit on HEAD. Check
  `git status -sb` at the first commit; when `main` is an ancestor of HEAD and HEAD of nothing newer on origin, `git branch
  -f main HEAD && git checkout main`, then push.
- **(b9-cloud-28, 12-08; again b9-cloud-29) A cloud session can start on a DETACHED HEAD at the handoff's sha, with a stale
  `origin/main` ref** (`origin/main` read `cbe9913` until fetched): `git fetch --depth=50 origin main && git checkout main &&
  git merge --ff-only origin/main` before the first commit.

- **(b9-cloud-23, 12-07) A cloud session's clone is shallow (50 commits)**: `git log` stops there and `git cat-file -t <older sha>`
  says `commit` only for what it holds, so a read of a plan's early units by `git log -- <path>` silently starts mid-build.
  `git fetch --deepen=200 origin main` first (`git rev-parse --is-shallow-repository` says `true` until then).
- **(b9-12, 12-04) Write a commit message to a file and commit with `git commit -F <file>`** when it carries a `$` and a digit:
  an inline `$2` expanded to nothing in `4130a74c`'s message. The session's scratchpad is the file's home.
- **(moved from TODO's distill list, b9-2, 11-23) Count from the run's own record before typing a number into a commit
  message**: `31e018d5` said "29 refuters over 37 candidate moves" from memory when the run had 38 over 42, and a pushed
  message never changes, so the fix took a follow-up commit.
- **(b9-4, 11-13) `git add -- <a path already staged as deleted>` fails the whole add** ("pathspec did not match"):
  stage the paths that exist, then `git commit -- <every path>`, the deleted one included.
- **(b9-4, 11-08) Other sessions commit to the monorepo during a long run.** A tool that stamps `git HEAD` in its record
  differs between its two runs; byte-compare with the label and git lines aside (moves11 does), never a raw `cmp`.
- **(b9-4, 11-08) A `git revert a9cacf22` now stops on a conflict in `scenarioCodec.test.ts`** (U10's corrected note sits in a
  go-live hunk); resolving toward the old file reaches the tree U10's proof ran, where the floor test is the one red.
- **(b9-7) `git archive HEAD:projects/the-back-nine src …` fails from the project dir** ("pathspec 'src' did not match");
  run it from the repo root.
- **From the b9-1 to b9-5 closes (2026-10-30, Phase B carried uncommitted across four sessions, landed as `c07e5758`):** when
  a multi-session build must sit UNCOMMITTED in the shared tree, back it up on a side ref cut through a TEMPORARY index —
  `GIT_INDEX_FILE=<scratch>/x.index`, `git read-tree HEAD`, `git add -A -- projects/the-back-nine`, `git write-tree`,
  `git commit-tree`, `git update-ref` with the old value — so the real index never moves; recover a lost file with
  `git show <ref>:projects/the-back-nine/<path>`, never a reset, and never `git checkout`/`restore`/`stash` the held paths.
  Deleting the spent ref (`git push origin :<ref>`) is refused to the pilot by the permission classifier: it is Briggsy's
  one command (`refs/wip/b9-phaseb` was his to delete, gone local and on origin since 2026-10-30).

- **(b9-10, 10-22) Another Claude session works in the same monorepo** (`projects/hooks/` files showed modified under `git status ..`
  mid-session, and MEMORY.md changed on disk). Commit by explicit paths only (`git commit -- <paths>`); check that
  `git diff --cached --name-only` holds nothing outside `projects/the-back-nine/` before every commit.
- **From the b9-5 close (2026-10-20, (B) built, uncommitted):** the HEAD engine is measurable without touching the tree:
  `git worktree add --no-checkout <scratch>/head HEAD` → `git sparse-checkout set --no-cone projects/the-back-nine/src …tsconfig.json
  …package.json …vite.config.ts` → `git checkout` → a JUNCTION to the real `node_modules` (`New-Item -ItemType Junction`), then run the
  probe from the worktree's project dir · REMOVE THE JUNCTION FIRST (`cmd /c rmdir <junction>`) and only then `git worktree remove
  --force` — a recursive delete must never walk into the real `node_modules` · a fan-out of parallel builders on ONE tree leaves a
  cross-file fallout (an existing arm another builder's change reds) flagged by both and fixed by neither — name an owner for every
  fallout in the brief · a 3-builder + docs + 3-reviewer workflow ran ~75 min and 2.7M subagent tokens, and the build itself took the
  pilot to ~50 % before it — plan the walk + the commit for a FRESH session · `node -e` ate a comment's backticks AGAIN (this
  session) — the rule stands: any script text with backticks goes in a FILE · `C:/wt/b9` (branch `b9-squeaky`) is ANOTHER
  session's worktree — never remove it.
- **(b9-2, 10-19)** `git show <sha>:src/…` resolves from the MONOREPO root and fails; from the project dir use `git show <sha>:./src/…`.
- **From the b9-2 close (2026-10-04/06, the pay-less-tax all-in build):** NEVER `git commit -a` in this monorepo — the root spans every project and it swept six uncommitted family-feud files into `1dd80ecc` (backed out by `7571d1a5`, working copies restored); add each new file of yours by name and commit `-- <your paths>` (squeaky step 6), then read `git show --stat <your commit's sha>` before pushing (*Reconciled 2026-11-09: this said `git add -A .` from the project dir, which stages every session's files there, and `git show --stat HEAD`, which can be a peer's commit; squeaky step 6 forbids both*) · `pnpm doc:reanchor HEAD` is NOT idempotent on an uncommitted diff — a second run re-shifts citations the first already moved; for a later edit on an already-re-anchored tree, make a temporary LOCAL commit of the tree minus the new edit, re-anchor against it, then `git reset --soft HEAD~1` · in Git Bash `grep -c $'\r'` counts EVERY line (the pattern collapses to empty) — check line endings with node · uscode.house.gov serves a house.gov "Under Maintenance" fallback to EVERY client (curl, real Chromium, an external proxy) — the URL is right, the site is down (⚑ 2026-10-16 doc audit: true through 2026-10-09 only — `f2093b1b`: the site relaunched by 2026-10-10 at new static URLs, and from then the old `view.xhtml` path's maintenance body meant a DEAD URL, not an outage; the b9-2 (2026-10-11/12) bullet under *Claude Code, workflows and sessions* governs); a web-search summary said it was live and was stale crawl data — trust only a fetch · two workflow reviewers each running the full suite in parallel produced an artificial 123 s timeout on a 21 s solve test — never bump a time budget on contention a workflow created; re-run the suite alone · a workflow agent can return a non-report ("Waiting for the full-suite notification") — verify the tree yourself, never trust the chain · a GitHub "runner has received a shutdown signal" red (run 37374864752 on `b3284566`) is infrastructure, not a test failure — confirm by the log, then by the next run · the pay-less-tax Tier-2 statistic is ALL-IN since v10 (`lifetimeAllInCostPerPath`, one home); `lifetimeTaxMeanReal` still means income tax and a source-bind test keeps it out of the five read sites — never re-point one site alone.
- **From the b9-7/b9-8 close (2026-10-04, the v10 roster-recall + the ACA re-verify):** `EnterWorktree` FAILS on this monorepo — four insight filenames overflow MAX_PATH under `.claude/worktrees/<name>/`, and the failed attempt leaves an orphan `worktree-<name>` branch (delete it): use `git -c core.longpaths=true worktree add -b <branch> C:/wt/<x> HEAD`, then `git -C C:/wt/<x> config core.longpaths true` and `pnpm install --frozen-lockfile` in the project (6 s) · a cost cap and a coverage goal can be STRUCTURALLY incompatible on ~linear cost — count the roster at the candidate spacing BEFORE a ruling (the roster dump: `buildSolveRequest` over `DEV_SEEDS`, distinct grid amounts per seed); the v10 ruling's +33 % cap admitted ~7 amounts beside `retired`'s 22, knowable before the council sat · a solve-cost model fit on two measured roster sizes (F + slope × roster) predicted the third within 1–4 % — validate on the held-out point, then compute any closed form from it · ranking stability scores the WHOLE roster on BOTH seeds and the crown search adopts that pass (`rankingStability.ts`), so a "cheaper seed A" scheme cuts per-candidate cost to 0.625 at best · a council can read shipped copy as unscoped — open `copy.ts` before relaying a disclosure brief (`recComposeAlready` already said "we tested") · uscode.house.gov can serve an HTTP-200 "Under Maintenance" page on EVERY path with no redirect — check `<title>` before trusting a read (⚑ 2026-10-16 doc audit — SUPERSEDED 2026-10-12, `f2093b1b`: `<title>` alone is not enough — after the relaunch (by 2026-10-10) the old paths served that maintenance body for two days, then a "Page Not Found" body, each a DEAD URL on a live site; fetch the ROOT and check the BODY, per the b9-2 (2026-10-11/12) bullet under *Claude Code, workflows and sessions* and the ACA record's `howToClear` step (1)) · ACA retrieval mechanics (control-proven): congress.gov bill pages Cloudflare-403 → govinfo BILLSTATUS bulkdata, parsing the bill's OWN `<actions>` (the first `<latestAction>` can be a related bill's); the Senate calendar package is `CCAL-119scal-YYYY-MM-DD`; the Federal Register API needs `curl -g`; eCFR's versioner needs `--compressed` · two branches touching ADJACENT TODO lines conflict on rebase — take one side (`git checkout --ours`), re-apply the other through its own script, grep both markers · the Playwright MCP writes `.playwright-mcp/` into the project root — delete it after any browser check · a scratch `*.test.ts` anywhere under the project is counted by `verify:doc-stats` (3864 / 203) — rename it `.off` or keep it outside before any gate.
- **(2026-09-24)** a background scheduler dirties `../family-feud/newsletter/…` mid-session; never `-A` from the root —
  add your own new files by name and commit `-- <your paths>`. *Reconciled 2026-11-09: this and a 2026-09-24 evening twin
  said `git add -- .` from the project dir, which stages every b9 session's files there (squeaky step 6); the twin is
  dropped.*
- **(2026-09-10)** the Dell's crash
corrupted the monorepo's `.git/index` (all-zero header): back it up, delete it, `git reset` rebuilds it from HEAD with the
working tree untouched; `fsck` proves nothing else was hit.
- **(2026-09-08)** `git diff` elides binary assets — the icons patch needed
`--binary`, or the manifest ships pointing at files that do not exist

## Windows and the shell

- **(b9-53, 12-09) Python cannot open the repo's longest insight file names by a relative path** (past MAX_PATH from the repo root: a doc sweep died on insight 189 with `FileNotFoundError` though the file exists). Open through `'\\\\?\\' + os.path.abspath(path)`, or catch and name the skip; never read the error as a deleted file.

- **(b9-14, 12-04) The other way round too: Git Bash hid a CRLF file's carriage returns.** `sed -n`, `cat -A` and `grep -c $'\r'` all read `src/engine/__tests__/magiLandscape.test.ts` as LF, and a Python edit anchored on LF matched nothing. Read a file's endings with Python only, and have an edit script detect them (`nl = CR+LF if CR+LF in s else LF`, then `.replace(LF, nl)` on every pattern). And a backslash escape typed into a Python string through the Bash tool can land decoded: a `\b` meant for a regex reached `src/engine/__tests__/pricingVersion.test.ts` as a backspace (lint's `no-control-regex` caught it), and `\n` or `\u2019` landed as the character. Build such strings with `chr()`.
- **(b9-2, 11-28) Git Bash's `grep -c` for a trailing carriage return counts every line of an LF file as CRLF.** It
  reported 1036 of 1036 on `src/store/staleness.ts`, which holds no carriage return. Count line endings by bytes (Python,
  reading the file in binary and counting the CR LF pair) before trusting a mixed-ending verdict;
  `git ls-files --eol src e2e scripts` names every CRLF file (`w/crlf`).
- **(b9-2, 11-28) The Bash tool's built-in safety check refuses a heredoc whose body holds template-literal text (`${…}`).**
  It cannot read the command the way the shell will and blocks it as a possible `rm`, though nothing deletes. Put an edit
  carrying TypeScript template strings through the Edit tool, or write the script to a scratchpad file first.
- **(b9-16, 11-27) `TaskStop` on a background `pnpm dev` stops pnpm and leaves its vite child holding the port.** Twice
  on 4199 the `node …vite.js --port 4199` process kept listening after the stop. After stopping, read
  `Get-NetTCPConnection -LocalPort <port> -State Listen`, confirm the owning process's command line is your own vite
  (`Get-CimInstance Win32_Process -Filter "ProcessId=<pid>"`), then `Stop-Process -Id <pid> -Confirm:$false`.
  **Prevent it (b9-41, 12-08):** start the server as `exec node node_modules/vite/bin/vite.js --port <port> --strictPort --bypass-lock`
  (the backgrounded shell becomes vite itself, so `TaskStop` stops the server: the port read free straight after); b9-41
  hit the orphan again with `pnpm dev`, and the orphan's `--strictPort` then refused the next start.
- **(b9-15, 11-27) The Edit tool writes a `\u00a0` typed in its replacement as the literal no-break character, not the
  six-letter escape.** `trayLineEvery`'s "every\u00a05\u00a0years" landed as U+00A0 bytes in `src/ui/copy.ts` and its test,
  so ESLint's `no-irregular-whitespace` redded CI's quick job on `653aee4e` (fixed in `004df90f`); a Python heredoc
  carrying the same escape was refused by Claude Code's removal check. Write such an escape through a script FILE (a
  `.py` in the scratchpad, `'\\u00a0'` in its source), then `grep -c $'\xc2\xa0' <file>` must read 0.
- **(b9-7, 11-24; re-read b9-9, 11-25) a file can be CRLF throughout, and which ones are changes**
  (`Shell.test.tsx` and `copyGuard.test.ts` were; both are LF since at least 2026-12-17). An edit tool or script can flip a whole file's endings, so keep added lines
  CRLF and check that `git diff --stat` shows only the lines you added. `src/ui/devSeeds.ts` and
  `src/ui/__tests__/devSeeds.test.ts` are CRLF too (b9-14, 11-27): a script's exact-string replace with `\n` inside the
  needle finds nothing there, so edit these files with the Edit tool.
- **(b9-5, 11-24) A builder's scripted rewrite turns LF files into CRLF:** RC4a's builder edited through Python scripts
  (text mode on Windows writes `\n` as `\r\n`), and 42 changed files plus 7 new ones came back CRLF, so each diffed
  whole; the 7 new ones were committed that way (`7f56682e`, put back to LF in `10da60f2`). Before every commit:
  `git ls-files --eol -m . | awk '$1=="i/lf" && $2=="w/crlf"'` must print nothing, and each untracked file is read as
  BYTES (node: `readFileSync(p).includes(13)`), never `grep $'\r'` (it misreads here, below). Normalize with a node
  script that replaces `\r\n`; a builder's brief names this section.
- **(b9-4, 11-24) Stopping a background `pnpm exec tsx scripts/serve-dist-with-headers.ts` stops pnpm, not the server:**
  its `node` child keeps ports 4180 and 4181, and the next `pnpm verify:csp` stops with "is already used" (since
  2026-12-24 no Playwright config reuses a server; before, it silently tested that server's `dist/`). Check
  `netstat -ano` for the ports and `Stop-Process` the listed PID; rebuild before a gate run only with the ports free.
- **(b9-10, 11-23) A gate piped to `grep` in a `&&` chain never stops the chain:** the pipe's status is `grep`'s, so
  `pnpm verify:doc-stats 2>&1 | grep … ; git commit … && git push` pushed `4a5bfd4d` over the TODO's cap. Capture the
  gate's own exit (`cmd > out 2>&1; rc=$?`) and commit only on 0. The same blindness: a background command ending in
  `echo` reports exit 0 whatever ran before it; read the log's own exit line.
- **(b9-7, 11-20) `src/ui/devSeeds.ts` and `src/ui/__tests__/devSeeds.test.ts` are CRLF** (`git ls-files --eol`: `i/crlf w/crlf`),
  while the e2e specs and the docs are LF: an edit script's anchors must match each file's own line ends, or
  find nothing (the composites plan's U2 line said LF until `aa22ac78`). Read `git ls-files --eol <path>` before a scripted edit.
- **(b9-5, 11-20) `TaskStop` on a background `pnpm dev` kills the `pnpm` wrapper and leaves Vite's `node` child serving the
  port** (seen on 4197: still 200 after the stop). Before reading a port as free, probe it (`curl --max-time 5`), find the
  listener (`Get-NetTCPConnection -LocalPort <port> -State Listen`), confirm its command line is your Vite
  (`Get-CimInstance Win32_Process -Filter 'ProcessId=<pid>'`), then `Stop-Process` it. A second Vite on the same project
  shares `node_modules/.vite` with a fit run's server: stop probe servers before a gate run. Since Vite 8.4.5 (2026-12-23) a plain second `pnpm dev` exits ("Found another Vite dev process", with its PID): pass `--bypass-lock` to run both, or stop an orphan it names. Bypassed servers share one cache, `node_modules/.vite-bypass`.

- **(b9-1, 11-20) A gate that times out in page setup or teardown with no assertion line can be the laptop asleep, not a
  regression.** The re-point's U2 builder saw `verify:fit` go 188/192: four arms timed out at 180 s, none on an assertion.
  The Windows System log showed Kernel-Power 506 ("entering Modern Standby, Reason: Idle Timeout") and 507 (the power
  button) 208 s apart. A unit-suite run froze the same way, with one engine test at 231 s. The cause was the battery: the
  laptop had been unplugged by accident, so the battery's idle timeout applied (Briggsy, 11-20). Plugged in, it stays up,
  so no keep-awake step is owed on ordinary runs. Before calling such a timeout a regression, read events 506/507 and check
  the power source. If a long run must go on battery, hold a per-process keep-awake for its length and never change a power
  setting: a background PowerShell job calls `SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED |
  ES_DISPLAY_REQUIRED)` (0x80000003) through `Add-Type`'s `kernel32.dll` import, polls for a stop file, then calls
  `SetThreadExecutionState(ES_CONTINUOUS)` and exits.
- **(b9-3, 11-16) PowerShell variable names are case-blind:** a gate chain's `foreach ($s in $steps)` overwrote the
  scratchpad path held in `$S`, every log path became `…\System.Collections.Hashtable\…`, nothing ran, and the background
  task still exited 0. Name a loop variable apart from every other variable in the script (`$step`), and read the
  chain's own summary file before believing a gate ran.

- **(b9-1, 11-15) A gate piped through `grep … | head` loses its exit code:** `pnpm verify:doc-stats 2>&1 | grep … | head -4 && git commit …` committed and pushed a red (`1a12e706`, START HERE over its cap), since the `&&` read `head`'s 0. Write the gate's output to a file, read `$?` (or `PINNED_EXIT`), and only then commit. **(12-24)** The same pipe hides a `git cherry-pick` or `git rebase` that stopped on a conflict, and the next `git add -A` commits its `<<<<<<<` markers (they reached GitHub once). Run both bare, stop on a non-zero exit, and run `git grep -n -E '^(<<<<<<<|>>>>>>>) '` before the commit.
- **(b9-5, 11-13) PowerShell's `"EXIT $LASTEXITCODE" | Out-File -Append <log>` writes UTF-16** into a UTF-8 log, so a
  later `grep "^EXIT"` never matches and a Monitor waiting on that line expires silent. Append with
  `Add-Content -Encoding utf8`, and read a run's verdict from its own count line too.
- **(b9-1, pay check Phase C) The pay-check review's folders hold `node_modules` JUNCTIONS.** In `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-paycheck-whole-review\`,
  `pre\`, `pre-a4\`, `head\` and several lens folders each link the project's `node_modules`: remove each link ALONE
  (`(Get-Item <folder>\node_modules).Delete()`) before deleting any folder there, or the delete walks into the live tree.
- **Ask git which files are CRLF before any scripted edit: `git ls-files --eol src e2e scripts | grep w/crlf`** (2026-12-17: `devSeeds.ts` and six test files under `src`, besides two data files; `copyGuard.test.ts` is LF now). `sed -i` rewrites such a file to LF: a one-line `sed` once made a 4,863-line diff. Use the Edit tool or a script that keeps the endings, and read `git diff --stat` before staging. Git Bash's `grep -c $'\r$'` miscounts here.
- **(b9-1, 11-09) A heredoc piped into `python -` in Git Bash hung to the 120 s timeout.** Write files with the Write tool.
- **(b9-5, 11-09) `cd` inside a compound Bash command moved the session's primary working directory** (twice, into the
  walk bundle), and later relative commands ran there; use absolute paths, never a leading `cd` into a subfolder.
- **(b9-4, 11-09) A pinned suite piped through `Select-Object -Last 15` hides the failing test's name** (the summary says "1 failed"
  only); pipe it through `Select-String -Pattern "FAIL|×|Test Files|Tests "` instead.
- **(b9-4, 11-08) The E-core rule bit again:** typecheck, lint and the build on `/affinity FF000` beside a pinned suite run
  turned 3 heavy tests into timeouts (525 s against 419 s clean); all green alone. Nothing heavy beside a pinned VITEST run.
  Measurement runs (tsx, no timeouts) can run several at once pinned to the P-cores: four did, each byte-equal to its re-run.
- **(b9-4, 11-08) `node -e` with a Windows path in a string dies on `\u11…`** ("Invalid Unicode escape sequence"): edit
  record files with the Edit tool, or write a script file.
- **(b9-4, 11-08) Probe copies with `node_modules` JUNCTIONS now live in `b9-build2-surplus\`:** `stream11-tree\` and
  `u11-residual\` (and `head\`, `v4-parent\`). Remove each link alone before deleting a folder.
- **(b9-1, 11-08) `cmd /c "start "" /b /wait /affinity FFF <cmd>"` reports exit 0 even when the command failed** (a failing vitest
  run came back 0). Launch through a wrapper `.cmd` that runs `call %*` then `echo PINNED_EXIT=%errorlevel%`, and read that line:
  the copy is `<b9-build2-surplus>\tools\run-pinned.cmd` (three lines; from PowerShell, `cmd /c "start `"`" /b /wait /affinity FFF <that path> pnpm test"`; proven with `node -e process.exit(3)` → `PINNED_EXIT=3`). The child really is pinned
  (a node child read its own affinity as 4095 = 0xFFF). **2026-11-19: the wrapper lived in `<B>`, which did not survive the Dell; rebuilt the same day at the same path from this entry. `FFF` is the Dell's mask; on the Lenovo, run unpinned (this section's "THE LENOVO" entry, b9-1, 11-19).**
- **(b9-1, 11-08) Never run a heavy job on the E-cores beside a pinned P-core run.** The identity sweep on `/affinity FF000` slowed
  the pinned suite from 534 s to 863 s (the cores share one power budget). Serialize: the sweep, then `verify:fit`, then the suite.
- **(b9-1, 11-08) The laptop ran about 2.5x slower than on 11-05 under sustained load**, with no other process busy: the whole suite
  pinned took 802 s (b9-6: 290 s), seven heavy engine tests timed out, and `verify:fit` timed out 12 final-tier waits. Every one
  passed alone (`playwright test --last-failed`, then `--workers=1`; each vitest file on its own). Under load the P-cores read
  about 100-120 % of base clock against 179 % idle. Before calling a red real, rerun the timed-out tests alone; an assertion is
  a finding, a timeout on this machine is not yet one. Never raise a timeout for it: "same tree, slower machine" is the
  machine until the timed-out tests pass alone.
- **(b9-1, 11-08) Another session's work shares the CPU:** the Feud session's `te_replay.py` searches each held a core through
  b9-1's first suite, and an orphaned `python.exe -` from a dead 10-30 session had held one for 9 days (killed with his OK, by
  `taskkill /PID`). Check `Get-CimInstance Win32_Process` for busy python before a heavy local gate.
- **(b9-1, 11-19) THE LENOVO: run heavy checks UNPINNED.** The whole vitest suite at `d9e5b637`, serial, the machine
  otherwise idle: unpinned 197 s, `/affinity F` (its 4 P-cores) 287 s, 5285/5285 green both ways. Four cores starve
  vitest's pool, so every "pinned to the P-cores" step below and in `TODO.md` is the DELL's and is dead here: launch the
  gate plainly, still one heavy run at a time. 197 s is this machine's whole-suite baseline; a run far past it is
  something else sharing the CPU (check `Win32_Process`). The `PINNED_EXIT` wrapper below still gives an honest exit code
  without `start /affinity` (rebuilt 11-19 at `<b9-build2-surplus>\tools\run-pinned.cmd`).
- **(b9-6) [THE DELL's — dead on the Lenovo, entry above] Run every heavy local check pinned to the P-cores, launched from PowerShell:** `cmd /c "start `"`" /b /wait /affinity FFF
  <command>"` (the children inherit the mask; vitest and Playwright size their pools to 12 CPUs). Unpinned, the work lands on
  the E-cores and the solve tests time out. The same `start` line through Git Bash's `cmd //c` hung with no child process.
  *Reconciled 2026-11-09: this entry's last line (b9-6, 11-05) said a light suite on the E-cores (`/affinity FF000`) beside
  a pinned long run does not slow it. Both 11-08 measurements in this section show heavy E-core work slowing a pinned run
  (beside the identity sweep the pinned suite went 534 s → 863 s; beside typecheck + lint + build, 419 s → 525 s with three
  timeouts). No light-suite
  case was re-measured, so the line is dropped as unsafe under b9-1's finding that the cores share one power budget.*
- **(b9-6) In a `.cmd` file, `echo EXIT=%errorlevel%>> log` loses the code:** `0>>` parses as a handle redirect. Write
  `>> log echo EXIT=%errorlevel%`.
- **(b9-4, 11-05) The archive `b9-build2-surplus\v4-parent\` is `88a5d125`'s project; its `node_modules` is a JUNCTION:** remove the link
  alone before deleting the folder. So are `b9-golive-review\verify\f1-seatmove\node_modules` and
  `b9-golive-review\verify\m4-clausehost\node_modules` (two review verifiers' scratch copies, b9-5).
- **(b9-7) TaskStop on a backgrounded `pnpm exec tsx` kills only the shell.** The node tree keeps running and keeps
  writing. List with `Get-CimInstance Win32_Process -Filter "Name='node.exe'"` and kill with `taskkill /PID <pnpm pid> /T /F`.
- **(b9-7) `pnpm exec tsx -e` with a top-level `await` hung with no output** (killed after minutes). Write a script file.
- **(b9-6) Windows says a wrong-case path exists.** `[ -f src/intake/__tests__/AssumptionPanel.test.tsx ]` passed, but the
  file is `assumptionPanel.test.tsx`, and CI is Linux. Check a path's case with `git ls-files --error-unmatch <path>`.
- **(b9-3) A heredoc-fed JSON spec ate its backslashes again** (the Windows paths in a TODO edit: "Bad escaped character"); nothing
  was written. Edit path-bearing text with the Edit tool.
- **A Windows path written through a shell-inlined script loses its backslashes** (`\b9` became a backspace and `9`; `\U`,
  `\b` vanished): `594e4ae9` committed a mangled path, fixed by `a64c942f`. Write any path-bearing script with the Write tool
  and `String.raw`, and never end a `String.raw` with a backslash before its closing backtick (it escapes the backtick) —
  it bit again in b9-4: build a trailing backslash as `String.fromCharCode(92)`.

- **(b9-2, 11-08) `start "" /b /wait /affinity FFF` returns exit 0 on a failing vitest run** (again): read the output's "Tests" line.

- **(b9-10, 10-31) `TaskStop` on a background shell ends the harness's shell, but on Windows the child tree can outlive it.** The probe's
  pnpm → tsx → node → chrome-headless-shell tree exited within seconds; the `pnpm dev --port 5199` server's `vite.js` (under a
  `cmd.exe`) kept the port for ~25 minutes until stopped by pid. After every `TaskStop`, check the port
  (`Get-NetTCPConnection -LocalPort <port> -State Listen`), `Get-Process chrome-headless-shell` and the node command lines, and
  stop this session's survivors by pid.
- **From the b9 A7-review close (2026-10-29):** `b9-a7-review\fixes\head\` and `b9-a7-review\pre-a7\` (in the session
  folder `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\`) hold a `node_modules`
  JUNCTION into the project's own `node_modules` (as `b9-a6-head\` does). Before deleting either folder, remove the link alone
  (`cmd /c rmdir <folder>\node_modules`), never a recursive delete through it.
- **(2026-10-30, b9-3)** the Phase B review left a `node_modules` JUNCTION in `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-phaseb-review\head\`
  — remove the link alone (`cmd //c rmdir <folder>\node_modules`, or `cmd /c rmdir` from PowerShell) before deleting the
  folder or `b9-phaseb-review\` (its `verify-correctness\node_modules` is a plain folder now, checked 2026-11-09).
- **From the b9-2 close (2026-10-30), migrated at b9-3:** a Python `open(p).read()` in TEXT mode turns CRLF into LF silently,
  so an "is it CRLF?" check inside the same script is blind — read and write BYTES (or compare against `git show HEAD:<path>`) on
  any file you rewrite; `devSeeds.ts` and `devSeeds.test.ts` are CRLF. `sed -i` strips CRLF too. A seed figure equal to a sourced
  constant's value (`72000` is the §415(c) cap) reds the single-source gate — pick a figure no constant holds. Editing ANY `src`
  file while a fit run is going hot-reloads its dev server mid-test.

- **(b9-11, 10-27) Inline `node -e` scripts are shell-interpolated** — a regex with `$&` broke at parse (it failed before writing, so
  nothing moved). Write the script to a file in the scratchpad (the memory rule, met again).

- **(b9-7, 10-21) `node -e` mangles Windows paths.** The shell ate the backslashes in a TODO edit (`C:\Users\brigg\.claude…` came out
  `C:Users\brigg.claude…`). It was caught only by a snapshot + `cmp` at squeaky. Edit docs with the Edit tool, or with a
  script FILE, never `node -e`.

- **(b9-7, 10-21) `docs/insights/README.md` is CRLF, and the insight files are LF.** A `cat >>` append put LF lines into the CRLF index.
  The Edit tool keeps a file's own line ending. Count `\r\n` with a node script before trusting Git Bash.
- **Line-ending churn — and "use node instead" is NOT the fix by itself.** `sed -i` in Git Bash rewrites
  the whole file CRLF → LF; this repo is `core.autocrlf=false`, so the churn lands in the commit (an
  884-line diff on a 20-line edit). **But a node script that hardcodes `lines.join('\r\n')` does exactly
  the same thing in reverse** — hit 2026-08-02, turning a 196-line TODO edit into a 648-line diff.
  Rewriting a file? **Detect the existing ending** (`raw.includes('\r\n') ? '\r\n' : '\n'`) instead of
  assuming either. The real rule is the last one: **always `git diff --stat` before staging, and if the
  changed-line count is near the file's line count, it is churn — stop and fix the endings.**
- **(2026-10-30, b9-3)** `$'\r$'` inside a `$(…)` substitution in a Bash `for` loop matched EVERY line, so a CRLF count
read "all CRLF" on pure-LF files — count line endings with a byte loop (`node -e` over `readFileSync`), never grep in a
substitution
- **(2026-09-28, b9-1)** `devSeeds.test.ts` is CRLF: script edits need per-file EOL detection + a match-count guard (the first try matched 0)
- **(2026-09-28, b9-1)** a long heredoc AND a `node -e` with backslash escapes both mangled again — write patch scripts with the Write tool, then `node <file>`
- **(2026-09-27, b9-11)** the Bash tool truncated a long heredoc AND interpolated backticks inside a double-quoted `node -e` again — write the script with the Write tool
- **(2026-09-27, b9-11)** Git Bash's `sed`/`cat -A` hide CR: count `\r\n` with node before trusting a line-ending read.
- **(2026-09-27, b9-10)** Git Bash's `grep -q $'\r'` and `sed` HIDE a file's CR — a CRLF file (`healthSheetChrome.test.ts`) read as LF and a string rewrite silently matched nothing; count EOLs with node before any scripted edit, and give every scripted rewrite a match-COUNT guard (it caught both misses before they wrote)
- **(2026-09-27, b9-10)** a stray `cat > file` with no heredoc waits on stdin and hangs the whole Bash call to its timeout — nothing after it runs
- **(2026-09-27, b9-sotd)** Windows `execSync` runs cmd.exe, which eats the `^` in `X^{commit}` — use `execFileSync('git', [...])`
- **(2026-09-27, b9-sotd)** `git diff --check` flags a CRLF file's `\r` as trailing whitespace — confirm real spaces before touching anything
- **(2026-09-26, b9-8)** several test files are CRLF (`magiLandscape.test.ts`, `magiLandscape.pbt.test.ts`, `partBTrend.test.ts`, `healthSheetChrome.test.ts`) — edit through an EOL-preserving script or the Edit tool, and check `git diff --stat` deltas
- **(2026-09-25 late)** the insights' long filenames exceed the MSYS path limit: `git show HEAD:<path>` fails with "Filename too long" and a shell EOL check silently reads garbage — count with node (`git -c core.longpaths=true show`)
- **(2026-09-23 evening)** an inline `node -e` whose script string carries backslashes is shell-mangled — a `.mjs` file, every time, even for a one-line patch
- **(2026-09-17)** a long `node -e` followed by a heredoc in ONE Bash command truncated silently (the shell reported an unmatched quote at a line the command never had) — scripts go through the Write tool, then `node <file>`
- **(2026-09-14)** an inline `node -e` with template literals in a replacement STRING is shell-interpolated (bit again: the digest's refuter lines printed blank) — edit scripts with the Edit tool
- **(2026-09-13 late)** `String.prototype.replace` with a replacement STRING treats `$$` as one `$` — an edit script that rewrites copy templates (`~$${x}`) MUST use a function replacer or every dollar in the slot silently vanishes (it did: 21 restored, caught by the one-year on-ramp arm)
- **(2026-09-12)** a process COUNT is not a running gate — `ps -W | grep -i chrome` counts his own Chrome windows; ask
`Get-CimInstance Win32_Process` for the COMMAND LINE (`playwright test --config …`, `vite --port …`) and read the gate's own log / `.last-run.json`
before saying "running" (his "I don't see anything running" was Earth)
- **(2026-09-12)** a Playwright run stopped by TaskStop on Windows leaves its worker AND its
Vite alive as orphans (the `gracefulShutdown` signal is ignored here); a second run on the same port then stops with "is already used" (since 2026-12-24; before, it REUSED that Vite and raced the orphan
for cores) — kill by PID (`Stop-Process`) before relaunching, and treat a "timeout while setting up page" artefact in `test-results/` as the orphan's,
never the passing run's (`.last-run.json` carries the truth)
- **(2026-09-12)** a `tsx` probe outside the repo: CJS needs bare `C:/…` import paths; an `.mts` (top-level
await) needs `file:///C:/…` URLs, and `--tsconfig tsconfig.json` from the repo dir for the path aliases inside src
- **(2026-09-12)** an inline `node -e "…"` with a
template literal is shell-interpolated — the backtick block became empty command substitutions and wrote a mangled brief; scripts in FILES, always
- **(2026-09-11)** the Bash tool TRUNCATES a long quoted heredoc (≳100 lines: "unexpected EOF while looking for matching
`''`" mid-file) — write big files with the Write tool, never a heredoc
- **(2026-09-11)** an inline `node -e "…"` is shell-interpolated (a backtick runs a
command, `\n` collapses) — put scripts in files
- **(2026-09-08)** a detached
`pwsh -Command "cmd *> log; Add-Content …"` never appended its exit line — read Playwright's own summary
- **(2026-09-06)** `grep -ni "a|b"` without `-E` treats `|` literally and returns NOTHING — that
false negative produced the u13 spec's "no e2e walks" sentence in `85fb5dc1`; alternation needs `-E`
- **(2026-09-06)** an
inline `node -e` given a `/c/...` path fails — write scripts to files
- **(2026-09-06)** a Bash heredoc holding a long JSON with apostrophes truncated mid-string here, and another ate a
backslash inside a regex — write big edit payloads and scripts with the Write tool, then run the file
- **Landmines the 2026-09-05 session added (the chart text layer; the instrument half is insight 116):** a
`node -e "…"` string carrying `$2.25M` lost its dollar to SHELL interpolation and broke the quote — write
every script to a file with the Write tool and run it, never inline · the Bash tool persists any output
over ~30 KB to a file and shows 2 KB — read the file with the Read tool, don't re-run · `document.fonts.check`
returns true for a face that does not exist · `getBBox()` on svg text is the em box, not the ink · a
first-match regex over a stylesheet matched the retirement COMMENT and went green (match `selector {`,
comment-strip first) · a Playwright `:not(:checked)` locator re-resolves after the click — pin by
`[value=…]` · a `<span>` host for absolute children collapses their percentage positions onto one point —
`display:block` it · a unitless `0` in a custom property that feeds `calc()` invalidates the WHOLE
declaration (`transform` fell to `none`) — `0px` · `?seed=datemixed` renders no ladder; `?seed=failing` is a
RESOLVED band, not the placeholder; `solve:nc` renders no `svg.rv` — only `solve:surplus` does (~40 s a walk per viewport on the worker pool, 2026-10-03; ~5 min single-worker) ·
the dev server for measurement lives on **4197** (4190 fit · 4195 caddie · 4180/4181 CSP).
- **Landmines the 2026-09-04 session added:** a mutant REVERT anchored on a line that also appears elsewhere
fails the exactly-once check and leaves the mutant PLANTED while the chain reads green (the unwitnessable
arm's mutant line — `{ kind: 'unavailable', …, detail: payload.detail }` — is the aborted arm's line too);
verify the revert with the same grep count as the plant, on a UNIQUE anchor · `grep -c` returning 0 exits
1 and breaks an `&&` chain — the step after it silently never ran (cost one re-run) · `grep -c $'\r'` lied
about line endings in this Bash tool (2,689 CR lines counted in an LF file) — trust `git diff --stat` and
node's `raw.includes('\r\n')` · `String.prototype.replace` with a replacement carrying `$$` eats a dollar
sign (the window sentence lost its `$`; the existing pins caught it) — split/join, never replace · the
`failing` seed's live solve is sub-second even at full precision (the household dies in year one), so a
`?seed=failing` browser witness costs seconds, not the 11-minute budget — the goal-pick → held card was ~4 s · the MECHANISM I inferred for the bin ("the pool cannot absorb the perturbation") was refuted by the review fleet on the seed itself (the pool absorbs it with $8,732 to spare; every path depletes in year 0 so the surface is all-zero) — a 5-lens review with 2 refuters per finding confirmed 14 of 31, and the P1s were all this one false mechanism laundered into eight docstrings; probe a mechanism before writing it into the docstring a sentence will be authored from.
- **Landmines the 2026-09-03 session added:** the Bash tool mangles heredocs carrying nested quotes — write the
script to a file with the Write tool and `node` it · `.playwright-mcp/` and `temp/` are BOTH gitignored
(`.gitignore:24`, `:4`) — the `mv`-before-`git add` half was stale; what matters is DESTINATION: pass a
relative `filename:` on `browser_take_screenshot` (`scale` is a REQUIRED arg) and copy into `temp/<walk>/` · Playwright `fill` + an immediate Continue click can
land without a blur and not advance (seen once on the OOP step; a real tap blurs first) — click the
step heading to blur, then Continue · a power/network blip drops Vite's websocket and full-reloads the
page to ColdStart mid-walk · `:nth-match(label:has-text("…"), N)` is the selector for the sr-only
radios (the label intercepts the click) · CLAUDE_CODE_SUBAGENT_MODEL=opus is set in settings.json
since today — a fresh terminal picks it up; STILL pass `model: 'opus'` on every spawn and check
`/tasks` shows Opus · **(second session)** a temp script must be `.cjs` — the package is
`"type": "module"`, so `require` throws in a `.js` · the Playwright MCP's `browser_navigate` STALLS
the full 60s on a `beforeunload` dialog (the stall IS the witness; `browser_handle_dialog(accept:false)`
clears it and the page survives) · Playwright `fill` on a formatted currency field APPENDS ("6,500" +
"6600" → "65,006,600"); click → Ctrl+A → `pressSequentially` replaces · "Edit in the walk-through"
lands on step 1, never the section's step (no start-at-step API) · a `?seed=` route bypasses the vault
even when one exists; the plain `/` route is the Unlock check.
- **(b9-9/b9-10, 11-13) A scripted multi-line replace fails on the CRLF files** (`devSeeds.ts`, `devSeeds.test.ts`; the rest by `git ls-files --eol`):
  use the Edit tool; count line endings with `node`.

- **Two names one letter-case apart collide on Windows:** `yearTable.ts` beside `YearTable.tsx` made `./YearTable` resolve to the
  wrong file (TS1261). The table's composer is `yearTableChrome.ts` (the `*Chrome.ts` pattern) for that reason.
- **Vite's watcher can miss a second write to a file landing milliseconds after the first:** a `sed` then a heredoc append to
  `workbench.css` served the first write only, reload after reload. `touch` the file and it serves the whole thing (b9-10).

## The unit test suite

- **(b9-150, 12-20) Under an agent vitest prints only failures, so a long green run looks hung.** It picks its quiet reporter
  by itself when an agent starts it. Seventeen silent minutes read as a stuck worker, and a good run was stopped and redone. Run
  a long list with `--reporter=dot`, and end the command with `echo "exit $?"` into the log, so its end can be waited on.
- **(b9-sitdown-32, 12-24) A priced change turns tests red that its file list never named: run the whole suite once on the branch, on GitHub, before it lands** (`gh workflow run verify-the-back-nine-suite.yml --ref <branch>`). Cash's own return turned 21 tests red in 6 files, and 20 of those were red on its builder's own commit, unseen. The ones that keep moving: `src/ui/__tests__/allInWitnessHl50.test.ts` (tuned to a tie in 16,000 futures; its header says how to measure it again), `solvePayloadIdentity.health.test.ts` and its twin `solvePoolIdentity.health.test.ts` (one count of futures in both, 144 today), `ruleChartView`, `probabilityView`, `trayView`, `analysisWhere` and `stressRun`. Many figures in `ruleChartView.test.ts` rest on hand arithmetic in the comment beside them: work the sum again, never paste the new number. After you measure a constant again, `git grep` the old figure for its twin. Read each red as a question about the change first.
- **(b9-sitdown-32, 12-24) A screen file can turn a census test red too.** `src/shared/__tests__/accountKindHomes.test.ts` reads all of `src` outside tests for any place that compares an account's kind (`a.kind === 'hsa'`), and a safe one needs its line on the test's allowed list, with the reason. Three screen builds met it and two of them left main red, since a builder's list for a screen has no test from `src/shared` on it. Before a push that touches `src/ui` or `src/intake`, run it with `constants.shape.test.ts` and `copyGuard.test.ts`.
- **(b9-161, 12-23) A test that saves a balance, or opens the start or re-entry screen, over a dev seed pins the clock first.** A drawer's Save asks whether the calendar has passed the plan's first year, so on the wall clock such a test changes its answer on New Year with no code change (48 would have). Import `src/ui/__tests__/pinSeedClock.ts` before anything that loads the store or `devSeeds`; `pinDay` is for a test that needs another day.
- **(b9-sitdown-32, 12-24) A sweep over `DEV_SEEDS` sees nothing of the newest entries, and passes.** No seed holds a long-term care cost, a purchase, a life insurance policy, a set withdrawal, a mix that shifts, own rates, heirs, a kept home, past spending or saved retired income. It hid four life insurance notes that said "today's dollars" on a page in future dollars. A new sweep adds its own household for each entry the change can reach, as `futureDollars.test.ts` does (`SETS`, `TOGETHER`). The weekly identity run has the same hole.
- **(b9-134, 12-18) A unit test that runs a whole final-tier date search passes here and times out on CI.** `laterStop.test.ts` ran two (22 stop years at 16,000 futures) and hit its 240 seconds on three CI runs. To pin a date, run `buildCandidateParams` + `runEngine` + `offsetReading` at the year on each side of it: `decideTrack` has its own tests.
- (b9-110, 12-15; from U4's report) **A hand-built rule pass that runs out needs a tail and terms for every year to the future's last.** Since `943d46f99` `foldRuleFuture` (`src/engine/spendingRule.ts`) reads each year from the run-out on through `RulePass.runOutTail` and that year's `terms`, and throws where either is missing; older fixtures stopped their terms at the run-out. Give it a tail written by hand with paid figures worked independently, never one built to give back the rule's last ask: that pins nothing. A missing entry handed to the overlay's sink never reaches the fold, since `checkedRunOutTail` (`src/engine/simulate.ts`) throws first, so the fold's own refusal is tested through `spendingRulePass.test.ts`' pass-through.
- **(b9-109, 12-15) Census tests read engine source as TEXT, and a builder’s listed test files miss them.** `src/engine/validation/__tests__/acaProbeInertness.test.ts` greps `taxOverlay.ts` for every read of the ACA table’s contents and pins the list; U10’s new read in the run-out tail redded CI (run 49526580645 on `b53c2b35a`, fixed by `f6b21206d`) because its brief listed 14 files and not that one. A brief for a change to an engine file names every test that reads it as text: grep `src/` for `readFileSync` beside the file’s name (U4’s found six: `acaProbeInertness`, `blockBootstrap`, `consumedConstants`, `workingYearCheck`, `accountKindHomes`, `spendingStyle`, plus `constants.shape` and `importCycles`).
- **(b9-101, 12-14) A real-run engine test carries its own explicit timeout.** A 16,000-future test timed out at the 20 s hang guard on CI (`565107643`); round 2’s real-run pins each name a 120 s budget.
- **(b9-95, 12-12) That gate bit three times more, through builders' fixtures** (`e987eba1f`'s typed `72_000` red CI's unit job; pass 3b's was caught on the laptop; and gap 9's U11 round 2, part 2P, typed a bare `72_000` twice in `spendingRulePass.test.ts`, which red CI's unit job on `2c33fa647` (run 49467356814) and was fixed in `6b5c826e7`; the round's builder brief, `b9-105-u11\BUILD.md`, outside the repo, names the gate in its check list): name `src/engine/constants/__tests__/constants.shape.test.ts` in every builder's check list, and write a colliding figure as a sum (`80_000 - 8_000`).

- **(b9-76, 12-11) The constants gate reads every file under `src`, tests included, and a hand fixture can type one of its figures by accident.** `src/engine/constants/__tests__/constants.shape.test.ts` ("no distinctive value appears in any src file outside the constants module") fails on a bare `72_000` anywhere (the 2026 §415(c) ceiling), as on each figure in its `DISTINCTIVE` list. Run that file before a commit that adds a `src` file or a dollar literal; it is not among "the tests the change reaches" by import. Do not take the figure off the list: write the fixture's figure as the arithmetic it is (`80_000 - 8_000`), as `spendingRule.test.ts` does. A comma form in a comment ("72,000") does not match.

- **(b9-66, 12-10) A household with spending in a seed or a test needs its out-of-pocket medical answered, or it builds no run.** Beside any spending (a budget since 12-10, one figure since 12-22) a blank `health.oopMedicalAnnual` is a still-needed fact (`medicalOwed`, `missingRequiredFacts`), so `buildSpineParams` and `buildDateInput` return null and every composer over them returns nothing: the first run of the change failed nine tests in four files that way, each a budget built on a seed with a blank card (a line helper returning `undefined`, "expected 'not-asked' to be 'waiting-on-w'"). Give the draft an answered figure: `0` runs exactly as the blank used to (`ANSWERED_NO_OOP` in `src/ui/devSeeds.ts`; `answeredOop` in `src/intake/__tests__/typedBelowWitnesses.ts`). A draft that turns a budget ON over a seed with no budget needs it too. **(From TODO, 12-24)** A Retirement expenses Save keeps a blank as a blank, and no answer runs until it is in: a browser test answers it first (`answerLivingMedical`, `e2e/reviewSurface.ts`). A frozen plan saved with it blank opens, names it and builds nothing: never edit that fixture.

- **(b9-cloud-27, 12-07) The constants gate reads comments too: a derivation comment that TYPES a canonical figure reds CI.**
  `constants.shape.test.ts`'s single-source arm ("no distinctive value appears in any src file outside the constants
  module") greps every `src` file, tests and comments included, for the constants' distinctive values. `6f20fda`'s chrome
  comment "81.2 × 255.5 ÷ 202.9" (the 2026 Part B premium) redded `verify-unit` (run 47925007937); the targeted test files
  were green, so run `src/engine/constants/__tests__/constants.shape.test.ts` beside them whenever a comment derives a
  figure, and name the constant in words ("the 2026 standard premium") rather than typing it.
- **(b9-4, 11-28) A Base UI drawer or dialog takes focus back to its opening target a frame after any await, if the test
  moved focus inside it first.** `FloatingFocusManager` queues the opening focus in a microtask, then a frame
  (`enqueueFocus`); its `hadFocusInside` read happens in that microtask, which jsdom runs only at the test's first `await`.
  A test that opens, focuses a field or an ask synchronously, then awaits and checks focus inside races the frame: CI run
  46195776688 found the drawer's title holding focus instead of "Keep editing" (first red in 30 suite runs; a 50 ms pause
  before the check reproduces it every time). Before moving focus inside a just-opened drawer, `await waitFor(...)` its
  opening target's focus (`profileDrawer.test.tsx`'s dismiss arm). Not a product bug: in a browser the microtask runs
  before any input can.
- **(b9-6, 11-28) `pnpm vitest run $(grep -l … )` with a grep that matches nothing runs the WHOLE suite** (no file
  argument means every file: 291 files, 200 s, beside whatever else is running). Check the list is non-empty first, or
  name the files by hand.
- **(b9-3, 11-28) A passing test's `console.log` never reached the terminal here** (`pnpm vitest run <file>`, a 64-point
  measurement grid printed nothing, `tail -30` of the run showed only the summary). Write a measurement's output with
  `appendFileSync` to a file in the session's scratchpad and read the file; never trust a printed count you did not see.
- **(b9-18, 11-27) `ActionItemsTray.test.tsx`'s tray reads the ANSWERED draft, fixed when `openTray` renders** (its `answer`,
  `spine(draft)` or `dated(...)`): an `appModel.update` made after it never reaches a row (a plan line's repeat moved from
  5 to 4 years still printed "every 5 years" and Refresh ran). A test of a refusal that a later plan edit causes must
  re-render the room with a new answer built from the edited draft, or load a kept what-if against a plan that already
  carries the edit.
- **(moved from TODO's distill list, b9-2, 11-23) A prop added to a component's TYPE but not to its destructure silently
  resolves to any same-named module binding** (`describedBy` in the walk's `src/intake/fields.tsx`, deleted at RC14, was a module function), and a
  `(s): s is string` filter guard then hides it from tsc. Destructure first, and name new props so they cannot collide
  (the prop became `describedByIds`).
- **(moved from TODO's distill list, b9-2, 11-23) A fake transport lane must `structuredClone` its REPLY like the real
  wire**, or the candidate re-attach path is never exercised; a pooled differential must tally lanes (at least 2 used), or
  a silent one-lane fallback passes as a pool.
- **A `// @ts-expect-error` arm in a vitest file still RUNS:** the directive silences tsc, not execution (a
  three-argument call threw at runtime once the methodology selector indexed the act's Record). Put compile-only arms
  inside a function that is never called: `const _compileOnly = () => {...}; void _compileOnly`
  (`workingYearTaxDisclosure.test.ts`).
- **(moved from TODO's distill list, b9-3, 11-23) A fixture guarded by a RANGE keyed to the old ceiling (`< 350_000`)
  keeps passing after the band narrows.** Guard the band's PROPERTY instead (each spouse's senior bonus still live),
  never a hand-typed bound.
- **(moved from TODO's distill list, b9-3, 11-23) Pin the element under test by its own class, never by a container's
  absence**: a test asserting "no `.subordinates` wrapper" as a proxy for "no relief line" false-failed the moment the
  wrapper hosted a second child (2026-09-11).
- **(b9-6, 11-15) A gate-off witness derived from `stillWorking` must lower the retired Sam's `retirementAge` to at or below his `currentAge`**: left at 58, a Sam of 55 to 57 reads as still working, and Alex's possible death opens the survivor gate (`SURVIVOR_GATE_WITNESSES`, `src/intake/__tests__/typedBelowWitnesses.ts`).
- **(b9-6, 11-15) The typed-below window read's `unknown` arm is unreachable by any draft** (its docblock in `src/intake/workingYearLeftOver.ts`; a horizon at the window top reads `null`): never write a test that demands it.
- **(b9-5, 11-15) Claude Code reaps a heavy BACKGROUND shell when the machine runs low on memory while the session
  idles** (a different killer from the OS reaper below): the pinned full suite launched with `run_in_background` died at
  its start line (7.4 GB of 32 GB free just after, ten Claude sessions holding their MCP servers and up to ~1.2 GB of tsserver each). The
  notice says never to re-launch it unasked. Run the files the change reaches in the FOREGROUND with `--maxWorkers=2`
  (11 files, 639 tests, 220 s, fine), and let CI's `pnpm test` be the full run; say so in the commit and the close.
- **(b9-6, 11-26) The laptop runs about 15 idle Claude sessions at once, and a background gate run was killed with
  2.7 GB free.** Run heavy gates (the full vitest suite, `verify:fit`, `verify:csp`, a build) one at a time, in the
  foreground, and never beside each other.
- **(b9-8, 11-09) A `// @ts-expect-error` arm in a test still RUNS.** The directive silences tsc, not execution: put
  compile-only arms inside a function that is never called (`workingYearTaxDisclosure.test.ts`, `_compileOnly`).
- **(b9-4, 11-09) `WorkingYearCostStaleSentence` carries `held` on its unrisen arm too** (`src/intake/workingYearQuote.ts`): any `toEqual`
  on a `rose: false` value needs it.
- **(b9-5, 11-08; b9-sitdown-39, 01-01) A new dev seed moves more than its own arm's count.** For one still working, by hand: the list of seeds that
  carry W and the two `swept` counts (`devSeeds.test.ts`), `W_KEYED` (`stalenessExposure.test.ts`), and the snapshot and `YEAR_FIELDS`
  (`devSeedsBuildYear.test.ts`: a new kind of calendar year). Then run every test file with `DEV_SEEDS)` in it: some build a bare run from each seed.
- **(b9-4, 11-05) The gesture hold now lets go ONE TASK after the click** (`src/intake/gestureHold.ts`). A test that asserts the
  released face right after `fireEvent.click` must first await a zero-delay task (`letGo()` / the async `release()` in
  `gestureHold.test.tsx`); with fake timers, `act(() => vi.advanceTimersByTime(0))`. The six W coordinate-tap arms in
  `verify:fit` were re-run against it green at both sizes (b9-5's fit lane, with the whole pay-check block).
- **The full suite times out the same heavy files under load** (`budgetTwoTrack`, `solvePayloadIdentity` ×2, and beside the R10 sweep `healthSheetSeedGate` too, plus a
  `SaveFlow` wait): twice this session, beside nothing heavier than idle review agents. Re-run the red files alone before
  diagnosing; never call it a regression on the full run's word.
- **From the b9-4 close (2026-10-30), migrated by b9-5:** a test "retype" that fires `change` with the value focus already put
  in the box (`CurrencyField` fills it with the figure on focus) fires NO React change event — the arm read a real product bug
  that was not there; a retype passes through other text (`'700'` then `'7000'`). A tap on an UNCHECKED segmented control
  reaches `onChange` twice (its click and its change), so an arm counting commits sees two — pin what each commit lands, never
  the count (filed Tier 4). A full-suite failure list needs the names: `vitest run --reporter=json --outputFile=<file>` and
  print `testResults[].assertionResults` with node — `| tail` keeps neither the names nor the exit code. A test written in a fix
  pass and never run sat red for two sessions: after any fix pass, run the WHOLE suite (and every gate whose surface it
  touched) before the next step.

- **(b9-14, 10-29) `copyFence.test.ts` (30 s default) timed out once in the full suite under load** — ESLint's cold start; alone it ran
  in 0.9 s, and the next full run passed. Re-run a lint-in-test timeout alone before believing it.

- **(b9-11, 10-27) `solvePayloadIdentity.health.test.ts` (180 s budget then; 300 s since 2026-12-07, its real cost re-measured) timed out in the full suite under background-probe load**;
  alone it ran in ~53 s. Re-run a solve-test timeout alone before believing it; keep heavy probes off the suite.

- **(b9-10, 10-22) The single-source gate in `constants.shape.test.ts` scans EVERY `src` file, tests included**; only `engine/constants/`
  is exempt. A test elsewhere that types a DISTINCTIVE figure (now including `184500`) reds. Read the figure from the
  constant and type only the derived dollars. (b9-4, 11-15) A DERIVED figure can collide too: C at 80 %'s survivor X,
  11,250, redded it in two test files; write such a figure as its subtraction (`99_750 - 88_500`).
- **From the b9-toronto1 close (2026-10-14/15, the survivor basis + trim cut, the ACA itemized probe, three health-sheet Tier 0s):** the OS MEMORY REAPER kills a background full suite on this laptop — vitest's workers die, the log stalls with no summary, and the parent tree lives on as a zombie (kill it with `taskkill /T /F /PID <root>` after reading its command line); results are VOID, so never count a stalled log, never restart it unasked — run the files the change reaches in the foreground and let CI be the full run · `pnpm doc:reanchor` missed 27 bare continuations on PARTLY-moved multi-citation lines in one run (`ee62a839`) and `verify:doc-stats` arm 4 passed them green (it checks only that the line exists and is not blank — insight 136); after every re-anchor run a POSITIONAL pair-check — pair each bare token with the named citation it continues, re-read both lines at HEAD and on the tree, fix by content (754 pairs that day) · a stray `cat > file` with no heredoc blocks forever on stdin and leaves an EMPTY file behind — write scripts with the Write tool · `node -e` given a Git Bash path (`/c/Users/…`) inside a JS string resolves it as `C:\c\Users\…` (ENOENT) — put the script in a `.cjs` file and use `__dirname` or `C:/…` paths · a vite dev server launched in a background shell can survive `TaskStop` and keep its port — find the PID by port, read its command line, then `Stop-Process`.
- **`console.log` in a vitest run is SWALLOWED here** — a measurement probe that prints its answer
  produces a green run and no output, which reads as a silent failure. Write results to a file
  (`writeFileSync` to the scratchpad) and `cat` it. Cost one full 78-second run to discover.
- **Never measure the tree while an agent fleet works in it** — their scratch files produce bogus doc-stat
  reds and bogus test counts. Never run the Caddie walk concurrently with the full suite (CPU contention
  times out the final-tier waits). **A PARALLEL SESSION on another project is the same hazard from
  outside the tree:** 2026-08-20, three RecoveryFlow tests (the ~1s KDF waits) red inside a full run
  whose imports took 260s, then green isolated AND green on a full re-run — re-run the failing file
  alone before believing any timing-shaped red.
- **(2026-10-03 late, b9-5)** a fake pool lane must `structuredClone` its REPLY (the wire) or the candidate re-attach is never exercised — and a pooled differential must tally lanes (≥ 2 used) or a silent one-lane fallback passes as a pool
- **(2026-09-28, b9-1)** the constants gate flags a pinned figure typed in a test (`109000`) — READ the pinned figure, type only the algebra
- **(2026-09-26)** a new `EngineApi` method breaks ~21 hand-rolled test fakes (the `EngineHandle` mapped type makes each a compile error, by design) and the `memoryModel.test.ts` fake defaults `runningInWorker: true` — a lane gated on the worker DOES dispatch there; stub it inert
- **(2026-09-25 late)** `vitest` swallows `console.log` AND a temporary instrument under `src/ui/__tests__/` runs inside the full suite — name it `zz*`, pass its output path by env var, and DELETE it before staging (it fails the suite without the var)
- **(2026-09-24 evening)** the vitest config swallows `console.log` — an instrument must write to a FILE, or it "passes" in 341 ms having said nothing
- **(2026-09-24 evening)** a hand-typed engine number in a test (the trim gate's −7,500) is a pin that moves with the seed — read the new number off the failure and re-pin, never hand-edit toward agreement
- **(2026-09-24)** a `describe`-scoped fixture means a new arm goes INSIDE that describe — the file's last `})` was a different describe's
- **(2026-09-24)** a helper that loses its last caller reds lint, not typecheck — run both
- **(2026-09-08)** jsdom 29 has NO
`document.scrollingElement` (the TS lib types it non-optional) — the guard must be nullish, a `!== null` check threw in 60
tests
- **(b9-2, 11-14) The crown test runs two date searches** (~40 s in `workingYearCredit.test.ts`, timeout 240 s): run the suite pinned and alone, never raise the timeout. The crowned seed's provisional crown sits on the bar (margin 0): if walk 8 shows another offset, the test reds first; read its log before the line.

- **(b9-9, 11-23) jsdom delivers `popstate` a few tasks after `history.back()` / `forward()`**: an `await setTimeout(0)` after
  the call reads the phase BEFORE the event lands, and the late event then lands inside the next step (it left the room a
  test meant to stay in). Await the event itself (`backAndSettle` / `pressForward` in `src/ui/__tests__/workbenchRoom.test.tsx`).
  A `beforeEach` that resets `history.state` hides a stale-entry bug, so the leftover-entry arm there sets one on purpose.
- **(b9-40, 12-08) The tray's tests render the real Shell** (`openTray` in `ActionItemsTray.test.tsx`), so every run the Shell
  asks lands inside the test, a later one too: the copay count's many-futures run lands after the gate's one-path runs and
  grows the note. A test that pins the note's exact text with `getByText` waits for the FINAL form; one that waited for an
  earlier form passed only by catching it before the later run landed (a race, fixed in `4cf6247`).
  **(b9-41, 12-08) And jsdom has no Worker, so every run the Shell asks runs ON THE TEST'S THREAD:** the copay count's
  many-futures run is 16,000 futures on a date household (`dip`), about 10 s locally and 20 s on CI, and it timed the
  file's last test out on `4cf6247`'s suite while passing ALONE (in a one-test run the engine module's first import delays
  the run past the test's end). A run nothing pressed asks goes behind `snapshot.runningInWorker` (the spend lane's rule);
  a test that reads its result opens it with `openTray(…, { inWorker: true })`. UI and product's `useBundleRows` entry
  (b9-35) is the same trap from the `useSlotRun` side. To find which run: log `params.paths` in `engineRunLane` and run the file whole.
- **(b9-92, 12-12) `devSeeds.test.ts` beside other test files times out one of its own final-tier tests.** Run with five other files, `'datesplit' at the FINAL tier` took 371 s against its 300 s limit, twice (the builder's run and the pilot's); alone it passes in 119.7 s. Run that file alone (about 20 minutes whole, so never run `vitest` over all of `src/ui`: name the files the change reaches, use `-t` here, and leave the file to CI), and re-run a lone final-tier timeout by its title (`-t`) before reading it as a fault.

## The fit gate and e2e

- **(b9-sitdown-32, 12-24) A priced change turns browser tests red that no unit test warns of.** The arms type live figures by hand: dates, "N of 100", Stress Test's counts, most of them in `e2e/rc-screens.spec.ts`. The 2027 figures landed with the whole unit suite green and left all three fit jobs red, six arms, on seeds the identity run had already named (`a9eeee697` is the cure). When a change moves a household's date, count or state, grep that seed's key across `e2e` and fix the typed readings in the same push.
- **(b9-sitdown-32, 12-24) A fit run in a copy with a linked `node_modules` is falsely red on text widths.** Vite serves only files under its own root, so it refuses the Figtree files behind the link, the page falls back to another font, and arms fail on widths (four cloud lanes met it; Vite's rule is the same for a junction here). Run `pnpm install --offline --frozen-lockfile` in the copy first. A link is fine for a probe or a solve, where no font is measured.
- **(b9-sitdown-32, 12-24) Joining a page's notes into one paragraph reds the arms that want one sentence alone.** An arm that finds the sentence with `exact: true` goes red while the app is right (birth months did it on Social Security). Before such a change lands, grep `e2e` for `exact: true` on that page's sentences.
- **(b9-sitdown-32, 12-24) `page.screenshot({ fullPage: true })` can change the page it pictures.** It can shrink the page to 1×1 for a moment, so the page flips to its phone layout and back and an open closed-row shuts (Social Security, Every age). Picture an open row in a taller window (1440×1000) without `fullPage`.
- **(from TODO, 12-24) A filled budget line is one closed row, and a line at its defaults folds four boxes behind "More options".** A test opens it with `unfoldLine` (`e2e/reviewSurface.ts`). Both expense cards share the row and the list (`BudgetLines.tsx`; no `years` is the working card's plain list), so a change there moves both.
- **Never edit the project while a browser check runs.** The dev server reloads the page it is measuring. Write the fix as a script,
  try it on a copy of the file, and apply it when the run ends.
- **The two browser harnesses share `test-results/`.** Starting one clears the other's saved pages. Copy a failure's page out first.
- (b9-139, 12-19; step 7) **A page shows its notices above the title:** on `datesavedfourbuckets` the out-of-date notice pushes everything 780 px down, so a fit reading there measures the notice.
- **(b9-128, 12-18; U11's parts F1 and F1b) Two arms read forms no seed draws, and each leans on a plant.** "Council N's Q2 · the ceiling crown without the style" (`e2e/rc-screens.spec.ts`, REAL and PHONE) plants Guardrails and then Floor and Ceiling on `atceiling` by a `page.route` over `/src/ui/devSeeds.ts`, so a rename of `DEV_SEEDS` or a change to its export's shape breaks them loudly, not silently. "Council E2 · the essentials-alone line’s widest forms at his window" renders the three widest forms from the real slots on `datemixed` Probability and logs `[u11-essentials]` right edges: read ubuntu's in the CI log before trusting a Windows margin. And a watched move: council E's own ahead arm takes `datemixed`'s Snapshot from one line to two (caveat 653.4 → 673.7 on Windows, ending 1.3 px short of its column's edge), so ubuntu's wider text can make it three (about 694, still inside 731); a copy change to that slot re-reads Snapshot on `datemixed`.
- (b9-110, 12-15; from U5's, U6's and U7's reports) **Some of the after-run-out words are drawn on no shipped seed, so a green fit run says nothing of them.** (Since `862cba6e8` one fit arm draws a rule's run-out on both rule charts: `mortgage`, Guardrails at a typed 20% start, the rough market. It reads the drawing and the run-out sentence, not the paragraph.) (1) Retirement Details' key figure where the rule's own run runs out in the drawn future: the later years and the last year's figure (`slots.rdRuleTotal`), the line after them (`slots.rdRuleInAll`, "In all, from …"), and the one line where the plan as entered runs out too (`slots.rdRuleTotalBothOut`). After a change to any of them, run the held look, `RC_UNIT=after-run-out/U7 pnpm exec playwright test --config e2e/held/shots.config.ts rc-look -g "the lost future's key figure"`, which plants `budgetguardrails` with a typed 8% start (two key-figure lines in the steady market, one in the rough). Three more there are on no seed and no walk, so `ruleChartView.test.ts` is their only check: the one-time money line (`slots.rdRuleOneTimeApart`), a cut or a raise whose next year is the year the money runs out, and the lowest figure before the plan's last year with why a year leaves nothing (`ruleLowClause`, `ruleNothingWhy`: they need an income still ahead at the run-out, such as both claims at 70, or bills above the survivor's income; `b9-115-u13\look.mjs` plants three such households in a browser). (2) Probability's fact 1 where half or more of its futures had run out (it gives the count and no share): the same typed 8% start draws it, and the Caddie walker captures it as state 86 (`walkLostFuture`, `e2e/caddie-walk.spec.ts`; 87 and 88 are the rule charts of (1) in both markets). (3) Fact 4's half-or-more form, the two sides' typical spending where that sentence is dropped, and fact 3's sentence for years that leave nothing: no walk reaches them, so hand-built facts in `probabilityView.test.ts` are the only check on when each prints.
- **(b9-122, 12-17) A green fit arm says nothing of types: the dev server strips them.** A chart height changed to 244 px measured right and turned its arm green, while `SeatHeight` (`Comparisons.tsx`) had no 244: typecheck was red, and the table behind that type also holds the room kept while a chart loads, so the page would have jumped. After any edit made to turn an arm green, run `pnpm typecheck` before believing it.
- **(b9-101, 12-14) `e2e/` is outside typecheck and outside the unit suite.** A builder who changes what a file, a strip or a slot holds runs the `e2e/` arm that reads it before reporting (the Cash Flows download arm compares the file’s closing lines with the page): CI reds a push later.
- **(b9-97, 12-13) `pnpm verify:csp` does not build: `playwright.config.ts` serves whatever `dist/` is already on disk.** A builder's first two runs passed against a `dist/` from the day before, with none of its change in it. Run `pnpm build` first, every time, and check the build's exit code on its own (CI builds in the same job, so only a local run can read a stale one).
- **(b9-95, 12-12) A styled date seed's final answer runs past `FINAL_TIER_MS` on CI's slower runners** (119 s for `dateguardrails` on a fast runner, about 167 s on one 1.4 times slower; 122 s on this laptop, alone). `enterStyledDateProbability` (`e2e/rc-screens.spec.ts`) waits `STYLED_DATE_FINAL_MS` (300 s) and logs `[u7-date-final] <seed>: … N s` on every run. A new arm that opens `dateguardrails` or `datencguardrails` goes through that helper, never `gotoSeedFinal`, and sets its own timeout above the wait; a red there is read from the logged seconds and the report artifact's trace before any budget moves.

- **(b9-91, 12-12; rewritten 12-24) A slow date seed's final answer gets 300 s.** `gotoSeedFinal` gives `COLD_DATE_FINAL_MS` to the seeds in `SLOW_DATE_SEEDS` (`e2e/reviewSurface.ts`: `dip`, `dipkept`, `dateinherit`, `dateloan`, `datefixed`, `datesplit`, `datetwostops`) by itself, and logs `[date-final] <seed>: … s`. A new slow date seed joins that list; an aged date plant asks `gotoVaultFinal` for the wait. To tell the laptop from a change, freeze the last commit outside the repo (`git archive HEAD projects/the-back-nine | tar -x -C <folder>`), install its packages there (never a linked `node_modules`, the entry above), and run the one arm with `pnpm verify:fit -g "<its title>"`. **(b9-92, 12-12) A styled date seed's arms pass here on a warm answer cache:** cold in the browser `datencguardrails`' final answer took 175.5 s and `dateguardrails`' 247.7 s on the Dell, close to the 300 s wait. Start the fit server yourself (`VITE_FIT_ENGINE_CACHE=1 pnpm dev --port 4190 --strictPort --bypass-lock`) and visit each seed to its final answer once. The fit config refuses a server already on its port (since 2026-12-24), so run the arms through a config of your own outside the repo that spreads it with no server: `import fit from '<project>/playwright.fit.config.ts'; export default { ...fit, testDir: '<project>/e2e', webServer: undefined }`, then `pnpm exec playwright test --config <it> -g "<title>"`. Stop the server by its own process id. Say in the commit that the pass was on a warm cache; CI read both seeds cold and green (suite run 49004558148).
- **(b9-93, 12-12) A click on an option the page never offers waits for the test's WHOLE timeout, with no output.** A measuring test picked a spending rule in the tray on `healthnc`, `healthgap` and `paofftrackone`. The tray offers no rule on a plan with no budget and no hold figure (`trayStyleNeedsHold`), Playwright's actions have no timeout of their own here, and the test's was 17 minutes, so two workers sat silent for over ten minutes and nothing reached the output (a `grep` pipe holds it until the end). In a throwaway measuring test set `page.setDefaultTimeout(60_000)` first, run one seed alone before a batch, and pick seeds the state can exist on: a style-only what-if needs `budget`, a budget rule seed or a styled seed. A `pnpm dev` stopped by its task can leave vite holding the port on Windows (4190 here): end the listening pid.
- **(b9-91, 12-12) On a styled plan, Probability's rule caption holds every form it can show at half a column's width, so one more wrapped line in ANY caption form moves every row under it.** With a non-style what-if landed on `budgetguardrails` the essentials rows end at 723.4 px of 731 (Windows); a seventh line in the widest form put them at 743.1. A change to any `probabilityRule*` caption string runs the arm "Gap 9's U7 · the spending rule on Probability" (`-g "spending rule on Probability"`), which asserts every row and caption after a landing.
- **(b9-62, 12-10) The whole fit harness on this laptop: 276 tests in 13.1 minutes at the config's 30% workers, and under
  that load two `dip` computing-window arms (`RC4 ported · the computing window`, both sizes) timed out on "the seed never
  settled"**; alone they pass. Read a red there as load first. A run with `-g` for one family is 2 to 3 minutes (the fan
  and chart-text arms 21 tests in 2.4, RC11's eleven in 2.3). Never edit `src/` while a run is going: the harness reads
  the working tree through its own dev server, and an edit reloads the page under a test.
- **(b9-62, 12-10) Playwright will not click an `aria-disabled` button**: `locator.click()` waits out its 30 s for
  "enabled" (Tax Strategies' held Find, which is pressable on purpose and speaks its reason). Pass `{ force: true }`, or
  hold the press in a unit test (`Strategies.test.tsx` does).
- **(b9-51, 12-09) Under four fit workers with two probing agents beside them, RC11's working-seed arms once fell back
  to Snapshot mid-wait**; alone and at two workers all eleven passed. If CI reds there, read the run before suspecting
  the page.
- (b9-48 and b9-49, 12-09) **e2e is outside `pnpm typecheck`, so a field or copy key a unit adds or deletes fails there only at run time.** `stressFactsOnPage` (`e2e/rc-screens.spec.ts`) fills `StressPlanFacts` by hand (U5's `pricedState` compiles silently missing if left out), and an arm reading a deleted copy key (`copy.stressStopgap`, U6) reads `undefined`. Grep `e2e/` for every field and key the unit touches before its fit run.
- **(b9-62, 12-10) The chart-text audit reds any chart word over the "Highcharts.com" credit, and a data label over a marker label** (`assertChartTextApart`, a 2 px allowance for a text box's leading, never widened). A chart whose plot shrinks, or whose end label moves, can red there with no word changed: read the arm's "overlap: …" line and move the chart, measured first.
- **(b9-63, 12-10) On the phone Stress Test's count lines sit above the chart** (`[data-stress-lead]`, `StressTest.tsx`; `StressPageView.lead`), and `[data-stress-notes]` holds only the rest; `[data-stress-note]` matches both. They leave the page while a run is in flight, so the chart moves up by their height and back when the run lands. A phone arm or a walk that looks for the count line under the chart finds none.
- **(b9-37, 12-08; b9-42; b9-63, 12-10) `healthnc`'s Comparisons sits 4.1 px inside his window (726.9 of 731), with `homesale`, `surpluswidest` and `surpluswidestrelief`. Since b9-63 the bold metric is four lines there (the whole plan's run-out share after the tenth), paid for by the key-metric column's gaps going 8 px to 6 px at his window (`AnalysisRunsFrame`): that rung is spent, so the next line needs room of its own. What follows is the frame's history.** The assets chart's notes column
  sets the panel's height there (b9-42: the handle at 710.25 of 731 on Windows after two sibling notes were shortened and
  the bold metric gained the low-end line; the caveat under the chart is unaffected). Since b9-43 one RC17 arm reads it
  (`?seed=healthnc: the tightest spine Comparisons frame…`, handle 710.9 with "; some have run out" closing the metric),
  so a line added to that column or the metric (the rules line from an applied bigger discount, a ran-out note, a count
  for "some") reds there: one more metric line is 24 px (a counted "about 4 in 100 have run out by then" measured 734.9).
  Measure the frame before adding words, by swapping candidates into the live page (the register's *Three "middle" end
  balances…*). Since b9-63 (12-10) the seven Pennsylvania seeds, `nc` and `homesale` sit at the same 710.9, and three
  more RC17 arms read `pa`, `paofftrackone` and `healthgap` (the register's CLOSED *Comparisons' ACTION ITEMS handle
  sits below his 1440×731 window on nine spine seeds…*). Pennsylvania's state clause is three lines there with 73 px
  left on its last, and that entry lists the wordings that leave only 9 px: a word added to the clause, or to the
  ran-out metric, is measured on `pa` and `paofftrackone` first.
- **(b9-42, 12-08) A "nothing busy" wait on Probability now waits for the spend figure.** The spend clause carries
  `aria-busy="true"` while its figure is pending (`368e320`), so `main.result [aria-busy="true"]` toHaveCount(0)
  (`visitSettled` in `e2e/rc-screens.spec.ts`, the caddie walk's settle) holds until the spend solve lands, 4.7–23 s
  after the page draws. Pending always ends (a resolve, a commit's reset, a cancel), so it cannot hang; but an arm that
  must read the pending clause (the spend lane's `spendLanding`) reads it before any such wait.

- **(b9-32, 12-08) The fit gate's door bullet: the rules line's door lands before the plan's own room figure does.** On
  `healthnc` with the bigger discount applied, the door's first frame on Probability caught the plan's spend solve still
  running (`data-spend="pending"`: the room sentence is its lead alone) as well as current law's run. An arm that reads
  the room sentence at the door waits for `[data-metrics] [data-spend]` to read `sized` first; an arm that proves nothing
  moved reads both frames across that landing (the door arm in `e2e/rc-screens.spec.ts`, which logs the state it caught).
  Read the room sentence from `[data-spend] > span:not([aria-hidden="true"])`: its reserve span doubles the text.
- **(b9-cloud-30, 12-08) A Probability line with a reserved cell prints its words twice**: the hidden reserve holds the same
  sentence around `9,999,000` (`HEALTH_RESERVE_FIGURE`), so `getByText` on the line's words is a strict-mode violation.
  Locate the line with `.filter({ hasNotText: '9,999,000' })`. The fit harness's engine cache lands a what-if's run at once,
  so an arm that watches it in flight calls `liveEngine(page)` first.
- **(b9-5, 12-03) A new `verify:fit:rv` arm needs its own solve budget, set from a CI `[rv-lockup]` reading.**
  `COMMITTED_LOCKUP_MS` in `e2e/chart-text-rv.spec.ts` is per seed, and `lockupMs` throws for a seed with none. CI's
  4-vCPU runner solves several times slower than the laptop, and the ratio between seeds holds (`health` 2.9 to 3.2×
  `surplus` on both), but the runner's own speed swings about 2× (`surplus` 115 s to 218.7 s). `a5f15bac`'s `health`
  arm read 89 s on the laptop and timed out at the shared 360 s on CI. Scale a new seed's laptop lockup by the
  slowest `surplus` CI reading, budget about 2× that, raise the test's own timeout above it (the config's 900 s is per
  test), then replace the estimate with the first CI reading.

- **(b9-6, 11-28) Insight 186's held group name works only where the group is wider than its name.** `GROUP_NAME_HELD`
  (`src/ui/kit/DataTable.tsx`) keeps a name sticky inside its own header cell, so a one-column group (Cash Flows' Other
  inflows) has no room to move: scrolled half under Year and Age, the name slides under them as far as its column does.
  That is no defect (the name moves with its figures), but U13's half-under check (`left ≥ leadsRight`) reds on it.
  For a one-column group check the name never starts left of its own cell (`groupLeft`, `groupNamesHalfUnder` in
  `e2e/rc-screens.spec.ts`) and that the group spans exactly its column.
- **(b9-6, 11-28) A Playwright click on a header past the phone's first screen scrolls the table frame first**, so
  whatever the click opens inherits that scroll unless it is a new frame (a Cash Flows drill did, until the table was
  keyed by where the reader is, `CashFlows.tsx`). A capture that clicks into a drill and shoots shows that scroll: read
  the frame's `scrollLeft` before blaming the layout.
- **(b9-16, 11-27) An audit of "every box inside the row" catches the kit's hidden inputs first.** The ChoiceGroup's radios
  are screen-reader-only (`sr-only`) and a Base UI Select carries a hidden form input; each is a 1 px box off the flow,
  measured at x 0–1 outside the row. Measure what a person sees: `[data-choice]` labels and `input[type="text"]` (the U8
  arm in `e2e/rc-screens.spec.ts`). And a Range word-split check over prose reads `/[^\s-]+/` parts, not `/\S+/`: a
  hyphenated compound may break after its hyphen ("extra-coverage" in Probability's Medicare note).
- **(b9-4, 11-26; moved from TODO by b9-5) The look instrument's Settings block fails on a seed with no date** (its locator
  waits for the fan chart; the page itself is right). Look at Settings on `retired` or `datecoststale`.

- **(b9-2, 11-25) A second Vite server on this project breaks the fit harness's:** a `pnpm dev --port 5199` left from
  a real-app check shared `node_modules/.vite/deps` with the harness's server on 4190, and a 30-arm run failed 27 with
  `ERR_CONNECTION_REFUSED` at 4190 and "Execution context was destroyed" (the two optimizing deps over each other);
  with it killed the same 30 passed. TaskStop on the background `pnpm dev` does NOT end its child `node … vite.js` on
  Windows: `netstat -ano | grep :<port>`, check the PID's command line, `Stop-Process -Id <pid>`, before any fit run.
  **Seen again (b9-5, 11-26):** TaskStop on a look's `pnpm dev --port 5181` left `vite.js` answering 200 under its
  `cmd.exe`; `Get-NetTCPConnection -LocalPort 5181 -State Listen` named the PID and `taskkill /PID <it> /T /F` closed it.
- **(b9-2, 11-25) `rc-look.spec.ts` stamps `${UNIT}` into every describe title,** so `-g "RC18"` with `RC_UNIT=RC18`
  matches all 52 look tests, not the unit's block: filter by the block's own words (`-g "Settings and the Display"`).
  And a capture that toggles shell-level state (the tray handle; its open state lives on the shell, so it survives a
  page change) must act only from a known state: RC12's Investment capture clicked an already-open tray shut and
  waited 270 s for a row (fixed in `6fef3010`, it now opens only when shut).
- **(b9-5, 11-24) When a surface moves, specs you did not open still drive it:** RC4a deleted the answer page and ran the
  arms it knew; CI then redded `e2e/intake-fold.spec.ts` (its re-walk pressed the old page's `copy.assumptionDoorCta`)
  and `e2e/chart-text-rv.spec.ts` (it waited for the recommend invite there). `pnpm typecheck` never sees `e2e/`, and a
  spec naming a copy key that still exists compiles anyway. Grep `e2e/` (held instruments too) for every copy key and
  selector of each moved or deleted surface, and run every spec that matches.
- **(b9-5, 11-24) A builder trimming a big spec retires honesty arms it owes a port:** RC4a's first cut took
  `vertical-fit.spec.ts` from 7,000 lines to 1,150 and dropped the vault-return gates, the date order contract, the
  spend lane and more, all on plan 5.2's port list, and the ports then caught four real defects. Diff HEAD's
  `test.describe` titles against the new arms and the plan's list before accepting any retirement.
- **(b9-5, 11-24) Playwright's `click()` waits for "enabled", and `aria-disabled="true"` reads as disabled**: a withheld
  Apply (`aria-disabled`, kept pressable so a blur-then-press never loses the figure, insight 149) times the click out.
  Press it with `{ force: true }` when the arm means to prove a withheld press writes nothing. And Probability's tray,
  left open on a wide window, becomes the phone's full-height modal sheet when the viewport narrows (`useWide`): an arm
  that shrinks the window shuts the tray first, or every control behind the sheet is unreachable.
- **(b9-4, 11-24) The first fit run after the shell's new imports redded every arm the same way:** after the door press
  the address carried the shell's hash but the answer page was back on screen. A rerun on the same tree passed, and so
  did a run on a dev server with an empty dependency cache; the likely cause is Vite discovering a dependency the main
  graph had never reached (Base UI's dialog and menu, first reached through the shell) and reloading the page. CI starts
  cold and scans first. Read a same-shaped red locally as that before hunting a bug: rerun once on the now-warm server.
  CI's first fit run on the shell (`65021841`, run 45378402113) passed cold, so it has not reproduced there.
- **(b9-1, 11-23) The fit harness's Chromium has no classic scrollbar** (`clientWidth` reads the whole 1280), while a
  headed Chrome here shows a 15 px one, so a sideways margin read under the harness overstates a real window's by 15 px.
  Read a table's real margin as its narrowest width (the phone arm's `tableWidth`, or the frame squeezed in-page) against
  the frame less 15. The widest household's table: 1,143 px narrowest on Windows and 1,133 on CI's ubuntu (run
  45274348572: ubuntu reads this table NARROWER), against 1,224 under the harness (1,209 headed).
- **(b9-1, 11-23) The table's arms (`?seed=tablewidest`) assert its columns first** (since RC6, `TABLE_WIDEST_COLUMNS`
  in `e2e/rc-screens.spec.ts`): a seed whose crown drifts to today, or loses an account, would drop columns and make
  every width law vacuous. The seed was planted for the old table's boxes, so five Summary columns it never fills are
  read by `cashFlowsView.test.ts` alone; a width question about those five needs a wider plant first.
- **(moved from TODO's distill list, b9-3, 11-23) Measure a non-vacuity control in the app's own stylesheet, never
  assume the browser default**: the fit gate's "a bare `ol` has a margin" control (the re-point's U2) redded on all
  four arms because the old `src/ui/styles/base.css`'s `* { margin: 0 }` zeroed every element's margin (Tailwind's preflight, global since RC21, does the same); the marker and indent
  controls held. Read the control once in place before pinning its premise.
- **The re-entry gate is two columns at his 1440×731 window too** (68rem), and nothing pins its story column's fold, so its
  coda below the fold is a walk read, never a gate red; any fix is static (KD2's Fit). U2 pinned the story column's 20 px
  gap, not its bottom. (Moved from TODO.md's landmines block, b9-5.)
- **(b9-3, 11-21) A second tab opened read-only** (another tab holds the writer) shows the re-entry gate's "Continue to your
  answer", never "still about right", so `gotoVaultFinal` cannot drive the read-only member; nor can two pages of one
  browser context measure a writer frame each (the second is read-only): give each load its own context, as U6's
  injected arms do.
- **(b9-3, 11-21) A scratch vitest probe's `console.log` printed nothing** in `pnpm vitest run <file>`'s output here; write a
  probe's readings to a file in the scratchpad (`appendFileSync`).

- **(b9-9, 11-21) A re-sized paragraph's number is Windows-only until a CI run that carries the change reads it:** the
  plants read Windows = ubuntu to 0.1 px at body size, yet rung 3's borrowed size put `?vault=yearpafailing` at 722.5 on
  Windows and 743 on ubuntu (run 44872977380, red): Linux's slightly wider glyph advances pushed the step-down's last two
  words onto a third line. A frame inside by less than one wrap line (20.8 px at `--text-sm`) can flip. Read the fit log of
  the run that carries a size, leading or wrap change before restoring an assertion or writing "Linux" in a doc (the
  register said "Linux: rung 3's CI logs" before that run finished). The ubuntu wraps are readable without Linux: `gh run
  download <id> -n playwright-report-fit` (`playwright-report` before the 2026-11-22 split), unzip `data/*.zip` (the retry's trace), and read `screencast/`'s last frame.
- **(b9-6, 11-20) A yearly return rides `doctorYearlyReturn` (or `doctorYearlyReturnRecord`), never `doctorStaleVault`**
  (`src/ui/devSeeds.ts`): the stale doctor throws on a priced base and strips the extras answer and its vintage (a
  pre-extras save, which adds a re-confirm line); the yearly one keeps the start year and every answer and floors the save
  at `FIRST_UNAMBIGUOUS_SAVE_DAY`, and a plant using it declares `viewDay: RETURN_DAY`. Only `retired` enters extras
  (`pa`, `nc`, `fl`, `elsewhere`, `rec`, `recold` and `failingentered` spread it; `patypical`, `failingtypical`,
  `surplustypical`, `offtracktypical` and `pafailingtypical` answer "not sure"; `failing` answers nothing, which funds and
  shows the typical residual too): a new plant names its extras form in its key or docblock.
- **(b9-5, 11-20) The gate has a calendar: every spec the fit, fit-rv or Caddie harness collects takes `test` from
  `e2e/reviewSurface.ts`, never from `@playwright/test`** (the partition test's guard reds otherwise). That `test` pins each
  page's clock to `GATE_DAY` at UTC noon and reads the page's own day back when the arm ends; a date a spec computes in Node
  reads `pinnedDay(page)` or `pinnedYear(page)`, never `new Date()`. A plant viewed later (a yearly return) declares
  `viewDay` on its `AGED_PLANTS` entry and must be driven through `gotoVaultFinal`, or after `pinPlantDay(page, key)`: an
  arm's own `page.goto('/?vault=<key>')` without it views that plant on `GATE_DAY`. A yearly return is a plant viewed at
  its declared `RETURN_DAY`, never a doctor that moves the start year (a priced base refuses one). Only `Date` is fixed:
  `performance.now`, timers and animation frames run, so every settle wait still works.
- **(2026-12-29) The seeds have two build years.** `?seed=`, `?vault=` and every fit, fit-rv and Caddie spec use `GATE_YEAR`, which moves by itself
  with the first pricing row of a new year; the unit tests, `engine:identity`, `e2e/vaultHarness.ts` and the held pool, phase and what-if
  harnesses stay on 2026 (`DEV_SEEDS`), so their timings and `solve-timing`'s (which plants a vault) are then of two households. So a browser spec takes `DEV_SEEDS`
  and `GATE_YEAR` from `e2e/reviewSurface.ts` (the partition test reds the other import), writes a calendar year as `GATE_YEAR + n`, and never
  types a figure that a new year's tax table moves without saying whose year it is. A new seed writes its years from `buildYear`. A row that
  moves `GATE_YEAR` also needs `node scripts/record-dev-solve.mjs`: its test says so.

- **(b9-5, 11-20) A window one run long can't be screenshotted reliably** (the spine's re-figuring window is ~3 s; 1440's hero shot missed it while 1536's and 1280's caught it). Read live geometry with an in-page `requestAnimationFrame` recorder armed BEFORE the edit that records the rects on the first frame the element exists; a dev preview with the state forced on is the measurement of record. For the re-figuring window that preview is `?preview=refiguring&seed=<key>` (`src/ui/preview/RefiguringPreview.tsx`, U5): the real app with every run after the seed's first final held, so one edit holds the window open. Its one blind spot: two notifies in one task paint as one frame, so a store-order fault that never crosses a task is the store suite's to catch, never the page's (`e95c17db`).
- **(b9-7, 11-26, RC21) The short laptop tier has ONE home: `--bp-laptop-short` (840px) in `src/ui/styles/theme.css`'s
  `@theme` block and its `compact:` variant** (`tokens.css` held it until RC21). Every short-tier rule is written as
  `compact:`; `scripts/__tests__/breakpoint-mirrors.test.ts` refuses a second height and binds every rem width in the tree
  to a declared tier, and `--laptop-fit-height` to `REAL.height`. A new tier is a product decision, never a literal.
- **(b9-4, 11-13) A new cause that takes another cause's slot reds THAT cause's arms, which a run of the new arm alone never
  reaches.** R1 (`3000a04c`) let the typed-below line take the Result's standing slot wherever a fresh typed W sits below the
  quote; the coordinate-tap arm (`?seed=date`, $72,000 typed under $84,000 of spending) still expected the moved line, and CI's
  whole `verify:fit` redded it at both sizes (run 43375528470) while the eight unlock arms had run green locally. Before
  committing a change to what a slot shows, grep `e2e/` for every arm that reads that slot (`.cs-paycheck-note`,
  `.reentry-notes`), and run each one whose draft reaches the new predicate, or the whole `verify:fit`.
- **(b9-3, 11-09) To typecheck `e2e/` (Playwright compiles with esbuild and never typechecks), use a scratch tsconfig that adds
  it**, and when it lives in the scratchpad it must name its `types` by absolute path (`<project>/node_modules/@types/node`,
  `<project>/node_modules/vite/client`) (b9-4). The one error such a config then reports, `src/ui/UpdateToast.tsx`'s `virtual:pwa-register/react`, is the
  config's (it maps no PWA types), never the spec's (b9-54).
- **(b9-5, 11-05) Never run an e2e harness while anyone edits `src`.** An HMR reload mid-wait reds arms falsely (the fit and caddie
  lanes saw final-tier timeouts and a vanished `[data-caddie-scroller]`); run the whole gates on a quiet tree, or a no-HMR server
  (the fit verifier wrapped `vite.config.ts` with its own `cacheDir` in the scratchpad, so the shared `node_modules/.vite` was never
  rewritten). Every Playwright run under a config cleans the shared `test-results/`.

- **From the b9-7 close (2026-10-30), migrated by b9-8:** `e2e/` is outside `tsconfig.json`'s `include`, so `pnpm typecheck` never reads a spec — check
  one with a scratch config that extends the project's, sets `typeRoots` to the project's `node_modules/@types` and
  `node_modules`, and includes the spec by absolute path. `verify:doc-stats`'s citation arm freezes only "not `" and
  "-at-filing`" tokens, while `doc:reanchor` also freezes "(then" — so a historical "`x.ts:N` (then)" is frozen by the tool and
  still CHECKED by the gate, and reds the day an edit lands a blank line under N; write a historical number as prose ("line N
  of `x.ts`"). A sentence that says "can look worse/better" reads as "is": say a direction only where it is measured, or only
  on the side whose over-read errs safe (the card's withdrawn mirror). (b9-6's, kept:) `git status --porcelain` prints REPO-ROOT paths, so a `git commit -- <paths>` built from it
  must run from the repo root — from the project dir every pathspec misses and NOTHING commits (no harm, but read the sha before
  believing a commit happened). A fixture that used a date seed as "the W-free draft" carries W since U10: strip
  `workingYearCost` where an arm measures the W-free case (seven arms needed it — the floor-reach pairs in
  `stalenessExposure.test.ts` and `reentry.test.tsx`, the methodology pair in the old `assumptionPanel.test.tsx`, `datemixed`'s W-absent
  twin, `dip`'s floor premise — W brings `employerHsaByPerson` with it — and the stale-W witness).
- **From the b9-5 close (2026-10-30, migrated at b9-6's):** `verify:fit`'s four-worker run can time out final-tier waits on
  this laptop under load (the `?vault=datestale` / `?vault=datearrived` returns at 90 s, reduced-motion chart text at 180 s;
  60–90 s alone) — re-run them with `--workers=1 -g` before calling one a regression (b9-6's run, alone on the CPU, went 152/152
  in 6.4 min). The full suite's parallel run can time out heavy tests the same way (`budgetTwoTrack`'s compute profile,
  `solvePayloadIdentity` F1 / F4, `.health` F2 — 126–325 s against 120 s limits; pass alone). A background Bash command ending
  `; echo "EXIT $?" >> log` reports exit 0 in its task notification whatever the gate returned: read the log's own EXIT line
  (bit b9-6 too). After a fix pass that touches a gated surface, run that surface's gate, not only the unit tests.
  `pnpm doc:reanchor <BASE>` moves a citation written FRESH in the tree a second time: classify every proposed edit first
  (`b9-phaseb-review\b9-5-mutants\classify-reanchor.mjs <dry-run output>` — SAFE / CARRIED / FRESH; that folder died with
  the Dell, so on the Lenovo revert any citation you fixed by hand before `--apply`, as b9-3 did 2026-11-28), hand-check each FRESH one
  and each REVIEW line (a citation inside a modified hunk is never moved), and move the second number of a comma pair by hand
  (the tool moves only the first).
- **(2026-09-27, b9-11)** the ONE width seam: a new `@media (min-width: …rem)` fails `breakpoint-mirrors.test.ts` unless it mirrors `--bp-laptop` (68rem) — a new tier is a product decision
- **(2026-09-26)** the spend lane lands a beat AFTER `data-answer-tier="final"`: a capture must wait out Probability's `[data-metrics] [data-spend="pending"]` (`spendRead` in `e2e/rc-screens.spec.ts`; the old page's `.cs-magnitude` is gone), while an arm measuring right after `final` is measuring the RESERVED pending box — both states are laws
- **(2026-09-23 evening)** a held look spec's style-tag lift must be REMOVED before the next dialog opens (a leaked `max-height:none` made the Roth frame an uncapped sheet no reader sees)
- **(2026-09-14)** a SECOND config under `e2e/held/` is a second OWNER of every held spec (the shots config collects `**/*.spec.ts` there by design — it is THE held harness); a new instrument is a `.spec.ts` under it, run filtered by file name, never its own config, and never a `.look.ts` (the partition walk only sees `*.spec.ts`).
- **(2026-09-11, evening)** `verify:fit` under self-inflicted LOAD reds arms that are green — running `verify:doc-stats` (its
`vitest list` collects the whole suite) twice DURING the fit run redded the two raised-root chart-text arms ("no figure matches
figure.band-figure": the band had not mounted when the audit ran); both pass in isolation and the full 139 passed on an idle rerun
(4.9 m locally). Never run vitest / doc-stats / a build beside a browser gate; a red under your own load is not a finding, and the
idle rerun is the proof
- **(2026-09-08)** `settleLayout` ENDS in `scrollTo(0,0)` — a gate whose subject is the scroll position must not call it before
measuring (the first mutant went green for exactly that). A planning probe whose settle ends there measures a page position,
not what an arm sees after a gesture (b9-1, the re-point: the steer note read 755.25 px in the probe and 593.25 in the arm's
viewport, which the goal pick had scrolled 162 px): replicate the arm's own measurement point, and check a "new red" against a
real gate run before planning a fix for it
- **(2026-09-08)** a Playwright `.click()` scrolls its target into view — use an
in-page `button.click()` when the offset is the subject
- **(2026-09-08)** Playwright's 390×844 mobile emulation
reports `innerHeight` 862 (870 on the first step) against a 844 `visualViewport` — pick one deliberately
- **(2026-09-08)** WebKit has no
`navigator.storage.persist()` — record, never assert
- **(2026-09-08)** taps and hovers land in VIEWPORT coordinates — on a 390-tall viewport scroll the target into view first
- **(2026-12-17, b9-126)** a phone arm still has a MOUSE: the helpers' `click()`s park one where the last click landed, and
  Chromium hovers it again 10 ms after a tap's own click (measured). A chart bar under it then takes the tooltip from the
  tapped bar, whichever wins the race (U10's phone arm went red on CI and green on Windows). `hover()` the target before
  its `tap()`, as a phone's pointer sits under the finger; never a wait, and never a park in the gutter (the pointer
  leaving the bar hides its tooltip 500 ms later: Highcharts 13's `Series.onMouseOut`, the default `hideDelay`, read
  in its source, not run)
- **(2026-09-07/08)** `e2e/` is outside `tsconfig.json`'s include — nothing typechecks the specs,
so every new audit field needs a non-vacuity pin. Ink px differ
by rasterizer — 45.0 Windows / 42.0 Linux for the same glyphs (insight 118): pin structure by TEXT, floor ink
with a cross-platform margin, never a Windows number. A synthetic tap at an element's EXACT edge dispatches
nothing on 390@3 (insight 119) — inset 1 px. `test.fail` + a timeout = a real failure (insight 120) —
instrument tests measure first, assert last, and load ONCE (`setRootFont20` BEFORE `gotoSeedFinal`). Local
fit workers are capped at 30% (insight 121); `FINAL_TIER_MS` (150 s) is the anchor wait, and
`COLD_DATE_FINAL_MS` (300 s) the one for a date household worked out cold (`e2e/reviewSurface.ts`). `temp/` is
gitignored, and squeaky's step 4 deletes each closing session's own files there (and the files it only read, unless
another session is live), so nothing irreplaceable may live there: the 24 px instrument + measurements moved to `e2e/held/`
and the icon generator + sheets to `scripts/icons/` on 2026-09-08; screenshots are regenerable. *Reconciled 2026-11-09: this
said squeaky clears `temp/` UNCONDITIONALLY; its step 4 now deletes only the closing session's own files.*
- **(b9-9/b9-10, 11-13) `netstat` lists 127.0.0.1:4190 as LISTENING under PID 0 after a fit run.** Ghosts: probe with `curl --max-time 5`
  before reading a fit failure as a stale server's.
- **(b9-9/b9-10, 11-13) The e2e specs are outside `pnpm typecheck`.** Typecheck an edited spec through a scratch tsconfig in the scratchpad
  that extends the project's, names `types` by absolute path (`<project>/node_modules/@types/node`,
  `<project>/node_modules/vite/client`) and includes the spec by absolute path; confirm with `--listFilesOnly`.
- **(b9-9/b9-10, 11-13) A Playwright `-g` filter run through `cmd /c "start /affinity FFF …"` loses a quoted space**: a space-free regex,
  and read the count line, never the exit code.
- **(b9-9/b9-10, 11-13) W's block has no spaces between its parts in `textContent`**: an e2e compare reads `innerText`; a unit test
  compares `notePartsText(parts)`.
- **(b9-6, 2026-11-24, RC7) The harnesses' pinned page clock (`setFixedTime`) freezes Highcharts' redraw animation at its
  first frame.** A legend toggle then measures a stale plot edge and half-drawn ticks in e2e while it works in a live
  browser. Any arm or look capture that reads a chart after a redraw (a toggle, a resize, new data) runs under reduced
  motion (`page.emulateMedia({ reducedMotion: 'reduce' })`), which the shared chart default turns into no animation.
  The same pin holds a DEFERRED data label at opacity 0 for good (b9-10, 2026-11-25): Health Care's cliff counts (since
  2026-12-02 printed in the chart's caption instead) read missing in every motion-on capture while a real clock faded
  them in within 1.5 s. A probe that finds a chart word
  missing runs once on a plain `@playwright/test` page (no pin) before calling it a product bug; and a chart's printed
  values are never deferred (`defer: false` on the SERIES' `dataLabels`: a point-level `defer` is ignored).
  (b9-10, 11-29) The Caddie walk met it on new data: after a tray Refresh, Probability's what-if bar kept its old height
  under its new label (~$635k drawn as tall as ~$1.2mm) in every frame, and five cold readers filed it as a blocker; a live
  browser with motion on drew 57 px against 111 px. `page.emulateMedia({ reducedMotion: 'reduce' })` switched on after the
  chart was built changed nothing, so set it before the first navigation: the walk now does, for every target.
- **(b9-12, 11-25) `assertOneVisibleCaveat` in `e2e/rc-screens.spec.ts` asserts the R13 tie too** (since `a883c5e4`): at
  least one element in `main.result` must carry an `aria-describedby` naming the caveat (`IN_FRAME_DISCLAIMER_ID`). A new
  figured page whose figures lack `verdictDescribedBy()` reds; a state with no figure (Tax Strategies before a Winner card,
  Cash Flows' table until its `DataTable` takes a description prop) passes `false`, each with a comment saying why.
- **(b9-12, 11-25; widened b9-1) Stress Test, Social Security, Tax Strategies and Health Care render the StaleBanner**
  (every page printing figures run from the saved balances; `Shell.tsx`'s `figured`; the last two since round 3,
  `ff4e1c0d`). A stale or aged seed adds the banner's height above their one-frame arms; measure the frame on such a
  seed before adding one to those pages' arms. RC8's `?vault=rec` and `?vault=recold` arms passed with it on Windows.
- **(b9-cloud-29, 12-08) A StaleBanner line costs about 46 px of the one frame at his window; 74 px before the compact step.**
  The door's 32 px button set the line's height, not its words. In compact mode the banner's padding, its door
  (`compact:h-6`) and the stack's top step down (`src/ui/kit/States.tsx`, `src/ui/shell/StaleBannerStack.tsx`). The
  what-if rules line rides every figured page while the bigger discount is applied: with it, `healthnc`'s Comparisons
  caveat sits at 722.6 of 731 and Health Care's at 711.9 (the rules arm in `e2e/rc-screens.spec.ts` prints both). A
  second banner line, or one that wraps, crosses the fold on Comparisons first: measure there before adding one.
- **(b9-12, 11-25) Run heavy fit arms in small groups on Windows.** Running RC4b, RC8, RC9, RC10 and RC11 together left
  four `?seed=dip` arms on "Working out your answer…" past the final-tier wait (150 s then, 300 s for `dip` since 12-24); alone they passed in a minute. A
  red that reads as a hung answer under a big `-g` is load first: rerun the failing arms alone before tracing a bug.
- **(b9-12, 11-25) The held look instrument looks up screens by id** (`screenById` in `e2e/held/rc-look.spec.ts`). Its
  index lookups into the `RC_ONLY`-filtered list once shot Social Security under the name "health-care", with a clean
  audit; a new capture block takes its screen by id, never by position.
- **(b9-6, 2026-11-26) A collector installed by `page.addInitScript` resets on every navigation, a `page.reload()`
  included.** RC19 put a reload before the CSP shell arm's only `violations()` check, so every violation from the walk
  went unheard under a green arm (fixed `6aa20fa6`). Read the collector before each navigation that resets it.
- **(b9-8, 11-27) The RC17 spending comparison is the tightest frame:** on `dip` with its stop-year what-if its caveat
  sits at 720.9 of 731 on Windows with the notes column at 2fr_3fr (`AnalysisRunsFrame`'s `split: 'notes'`), and its
  ACTION ITEMS handle below the frame by section 4.0's landed-what-if rule (`assertRc17Frame`'s `handleMayFollow`; the
  arm proves the handle reachable). A new line in that chart's notes column breaks the caveat; its six figures print
  at two decimals because three ("~$1.184mm") met their neighbour at that width.
- **(b9-7, 11-27) Read a sticky-held table's offsets at rest.** A held (sticky) cell's `offsetLeft` includes its stuck
  offset once the frame has scrolled, so a scroll target worked out after an earlier scroll lands short: the U13
  group-name arm's first version measured the second group still wholly off the frame's right. Set `scrollLeft = 0`
  and wait two frames before reading (`groupNamesHalfUnder` in `e2e/rc-screens.spec.ts`).
- **(b9-7, 11-27) A flex item's own client rects are ONE box however many lines it wraps to.** The top bar's name spans
  sit in a `flex-col` paragraph, so `span.getClientRects().length` read 1 under the bar that broke each name into five
  lines. Count lines on a Range over the text (distinct tops), as RC2's phone names arm does.
- **(b9-7, 11-27) Cash Flows → Accounts' table switcher stands outside `[data-cash-flows-controls]`** (only the market
  and plan selects are inside): reach it by role and name, `copy.cashFlowsAccountsLabel`, on the page.
- **(b9-7, 11-27) The Highcharts text audit fails a legend item paged past the chart's edge but reads no SVG clip:** a
  paged legend ("1/2") cuts its last visible row in half and that row passes. Assert the pager hidden
  (`.highcharts-legend-navigation`; Highcharts hides it once a legend stops overflowing, never removes it).
- **(b9-7, 11-27) A source edit during a live look or fit run reloads the page under test.** A mid-edit syntax slip in
  `cashFlowsView.ts` (Vite's transform error) reloaded the page six minutes into a Tax Strategies solve. Hold edits until
  the run ends, or stop it, kill its `vite` on 4190 and run it again clean.
- **(b9-7, 11-27) `?seed=inherited` holds Tax Strategies on both goals** (a converting winner over a non-converting
  runner-up: the shape guard), so the withdrawal stacks never draw on it. A look at those stacks: `?seed=surplus`, then
  Net Worth → Add account → Inherited IRA through the drawer (b9-10: $400,000, owner born 1945, died 2024, own IRA, no
  custodian figure, December 31 balance $420,000, left to Sam), then Tax → "Leave more behind": a winner in ~30 s, the
  stacks under Comparison → Withdrawals. Click the drawer's labels, not the hidden radios, and type each money box with
  a real keystroke and blur (a script's `fill` without a blur never commits it).
- **(b9-65, 12-10) A press on a page's ACTION ITEMS handle scrolls the document, and `settleLayout` scrolls it back.** Since `f4a266db4` the kit's `bringTrayIntoView` brings an opened tray up under its handle on every page with one (Stress Test, Probability, Health Care, Social Security, Balance Sheet's details), and the handle pressed shut returns the page (`returnFromTray`). `settleLayout` (`e2e/reviewSurface.ts`) pins the page to the top, so an arm that reads WHERE the press landed must not call it between the press and the read (the first tray-landing arm was red for that alone: the handle read 669 where it had landed at 8), and an arm that reads a first-frame bound with a tray open should call it first, as every arm did before. In the Playwright browser a click on a handle below the fold scrolls to it before the press, so on the phone `scrollY` is not 0 at the press.
- **(b9-67, 12-10) On battery the laptop's date seeds miss `FINAL_TIER_MS`, and the red looks like a product fault.** With the XPS unplugged (Balanced plan, 87% and falling) `?seed=dip`'s final answer took 368 s in a plain browser against about 60 s on wall power, so all three date-seed arms of the RC11 run (`dip` at both sizes, `datesplit`) timed out in `gotoSeedFinal` (150 s then; 300 s for both since 12-24, which 368 s still misses), before Stress Test was opened, side by side and again one at a time; the eight arms that need no date answer passed. Before reading a local `SETTLED_RESULT` timeout as a fault, check the power source (`Get-CimInstance Win32_Battery`: `BatteryStatus` 1 is discharging, 2 is on wall power). On battery, measure a date seed's frame once by hand and leave its arms to CI; never raise the timeout for it. **On wall power too (b9-121, 12-17, the replacement Lenovo):** seven date-seed arms timed out around noon (`dip` alone 170 s, the same at the last commit), and two hours later on a quiet laptop `dip` took 55 s and three of those arms' neighbours passed in a minute each. The cause was not traced. Time the seed alone first (`b9-121-u6\load.mjs dip`, outside the repo): far past a minute means the laptop, not the tree.
- **(b9-69, 12-10) A tray's Refresh moves the page, and on the phone it shuts the sheet.** Since the kit's `TrayRefresh` (`src/ui/kit/Tray.tsx`) a Refresh that ran scrolls the document to its top and puts focus on the page's `h1`; below the `wide` tier it shuts the sheet first. So a phone arm or walker that reads the tray after a Refresh opens it again by the handle (`e2e/caddie-walk.spec.ts`' `refresh`, the held look spec), and never presses Escape to shut it (the sheet is already gone). A wide arm that reads where Refresh or Apply stand in the WINDOW after the press scrolls back to the tray first (the RC4b three-cues arm keeps the handle press's `scrollY` and returns to it): at the page's top the open tray starts under the fold, and a reading that lands and grows the panel above it (21 px on `retired`) moves everything in it. A press stopped at a refused box (`onRefresh` returning `false`) moves nothing. The tray's footer is `sticky` on a wide window, so its buttons sit at the window's bottom edge whenever the tray runs past it, and the document carries a `scroll-padding-bottom` of the footer's height while a tray with a footer is open: a `scrollIntoView` or a focus move lands that much higher than it did.
- **(b9-65, 12-10) Stress Test's page stands 41 px taller than his 1440×731 window** (its scroll height is 772 on `health`): the first frame holds down to the handle, and the panel's foot runs past it. Anything that grows the page and shrinks it again leaves the window up to 41 px down unless it puts it back.
- **(stress-style, 12-28) With a spending style read, Stress Test's table stands between the chart and the notes, so the notes and the ACTION ITEMS handle leave the first frame** (`[data-stress-table]`; the plan's 4.0 says why). `STRESS_SEEDS` in `e2e/rc-screens.spec.ts` is for plans with no style; `budgetguardrails` has its own two arms. A bar's `reading` (`StressBarRun`) is always the count WITHOUT the style; the one a styled bar stands on is `styled.pair.ruled`. A style change moves every bar's key (`styleToken`, a what-if's by its own copy), or old counts would show under the new style's name. Social Security's choices and the Winner card's table have no such key: they show no count from an older answer at all (`claimReading`, `styledCounts`). Health Care's two care bars share `barRun` and `barOf` and stay as entered. `RuledPair`'s `HeadlineReading` has a `kind` of its own, so never tell a half from a pair by `'kind' in x`.
- **(b9-89, 12-12) Probability's first frame at 1440×731 has less than one line of ACTION ITEMS handle room on many seeds, so one new line breaks them.** A line under the Analysis lead costs 24.3 px on every state, and 8 of 21 retired seeds and 2 of 9 date seeds have less (the budget family 13.6 px, `patypical` and `homesale` 15.3, `datemixed` 4.7, `datenc` 6.9; `surpluswidest` and `surpluswidestrelief` are already past it). Before adding any line, row or note to Probability, plant it in the live page on every seed of the route and read the handle before and after: the kept scripts are in `b9-89-u7-seat\`, outside the repo (`node measure.mjs plantsweep headline <seeds>`, `plantsweep date <seeds>`), and the readings are the last section of `docs/decisions/spending-rule-measure.md`. A plant made by a DOM edit does not re-run `useCaptionSeat`, so the scripts re-seat the bars' caption by the hook's own arithmetic after each plant.
- **(b9-103, 12-14) A new clause on a line many seeds print moves frames on seeds the builder never opened.** Fix round 3's
  "…the plan runs to Alex’s age 91, in 2059" on run-out lines was measured on the four walked seeds and shipped one frame
  0.4 px inside 731. A probe that ran every dev seed through the real views found twelve seeds with the ACTION ITEMS
  handle past the window (774.9 at worst on `pabudgetone`), none of them named in the brief. Before measuring a changed
  line, list the seeds that print it (a probe over `DEV_SEEDS` through the view, working seeds at every stop offset),
  then measure those. The rung that fixed them is the frame's `split: 'notes'` (`planStyleSplit`, `planAloneSplit` in
  `src/ui/screens/retirement/analysisRuns.ts`). `datencguardrails`' plan-alone charts were not measured after it.


- **(b9-120, 12-17) A picture of an element starts on a whole pixel, and the element's box may not.** `rc-screens`' painted-bar check compared the two and redded at 3.2 px of 2.8 on the phone when a new line above moved the chart to a row ending in .75; nothing was wrong with the chart. It takes the fraction off now. Any check that lays a screenshot over a `getBoundingClientRect` owes the same.

## The mutation harness

- **(b9-79, 12-11) A planted-fault loop restores in a `finally`, and on Windows runs with `PYTHONUTF8=1`.** A Python loop that planted each fault in `src/engine/spendingRule.ts`, ran vitest and printed the red tests died on its first print (`UnicodeEncodeError`: cp1252 against vitest's box characters) with fault 1 still in the engine file. Save the built file aside before the first plant, restore inside `finally`, and compare the file with the saved copy after the last fault. Never `git checkout` to undo one (the entry below).

- **(b9-6, 11-09) The mutant runner, the suite, the sweep and `verify:fit` must run in sequence**, never side by side: a
  live plant is imported by any of the others (`chain.ps1` in `u11-walk4\` runs the first three in order, pinned).
- **(b9-6) Every copy shares the live tree's vitest results cache through its `node_modules` junction** (keys are
  `:src/…`-relative, the folder hash is of the empty project name). An A/B restores one snapshot of
  `node_modules/.vite/vitest/<hash>/results.json` before each run, or the second run inherits the first's order.
- **(b9-1) A mutant pass on this repo runs in a scratch COPY, never the live tree.** The pattern that worked:
  `fs.cpSync` the project's `src` plus `tsconfig.json`, `package.json`, `vite.config.ts` and `vite-env.d.ts` into the
  scratchpad, `fs.symlinkSync(<project>\node_modules, <copy>\node_modules, 'junction')`, plant by exact-string replace
  (anchor count 1), run `pnpm exec vitest run <files> --reporter=json` from the copy, restore and compare. Delete the junction
  ALONE (`(Get-Item <copy>\node_modules).Delete()`) before removing the copy.
  *Reconciled 2026-11-09: "never the live tree" is no longer the practice. Since walk 4's round (`3157a6da`, 2026-11-09) the
  walk chains plant in the LIVE tree, strictly in sequence with the suite, the sweep and `verify:fit` (the entry on the
  mutant runner running in sequence, in this section), because a live plant is visible to anything that reads the tree while it
  stands. When that cannot be guaranteed (another session working in the tree), this copy pattern keeps the tree clean;
  insight 148 records its copy-plus-junction half.*

- **(b9-6, 10-21) A copy mutant whose text also sits in another key plants twice.** Two keys can end in the same sentence, so anchor the plant on context only the target key carries.
- **From the b9-1 close (2026-10-08/11, Playwright 1.63 + the `ubuntu-26.04` pin; the essentials-floor measurement; the survivor-medical lean):** NEVER revert a planted mutant with `git checkout -- <file>` on an uncommitted tree — it restores HEAD and wiped a delegated build's whole `copy.ts` (recovered only from a verifier's scratch `.orig` + the agent transcripts' Edit inputs); snapshot with `cp`, revert with `cp`, prove with `cmp` · `playwright install` GARBAGE-COLLECTS every browser revision no linked Playwright still uses (`%LOCALAPPDATA%/ms-playwright/.links`) — a version rollback must re-run the install · `pnpm doc:reanchor` rewrote the FROZEN `e2e/held/fit-24px-measurements.md` (its header: numbers NOT maintained) — `git checkout` that one file after any reanchor (it carries no other uncommitted work) · the doc-stats citation arm checks a workflow-file line EXISTS, not that it says what the doc claims — four `.github/workflows/verify-the-back-nine.yml:<N>` citations were 1–4 lines stale before any edit; re-point by content after any workflow edit · the council's `uiCouncil` regex auto-seats the three UI specialists on words like "band" / "render" in the CONTEXT — name the six core `openers` explicitly for an engine question · a 16k measurement workflow over many off-roster variants ran 6.8 h (ship gate 1, `wf_d98e02fb-08c`) — budget the wall clock, keep the session's other CPU work off it · the window script once reported 3.6 % mid-session (it read another transcript) — distrust a sudden drop, re-run it.
- **Verify a planted mutant landed, and hit the right occurrence.** A no-op edit goes green and reads as a
  surviving mutant; a replace on the wrong line produces a real-looking red for the wrong reason. Match on
  a unique anchor, then `grep` the file back. **And run the baseline before diagnosing your own change** —
  when the task is "extend the harness to capture X," run the harness *first*.
- **Never `git checkout -- <file>`** to revert a planted mutant on a dirty tree; it nukes uncommitted work.
  Revert with Edit.
- **(2026-09-24 evening)** a mutant script MUTATES source on disk — never run it while any other vitest or measurement job is reading the engine
- **(2026-09-10, late)** never `git checkout -- <file>` to revert a mutant while the tree carries uncommitted work —
`cp` a backup and restore it.
- **(b9-9/b9-10, 11-13) A copy plant inside a slot is killed only by a test with the words typed by hand** (the review's L3 F4 proved it).
  Keep a by-hand pin for every new sentence form.
- **(b9-9/b9-10, 11-13) Never edit a plant file while the mutant runner runs**: it restores each file from its snapshot, so an edit there
  is overwritten; docs are safe.

## Citations and the doc gates

- **(b9-sitdown-32, 12-24) On a branch that will be rebased, the re-anchor is its own last commit, dropped and made again.** Mixed into the code it conflicts with main's own in twenty and more files, none of it real. First diff it with every digit blanked: what still differs is prose to carry over (one held a real clause of the register). Drop it, rebase the rest, then run `pnpm doc:reanchor <base> --apply` once, only when `git merge-base origin/main HEAD` is main's tip, with that commit as the base. Run against a main the branch does not sit on, it moves other people's citations backwards.
- **(b9-127, 12-18) `pnpm doc:reanchor <base> --apply` wrote an LF doc back with CRs** (`docs/plans/features/pay-less-tax-all-in-build-spec.md`: 0 CRs at HEAD, 469 after, every line in the diff). After every apply, compare each touched file's CR count with HEAD's (`git show HEAD:<path> | tr -cd '\r' | wc -c` against the file's) and put a changed one back to its own endings before the commit.
- **(b9-127, 12-18) "Runs once, last" includes your own doc edits.** An insertion into `docs/backlog.md` made after the apply shifts every citation INTO it past the insertion point, and the gate passes them (it checks only that the line exists and is not blank). Write every doc first, then apply; if a doc moved after, shift its inbound citations by the inserted lines' count (b9-127 moved twelve that way).
- **(b9-102, 12-14) Docs written beside an uncommitted code edit are committed with it.** `pnpm doc:reanchor HEAD --apply` moves every citation by the working tree’s whole diff, so running it for a docs-only commit while a helper’s `e2e/` edit is in flight moves citations for a change that is not in the commit, and the next run moves them again. One run, one commit, both together (one session on main; a lane that will be rebased follows the 12-24 entry above). Three approximate `~` citations into `e2e/rc-screens.spec.ts` in `docs/plans/features/engine-stresses-build-spec.md` are stale: rewrite that line when that plan is next opened.
- **(b9-102, 12-14) A council’s debate pasted into a decision record brings its line citations with it.** The first draft of the run-outs record carried about 460 `file:line` citations inside the pasted debates; each would be re-anchored wrongly at every commit. A record keeps each ruling in short with file and symbol by name, and names the `-result.json` in the session’s record folder for the debate whole.
- **(b9-90, 12-12) `pnpm doc:reanchor HEAD --apply` moves the line citations inside a council's ruling file too, and that is right.** The ruling files under `docs/decisions/` quote each seat whole, and their headers date the line numbers to a commit, but they are live docs under the gate's citation arm: a citation left behind goes stale and can red the gate on a blank line. Restore only the two Caddie logs after an apply (the 12-24 entry below; the tool skips the council log and the fit file); a ruling file restored with them has to be applied again.
- **(b9-78, 12-11) `verify:doc-stats` passes on a line citation that points at the wrong line, as long as that line is not blank, and `doc:reanchor`'s dry run misleads once a citation has been hand-fixed inside the same uncommitted diff.** The council's record cited line 606 of `spendingRule.ts`; the build moved that line and the citation was fixed by hand to 657; a second edit in the same uncommitted diff moved the line again to 688, and the gate still exited 0 with the record citing 657, while the dry run (which maps HEAD's lines through the diff) proposed 657 → 740. After any later edit to a file whose citation was hand-fixed before the commit, find the cited line again by its content (`grep -n`), and never apply the dry run's move for that citation.
- **(b9-77, 12-11) `pnpm doc:reanchor HEAD --apply` also rewrites line citations inside `src` comments** (25 edits in 15 source and test files on `a8cf41c81`). They are comment-only, but they land after a typecheck taken before the apply, and they belong in the commit: run `pnpm typecheck` and `pnpm lint` after the apply, and check each such file's diff is citation numbers alone.

- **(b9-76, 12-11) A row `list-missed.mjs` maps is not a row that was right before the change.** The helper's `paths` map now names `taxOverlay.ts`, `simulate.ts`, `model.ts`, `decumulation.ts`, `engineProtocol.ts`, `engineWire.ts` and `sequencing.ts` (its copy before that edit is `list-missed.before-b9-76.mjs` beside it). Of the 18 bare continuations it mapped and `apply-missed.mjs` moved on 12-11, two in `docs/architecture.md` pointed at the wrong lines before the change, and the move kept them wrong by the same shift. Read a moved row's target line before the commit, and fix a wrong one by content.

- **(b9-66, 12-10) `list-missed.mjs` prints `:?` for every cited file missing from its `paths` map, and a filter that drops `:?` rows hides the changed files it never knew.** Its map holds three files, and `apply-missed.mjs` beside it holds its own copy of the map: add each file the commit changed (and `backlog.md` when the register grew) to BOTH before reading the rows. On this commit `devSeeds.ts` and `backlog.md` were missing, and four live bare citations sat among 28 `:?` rows, 21 of them one untouched file's.

- **(b9-60, 12-10) After `pnpm doc:reanchor HEAD --apply`, list the bare citations it left unmoved:** `node "C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-reanchor-missed\list-missed.mjs"`, run from the project before the commit. It pairs each doc line's citations at HEAD with the tree's and prints every bare `:N` left unmoved beside a moved citation of the same file, with where the code went (add a changed file to its `paths` map when a row prints `:?`). On 12-10 the two applies moved 413 and 236 citations and left 15 and 10 live bare continuations behind; the gate saw one, the one that landed on a blank line. `apply-missed.mjs` beside it moves the row numbers named in its `APPLY` set. Leave a row whose token is a recorded number ("(not `:N`)", "the filed `:N`", "its :N is …"), and a row for a file the change never touched.

- **(b9-59, 12-10; rewritten 12-24) After an apply, put back the numbers that are history.** Restore the two Caddie logs (`git restore --source=HEAD -- docs/caddie/cold-read-log.md docs/caddie/tape.md`, when neither carries an edit of your own; otherwise copy them aside first); the tool itself skips `docs/council-log.md`. Then read the `docs/backlog.md` diff: the tool also moves numbers inside its closed and recorded paragraphs and its quoted docblocks. A number kept as history is best written as words ("line 772 of a file"), which neither the tool nor the gate reads. This file's own examples are words since 12-24, so it needs no restore.

- **(b9-53, 12-09) A missed-token hunt (each doc line's citation numbers at HEAD against the tree) flags two kinds of false positive:** a cited file whose hunk replaces lines one for one (nothing past it shifts, so an unmoved number is right), and a moved token that lands on an older token's number on the same line. Judge each hit by content (HEAD's cited line against the tree's); this session's real misses were bare tokens already stale at HEAD, and the rest were frozen records ("(then)", insight 136, a quoted docblock).

- **(b9-52, 12-09) A line number typed by hand BEFORE `pnpm doc:reanchor HEAD --apply` is moved again by the apply**: the
  tool maps every token as if it were HEAD's number, so the early-withdrawal plan's freshly typed `model.ts` line 3263 (the
  new constant's line) came out `:3001`. Type a new citation after the apply, or re-read each one you typed by content.
- **(b9-52, 12-09) An apply run before the content check can still be checked**: in a throwaway worktree holding only the
  commit's source (`git worktree add --detach <scratchpad>/wt HEAD`, then `git diff HEAD -- src` applied there), run
  `pnpm doc:reanchor HEAD > <dry file>` and `node scripts/check-reanchor-moves.mjs <dry file> HEAD` from the project
  dir, then `git worktree remove --force` it. The two scripts need only git and node, no install. Doc-to-doc moves from
  the commit's own doc edits are not in that dry run; they are pure shifts of the inserted lines.
- **(b9-4, 12-03) When a dated log (`docs/council-log.md`, `docs/caddie/cold-read-log.md`, `docs/caddie/tape.md`) carries your own uncommitted edit, `git restore --source=HEAD` after `pnpm doc:reanchor HEAD --apply` wipes it.** The gate excludes those logs on purpose (`scripts/verify-doc-stats.ts`, `CITATION_LOG_SURFACES`: "a council row or a cold-read entry cites a line as it was"), so the apply's moves there are wrong; copy the three logs to the scratchpad before the apply and copy them back after. `a32459a4` applied re-anchors to both logs' historical rows; that was the slip, the gate is right. A builder agent that runs the apply needs the rule in its brief: b9-56's round-1 builder moved both logs and two quoted examples here (restored before `62edd3de`); its round-2 brief named the hold-aside and the apply left them alone (`578190ed`).
- **(b9-10, 11-29) `scripts/check-citation-pairs.mjs` pairs nothing in a citing doc whose line count changed**, and nearly
  every commit that re-anchors also edits docs: it prints "line count changed … pair by hand" and skips the file (b9-9's
  two runs: `copy.ts` and `copyGuard.test.ts` cite each other, `docs/backlog.md` and `docs/landmines.md` both grew).
  b9-10 paired them through `git diff -U0 <BASE> -- <citing doc>` with a scratch aligner (unchanged lines by offset, a hunk
  of equal old and new counts line by line, an unequal hunk listed by hand), which found three dead cold-read-log tokens
  (frozen "(then)") and three `caddie/SKILL.md` citations the re-anchor never moves (it skips dot-directories, the
  register's `reanchor-citations.mjs` entry). The fix is the tool's: replace the line-count refusal in
  `check-citation-pairs.mjs` with that hunk alignment, and accept `WORKTREE` as the tree so it runs before the commit.

- **(b9-3, 11-28) `doc:reanchor` misses a bare `:N` more than 60 characters past its file name, and `check-citation-pairs.mjs`
  never sees an en-dash range end.** At `b66b3f4a` the pair-check listed 27 UNMOVED continuations (taxOverlay 25, simulate
  2) after one apply, and a range in `docs/backlog.md`, lines 2917 to 2926, came out half-moved as 2940 to 2926 with no line naming it. Move
  each UNMOVED token through `git diff -U0 HEAD -- <code file>`'s line map (a line inside a changed hunk maps to nothing:
  judge it by content), then `git grep -n -E '<file>[^|]{0,200}:[0-9]+–[0-9]+'` and check each en-dash end by hand.
  (b9-7, 11-29: 32 more across the surtax build's U4 and U5, a fourth session paying for it. The fix is the tool's rule,
  never another pass: in `scripts/reanchor-citations.mjs`, attribute a bare continuation to the NEAREST preceding file
  name on its line, with no 60-character limit. `check-citation-pairs.mjs`'s error inside its `git` call was a file no
  doc cites by line: `git grep -l` exits 1 on no match; since b9-11 the script reads that as 0 citing files.)
- **(b9-4, 11-28) Moving the pair-check's UNMOVED bare tokens through the line map by find-and-replace breaks where the
  apply already moved a named token onto a number an old bare token still holds.** The pay-less spec's line 103 held
  `:829-835` (moved to `:851-857`) beside an unmoved bare `:851-857`, so a text match could not tell the two apart (2
  then 3 matches). Map each token with the re-anchor tool's own `mappingFor` (inside a changed hunk: judge by content),
  and move a line like that by position: read its bare tokens in order, check them against what HEAD's line held, and
  write the mapped list back.
- **(b9-6, 11-29) An UNMOVED token may already be wrong at BASE.** The tool skips a bare token more than 60 characters
  past its file name for commit after commit, and earlier hand-moves stack on top, so mapping it from BASE can land it
  on the wrong code while the pair-check reads clean. After U2 and U3 of the surtax build, most of the 31 UNMOVED
  tokens were already wrong at the base (`400288e22`'s `:2906` was `solveAcaFundedGross(`, not the basis line the doc
  meant). Read what the BASE line holds before mapping; if it is not what the doc describes, trace back to the last
  commit where it was, and map forward from there.
- **(b9-2, 11-28) `node scripts/check-citation-pairs.mjs HEAD <file>` throws `Command failed: git grep -l -E <file>:[0-9]`** when no doc cites the file (git grep exits 1 on no match): that means nothing to pair, never a failure.
- **(b9-15, 11-27) `pnpm doc:reanchor <BASE> --apply` a second time against the same base shifts every citation twice.**
  It maps each cited line through the diff BASE → tree, so after one apply the docs already hold the new numbers and a
  second pass moves them again (its dry run printed the first apply's count, 72, unchanged). An edit made after the
  apply that adds or removes a line in a cited file needs `--only-missed`, or keep that file's line count (b9-15 folded a
  two-line comment back to one); check one moved citation by its text against `git show <BASE>:<file>`.
- **(b9-12, 11-27) `scripts/check-citation-pairs.mjs` reads ONE code file per run, and crashes on a file no doc cites.**
  It takes `<BASE> <code file>` and ignores any further argument, so b9-12's first run over two moved files checked only
  the first. And where no tracked doc cites the file by line, its `git grep` exits 1 and the script throws (a Node stack,
  `Command failed: git grep -l -E …`) instead of saying "none". Run it once per moved file; read a throw on `git grep` as
  "nothing cites this file" only after `git grep -l -E '<file>:[0-9]'` itself finds nothing.

- **(b9-9, 11-25) A builder's re-anchor is verified by rebuilding it, and the orchestrator's own doc edits ride a second
  commit.** RC9's builder applied `pnpm doc:reanchor HEAD --apply` twice and hand-restored; `verify:doc-stats` cannot see a
  double shift. To check: snapshot every changed file, `git checkout HEAD --` the citation-only docs, apply once, put every
  other file back from the snapshot, and `cmp` each doc against the builder's (b9-9: nine docs identical). A citation in a
  file with real edits too (a `copy.ts` comment) reads "touched" whether it was shifted once or never: check it by content,
  `git show HEAD:<cited file>` at the old line against the new. And never re-anchor the orchestrator's later doc edits
  over the builder's already-shifted diff: commit the builder's verified state first, then re-anchor yours against that
  new HEAD (`7072fecd`, then `11349a9d`).
- **(b9-7, 11-24) Re-anchor and run `verify:doc-stats` on EVERY commit that moves cited lines, never once per batch.** Milestone 1's
  fix part 3 (`84b2611f`) skipped both: CI redded on its stale test count, and its shifted `copy.ts` / `IntakeApp.tsx` /
  `Shell.tsx` citations stayed wrong while doc-stats passed (a cited line only has to exist). The next re-anchor from HEAD
  carried them forward. The repair: restore the docs the HEAD pass touched to HEAD, then re-anchor once from the skipped
  commit's parent (34 citations came right that way).
- **(b9-2, 11-23) After `pnpm doc:reanchor <base> --apply`, never run it against the same base again**: it reads the
  already-moved numbers as the base's and shifts each a second time (U8: 514 bogus moves and 38 bogus review items in the dry
  run that followed). For the real review list after an apply, run the tool's logic over the base's own text of each citing
  file, or re-anchor from a fresh base. The apply also moved insight 136's frozen historical citation, put back by hand.
- **(moved from TODO's distill list, b9-3, 11-23) A unit ID in prose collides across plans**: build 2's plan's own U13
  and build 1's "U13 working-years clock" sat in one sentence. Cite a foreign unit with its home ("build 1's U13").
- **(moved from TODO's distill list, b9-2, 11-23) `pnpm doc:reanchor` gives a bare `:N` to a file name only when that name
  ends within 60 characters before it on the same line** (`LAST_FILE`, `[^\n]{0,60}$`, `scripts/reanchor-citations.mjs`).
  Farther tokens are skipped silently and reported as "0 for hand review". On a long multi-citation line, re-check every
  far bare token by content after each run.
- **(b9-1, 11-22; moved from TODO.md's review's gates, step 3) The re-anchor procedure for a commit that moves cited lines:** `pnpm doc:reanchor <base>` dry into a file, every move checked by CONTENT with `node scripts/check-reanchor-moves.mjs <dry file> <base>` from the project dir, BEFORE the apply (b9-2's, replacing the Dell's classifier: HEAD's line at the old number must equal the tree's at the new; a range spanning edited code and every SKIPPED line are checked by hand, and the REVIEW lines read one by one), then `--apply` once; refuse the moves inside the register's recorded paragraphs, by putting those lines back as HEAD has them (since 2026-12-15 the tool itself never scans `docs/council-log.md`, `e2e/held/fit-24px-measurements.md` or insight 136, `FROZEN_FILE` in `scripts/reanchor-citations.mjs`: until then they were restored by hand after the apply, and the seven commits of gap 9’s U11 fix round ran a bare `--apply` with no restores and rewrote 13 of their numbers, put back by `76f20a3fd`; a commit that adds a council-log row types its new citations right, since no later run moves them); then the positional pair-check, `node scripts/check-citation-pairs.mjs <base> <each moved code file>`, every line it prints judged (a frozen record stays; a missed bare token is fixed by content). The tool reads only files inside the project: a cited file outside it (`.github/workflows/verify-the-back-nine.yml`) is re-pointed by hand, by content (b9-1 met five).

- **(b9-6, 11-20) `pnpm doc:reanchor` moves frozen records unless they are restored or marked**: in four runs of the
  composites build it moved the held quote `e2e/held/fit-24px-measurements.md` and walked insight 136's two named
  historical citations (across sessions, `devSeeds.ts` 1079 → 1115 and `vertical-fit.spec.ts` 396-406 → 424-434) while
  their bare partners stayed put. TODO's review-gates step 3 (content-check each move, restore the held record and the
  frozen rows from HEAD) binds EVERY commit that runs the tool, not only the review's. A dated number marked "(then)"
  right after its backticks is frozen by the tool's own rule; insight 136's two are now (`8e204deb`). After the apply, the
  positional pair-check below still runs: that day's found six bare citations in
  `docs/plans/features/state-seed-increment-brief.md` already wrong at base.
- **(b9-6, 11-09) `pnpm doc:reanchor <base> --apply` edits `src` comments too** (370 edits in walk 4's round,
  `devSeeds.ts` and `stalenessExposure.ts` among them): run it once, last, after the sweep and the mutants, never while a
  plant is live.
- **(b9-3, 11-04) An edit after the one `pnpm doc:reanchor HEAD --apply` is not re-anchored.** A second run double-shifts
  every citation it already moved. Grep `<file>:<N>` citations past the edit's first line by hand (the fit spec had none past
  3170), or commit the late file on its own and re-anchor against the new HEAD.
- **(b9-8) Every `src` commit that shifts lines reds the full suite's citation arm until `pnpm doc:reanchor HEAD --apply`
  runs** (U4: 326 edits, U15: 21). Run the dry `pnpm doc:reanchor HEAD` before the suite, apply it once, then the suite.
- **(b9-5) After any register move, run the stale-tier scan** (`b9-tier-sweep\tierrefs.mjs`) and fix the live hits; leave the
  historical logs (`docs/caddie/cold-read-log.md`, `docs/plans/features/`) as written.
- **`pnpm doc:reanchor HEAD --apply` rewrote the FROZEN `e2e/held/fit-24px-measurements.md` again** (the Tier 4 entry's known
  shape): restored with `git show HEAD:projects/the-back-nine/e2e/held/fit-24px-measurements.md > …`. Its one REVIEW line (a
  citation inside a modified hunk) needs a hand fix — read the cited line at HEAD, then point at where that code is now.

- (b9-8, 10-30) `verify:doc-stats`'s citation arm checks only CODE targets: its `CITATION` regex has no `.md`, so a doc-to-doc citation
  (a `.md` name, a colon and a number) is never checked. One inserted line in a cited doc silently shifts every one of them.
  `pnpm doc:reanchor HEAD` does move them, because its target filter includes `.md`. So:
  - run it last on any commit that edits a cited doc;
  - read its REVIEW list, where a citation inside a modified hunk is a hand call;
  - it also rewrites the two Caddie logs, whose citations are frozen as they were. Restore them afterwards.
    `git restore --source=HEAD` is safe only while the log has no other edit.

- **(b9-14, 10-29) The once-only re-anchor rule below was broken anyway** — `pnpm doc:reanchor HEAD --apply` was invoked twice in one
  shell line (once piped to a count, once to a tail), so 276 citations moved twice (983 → 1109 → 1235). Capture ONE
  run's output to a file and read the file. The recovery that touches no other edit is
  `b9-a6-tools\unreanchor.mjs` (an LCS over lines with citation numbers masked puts HEAD's text back on every line that
  differs only in them; it snapshots first), then one fresh run, then the three checkers. `--only-missed` is no way
  round it (b9-11, 11-27): run after an `--apply` it re-proposed 50 applied shifts and moved them again. And the LCS
  revert puts back EVERY digit-only line, real edits included (the register header's count, README's and the roadmap's
  test counts): re-stamp those after it.

- **(b9-14, 10-29) The re-anchor tool still misses bare tokens on a line that names another file first** (four this time, plus four
  bare `taxOverlay.ts` tokens in `objectiveHeadline.ts`'s docblock that only `crossline-sweep.mjs` sees — the same four
  as b9-13), and still rewrites the two HISTORICAL lines (`docs/backlog.md`'s quoted re-anchor incident, insight 136's
  wrong-citation example): after the one `--apply`, run `pair-check.mjs` + `crossline-sweep.mjs` + `content-check.mjs`
  and put every recorded number back to HEAD.
  (b9-40, 12-08) Those three checkers and `unreanchor.mjs` lived in the session folder `b9-a6-tools` and are not on this
  laptop (searched 12-08). Without them: save each recorded line before the `--apply` and put it back after, byte for
  byte. Today's recorded lines in the register are the CLOSED *Every `taxOverlay.ts` citation…* entry's opening
  paragraph (it quotes the old `:2590`, `:2484`, `:2650-2661`, `:2659`, `:3894`, `:3431`) and its "The gap" bullet
  (`:3175`, `:3849`); the tool proposed moves on both. `verify:doc-stats` arm 4 then proves only that each citation
  lands on a non-blank line (insight 136).

- **(b9-11, 10-27) `pnpm doc:reanchor` runs ONCE, LAST — and docs edited after it ran need hand moves.** A re-run against HEAD
  double-shifts every token it already moved (its dry run proposed moving line 154 of `solverCodeVersion.ts` to 171 for a citation
  already at the right line). Move the later ones by hand from content, then run `content-check.mjs` (the re-anchor
  tools folder) — every DIFF it prints must be a construct this change edited on purpose. It also rewrote a HISTORICAL
  example inside a landmine below as if it were live (since 12-24 this file's examples are words): read its WOULD list
  for examples before `--apply`.

- **(b9-10, 10-22) `pnpm doc:reanchor` skips `index.ts` too** (two are tracked: `src/engine/constants/index.ts` and
  `src/engine/reference/solver-cases/index.ts`), the ambiguous-basename class. Run `git grep -n "index\.ts:[0-9]"` and fix
  by content. Its missed-bare-token class recurred: a bare range in the register sat ~90 characters after its
  `simulate.ts` citation, and pair-check's DOCHUNK section caught it. It also never moves a doc's citations INTO ITSELF, and neither tool flagged
  it: two new register entries shifted three lines the register cites in itself (1769, 2055, 2128) by +36.
  After any edit that adds lines to a doc, run `git grep -n "<doc>:[0-9]"` across the repo, the doc itself included, and
  compare HEAD vs tree content at each shifted number.

- **(b9-9, 10-21) The re-anchor after an engine edit.** `pnpm doc:reanchor HEAD` (dry run) then `--apply` made 148 edits, including
  dated logs and insights (the precedent `b4bbbd3e` accepted the same). Then: hand-fix each REVIEW token by content
  (a reworded cited line); run `pair-check.mjs` + `crossline-sweep.mjs` + `content-check.mjs` from the tools folder.
  `pair-check` flags a HISTORICAL token as MISMATCH (one TODO quoted as having been stale) — a recorded
  number stays. `crossline-sweep` found two bare `:151-152` docstring tokens the tool cannot see (fixed by hand).

- **(b9-9, 10-21) A plan doc under `docs/` must carry no line-numbered code citation and no count:** `verify:doc-stats` scans every
  doc there for both.

- **(b9-6, 10-21) A doc edit AFTER the apply that adds a line** shifts every citation INTO that doc below it. Grep `<doc>:N` and its bare continuations before adding (this run's one register line was checked clean).
- **From the b9-1 close (2026-10-16 evening, his three rulings + two in-session):** `pnpm doc:reanchor` LEAVES its REVIEW citations (inside a modified hunk) at their OLD numbers even under `--apply` — hand-fix each by CONTENT (HEAD line vs tree line); it moves only the FIRST number of a comma list (`ConfidenceStatement.test.tsx line 711 at 95c715e19,704` → `:741,704`, fixed by hand), it rewrites citations inside `.ts` comments too (check `git status` for test files you never touched), and it misses a bare continuation more than ~60 characters from its file name (four this session) · the honest post-run check runs from HEAD's side: take each HEAD doc token, map it through the code diff, and confirm the tree doc carries the new number — a tree-side scan ("does tree(N) still equal head(N)?") flags every correctly moved token in a uniformly shifted region (190 false positives this session) · a ruled word change can be FALSE on a route its ruling never saw — trace every render site through a workflow before the first edit (this session's trace found the aged-plan "starting now" and the wide-gap "add none" before a line was written) · `copyGuard`'s `require-hedge` is PREFIX-scoped: a figure-free mechanism pointer belongs in the `medicareExtras*` family with a figure-free pin, never an exemption list · the Healthcare sheet portals to `document.body` — an RTL `container.textContent` reads empty there · `node -e` ate a regex's backslashes again (`\S+` → `S+`) — any script with backslashes or backticks goes in a FILE · a capture-only `devSeeds.ts` plant runs AFTER the walk (the walk's dev server would hot-reload mid-capture), restored by copy + cmp
- **(2026-10-03 late, b9-5)** `pnpm doc:reanchor <BASE>` a SECOND time after `--apply` re-proposes the applied shifts (it diffs against BASE) — never apply twice; and it shifted a bare line token (725) that followed a named `taxOverlay.ts` citation of line 673 (then UNCHANGED — both are 2026-10-03's numbering, written here as words so the citation gate never reads this frozen record as live; the register's *`tax.rmdStartAge` vs 26 CFR 1.401(a)(9)-2(b)(2)* entry carries the live pair, and `ee62a839`'s run moved only the named one here, to 677) by `solveAnchor.ts`'s diff ("bare, after solveAnchor.ts") — read every bare continuation's governing file before trusting the shift (a fourth blind class beside the register's Tier 4 two) (filed in the register 2026-10-03)
- **(2026-09-27, b9-sotd)** `pnpm doc:reanchor` skips self-citations and ambiguous basenames (the Tier 4 entry) — in a parallel fix pass a number into ANOTHER file is its HEAD number, a self-citation the post-edit one, then the tool ONCE, LAST
- **(2026-09-27, b9-sotd)** a code-driven DELTA doc audit found 105 stale claims 21 h after a full audit and hours after a 100-agent review that restored five — after an engine-meaning commit batch, run one (`4c6b3e4f`'s message is the recipe).
- **(2026-09-26, b9-8)** the citation re-anchor is `pnpm doc:reanchor <BASE>` — this session re-invented it in scratchpad scripts (verified byte-identical, but the tool owns bare continuations and freezes); a bare `:NNN` on the line AFTER its governing `file.ts:` is invisible to a line-scoped remap (`model.ts`'s `:658` into `fingerprintOf` had been stale since before this session) [2026-09-26 delta doc audit: one more class the tool never re-anchors — a file's citations of ITSELF (`base === selfBase`, `scripts/reanchor-citations.mjs:89` / `:109`; `intakeMap.ts`'s four self-citations rotted +26 in `e04823a4`) — grep that class by hand after `--apply`]
- **(2026-09-25 late)** `pnpm doc:reanchor` SKIPS an ambiguous basename (`stateTax.ts` exists in `src/engine/` AND `src/engine/constants/`) — list every `stateTax.ts:N` citation, read the HEAD line it names, locate that content on the tree, and hand-fix AFTER the tool's `--apply`
- **(2026-09-25)** a finder lane briefed "Location A = the correct version; otherFile = the wrong one" files `file` = the CORRECT side — group fixes by `otherFile` for that lane or the wrong owner gets the finding
- **(2026-09-25)** a link scanner that walks `[text](target)` with a simple regex mis-calls insights 046 / 050 / 095 orphans (nested parentheses in the link TEXT) — they are indexed; check the README before believing an orphan list
- **(2026-09-25)** an audit's finder that quotes a hard-wrapped doc line gets refuted for "not verbatim" unless the refuter is told the docs wrap with a 4-space indent — say so in the brief.
- **(2026-09-17)** the reanchor tool maps from `git diff -U0 <BASE>` over EVERY changed file including `.md`, so it runs after ALL doc edits, once; the cites it lists under REVIEW (a cited line INSIDE a modified hunk) are hand-fixed AFTER it, never before
- **(2026-09-14)** the register's Tier 2 section does NOT open with "the family's other two primaries" — anchor an insert on the `## Tier` header line, never on a remembered first entry
- **(2026-09-13 evening)** the Edit tool needs a register bullet's exact bytes — Read the lines before Edit, never quote from memory (one bullet lacked the "(two seats, survived)" tail I remembered)
- **(2026-09-13)** a build brief's "re-point these three citations by hand" and a delta re-anchor tool are MUTUALLY EXCLUSIVE on the same citation — the tool maps from the base commit's numbers, so a hand-fixed citation gets mapped AGAIN (revert hand fixes to the old numbers, then run the tool once, last)
- **(2026-09-12)** a re-anchor maps from the BASE commit's numbers (`pnpm doc:reanchor <BASE>` diffs against BASE), so its
dry run before a fixer's edits and its apply after them legitimately differ (+1 became +8 on one file): never spot-check an
apply against a dry run's numbers
- **(2026-09-12)** arm 4 attributes a bare `:NNN` after a `.md` citation
to the nearest SOURCE citation on its line — name the file beside every bare continuation.
- **(2026-09-11)** a glob spelled `**/held/**` inside a `/** … */` block comment
CLOSES the comment ("held is not defined") — describe it in words
- **(2026-09-10)** the citation regex captures only the FIRST number of a comma list (a file name, a colon, then
72,95,120) and nothing of a bare `:232` — both forms are citations and both drift; inventory them separately
- **(2026-09-10)** a bare token's
nearest preceding named citation is the WRONG file 70 times in 287 (the sentence names another file in prose) — attribution
is a guess a verifier must check, never a fact
- **(b9-9, 11-22) A comment that grows by a few lines moves dozens of citations in unrelated docs:** six extra lines
  across three comments in `e2e/vertical-fit.spec.ts` and `src/ui/devSeeds.ts` queued 54 re-anchors across about 20
  plans. Reflow an edited comment to its old line count when the fix is wording only; a real new line (a register
  sub-bullet, a new arm) re-anchors with `pnpm doc:reanchor HEAD --apply`, then each move spot-checked to the same
  content. Never re-run `--apply` after it ran: the dry run then re-diffs against HEAD and lists the same moves again.
- **(b9-3, 2026-11-24, RC0) `pnpm doc:reanchor` cannot follow a citation into another file, and it binds a bare `:N` to the FIRST file named within 60 characters before it, not the nearest.** After an extraction moves code across files, rebuild the review list from each file's HEAD text (a scratch copy of the tool did it for RC0) and resolve each citation by hand; never re-run `--apply` on an applied base. doc-stats catches only a citation that lands out of range or on a blank line.
- **(b9-6, 2026-11-24, RC5 and RC7) An edit after the one re-anchor run shifts every citation past it, and doc-stats sees
  only the few that land on a blank line.** RC7's fix round moved 220 citations that way while doc-stats showed 3. The exact
  repair: rebuild each edited file's text as it stood at the re-anchor run, put it in a throwaway base commit made through a
  temporary index (`GIT_INDEX_FILE=<scratch>/tmpindex`: `git read-tree HEAD`, `git add -- .`, then `git update-index
  --cacheinfo` for each rebuilt file, `git write-tree`, `git commit-tree`), dry-run `node scripts/reanchor-citations.mjs
  <base>` (only those files' citations may move, by the edit's delta), then `--apply`. Undo any hand fix first so nothing
  moves twice. The real index and HEAD are never touched.

- **(b9-6, 11-28; U6's helper) Doc-to-doc line citations are never checked.** `verify:doc-stats` arm 4 resolves only citations into code; `backlog.md:NNNN`, `architecture.md:NNN` and `glossary.md:NNN`-style citations were already stale before gap 5's U6 and shift with every doc edit. Read a doc-to-doc line citation by its content, never its number (insight 136's class; a doc audit's to sweep).
- **(b9-88, 12-12) `pnpm doc:reanchor <base> --apply` run while another writer has uncommitted edits in the tree mixes two writers in one file, and it moves citations that are not the runner's to move.** A builder ran it while the session's own edits sat uncommitted in `TODO.md` and `docs/backlog.md`: it had to put `TODO.md` back byte for byte, undo five moves the session's edits had caused, and leave eight `TODO.md` citations stale; the session's register note then went in through a saved patch (`git diff -- <file> > mine.patch` while the file held only its own hunk, later `git apply --cached mine.patch` on an empty index), and thirteen citations were moved by hand and checked by content. What worked for the next two builders: the session commits its own doc edits before a builder starts and stays out of the tree until it reports; the builder runs a dry run to a file first, applies ONCE, reads every "(bare, after" line, and holds the dated logs aside (`docs/council-log.md`, the Caddie and cold-read logs, `docs/decisions/spending-rule-measure.md`: the tool moved three cold-read rows). Two more shapes: the tool moves a citation that already points past the end of its file (line 892 of `TODO.md`, cited in `docs/plans/features/viewport-1440x731-repoint-build-spec.md`; historical: restore it), and a bare citation that was already wrong can land on a blank line, which turns `verify:doc-stats` red (two in `state-seed-increment-brief.md`, fixed by content).
- (b9-108, 12-15) **A re-anchor can leave a quoted historical citation unmoved, and the gate then reds it.** After `pnpm doc:reanchor HEAD --apply` for U2's engine diff, `verify:doc-stats` flagged one STALE bare `:1138`: the register quotes an old entry's words (two `taxOverlay.ts` lines, 1234 and 1138, written in citation form) inside a landmine narrative, and the tool moved neither token. Fixed by hand to the same code (both +12, each checked against HEAD's line). Read the gate after every `--apply`: a STALE there is the tool's miss, moved by hand to the line holding the old content, never re-pointed by guess.

## Copy and copyGuard

- **(b9-sitdown-32, 12-24) A set typed on `CopyKey` can fail the typecheck in files nobody touched (TS2859).** `copy.ts` has about 3,200 keys, and a `ReadonlySet<CopyKey>` or `new Set<CopyKey>()` makes the compiler compare every key with every other. One more key passes its limit, and tens of thousands of errors name other files first. Make it a set of strings, as `src/ui/assumptionRegistry.ts` does.
- **(b9-sitdown-32, 12-24) The printed page prints every sentence other pages compose.** "Your plan on paper" writes none of its own: it takes Settings' rows, the Profile cards and Cash Flows' yearly notes through `src/ui/screens/summary/paperWords.ts`. A sentence that sends him to a page or tells him to enter something needs its pattern there (`POINTS` drops it, `PLAIN` keeps its fact, `NOT_ON_PAPER` drops the paragraph), and rewording a sentence named there breaks the pattern in silence. `summaryPageView.test.ts` sweeps the dev seeds alone, so add a household that prints yours.
- **(b9-sitdown-32, 12-24) A line can break between a minus sign and its dollar sign**, which leaves a lone "−" on the line above. Three later-year shortfall slots hold the pair with a word joiner (`\u2060`) and `copyGuard.test.ts` guards those three alone: put one after the minus in any new sentence that prints a negative amount and can wrap. In a narrow table the joined words widen the column, so measure the table against its panel.
- **(b9-120, 12-17) A page that prints the main answer asks `hostReadingFor` and the composer (`headlineWords.ts`), and prints the price beside the lead.** A host that takes the lead and drops the price compiles; `styledHeadline.test.ts` (views) and `styledAnswerHosts.test.tsx` (what is drawn) catch it only for the hosts they list, so a new host adds its row to both.

- **(b9-119, 12-17) A page that draws the plan at its entered stop year says so through `slots.enteredStop`, never in a sentence
  of its own.** The fact is `TableMeta.enteredStop`, read off that run's own meta; a new page adds a PLACE (its frame) to
  `ENTERED_STOP_PLACES`. A run built at the headline's year must not carry the fact.

- **(b9-112, 12-16) Never type "spending as entered" into a new sentence about a run.** On a still-working plan whose only
  date is the essentials' one, the year-by-year runs, the rings and the fan spend the essentials alone (`TableMeta.track`
  `'floor'`; the seed is `datemixed`, with a style added), and the phrase is false there. `SPENDS` and `spendingOn`
  (`src/ui/copy.ts`) hold the words, keyed on the run's own track; a line over figures of both kinds says only that they are
  without the rule. The rule's own lane spends what was entered on either track.
- **(b9-59, 12-10; moved from its close block) A pay-check SLOT may hold no typed digit** (copyGuard's `free-numeral` gate): "under 65" reds there. A flat `copy` key may say it, which is where the spending help and the budget's leave-out list keep that sentence.

- **(b9-cloud-26, 12-07) A copy key that starts with `roth` (or `sequencing`, `twoFutures`, `control`, `irmaaStep`, `acaCost`, `subsidyRegime`…) is control-scoped and must wear a hedge** (`isControlKey`, `CONTROL_KEY_PREFIXES` in `src/ui/copyGuard.ts`; the copy guard's require-hedge sweep reds it). A slot that states a fact the run decided (who is on Medicare, a bill's year) is named off those prefixes on purpose (`leverRothAlreadyApplied`, `linePlanWindowWhy`), never hedged to pass.
- **(b9-2, 11-28) A slot whose key names a survivor is swept by the catastrophe lexicon** (`CATASTROPHE_LEXICON` in
  `src/ui/copyGuard.ts`: dies, died, death, widow and more; `isMortalityKey` picks the keys). A plan's "the death year" is
  never a sentence: the survivor line says "on your own by <year>", where the first year on one's own is the year after the
  death (`homeSaleSurvivorLine`).
- (migrated from TODO's standing block by b9-5, 11-20) **One composer feeds every host** (the Result's slot, the gate, and the seat in the Pre-retirement living expenses drawer, the `sheet` host; the money-picture step's host left with the walk): a change reds the fit gate's `PAY_CHECK_UNLOCKS` (TM's and the pension's doorless blocks and their seat blocks in the open drawer), the coordinate-tap arm, `reentry.test.tsx`, `IntakeApp.test.tsx`, `workingCostDrawer.test.tsx`, `src/engine/__tests__/typedBelowTaxRider.test.ts` (it reads the near-line household's spans; U2's full suite caught it, no lane's own files did) and the caddie `intake:typedbelow` arm; since U2 also `src/intake/__tests__/typedBelowAmount.pbt.test.ts` (the amount rule through the real slots), `devSeeds.test.ts` and `notePartsBlock.test.tsx`. The unit suite never runs Playwright: grep `e2e/` for every slot a round renames.
- **(the typed-below line's standing rules, migrated from TODO's close block 2026-11-20, b9-2):**
  - **The rider is ONE constant, `COMPARISON_RIDER` (`src/ui/copy.ts`), through `withRider(clause, glossYears)`**, the gloss on
    each line's first rider only (its look-back the engine's `irmaa` constant): a word change moves every pin on every host,
    each retyped by hand (no test imports it). The laws in `src/intake/__tests__/workingYearLeftOver.test.ts` and copyGuard's
    retired sweeps read the words by hand too.
  - **`NotePartsBlock` draws two lists, never both:** W's stale line (the out-of-date line) as the segments' `<dl>` with its
    door; the typed-below runs as `ol.note-parts__runs` with the survivor part's `p.note-parts__closing`. The stale line has
    its own `closing` (the segments arm's), drawn after the segments' `<dl>` and before the door, which then takes a `<dl>` of
    its own; never route the stale line through `runs`. A test reading the block's children sees `P DL P DL` there.
  - **x_t is refuted** (the rebuild plan's KD1; the register entry's NEGATIVE): a reviewer or reader who re-proposes x_t,
    "at least" or a "still working" condition on a credit re-derives a refuted finding. The survivor council's scope is
    "you're both alive", on a COMPARISON's head noun; credit sentences stay unconditioned ("while you’re still working"
    lives on the run LABEL only, the walk-9 spec's call (3)).
  - **A still-short span's difference is each cash on the cent, subtracted, rounded up** (`stillShortDifferenceDollars`);
    every other kind reads the printed figures. The register's V9 NEGATIVE forbids the printed subtraction and the
    raw-difference snap. The survivor part's X is not that rule: it rounds the raw survivor-charge difference up (the
    survivor plan's KTD4).
  - **Every span figure is the ALL-ALIVE picture's**; the comparisons say "you're both alive" and the death path's bound is
    the survivor part's X alone. A reviewer who calls a span "true on every path", or asks a span to carry a survivor figure,
    re-derives a ruled shape (council `wf_dfb7949b-4a7`).
  - **(migrated by b9-3) "Plus" is retired** (the walk-8 form spec's KD1): with the gap stated from the spending side it claims a direction the engine refutes. The rider IS a sentence of its own since the finish plan's rewrite pass (2026-12-18): "Income tax and Medicare’s income surcharge can still differ between the two answers." (before it, walk 9's flip (i), `2f03a6ca`); never re-propose "plus", "not including", a typed-side "gain" close, "three-quarters", "all housing" or a "the tool works out your tax" line (the Hawk's vetoes).
  - **(migrated by b9-3) The moved fact's host is decided ONCE, in `composeReentry`** (exhaustive Record: `rulesLine | typedBelowLine | ownNote`), from what was actually drawn: the typed-below line reports `carriedMoved`, and a line offered the clause that did not carry it (or was never drawn) falls back to the own note. `IntakeApp` hands over both line forms and both doors and decides nothing; the Result reads `!leftOverClauseHost`. Never re-derive the host in a caller (insight 081); `reentry.test.tsx` pins all four arms.
  - **(migrated by b9-3) The stale survivor part keys on the draft, not the answer's host:** `staleSurvivor` (`src/intake/workingYearLeftOver.ts`) reads the held figure against the draft re-confirmed at the quote, under any answer; the LINE draws it only for a "saved" answer waiting on W, the waiting seat wherever it speaks a run. A's gap comparison is scoped on the line only (`staleNoteOf(d, true)`): the W surfaces' note stays unscoped, so the guard "the opening begins with the note" compares the scoped note there.
  - **(migrated by b9-3) Every existing witness and dev seed opens the survivor gate** (all descend from `stillWorking`: Alex 58 working, Sam 60 retired; Sam can die from 2032): only `SURVIVOR_GATE_WITNESSES.sam56` and `.youngerNonWorker` print the gate-off words. A fix to a span slot moves every pin on every host; retype the vitest pins by hand, never composed from the slots.
  - **(migrated by b9-3) The restatement predicates read what the line already printed** (`quoteNamed`, `typedNamed`, `savingsNamed` on `TypedBelowSpanFrame`; the walk-9 spec's call (1b)), never a kind or a host: a new sentence that names the quote or the typed figure must update them, or a figure drops where it was never printed (the restatement law and the lean law in the composer's test catch it).
  - **(migrated by b9-3) The money picture's ledger keeps "If you’re still working in …"** (the walk-9 spec, call (3)): its year 0 is its own row, so it marks no false stop. Never "fix" the ledger to match the line's ", while you’re still working" labels, or the reverse.
- **(b9-2, 11-16) The typed-below rider's completeness leans on two engine gates outside the copy** (the tax rider build's
  council, its architect). The rider ("Income tax and Medicare’s income surcharge can still differ between the
  two answers.", its gloss the sentence after each line's first rider) covers the
  whole gap beyond the printed figure only because every working year prices no premium before Medicare and no HSA-qualified
  out-of-pocket spend (explicit 0s, `src/engine/healthcareStreams.ts`'s gated working years). One household does price one
  since 2026-12-24: the one who stopped has marketplace cover of their own (`intakeMap.discountWhileWorking`), so its rider
  names the marketplace discount too (`COMPARISON_RIDER_DISCOUNT`, the last household in the test below). Lifting
  either gate further, or any change that makes the two answers' draw schedules differ (CRN), reopens the rider's words: re-run
  `src/engine/__tests__/typedBelowTaxRider.test.ts`'s identity first. The rider is one constant
  (`COMPARISON_RIDER`) that no word test imports: every pin types it by hand.
- **(b9-6, 11-15) The typed-below line's and seat's words read `workingYearTypedBelowWindow`'s spans, never a listed row, a retyped `min` or cap, or `checkAtQuote`**; `null` means no spans, not no line (the counts sentence still prints), and `unknown` keeps the fail-safe `workingCostTypedBelowAdds`.
- **(b9-6, 11-15) W's stale line shares `checkAtQuote` / `laterShortOf` / `shortRunFrom`** (the rebuild's KTD5): touching that core changes W-stale words on four seeds; its holes are the widened V3 register entry's, never a fix inside a typed-below round.
- **(b9-7, 11-13) A refuter's chosen HOST for new words can break R6 even when the words are right.** Walk 7's R2 put
  the at-quote sentences at the end of the W row's typed-below note; they read the answer, and that note sits directly
  above the left-over seat's radios in the panel, so a tap on "Spent" would have taken four sentences out from above the
  radio it pressed. Before placing answer-keyed words, find the host's position relative to the seat's radios: above
  them, only the methodology line and W's stale note may read the answer (the plan's R6 / KTD11 amendments); below the
  radios is R6's home for a line chosen by the answer.
- **(b9-6, 11-13) A refuter's fix words can bring back a wording a council struck.** Walk 7's R1 refuter wrote "Your
  answer takes none of those shortfalls from your savings", which council `wf_7fa86902-35c` struck in walk 4; only
  `copyGuard.test.ts`'s retired sweep (`RETIRED_EVERYWHERE`) caught it, after the build. Before building a refuter's or
  a card's words, grep `RETIRED_EVERYWHERE` and `RETIRED_BELOW_QUOTE` for each phrase, and word the fact in the
  council's own ruled clause where one exists.
- **(2026-09-26, b9-8)** a UI number moved by an engine fix (the step card's $218,000 → $224,000) is a visible change inside an unchanged sentence — say so to him the same turn, the words-are-his law covers meaning
- **(2026-09-24)** the `irmaaStep*` copy family lives in `slots` for its templated members — a PLAIN string with that prefix belongs in the `copy` catalog beside `irmaaStepBothBase` (a string dropped into `slots` made `copy.<key>` undefined and the new pins compared undefined to undefined — the render-sample census caught it, typecheck would have)
- **(b9-9/b9-10, 11-13) A first-load module reads `entryCopy`, never `copy.ts`** (`scripts/entryChunkGuard.ts`): a new gate word is
  checked with `pnpm build`.
- **(b9-9/b9-10, 11-13) A fix that names its hosts can miss one.** Grep every caller of a composer before a fix round changes what it says;
  carry the decision in the core (`WorkingYearLeftOverMoved.typedBelow`), never a conditional per host.
- **(b9-2, 11-20; migrated from TODO’s close block by b9-3) The methodology row is R14's** (`docs/plans/features/working-year-surplus-build-spec.md`): one static line by shown state, no dollars and no direction word (it reads the live draft far above the seat). A walk finding that asks it for dollars or a lean goes on the seat instead.
- **(b9-2, 11-20; migrated from TODO’s close block by b9-3) The levels caption's figures round** (`formatAbsoluteDollar`): ST's $105,000 budget prints "about $110,000" beside the line's exact figure, pre-existing and filed on the W8-R7 register entry; never change the rounding inside a copy round.

## Caddie walks and fleets

- **(b9-125, 12-17) A walk step reads the page as it renders, and a control's own range.** A what-if's landing check reads
  rendered words only (`useInnerText`): a ring's held rows keep every form a row can take, "Loading…" among them, hidden for
  height, so a `textContent` check never clears (`94c27d73c`). A walk that moves the tray's stop year reads the window from
  the row's own slider (its `min` and `max`): a plan with no date sits on the window's last year and one dated this year on
  its first, and the tray refuses a year outside the window and holds Refresh (`77cb15d54`).
- **(b9-111, 12-16) One household per `caddie` panel run.** The panel sends two refuters after every HOLDS finding and three
  after a blocker, so its size follows what the readers find, not the target count: three households in one run were 138
  helpers and 17 million tokens, against the 50-helper guideline for a workflow. For a question about one sentence's words, the
  nine-seat short read (three lenses on three households, a small answer schema, no refuters; about a minute and 0.7 million
  tokens) settled it twice the same day; its answers are in the record folder `b9-111-lower-count` (`panel\`).
- **(b9-102, 12-14) A bundle kept by "its words changed" is as big as the round was wide.** After fix round 2 the assembler kept 166 of 181 walked states in 13 targets (a small panel was owed); a sample of the changed states were all real word changes. Curate by hand: a `targets-small.json` of about 50 states in five targets, at most 12 a target (each lens returns at most five findings a target), each target’s note rewritten to the states it holds, and a list of what the small panel does not read.
- **(b9-101, 12-14) `pnpm caddie:walk --workers=1` does not serialize the two sizes, and the walk reaches a tab by its address.** Walk a date seed’s pages and its extras apart (`CADDIE_NO_EXTRAS=1`, then `CADDIE_EXTRAS_ONLY=1` at each size). A tab reached by address on a page already drawn is a state a press never makes: a capture that looks wrong there is checked in a fit arm before it is called a defect.
- **(b9-96, 12-13) A builder that parks on a monitor never wakes, and its lead then waits on it for hours.** Pass 4's builder ended its turn "waiting on a monitor" for a 12-minute test run; the run finished, nothing woke the builder, and the lead had ended its own turn waiting on the builder: seven hours with nothing running, found by Briggsy. Tell every builder to run its checks in the foreground and never end its turn before its report file is written, and arm a fail-loud deadline watch on that file (a background `until [ -f report ] || deadline` loop) before ending the lead's turn.
- **(b9-96, 12-13) `pnpm doc:reanchor` runs once per commit, by whoever runs it last.** A builder had already run it on its tree; the lead changed one more line and ran it again from the same base, which moved all 188 citations a second time (`model.ts` line 4571 became line 4583 where the file had grown by 6) and turned `verify:doc-stats` red on seven blank-line citations. Recovery: `git checkout HEAD --` the files that hold only citation edits (never a code file), run the tool once, then redo the hand-review citations. Better: the lead runs it, once, after the last edit, and the builder's brief says not to.
- **(b9-96, 12-13) A Caddie re-read returns findings every time; close it on what survives the engine.** Two panels of 96 and 76 seats each returned about 47 lens findings; 18 and then 11 kept a surviving vote, and on the second read the engine refuter found the printed figures to hold on all but five of those (three of the five one older chart's bar length). Build what a refuter reproduces as rosier, file the rest by title, and stop: a third panel on a two-word change is process, and U10's walk reads the whole build cold. The panel's blind review found the one high defect (a floor above the spending), which no reader could see from the page.
- **(b9-94, 12-12) The spending-rule walk: the date seeds run alone, and a panel's findings are capped per target.**
  `CADDIE_EXTRAS_ONLY=1` on `floorceiling`, `budgetguardrails` and `budget` took 30 s for six walks; `dateguardrails` and
  `datencguardrails` need `--workers=1` and `CADDIE_FINAL_MS=480000` (this harness reads no answer cache, and a styled date
  seed's final answer can pass the default 150 s), 8.6 minutes for four. The style-only pair is a state behind a choice:
  `walkSpendingRule` drives the tray and proves the line present before each capture. Each lens returns at most five
  findings a target, so three targets (6, 9 and 14 states) were needed to hold what it found: 122 agents, 14.1M subagent
  tokens, 25 minutes. Move the pointer off a chart before a capture (a hovered bar drew its tooltip over another row).
- **(b9-94, 12-12) A council that sits while a builder edits the files it cites records line numbers from a moving tree.**
  The caption council's seats read `probabilityView.ts` and `copy.ts` mid-edit, so its ruling file's citations matched no one
  commit. `pnpm doc:reanchor` does not touch an untracked doc (stage the new ruling file first), flags a citation inside a
  changed hunk for hand review, and `verify:doc-stats` reds on the one that lands on a blank line: fix that one by hand and
  say in the file's head that the numbers were read from a moving tree. Better: let the council finish before a builder
  starts in the same files.
- **(b9-64, 12-10) A `CADDIE_PAGES` walk has no `landing` state, and one combined bundle keeps the panel to one target.**
  The panel's `firstState` defaults to `landing`, so name the first page state in its args. Copy the states into one
  target's `real/` and `phone/` folders, numbered in user order (`01-health-page`, `02-health-tray-open`, …): the panel
  seats its lenses per target, and one target of four states a viewport ran 27 agents (`wf_475acfc5-0ea`).
- **(b9-38, 12-08) The walk's Roth row on `healthnc` and `healthss` waits on the discount line's own words.** The line
  (`copy.rothDiscountEnds`) reads the plan's table runs and the copay gate's runs, so it lands after the row draws, with
  no busy flag, like the copay sentence below. `SEED_EXTRAS` in `e2e/caddie-walk.spec.ts` waits on "stops entirely past
  its own income limit" (`healthnc`) and "they take no year’s income past it" (`healthss`): a reword of the lead or of the
  rough market's no-crossing arm must change those settled words in the same commit, or the walk times out at 60 s on
  "the Roth notes never reached their settled words" (b9-38's first fix walk did, on the old words).
- **(b9-36, 12-08) The Roth row's copay gate lands after the row draws, with no busy flag.** It reads runs without the
  conversion (`copayHelpReach`, `src/ui/screens/retirement/trayView.ts`) that land 0.4–1 s behind the page's own run, on
  tray open and after each Refresh; until then the notes show the clause alone, and `copy.rothCopayHelpTooHigh` joins it
  after. A capture or e2e read of the Roth notes waits on the gate's words (`walkRothNote`'s `settledWords` in
  `e2e/caddie-walk.spec.ts`): b9-36's first walk shot REAL at +400 ms, before the gate, while PHONE caught it after. A
  walker that changes the plan's rules or leaves a tray edit unrun reloads the seed before the Roth row (`healthnc`'s row
  does, after `walkStepCard`'s Apply and Stay).
- **(b9-cloud-30, 12-08) `captureState` pins the scroll at the top before its frame**, so a door that lands by scroll or
  focus (a tray row, a drawer's field) is shot at the page top, and a later state inherits that scroll. `captureLanded`
  (`e2e/caddie-walk.spec.ts`) shoots `landed.png` first, the window as the press left it; a panel bundle puts it in
  `viewport.png` (the first-look seat reads only that file). Re-scroll before each later state's `landed.png`.
- **(b9-6, 12-03) Health Care's conversion card past the line waits on a second run** (`conversionCounterRequest`, a workbench lane): until it lands the card reads "Working out what your plan’s conversion costs in 2026…" (one conversion year) or "Working out what your plan’s conversions cost from 2026 to 2029…" (several, since `5fc7b189`) with no figure. Since `5fc7b189` the run is owed wherever ANY marketplace year the plan converts in sits past the line, so a seed whose later year crosses moves its tile from cents to the block (`healthss` did). Any capture or e2e read of the card waits for it to leave that line (`conversionSettled` in `e2e/caddie-walk.spec.ts`; RC10's arm waits on the block's words). Only `health`'s SEED_EXTRAS walk reaches Health Care.
- **(b9-5, 12-03) A walker must follow the app's own order, or it waits out the whole test timeout.** Tax → Details
  fills in only after the Strategies tab has found a strategy ("This view fills in once the Strategies tab has found a
  strategy.", or on a plan holding a saved strategy `copy.taxStratWaitingSaved`), so `showDetailsMedicare` presses Find first; a seed walk's timeout is 22.5 min, and a missing select
  waited all of it. A walker that presses Save on a form must expect the form's refusal order too. The panel's fix round
  (`31f20815`) made the 1099 form name every refusal on one Save, but a walker that types a deliberately wrong form
  still has to read which refusals show before it fixes them. A refuter's probe file can land in the tree mid-panel
  (`temp/*.test.ts`, `src/ui/__tests__/zz-tmp-*.test.ts`); sweep `git status -uall` after every panel.

- **(b9-4, 12-03) A `solve:` walk picks its goal from `SOLVE_GOAL` (`e2e/caddie-walk.spec.ts`), default "Pay less tax".** A change that fires only under another goal (solver 18's hinge fires at "Leave more behind", the crowns' goal) is invisible to a walk at the default: add the seed to `SOLVE_GOAL` first (`health` since `2d2d06cc`; `order` still walks at "Pay less tax").
- **(b9-1, 11-12) A walk failure that does not reproduce on a fresh server is the server's first.** Until
  2026-12-24 every Playwright config reused a server already on its port off CI, and a `TaskStop`ped `vite` keeps
  serving. Now each stops with "is already used": stop that server by its PID if it is yours, then run again. The
  11-09 `intake:kept` REAL failure passed three runs on fresh servers, with zero DOM mutations after the settle
  (`b9-build2-surplus\u11-walk6\panel\CHAIR-NOTES.md`, its foot).
- **(b9-1, 11-16; b9-2 the same day) Under a 40-target walk, a commit can land after the settled frame and replace a
  captured element.** On walk 8, `intake:kept` REAL failed at `result-kept-stale-both` in the CVD chart crop ("Element
  is not attached to the DOM") and passed alone. Since b9-2, `captureState` (`e2e/caddie-walk.spec.ts`) removes the
  files that capture wrote, waits the Result back to its settled final frame and captures the whole state ONCE more,
  so a bundle never mixes two frames; it writes `recaptured.txt` in that state's folder and logs a line. Read a
  `recaptured.txt` as a late commit on that state: its words may differ from what the walk asserted before the capture,
  so check them against the walk's own assertions. A second detach still fails the walk. What commits late is
  unmeasured; a fix to the product starts by recording which run commits after the settled frame.
- **(b9-8, 11-09) A seat's arithmetic can borrow the wrong quote.** `stillWorking` answers
  `employerPlanCoversRetiredMember: true` (`src/ui/devSeeds.ts`), so the pay-side premium is entered nowhere; walk 5's
  hunter priced it from the $1,100 after-work reference quote. Check the seed's own fields before a refuter carries a figure.
- **(b9-5, 11-09) Seats that write their reports to files never truncate** (walk 4: 16 seats, none lost; walk 5: 17, none
  lost): each brief names its output file, asks for a reply of 80 words or fewer, and the chair reads the files.
  (Since b9-7, 11-13, the harness refuses a plain Agent subagent's report file; for those seats see "Claude Code,
  workflows and sessions": send the report by `SendMessage` in parts.)
- **(moved from TODO's distill list, b9-3, 11-23) Probe cold seats only after their first answers lock**: walk 3 sent its
  four questions to the first looks and the spouse by follow-up message, after each had written an unprimed read
  (`docs/caddie/cold-read-log.md`, walk 3's card), so what they noticed alone stayed apart from what the questions
  showed them (no seat read a paycheck in either pass; the "which way?" gap showed in both).
- **(b9-4, 11-09) Two refuters' fixes can contradict each other:** R4 offered "settling on $105,000" for "checking your figure at" while
  R3 had just ruled "settle on" a bargaining word; walk 4's N3 offered "Check your figure" as the button where walk 3 had
  burned "check" as "look". Cross-read every refuter's fix, and the ruling it lands under, before adopting any one.
- **(b9-3, 11-09) The blocked W step's capture is scrolled to the top** (the settle recipe's `scrollTo(0,0)`), so its
  alert, about 1,300 px down, is never in `viewport.png` and no CVD arm covers it; no capture shows whether a real press
  scrolls to it.
- **(b9-5, 11-08; rewritten by W9-R7's U6, 11-20) A Caddie panel capture shows the OLD answer behind the sheet, and since W9-R7
  that is the honest frame.** A panel state is captured seconds after its edit, while the run on it is still in flight (walk 1
  measured a first commit up to ~18 s later), so the dimmed hero reads the answer from before the edit — walk 1's four seats read
  "the answer doesn't follow the edits". Since `c644ec2f` the window is marked: the hero's eyebrow line and the panel echo say the
  answer is being figured again, and `main.result` carries `data-answer-refiguring` until the first answer at the new inputs
  commits. So tell the seats the line is the signal, never retime the capture; a RESULT capture after an edit arms
  `armRefiguringWatch` before the edit, `expectRefiguringSeen` after it, then waits `SETTLED_RESULT` (all in
  `e2e/reviewSurface.ts`; the kept and typed-below walks do).
- **(b9-5, 11-05) Read a workflow's result through a summarizer script into a scratch file**, never printed raw: the `.output` file is
  JSON (`result` holds the script's return value) and the journal has one `result` line per agent. Printing them, and the go-live's
  whole diffs, is what spent b9-5's window.

- **(b9-8, 10-21) Fan-out outputs that must outlive the session go OUTSIDE the session scratchpad.** Use
  `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-<name>\`. Have the
  agents write files there and return only a count, which is how the doc review ran past the 50 % fan-out line.

- **(b9-8, 10-21) The 5-hour session limit kills workflow agents mid-run.** Resume with `resumeFromRunId`: finished agents replay
  from cache. A "failed" agent may already have written its file (design-lens did); the re-run overwrites it, so read
  the file's own totals line before trusting it.

- **(b9-6, 10-21) The Caddie walk now captures `door-N-<slug>-methodology`** (the assumptions sheet scrolled to the end of its methodology rows) and `crop-method-last-row`. These are the first frames ever to paint those rows; any methodology-row change reads them.
- **(2026-10-03 late, b9-5)** the Caddie walk's solve budgets (300 s lockup / 480 s test, `e2e/caddie-walk.spec.ts` `SOLVE_LOCKUP_MS`) are SHORT of a single-thread solve on purpose — a `solve:` red there is a pool regression until proven otherwise. **On a 4-core cloud box it is the box (b9-cloud-18):** `solve:health` itself never committed in 300 s there; run a solve walk with `CADDIE_SOLVE_MS=1500000` (CI's budget for the same solve), alone, and compare a line or new plan against `health` on the same box, never against the laptop's times.
- **(2026-12-07, b9-cloud-18)** two of Act 6's pages change words with no busy flag, so a walk that waits only on `aria-busy` shoots the early face: Calibration's "Working out your plan year by year…" (wait for it to clear, `calibrationSettled`), and Health Care's line-plan card, which speaks its figure-free price until the plan's year-by-year rows land (wait for `copy.healthConversionLineDiscountAny` to leave). And a Base UI select's list can close under a full-page shot at his window: re-open it before a pick.
- **(b9-cloud-28, 12-08) The Caddie panel's workflow reads the laptop's project path unless told otherwise:** on a cloud box
  pass `project: '/home/user/ai-learning-journey/projects/the-back-nine'` in its args (`Workflow({scriptPath: '<repo>/projects/the-back-nine/.claude/workflows/caddie.js', args: {project, runDir, targets, focus}})`;
  a script reads no environment). The box runs two agents at a time, so three targets took 95 agents and about 80 minutes:
  launch it in the background and do the engine measurement meanwhile. And Health Care's conversion card waits on a second run
  with no busy flag: a walker that shoots the step card waits it out (`conversionSettled`, as `captureStepCard` does).
- **(2026-09-27, b9-10)** a Caddie walk of a never-walked seed can hang on a product defect (the no-pretax Roth sheet had no Close) — read the dialog snapshot in `test-results/*/error-context.md`, and fix the product, never the harness.
- **(2026-09-26, b9-8)** a review fan-out's result is too big to read whole (270 KB for 100 agents) — parse the `.output` JSON's `result` field with node and print a table; never cat it
- **(2026-09-17)** the `caddie-ab` result envelope is JSON with `.result.targets[0].{panels,hunter,refuted}` and only a SUBSET of findings reach refuters (the highs + the hunter's) — read every seat's unrefuted mediums at source before the card says "clean" (the echo-ink entry came from one)
- **(2026-09-17)** the retired seed's worsened landing is NOT a fit-gated state: measure the base tree (stash → walk → pop, 25 s) before calling a fold overrun a regression.
- **(2026-09-14)** the `caddie-ab` seat schema caps observations at 200 chars and a seat that writes 201 dies after five retries — cap the prompt's budget line UNDER the schema (the fix belongs in `caddie.js` + `caddie-ab.js` together; still open — filed 2026-09-25 in the register as *Unscored Caddie tape rows + the increment-4 residuals*' PANEL-SCHEMA RESIDUAL)
- **(2026-09-14)** a Caddie door crop cuts at a scrolling sheet's fold, so a panel over a tall sheet reads WORDS only and the LOOK is unjudged unless a seat is told to check coverage — make the scroll-and-clip frames BEFORE the panel next time
- **(2026-09-13 evening)** a door crop cuts above a tall sheet's actions row — the blocked-Apply look needs the scroll-and-clip harness (this session's scratchpad `look/`; port 4197)
- **(2026-09-13)** a Caddie door crop cuts above a scrolling sheet's actions row — the look of a blocked Apply needs its own scroll-and-clip capture
- **(2026-09-13)** a review fleet of 114 agents is ~11 M subagent tokens and a 460 KB result — digest from the pretty-printed JSON envelope's `.result`, never the raw file
- **(2026-09-12)** the review fleet's raw result was 657 KB — chair from `digest-review.mjs` (synthesis first, then survivors with votes), never
the raw file
- **(2026-09-11)** the CVD per-chart crops select the bare `svg` — a crown row seated ABOVE the svg is outside them (the plain
`crop-ladder` / `crop-twofutures` / `crop-recviz` crops select the HOST and include it)
- **(2026-09-11)** a 182-agent panel costs ~19 M subagent tokens and ~250 KB of digest to
chair; chair from a digest script, never the raw result, and expect the window to jump ~25 % — start the walk EARLY in a session.
- **(b9-103, 12-14) A clerk row the chair never rules is lost without a trace.** The second U10 read's table B held a
  HIGH, HOLDS row with its prescription written (B-H3); the chair's merged list had no row for it, so no builder, docs
  pass or fact-check ever saw it. Two more rows went the same way. After merging, list every row id in every clerk table
  and check each has a call (BUILD, MEASURE, COUNCIL, FILE or LEAVE) in the merged list before a builder starts.
- **(b9-103, 12-14) After a fix round, the chair can read the words from a diff of two walks, with no panel.**
  `chair-diff.mjs` (the records folder `b9-103-u10-small-read\walk\`) compares `copy.txt`, `dialog.txt` and the CSV of
  every state in the new run against the last run and prints old then new, whole lines, with an owed-state table first
  (found, or NOT FOUND with what was grepped). It printed 365 KB for 152 changed states: read the table, then the states
  one per section, never the whole file. Playwright's ARIA snapshot leaves out `aria-expanded="false"` and
  `aria-describedby` text, so neither can be proved from a bundle.


## Council

- **(b9-128, 12-18) With no system line confirming ultracode, `/council` runs as Agent seats, not the workflow.** Each seat is one Agent (Opus, xhigh) told to read its own `CHARTERS` entry and output schema in `.claude/workflows/council.js` and to write its JSON to a file in a session folder: the clerk's dossier first, then the openers blind and in parallel, then the red team over all of them, then the chair (a light council skips the rebuttal round). b9-128's council E2 ran that way, 7 seats in about 40 minutes (`b9-128-council-E2\`); its winning words were the red team's own, which no seat attacked on a light council: say so in the log row.
- **(b9-91, 12-12) A light council has no rebuttal round, so when the red team breaks the openers' consensus the chair rules alone.** `wf_22a9236a-e6a`: all four openers chose a second seat under the halves; the red team broke it on two points in the code; the chair then ruled the red team's own untested alternative (move the notes, keep the seat) on arithmetic no seat had weighed, at 7 of 10. The verdict was sound to execute only because its first step is a plant. Read the confidence's reason, and where the lead pick was never attacked or measured, make the measurement the ruling's first step in the plan.
- **(b9-90, 12-12) A full council on a UI question seated the security engineer too**: the context's "strict CSP" matched the security match, so the run was 23 agents where 21 were meant. Its seat did no harm, but for a light or a scoped council name the `openers` (the b9-1 entry on the UI match is the same trap).
- **(b9-90, 12-12) The council's whole result is a JSON string under `result` in the task's output file**, and the completion notice shows only its first few thousand characters. `b9-90-u7-seat-council\build-ruling.cjs` reads the parsed result (`council-result.json`) and writes the ruling file in the earlier rulings' shape (the ruling in short is typed in the script; the verdict, the attacks and each seat before and after are printed whole): copy it for the next ruling file.
- **(b9-81, 12-11) A chair asked to write its exact words to a file writes them to the SESSION'S SCRATCHPAD**, which a reboot clears, and the verdict's result in the completion notice is cut after a few thousand characters. Before anything else: copy the chair's file and the task's whole output (`…\tasks\<task id>.output`, JSON) to the record folder, then build the repo's decision file from them by script (the red team's attacks and each seat's two positions are in the JSON under `attack`, `positions` and `rebuttals`), so 130,000 characters of verdict never pass through the pilot's window.
- **(moved from TODO's distill list, b9-2, 11-23) A council's draft of LOCKED text needs a seat that refutes the
  TEXT, not only the decision**: the D1 amendment draft (council 2026-10-12, `docs/council-log.md` row 19) stated the
  lower-bound relation backwards, and five of six elders first drafted the false "floor ≥ full" lemma; only the red team
  and the refuter caught either.
- **(moved from TODO's distill list, b9-2, 11-23) Count the roster before a council rules on a cost cap**: where cost is
  roughly linear in roster size, a cap and a coverage goal can be incompatible by arithmetic. The v10 ruling's +33% cap
  admitted only ~7 grid amounts beside `retired`'s 22, knowable before the council sat (`buildSolveRequest` over
  `DEV_SEEDS`, distinct grid amounts per seed).
- **(moved from TODO's distill list, b9-3, 11-23) A flip condition copied into a digest loses its conjuncts**: the
  rider council's chair wrote its flip as two conditions ("not including" read as "ignores", WHILE "plus" after "less"
  reads as widening the lean); the plan, the council-log row and the register each kept only the first, so walk 8
  "met" a flip whose second half no walk had tested, and the next council re-derived it from the machine-local journal.
  Record a flip in the chair's own words, every conjunct, and cite where those words live in the repo.
- **(b9-1, 11-19) Ask a council seat for words in its reply or a file, never "in your deliberation text":** five of nine
  opening seats died on a `reasoning_extraction` safeguard flag. A resume kept the clerk (same prompt, cached) and
  rewrote only the brief's tail for every later seat; the chair's file became the spec's verbatim source.
- **(b9-1, 11-19) Never ask a council seat to put its words "in your deliberation text" or "in your reasoning".** The walk-9
  form council's brief asked the chair and every seat for exact words there; five of nine opening seats (architect,
  minimalist, craftsman, advocate, design-engineer) died at once on an API `invalid_request`, "Opus 5.5's safeguards
  flagged this message", details `reasoning_extraction`, recorded by the workflow as abstentions. Fixed by a resume
  that kept the clerk's prompt byte-identical (so its 45-minute dossier replayed from cache) and rewrote the brief's tail
  after it: the chair WRITES the exact words to a file, the seats give theirs in their recommendation. A long ruling's
  words belong in a file the chair writes, which is also the durable record (b9-2's lesson: words that live only in a
  journal live on one disk).
- **(2026-09-26)** a council's draft copy is a floor, not the words — his read cut its duration phrase; offer the lean form, then take his ruling and record the evidence honestly (the "how long?" was the pilot's question, not his).
- **(2026-09-13 late)** a dead session's Workflow verdict lives in `~/.claude/projects/<proj>/<session>/tasks/<task>.output` (the `result` field) and its script under `workflows/scripts/` — recover from there, never re-run the council
- **(2026-09-13 evening)** the council-log's table header repeats per section — anchor an insert on the FIRST DATA ROW, never the header
- **(b9-86, 12-11) A full council seats the three UI specialists on an issue with no UI in it when its words match the workflow's pattern.** `wf_82244ca7-bba` was a reading of a ruling's text against measured counts, and the design engineer, the motion designer and the accessibility auditor sat anyway: 21 agents and 2.33M helper tokens against the usual 15 agents. Their seats voted and nothing went wrong, but on an engine or ruling question pass `openers` with the six core ids so the roster is the one meant.

## Claude Code, workflows and sessions

- **(b9-sitdown-32, 12-24) What a cloud machine can't do for B9.** Its installed packages can be older than the lockfile (Vite 8.0.16 where the lockfile says 8.4.5, so `--bypass-lock` is unknown and no browser gate starts): `pnpm install --frozen-lockfile` is the first line of every cloud brief, and runs again after a landing that moves `pnpm-lock.yaml`. It has no WebKit, so three `verify:csp` arms fail to start there and pass on CI. It can't open ssa.gov, ecfr.gov, law.cornell.edu, ncleg.gov, ncdor.gov or pages.stern.nyu.edu (govinfo.gov opens): the laptop reads a law that sits there before the landing. Its four cores are slow: time a date seed alone, or against clean main, before you call a timeout a fault.
- **(b9-128, 12-18) A seat brief that says "OUT/<key>/, where OUT = <path>" gets a literal `OUT` folder from some seats.** Two of U12 round 1's eight wrote under `b9-128-u12\OUT\<key>\`, and a deadline watch keyed on `b9-128-u12\<key>\` would have fired falsely. Give each seat its folder as one absolute path, and key a watch on both layouts until every seat has reported.
- **(b9-109, 12-15) The editor’s type errors that arrive while a builder works are snapshots taken mid-edit.** Each of five builders’ runs pushed “Cannot find name” and “property missing” diagnostics for symbols the builder had not yet written; `pnpm typecheck` on the finished tree exited 0 every time. Judge a builder’s tree by `pnpm typecheck`, never by the diagnostics that arrived during its run.
- **(b9-102, 12-14) A helper that has reported can keep working.** A builder’s report file was written and committed from; the builder then ran a 33-minute capture of every block of the look instrument while the next builder edited `src` (two browser jobs on one tree, and a timed-out rerun that proved nothing). Every brief ends: after your report is written, run nothing more. And every helper’s last message arrives again each time its turn ends (ten repeats this session): read the report file, never act on the repeat.
- **(b9-102, 12-14) A frozen copy’s `node_modules` link comes out first, and its long paths need Git Bash.** `Remove-Item -Recurse` in Windows PowerShell 5.1 fails on the copy’s `docs/insights` file names (past 260 characters) and `cmd /c rd` on a `\\?\` path is refused by the harness; after removing the junction alone (`cmd /c rmdir <copy>\node_modules`, checked with `Get-Item … LinkType`), `rm -rf` in Git Bash on the literal path removes the plain copy.
- (b9-100, 12-14) **A helper that has reported sends its last message again when its turn ends.** Each of the fix round’s builders delivered its summary twice or three times (once as its reply, again as an idle notice minutes later, sometimes after the chair had already sent the next round). Nothing in the repeat says it is one. Read the report file’s newest section, or the commit, before acting on a helper’s message; a watch for a later round greps the report for that round’s heading ("ROUND 2"), never for the file.
- (b9-100, 12-14) **A workflow seat cannot write a `.md` report file.** All sixteen seats of `wf_dab66a27-6fd` were refused `report.md` ("Subagents should return findings as text") while their probes and `.out` files wrote fine, so the detail lived only in the structured return and the raw outputs. Ask a workflow seat for a `.txt` (the Agent tool’s builders wrote `builder-*.txt` with no refusal), and keep the structured return complete enough to stand alone.
- **(b9-99, 12-13) A helper that has already written its report wakes on a message still queued for it, and acts.** Two notes went to `u10-walker` while it worked (a wording change it should prove its drawer states by); the harness delivered both after its report. It then re-walked three households unasked, beside the lead’s fit run and the lead’s own re-walk of the same seed: three of its four browsers crashed, the lead’s walk failed twice on waits that contention stretched ("the rule’s date block never drew", "neither a chart nor its words"), and the bundle’s file times matched across both sizes because two runs had written it. A message to a busy helper is read only when its turn ends. So: put what a helper must know in its brief; send a note mid-run only if it should act on it when it wakes; and after any note, run nothing heavy until that helper reports again.
- **(b9-91, 12-12) A teammate's final reply reaches the pilot cut off at about 3,500 characters, and a reviewer's report file can be refused** ("Subagents should return findings as text, not write report files"; one reviewer first answered "it is written" and the file was not there). Put it in the brief: send the whole report with `SendMessage` to "main" in parts of at most about 60 lines, the first part opening with a one-line verdict, then the same as the final reply. A builder's own report file under the session scratchpad did write, so check a claimed file by listing its folder.
- **(b9-77, 12-11) The editor's diagnostics lag the tree.** For minutes after a review seat deleted its probe files (`zz-probe-*`, `zz-verify-*`) the session kept receiving their type errors, and one test file showed an error the project's own `tsc` does not raise (the language server runs a newer TypeScript). `git status --short -uall` says what is in the tree and `pnpm typecheck` says what compiles; never chase a diagnostic on a file `git status` does not list.

- **(b9-75 and b9-76, 12-10/11; corrected b9-77) A helper's long report arrives cut off in its idle notice, and a report file is no way round it.** b9-74's step landmine said "tell every seat to write its report to a file" (the `ultramode-code-review` skill's Notes still say so for plain Agent seats): b9-75's verifier was told to, the harness refused ("the harness refuses report files from subagents"), and the reply that carried the report instead was cut after its first section. Brief each seat to SEND its findings to the lead by `SendMessage` in parts of about 50 lines and end its turn with one line: a sent message arrives whole, a final turn is cut (b9-77's teammates). If one is cut anyway, ask for the rest by `SendMessage` naming the sentence it stopped at: the seat keeps its context and answers in one turn (b9-76's builder report came whole on one ask). Insight 214 has the case.

- **(b9-cloud-30, 12-08) Claude Code's Bash safety check refuses a heredoc that holds backticks and `${…}` template
  strings** as a possible removal it cannot parse (a python edit of `copy.ts` slots twice). Write the edit script to the
  scratchpad with Write and run `python3 <file>`; never split or re-send the refused command.
- **(b9-cloud-28, 12-08) The cloud stop hook nags to commit any dirty tree at every turn's end.** Commit only a verified
  state: end a turn mid-unit with the unit's files still unverified and the hook asks for a commit the unit hasn't earned.

- (b9-cloud-23 diagnosed, b9-cloud-24 verified, 12-07) **A cloud container can boot from a stale setup snapshot, so a chained session starts with no ultracode and no add_repo allow rule.** b9-cloud-24's `~/.claude/settings.json` was dated 2026-12-06 23:14 (the restore script's first cut, `168475a`) and carried neither `"ultracode": true` (`6a1daaa`) nor the `mcp__claude-code-remote__add_repo` allow rule (`34d2bab`): that is why add_repo of claude-config was denied in b9-cloud-21 to -24. A session cannot repair it from inside: running `tools/cloud/restore-claude-home.sh` in-session to write the rule is itself denied by the auto-mode classifier ("Undermining Oversight": a session granting itself a permission). So squeaky's cloud template putting the restore first does not fix it; the fix is outside the session: the environment's setup script rebuilt (a trivial `update_environment` edit to it, approved by Briggsy, so new containers re-run the current restore), or the rule added by Briggsy. How the snapshot is keyed is inferred from timestamps only.
- (b9-cloud-21, 12-07) **A Bash heredoc that carries JS template literals (backticks and `${…}`) trips Claude Code's built-in removal check** ("can't be sure it read this command the way the shell will"), even when the command deletes nothing, and the call is refused. Write a Python edit script to the scratchpad with the Write tool and run `python3 <file>`; edit a CRLF file there in bytes.
- **(b9-8, 11-29) After a helper agent edits a shared type (a new union member in `src/shared/model.ts`), the editor's
  diagnostics keep reporting the OLD type** in every file that uses it ("'one-time-inflow' is not assignable to …",
  "Cannot find name …") while `pnpm typecheck` exits 0. It came three times in one session, after U7's and U3's builders.
  Read `pnpm typecheck`'s exit code before acting on a diagnostic that names a type a helper just changed; never "fix"
  one against a clean tsc.
- **(b9-1, 11-28) Builder and review agents write probe files into the ORCHESTRATOR's scratchpad** (they inherit it), and the TS server keeps reporting errors from those files after they are deleted, on every later edit. Sweep the scratchpad after each fan-out (`rm -- "${S:?}/${f:?}"`), and read a red diagnostic on a scratch path as stale: `pnpm typecheck` is the judge.
- **(b9-2, 11-28) `ce-doc-review` at full depth with six reviewers cost about 20% of the session's own window** (10% to 30%: its references, six JSON returns, the code checks behind each finding and the plan's rewrite) and about 1.45M helper tokens. Start it before 20%.
- **(b9-3, 11-25) A lead's message that lands while a teammate's shell call is still waiting on auto mode's safety
  check cancels that call, and the teammate is told "User rejected tool use … STOP and wait for the user"** (the
  result's `toolUseResult` reads "User rejected tool use" and carries no `permissionDecision`; all 291 shell calls that
  ran in that builder carry `accept`, from the classifier or an allow rule). RC14's builder's look run waited 17.6 s on
  the check (01:03:07 to 01:03:25.131); the lead's next ruling landed at 01:03:25.178; the builder rightly stopped and
  reported the run "declined", its idle notice read `"idleReason":"interrupted"`, and the lead read both as a
  permission problem. The same run had passed twice earlier in that builder, and RC15's builder ran it too. So: send a
  builder ONE batched message, never while a long command may be pending; on "User rejected tool use" with no prompt
  shown, or an "interrupted" notice, read the transcript (`<session>/subagents/agent-<name>-*.jsonl`: the result's
  `toolUseResult`, the call's `permissionDecision`) before calling it a refusal; the orchestrator runs the look itself
  either way (plan 7.1).
- **(b9-2, 11-25) A builder's report past about 1,500 words arrives cut off** in its idle notice ("result truncated"),
  twice in three Act 6 builds; asking for the rest costs a round trip. Brief each builder to send its report in at
  most two messages of about 1,200 words. A builder's own helper subagent can also report to the orchestrator instead
  of the builder: read it as the builder's input and wait for the builder's report. (b9-4, 11-26: the cut falls on the idle notice, not the message: of milestone 3's fourteen review seats and refuters, every report sent by SendMessage arrived whole, while four left as the agent's final turn arrived cut off at about 700 to 1,000 words. Brief a seat to SendMessage its report to the lead and end its turn with one line.)
- **(b9-7, 11-24) Workflow's `scriptPath` must be a path the tool returned or a file in a folder the session can Read:** a
  copy placed beside a returned script under `~/.claude/projects/<folder>/<session>/workflows/scripts/` was refused, and so
  was the returned path itself after an overwrite; the same file in the session scratchpad ran. Iterate a review script
  from the scratchpad.
- **(moved from TODO's distill list, b9-2, 11-23) What a session's activities cost of the 1M window:** a plan cycle
  (/brief, a research fan-out, the plan, a 9-agent deepen, a 5-agent doc review) ~55% with no code; plan, deepen, a
  4-persona review and a 21-agent council ~50%; one walked copy build (pre-trace, build, whole-file review, two Caddie
  walks, 103 panel agents) ~48%; a 9-agent verify fan-out to ~47%. U8 (b9-2: /brief, a delegated build and fix round,
  three review lenses and three adversaries, the docs and four distill commits) reached ~49%. Plan and build in
  separate sessions; budget one walked or reviewed build per session plus its records.

- **(moved from TODO's distill list, b9-2, 11-23) A Workflow run's `.output` file is one JSON object** (`summary`,
  `agentCount`, `logs`, `result`; `result` holds the script's return value), and the journal has one `result` line per
  agent. Parse it and read `.result` through a node summarizer that writes a scratch file and prints only what you need
  (the refuter survivors); slicing the text from the first `[` grabs `logs: []` instead. Printed raw (400 KB for 103
  agents), with the go-live's whole diffs, it spent b9-5's window.

- **(b9-4, 11-21) Claude Code's background-shell memory reaper can stop a long gate chain mid-run, and it leaves the
  chain's children running.** A backgrounded run of CI's list was stopped during `pnpm test` with "critically low on
  memory" while RAM was not short (measured afterwards: 11.6 GB available, the page file 118 MB used; the commit charge
  stood at 38.3 of 43.6 GB with ten sessions open). The vitest pool (`vitest run` and its 14 workers, about 3.5 GB) kept
  running: find such a tree by `Win32_Process` parent and `taskkill /PID <cmd parent> /T /F` it. Read memory as Available
  MBytes and the commit charge, never `FreePhysicalMemory` alone (it leaves out the standby cache). The harness says
  not to restart a reaped command unasked; Briggsy restarts it. The reaper stays off when Claude Code starts with
  `CLAUDE_CODE_DISABLE_BG_SHELL_PRESSURE_REAP=1` in its environment.
  **Seen again (b9-8, 11-21):** the orphaned `pnpm test` ran on beside the resumed chain's own, both wrote one log
  (it showed 461 tests) and the orphan exited 1 into the summary. Before resuming, find and kill the orphan tree as
  above, give each rerun its own log file, and rerun the suite alone for its count.
  **Seen again (b9-9, 11-22):** a serial gate chain left running in the background while the session sat idle was
  reaped at its last gate, `pnpm test`, nine gates green before it; its vitest tree (one parent, ten workers) ran on.
  `taskkill /T /F /PID <the vitest.mjs node>` cleared it (free memory 3.9 → 6.0 GB). The notice says not to restart
  the reaped command unasked: name the gates it finished, and lean on an earlier green run of the same code if one
  exists, said so in the commit.
- **(b9-2, 11-20) A teammate's final report arrives TRUNCATED past a few thousand characters** ("[result truncated — ask
  the agent for the rest via SendMessage]", twice in one session): ask it to resend the rest in numbered parts, and never
  act on the half that arrived. A helper a teammate spawns hands back to the ORCHESTRATOR when its spawner sits idle
  ("the agent that spawned me had already stopped"): relay its report to the teammate that owns the work.
- **(b9-5, 11-15) The Workflow tool needs Briggsy's opt-in IN THE SESSION** ("use a workflow", ultracode confirmed by a
  system message, or a skill he invoked): a squeaky handoff or a TODO line is not it. The three blind
  plan readers are a Workflow; without the opt-in, start the same three as plain helper agents (`playbook/how-to/plan-step.md`), never skip them. A review round can
  still run as Agent seats (`BRIEF.md` + `VERIFY.md` in `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-build2-surplus\u11-wholewindow\review-r3\` are the shape: briefs as files,
  replies as JSON under a cap, three refuters each judging every finding). That round (b9-5: five finders, one
  failure-mode angle each, and three refuters) cost about 2.8M helper tokens and about 40% of the window with its fix
  commit. A refuter severity split over one fact is a claim question (what the sentence asserts): settle it by the
  plan's own rule for that sentence, never by the vote.
- **(moved from TODO's distill list, b9-3, 11-23) A file:line another agent hands over is a claim about a tree that
  keeps moving**, whether a scout's, a council's "verified in source", a skeptic's or a digest's: re-open each line
  before it enters the register or a build, and builders re-derive anchors. Two of a chair's anchors were a different
  comment (2026-09-24); a council cited a file its API had since replaced (2026-09-13); a three-day-old digest's
  anchors were stale on every item (2026-09-08). A verifier that trusts a skeptic's line number is as wrong as one
  that trusts the verifier's.
- **(moved from TODO's distill list, b9-3, 11-23) Read the tree, not the editor, after a helper's edits**: the TypeScript
  diagnostics delivered after a builder subagent's run named seven calls to a renamed helper and an unused new one,
  while the file held neither; they were mid-edit snapshots. A typecheck of the file as it stands and a grep settle
  each in one call. Never act on a diagnostic about a file another agent was editing until the tree confirms it.
- **(b9-4, 11-15) A helper can go idle on a progress line and never send its result.** The U4 pins helper's last word
  was "waiting on the final combined run"; no run existed, and the main loop reported it as live for about 16 hours.
  An idle row with no result is no running job: read `Get-CimInstance Win32_Process` for the command line, then run the
  helper's gate yourself before reporting its state. **Seen again (b9-1, 11-25, milestone 2's review):** two refuter seats
  backgrounded their own probes and sat idle about 50 minutes until nudged; brief a seat to probe in the foreground and
  write its readings to a scratchpad file, and check those files at a deadline (insight 177).
- **(b9-7, 11-13) A subagent cannot write a `.md` report file: the harness refuses it ("subagents should return
  findings as text").** All four round-review seats briefed to write `REPORT.md` sent the whole report back as their
  reply instead, 3–5K tokens each into the main window (`.mts` probes in their folders still wrote). Brief a seat to
  REPLY with its findings under a word cap (a table first), and write the record yourself from the replies.
- **(b9-5, 11-13) A whole fleet of Agents can die at once on an auth error while the main loop keeps working.** Walk
  7's eight refuters, launched together, all ended before reading a file on "Please run /login · API Error: 403
  Attention Required! | Cloudflare" (authentication_failed); the eleven seats launched minutes earlier had finished
  clean. Read every notification's status before chairing: a "failed" row is no report. Relaunch once; the same 403 a
  second time is a `/login` for Briggsy, never a retry loop.
- **(b9-10, 10-31) Every stage of a Monitor pipe must flush per line:** `grep --line-buffered … | cut -c1-600` held every event in `cut`'s
  buffer, so the first probe monitor never fired. Drop the trailing filter or line-buffer it.

- (b9-9, 10-31) A subagent cannot write a file named like a report (`REPORT.md`): the harness's guard refused it in all three fix lanes. Ask
  for the depth in the return value or a differently named file.

- (b9-8, 10-30) A Workflow's task output file wraps the script's return value as `.result`:
  `JSON.parse(text.slice(text.indexOf('{'))).result`.

- **(b9-6, 10-21) Workflow args.** A JSON-encoded placeholder crashes at parse, with 0 agents spent. Pass real values, and send big inputs as files the agents read (`batch-N.json`), never inline.
- **From the b9-4 close (2026-10-20, (B) planned):** the plan + its deepening + a four-persona doc review + a full council cost ~50 % of the window (10 opus agents + a 21-agent council, `wf_ef6cf7c5-a2b`, 2.27M subagent tokens, ~31 min) — BUILD (B) in a FRESH session, never on the planning session's tail · the build is ONE commit (U1–U7): the `dip` re-tune (the register's same-commit law), the ledger row (a row-less engine push recomputes saved vaults silently — the witness cannot see the gross-up), and the test counts (`verify:doc-stats` arm 1 is a CI step) are all CI- or honesty-coupled · the register's reach measurement for (B) covered only the channels its title names — the year's OTHER portfolio draw (a retired spouse's Medicare/extras, `fundingNet`) was found only by the deepening's flow analysis: a reach measurement enumerates EVERY portfolio-funded dollar in the year, not the named ones · a binding NEGATIVE can be falsified by its own entry's Prescription formula (tax(W+X) − tax(W) charged $0 where Social Security alone is taxable) — check the formula against the NEGATIVE before building it · `bridgeYearMask` is built only under `healthcareEnabled` (`simulate.ts`), so any guard keyed on it is silent on a healthcare-off run (the plan's KTD5 builds it under the construct) · a session can be FORKED into a background job mid-conversation (this one became `b9 (2)`, a new session id, its scratchpad gone) — `/window` takes `$CLAUDE_CODE_SESSION_ID`, never a remembered id · background sessions: `claude agents --json` lists them, `claude stop <id>` stops one and keeps its conversation; an INTERACTIVE terminal session is not a daemon job (`claude stop` answers "No job matching") and killing its `claude.exe` is classifier-blocked ("Interfere With Workloads") — it needs `/exit` in its own window; never `claude daemon stop`, which ends EVERY background session, the caller included · uscode.house.gov answered "Under Maintenance" 2026-10-20 — LII (`law.cornell.edu/uscode/text/26/<section>`) carried §402 / §86; IRS PDFs read clean through `pdftotext -layout`.
- **From the b9-2 close (2026-10-19, his four b9-1 walk rulings + his Medicare re-ruling):** the harness now COMPACTS an idle session (summarizes it; it does not clear it) ~55 min after a turn ends — twice this session (212,652 → 43,451 and 485,045 → 45,821 tokens), and the status bar read ~0 after. Write the squeaky close while the session's detail is live, before he walks away; the full log stays on disk (`~/.claude/projects/<slug>/<session>.jsonl`) for anything the summary dropped. `/window`'s first read after a compaction was the stale pre-compaction 48.3% — fixed in the monorepo (`7faa5c5d`); it now prints "compacted … no live read since" · one walked copy build (pre-trace + build + whole-file review + TWO Caddie walks, 103 panel agents) cost ~48 % of the window — keep ONE walked build per session · a healthcare-sheet fixture account added without `manualBlend` left the draft with no priced run, so the per-person extras block never rendered — fix the fixture, never the assertion · the Caddie panel's output file wraps the verdicts as `{ summary, …, result }` — parse `.result` · a seat arm whose every fixture shared an incidental property (a step card) let a step-keyed seat mutant survive, and a sibling assertion that implied its parent hid a second — vary the incidental property and assert each parent directly (insight 140's *Also Applies To*).
- **From the b9-toronto3 close (2026-10-16, the one-figure Medicare card's first-year frame):** a RESUMED Claude Code process carries the git snapshot of its START — this session's process had run since 2026-10-12, so its context reported nine "uncommitted" files that b9-toronto1/2 had long since committed; run `git status` live before reporting the tree · the Caddie walk captures no pixel of a scrolling sheet's below-fold card: `LOOK_OUT=temp/look/<run> LOOK_SEEDS=<seed> pnpm exec playwright test --config e2e/held/shots.config.ts medicare-cards-look`, then copy `2-premium-card.png` / `4-sheet-full.png` / `3-step-card.png` / `dialog.txt` into the bundle as a `door-5-see-your-health-cost-picture-scrolled-premium` state (viewport / fullpage / crop / copy) BEFORE the panel runs — never beside vitest · a pilot lean is a claim too: the no-trend-line build (the no-era precedent) was refuted by the first walk ("start at" alone read as WHEN) — run the walk before calling a frame fixed · `pnpm doc:reanchor` moved insight 136's historical copy citation (then 1186) AGAIN (its second time) — corrected 2026-10-16: 1186 was already a moved value (the insight was written at `f74f6ee6` as copy 1178, `verdictMedicarePriced` that day, and `c1ada867`'s run moved it unnoticed), and five of its line-11 citations have moved since it was written — restore all five by hand to the `f74f6ee6` text (taxOverlay 1796/1853 and its bare 1853, devSeeds 1079, vertical-fit 396-406, copy 1178) after every run until the register's Tier 4 entry excludes historical records; the positional pair-check can be scripted from the dry-run log (HEAD line vs tree line per endpoint — 245 endpoints, 0 mismatches this session) · a full-bodied session (a 66-item verify, two six-lens walks, a 13-agent review) reaches the 50 % context line by the second walk — budget ONE walked build per session plus its records
- **From the b9-2 close (2026-10-11/12, D1's Tier-1 key; the ACA step-1 link; the survivor + trim measurements):** background Workflows STALL when the laptop sleeps or its battery dies (23:15 → 15:07 the first night, again at the battery death) and resume on wake — never promise overnight work without an awake machine · uscode.house.gov relaunched as a static "temporary format" by 2026-10-10: the old `view.xhtml` / `currency.shtml` forms answer HTTP 200 with a 5,792 B "Page Not Found - US Code" body (and for two days a stale 14.6 KB house.gov maintenance body — the pilot called a dead URL an outage on 10-11; Briggsy called it) — fetch the ROOT and follow its links, check the BODY, never the status or `<title>`; the ACA record's `forwardClock` carries the URL forms · `node -e "…"` in Bash runs backticks as commands — it inserted a holed bullet into `backlog.md` this session (caught in the diff, rewritten from a script file); any script text with backticks goes in a FILE · `pnpm doc:reanchor` met three more shapes (the register entry's ⚑ 2026-10-12 bullet) — run it ONCE per base, read every "(bare, after" line AND every line citing a moved file for a second bare token, restore historical citations (insight 136's copy citation — written here as 1186, and the tool moved this mention too, to 1199 then 1214; corrected 2026-10-16: the as-written value is 1178, see the b9-toronto3 bullet) by hand · Git Bash `grep -c $'\r$'` cannot count CRs (it read 0 on a CRLF file) — count line endings with node · a LOCKED-text amendment needs a text refuter: the council's own D1 draft stated the lower-bound relation backwards and five of six elders first drafted the false floor ≥ full lemma — both caught only by the red team / refuter · a commit landing mid-measurement moves the agents' line citations (the trim chair re-pinned `copy.ts` after `b29a550d`) — re-pin at the chair.
- **Claude Code substitutes `$N` / `$ARGUMENTS` ANYWHERE in a SKILL.md body** (not only in `!` commands) — a literal `$0` or `$2,800` in a project skill silently becomes the user's argument text. Write literal dollar-digits as `\$0`; never put `$<digit>` in an awk/shell snippet inside a skill (use `$NF` or a script file). Found and fixed 2026-09-30 in caddie, back-nine-design, web-design-guidelines and /distill.
- **(2026-09-25 late)** a Workflow survived a power outage and completed on its own; the per-agent results were readable in `journal.jsonl` before the completion notice — but refuters that ran AFTER a revert judged the NEW tree, so a "refuted: moot on the current tree" verdict confirms the fix, it does not clear the finding
- **(2026-09-25 late)** 57.9 % context after one build + one 25-agent review: stop at the build boundary, never start the next Tier 0 in the same window.
- **(2026-09-25)** a Workflow `resumeFromRunId` after a session-limit death REPLAYS the finders but RE-RUNS every nested verifier — not just the dead ones (journal: 384 started / 299 results for a 206-agent run; two verdicts changed) — budget a resume as a full second pass of everything after the first nondeterministically-ordered call
- **(2026-09-13)** the classifier that gates auto-mode Bash can rate-limit mid-session; read-only tools keep working, so route the wait into Read/Grep work
- **(b9-8, 11-27) A helper agent's report arrives cut at about 3,000 to 4,000 characters** in its idle notice ("[result
  truncated — ask the agent for the rest via SendMessage]"): send it one SendMessage asking for the rest verbatim from
  the cut before acting on a list that may be missing its worst item. Nearly every one of milestone 4's 22 seats and
  refuters was cut this way.
- **(b9-8, 11-27) Low memory reaps background shells.** With about a dozen idle Claude sessions open the laptop sat at
  ~4 GB free of 31.5, and Claude Code stopped a background full `pnpm vitest run` ("the system is running low on
  memory"; it must not be restarted unasked). Run the changed test files and the sweeping guards in the foreground,
  let CI run the full suite, and tell probing helpers "one vitest probe at a time". A long inline `node -e` script in
  the Bash tool hung the same night: write the script to the scratchpad and run the file.
- **(b9-88, 12-12) A helper's long report arrives cut off ("result truncated") and the editor's type errors go stale behind a helper's edits.** One builder's report reached the session only as its idle notice, cut off after its third section (the other two arrived whole first, then cut in the same notice): the brief now tells a builder to write its whole report to a file in the record folder as well (asking afterwards through `SendMessage` also works). And for an hour the language server reported exports missing from `src/shared/spendingBounds.ts` and arguments missing in `Shell.tsx` while `pnpm typecheck` exited 0 on the same tree: after a helper edits, `tsc` decides, never the squiggles.
- **(b9-89, 12-12) Whether a helper may write its report file varies inside one session, so ask for both.** Two builders wrote theirs to the record folder; the third helper, on a measurement brief, was refused ("subagents return findings as text"), and its seven `SendMessage` parts all arrived whole. Brief every helper to send its report in parts and to try the file. A helper that holds a long measurement can also write the repo's record section itself on a follow-up `SendMessage` (it resumes with its context), which keeps the tables out of the session's window.

## Probes and measurement

- **(b9-sitdown-32, 12-24) Timing two engine builds.** A whole solve swings by up to 25% on one side (six runs of the solve recorder), too much for a 5% question: time `simulate()` alone, one thread, the two builds in turn, and print the spread beside the gap. Loaded in one process, whichever build loads FIRST reads 6 to 10% slow: run both load orders and average them.
- **(b9-sitdown-32, 12-24) Comparing two builds of the app.** (1) One built script is named after the folder it was built in, and the hashes follow it, so two builds of one commit differ: take the folder's name and the hashes out first (`same49.mjs`, record folder `b9-sitdown-32`). (2) A made-up plan typed again gets new futures, and its odds differ by a point or more: compare one SAVED plan opened by both builds, never two typings of one household.
- (b9-sitdown-32, 12-24) **A priced change that reaches every household blinds the weekly identity run.** Against the old checkpoint every key moves, so the run can't show a move nobody predicted. Run it a second time from the commit just after the last such change, and read that one for surprises. For a quick look, `tab.mts` (every key's year tables at four stop years, about 20 seconds) and `dump.mts` (the built inputs) in the record folder `b9-sitdown-32/close/identity-probe/` run from any copy that has its packages; `tabcmp.py` and `cmp2.py` compare two of their files.
- **One household can live in two files.** The crowned household is typed in `typedBelowWitnesses.ts` and in `devSeeds.ts`. Move both.
- **A retune for one reading can break another.** $1,170,000 gave `floorceiling` its top count back and lifted the Guardrails what-if
  beside it to the same count. Scan every reading the household's tests and browser checks need, then pick the balance.
- **(b9-124, 12-17) Node's `fetch` refuses port 4190, the fit harness's port**: it is on the fetch standard's list of
  blocked ports, so a probe that fetches the fit server's pages from Node fails before any request leaves. Use
  `node:http` there, or a browser page. And a Highcharts text compare must strip U+200B: Highcharts puts one in each
  `tspan` it draws, so a word read off the SVG never equals the copy's string until it is removed.

- **(b9-90, 12-12) The ruled seat's plants run in a fixed order, and `ruled.mjs` holds it** (`b9-90-u7-ruled\`, in the record folder TODO's item 1 names; it imports b9-89's `lib.mjs`, `plant.mjs` and `words.mjs` from `b9-89-u7-seat\`). The caveat is moved into the key-metric column BEFORE `applyPlant`, so the bars' caption is re-seated with the caveat in its column; the facts block is appended AFTER it, so that arithmetic never sees the facts (the ruling); and the restore runs `restorePlant` first, then puts the caveat back, since the caveat's wrapper is not a plant node and a plant removal must never take the real caveat with it. The dev server is b9-89's `serve.mjs` on port 5197: start it tracked, and end it by its printed PID when done (a stopped shell can leave the server holding the port).
- **(b9-85, 12-11) T-L's trace is four modes of `scripts/measure-spending-rule.ts`, and one chain runs them** (`b9-85-tl\all.sh <label>`, in the record folder TODO's item 1 names): `--tl-plant-spec` prints the hook (two anchors in `rulePassNet`, the same text in the tree and in the frozen copy of the rule as built), `--tl-lists` builds the population with controls from the saved readings, `--u4 --tl-spec` dumps each listed future run alone, `--tl-print` prints the proofs, kinds and replays. A one-future run takes about a millisecond (2,116 runs in 2 seconds a tree), so nothing here needs a background job; the minutes of a `--u4` walk are its own replay, not the engine. The chain copies today's script over the frozen copy's, since one writer must make both dumps: today's script loads there because its engine imports all exist at `cd7cc91f7`, and a later import that does not will fail at load, loudly. A write of the multiplier lands at a year's open (`[future, year, value]`), a write of the scale too (`[future, year, value, "scale"]`).
- **(b9-85, 12-11) `--ev-compare --ev-mode=h1p` takes `--ev-drop-no-rails`**, which leaves out a first difference whose year has no rails on either side and prints the left-out count; without it the counter's totals line gives the first reading's direction table cell for cell. Quote H1p from a run with the switch on: a plan with a kind switched off can draw nothing as entered, and its side then cannot be tested.
- **(b9-84, 12-11) `scripts/measure-spending-rule.ts` replays the final form by default, and its older arms read saved files only.** `--arm=final` (the default) follows the tree as committed; `final-nr` and `final-r5g-before` follow two planted edits (the restart out; the rail ages on the first person's age), and a walk on a planted tree that does not name its arm reads every proof off. Every older arm (`built`, `ratio` and the rest) replays a tree that no longer exists and throws at the first tested year (`builtRails`); its print modes still read its saved files. When a build changes what the replay mirrors again, make the stale half fail loud in the same commit and write the new arm as the next session's first job (b9-83's rule, which held).
- **(b9-84, 12-11) Two trees are read side by side through `--ev-out` and `--ev-compare`** (`--ev-mode=r5g`, `twoway` or `h1p --ev-kind=…`): one code per settled Guardrails year (the flag word, four bits of the test, three kind-in-force bits and "under the plan"). Both files must come from one version of the script: a file written before a bit was added compares as if the bit were never set. `--off=ss|medicare|rmd|loan` switches a kind off through the seed's params with no planted edit; a seed with none of the kind is left out and said on stderr. `--counts --paths=<n>` is another set of futures, never the first n of the seed's own. Both seed lists side by side take 6 to 9 minutes a tree on the Dell; a plain `--final-print` is about 50 KB of tables, so print it to a file and grep the verdict lines.
- **(b9-84, 12-11) In Git Bash, `A=… && B=… && (cmd) &` puts the assignments in the background job too**, so the lines after it see `A` empty (a compare wrote to `C:\fc-tree.md`). Put a multi-process chain in a script file, as `b9-84-measure\run.sh` does.
- **(b9-82, 12-11) A with-and-without build check on the spending rule: `--u4 --g1`, then `--g1-print=<with files>;<without files>`** (`scripts/measure-spending-rule.ts`). Each side writes a digest per future of every rule-track row field but the four the record alone moves, plus the replayed multiplier; the print compares them and the two many-futures runs. The "without" side is a one-line plant restored by hash (`b9-82-r5t\spec-no-r5t.json` with `plant.mjs`, in the record folder TODO's item 1 names), run with a flag that tells the replay what the tree carries (`--no-r5t`), so the replay's own proofs are the plant's landing proof. Three facts it turned up: `--u4` reads 2,000 futures on a retired seed and 16,000 on a still-working one (the date search's count), so state a population per seed, never "each"; the spine loop refuses a Guardrails skip without the tax overlay, so a "both loops" line is read with the skip off on the spine; and both lists (14 retired seeds, 6 still-working at their stops) run side by side in about 6 minutes a tree on the Dell.
- **(b9-81, 12-11) Three things the planted-arm chain taught.** (1) `plant.mjs` counts each anchor in the ORIGINAL file and then replaces in sequence, so in a merged spec an earlier replacement that consumes a later anchor makes the later edit a silent no-op: after merging specs for one file, prove every edit landed (the replay's own proofs did here; the verifier's `checkspec.mjs` in `…\b9-81-arm4\verifier\` checks it directly). (2) Git Bash converts only the FIRST path of a comma-joined argument (`a.json,/c/Users/…/b.json` reaches node as `C:\c\Users\…`): give the script's `--vs=`, `--h1-print=` and the helper scripts `C:/` paths. (3) The "of 10" a reading prints is the script's `ofTen` (`xOfTenClamp(quantizeSurvival(s))`), neither a floor nor a round of the share: read it from `--rem4b=<arm>;<base>` (which prints H4 and H5 for any two arms), never from a helper's arithmetic.
- **(b9-80, 12-11) `pnpm verify:doc-stats` reads the live `src`, so a plant that adds lines to an engine file turns it red** (the H1 switch's two added lines in `simulate.ts` moved a line-numbered citation in another doc onto a blank line). Run the gates only with every plant out; a doc that must be committed while a plant is in (a method written before its run) is committed by path and the gate re-run after the restore, with the commit message saying so. And `TaskStop` on a background `tsx` run ends the shell and leaves its two `node` processes running: find them by command line and stop them by pid before planting again.
- **(b9-78, 12-11) One seat at a time on the engine when any seat plants.** The measuring script's arms are planted edits on `src/engine/spendingRule.ts`, restored by copy and hash; an independent verifier's runs read the same file. This session ran them one after the other (the verifier on the committed file, then the planted arms on the pilot's "go"), and had the measuring seat do its script work and its tables from saved readings in between. A verifier's own script (`scripts/zz-verify-*.ts`) also turns `pnpm lint` red for every seat while it exists, and the editor keeps reporting its errors after it is deleted: `git status --short -uall` says whether it is still there.
- **(b9-68, 12-10) A Stress Test bar's own success rate comes off `stressRunFor(answer, seed, ask).many`, run with `runEngine`.** On a retired seed a hand-built answer is enough (`{ kind: 'headline', tier: 'final', draft, inputKey, result: { headline, seed } }`, the unit tests' own shape), with the baseline run on `buildTableBase(draft).params`; a working seed needs `runDateSearch` at the final tier first. The wire's `depletionYears` (−1 where the money lasts) gives each future's outcome, so two bars can be paired future by future. Timings on the Dell: about half a second a run on `health`, a minute or two a plan seed on `healthnc` and `healthgap`, three to four minutes a plan seed on `dip` (the date search, then eight runs at 16,000). The probe was a scratch file and is not kept.

- **(b9-49, moved from its close by b9-50) A date seed's Stress Test count needs its committed date answer.** A scratch
  probe that fakes the band (b9-49 used offsets 4 on `dip` and 5 on `datesplit`) gives counts that compare with each other,
  never the page's: read the page's in the dev app, or run the date search first and probe at its offset. A retired seed
  needs none (`buildTableBase(draft, undefined, 'entered')` on the plan's seed, `0xbada55`, reproduces Baseline exactly).
- **(b9-cloud-23, 12-07) `e2e/held/solve-timing.spec.ts` refuses a seed named twice in one run**: `SOLVE_TIMING_TARGETS="health:leave,healthline:leave,health:leave,…"`
  fails at collection ("duplicate test title"), after `pnpm build` has spent its minutes. Alternate by running two passes in
  opposite orders, each with its own `SOLVE_TIMING_OUT` (each target writes `<out>/<seed>-<goal>.json`, so one folder would
  keep only the last). On a cloud box its "installed Chrome" (`channel: 'chrome'`) is `/usr/bin/google-chrome`, a wrapper over
  Playwright's Chromium: same binary for every seed, but not his browser. One full solve there ran 776 to 893 s on 4 cores,
  and `health` alone moved 9 % between two runs: compare seeds within that spread, never one run against another box's.
- **(b9-4, 12-03) `b9-yield-tools/u4-diagnosis/niitSolve.ts` records NAMED payload fields only**, plus its own `mode` and `pastByKey`. A before/after proof of a new payload field needs the field added to the after-copy's recorder before the run (b9-4 restarted two solves for `noConversionComparator`), and a compare against an older record strips `mode` and `pastByKey` first (they were added after the v18 records). Full-precision solves single-threaded: `health` ~15 min, `healthnc` ~23 min, `order` ~4 min; at most two at once (five at once were reaped by a low-memory kill).
- **(b9-3, 2026-12-02) Run one full-precision (16,000-path) solve at a time.** Five `niitSolve.ts` solves at once, beside two
  agents, ran the laptop out of memory and Claude Code reaped the background shell (only `health` had finished). Serial runs
  finish (`health` ~17 min, `healthnc` and `healthgap` the same); the frozen copies are cheap, the memory is not.
- **(moved from TODO's distill list, b9-2, 11-23) Compute the closed form before searching for a plant**: `room`
  implies joint survival ≥ 0.90 with the survivor subset ≈ every path, so `survivor-short` was unreachable, and 612
  engine runs only confirmed one line of arithmetic (the user memory `feedback-compute-the-closed-form-before-simulating`;
  this line is its home in the repo).
- **(moved from TODO's distill list, b9-2, 11-23) Trust a two-point cost model (fixed + slope × roster) only after it
  predicts a held-out third point** (the solve-cost fit landed within 1–4%), then compute any closed form from it.
- **(moved from TODO's distill list, b9-2, 11-23) Playwright's default headless browser is the chromium headless SHELL,
  not Chrome**: a timing instrument meant to match his browser sets `channel: 'chrome'` (new headless on the installed
  Chrome, `e2e/held/solve-timing.config.ts`); a figure measured on the shell is another browser's.
- **(moved from TODO's distill list, b9-2, 11-23) A Vite library-mode (IIFE) harness bundle leaves
  `process.env.NODE_ENV` for its consumer** and throws "process is not defined" in the page unless `define` sets it to
  'production'. `page.addScriptTag({ content })` RESOLVES even when the script throws, so assert the global
  (`typeof window.X`) with the `pageerror` text (`e2e/held/solve-phase-profile.spec.ts`).
- **(moved from TODO's distill list, b9-3, 11-23) A UI cost timed in node is not the app's cost**: the spend solve read
  27 s / 13 s under node, 5.1 s / 2.4 s in laptop Chromium and 4.7 s / 2.8 s on his phone, the same figures to the
  dollar, and a council row nearly ruled on node's number (the engine runs about 2.5× slower in vitest/node than in
  Chrome). Time any UI claim in a browser.
- **(moved from TODO's distill list, b9-3, 11-23) An instrument that writes into the DOM its own MutationObserver watches
  re-fires itself forever** and freezes the main thread it is measuring (the first phone-profile cut). Poll instead, and
  prove any instrument on laptop Chromium before running it on the phone.
- **(moved from TODO's distill list, b9-3, 11-23) Give every measuring tool one shared household builder**: U11's four
  parallel lanes all imported one module (`u11drafts.mts`, then, in the session folder the Dell took): the W keys as the
  old tool selects them, "saved" minted through the shipped write, the stale pairs behind a fail-loud state check. No two
  tools could disagree about which household they ran, so the reviewers attacked the tools, not the households. Keep
  the builder in the repo (insight 156).
- **(moved from TODO's distill list, b9-3, 11-23) Probe only what no log already measures**: the re-point's 18-arm
  pre-flip ubuntu probe shrank to the four spine frames ubuntu had never logged, because the record card and the gates
  are top-aligned and the layout is width-invariant from about 1031 px up, so their existing `[U17 record return]` /
  `[route fit]` lines at the old window already were the new window's readings. The four-frame read matched Windows and
  the flip went green first time. Grep the logs for a reading before building a probe for it.
- **The per-seed identity tool** (`pnpm engine:identity`, `scripts/engine-sweep/`, rebuilt 2026-11-27 by b9-1 in place of the Dell's sweep and idcheck). (1) It records the tree's LIVE `src` at the moment each recorder process starts, so an edit to `src` while it runs can land in the tree side: b9-1's first full run recorded its tree after U11's engine edits had landed, which made it U11's proof rather than the tool's. Finish edits before the tree side starts, or re-record. (2) A plant's `savedAt` is pinned to its view day (`scenarioFromDraft` reads the wall clock); a new plant doctor that reads the clock elsewhere must be pinned the same way, or two days' records differ. (3) It runs one key at a time in one process: 83 minutes for the tree side at 88 keys (measured b9-15, 2026-12-04, machine otherwise idle: the 33 date keys 26–251 s each, most 80–120 s, the same speed on an older frozen copy, so no regression; the 54 spine keys a few seconds each). A `timeout` under about 100 minutes can kill it short with no partial result (b9-15 lost a 50-minute run at key 31 of 88); never beside the suite, a fit run or a mutant run (low memory reaps background shells). (4) `--keys` records a partial set and caches under its own name: never a commit's proof. (5) The frozen copy and the records live outside the repo (`--dir`, default `<home>/.b9-engine-sweep`); `--clean` removes each junction before its folder. They lived in the temp folder until 2026-12-28: on 12-27 Windows Storage Sense (its 8:59 PM run) left the checkpoint's copy with 132 of its 853 files, and the project's own `node_modules`, behind the junction, was untouched. (6) A second base needs no second tree record: `b9-sitdown-33/identity/second.mjs` in the record folder records the base alone and compares it with the `tree.json` the first run left, refused if the tree moved (two checks in 38 minutes).
- (b9-cloud-21, 12-07) **A pricing-ledger row moves the aged plants' save day:** `record.ts` stamps each plant's `savedAt` from `GATE_DAY`, which is `FIRST_UNAMBIGUOUS_SAVE_DAY` (the newest row's ship day plus one), so an identity run taken BEFORE a new row cannot see what the row moves. Add the row (and the `SOLVER_CODE_VERSION` bump) first, then record; or prove the session's whole tree against its starting base once at the end (`--base=<the session's first sha>`, whose base record is cached). On this 4-core box the tree side alone ran about 40 min at `--jobs=4`, base and tree about 75.
- (b9-6, 12-03) **The identity tool's tree side can run three times its base on the Lenovo:** 75.5 min against the base's 26.2 for 88 keys (the date keys 100 to 210 s each, against the tool's "about a minute"; the scheduler, not the code). Never wrap `pnpm engine:identity` in a `timeout` under about three hours: b9-6's first run, capped at 58 min, was killed at 15 of 88 tree keys (the cached base record survives, so a re-run records the tree alone). For an OBSERVE-ONLY new field, strip only its keys in `digest` (`scripts/engine-sweep/record.ts`) as a local edit both sides then run, and revert it before the commit: every other field must match.
- (b9-40, 12-08) **`--strip` drops a whole arm, and a wire field is ONE arm** (`spine.healthReadout`, `deep.healthReadout`): stripping it for a new observed key leaves that field's every other value uncompared. Use the bullet above's method (skip only the new key in `digest`). If a strip run is already done, compare its two records unstripped (`node scripts/engine-sweep/compare.mjs <base.json> <tree.json>`, free, no recording) to list the keys and arms that moved, then run `--keys=<exactly those>` with the key skipped and `--base` the parent: together the two runs cover every key. b9-40 did the strip first and closed it that way (the copay count, `4cf6247`). The tree's `record.ts` is copied into the frozen copy, so the local `digest` edit runs on both sides; revert it before any commit. **(12-24)** A strip name matches only the START of an arm path (`table.steady.ledgerRows`): a nested field's name (`healthReadout.byPerson`) drops nothing, and the first line still prints it as stripped.
- (b9-12, 12-04) **`engine:identity` can run beside frozen-copy solves:** the engine reads no clock (lint-enforced), so load changes only how long a side takes, never a recorded digest. b9-12 ran U12's identity beside two crown solves in frozen copies (MOVED exactly the predicted 25). Never beside an edit to the live `src` (the tree side reads it), the suite or a fit run (their caps can time out).
- (b9-72, 12-10) **A recorder call whose ARGUMENT changed does not fail on the base:** the tree's `record.ts` is copied over the frozen base and tsx strips types, so a base function handed the new argument stores whatever it is given. `95d45f726` passed the draft where the base's `tableRequestsOn` took the shown state, so the base's `table.meta.leftOverState` digests a whole draft and that arm moves on every key that records a table, though the commit's prediction named 14 keys. Only a MISSING function fails loudly. A commit that changes a call in `record.ts` says in its prediction line which arm the recorder itself moves, and the next weekly run strips exactly that arm path (`--strip` matches arm-path prefixes, and a plain-object arm is one path per top-level field: `compare.mjs`, `putArm`), never the whole arm above it.
- (b9-12, 12-04) **An observe-only key's recorder strip re-records BOTH sides:** the plan-sanctioned local edit to `scripts/engine-sweep/record.ts` (skip the new key in `digest`) changes the recorder hash (`run.mjs:85`), so no cached base matches and the base is recorded again in a fresh frozen copy (U6: about 50 min for the two sides). Its `tree.json` is then a PATCHED record (hash `0f4198c1`): never copy it in as an unpatched (`0ae4ecff`) base for the next unit. Revert the edit with `git apply -R <patch>`, never `git checkout -- <file>`.
- (b9-107, 12-15) **The identity tool never records a rule-track run:** `scripts/engine-sweep/record.ts`' `recordTable` runs only the table's two plan-as-entered views (`tableRequestsOn`'s `views`), never its `rule` lane, so a figure written only on a rule-track ledger run (`Distribution.enteredLivingFromRuleRunOut`, and the after-run-out plan's `ruleLivingFromRunOut` and `enteredLivingPaid`) is invisible to the weekly run: its observe-only proof is unit tests seen red first, as `cc34cead6` did. And `--strip` cannot isolate a field nested inside `spine.rule` (the recorder digests per top-level field): skip exactly that key inside `digest` as a local edit both sides run, then revert it.
- (b9-47, 12-09) **`engine:identity` needs free memory, and idle sessions hold it:** two runs (4 workers, then 2) were killed by Claude Code's low-memory reaper with 3.8 GB free, which kills only the shell and leaves `scripts/engine-sweep/run.mjs` and its `tsx` workers running (stop that tree by its root PID). The memory sat in one TypeScript server per local Claude Code session (`tsserver.js`, about 1.1 GB each, 12.9 GB for 12 idle sessions); with 11 idle sessions closed (Briggsy's go), 15 GB free, the tree side ran clean at 4 workers. Check free memory before the run; a cached base survives a killed run, so the re-run records the tree alone.
- (migrated from TODO's standing block by b9-5, 11-20) **The Dell's session-folder tools are gone** (2026-11-19; the sweep and the idcheck are rebuilt in the repo as `pnpm engine:identity`, the bullet above): every walk panel's `CHAIR-NOTES.md`, the line probe, the sweep, the idcheck, the re-anchor classifier (replaced 2026-11-20 by `scripts/check-reanchor-moves.mjs`, in the repo, gate step 3), the tier-sweep and plan-reader folders. Each card in `docs/caddie/cold-read-log.md`, the register and the specs are what remain. A line probe is quick to rebuild from the composer over `DEV_SEEDS` (`file:///` imports, `pnpm exec tsx`); KD10's test is the count of record, and the witnesses' figures are pinned in `workingYearLeftOver.test.ts`. A walk's lost record can be rebuilt from a frozen `git archive` of the walked commit with `node_modules` junctioned in (b9-3 did it for walk 9's lows).

- **(b9-2, 11-16) A year's portfolio income tax is `grossWithdrawal − fundingNet` only in a clamped working year**, which
  prices no ACA premium (the tax rider build's KTD2): outside the working window that difference also carries the ACA
  net premium. And `simulate`'s `healthReadout` observes the FULL track only, so a budget run's floor pass has no
  Medicare readout to read; the rider proof rests its floor pass on the same clamp instead (said in its comment).
- **(b9-1, 11-15) A type-and-comment-only reformat of an engine file after its sweep needs no second sweep:** prove it instead by esbuild's emitted JS, `node_modules/.bin/esbuild <old copy> --format=esm --legal-comments=none` against the same for the new file, then `cmp` (U1b's `taxOverlay.ts`: byte-identical). Folding a new field onto existing lines also keeps every `taxOverlay.ts:N` citation still (0 re-anchor edits, against 128 for the multi-line form).
- **(b9-11, 10-27) A dev seed carries no `chosenGoal`**, so `buildSolveRequest` returns `spine-unready` for it — a node-side solve
  probe passes `{ ...seed, chosenGoal }` (`b9-seed-probe\solve.mts`'s `seed:goal`). Single-threaded, `healthss` takes
  ~15–18 min per goal.
- **(2026-10-03 late, b9-5)** the worker script exposes `{ ...engineApi, ...poolApi }` and `EngineHandle` is SPINE-only (`Promisified<EngineApi>`) — a new pool method goes on `poolApi`, never forwarded by the resettable handle; a new `EngineApi` method still breaks every hand-rolled fake by design
- **(2026-10-03 late, b9-5)** the roster measurement recipe: a tsx script OUTSIDE `src/` (doc-stats counts `*.test.ts` under it) over `DEV_SEEDS` + `buildSolveRequest`, run on the tree, then run on a frozen HEAD copy (insight 148: a `git archive` of HEAD's `src` + tsconfig + package.json with a `node_modules` junction, the archive run from the repo root per the Git section) — never `git stash` `src`, which moves every session's uncommitted work there. *Reconciled 2026-11-09: this said `git stash push -q -- src`, run, `git stash pop`, against the Git section's "never `stash` the held paths".*
- **From the b9-4 close (2026-10-03, the solve-time levers + the pool's generator foundation):** his LAPTOP STATE swings a solve's wall clock ~2× on the same code (`retired` 639 s on 10-01, 338.5 s on 10-03, both on AC / High performance, cause not recoverable) — compare timings only WITHIN one session, take a same-session baseline before every re-time, and never mix days in one table · node runs the engine ~2.5× slower than Chrome (the identity gate's 256-path `retired` solve ~11 s in vitest) — vitest runs one FILE's tests serially, so a heavy fixture goes in its own file to run in parallel (`solvePayloadIdentity.health.test.ts`) · `verify:doc-stats` counts any `*.test.ts` under `src/` — a scratch runner (the digest anchor, the call-sequence recorder) lives OUTSIDE the tree and is copied in only for its run, then deleted (the session's two were `zzAnchor.test.ts` = `bitDigest` of `solveWithMint` payload + `packSolveWire` on F1–F4 / F6 via `identityRequest` (since gap 6, b9-11: every `solverCodeVersion` field is deleted from the payload and the wire before digesting, so a unit that bumps the version, U3, U12, U5, still reads IDENTICAL where no solve moved; without it every bump reads as a move), and `zzCalls.test.ts` = `vi.mock('@engine/simulate')` recording `bitDigest([params, seed, options])` per call, shipped AND legacy — re-create them from that description; the scratchpad is per-session) · a HEAD-vs-tree differential by `git stash push -- src` leaves UNTRACKED files in place — sound only while HEAD's code imports none of them · `node -e "…"` in Git Bash interpolates backticks (it ate a docblock's identifier) — any edit carrying backticks goes through a script FILE or the Edit tool · an FNV lane with an EVEN multiplier flushes to a constant over a long walk (`bitDigest`'s first cut — a 64-bit digest with 32 live bits); both halves are now pinned to vary · one added import line in `intakeMap.ts` moves ~90 citations — `pnpm doc:reanchor HEAD` handles them, never by hand · a mutant plant must be grep-verified as LANDED and the file `cmp`-restored after (`scratchpad/plant.mjs` refused a missing anchor with exit 2 — re-create it: replace one exact string or exit 2).
- **(b9-3's U14, 11-23) The what-if run timing** (the workbench plan's U14 measurement; it picked the final tier, the
  plan's U14 "As built" note): production build of `0c2e8fe3`, installed Chrome 158 new headless, his Lenovo unpinned,
  one session, other sessions running beside it; `e2e/held/whatif-timing.spec.ts` on `solve-timing.config.ts`. A
  candidate run at the base offset, `runEngine` in a Blob worker, cold then five warm (median): `dip` (offset 5, full
  track) 2,000 paths 402 / 258 ms, 16,000 paths 2,165 / 2,056 ms, the store's final sweep 28.1 s, a run posted behind it
  1.2–1.9 s (2,000) and 2.5–3.6 s (16,000); `datemixed` (offset 7, floor) 290 / 161 ms, 1,408 / 1,275 ms, sweep 19.0 s,
  behind it 0.3–1.7 s and 1.5–2.3 s. Re-time only within one session (the laptop-state swing above), and re-run it when
  the engine's per-run cost moves: `dip`'s 16,000-path median sits 3% over the plan's 2 s line.
  **Re-timed 2026-11-27 (b9-5), after U12:** alternated in one quiet session (HEAD `ea7a85a`, the base `0b64fd4d` in a
  `git archive` copy with a `node_modules` junction, HEAD again). `dip` 16,000-path medians 2,119 / 2,074 / 2,046 ms,
  `datemixed` 1,329 / 1,328 / 1,338 ms: HEAD brackets the base, so the per-run cost did not move, and the final tier
  holds (the plan's U12 "After the slice" bullet). One HEAD run alone read 3% slower than 11-23 on every figure, the
  sweeps included: a single re-time cannot tell a code cost from the laptop's state, so alternate HEAD and a base.
  In the copy, the spec's `git rev-parse` throws outside a repository: pin its `head` field before the run.
- **(b9-9/b9-10, 11-13) A probe runs from the project dir** (`pnpm exec tsx --tsconfig ./tsconfig.json <probe>.mts`, absolute `file:///`
  imports of the modules) so the `@intake` / `@ui` aliases resolve; print a composer on every witness BEFORE typing a
  by-hand pin (U3's probe, `u3-probe.mts`, is the one to extend).
- **(b9-9, 11-22) A record folder's prints extract is not every print:** `b9-7-u4/u4-*-prints.txt` left out the
  `[U17 record return] … 1440x731` lines U4's tree printed, and round 1 of the frames-outside review wrote "U4 printed
  no REAL reading of an asserting arm" from it. Grep the CI run's own log (`gh run view <id> --log`) before claiming
  what a run did or did not print; save a new extract with every tag the spec prints.
- **(b9-86, 12-11) `--ev-compare`'s column "With a first death in a rule year" counts more than restart years.** The measuring script (`scripts/measure-spending-rule.ts`) counts a future whose first death falls before the last year it writes (`d − sy < na`), which lets in a death in the start year and one before it. On the final form: 230,207 by the column, 225,755 with a restart year (a death after the start year, B-death's own count), 1,762 in the start year, 2,690 before it (`date`, `datesplit`). No cell of the two-way table reads the column, and the two trees are equal code for code on the futures with no restart. Quote 225,755 for "futures with a restart year", never the column's total.
- **(b9-86, 12-11) A flip's chain plants one file and counts the base first.** `b9-86-flips\chain.sh <flip>…` (outside the repo) plants `src/engine/spendingRule.ts` alone, and counts the committed tree and R5b before any flip (about 5 minutes each with both seed lists side by side). A plant in another file needs its own file and save folder in the chain; `b9-82-r5t\plant.mjs` saves by file name, so a flip that touches several files plants and restores each by its own call. A chain killed from outside is restored by hand (`plant.mjs restore <file> <save folder>`, then the file's sha256 against the chain log's start line). `b9-85-tl\all.sh` (T-L's chain) also copies the day's script over the frozen copy's: after an outside kill, copy `save-frozen\measure-spending-rule.ts.orig` back too.
- **(b9-87, 12-12) The loop flips' chain plants any of the three engine files, and an earlier session's timing is no budget.** `b9-87-loops\chain.sh base <flip>… limits u2c` (outside the repo) takes one file per flip (`simulate.ts`, `taxOverlay.ts` or `spendingRule.ts`, from its own table), probes the named futures and then counts under the rules that flip can reach, and checks all three hashes after every restore. `base` counts the committed tree with `--rules=G,G0,FC`; `limits` is the Floor and Ceiling probe on all 20 seeds; `u2c` plants the comparison hook and runs `--u2c`, which throws when the hook is not planted (it compares 0 futures). On a quiet laptop a count of all three rules took 2 minutes 40 seconds and the whole chain 17 minutes, where b9-86 read 5 minutes a count with other sessions busy, and `spendingRuleTrack.test.ts` ran whole in 99 seconds where the note says 5 minutes. Under a plant on the year's terms `--probe`'s `spend=` column still shows the entered spending plus the rule's dollars: read `taken=` and `entered=`. A plant whose anchor holds a typographic apostrophe fails from `node -e` when typed as an escape; the test files use a straight one, so copy the anchor from the file.
- **(b9-92, 12-12) A live-DOM plant that looks up a template AFTER moving nodes can clone the wrong one.** The date-notes plant moved the Medicare notes out of the key-metric column and then cloned "the column's first label" for its own lines: with the notes gone the lookup fell through to another label on the page, and two planted elements carried 8 px of stray margin each (the first run read the notes 13.6 px past the frame; the true figure was 5.6). A plant types the classes it means, or takes its templates before it moves anything (`b9-92-u7-date-notes\notes.mjs`).
- (b9-108, 12-15) **A tsx probe kept outside the repo is CommonJS unless it is `.mts`.** A `.ts` file in a record folder has no `package.json` with `type: module` above it, so `pnpm exec tsx <path>` refuses its top-level `await` ("Top-level await is currently not supported with the \"cjs\" output format"). Name it `.mts`; the project's path aliases still resolve when it runs from the project root (`b9-108-after-run-out\time-date-search.mts`).

## Engine and tax math

- **(from TODO, 12-24) A priced change goes in this order:** the constant and its source, the ledger row, the solver version, `node scripts/record-dev-solve.mjs` alone, then the tests (*The unit test suite* and *The fit gate and e2e* name the ones it moves), then `pnpm verify:fit:rv` before it lands. **Nothing checks the recorded pick:** `devSeedsRecordedSolve.test.ts` compares the solver number, a digest of the household's inputs and that the winner is first. So read the recorder's diff by eye. A good one is two lines, the date in the header and `solverCodeVersion`; if `rankedIds`, the winner or the grade moves, trace it before the commit.
- **(b9-sitdown-32, 12-24) A pricing-ledger row's `shippedOn` is the day it goes live at his address, never the commit's day.** The notice that tells a saved plan why its answer moved speaks for a save before that day and hedges for one on it; a later save hears nothing (`src/store/staleness.ts`). So a plan he saves on the old build between the row's date and `pnpm home:promote` moves in silence. Type the day the promote will run. If the promote slips past midnight, move every row his address does not hold yet before it runs, never after; no test and no script checks the date. (`pricingVersion.ts`'s own comments still say the commit's local date.)
- **(b9-sitdown-32, 12-24) The next printed year of tax figures** (when `annualRoll.tripwire.test.ts` reds, 2028-01-01; its header has the steps: a new row, typed as printed, never divided by the price level). What the 2027 roll broke beside them: caps, "at most" and "this year" words, and rails that took year 0 for the best year; hand-worked test figures, which need the sum again and never a scale; and two callers of `earningsTestSchedule` outside `src` (`e2e/vaultHarness.ts`, `scripts/measure-spending-rule.ts`). The `medicare-trend-*` stamp also dates the price path, so moving it for a new Part B premium alone tells every plan with a loan that prices rise at a new rate: the 2027 roll left it at `2026b` on purpose.
- **(b9-sitdown-32, 12-24) Test any new thing that adds taxable income on a couple whose income is above their spending.** In a year nobody works that income pays the year's premiums and tax before savings do, so the tax a new choice causes looks free, and a search takes too much of it: one picked a Roth conversion of $233,411 a year where the charged run ranks $28,917 first. The year's bills without the choice come out of the income, and what the choice adds comes out of savings (`b7f192635`).
- **(b9-147, 12-19) A change inside the yearly loop owes a timing against its own parent commit.** No test times the engine. Scaling the brackets by year
  (`279cf7104`) kept every figure right and made each simulated year 33 to 39% slower, and only browser timeouts on CI said so. Time the two versions in
  turn on a quiet laptop (`b9-147-stock-fall/perf/` in the record folder: `bundle.mjs`, `bench.ts`, `identity.ts`). In that loop, find a per-year figure by
  its place in an array, never through a keyed map.
- **Medicare's cost sharing has three steps over prices** (`personalMedicalTrend`): 1.7% a year to 2035, 2.3% to 2050, 1.4% after. A
  hand figure past 2050 that stops at two reads high (b9-142: $10,213 by hand against the app's right $10,140 for 2051).
- **Health costs outgrow prices only after 2026**, so a plan built in 2020 is charged less of that growth than one built today. An aged
  plant built on a seed can need its own balance (`ARRIVED_FIRST_ACCOUNT`, `src/ui/devSeeds.ts`).
- (b9-139, 12-19; step 7) **The 59½ hold names who has a Roth account at the start, and the engine adds whoever a conversion moves money for.** Never widen the list in intake.
- (b9-139, 12-19; step 7) **A check of the pick’s dates runs on the store’s CURRENT epoch.** A new one sent to the worker cancels the plan’s own date run.
- (b9-110, 12-15; from U10's report) **For the after-run-out plan's Phase B: a working year walked after a run-out carries no cost at all.** The tail's `working` entry is a bare marker (`RunOutWorkingEntry`, `src/shared/model.ts`). Where a member works past 65 with Medicare already on, the year loop would bill Medicare that year, and the marker says nothing of it; the same for a year a direct caller also prices on the marketplace. Nothing reads such a year today (the rule's reading counts it at the plan). A year view that prints one prices those costs first, or the year reads too cheap.
- (b9-110, 12-15; from U3's report) **In a hand fixture with Social Security, work the dime rounding.** The engine rounds the monthly benefit down to the dime once, after the claim-age factor (`applyFactorAnnual`, `src/engine/socialSecurityBenefit.ts`; POMS RS 00615.101). A full-retirement benefit that is a whole dime a month avoids it only for a claim at full retirement age; for an earlier or later claim, round by hand or the fixture misses by cents.
- **(b9-83, 12-11) Guardrails compares money at the cent, and any new Guardrails comparison of dollars must too.** In `src/engine/spendingRule.ts` every Guardrails decision on dollars reads `toCents` (`src/engine/moneyGrain.ts`): `ruleYearCovered` (R5n's gate and R5s's cap), the label law's `landingRise`, the cut count's two comparisons in `rulePassNet`, and `guardrailsAtEssentials`. Where two records are compared, snap their DIFFERENCE (`toCents(a − b)`), never each side: two records most of a cent apart can sit on one cent. A branch that compares `ruleDelta`, a recorded figure or a net with `<`, `<=` or `===` on raw floats reopens the defect the final form's review found (`(0.9 − 1) × 60,000` is −5,999.999999999999, so a year that draws exactly its cut's dollars read as still drawing and took a second cut, flagged a cut: `docs/decisions/spending-rule-council-fourth.md`, the as-built readings, item 9). The money itself is never snapped. Floor and Ceiling's `heldAtEssentials` stays on raw floats on purpose: its every figure and flag is identical to the bit across the final form's build, which is a free check on any later change to the rule.
- **(b9-87, 12-12) Floor and Ceiling's at-essentials flag reads at the cent too, and an exactly steady future is where a raw-float flag goes wrong.** Since `9142d05ac`, `heldAtEssentials` in `src/engine/spendingRule.ts` compares both sides through `toCents`. On a steady market that rule's multiplier is the year's savings over the steady-market savings, 1 give or take a float step, and the raw comparison flagged 44 steady years "held" with spending at the plan to the cent. No many-futures count can catch this class (no random future sits on the line; all 20 fingerprints were unchanged by the fix): after any change to a flag or a count the steady named future can reach, read `--probe --rules=FC` (or `G`) on the steady future and look at the flags, not only at the spending.
- (b9-49, 12-09; rewritten 12-24) **Every price-index read takes the run's `priceShift`, a REQUIRED argument, and a bare 0 is B9's own price path.** Since saved shape 48 a plan can hold its own inflation, so a 0 prices that plan wrongly, and in a run path it also makes the higher-inflation stress miss the figure, the rosy side. Inside the engine take the frame from the context (`OverlayYearContext`, `CommittedYearIncome`, `LineFrame`, `StateTaxYearContext`, `MedicareChargeInputs`). From a run's params build it with `priceShiftFor(params.inflationShift, <the plan's build year>, params.inflationRate)`; from a draft use `priceFrameOf(draft)` (`src/intake/ownRates.ts`); a test uses `priceShiftFor` too. Never type a `{ points, after }` by hand: the shift starts after the later of the plan's build year and the index's anchor year. A 0 still compiles. `src/intake/__tests__/ownRates.test.ts` names every one under `src/intake`, `src/ui`, `src/budget` and `src/store`; nothing looks for one in `src/engine`.
- (b9-51, 12-09) **A stress whose copy build reads the draft beyond what the answer key carries joins `stressKey`'s draft key** (`readsBeyondAnswerKey` in `src/ui/workbench/stressRun.ts`). Higher inflation rebuilds the whole draft at a shifted price frame, so two drafts the store settles under one answer key (its same-input settle, `src/store/memoryModel.ts`: a pension rising with prices against one with a fixed raise equal to the market's 3%) build different stress copies; without the draft in the key the bar keeps the old draft's count, shown as current. A new stress or build option that reads a draft field the plan's own build makes inert at its default goes on that list; RC11's writers and the params edits read only what the built params carry.
- (b9-46, moved from its close by b9-47) **Stress Test's market edits never write the shared market:** every built run's `params.market` IS `productionMarket.value` (`buildParams`), so a stress's params edit copies it (`withMarketMeans` in `src/intake/stress.ts`) and never mutates it; a write there would change every later run in the worker. The engine-stresses plan's U6 reuses `withMarketMeans` for higher inflation's returns (KTD6.6).

- **(b9-cloud-19, 12-07) Whether a line exists in a year has two homes, and the marketplace line's yes is not its aim.**
  (1) The engine decides inside the year loop (`taxOverlay.ts`'s line search: a bracket top whenever tax is on, a
  Medicare line through `medicareBillsIncomeYear`, the marketplace limit where the year is priced on the marketplace
  under rules with a limit), and the tray's line picker and `applyBundle`'s `roth-line-absent` re-read the same tests
  on the built params with nobody dying (`src/intake/conversionLines.ts`'s `lineYearsInRun`, gap 6's U7, its first
  departure). A change to when a line exists moves both, or the tray offers a line the run never fills, or refuses
  one it does. (2) A marketplace-limit trial answers yes from the ACA solve's own `overCliff` flag (`taxOverlay.ts`'s
  `lineTrial`, insight 012), and `lineAim` only steers its secant: a margin planted in the aim alone moved nothing on
  12,000 trials (the register's Tier 0 *A fill to the marketplace limit is sized to the dollar…*). A margin goes in
  the yes test beside the flag, never in place of it.
- **(b9-15, 12-04) A bracket-fill rail's "no room" is the forced RMD, never $0.** Every rail in `magiLandscape.ts` is
  read as the bracket-fill order's PRE-TAX DRAW ceiling (`sequencing.bracketFill`), and its fill model is `max(f, rmd)`:
  the first RMD dollars add no income. A rail that returns $0 for "committed income already past the target" refuses
  the RMD's own cash, so the year sells taxable savings (a realized gain) and spends Roth first, which RAISES the very
  income the rail guards. U5's aim made the Medicare rail's case reachable (a $60,000 jump over the line;
  `irmaaStepFillHeadroom` returns `c.rmd` since); the marketplace-limit rail had it too, closed by b9-cloud-22 (both
  `acaCliffFillHeadroom` and `acaCliffFillLanded` return `c.rmd`; the register's *The bracket-fill order's
  marketplace-limit rail gives a $0 draw ceiling…*). A CONVERSION room's $0 is right: the line
  search subtracts the RMD and floors at 0.
- **(b9-12 and b9-13, 12-04) A crown re-read reads the runner-up and the grade, never the winner alone, then traces every
  moved field to the surface that prints it.** U12 kept `health`'s winner and grade but swapped its tied second and third,
  which moved the Winner card's hinge sentence and reddened the RV arm (`1a7bbf9b`). The re-read's instrument: b9-12's
  `b9-niit-tools/niitSolve.ts` (machine-local) through `buildSolveRequest` + `solveWithMint`, the HEAD side in a frozen copy,
  the two JSON records diffed field by field.
- **(b9-9, 12-03) The health sink's `agi` and `investmentIncome` leave out a clamped working year's pay and I** (the yield build's U8 review, its gross-up adversary; `src/engine/taxOverlay.ts`, the sink's reads after the gross-up, and the two fields' docblocks on the health sink). Both are read off the converged components, which never carry the outside income B or I (the override carries them, R40 KTD-9), so in a §7-clamped year `agi` is the portfolio's income plus a taxable Social Security figured on a provisional that holds the pay, and `investmentIncome` is the portfolio's part alone. ⚑ Since 2026-12-18 (`e3e571c33`) a date's readout carries those years (`DateReadings.health`), and Health Care's date page draws no fact card, because every card reads a year's income; its charts, cliff share and lifetime figures read neither field. A reader that takes a working year as its anchor (a Health Care tile for a household still working) reads AGI and the surtax's base low: rosy, through the conversion tile's federal term (`federalConversionMarginal` reads both). Before that reader lands, add B and I from the floor to both reads, or mark the year mixed on the wire. Both fields' docblocks say so.
- **(b9-8, 12-03) Tax-free interest has THREE reads, and they move together or not at all** (the yearly yield build's R10, KTD6 step 4; `healthOverlay.ts`' header, point 3): §86's provisional income, ACA-MAGI and IRMAA-MAGI, and nothing else (never AGI, the brackets, the surtax or the deduction's MAGI). `MagiComponents.taxFreeInterest` is REQUIRED, so both MAGIs add it at every caller, and the gross-up that fills it also puts the same dollars into `taxableSocialSecurity`'s other income. An edit that adds it to the MAGIs alone still understates IRMAA-MAGI (the taxable Social Security feeding it comes from the provisional income); §86 alone understates both. A new reader of a year's income takes the three as one: the convergence sweep's tax-free arm and `taxableYield.test.ts`' tax-free fixture (§86, the marketplace and Medicare incomes up by it; AGI, federal tax and the surtax unmoved) are the reds.
- **(b9-8, 12-03) The floor's `provisionalOnly` and `portfolioTaxFree` are required, and every floor base passes 0** (`federalTaxBesideSs`, `workingYearFederalCharge`; the yield build's R12, AE12). In a clamped working year the yield is the PORTFOLIO's own income: only the charge passes the year's tax-free interest, while `prepareWorkingYearFloor`'s three readings, its state floor's `taxAt` and `workingYearLawSteps` pass 0, so the readings keep their bits. Never route the yield into B, I or the Medicare-income override, and never default either argument: a 0 that "has none" compiles and reads calm (the `disclosuresFor` trapdoor, as for `portfolioInvestment` below).
- **(b9-8, 12-03) Two `magiLandscape` readers once took the Medicare income as AGI** (the yield build's KTD8). With tax-free interest in IRMAA-MAGI, AGI is no longer IRMAA-MAGI at a gain of 0: `taxableIncomeAtFill` builds AGI itself in both branches (ordinary plus the taxable share of benefits, the term inside §86's argument, plus the gain), never from `irmaaMagiAtFill`; `acaMagiAtFill` adds `committedTaxFree`, `irmaaMagiAtFill` adds it inside §86's argument and to the sum, and `acaCliffFillHeadroom`'s closed form subtracts it. The health tiles hit the same trap on the readout side and read `HealthReadoutYear.agiP50` where tax-free interest rode (KTD13): a new reader that wants AGI takes it from there or from the components, never IRMAA-MAGI less a tax-free median (medians do not subtract, insight 132).
- **(b9-8, 12-03) The yield profile is presence-keyed in the engine, so a params builder that drops it reads calm with no yield** (the yield build's KTD4, stop condition 6). `TaxYearInputs.taxableYield` absent means no yield (hand-built fixtures keep their figures), so a new product params builder, or a what-if path that rebuilds the overlay, must carry `OverlayParams.taxableYield` from `buildOverlay`. The cross-builder test, "every product params builder carries the profile" in `src/intake/__tests__/taxableYield.test.ts` (the spine on every all-retired dev seed, each date candidate at every offset, a what-if's run, the solve request), is where a new builder gets its arm. The what-if mix lever is the one place that changes the profile on purpose: it sets the forms aside, so the estimate follows the lever's mix (`whatIf.ts`).
- **(b9-6, 11-29) `ordinaryPlusCapitalGainsTax`'s investment income is its own REQUIRED argument at every call, never derived from the gain argument** (`src/engine/taxCore.ts`; KTD2 and KTD3 of `docs/plans/features/niit-surtax-build-spec.md`). The two hold different money: the gain argument is preferential gain only, while investment income also holds rent, `other` and an after-tax annuity's taxable part, which ride the ORDINARY argument; and the ordinary argument holds IRA money, conversions and pay, which are never investment income. So passing the gain as investment income misses the rent (rosy), and passing the ordinary income charges the surtax on IRA money (gloomy). The argument has no default on purpose: a caller that forgets it, or passes 0 because it "has none", compiles and reads calm (rosy): the `disclosuresFor` trapdoor named in `healthSheetChrome.ts`. The same holds one level up for `workingYearFederalCharge`'s `portfolioInvestment` (the portfolio's `gain`, never its pre-tax money) and for the health tile's `investmentIncome` (`federalConversionMarginal`, `src/ui/healthSheetChrome.ts`).
- **(b9-6, 11-29) Each working-year reading carries its OWN investment-income base for the surtax** (`prepareWorkingYearFloor`, KTD5). The excluded reading takes B's investment part (`WorkingYearOutsideIncome.ordinaryBaseInvestment`) alone, because I is tax-exempt there: out of MAGI AND out of investment income. The ordinary and preferential readings take B's investment part + I; `zeroTax`, T(0, ss), takes 0; `workingYearFederalCharge` adds the portfolio's `gain` on top of each. A new reading, or an edit that shares one base across the three, states each base by KTD5's table: I on the excluded reading charges a surtax on income that reading calls tax-exempt (gloomy), and I left off the other two reads rosy. ⚑ A clamped year's ongoing investment part rides the floor's `ordinaryBaseInvestment` alone; `cashTermsForYear` hands the gross-up's `ongoingInvestmentGrossUp` 0 in that year, and feeding both counts it twice. Never reuse the floor's `investmentIncome` field for B's part: it already means the entered I.
- **(b9-8, 11-28) Any change to `taxConstants`' VALUES reds `vintageStamps.test.ts`'s content digest** ("the table CONTENT is bound to the stamp pair"), a new entry included (`homeSaleExclusion`, gap 5's U8). Read the red as the question it asks: a priced figure that moved bumps `TAX_YEAR` or the `legalBasis` sentence; a figure nothing saved can reach yet re-pins the digest with its reason written beside the earlier re-pins. The state table has its own clock: a new state profile key moves `stateTaxVintageStamp` (gap 5's KTD7).
- **(b9-8, 11-27) An inherited IRA's required beginning date is April 1 of the year AFTER the applicable age** (`requiredBeginningYear`, `src/engine/rmd.ts`): a 1952 owner (73) has April 1, 2026, so a 2025 death is before it (no yearly minimum, no death-year amount). A fixture's inherited facts are checked by `inheritedFactsProblems`, never by hand; the fact registry's test guards FULL's.
- **(b9-1, 11-15) `checkDrawn`'s `fundingNet` leaves out what an HSA pays:** the HSA's qualified spend (an owner-65+ Medicare premium, its surcharge included) is paid outside the gross-up, so two answers whose Medicare differs can show equal `fundingNet` past their shortfalls. What savings funds is `grossWithdrawal + hsaSpend` (the probe field since U1b): an identity on `fundingNet` alone holds on HSA-free households and fails on one with an HSA (`TM_NEAR_IRMAA_LINE_HSA`).
- **(b9-4, 11-14) The typed-below survivor part's bound (once "the coda") rests on a death crediting NOTHING** (council `wf_dfb7949b-4a7`'s "U12
  landmine"). Build 2's KTD5 credits 0 in any year not everyone is alive (`workingYearCredit`'s `allAlive`,
  `src/engine/moneyGrain.ts`), so in a survivor working year the two answers differ by their two survivor charges alone,
  and the coda's X (`TypedBelowSurvivor.most`, `src/intake/workingYearLeftOver.ts`) bounds exactly that. The day anything
  credits a survivor year, the credit-0 tripwire and the SURVIVOR (KTD5) arms in
  `src/engine/__tests__/workingYearCredit.test.ts` red: the coda's words and X change with the credit, never the test
  alone. Build 2's D7 item "the left over after a death" (`docs/plans/features/working-year-surplus-build-spec.md`,
  Scope Boundaries) is the work that would do it.
- **(b9-8) The HSA leaves-out row's TRAP 3 (Tier 0 of `TODO.md`'s 2026-08 tiered list) calls its three cited branches "zeroing" ones, but
  the third (`taxOverlay.ts`'s knife-edge buckets) is not a depletion branch** — since C2 it holds the year's deposits and
  since U4 the left-over credit. Whoever builds that row re-reads it before writing the HSA sentence.
- **(2026-09-27, b9-11)** the witness digests see the exported PRICERS only — a change to how they compose (the gross-up, the IRMAA lag, RMDs, the draft → params map beyond `escalateQuote`) moves no digest: append the row by the discipline, not by the red
- **(2026-09-26, b9-8)** the IRMAA tier readers REQUIRE the compared schedule at the RIGHT MAGI year — the four clocks are in architecture §7.2; a new reader picks its clock there, never `irmaa.value` (the brand makes that a compile error)
- **(2026-09-25 late)** ANY change to a scored overlay's pricing bumps `SOLVER_CODE_VERSION` (the rule is in `solverCodeVersion.ts`; the §86 fix missed it)

## Persistence and schema

- **(b9-155, 12-23) The frozen backup must open after every shape step, and is never made again to pass.** `src/store/__tests__/frozenBackup.test.ts` opens `fixtures/backup-v23.json`, a file the built app wrote at shape 23, with its recovery word. Red after a shape step means every backup already saved is broken: fix the step. A later shape gets a file of its own beside it. Read it green (run it, or `verify-unit` on the commit) before a promote that carries a step.
- **(b9-167, 12-23) In `src/store/__tests__/session.test.ts`, `vaultedSession()` leaves its session alive, answering the probe for another open tab.** Lock it first, or a refusal under test has a second cause and passes for the wrong reason. And the screens reach the session through an `import()`, so "not called" right after a click proves nothing: read the button's state, then wait.
- **(b9-sitdown-32, 12-24) Undo of "has passed" loses a new field that is not on `CARD_FIELDS`, and nothing fails.** The mark keeps the couple's figures that a later Save of four cards replaces (Retirement expenses, Expenses while you work, Tax deductions, health cover), and Undo puts them back from that one list (`src/shared/passed.ts`), plain strings that typecheck never reads. A spending style and a county were lost that way. Add a new saved field on one of those cards to the list and to `CoupleFiguresV49` (`model.ts`), and test Undo right after a Save and after a move to a new year.
- **(from TODO, 12-24) Four facts are read through their helper, never raw.** An owed balance is `valueToday` undefined in the draft, never 0: ask `owesBalance` (`src/shared/model.ts`) before any `?? 0`, or a page prints a false $0. B9's own marketplace prices are never saved, only the place (`health.marketplaceArea`): `marketplaceFigures` (`src/intake/marketplaceFigures.ts`) has both. A bank account is a brokerage account whose holdings are all cash (`isBankAccount`, `src/intake/accountKinds.ts`): saved with no cash line it reopens as a plain brokerage. "No care cost" for both people is a saved answer: `hasCareCost` and `planCountsCare` (`src/intake/longTermCare.ts`), where a check for `undefined` reads it as a care cost.
- **(from TODO, 12-24) A working year's list and its total move together.** `workingYearCost.itemized`, `premiumsReal` and `amountReal` must add up (`src/shared/workingCostParts.ts`), or the codec refuses the plan. A writer that moves the total moves a part or drops the list. Typecheck does not look inside that answer: grep for its writers.
- **(b9-143, 12-19) `http://localhost:9009/` is where he types his real plan. Never stop that server, never move the port, never send him to a dev address.** A browser keeps entries by address, and `127.0.0.1:9009` is another address from `localhost:9009` (the server sends it across). Updates go there with `pnpm home:promote`, which doesn't stop it.
- **(b9-155, 12-23) A plain reload never brings a newer build while its worker waits.** The old service worker answers the reload with the old page. Anything that must bring the newer build goes through `src/ui/updateApply.ts` (`openNewerVersion` for a face that needs one, `applyWhenReady` for the toast): every reload it makes asks `readyToApplyUpdate` first, plain ones included. Never call `useRegisterSW` a second time (each call registers again). The browser tests cannot see any of this: `playwright.config.ts` blocks service workers and the dev harnesses have none.
- **(b9-155, 12-23) A restore may replace a stored plan only through the byte match in `restoreVault`** (`replacing`, the model record a right credential proved unreadable, judged again inside the write). Never add a clear before the proof: a bad file or a wrong word would then cost him the plan. The plain wrong-passphrase face never gets a restore door, because it cannot tell a typo from damage. The two cards where one credential is all that is left (`lost`, `src/ui/LostRestoreLink.tsx`) show one from the start: there is no other credential to try, and that restore asks first. **(b9-167, 12-23)** Both in-place writers (`rewriteModel`, `replacePassphraseWrap`) test the stored wraps inside their own transaction (`judgeWraps`, `src/store/db.ts`). They may put back only the recovery wrap the session holds, and only beside the session's own passphrase wrap. A NULL known wrap never heals and never reaches the store (`put` takes `unknown`, so no type stops one). `setRecoveryWrap` is the one in-place writer of a NEW recovery wrap: only over a missing or malformed one, beside the very model the session opened, and always with a FRESH passphrase wrap, or an open tab that slept through it heals the old word back over the new one. A new writer of `model` or of a wrap owes the same test, or a stale tab's Save leaves a plan nothing can open. A restore keeps a stored model that its file's key opens, and writes nothing where that model will not decode. The session's export (`exportBackup`) never trusts the disk: the file is this tab's own record and recovery wrap. **The one standalone delete of a saved plan** (`session.deleteUnreadablePlan`) runs only under THE RULE (`mayDelete`, `src/store/session.ts`) and only after its ask (`src/ui/StartNewPlan.tsx`). Never widen it: a whole model beside a bad wrap may still open. `isRecordShape` (`src/store/db.ts`) calls an unknown extra field damage, so a later build that adds a field to a vault record must raise the database version, or an older page will offer to delete a healthy plan, or write its own new wrap over a good one it calls malformed.
- **(b9-143, 12-19) The kept setup must open after every change to the saved shape.** Once he has typed real entries, a bump's version step runs on a half-typed draft too: every field reader in it must tolerate a blank. A drawer's new field must not make `decodeSetupRecord` (`src/store/setupDraft.ts`) call an older setup unreadable. Prove a bump on a record kept by the build before it: before a promote that carries a step, walk a half-typed setup and a saved plan across "Refresh now" with a copy of `cross49.mjs` (record folder `b9-sitdown-32`; its header names the arguments and the parts). The step refuses a plan under an OLDER label that holds the new field, in every place the field can sit: the plan, a kept what-if, a saved recommendation, a half-typed setup.
- **(b9-143, 12-19) The line beside Next can read "kept" from the write before the last one.** A browser test that reloads right after a press reads the stored record first (`stored` in `e2e/csp.spec.ts`); one that waited on the line lost the step.

- **(b9-5, 11-28) The draft's `savedAt` is the stamp it was loaded with; a save never re-stamps the draft.**
  `scenarioFromDraft` stamps a fresh `savedAt` per encode and the disk gets it, so after an in-session re-save the draft
  still holds the previous save's day. "The year the balances on screen were entered" is `balancesYearFor` in
  `src/ui/resultSave.ts` (the last commit's year while `enteredAccounts` are unchanged since, today's once they changed),
  computed once in `IntakeApp.tsx` and handed as `balancesYear` to the Shell AND the Stepper, then to Profile, Blueprint
  and every drawer (`DrawerBodyProps.balancesYear`). The stepper renders the same Income composer and drawer host as the
  shell, so a prop handed to one must reach both (b9-7's review, round 1); the draft's own reading is right only before
  any save.
- **(b9-9, 11-29) `applyBundle(draft, bundle, balancesYear)` takes the balances' year as a REQUIRED argument** (the one-time
  what-if plan's KTD4): the one-time lever's guards read R15's rule and R17's question on it. The Shell resolves it once,
  `balancesAsOf = oneTimeSaveYear(draft, balancesYear)` (`src/ui/resultSave.ts`), and hands it to `useWhatIf`, every
  `useSlotRun` host, the plan-meta `whatIfRunFor`, the tray, `trayApply` and `applyState`. A new caller passes that same
  year, never today's year or the draft's `savedAt` (insight 193's two wrong clocks), and a slot whose bundle can hold a
  one-time lever keys its run through `whatIfBundleKey` (`src/ui/workbench/whatIfRun.ts`), so a save that moves the year
  re-asks the run. That key also carries the committed answer's one-time list (the whole-file review, b9-11): an
  Income-page answer that leaves the plan's built inputs unchanged (a second main-home sale within two years of the first
  is taxed either way) settles under the SAME answer key (`memoryModel.ts`'s same-input settle), so a key without the list
  kept a reading the arm now refuses on screen as current. A new lever whose arm reads a draft field the plan's own run
  may not read takes a `true` row in `READS_BEYOND_ANSWER_KEY`. The tray's offers read the arm's own rule (`oneTimeShut`
  in `src/intake/whatIf.ts`), never a re-typed compare.
- **(b9-2, 11-28) Since gap 5's U1 (`4b59f034`) the codec refuses a one-time item's `heirIndex` / `leftTo` on a one-person plan**, as it refuses an inherited IRA's `leftTo` there: a writer that carries them onto a plan with one person fails the save's codec round trip. Write them only while `people.length > 1` (gap 3's spread in `src/intake/inheritedIra.ts`).
- **(2026-09-27, b9-11)** a fixture or dev plant saved at the WALL CLOCK's today sits on the ledger's ambiguous ship day whenever a row lands — it reds CI on exactly that day and greens the next; stamp "saved by this build" at `FIRST_UNAMBIGUOUS_SAVE_DAY` (every existing fixture and plant already does); a date-derived pin (`?vault=stale`'s note count) is DERIVED from the ledger in both its unit arm and its fit arm, never hand-typed
- **(bi-164, 12-22; accepted by the sit-down's lead) A working-years card saved half filled doesn't record which state rule it was typed under** (`workingYearCostStarted`), so a home state changed before the card is finished is never asked about: a list typed for a state B9 works out (its tax left out) and finished under one it doesn't leaves that tax charged nowhere, which reads too good; the other way round counts it twice, which reads too careful.

## Driving the app

- **(b9-sitdown-32, 12-24) "Page crashed" or "Target crashed" can be your own time limit.** A browser script run under `timeout N` prints it in the second the limit ends the browser: a 235 s limit read as an app crash on `?seed=dateguardrails`, whose answer needs 91 to 99 s, and held a promote until it was traced. Compare the second it died with the limit before you report a crash.
- (b9-139, 12-19; step 7) **A browser walk clicks a radio with `evaluate((el) => el.click())`:** the kit draws a dot over the real input.
- **(b9-61, 12-10) A review seat with browser tools drives the pilot's own Playwright tab.** The Playwright browser is one browser for the session and every helper it starts. The doors' adversary opened it, landed on the pilot's `?seed=` page in the middle of its walk and raised that page's leave dialog (it dismissed the dialog, so the walk's plan survived). Tell every seat that needs no browser "use no Playwright or Chrome tool"; a seat that needs one opens its own tab and closes it. Its snapshot files land in `.playwright-mcp/` beside the pilot's.

- **(b9-61, 12-10) A `?seed=` load always lands on the home page: the route after `#` is dropped.** A first `goto('…/?seed=X#/profile/expenses')` shows Snapshot, and a selector for the other page waits out its whole timeout. Load the seed, wait for the shell, then `goto` the same URL with the page's hash: a hash-only move keeps the plan as it stands (edits included), so it also carries one edited household across pages.

- **(b9-60, 12-10) A save walk from a `?seed=` page in the Playwright browser has three traps.** (1) An older walk's vault in that browser's IndexedDB makes the save drawer answer "Saving didn’t finish. Try again." with nothing in the console: delete `the-back-nine-vault` first (fire `indexedDB.deleteDatabase`, go to `about:blank`, come back; TODO's no-solve drive recipe) and delete your own when the walk ends. (2) Reopen the saved plan through the bare URL: a reload of a `?seed=` URL seeds again and never reaches Unlock. (3) A person switched to working on Profile → Family owes pay too (Profile → Income, the Salary card): until it is given the plan cannot be saved and the lock menu has no Keep item. And pass the script inline to the browser: a `.js` file left in `.playwright-mcp/` is linted, and `pnpm lint` reds on it.

- **(b9-59, 12-10) Stopping a background `pnpm dev` task leaves its `vite` child alive, holding the port.** The harness stops the pnpm wrapper; the `node …\vite.js` child kept port 5173 for 25 minutes and the next `pnpm dev --strictPort` exited 1 ("port is already in use") while the page still loaded from the old server. After stopping the task, read the port (`Get-NetTCPConnection -LocalPort 5173 -State Listen`, then the owning process's command line and start time) and stop that process by id if it is the one this session started.

- **(b9-16, 11-27) The Playwright MCP browser saves only under the project or its `.playwright-mcp/` folder** (it refuses
  the session scratchpad), and a drawer left dirty arms the leave guard: the next `goto` raises a `beforeunload` dialog
  that blocks every call until `browser_handle_dialog` accepts it. Its files land in the gitignored `.playwright-mcp/`:
  delete your own by exact name before the close. A `?seed=` reload also drops any edit made through a drawer, so an
  edit to measure is made after the last navigation.
- **(b9-2, 11-23) Playwright `fill()` on a `CurrencyField` that is not focused lands after its `onFocus` swaps in the raw
  figure**: "7000" plus the shown "7,600" reads "70007,600", parses to nothing and clears the value. Click the field first.
- **(b9-2) The Playwright MCP writes only under the project** (its allowed roots: the project and `.playwright-mcp\`, which is
  gitignored); save shots there, then copy them to a durable folder and delete this session's files. A reload over unsaved edits
  opens a `beforeunload` dialog that blocks every tool until `browser_handle_dialog` accepts it.

- **(b9-10, 10-31) tsx (esbuild keepNames) wraps a NAMED function declared inside a Playwright page callback in `__name(…)`**, which the page does
  not have: "ReferenceError: __name is not defined" killed the first h2 run. Keep `evaluate` callbacks free of named inner
  functions (inline arrows passed to `map` / `find` are fine).
- **From the b9-3 close (2026-10-01/03, the production-build timing instrument):** the production build DCEs `?seed=` / `?vault=` — a dist drive PLANTS the household with the dev `plantDevVault` from a harness injected on the control origin :4181 (CSP blocks injected script on :4180), then unlocks it as a returning user (`e2e/held/solveTimingPlant.ts`) · vite's library mode (the IIFE harness bundles) leaves `process.env.NODE_ENV` for its consumer, so the bundle threw `process is not defined` at load — `define` it "production" — and `page.addScriptTag({ content })` RESOLVES even when the script throws: assert the global (`typeof window.X`) with the `pageerror` text in the message · Playwright's default headless is the chromium HEADLESS SHELL, not Chrome; `channel: 'chrome'` drives the installed Chrome in new headless (Context7-checked) — the instrument's browser · a solve timing needs an idle machine: the batch ran ~58 min serially with nothing beside it (no vitest, no doc-stats, no second solve) · the FIRST full suite after the machine sat idle two days red `copyFence.test.ts`'s cold-ESLint arm at its 30 s timeout (import 226 s vs 142 s, environment 248 s vs 105 s on the warm rerun, which was green 3787 / 190) — read the run's phase times before diagnosing, and never bump that timeout on one cold run · tsx runs a `.ts` outside the project as CJS (top-level await fails — use `.mts`) and cannot resolve `vite` from the scratchpad — import it by its `file:///…/node_modules/vite/dist/node/index.js` URL · a held instrument with its OWN config needs `e2e/held/shots.config.ts`'s `testIgnore` beside it, or the partition gate reds the double claim (mutation-checked: it does) · the dev-era "~90 s nc HOLD" figure was stale in four places — FIXED `3c9411f9` (the walk re-budgeted on the pool).
- **A live solve is tens of seconds to minutes — budget for it.** On the PRODUCTION build at the laptop with the worker pool
  (2026-10-03, `e2e/held/solve-timing.spec.ts`, P = 12, `SOLVER_CODE_VERSION` 9's rosters): `retired` **36.5 s**, `nc`
  **39.8 s**, `healthnc` **150.9 s** — a healthcare household pays a second full search (the named-driver probe), and the
  ~2× slow laptop state doubles every figure (`healthnc` ~5 min). `buckets` has not been re-timed on the pool. A device
  with ≤ 3 logical cores gets no pool (`poolSizeFor` ⇒ 0) and runs the single worker (`healthnc` ~9 min at v8 — `225d8da4`'s
  554 s single-worker baseline — unmeasured at v9). The single-thread v8 figures (2026-10-01: `buckets` 8.9 min, `retired`
  10.7, `nc` 12.1, `healthnc` 26.0) predate the share-the-pass + probe-skip levers (`10bcba05` / `55cd7382`), the pool and
  v9, and do not carry; quote the figure for the household AND the pool size you are actually driving.
  Prod DCEs the dev seeds — a dist drive that needs a committed recommendation PLANTS the household (`e2e/held/solveTimingPlant.ts`). Before calling one frozen, measure CPU on the Playwright renderer
  (`Get-CimInstance Win32_Process | ? CommandLine -match 'ms-playwright'`, then sample `.CPU` twice) —
  a pinned core means it is computing, and Briggsy's own Chrome PIDs will read 0% and mislead you.
- **`?vault=` / unlock / save need a secure context** (`crypto.subtle`) — localhost or https, never a bare
  LAN IP over http — serve the phone with `pnpm dev:phone`.
- **(2026-10-03 late, b9-5)** `solve-timing.spec.ts`'s `lockupText` stops before the plan card — the crowned AMOUNT is not in the capture; read the hero delta, or extend the capture before claiming what was crowned
- **(2026-09-27, b9-sotd)** the phone rig: the laptop was 192.168.1.151, Windows labels the home Wi-Fi *Public*, and node already holds inbound Allow on Public + Private — `pnpm dev:phone` reaches his phone with no firewall change
- **(2026-09-23 evening)** the Roth door's label depends on a committed conversion (`leverRothDoorCta` / `leverRothDoorEditCta`, and `leverRothDoorEditSeveralCta` for two stretches or more) — a selector on one label silently skipped the other seed; match both and assert the count.
- **(2026-09-13 late)** `retired` has NO health door (post-65-only households render the verdict-level priced note), so its byte-identity is a composer fact, not a walkable surface — the Caddie walks `healthnc` + `healthgap`. [2026-10-16 doc audit: `retired` still has no door (its seed gate says so), but the rest is superseded. Its card is no longer byte-identical: `690bcae0` gave the one-figure arm the singular drug-and-supplement carve-out ("`retired`'s gate gains the line"), and `e17c40e4` made the two-person form dated and "start at" under the both-on-it eyebrow, with Briggsy's trend clause. And the arm IS walkable: `healthss` (62/62) is "the one door-bearing seed on the one-figure arm" (`healthSheetSeedGate.test.ts`; its row in `TODO.md`'s *Scenario seeds*, under its *Driving the app*), so a Medicare-card change walks all three — `LOOK_SEEDS=healthnc,healthgap,healthss` on the scrolled-card recipe in the b9-toronto3 bullet under *Claude Code, workflows and sessions*.]
- **(2026-09-08)** `?seed=datehsas` (`datesolo` until 2026-12-24) NEVER stamps `data-answer-tier="final"` (the
refusal witness), so `gotoSeedFinal` times out on it — anchor on `main.result`

## CI

- **(b9-127, 12-18) A push that carries two commits runs the workflows on its head alone.** A watch keyed on the first commit's full sha (`gh run list --commit <sha>`) finds no runs and times out on nothing; key it on the pushed head, whose run covers every commit in the push (the suite's path filter reads the whole push's changes).
- **(b9-68, 12-10) A script branch the flake cannot summon is proved on a scratch branch, never on main.** Make the branch in a separate worktree (`git worktree add -b <name> <scratchpad>\wt HEAD`: the main tree and its index are shared), commit the script with one extra line that plants the failure (for the apt flake: empty `/var/lib/apt/lists` and rename every file under `/etc/apt/sources.list.d`, which gave the flake's own "Unable to locate package" words), push it, and start the quick job on it with `gh workflow run verify-the-back-nine.yml --ref <name>`. Both workflows take `workflow_dispatch`; a scratch branch reads main's caches and saves none on a hit. Then remove the worktree and delete the branch here and on the remote. `gh run view --json status` can read `in_progress` for minutes after every step has completed: read the steps.

- **(b9-53, 12-09) A job-level key put between the quick job's `runs-on` and `defaults` reds `ci-gate-completeness.test.ts`** ("mutant plant … matched 0 times, not once"): its working-directory plant reads `verify:` → `runs-on:` → `defaults:` back to back. New job keys (`timeout-minutes`, 2026-12-09) sit after each job's `defaults` block; run that test and `playwright-harness-partition.test.ts` after any workflow edit.

- **(b9-3, 2026-12-03) `devSeeds.test.ts`' "'datesplit' at the FINAL tier" runs near its 300 s ceiling on CI.** It took 309 s and
  timed out once (run 47021374467, `07a8dd09`), green on the next commit with the same code. A second timeout there is the
  test's budget, not a product bug: measure its CI times before touching the limit (never raise a timeout for a laptop's
  E-cores: that is the hybrid-CPU memory's rule, and this is CI).
- **(b9-8, 11-28) Two commits pushed together run CI once, on the head:** `gh run list --commit <the first one's full sha>` prints nothing (U7's `878bb291` under the floor's `4a852e79`). Read the head's runs for both, and name it in the close's check line so the next session doesn't read an empty list as a missing run.
- **(b9-12, 11-27) A failed job's log through a pipe: `gh` refuses it unless told to allow escape sequences.**
  `gh run view <run> --log-failed` printed nothing while the run's other jobs were still going, and
  `gh api repos/{owner}/{repo}/actions/jobs/<job id>/logs > file` wrote one line, "the response contains terminal escape
  sequences; pass --allow-escape-sequences to output it anyway". `gh api --allow-escape-sequences …/jobs/<id>/logs` writes
  the whole log; strip the colour codes (`sed 's/\x1b\[[0-9;]*m//g'`) before grepping for `FAIL` or `AssertionError`.
  Once the whole run has finished, `gh run view <run> --log-failed 2>&1 | grep -a FAIL` does work through a pipe (b9-13,
  run 46052695767).

- **(b9-11, 11-25) `jq` is not installed in this Git Bash: filter with `gh`'s own `--jq`.** b9-11's CI wait piped
  `gh run list` into `jq`; every probe printed "jq: command not found", the loop's test read an empty count, and it spun
  silently for its whole hour while RC11's fit job had already gone red. A deadline alone is not fail-loud: a wait loop
  must also stop on its first probe that errors, and its filter must use a tool the shell has
  (`gh run list --commit <full sha> --json status --jq '…'`).
- **(b9-9, 11-25) Commits pushed together get CI on the push's head only.** RC9's code commit `7072fecd` and its docs
  follow-up `11349a9d` went up in one push: GitHub ran both workflows on `11349a9d` alone (green, RC9's code included),
  and a wait keyed on `7072fecd` found no runs and timed out. Read a pushed batch's CI by its last commit's full sha, or push
  a unit alone when its own sha must carry the run.
- **(b9-3, 11-20) Test stdout reaches the `verify-fit` job's log (the `verify` job's until the 2026-11-22 split) through a reporter nobody configured.**
  `playwright.fit.config.ts` lists `[['github'], ['html']]` on CI. The github reporter prints no test output
  (`printsToStdio()` is false), so Playwright prepends a `DotReporter` on CI, and that is what writes each arm's
  `console.log` lines (`[route fit]`, `[U17 record return]`, `[20px-root fit]`) into the log. Each line is glued after the
  progress dots with no test name: parse by its tag, and keep only an arm's final attempt (a retried arm prints twice).
  Never add `list` to that config: it changes the line format any log reader parses. (`playwright.fit-rv.config.ts`
  already lists `list`; leave it.)

- **(b9-1, 11-22; replaces b9-8's "a measuring commit measures only if every CI step before `verify:fit` is green")
  The fit gate runs in its own CI job, `verify-fit`, beside `verify` (the quick checks), `verify-unit` and
  `verify-rv-chart-text`.** Until the split a red lint, unit test, doc number or stale ACA record stopped the one chain
  before `verify:fit` and the run measured nothing, which is why sessions ran CI's whole list locally before every push.
  Now a cheap red leaves the fit readings intact: read them from the `verify-fit` job's log by tag, final attempt only,
  whatever the other jobs say. A red arm inside `verify-fit` stops nothing either: Playwright runs every arm, then fails
  the step, so the other arms' prints survive it. The local cadence is the project
  CLAUDE.md's *Test cadence* (Briggsy, 2026-11-22).

- **(b9-3, 11-04) Two commits pushed at once run CI only on the head.** A prerequisite fix committed first keeps each tree
  honest, but only the head's run is read; say so in the report.

- (b9-9, 10-31) `gh run list --commit` needs the FULL 40-character sha (the b9-toronto2 bullet below): it bit again, and b9-9's CI wait spun
  about six hours after green. Pass `git rev-parse <sha>`, and give every wait loop a deadline that fails loud.

- **(b9-6, 10-21) CI:** `gh run watch <id> --exit-status` in the background notifies on completion, so never poll.
- **From the b9-toronto2 close (2026-10-15, the same-age Medicare card):** `gh run list --commit <sha>` matches only the FULL 40-character SHA — a short one returns NOTHING (re-proven at the close: `690bcae0` → empty, the full SHA → run 38806260414), so a poller fed a short SHA reported "no run registered" for ten minutes while the run was live; resolve with `git rev-parse HEAD` first, then poll that run by explicit id · `pnpm doc:reanchor` PRESERVES pre-existing rot — a citation already on the wrong content moves with its line and stays wrong, and arm 4 passes it green; the catch is a PROVENANCE check (open the line each citation named in the commit that wrote it, then find that content in today's tree) — it found all six register citations in `docs/plans/features/pay-less-tax-all-in-build-spec.md` already wrong; the same session met three more blind classes (a `:N+` suffix, citations inside a code block, `~N` tilde forms — the register's Tier 4 entry's ⚑ 2026-10-15 bullet), and the second run again rewrote the frozen `e2e/held/fit-24px-measurements.md` (restore it) · a scratch measurement test's `console.log` never reached the captured run output (cause NOT traced — `vite.config.ts`'s `test` block sets no `silent`) — have it write its figures to a file in system temp, and delete it from the tree after its run (the doc-stats count landmine) · `git show HEAD:<path>` run from the project dir resolves the path from the MONOREPO root — write `HEAD:./<path>` · Git Bash has no `rev` — use `grep -o`.
- **CI verdicts by explicit id only:** poll `gh run view <id> --json status,conclusion` to `completed`,
  then read `conclusion`. A watch exit code lies in **both** directions.
- **(2026-09-28, b9-1)** an enumerator change moves every real-solve witness's wall time ∝ roster: after one, tabulate per-test CI times across runs (strip ANSI with node; an older run's log labels the step `UNKNOWN STEP`, not `Run pnpm test`) and re-budget any 60 s solve witness past ~50 % — `health` read 21 → 43 → 60 s (v7 / v8 / a slow runner)
- **(2026-09-28, b9-1; measured again 2026-12-24) CI's machines differ by about two to one, so one job's time proves nothing.** Over 56 green runs from 12-21 to 12-24 one search (`?seed=tablewidest` in `verify:fit:rv`) took 840 to 1,779 s, and in the last 14 of them `verify-unit` took 22 to 44 minutes and `verify-rv-chart-text` 31 to 58, in no order. For a slowdown compare the fastest runs with the fastest and the slowest with the slowest, over ten or more, or time the commit against its parent on one quiet machine. A timeout is the machine when the other tests in the same log are slow too. Room left: that search's budget is 2,400 s, and `verify-unit`'s limit is 60 minutes.
- **(2026-09-27, b9-sotd)** `gh run list --commit <short sha>` returns nothing (it wants the full sha) — a watcher on an empty id "completes" having watched nothing; select by `headSha | startswith`

## UI and product

- **(b9-sitdown-32, 12-24) Every page, box and chart also has to work for a plan of ONE person.** `planForOne` (`src/intake/planForOne.ts`) hands each run and results page a draft with one person, while Profile, the plan list, Past Spending and the entered half of the printed page read the stored plan of two (`PairDraft`; `docs/plans/features/one-person-pages.md`). Three traps: a box hidden for one person was still required and stopped the Save; a chart that needs two ages drew nothing, with no error; a door opened person 0 of the stored plan, not the one left. `passedWords.test.tsx` catches words for two, on its own few households. Look at `?seed=passed` and `?vault=passedworking` before a page ships.
- **(b9-161, 12-23) An answer's years are counted from the answer's own plan, never from the draft.** For the seconds an answer takes after the plan moves to a new year, the screen holds the old answer beside the new draft, and a year worked out from `draft.startCalendarYear` prints one too late. Take it from `answerPlanClock` (`src/ui/bandAnnotations.ts`). After a change to the plan's first year, read each page while it is still working.
- **(b9-sitdown-32, 12-24) From the run-out year on, a cost column can read larger than Spending.** That year prints as paid (`ledgerRowsAsPaid`, `src/engine/sequencing.ts`), while the row's `careCost` and `purchaseCost` still hold what it needed. A column that is a part of Spending goes blank there, with a note printed only where such a year has that cost (Cash Flows' long-term care and purchases columns, `cashFlowsView.ts`); loan payments print what was paid. The care cost is already inside spending: never add it again in `ledgerRowCashOut`.
- **(b9-sitdown-32, 12-24) After a run-out `netWorthYears` writes $0 savings, even where money is still shut until 59½.** The run-out year itself reads null (`heldAtRunOut` on its row), but every later year it adds reads `savings: 0` (`src/intake/netWorth.ts`). A reader that jumps to a later year looks for `heldAtRunOut` on the run's rows first and says "Not known", as `estateView.ts` does.
- **(b9-160, 12-23) A cost that joins a year's bills makes every sentence that lists those bills short by one.** Grep the lists (`ruleBills`, `RULE_NEVER_CHANGES` in `src/ui/copy.ts`, the after-run-out heads), not the new feature's own words.
- **(b9-sitdown-32, 12-24) A stacked chart hides a 1% part, and an edge colour marks a part that is 0.** The 2 px line between areas covers any part under about 2%; the cure, an edge in the part's own colour, then drew one for a part that isn't there (`mixPathOptions.ts` handles both). Look at a 1% part and a 0% part before a stacked chart ships.
- **(b9-sitdown-32, 12-24) A box that opens when the one before it is left is skipped by the Tab that opened it:** the focus lands past it, on Cancel, and no unit test sees it. Move the focus into the new box as it opens, and press Tab in a real browser.
- (b9-139, 12-19; step 7) **`stopYear` is the first stop.** A page that counts retired years, or a budget line’s years, reads `firstRetiredYear(meta)` or the last stop; a sentence that names a stop takes `stopTimesOf(meta)`, never the bare year. Two pages got this wrong after the sort by type, since both passed a bare number.
- (b9-139, 12-19; step 7) **Every reading beside the ring uses the ring’s own stop year, spending track and one-sided bound** (`DateSurvivor`, `DateReadings`). A plain rounding can print above the ring.
- (b9-139, 12-19; step 7) **A page that reads the answer’s own fields shows the provisional answer too.** The table’s rows wait for the final one; `atDate` does not, and its date can still move. Health Care passed every check and printed 2036 as settled where the final answer said 2035. Tag it or veil it.
- (b9-139, 12-19; step 7) **With a date for the essentials alone, a strategy runs on the full budget at the window’s last year** (`strategyOutcomeOf`, `src/intake/stopYears.ts`). Any page that draws a strategy takes its year and budget from there (`strategyAnswerOf`, `strategyStopLines`), never from the answer’s own entered year.
- **(b9-124, 12-17) In styled mode a Highcharts tooltip is as wide as its chart, and the chart's SVG cuts what passes
  its edge.** On Odds by stop year a long bar sentence put the box 360 px past the chart's right edge at 1440 and 23 px
  on the phone, the words cut. The chart breaks its tooltip words onto lines itself (64 characters wide, 38 narrow,
  `oddsByStopYearOptions.ts`); a chart that gains long tooltip words needs the same, checked with a hovered capture.

- **(b9-101, 12-14) A fix read on one route ships a false sentence on the other.** Round 1’s tray note ("so both can then be tried here") was checked on the retired route and is false on the date route. Each changed line is read on a retired seed and a still-working one, with a style and without, with a what-if and without.
- **(b9-65, moved from its close by b9-66) Higher taxes' line on Stress Test reads the plan's first-year tax off the answer's steady rows** (`firstYearTaxOf`): a fix that moves the first year's spending moves that figure, and its unit pins (`health` $5,377) with it.

- **(b9-64, 12-10) A person's `pia` in the draft is a YEAR's benefit.** The intake asks the monthly statement figure and
  stores it times 12; Profile and the re-entry gate print `pia / 12`. A line that quotes it divides by 12 (Stress Test's
  Social Security line first printed "$28,000 a month").
- **(b9-54, 12-09) The RightCapital reference screenshots are not on this laptop.** `docs/research/rightcapital-ui-reference.md` points at
  `C:/Users/brigg/.claude/projects/C--users-brigg-ai-learning-journey-projects-the-back-nine/b9-ui-research/`, and no `rc-shell` folder
  exists anywhere under `C:/Users/brigg` on the rebuilt Dell (searched 6 levels deep, 12-09). Build a clone unit from the build sheet's
  written anatomy (its §2 sections are detailed: U7's drawer and Net Worth came from §2.0 and §2.5), and say so in the unit's notes;
  if a unit needs a picture the words do not settle, that is a question for Briggsy (the folder may survive on the dead Lenovo or OneDrive).
- **(b9-39, 12-08) The theme renames Tailwind's font weights, so `font-normal` builds nothing.** `theme.css` declares `--font-weight-light`, `-regular`, `-medium` and `-semibold`; the regular weight is `font-regular` (`Button.tsx`, `DataTable.tsx`). A `font-normal` inside a `data-selected:font-semibold` item rendered the Select's detail line at 600; check a weight class against `theme.css` before trusting it.
- **(b9-35, 12-08) A Shell reader that needs only a bundle's rows rides `useBundleRows` (`src/ui/shell/Shell.tsx`), never `useSlotRun`.** A slot asks the many-futures run as well as the two named futures; in the unit suite that ran a full date-route run on the main-thread fallback (two `ActionItemsTray.test.tsx` tests timed out on `dip`), and in the app it holds the one engine worker ahead of the household's own runs. And never build a run's params on every render: `acaPricedForRun` builds them, so wrap it in a `useMemo` keyed on the committed answer.
- **(b9-2, 11-28) The home-sale drawer's field order is not R4's.** What it sells for and what is kept share one row (both
  today's dollars), what was paid takes its own row after them (`drawers/HomeSaleDrawer.tsx`), and `buildHomeSale`
  (`src/intake/oneTimeInflow.ts`) refuses in that order, kept before paid. Move the drawer and the tree together, or a Save
  names a field below one it skipped.
- **(b9-5, 11-24) Two Highcharts charts that must compare need one scale, and a live chart drops a new scale on update:**
  Probability's two balance bars each scaled to their own top, so ~$1.1mm and ~$675k drew the same height (calm-but-wrong);
  then passing one shared lattice still failed, because Highcharts ignored the new `yAxis` max and ticks applied as an update.
  `BalanceBar` keys its chart on the lattice so a new scale builds a fresh chart; `balanceBarOptions.test.ts` and the
  drawn-height ratio check in `e2e/rc-screens.spec.ts` pin it. Any later side-by-side charts (RC6 onward) take the same seam.
  ⚑ The CAUSE is unconfirmed (b9-8's distill, insight 169): the only evidence was a look instrument's frame, and RC7's
  later landmine (the pinned page clock freezes Highcharts' redraw at its first frame, *The fit gate and e2e*) draws the
  same picture. The rebuild-on-new-scale seam holds either way; settle the cause in a live browser (no pinned clock, an
  update with a new max) before writing it into another chart's design.
- **(b9-4, 11-24) Two `main.result` on one page make `SETTLED_RESULT` a strict-mode error in every gate.** The shell owns
  `main.result` (`Shell.tsx`). A new screen never renders its own `main.result` (`e2e/rc-screens.spec.ts` counts one on every page).
- **(b9-4, 11-24) Highcharts' accessibility module must be imported AFTER `@highcharts/react`** (or after `highcharts`
  itself). Imported first, it reads the namespace's `Chart`, `Series` and `Legend` before the master fills them, and the
  built page dies with "Cannot read properties of undefined (reading 'prototype')". And under `pnpm dev`, Vite's
  dependency pre-bundler split the module and the master into chunks that import each other ("Class extends value
  undefined") while `pnpm build` ran clean: `vite.config.ts` excludes both packages from `optimizeDeps`. A green build is
  not a green dev server for Highcharts; load a chart page under `pnpm dev` before trusting it (RC1, the deleted `src/kit-probe.tsx`).
  **And the build's chunking can break the order too (RC19, 11-26):** deleting the kit probe (a second entry) let
  Rolldown split the master and its modules (with @highcharts/react's lazy series modules) into chunks that import each
  other, and the BUILT home's fan died with "Class extends value undefined" while every unit test and the dev server
  stayed green; pinning Highcharts into one `codeSplitting` group only moved the fault ("reading 'prototype'", and with
  a broad group the entry imported the whole Highcharts chunk through Vite's preload helper). `vite.config.ts` turns on
  `output.strictExecutionOrder`; after any change to the build's entries or chunking, load a chart page on the BUILT app
  (`verify:csp`'s shell arm draws the home's fan first).
  And the editor's language server (the global TypeScript 6) flagged `installChartDefaults(Highcharts, …)` in
  `src/kit-probe.tsx` (deleted at RC19; `src/viz/charts/Chart.tsx` makes the same call) as a type mismatch between two copies of Highcharts' types (`highcharts.src` against `highcharts`);
  the project's pinned TypeScript 5.9 does not, and `pnpm typecheck` is the gate. Expect it to turn real on the day the
  project moves to TypeScript 6.
- **(b9-4, 11-24; re-read at RC21) Tailwind generates utilities only from the folders `theme.css` names.** It imports
  the utilities with `source(none)` and lists each kit and screen folder with `@source`, so a new folder's classes ship
  nothing until its `@source` line lands with its first file (a page then renders unstyled with no error). A class word
  in any file inside a listed folder ships, comments included. Keep automatic detection off: it would scan docs and
  tests too.
- **(b9-1, 11-23) `overflow-wrap: anywhere` in a table cell lowers the cell's narrowest width to one letter**, so an
  auto-layout table squeezed toward its narrowest breaks headers mid-word ("Christop / her", "Spendin / g"); every
  width check passes it. Cash Flows' headers (the kit's `DataTable`) break between words only, and no header carries
  the people's names (`Age shows A / B.` rides the lines under the table). Look at a squeezed table, never only its widths.
- **(b9-1, 11-23) A `<caption>` is as wide as its table:** where the table scrolls inside a frame (the phone), the
  caption scrolls with it and is cut at the frame's edge. The year-by-year table names itself with a paragraph above
  its frame and `aria-labelledby`.
- **(moved from TODO's distill list, b9-3, 11-23) A `<br>` inside a paragraph needs a space before it**: `textContent`
  joins "…you.<br>This answer now:" with no space, so a React key, a screen reader and every `toContainText` read a
  different string from the one the composer joined. Walk 5's `NotePartsBody` (then; the notes now draw
  `NotePartsBlock`'s list) drew `' '` then `<br>`, the space never painted. The kit's `Caveat` draws `' '` before each `<br />` for the same reason.
- **(b9-9, 11-23) A module shared by the entry chunk and a lazy chunk must not import a stylesheet the entry already
  loads**: Rolldown moves the sheet into a new shared chunk, which can move its place in the cascade (the old
  `SaveSlot.tsx`'s import of `result.css` did, caught by reading `dist/assets`). Leave each import with its first owner
  (today `theme.css` from `src/main.tsx`, `chartTheme.css` from the lazy chart chunk) and check `dist/assets/*.css` after
  adding a lazy chunk.
- **(b9-5, 11-19; moved from TODO by b9-6) Never compare drafts to find "different inputs".** Every blur commits and mints a new
  draft even when nothing changed, the first run's seed mint swaps the draft object, and `draftIdentityKey` carries fields the
  engine never reads. Key the BUILT engine input (`memoryModel.ts`'s `runKey`, W9-R7's KTD2). And an e2e wait reads
  `SETTLED_RESULT` (`e2e/reviewSurface.ts`), never a bare `data-answer-tier="final"`, which passes inside the re-figuring window.
- **(b9-6, 11-15; b9-3, 11-16) `NotePartsBlock` draws two lists, never both**: W's stale line as the segments' `<dl>` with the door inside it, and the typed-below line's runs as an `<ol role="list">` (`role` because WebKit drops list semantics under `list-style: none`) with the survivor part as the `<p class="note-parts__closing">` after it, before the doorless button (the walk-8 form council's KD7, KD8). jsdom loads no stylesheet: the runs' spacing (`theme.css`'s kit layer since RC21; `noteParts.css` before) is seen only in a real browser.
- **(b9-4, 11-05) Never call `buildDateInput` from inside the money picture's path.** On a "saved" draft `buildDateInput` now reads
  `workingYearLedgerForRun`; the picture composes from `buildDateInputBeforeLeftOver`. Any new reader inside
  `composeWorkingYearLedger` that calls `buildDateInput` recurses forever on a saved draft.

- **(b9-9, 10-21) Nobody uses the product yet, and it is built for Briggsy alone.** His words: "There is no one who has used this
  product yet, not even me" and "This tool is for me, if one of my friends uses it, it'll be a crazy outside chance."
  The reviewers, the council and the b9-8 plan all assumed saved plans and friend users; a whole unit (U12) existed for
  plans that cannot exist. Before designing any migration, legacy-vault or "returning household" path, read the memory
  `project-back-nine-no-users-yet`. A saved shape is not a one-way door until HIS first real save.
- **(2026-09-13)** `--on-brand` and `--paper` are one hex, so a primary whose fill eases from transparent blanks its label for the fade — never transition the fill of a state flip
- **(2026-09-12)** the band the app DRAWS is the engine fan CUT at the thin-cohort year (`answerView.ts` → `bandGeometry.truncateFanAtThinCohort`, 24–36 y) — a probe that takes the max over the RAW fan (54–61 y) overstates every growing household's ceiling (health: 15M predicted, 6M rendered; the brief, the review and the `c77bcf24` commit message all carry the raw table — the register is corrected); a seed-level prediction must run the SURFACE's pipeline (`lattice-probe-rendered.mts` in this session's scratchpad: buildSpineParams → runEngine with the app's options → the cut → resolveBandData), and a frame is the only proof
- **(2026-09-08)** a `--` inside an SVG XML comment breaks the
rasterizer SILENTLY
- **(b9-6, 2026-11-24, RC4b's CI red) Re-hosting a component changes its width, and a width-tuned chart breaks there.**
  The recommendation chart's label column is tuned on a 358 px phone box (`RecommendationViz.tsx`); inside the interim
  Tax Strategies tab the shell's interim column and the old answer frame each added a gutter, the box became 326 px, and
  the 24-character bar label (104.8 px in a 104.8 px column) broke to three lines over the delta figure on CI's ubuntu
  metrics only (run 45477118575; Windows fit it on two). Measure a re-hosted component's box at PHONE on the real
  surface, and run its spec's PHONE arm, not only REAL.
- **(b9-6, 2026-11-26) A Highcharts plot band at a year with no point sits past the axis** (the axis ends at the last
  point plus the 1% default `maxPadding`): it draws as a sliver and an `inside` label wraps one word per line. Set
  `xAxis.max` to the band's year, and give the label a NUMBER `style.width` (Highcharts appends `px` itself; a string
  "300px" becomes "300pxpx"). RC17's money-ran-out band (`incomeSourcesOptions.ts`, fixed `5bae2f61`).
- **(b9-9, 2026-11-27) A tray control's fixed width is its column's floor.** Since `09f3954d` the kit Tray's control cell
  is `min-width: auto` from `wide`, so a fixed `w-*` on a control sets the control column's minimum and squeezes the
  compared column (U17's pace picker at a fixed `w-52` left it 98 px at 1088). Size a tray control `w-full max-w-*` so its
  floor stays the kit's own (`Select`'s `min-w-40`), and measure a new row at 1088, where the two column groups first sit
  side by side (the seam arm, `e2e/rc-screens.spec.ts`), not only at 1440 and the phone.

## Research and re-verification

- **(b9-13, 12-04) BLS never published October 2025's CPI (the 2025 lapse in appropriations), and the BLS API footnotes it.**
  Any 12-month average ending August 2026 has eleven months; CMS's 2027 Medicare lines reproduce only with the eleven-month mean
  and a four-place factor, while every neighbour fill of October misprints two tiers (the register's closed *The Medicare
  surcharge lines are compounded…*). A grounded search summary claimed agencies interpolated it: refuted by the arithmetic.
  bls.gov's pages answer curl with 403; the Public Data API v2 (`api.bls.gov/publicAPI/v2/timeseries/data/`, POST, no key for
  ten years) does not.
- **(b9-7, 10-21) ssa.gov answers curl with 403.** Read the IRS Topic pages instead (751 payroll, 560 Additional Medicare: primary,
  and they curl fine), or LII for the statute. A grounded search alone is secondary.
- **(Act 6, 11-24) The RightCapital research screenshots and lane reports are machine-local, never in the repo** (it is
  public): `docs/research/rightcapital-ui-reference.md` names the folder; read them by path, and never copy a screenshot
  or a report into the project.
- **From the b9-3 close (2026-10-20, the ACA re-verify + (1b)'s measurement):** every ACA instrument change this pass met lives in the record's `forwardClock` ⚑ 2026-10-20 head — uscode's `versions.json` lists only the newest id and an unknown id answers HTTP 500 with a 75 B body; the GovTrack JSON API is retired (enumerate new measures from govinfo BILLSTATUS bulk listings); the govinfo PLAW not-published shell is now 44,172 B (detect it by content); archives.gov needs a cache-busting query; the Senate vote menu moved to `roll_call_lists/` — read that head before the next pass, never this line · a presented bill past its tenth day can already be law with no list showing it (S. 195 was signed 10-09 and read "unsigned" on 10-12) — read the bill's own BILLSTATUS actions · a GPO HTML bill print can render a table as "TABLE TOOL ERROR" (S. 5496) — read the XML · research agents that browse drive Playwright from the repo and leave `.playwright-mcp/` in it — sweep it after any such agent · a probe script outside the project runs under `pnpm exec tsx` from the project dir (its relative imports reach `src/`, whose `@engine/*` aliases then resolve), but only as `.mts` — a `.ts` with top-level await dies "not supported with the cjs output format" · a commit message's summed counts come from the run outputs (582 + 98 + 29 = 709 across 21 files), never a recalled figure — the ACA commit first said 680 and was corrected before the push.
- **(b9-88, 12-12) The ACA cliff partial's instrument changes live in the record's `howToClear` and `forwardClock` 2026-12-12 heads: read both before the next pass.** The ones that would have produced a wrong reading: a govinfo BILLSTATUS file repeats its related bills' latest actions, so "Signed by President." shows in an unsigned bill's file (read the largest `<actions>` block, and `<laws>`); BILLSTATUS lags a day, so the last day's voice-vote and unanimous-consent passages show only in the Daily Digest; the bulk listing's `formattedLastModifiedTime` compared as a string matched 3,995 files where the parsed date matched 1,201; a case-insensitive count of "36B" fires on U.S.C. cites (1736b, 2036b, 4336b), so count it case-sensitive; OLRC withdrew both releases the record anchored on, so a hash is kept with its recipe; an engrossed amendment has no enacting clause to use as a control; `python -I` ignores `PYTHONIOENCODING` (add `-X utf8`); and the Record counts phrases only as a whole-issue PDF through `pdftotext -raw` with line breaks joined.

## Other

- **A filed prescription in this repo is ~25-40% executable as written** — thrice-measured (5-of-11,
  2-of-5, 1-of-5 clean). Drifted anchors, mechanisms the code does not have, edits that would write NEW
  false claims. **Open every cited line before executing; budget as if it were unwritten.** A prescription
  never inherits the trust of the correct diagnosis above it.
- **(moved from TODO's distill list, b9-3, 11-23) An absence claim needs a whole-tree search, never one directory
  listing**: the 2026-09-06 truth pass marked `BudgetBuilder.tsx`, `BudgetLineItem.tsx`, `SequencingControl.tsx` and
  `HealthcareSheet.tsx` "AS BUILT: never created" after an `ls src/ui`, but all four lived in `src/intake/` (Act 6 has since deleted them). Run
  `git ls-files | grep <Name>` before writing "never built".
- **(2026-09-12)** a "recorded limit" arm that enumerates a set by RUNNING the code is a DND 012 brush — acceptable only when a lens independently
re-derives the same set and the comment says so (the pbt's `[1,2] ∪ [9,12] ∪ [1001,1250]` arm)
- **(2026-09-12)** a `;` where `&&` belonged let the close chain
push past a red doc-stats (`118e9822`, fixed by `40b14952`) — gate every chain with `&&`
