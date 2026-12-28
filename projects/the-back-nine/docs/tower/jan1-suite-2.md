# Lane `jan1-suite-2`: does the unit suite hold with the clock in January 2027?

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.

**Why.** From January 1, 2027 every page of B9 reads a new year. On 2026-12-24 this was proven once: 11,201 of 11,201 tests at a January
clock, on main at `f1ad40f39`. 244 commits under `src/` have landed since (saved shape 33 to 49), so the proof is stale. Read the first one's
report before anything: `git log -1 --format=%B origin/ready/jan1-proof-b21-1`. It says how it moved the clock, what is red on purpose, and
who reads today.

**Branch:** `wt-jan1-suite-2`, cut from `origin/main`. Another cloud session, `jan1-walk-2`, walks the built app in a browser at the same
clock. That half is not yours.

**Do**
1. Move `Date` in EVERY process, worker threads and child scripts too: a preload through `NODE_OPTIONS=--import` (never one vitest setup file).
   `new Date()`, `Date.now()` and `new Date(<args>)` must keep their meaning; only "now" moves. A test that sets its own fake clock must
   still get it. Keep the preload outside the repo.
2. **Plant first.** One check that says "it is 2026" must go red under the preload, in a worker and in a child process. Remove it after.
3. The whole unit suite at 2027-01-02 12:00 Eastern, split by `--shard` into parts so that each command ends in good time. Every file must be
   counted once: add the shards' file and test counts and compare them with one plain run's list.
4. The files that read today, again at 2026-12-31 11:59 PM Eastern, 2027-01-05 6:00 PM Eastern and 2027-01-08 12:00 Eastern.
5. Sort every red: (a) the app is wrong in 2027: fix it at the cause, with a test that is red first; (b) a test typed or read the wrong day:
   fix the test; (c) red on purpose (`verify:aca` from January 6, and the other clocks in `TODO.md`'s *Dated* table): leave it and name it.
   A red with no home in (a), (b) or (c) is never waved through: say what it is.
6. `devSeeds.test.ts`'s calendar arm: confirm it stays green in January while the newest pricing row is dated before 2026-12-31.
7. Then read, in the code, each place under `src/` that reads the day and landed or changed since `f1ad40f39` (start:
   `git diff f1ad40f39 origin/main -- projects/the-back-nine/src | grep -nE "currentEpochDay|new Date|Date.now|thisYear|this year"`), and say
   in one line each what it does on January 1.

**Must not change:** the engine, the saved shape, the ledger, the solver, or any answer. A fix that would need one: say so and stop there.

**Ready by Tuesday 2026-12-29, noon Eastern.** If you are not done then, push what you have as `ready/jan1-suite-2-part`, with what is left.
Push `ready/jan1-suite-2` with the report the rules ask for. A clean result still gets a report commit.
