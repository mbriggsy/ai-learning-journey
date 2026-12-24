# Birth months: the build plan (lane-birth-2, 2026-12-23)

> A working plan. Before each ready it is rewritten as the feature's short record. Source of the law and the sizes: Part 1's report
> (`git log -1 --format=%B origin/ready/lane-birth-b18-1`) and its scratch patch (`git show origin/wt-lane-birth:projects/the-back-nine/scripts/birth-month/engine.patch`;
> its arithmetic only, never its shape). The job: `git show origin/tower/lane-birth-2:projects/the-back-nine/docs/tower/lane-birth-2.md`.
> Base: main `1f55b3c35`, saved shape 29. Paths under `projects/the-back-nine/`.

**The problem.** B9 pays twelve months of Social Security in the year a claim starts. The law pays eleven checks for a January birthday
and none for a December one. It also prices the whole year someone turns 65 on Medicare, and in the full-retirement-age (FRA) year it
holds back the most the law could. All three need the birth month.

**The law used** (opened by Part 1 on govinfo.gov; a reader re-checks): 20 CFR 404.311 (first month owed: the month 62 is held all month, so
the month after the birthday month; from 63 the birthday month), 404.330 (the same "throughout" rule for a spouse at 62), 404.337(a) (widow(er) from the
month 60 is reached), 62 FR 6114 (each month is paid in the month after), 26 U.S.C. 86(d)(5) (tax follows the check), 20 CFR 404.410 (reduction counts
months from the first month owed), 42 U.S.C. 403(f)(3), 403(j) (only pay before the FRA month counts), 402(q)(7) and 20 CFR 404.412 (credited months),
404.434, 404.439 (how an excess is charged), 26 U.S.C. 36B(b) (the discount is a sum over months), 42 U.S.C. 426(a), 1395q (Medicare from the first of the birthday month).

## Ready 1: the claim year and the held-back checks

### A. The one function: new leaf `src/engine/birthMonth.ts` (imports nothing but `@shared`)
Months are counted from January of sim year 0 (month 0), so year t is months 12t to 12t + 11. The frame is the engine's own: the claim year is
`socialSecurityClaimAge − currentAge`, never a calendar year read off `birthYear` (two aged dev plants break that link on purpose).
- `assertBirthMonth(m)`: whole number 1 to 12, else throws.
- `firstMonthOwed(claimAge, m)`: months after January of the claim year: `m` at 62, `m − 1` from 63 on. (December at 62 is 12: the next January.)
- `ClaimStart = { owed, check }`. `claimStart(p)`: blank month: both `12 × claimOffset`. Known: `owed = 12 × claimOffset + firstMonthOwed`, `check = owed + 1`.
- `laterStart(a, b)`: the larger `owed` and the larger `check`, each by itself. The spousal part's start.
- `checksInYear(check, t)`: `min(12, max(0, 12(t + 1) − check))`. A December birthday at 62 gives 0, then 11, then 12. Blank gives only 0 or 12.
- `monthsPaid(annual, checks)`: 12 returns `annual` itself, 0 returns 0, else `round(annual × 100) / 12 × checks / 100` in whole cents.
- `firstFullYear(check)`: `ceil(check / 12)`.
- `claimYearChecks({ birthMonth, claimAge }, yearsAfterClaimYear)`: the same count with no sim frame, exported for the best-ages search.

### B. Where the month lives
`PersonInputs.birthMonth?: number` (1 to 12), after `birthYear`. It is saved, drafted and read by the engine through that one line. `buildPeople`
(`src/intake/intakeMap.ts`) copies field by field: add a conditional spread, never an `undefined` key. `validateParams` refuses a bad month.
`BenefitPerson` gains `birthMonth?`, and one helper `benefitPersonOf(p)` (in `benefitYear.ts`) replaces the hand-built copies in `simulate.ts`, `earningsTest.ts` and
`benefitYear.ts`; `socialSecurityView.ts` passes the month too.

### C. Amounts: a claim at 62 with a known month is 59 months early, not 60
20 CFR 404.410: the reduction counts from the first month owed. In `socialSecurityBenefit.ts` one `monthsEarly(claimAge, birthYear, birthMonth)` =
`FRA months − (12 × claimAge + (claimAge === 62 && month known ? 1 : 0))` is read by `ownFactor`, `spousalExcessFactor` and both credit paths, so the
deceased's record and the widow(er) cap follow. Only claims at 62 with a month in move.

### D. The two benefit-year functions (`benefitYear.ts`)
- `PersonOffsets` gains optional `own?: ClaimStart`, `spousalFrom?: ClaimStart`, set by `personOffsetsFor` only where a month moves them: `own` when the person's month is in;
  `spousalFrom = laterStart(theirs, the higher earner's)` when either month is in.
- `bothAliveYearBenefit`: with neither, today's two lines. With them, amount × checks. It also returns `ownChecks` and `spousalChecks` (0 or 12 when blank).
- A widow(er) benefit with the survivor's month in is reduced from the January it starts, `m − 1` months before the birthday (never before 60): 404.410(c). So the credits always fit.
- `survivorYearBenefit`: with the survivor's month in, the year is counted by checks. Widow(er) checks: 12, but `12 − m` in the year they turn 60 (`owed` from the birthday
  month). Own checks by `checksInYear`. Paid = widow(er) alone for the checks before the own claim, the larger of the two after. A widow(er) benefit that starts at
  a death still counts from January: the month of a death can't be known.
- **Solver:** `ssBenefitForYear` (`solveAnchor.ts`) drops its own copy and sums `bothAliveYearBenefit` over `personOffsetsFor`, in the same order (own, then spousal, person by person).
- **The survivor card's step** (`survivorIncomeStepMonthlyReal`): it measures "both in pay" at the later claim year; read `firstFullYear` where the month is in.

### E. The earnings test (`earningsTest.ts`), by the months owed
A couple with both months blank keeps every line of today's path. Otherwise, by piece and by month:
1. **Amounts are held month by month.** Each piece (own; spousal, or the widow(er) part above the own) has its full monthly rate from its first month owed and $0 before it. A part-year total is never spread over twelve
   months. In a survivor's own claim year the months before the claim hold the widow(er) benefit alone. `gross` is kept apart, by checks.
2. **FRA is one month:** `fraMonth = FRA months + m − 1 − 12 × currentAge`, sim frame; the survivor FRA the same way. Pay before it counts. A January birthday with FRA 67 has no test that year; 1959 births in January and February reach FRA at 66.
3. **Whether a year is tested is asked of the months OWED**, never the checks: a December claim is owed December and paid nothing that year.
4. **Cash is one check later.** What is held for January to November leaves this year's checks; December's leaves next January's (a whole check stays whole). Where someone works today and already collects, the year before the plan is
   charged the same way for its December alone, so the plan's first January check is held too. It credits nothing (months before the plan stay invisible).
5. **Credits:** each month held before the payee's own FRA month counts, FRA year included. While both live the raise is owed from the FRA month and paid a check later, but not in a month that is itself held back. In a survivor
   year the recompute starts the next January, as today (gloomy, only a widow(er) who works before FRA).
6. A blank person beside a known one keeps the stopgap for their own pay; `fraYearAtMost` and "until the birth month" come only from them.

### F. The working-year picture (`workingYearLedger.ts`)
- `claim` and `spousalStart` are named in the first year with a check (a December claim is named the next year).
- The year after a part year (1 to 11 checks) gets a new event code: `claimFullYear` ("This is Alex's first full year of Social Security.") for their own claim, `spousalFullYear` for a spousal part that began alone. It counts as a start, so a release
  or a credit beside it is still named. A claim in year 0 while working lowers the cap on saved left over (year 0's bottom line): kept, gloomy, in the record. Codes: `WORKING_YEAR_LEDGER_EVENT_CODES`,
  `CAN_LOWER_THE_BOTTOM_LINE` (false), `workingYearLedgerRows.ts`. The picture is computed on screen and never saved, so the list is not saved vocabulary.
- `afterRunOutClaimNote` (`analysisRuns.ts`) must not fire on that fill-up year of a claim already begun.

### G. The saved step
Optional per-person key, LABEL ONLY, main's newest plus one (30 on this base, likely 32: `wt-land-ss-i` holds 30 and 31; renumber at the last rebase). Every place it is typed: `model.ts` (the constant, its docblock lists),
`scenarioCodec.ts` (header ladder, `checkPersonV3`, `versionThirtyFieldIn`, the climb block, literal numbers), `docs/architecture.md` §7.3 (the older-reader judgment, the diagram),
`scenarioCodec.test.ts`, `session.test.ts`, `scenarioFromDraft.test.ts`, `setupDraft.test.ts`. The floor (`schemaVersionFloor.test.ts`) rises in its own commit after.
Older-reader judgment: an older copy would drop to twelve months, a rosier answer than the plan's own, so it must refuse: a bump is owed.
Clearing the month deletes the key (`buildPerson`, the way `withShown` does it; tested). The one typecheck-forced list is `PERSON_FACTS` (`factRegistry.ts`).

### H. The screens
- **Asked:** `PersonDrawer` (`FamilyDrawers.tsx`), one drawer for Profile → Family and the setup's Family step: the month in the same cell as the year. The kit `Select` can't be cleared, so
  its first item is "Not entered". Never in `missingRequiredFacts`, never a day. Label "Birth month (optional)". The closed card says "June 1960 (turns 66 in 2026)" when the month is in.
- **The blank line** (one sentence): "B9 counts a full first year of Social Security until you add Alex's birth month, under Profile → Family." One sentence for both when both are blank. Shown for a person with a benefit, a blank month, and a claim age at or above the current age.
  - Social Security: in `runNotes`, so Comparison and Summary have it, and on the settled page. `date` has about 6 px of frame left: run the notes on as one paragraph at his window on every plan, as aged plans already do; `datestale` already does, and needs its own px (`CLAIMS_AGED_SUMMARY_TRIM`).
  - Cash Flows: under "Notes by year", at the claim year, from the run's own people (a what-if can move the claim). `TableMeta` gains an optional `claims` list. With the month in, the claim year's note is
    "Alex's first Social Security payment comes in January 2034."
- **The five "B9 doesn't ask your birth month" sentences** (`workingLedgerHeldBackNoteUntilBirthMonth`, `workingLedgerSsHeldBackAtMost`, `workingLedgerLaterAtMost`, `assumptionWorkingYearCheckFullYearClaim`,
  `assumptionWorkingYearCheckBirthMonth`): reworded to "until you add…", naming who is still blank. The two Settings lines go when every month is in, but the fact that a survivor benefit counts for its whole first year stays in a
  line of its own. The first one says any start age, and drops "a little".
- "Starts in 2033" stays the claim year in every list: it is the year they start, and the first check can be the next January.

### I. Proof
- Blank: every dev seed and aged plant through `scripts/engine-sweep` against main, one $1 plant as the control. The unit suite unmoved except the lines above.
- By hand from the CFR, written BEFORE the engine prints them (`src/engine/__tests__/birthMonth.test.ts`): January, June and December at 62 (10, 5, 0 then 11 checks), 67 and 70 (11, 6, 0); two claims in one year;
  a spousal part (PIA $3,000 and $1,000 a month; the lower earner at 62, the higher at 67); a survivor's own claim year and the year they turn 60; one held-back year with its credit; a couple with one month in.
- Part 1's table for its five households, run again; each difference explained (known already: the credit's month pays one check less; a January check after a December held back).
- The year loop timed against its own parent. Pictures at both sizes. New seeds `birthmonth` (a couple still working, June and December) and `birthmonth62`, none added to an old seed.

- A claim with a Social Security cut on, once the cut is on main: both count (one test).
- An older plan opens; a half-typed setup crosses the step; a month set and then cleared leaves no key; random months through the seeded earnings-test population.

### The order
(1) the hand figures and the function; (2) the field, codec, `PERSON_FACTS`, drawer, card, in one commit; (3) the floor; (4) the engine; (5) the picture and the words; (6) the register and `architecture.md` §7.7's annual frame.

### Left as it is, and said in the report
**The spousal part is reduced from the lower earner's own claim age even when it starts years later** (the higher earner files later). The law reduces it from the month it starts (42 U.S.C. 402(q)(6)). Today's behaviour, gloomy, up to about
$6,200 a year for someone with no record of their own. It moves plans with no month too, so it is its own build.

## Ready 2: the year someone turns 65

### J. The rule
Months before the birthday month (`m − 1`) stay as they were: on the marketplace, or on cover at work while the job lasts ($0 here). Medicare is billed from the birthday month. It applies when Medicare starts at 65 itself
(`onset = 65 − currentAge`) and after the plan's first year; someone 65 in the first year keeps today's reading, and the sentence that says so, since no marketplace price was asked for them. Cover at work that lasts past 65 keeps today's whole year.

### K. The discount, month by month
36B(b): each month's credit is the lesser of that month's premium and what its benchmark costs over a twelfth of (percentage × the whole year's income). So a split year is up to three stretches
`{ months, share }`, share being that stretch's part of the year's price by the age curve, and the discount is `Σ min(enrolled part, max(0, benchmark part − contribution × months / 12))`.
Part 1's patch summed the year first, which is wrong when two people are covered for different months. Stretches are worked out once per run, by array index, held as shares (a stress copy multiplies the prices).
No split: the literal old expression, no `× 1`.

### L. Sites
- `escalateQuote` (`intakeMap.ts`): add the person's 65th-year share × `(m − 1)/12`; its ages arrive filtered, so the months arrive aligned with them.
- `OverlayPerson` gains the month. One helper says "someone holds a marketplace policy this year", read by the year loop's gate, the run-out tail, the withdrawal-order rail and `solveAnchor.ts`.
- `solveAcaFundedGross`, `slidingScalePtc`, `conversionLines.ts`, `magiLandscape.subsidyLossPerDollar` take the stretches.
- `medicareChargeForYear`: base, surcharge and extras by each person's months. `count65`, `livingCount` and the enrolled counts stay whole (tax and household facts).
- `simulate.ts` input checks: a missing price in the 65th year must fail, not read $0.
- `premiumsByPerson`: weight both sides by months. Health Care: that year is "marketplace, then Medicare", never one of the two; the yearly Medicare and marketplace prices (`medicareAnchor`, `medicareEraYear`, `acaAnchor`) are read from a FULL year; `mixedYears` never calls that year "one of you is on Medicare" unless it is true; `turning65Years` and
  the sentence "B9 counts that whole year on Medicare" keep only blank months; `solveAnchor`'s second window opens the year after.

### M. Proof
By hand from 36B before the engine: one 65th year at full price and one with the discount, two people with different months. Blank bytes, timing, pictures of Health Care's 65th year.

**Not built:** 59½, Pennsylvania's line, HSA months, the marketplace's age, a day of birth, the ages at death.
