# Lane `seeds-year`: the made-up test plans take their build year as a setting, so the first price dated 2027 can land

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-34`. Main is at saved shape 50, pricing ledger 37, solver 42; another lane (`promote-17-join`) takes shape 51 and solver 43 tonight. You take neither.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by side, as far as the machine's 4 cores and 15 GB allow.
> **After your branch's first push: no rebase and no force of any kind.** If main moves, say so in the report.

**Why.** Every dev seed is a plan built in 2026 (`SEED_BUILD_YEAR`, `src/ui/devSeeds.ts`). The browser gate looks at each one on `GATE_DAY`, the day after the newest engine-pricing row (`src/engine/pricingVersion.ts`). So the first row dated 2026-12-31 or later turns
`devSeeds.test.ts`'s calendar arm red, on purpose. A finished build (`origin/ready/early-death-1`) waits for this: it changes prices and goes live in January.

**Read first:** `docs/backlog.md`, *The seeds' build year is 2026: the first engine-pricing ledger row of a later year…*, with its two NEGATIVES; then `git log -1 --format=%B origin/ready/early-death-1`, from *WHY THE ROLL IS NOT HERE* on, and its question 1. That lane tried the plain
roll: about 1,000 tests in some 60 files go red, most of them figures worked by hand on 2026's tables.

**The decision is made (do not reopen it): the build year becomes a parameter.** The browser gates get the year of `GATE_DAY`; the unit tests stay on 2026, whose hand-worked figures stay right. No figure is worked again by hand, none is pasted from a run, and the seeds never follow the wall clock.

**Do**
1. Branch `wt-seeds-year` from `origin/main`. Map who reads the seeds before you change them: the app's `?seed=` and `?vault=` routes, the aged plants (`AGED_PLANTS`, `viewDay`), the recorded solves (`devSeedsRecordedSolve.ts`), `pinSeedClock.ts`, the Caddie walk, `scripts/engine-sweep/`, the unit tests.
2. Make each seed a function of its build year: the same people at the same ages (birth years move with it), the same dated facts the same number of years ahead. Today's 2026 output stays the same to the byte, and one test proves it for every seed.
3. The browser route takes the year of `GATE_DAY`; the unit tests keep 2026 by default. Rework the calendar arm so it still fails if a page is ever viewed in a year its seed was not built in; plant that fault once and see it red.
4. **Prove the roll on a trial, never landed:** in a scratch copy, add a pricing row dated 2027-01-05 and run the whole of `verify:fit`, `verify:fit:rv` and the unit suite. Every red is a question about the seed first. A forward shift moves some seeds across a birth-year line (`failing`, 1953 to
   1954, crosses the deemed-filing cutoff), so a seed that exists to show one state must still show it: re-tune that seed for 2027 by its own written rule. A browser figure that must differ by year reads the year, or is re-derived from the hand-worked rule in its own comment.
5. `engine:identity` must still compare like with like: its seeds stay on 2026, or both sides get the same year. Say which and why.
6. Close the register's entry, or rewrite it to what is left. Typecheck, lint, e2e typecheck, build, `pnpm doc:reanchor` on your own base, `verify:doc-stats`, the unit suite once in shards.
7. One fresh reader on the whole diff: can a gate now pass while a page is wrong? Does any seed show another state in 2027 than its name promises?

**Touch no engine code, no app sentence, no saved shape, no ledger row, no solver number.** `engine identity: predicts none`. If the app itself is wrong with a 2027 seed, that is a find: write it at the top of the report with your pick, and fix it only if it is small.

**No hurry: it lands on about January 5, after the marketplace-law pass.** Push `ready/seeds-year-1` with the report the rules ask for. In it, list for the lane that lands `ready/early-death-1` on top: every file both touch, and what it must do with its row's date.
