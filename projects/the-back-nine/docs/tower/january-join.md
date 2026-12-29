# Lane `january-join`: the seeds' build year, five small sentences, then early deaths, as one line on main's tip

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-34`. Main is at saved shape 51, pricing ledger 37, solver 43, with promotes 17 and 18 on it.
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence. Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by side, as far as the machine's
> 4 cores and 15 GB allow. **After your branch's first push: no rebase and no force of any kind.** If main moves, say so in the report.

**The calendar.** From January 3 to 5 the tower does the marketplace-law pass and promotes it. Early deaths go live after that. So stage A may land on main at any time; stage B waits on its branch. No hurry on either; get them right.
Branch `wt-january`, cut from `origin/main`. Bring each build over commit by commit, each message kept (its `engine identity:` line above all). Leave out empty report commits and commits that only re-anchor citations; make their register words again by hand. At each stage's end run `pnpm doc:reanchor <the stage's own base>` once, then `pnpm verify:doc-stats`.

## Stage A: `ready/january-a`
1. `origin/ready/seeds-year-1`: its report's WHOEVER LANDS THIS ON MAIN. Record the solve again with `node scripts/record-dev-solve.mjs` alone, on a copy nobody edits.
2. Five small faults, no wrong figure in any. Confirm each in the code first (a test red on the old code), then the smallest true fix; if one is not real, say so. **The list is closed.**
   - Social Security's Summary table can show a LOWER count with a spending style than without it, and nothing there says why. Stress Test's table does (`stressTableLower`), only where every lowered row's lost futures had risen above the plan first. Same line, same condition, under Social Security's table and the Winner card's.
   - On paper, "None of it pays that year's bills" stands right before "Your home sale pays what you owe on …": the two read as a contradiction. And paper lists the home sale twice, under Income and under Goals: one place, with the other pointing at nothing.
   - Family's birth year note and the income drawer say "pays now" or "ended" from an age only reached later that year. Use the words `ready/jan-small-1` gave the Income cards (its item 3).
   - A what-if's refusal of a deposit says "the law's yearly limit" with no year. Name the plan's year (`railChrome.ts`).
Pictures of each at 1440x731 scale 2 and 390x844. Touched tests, copyGuard, `src/engine/constants/__tests__`, `devSeedsBuildYear.test.ts`, typecheck, lint, e2e typecheck, build, doc-stats. One fresh reader on the five faults alone (the seeds had theirs).

## Stage B: `ready/january-b`
`origin/ready/early-death-1` on top. Its report first, then the seeds report's FOR THE LANE THAT LANDS `ready/early-death-1` ON TOP: it names five files and what to do in each.
- **Solver 44** (main has 43). Ledger row 38, family "lifespans", dated **2027-01-06 as a stand-in**; list every place the day is typed, since the tower types the real day of the promote. With that date the browser gates show 2027's plans.
- The recorded solve again, alone. Then every browser figure the reports name, measured on this tree. A count of the simulation is typed as measured and named in the report; a figure that can be worked by hand is worked by hand.
- **The places where it meets what landed since it was cut, each with a test through the app's route:** a loan nobody could pay off (`unpaidLoan.test.ts`, and a death before the payoff year); a home sale that pays its loan, with one of the two gone before it; housing costs typed on a sale after an early death; one stock's fall under a style with a death that year;
  Social Security's Summary and the Winner card with a style; the plan that moves to 2027.
- Its one-pay couple's table again on this tree, three seeds of random numbers: the figures he will be told.
- **One fresh reader** (xhigh), cold, on the MEETING PLACES: the reports, this list and the joined tree, never the whole old diffs again. Fix what it confirms, test red first. No second round.
- Whole unit suite once in shards, `devSeedsStates.test.ts` included. The tower runs GitHub's six jobs on each stage's branch, so run only the browser arms whose figures you typed. The yearly loop is timed against its own parent.

**Commits:** the solver, the row, the recording and the browser figures last, in one run of commits, so the tower can set the day.
**In the report for B:** what he will see move and by how much, in made-up couples; every sentence new or changed by the JOIN; what the tower must type on the day.
If a stage will not come clean, stop there, push `ready/january-question` with what is wrong, and leave the earlier stage standing.
