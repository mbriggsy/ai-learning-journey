# Family Feud — TODO

> **Actionable next-actions only.** No session history — `git log` has that.
> Re-ranked every session, so never cite "item N" anywhere; cite the title.
> **The whole draft-era record** (build order, mock campaigns, skill grade, drift scan, draft-night
> handoffs) was pruned 2026-09-27 and lives at commit **`af491a71`** — `git show af491a71:projects/family-feud/TODO.md`.
> Read it before the 2027 draft, not before.

## ▶ START HERE — as of Fri 2026-11-27 (week 12, after the Thursday games)

**We are PoppaBriggsy, roster 3, *Saquon Deez Nuts*. `briggsy007` is HUNTER** (CLAUDE.md landmine).

- **Record 7-4**, tied 2nd-4th on wins and 4th on points (1480.96). Playoffs: 6 of 8 teams, weeks 15-17. Left:
  wk12 MattiICE23 (3-8) · **wk13 BuschLight420 (7-4, 2nd on points)** · wk14 Cltchiefs (4-7). Trade deadline closed 11-23.
- **Week 12, live pull Fri 11-27 09:21:** up **46.0–42.2** after Thursday (Swift 29.2, Goff 16.8); expected
  **153.6–114.6**; no starter of ours tagged. Lineup: Goff · Taylor, C. Brown · London, Collins · Fannin · FLEX Swift,
  Flowers · K Little · JAX. Bench Mahomes, Stevenson, Tate, Hockenson, Deebo, CHI. IR Maye (Out, fractured fibula).
  Shrader → Cam Little was done Thu 11-26 11:18 from Briggsy's account (no drop owed for week 13's K any more).
  - **Sun 11-29 ~11:30 ET: inactives for the 1:00 games.** Taylor, Brown, London, Collins, Flowers, Little and the JAX
    DEF all kick off at 1:00. `python scripts/gameday_check.py --stdout` reads it live; no scheduled task runs it.
  - **Sun ~6:50 PM: Fannin (CLE, SNF 8:20 vs LV).** Every bench body plays at 1:00-4:25 and is locked by then, so a
    Fannin scratch can only be covered by a free agent from LV/CLE/CAR/TB (an add needs a drop: Briggsy names it).
- **Week 13 (ESPN, pulled 11-27): byes BAL, IND, LV, NYJ, so Taylor and Flowers sit.** Covered with no add: RB Brown,
  Swift · WR London, Collins · TE Fannin · FLEX Stevenson + one of Tate/Deebo/Hockenson · K Little (JAX @ CHI). **Our two
  DEFs play EACH OTHER** (JAX @ CHI, Sun 1:00); a stream is worth a look. **QB: Mahomes plays Thu 12-03 8:15 PM @LAR**,
  Goff Sun 1:00 @ATL. If Mahomes is the call, he goes in before Thu 8:15. Waivers clear Wed ~03:15 ET, so claims go in
  Tuesday: run `external_projections.py --week 13` then. Week 14 byes ARI, DAL: none of ours.

- **The four scheduled jobs are RETIRED (Briggsy, 2026-12-13: "feud jobs are retired - they've served their
  mission").** The mule, the draft watcher, the newsletter and game day are installed on no machine and never go
  back in: no restore step installs them (RESTORE.md's step 10b was removed the same day) and no session lists
  them as owed. This retires the jobs, not the project: `python scripts/gameday_check.py --stdout` still runs live
  by hand, and on a fresh machine it needs `python -m pip install -r requirements.txt` first (five packages; without
  `tzdata` it dies at import on `ZoneInfo("America/New_York")`, since Windows has no time-zone database). **Cleanup owed by the next Feud session:** delete the
  three scheduled-task landmines under "Tooling on this machine" (the UTC `StartBoundary`, the mule missing runs
  while the laptop sleeps, a dead battery skipping game day) and CLAUDE.md's two scheduled-task notes (lines
  90-94), after checking each lesson is already in `docs/insights/`; then decide with the code open whether
  `scripts/install-*.ps1` and the job scripts are deleted too.

- **Three board tests fail on any fresh clone (found 2026-12-13 on the replacement Lenovo; the other 1,516 pass).**
  `test_build_board.TestVerifyOnly.test_verify_only_passes_against_the_shipped_surfaces` and
  `test_validate_board.TestTheRealBoardToday`'s `test_the_live_board_passes_every_check` and
  `test_the_gate_exits_zero_on_the_clean_board` all report "meta.updated claims 2026-09-06, but the frozen id ledger
  is dated 2026-12-13" (same for the pinned dump and the VORP curve). Cause: `scripts/validate_board.py:521` and
  `scripts/build_board.py:438` date each input by the file's modified time on disk, and a clone stamps every file
  with the day it was cloned. The board is not drifted. Fix: in both places date a tracked, unmodified input by
  `git log -1 --format=%cs -- <path>`, and keep the disk time only for a file git reports as modified or untracked.
  Nothing reads the draft board until the 2027 draft, so this waits for the next Feud session.

- 🚨 **IR lock:** if Maye's tag ever changes from Out, Sleeper silently blocks EVERY lineup swap until he leaves IR
  (skill: *An ineligible man in an IR slot*), and the roster is full (16 + 1 IR), so leaving IR needs a drop first.
- **`scripts/trade_eval.py`:** the fixture `tests/fixtures/trade_eval_kaeperni_20261022.json.gz` can never be
  re-made — it holds the 10-22 projections `TestThePublishedNumber` pins. Don't delete or regenerate it.
- **`tests/fixtures/gameday_tnf_wk8.json` and `gameday_espn_status.json`'s `tnf_wk8` are one-time captures that can
  never be re-made**, like `tests/fixtures/season_cargo_20261109.json.gz`. Don't regenerate them.
- **Suite: 1519 tests, OK (skipped=6)**, run 2026-11-11 with `python -m unittest discover -s tests`.
  33 test files · 31 scripts · 39 insights.
- **Clocks:** mule hourly · `gameday_check.py` Sat 20:00 · Sun 08:00 · 11:30 · 15:00 · draft watcher ·
  **The Daily Feud 04:45** (was The Nightly Feud at 21:45 until 11-11; Drive folder `Daily Feud`). Push/email are
  dead, so the files are the delivery.

## Ranked next

1. **Week 12 Sunday, then week 13's Tuesday prep** (both in START HERE). **Keep the laptop on the charger** Sat–Mon
   (dead-battery landmine below).
2. **Optional: make `--search` fast again without moving a number.** It takes 355-373 s for 2,736
   packages on the frozen night (72 s before swaps repeated) and peaks at **2.7 GB** even with the
   memos emptied per give (measured 10-23; a reviewer measured ~1 GB on the one-swap code). Fine on
   this 32 GB laptop; check it before trusting a smaller one. Profile `Sim.fix`'s swap loop first;
   the suite pins every number, and `TestSearch.test_the_memos_are_emptied...` pins the memo contract.
   **Workaround that already works (11-08):** freeze ONE live snapshot with `temp/te_capture.py` (wraps `g.fetch`,
   `x.load`, `g.pull_kickoffs`, `g.now` during one cheap pricing run), then run many searches offline through
   `tests/trade_eval_net.Net` with `temp/te_replay.py` — replay output proved identical to the live run, no network,
   every package priced on the same data. 18 searches ran 3 at a time (~2 GB each, 6-12 min each) via
   `temp/te_run_searches.sh`. Those three files are local only (temp/ is gitignored); promote them to `scripts/` with a
   test if this becomes routine. Landmine: `xargs` chokes on `D'Andre Swift`'s apostrophe — pass id 6790 and `-d '\n'`.
3. **Finish the Tuesday waiver report.** The Daily Feud has printed weak spots, pickups worth a
   claim, next week's byes and our waiver place every night since 2026-11-09 (`docs/daily-feud.md`).
   Two answers are still missing: who on our roster is droppable, and the week's transactions with
   Hunter's first. (`docs/in-season-plan.md` §1; the gameday
   check is §2 and done). Inputs are all in the inbox (`sleeper_transactions.json`,
   `sleeper_rosters.json`, `sleeper_state.json`, trending add/drop). Waivers clear **Wed ~03:15 ET**,
   measured twice (09-16, 09-23). Read Hunter's transaction log first, every Wednesday.
4. **Byes — plan the week before** (re-derived 2026-11-27 from ESPN's weeks 12-14 schedule against live `/rosters`;
   re-derive after any roster move):
   - **Week 13** (BAL, IND, LV, NYJ): Taylor, Flowers; covered without an add (START HERE). · **Week 14** (ARI, DAL): nobody.
   - Hunter later (10-23 read, not re-derived): wk 13 G. Wilson, B. Allen, BAL DEF · wk 14 McBride, Allgeier.
   - Playoffs 6 of 8, weeks 15-17.
5. **Next August, before the 2027 draft:** the draft-era payloads still owed at the board refresh
   (long-TD curve fold; the Wan'Dale / Michael Wilson board-membership look) and the five draft-era
   tests re-arm on their own (`draft_era_cache_or_skip`, `draft_era_pool_or_skip`). Start from
   `af491a71`'s TODO.
6. **Fix `external_projections.py`: CBS silently serves the CURRENT week for any week 2+ ahead.**
   Found 2026-10-18. `temp/proj_wk8.json` (pulled 10-16, i.e. wk 6 asking for wk 8) has **55**
   players on wk-8 bye teams (HOU/NO/NYG/SF) with a nonzero CBS number — Collins reads CBS 17.98,
   his wk-6 line — so the consensus averages a bye week as ~6 pts. One week ahead is clean (today's
   `proj_wk7.json`: 0 JAX bye rows nonzero). The map-proof gate can't see it: the stat map is right,
   the WEEK is wrong. **Fix in `pull_cbs()` (~line 212):** after the join, take the bye set from
   Sleeper's own projections for that week (team's players all 0 / absent) and REFUSE the CBS column
   if any bye-team player carries CBS points ("CBS served week N, not week W" on the header, CBS
   column blank, `n` drops to 2). Test with the frozen `proj_wk8.json` rows.

## Landmines

Full set in [`CLAUDE.md`](CLAUDE.md); [`docs/insights/`](docs/insights/) has the worked cases.

**trade_eval (review 2026-10-23: deferred on purpose, each measured)**
- **When a dropped player clears waivers: MEASURED 2026-11-01** (full write-up in `docs/league.md`). A drop clears
  **about 24 hours later** (four Saturday-evening drops read `W Sun` at 09:17; the two with no game yet read ADD at
  20:55). **A kickoff before the clear time strands him on waivers until Wednesday** (JAX DEF, Pierce: `W Wed`).
  trade_eval's numbers still let the other side stream such a man that week; its `⚠ This one processes late`
  warning names the case. Applying the lock in `Sim.fix` (a cut man is unavailable in week `cur` if his kickoff
  is ≤ `process_at + waiver_clear_days`) is a possible refinement, not scheduled: it only bites on a trade that
  processes Saturday evening or later.
- **Their number is soft, ours is not.** A choice that is a coin flip for one side moves the OTHER
  side's total: Kaeperni's three-site +35.4 to +39.3 across tie rules on the frozen night, ours
  −32.3 to −32.7. `--search` keeps packages where theirs is ≥ 0, so a package near 0 for them can sit
  either side of the line.
- **D1's order:** we fix first, so we can only stream, never roster, a man they drop. A reviewer
  measured reversing the order at ≤ 1.0 on the frozen night (on the PRE-review code, one swap); the
  report now names any free agent both sides wanted.
- **A side may stream back a man it let go** (symmetric; ≤ 0.1 on the frozen night, measured by a
  reviewer on the pre-review code). A locked free
  agent can still be ADDED by the roster fix (number-neutral: he sits out the locked week). Incoming
  bodies are never the ones cut (plan D1).
- **Kicker keys:** if Sleeper ever adds `fgm_60p` beside an inclusive `fgm_50p`, 60+ makes would count
  twice and KICK_BUCKET would not catch it (both keys are scored). Check a kicker row when 60+ appears.

**Tooling on this machine**
- 🚨 **`New-ScheduledTaskTrigger -At` writes StartBoundary in UTC (`…T15:30:00Z`), and Task Scheduler pins a zoned
  boundary to that instant,** so every DST change shifts the run an hour on the clock. Found 10-30: Sunday's game-day
  runs were set for 07:00 / 10:30 / 14:00 after the fall-back. `install-gameday.ps1` and `install-newsletter.ps1` now
  write the clock time with no zone and match it on read-back. **Never strip the cmdlet's `Z`:** that turned 20:00 EDT
  into a midnight trigger, and a "no zone" check passed it. The mule and watcher are still pinned, which is harmless
  hourly. `Get-ScheduledTaskInfo` shows only the NEXT run. To see a run past a DST change, register a one-trigger
  probe task (start date moved past the change) and read its `NextRunTime`.
- **`grep -c $'\r$'` lies in Git Bash:** it printed the full line count for an LF file and 0 for a
  CRLF one (10-23). Count line endings with Python (`b.count(b'\r\n')`) or `file`. Every file in
  this project is LF in git.
- **A mutant harness needs four things or its kills mean nothing:** run the baseline FIRST and refuse
  unless it is clean; give every mutant its own file and `sys.dont_write_bytecode = True` (same-size
  mutants written in one second share a `.pyc` stamp); reload `trade_eval_net` with the modules it
  patches; block the network. The review's harness broke the first two (insight 036).

**In-season**
- 🚨 **Waiver claims on the website work ONLY when `/players` is reached in-app** (league home →
  Players tab): the row then reads `.waiver` / `W Wed`. A typed `/players` URL hides waivers, shows
  ADD, and the server refuses (`docs/insights/034`; the `sleeper-draft-room` skill has the path).
- 🚨 **The late window is the dangerous one.** A 4:05/4:25 inactive posts ~2:35/2:55 ET, after every
  morning check. The 15:00 run covers it only if someone reads `GAMEDAY.md` — nothing pushes.
- 🚨 **A Sleeper projection drop on game morning is news, not noise.** Flowers 17.1→14.1 between
  08:00 and 11:30 on 09-27 was the only signal before the analysts' "snap count" line surfaced.
  Read the RSS items (`newsletter/data/inbox/rss_*.xml`) with their pubDates before trusting a tag.
- **Two sources that seem to disagree may not.** "Isn't practicing" (Thu) and "individual drills"
  (Fri) are the same limited player — individual drills are not team practice.
- **The day Houston activates Dell, Sleeper pulls his IR tag and FREEZES the roster** until a spot is
  cleared. Clear one first.
- **A minimized Chrome window reports a 0×0 viewport** and Sleeper's virtualized grid renders no rows —
  every search reads "no match". Close the tab so the extension opens a fresh window.
- **The mule misses runs while the laptop sleeps** (6.7 h stale 09-26 09:09, self-recovered). A stale
  alert in `DRAFT_ALERTS.md` means "no new data", not "nothing happened".
- 🚨 **A dead battery skips game day silently.** 10-24: unplugged 22:49, critical battery 00:19, asleep until Mon 07:39.
  All three Sunday `gameday_check` runs never fired, and `GAMEDAY.md` simply has no Sunday entry. Each scheduled task
  still showed `Last Result: 0`. The diagnosis is the Kernel-Power events in the System log. Keep the laptop on the
  charger Sat–Mon.

**Draft-night (carried for 2027)**
- `ffQueueSync {rebuild:true}` and any bridge call over ~3 DOM ops **timed out the CDP evaluate at
  45s** four times in a live 8-human room; once it left the queue EMPTY. **2 ops per call, read the
  queue back in the same call.**
- Sleeper's room strips name suffixes (`Kenneth Walker`, `Luther Burden`, `Harold Fannin`,
  `Marvin Harrison`, `Michael Pittman`, `Kenny Gainwell`) — every `III`/`Jr.` board name misses.

**Engineering**
- 🚨 **A TEST CAN ASSERT THE HOLE, AND ITS DOCSTRING CAN ARGUE FOR IT.**
  `test_no_cargo_at_all_still_writes_the_live_ladder` pinned a MOCK ladder with no cargo going to
  the LIVE `ladder.json` under a docstring about *preventing* overwrites. When a test blocks a safety
  fix, read what it was DEFENDING before deleting or obeying it (the answer was `ladder.unarmed.json`).
- 🚨 **A function's tests say nothing about its CALL SITE** (insight 013, four times in one night).
  Mutate the call site. A default argument that captures a path binds at import time and makes
  `main()` untestable — resolve paths at call time.
- 🚨 **A rewrite that "just cleans up the wording" can smuggle in a judgment change.** Never re-grade
  a player while editing prose; `rank changed: 0 · vorp changed: 0` is the copy-edit receipt.
- ⚠️ **Two scripts sharing a flag name can mean opposite things** (`--cargo` was a FILE in
  `run_engine.py`, a DIR in `precompute_ladder.py`; both accept either now).
- 🚨 **A scripted edit rewrites the whole file's line endings, and the suite cannot see it.**
  `core.autocrlf=false`; Python text mode writes `\r\n`, `sed -i` writes `\n`. Use `newline=""` or
  binary writes and ALWAYS `git diff --stat` before staging. `tests/test_engine_matching.py` is
  already CRLF — leave it.
- ⚠️ **A stat updated mid-session is stale by the commit.** Update counts as the LAST edit.
- ⚠️ **Review/mutation fleets leave war-room scratch** (29 dead-lab picks in `draft-kit/picks.json`
  once). Sweep `draft-kit/picks.json` and `newsletter/data/state/` after any fan-out; the tell is an
  extra skip in the suite.
- ⚠️ **Never rename `newsletter/data/inbox/` or `draft-kit/cache/` to simulate a clean clone** — the
  hourly mule recreates them mid-rename. Copy the repo to a temp dir instead.
- ⚠️ **`meta.updated` is input freshness, not a build clock** — never put `today` back in its floors;
  `meta.build` owns when. `test_an_unchanged_rebuild_is_byte_stable` goes red at 00:00 if it drifts.
- **A screaming engine means STOP** — re-fetch, re-merge, rerun; never advise off a refused
  `picks.json`. **A silent engine can also be wrong** — a spent mock's gitignored picks are invisible.
- **Presence is not health.** `Last Result: 0`, `NumberOfMissedRuns` and `N/N ok` all lie; only the
  cargo timestamp in `mule_status.json` proves life ([007](docs/insights/007-presence-is-not-health-the-third-instance-of-one-pattern.md)).
- **A foreign source's parameter can be decorative** (FFC echoes `teams=8` and returns byte-identical
  ADP to `teams=12`). Diff two settings before building on one.
- **`normalize.norm` strips digits** — `P1..P40` fixtures collapse to one key. Use alphabetic names.
- **JAC/JAX recurs at every new foreign boundary** — a foreign source needs an adapter
  (`rerank.FOREIGN_TEAM_ALIASES`).
- **`rss_nbc_edge` was never a feed** (retired 2026-08-08; ProFootballTalk replaced it). Do not restore it.
