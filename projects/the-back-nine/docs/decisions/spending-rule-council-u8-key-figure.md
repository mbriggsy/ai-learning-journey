# Gap 9: the council's ruling on the rule charts' key figure where money runs out (the after-run-out plan's U8, 2026-12-16)

> From the council in workflow `wf_a4a68921-ee6` (the clerk, the six core seats, the red team, the chair; no rebuttal
> round and no abstentions; 7.5 of 10, council-decided, executed). The Honesty Hawk's veto fired against the totals that
> stop at the run-out and against calling paid dollars "the spending you entered"; the ruling honours both, so it is not
> live. It settles the flag the plan's U7 step 3 sent here (`docs/plans/features/after-run-out-build-spec.md`), raised by
> U8's cold read. **This file is the builder's source**: the ruling in short, what was built, then the chair's verdict,
> the red team's attacks, each seat and the clerk's dossier, whole and unedited. The line numbers they cite were the
> code's at `0e12f22b9`, with another builder's uncommitted edits beside them: find code by symbol.

## The ruling in short, as the builder reads it

1. **What was measured.** On `budgetguardrails` with a typed 8% start: in the steady future the rule runs out in 2043 and the plan as entered lasts with $162,267 left; in the rough one the rule runs out in 2042 and the plan as entered in 2044. There the old line stopped at 2041 and printed a lead of about $80,000 for Guardrails; over the whole plan it is about $17,000. Across the clerk's 24 lanes where the plan as entered runs out later, the whole-plan leader flips in 12.
2. **(a) The rule runs out, the plan as entered lasts.** Today's words stay, then the plan's last year on each side ("In 2049 that is about $12,000, where you entered $51,500."). The two totals move to a line of their own and never print without both savings facts after them: the rule's run-out year, and what is left as entered "when the plan ends in 2049, before any tax owed on it".
3. **(b) Both run out, in any order.** One form: what each side PAID for living over the whole run, then over the years from the rule's run-out on, then the rule's last year beside what was entered for it.
4. **The rule lasts, the plan as entered runs out** (the shipped `budgetguardrails` and `floorceiling` rough futures). Sentence two says what the plan as entered paid, with its run-out year, never the spending it asked for; the same commit, or the as-entered total would change with the rule's setting.
5. **"The spending you entered adds up to" means the ask, everywhere on the page.** Paid dollars are always "living spending … with the spending you entered".
6. **The engine.** One new list, what the plan as entered paid from the rule's start year, from that pass run once more with the tail sink, inside the rule's own catch, on rule-track ledger runs only. The two later-year lists print wherever the rule runs out at or after its start year, meanings unchanged.
7. **One-time money dated after one side's run-out** gets a stopgap sentence saying which side counts it, until the Tier 0 entry's build lands.
8. **Never print:** totals that stop at a run-out; the closing pair without the savings facts; which side the missing years favour; "nothing left", "ahead" or a netted lead; a later-year dollar worked out on the screen.
9. **The dissent to watch (the minimalist):** if a fresh cold read still takes (a)'s closing pair as a Guardrails win with the savings sentences after it, drop the pair and keep the balance.

## As built (2026-12-16)

- **Engine:** `Distribution.enteredLivingPaid` (`src/shared/model.ts`), written in `simulate`'s rule catch (`runEnteredTail`); `enteredLivingFromRuleRunOut` and `ruleLivingFromRunOut` now also where both run out. A recorded before-and-after of four households, both markets, on the rule lane, the plan's own table and 300 futures is the same byte for byte but for the added lists. `engine identity: predicts none`. Each shape has a fixture worked by hand (`spendingRuleTrack.test.ts`).
- **Words:** `slots.rdRuleTotal`, `rdRuleInAll`, `rdRuleTotalBothOut`, `rdRuleTotalEnteredOut` and `rdRuleOneTimeApart` (`src/ui/copy.ts`), picked by `totalLines` (`ruleChartView.ts`). On the planted household they read as the chair wrote them, but for the departures below.
- **Three places the builder went past the verdict's letter, each to keep a sentence true.** (1) Money dated in the run-out year itself is forfeited too, so "after 2043" would be false of it: the stopgap then names the money's own years. (2) Where both sides run out before the money arrives, neither counts it: "The figures on both sides leave out money your plan adds in 2046." (3) In the one-year form of (b), where the plan as entered had run out before that last year, the sentence saying later spending comes from other income stays, without its 2049 half.
- **Small figures:** a balance under $10,000 prints on its own $100, never the line's $1,000.
- **A departure from the chair's words, from the review after the build (2026-12-16).** Form (b)'s last clause was "with
  Guardrails about $12,000 in 2049, where you entered $51,500": the rule's PAID figure beside what the plan as entered only
  ASKED for, though that plan is out of money too. The review found both sides paying the same that last year, to the
  dollar, in 137 of 139 such lanes, so the clause read as a loss Guardrails caused. It now prints what both sides paid.
  Where the two print alike (the walked household): "about $12,000 in 2049 either way, where you entered $51,500." Where
  they differ: "in 2049 about $12,000 with Guardrails and about $34,000 with the spending you entered, where you entered
  $51,500." Where the plan as entered runs out in that very last year (`healthgap`, typed 8%, steady), its figure is not
  other income alone: "in 2074 about $13,000 with Guardrails and, partly from the last of your savings, about $34,000 with
  the spending you entered, where you entered $55,500." Form (a)'s "where you entered $51,500" stands: there the plan as
  entered lasts, so it paid that.
- **Three departures from the council's words, from the second cold read (2026-12-16).** (1) **"where you entered
  $51,500" credited the household with a figure nobody typed:** it is their $59,600 of budget at the one-person share, and
  from 2043 only one of them is living. In a year when one of a couple is living, every form that prints it now says
  "where your plan has $51,500 for one of you" (a what-if: "where this what-if has …"); with both living, or for a
  household of one, the council's words stand. Who is living comes from the run's own last ages. (2) **The form where the
  rule lasts and the plan as entered runs out (ruling 4) gave no dollar for the years after:** it now closes as its
  siblings do, "… are paid: about $12,000 in 2049, where your plan has $51,500 for one of you." Where the run-out is the
  plan's last year, or the chart draws one year, nothing follows and the old words stand. (3) **The step-down note** ("In
  2043 one of you is on your own, …") prints too where that death falls in or after the rule's run-out year.
- **The chart moved with the words (the same read).** Ruling 4 put paid dollars in the sentence, but the dashed "Living
  spending as entered" line still drew the ask, $51,500 to 2049, above Guardrails' $38,000. From the plan as entered's
  run-out year it now draws what that plan paid (`Distribution.enteredLivingPaid`), with a round mark named "Money ran out,
  as entered" in the legend, the points' words and a note under the chart saying so. Both styles, and a what-if's side.
- **The dissent's test (ruling 9), as the second cold read left it.** Of its six seats, one still picked the bigger total
  in (a) ("I'd pick the bigger number each time", the spouse); both its refuters killed it on the two savings sentences
  beside the pair. The calm reader noted the $20,000 without filing it, and the hunter tried "Guardrails gives us $20,000
  more" and gave it up on the same sentences. On the first read four of six had raised the pair. The pair stays.
- **The last review's word fixes (2026-12-16).** (1) **A step-down in a year after the plan as entered has run out:** the
  dashed line steps to what that year paid, so the old note ("the spending as entered steps down to $53,700 a year") gave
  more than the line showed the year before. `borderline` on default Guardrails, rough, now reads "In 2043 one of you is on
  your own. That year paid about $18,000 (the dashed line), where your plan has $53,700 for one of you." Past the chart's
  end it says "With the spending you entered, that year paid about …" and names no line. A budget line that ends there:
  "… the spending you entered steps down to $41,600 a year; the dashed line shows what each year paid." (2) **The one-year
  form (the rule runs out in the plan's last year) takes the one-person wording too:** "In the plan's last year, 2049, your
  plan has about $52,000 for one of you." The departure above claimed every form, and this one had been missed. (3) **Floor
  and Ceiling's note** now closes "The two limits, and the share the rule keeps, still go by the spending you entered.":
  the share its rule keeps from that year on is of what was entered, which the dashed line no longer draws.
- **Departures from the whole-file review (b9-111, 2026-12-16).** None breaks the ruling: the totals, the savings facts and
  the never-print list stand.
  1. **The last year alone is no yearly level where an income is still ahead.** Ruling 2's "In 2049 that is about $12,000"
     and the both-out close read as the level of every later year. A household out of money in 2031, its pension starting
     later, read "about $47,000 in 2056 either way" over a 2032 that paid nothing. Where the rule runs out, both forms now
     go on to name, from the engine's paid lists, the years that leave nothing for living and, where it prints under the
     last year's figure, the lowest year after the run-out: "In 2033 and 2034 nothing is left for living, either way. Your
     other income in those years is no more than their tax, health costs and any loan payments, and what it falls short by
     isn’t worked out here.", and "The lowest year after the money runs out is 2034: about $12,000 either way, where your
     plan has $48,000 for living." Each side is named where the two differ, and said once where they match. Up to three
     years stand by name, a longer run by its two ends. A run-out year is never the lowest (part of what it pays is the last
     savings), but one that pays nothing is among the years named, and then "in 2033 partly from the last of your savings"
     goes. The form where the rule lasts names no lower year: its dashed line draws each one.
  2. **A last year that leaves nothing is never in the close as paid.** "Once tax, health costs and any loan payments are
     paid: nothing in 2047" said bills were paid that the income does not cover. Such a year takes the sentence above, in
     all three forms, and the line then ends "In 2047 your plan has $36,000 for one of you."
  3. **"Where you entered $74,000" (ruling 2, and the both-living half of departure (1) of the second cold read) is gone.**
     Nobody typed that figure either: it leaves out the medical held apart and prices each line for its year. Every close
     now says "where your plan has $74,000 for living" (a what-if: "where this what-if has …"). "For one of you" stands.
  4. **The one-year both-out form says whose figure holds the last savings:** "comes to about $26,000 with Floor and Ceiling,
     partly from the last of your savings, and about $12,000 with the spending you entered."
  5. **"Health costs" only where the medical card is filled.** With it blank the source reads "once tax, health premiums and
     any loan payments are paid", and the close is followed by "Any medical costs you counted in your spending figure have
     to come out of that too.", Probability's own sentence.
  6. **A figure paid in full no longer prints above the plan's:** "about $46,500 … where your plan has $46,500", where its
     own rounding printed $47,000. A year truly paid above the plan prints as it is.
  7. **The step-down note** says "steps down to $51,500 that year", never "a year" (a line that starts later can raise it),
     and a death after the plan as entered's run-out takes the paid form wherever the chart ends, both out in one year
     included. **Floor and Ceiling's note** says the rule keeps its share only where a drawn year follows ("…it last set,
     until its money runs out in 2037."); with none, the dashed line's note ends "The two limits still go by the spending
     you entered."
- **Since the charts draw every later year (Phase B's U12 and U13, 2026-12-17), the paragraph lists no years.** It
  replaces item 1 above and the sentences of item 2, and the totals, the savings facts and the never-print list stand.
  All three forms close on the plan's last year and then on the lowest figure of the years before it, the run-out year
  among them, where that prints under the last one: "about $42,000 in 2058 either way, where your plan has $51,000 for one
  of you, and as little as $0 either way in the years before 2058." Each side by its name where the two differ, and always
  where one side alone has one, since bare it can be read as the plan's own figure. A last year that leaves nothing says
  since when, for U13's cold reader took "in 2047 nothing is left" as the one bad year of six: "From 2042 on nothing is left
  for living, either way. In 2047 your plan calls for $36,000 for one of you." ("Calls for", never "has", beside a year of
  nothing: the same reader took it as money one of them would get.) Why a year leaves nothing is said once, last: "In a
  year that leaves nothing, your other income is no more than that year’s tax, health costs and any loan payments, and what
  the year falls short by isn’t worked out here." The step notes run to the plan's last year too, and a budget line's end
  names the one year its figure is true of: "so in 2035 the spending as entered steps down to $41,600."
  (`ruleLowClause`, `ruleNothingWhy`, `src/ui/copy.ts`; `laterFacts`, `enteredSteps`, `ruleChartView.ts`.)

## The chair's verdict (whole)

### Recommendation

(a) Keep today's words through "...any loan payments are paid." Add: "In 2049 that is about $12,000, where you entered $51,500." Then, as its own line: "In all, from 2026 to 2049, living spending adds up to about $1,394,000 with Guardrails, and the spending you entered to about $1,374,000. With Guardrails the money runs out in 2043. With the spending you entered, about $162,000 of savings is left when the plan ends in 2049, before any tax owed on it."

(b) Build R1 now. One form for all three shapes: "In this future, from 2026 to 2049, living spending adds up to about $1,159,000 with Guardrails and about $1,142,000 with the spending you entered. Of that, the years from 2042, when the money runs out with Guardrails, come to about $130,000 with Guardrails and about $189,000 with the spending you entered. After the money runs out, living spending comes from your other income once tax, health costs and any loan payments are paid: with Guardrails about $12,000 in 2049, where you entered $51,500."

Same commit, where the rule lasts and the plan as entered runs out, sentence two becomes: "With the spending you entered, living spending adds up to about $1,142,000 over the same years: the money runs out in 2044, and after that it comes from your other income once tax, health costs and any loan payments are paid."

Stopgap only if R1 hits a stop condition, with no dollars: "The money runs out both ways in this future, and the years after that aren't added up here yet, so no totals are given."

Never print: totals that stop at the run-out; a closing pair without the savings facts; "the spending you entered adds up to" on paid dollars; which side missing years favour; "nothing left", "ahead" or a netted lead; any later-year dollar worked out on screen.

### Rationale

(a) Every figure is right, but four of six seats read the close as a Guardrails win. Dropping the pair fails: the parts still add to it. The $162,267 is the entered pass's terminalValuesReal[0] on the same run, so only carriage is missing. Print it on the paragraph's grain; if it rounds to $0, say "less than $100". "When the plan ends" and "before any tax" answer the red team's netting point.

(b) The veto and D7 rule out today's pair. The whole-plan leader flips in 12 of 24 later-run-out lanes. The red team is right that a lone whole-run pair rebuilds (a)'s misread, so the later-years pair stays and comes second. Leaving out the drawn-years pair keeps $1,000 grain. The as-entered side is dollars paid ($1,142,447), not the ask ($1,373,700).

The shipped rule-lasts page moves in the same commit; otherwise the as-entered total would change with the rule's setting.

R1's build (I read the source, ran nothing):
- Re-run the entered pass with the tail sink inside the rule's own catch, on rule-track ledger runs only. The existing entered call sits in the catch that returns infeasible, so leave it untouched. Throw if the run-out years differ.
- Add one new list: what the plan as entered paid, from the rule's start year. From its run-out, use runOutYearPaid with last 1 and delta 0.
- Both existing later-year lists also print where both run out, meanings unchanged. Their last entries give $12,000 and $51,500. Write none where the run-out precedes the rule's start year; that loop throws on missing terms.
- Where the rule runs out in the last year, use one-year forms and drop the 2049 sentence.
- Where one-time money is dated after one side's run-out, add until the Tier 0 build lands: "The figures with the spending you entered count money your plan adds after 2043; the Guardrails figures leave it out." Mirror it when the rule lasts.
- Hand-derived fixtures for each shape; architecture, glossary and model.ts updated; "engine identity: predicts none". Then the held look on the planted household, laptop and phone.

No seat abstained.

### Confidence

7.5 of 10 (medium). All six seats agree on direction: savings left belongs in (a)'s close, and R1 is (b)'s end state. The red team could not break either, and the clerk's engine runs match four refuters. It is not higher because the red team landed two high hits with no rebuttal round. I adopted both, so the exact (b) form is my synthesis and no seat or cold reader has read it. R1's figures have no outside-derived fixture yet, and no shipped seed draws (a) or (b).

### Tier

council-decided. No split. Engine, carriage and words are all reversible and internal, and Briggsy's 2026-11-24 and 2026-12-09 rulings put wording with the pilot and council. Nothing waits on him.

### The veto

Fired: yes. That in this rough future Guardrails gives about $80,000 more to live on (it is about $17,000 over the whole plan, and the lead flips in half the swept later-run-out lanes). Also vetoed: calling $1,142,000 'the spending you entered', when about $1,374,000 was entered and about $231,000 of it went unpaid. The veto is honoured, not live: this verdict takes the Hawk's own alternative, R1 with both sides as living spending paid to 2049, and withheld totals if R1 slips.

### Hard stop

No. Code and copy inside the app. No money, nothing published, nothing destructive.

### Dissent

**Who:** Minimalist. Separately, the architect, craftsman and advocate wanted (b) as one whole-run pair with no later-years pair.

**Position:** Print fewer figures. In (a), swap the closing pair for the one balance: the pair adds no new fact, since it is the sum of four figures already printed, and four of six seats misread it. In (b), print no totals until both sides' later years are priced, and leave R1 to Phase B. Phase B's first decision is which runs carry the tail, so building R1 now settles that contract twice, for a case no shipped seed draws.

**What would flip it:** R1 proves larger than one small observe-only unit: it moves a run-as-entered figure, needs changes in taxOverlay.ts, or cannot fail as 'rule unread'. Then withhold (b)'s totals. For (a), a fresh cold read that still takes the closing pair as a Guardrails win, even with the savings sentences after it, means drop the pair and keep the balance.

### The digest line

Rule chart key figure after a run-out: the steady case now closes on the $162,000 left as entered; where both run out, the engine prices both sides to 2049 (about $1,159,000 against $1,142,000, and $130,000 against $189,000 from 2042); the shipped rule-lasts page moves to paid dollars in the same commit. 7.5/10, execute.

## The red team's attacks (whole)

### Attack 1 (high)

**Target:** (b) as ONE whole-run pair ($1,159,000 against $1,142,000), later years unprinted: architect, minimalist end state, advocate, craftsman

**Failure mode:** This rebuilds the misread (a) was flagged for. The line ends with Guardrails ahead, and the pair that corrects it ($130,400 against $188,800) is gone. In (a) the $162,000 is the counterweight. In (b) there is none, so a rough market still reads as a Guardrails win while the rule pays about $58,000 less after 2041. Keep the later-years pair, as the honesty hawk and fiduciary do.

**Evidence:** Digest [7]: the last total 'makes running out at 85 look like a win', even with $86,000 against $361,000 just above it. Dossier: in all 24 later-run-out lanes the missing years favour the plan as entered. The craftsman already yields: 'If the Honesty Hawk says... print the pair.'

### Attack 2 (high)

**Target:** R1 changes the as-entered figure to dollars PAID only where both run out, and leaves the shipped rule-lasts page on the ASK ('file it', 'do not let it widen this build')

**Failure mode:** The plan as entered's total would then depend on the RULE's setting. Same household, same rough future: about $1,370,000 at the default start, about $1,142,000 at a typed 8%. Nothing about the entered plan changed. It also leaves a phantom $250,000 Guardrails shortfall on the only one of these pages a shipped seed draws. Both lines must switch in the same commit.

**Evidence:** Dossier: shipped budgetguardrails rough prints $1,120,000 against $1,370,000, while the entered plan 'would have paid about $1,142,000'; 'the entered pass does not read the rule's start share'. No shipped seed draws (a) or (b). Insight 141: compute a figure on the population its words name.

### Attack 3 (medium)

**Target:** (a) '$162,000 of savings is left at the end of 2049', set beside two spending totals (all six elders)

**Failure mode:** 2049 is the year the last spouse dies in this drawn future, so this is an estate, not money 'we still hold at 91' (advocate). Readers will net it: $1,374,000 + $162,000 against $1,394,000, so as entered wins by $142,000. That adds a mostly pre-tax estate to after-tax living spending. Say it is what is left when the plan ends, and keep 'before any tax'.

**Evidence:** simulate.ts: the horizon ends at 'the couple's last death', terminals are a 'death-year snapshot'. copy.ts: 'the plan ends at the last death'. $148,582 of it is pre-tax. Insight 162: netted quantities need one unit and one reach. No elder worked this sum or named the death.

### Attack 4 (medium)

**Target:** The consensus answers the refuters' point (the unsaid $162,000) and defers what the readers raised: the yearly level after the run-out

**Failure mode:** Both rulings polish lifetime totals and leave the decision fact underived: one survivor on about $12,000 a year where $51,500 was entered. Craftsman, advocate and fiduciary each call it the harshest or most needed fact, then file it. The single-pair (b) also deletes the only later-years figure a reader could divide.

**Evidence:** Digest [7]: 'about $12,000 a year against $52,000, which the reader must divide out'. [9]: 'never says $86,000 over seven years is about $12,000 a year'. The lane already carries both yearly lists in (a). D7: a gap is a build item. Copy law: no forced arithmetic.

### Attack 5 (medium)

**Target:** Option B's balance sentence, and (b)'s as-entered paid total, on a plan with one-time money dated after the rule's run-out

**Failure mode:** An inheritance after the rule's run-out is credited to the plan as entered and dropped for the rule. The new balance could then be mostly that inheritance, printed as the result of not using Guardrails. The council would add a headline figure on top of an open Tier 0 defect, with only a Settings note. Withhold the balance on such plans, or name the money in the sentence.

**Evidence:** Register Tier 0, one-time money: the tail 'takes no deposit, no inheritance or gift and no home sale'; its stopgap is Settings' Methodology. Its measured 0 is 'by construction', since no styled seed carries such money. The elders name the unfairness but propose no guard.

### Attack 6 (medium)

**Target:** R1's build recipe: 'widen the gate to the rule ran out' (architect step 4) and 'drop the as-entered-lasts half' (clerk's four edits)

**Failure mode:** The as-entered-lasts half also keeps this loop off run-outs before the rule's start year. Without it, a clamped working year has no terms, the loop throws, and the rule reads unread where today the page prints its run-out sentence. Start at max(run-out year, start year). Pricing whenever the entered plan runs out also lets a defect blank the shipped rule-lasts chart.

**Evidence:** simulate.ts: spendingRuleTerms is undefined when clamped; the loop throws on missing terms, noting 'a lost future runs out after its start year'. foldRuleFuture guards with max(depletionYear, startYear). Plan R3 names this case. Reach is narrow: 0 on every measured seed. Read in source, not run.

**The most dangerous calm-but-wrong risk:** Shipping (b) as one tidy whole-run pair. Every figure is right, the window is honest, and it still ends on 'Guardrails $1,159,000, the spending you entered $1,142,000' in a rough market. That is the same small Guardrails lead that four of six readers took as a win in (a), now without the later-years pair or any savings figure to correct it. The couple picks the rule that empties savings two years sooner and pays about $58,000 less after 2041. Because the engine work is sound, the page will look fixed.

**Could it break the consensus:** yes. It breaks on form and scope, not direction. Broken: the single-pair form of (b), and R1 without the shipped rule-lasts line, which makes the as-entered total move with the rule's setting. I tried and could not break these: R1 as (b)'s end state; no directional stopgap (the sweep reverses by shape); one balance per sentence in (a); keeping the pair over option C; 'the money runs out' over 'nothing left'; and failure landing as unread, since simulate.ts does drop the rows when the rule is unread. I read source and the captures; I did not run the engine.

## Each seat (whole)

### honesty-hawk (confidence 8; veto fired)

**Recommendation:** (a) Option B, in separate sentences. Keep the closing pair, then add: "With the spending you entered, about $162,000 of savings is left at the end of 2049, before any tax owed on it. With Guardrails, savings had already run out, in 2043."

(b) R1 now, for all three shapes: "In this future, living spending adds up to about $1,028,700 with Guardrails from 2026 to 2041, and about $953,600 with the spending you entered. From 2042 to 2049 it adds up to about $130,400 with Guardrails, where the money runs out in 2042, and about $188,800 with the spending you entered, where it runs out in 2044. After the money runs out, living spending is only what your other income leaves once tax, health costs and any loan payments are paid. In all, from 2026 to 2049, that is about $1,159,100 with Guardrails and about $1,142,400 with the spending you entered, and savings run out either way."

If R1 slips: R3, never R2.

**Reasoning:** (a) Every figure is right, but the pair ends on a $20,000 Guardrails lead and leaves out $162,267 of savings. Four of six seats read that as a win. The omission is rosy for the rule and undisclosed. Dropping the pair (C) leaves the reader the same sum, with no balance beside it. The balance is the entered pass's terminalValuesReal[0], so only carriage is missing. One balance per sentence satisfies the register (backlog:3448) and insight 056. Print it on the line's own grain. If it rounds to $0, say "less than $1,000".

(b) The totals stop at the shortest run, which is insight 175's silent minimum. In the clerk's 24 later-run-out lanes the whole-plan leader flips in 12, so the printed lead names the wrong side about half the time. D7 makes this a build. R1 was measured at four edits in simulate.ts, observe-only.

Words: "the spending you entered adds up to" means the ask everywhere on this page. In (b) the as-entered total is dollars PAID ($1,142,447), while the ask is $1,373,700. Reusing (a)'s clause there would be false. My form says "living spending ... with the spending you entered", which is the paid meaning.

Shapes: the sentences hold for later, same-year and earlier only if the as-entered side is dollars paid in every year, including drawn years after its own run-out. R1 must carry those years too.

R1's failure must land in the rule's catch (rule unread), never void the entered run.

Why not R2: a fixed direction is false in the earlier shape (57 of 57 lanes). With no direction, it prints a lead that may be backwards with a note stapled on.

Never print:
- "nothing left" for the rule: late inheritances and the HSA are dropped after its run-out.
- (a)'s closing clause in (b).
- Totals that stop short with the cut unnamed.
- A dollar worked out on the screen.

Found beside this: shipped budgetguardrails, rough market, where the rule lasts, prints $1,120,000 against $1,370,000. The as-entered plan would have paid about $1,142,000. Guardrails looks $250,000 behind when it is about $22,000. My grep found no register entry. R1's list fixes it; build it in the same pass or file it.

**Optimizing for:** honesty

**Worried about:** Today, both undisclosed:
- (a) is optimistic for the rule: the savings left are unsaid.
- (b) is optimistic for the rule in the later shape, and optimistic for the plan as entered in the earlier one.

Left after my form:
- The $162,000 is mostly pre-tax, so it flatters the plan as entered. "Before any tax owed on it" discloses that.
- On a plan with money arriving after the rule's run-out, the rule's later years and the balance contrast read too gloomy for Guardrails. This is the open Tier 0 one-time-money entry.
- Social Security claims stay at the entered age after a run-out, rosy from the claim on. R1 carries that to both sides.
- (b)'s $100 grain looks more precise than one future deserves. It is there so the reader's own addition holds.

**The veto's false belief:** The veto covers (b) only, and does not block B plus R1 in the words above. It blocks two things.

1. Keeping (b)'s totals that stop at 2041, with or without a stopgap note (R2). The false belief: "In this rough future Guardrails gives us about $80,000 more to live on." Over the whole plan it is about $17,000, and in half the swept later-run-out lanes the plan as entered is ahead.

2. Printing R1 in (a)'s closing words ("the spending you entered to about $1,142,000"). The false belief: "That is what we entered, and it was paid." They entered about $1,374,000, and about $231,000 of it went unpaid.

The honest alternative is R1 with both sides stated as living spending paid, over the same years to 2049. If R1 cannot land in this build, withhold the totals and say so: "The money runs out both ways in this future, and what each side spends after that isn’t worked out here yet, so no totals are given."

### architect (confidence 0.86; veto not fired)

**Recommendation:** (a) OPTION B, REWORDED. It needs no engine change. Keep the paragraph as printed through its closing pair, then add one sentence.

Print: "In all, from 2026 to 2049, living spending adds up to about $1,394,000 with Guardrails, and the spending you entered to about $1,374,000. With the spending you entered, about $162,000 of savings is also left at the end of 2049, before any tax on it; with Guardrails the money runs out in 2043."

- The balance is the entered pass's own terminal on the same lane run (`distribution.terminalValuesReal[0]`). `ruleYieldOf` carries it only where `depletionYears[0]` is NEVER_DEPLETED.
- The year is the later-years list's last year. 2043 is the rule's run-out year, already on the lane.
- It prints at the paragraph's own grain. `formatDeltaDollar` would print $160,000.
- The sentence holds one balance and one engine verdict, never two balances. That keeps the register's prescription (docs/backlog.md:3727, insight 056). The same carriage serves that open entry.

(b) R1 NOW, as a small observe-only engine build, not in Phase B. Print ONE pair, in dollars paid, over the whole run, in all three shapes (the plan as entered runs out later, in the same year, or earlier).

Print: "In this future, from 2026 to 2049, living spending adds up to about $1,159,000 with Guardrails, and to about $1,142,000 with the spending you entered. With Guardrails the money runs out in 2042, and with the spending you entered in 2044. Each year after that counts only what your other income still pays for living, once tax, health costs and any loan payments are paid."

- Same-year form of the middle sentence: "The money runs out in 2042 either way."
- The drawn-years pair ("$1,030,000 from 2026 to 2041 ... $950,000") no longer prints where both run out.
- Grain: `subtractableDollarBlock` on the two totals. It holds at $1,000 (1,159 less 1,142 is 17, and the true gap is $16,630), so the $100 grain the four-part form would force never appears.

HOW R1 IS BUILT SO NO CONTRACT BREAKS:
1. Do NOT hand the tail sink to the existing entered call. Beside `runRulePass`, inside `if (enteredRecord !== undefined)` in simulate.ts, build a sibling closure. It re-runs the plan as entered on the same buckets, returns, withdrawals and tax inputs (no probe, record or ledger sink) with `runOutTailOut` set.
2. Call it only on a rule-track ledger run whose entered pass ran out, INSIDE the rule pass's own try/catch. Throw if its depletion year differs from the entered pass's.
3. Emit one new field with one meaning: what the plan as entered PAID for living, from the rule's start year to the future's last year. Before its own run-out year that is the year's own living terms. From that year on it is `runOutYearPaid` with `last` = 1 and `runOutDelta` = 0. The engine composes the list; the screen only sums it.
4. Widen the gate on `ruleLivingFromRunOut` to "the rule ran out". Leave `enteredLivingFromRuleRunOut` (the ask) with its meaning and gate unchanged, and never overload it with paid dollars.
5. Check every emitted figure is finite. A defect makes the rule read unread, never the lane infeasible.
6. Proof:
   - one hand-worked fixture for each of the three shapes;
   - an inert-rule arm (moves of size 0, with nonzero other income), where the rule's later years must equal the entered list to the cent;
   - a presence arm showing every other field of the run is unchanged;
   - a planted throw that lands as unread.
7. In the same commit, update architecture.md sections 5, 7.1 and 7.8, the glossary and model.ts. Commit line: "engine identity: predicts none".

STOPGAP: none if R1 lands in this build. If it cannot, print one line with no dollars and no direction, and keep R1 filed and open: "Both totals stop at 2041, the last full year before the money runs out with Guardrails; the plan runs to 2049, and the years between are not counted here yet."

NEVER PRINT:
- a both-run-out total that stops at the rule's run-out with the cut unnamed;
- any claim about which side the missing years favour;
- the plan's ask to 2049 ($1,374,000) beside a paid total in (b);
- a dollar or "nothing left" balance for the rule;
- a later-year figure worked out on the screen.

**Reasoning:** I read the engine seam in simulate.ts, taxOverlay.ts and spendingRule.ts as well as the dossier.

INVARIANTS TOUCHED BY R1
- CRN and the single shared draw: preserved. The tail consumes no draw and reads no return (architecture.md:98). The re-run uses the same draw matrices and is confined to a one-future ledger run.
- Reduce-to-spine: preserved by presence. With no sink, neither run-out break copies a figure and no later year is priced (architecture.md:193). Many-futures runs, date sweeps and the headline never carry a rule-track ledger, so they never reach this code. The clerk's scratch build left the steady figures unchanged to the cent.
- Purity, Box-Muller and constants: untouched. R1 reuses `priceRunOutTail` and `runOutYearPaid` and adds no figure to any table.
- "The entered pass never gets the sink" (architecture.md:193, :588): this is where the clerk's four-edit version breaks something. It puts the sink on the entered call, which sits inside the tight catch that returns `infeasible`. A throw while pricing a year after the run-out would then void the lane's whole run, where spec R6 requires a pricing defect to read the RULE unread, never the entered answer. The sibling closure avoids that: the entered pass's own call stays literally unchanged, and any throw lands in the rule's catch. The cost is one extra single-future pass. `runRulePass` is already built as exactly this kind of closure, so the seam exists.

WHY R1 NOW AND NOT PHASE B
Phase B is deferred because it prices a different quantity (total spending), on the plan as entered's own ledger runs, and moves `table.*` identity arms on unstyled keys (spec, Phase B, reasons 1 and 2). R1 does none of that. It is living spending only, on the rule lane only, and the identity tool never records a rule lane. D7 makes the end state a build, and the build is small.

WHY ONE PAID PAIR IN (b) RATHER THAN (a)'S FORM
- On this page "the spending you entered adds up to" means the ASK, by the slot's own comment. In (b) the ask to 2049 is $1,373,700, while the run paid $1,142,447. Reusing (a)'s clause would give one phrase two meanings (insight 141). "Living spending ... with the spending you entered" names the run, as the neighbouring lines already do.
- In the earlier shape the drawn-years ask includes years that run could not pay, so parts and total would not add.
- One pair over the full shared horizon satisfies insight 175 and needs no case split.

WHY NO DIRECTION IN A STOPGAP
The clerk's sweep settles it. Where the plan as entered runs out later, the missing years favour it in all 24 lanes. Where it runs out earlier, they favour the rule in all 57. The whole-plan lead flips in 12 of the 24 later lanes. Any fixed direction is false somewhere.

WHY B OVER A OR C IN (a)
- The $162,267 is already the entered pass's terminal and equals its table row's closing balance to the cent, so leaving it out is a D7 gap with no build cost.
- C removes nothing: the parts still add to the same $20,000.
- The pilot's "with nothing left" should go. At a run-out the engine empties any HSA (the break in taxOverlay.ts) and leaves out later deposits and inheritances, so that phrase states a household fact the engine does not hold. "The money runs out in 2043" is the verdict it does hold.

FIXTURES
`runOutYearPaid` with `last` = 1 cannot be proved by calling itself (DND 012), so hand-worked years are required. The inert-rule arm is a real second path, because the rule pass and the entered re-run reach the same dollars through different code. It needs nonzero income, or it compares zeros (insight 029).

**Optimizing for:** Engine integrity: the entered answer stays byte-identical and cannot be voided by the rule chart's bookkeeping, every emitted field carries one meaning from one pass, and every later-year dollar comes from the engine rather than the screen.

**Worried about:** 1. THE SHORTCUT. If R1 is built as the clerk's scratch patch was, with the sink on the existing entered call, I object. It breaks spec R6 and the architecture's presence row, because a tail-pricing throw becomes `infeasible`. The safe form is the sibling closure inside the rule's catch.

2. OVERLOADING A FIELD. Widening `enteredLivingFromRuleRunOut` to both-run-out futures and filling it with paid dollars would turn an ask into a payment under the same name. Use a new field. The tests that pin its absence where both run out (spendingRuleTrack.test.ts:653-673) should keep passing for that key. Only the `ruleLivingFromRunOut` absence arm (:866-883) should move, on purpose.

3. ONLY UNIT TESTS GUARD THIS. The weekly identity run never records a rule lane, and no shipped seed draws (a) or (b). A wrong fixture ships silently. Derive the three shapes by hand before reading the engine's numbers, and never re-pin to them. Run the held look on the planted 8% household.

4. KNOWN ENGINE GAPS THE NEW WORDS INHERIT.
- Money dated after a run-out (inheritances, deposits, a home sale) is left out for the side that ran out and counted for the side that lasted. On such a plan (a)'s balance sentence is harsh on the rule.
- A planned Social Security claim after a run-out keeps its entered age, which reads rosy. R1 carries that into the as-entered side too.
Both are already filed. Their register entries should name this line as a reader.

5. A SHIPPED SEED HAS THE SAME ASK-AGAINST-PAID GAP, outside this ruling. On `budgetguardrails`' rough future the rule lasts, and the page prints $1,120,000 against $1,370,000, while the plan as entered would have paid about $1,142,000. The new field is keyed on the plan as entered running out, not on both running out, so it already carries what that line needs. File the wording and do not let it widen this build.

6. SMALL BALANCES. The sweep found as little as $18,227 left. The balance must join the grain choice so it never prints as "$0", and the sentence should drop out if it rounds to nothing.

7. LIMITS OF MY EVIDENCE. I read the source but ran nothing. The (b) totals come from the clerk's scratch engine and four agreeing refuters, with no outside-derived fixture yet. Treat $1,159,000 and $1,142,000 as expected values, not goldens.

### minimalist (confidence 0.74; veto not fired)

**Recommendation:** Print fewer figures, and only ones that agree with the truth.

**(a) The plan as entered lasts: swap the closing pair for one balance.** This is neither B nor C. Six totals become four, plus one balance. The full text:

"In this future, with Guardrails, living spending adds up to about $1,308,000 from 2026 to 2042. The spending you entered adds up to about $1,013,000 over the same years. Over the rest of the plan, 2043 to 2049, the spending you entered adds up to about $361,000. With Guardrails the money runs out in 2043, and living spending over those same years adds up to about $86,000: in 2043 partly from the last of your savings, and after that from your other income once tax, health costs and any loan payments are paid. With the spending you entered, about $162,000 of savings is left at the end of 2049."

- The one-year form closes with the same last sentence.
- The first four figures are the ones printed today, from the same sources.
- The new figure is the entered pass's own end balance, `distribution.terminalValuesReal[0]` on the same rule-track run, carried through `ruleYieldOf`. It prints at the paragraph's $1,000 grain. No engine change is needed.
- The "In all, from…" sentence goes, along with `allTaken` and `allEntered`.

**(b) Both run out: print no totals until both sides' later years are priced (R3 now, R1 in Phase B).**
- The rule for `keyFigures`: once the rule's money runs out, the totals print only when `goesOn` is present. Otherwise `total` is null, a case the metrics list already handles.
- No new sentence and no dollar stopgap. The page already says the money runs out in 2042 with Guardrails, and in 2044 with the spending entered, "2 years later than with Guardrails". Those two lines carry it.
- This covers all three shapes (the plan as entered running out later, in the same year, or earlier) and the case where the lane carries no fact.

**(b)'s end state, when R1 lands: two totals, not six.**

"In this future, with Guardrails, living spending adds up to about $1,159,000 from 2026 to 2049. With the spending you entered, living spending adds up to about $1,142,000 over the same years. Both run out of money before the plan ends, and these totals count what your other income still pays after that, once tax, health costs and any loan payments are paid."

- One full window reads the same in all three shapes.
- With no parts printed, the $100 grain is not needed.
- It says "with the spending you entered, living spending…", because this is dollars paid and not the amount asked for.

**Must never print:**
- Totals that stop at the rule's run-out while the plan goes on.
- A whole-plan pair in (a) that leaves out the savings left.
- Any line saying which side the missing years favour.
- "The spending you entered adds up to…" for a paid figure.
- "With nothing left" set beside the other side's balance.
- Any after-run-out dollar worked out on the screen.

**File now:** a rider on the register's open after-run-out entry, carrying R1's conditions (listed under worriedAbout).

**Reasoning:** **Is it the one job?** Yes for (a). It is a decumulation comparison, and the missing $162,000 changes what the reader concludes. My limit is never to cut what makes the answer wrong, so the balance goes in. For (b), the totals as printed are calm-but-wrong, so they come off the page. Pricing the case is real work that is already queued as later work (after-run-out-build-spec.md, "Phase B and later work": "its key figure where both passes run out"). It does not need to jump the line.

**Why swap in (a) instead of adding (option B):**
- The pair adds no new fact. It is the sum of four figures already printed (1,308 + 86 and 1,013 + 361). Four of six seats read it as Guardrails winning.
- Without it, the last two dollar comparisons are $86,000 against $361,000, then $162,000 left. Both point where the truth points. The $295,000 more that Guardrails spent early is still in the first two sentences, so the rule is not shortchanged.
- Option C alone leaves the $162,000 unsaid, and the dossier notes a reader can still add the parts to the $20,000. C is simpler but not honest enough.
- Option B puts both passes' balances in one sentence. The register bars that: "each pass's balance in its own sentence (insight 056: never the two passes in one figure)". My sentence carries one pass and one balance.
- B's "with nothing left" is not always fair to the rule, since the engine empties an HSA and leaves out late inheritances after a run-out. "The money runs out in 2043" already says what is true.
- The same carriage serves the open register entry "Where the plan as entered also lasts, the rule chart prints no as-entered balance beside the rule's". One small wire change serves two entries.

**Why withhold in (b) instead of a stopgap line (R2):**
- The clerk's sweep breaks any single line. Where the plan as entered runs out later, the missing years favour it in 24 of 24 lanes. Where it runs out earlier, they favour the rule in 57 of 57. In the same year they go either way.
- A line that only names the cut still leaves a wrong comparison in the earlier shape. There the as-entered sum counts years that plan could not pay, and in 47 of 57 lanes the page shows the rule behind when it is ahead on dollars paid.
- In the walked case the printed lead is about $75,000 against about $17,000 over the whole plan. It flips in 12 of 24 later-shape lanes. A sentence under that figure is what product.md section 2 calls the gap with a disclaimer stapled on.
- Withholding takes one condition and no new words, and it leaves nothing on the page that is false.

**Why not R1 in this unit:** I accept the measurement that it is four edits in simulate.ts, observe-only, with the steady figures unmoved. The edits are not the whole cost. Still owed:
- outside-derived fixtures, which are its only proof, because the weekly identity tool never records a rule lane;
- the as-entered years before the rule's run-out, for the earlier shape;
- a safe place for a failure to land, since a throw in the entered pass's call voids the whole lane;
- the architecture contract (only the rule's pass carries a tail), the glossary and the model.ts comments.

Phase B's first decision is "which runs carry the tail", so building R1 now means settling that contract twice. No shipped seed draws either case. The only known plant is a typed 8% starting share.

**D7 holds:** the build stays open and filed. Withholding is temporary, and R1 deletes it.

**Optimizing for:** Simplicity and scope: the fewest figures that leave the reader with the right conclusion, one small wire change, no new stopgap words, and the engine contract opened once, in Phase B.

**Worried about:** **Scope creep in a good costume.** Option B plus R1 now takes a four-line paragraph past six totals, prints (b) at $100 grain, and reopens an architecture contract for a case no shipped seed draws.

**The weak spot in my own position.** Withholding (b)'s totals removes a true fact: Guardrails spent about $75,000 more before 2042. What remains, "2 years later than with Guardrails", leans gloomy for the rule, which is about $17,000 ahead over the whole plan. I accept that for a short time because the living spending chart still shows the higher bars, and a missing lead is safer than one that flips in half the later-shape lanes. If Phase B slips, the gap sits there, so the register rider must land in the same commit.

**The simpler alternative, if the council will not withhold.** One line with no dollars and no side, only where the plan as entered runs out in the same year as the rule or later: "These totals stop before 2042, when the money runs out with Guardrails, so they leave out 2042 to 2049." In the earlier shape the totals must still be withheld, because no line repairs a sum that counts unpaid years.

**If the council rules R1 now.** I would not veto it. Hold it to the two-total form above and to these conditions, which are also the rider's text:
- all three shapes are covered, or the uncovered ones stay withheld;
- a pricing failure reads the rule unread and never voids the entered answer;
- fixtures are derived outside the engine;
- no run-as-entered figure moves;
- the paid total is never called "the spending you entered".

**Left out on purpose, but worth filing.** On a rough future where the rule lasts and the plan as entered runs out, the shipped page already sets about $1,370,000 asked for against $1,120,000 with the rule. The plan as entered would have paid only about $1,142,000 of that. It reads gloomy for the rule, not rosy. It belongs on the same rider and not in this fix.

### craftsman (confidence 0.8; veto not fired)

**Recommendation:** RULING: (a) take B, with each side's remaining savings in its own sentence. (b) build R1 now, as one small unit, and print a four-figure line. The stopgap is a fallback only.

LAYOUT, BOTH CASES: print the key figure as two metric lines, not one block. Line 1 is the drawn years (and, in (a), the rest of the plan). Line 2 starts at "In all". keyFigures returns two strings and the metrics list already renders one paragraph per entry. Nothing is cut.

(a) PLAN AS ENTERED LASTS
Line 1: today's words unchanged, through "...once tax, health costs and any loan payments are paid."
Line 2: "In all, from 2026 to 2049, living spending adds up to about $1,394,000 with Guardrails, and the spending you entered to about $1,374,000. With Guardrails, no savings are left after 2043. With the spending you entered, about $162,000 of savings is left at the end of 2049."
Sources:
- The six totals stay as they are.
- 2043 is the rule's run-out row.
- $162,267 is distribution.terminalValuesReal[0] on the same rule-lane run. ruleYieldOf carries it beside enteredRanOut, so the engine does not change.
- It prints on the paragraph's own grain (add the balance to addableDollarBlock's step), never through formatDeltaDollar, which would print $160,000.
Edges:
- If the balance rounds to $0, print "less than $100 of savings is left".
- If the rule runs out in the plan's last year, print "With Guardrails, no savings are left at the end of 2049."
- If the lane lacks the balance, throw. Never fall back to the bare pair.

(b) BOTH RUN OUT: one form for all three shapes (as entered later, same year, earlier)
Line 1: "In this future, with Guardrails, living spending adds up to about $1,029,000 from 2026 to 2041. With the spending you entered, it adds up to about $954,000 over the same years."
Line 2: "In all, from 2026 to 2049, living spending adds up to about $1,159,000 with Guardrails and about $1,142,000 with the spending you entered. After the money runs out, it comes from your other income, once tax, health costs and any loan payments are paid. Either way, no savings are left at the end of 2049."
- Both sides are dollars PAID. "With the spending you entered, living spending..." always means that run's paid dollars. "The spending you entered adds up to..." keeps its meaning of the ask.
- All four figures print at $1,000 grain. The two later-year parts are not printed, so the line never drops to $100 grain. The existing run-out lines below still give 2042, 2044 and "2 years later".

R1's SHAPE:
- Observe-only, in simulate.ts, on rule-track ledger runs only.
- Price the plan as entered's years from ITS OWN run-out year, not the rule's, through runOutYearPaid with last = 1 and runOutDelta = 0. The earlier shape needs the years before the rule's run-out.
- Do it inside the rule pass's own catch. The safest way is to re-run the entered pass there with the tail sink on (same returns, no new draw) and check that its run-out year and end balance match. A pricing throw then reads the rule "unread" and can never void the lane.
- Same commit: an outside-derived fixture, the architecture, glossary and model.ts lines, the pinned tests, and "engine identity: predicts none".

STOPGAP, only if R1 cannot land in this build, with R1 filed and open. Append to today's (b) line: "Both totals stop in 2041, the last year before the money runs out with Guardrails. The plan runs to 2049, and the years after 2041 aren't added up here yet." It names no dollars and no direction. R1 deletes it.

NEVER PRINT:
- The (a) closing pair without both savings sentences after it.
- A netted gap, or "ahead", "behind" or "more overall", between the two totals.
- Both balances in one figure.
- Totals that stop before the plan's end without saying so.
- A stopgap that says which side the missing years favour.
- "The spending you entered adds up to $1,142,000" (the ask's words on a paid figure).
- "Over the whole plan", "because", or "still" beside the balance.
- $162,000 rounded to $160,000.

FILE NEXT, SAME LIST: where the rule LASTS and the plan as entered runs out, the shipped budgetguardrails rough page sets $1,120,000 against $1,370,000 asked, though only about $1,142,000 would be paid. R1's list fixes it with the (b) line 1 wording.

SIGN-OFF: the words and the two-line layout are mine to close (taste): ship them and flag them in the digest. R1, the carriage and the never-print list are council-decided.

**Reasoning:** I read the rendered pages, the slot and the engine code as well as the dossier.

WHAT THE PAGE DOES NOW. On the steady capture (07, fullpage.png) the key figure is one full-width block: four lines, eight sums, with the answer buried at the end of line four. The last thing the eye lands on is $1,394,000 beside $1,374,000. Four of six seats read that as Guardrails winning (panel-digest [7], [9], [20] and the spouse observation). This is the paragraph's most valuable spot, and it is spent on the least representative comparison on the page.

WHY B AND NOT C. Dropping the pair does not remove the $20,000. The parts still print on a grain chosen so the reader's own addition works: 1,308 + 86 and 1,013 + 361 (money.ts addableDollarBlock). C only makes the reader do the sum and reach the same wrong conclusion with no correction beside it. Insight 162's fix is to put the missing fact next to the figures it changes, and that fact is the savings left. The pair also isn't always in the rule's favour: in 8 of the clerk's 24 lanes it favours the plan as entered, so removing it would not be neutral.

WHY SEPARATE SENTENCES. The caller's B puts both balances inside one sentence of totals. That conflicts with the open register entry ("each pass's balance in its own sentence", docs/backlog.md:3727, insight 056) and with back-nine-design's one fact per sentence on load-bearing figures. Three short sentences satisfy both and read better. The paragraph then ends on what is left, which is what a person would want to know last. The engine already has the figure, so this is only carriage.

WHY TWO LINES. Metrics already render as separate paragraphs, so splitting at "In all" costs almost nothing, cuts no content, and gives the conclusion its own place. The key figures sit under the plots and follow by scroll, so the 1440x731 frame law is untouched. I split only there: the drawn-years pair must stay in the same paragraph as the $361,000 against $86,000 that corrects it.

WHY R1 NOW. D7 makes it the only lawful end state, and the clerk built it in four edits in one file with the steady figures unchanged to the cent. The printed lead is wrong in kind, not just in size: $75,000 to $80,000 shrinks to about $17,000 on the walked household, and the leader flips to the plan as entered in 12 of 24 lanes. That is insight 175's shape exactly. A directional stopgap would be false in all 57 "earlier" lanes. R3 removes the content a reader came for.

WHY (b) PRINTS FOUR FIGURES, NOT SIX. Reusing (a)'s full form drops every figure to $100 grain ($1,028,700, $953,600, $130,400...), which looks falsely exact about a 24-year projection and rebuilds the wall of numbers. The four-figure form shows what matters: the lead going from about $75,000 to about $17,000 once the late years count. Both sides end with nothing, so one true closing sentence covers both, and the run-out years are already printed just below.

WHY THE WORDING CHANGES IN (b). Today "the spending you entered adds up to" means the ask. $1,142,000 is dollars paid; the ask to 2049 is $1,373,700. One phrase with two meanings reads as a data bug (the round 6 copy law, insight 141). "With the spending you entered, ... living spending" is already this page's phrase for that run (rdRuleAsEnteredLasts), so it is the natural name for the paid figure. It stays true in all three shapes.

**Optimizing for:** Craft and flow from the reader's seat: a paragraph that ends on what is left rather than on a misleading near-tie, gives the conclusion its own line, uses one phrase for one meaning, and prints no more figures than the reader needs.

**Worried about:** 1. NOT SEEN RENDERED. I wrote these words against the captures. No shipped seed draws either case, so a green fit run proves nothing about them. The held look on the planted household (Caddie states 87 and 88, laptop and phone) has to run after the change.

2. THE OMITTED MIDDLE PAIR IN (b). Leaving out about $130,000 against $189,000 is my taste call. If the Honesty Hawk says the reader must see that the late years favour the plan as entered, the Hawk outranks me: print the pair and accept the $100 grain.

3. "NO SAVINGS ARE LEFT AFTER 2043" follows the engine's model. At a run-out it empties any HSA and leaves out later inheritances, deposits and home sales, while the plan as entered keeps counting them. On such a plan the comparison is unfair to the rule. The page's "the money runs out" line already carries the same gap. It belongs to the open Tier 0 one-time-money entry, not to a caveat here.

4. THE $162,000 IS BEFORE TAX. Most of it ($148,582) is pre-tax money. Every savings balance on this page prints that way, so I did not add a rider to this one alone. A reader who nets it against the $20,000 will overstate it somewhat.

5. WHERE R1'S FAILURE LANDS. If the sink is simply handed to the entered pass, a tail-pricing throw falls in the tight catch and voids the whole lane. That is why I ask for the pricing inside the rule's own catch. I have not built the re-run version or confirmed its cost; I expect it to be small because a ledger run is one drawn future.

6. STILL UNSAID: the drop to about $12,000 a year after the run-out, against $51,500 as entered. Seats raised it and it is the harshest fact here. I left it out to keep this ruling to the totals and the close. It deserves its own item.

ACCESSIBILITY CHECK: this is a text-only change. No colour, mark or runtime style is added, so nothing depends on hue, and it reads the same in the greyscale and colour-blind captures. Two shorter paragraphs are also easier for a screen reader to step through. Use a curly apostrophe in "aren't" and keep tabular figures. If anyone later draws bars past the run-out, those need a pattern and a label, not a tint.

### advocate (confidence 0.82; veto not fired)

**Recommendation:** (a) A CHANGED FORM OF B. Each side gets its own sentence, holding its total AND what happened to its savings. Everything before "In all" stays as built. Replace the last sentence with:

"In all, from 2026 to 2049, living spending with Guardrails adds up to about $1,394,000, and the money runs out in 2043. The spending you entered adds up to about $1,374,000 over the same years, and about $162,000 of savings is left at the end of 2049, before any tax on it."

- Sources: the two totals are today's. 2043 is the rule's run-out year. $162,000 is the entered pass's terminal balance on the same rule-lane run (terminalValuesReal[0], $162,267.00), so it needs carrying to the page but no engine change.
- Print the balance on the paragraph's own grain. If it would print as $0, end with "and savings last to the end of 2049."
- One balance per sentence, so the register's rule (backlog:3436) holds.
- Print these two sentences as their own line under the paragraph, so the landing is not the tail of a long block on a phone.

(b) R1, BUILT NOW, BUT NOT IN (a)'S FORM. Print one pair over the whole run, in dollars actually paid:

"In this future the money runs out both with Guardrails and with the spending you entered. From 2026 to 2049, the living spending that could be paid adds up to about $1,159,000 with Guardrails, and to about $1,142,000 with the spending you entered. That counts the years after the money runs out, when living spending comes from your other income once tax, health costs and any loan payments are paid."

- Sources: both totals come from the engine. The rule's is its drawn years plus ruleLivingFromRunOut. The plan as entered's is its full spending up to its own run-out year, then R1's new after-run-out figures.
- Grain is $1,000. With no parts printed there is nothing for the reader to add up, so it never drops to $1,028,700-style figures.
- One wording covers all three shapes (as entered runs out later, the same year, or earlier). The lines below it already give 2042, and "2044, 2 years later than with Guardrails".
- R1's failure must land as "rule unread" and never void the as-entered answer.

STOPGAP, only if R1 hits a stop condition: NO DOLLARS and no direction. Withhold the pair (R3) and print: "In this future the money runs out both with Guardrails and with the spending you entered. What each adds up to through 2049 isn't worked out here yet." R1 stays filed and open, and building it deletes the line.

NEVER PRINT:
1. The cut-short pair ($1,030,000 against $950,000) where both run out, with or without a note.
2. A closing pair with no word on savings.
3. "Nothing left", or "ahead", "more" or "wins" about the totals.
4. "The spending you entered adds up to" for a figure that is dollars paid.
5. A fixed line saying which side the missing years favour.

**Reasoning:** I read both captured pages as the person whose money this is.

STEADY PAGE (a). The paragraph gives me six totals, then ends on $1,394,000 with Guardrails against $1,374,000. The last thing I read is what I keep, and it says Guardrails gave us $20,000 more. Four of six cold-read seats took it the same way. What I would want to know first is missing: one way we are out of money at Alex's 85, and the other way we still hold about $162,000 at 91.
- Dropping the pair (C) does not help. The four parts are still there and I will add them myself.
- Keeping it bare (A) leaves the misreading.
- The fix is to put the missing fact in the same breath as the number it changes, which is insight 162's lesson. One side per sentence does that and still keeps the two balances apart.
- It also works when the lead goes the other way (8 of the clerk's 24 lanes), because no word in it claims a winner.

I would not write "with nothing left". The dossier shows it can be unfair: the engine leaves late inheritances and home sales out after a run-out, and empties a remaining HSA. "The money runs out in 2043" is already the page's phrase and is always true.

I add "before any tax on it" because about $149,000 of the $162,000 is pre-tax money, and I would otherwise read it as cash I can spend.

ROUGH PAGE (b). This one misleads. I see $80,000 more with Guardrails in a bad market, and I feel relief I have not earned. Over the whole plan the gap is about $17,000. In 12 of the clerk's 24 lanes of this shape the leader is actually the other side. The page already has three softeners (the 2042 run-out, the plan's end in 2049, "2 years later") and five of six seats still flagged it. So one more note beside the same dollars will not fix it, which is why my fallback withholds the dollars. D7 says the same: a gap gets built, not footnoted.

WHY (b) SHOULD NOT COPY (a)'S FORM.
- Copied, it is six figures at $100 grain, which is false precision in a future called rough and reads like a tax form.
- "The spending you entered" would mean what I asked for in one sentence and what got paid in another. I would never spot that.
- It would need separate wording for three shapes.
- A single pair to the plan's last year is shorter and gives the one comparison I came for. "That could be paid" tells me plainly what is being counted.

R1 is small on the clerk's measurement: four edits in simulate.ts, with the steady figures unchanged to the cent.

ACCESSIBILITY CHECK. This is text only. No meaning rides on colour, position or a new mark, and the run-out year is already named in words as well as drawn hatched. A screen reader hears the same sentences. The key figures sit below the fold-bound charts, so the frame law is untouched.

EMOTIONAL LANDING. Neither version alarms. Both say what happened, when, and what is left. That reads as honest and calm, where today's close is falsely soothing.

**Optimizing for:** User comprehension and trust: a scared, non-expert reader leaves this paragraph believing what is true about both choices, without doing arithmetic and without mistaking "spent more" for "came out better".

**Worried about:** 1. THE NUMBER A REAL PERSON NEEDS MOST IS STILL MISSING. "$86,000 over those same years" hides that we would be living on about $12,000 a year where we entered $51,500. Three places in the cold read raised it. I would add one sentence after the $86,000: "In 2049 that is about $12,000 for the year, where you entered $51,500." Both figures are the last entries of lists the page already has. Name a single year and never say "a year", since other income can change. If the chair thinks the paragraph is full, file this as a build item rather than dropping it.

2. LENGTH IN (a). The paragraph is already four lines on a laptop and much longer on a phone. That is why I want the closing two sentences on their own line. If anything must shrink, shrink the middle, never the close.

3. THE SAME MISREADING IS LIVE ON A SHIPPED PAGE, outside this question. On budgetguardrails' rough future the rule lasts and the plan as entered runs out in 2044. The page prints $1,120,000 against $1,370,000, so Guardrails looks like it costs us $250,000, when only about $1,142,000 of the second figure could have been paid. R1's new figures would fix it. Build it in the same unit or file it high; do not let it vanish because this ruling is about futures where the rule runs out.

4. "THAT COULD BE PAID" is my best plain phrase for the paid total, but no cold reader has seen it. Re-read it on the planted household, since no shipped seed draws either page and a green fit run proves nothing about these words.

5. R1 TOUCHES THE AS-ENTERED PASS. If a failure there blanks the whole answer, that is worse for me than the wording problem. It also inherits the known gap where a planned Social Security claim keeps its entered age after a run-out, which reads rosy.

6. HARD LINE: if (b) ships unchanged, I would veto it. The false belief would be "even in a rough market, Guardrails gives us $80,000 more to live on."

LIMIT: the 12-of-24 flip count comes from the clerk's hand-scaled test households. It shows the direction can reverse, not how often it would for real people.

### fiduciary-advisor (confidence 0.84; veto not fired)

**Recommendation:** (a) Option B, split into separate sentences. Opening unchanged, then: "In all, from 2026 to 2049, living spending adds up to about $1,394,000 with Guardrails and about $1,374,000 with the spending you entered. With Guardrails the money runs out in 2043. With the spending you entered, about $162,000 of savings is left at the end of 2049, before any tax owed on it."

(b) R1 now, no stopgap. After the two opening sums: "Over the rest of the plan, 2042 to 2049, living spending adds up to about $130,400 with Guardrails, where the money runs out in 2042, and about $188,800 with the spending you entered, where it runs out in 2044. After the run-out year it comes from your other income, once tax, health costs and any loan payments are paid. In all, from 2026 to 2049, living spending adds up to about $1,159,100 with Guardrails and about $1,142,400 with the spending you entered. By 2049 the money has run out on both."

**Reasoning:** Soundness: no good planner scores two spending policies on lifetime dollars alone. I would say when the money ran out, what you live on after, and what is left. In (a) Guardrails' $20,000 lead was bought by spending savings down early, so the outcome must close the paragraph. Dropping the pair (C) fails because the four parts still add to it.

(a) figures: the $162,267 is already on the lane (the entered pass's terminalValuesReal) and needs only carriage, on the block's grain. Only one pass's balance prints, in its own sentence, so the backlog:3436 rule holds. "Before any tax owed on it" is needed because $148,582 is pre-tax and readers will add it to after-tax spending (insight 162). Say "the money runs out in 2043", not "nothing left", since late inheritances and any HSA are dropped at a run-out.

(b) R1 is four observe-only edits in simulate.ts, and D7 makes pricing the end state. Check and price the entered tail inside the rule's own catch, so a defect reads the rule unread and never voids the entered answer. Fixtures come from an outside path; architecture, glossary and model.ts lines move in the same commit.

Naming: "living spending ... with the spending you entered" means dollars paid. "The spending you entered adds up to" means the ask. Never set one against the other.

Shapes: later uses the words above. Same year: "...with the spending you entered; the money runs out in 2042 on both." Earlier: start the engine's paid list at the earlier run-out, and print the as-entered side as dollars paid in every sum. Today that shape reads Guardrails behind in 47 of 57 swept lanes where it paid more. The shipped rough future has the same ask-against-paid fault ($1,370,000 against about $1,142,000 paid): fix it with this list or file it.

If R1 slips, a stopgap with no dollars and no direction, because the direction reverses by shape: "These totals stop in 2041. They leave out 2042 to 2049, so they don't show which spends more over the whole run."

Never print: the pair as the last word, a netted "more with Guardrails" figure, or totals that stop short unnamed.

**Optimizing for:** Sound retirement advice: the household judges a spending rule by when the money runs out, what they live on afterwards and what is left, not by a lifetime total that rewards spending early.

**Worried about:** The failure I fear: the couple picks Guardrails because it "pays more", and the survivor lives alone on about $12,000 a year against $51,500 entered. Totals count a dollar at 68 the same as one at 85 and hide that. Probability's facts already give a year-after-run-out figure; file a rider to put it beside this $86,000.

Disclose: these are two drawn futures, not odds. The whole-plan lead flips in 12 of 24 swept later-run-out lanes, so no general claim about the rule belongs here. The sweep is hand-scaled, so it shows direction only. A Social Security claim planned for after a run-out stays at its entered age, which reads rosy, and R1 carries that open gap to both sides.

## The clerk's dossier (whole)

### Facts

- CITATION BASE. Line numbers below are HEAD 0e12f22b9. Another agent is editing src/ui/copy.ts and ruleChartView.ts uncommitted right now (skip-raise and fact 3 words, not the key figure). In the working tree rdRuleTotal has moved from copy.ts:14933 to :15152 and keyFigures from ruleChartView.ts:507 to :436. Find code by symbol, not line. *(git diff -- src/ui (working tree, 2026-12-16); git show HEAD:projects/the-back-nine/src/ui/copy.ts)*
- (a) STEADY, re-run by the clerk through the live engine (budgetguardrails, typed 8% start, skip on). Drawn years 2026-2042: rule $1,307,862.40, as entered $1,013,200.00. Later years 2043-2049: rule $86,219.11 ($14,814, then $12,029 falling to $11,770 a year), as entered $360,500 (7 x $51,500). In all: rule $1,394,081.51, as entered $1,373,700. Rule ahead by $20,382. Every printed figure holds. *(clerk's engine run 2026-12-16 via tableRunFor + simulate; agrees with docs/decisions/after-run-out-measure.md (T8 table, about :314) and ruleChartView.test.ts PLANTED_TOTAL (about :1654))*
- (a) THE $162,000 IS ALREADY ON THE RULE LANE'S OWN RESULT; option B needs no engine change. The plan as entered ends 2049 with $162,267.00: pre-tax $148,581.83, Roth $13,685.17, taxable $0, HSA $0. It is distribution.terminalValuesReal[0] (the ENTERED pass's terminal) on the same rule-track run. It equals the closing balance of the plan as entered's own table row to the cent. What is missing is only carriage: ruleYieldOf passes enteredRanOut and the two later-year lists, not this balance. *(clerk's run; src/engine/simulate.ts:4099 (terminalValuesReal[p] = res.terminalReal); src/ui/workbench/whatIfRun.ts:143-162; src/engine/engineWire.ts:188, 266)*
- (a) $162,267 prints as "162,000" only on the key figure's own block grain ($1,000). Through formatDeltaDollar, which the page uses for the rule's end balance on a lasting rough future, it prints "160,000". Most of it is pre-tax money counted at its full balance, before tax. *(src/ui/money.ts:56-75 (formatDeltaDollar, deltaStep) and :101 (addableDollarBlock); src/ui/screens/retirement/ruleChartView.ts:1019-1030 (ranOutOf); clerk's run)*
- (b) ROUGH, re-run by the clerk. The rule runs out in 2042, the plan as entered in 2044. Printed years 2026-2041: rule $1,028,671.36, as entered $953,600.00. Real lead $75,071; the printed lead reads $80,000 because each figure rounds to $10,000. *(clerk's engine run 2026-12-16; temp/caddie/b9-110-u8/panel/real/08-.../copy.txt)*
- (b) WITH BOTH SIDES' LATER YEARS PRICED (scratch copy of the engine, now deleted). Rule 2042-2049: $46,922, $12,079, $12,029, $11,979, $11,928, $11,876, $11,823, $11,770 = $130,405.33. As entered: $59,600, $51,500, $18,371, then the same $11,979 to $11,770 = $188,847.09. In all to 2049: rule $1,159,076.69, as entered $1,142,447.09. Rule ahead by $16,630. This confirms the four refuters' figures. Both end 2049 with $0. *(clerk's scratch-engine run 2026-12-16; panel-digest.txt [1], [4], [16], [19] engine votes)*
- (b) GRAIN if R1 prints through the same adding block: at $1,000 the as-entered side fails to add (954 + 189 = 1,143 against 1,142), so the whole line drops to $100: $1,028,700, $953,600, $130,400, $188,800, $1,159,100 and $1,142,400. *(worked by hand from addableDollarBlock, src/ui/money.ts:101-107, on the clerk's figures)*
- (b) HAS THREE SHAPES, not one: the plan as entered runs out LATER than the rule (the walked case), in the SAME year, or EARLIER. The page already words each: "in 2044, 2 years later than with Guardrails", "in the same year", and "by 2044". Any ruling on (b) must say which shapes it covers. *(src/ui/screens/retirement/ruleChartView.ts:525-537, 425-437 (ranOutRow, after); src/ui/copy.ts slots rdRuleAsEnteredRanOut, rdRuleAsEnteredRanOutAfter)*
- EARLIER SHAPE, live today: "The spending you entered adds up to..." sums what the plan ASKS for, including years after its own money ran out. At a typed 6% start, rough, the page prints about $1,140,000 against $1,270,000 to 2047 (rule 2048, as entered 2044), so Guardrails reads about $130,000 behind. The same sum prints on the SHIPPED budgetguardrails rough future, where the rule lasts: "$1,120,000 ... $1,370,000", while the plan as entered would have paid about $1,142,000 of it. *(clerk's print of the live guardrailsChart metrics, 2026-12-16; the $1,142,000 is the entered pass's $1,142,447 above (same household and future; the entered pass does not read the rule's start share))*
- That is a chosen meaning, not an oversight. The slot's comment says the second sentence names the spending entered "as its own figure over the same years, never as a run that paid it". So "the spending you entered" means the ask everywhere on this page. In (b) the as-entered whole-plan total is a PAID figure, $1,142,447, while the ask to 2049 is $1,373,700. Option (a)'s closing clause reused word for word in (b) would give one phrase two meanings. *(src/ui/copy.ts doc comment on rdRuleTotal (HEAD :14796-14813); clerk's figures)*
- CLERK'S SWEEP, 154 lanes: budgetguardrails at typed 5-10% starts, skip on and off, accounts at 50-110%, plus floorceiling; both futures. Hand-made households, not shipped seeds. AS ENTERED LATER (24): the lead printed today favours the rule in all 24; the missing years favour the plan as entered in all 24; the whole-plan lead flips to the plan as entered in 12 of 24 (range -$67,503 to +$16,798). So "it does not flip" is true of the walked household, not of the case. *(clerk's sweep 2026-12-16 on the scratch engine (tool output only; not committed))*
- SWEEP, other shapes. SAME YEAR (31): the missing years favour the rule in 2; whole-plan lead $0 to +$18,142. EARLIER (57): the missing years favour the RULE in all 57, and in 47 the page prints the rule behind while on dollars paid it is ahead over the whole plan. So a fixed stopgap saying the missing years favour the spending you entered is false in the earlier shape and not safe in the same-year one. *(clerk's sweep 2026-12-16 (as above))*
- SWEEP, case (a) (24 lanes): the whole-plan lead favours the rule in 16 and the plan as entered in 8 (range -$83,996 to +$159,519). The plan as entered's savings left range from $18,227 to $306,307. So the closing pair does not always favour Guardrails, and the balance can be small. *(clerk's sweep 2026-12-16 (as above))*
- WHY (b) STOPS: the later-years sentence is built only when the engine says the plan as entered lasts (lost = enteredOut === null). The engine writes both later-year lists only under the same gate. Where both run out, neither list exists, though the rule pass's tail was computed and checked. *(src/ui/screens/retirement/ruleChartView.ts:537, 397-399; src/engine/simulate.ts:4132 (checkedRunOutTail), 3193-3223)*
- R1's SIZE, measured by building it in a scratch copy: four edits, all in simulate.ts. Hand the existing sink (runOutTailOut) to the entered pass on a rule-track ledger run; hold its entries; drop the as-entered-lasts half of the gate; price the as-entered years through the existing runOutYearPaid with last = 1 and runOutDelta = 0. No change to taxOverlay.ts or spendingRule.ts. The steady figures were unchanged to the cent. Not done there: hand fixtures, wire and comment changes, and the as-entered years BEFORE the rule's run-out, which the earlier shape needs. *(clerk's scratch build 2026-12-16; src/engine/simulate.ts:3850-3870, 3193-3223; src/engine/spendingRule.ts:1870-1899)*
- The plan does not build this case: "The rule chart drawing bars past the rule's own run-out, and its key figure where both passes run out" sits under Phase B and later work. Phase B first decides "which runs carry the tail (the plan as entered's ledger runs and its drawn futures)". R1 on the rule lane's own entered pass is a different run from the Cash Flows table's two views. *(docs/plans/features/after-run-out-build-spec.md:92-93; src/engine/simulate.ts:3303 (ledgerRule))*
- The plan sends this here: "The whole-plan pair prints ... U8's cold read checks it; /council only if the read flags it." U7's as-built note already said the pair "can read in the rule's favour" beside $86,000 against $361,000. *(docs/plans/features/after-run-out-build-spec.md:451 and the uncommitted 'U7 as built' block)*
- READ EVIDENCE (a): four of six seats raised the closing pair (spouse observation, copyFinder [7], calm [9], hunter [20]). Votes SPLIT: the context refuters killed [7], [20] and the steady half of [9], since the paragraph has just set $361,000 beside $86,000 and said the money runs out. The engine refuters kept them as "framing, not arithmetic", medium at most, because the $162,000 left is unsaid. *(b9-110-u8/panel/panel-digest.txt [7], [9], [20] and OBSERVATIONS)*
- READ EVIDENCE (b): five of six seats flagged it ([1], [4], [9], [16], [19]); all ten refuter votes kept it, mostly as medium. Softeners on the same page: the 2042 run-out, the plan's end in 2049, and "2 years later than with Guardrails". None gives a dollar after 2041. *(panel-digest.txt [1], [4], [9], [16], [19])*
- Unsaid in both futures, raised by seats: the yearly level after the run-out (about $12,000 against $51,500 as entered), which the reader must divide out of $86,000 over 7 years, and that only Alex is living in those years. *(panel-digest.txt [7], [9], [20]; spouse observation; clerk's yearly figures)*
- Dropping the closing pair (option C) does not remove the $20,000: the paragraph still prints all four parts on one grain chosen so a reader's own addition holds (1,308 + 86 = 1,394; 1,013 + 361 = 1,374). *(src/ui/money.ts:94-107; src/ui/copy.ts rdRuleTotal)*
- LAYOUT. The key figure is the first metric under the two plots; on the steady capture it runs four lines, and the charts end near y 720. The held look measured it from 317 to 413 px once scrolled to the middle. The run-out line and the as-entered line follow it, so they sit beside whatever closes the paragraph. *(temp/caddie/b9-110-u8/panel/real/07-.../fullpage.png; U7 as built block; ruleChartView.ts metrics order (:1586-1595))*
- No shipped seed's rule lane runs out in either market, so no shipped page draws (a) or (b), and a green fit run says nothing of these words. The plant is budgetguardrails at a typed 8% start; the Caddie walker now has it as states 86 to 88. *(docs/decisions/after-run-out-measure.md (T8); docs/landmines.md:472 (uncommitted); commit 0e12f22b9)*
- Unsourced: no RightCapital screen was found showing a rule's totals beside the plan as entered's after a run-out. The reference says only that its guardrails and floor-and-ceiling charts appear when those rules are chosen. *(docs/research/rightcapital-ui-reference.md:498-503; grep of that file and docs/plans/rightcapital-map.md)*

### Binding constraints

- Cardinal rule: calm-but-wrong is the sin, and "the cure is being right, not footnotes". A sentence explaining a skipped figure is "the gap with a disclaimer stapled on". *(docs/product.md section 2 (:27-33))*
- D7: a gap is a build item, never a sentence. A note may stand only as a stopgap while its build is open, and the fix deletes it. So R2 is lawful only with R1 filed and open; it cannot be the end state. *(docs/product.md section 4, D7 (:93); project CLAUDE.md)*
- No figure of any run as entered may move and no draw is added. If one does, the build stops. *(after-run-out-build-spec.md R4 (:56), stop condition 2 (:28); docs/architecture.md section 5)*
- A pricing defect must read the RULE unread, never void the entered answer. LANDMINE for R1: the entered pass's call sits inside the tight catch that returns infeasible, so a throw while pricing its tail there would void the whole lane run (the chart shows an error, not the unread words). The rule pass's tail is checked inside its own catch. R1 must say where its failure lands. *(spec R6 (:58); src/engine/simulate.ts:3850-3906, 3165-3227; whatIfRun.ts:144)*
- The architecture states that only the rule's pass carries the run-out tail and "the entered pass and the essentials pass never get one". R1 amends that contract and its off-condition row, so both lines, the glossary and the model.ts comments change in the same commit. *(docs/architecture.md:193, :257, :588; docs/glossary.md (Run-out tail); src/shared/model.ts:3349-3379)*
- Engine goldens are derived by an outside path, never from the engine's own formula. The weekly identity tool never records a rule lane, so unit tests are R1's only proof. The commit message carries an "engine identity: predicts ..." line. *(CLAUDE.md (Externally-derived fixtures, DND 012; Test cadence); docs/landmines.md:1509)*
- Never work the after-run-out figure out on the screen, and never a figure from income alone that leaves out the tax and premiums the year still pays. Every later-year dollar comes from the engine. *(docs/backlog.md, After a future's money runs out..., NEGATIVE (:135-163))*
- The stopgap line is never dropped before its build lands. The same law covers any new stopgap here. *(docs/backlog.md, same NEGATIVE; docs/decisions/spending-rule-council-run-outs.md, ruling 1)*
- Each pass's end balance goes in its own sentence, "never the two passes in one figure". This is the open register entry for the case where both last. Option B as worded puts both passes' balances in one sentence, so the ruling must reconcile the two. *(docs/backlog.md:3645-3624; docs/insights/056)*
- The window of a total comparing two runs is a decision, and it goes in the sentence: each run over its full shared horizon, or the cut year named beside the figure. Never a silent minimum. Today's (b) names its years but not that they stop short of the plan's end. *(docs/insights/175 (Key Insight, :56))*
- Two quantities in one sentence get netted, so they share one unit and one reach. Every sum the page invites is a claim the page makes: work each one and bar the rosy answer first. *(docs/insights/162 (:65 and the sixth shape, :119))*
- Copy law: quote a referenced quantity in dollars in the same breath; no forced arithmetic; one fact per sentence on load-bearing figures; a same-named quantity printed with two values wears its definition on each mention. *(.claude/skills/back-nine-design/SKILL.md:140 (it outranks the general design skills))*
- Words already fixed: the rule's later sum is never called "what your other income pays", since its first year is partly the last savings. "Over the whole plan" is never used, since a still-working plan's charts start at the stop year; the form is "from <first drawn year>". "Because" is never claimed, only "after". *(src/ui/copy.ts doc comments on rdRuleTotal and rdRuleAsEnteredLastsRuleOut; spec U7 step 2 and 'U7 as built')*
- Banned in every rdRule slot: rate, strain, load, lean, pace, gauge, ratio, multiplier, floor (bare), safe, on track, on plan, typical future. A stopgap may not say which way the years "lean". No certainty words and no imperative advice. *(src/ui/__tests__/rdRuleWords.test.ts:14-34; src/ui/copyGuard.ts)*
- Nothing prints where the lane carries no fact, and the plan as entered's outcome is never inferred from a missing row marker. A missing or misaligned rule list throws; it never falls back to a line that stops at the run-out. *(docs/backlog.md:283 (NEGATIVE); ruleChartView.ts:531-535; ruleChartView.test.ts (the thrown-defect test))*
- "Nothing left" for the rule is not always true of the household. At a run-out the engine empties any remaining HSA, and late inheritances, deposits and home sales are left out after it, while the plan as entered keeps counting them. On such a plan, setting "nothing left" against the as-entered balance is unfair to the rule. Neither applies to the walked household. *(src/engine/taxOverlay.ts (HSA break, about :5460-5484); docs/backlog.md:940 and the HSA rider; the uncommitted Tier 0 one-time-money entry)*
- A planned Social Security claim stays at its entered age after a run-out, which reads rosy from the claim on. R1 would carry that known Tier 0 gap into the as-entered side too. *(docs/backlog.md, A future that runs out before a planned Social Security claim... (uncommitted))*
- Tests and samples that pin today's behaviour and must move with it: absent lists where both run out; no later-years sentence where both run out; PLANTED_TOTAL word for word; the rdRuleTotal samples in two guards. *(as they stood at `0e12f22b9`: `spendingRuleTrack.test.ts`'s lost-future lists; `ruleChartView.test.ts`, `PLANTED_TOTAL`; the `rdRuleTotal` samples in `rdRuleWords.test.ts` and `copyGuard.test.ts`)*
- Frame: at 1440x731 the first frame holds the lead and the two plots; the key figures follow by scroll. Content is never cut to fit. After a change here, run the held look on the planted household, since no seed draws it. *(caller's brief; docs/architecture.md section 12; docs/landmines.md:472 (uncommitted))*
- Colour is never the only signal and nothing may inject a runtime style. Both options change text only, so these bind only if the ruling adds a mark or bars past the run-out. The old MotionConfig nonce landmine is moot: B9 has carried no animation library since RC21. *(back-nine-design SKILL.md, section 2 and 'CSP constraints on UI work')*
- Typography for any new string: curly quotes, real ellipsis, non-breaking space between a number and its unit, numerals for counts. *(.claude/skills/web-design-guidelines/SKILL.md, Typography and Content & Copy)*
- Words never wait on Briggsy: the verdict is built. No new process; take the plainest path to done. *(CLAUDE.md, The bar; global CLAUDE.md, Briggsy Good)*

### Relevant insights

- docs/insights/175: a shared window cut at the shortest run flipped Social Security's leader. Today's (b) is the same shape: the totals stop where the rule's drawn years stop, and in half the clerk's later-run-out lanes the whole-plan leader is the other side.
- docs/insights/162: readers act on sentences and net what is paired. Its fixes put the missing fact in the same sentence, give a gain and a loss one unit and one reach, and say what hides behind a zero. Four seats netting $1,394,000 against $1,374,000 is that shape.
- docs/insights/056: when a surface is built from two passes, every field must say which pass it reads. It bears on setting a balance from one pass beside totals from both.
- docs/insights/141: a figure must be computed on the population and the years its own words name. It bears on 'the spending you entered' meaning the ask in one sentence and dollars paid in another.
- Council wf_bb695dec-cde (docs/decisions/spending-rule-council-run-outs.md, ruling 3): "Both counts or neither", since one side alone reads as net harm or net good. It also removed "still" from every run-out count, because there it claimed the future was lost either way. Option B's "still in savings" is a different use, but the word has that history on these pages.
- b9-106 (docs/backlog.md:277): the last time this line stopped at the run-out it was judged rosy for the rule, and the engine was extended to fix it. That build held back the whole-plan pair only because the rule's later years were on no row; U7 removed that reason.
- docs/backlog.md:3709: the neighbouring case, where both last, has the same hole (no as-entered balance beside the rule's). Its prescription needs the same carriage option B needs, so one wire change could serve both.
- docs/landmines.md:334: a census test reads engine source as text and has already redded CI once in this build. It reads taxOverlay.ts, which the clerk's R1 patch did not touch.

### Tension

- Honesty-vs-Calm: every printed figure is true, yet the closing pair in (a) and the early stop in (b) both leave the side that ran out first looking ahead. The fuller truth (nothing left, about $12,000 a year, $162,000 unspent) is harsher and longer.
- Precision-vs-Simplicity: the (a) paragraph already holds six totals in four lines. Option B adds one or two figures, and R1 would print (b)'s line at $100 grain. Option C is shorter but leaves the same sum for the reader to make.
- Conservative-vs-Disclosed (on (b) only): price the years now (R1), disclose the cut (R2), or withhold the totals (R3).

### Settled already?

Not settled. Parts are closed and need no debate. (1) Under D7, (b)'s end state is the engine pricing both sides' later years; a stopgap or a withheld total can only be temporary. (2) Under insight 175, totals that stop short may not stand with the cut unnamed. (3) Every later-year dollar comes from the engine, never the screen. Still open: whether (a) keeps, extends or drops the closing pair, and how option B squares with the one-balance-per-sentence prescription; R1 now or in Phase B; what (b)'s as-entered total is called, since it is dollars paid and not the ask; which of (b)'s three shapes the ruling covers; and the exact words.

*Basis:* docs/product.md D7 (:93); docs/insights/175; docs/backlog.md NEGATIVE on After a future's money runs out...; after-run-out-build-spec.md:451 sends the flagged pair to /council. No test, lint rule or prior ruling fixes the words: the tests pin today's sentences, and b9-106's reason for omitting the whole-plan pair lapsed with U7.

### Grounding

Grounded in the real artifacts: the plan, register, product and architecture docs, run-out council record, insights, both design skills, panel digest, both captured pages, and the source. The clerk also re-ran the planted household through the live engine and built R1 in a scratch copy, since deleted. The caller's figures all hold. Three things go beyond the brief: the $162,000 is already on the lane's result; (b) has three shapes, one of which leans the other way; and the whole-plan lead flips in 12 of 24 swept lanes where the plan as entered runs out later. Limits: the sweep is hand-scaled variants of two seeds and shows direction, not how often real households land there; the scratch R1 figures match the refuters' but have no outside-derived fixture; source and doc files are being edited by other agents, so cite by symbol.
