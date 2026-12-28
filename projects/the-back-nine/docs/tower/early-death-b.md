# Lane `early-death-b`: finish the build that counts deaths before 65

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.

**Start.** Read, in this order: the handoff `git log -1 --format=%B origin/ready/early-death-full`; the spec and its six steps at the top of
`docs/plans/features/early-death.md` on that branch; the measurement `git log -1 --format=%B origin/ready/early-death-measure`. The build is decided: finish it.

**Branch** `wt-early-death-b`, cut from `origin/ready/early-death-full`, then rebased ONCE onto `origin/main` before you push it anywhere (main has gained saved shape 50,
Stress Test's spending style and two sets of January fixes). After its first push: no rebase, no force of any kind, not even on your own branch. If main moves, say so in the report.

**Do**
1. The six steps of the spec. The whole unit suite after the rebase, in shards side by side; then every red read as a question about the change first, and work the
   sum again by hand where a test's figure rests on arithmetic in a comment. Never paste a new number to turn a test green.
2. **The meeting points with today's main, each with a test:** the first-year drop under a spending style and a death in that year; what investing costs; a home sale, a purchase and
   a loan after an early death; the plan moved to 2027 (a year older, so another year under 65); the plan for the one who is left.
3. The one-pay couple of the measurement, before and after, through the app's own route, with three seeds of random numbers: the table goes in the report, as a couple would read it.
4. The words, on every page that says who lives how long. No page says who dies when. Pictures at both sizes.
5. One fresh reader on the whole diff from main. Fix what it confirms.
6. **Last, each its own commit, so the tower can set the day:** the pricing-ledger row (the next number after main's; its day is `2027-01-05` as a stand-in), the solver version, the
   recorder's figures by `node scripts/record-dev-solve.mjs` alone, `dip`'s household tuned back to two dipped years. The dev seeds' build-year roll (`docs/backlog.md`, *The seeds' build
   year is 2026…*) is owed with a row dated 2026-12-31 or later: build it as the commit before the row, both in one push.

**It lands after the marketplace-law pass, about January 5.** No hurry, and no cut check. Push `ready/early-death-1` with the report the rules ask for.
