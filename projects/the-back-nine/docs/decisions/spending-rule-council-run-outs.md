# Gap 9: Probability's run-out words, three council rulings (2026-12-13 and 2026-12-14)

> Three councils ruled, in turn, how Probability's rule block speaks of futures that run out of money: which futures
> the worst 1 in 10 counts (`wf_a4311f41-1e3`, 2026-12-13), what the caption says where that worst 1 in 10 ran out
> (`wf_8992970e-325`, 2026-12-14), and whether a run-out count may say "still", with the futures the rule loses and
> saves (`wf_bb695dec-cde`, 2026-12-14). Each sat with 21 agents, full: the clerk, nine openers (the six core seats,
> with the design engineer, the motion designer and the accessibility auditor seated by the workflow's own match), a
> rebuttal round, the red team and the chair; no seat abstained; each is council-decided and executed. The Honesty
> Hawk's veto fired in all three and each ruling honours it, so none is live. Together they **amend R13's items 2
> and 3** of the reacting-spending plan (`docs/plans/features/reacting-spending-build-spec.md`) and **refute the
> premise of item 5** of the caption ruling (`spending-rule-council-u7-caption.md`: that "1 in 10 … or less" was a
> true share of all futures). This file holds each ruling in short: what was measured, the ruling, its rationale and
> confidence, the veto, the dissent with what would flip it, and what was built. **Each debate whole** (the dossier,
> every seat before and after the red team, the red team's attacks and the chair's verdict) **is kept in the session's
> record folder, outside the repo**, beside its ruling (`council-<name>.md`):
> `b9-100-u10-chair\council-run-out-population-result.json`, `b9-102-u10-fix2\council-ran-out-caption-result.json` and
> `b9-102-u10-fix2\council-still-result.json`. The measurements sit there too (`b9-100-u10-chair\measure-digest.md`, its
> section "m7-worst-year"; `b9-102-u10-fix2\m3-ranout\`, `report.txt` and `saved-report.txt`;
> `b9-101-u10-read\builder-C.txt`, the fit gate).

## Ruling 1: which futures the worst 1 in 10 counts (`wf_a4311f41-1e3`, 7 of 10)

1. **What was measured** (one seat, checked by a second through the engine, on `budgetguardrails` at the app's 2,000
   futures). Fact 2 printed "With Guardrails, 1 in 10 futures have a year's spending, not counting medical, at 73% of
   what your plan spends, or less: about $43,500 a year instead of about $59,600 for the two of you." The fold ranked
   every future by its lowest year, but read a future that runs out only up to its run-out year, and took that year
   at what the rule asked for. Counting the years after a run-out at what income can pay (an upper bound), at least
   328 of 2,000 futures (16.4%; at most 332) have a year at or below 73%, and the true 1-in-10 level is 70%: $41,600
   against $59,600, the couple's essentials. Counted over only the 1,826 futures that never run out, 158 (8.65%) have
   such a year. So the printed figure read rosier than true over all futures, and the caption ruling's item 5 premise
   is refuted.
2. **The ruling.** One population for every caller: all futures, with both halves of a pair read over the same
   futures. In the engine (the rule's reading only; no dollar of any run moves), a future that runs out ranks below
   every funded level, by a branch on its run-out year and never by a ratio; it counts among the futures at or below a
   level; it is never a tie's representative; its run-out year feeds none of the on-a-limit figures; and a pick that
   ran out carries a flag and no level, so no level or never-below sentence can be printed from it.
3. **The words.** A pick on a limit keeps the pinned form. Off a limit, where the plan has run-outs, the rank forms
   say "run out of money or have a year’s spending …" (a pair: "the money runs out or …"). The never-below form drops
   "while their money lasts". Where at least 1 in 10 futures run out, fact 2 keeps the pinned form if a funded year met
   a limit; otherwise it ends after its count, and the caption prints fact 3's run-out count. Wherever any future runs
   out, fact 3 adds "Once a future’s money is gone, it spends only what your other income pays.", true by
   construction, a stopgap until the engine prices a year after the run-out (the register's Tier 0 entry *After a
   future's money runs out…*).
4. **The veto, honoured.** It fired on keeping the old fold, on a fix to fact 2 alone (the pair captions would keep the
   old figure), and on a separate population of surviving futures for each side of a pair (it undoes the shared-draw
   comparison, and "never below" grows likelier as run-outs rise).
5. **The rationale.** The measurement refutes the premise. A tail hedge on today's figure (option (a)) would leave a
   lead count that is measured false. Reading only the futures that last, side by side (option (c)), led the
   openings, but the red team broke it: a separate population per side undoes the shared-draw comparison on a pair,
   "never below" grows likelier as run-outs rise, and "1 in 10" beside the row's "9 of 10" gets matched to the failing
   tenth. Every seat for (c), and the architect, moved, so all nine ended on one population. The pinned count is an
   event count over funded years and claims no ordering, so it keeps its words; the forms that rank count run-outs
   through the ordering, so they name the run-out. Run-out years leave the limit figures because they were recorded at
   the rule's ask, not at what was paid.
6. **Confidence: 7 of 10 (medium).** Nine of nine converged after the red team's hit, and the measurement is checked by
   a second seat. Capped at 7 because the amended shape went unattacked by the red team, the split over where to name
   the run-out is the chair's synthesis rather than a vote, and the count, each seed's routing and the caption's fit
   were unmeasured when it sat.
7. **The dissent** (the Honesty Hawk and the accessibility auditor, with the architect's hold): name the run-out in
   every form, the pinned one included, since the caption is the sentence a screen reader speaks and fact 3 is never
   heard. **What would flip it:** a cold read of the pair states and the spoken chain shows readers taking the pinned
   essentials as the worst case once the money runs out, AND a wording is found whose dollar colon does not hang the
   essentials' dollars on futures that ran out. A minor opposite dissent (the minimalist, the design engineer) would add
   no run-out words and no fact-3 line; it wins if the measured routing shows no household prints a rank form with
   run-outs. That routing (below) found one shipped seed that does, `datencguardrails`.
8. **Built** (the engine in `73f5bce12`, with `68325b34b`, which moved the engine's median to a module of its own;
   the words in `68f98e550`). The reading's new shapes are `RuleDeepestRanOut` in `src/shared/model.ts` and the sort
   in `reduceRuleFacts` and the funded-years loop in `foldRuleFuture`, `src/engine/spendingRule.ts`. As routed on the
   seeds: `budgetguardrails`' fact 2 moved to the pinned form at its essentials, $41,600 instead of $59,600;
   `dateguardrails` at its rule date returns a ran-out pick whose funded years met a limit, so it keeps the pinned
   form; `datencguardrails` prints the rank form with run-outs ("With Guardrails, 1 in 10 futures run out of money or
   have a year’s spending at 60% of what your plan spends, or less: about $35,300 a year instead of about $58,500 for
   one of you."). The council's "never run out of money" fails the copy guard's certainty pattern, so the never-below
   form with run-outs reads "at least 9 in 10 futures last and never spend below what your plan spends" (the pilot's
   call, his to overrule).

## Ruling 2: the caption where the worst 1 in 10 ran out (`wf_8992970e-325`, 7 of 10)

1. **What the second cold read found.** On `budgetguardrails` saved through the Living drawer with a typed 5%
   starting share and the skip for inflation off, the caption printed the pinned form ("With Guardrails, about 7 in
   100 futures have at least one year at your essentials, not counting medical: $41,600 instead of $59,600 …") while
   29 in 100 futures run out and the 1-in-10 pick itself ran out. The ring's spoken description is the caption's first
   sentence, so a screen-reader user never heard a run-out. Four seats voiced the first limb of ruling 1's dissent.
2. **The ruling.** One rule for every 1-in-10 pick that ran out, tested first in the caption's routing, in every branch
   (the single caption, a pair half, the drift form): the caption leads with fact 3's run-out count and its after-run-out
   line, carries no dollar colon and no timing split, and its tail is "It reacts to the markets.". The pinned
   essentials sentence stays word for word in fact 2. The tail's steady-market half moves into fact 3 as its closing
   sentence, so it is moved and not cut. No engine change.
3. **Its three gates before ship.** (1) Read the lost futures on that state: at 1 in 100 or more, "still" goes back to
   council. (2) Count how many of the 7 in 100 futures at the essentials also run out (the dissent's flip reading).
   (3) Run the fit arms on that state, a pair half, `budgetguardrails` as shipped and `dateguardrails`; an overflow
   goes back to council and is never trimmed.
4. **The veto, honoured** (the Honesty Hawk, the advocate and the fiduciary advisor named the same false belief):
   keeping the pinned form reads "our bad case is about 7 in 100 futures living on our $41,600 essentials for about ten
   years" while 29 in 100 run out.
5. **The rationale.** The veto holds: the code sent a ran-out pick with a limit or a drift to words that name no
   run-out. The red team broke the opening build, not its core, and every seat conceded its hits: the after-run-out
   line goes beside any run-out count; a timing split blames the stop at 80, yet two states that share that stop run
   out 9 and 29 in 100; the drift branch had the same hole; and the engine's lost count can test "still". On the one
   live split the chair ruled replace, not by count: the 1-in-10 pick ran out and the caption is that pick's price; the
   replace form removes a rosy reading of the counts side by side (29, 7 and the rest), which the keep side answered only by proposing to measure it;
   keeping the essentials sentence beside the after-run-out line very likely overflowed the pair halves (8.8 px to
   spare); and one rule covers every branch, as the route with no limit was already ruled. Beside a run-out count the
   steady-market clause reads as this plan's cause, false on that state, so it moves to fact 3.
6. **Confidence: 7 of 10 (medium).** The core was near-unanimous after rebuttal and the red team said it could not
   break it. Held at 7 because replace-against-keep went against a 6-to-3 lean and rested on an unmeasured overlap,
   "still" rested on a count not yet read, and the fit was unmeasured.
7. **⚑ The chair overrode a 6-to-3 lean among the seats** to keep the essentials sentence in the caption. The dissent
   (the Honesty Hawk, the advocate, the craftsman, the architect, the design engineer and the motion designer, 6 of 9
   at rebuttal): keep the essentials sentence after the run-out lines, since the decade at the essentials is a cost the
   household lives through. **What would flip it, both together:** most of the 7 in 100 are futures that last, AND the
   keep form fits inside 731 px at full width with its reserve. The minimalist separately would keep the tail whole.
8. **Measured.** Gate (1) **failed**: on that state 101 of 2,000 futures (about 5 in 100; the gate is 20) run out with
   Guardrails and last as entered, every one after a raise; on `dateguardrails` at its rule date 478 of 16,000 (the
   gate is 160); on `budgetguardrails` as shipped none. So "still" went back to council (ruling 3). Gate (2): of the
   133 futures with a funded year at the essentials, 72 last with the rule and 61 run out, and all 61 also run out as
   entered. Gate (3), on Windows at 1440×731: the form that shipped holds every frame it was read on (that state's
   caption at 684.7 px, a same-rule half at 661.3, the halves of two different rules at 722.2, `dateguardrails`'
   caveat at 694.9).
9. **The flip test, answered by measurement.** Its first limb is met (72 of the 133 last). Its second fails: built
   behind a switch, measured and removed, the keep form fits that state (705.0 px) and a same-rule half (701.9) but
   puts `dateguardrails`' caveat at 776.0 px of 731, 45 px past. So the replace form ships on every page.
10. **Built** in `be6e22cff` (`priceFigure`, `runOutLead` and `captionTail` in
   `src/ui/screens/retirement/probabilityView.ts`), with ruling 3's words. On that state: "About 29 in 100 futures run
   out of money with Guardrails. Once a future’s money is gone, it spends only what your other income pays. It reacts to
   the markets. Four facts below, one for when one of you is on your own."

## Ruling 3: "still", and the futures the rule loses and saves (`wf_bb695dec-cde`, 8 of 10)

1. **Why it sat.** Ruling 2's own gate (1) failed. "Still" claims that every future that runs out with the rule also
   runs out as entered, and on that state 101 of the 573 rule run-outs last as entered.
2. **The ruling.** "Still" is deleted from all three run-out slots on every page, with no key: the label becomes
   "Futures that run out", and fact 3's counts and the caption that reads them lose the word. The concessive "A future
   can still run out of money." stays wherever it prints. The caption gains no lost or saved clause.
3. **Both counts, in fact 3 on every styled page,** after its after-run-out line, in the page's own share words: the
   futures that last on the plan without the rule and run out with it, and the futures that run out without it and
   last with it. A what-if side says "this what-if". On the date route each sentence opens with the rule's own date
   ("Stopping in 2033, …"), because there the two passes are paired at the rule's date, not at the date the page names
   (2035 on `dateguardrails`). A cause clause prints only where every count above none equals its gate field;
   otherwise neither clause prints. Both counts print or neither does. No "sooner" count.
4. **The engine** (its own commit): a count of the futures the rule saves and, of those, the futures with a funded year
   under the plan, beside the lost count it already had; and the lost futures' "spent above the plan" reads funded
   years only, at the cent, never the run-out year, which is recorded at the rule's ask and was never paid.
5. **The still-working "sooner" caption:** where the rule's date is sooner and its pick ran out, the caption is the
   run-out lead, the after-run-out line, then the sooner date's spending price as its own sentence; it never wraps a
   run-out count.
6. **Ruling 2's flip test:** its first limb passes, so the replace form is built now, and gate (3) also measures the
   keep form (with "A future can be in both.") on the typed-share state at full width, a same-rule half and the
   sooner date. It flips to keep only if it fits everywhere (it did not: ruling 2, item 9).
7. **The rationale.** After rebuttal the core was unanimous, and the red team said it could not break it. Every key
   for the word fails somewhere (one keyed to the lost count's size fails at 1 to 9 lost futures; one keyed to none
   fails on the date route, which pairs at 2033 while the page names 2035), so deleting it is the only form true on
   both routes, and it shortens every reserved form and takes the false word out of the spoken lead. Both counts or
   neither: a lost count alone reads as net harm, where `dateguardrails` nets about 8 in 100 more futures that last.
   Clauses that say what happened, behind equality gates, meet the Honesty Hawk's "symmetric or neither", and tie a
   loss to the lever the household set. The caption gains no count: a lost count alone would alarm, and both together
   risk the pair halves' 8.8 px. The earlier ruling's mechanics would have dropped the sooner date's price on a ran-out
   pick; composing the existing slots keeps it. On part 2 the red team showed a saved future is a lasting one and 72 of
   133 (54.1%) is "most" at the page's grain, so the flip test turned on fit alone.
8. **Confidence: 8 of 10 (high).** A unanimous core the red team could not break, its first attack checked in the
   code. Held at 8 because the clause form split the seats 5, 2 and 2, the saved futures under the plan were not yet
   measured, neither the sooner form's nor the keep form's fit was measured, and the engine edits had to land after
   part E.
9. **The veto, honoured:** with any keyed "still" a household reads "Guardrails never costs us a future", where about
   5 in 100 futures on the typed-share state and about 3 in 100 on `dateguardrails` run out only because of the rule's
   raises; and dropping the sooner date's price would let "2 years sooner" read as costing no spending.
10. **The dissent** (the minimalist and the motion designer, on the clauses): bare counts, no new field for the saved
   futures under the plan and no fold fix. **What would flip it, any one of:** the replay shows the saved futures
   under the plan falling short of the saved futures on the typed-share state or `dateguardrails` (then bare counts);
   the fold fix cannot land cleanly beside part E's count (then bare counts); or the keep form overflows a same-rule
   half or the sooner date (then replace stands). The advocate and the design engineer hold replace on part 2.
   **Measured:** the replay counted 126, 424 and 1,723 saved futures (the typed-share state, `budgetguardrails` as
   shipped, `dateguardrails` at its rule date), every one with a funded year under the plan, so the first limb fails
   and the clauses print; the fold fix landed; the keep form overflowed the sooner date, so replace stands.
11. **The saved clause's verb (the pilot's call after the replay, his to overrule).** The council's ", after it cut
   spending below what your plan spends" is true only where every saved future had a counted cut. On
   `budgetguardrails` as shipped 183 of the 424 saved futures, and on `dateguardrails` at its rule date 183 of 1,723,
   were under the plan only through a skipped raise for inflation, with no cut, and the feature's words keep "cut" for
   the counted event. So the side's own style and skip setting pick the verb, never a count: Floor and Ceiling, or
   Guardrails with the skip off, ", after it cut spending below what your plan spends."; Guardrails with the skip on,
   ", after a cut or a skipped raise took spending below what your plan spends." The lost clause keeps the council's
   words (", after it raised spending above what your plan spends."): every lost future measured had a raise.
12. **Built.** The engine in `0c44ab27c`: `savedFutures` and `savedBelowPlan` on `SpendingRuleFacts`
    (`src/shared/model.ts`), counted in `reduceRuleFacts`' pairing loop from part E's per-future flag `yearBelowPlan`
    (`8d59995d5`), and `yearsAbovePlan` read over funded years at the cent in `foldRuleFuture`. Every value it moved went
    down by one year, on futures that ran out with a raise in force in their run-out year (among the shipped seeds, on
    the two date seeds alone); `lostFuturesAbovePlan` moved on no run. The words in `be6e22cff` (`lostSavedOf` in `probabilityView.ts`;
    `probabilityRuleLost`, `probabilityRuleSaved` and `probabilityRuleSteady` in `src/ui/copy.ts`). As shipped:
    - the typed-share state: "About 5 in 100 futures that last on your plan without Guardrails run out with it, after
      it raised spending above what your plan spends. About 6 in 100 futures that run out on your plan without
      Guardrails last with it, after it cut spending below what your plan spends." then "Guardrails can’t repair a plan
      that runs out on a steady market.";
    - `budgetguardrails` as shipped: "Fewer than 1 in 100 futures that last on your plan without Guardrails run out with
      it. About 21 in 100 futures that run out on your plan without Guardrails last with it, after a cut or a skipped
      raise took spending below what your plan spends.";
    - `dateguardrails` at its rule date: "Stopping in 2033, about 3 in 100 futures that last on your plan without
      Guardrails run out with it, after it raised spending above what your plan spends. Stopping in 2033, about 11 in
      100 futures that run out on your plan without Guardrails last with it, after a cut or a skipped raise took
      spending below what your plan spends."; its sooner caption: "About 14 in 100 futures run out of money with
      Guardrails. Once a future’s money is gone, it spends only what your other income pays. That earlier date comes
      with less spending: with Guardrails, the typical future spends at most 89% of what your plan spends when Alex is
      90. It reacts to the markets. Four facts under the rings, one for when one of you is on your own."
    - A count of exactly none prints "fewer than 1 in 100" with no clause (the form that claims least); both counts print
      even where both are none.
13. **Reworded 2026-12-16 (b9-110, the after-run-out plan's U8; the pilot's call): both sentences now say they count all
    futures.** The counts, the cause clauses and their gates are unchanged. The shipped words put the count on the wrong
    group. On `budgetguardrails` saved with a typed 8% start the page said "About 31 in 100 futures that last on your plan
    without Guardrails run out with it", which reads as 31 in 100 of the futures that last. The engine's count is 620 of all
    2,000 futures; of the 1,402 that last it is 44 in 100. Three of that cold read's six seats raised it, and every refuter
    kept it: the misread is the calmer one. The saved sentence had the same fault the other way round. They now read "In about
    31 in 100 futures, your plan lasts without Guardrails and runs out of money with it, after it raised spending above what
    your plan spends." and "In about 21 in 100 futures, your plan runs out of money without Guardrails and lasts with it,
    after a cut or a skipped raise took spending below what your plan spends." (`budgetguardrails` as shipped); on the date
    route, "Stopping in 2033, in about 3 in 100 futures your plan lasts without Guardrails and runs out of money with it, …"
    (`slots.probabilityRuleLost`, `slots.probabilityRuleSaved`). Item 12's quotes are the words as first shipped.
