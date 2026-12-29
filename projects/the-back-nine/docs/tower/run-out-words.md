# Lane `run-out-words`: Probability's "Futures that run out" becomes something a person can read

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-34`. Main is at saved shape 51, pricing ledger 37, solver 43. You take no new number.
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` hold for every sentence: read both whole first. Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by side, as far as
> the machine's 4 cores and 15 GB allow. **After your branch's first push: no rebase and no force of any kind.** If main moves, say so in the report.

**The fault.** On Retirement → Analysis → Probability, with a spending style on, the text under the chart is five headed blocks of running prose. "Futures that run out" is about 20 sentences and 15 figures in ONE paragraph, on the laptop and the phone. Every figure is right. Nobody can read it. The household is one careful person with no finance training.

**What it must become.** The figures that come in pairs (two of you living, one of you alone; with the style, without it) stand in a small table with plain row names, and what is left is a few short sentences. Look at the other blocks there too ("Futures with a cut", "Cuts just after one of you is on your own", what a typical year spends): the same cure where it helps, and
nothing where the block already reads well. The tables `styleTableView.ts` and `StyleTable.tsx` draw on Stress Test are the house pattern: reuse them.

**Hard limits**
- No figure, count or rounding changes, and none is lost that a person needs: for each figure and each hedge now printed, the report says where it went, or why it is not needed (it repeats another, or no one could act on it). Cut first, then move, then reword. A hedge that keeps a sentence true stays, or its sentence goes.
- "Calm but wrong is the sin": a future that runs out, and living under the part that can't be cut, must not read softer than today. The bad news stays above the detail.
- No engine, intake, saved shape, ledger or solver change. Colour is never the only signal. A phone never scrolls sideways.
- Every state the block prints in keeps a true text: retired and working, two people and one, Guardrails and Floor and Ceiling, none or all of the futures running out, a loan nobody could pay off (`afterRunOutPayoffMissed`), only the essentials with a date, the style not worked out. List the states and how you saw each.

**Do.** Branch `wt-run-out-words` from `origin/main`. Load the project skill `back-nine-design`. Read the sentences' tests first, they pin the facts each one protects. Build it. Then one fresh reader (xhigh), cold, given only the before and after pictures and texts and the code: is anything false, softer, or lost; could a tired person say back what it told them?
Checks: the touched tests, copyGuard, `src/engine/constants/__tests__`, typecheck, lint, e2e typecheck, build, `pnpm doc:reanchor` on your own base, `verify:doc-stats`, and Probability's browser arms. `origin/ready/january-b` waits to land after you: say which of its lines you meet (`git merge-tree`).
Pictures at 1440x731 scale 2 and 390x844, before and after, for a retired couple whose plan is weak and one whose plan is strong.

It goes live with the marketplace update, January 3 to 5. Push `ready/run-out-words-1` with the report the rules ask for. If it grows past that one page, stop and push what you have.
