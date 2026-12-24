# Lane `lane-birth-2`: birth months, the build (the tower's brief, 2026-12-23)

Read `origin/tower/rules:projects/the-back-nine/docs/tower/cloud-builder-rules.md` first, whole, and follow it. Paths are under `projects/the-back-nine/`. The tower is `b9-sitdown-18`.

**Part 1 is done and is your source:** `git log -1 --format=%B origin/ready/lane-birth-b18-1` (the law, rule by rule, with what each moves) and, on `origin/wt-lane-birth`,
`scripts/birth-month/` (README, results.md, the measuring patch at 9a0e3c4f1). Read the report whole. Its Part 1 brief, with the register's words: `git show origin/tower/lane-birth:projects/the-back-nine/docs/tower/lane-birth.md`.
The patch is a scratch switch, not a build: take its arithmetic and its tests, not its shape.

## Why it goes now
**B9 pays twelve months of Social Security in the year a claim starts. The law pays eleven for a January birthday and none for a December one.** That is the rosy side, on every plan with a claim ahead, and it moved a
working couple's date by a year. Calm-but-wrong is the sin this app exists to avoid.

## What he gets
A birth month beside the birth year for each of them. With it, the first year of Social Security counts only the checks that arrive, the year someone turns 65 counts marketplace months and then
Medicare months, and the checks held back while working follow the real months.

## Build, in two readies
**Ready 1 (`ready/lane-birth-2-b18-1`):**
1. **Asked:** the month on each person's card and in the setup's step for the two of them, right beside the birth year. Never in "still needed", never a day (Part 1's fork: one birthday in thirty, one check, once).
2. **Blank keeps today's reading to the byte.** While a month is blank and a claim is still ahead, one plain line says so where the claim year's money shows (Social Security, and Cash Flows' first claim year): B9 counts a
   full first year until he adds the birth month, under Profile → Family. The line goes for the person whose month is in. The lines that say "until B9 knows your birth month" today go the same way.
3. **The claim year, by its checks:** paid in the month after it is owed; at 62 the first month owed is the one after the birthday month. Every place that works out a benefit year reads ONE function of birth year, month and
   calendar year: `personOffsetsFor`, `benefitYear.ts`, `earningsTest.ts`, the working-year picture, and the Roth solver's own copy (`ssBenefitForYear`, `src/engine/solver/solveAnchor.ts`). Spousal and survivor parts too: Part 1 measured
   no household with a spousal benefit, so work one by hand from 20 CFR part 404.
4. **The checks held back** in the full-retirement-age year, and the credit's month (rows 4 and 5): same file, same function.
**Ready 2 (`ready/lane-birth-2-b18-2`): the 65th year.** Months before the birthday month on the marketplace (or on cover at work while the job lasts), Medicare from the first day of it, the discount as a sum over its months judged on the
whole year's income. Part 1 names the files. `lane-health2` is changing the same price lists: rebase over it if it is on main, and keep its kinds of cover.
**Not built:** 59½ (it needs a rule for a part-shut year; the report says why), Pennsylvania's line, HSA months, the marketplace's age (`lane-mkt-age` has it), the ages the two of you die at.

## Kind and order of work
Engine and saved shape; one step, both months in it, main's newest plus one at your LAST rebase, the floor in its own commit after it. Ready 2 takes no step. Presence-keyed: no ledger row, no solver number, `engine identity: predicts none`.
Do NOT add a month to any existing dev seed: plant new ones. Three blind plan readers first (one on the Social Security months alone, against the CFR; one who opens every reader of an age or a benefit year; one on the saved step). Then
the build. Then ONE fresh reader before each ready. Other lanes take shape numbers tonight (purchases, a Social Security cut, history, care boxes): list every place yours is typed.
**With a Social Security cut on** (`socialSecurityCutPct`, landing now) the cut and the short year both count: one test. The best-ages search (`lane-ages`) will read your function: export it cleanly.

## Proof
- Blank: every dev seed and aged plant byte for byte as main, one planted dollar as the control. A plan at the older shape opens; a half-typed setup crosses the step.
- By hand, from the law, before the engine prints them: a January, a June and a December claim year at 62, at 67 and at 70; two who claim in one year; a survivor; one held-back year; one 65th year with and without the discount.
- The report's own table again on your build, for its five made-up households: say where a figure differs from Part 1's and why.
- A timing of the year loop against its own parent (TODO.md's last landmine).
- **The WHOLE unit suite once before each push,** in parts; `devSeeds.test.ts` alone; typecheck, lint, the e2e typecheck, build, `verify:doc-stats`; the fit arms of the setup, Family, Social Security, Cash Flows, Health Care, Retirement Details.
- Pictures at 1440x731 (device scale 2) and 390x844, each opened: the setup's step, the card, Social Security blank and filled, Cash Flows' claim year, Health Care's 65th year. Close or cut down the register's entry with what shipped.
Sentences by `docs/app-words.md`. Reports are the last commit's message. Never push again under a name the tower gave to another session. Then stop.
