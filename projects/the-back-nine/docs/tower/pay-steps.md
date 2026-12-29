# Lane `pay-steps`: pay that changes before the main job ends (a raise, a cut, part-time years)

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-35`. The owner ordered this on 2026-12-29. Your base, `origin/ready/january-c`, is at saved shape 51, pricing ledger 38, solver 44; main is at 51, 37, 43 until early deaths land.
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` hold for every sentence: read both whole first. Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by side, as far as the
> machine's 4 cores and 15 GB allow. **After your branch's first push: no rebase and no force of any kind.** If main moves, say so in the report.

**What he gets.** On a working person's pay card: "From 2028, $60,000 a year", more or less than today, several times. The date, the odds, the tax, the year tables and every page follow. Left blank, today's answer does not move by a cent.

**Read first:** the register's *Pay is one steady figure all the way to the stop date…* (`docs/backlog.md`: its Direction, its Prescription, its NEGATIVE), then the two builds to copy: `docs/plans/features/deposit-steps-build-spec.md` (the same question, asked of deposits: the saved form, the one reader, the drawer's rows, the move to a new year)
and `docs/plans/features/separate-stops-build-spec.md` (the smaller job after the first stop, `laterPay`).

**The picks are made (do not reopen):**
- Saved per person as dated changes: a calendar year and a whole yearly figure in today's dollars, never an amount added or a percent. One reader for "this person's pay in year t"; every reader of today's one figure goes through it, in one commit.
- A change to $0 is refused in plain words: that is a stop, and the stop year is where to say it (the register's NEGATIVE; never touch the engine's own test of who is working).
- The smaller job after the first stop stays as it is. Pay changes end when the main job ends.
- No pay growth curve, no bonus field, no second job, no "% of pay". No lever in the what-if tray, but a what-if that moves the stop year keeps the changes, and the tray says nothing false.
- One worker or two, both routes. A retired plan shows nothing.

**Where pay reaches, each with a figure worked by hand from an outside source:** the working year's income tax and payroll tax (the Social Security wage limit, the extra Medicare tax); the pay check (what a working year brings in against what it costs, and pay left over saved or spent); Medicare's premium two years later; the marketplace discount in years
with pay; Social Security's earnings test before full retirement age; Roth conversions and gains taxed on top of pay; the 3.8% surtax; a pay change in the year one of them dies early, and the late one's pay stopping (`ready/january-c`'s build); the date search, where a later stop must read the pay of the later year.

**What to say where, once, in plain words:** deposits don't follow the pay (he changes them on the account; warn where a year's deposits are more than its pay, and where a 401(k) deposit is); a workplace health plan can end with full-time hours, and B9 keeps it until the stop he gave; the Social Security figure he typed stays as typed, and lower pay before he
claims can make the real one lower.

**Do**
1. Branch `wt-pay-steps` from `origin/ready/january-c`. Map every reader of pay first (engine, intake, pages, words that say "steady" or "the same pay"), then measure in Node on the date seeds: a raise of a fifth, a halving, three years before the stop. Does the date or the grade move? Put the table in the spec.
2. A short spec, then the three blind plan readers on it, as the rules say (engine and saved plan both change). Fix what is real.
3. Build. Saved shape 52, the floor in its own commit. Presence-keyed: no key, same run, to the byte, proven for every dev seed. Read the ledger's and the solver's own rules and take a number only if they say so.
4. The plan's move to a new year (saved, and a setup kept in the browser): a change whose year has come becomes today's pay, and the page says so; a passed one is never dropped in silence.
5. Every sentence that calls pay steady becomes true in both states. R31 (`docs/product.md`), the accumulation record and `docs/plans/rightcapital-map.md`'s row are amended; the register's entry closes.
6. **Before the ready, one fresh reader** (xhigh), cold, on the whole diff: can an old answer move; does any page still read today's one figure for a later year; is each figure right in the year of a change, the year before and the year after?
7. Checks: the whole unit suite once in shards; typecheck, lint, e2e typecheck, build, `pnpm doc:reanchor` on your own base, `verify:doc-stats`; the browser arms of the pay card, setup's pay step and the money picture. The rest is GitHub's.
Pictures at 1440x731 scale 2 and 390x844, made-up couples, opened and looked at: the pay card with two changes, setup's step, Cash Flows across a change, the refusal of $0.

**It lands in January, after early deaths.** If it reaches double the size of the deposits build, stop, push what is whole, and give the cut to choose from. Push `ready/pay-steps-1` with the report the rules ask for, with a before-and-after table for four made-up couples: one worker and two, a raise and a cut.
