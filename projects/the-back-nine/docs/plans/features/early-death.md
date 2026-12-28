# Deaths before 65: the build (lane `early-death`, part 2)

> **WHERE IT STANDS (2026-12-28; delete this block at the ready).** U1 to U4 are built on `wt-early-death` and pushed. **Nothing may land yet.**
> Done: the curve; each future's own cover, Medicare income and birthday year; the 59½ hold; the budget's years; the stress that raises
> premiums; the words. At 4,000 futures the build equals the measuring bench's copy 3 on eight plans, to the future. The yearly loop is not
> slower than its parent (three alternating pairs on `date`, `datetwostops`, `health`). The bench is the branch `wt-early-death-bench`
> (`scripts/run.ts`, `scripts/cases.ts`), never for landing.
>
> **Left, in order:**
> 1. **The typed-below line** (`src/intake/workingYearLeftOver.ts`, `typedBelowSurvivorYears`). Its survivor part now opens from the plan's
>    second year for any couple with someone working: true, since the run draws those years. "Nobody can die while the other works" is no
>    longer a household, so the tests on `sam56`, `sam57` and `youngerNonWorker` (`SURVIVOR_GATE_WITNESSES`) have no case left: retire them,
>    move the others' years from 2032 to 2027, and READ the new lines on the page. Seven tests in `workingYearLeftOver.test.ts`, one in
>    `typedBelowSurvivor.test.ts` (`SAM_FIRST_DEATH` is 1 now), one count in `copyGuard.test.ts`.
> 2. **Tests still to write:** the budget's years on a forced death (a cost every 8 years, charged once); `datesolo` and `healthcobra` with
>    the health readout on (they threw with the curve alone); the lifespans row for a couple under 65, one of 65 or older, and one person.
> 3. **Look** at the Life insurance card and drawer, the 59½ drawer, the income drawer's survivor share, and Settings, at both sizes.
> 4. **File** two register entries: a pension not yet started keeps its survivor share (rosy; the drawer says so), and the survivor benefit
>    reads the entered figure whatever age the other one died (either way). Close the two entries this build cures. Correct
>    `docs/plans/features/life-insurance.md` ("No death before 65").
> 5. **One fresh reader** of the whole diff. The hold has had no second pair of eyes.
> 6. **U5, on the tower's day**, and with it the figures that moved: `devSeeds.test.ts` (`dip`, `datesolo`, `healthcobra`),
>    `healthSheetSeedGate.test.ts` (8), `ruleChartView.test.ts` (5), `solvePayloadIdentity.health` and `solvePoolIdentity.health` (F2: the crown is
>    now a near tie, so its witness needs a new household), `allInWitnessHl50.test.ts` (the same), `rothLinePlan`, `turning65Words`,
>    `spendingRulePass`, `spendingRuleTrack`. `dip` lost its shape (two dipped years, not one): re-tune it.
>    The whole suite read 43 red of 12,667 before item 1's and the rule tests' fixes; all are named here or fixed.
>
> **Forks taken:** the pages say what the plan's own years price, and only the solver's probe counts a future with an early death
> (`acaRegime.planReachesDiscount`). Long-term care beside pay stays, since its drawer says so. The amounts saved for cover from a job were asked for
> from 65 on, and the box now asks for today's: he should re-enter his, if he has one.

**Problem.** B9's life curve starts at 65, so nobody can die before it. Measured (the register, *Nobody in the model can die before 65…*):
most plans read a little too gloomy for it, and a couple with about 7 or more years still to go on one pay reads too good, by 0.5 to 1.4
in 100 at its own stop year. Its twin prices a retired survivor's health cover at $0 until the late worker's planned stop.

**What changes for him.** His odds and date count the futures where one of them passes before 65. Most plans rise a little; a plan on one
pay with years to go falls. The middle lifespans on the year-by-year pages end a year or two sooner. Nothing new names who passes when.

**Rules that bind.**
- U1 to U4 are ONE push, never one without the other: U1 alone lets a worker die early while the survivor's cover still reads $0.
- One uniform per person; no change to the draw order; never a blended or period table; the golden cases never move.
- Two people of 65 or older who no longer work: the same answer to the byte. (Someone of 65 or older still working moves a little: a dead
  worker's pay leaves Medicare's income.)
- A future whose deaths change no list reads the candidate's own lists, the same objects.
- Each engine commit's message carries its `engine identity: predicts …` line.

## U1. The curve
`src/engine/reference/mortality.ts`, `src/engine/longevity.ts`. Tests: `src/engine/__tests__/longevity.test.ts` (its 55 rows, "first row is
65", women above men at every row: false below 65, where the ratio to age 65 runs the other way).
1. `COHORT_SURVIVAL` gains ages 0 to 64 from the committed snapshot, l(age)/l(65), so values above 1. `SURVIVAL_BASE_AGE` (65) stays the
   age the table is divided by. The lookup counts rows from the first one.
2. `sampleDeathYearOffset` starts at `currentAge + 1`.
3. Done: every under-65 row checked against products of 1 − q(x) from the CSV; everyone of 65 or older samples as before.

## U2. One future's own cover
`src/shared/model.ts`, `src/engine/healthcareStreams.ts`, `src/engine/simulate.ts`, `src/engine/dateSearch.ts`, `src/engine/acaRegime.ts`,
`src/intake/intakeMap.ts`, `src/intake/stress.ts`. Tests: `healthcareStreams.test.ts`, a new `earlyDeath.test.ts` beside it.
1. `OverlayParams.coverByFuture`, optional: `{ people, entered, parts }`. `parts` is each person's own share of the price, for plain
   marketplace households too, from a new input of its own (`DateSearchInput.coverParts`). The existing `coverByPerson` stays absent where it
   is absent today: its presence is a switch. `validateParams` checks the new key as it does the lists.
2. A pure `streamsForFuture(inputs, deathOffsets)`: each person's stop and cover end at their death; from it their part of every price is 0;
   someone who could join the plan at work gets the discount from the year that plan ends, by a death too; a dead worker's pay leaves
   Medicare's income. `undefined` where nothing differs. A plain plan's future carries no `preMedicareCover`, as today.
3. `simulate` keeps the answers by the pair of deaths, each capped one year past the last year it can matter (the birthday-month year).
4. The year someone turns 65 by the month: `partYearsFor` takes who is living that year, and every pass of the future reads the same one.
5. Whoever reads the candidate's list as "does this run ever buy cover before 65" reads the futures too: `acaRegime.ts`, the
   marketplace disclosure, the Roth line picker, the solver's second-law check. `date` at its stop year has an all-$0 list and still
   has survivors who buy cover.
6. The dearer-premiums stress raises `coverByFuture` with the lists.
7. Done: forced deaths by hand on `date`, `health`, `healthcobra` and `datesolo`, dollars from each person's own share; the parts add up
   to the charge; `datesolo` and `healthcobra` no longer throw.

## U3. What else an early death reaches
1. **The 59½ hold.** Under the hold, a dead person's pre-tax money stays in their own slot until the survivor turns 60, and is open
   (26 U.S.C. §72(t)(2)(A)(ii)); then it rolls over as today. The Roth pot is held only by a living owner. `taxOverlay.ts`.
2. **The budget's year 0**: in `cashTermsForYear` alone, the first year no living person works where that comes first. The check in
   `validateParams` keeps the planned stop.
3. **Not built, each for a reason:** long-term care beside pay (the care drawer already says care can start before they stop); the
   survivor benefit reading the entered figure (it leans either way; needs a question); a pension not yet started keeps its survivor share
   (rosy; a line beside the share says so until B9 asks). The last two are filed.

## U4. The words
1. The lifespans row gains "In some futures, one of you passes before 65.", only where someone living is under 65. The one-person row:
   "In some futures, you pass before 65."
2. The life insurance card, where a policy pays and someone is under 65: "B9 counts futures where one of you passes before 65."
   The sentences that say nobody does go, with `neverPaysWhy`'s `before-65`.
3. The job-cover box: "Enter the dollars it would pay today." Amounts already saved were asked for from 65 on: the tower asks him.
4. The hold's drawer: "If one of you passes, the other can use the money left in that person's name."
5. The pension's survivor share: "If one of you passes before it starts, B9 still counts this share. So your answer can look better than it is."
6. The spending styles' "of 100" legend: its reason for "can differ a little today" gains this change. The figures are not measured again.

## U5. The price of it: the last commits, by themselves, on a day the tower sets
1. A ledger row, family `lifespans`, reach `lifespans-moved`: someone living under 65, or someone still working. Files: the two types,
   the two reads and the order in `staleness.ts`, `stalenessExposure.ts`, `reentryChrome.ts`, `pricingWitness.test.ts`.
2. `SOLVER_CODE_VERSION` + 1, `node scripts/record-dev-solve.mjs` alone, the moved tests, `pnpm verify:fit:rv`.
3. A row dated December 31 or later goes in one push with the seeds' build-year roll. Never in the marketplace pass's promote.

## Proof
Each cure red first, on a household worked by hand. The yearly loop timed against its parent on `date` (three pairs, alternating; slower by
more than 5% is a stop). The whole suite. One fresh reader. The bench of the measurement is the branch `wt-early-death-bench`, never main.
