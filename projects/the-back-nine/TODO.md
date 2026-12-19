# The Back Nine — TODO

> **What is next, and nothing else.** A session reads this whole file at its start, so it stays small: `verify:doc-stats` caps it. No session
> history (`git log`), no shipped record (the [roadmap](docs/roadmap.md)), no landmines but the next step's ([`docs/landmines.md`](docs/landmines.md),
> by area), and no queue past version 1 ([`docs/after-version-1.md`](docs/after-version-1.md)).
>
> **How a session starts:** read this file, then send one helper to read the code for the next step (the global `CLAUDE.md`, *Session
> Protocol*). Open only the lines its map names.

▶ **START HERE (2026-12-18):** the work is [the finish plan](docs/plans/finish-plan.md), nine steps to version 1, in order. Steps 1, 2 and 5 are done; step 6 has two of its three readings. **ON THE CLOCK:** the weekly `engine:identity` with the test-count retype, due Mon 12-21 (the *Dated* row). **Next: step 6’s last reading, health costs on Health Care for a couple still working** (the prescription is below). Then one fresh reader over step 6, and step 7, which opens with a short design he sees before any building. **Step 3, Briggsy’s sit-down, waits on his 30 minutes** and comes first the moment he has them: he sets up his real plan on a copy of the app and saves nothing. Check there that no year draws from a retirement account before 59½, and whether the one who stops first holds the investment income (the landmine below). His figures never go in the repo. Step 4 can’t start before January 1. End every session by telling him which step we’re on and what’s left.

**SESSION 2026-12-18 (b9-136: step 5 done; step 6’s run-outs and survivor reading in, `e3e571c33`):**

- **Check at start:** CI on `e3e571c33`, still running at this close: `gh run view 50426530252` (quick) and `50426530231` (suite and browsers). Step 5’s last commit was green on every job.
- **The health unit, as a prescription.** The figures are already on the answer: `outcome.atDate.health` (the readout and two lifetime lists), on the full budget only. No engine work. The map is in the record folder `b9-136-step6\step6-map.md`, units U4 and sections 4 and 5.
  - `src/ui/shell/Shell.tsx`, where Health Care is handed `{ kind: 'date', draft }`: pass `atDate` too.
  - `src/ui/screens/retirement/healthCareView.ts`: where `atDate.health` is there and the plan holds no spending style, draw the many-futures page a retired couple gets, keeping `workingView`’s stop line. Everywhere else (no date, an essentials-only date, a style, not yet final) `workingView` stays.
  - **Leave the fact cards empty on this route:** in a working year the readout’s income leaves out pay.
  - With two stops, the $0 bars run to the year cover from work ends, not to the first stop.
  - `copy.healthWorkingStopgap` says health isn’t built for a plan with someone still working. Reword it by the case it still shows in.
  - Match the retired page: yearly middles, the share past the marketplace limit, lifetime middles. No new percentiles.
  - Tests that pin today’s page: `healthCareView.test.ts`, *working route*; `e2e/rc-screens.spec.ts`, the Health Care arms’ `route` branch. Measure the page at 1440×731.
- **The sit-down copy:** `C:\Users\brigg\b9-sitdown-e3e571c33`, installed. Start it there with `pnpm exec vite --port 5190 --strictPort`, then open http://localhost:5190/. Nothing serves it between sessions, so start it when he is ready. Remake it if app code lands.
- **Prediction lines since `755e40bb2`, for Monday’s identity run:** `0477df95e` none; `26860d1db` two new keys (`incomeBeforeStepMonthlyReal`, `incomeAfterStepMonthlyReal`), no value moves; `bab4ef73f` the styled keys’ rule-facts arms only (`yearAbovePlanFutures`, `yearsAbovePlanMedian`): `provisional.rule`, `final.rule` and `deep.ruleSummary` on the date route, `spine.ruleSummary` on the spine route; `7964400f8` the same arms (`futuresAtOrBelowBelowPlan`). `e3e571c33` new arms only, on every date key and every plant built on one: `atDate` and `survivorByOffset` under `provisional` and `final`, with their `$keys`, no value moves. Every other commit through `e3e571c33` predicts none; `datetwostops` is a new key.

**LANDMINES for the next step:**
- **`stopYear` is the first stop.** A page that counts retired years, or a budget line’s years, reads `firstRetiredYear(meta)` or the last stop; a sentence that names a stop takes `stopTimesOf(meta)`, never the bare year. Two pages got this wrong after the sort by type, since both passed a bare number.
- **Every reading beside the ring uses the ring’s own stop year, spending track and one-sided bound** (`DateSurvivor`, `DateReadings`). A plain rounding can print above the ring.
- **A working couple’s year can have pay, a marketplace premium and Medicare at once.** Never read “working” as “no health cost”.
- **The 59½ hold names who has a Roth account at the start, and the engine adds whoever a conversion moves money for.** Never widen the list in intake.
- **Between the two stops, the marketplace discount counts only the worker’s investment income.** Where the one who stopped holds it, the discount reads high, the rosy side (the register’s Tier 0 *Investment income is asked only of whoever still works…*).
- **`pnpm typecheck` never reads `e2e/`.** A changed type reached CI as six browser reds. After changing a type the specs use, check `e2e/` too.
- **The sit-down copy is never served from the tree.** `git archive` the newest commit’s `projects/the-back-nine` into a new folder outside the repo, then `pnpm install --offline --frozen-lockfile` there.
- **A browser walk clicks a radio with `evaluate((el) => el.click())`:** the kit draws a dot over the real input.

**Waiting on Briggsy:** his 30 minutes (step 3). Nothing else.

## Dated — these fire on a clock

| Fires | What | What breaks |
|---|---|---|
| ~~NOW~~ | ~~NC FY2025-26 revenue certification~~ | ✅ **CLOSED 2026-08-02** — S.L. 2026-41 § 44.1(a) enacted the rate schedule *and* struck the trigger rows the certification fed. Withhold lifted, checkpoint retired. |
| **2027-03-20, or the first day after Congress acts on a full-year bill or another CR** | ACA **cliff partial** (H.R. 1520 Division A §101(1) moves PL 119-103 §106(3)'s date to "March 19, 2027"; its Division D health extenders run to 2027-03-31) | **no gate forces it** if a pass re-dates past it: run it on purpose from the record's `forwardClock` 2026-12-12 head, (c); a missed restoration is a calm-but-wrong pre-65 model |
| **Monday 2026-12-21, then every Monday** | The weekly `engine:identity` (the project CLAUDE.md's *Test cadence* has the steps): `--base=755e40bb2`, with no strip, the newest commit with a full run (2026-12-13, b9-100, a day early: MOVED 25 of 91 against `5a78ba67`, 5 new, every move predicted or traced). That run read: `95d45f726`'s `table.meta.$keys` and `+table.meta.leftOverAnswer` on its 14 keys; `133af94dc`'s inputs arm alone (an all-zero out-of-pocket list in the built params) on its eleven named keys, and on `yearfailingwidest`, the plant built on `failingwidest`, which that commit's line did not name (traced: the same list, no output arm). **A prediction line names each plant built on a seed it moves** (`AGED_PLANTS` in `src/ui/devSeeds.ts`: grep the seed's key as a `base`). The recorder mismatch that needed `--strip=table.meta.leftOverState` ended with this checkpoint (the base's recorder is now the tree's own). The five rule keys (`budgetguardrails`, `floorceiling`, `dateguardrails`, `datencguardrails`, `recbudgetguardrails`) are compared from this checkpoint on, so a commit that changes the rule's reading names their arms in its prediction line. On the replacement Lenovo both sides took 25 minutes at 4 recorders with eight engine probes running beside them (the old 80 minutes was the first Lenovo's). The commit that records the run moves this row's checkpoint and date, and retypes the test count in `README.md` and `docs/roadmap.md` from `verify:doc-stats`' NOTE line | an engine move no commit predicted stays unseen another week; calm-but-wrong if it moves a dollar figure |
| **CI: ~2027-01-06 00:00 UTC** · **runtime: 2027-01-07** | ACA rolling window (`verifiedOn: 2026-12-07` + `maxAgeDays: 30`) — ✅ the 2026-12-07 pass CLEARED it (b9-cloud-25, `wf_96794906-bd7`: four primary-source legs, a refuter on each, a completeness critic and the pilot's re-fetch; §36B unamended at OLRC's 119-149; every law through 119-155 swept by bill number, H.R. 2347 = Pub. L. 119-155 with no §36B text) | `pnpm verify:aca` reds → CI red; the engine withholds the recommendation from the runtime date. **Nothing forces a look before it**, and the lame-duck clearing wave runs to noon 2027-01-03: this pass sweeps the laws above 119-163 (H.R. 1520) by bill number and every enrolled print published after 2026-12-12 05:41Z, in the 120th Congress (the record's `forwardClock` 2026-12-12 head, (b)) |
| ~~**2026-10-19**~~ | ~~GitHub's `ubuntu-latest` → Ubuntu 26~~ | ✅ **DEFUSED 2026-10-08 (b9-1)** — the dry run on `ubuntu-26.04` (run 37857970818) proved the break: Playwright 1.60.0 cannot install Chromium there ("does not support chromium on ubuntu26.04-x64"; support arrived in 1.61.1). Fixed the same evening: Playwright 1.60.0 → 1.63.0 (`2545d3e9`), the full gate green on `ubuntu-26.04` (run 37864060784), and both b9 jobs now PINNED to `ubuntu-26.04` (a `runner` input on `workflow_dispatch` proves the next image first) — the register's CLOSED Tier 4 entry *CI is pinned to `ubuntu-24.04`…* is the record. The four other monorepo workflows stay on `ubuntu-latest` — none installs Playwright |
| **2027-07-15** | PA + FL `nextDue`, `state-tax-pa-last-verified.json` / `state-tax-fl-last-verified.json` (annual drift cadence) — **the roster's real deadline: it fires 18 days BEFORE NC's** | `pnpm verify:state-tax` reds → CI red |
| **2027-08-02** | NC `nextDue`, `state-tax-nc-last-verified.json` (annual drift cadence now, not a pending event) | `pnpm verify:state-tax` reds → CI red |
| **2027-08-01 00:00 UTC** (2027-07-31 20:00 ET) | SS spousal-rate annual re-verify — `src/engine/constants/__tests__/spousalRate.reverify.tripwire.test.ts` (`LAST_REVERIFIED` 2026-08-01 + `REVERIFY_WINDOW_MONTHS` 12; fires one day BEFORE NC) | the suite reds → CI red. Clear it by re-reading POMS RS 00202.020 / RS 00615.201 A.1 against 42 U.S.C. §402(b)/(c), then set `LAST_REVERIFIED` to the date the source was opened — never just bump it |
| **2027-09-01** | Medicare-cost-trend re-pin — `src/engine/constants/__tests__/medicareTrend.reverify.tripwire.test.ts` (`reportEdition` 2026) | the suite reds → CI red. Re-pin `medicareCostTrend` to the 2027 Trustees Report (Table V.E2 + II.D1 + III.B12 + §III.D) under a NEW vintage (the `part-b-trend` staleness clock then fires on saved vaults by design), bump `reportEdition` + the constants.shape pin + the DND-012 fixtures, then move the tripwire forward |
| **2027-01-01** | `TAX_YEAR` / `COVERAGE_YEAR` / `CONTRIBUTION_YEAR` / `WORKING_YEARS_YEAR` roll | ✅ **ARMED 2026-08-02** — `annualRoll.tripwire.test.ts` reds the suite (both arms mutation-proven). Clearing it is a **re-sourcing job, never a date bump**; `scaffold.smoke.test.ts:10-14` + `constants.shape.test.ts` red alongside by design |
| **2027-01-01** | Every organic vault crosses `elapsed ≥ 1` | The aged surfaces stop being dev-plant-only and go live on real households — **the aged tone calls (the four filed + the aged date band's three-row block, 2026-09-07; + the aged relief line's words, the register's Tier 1 *On a plan reopened in a later year the relief line names no assumption…*, 2026-10-16) are due before this** |
| **The first New Year after his first real saved recommendation** (not 2027-01-01: no real save before then, his ruling) | The record card's seat (the composites entry's prescription (4)) | The gate no longer reds that day: since the composites plan's U1 (b9-5) every fit harness pins its calendar (the closed Tier 0 *The fit gate reads the wall clock…*). What remains is the product: from the first New Year after a household saves a recommendation, its record card's standing line sits at 754.5 px against 731. No real save exists, and ⚑ Briggsy ruled 2026-11-20 (b9-5) "no, not saving a real plan before new years", so the seat is due before the first New Year after his first real saved recommendation and no tripwire is built |
| **The first engine-pricing ledger row of 2027** (likely weeks after New Year) | The seeds' build-year roll | `devSeeds.test.ts`'s calendar arm reds the suite by design ("THE SEEDS' BUILD-YEAR ROLL IS DUE"). Do the roll BEFORE that row ships, in its own commit: the register's Tier 4 *The seeds' build year is 2026…* |
| **2028-01-01** | IRMAA top-tier re-index tripwire | Test reds by design |
| **2034-08** | NC's successor flip event — the Office of the State Controller's FY2033-34 final accounting (trigger $40,258,000,000 → TY2035, 0.25pp step, 2.49% floor) | Nothing breaks; it is the only mechanism left that can move NC's rates, and it can only CUT |

⚠️ **The ACA deadline is a ROLLING window, never an absolute `nextDue`** — grepping `nextDue` to inventory
deadlines silently misses it. It has been filed a notch late twice, both times in the unsafe direction. The four wall-clock tripwire tests (`git ls-files | grep tripwire` — annualRoll, irmaaTopTierReindex, medicareTrend.reverify, spousalRate.reverify) carry no `nextDue` either; inventory them by that grep.

⚠️ **The priced roster reds in TWO waves, not one** — same ANNUAL cadence, different dates: each record's
`nextDue` is its own verification's anniversary, and `scripts/verify-state-tax.ts:120` loops `PRICED_STATES`
judging each against its own date (`:104-112`), so PA + FL red 18 days before NC. The gate prints every
state's `next due` on each run (`:141-143`), so a red build is never ambiguous — the gap is in PLANNING:
schedule the July pass, or the first thing that tells you is a blocked build.

## Where the rest is

- **Still open, all of it:** [`docs/backlog.md`](docs/backlog.md), the register. Search it before filing anything as new, and cite an entry by its title.
- **The ranked queue after version 1:** [`docs/after-version-1.md`](docs/after-version-1.md).
- **Driving the app, the review's gates and the standing cadences:** [`docs/driving-the-app.md`](docs/driving-the-app.md).

## Distill candidates

The list is [`docs/distill-candidates.md`](docs/distill-candidates.md). A close adds its lessons there.
