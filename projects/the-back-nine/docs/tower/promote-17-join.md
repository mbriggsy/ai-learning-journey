# Lane `promote-17-join`: put four finished builds on main's tip as one line of commits, and prove the places where they meet

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-34`. Main is at saved shape 50, pricing ledger 37, solver 42.
> The last promote before New Year is on the evening of Wednesday 2026-12-30 (Eastern). `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md`
> still hold for every sentence. Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by side, as far as the
> machine's 4 cores and 15 GB allow. **After your branch's first push: no rebase and no force of any kind.** If main moves meanwhile, say so in the report; the tower handles it.

**Every build here is finished, tested and read by its own fresh reader. You build nothing new.** You join them, cure what only shows where two of them meet, and prove it.
**Three stages, each one a commit the tower can promote by itself.** Each stage stands on the one before, in a straight line. If a later stage goes wrong, the earlier ones still go live. So push each as it is ready and carry on.

Branch: `wt-promote-17`, cut from `origin/main`. Bring each build over with `git cherry-pick` or `git rebase --onto`, commit by commit, each message kept (its `engine identity:` line above all).
**Leave out** every empty report commit, every `FULL` commit, and every commit that only re-anchors line citations; where such a commit also changed words in the register, make that change again by hand.
At the end of each stage run `pnpm doc:reanchor <the stage's own base>` once, commit it, then `pnpm verify:doc-stats`. Count the register's open and closed entries afresh; both downsizing and the stress style close one.

## Stage A, wanted first and fast: `ready/promote-17-a`
`origin/ready/jan1-suite-3` (report: `git log -1 --format=%B origin/ready/jan1-suite-3`). It holds January faults and must be live before New Year. One conflict, `CareOdds.tsx`: take main's whole file (that commit is then empty: drop it).
Run the planMove, IntakeApp, balancesFields, drawerSave, accountFields and stepper tests, copyGuard, `src/engine/constants/__tests__`, typecheck, lint, the e2e typecheck, build, doc-stats. No new reader: the build had one. Push it, and go on.

## Stage B: `ready/promote-17-b`
1. `origin/ready/stress-style-b-1` (its report has the LANDING rules: follow them; it names the three files, whose line wins in each, and the tests to run).
2. `origin/wt-fix-17`, its two commits: one stock's fall is seen by a spending style, and every page gives the real reason where only the essentials have a date.
   `origin/tower/fix17-trial` is an earlier hand's trial merge of the same two builds, with the three conflicts resolved. **Read it for its choices; never land it:** its stress style is an older commit.
What this stage must prove:
- A stock fall in a what-if, then stressed, keeps its style AND the dollars lost (`SpendingRule.lostTodayReal`), on a retired seed and on a working one. That test failed on the trial merge without `fix-17` ("unstressed: expected undefined to be 80000").
- **Social Security's Summary now reads the style.** So where a style is not read there, the reason is `enteredRuleScope`'s, not `planRuleScope`'s, or the page gives a false reason. Two exceptions never read a style: the page where
  every benefit has started, and Every age, which gives its own reason (`claimsSearchWhyWithout`). The trial merge's `Shell.tsx` has this.
- **One list of the reason each page prints**, in the report: Snapshot, Stress Test, Health Care, Social Security (Summary, Comparison, Every age), Cash Flows, Tax Estimate, the 1040, Tax Strategies, Calibration, the plan on paper; in four states: the style read,
  only the essentials have a date, the hold figure blank, the style not worked out. Read it off the running app where a seed reaches the state, off the code where none does, and say which. No page may say something false of itself.

## Stage C: `ready/promote-17-c`
`origin/ready/downsize-b-1` (its report: THE LANDER MUST). It takes saved shape 51 and solver 43; no ledger row. The floor rises in its own commit after the step, as in the branch. After joining, run `node scripts/record-dev-solve.mjs` alone again: only the date and the solver version may change.
Reword the title of `1010aaad6`: nothing in it is unfinished. In `reentryChrome.ts` and `trayView.ts` keep both sides.

**Known to be wrong if you only merge: two builds cured the same fault.** For a loan he meant to pay off early in a year the move to 2027 passes, stage A asks with `balancesMoveLoan` (found by `loansPaidEarlyBetween`), and downsizing asks with
`balancesMovePayoff` and `loanCountsPaid` (found by `payoffsPassed`). Both sit in `balancesFields.ts` and `planMove.ts`, so he would be asked twice. End with ONE finder and ONE question on each path (the balances drawer before the move, the line over
the pages after it), delete the other with its copy keys, and keep every case either side's tests cover (one finder drops loans their own payments ended; the other keeps only a payoff with money in it). Pick: stage A's sentence, since it has the after-the-move form.

**Then read these meeting places in the code, each with a test where a wrong answer could come:**
1. The move to 2027 of a plan with shape 51's new fields: housing costs typed on a sale, a sale in 2026 whose loan it pays, a sale in 2027. In a saved plan, and in a setup kept in the browser, which moves by itself with no drawer. Is anything dropped, charged twice, or not asked about?
2. A home sale that pays a loan, in a plan with Guardrails and with Floor and Ceiling: the share, Stress Test on your plan and on a what-if that leaves the sale out or moves it, the two new tables (Social Security's Summary, the Winner card).
3. A what-if that holds a stock fall AND moves or leaves out the sale, with a style on (`whatIf.ts`, `whatIfRun.ts`, `model.ts`).
4. The tray's notes together: the sale's, the IRA deposit's, the stock fall's. Does each still say something true when the others are there?
5. What it costs to invest (shape 50) on the money a sale leaves; the date search with a sale in it and a style on.
6. What the new sentences of stages B and C say on January 1: "this year", a typed 2026, a limit, on a plan moved to 2027 and on a 2026 plan shown as it is. The three January passes before this one found their faults by READING, not by tests.

**One fresh reader** (xhigh), cold, on the MEETING PLACES of the finished stage C: give it the four reports, the list above and the joined tree, never the four whole diffs again. Fix what it confirms, test red first. No second round.

**Checks on stage C's final code:** the whole unit suite ONCE, in shards, at a January clock, 2027-01-02 12:00 Eastern (how: `git log -1 --format=%B origin/ready/jan1-suite-3`, THE CLOCK; plant first; `--require` beside `--import`); the tower runs GitHub's own six jobs at
today's clock on each stage's branch, so don't repeat those. Typecheck, lint, e2e typecheck, build, doc-stats. The browser arms of the pages where two builds meet: `-g "RC11"`, the Social Security and Winner arms, the care bars, the `homesale` and `mortgage` seeds.
**Pictures** at 1440x731 scale 2 and 390x844, opened and looked at: the balances drawer asking about a loan (nobody has seen it in a browser), the line over the pages after a kept setup moves, Stress Test on a what-if with a style and a sale, the tray with a sale left out and a stock fall.

**Every sentence that is new or changed by the JOIN itself goes in the report. So does anything he will see that differs from the four reports.**

**Wanted:** stage A within the hour, B and C by 9:00 AM Eastern on Tuesday 2026-12-29 if they are clean. A stage that will not come clean: stop there, push `ready/promote-17-question` with what is wrong, and leave the earlier stages standing.
