# The Back Nine — TODO

> **What is next, and nothing else.** A session reads this whole file at its start, so it stays small: `verify:doc-stats` caps it. No session
> history (`git log`), no shipped record (the [roadmap](docs/roadmap.md)), no landmines but the next step's ([`docs/landmines.md`](docs/landmines.md),
> by area), and no queue past version 1 ([`docs/after-version-1.md`](docs/after-version-1.md)).
>
> **How a session starts:** read this file, then send one helper to read the code for the next step (the global `CLAUDE.md`, *Session
> Protocol*). Open only the lines its map names.

▶ **START HERE (2026-12-18):** the work is [the finish plan](docs/plans/finish-plan.md), nine steps to version 1, in order. **ON THE CLOCK:** the weekly `engine:identity` with the test-count retype, due Mon 12-21 (the *Dated* row). **Next: finish step 5’s U6, the marketplace beside pay** ([its plan](docs/plans/features/separate-stops-build-spec.md)). It is built and sits uncommitted in the tree; the close block below lists what is left. Then U7, one fresh reader over the whole build. **Step 3, Briggsy’s sit-down, waits on his 30 minutes**: he sets up his real plan on a copy of the app and saves nothing. Remake that copy from the newest commit first. Check there that no year draws from a retirement account before 59½. His figures never go in the repo. Step 4 can’t start before January 1. End every session by telling him which step we’re on and what’s left.

**SESSION 2026-12-18 (b9-135: U6 built, not committed; the start of a session made small):**

U6, done in the tree:
- A later job with no cover for both now gets a date. `coverOffset` (`src/engine/healthcareStreams.ts`) opens the premiums and Medicare at the first stop, and `marketplaceIncome` (`src/engine/healthOverlay.ts`) counts the year’s pay and investment income in the discount.
- The three refusals are lifted: `laterStopRefusal`, intake’s missing fact, and `validateParams`’ arm, which still refuses a run with no investment figure.
- In a year with pay, an income on the 100% poverty line with no root pays the full premium. Neither measured seed reached it.
- Measured at the final tier, cover for both against none, first stop in years: `dip` $15,000 for 3 years, 3 to 4; `dip` $30,000 for 5 years, 1 to 4; `dateborder` $15,000 for 3 years, 9 and 9; `dateborder` $30,000 for 3 years, 8 to 9. The probe is in the record folder `b9-135-u6\`.

U6, left to do:
1. Make the unit tests green. Typecheck and lint pass. The wide run had 15 reds in 8 files (its output is `b9-135-u6\wide-test-run.txt`), none looked at yet but one:
   - `laterStop.test.ts`: the death between the two stops. Alex must die in year 3 at 65, since the sampler draws no death before 65. Fix the test, or the engine if the test is right.
   - `taxOverlay.test.ts` (2): the old refusals of a deposit, and of pay, in a priced year. Expected: both now price where the year carries its pay. Keep an arm where it does not.
   - `acaProbeInertness.test.ts`: the census of who reads the marketplace table. Check the new read is the only change.
   - `copyGuard.test.ts`, `workingYearLeftOver.test.ts` (6), `workingCostDrawer.test.tsx` (2): pins on the four sentences U6 reworded in `copy.ts`.
   - `roughSequence.test.ts`: red on CI too, since U5 and not from U6. The new seed `datetwostops` is run there without the working-year rules, and `validateParams` refuses it: "person laterPay needs the accumulation construct". The test must build that seed as the app does.
   - `verify-doc-stats.test.ts`: the citations, step 4.
2. Look at the two changed screens at 1440×731 and 390×844. Load `?seed=datetwostops`, open Profile → Income → *After the first of you stops*, press No, save, then read Cash Flows’ line for the years between. No browser arm covers either.
3. Docs: add the table above to the plan and mark U6 done there and on the finish plan’s step 5 row; an **[AMENDED]** note on §3b of `docs/decisions/accumulation-fuck-off-date.md` (it says a priced year with pay is refused).
4. Re-anchor the citations last (`docs/landmines.md`, *Citations and the doc gates*): the gate names eight that U6 shifted. Then commit by path, with `engine identity: predicts none`.

- **CI is red on main, from before U6** (runs `50396498921` and `50398408709`; their logs are in `b9-135-u6\\`): `verify-unit` on `roughSequence.test.ts` above, and `verify-fit-3` on `e2e/rc-screens.spec.ts`:
  - Retirement Details’ rule charts, `dateguardrails` and `datencguardrails`, both sizes. One check expects "the warning ends the lead". U5 or the disclaimer’s removal changed what follows it.
  - `dateguardrails`’ Snapshot ring at 1440×731.
  - The first-run stepper on the phone, in the newer run only, so most likely the disclaimer’s removal.
  - One arm expects "if you stop in undefined": the spec reads a stop year off something U5 moved, and the page itself says 2033.
- **Check at start:** CI on the context fix: `gh run view 50406217918` (quick) and `50406217914` (suite and browsers).
- **Prediction lines since `755e40bb2`, for Monday’s identity run:** `0477df95e` none; `26860d1db` two new keys (`incomeBeforeStepMonthlyReal`, `incomeAfterStepMonthlyReal`), no value moves; `bab4ef73f` the styled keys’ rule-facts arms only (`yearAbovePlanFutures`, `yearsAbovePlanMedian`): `provisional.rule`, `final.rule` and `deep.ruleSummary` on the date route, `spine.ruleSummary` on the spine route; `7964400f8` the same arms (`futuresAtOrBelowBelowPlan`). Every other commit through `d23ae557d` predicts none; `datetwostops` is a new key.

**LANDMINES for the next step:**
- **`stopYear` is the first stop.** A page that counts retired years reads `firstRetiredYear(meta)`; a sentence that names a stop takes `stopTimesOf(meta)`, never the bare year.
- **The 59½ hold names who has a Roth account at the start, and the engine adds whoever a conversion moves money for.** Never widen the list in intake.
- **The sit-down copy is never served from the tree.** `git archive` the newest commit’s `projects/the-back-nine` into a new folder outside the repo, `pnpm install --offline --frozen-lockfile` there, then `pnpm exec vite --port 5190 --strictPort`. The one up now is `5c463e7fb`, from before the two cards, started by b9-132.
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
