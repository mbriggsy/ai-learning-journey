# The Back Nine — TODO

> **What is next, and nothing else.** A session reads this whole file at its start, so it stays small: `verify:doc-stats` caps it. No session
> history (`git log`), no shipped record (the [roadmap](docs/roadmap.md)), no landmines but the next step's ([`docs/landmines.md`](docs/landmines.md),
> by area), and no queue past version 1 ([`docs/after-version-1.md`](docs/after-version-1.md)).
>
> **How a session starts:** read this file, then send one helper to read the code for the next step (the global `CLAUDE.md`, *Session
> Protocol*). Open only the lines its map names.

▶ **START HERE (2026-12-29):** the work is [the finish plan](docs/plans/finish-plan.md), nine steps to version 1. Steps 1, 2 and 5 to 8 are done, and 45 of the 47 features on his build menu are built; two more, *Your spending style in the stress tests* and *Downsizing or moving*, were built on his go of 12-28 to keep building while he is away, and are live. **What is left:** step 3 (his sit-down: the checks on his complete plan), step 4 (the marketplace-law pass) and step 9 (his first real save, after step 4 and never before January 1). **ON THE CLOCK:** no promote from 12-31 through 01-02; the marketplace-law pass, January 3 to 5; the weekly `engine:identity` with the test-count retype, Monday 2027-01-04, before other work (*Dated*, below). **Next, in order:** (1) *Check at start*; (2) *Promote 18*, if it is not live yet; (3) whatever he brings: his next note is 43; (4) the marketplace-law pass (*Dated*) and its promote; (5) *Early deaths*; (6) *Before his first real save*. Each build: `/brief <its topic>`, the build, one fresh reader, pictures at both sizes, CI by its full sha, the walk, the promote. End every session by telling him which step we're on and what's left.

**SESSION 2026-12-29 (b9-sitdown-34; promote 17 put `faf8c0619` at his address at 5:16 AM: saved shape 51, pricing ledger 37, solver 43):**

- **Check at start:** `26af945c4` is green on all six jobs. Read CI on whatever is newer on main. The live state, table by table, is `<records>/b9-sitdown-34/STATE.md`; what was decided while he was away is `decisions.md` beside it, and he gets that list when he is back.
- **Records** (`<records>`, outside the repo): `C:/Users/brigg/.claude/projects/C--Users-brigg-ai-learning-journey-projects-the-back-nine/`. The last promote's walk is in `b9-sitdown-34/` (`promote-17.md`, its page, `cross51.mjs`). Keep `C:/wt/tower-walk51-faf8c0619`, `tower-walk51-saved` (plans saved on shape 50), `tower-walk50-0bc6a68ec`, `tower-walk50-saved` (on 49), `tower-walk49-e182b495c` and `tower-walk27-old23` (the only one at shape 23). A sha or branch the docs name and git can't find is in the bundle `b9-sitdown-32/cleanup/swarm-branches-2026-12-25.bundle`.
- **His app is at `http://localhost:9009/`**, the folder `C:\Users\brigg\the-back-nine`, started at sign-in. Its `home.json` names the build it holds: `faf8c0619`, saved shape 51, since 5:16 AM on 12-29 (promote 17), until promote 18.
- **Promote 18:** `26af945c4`, on main and green: seven January sentences, and a loan nobody could pay off early is still owed after the money runs out. No date, odds, saved shape, ledger or solver number moves. A short walk (`b9-sitdown-34/walk-promote-18-prompt.md`; its report says how it went), then the promote, before 11 PM on 12-30 or after January 2.
- **For the next small lane, no wrong figure in any:** Social Security's table can show a lower count with Guardrails than without it, and nothing there says why (Stress Test's `stressTableLower` does); on paper, "None of it pays that year's bills" stands right before "Your home sale pays what you owe", and the home sale is listed under Income and under Goals; Family's birth year note and the income drawer say "pays now" or "ended" from an age only reached later that year; a what-if's refusal of a deposit says "the law's yearly limit" with no year.
- **Early deaths, for January, after the marketplace promote:** `ready/early-death-1` is built and tested: futures where one of the two dies before 65. Most plans rise a little; one pay for about 7 more years falls by up to 1 in 100. Before it: **the dev seeds become a function of their build year** (its report, question 1: the browser gates get 2027, the unit tests stay on 2026, so no figure is worked again by hand), its own lane, before any pricing row dated 12-31 or later. The lane is `seeds-year` (`<records>/b9-sitdown-34/briefs/seeds-year.md`; done when `ready/seeds-year-1` is on GitHub). Early deaths' solver becomes 44 and its row gets its real ship day; after the join run `unpaidLoan.test.ts`, the one place its engine lines meet main's in meaning. When it is live, tell him what to enter on the life insurance cards (his facts are in memory).
- **Before his first real save** (step 9; after the marketplace pass is live):
  1. He enters January's balances, pay and deposits. Then go through step 3's checks with him again: by then it is a 2027 plan.
  2. Run the save walk on the commit at his address: `mkdir -p C:/wt/ship3-walk/home/scripts`, then `bash <records>/b9-168-ship3/walk.sh <a copy at that commit>/projects/the-back-nine` (one test, eight legs, made-up plans, port 5223). A red leg stops the save.
  3. Freeze a backup file at that shape: the same spec with `MINT_BACKUP=<path>`, kept as `src/store/__tests__/fixtures/backup-v<shape>.json`, and a second case in `frozenBackup.test.ts`. The v23 file stays.
  4. He saves from the lock menu: passphrase, recovery word, and the backup file downloaded.
- **His notes** are in `<records>/b9_sitdown-1/sitdown-notes.md`; 1 to 42 are built and live. A note he brings is written there first, with its cause.
- **Join finished builds in the cloud, as one line, before main sees them:** GitHub runs all six jobs on any branch (`gh workflow run <file> --ref <branch>`), so main only fast-forwards.
- **On this laptop:** a promote's walk plus ONE light job, never two (three helpers took it to 0.9 GB free). One heavy run at a time (a suite, a fit run, the identity run), and vitest with `--maxWorkers=2`.

**LANDMINES for the next step:**
- **New Year moves his plan by itself.** A setup kept in his browser and never saved becomes a 2027 plan the first time he opens it from January 1 (`movedToYear`, `src/ui/IntakeApp.tsx`). That is right, not a fault. Nobody opens his address in his own browser before he has been told.
- **A new year's printed figure is typed exactly as printed**, as a new row keyed by its year. The engine brings it into the plan's own dollars (`frameDollarsPer`, `src/engine/priceIndex.ts`); dividing by hand shrinks it twice.
- **The marketplace pass ends with a promote, not with a green CI.** The app reads the check's date from the build at his address and withholds its recommendation from January 7.
- **A pricing row's `shippedOn` is the day `pnpm home:promote` puts it at his address**, never the commit's day. Until then it may be moved to a later day; after, never. A row dated December 31 or later reds `devSeeds.test.ts` (the *Dated* row on the seeds).
- **Every promote is walked first.** Type made-up plans on the old build, swap the new one in under the same address, cross by "Refresh now", and compare every card and figure. Copy the `*51*` scripts and `walk-promote-17-prompt.md` (`b9-sitdown-34/`). Build the new side aside with `pnpm exec vite build --outDir <folder>/dist`. Then `pnpm home:promote`, and tell him what he'll see, with pictures at 1440x731@2 and phone size.
- **His kept setup holds his real entries, and nothing may clear it.** The build at his address writes shape 51; the next step is 52. For a step's whole file list, copy the last one's: `4fe4871c3` (the step), then `593d0ca33` (the version floor, its own commit).
- **His first real save makes the saved shape a one-way door.** Until then no old-shape path is owed beyond opening his kept setup and `backup-v23.json`; after it, every step must open his file and his backup.
- **Never stop port 9009, and send him nowhere else.** A browser keeps what he typed by address.
- **A priced change goes in this order:** the constant and its source, the ledger row, the solver version, `node scripts/record-dev-solve.mjs` alone, then the tests; then `pnpm verify:fit:rv` before the push. A change inside the engine's yearly loop owes a timing against its own parent (`b9-147-stock-fall/perf/`, [insight 228](docs/insights/README.md)).

**Waiting on Briggsy** (his figures, dates and months never go in the repo):
- **Has he seen Snapshot's line about his cash?** ("B9 now grows your cash at its own rate, not as bonds…", with a button to his answer both ways.) Once he says so, take it out in one commit. `git revert 447b15ca7` conflicts in `copy.ts`, so cut by hand: the four `staleCash…` strings, `cashLine` and the `cash` kind (`src/ui/shell/staleLines.ts`), `onCashBefore` (`Shell.tsx`, `StaleBannerStack.tsx`), its test in `staleBanner.test.tsx`, and the line on it in `docs/plans/features/cash-return.md`. Keep `src/ui/workbench/cashBefore.ts`: Asset Allocation uses it.
- **Tell him before January 1:** the first time he opens B9 in 2027 it says "Your plan now starts in 2027." and names the figures to check. Everyone is a year older, every dollar is as he typed it, and B9 may ask for last year's income again. So his date or odds can move with nothing typed.
- **Step 3's checks, once his plan is complete:** no year draws from a retirement account before 59½ (B9 opens an account on January 1 of the year its owner turns 60, so tell him which side his plan sits on); B9's date against the stop age he told us (in memory, never here); whether the one who stops first holds the investment income (if so, the marketplace discount between the two stops reads high: the register's *Investment income is asked only of whoever still works…*); the Social Security figures are the ones at full retirement age, and his ssa.gov calculator takes $0 of future pay.
- **Four answers his plan needs, asked 12-28:** what his funds and any adviser cost a year (Profile → Net Worth, "Enter your costs"); whether a traditional IRA deposit is deducted, if there is one (the card asks); how a catch-up is entered, if pay is over the law's line (the card says which part must be Roth); and "Can B9 spend from these accounts before you turn 59½?" set to "No, leave them alone".
- **Asked, not answered:** whether his date or odds moved once both birth months were in.
- **His to order, as Build 6:** 12 say "later".
- **His app on his phone away from home:** Tailscale is his pick; every step to switch it on waits for his yes.

## Dated — these fire on a clock

| Fires | What | What breaks |
|---|---|---|
| **Monday 2027-01-04, then every Monday** | The weekly `engine:identity`, checkpoint `49c99b1f3`, alone, no strip, free memory checked first (the project CLAUDE.md's *Test cadence*). Every moved key must match a prediction line in a commit since the checkpoint. Its commit moves this row's checkpoint to the commit that was run and its date a week on, retypes the test count in `README.md` and `docs/roadmap.md` from `verify:doc-stats`' NOTE line, and retypes the key count and minutes in `CLAUDE.md`'s `engine:identity` row. Then `pnpm engine:identity --clean` | an engine move no commit predicted stays unseen another week |
| **2027-01-01** | **Nothing has to land.** The 2027 figures are in (`d6786031e`), and the suite and the built app were walked at a January clock. The first session of 2027, in order: (1) read CI on main; (2) ask him what his page said when it moved his plan to 2027, and settle anything odd; (3) from January 3, the marketplace-law pass (next row) and its promote; (4) *Before his first real save*, above | nothing reds that day |
| **From noon Eastern on 2027-01-03, before 2027-01-06 00:00 UTC (7 PM Eastern, January 5)** | **The marketplace-law pass.** (1) Read the `forwardClock` and `howToClear` heads in `aca-last-verified.json`. (2) Confirm section 36B's text and its "current through" law at the Office of the Law Revision Counsel. (3) Sweep every public law above 119-163 by number (119-164 was read by title only: open it) and every enrolled print published after 2026-12-12 05:41Z, for 36B; each leg from a primary, one refuter a leg. (4) If nothing changed, move the date in three places together: `verifiedOn` in that file, `verifiedOn` in `acaEnhancedSubsidyStatus` (`src/engine/constants/health.ts`), and the "NOT enacted as of …" date in that constant's `pendingExtension`. Re-date `forwardClock`, then run `pnpm verify:aca` and `pnpm vitest run scripts/__tests__/verify-aca-status.test.ts`. (5) **Promote before January 7.** A pass that changes no figure adds no pricing row, so it doesn't set off the seeds' roll | CI reds from January 6; from January 7 his app withholds the recommendation |
| **The first pricing row dated 2026-12-31 or later** | The seeds' build-year roll (the register's *The seeds' build year is 2026…*). The roll is its own commit, then the row's commit, both in ONE push: each is red without the other | `devSeeds.test.ts`'s calendar arm |
| **2027-02-01 00:00 UTC** | HHS's 2027 poverty guidelines, for coverage year 2028: `fplGuidelines.reverify.tripwire.test.ts` has the steps | the suite reds |
| **About March 2027** | CareScout's next cost of care survey: `LONG_TERM_CARE_TYPICAL` (`src/intake/referenceData.ts`) | no check reds: the care card goes on filling in 2025's prices |
| **2027-03-20, or the first day after Congress acts on a full-year bill or another stopgap** | The marketplace-law cliff partial (H.R. 1520 moved the date to March 19, 2027; its health extenders run to March 31): the record's `forwardClock` 2026-12-12 head, (c) | **no gate forces it**; a missed restoration makes every pre-65 year wrong |
| **With the next federal budget** | `cashRealReturn` (`src/engine/reference/methodology.ts`), from its Table 1-2 | no check reds: cash keeps an old forecast |
| **About June 2027** | The Medicare Trustees Report's Table II.C1, for `longTermCareTrend` (`src/engine/constants/health.ts`); do it with the 2027-09-01 row | no check reds |
| **2027-07-15** | Pennsylvania and Florida `nextDue`, 18 days before North Carolina's (`state-tax-pa-…` and `state-tax-fl-last-verified.json`) | `pnpm verify:state-tax` reds |
| **2027-08-01 00:00 UTC** | Social Security's spousal rate: `spousalRate.reverify.tripwire.test.ts`. Re-read POMS RS 00202.020 and RS 00615.201 A.1 against 42 U.S.C. §402(b)/(c), then set `LAST_REVERIFIED`; never just bump it | the suite reds |
| **2027-08-02** | North Carolina `nextDue`, `state-tax-nc-last-verified.json` | `pnpm verify:state-tax` reds |
| **2027-09-01** | Medicare's cost trend, from the 2027 Trustees Report under a new vintage: `medicareTrend.reverify.tripwire.test.ts` | the suite reds |
| **2027-10-01 00:00 UTC** | The CPI-U window ending August 2027: `cpiUWindow.reverify.tripwire.test.ts` | the suite reds |
| **November 2027, then every November** (reds 2027-12-01 00:00 UTC) | The marketplace price list for 2028: `marketplacePrices.reverify.tripwire.test.ts`; try the script from November 1 | the suite reds; a 2028 year is priced on 2027's list grown by a forecast |
| **2027-12-02 00:00 UTC** | The yield table's yearly re-read: `yieldTable.reverify.tripwire.test.ts` | the suite reds |
| **2028-01-01** | The 2028 tax, marketplace, deposit and payroll figures: `annualRoll.tripwire.test.ts` has the steps (new rows, typed as printed). The same day, `irmaaTopTierReindex.tripwire.test.ts` | the suite reds |
| **2034-08** | North Carolina's successor rate trigger (the FY2033-34 final accounting, $40,258,000,000, for tax year 2035) | nothing; it can only cut |

⚠️ The marketplace row is a ROLLING window (30 days from `verifiedOn`), never a `nextDue`, and the tripwire tests carry none either:
inventory them with `git ls-files | grep tripwire`, and give each a row here.

## Where the rest is

- **Still open, all of it:** [`docs/backlog.md`](docs/backlog.md), the register. Search it before filing anything as new, and cite an entry by its title.
- **The ranked queue after version 1:** [`docs/after-version-1.md`](docs/after-version-1.md).
- **Driving the app, the review's gates and the standing cadences:** [`docs/driving-the-app.md`](docs/driving-the-app.md).

## Distill candidates

The list is [`docs/distill-candidates.md`](docs/distill-candidates.md). A close adds its lessons there.
