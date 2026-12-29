# Lane `jan-small`: eight small faults on screens he will use in January

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-34`. Main is `faf8c0619` or later: saved shape 51, pricing ledger 37, solver 43. You take no new number.
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence. Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them
> side by side, as far as the machine's 4 cores and 15 GB allow. **After your branch's first push: no rebase and no force of any kind.** If main moves, say so in the report.

**Why.** Finished builds reported these and left them for after New Year. None moves a date or the odds. The first is a figure that reads too good; the rest are sentences that are false or send him to a page that refuses him. They go live with the marketplace-law pass, about January 3 to 5.

**Read first:** FAULTS LEFT in `git log -1 --format=%B origin/ready/jan1-suite-3`; *Left, with my pick* in `git log -1 --format=%B origin/ready/promote-17-c`; ONE SENTENCE IS LOOSE in `git log -1 --format=%B origin/ready/promote-17-b`.

**Branch** `wt-jan-small` from `origin/main`. For each: confirm it in the code first (a test red on the old code), then the smallest true fix. If one is not real, say so and leave it. **This list is closed:** anything else you find goes in the report with your pick, not in the code.
1. **Probability's living after the money runs out, where a home sale was to pay a loan.** The money is gone long before the sale, so nobody pays the loan, yet the figure reads as if it were paid (about $26,700 a year against $13,800 in one made-up plan). Too good. Read how the figure is made before you choose the cure, and check the same case with NO
   sale (an early payoff the savings can't cover): if that reads too good as well, cure both in one place. If the cure would change the engine's yearly loop or any count of futures, stop at the finding, write the size of it, and do the rest.
2. On a 2026 plan shown as it is in 2027, a deposit change from 2027 on is held to 2027's limit in 2026 dollars but the refusal calls them "today's dollars" (it refuses $34,000 at "$33,200"); a what-if's refusal does the same with no year. Pick: "in 2026 dollars", the plan's own year, in the four strings together.
3. A pension that starts at a birthday later in the plan's first year reads "Now, for life" from January 1, and one that ends reads "Ended at 62" early. NEGATIVE: never change `<=` to `<` in `paysValue`; "It pays now" is stored as the current age.
4. Guardrails says someone "is already 80" in January of the year they turn 80. Pick: "turns 80 in 2027", the plan's own year.
5. Stress Test says "nobody in your plan is under 65" for someone who is 64 and turns 65 this year with no price entered, or on COBRA until Medicare. Pick: "B9 counts no marketplace cover in your plan, so there is no discount to change."
6. On a 2026 plan shown as it is in 2027, a 2026 sale's drawer says "set its early payoff year to 2026", and the loan's drawer refuses 2026. Make the two agree.
7. The card of a sale the plan has moved past shows the kept money before the loan ($400,000, not $103,684). One name: "keeps" is what is left once the sale's loans are paid.
8. Where a style is chosen but its count isn't worked out, five pages (Health Care, Cash Flows, Tax Estimate, the 1040, Calibration) end "Retirement → Analysis shows your plan with Guardrails, under Probability." It doesn't there. Pick: "Retirement → Analysis says why, under Probability." Only in those two states; the tests that pin the words change with it.

**Checks:** the touched tests, copyGuard, `src/engine/constants/__tests__`, typecheck, lint, e2e typecheck, build, `pnpm doc:reanchor` on your own base, `verify:doc-stats`; the browser arms of the pages you changed. The whole suite is GitHub's to run.
Pictures at 1440x731 scale 2 and 390x844 of each changed sentence, opened and looked at. One fresh reader on the whole diff: is each new sentence true in every state it can stand in?

Push `ready/jan-small-1` with the report the rules ask for: a line for each of the eight, before and after.
