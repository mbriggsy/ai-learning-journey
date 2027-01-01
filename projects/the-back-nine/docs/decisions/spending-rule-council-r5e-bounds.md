# Gap 9: the council's ruling on R5e's bounds under Floor and Ceiling (2026-12-12)

> From council `wf_726df344-d3d` (15 agents, full: the clerk, the six core openers with a rebuttal round, the red team,
> the chair; no abstentions; 8 of 10, council-decided, executed). The Honesty Hawk's veto and the Advocate's veto both
> fired against RightCapital's level dollars, and the ruling honours each, so neither is live. It answers the one
> reading the plan's stop condition 3 sent to council: `docs/decisions/spending-rule-measure.md`, "U4's step 4 on the
> final form: the loops' flips, U2's fault (c) and Floor and Ceiling's limit year, measured (2026-12-12, b9-87)".
> **This file is the builder's source**: the ruling in short, then the chair's verdict, the red team's attacks, and
> each seat before and after the red team, whole and unedited. The line numbers the seats cite were the code's and the
> record's at `1c6028fdc`. A bare `measure.md:N` or `measure:N` is a line of the record and `plan:N` a line of
> `docs/plans/features/reacting-spending-build-spec.md`.

## The ruling in short, as the builder reads it

1. **B9's reading of R5e stands.** Floor and Ceiling's two limits are 85% and 120% of each year's living spending as
   entered. No engine change. RightCapital's level dollars are rejected (both vetoes), and so is every form between
   the two, because none has been run.
2. **The grounds are rulings, not the reading itself:** limits held level make a budget window's end, or a survivor's
   step down, move spending on a steady market, which the rails' ruling forbids of both rules, as do R5k and D7. The
   degenerate golden and the steady-future identity follow from the reading; they are tripwires, never grounds.
3. **The words change in three places:** R5e's Source column; R2's "raises spending only as far as RightCapital's own
   formula would", which becomes "by no larger share than" (the clause is about the multiplier); and the Floor and
   Ceiling fixture's comment in `spendingRulePass.test.ts`, which described another form as "level".
4. **The veto's condition, owed by U7:** R13's fact 4 shows a survivor year's lower limit in dollars against both the
   survivor's plan and the couple's spending, and names the 75% as B9's default, which the household can edit. Under
   B9's reading a survivor can be cut to 85% of the survivor's plan, about 64% of what the couple spends (0.85 x 0.75,
   not run); a row that printed only "85%" would read calm.
5. **The methodology seat's words (R24, built by U9)** are in the chair's recommendation below, with its bans: never
   "RightCapital would", "the two match", "safer", or "floor" on its own; each stepped limit line on a chart gets its
   own dash pattern and a worded label. The seat's counts are shares of futures that last (17 seeds down, 3
   unchanged, none up); the record's "19 of 20" counts readings that moved at all.
6. **Open, and named so:** the survivor's 64% is arithmetic, not a run; whether RightCapital steps spending down at a
   death is unsourced; nobody outside the pilot has re-derived b9-87's counts. What would flip the ruling is in the
   dissent below, every conjunct.

## The chair's verdict (whole)

### Recommendation

Keep B9's reading of R5e. Floor and Ceiling's limits stay at 85% and 120% of each year's living spending as entered. Make no engine change. Reject RightCapital's level dollars, which the Honesty Hawk and the Advocate both vetoed, and reject both "between" forms, since none has been run (insight 163). Ship one commit with docs and a comment only:
1. Write the owed verdict section after measure.md:11622. Its grounds are rails clause 1, R5k, D7 and the defect registered in advance (a steady future at a bound). The degenerate golden and the steady identity follow from the reading. They are tripwires, not grounds.
2. Change R5e's Source to "council 2026-12-12 (the bounds), on b9-87's measurement".
3. In R2, "raises only as far as RightCapital's own formula would" becomes "by no larger share than". The clause applies to the multiplier.
4. In spendingRulePass.test.ts:880-883, the comment becomes: "limits held level from the start year, 68,000 and 96,000, would lift both window years to 68,000, above the plan's 40,000". The assertions stay as they are.
5. Add a ⚑ row to the council log for Briggsy to read after the fact.
6. Veto condition: R13 fact 4 shows a survivor year's lower limit in dollars against both the survivor's plan and the couple's spending. It names the 75% as B9's default, which the household can edit.

The seat (R24) says:
"Each year, Floor and Ceiling keeps living spending between {85}% and {120}% of what your plan sets for that year. RightCapital sets both limits once, from your first retirement year, and keeps them level in today's dollars for life. This is B9's reading, not RightCapital's formula. When your living spending is level, the limits are the same. Say your plan sets $80,000 for your first year and $40,000 for a later year. In that later year, B9's limits are $34,000 and $48,000. Limits held level from the first year would be $68,000 and $96,000, which is above your plan even on a steady market. A year planned higher than your first gets higher limits than RightCapital's. In a year one of you is on your own, the least the rule spends is 85% of the survivor's plan. At B9's 75%, that is about 64% of what you spend together, unless the essentials stop the cut first. Which way it pushes: on B9's 20 test plans, limits held level lowered the share of futures that last on 17 plans, left it unchanged on 3 and raised it on none. Six counts fell. The largest drop was from 95.94% to 18.17%, and the biggest drops all came from one test household's plans with stepped spending. Level limits hold spending higher in the years a plan sets lower than its first year."

Never write "RightCapital would", "the two match", "safer", or "floor" on its own. Each stepped limit line gets its own dash pattern and a worded label.

### Rationale

All six seats agree on the reading. The red team said in writing that it could not break that verdict. Every hit it landed was on the reasoning or the words, and each seat conceded those hits in rebuttal.

The binding grounds are independent of the reading itself:
- Level limits make a budget window's end, or a survivor's step down, move spending on a steady market. dip spends $66,300 in a year its plan sets at $36,000 (measure.md:11588). A survivor is held at 85% where the plan says 75% (:11611).
- That breaks rails clause 1, which still binds Floor and Ceiling (council-log:17, plan:137). It also breaks R5k, D7 and the method's pre-registered "a steady future at a bound is a defect" (:11549). Insight 164 calls this shape "the exact harm the ruling forbids".
- The lower count that level limits produce comes from the rule spending more than the plan, not from caution. The rails dissent's "errs cautious" does not hold on a stepped plan.
- RightCapital puts its strategies on one select, so its level bounds never meet a stepped expense (research:17-26, an inference). On a level plan the limits are the same, and F7 holds to the dollar.

The architect's "fatal identity" argument is circular (KTD15), so it is dropped as a ground and kept as a tripwire.

I checked the Floor and Ceiling column myself (measure.md:11725-11784). The share falls on 17 seeds and holds on 3 (failing, healthss and surplus). Six counts fall and none rises. The record's "19 of 20" counts fingerprints, so the seat uses 17.

The red team's strongest hit is real and still open: under B9's reading, a survivor can be cut to about 64% of the couple's spending (0.85 × 0.75, not run). The 0.75 is B9's default, not a number the household entered, so D7 does not cover it. Fact 4's survivor-only base would hide it. The Hawk's sharpened veto covers this, and items 6 and the seat's survivor sentence answer it.

The seat says the reading also pushes the optimistic way in two places: higher limits in a year planned above the first, and the 64%.

There are no abstentions. The red team completed its attack.

### Confidence

high, 8 of 10. All six lenses agree. The red team could not break the verdict, and every hit it landed is answered in the words. The binding grounds are rulings and arithmetic I can check, and I checked the 17/3/6 counts in the table myself. What keeps it from 9: the survivor 64% has not been run. Whether RightCapital steps spending down at a death is unsourced. Nobody has re-derived b9-87's raw output outside the repo. The between forms were rejected because they are unrun and break principle, not because a run disproved them.

### Tier

council-decided. The reading, the paperwork, the comment fix and the seat and row words are council-decided, so execute them. The departure from RightCapital's level-bound formula is yours-to-close as a direction call: execute it now and ⚑ it in the council log for Briggsy to read after the fact, as the rails council did. No hard stop.

### The veto

Fired: yes. Level limits would make the household believe Floor and Ceiling's lower count is caution against markets, when it comes from the tool spending above their plan on a steady market ($66,300 against $36,000). The sharpened veto also covers a survivor row that prints a calm 85% against the survivor's plan while the cut reaches about 64% of the couple's spending. Both are answered: level limits are rejected, and fact 4 and the seat show both bases.

### Hard stop

No. No money, nothing public and nothing irreversible. It is docs, a comment and future seat words, with no engine change and nothing a household can reach today.

### Dissent

**Position:** The red team, standing in for the rails council's recorded dissent: 'Floor and Ceiling's formula is explicit and errs cautious, so keep it to the letter.' Its sharpest form: under B9's reading a survivor in a bad market can be cut to about 64% of the couple's spending, below the 67-80% research range and in the direction methodology.ts calls unsafe. A level lower limit would have protected that widow. Within the council, the minimalist held that the seat should give the push as a direction only, with no dev-seed figure. The chair's lead quotes the figures with their population named, because U9 requires a measured push on every row.

**Who:** Red team, echoing the rails council's Honesty Hawk/red-team dissent; minimalist on the figures

**What would flip it:** Any one of these: (a) a RightCapital source showing its tool steps living spending down at a death while keeping level bounds, which would make survivor years a departure on a plan RightCapital can build; (b) Briggsy ruling that the clone letter outranks rails clause 1 and R5k; (c) an engine run of a between form against B9's reading showing it keeps clause 1 and never forces spending above the plan. For the minimalist's point: a second-party re-derivation of b9-87 that disagrees with the table.

### The digest line

R5e bounds: B9's reading kept, 8/10, Hawk veto honored. Floor and Ceiling's limits follow each year's planned spending, not RightCapital's level dollars, which spend $66,300 where dip's plan says $36,000 on a steady market. Count corrected to 17/3/0. Survivor ~64% now disclosed. ⚑ departure flagged for your read.

## The red team's attacks (whole)

- **target:** Seat push line: the architect's and fiduciary's 'lowered the share on 19', and the advocate's 'from spending held above the plan, not from cutting'
  **failureMode:** A wrong number goes into shipped copy, and the cause label claims more than was measured
  **severity:** high
  **evidence:** The Floor and Ceiling 'bounds alone' column (measure.md:11725-11784): the share falls on 17 seeds and holds on 3 (failing 'no move', healthss 0, surplus 0). '19 of 20' (:11573) is the column of rows whose fingerprint moved, and the dossier repeats it. 'Not from cutting' was never measured: a year at 85-100% of the start year loses room to cut without spending above its plan.
- **target:** Survivor years under B9's reading (the consensus's 'widow' and D7 defense)
  **failureMode:** The rule's 15% cut stacks on B9's own 0.75 default, and fact 4 is measured on a base that hides the result
  **severity:** high
  **evidence:** survivorSpendingRatio 0.75 is a B9 default, not a number the household typed (methodology.ts:121-130: 'unsafe direction = too LOW', range 67-80%), so D7 does not defend it. 0.85 x 0.75 is about 64% of the couple's spending, unless the stepped hold stops the cut first (simulate.ts:1000-1004; my arithmetic, unmeasured). Fact 4 compares against the survivor's plan (plan:98), so it reads 85%.
- **target:** Fidelity premise: 'B9 matches RightCapital to the dollar on every plan RightCapital can express' (minimalist, craftsman, advocate, fiduciary), and the minimalist's flag row
  **failureMode:** A false premise goes into the verdict and into Briggsy's flag
  **severity:** medium
  **evidence:** R2 (plan:54): the worked example 'is the case where the steady-market savings stay level'. The engine's m = min(S/steady, max(1, S/S_start)) (spendingRule.ts:367). Level $70,000 plan, steady path $1.8M, savings $1.9M: B9 spends $70,000, RightCapital $66,500. On a level plan only the LIMITS are the same. The seat must say 'limits', never 'the two match'.
- **target:** Seat lines that credit outcomes to RightCapital ('RightCapital's formula would spend $68,000'; 'RightCapital's limits lowered it from 95.94% to 18.17%')
  **failureMode:** The seat claims behavior for RightCapital's tool that it cannot produce. The measured flip is a hybrid run on plan shapes RightCapital cannot build
  **severity:** medium
  **evidence:** The flip kept B9's multiplier and savings ratio and swapped only the bounds (measure.md:11507-11513). It ran on budget-window plans that RightCapital's one select cannot build (research:17-26). daterepeat's start year includes a one-off $40,000 car, for $118,000 in all (devSeeds:766-778), so its level floor is $100,300. Say 'limits held level from the first year', never 'RightCapital would'.
- **target:** The architect's 'fatal' engine-integrity argument (the degenerate golden, and a steady future never at a bound)
  **failureMode:** A circular argument gets written into the verdict section as a reason
  **severity:** low
  **evidence:** On the steady path S = steadySavings, so B9's reading gives m = 1 by construction (spendingRule.ts:367). With both shares at 0, m is clamped to [1,1]. Both 'identities' restate the reading. KTD15: fixtures follow readings; they do not settle them. Insight 164: a tripwire on intended behavior is a contradiction. The independent grounds are rails clause 1, R5k and D7 for windows.
- **target:** The rails' ruling cited selectively: clause 1 used against level dollars, clause 2 ('raises only as far as RightCapital's own formula would') left unexamined
  **failureMode:** Clause 2 is false in a year whose plan is above the start year, because per-year ceilings raise past RightCapital's dollar ceiling
  **severity:** low
  **evidence:** When a year's plan exceeds the start year, B9's ceiling is 1.2 x that year's figure, and its raise is (m-1) x L_t (spendingRule.ts:231). RightCapital's ceiling is 1.2 x the start year's figure. R2 (plan:54) repeats the clause. The seat must say 'by the same share as RightCapital', not 'only as far as'. Not measured on the dev seeds.

**The most dangerous calm-but-wrong risk:** The danger is survivor years that read calm. Under B9's reading, a survivor in a bad market can be cut to 85% of the survivor's plan. That is about 64% of the couple's living spending (0.85 x 0.75; unmeasured), below the 67-80% research range, in the direction methodology.ts calls unsafe. The 0.75 is B9's default, not a number the household typed, so D7 does not cover it. R13 fact 4 compares survivor years against the survivor's plan, so the row prints a calm '85%'. The advocate's draft frames the 64% as 'alarm' and writes it out of the seat.

**Could it break the consensus:** no. I tried six angles. The verdict (keep B9's reading, reject level dollars and the between forms nobody has run) holds on grounds none of them reach. Level bounds make a budget window's end, or a survivor step, move spending on a steady market: dip spends $66,300 against its plan's $36,000 (measure.md:11588). The rails' ruling forbids that, and it still binds Floor and Ceiling (plan:137), as does R5k. The attacks land on the reasoning and the words instead. They are: a wrong count (17, not 19), a false claim of matching RightCapital, survivor cuts stacking on a default and hidden by fact 4's base, outcomes credited to RightCapital that its tool cannot produce, a circular 'fatal' argument, and a rails clause read selectively.

## Each seat's opening (whole)

### honesty-hawk (confidence 8; veto fired)

**Recommendation:** Keep B9's reading: each year's limits are 85% and 120% of that year's living spending as entered. Reject RightCapital's level dollars (VETO) and every 'between' form, none of which has been run. Change R5e's Source to this council. Seat (R24): 'Floor and Ceiling's limits follow your plan year by year. Each year, living spending stays between 85% and 120% of what your plan spends that year. RightCapital sets its two limits once, from the first year you are both retired, and keeps them level in today's dollars. When your spending stays level, the two are the same. When your plan's spending steps down, after a budget window or a death, RightCapital's lower limit would keep spending above your plan, even on a steady market. B9's does not, so B9's count there can be higher.' Add U4's push, with which plans moved and why, only after a second party checks b9-87. Fix the fixture comment so 'level' means $68,000 and $96,000.

**Reasoning:** Q1. Level dollars look cautious but are wrong. The household would believe 'Floor and Ceiling costs my plan 4 to 7 in 10 futures.' The cause is not caution. On dip's steady market the level lower limit spends $66,300 where the plan says $36,000 (measure.md:11588-11589). That is money the tool spends that the household never chose. It breaks D7 (product.md:93). It is the steady-future defect the method named in advance (11549-11553). At a survivor's step down it makes a death move spending, against the rails' ruling and R5k (council-log:17; plan:71). Insight 164 already calls that shape 'the exact harm the ruling forbids'. R14 would then call the forced spending 'raises'. It is not the clone either: on RightCapital's one select, level limits never meet a stepped expense (research:17-26). So level dollars on a stepped plan copy no RightCapital output (insight 211: read the whole frame). The between forms have not been run (insight 163). Form (a) would leave a stepped-down or survivor year that can never be cut, a new rule no one ships.

Q2. B9's reading has one optimistic direction against RightCapital's letter. In every year the plan spends less than its first year, B9's two limits sit below RightCapital's, so B9's count is higher: up to 77.77 points, six counts (measure.md:11639). That direction must be said with its cause. The recorded push line alone ('down, as far as 77.77 points') reads as 'B9 is 78 points rosier than RightCapital', which turns an honest choice into a calm-but-wrong read. Years where the plan steps up (a car year) push the other way. Which plans (insight 141): 20 dev seeds, and the big moves come from three plans of one household. No second party has checked the figures (11560; insight 214), so the seat can state the direction now and the numbers after a check. The fixture comment's 'level' is a third meaning (test:700-702), a cut quote of RightCapital (211). Fix it.

**Optimizing for:** honesty

**Worried about:** Level dollars make the count look worse by spending above the plan on a steady market. That cause could never be disclosed honestly: the household would blame the rule or the markets for money the tool spent. B9's reading looks better than RightCapital's letter, but only on plans that step down, and it is honest against the household's own plan. Today nothing discloses it (no seat exists, plan:120, :692). My worries: the seat quoting the bare push line, and a RightCapital-trained eye expecting flat limit lines and misreading B9's stepped ones. Both need the cause in words. Last, figures quoted before a second party checks them.

**The veto's false belief:** The veto covers level-dollar bounds and any between form that has not been run, not B9's reading. The false belief: 'Floor and Ceiling cuts my odds to 2 in 10 because the markets force cuts.' In fact the drop comes from the tool spending $66,300 a year where the plan says $36,000, on a steady market (measure.md:11588). The veto also covers quoting 'down, as far as 77.77 points' in the seat without its cause. That would make the household believe B9 is rosier than RightCapital, when the truth is that RightCapital's formula would spend money the plan does not.

### architect (confidence 0.86; veto not fired)

**Recommendation:** B9's reading stands, and the engine does not change. Floor and Ceiling's two bounds stay at 85% and 120% of each year's living spending as entered. Reject RightCapital's level dollars on the multiplier form, and reject between-form (a), the level floor that never lifts a year above its plan. Both break an engine identity that is already committed. Do not build between-form (b), the level dollar width, either: it keeps the identities, but no source names it, nobody has measured it, and it would be a third departure from RightCapital with nothing gained.

Follow-ups, none of them engine code:

(1) Write the verdict section that spending-rule-measure.md promises at :11622.

(2) R5e's Source column becomes "council (2026-12-12, on b9-87's measurement)", replacing "the bounds' consequence is named by the pilot". Add one sentence to the row: "RightCapital's level bounds were measured alone under Floor and Ceiling. On a plan whose spending steps down, or in a survivor year, they spend above the plan on a steady market. With both shares at 0 they would move a rule that is meant to move nothing."

(3) Fix the test comment at spendingRulePass.test.ts:880-882. Today its parenthetical describes a level dollar WIDTH ($28,000 and $56,000) and calls it "level". Replace it with RightCapital's level lines: "RightCapital's bounds, level at 85% and 120% of the start year's $80,000, are $68,000 and $96,000; in this fixture they would spend $68,000 in each window year whatever the market did, where the plan says $40,000." The expected values stay as they are; they were derived by hand.

(4) Flag the departure in docs/council-log.md for Briggsy's after-the-fact read, the same way the rails' council flagged its two departures. Do not ask him.

(5) KTD12 stays as written. Its "0% is never below the plan" is true only under this reading.

(6) The methodology seat (R24, U9) words, in the household's own numbers (D7). Build:
- "Floor and Ceiling's limits. RightCapital sets them once, from your first retirement year's living spending: 15% below it and 20% above it, kept level in today's dollars for life."
- "B9 sets them each year from that year's living spending as you entered it: 15% below it and 20% above it."
- "In your plan, the first retirement year's living spending is $A, so RightCapital's limits would be $[0.85A] and $[1.2A] in every year."
- If the plan's living spending never changes: "Your living spending is the same each year, so both ways give the same limits."
- Otherwise, using the plan year whose living spending is furthest from $A: "In [year] your plan's living spending is $B. B9's limits that year are $[0.85B] and $[1.2B]."
  - If B is below 0.85A: "With RightCapital's limits the rule would spend at least $[0.85A] that year, even on a steady market, where your plan says $B."
  - If B is above 1.2A: "With RightCapital's limits the rule would spend no more than $[1.2A] that year, even on a steady market, where your plan says $B."
- "B9 reads it this way so that a change you planned, or a death, never moves your spending by itself. Only the markets do."
- Which way it pushes: "On B9's 20 test plans, RightCapital's level limits lowered the share of futures where the money lasts on 19 and raised it on none. The largest drop was on a plan whose spending steps down after its first years: from 95.94% of futures to 18.17%. Those limits spend more than the plan in those years."

Never use the bare word "floor" (R21), never "safer" (R14), and always say "a steady market". The seat's measured figures ship only after a second party checks the b9-87 section (measure.md:11560).

**Reasoning:** My verdict rests on two engine identities that can be worked out from the formula. It does not rest on the b9-87 counts, which no second party has checked (insight 214). Here is each invariant, checked against all three options.

CRN / single shared draw, and stateless Box-Muller: none of the options touches them. A bound is arithmetic on the year's living spending L, applied after the shared draw. The rule's pass shares the entered pass's draws (plan :458), and spendingRule.ts:352-374 draws nothing.

Engine purity: no option touches it. A start-year L would be pass state, just as startOpening is (spendingRule.ts:357).

Reduce-to-spine, R3/R26: no option touches it either. With no style, the rule's pass never runs.

Constants discipline: none of the options brings in a dated figure. The 15% and 20% are the household's own settings (R4, KTD12).

The rule's own reduce-to-entered identity, the degenerate golden: plan :460 says Floor and Ceiling with both shares at 0 "give a rule pass equal to the entered pass on every vector, byte for byte". It is committed at spendingRulePass.test.ts:363-416 and runs on `retired` and `budget`. Commit 1c6028fdc measured U2's fault (c) as closed: 0 of 10,000 futures off.
- B9's reading keeps it: m is clamped to [1, 1].
- RightCapital's level lines break it. With shares at 0, the bounds are [L_start, L_start], so every year spends the start year's dollars. `retired`'s survivor years (0.75 of the couple's spending, methodology.ts:121) would move, and so would `budget`'s windows. On any plan whose spending steps, no Floor and Ceiling setting would reduce to the plan as entered. The rule would lose its bit-for-bit anchor to the entered pass. I call that fatal.
- Between-form (a), lower = min(0.85·L_start, L_t), breaks it in any year whose living spending rises above the start year's. With the share at 0 the lower bound is L_start, which is below L_t, so a bad market cuts a rule meant to move nothing. That is my own arithmetic from :318-324 and has not been run.
- Between-form (b), the level width, keeps it.

The steady-market identity: F8, plus the pre-registered rule that "a steady future at a bound is a defect" (measure.md:11549-11553).
- B9's reading keeps it: 100.00% of the plan in every year, on all 20 seeds (:11673-11699).
- Level lines break it: dip spends $66,300 in year 9, where its plan says $36,000, flagged at the lower bound (:11588-11589). It breaks in every survivor year as well, since 0.75 is below 0.85.

That second break is the shape insight 164 (:112-117) calls "the exact harm the ruling forbids". It collides with the rails' ruling, "No plan event, planned drawdown or death fires either rule" (council-log :17, still binding on Floor and Ceiling per plan :137), and with R5k: "The death year moves nothing by itself."

D7: the window's dollars, and a Home line held at fixed dollars, are numbers the household entered. Level lines override them on a steady market.

R13/R14 and insight 056: under level lines, a year forced up to the level bound counts as "above the plan", and R14's sentence about raises costing odds would call that forced spending raises. It would be a mislabel that mixes two bases in one row.

The dissent's "errs cautious" fails here. The measured drops come from spending forced ABOVE the plan (:11608-11612), which is the opposite of caution.

The mandate: on a level plan every option gives the same dollars, so F7 holds to the dollar (plan :54, :537). Spending Stages is a separate strategy on RightCapital's single select (research :17-26), so by inference RightCapital's level bounds never meet a stepped living expense. B9's reading is RightCapital's rule extended to a combination RightCapital cannot express. It is named in the seat, never hidden.

The test comment at :700-702 uses "level" for a different construct than b9-87 measured and RightCapital describes. Left as it is, a future builder could build (b) believing it is RightCapital's rule.

**Optimizing for:** Engine integrity: the rule's degenerate golden (both shares at 0 reads the entered pass byte for byte) and the steady-market identity (a steady future never sits at a bound) must both survive, on top of CRN, purity and reduce-to-spine, which no option touches.

**Worried about:** (1) If the chair still wants RightCapital's level dollars, they must not go onto the multiplier form as measured, because that breaks the committed degenerate golden (spendingRulePass.test.ts:363-416, plan :640) and puts a steady future at a bound. The only invariant-safe form "between" the two is (b), the level width [L_t − l·L_start, L_t + u·L_start]. With shares at 0 it reduces to [L_t, L_t], and since its bounds always contain 1 a steady future never reaches one. It is still not RightCapital's formula and nobody has measured it (insight 163). It would also cut a survivor year deeper than B9's reading does (about 80% of that year's plan against 85%). So it needs an engine run against B9's reading before anyone claims anything for it, plus hand-derived fixtures (R27, stop condition 1), plus an "engine identity: predicts" line.
(2) The seat's figures (19 of 20 plans, 95.94% to 18.17%) come from a section no second party has checked (measure.md:11560, insight 214). The biggest moves come from three seeds of one fictional household (dip, daterepeat, datefixed), so per insight 141 the seat must name the shape of plan the drop came from and not present it as general.
(3) It is unsourced whether RightCapital's living expense steps down at a death. If it does, and keeps level bounds, then the survivor case is a departure even on a plan RightCapital can express. The seat's death clause must state it in those terms, and the ruling does not depend on the answer.
(4) The mislabelled "level" in the test comment has to be fixed in the commit that carries the verdict, or the two meanings of "level bounds" will mislead the next reader.

### minimalist (confidence 0.86; veto not fired)

**Recommendation:** KEEP B9's READING. Floor and Ceiling's two limits stay 85% and 120% of each year's own living spending as entered. Make no engine change. Do not build RightCapital's level dollars, and do not build any "between" form. Close stop condition 3 on R5e with paperwork only:

(1) R5e's Source column becomes "council, 2026-12-12 (the bounds)", so it is no longer the pilot's reading and can never re-fire stop condition 3.

(2) Write the verdict into the section of spending-rule-measure.md that is still owed. The record promises it at :11622, and the file ends there.

(3) Add one council-log row, flagged for Briggsy's after-the-fact read, following the rails row's precedent (council-log:17): "Floor and Ceiling's two limits follow each year's living spending as entered (85% and 120% of that year's). RightCapital sets them level from the first retirement year. The two are identical on any level plan, and RightCapital's worked example holds to the dollar. Built as is, no engine change."

(4) A comment-only fix in spendingRulePass.test.ts:880-883. Replace the two "level" parentheticals: they describe a level dollar WIDTH ($28,000 and $56,000), which is not what b9-87 measured. Put in one line: "RightCapital's limits, level from the start year, would be 68,000 and 96,000 here (85% and 120% of 80,000), the reading the council kept out on 2026-12-12." This needs no identity line, because comments don't count.

THE METHODOLOGY SEAT'S ROW (R24/U9). Title: "How low and how high Floor and Ceiling lets living spending go". Text, one fact per sentence:
"RightCapital sets the two limits once, from the first year both of you are retired: 15% below that year's living spending and 20% above it. In today's dollars those limits stay the same for life. The Back Nine sets the two limits each year, from that year's living spending as you entered it: 15% below it and 20% above it. On a plan whose living spending stays the same every year, the two ways give the same limits. They differ when your plan's living spending changes from year to year, as when a budget window ends, or when one of you dies and the survivor's spending steps down. Take a plan that enters $80,000 of living spending in its first year and $40,000 in a later year. Under RightCapital's limits, that later year could spend no less than $68,000 and no more than $96,000, though you planned $40,000. Under the Back Nine's limits, it could spend no less than $34,000 and no more than $48,000. This is the Back Nine's reading, not RightCapital's formula. The reason: the tool spends the numbers you entered, and on a steady market a year you planned to spend less is not pushed above your plan. Which way it pushes: on a plan whose living spending steps down, RightCapital's limits lower the share of futures in which your savings last, because they spend more than your plan in the lower years."

Never use the bare word "floor" here (R21), never "safer" (R14), and no advice verbs. Give the push as a direction only, with no figure from the dev seeds. If the seat's one convention for every row quotes a figure, take this row's figure from the record only after a second party has checked it (insight 214), and name its population (insight 141). The rule's row on the ledger needs no new words: U8's "living spending's bounds in today's dollars" already labels limits that step with the windows, and that stepping is the honest picture of this reading.

**Reasoning:** Is this the one job, or scope creep in a good costume? The question cuts against changing anything.

1. B9's reading already IS RightCapital on every plan RightCapital can express. RightCapital puts its five strategies on one select, and Spending Stages (its budget windows) is a different choice from Floor and Ceiling (rightcapital-spending-strategies.md:17-26). So RightCapital's level limits were never designed to meet a living expense that steps. On a level plan the two readings coincide, and F7's worked example ($73,500, $59,500, $84,000) holds to the dollar (plan :54, :65). The "departure" lives only where B9 lets a household combine budget windows with the rule, plus B9's survivor step. Both are core to the one job of decumulation for a married couple, not chapter two.

2. Level dollars would break that core, on a steady market. dip spends $66,300 (0.85 × $78,000, plain arithmetic, no verifier needed) in a year the household planned $36,000 (measure.md:11588-11589). That is the defect the record pre-registered: a steady future at a limit (:11549-11553). It collides with the rails' council's text that still binds Floor and Ceiling, "No plan event, planned drawdown or death fires either rule" (council-log:17; plan :137), with R5k's "The death year moves nothing by itself" (plan :71), and with D7, which says to use the household's numbers (product.md:93). The lower count it buys is spending forced ABOVE the plan, not caution (the tension line). So keeping B9's reading omits nothing honest, and I am not cutting anything whose absence makes the answer wrong.

3. Scope ledger. Keeping the reading adds zero engine work: one seat row, one flagged log row, a Source-column edit, the owed verdict section and a comment fix. Flipping to level would add an engine change, a hand re-derivation of the R5e fixture (stop condition 1), an identity prediction line, a re-measure, rewrites of KTD12's range rationale (plan :262-269: a lower share of 0% would hold dip at $78,000 for life), and R14's raise sentence naming forced spending as "raises" (plan :99). A "between" form adds a third formula that is neither RightCapital's nor B9's principle. It is unmeasured (insight 163) and would need new fixtures, new seat words and its own measurement. Form (a) makes Floor and Ceiling unable to cut a survivor year at all on a plan with no budget, by the clerk's arithmetic. Form (b) cuts survivors deeper than 85%. Each is a new behavior bolted on to solve a problem the current reading doesn't have. That is gold-plating.

4. The verdict rests on mechanism and standing rulings, not on the unchecked b9-87 figures (measure.md:11560). So no second-party verification pass is owed for the verdict itself. Giving the seat's push as a direction only keeps that true.

**Optimizing for:** simplicity/scope: zero engine change, no new formula, no new household control. Close stop condition 3 with the fewest artifacts: the Source column, the verdict section, a flagged log row, one seat row and one comment line.

**Worried about:** The simpler alternative is the one I recommend. The temptations to resist:
(a) Building a "between" form (a level floor that never lifts a year above its own plan, or the test comment's level width) to look half-faithful to RightCapital. It is unmeasured, it changes survivor-year cutting, and it drags in fixtures, a measurement and seat words for a problem B9's reading doesn't have.
(b) Adding a household toggle ("my limits follow my plan" against "level limits"). RightCapital's form has exactly two boxes, the two shares, so keep exactly those.
(c) Commissioning a second-party check of b9-87 or new runs of the between forms just to close this. Neither changes the verdict. Check a figure only if the seat convention ends up quoting one.
(d) Letting the seat row grow into an essay, or quoting a dev-seed percent (77.77 points, from three plans of one household) as if it were the household's own number (insight 141).
The one real risk on my side: the seat must say plainly that this is B9's reading and not RightCapital's formula, so the clone mandate's reader is never misled. The row above does that.

### craftsman (confidence 0.9; veto not fired)

**Recommendation:** KEEP B9's reading of R5e. Floor and Ceiling's two bounds stay at 85% and 120% of each year's own living spending as entered. Reject RightCapital's level dollars, and reject both "between" forms. Ship it with a ⚑ in the council log for Briggsy's read after the fact, the same treatment the rails' council gave its two formula departures (council-log.md:34). No engine change.

WHY THE LEVEL READING FAILS (council-decided, not a taste call): (1) It breaks the rails' ruling that is still in force: "No plan event, planned drawdown or death fires either rule" (council-log.md:34; plan :154, :93). It also breaks R5k ("The death year moves nothing by itself", plan :71). (2) It produces the defect the record registered in advance: a steady future sitting at a bound. On dip, year 9 spends $66,300 where the plan says $36,000 (measure.md:11549-11553 and 11588-11589; I checked 0.85 × $78,000 = $66,300). Insight 164 calls this shape "the exact harm the ruling forbids". (3) It overrides numbers the household typed in (D7, product.md:93). (4) It gives KTD12's settings a meaning that changes with the plan's shape. With a lower share of 0%, dip would be held at $78,000 for life, so "0% is never below the plan" (plan :262-269) would stop being true.

WHY THE "BETWEEN" FORMS FAIL: both are unmeasured, and insight 163 says an unmeasured figure is a guess. Form (a), min(0.85·L_start, L_t), puts the lower bound at the survivor's own plan, so the rule could never cut a survivor year. It would react in some years and not others depending on how far the plan stepped down, and no single plain sentence can explain that. Form (b), a level dollar width, cuts survivors deeper than B9's 85% and mixes two bases in one bound (insight 056).

MECHANICAL FIXES, same commit:
(i) The comment at spendingRulePass.test.ts:880-883 describes the level reading as a level dollar WIDTH (28,000 and 56,000). That is not what b9-87 measured, and not what RightCapital's text says. Rewrite the two parentheticals to say: "RightCapital's level bounds, 68,000 and 96,000 from the start year's 80,000, would lift both window years to 68,000, above the plan's own 40,000." The assertions do not change.
(ii) Plan R5e's Source column becomes: "council; the bounds: council 2026-12-12, kept (B9's reading; RightCapital's level bounds measured in spending-rule-measure.md, b9-87)."
(iii) Correct the push figure before anyone types it. The record's "19 of 20 rows" counts fingerprints, not shares. I read the Floor and Ceiling column (measure.md:11725-11784): the lasting share FALLS on 17 seeds and holds on 3 (failing stays at 0%; healthss and surplus stay at 100%). Six "of 10" counts fall and none rises. The largest drop is −77.77 (datefixed).

WORDS FOR THE METHODOLOGY SEAT (R24/U9), the R5e entry, as the lead:
"Floor and Ceiling keeps each year's living spending between two limits. In B9, both limits come from that same year's living spending as you entered it. The least the rule spends in a year is 85% of that year's figure. The most it spends is 120% of that year's figure. Your essentials can hold spending above the least figure. RightCapital sets its two limits once, from the first year of retirement, and keeps them level in today's dollars for life. This is B9's reading, not RightCapital's formula. On a plan whose living spending stays level, the two give the same limits. They differ when your planned spending changes by year, for example when a travel budget ends or a surviving spouse spends less. Take a plan that spends $78,000 a year through age 64 and $36,000 a year from 65. From 65, B9's limits are $30,600 (85% of $36,000) and $43,200 (120% of $36,000). RightCapital's would stay at $66,300 (85% of $78,000) and $93,600 (120% of $78,000). On a steady market, RightCapital's lower limit would have the rule spend $66,300 in a year your plan says $36,000. So in B9, a planned change in your spending does not, by itself, push the rule to either limit. Which way this pushes: on B9's 20 test plans, swapping in RightCapital's level limits lowered the share of futures that last on 17 plans and raised it on none. The largest drop was 77.77 points, on a test plan whose spending steps down after a budget window. On six of the 20 plans, the number of futures out of 10 that last fell by one or more."

THE RULE'S ROW (R13 fact 2, Floor and Ceiling): no paragraph about the departure; that belongs to the seat. But every time the row mentions the lower bound, the bound carries its definition: "the least the rule spends (85% of that year's living spending as entered)". Never the bare word "floor" (R21). A reader who knows RightCapital's level floor then cannot read it as level. The exact sentence stays U5/U7's, written after U4's facts per R13.

WHO CLOSES WHAT: the reading is council-decided. The seat's words and "least / most the rule spends" in place of bound/floor/limit are my taste pick. They are mine to close and flagged for his digest.

**Reasoning:** CRAFT UPSIDE: this is the honest reading, and it is also the better product, because the user can read it without decoding anything. R21/U8 draw the bounds over each year's living spending. Under B9's reading the two bound lines follow the household's own plan, stepping down when the travel window ends and stepping down at a survivor year. The chart then says in one glance: "this is your plan, with room to flex 15% down and 20% up." Under level bounds, the same chart would show the planned spending dropping UNDER the lower line, and the rule's spending dragged back up to that line on a market with no stress. That picture contradicts itself ("my plan is below the minimum?") and the user has to reverse-engineer it. That is a flow-integrity failure, and a calm-but-wrong one: the record shows the lower count comes from spending forced ABOVE the plan (dip: $66,300 against $36,000, measure.md:11588-11589), not from caution. So the "conservative-looking" number is the dishonest one (the dossier's Conservative-vs-Disclosed tension).

THE CLONE MANDATE IS SERVED, NOT BROKEN: on every plan RightCapital can express, B9 matches it to the dollar. A level plan gives the same bounds (plan :65), and the F7 worked example holds at $73,500, $59,500 and $84,000 (plan :54, :537). RightCapital's single strategy select means a Floor and Ceiling plan is never also on Spending Stages (research doc :17-26, 72-73; an inference labelled as such), so its level bounds never meet a stepped plan. B9 lets the two combine. Copying the letter of RightCapital's formula into a combination RightCapital cannot express is not cloning. It manufactures a case RightCapital never had to answer, and its answer here is spending the household never planned. What should be copied is the intent: bounds around the household's planned spending.

SETTINGS MEAN WHAT THEY SAY: KTD12's ranges (0% "never below the plan") are written in B9's reading. Level bounds would quietly change what the slider means on any plan with a budget window. That breaks flow integrity at the settings layer, which the user touches directly.

THE WORDS: the seat follows the copy law (back-nine-design :140-143; plan :120, :635). Each sentence states one fact. Both dollar endpoints appear on every limit, and every derived figure is attributed. "A steady market" appears, never "the typical future". "Safer" never appears, there is no imperative verb, and the bare word "floor" is never used (R21). The push carries its population, as insight 141 requires: "B9's 20 test plans", plus a note that the largest drops come from a plan that steps down. Most of the big moves come from dip, daterepeat and datefixed, one household. "The least / most the rule spends" defines itself. It avoids "limit", which collides with R13 fact 2's "the rule's limit" (that can mean the essentials), and it avoids "floor". One deliberate honesty sentence ("Your essentials can hold spending above the least figure") stops the $30,600 example from implying the rule would cut through the essentials.

THE RECORD, CHECKED WHERE I LEAN ON IT (insight 214): I read the b9-87 Floor and Ceiling column myself. Six counts fall: borderline, offtracktypical, healthgap, dip, daterepeat, datefixed. None rises. The share falls on 17 seeds and holds on 3, which corrects the dossier's "19 of 20", a fingerprint count. The largest drop is −77.77 on datefixed. I also confirmed the steady-future limit table: all 20 seeds at 100.00%, never at a bound (measure.md:11673-11699). And I confirmed from the code that the multiplier's bounds clamp m (spendingRule.ts:366-372), which is what makes the bounds per-year.

**Optimizing for:** Craft and WOW in service of honesty. The product stands on its own: the bounds read as an envelope around the household's own plan (legible at a glance on the R21 chart, settings that mean what they say), and on every plan RightCapital can express, B9 matches it to the dollar.

**Worried about:** SIGN-OFF: the reading is COUNCIL-DECIDED (mechanical and binding). It rests on the rails' ruling, R5k, D7, and the record's advance registration of "a steady future at a bound is a defect". None of that is taste. The seat's words and the "least / most the rule spends" wording are YOURS-TO-CLOSE (taste): they ship now, with a ⚑ in the council log for Briggsy's after-the-fact read alongside the RightCapital-departure flag.

ACCESSIBILITY (U8/R21/R22 inherit this ruling): stepped bound lines must each carry their own dash pattern and a worded label, never colour alone. Briggsy is colour-blind, and WCAG AA contrast does not satisfy this. The step itself must be named in the chart's text description (for example, "the limits step down in the year your travel budget ends"), so the step is readable without seeing the line move. No label uses the bare word "floor". The bounds are drawn with animation off (U8 step 6), so a change of future never moves the reference lines.

OTHER RISKS: (1) The b9-87 section still has no second party's check of its own (measure.md:11560). I checked only the Floor and Ceiling column and the limit table, not the probes' raw output, which sits outside the repo. (2) The seat's push quotes 20 dev seeds, and three of the largest moves come from one household. The words name the population, but a reader could still take −77.77 as typical. (3) A static seat example is a stopgap under D7's "in their own numbers" clause. If U9 has room, the seat could add one sentence in the plan's own figures for the first year whose entered living spending differs from the start year's, but that is optional and must not hold up U5/U6. (4) The "between" forms were rejected on legibility and on insight 163, not on a measurement. If a later seat revives one, it has to be run against the honest counterpart before anyone argues for it.

### advocate (confidence 0.86; veto fired)

**Recommendation:** KEEP B9's READING. Floor and Ceiling's limits stay at 85% and 120% of each year's own living spending as entered. Do not adopt RightCapital's level-dollar limits, either alone or as the whole rule. Do not build a "between" form: none has been run (insight 163), and each one breaks comprehension in its own way (see reasoning). No engine change. Write it as a named departure: say so in the methodology seat and on the rule's row, and add a ⚑ line in the council log for Briggsy to read after the fact, following the 2026-12-10 precedent (council-log:17). Point R5e's Source column at this verdict so it stops reading as unratified.

ONE SMALL FIX WITH NO ENGINE CHANGE. Rewrite the comment at src/engine/__tests__/spendingRulePass.test.ts:880-882. Today it calls the alternative "level" and works it as a level dollar WIDTH ($28,000 / $56,000). RightCapital's level limits are $68,000 and $96,000. By my own arithmetic, unrun, a $40,000 window year would then be lifted to $68,000 in both year 1 and year 2. Proposed comment: "(RightCapital's level limits, 85% and 120% of the start year's 80,000, are 68,000 and 96,000: they would lift this year to 68,000, above its own 40,000)". The wording of the seat will be drafted from the tests and code, so a mislabelled alternative there is how a wrong sentence gets into the seat.

WORDS FOR THE METHODOLOGY SEAT (R24). The percentages are slots fed from the household's own settings (R4). One fact per sentence:
- Heading: "Floor and Ceiling: how far spending can move each year"
- "Each year, Floor and Ceiling lets your living spending go as low as {85}% of what your plan sets for that year."
- "It lets it go as high as {120}% of what your plan sets for that year."
- "In any year, the rule never asks for less than your essentials."
- "This is The Back Nine's reading, not RightCapital's formula."
- "RightCapital sets both limits once, from your first retirement year's living spending, and holds them level in today's dollars for life."
- "The two are the same when your plan's living spending is the same every year."
- "They differ when your plan's living spending changes: when a budget window ends, or when one of you is on your own."
- "Say your plan sets $80,000 for your first year and $40,000 for a later year."
- "In that later year, The Back Nine's limits are $34,000 and $48,000."
- "RightCapital's limits for that year would be $68,000 and $96,000."
- "So on a steady market, RightCapital's formula would spend $68,000 in a year your plan sets at $40,000."
- "The Back Nine follows your plan's figure for each year, so a year you planned lower stays lower on a steady market."
- Push line, required by U9: "Which way it pushes: on The Back Nine's 20 test plans, RightCapital's limits left the money lasting in fewer futures on 6 plans, and in more futures on none."
- "The largest change was on a plan whose budget steps down: from about 9 of 10 futures to about 2 of 10."
- "That drop came from spending held above the plan, not from cutting."

THE ROW AND CHART (R13, R21, R22, U8):
- Fact 2's limit carries its definition every time it is mentioned: "the rule's lower limit (85% of that year's planned living spending)".
- Bound-line labels: "Lowest the rule allows (85% of each year's planned living spending)" and "Highest the rule allows (120% of each year's planned living spending)". Never the bare word "floor".
- When the plan's living spending steps, the chart's text description adds: "The two limits follow your plan's living spending for each year, so they step down when a budget window ends or when one of you is on your own."
- The R14 "raises cost odds" sentence keeps B9's meaning of "above the plan". Under B9's reading, a year above the plan is a real raise.

**Reasoning:** I asked the question this seat always asks: would a scared couple who are not finance experts understand this and trust it?

1. LEVEL LIMITS FAIL THE TRUST TEST IN ONE SENTENCE. dip told the tool "$78,000 for the go-go years, then $36,000" (devSeeds.ts:795-800). On a steady market (no crash, no stress), the level-limit flip spends $66,300 in year 9, flagged at the lower bound (measure.md:11588-11589). I checked the arithmetic: 0.85 × $78,000 = $66,300. A household that sees "you planned $36,000; the rule spent $66,300 in a calm year" will decide the tool ignored them. That breaks D7, which says the household's own numbers are used (product.md:93). It breaks the rails' council's line that "no plan event, planned drawdown or death fires either rule" (council-log:17). It breaks R5k for survivors: the level floor holds a survivor's spending at 85% where the plan says 75% (measure.md:11611-11612). And it is the very shape insight 164 calls "the exact harm the ruling forbids" (164:115-116, which I read). The record had already declared, before the runs, that "a steady future at a bound is a defect" (measure.md:11549-11553). Under B9's reading no steady future reaches a bound, on all 20 seeds (11673-11699).

2. THE LOWER COUNT LOOKS CAUTIOUS AND IS NOT. That makes it calm-but-wrong at one remove. The six counts that fall (I checked the table at 11573: every one falls, none rises) fall because spending is forced ABOVE the plan, not because spending is cut. If the seat just printed "RightCapital's way: fewer futures last", a reader would conclude RightCapital's formula is the conservative, honest one and B9 is flattering them. That is the reverse of the truth. So the cause has to sit in the same breath as the push. The tension the dossier names (Conservative vs Disclosed) resolves to Disclosed.

3. THE RIGHTCAPITAL MANDATE IS SERVED, NOT BETRAYED. On every plan RightCapital's single strategy select can express, a level plan, the two readings are identical to the dollar: F7's $73,500 / $59,500 / $84,000 holds (plan:54, :65). RightCapital's Spending Stages and Floor and Ceiling sit on the same select (research doc:17-26, 72-73), so its level limits never meet a stepped budget. That last point is an inference, labelled as such. B9's reading is the faithful extension into a case RightCapital never draws. A household that reads RightCapital's help page and then B9's seat sees the same numbers on a level plan, and gets one plain sentence saying where the two differ.

4. THE "BETWEEN" FORMS ARE WORSE FOR COMPREHENSION, AND NONE HAS BEEN RUN. (a) min(0.85·L_start, L_t) would make the limit mean two different things inside one rule. It would also make a budgetless survivor year uncuttable (clerk's arithmetic, unrun). A widow would read that as protection when it is really the rule going silent. (b) The level-width form cuts a survivor deeper, to about 80%. It also needs a paragraph to explain, and the 5-minute path cannot afford that paragraph. B9's form needs one sentence: "85% to 120% of what your plan sets for that year."

5. WORDS. The draft follows the copy law in back-nine-design SKILL.md:140-143. Both dollar endpoints are quoted ($34,000 and $48,000 against $68,000 and $96,000). One fact sits in each sentence. "A steady market" is used, never "the typical future" (U7). There is no "safer", no imperative verb, and the bare word "floor" never appears (R21). The limit's definition rides on every mention, because "the lower limit" now has a different dollar value in different years. Insight 141 shaped the push line: it names "test plans" and "a plan whose budget steps down", so the 2-of-10 figure is not read as the household's own odds. The worked example uses the existing fixture's $80,000 / $40,000 pair, so it already has a hand-derived witness (test:696-730). Its "$68,000 on a steady market" follows from KTD4's formula (m = 1 on a steady path, so L = $40,000, lifted to $68,000). The engine has not run this: it is my arithmetic, and it is the same mechanism the record shows for dip.

**Optimizing for:** user comprehension and trust: the household's own entered numbers are honoured on a calm market, the departure from RightCapital is named in one plain sentence with dollars, and the measured push reads in the right direction (spending forced above the plan, not caution)

**Worried about:** WHERE A REAL USER WOULD STUMBLE:
(1) Stepped limit lines. RightCapital's chart draws two flat lines (research doc:92-93). B9's lines step down when a budget window ends and when one of you is on your own (spendingRule.ts:1431-1434). A user, or Briggsy comparing against RightCapital screenshots, will read a stepping line as a bug unless the chart's text description says why in words. The step sentence is therefore required, not optional, whenever the plan's living spending changes.
(2) An inverted push line. "RightCapital's way: fewer futures last" without its cause reads as "RightCapital is more cautious, B9 is flattering me". The cause sentence ("spending held above the plan, not cutting") must never be dropped to save space. Content never gets cut to fit a layout.
(3) "Lower limit" with two dollar values. In a $36,000 all-essentials year the 85% limit ($30,600) sits below the essentials, so fact 2 must say which limit stopped the cut (R13 already requires this). Survivor years must state the survivor's planned figure (75% of the couple's) beside the 85%, or "64% of what we spend now" reads as an alarm.
(4) The mislabelled test comment (spendingRulePass.test.ts:880-882) carries a different meaning of "level" from RightCapital's. Fix it before U9's copy is drafted.
(5) The b9-87 section has not been checked by a second party (measure.md:11560). I read the table row and the $66,300 mechanism row and checked the arithmetic, but the push figures in the seat should be re-confirmed against the record when U9 writes them (insight 214).
(6) Not sourced: whether RightCapital's living expense steps down at a death. The seat must not claim RightCapital's survivor behaviour beyond "holds them level for life".

ACCESSIBILITY CHECK (colour-blind): the Floor and Ceiling chart has at least four marks: the rule's spending area, the plan-as-entered line, the lower limit and the upper limit. Each needs its own dash pattern AND a direct worded label (R22). Colour alone, and a red/green pair for lower/upper in particular, is not enough, and WCAG AA contrast does not satisfy the colour-blind law. Limit labels name the percentage and the base in words. A year held at a limit needs a shape marker as well as a colour. The stepped limits need their step described in the text description, because a dash pattern changing level is easy to miss at laptop scale.

VETO: applies to adopting RightCapital's level-dollar limits (alone, or the whole rule), not to B9's reading.

**The veto's false belief:** VETO TARGETS ONLY the level-dollar option. The false belief it would plant: that RightCapital's level limits are the more cautious and honest reading because they lower the count. The record shows the lower count comes from spending forced ABOVE the household's own plan on a steady market: dip spends $66,300 where it planned $36,000 (measure.md:11588-11589), and a survivor is held at 85% where the plan says 75% (11611-11612). R14's row would then label that forced spending as "raises cost odds". A household would believe the tool honoured its budget and was being careful, when it was overriding both.

### fiduciary-advisor (confidence 0.88; veto not fired)

**Recommendation:** B9's reading stands. Reject RightCapital's level dollars, and reject both 'between' forms, which nobody has measured. No engine change. ⚑-flag the departure in the council log. Reword spendingRulePass.test.ts:880-882 so that 'level bounds' means RightCapital's start-year dollars. Seat words (R24): 'RightCapital sets Floor and Ceiling's bounds once, from the first retirement year's living spending. B9 sets them from each year's living spending as you entered it: 85% to 120% of it. On level spending the two match. They differ when your plan steps down, at a budget window's end or for a survivor. In a year planned at $40,000, after a first year of $80,000, B9's bounds are $34,000 and $48,000. RightCapital's are $68,000 and $96,000, which would lift that year to $68,000 on a steady market. On B9's 20 test plans, RightCapital's bounds lower the share of futures that last on 19, by up to 77.77 points. None rises.'

**Reasoning:** Domain check. In practice, a floor-and-ceiling rule limits how far a portfolio-percentage rule can move spending away from the household's own plan. The lower bound means 'the rule cuts you no further than this'. It never means 'you must spend this'. The level-dollar flip turns that around. dip spends $66,300 where its plan says $36,000, on a steady market, and its lasting share falls from 89.57% to 52.24% (measure.md:11588-11612). That is spending the household never chose, not caution. So the rails' dissent ('errs cautious', council-log:17) does not hold on a plan that steps, and R14 would wrongly call that forced spending 'raises'.

Widow cliff. Level bounds hold a survivor at 85% of the couple's spending (measure.md:11611-11612). Those are the years when one Social Security check stops and single-filer brackets apply. B9's reading lets the survivor's plan step down to 75% (methodology.ts:105-121) and still leaves a 15% cut available if markets fall.

Fidelity. RightCapital's bounds (research:61-63) only ever meet a level expense, because Spending Stages and Floor and Ceiling are choices on one select (research:17-26; this is inferred, not stated). On every plan RightCapital can build, B9's reading matches it to the dollar (F7, plan:537). The departure exists only where RightCapital's text says nothing. It is a translation, and it still gets disclosed.

Binding. Level dollars break the rails' ruling ('no plan event, planned drawdown or death fires either rule', council-log:17). They also break R5k (plan:71) and the defect registered before the runs: a steady future sitting at a bound (measure.md:11549-11553). Insight 164 calls that exact shape the harm the ruling forbids.

Between forms. Form (a), the lower of 85% of the start year and this year's plan, puts a survivor's lower bound at the survivor's own plan. No survivor year could ever be cut, so the safety valve is gone exactly when sequence risk meets the widow cliff. Form (b), a level dollar width, makes the cut deeper in proportion on smaller years. Neither has been measured (insight 163), and B9's essentials stop is already the real floor.

Population. The three largest moves come from one household (dip, daterepeat, datefixed; devSeeds:748-792). So the seat says 'test plans' and never gives a general figure (insight 141).

**Optimizing for:** Sound retirement advice: a spending rule that protects the household's own plan year by year, with every departure from RightCapital's formula disclosed in plain words and its measured push stated.

**Worried about:** Under B9's reading, a household that knows RightCapital's version (or Kitces') reads '85%' as a guarantee measured from year one. On a plan that steps, it is 85% of that year's own figure. A survivor year could be cut to about 64% of the couple's figure before the essentials stop (0.85 × 0.75; my arithmetic, not measured). The seat must say that B9 sets the bounds each year, and must never imply that RightCapital does. Unsourced: whether RightCapital steps living spending down at a death. The seat names this reading as B9's. The b9-87 section has had no second check (measure.md:11560). I read its table and its prose and they agree, but nobody has re-run the numbers.

## Each seat after the red team (whole)

### honesty-hawk (confidence 8; changed its mind: no)

**Concedes:** The red team is right on five points. I read the Floor and Ceiling column myself (measure.md:11725-11784). The share falls on 17 seeds, holds on 3 and rises on none. Six "of 10" counts fall. The "19" counts fingerprints. "Not from cutting" is a cause label nobody has checked (insight 214): level limits also shrink a lower year's room to cut without spending above its plan. "The two match" holds for the limits only, because the multiplier differs (spendingRule.ts:367). The flip was a hybrid run on plans RightCapital cannot build, so its results cannot be credited to RightCapital. R2's "only as far as RightCapital's formula would" is false in dollars in a year whose plan steps up. The golden and steady identities restate the reading; they are not grounds for it.

**Holds:** The verdict holds, and so does the veto on level limits. On a steady market they spend $66,300 where dip's plan says $36,000. They hold a survivor at 85% of the couple's spending where the plan says 75% (measure.md:11588, 11611). That breaks rails clause 1, R5k and D7. The survivor attack is a real optimistic omission in OUR reading, and nothing discloses it. A survivor can be cut to about 64% of the couple's spending (0.85 x 0.75, unmeasured; the essentials can stop it first, simulate.ts:1003). That is below the 67-80% research range, and the 0.75 is B9's default (methodology.ts:121-130). Fact 4 would still print a calm "85%". My veto now also covers fact 4 shipping with the survivor's plan as its only base.

**Sharpened recommendation:** Keep B9's reading with no engine change. VETO level limits and reject the between forms nobody has run. Ground the verdict on rails clause 1, R5k and D7, not the golden. Amend R2 to "by the same share as RightCapital's formula". Fix the test comment to $68,000 and $96,000. Fact 4 shows survivor years against both the survivor's plan and the couple's spending, in dollars, and names the 75% as an assumption the household can edit. Seat: "B9 sets each year's limits at 85% and 120% of that year's planned living spending. RightCapital sets them once, from the first retired year, and keeps them level for life. On level spending the limits are the same. Limits held level would cut a year planned lower by less. Below 85% of the first year, they would spend above the plan even on a steady market. On 20 test plans, level limits lowered the share that lasts on 17 and raised it on none. The three largest drops were one test household's stepped plans."

### architect (confidence 0.88; changed its mind: no)

**Concedes:** Five of the red team's points hold, and I checked them. (1) The count is wrong. The share falls on 17 seeds and holds on 3 (failing, healthss, surplus); six of-10 counts fall and none rises (measure.md:11725-11784). The 19 counted fingerprints. (2) My "fatal" identities are circular as reasons. B9's reading gives m=1 on the steady path and [1,1] at 0/0 by construction (spendingRule.ts:367-371; KTD15). They become tripwires, not grounds. (3) On a level plan only the LIMITS match, because the multiplier already departs. (4) The flip was a hybrid run on plans RightCapital can't build: say "limits held level from the first year", never "RightCapital would". (5) Rails clause 2 should read "by the same share", not "only as far as".

**Holds:** The verdict stands, on grounds outside the circle. Level limits move spending on a steady market when the plan steps or a person dies: dip spends $66,300 where its plan says $36,000, and retired, with no budget, falls 7.65 points from survivor years alone. That breaks rails clause 1, R5k and D7. No option touches CRN, Box-Muller, purity, reduce-to-spine or constants. So this is a product ruling, and the engine stays as it is. The survivor attack doesn't flip it. The 85% caps what a bad market can cut, couple or survivor alike. The 0.75 is a sourced default the household can edit (methodology.ts:121-130). Essentials and medical aren't scaled, and the cut is capped at the dollars that can be cut (spendingRule.ts:231). Between forms stay out because nobody has measured them.

**Sharpened recommendation:** Keep B9's reading, with no engine change. One commit: (1) the verdict section at measure.md:11622, giving rails clause 1, R5k and D7 as the reasons and the degenerate golden and steady identity as tripwires; (2) R5e's Source becomes "council 2026-12-12"; (3) the test comment at :700-703: "limits held level from the start year, 68,000 and 96,000, would lift both window years to 68,000, above the plan's 40,000"; (4) a ⚑ council-log row. Seat (R24): say "limits", never "the two match". Call the flip "limits held level from your first year, all else B9's". Push line: "on B9's 20 test plans, level limits lowered the share that lasts on 17, held it on 3 and raised it on none; six counts fell; the largest drops were on plans whose spending steps down, three from one household". Its figures wait for a second check. Survivor years show the lowest limit in dollars and as a share of the couple's spending. Raises are "by the same share as RightCapital".

### minimalist (confidence 0.88; changed its mind: no)

**Concedes:** Three red-team hits land on my own words. (1) "Identical on any level plan" claims too much. Only the LIMITS match. B9's multiplier reads savings against the steady path (spendingRule.ts:367), so the spending itself can differ. My flag row and seat row will say "limits". (2) The b9-87 flip was a hybrid, run on plans RightCapital cannot build. The seat says "limits held level from the first year", never "RightCapital would". (3) Survivor years: 0.85 x 0.75 is about 64% of the couple's spending, and fact 4 measures against the survivor's plan, so the row prints a calm 85%. Leaving that out would be calm-but-wrong, so my hard limit requires one sentence. Also: the count is 17, not 19. The golden argument is circular. Clause 2 holds only as "the same share".

**Holds:** I hold the verdict, with no engine change. Every attack lands on the words, none on the reading itself. Level limits still spend $66,300 where dip planned $36,000 on a steady market (measure.md:11588). That breaks rails clause 1, R5k and D7. The survivor stack is no reason to change the limits. Level limits would hold a survivor at 85% of the couple's start year, above a 75% plan, and that is the forbidden shape where a death moves spending. B9's cut also stops at the survivor's stepped essentials (simulate.ts:1000-1004). The fix is one disclosed sentence, not a third formula. The seat still gives the push as a direction only, so nothing waits on a second-party check. No toggle, no between form, and the survivor ratio is not reopened here.

**Sharpened recommendation:** Keep B9's reading, with no engine change. The rest is paperwork. R5e's Source becomes "council 2026-12-12". Write the owed verdict section (measure.md:11622), citing rails clause 1, R5k and D7, never the golden. Add one ⚑ council-log row: "Floor and Ceiling's limits follow each year's living spending as entered. RightCapital sets them level from the first year. The limits match on a level plan. Raises keep RightCapital's share, not its dollar ceiling." Fix the comment at spendingRulePass.test.ts:880-883 to read $68,000/$96,000. The seat row is my opening text with "limits held level from the first year" in place of "RightCapital would". The push stays a direction only; if it is ever quoted: 17 of 20, after a second-party check. Add one survivor sentence: "In a year one of you is on your own, the least is 85% of the survivor's planned spending, itself {75}% of yours together: about {64}% of what you two spend, unless the survivor's essentials stop the cut first."

### craftsman (confidence 0.88; changed its mind: no)

**Concedes:** The red team is right on three points. (1) My claim that B9 "matches RightCapital to the dollar on every plan it can express" is false. The rails' steady-path amendment changes the multiplier on a level plan whose steady savings drift (spendingRule.ts:367, plan :60). On a level plan only the LIMITS match. (2) Survivor years stack. 85% of the 0.75 default is about 64% of the couple's spending, and fact 4's base hides that. (3) Outcomes must not be credited to RightCapital's tool, because the flip was a hybrid run. daterepeat's one-off $40,000 car set its level floor at $100,300. Finally, the verdict should rest on rails clause 1, R5k and D7. The identities only restate the reading, so they cannot carry it.

**Holds:** I hold the verdict. Level limits let a planned step move spending on a steady market: dip spends $66,300 where its plan says $36,000 (measure.md:11588). Rails clause 1 and R5k forbid that, and no attack reaches it. I hold the counts too: the share falls on 17 of 20 plans and 6 counts fall. I read that column myself; the 19 counts fingerprints. The survivor stack calls for disclosure, not a flip. Level limits hold a survivor ABOVE the plan, and form (a) would leave survivor years impossible to cut. The seat should quote the measured push with its population once a second party has checked b9-87, not as a bare direction. A direction with no size reads vaguer, not more honest.

**Sharpened recommendation:** Keep B9's reading. No engine change; add a ⚑ flag in the council log. Mechanical fixes, same commit: the test comment at :700-703 says $68,000/$96,000; R5e's Source cites this council; R2's "only as far as RightCapital's own formula would" becomes "by no larger share than"; the verdict section rests on rails clause 1, R5k and D7. Seat words are mine to close: "limits", never "the two match"; "limits held level from the first year", never "RightCapital would". Add: "In a year one of you is on your own, the least the rule spends is 85% of the survivor's plan. At the survivor's 75%, that is about 64% of what you spend together." Add: a level limit set in a one-off first year, a car year for one, holds for life. Push: share falls on 17 of 20, 6 counts fall, largest -77.77, population named, quoted after b9-87's second check. Chart: dashed limit lines with worded labels, and the step named in the text description.

### advocate (confidence 0.88; changed its mind: no)

**Concedes:** The red team is right on four points. (1) The share fell on 17 seeds and held on 3. The "19" counts fingerprints: I re-read measure.md:11725-11784, and six "of 10" counts fall, with datefixed going 9 to 2. (2) "Not from cutting" was never measured. A year planned at 85-100% of the first year loses room to cut without going above its plan. (3) On a level plan only the LIMITS match, because B9's multiplier still differs (spendingRule.ts:367). (4) The flip is a hybrid run on plans RightCapital cannot build, so the seat must never say "RightCapital would spend". My survivor note was also wrong. Hiding the ~64% (0.85 x 0.75, an editable B9 default, methodology.ts:121-130) behind fact 4's survivor base is the calm-but-wrong risk.

**Holds:** The verdict holds, and none of the six attacks reaches it. On a steady market, level limits spend $66,300 where the household planned $36,000 (measure.md:11588). A scared couple reads that as the tool ignoring them, and it breaks D7, R5k and the rails' ruling. My veto on level dollars stays: the lower count looks cautious, but it comes from spending held higher than the plan. The between forms stay out because none has been run and none can be explained in one sentence. The survivor fix is to disclose it, not to add a formula: level limits would hold a survivor above their plan instead, and the essentials stop still applies. Each stepped limit line still needs its own dash pattern and a worded label, never colour alone, plus a sentence in the chart's text description saying why it steps.

**Sharpened recommendation:** Keep B9's reading with no engine change. Veto level dollars and the between forms. Fix test:700-702 to RightCapital's limits, $68,000 and $96,000. Seat:
- "Each year the rule keeps living spending between 85% and 120% of what your plan sets for that year."
- "RightCapital sets both limits once, from your first retirement year, level for life. When your living spending is level, the two give the same limits."
- "$80,000, then $40,000: that later year B9's limits are $34,000 and $48,000. Held level from year one they would be $68,000 and $96,000, above your plan even on a steady market."
- "A year planned higher than your first gets higher limits than RightCapital's."
- "A survivor's plan is 75% of your joint spending. In a bad market the rule can cut to 85% of that, about 64% of today's, unless your essentials stop it."
- "On 17 of 20 test plans, fewer futures lasted with level limits, and on none did more. The cause: spending held higher in years planned lower."

### fiduciary-advisor (confidence 0.88; changed its mind: no)

**Concedes:** The red team is right on five points. (1) My '19' came from the fingerprint column. In the share column (measure.md:11725-11784) the share falls on 17 plans, holds on 3 (failing, healthss, surplus) and rises on none; six 'of 10' counts fall. (2) 'Matches RightCapital to the dollar on every plan' claims too much. On a level plan only the limits match, because B9's multiplier (spendingRule.ts:367) differs from RightCapital's. (3) The flip mixes B9's multiplier with RightCapital's limits, on plan shapes RightCapital cannot build. daterepeat's level lower limit rests on a one-off car in its first year ($100,300). (4) 'Not from cutting' was never measured: years planned at 85-100% of the first year also lose room to cut. (5) Rails clause 2 should read 'by the same share', not 'only as far as'.

**Holds:** The verdict stands. On a steady market, level limits spend money the household never chose: dip spends $66,300 where its plan says $36,000 (measure.md:11588). That breaks rails clause 1, R5k and D7. It is a failure of the advice, not caution, and the case needs no circular identity argument. The survivor attack calls for disclosure, not a flip. The real floor is the essentials stop, which steps down for the survivor (simulate.ts:1000-1004). That is how a planner builds a floor-and-ceiling plan. If 0.75 is too low, fix the survivor ratio: it is editable and its unsafe direction is already documented (methodology.ts:105-130). Do not slip in a level floor through the rule, which would also override budget windows. Any protection level limits give a widow comes by accident, from the wrong base.

**Sharpened recommendation:** Keep B9's reading. No engine change. Reject level dollars and both between forms, which nobody has run. Flag (⚑) the departure in the council log. Seat corrections: on level spending the LIMITS match RightCapital, but the spending can still differ. Credit outcomes to 'limits held level from the first year', never to 'RightCapital would'. The push line: on B9's 20 test plans, limits held level lowered the lasting share on 17, held it on 3 and raised it on none. Six 'of 10' counts fell; the largest drop was datefixed, 95.94% to 18.17%. Cause: they hold spending up in the years a plan steps down. Ship these figures only after a second party re-checks them. A new, required survivor disclosure: the row gives both bases, 'as low as 85% of the survivor's planned $X, about 64% of what you both spent, unless essentials stop it first'. The seat says 0.75 is B9's default, which the household can change. For raises: 'by the same share as RightCapital'.
