# Birth months: the build plan (lane-birth-2, 2026-12-23)

> Both parts are the record of what shipped. Source of the law and the sizes: Part 1's report
> (`git log -1 --format=%B origin/ready/lane-birth-b18-1`) and its scratch patch (`git show origin/wt-lane-birth:projects/the-back-nine/scripts/birth-month/engine.patch`;
> its arithmetic only, never its shape). The job: `git show origin/tower/lane-birth-2:projects/the-back-nine/docs/tower/lane-birth-2.md`.
> Paths under `projects/the-back-nine/`.

**The problem.** With no birth month, B9 pays twelve months of Social Security in the year a claim starts. The law pays eleven checks for a January birthday
and none for a December one. It also prices the whole year someone turns 65 on Medicare, and in the full-retirement-age (FRA) year it
holds back the most the law could. All three need the birth month.

**The law used** (opened by Part 1 on govinfo.gov; a reader re-checks): 20 CFR 404.311 (first month owed: the month 62 is held all month, so
the month after the birthday month; from 63 the birthday month), 404.330 (the same "throughout" rule for a spouse at 62), 404.337(a) (widow(er) from the
month 60 is reached), 62 FR 6114 (each month is paid in the month after), 26 U.S.C. 86(d)(5) (tax follows the check), 20 CFR 404.410 (reduction counts
months from the first month owed), 42 U.S.C. 403(f)(3), 403(j) (only pay before the FRA month counts), 402(q)(7) and 20 CFR 404.412 (credited months),
404.434, 404.439 (how an excess is charged), 26 U.S.C. 36B(b) (the discount is a sum over months), 42 U.S.C. 426(a), 1395q (Medicare from the first of the birthday month).

## Ready 1, shipped: the claim year and the held-back checks

The rules as built live in `docs/architecture.md` §7.7 (*Birth months*) and in the header of `src/engine/birthMonth.ts`. What a later session needs beside them:

- **One field, one function.** `birthMonth` on a person (1 to 12, optional) is asked in the person drawer, which Profile → Family and the setup share. Never "still needed", never a day; clearing it deletes the key. Every count of a claim year goes through `checksInYear`.
  A best-ages search can call `claimStart` and `checksInYear` with no run at all.
- **The words.** A blank month: one line on Social Security and one under Cash Flows' notes by year, naming whoever is blank. With it in: the claim year's note says when it starts to pay, which can be the next January, or when it can, where pay can hold it back. The five "B9 doesn't ask your birth month"
  sentences now ask for it. With every month in, the two Settings lines go; the one on a survivor's first year stays, since the month of a death can't be known.
- **The working-year picture** names a claim in the first year with a check and the first full year after it (`claimFullYear`, `spousalFullYear`), never as the earnings test's step. A claim in the plan's first year while working makes that year short, and year 0's left over caps every later
  year's: gloomy, kept, because a raise after year 0 never lifts that cap for anyone.
- **Social Security's notes run on as one paragraph at his window on every plan**, and on a plan opened in a later year Summary's small lines join them: the new line would not fit the frame otherwise.
- **Hand figures** come from the CFR, written before the engine printed them: `src/engine/__tests__/birthMonth.test.ts`. Seeds `birthmonth` and `birthmonthhealth`; no older seed holds a month.
- **Left as it is, its own build: the spousal part is reduced from the lower earner's own claim age even when it starts years later** (the register's *Ages are whole years…*). Gloomy, and it moves plans with no month too.
- **Three blind readers** read the plan (34 faults). The ones that mattered: a widow(er)'s credits could pass her reduction months and throw; part-year totals fed to a loop that wants monthly rates; a December claim never tested; the plan's first January check paid though last December was held.
- **One fresh reader** read the build and confirmed six faults, all fixed: a held-back widow(er) was paid one January check (after the death, and when their own benefit starts that month); a start named on screen while pay held all of it; a start date for someone with no
  record of their own; a run-out note lost; two pages at odds in a December claim year.

## Ready 2, shipped: the year someone turns 65

The rules as built live in `docs/architecture.md` §7.2's *The year someone turns 65* and in the header of `src/engine/turning65.ts`; the hand figures in
`src/engine/__tests__/turning65.test.ts` (from 36B, Part B's printed prices and the age curve, written before the engine printed them). J and K below are the rule; L is where it landed.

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
- `Household.partYears` holds each split year's months and stretches, worked out once by `overlayHouseholdFor` (the month never rides `OverlayPerson`: every path would work them out again). One helper,
  `someoneOnMarketplace`, says someone holds a marketplace policy this year: the year loop's gate, the run-out tail, the withdrawal-order rail and `solveAnchor.ts` read it.
- `solveAcaFundedGross` and `conversionLines.ts` take the stretches through `slidingScalePtcByStretch`. `magiLandscape.subsidyLossPerDollar` takes none: its one reader, Health Care's marketplace anchor, is never a split year.
- `medicareChargeForYear`: base, surcharge and extras by each person's months. `count65`, `livingCount` and the enrolled counts stay whole (tax and household facts).
- `simulate.ts` and `taxOverlay.ts` input checks: a missing price in the 65th year fails on either route, never reads $0.
- `premiumsByPerson`: weight both sides by months. Health Care: that year is "marketplace, then Medicare", never one of the two; the yearly Medicare and marketplace prices (`medicareAnchor`, `medicareEraYear`, `acaAnchor`) are read from a FULL year; `mixedYears` never calls that year "one of you is on Medicare" unless it is true; `turning65Years` and
  the sentence "B9 counts that whole year on Medicare" keep only blank months; `solveAnchor`'s second window opens the year after. Medicare's START is dated by the year it is first billed, a part year or not;
  its PRICE by the first whole one. A split year stays one of `mixedYears`: its cover is judged on that whole year's income, so its room and odds count, and the card then uses words true of every year it names
  ("at least one of you still buys marketplace cover"). The next premium step reads the income of the first BILLED year, and prices a part year's bill over its own months (`medicareMonthsP50`), as that year's bill. The months are said on Health Care (its Medicare notes, and under each person's chart), and in Cash Flows' and Maps' notes by year (`src/ui/turning65Words.ts`).

### M. Proof
By hand from 36B before the engine: one 65th year at full price and one with the discount, two people with different months. Blank bytes, timing, pictures of Health Care's 65th year.

**Not built:** 59½, Pennsylvania's line, HSA months, the marketplace's age, a day of birth, the ages at death.
