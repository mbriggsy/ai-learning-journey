# Lane `unpaid-loan`: a loan nobody could pay off is still owed after the money runs out

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-34`. Main is at saved shape 51, pricing ledger 37, solver 43. The next promotes: the marketplace-law pass, January 3 to 5, then early deaths (`origin/ready/early-death-1`).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence. Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by side,
> as far as the machine's 4 cores and 15 GB allow. **After your branch's first push: no rebase and no force of any kind.** If main moves, say so in the report.

**The fault.** `git log -1 --format=%B origin/ready/jan-small-1`, ITEM 1: read it whole; it has the cause, two made-up plans with figures, every page that shows it, and a rough try. In short: a loan's yearly charges are worked out before any future is run, so in a future whose money runs out BEFORE the early payoff year, nobody pays
the loan, yet its payments stop as if somebody had. The living left after that year reads too good (about $20,574 a year against $11,982 in one plan). Two mirror images: with no sale, the payoff year itself reads too LOW, because the whole lump is charged to a year that can't pay it; and Retirement Details' spending style chart has the same fault.

**The rule to build.** In a future whose money has run out and that could not pay the early payoff, the loan goes back to its own usual payments, on its own schedule, until it is paid or the plan ends. A payoff made while there was money stays as it is, to the byte. A sale's money that reaches nobody pays nothing.
A payoff the household could pay in part: choose the plain, careful reading, say which, and why.

**What must not move:** how many futures last, the date, the odds, a recommendation's ranking, any plan with no early payoff, any future that never runs out. If one of these moves, stop and write the finding. What does move, on purpose: the living after the money runs out, and the count of futures with a year of nothing to spend.

**Do**
1. Branch `wt-unpaid-loan` from `origin/ready/jan-small-1` (it lands first). A short spec first: the rule above in the engine's terms, every reader of the figures that move, the pages and their sentences. Then the three blind plan readers on it, as the rules say, since it is engine work.
2. Build it presence-keyed: a plan with no early payoff sends the engine nothing new. One place in `src/engine/simulate.ts`, and the same in the steady-market line if a page reads it. `origin/ready/early-death-1` changes that file too and lands later: keep your change small and in one block, and list in the report every line of that build it will meet.
3. Expected figures by hand, from the loan's own schedule (DND 012), never from the engine. Through both routes: retired and working; with a sale and without; a payoff before, in and after the year the money runs out; one of the two gone; a spending style on.
4. Cash Flows' later rows and the income chart drop the payment too. Say what each shows after your change. If the same figure can feed them, use it; if not, their sentence must be true.
5. Versions: does a saved plan's shown figure move in a way the pricing ledger's own rule covers? Read that rule, answer it in the report, and take a number only if it says so (a row dated 2026-12-31 or later needs `ready/seeds-year-1` under it: then leave the row as the last commit). Same for the solver's number.
6. A change in the engine's yearly path owes a timing against its own parent. Commit messages carry `engine identity:` with what you predict.
7. One fresh reader on the whole diff. Pictures at both sizes of Probability's "Futures that run out" and the style chart.

**It lands in January.** Push `ready/unpaid-loan-1` with the report the rules ask for, with a before-and-after table for four made-up couples. If the build passes twice this size, stop, push what you have with a cut to choose from.
