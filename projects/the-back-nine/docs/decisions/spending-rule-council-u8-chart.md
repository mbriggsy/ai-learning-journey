# Gap 9: the council's ruling on what Retirement Details' Guardrails chart draws (U8's step 3, 2026-12-13)

> From council `wf_8e256fff-7bb` (23 agents, full: the clerk, ten openers (the six core seats, with the design
> engineer, the motion designer, the accessibility auditor and the security engineer seated by the workflow's own
> match) with a rebuttal round, the red team, the chair; no abstentions; 8 of 10, council-decided, executed). The
> Honesty Hawk's veto fired against the rate look (B) and against three ways of building the lead form, and the
> ruling honours each, so it is not live. It settles step 3 of the reacting-spending plan's U8 and replaces R20's
> first-form letter. **This file is the builder's source**: the ruling in short, then the chair's verdict, the red
> team's attacks, and each seat before and after the red team, whole and unedited. The line numbers the seats cite
> were the code's at `b0637c4a4`, on a clean tree. A bare `rows.txt:N` is a line of the measurement the council
> read, kept outside the repo (`b9-97-u8\rows.txt`, made by `rows.ts` beside it); every row a seat cites is in
> this file's last section, with `rows.txt`'s own line numbers.

## The ruling in short, as the builder reads it

1. **What was measured.** The rule's test figure and the withdrawal rate are unrelated. On `budgetguardrails`' steady future the test figure reads 1.000 in every year and nothing fires, while the watched rate climbs from 4.20% to 22.00%. On `datencguardrails`' rough future it reads 1.963 in a year that draws 2.50% of savings. So RightCapital's rate bars between two rails cannot be drawn truthfully from B9's rule, and R20's first-form letter is withdrawn.
2. **The form: two charts that always ship together.** Left, titled "The rule’s yearly check": the row's raw `test.x`, one bar per tested year, in one hue (never the Withdrawal rate chart's orange). Right: the living spending taken as an area with the spending as entered dashed over it. Neither chart ever ships alone: the spending chart is the only counterweight to a bar that reads near 100% while spending and savings are both far down (`dateguardrails`, rough, 2046: the bar reads 96% with spending at 70% of entered). The rate look (the bar scaled into a percent of savings) is **vetoed**; spending alone and a step line are rejected.
3. **The unit and the top.** Bars are a percent from 0. The series holds the raw `test.x` (it equals the row exactly) and only the label multiplies by 100. The tick at 100 reads "100%" and nothing else. Each side's top is fixed across BOTH futures: `niceLattice` over the larger of 200% and that side's highest `x` in either future, with room for a triangle, so no bar is ever clipped and the two lines never slide when the future changes. The spending chart's top is worked out the same way from both futures.
4. **The words.** For a calculated starting rate: "Each bar compares your spending, as a share of what you entered, with your savings, as a share of where a steady market would have left them. 100% means the two match. Higher means savings fell further than spending." A visible line under it: "100% is not on plan. When both fall together the bar stays near 100%; the chart beside it shows your spending." A typed starting rate and the years after a first death each take their own wording (the pilot writes both; the plan's U8 has them). The two lines take their values from the row's `cutLine` and `raiseLine`, never a typed 120 or 80: "Cut line: a cut is due above N%." and "Raise line: a raise can come below N%." On a steady market with a calculated rate the words say the rule never acts on a steady market, for any plan, and point to Probability; never relief.
5. **Banned for the bar, its axis and its lines:** withdrawal rate, rate, share you draw, strain, load, leans, pace, gauge, ratio, multiplier, level line, steady-market savings, the bare word floor, safe or safer, on track, on plan, typical future; and the 100% tick never says "the plan".
6. **A year with no test is blank, never a bar at 0,** and it gets a visible sentence built from the row's own bits and cause. A bar past a line with no move: past a move's age the line has already ended; a year held back, held at the essentials or stopped by the raise's second test gets a visible sentence that states each bit's own fact and infers no cause. **Nothing true lives only in a tooltip or in the screen reader's text.** One composer string feeds the visible note and the spoken text.
7. **The watched rate is not drawn on either chart.** It appears in words only in a year the raise's second test stopped a raise, with both percents quoted and R29's definition ("the share of your savings you draw in a year").
8. **The seat.** Side by side at his window on one year range, the check on the left; the phone stacks the check, then spending, in the same DOM order. A cut and a raise triangle sit on both charts (opposite directions); the skip's own mark sits on the spending chart only, because the year's market return decides a skip and the test figure does not.
9. **The engine writes four new records, on the rule track only** (the screen works none of them out): `cutOpen` and `raiseOpen` (whether the year's age is under each move's age, by the rule's own age reading, which switches to the survivor at a first death), whether a raise was stopped by the level line, and the no-rails cause, which today lives only on the rule's state. Each line is drawn only in years its flag is true. Money fields stay equal to the bit; the commit says `engine identity: predicts none`.
10. **The no-rails cause is said in words with no plan-as-entered dollar, rate or balance** (the chair's ruling on the clash with KTD8: a blank with no reason is the worse sin under D7).
11. **Accessibility and motion, each a build item.** Each chart's description is composed from the row (the lines' values and the years they end, the cut, raise and skip years, the years with no test, the bars past a line with no move); each bar and each blank year reads out its own sentence. The lines differ by a dash set in `chartTheme.css` on the line AND its legend item, sit above the bars with a page-coloured halo, and are worded. Every series sets `animation: false` and the marks series is always present (empty when nothing fired); the menu's 250 ms morph on a change of future stays. Each chart's seat reserves its real height while its code loads, and the notes sit below fixed-height plots.
12. **The fit is measured first,** on the four rule seeds in both futures at his window and the phone. If the pair and its sentences overflow the frame, Retirement Details takes a scroll amendment of the kind Probability took; words are never cut, shrunk or moved into a tooltip, and a chart is never dropped.
13. **The Living expenses drawer's trigger words are fixed in the same build:** "A cut comes when a steady market would have left your savings this much higher" is exact only until the first cut or skip, because the test counts the rule's own cuts and raises.
14. **⚑ Yours to close, reviewed after it ships:** the title "The rule’s yearly check", the check chart on the left, and keeping the 250 ms morph.
15. **The dissent (the minimalist's opening, moved to the lead form in rebuttal):** one spending chart with the test in words only. It wins if the measurement shows the pair and its sentences cannot fit even with a scroll amendment, or a Caddie cold read finds readers still take a bar near 100% as "on plan" despite the warning line.

## Amended 2026-12-13 and 2026-12-14, after U10's cold reads

- **Item 4's warning line is replaced** (council `wf_94381d87-c55`, 2026-12-13, 7 of 10; its row in
  `docs/council-log.md`). Eight seat-readings could not parse "100% is not on plan." and two heard "we are off plan".
  The line is now "A bar near 100% doesn’t show whether both fell: when they fall together the bar barely moves. The
  living spending chart shows your spending." (`slots.rdRuleBarDoesntShow` in `src/ui/copy.ts`). Under a typed
  starting share the level is the plan's own, worked out from the rule's start year (84% on the walked plan), and a
  typed side with a first-death restart scopes it ("A bar near 84% before 2043, or near 100% from 2044, …").
- **Item 6 is retired in letter, not in reason** (council `wf_d239fe29-a5a`, 2026-12-13, 8 of 10). A year whose cut or
  skipped raise was held now names its cause: the engine records the set of causes on the rule lane's row (`heldCut`
  and `heldSkip` on `LedgerRuleYear`, `src/shared/model.ts`), and the chart states them in words. The reason behind
  item 6 stands: the screen never works a cause out; it reads the one the engine recorded.
- **Item 4's first sentence gains "with the spending you entered"** (U10's second read, row B-W2; a true qualifier,
  the pilot's call, his to overrule). It now ends "…with your savings, as a share of where a steady market would have
  left them with the spending you entered." The rule's steady path steps on the plan as entered's own draws in the same
  future (`settleRuleYear` in `src/engine/spendingRule.ts`), so the yardstick is the steady market under the spending
  as entered. Floor and Ceiling's lead says the same.
- **Item 4's first sentence gains "since the rule started"** (2026-12-14, U10's small read, row CH-H2; a second true
  qualifier, the pilot's call, his to overrule). Guardrails' lead now ends "…with your savings, as a share of where a
  steady market would have left them since the rule started, with the spending you entered."
  (`copy.rdRuleExplainerLead`). The engine's steady path starts at the rule's start: `openRuleYear` takes the start
  year's opening savings as its steady savings, and a first death restarts it from that year's opening
  (`settleRuleYear`), which the chart's restart note already calls the rule starting over. Without the start, on a
  still-working plan in the rough future, the lead's yardstick and the stop year's savings "in the steady future"
  printed below it read as one ("one word, two yardsticks", the small read's clerk). Floor and Ceiling's lead keeps
  round 2's words.

## The chair's verdict (whole)

### Recommendation

Build A as a pair. Neither chart ships alone.
(1) Left chart, titled 'The rule's yearly check': raw test.x as bars in one hue. Right chart: living spending taken as an area, with the entered spending dashed over it. B is vetoed; C and D are rejected.
(2) Bars are a percent from 0, multiplied by 100 only in the label. The tick reads '100%' and nothing else. Each side's y-top stays fixed across both futures: niceLattice(max(200%, the highest x in either future)), plus room for a triangle. A bar is never clipped and the lines never slide.
(3) Explainer for a calculated rate: 'Each bar compares your spending, as a share of what you entered, with your savings, as a share of where a steady market would have left them. 100% means the two match. Higher means savings fell further than spending.' A visible line under it: '100% is not on plan. When both fall together the bar stays near 100%; the chart beside it shows your spending.' Separate wording for a typed starting rate and for the years after the first death.
Lines come from the row. 'Cut line: a cut is due above N%.' 'Raise line: a raise can come below N%.' Each is drawn only while the engine-written cutOpen or raiseOpen is true.
Banned words: withdrawal rate, rate, share you draw, strain, load, leans, pace, gauge, ratio, multiplier, level line, steady-market savings, bare floor, safe(r), on track, on plan, typical future.
(4) A year with no test is blank, never a 0 bar. It gets a visible sentence from the row's bits. The cause comes from a new row field, in words, with no plan-as-entered figure. Every blank point reads out a sentence of its own. Past a move's age, the line has already ended. A year held back or blocked by the level gets a visible sentence. Nothing lives only in a tooltip.
(5) The watched rate is not drawn. It appears in words only when the new raiseBlockedByLevel bit fires, with R29's definition.
(6) Side by side at 1440, sharing one year range. The phone stacks the check, then spending. Triangles go on both charts; the skip mark goes on the spending chart only.
Engine: add cutOpen, raiseOpen, raiseBlockedByLevel and noRailsCause, rule track only ('predicts none').
Measure the fit on 4 seeds x 2 futures first. If it overflows, take a Probability-style scroll amendment; never cut words.
Fix the drawer's savings-only trigger words.

### Rationale

All ten seats ended on A after rebuttal, and no seat abstained. The minimalist moved off C: RightCapital's left chart is bars between two level lines (research doc:48-51), and B, the only other copy of it, is dead. Its bar is x*s, which shows 4.20% where the rule track draws 22.00% (rows.txt:27). That figure is not a row field, and it breaks R29. The veto is honored in full: no B, no name about savings alone, no 'plan' at 100%, no check chart shipped alone, nothing true kept only in a tooltip, no silent clipping.

The red team landed four hits, and I adopt every one.
(a) x is spending as a share of what was entered, divided by savings as a share of the steady path. Dateguardrails rough 2046 reads 96% while spending sits at 70% of entered and savings at about 72% of the steady path (I checked the row). So the tick stays wordless, the explainer names both shares, a visible line says 100% is not on plan, and the spending chart always ships.
(b) Names for absolute load are the watched rate by another name. x stays flat while that rate climbs from 4.2% to 22%, and reads 196% on a 2.5% draw (rows.txt:238). They are banned.
(c) x has no upper bound, so the top is fixed per side across both futures. Nothing clips and nothing slides.
(d) The steady view is flat by construction for every plan, so its words state that fact and never offer relief.

The engine writes the records; the UI does not work them out again. ruleRailAge switches to the survivor at the first death, so an age stop drawn in the UI would fork R5g. A raise blocked by the level line leaves no bit. The no-rails cause lives only on RuleState. The new records sit on the rule track and move no identity key.

The KTD8 clash: I rule the cause words qualitative, with no plan-as-entered dollar, rate or balance. A blank with no reason is the worse sin under D7.

The skip mark stays off the check chart because the year's market return decides a skip, not x (insight 160).

What keeps confidence below 9: the 2-up fit at 1440 has not been measured, and 100% means three different things (calculated rate, typed rate, after a death). A missed branch errs toward false comfort.

### Confidence

8 of 10 (high). All ten seats converged after rebuttal, the red team could not break the form, and all four of its amendments are adopted. Two things are unproven: the 2-up fit at 1440 is unmeasured, and the three meanings of 100% leave room for a missed branch.

### Tier

council-decided. Council-decided, execute: the form, B's veto, the unit and top, the bans, the honesty sentences, the engine records, the a11y and the seat. Yours-to-close, reviewed after it ships: the title 'The rule's yearly check', the check chart on the left, and keeping the 250ms morph.

### The veto

Fired: yes. B: 'my withdrawal rate is 4.2%, under the cut line', while the rule track draws 22.00% (rows.txt:27). A '100% = the plan' label or a savings-only name: a 96% bar that reads 'about on plan' while spending is at 70% and savings are 28% behind (2046). All are honored, so the veto is not live against A.

### Hard stop

No.

### Dissent

**Who:** minimalist (opening position; moved to A in rebuttal)

**Position:** C: one spending chart, with the test in words only. A adds a quantity with no exact plain name, because it folds in the multiplier, the typed-rate scale and the restart at a death. Its 100% is false under a typed rate, a steady future becomes a wall of equal bars, and a second chart squeezes a single-chart frame. C makes no figure wrong.

**What would flip it:** The measurement at 1440 shows the pair and its required sentences cannot fit even with a scroll amendment, or the Caddie's cold read finds readers still take a bar near 100% as on plan despite the warning line.

### The digest line

Gap 9 U8 Guardrails chart: A. 'The rule's yearly check' bars (raw x, % from 0, no words at 100%) always beside the spending area; B vetoed; engine adds cutOpen/raiseOpen/raiseBlockedByLevel/noRailsCause; measure the 2-up fit first. 8/10, execute.

### The question as it was put

Gap 9's U8, step 3: what does Retirement Details' Guardrails chart draw from the rule-track row, now that the row carries the rule's test (`x`, `cutLine`, `raiseLine`, `levelLine`) and no rails as rates? Pick the chart's form, the unit and zero of `x`, the plain-words name of `x` and of each line (with bans), what a year with no test or a year past a line with no move shows, whether the watched rate appears on this chart, and the seat (one chart or two side by side at 1440x731, and the phone). The Floor and Ceiling chart is NOT in question.

## The red team's attacks (whole)

### Attack 1 (high)

**Target:** The 100% anchor worded as 'the plan' / '% of your plan' / 'matches a steady market' (honesty-hawk, architect, design-engineer, fiduciary, security, advocate)

**Failure mode:** x divides spending by savings, so a year where both are about 30% under plan draws as roughly on plan. That reads as calm and is wrong. Putting 'spending' in the name makes the formula exact, but the picture still says 'about on plan'. Neither chart shows the savings gap, so the spending chart is the only counterweight and has to be unconditional. The honesty-hawk made it conditional ('if the words pass the fit audit').

**Evidence:** dateguardrails rough 2046: x 0.964, taken/entered 0.697 (rows.txt:175). Savings come to about 0.697/0.964 = 72% of the steady path, so 28% behind, yet the bar reads about 96%. budgetguardrails rough 2036: 115%, inside the lines, with savings about 38% behind and spending 29% under (rows.txt:41). Arithmetic mine, from spendingRule.ts:648.

### Attack 2 (high)

**Target:** Bar names that measure absolute load: 'Strain on your savings' (a11y), 'Spending load on your savings' (design-engineer), 'How hard your spending leans on your savings' (security)

**Failure mode:** These names are the plain-words definition of the watched rate, so they label x as a withdrawal rate by synonym (R29 through the back door; insights 181 and 102). The data refutes them in both directions: flat 'strain' while the real load goes up five-fold, and 196% 'strain' on a 2.5% draw.

**Evidence:** budgetguardrails steady: x 1.000 every year while the watched rate climbs from 4.20% to 22.00% (rows.txt:4,27). datenc rough 2042: x 1.963 with a watched rate of 2.50% (rows.txt:238). The drawer already calls the watched rate 'the share of your savings you draw in a year' (copy.ts:5990). Only a comparative name ('compared with a steady market') or a name for the rule's check stays true.

### Attack 3 (medium)

**Target:** Fixed 0-200% y-scale (motion-designer, craftsman), and the lack of any ceiling rule elsewhere

**Failure mode:** x has no upper bound. A fixed maximum clips the bars of the crisis years flat against the frame top, which understates them and fails the 'marks inside the frame' audit when a triangle sits above. A maximum taken from the data flattens the 120% line into the floor, and it slides the reference between sides.

**Evidence:** x = m·steadySavings/opening/scale (spendingRule.ts:648). Only a non-finite x or one at or under 0 trips no-rails (:649), so x grows without limit as opening savings shrink before the money runs out. The measured maximum, 1.963 (rows.txt:238), sits 2% under the proposed ceiling, measured on four dev seeds only.

### Attack 4 (medium)

**Target:** Seat: two charts plus every 'visible sentence' the elders require, inside the one frame

**Failure mode:** The word budget was never priced. The cheap ways out are to move the held-at-essentials or no-test words into the accessibility description or a tooltip, which hides the worst truth, or to drop the spending chart, which leaves the first attack with no counterweight. Measure first, or get a dated amendment, before the form is ruled.

**Evidence:** architecture.md:737-744: a single-chart page holds one frame with the caveat inside, and the styled-plan amendment names Probability only. §12: words are never shrunk or cut. budgetguardrails rough alone needs the skip and cut years, held at essentials 2038-42, the restart in 2043, no test 2044-49 with its cause, the raise condition, and the disclosure that the test never judges the plan. Chart widths are unmeasured (dossier).

### Attack 5 (medium)

**Target:** Treating the steady view as a finding ('the relief landing' from the advocate; 'inside the guardrails' from the fiduciary)

**Failure mode:** With a calculated rate, the steady gauge is constant by construction for every household. Half the chart's views carry no information about the plan, and any wording of them as relief or 'on plan' dresses up a tautology. This rhymes with insights 029 and 174. The words should say the rule never acts on a steady market for any plan.

**Evidence:** spendingRule.ts:524-526 sets the scale to 1, and :624 runs the steady path at the plan as entered, so x reads 1.000 in every steady year on all four seeds (rows.txt). The table lane has only the steady and rough views (record.ts:297; tableRun). budgetguardrails steady draws 22% of savings by 2049 under that flat wall.

### Attack 6 (low)

**Target:** Unanimous call to carry the no-rails cause onto the row and put it in words

**Failure mode:** If the cause is 'ran out as entered', the honest sentence is 'your plan as entered runs out in <year>'. That prints a plan-as-entered fact on a rule-track chart, next to rule spending that runs to 2049, which is the pairing KTD8 and insight 056 forbid. No elder saw the clash, so it needs ruling before the build.

**Evidence:** spendingRule.ts:644 gives the 'ran-out-as-entered' cause. The dossier suspects it for budgetguardrails rough 2044-49, where the rule pass still draws 12-21% (rows.txt:48-54). Binding: 'No surface pairs rule-track rows with plan-as-entered figures' (KTD8:239).

**The most dangerous calm-but-wrong risk:** The 100% tick labelled 'the plan' (or 'matches a steady market') turns x into an on-plan meter. But x is spending over savings, so a household held at its essentials at 70% of planned spending, with savings 28% behind, draws a bar near 96%: 'about on plan' (dateguardrails rough 2046, rows.txt:175). Neither chart shows the savings gap. If the fit squeeze then drops the spending chart, or moves the held-at-essentials words into a tooltip, Briggsy reads 'on plan' in a year when both his savings and his lifestyle are far below it.

**Could it break the consensus:** no. I tried every angle I could find and the form holds: A, B vetoed, the watched rate off the chart, the skip mark only on the spending chart, bars from 0. I also checked the engine-identity angle. The identity tool's table lane does not record the rule track (tableRun.ts:709-717; record.ts:297), so new test fields would not move it, and I dropped that attack. Four sub-decisions do NOT hold and must be amended before ruling. (1) Ban the absolute-load names: strain, load, leans. (2) The 100% tick must never say 'the plan'. (3) The spending chart is unconditional: the gauge never ships alone. (4) A ceiling rule for the unbounded tail, plus a measured one-frame fit, or a dated amendment, before the seat is ruled.

## Each seat's opening (whole)

### honesty-hawk (confidence 8; veto fired)

**Recommendation:** A, the gauge, with conditions. VETO B. (1) x as bars beside a spending area. (2) Percent of the plan from 0: a tested year on the plan is a 100% bar, an untested year is blank. Signed-around-0 draws both as nothing. (3) The name must hold spending AND savings, e.g. 'The rule's reading: your spending against your savings, compared with your plan on a steady market (100%)'. A note says a cut or skip lowers the reading with no change in savings. Lines: 'Cut line', 'Raise line'; the raise's second condition in words, with no rate figure. Ban: withdrawal rate, rate, draw, share of savings, pace, on track, safe, healthy, savings behind/ahead as x's name, and the fourth council's list. (4) Untested years blank, named in words. A bar past a line with no move: each bit's own fact, no cause inferred. (5) Watched rate off this chart. (6) Two side by side if the words pass the fit audit; phone 1-up, spending first. No skip mark on the gauge.

**Reasoning:** B errs optimistic: budgetguardrails steady 2049 would draw x*s = 4.20% shaped as a rate while the watched rate is 22.00% (rows.txt:27), beside the menu's real rate. It breaks R29 and U8's series-equal-fields test. VETO.
A savings-only name for x is the same sin. x folds in m (KTD4:191,196): budgetguardrails rough 2036 reads 115% (rows.txt:41) with m = 0.714, so a steady market would have left ~61% more savings (my arithmetic). 'Savings 15% behind' understates by ~45 points. The drawer's trigger words (copy.ts:6014-6015) carry this defect today: true only at m = 1, false after the first skip. File it.
Zero: signed-around-0 draws a tested year on the plan as no bar, the same as the untested 2043-49 (rows.txt:48-54) where the rule is silent and spending held. Readers would see 'on plan'. From 0 keeps 'read' and 'not read' apart (insight 174).
Past a line with no move: cutWithheld has five causes (spendingRule.ts:102-109). datenc 2036-39 carries it WITHOUT heldAtEssentials (rows.txt:232-235), so the dossier's 'held at essentials' is wrong there. State each bit's own fact, never a 'because' (insight 132). Past-age and level-line blocks leave no bit (spendingRule.ts:631): words give the settings' ages and the raise's second condition, never a per-year cause.
Steady futures: 'nothing fired', gated on the rows, never 'on track': flat 100% bars sit over a drain to 22%. With a typed rate, 100% is not the plan's path (KTD4:196): branch on the setting.
Watched rate off: one axis, and the lines don't test it (insight 102). A level-line figure invites comparison with the plan-as-entered rate (KTD8, insight 056).
The no-rails cause lives on RuleState only (spendingRule.ts:127-130,537). Carry it on the row (D7); until then, name the stop year with no invented cause.

**Optimizing for:** honesty

**Worried about:** Direction: optimistic and undisclosed, in four places if built loosely. (1) B, or any rate label on x: shows 4.2% where the rule track draws 22%. (2) A savings-only name for x: understates the savings gap after any cut or skip (115% shown against ~161% real in 2036). (3) Blank or zero-height years with no words: read as the rule still guarding while it is silent and spending is held (2043-49). (4) Flat steady bars worded 'on track': claims safety while savings drain. No material conservative risk. The drawer's shipped trigger words already carry (2), undisclosed.

**The false belief the veto names:** B: 'my withdrawal rate this year is 4.2%, under the cut line', when the rule track draws 22.00% (budgetguardrails steady 2049, rows.txt:27). Also any name of x as savings alone: 'my savings are 15% behind a steady market', when they are about 61% behind (budgetguardrails rough 2036, rows.txt:41).

### architect (confidence 0.8; veto not fired)

**Recommendation:** Build A, the gauge, drawn only from fields the engine writes. (1) Left chart: one bar per tested year, x times 100 as a percent, from 0. Two dashed level lines whose values come from the row's cutLine and raiseLine, never a typed 120 or 80. Right chart: living spending taken as an area, with livingEntered dashed over it. (2) Cut and raise triangles go on both charts. The skip mark goes on the spending chart only, because the market return decides a skip, not x. (3) The engine owns the age gate. Add `cutOpen` and `raiseOpen` to `LedgerRuleYear.test`, set in `guardrailsDue` from its own `age` local, and draw each line only in years where its flag is true. Also add the no-rails cause, which already sits on the rule's state, to the row. Both are records only and exist only on the rule track. (4) A year with no test is left blank, with the reason in words from the row's own bits. A bar past a line with no move is drawn as it is, and a note says why: past the age, held back, or (for a raise) the withdrawal rate not under its level. (5) Neither the watched rate nor the level line is drawn on this chart. Both are rates, and the chart has one axis. The rate shows up in words only in a year where it was the reason a raise did not happen, and those words carry R29's definition. (6) Two charts side by side at 1440, the gauge on the left; on the phone they stack 1-up in the same order. Reject B: it would back out the starting rate in the UI and label a figure that is not a rate as one.

**Reasoning:** Invariants checked against the dossier.

CRN, stateless Box-Muller, reduce-to-spine: no form touches the draws. The added keys are records written after the decision, like testX ('nothing below reads it back', spendingRule.ts:657). They exist only under `test` on the rule track, which needs a style, so the spine and every unstyled key stay byte-identical (R26, U8 verification:787). On the rule seeds only `test` gains keys, so every money field must match exactly before and after.

Purity: the age gate is already a pure function of RuleFutureFacts plus the settings (ruleRailAge, spendingRule.ts:323). The row carries alive[] and no age (model.ts:1506). Drawing the lines' stop-at-age in the UI would therefore mean a second implementation of R5g's survivor switch and the strict `<`. That is a figure worked out again in the UI (U8:779, KTD4:195), and a line that stops one year off would sit beside a triangle with no line, which is calm-but-wrong.

Constants: cutLine and raiseLine come from the household's settings, which they can edit. Typing 120% or 80% would copy a default into the UI.

R29: B's bar is x*s, which is not a row field (s would be backed out as levelLine/raiseLine), and it would show a percent that is not the rate: 22% against 4.2% in the same year. Fatal.

One axis: levelLine is a rate and x is a ratio, so they cannot share a chart.

Fixtures: steady futures read x=1.000 on all four seeds (rows.txt), so a test there proves nothing (insight 029). Tests need the rough futures' cut, held-back and past-age years.

**Optimizing for:** Engine integrity: every line and mark reads a field the engine wrote, with no gate, rate or default worked out again in the UI.

**Worried about:** 1. If the age stop is drawn from profile ages in the UI, it drifts from ruleRailAge after a first death. The fix is the engine-written cutOpen/raiseOpen. 2. Words saying '100% = the plan on a steady market' are false with a typed starting rate (KTD4:196), and after the first death 100% means the survivor's restart. The caption must branch on the side's startingRate and name the restart year. 3. Without the cause on the row, the no-rails years would say no reason or a made-up one (D7). Add it from state.lastNoRails.

### minimalist (confidence 0.55; veto not fired)

**Recommendation:** (1) C, on the Floor and Ceiling builder's spine (R20's right half has R21's shape): one chart of living spending taken as an area, the plan as entered dashed over it, a triangle on each cut and raise year and a different skip mark on the year each flag is on. (2-3) x is neither drawn nor named on screen. Each marked year gets one worded line built from the row's flags, the household's own settings (its 20% cut line, its 10% cut) and the dollars moved. Bans: 'withdrawal rate', 'pace', 'multiplier', 'steady-market savings', 'level line', bare 'floor'. (4) In a year with no test the spending is still drawn, with no mark and one line naming the span. Held at essentials or withheld: words, not a mark. (5) The watched rate: no. (6) One seat at 1440; the phone stays 1-up as today. The gauge goes to the register as chapter two, as D if it is ever built.

**Reasoning:** A adds a quantity with no exact plain name (x folds in the multiplier, the typed-rate scale and the death restart). Its '100% = the plan' is false under a typed rate (KTD4:196). Every steady future becomes a wall of equal 100% bars (rows.txt; insight 174). Bars past a live line with no move need notes. A second chart squeezes a single-chart frame (architecture.md:737-744). RightCapital never draws x, so A fails half the yardstick: RightCapital's shape on B9's invention (insight 102). B breaks R29. C makes no figure wrong: every move is marked, held years are worded, and a future with nothing fired says so. The gauge is chapter two, not the one job.

**Optimizing for:** simplicity/scope

**Worried about:** The risk in C is the why-line. 'Your savings fell behind' is false under a typed rate, where x can fire on the steady path (KTD4:196). So the line names the household's own cut line and the dollars moved, never a direction for savings. If the council keeps a gauge, make it D (a step line, axis not from 0): ratio bars must start at 0 and come out as flat towers. And never let it ship with the 100% claim unbranched for a typed rate.

### craftsman (confidence 0.72; veto not fired)

**Recommendation:** A, refined: THE GAUGE. Left: x as bars, percent from 0 (ticks 0-200%), not orange; lines 'Cut line, 120%' and 'Raise line, 80%', each dashed, labelled on the line, stopping at its age; cut/raise triangles on the bar. Right: spending area, plan as entered dashed in its own hue, the triangles plus a skip diamond (skip only here). x is 'the gauge': 'compares your savings with where a steady market would have left them, with the rule's earlier cuts and raises counted in'. No test: empty slot, never 0; a run gets a 'No reading' band; notes give the row's reason only. Past a stopped line: nothing drawn, note names the age. Held back: hatched bar. Watched rate: words only, never drawn. Seat: one cell, two charts side by side at 1440 on the same years; phone stacks gauge then spending.

**Reasoning:** RightCapital's shape with B9's real test under it. A still reference (lines with animation off) behind bars that move is the best moment: switch to rough and watch bars rise past a line that holds still. B breaks R29 and re-derives a figure (U8:779), C loses the 'why', and D's line implies crossings between years. The bars start at 0, so steady futures show a calm row at 100% plus the nothing-fired words (insight 174). Stopping each line at its age explains past-age bars. The hatch explains held-back years (datenc 2036-39). The skip mark stays off the gauge (insight 160). Side by side gives a taller plot than stacking (236 px at 1440), and the repeated triangles link the two panels.

**Optimizing for:** craft/WOW: the clone's picture, kept true; a still reference frame behind moving readings

**Worried about:** Taste, mine to close (flag for Briggsy's review): the name 'gauge', the line labels, the order of the two charts, the hatch and the band. Decided by the council, not taste: no B, bars start at 0, the rate never drawn, no 0 bar, skip off the gauge, no orange. Accessibility: each line its own dash and words; marks in three shapes; hatch, not hue; plan line its own hue plus dash, checked for colour blindness (insight 038); new RC_PAIRS rows. Fit: two legends plus the notes inside 236 px is unmeasured, so measure it. The drawer's 'savings higher' words are exact only before the first cut.

### advocate (confidence 0.74; veto not fired)

**Recommendation:** A, the gauge, with these changes. (1) Two charts side by side at 1440, in RightCapital's order. Left: one bar per year the rule checked, from 0, in percent. Right: living spending as an area, with the plan as entered dashed over it. The phone shows the same two charts one above the other, in the same order. (2) Name the bar for what it is, not for what it partly measures. Title: 'The rule's yearly check'. One explainer line: 'Each bar compares your savings, and the spending you take, with a steady market. 100% matches a steady market. Higher means your savings are further behind.' With a typed starting rate, the second sentence becomes '100% matches the share you chose to start from.' (3) Two lines, told apart by dash pattern and by words, that stop at each move's age. 'Cut line: above it, a cut comes.' 'Raise line: below it, a raise can come.' The raise's second condition is one sentence with its number: 'A raise also waits until you draw less than 3.36% of your savings in a year.' (4) The watched rate is not drawn on this chart. (5) A year with no check: the axis starts at the rule's start year. A first-death year gets a gap and words ('one of you is on your own; the rule starts over'). A run of years with no rails gets a visible sentence saying why. Carry that cause onto the row, because the engine already knows it. A bar past a line with no move: past the age is shown by the line having ended. 'Already at your essentials' gets one visible sentence naming the years. (6) Cut and raise triangles go on both charts. The skip mark goes on the spending chart only. Bans: 'withdrawal rate' for the bar, pace, multiplier, ratio, index, score, gauge, level line, centre, steady-market savings, bare 'floor', safe/safer, healthy, on track, typical future. Reject B, C and D.

**Reasoning:** My test is whether a scared non-expert reads this right. B fails it outright. It puts a percent beside the menu's real withdrawal rate, and in one year the two read 22% and 4.2%. That breaks R29 and the user's trust in both numbers (dossier: R29; rows.txt:27). C answers 'what happened' but drops 'why that year', which is the reader's own question. D is an analyst's control chart, and RightCapital's picture is bars between two lines (research doc:48-51). So A, with words that stay true. x includes the spending multiplier, the typed-rate scale and the restart at a death (KTD4; model.ts:1652-1673). Any name like 'how far behind your savings are' stops being true after a cut. After a 10% cut the next cut needs savings about a third behind, and the drawer's words are exact only while m = 1 (copy.ts:6014). 'The rule's yearly check' claims nothing false, and the explainer names both parts, savings and the spending you take, so it holds after a cut. Bars from 0 in percent make '134%' literally 'leans 34% harder than a steady market would'. A signed bar ('+34%') would read as 'savings down 34%', which is wrong: at m = 1 that is about 25% behind. 'Pace' is out because the same drawer already says 'Keeps pace with inflation' (copy.ts:5998). In steady futures every bar reads a flat 100% (rows.txt:4-27). Paired with the nothing-fired sentence, that is the relief landing, and it is honest as long as the words say 'matches a steady market' and never 'safe'. The plan itself can still drain in that future, with the rate climbing to 22%. Lines that stop at each move's age explain by position why a bar past the line moved nothing, without a new mark. Insight 160 says a mark beside a bar implies the bar caused it, and the skip is decided by the year's market return, not by x (spendingRule.ts:569-610). So the skip mark stays off the check chart. The watched rate stays off it too: drawing a rate beside x invites the very rate-against-rail reading that was withdrawn (R20; insight 102). Side by side matches RightCapital and the Health Care precedent (HealthCare.tsx:220-221). Triangles on both charts tie the years together across the two.

**Optimizing for:** user comprehension and trust: plain, true words; never colour alone; relief in a steady future, honest calm in a rough one

**Worried about:** Where a real user stumbles. (1) The worst one: budgetguardrails rough has no check from 2043 to 2049 while the rule still draws 12-21% (rows.txt:48-54). Bars that just vanish read as broken or hide bad news, which is the calm-but-wrong sin. The cause lives only on RuleState (spendingRule.ts:127-130), so put it on the row and say it (D7: use the number we have). (2) Bars over the cut line with no triangle while held at essentials (rows.txt:171-172, 232-235) need a visible sentence, not alt text alone. (3) A wall of flat 100% bars (insight 174) needs the nothing-fired words, gated on present rows with RULE_FIRED, never events===0. (4) A typed starting rate breaks '100% = a steady market' (KTD4:196). (5) Colour-blind check: bars in one hue, never red or green for over and under. The two lines differ by dash pattern and words. The dashed plan line over the spending area can vanish under colour-blind vision (insight 038), so it needs its own RC_PAIRS row and the colour-blind probe. (6) At half width in the 236 px seat, the line labels can clip. If they do, they move to a legend with dash swatches and are never shrunk (architecture.md:685-722).

### fiduciary-advisor (confidence 0.8; veto not fired)

**Recommendation:** Build A, the gauge, with five amendments. (1) Seat: two charts side by side at 1440 (Health Care's 2-up precedent), stacked on the phone in the same order. (2) Unit: x as a percent from 0, labelled '% of your plan'. 100% means your spending leans on your savings exactly as your plan does on a steady market. With a typed starting share, 100% means the share you chose, never 'your plan'. (3) Name the bar for spending's weight on savings, never savings alone: 'Spending against your savings, % of plan'. The lines are 'Cut line, 120%: a cut is due above it' and 'Raise line, 80%: a raise can come below it'. Banned: withdrawal rate, rate, share you draw, pace, ratio, multiplier, level line, floor, steady-market savings. (4) A year with no test is a blank slot, never a zero bar. The first-death year says 'Starts again for one of you'. Held-at-essentials years are named in words on the chart. (5) The watched rate stays off this chart. Reject B.

**Reasoning:** FORM: A is what a planner would show: the reason for each move (the test) beside its result (the dollars). Kitces' risk-based-guardrails work makes the point that clients understand guardrails as dollar consequences, not as rates. The spending chart carries that, and the gauge answers 'why that year'. B is Guyton-Klinger's rate framing made false: in 2049 a 4.20% bar would stand for a 22.00% year (rows.txt:27), right beside the menu's real rate (R29). C loses the why. D adds nothing over bars and moves away from RightCapital's picture.

UNIT: count from 0. A signed scale around 0 reads plus as good, but here a higher bar is worse, and a bare ratio is jargon. Flat 100% bars in a steady future are true: they sit between the lines, which is RightCapital's 'inside the guardrails' picture, and the nothing-fired sentence goes with them (insight 174).

NAME: x includes m (KTD4). A cut lowers x by the cut's size while savings stay the same (rows.txt:40-41), so a name about savings alone is wrong after the first cut. The drawer's trigger words share that flaw (copy.ts:6014-6015). With a typed starting share, 100% is not the plan (KTD4:196), so the caption changes with the start choice.

PAST A LINE / NO TEST: the age case explains itself, because the lines stop at the age (U8 step 4). Held at essentials (datenc 2036-45, x up to 196%) is the run a fiduciary fears most, because the rule can no longer protect the plan. Say it on the chart from the heldAtEssentials and cutWithheld bits. At the reset, datenc drops from 171% to 84% (rows.txt:241-243). Unlabelled, that reads as a recovery after a death. The spending chart, at 64% of entered, keeps the truth. Skip marks never sit on gauge bars, because the skip follows the year's market return, not x (insight 160).

WATCHED RATE: the one-axis law forbids it here. The level line never decided a move alone (rows.txt:243-248). Put beside the menu's plan-as-entered rate, it would be two same-named figures with different values (KTD8, R29). Say the raise's second condition in words, and quote the year's figures only in a year that condition decides.

**Optimizing for:** Sound retirement advice: the household sees what the rule did to its spending and why, without being falsely reassured.

**Worried about:** The steady future: a wall of 100% bars and 'nothing fired' reads as 'your plan is sound', yet budgetguardrails steady draws 22% of savings by 2049. B9's test measures markets against the household's own plan and never judges the plan itself. Disclose that in the nothing-fired sentence and point to Probability and the Withdrawal rate chart. Also disclose: the first-death restart re-bases the gauge, so the drop is not a recovery; held-at-essentials years mean the rule can no longer protect the plan; the unexplained no-reading run (budgetguardrails rough 2044-49) needs its cause on the row, which D7 makes a build item. The drawer's trigger words are exact only before the first cut: file that as its own item.

### design-engineer (confidence 0.76; veto not fired)

**Recommendation:** A, built as one seam, with four fixes. (1) Form: the left chart has one bar per tested year for x. The right chart is living spending as an area with the plan-as-entered line dashed over it. Both extend yearBarsOptions with optional `lines` (line series using healthParts' mid-plot pattern) and `marks` (scatter with Highcharts' built-in triangles). No second renderer, and Floor and Ceiling's chart uses the same spending builder. B fails mechanically (its bar is not a row field). C loses the reason a year moved. (2) Unit: the series stores raw `test.x` (strictly equal to the row), and the formatter prints the percent. Bars start at 0, and 100% means the plan on a steady market, said differently for a typed starting rate. Never multiply by 100 in the view model. (3) Names: one copy key each. Lines are 'Cut line' and 'Raise line'. x needs a council word, and my candidate is 'Spending load on your savings'. Banned for x: withdrawal rate, rate, share you draw, pace, multiplier, ratio, centre, level line, bare floor, typical future. (4) A year with no test gets a patterned band through the ran-out band's code, with its cause in words. A held-back year gets an outlined bar in a second column series named in the legend. Past a move's age, the line has already ended. (5) The watched rate is not drawn here. The raise's second condition goes in the notes, quoting the level line. (6) The two charts sit side by side in the existing chart cell using Health Care's 2-up grid reflow, at RUNS_CHART_HEIGHT each. The phone stacks them in the same DOM order. Cut is a down-pointing triangle and raise an up-pointing one, on both charts. The skip mark goes on the spending chart only.

**Reasoning:** A reuses existing code. yearBarsOptions (incomeSourcesOptions.ts:142-227) already does year columns, composer ticks, a percent formatter and the ran-out band (:101-127). healthPartsOptions.ts:80-97 is the precedent for lines that stop mid-plot. plotLines can't stop mid-plot, so the lines are line series with nulls. Raw x is a fix because ×100 drifts: 1.1*100 = 110.00000000000001 (I ran it in node). That breaks the U8:779 test that the series equals the row's fields. B's bar, x times s, needs s backed out of levelLine/raiseLine, which the KTD4:195 law forbids, and R29 bars calling it a rate. Lines stopping at the age: model.ts:1662 says the ages are not applied on the row, and ruleRailAge (spendingRule.ts:323-326) switches to the survivor's age at the first death, so a line can come back after a death. If the view rebuilds that, it forks the age rule. FIX IT: the row records whether each line is live. The no-test words need the no-rails cause, which lives only on RuleState (spendingRule.ts:127-130, 159-160). FIX IT: put it on the row (insight 181). Skips are decided by the year's return, not by x (spendingRule.ts:569-610), so a skip mark on the x chart would imply x caused it (insight 160). The watched rate can't go here because a chart gets exactly one axis (dataviz rule), and the rule track's rate differs from the menu's rate for the same year (KTD8:239). The held-back bar style has a precedent in .b9-odds-dip (chartTheme.css:335-343). DOM order must match visual order, so no CSS `order` swap.

**Optimizing for:** Implementation craft: one shared chart builder, series that equal the row's own fields, CSP-clean styled mode, no layout shift, tests that read the real source

**Worried about:** MECHANICAL, fix now: (a) The chart seat's loading box is min-h-60 (240 px) against 236 on the laptop and 280 on the phone (Comparisons.tsx:40, AnalysisRunsFrame.tsx:31-32). That is a 4 px jump on the laptop and 40 px on the phone. Bind the box to the height the chart takes; React's style writes go through the CSSOM, which the CSP allows. (b) Styled mode ignores the dashStyle option. Each line's dash goes in chartTheme.css on both the line and its legend item (precedent :401-403, :493-495), or the legend falls back to colour alone. (c) The rails, the plan line and the marks need animation: false. (d) The rows don't say whether a line is live or why a year has no test; both need engine fields, styled rows only, so the commit predicts no identity moves. (e) The 100% words must change for a typed starting rate (KTD4:196). (f) Tests must not retype 1.2/0.8. A steady future is flat, so an equality check on it proves nothing (insight 029). Use rough fixtures and pin drawn geometry (insight 169). RISK: chart widths at 1440 are not measured. Two charts in the 3fr cell may be about 300 px each. Measure before building, and run the fit check on all four seeds in both futures, since the notes column is the overflow risk. TASTE (the Craftsman and Briggsy): the name for x, whether to draw a 100% line, the colours.

### motion-designer (confidence 0.78; veto not fired)

**Recommendation:** Build A, the gauge, and draw it once. The left chart has x bars from 0 on a fixed 0-200% scale, with the cut and raise lines as line series that stop at each move's age. The right chart has the spending area with the dashed plan line and the marks. Two charts sit side by side at 1440, and on the phone they stack one per row in the same DOM order. The watched rate stays off this chart. No series in the pair has an entrance animation; every builder sets animation:false. The menu's 250ms ease-out morph on a change of future stays, and it is safe only because both y-scales are fixed for each side, never set by the shown future. The marks series is always present, empty when nothing fired. Each half's seat reserves its real height while its code loads. Names: the words seats decide; ban 'pace' and 'withdrawal rate'.

**Reasoning:** Timing: the menu's morph is 250ms ease-out cubic (defaults.ts:21-24,35) and the veil fade is 200ms ease-settle (States.tsx:91; theme.css:128). That is calm and short enough for a UI change. Keep both, with no stagger and no defer, so the two charts and the words land in one render. Choreography: every Retirement Details chart in the menu skips its entrance (incomeSourcesOptions.ts:217-218; groupedBars:128; donut:86), so 'follow the menu' (U8 step 6) means no entrance for the area too. Bars must skip it anyway: a column grows by scaling its group, and a re-render mid-growth once stopped one flat (healthPartsOptions.ts:76-77, RC4). The trap: series.animation controls only the first draw (Highcharts docs via Context7). @highcharts/react calls chart.update(cfg,true,true) (node_modules Highcharts.js:534), and that update moves every series by chart.animation. So a cut line or plan line with animation:false still slides when the y-scale changes between futures, which breaks step 6's 'the reference never moves'. Fixed y-scales close it: 0-200% holds the measured top of 196% (datenc rough). Starting from 0 matches the menu's rate chart (retirementDetailsView.ts:593-612) and RightCapital's picture (research:48-51). Seat: Health Care sits 2-up (HealthCare.tsx:220-221); give both halves one x-range so a year sits at the same spot in each.

**Optimizing for:** motion/interaction craft: calm, intentional, honest under reduced motion, no moving reference, no layout shift

**Worried about:** FIX NOW (mechanical): (1) Fix both y-scales for each side, not per future. Test that the steady and rough options give the same yAxis min/max and the same line data. (2) Bars set animation:false. (3) Builders set only animation:false, never an object, true or defer: a per-series object overrides reduced motion (defaults.ts:28-30,49). Test it as stressBarsOptions.test.ts:36 does. (4) The marks series is always present with animation:false: update(...,oneToOne) adds a missing series fresh, and a fresh series runs its entrance. (5) Layout shift: ChartSeat's fallback is min-h-60, 240px (Comparisons.tsx:40), against 236/280 (AnalysisRunsFrame.tsx:31-32), so a cold load pushes the caveat 80px on the phone. Reserve each half's real height. (6) Dashes come from chartTheme.css classes (:399, :433), never dashStyle or a style string. Focus is clean: the veil is pointer-events-none with role=status (States.tsx:92-93). TASTE (Briggsy's to close): keeping the 250ms morph or snapping; putting the marks on a fixed row or on the area; RightCapital's order or spending first. PRE-EXISTING: Chart.tsx:22 reads reduced motion once per page load.

### a11y-auditor (confidence 0.8; veto not fired)

**Recommendation:** A, with these a11y fixes required. (1) Gauge bars beside the spending area. Reject B: a percent that is not a rate, beside the real rate chart, breaks R29 and consistent naming. (2) Percent from 0, because bars need a zero baseline. Label 100% on the axis. On a steady future, lead with the nothing-fired sentence. (3) Bars: 'Strain on your savings' (taller = worse). Lines: 'Cut line: a cut is due above 120%' (long dash) and 'Raise line: a raise can be due below 80%' (dots). Draw them over the bars at 3:1 against the bar and the page. Banned words: withdrawal rate, rate, pace, ratio, multiplier, rail, level line, floor. (4) A year with no test gets no bar, a hatched band and its own sentence. A bar past a line with no move gets a sentence naming the cause, also in the notes. (5) The watched rate is not drawn. (6) Two charts side by side at 1440 with years lined up; stacked on the phone in the same order. Marks go on the spending chart only.

**Reasoning:** Form: A is the only candidate where every figure drawn is a row field (U8 test, plan:779) and nothing says 'withdrawal rate' (R29). B shows 4.2% on this chart and 22% on the menu's rate chart for the same year (rows.txt:27), so a screen-reader user hears two percents with no way to tell them apart. D is about as accessible as A but drops RightCapital's picture.

Unit: bars encode length, so the axis starts at 0. A signed scale would leave a steady future with no bars at all, which reads as a broken page (insight 174). A higher bar means savings further behind, and the gap is uneven (dossier fact 7), so the name has to make taller read as worse. 'Strain' does, and it covers the spending multiplier too. Swap the 100% wording for a typed starting rate (KTD4:196).

The equivalent text is where this is decided. Lines drawn as line series with enableMouseTracking:false are skipped by Highcharts' keyboard navigation (node_modules/.../SeriesKeyboardNavigation.js:64). plotLines and plotBands never reach the accessibility tree. A null point speaks Highcharts' own 'No value' (LangDefaults.js:439, describeNull true at A11yDefaults.js:421). So each chart's `accessibility.description` must be its own composed text: the lines' values, the years they stop, the cut, raise and skip years, the years with no test, and the bars past a line with no move. Today's YearBars passes metrics[0] (RetirementDetails.tsx:143). Each bar and each null point gets a composer sentence through custom.point, the healthParts pattern (healthPartsOptions.ts:102).

Colour-blind safety: the lines differ by dash pattern and worded label, the triangles by direction, and the skip by a shape of its own. Dashes and shapes also survive forced colours. Draw the lines above the bars with a background-coloured halo, or the cut line vanishes exactly where a bar crosses it (WCAG 1.4.11). Each new pair gets its RC_PAIRS row and the colour-blind probe (colorblind.test.tsx). Keep skip marks off the gauge: x does not decide a skip (insight 160).

Seat: two charts side by side follows HealthCare's precedent (HealthCare.tsx:221). Each chart is its own role=group with a visible h3. Keep DOM order the same as the visual order on both tiers, never CSS order (WCAG 1.3.2 and 2.4.3). Reduced motion is already honoured (Chart.tsx:22).

**Optimizing for:** accessibility conformance: WCAG 2.2 AA, a real screen-reader pass, and colour never the only signal for a colour-blind reader

**Worried about:** The worst barrier: a screen-reader user hears '2035: 134%' and nothing that says what 134% is measured against. The cut line, the raise line, the years they stop, and the blank years with no test are all missing from the accessibility tree as the code stands (SeriesKeyboardNavigation.js:64; plotLines have no a11y output; a null point says 'No value'). That locks an AT user out of the chart's whole purpose, 'why that year'. A composed description and a sentence on every point are blockers, not polish. Second: the dashed cut line can hide behind bars that cross it, which fails 1.4.11 for every reader, Briggsy included.

### security-engineer (confidence 0.76; veto not fired)

**Recommendation:** A, the gauge, amended. Left: bars of x from 0, named "How hard your spending leans on your savings"; tick "100% (the plan)", no centre line. Lines: "Cut line: a cut comes above this (20% over the plan)" / "Raise line: a raise can come below this (20% under)", each stopping at its age with a worded end label. 100% label branches: calculated rate "the plan on a steady market"; typed rate "the starting share you typed (N%)"; after the first death "your own plan from that year". No-test year = a gap (null), NEVER 0, with a worded label per bit (reset: "starts over after the first death"; noRails: "the rule stops testing: <cause>"). Cut/raise triangles on gauge AND spending; skip mark on spending ONLY. Bar past a live line with no move: a visible note under the chart naming the years and the bit's cause (at your essentials / withheld / share drawn still above its level, both percents quoted). Watched rate: not drawn on either chart; words only when it blocked a raise inside the raise age, with its definition. Bans: withdrawal, rate, draw, pace, multiplier, ratio, steady-market savings, level line, bare floor, safe(r), typical future. Seat: two side by side in the 3fr column at 1440; phone 1-up, gauge first. B is out (R29).

**Reasoning:** Threat = the calm misreading. B gives a false sense of security: its bar reads 4.20% while the real rate is 22.00% (rows.txt:27), next to the menu's real rate chart (R29, U8:779). A steady wall at 100% while the plan drains to 22% (rows.txt:4-27) must not read as a sound plan, so the nothing-fired line says the rule watches drift from the plan, not whether the plan lasts (that is Probability). A no-test year drawn as 0 reads as "barely leaning on savings", the most comforting reading, in exactly the years the rule went quiet (rows.txt:48-54). Skip marks on the gauge imply x caused them; the market return decides a skip (spendingRule.ts:569-610; insight 160). 100% is true as "the plan" only for a calculated rate (KTD4:196). The name includes spending because m moves with every skip, and skips fire in year one of rough futures (rows.txt:31,222), so savings-only words go false at once. A percent from 0 mirrors RightCapital's picture and quotes the 20% the user typed.

**Optimizing for:** Threat-model honesty (the chart never implies protection the rule does not give) plus recoverability (the survivor can read their own years unaided).

**Worried about:** The survivor's years go dark: budgetguardrails and dateguardrails rough show reset, then noRails every survivor year, and the row lacks the noRails cause (it lives on RuleState only). D7 makes that a build item: carry the cause onto the row in U8, or the survivor sees unexplained blanks. Residual: x's 100% has three meanings (calculated, typed, restart); a missed branch errs toward false comfort. Held-at-essentials bars past the cut line mean the rule has nothing left to cut, which is the worst truth to hide in a tooltip. The drawer's savings-only trigger words (copy.ts:6014-6015) now disagree with the chart after the first cut or skip: file it.

## Each seat after the red team (whole)

### honesty-hawk (confidence 8; changed its mind: yes)

**Concedes:** The red team is right on four counts. (1) My wordings 'percent of the plan' and 'compared with your plan' make 100% read as 'on plan', yet x sits near 1 when spending and savings both fall. dateguardrails rough 2046 reads 96% with spending at 70% of entered and savings about 28% behind (rows.txt:175; x = m·S/opening, spendingRule.ts:648). (2) I made the spending chart depend on the fit, but it is the only counterweight, so it must always ship. (3) With a calculated rate, the steady gauge reads 100% by construction, so it says nothing about the plan. (4) A no-rails sentence that names 'ran out as entered' pairs a plan-as-entered fact with rule rows, which KTD8 forbids. A fixed 0-200% scale also clips silently.

**Holds:** B stays vetoed: a 4.20% bar next to a rule-track rate of 22.00% breaks R29 (rows.txt:27). Bars start from 0. Untested years stay blank and are named in words, never drawn as a 0 bar. The watched rate stays off the chart (one axis; insight 102), and so does the skip mark (insight 160). Each held-back bit states its own fact, with no 'because' inferred (insight 132; datenc 2036-39 carries cutWithheld without heldAtEssentials). The name must carry spending, savings and the steady-market comparison. Names for absolute load (strain, load, leans) are the watched rate's own definition (copy.ts:5990), and they would show 196% 'strain' on a 2.5% draw (rows.txt:238). File the drawer's savings-only trigger words (copy.ts:6014-6015).

**Sharpened recommendation:** A, with both charts always shipping. VETO B. Also VETO any build that labels 100% 'the plan', 'on plan' or '% of your plan', ships the gauge without the spending chart, puts the held, no-test or past-a-line words only in a tooltip or alt text, or clips a bar silently. Title: 'The rule's yearly check'. Explainer: 'Compares the spending you take with your savings, against a steady market. 100% is a steady market's balance, not your plan: both can be below plan at 100%. The chart beside it shows your spending.' Branch that wording for a typed rate. Ban strain, load, leans, how hard, on plan. Steady view with a calculated rate: 'This rule never acts on a steady market, for any plan. Probability shows whether the plan lasts.' Fix the axis per side: top is max(200%, the side's maximum) up to a ceiling. A bar past the ceiling gets a break mark and its value. Carry the no-rails cause on the row, worded from the rule's side only (KTD8): 'the rule can no longer cut'. Measure the fit first. Overflow takes a dated amendment, never a cut.

### architect (confidence 0.82; changed its mind: no)

**Concedes:** The red team is right on four points. (1) 'ran-out-as-entered' is a real cause (spendingRule.ts:644). Words that quote the plan-as-entered year next to rule spending would break KTD8, so my 'add the cause' needs a limit on its wording. (2) Strain, load and leans are synonyms for the watched rate, so ban them. (3) The 100% tick never says 'the plan'. Steady x is 1 by construction (:433-435), and 1/scale under a typed rate, so the steady words say only that the rule never acts on a steady market. (4) x has no upper bound (:533), and a fixed 0-200% scale clips the crisis bars. The spending chart is always shown, and the fit is measured before the seat is ruled. To the design-engineer: store raw test.x and format it at the label.

**Holds:** The engine owns every gate and every cause. The UI works none of them out again. cutOpen and raiseOpen stay on the row: ruleRailAge switches to the survivor at the first death (:278), so an age stop drawn in the UI would split R5g into two versions. Add one more record: a raise blocked by the level line leaves no bit (:548), and a note that guesses it from x and the rate would rebuild that test in the UI. The cause goes on the row (D7), and 'ran-out-as-entered' is worded as the rule stopping its test, with no plan-as-entered figure. Every new field is a record under `test`, on the rule track only, so the spine stays byte-identical. The y-scale is fixed per side from that side's own row values across both futures, never set per future and never typed in.

**Sharpened recommendation:** Build A. The gauge is on the left, the spending chart on the right, and the spending chart is always shown. On the phone they stack in the same DOM order. Bars are raw test.x, shown as a percent from 0. Lines come from cutLine and raiseLine and are drawn only in years where the engine-written cutOpen and raiseOpen are true. The y-max is fixed per side: the larger of the cut line plus headroom and the side's highest x across both futures. Never a typed 200%. The engine adds four records, on the rule track only: cutOpen, raiseOpen, raiseBlockedByLevel and noRailsCause. On the rule seeds, money fields stay exactly equal. Years with no test are blank, with the cause in words. 'Ran-out-as-entered' names no plan-as-entered figure. x gets a comparative name ('compared with a steady market'). Banned: strain, load, leans, rate, and 'the plan' at 100%. The watched rate stays off this chart. Measure the fit at 1440 first, never move words into tooltips, and test on the rough futures.

### minimalist (confidence 0.74; changed its mind: yes)

**Concedes:** I've changed my position from C to A. RightCapital's own Guardrails chart draws rate bars against two guardrail lines, beside the steps in spending (rightcapital-spending-strategies.md:48-51). B is vetoed, so A is the honest clone, and C drops the clone's picture. My line that RightCapital never draws x dodged that. The architect is right on the lines: stopping them at each age needs cutOpen and raiseOpen written by the engine, because rebuilding ruleRailAge in the view forks R5g. The no-rails cause belongs on the row (D7). The red team is right on three points: ban strain, load and leans (R29 by synonym), never label the 100% tick 'the plan', and word the steady view as a fact that holds for every plan, never as relief.

**Holds:** The spending chart is the half that always ships; it is not decoration on the gauge. The red team's 96% year (rows.txt:175: spending at 70% of plan, savings at about 72% of the steady path) shows the gauge alone reads calm while both are down. Only the spending chart shows that. So the honesty hawk's condition runs backwards: the gauge waits on the fit, and the spending chart never does. Cut the polish: no hatch, no 'No reading' band, no 'gauge' name. Words carry the held-back and no-test years. No fixed 0-200% scale: set one top per side from both futures' rows and the cut line, so no bar clips and the lines hold still. The no-test words name no plan-as-entered year (KTD8).

**Sharpened recommendation:** A, kept small. Right chart, always built (Floor and Ceiling's builder): living spending as an area, the plan as entered dashed over it, cut and raise triangles, and the skip mark here only. Left chart, titled 'The rule's yearly check': x as bars from 0, with the cut and raise lines read from row fields, each ending where the engine-written cutOpen or raiseOpen goes false. Words for 100% with a calculated rate: 'your spending has moved in step with your savings, compared with a steady market; higher means savings fell further than spending came down'. Separate wording for a typed rate (KTD4:196) and for the restart year. Steady view: 'the rule never acts on a steady market, whatever the plan'. Bans: strain, load, leans, the plan, gauge, withdrawal rate, pace. Held-at-essentials and no-test years each get a visible sentence, never a tooltip. The watched rate is not drawn. Two charts side by side at 1440; the phone stacks them in the same order. Measure first. If the words overflow, amend the frame law as Probability's was, words by scroll; never drop a chart.

### craftsman (confidence 0.78; changed its mind: yes)

**Concedes:** The name "gauge" goes. It names an instrument that reads a level, which is the same back-door rate the red team caught. I take the advocate's "The rule's yearly check". The 100% tick never says "the plan": at dateguardrails rough 2046 the bar reads 96% while savings are 28% behind. The spending chart always ships; the check never ships alone. A fixed 0-200% scale is wrong because x has no upper bound (spendingRule.ts:648-649). The flat steady row proves nothing about the plan, so "calm" was the wrong word for it. I also take: engine-written cutOpen/raiseOpen for where each line stops (architect), raw x in the series (design-engineer), a halo on the lines plus a composed description for screen readers (a11y), and a hollow bar instead of a hatch (.b9-odds-dip). Measure the fit before the seat is ruled.

**Holds:** Side by side at 1440, check left, both on one year range. Lines that hold still while bars rise past them is the best moment on the page, and it stays honest because the spending chart sits in the same frame and works as the counterweight. Bars start at 0 in percent. The skip mark goes on spending only, and the rate is never drawn. For 100%, "in step" is exact with a calculated rate: x=1 exactly when savings against a steady market match spending against the plan (spendingRule.ts:648, scale 1). The red team's 2046 case honestly reads "nearly in step", with the spending chart's 70% beside it. Steady bars stay drawn, because they are the starting picture when you switch futures, and the words say they are flat by construction. If the fit fails, get a dated amendment. Never a tooltip, never dropping a chart.

**Sharpened recommendation:** A: two charts in one frame. Left, "The rule's yearly check": raw test.x as bars from 0, one hue. Y top per side = the larger of 200% and the highest x across both futures, rounded up to the next 50%, so it never moves between futures. Cut and raise lines read cutLine/raiseLine and show only where cutOpen/raiseOpen are true. Dashes come from CSS, with a halo, animation off. A bar past a line with no move is drawn hollow. A year with no test is blank, with a patterned band and the row's cause in words; the council words "ran out as entered" under KTD8. Explainer: "100%: savings and spending in step, as on a steady market. Above: savings fell further than spending." It branches for a typed rate and after a death. Steady words: "The rule never acts on a steady market, for any plan; Probability says whether yours lasts." Right: spending area, plan dashed, triangles and the skip mark. Banned: gauge, strain, load, leans, "the plan" as 100%. Measure every seed.

### advocate (confidence 0.8; changed its mind: yes)

**Concedes:** The red team is right on three points. (1) My '100% matches a steady market' reads as 'on plan'. Dateguardrails rough 2046 draws about 96% while spending is at 70% of plan and savings are about 28% behind. I checked the formula: x = m·steady/savings (spendingRule.ts:648). The tick must never say 'plan' or 'steady market'. (2) Calling the steady view a 'relief landing' dressed up a tautology: every steady year reads 1.000 for every plan (spendingRule.ts:524-526, 510). It gets neutral words, not relief. (3) The spending chart is not optional, and the fit gets measured before the seat is ruled. I also add strain, load and leans to the bans, and a restart branch beside the typed-rate one.

**Holds:** I keep the name 'The rule's yearly check'. It names what the rule does, not a load, so neither refutation in the second attack touches it. I keep side by side: the spending chart is the counterweight, so it has to sit in the same glance as the bars. No truth moves into a tooltip or into accessibility text alone. If the words don't fit, the frame-law amendment comes before any cut, because content outranks layout. On the no-rails cause, blanks with no reason are the worse sin. Say the cause in the rule's own terms ('the rule's yardstick ran out'), with no plan-as-entered year or dollar figure, and let the chair rule on KTD8. Never clip a bar.

**Sharpened recommendation:** A, the gauge, always beside the spending chart; neither ships alone. One bar per checked year, in percent from 0, one hue. The axis tops at 200%, or at the side's tallest bar in either future if that is higher, so no bar is clipped. Title: 'The rule's yearly check'. Explainer: 'Each bar compares your spending with your savings, each measured against your plan on a steady market. A bar near 100% can still mean both are below plan; the chart beside it shows your spending.' The tick says '100%' only, with typed-rate and restart branches. Steady view: 'On a steady market the rule never acts, for any plan. Whether the plan lasts is on Probability.' Lines differ by dash and words and stop at ages the engine writes. Visible sentences, never tooltip-only, for held-at-essentials, restart and no-check years (cause in the rule's own words). Add bans: strain, load, leans, on plan. Measure the fit first.

### fiduciary-advisor (confidence 0.8; changed its mind: yes)

**Concedes:** The red team is right about the 100% anchor. My '% of your plan' label turns the bar into an on-plan meter. In dateguardrails rough 2046 it would read about 96% of plan, yet spending sits at 70% of entered and savings are about 28% behind a steady market (rows.txt:175; x = m·Smid/S/A, spendingRule.ts:648). 'Plan' comes off the tick and out of the name. 'Spending against your savings' on its own is the watched rate's definition (copy.ts:5990), so it goes too. With a calculated rate the steady view is flat for every plan by construction (spendingRule.ts:524-526), so it is no finding, no relief, and not 'inside the guardrails'. A fixed 0-200% scale can clip the crisis years, and the spending chart must always ship.

**Holds:** I hold on: form A, B vetoed, the watched rate and skip marks off the gauge, bars from 0, untested years left blank (never zero), and held-at-essentials years and the first-death restart named on the chart. I also hold against attack 6: carry the no-rails cause onto the row and say it. Insight 056 and KTD8 forbid mixing tracks. ranOutAsEnteredYear is an input the rule pass reads for this future (spendingRule.ts:145, 529). It is the same kind of fact as livingEntered, which the rule row already carries (KTD8:239). 'In this future, spending as entered would have emptied your savings in 2044; from then the rule stops checking' is the most important disclosure on this chart. Word it as one future, never as a promise. Probability carries the odds.

**Sharpened recommendation:** A: two charts that always ship together. The gauge sits on the left; spending sits on the right, taken as an area with entered dashed over it. On the phone they stack in the same order. Gauge title: 'The rule's yearly check'. Explainer: 'Compares your savings with where a steady market would have left them, with the rule's own cuts and raises counted in. Between the lines no move is due. It never shows how far below your plan you are; the spending chart does.' The 100% tick carries no words. Ban: plan, on track, matches, strain, load, leans, withdrawal rate, rate, pace. Each line takes its value from the row's cutLine or raiseLine. Branch the explainer for a typed rate and for the restart. Fix the y-max per side across both futures: 200% or the side's top reading rounded up, so no bar is clipped. Steady words: 'On a steady market this rule never moves, for any plan', pointing to Probability. Carry the no-rails cause onto the row. Measure the fit first; never cut words.

### design-engineer (confidence 0.8; changed its mind: yes)

**Concedes:** The red team is right. My name 'Spending load on your savings' is just another way of saying withdrawal rate: x stays flat while the rate climbs from 4.2% to 22%, and reads 196% on a 2.5% draw. I withdraw it and add load, strain and leans to the bans. The 100% tick must never say 'the plan'. The spending chart always ships, and the gauge never ships alone. Since x has no upper bound, the chart needs a ceiling rule. The a11y auditor is right that a composed description is a blocker: today's code passes only metrics[0] as the description (RetirementDetails.tsx:143), and bands and lines never reach the a11y tree. The motion designer is right that chart.update slides the lines whenever the y-scale moves. The steady view is constant by design, not a finding.

**Holds:** 1. Store raw x, so the series strictly equals the row (reacting-spending-build-spec.md:779). Tick labels and valueText do the ×100. That stays inside yearBarsOptions (incomeSourcesOptions.ts:196-204), so there is no second renderer. 2. Ceiling: neither a fixed 0-200 nor the shown future's own max. Use niceLattice(max(2, the side's highest x over BOTH futures)). Nothing clips, and nothing slides when the future is switched. 3. The engine writes cutOpen, raiseOpen and the no-rails cause on the row. The UI never rebuilds them. 4. The ChartSeat fallback is min-h-60, 240 px (Comparisons.tsx:40), against 236 and 280 (AnalysisRunsFrame.tsx:31). That is a FIX IT. 5. Measure the fit first. Words never drop to a tooltip or alt text alone. The row carries the ran-out cause either way; whether to print it is the honesty seats' call under KTD8.

**Sharpened recommendation:** A, one seam, and the spending chart always ships. Left chart: raw test.x as bars from 0, built by yearBarsOptions. It adds line series for cutLine and raiseLine (null wherever the engine's cutOpen or raiseOpen is false) and scatter triangles. Right chart: the spending area with livingEntered dashed over it, from the builder Floor and Ceiling shares. Each side's y-ceiling is niceLattice(max(2, max x over both futures)). The 100% tick is worded against a steady market, with a branch for a typed starting rate, never 'the plan'. Bans add load, strain and leans. The rows gain cutOpen, raiseOpen and the no-rails cause; they are records only, so the commit predicts no identity moves. Each chart's a11y description is composed from row fields. Dashes go in chartTheme.css classes. Every series sets animation:false, and the marks series is always present. The fallback is bound to the real height. Measure the 2-up fit at 1440 on all four seeds in both futures before building.

### motion-designer (confidence 0.8; changed its mind: yes)

**Concedes:** The red team is right that a fixed 0-200% top is wrong. x has no ceiling (spendingRule.ts:648), and datenc rough already reaches 196% (rows.txt:238). A fixed top clips the crisis years and pushes a triangle out of the frame. I also accept the word bans (strain, load, leans; 100% is never "the plan"). They sit outside my seat, and the evidence is sound. The spending chart ships unconditionally. For motion, that also means both charts mount together and stay mounted when the future changes. A conditional mount would show ChartSeat's fallback and shift the page.

**Holds:** The reference must still never move when the future changes. Highcharts' update morphs every series by chart.animation (defaults.ts:35), so a y-top that follows the shown future slides the cut line. My fix keeps that rule and moves only where the top comes from: one lattice per side, taken over BOTH futures, the way Probability's balance bars already share one (balanceBarOptions.test.ts:18-33). I also hold these: animation:false on every series, the marks series always present, the 250ms morph with no stagger, each seat's real height reserved, and dashes from chartTheme.css only. One new point: notes sit BELOW fixed-height plots, so a future with longer notes never shifts the plots.

**Sharpened recommendation:** A: two charts that mount together, never one alone. For each side, the gauge's top is niceLattice over the largest of 200%, cutLine, and every x in BOTH futures, plus room for a triangle. The spending chart's top is worked out the same way from both futures' taken and entered amounts. The view model computes both tops once and hands them to both futures. A change of future then morphs only the bars and the area (250ms ease-out, none under reduced motion), and the lines hold still. Every builder sets only animation:false. The marks series is always present. Each seat reserves its real height. Notes go below fixed-height plots. Tests: steady and rough give the same yAxis and line data, and a planted 260% x stays inside the frame. Taste, Briggsy's to close: keep the morph or snap.

### a11y-auditor (confidence 0.82; changed its mind: yes)

**Concedes:** The red team is right that 'Strain on your savings' measures load in absolute terms. It is a synonym for the watched rate (copy.ts:5990). The data refutes it: x stays flat while the rate climbs from 4.2% to 22% (rows.txt:4,27), and x reads 196% on a 2.5% draw (rows.txt:238). I drop it and back a comparative name, the Advocate's 'The rule's yearly check'. I also concede four more points. The 100% tick must never say 'the plan'. The spending chart is unconditional. The steady future's words should say the rule never acts on a steady market, for any plan, and should not read as relief. And a catch I missed, from the Design Engineer: styled mode drops dashStyle, so a line's dash has to sit in chartTheme.css on both the line and its legend item (precedent :401-403). Without that, the legend tells the lines apart by colour alone, which fails WCAG 1.4.1.

**Holds:** I hold A over C. Accessibility means every reader gets 'why that year', not that every reader gets less. A screen-reader user still gets a non-equivalent chart today, and that is a blocker. Nothing overrides the text a null point speaks (chartA11y.ts:94-122), so a year with no test is read as 'No value'. The line series are skipped, plotLines are never spoken, and the description is only metrics[0] (RetirementDetails.tsx:143). New point: on the seat squeeze, any fix that moves the held-at-essentials or no-test words into the accessibility description or a tooltip fails. That is not an equivalent; it hides the words from sighted readers. One composer string feeds both the visible note and the screen-reader text. Each gauge bar's sentence also names that year's spending taken against the spending entered (both row fields). That way a screen-reader user who moves through the bars alone still gets the counterweight to the red team's first attack.

**Sharpened recommendation:** A: two charts, with the spending chart always shown. Gauge bars start at 0 under a comparative name. Banned words: strain, load, leans, plan, rate. The words at the 100% tick change for a typed starting rate and after the first-death restart. Lines: told apart by CSS dashes on both the line and its legend, labelled in words with the row's own values, and drawn above the bars with a page-coloured halo (3:1 contrast, WCAG 1.4.11). Cut and raise triangles point in opposite directions, and the skip mark is its own shape on the spending chart only. Axis ceiling: one per side, held across both futures, equal to the larger of 200% and the side's highest bar rounded up. Never clip a bar. Each chart is its own role=group with a visible h3. Its accessibility description is the composed text: the lines, the years they stop, the moves, the spans with no test and their cause, and the bars past a line with no move. Every bar and every blank year gets a composer sentence, so nothing reads 'No value'. Words appear on screen first, never in screen-reader text only. New colour pairs get RC_PAIRS rows and the colour-blind probe. DOM order matches visual order.

### security-engineer (confidence 0.8; changed its mind: yes)

**Concedes:** The red team is right on four points. (1) My name, "how hard your spending leans on your savings", is the watched rate's own definition in other words (copy.ts:5990). The bar stays flat at 100% while the rate climbs from 4.20% to 22.00% (rows.txt:4,27), which disproves it. Ban leans, strain, load, weight and pressure. (2) Labelling the 100% tick "the plan" turns the chart into an on-plan meter. x = m × steady savings ÷ savings (spendingRule.ts:648), so a year with savings 28% behind and spending held at 70% still reads 96% (rows.txt:175). (3) x has no upper bound, so a fixed 200% top clips the worst years. (4) The steady view is flat by construction, so it tells us nothing. The no-rails clash is also real: ranOutAsEnteredYear is the year this future runs out as entered (simulate.ts:4515), so naming it puts the two tracks side by side (KTD8).

**Holds:** The chart must say when the rule is off as plainly as when it is on. A year with no test is a gap, never a 0 bar, and it gets a visible sentence for each reason. Years with no rails say "no more cuts or raises from <year>; spending holds where it was". That uses only rule-track facts, so it ships whatever is ruled on the cause. The cause still goes on the row (D7). Only the ran-out-as-entered wording needs a ruling before the build: a dated KTD8 exception for the cause words alone, with no as-entered dollars, rates or balances. Leaving out why the rails stopped is the unexplained blank. Held-at-essentials bars above the cut line keep a visible sentence, never a tooltip. The skip mark goes on the spending chart only. B stays out (R29).

**Sharpened recommendation:** A, the gauge, and never shipped alone. Left chart: bars of x from 0, titled "The rule's yearly check". Explainer: "Each bar compares your spending, as a share of your plan, with your savings, as a share of where a steady market would have them. 100% means the two match. Higher means spending is ahead of savings." The tick reads "100%" and never "the plan", with its own wording for a typed starting rate and for the years after the first death. A visible line: "100% is not on plan. When savings and spending fall together, the bar stays near 100%. The spending chart shows how far below your plan you are." Steady view: "On a steady market this rule never acts, for any plan. Probability says whether your plan lasts." The top of the scale is fixed for each side across both futures, the larger of 200% and the highest x rounded up, and is never clipped. Right chart: the spending area, always shown. Measure the one-frame fit first. If the words overflow, take a dated frame amendment, never cut the words.

## The measurement the council read (`rows.txt`, whole, with its line numbers)

Made 2026-12-13 (b9-97) at `b0637c4a4` by `rows.ts`: each shipped rule seed's steady and rough named future, one path, on the rule's own ledger track (`simulate` with `ledgerRows` and `ledgerTrack: 'rule'`; the date seeds at their rule date's candidate, offsets 7 and 0). Columns: the year; the watched rate in percent; the test figure `x`; the cut line; the raise line; the level line in percent; the living spending taken; as entered; taken over entered; Floor and Ceiling's lower and upper bound; the year's event flags. A dot is a field the row does not carry that year.

```text
  1
  2  == budgetguardrails · steady · 24 rows
  3  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
  4  2026   4.20 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
  5  2027   4.28 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
  6  2028   4.41 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
  7  2029   4.72 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
  8  2030   4.88 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
  9  2031   5.06 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 10  2032   5.25 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 11  2033   5.48 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 12  2034   5.73 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 13  2035   5.99 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 14  2036   6.25 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 15  2037   6.55 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 16  2038   6.89 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 17  2039   7.26 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 18  2040   7.69 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 19  2041   8.18 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 20  2042   8.75 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . -
 21  2043  10.33    .      .      .      .    51500  51500 1.000     .     . reset
 22  2044  11.28 1.000 1.20 0.80 8.27  51500  51500 1.000     .     . -
 23  2045  12.44 1.000 1.20 0.80 8.27  51500  51500 1.000     .     . -
 24  2046  13.90 1.000 1.20 0.80 8.27  51500  51500 1.000     .     . -
 25  2047  15.79 1.000 1.20 0.80 8.27  51500  51500 1.000     .     . -
 26  2048  18.36 1.000 1.20 0.80 8.27  51500  51500 1.000     .     . -
 27  2049  22.00 1.000 1.20 0.80 8.27  51500  51500 1.000     .     . -
 28
 29  == budgetguardrails · rough · 24 rows
 30  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
 31  2026   4.20 1.000 1.20 0.80 3.36  59600  59600 1.000     .     . skip
 32  2027   4.36 1.043 1.20 0.80 3.36  57752  59600 0.969     .     . -
 33  2028   4.39 1.023 1.20 0.80 3.36  57752  59600 0.969     .     . -
 34  2029   4.69 1.025 1.20 0.80 3.36  57752  59600 0.969     .     . skip
 35  2030   5.04 1.100 1.20 0.80 3.36  55961  59600 0.939     .     . -
 36  2031   5.41 1.138 1.20 0.80 3.36  55961  59600 0.939     .     . -
 37  2032   5.65 1.142 1.20 0.80 3.36  55961  59600 0.939     .     . -
 38  2033   5.71 1.105 1.20 0.80 3.36  55961  59600 0.939     .     . skip
 39  2034   6.42 1.226 1.20 0.80 3.36  54226  59600 0.910     .     . cut+skip
 40  2035   6.28 1.340 1.20 0.80 3.36  47290  59600 0.793     .     . cut
 41  2036   5.05 1.153 1.20 0.80 3.36  42561  59600 0.714     .     . -
 42  2037   5.32 1.162 1.20 0.80 3.36  42561  59600 0.714     .     . skip
 43  2038   5.85 1.248 1.20 0.80 3.36  41600  59600 0.698     .     . heldAtEssentials
 44  2039   6.09 1.232 1.20 0.80 3.36  41600  59600 0.698     .     . heldAtEssentials
 45  2040   6.46 1.234 1.20 0.80 3.36  41600  59600 0.698     .     . heldAtEssentials
 46  2041   6.87 1.234 1.20 0.80 3.36  41600  59600 0.698     .     . heldAtEssentials+skipWithheld
 47  2042   8.29 1.391 1.20 0.80 3.36  41600  59600 0.698     .     . heldAtEssentials
 48  2043  12.29    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+reset
 49  2044  12.84    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+noRails
 50  2045  14.27    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+noRails
 51  2046  14.77    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+noRails
 52  2047  15.29    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+noRails
 53  2048  18.26    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+noRails
 54  2049  20.98    .      .      .      .    38000  51500 0.738     .     . heldAtEssentials+noRails
 55
 56  == floorceiling · steady · 27 rows
 57  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
 58  2026   8.05    .      .      .      .    78000  78000 1.000  66300  93600 -
 59  2027   5.65    .      .      .      .    78000  78000 1.000  66300  93600 -
 60  2028   3.17    .      .      .      .    78000  78000 1.000  66300  93600 -
 61  2029   3.37    .      .      .      .    78000  78000 1.000  66300  93600 -
 62  2030   3.44    .      .      .      .    78000  78000 1.000  66300  93600 -
 63  2031   3.51    .      .      .      .    78000  78000 1.000  66300  93600 -
 64  2032   3.59    .      .      .      .    78000  78000 1.000  66300  93600 -
 65  2033   3.68    .      .      .      .    78000  78000 1.000  66300  93600 -
 66  2034   3.78    .      .      .      .    78000  78000 1.000  66300  93600 -
 67  2035   3.92    .      .      .      .    78000  78000 1.000  66300  93600 -
 68  2036   4.02    .      .      .      .    78000  78000 1.000  66300  93600 -
 69  2037   4.12    .      .      .      .    78000  78000 1.000  66300  93600 -
 70  2038   4.23    .      .      .      .    78000  78000 1.000  66300  93600 -
 71  2039   4.35    .      .      .      .    78000  78000 1.000  66300  93600 -
 72  2040   4.48    .      .      .      .    78000  78000 1.000  66300  93600 -
 73  2041   4.62    .      .      .      .    78000  78000 1.000  66300  93600 -
 74  2042   4.77    .      .      .      .    78000  78000 1.000  66300  93600 -
 75  2043   4.93    .      .      .      .    78000  78000 1.000  66300  93600 -
 76  2044   5.11    .      .      .      .    78000  78000 1.000  66300  93600 -
 77  2045   5.29    .      .      .      .    78000  78000 1.000  66300  93600 -
 78  2046   5.23    .      .      .      .    58500  58500 1.000  49725  70200 -
 79  2047   5.41    .      .      .      .    58500  58500 1.000  49725  70200 -
 80  2048   5.61    .      .      .      .    58500  58500 1.000  49725  70200 -
 81  2049   5.82    .      .      .      .    58500  58500 1.000  49725  70200 -
 82  2050   6.07    .      .      .      .    58500  58500 1.000  49725  70200 -
 83  2051   6.32    .      .      .      .    58500  58500 1.000  49725  70200 -
 84  2052   6.60    .      .      .      .    58500  58500 1.000  49725  70200 -
 85
 86  == floorceiling · rough · 27 rows
 87  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
 88  2026   8.05    .      .      .      .    78000  78000 1.000  66300  93600 -
 89  2027   5.42    .      .      .      .    72061  78000 0.924  66300  93600 -
 90  2028   2.86    .      .      .      .    73872  78000 0.947  66300  93600 -
 91  2029   3.03    .      .      .      .    73938  78000 0.948  66300  93600 -
 92  2030   2.41    .      .      .      .    66556  78000 0.853  66300  93600 -
 93  2031   2.49    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
 94  2032   2.51    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
 95  2033   2.87    .      .      .      .    69129  78000 0.886  66300  93600 -
 96  2034   2.92    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
 97  2035   3.81    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
 98  2036   3.74    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
 99  2037   3.89    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
100  2038   4.38    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
101  2039   4.51    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
102  2040   4.71    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
103  2041   4.91    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
104  2042   5.79    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
105  2043   5.59    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
106  2044   5.52    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
107  2045   5.72    .      .      .      .    66300  78000 0.850  66300  93600 atLowerBound
108  2046   6.01    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
109  2047   5.77    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
110  2048   6.18    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
111  2049   6.21    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
112  2050   6.14    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
113  2051   6.76    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
114  2052   6.57    .      .      .      .    49725  58500 0.850  49725  70200 atLowerBound
115
116  == dateguardrails@7 · steady · 34 rows
117  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
118  2026   0.00    .      .      .      .       .     .    .       .     . -
119  2027   0.00    .      .      .      .       .     .    .       .     . -
120  2028   0.00    .      .      .      .       .     .    .       .     . -
121  2029   0.00    .      .      .      .       .     .    .       .     . -
122  2030   0.00    .      .      .      .       .     .    .       .     . -
123  2031   0.00    .      .      .      .       .     .    .       .     . -
124  2032   0.00    .      .      .      .       .     .    .       .     . -
125  2033   6.97 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
126  2034   5.55 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
127  2035   3.42 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
128  2036   3.46 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
129  2037   3.51 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
130  2038   3.56 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
131  2039   3.62 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
132  2040   3.67 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
133  2041   3.73 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
134  2042   3.80 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
135  2043   3.90 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
136  2044   3.99 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
137  2045   4.08 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
138  2046   4.18 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
139  2047   4.28 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
140  2048   4.39 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
141  2049   4.51 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
142  2050   4.63 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
143  2051   4.75 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
144  2052   4.89 1.000 1.20 0.80 5.57  66000  66000 1.000     .     . -
145  2053   5.70    .      .      .      .    57000  57000 1.000     .     . reset
146  2054   5.91 1.000 1.20 0.80 4.56  57000  57000 1.000     .     . -
147  2055   6.15 1.000 1.20 0.80 4.56  57000  57000 1.000     .     . -
148  2056   6.40 1.000 1.20 0.80 4.56  57000  57000 1.000     .     . -
149  2057   6.69 1.000 1.20 0.80 4.56  57000  57000 1.000     .     . -
150  2058   7.00 1.000 1.20 0.80 4.56  57000  57000 1.000     .     . -
151  2059   7.34 1.000 1.20 0.80 4.56  57000  57000 1.000     .     . -
152
153  == dateguardrails@7 · rough · 34 rows
154  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
155  2026   0.00    .      .      .      .       .     .    .       .     . -
156  2027   0.00    .      .      .      .       .     .    .       .     . -
157  2028   0.00    .      .      .      .       .     .    .       .     . -
158  2029   0.00    .      .      .      .       .     .    .       .     . -
159  2030   0.00    .      .      .      .       .     .    .       .     . -
160  2031   0.00    .      .      .      .       .     .    .       .     . -
161  2032   0.00    .      .      .      .       .     .    .       .     . -
162  2033   8.34 1.000 1.20 0.80 6.67  66000  66000 1.000     .     . skip
163  2034   7.67 1.140 1.20 0.80 6.67  63953  66000 0.969     .     . skip
164  2035   5.68 1.437 1.20 0.80 6.67  61970  66000 0.939     .     . cut
165  2036   4.38 1.223 1.20 0.80 6.67  55773  66000 0.845     .     . cut
166  2037   3.58 1.126 1.20 0.80 6.67  50196  66000 0.761     .     . skip
167  2038   3.91 1.240 1.20 0.80 6.67  49020  66000 0.743     .     . cut
168  2039   3.42 1.151 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
169  2040   3.51 1.150 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
170  2041   3.57 1.139 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials+skipWithheld
171  2042   4.25 1.316 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials+cutWithheld
172  2043   4.00 1.202 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials+cutWithheld
173  2044   3.81 1.107 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
174  2045   3.88 1.088 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
175  2046   3.66 0.964 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
176  2047   3.41 0.838 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
177  2048   3.61 0.855 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
178  2049   3.57 0.795 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
179  2050   3.47 0.721 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials+skipWithheld
180  2051   3.74 0.750 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
181  2052   3.56 0.656 1.20 0.80 6.67  46000  66000 0.697     .     . heldAtEssentials
182  2053   5.58    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+reset
183  2054   5.72    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+noRails
184  2055   6.17    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+noRails
185  2056   5.65    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+noRails
186  2057   5.85    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+noRails
187  2058   6.07    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+noRails
188  2059   6.31    .      .      .      .    42000  57000 0.737     .     . heldAtEssentials+noRails
189
190  == datencguardrails@0 · steady · 27 rows
191  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
192  2026   6.07 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
193  2027   4.18 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
194  2028   2.36 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
195  2029   2.45 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
196  2030   2.45 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
197  2031   2.45 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
198  2032   2.45 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
199  2033   2.46 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
200  2034   2.47 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
201  2035   2.80 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
202  2036   2.81 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
203  2037   2.82 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
204  2038   2.83 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
205  2039   2.84 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
206  2040   2.85 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
207  2041   2.85 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
208  2042   2.86 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
209  2043   2.87 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
210  2044   2.88 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
211  2045   2.89 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . -
212  2046   2.94    .      .      .      .    58500  58500 1.000     .     . reset
213  2047   2.96 1.000 1.20 0.80 2.35  58500  58500 1.000     .     . -
214  2048   2.99 1.000 1.20 0.80 2.35  58500  58500 1.000     .     . -
215  2049   3.00 1.000 1.20 0.80 2.35  58500  58500 1.000     .     . -
216  2050   3.03 1.000 1.20 0.80 2.35  58500  58500 1.000     .     . -
217  2051   3.06 1.000 1.20 0.80 2.35  58500  58500 1.000     .     . -
218  2052   3.08 1.000 1.20 0.80 2.35  58500  58500 1.000     .     . -
219
220  == datencguardrails@0 · rough · 27 rows
221  year   rate%   x      cut   raise level%  taken  entered  t/e    lower  upper  events
222  2026   6.07 1.000 1.20 0.80 4.86  78000  78000 1.000     .     . skip
223  2027   4.59 1.113 1.20 0.80 4.86  75581  78000 0.969     .     . -
224  2028   2.41 1.070 1.20 0.80 4.86  75581  78000 0.969     .     . -
225  2029   2.50 1.074 1.20 0.80 4.86  75581  78000 0.969     .     . skip
226  2030   2.74 1.245 1.20 0.80 4.86  73238  78000 0.939     .     . cut
227  2031   2.13 1.185 1.20 0.80 4.86  65914  78000 0.845     .     . -
228  2032   2.10 1.169 1.20 0.80 4.86  65914  78000 0.845     .     . -
229  2033   1.98 1.099 1.20 0.80 4.86  65914  78000 0.845     .     . skip
230  2034   2.33 1.363 1.20 0.80 4.86  63870  78000 0.819     .     . cut+skip
231  2035   2.20 1.693 1.20 0.80 4.86  55701  78000 0.714     .     . cut
232  2036   1.82 1.330 1.20 0.80 4.86  54000  78000 0.692     .     . cutWithheld
233  2037   1.86 1.355 1.20 0.80 4.86  54000  78000 0.692     .     . cutWithheld+skipWithheld
234  2038   2.12 1.632 1.20 0.80 4.86  54000  78000 0.692     .     . cutWithheld
235  2039   2.12 1.607 1.20 0.80 4.86  54000  78000 0.692     .     . cutWithheld
236  2040   2.15 1.608 1.20 0.80 4.86  54000  78000 0.692     .     . -
237  2041   2.14 1.566 1.20 0.80 4.86  54000  78000 0.692     .     . skipWithheld
238  2042   2.50 1.963 1.20 0.80 4.86  54000  78000 0.692     .     . -
239  2043   2.38 1.784 1.20 0.80 4.86  54000  78000 0.692     .     . -
240  2044   2.30 1.656 1.20 0.80 4.86  54000  78000 0.692     .     . -
241  2045   2.37 1.708 1.20 0.80 4.86  54000  78000 0.692     .     . -
242  2046   2.55    .      .      .      .    37598  58500 0.643     .     . reset
243  2047   2.28 0.835 1.20 0.80 2.04  37598  58500 0.643     .     . skip
244  2048   2.33 0.864 1.20 0.80 2.04  36717  58500 0.628     .     . -
245  2049   2.24 0.792 1.20 0.80 2.04  36717  58500 0.628     .     . -
246  2050   2.12 0.702 1.20 0.80 2.04  36717  58500 0.628     .     . skip
247  2051   2.17 0.738 1.20 0.80 2.04  35856  58500 0.613     .     . -
248  2052   2.01 0.615 1.20 0.80 2.04  35856  58500 0.613     .     . -
```
