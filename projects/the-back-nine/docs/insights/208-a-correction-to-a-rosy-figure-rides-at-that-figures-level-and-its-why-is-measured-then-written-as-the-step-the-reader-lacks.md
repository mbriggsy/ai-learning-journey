---
title: A correction to a rosy figure rides at that figure's level, and its why is measured before it is written, then written as the step the reader lacks — on `dip` the bold one-path figure led while its many-futures correction closed a grey note below the phone's fold, and four wordings of the cautious why failed fresh reads until the line said what a middle return already counts
date: 2026-12-08
phase: The middle line (b9-37, `ab5aa34`; Caddie panel `wf_e9aad64f-0cb`)
modules: [src/ui/copy.ts, src/ui/screens/retirement/comparisonsView.ts]
tags: [two-shares, rounded-header, run-out-count, runOutCounts, healthnc, correction, placement, rosy, cautious, metric, bold-figure, grey-note, fold, phone, middle-line, steady-path, many-futures, fan-median, why, mechanism, cause-split, measure-first, volatility-drag, lognormal-median, mix-variance, rebound, cmpSteadyMiddle, steadyBesideMiddle, comparisons, caddie, cold-read, dip, healthnc, date, skimmer, careful-reader, guard-placement, low-end, p10, at-least, zero-percentile, nothing-left-invested, sibling-notes, orphan-line, cmpSteadyLow, asked-quantity, nearest-quantity, whole-plan-share, by-year-count, runOutShare, odds-question, understated-odds, still, counterfactual-word, pair-count, lost-and-saved, savedFutures, replay-gate, price-on-hand, unpriced-date, typical-share, share-at-90, cut-count, sooner-date, dateloan]
---

## Problem

Comparisons' assets chart prints the steady path's end balance, one future with each part at its middle return every
year. b9-37 added a line naming the many futures' middle beside it (`cmpSteadyMiddle`, gated by `steadyBesideMiddle`).
Two things went wrong before it shipped.

1. **Placement.** On `dip` (about 97% stocks) the bold metric and the chart's end label said about $1,510,000, while the
   lower many-futures middle closed a grey note under the caption, below the fold on the phone. Three panel seats
   flagged it; the context refuters upheld it, and the engine refuters found both figures true.
2. **The why.** The draft's reason for the gap was written from intuition. A reason like "misses the rebound" would have
   named a mechanism the engine lacks, since each year's return is drawn on its own. Then four wordings of the cautious
   direction's why each failed a fresh read: "as stocks' and bonds' swings partly offset" (beside a path with no swings,
   it explained nothing), "mixed" (read as "the results were mixed"), "the mix" (read two ways), and one where the
   swings read as making the household richer.

## Root Cause

1. A reader takes the biggest, highest figure as the answer and treats a grey note below it as detail. When the figure
   runs rosy, a correction placed lower is read late or not at all, and the error it corrects is the one the reader
   acts on. When the figure runs cautious, the cost of a late read is only lost comfort.
2. A why is a claim about a mechanism, and a guessed one may name something the model does not do. Even a measured
   mechanism fails when the line skips the step the reader is missing: here, that the steady path's middle return
   already carries the cost of its swings.

## Fix

- **Placement (`ab5aa34`):** the `less` line, the rosy direction where the one path runs high, joins the metric beside
  the figure it corrects. Both fresh readers called it "the honest way round". The `more` line, the cautious direction,
  stays in the caption's paragraph.
- **The cause, measured before the words:** the many futures were split, through the table's own one-path runs, into
  the market alone (each future's own market, middle lifespans) and the lifespans alone (each future's own lifespans,
  the steady market). On `healthnc` (61% stocks) and `date` (98%) the lifespans alone sit within 0.5% of the steady
  path, and the market alone lands on the fan. So the market's swings make the gap in both directions.
- **The words, the reader's missing step:** "each middle return already counts what its swings cost, and stocks and
  bonds together lose less to swings than each alone" (a lognormal's median carries its own volatility drag, and the
  mix's variance is below the weighted parts'). The caption now says "stocks and bonds each at their own middle return
  every year", the step the why stands on. The `less` arm says spending after a drop "takes a bigger bite". The
  `cmpSteadyMiddle` docblock in `src/ui/copy.ts` records each failed wording and bans "misses the rebound".

## Key Insight

**Put a correction at the level of the figure it corrects when that figure runs rosy.** It may sit lower when the
figure runs cautious. Ask which way the headline errs before deciding where its correction goes.

**Measure the cause before writing the why.** Split the gap into its inputs through the engine's own runs, and write
only a mechanism the model has. Then write the step the reader lacks, not the textbook reason. When fresh reads keep
failing, ask what the reader must already know for the why to land, and say that.

## Also Applies To

- [[141]]: the same line's population and time axis (its 2026-12-08 extension). This insight is about its placement
  and its why.
- [[163]]: a figure argued from the page is a guess until the engine runs it. A why argued from intuition is the same
  kind of guess.
- [[160]]: a line's meaning is set by what renders beside it. A correction read below the fold is not beside its figure.
- Every place a one-path figure leads in bold (the home's most likely path, a strategy's steady comparison): check which
  way it errs against the many futures, and place the correction to match.

## Extended (2026-12-08, b9-42): a guard at the end of a grey paragraph reaches only the careful reader, and a low end of $0 is "at least"

On `healthnc` the steady path's ~$1,190,000 sits under the many futures' middle (~$1,470,000), and a cold reader took the
lower "steady" figure for the cautious case, a floor, while 1 in 10 futures end 2058 under ~$193,000 (the fan, read
through the app). The first fix closed the caption "Neither is a forecast or a floor." (`3fe1581`). A fresh read split:
the careful reader put the worst case at "much lower, possibly zero" and quoted that line; the skimmer still stopped at
the bold figure as the cautious case. The cure was this insight's own rule, the low end at the figure's level: the bold
metric adds "1 in 10 of your plan’s many futures hold less than ~$190,000 in 2058." (`2ac5367`), and the next fresh
read moved from MISREAD RISK to SMALL ITCH. Its room came from two sibling notes that each ended on a near-empty last
line ("…to compare / it here.", "…in / today’s dollars."): shorter forms keeping every fact freed about 40 px, measured
by swapping candidates into the live page first (insight 097's swap).

Two wording facts the same build found. On `retired` the fan's tenth that year is $0, which means *at least* 1 in 10
futures have run out, possibly more, so "1 in 10 … have no money left" would understate (the rosy side): it reads "At
least 1 in 10…". And "no money left" on an invested-assets tab read as ruin to the next fresh reader, while Social
Security still pays: it reads "nothing left invested".

**What it adds:** a guard sentence placed after a figure, in quieter type, corrects only the reader who reaches it.
When the figure misleads a skimmer, the correction is another figure beside it. A percentile that sits at zero is a
lower bound on a share, so say "at least". And name what ran out in the tab's own terms.

## Extended (2026-12-08, b9-43): a rounded share beside an exact one is subtracted into a contradiction

On `?seed=healthnc` Comparisons' header said "9 of 10 futures your plan covers" (a lifetime share, 93.85% rounded) and
the bold line below it said "1 in 10 of your plan's many futures hold less than ~$190,000 in 2058" (an exact share,
over the futures still living that year). A reader subtracts the two into "the failing tenth still has $190k?", a
contradiction that isn't there: the shares count different things. The bridge had to be provable from data on hand:
the line now closes "; some have run out" where the run's own run-out years (Confidence's `runOutCounts`) show futures
that have, never "down to nothing", a $0 among the living the page cannot see (`338d6452`). The count itself ("about 4
in 100") answers the reader's next question but costs a line the frame lacks (the register's *Three "middle" end
balances…*, its count residual).

**What it adds:** two shares on one screen are read as one quantity, so where they count different futures (lifetime
against one year's living), a bridge phrase from the run's own data says so. Never bridge with a claim the page can't
prove.

> **Out of date (corrected 2026-12-10):** the count by the line's year ("about 4 in 100") was built, and its fresh read
> took it for the household's odds. The line now gives the whole plan's share; the next section has the case.

## Extended (2026-12-10, b9-63, `c7d611bcc`): answer the reader's question with the quantity they asked about, never the nearest one on hand

A cold reader had asked of the low line, "what are our actual odds of running out? 'Some' never tells us." The first
build answered with the count nearest to hand, the futures run out by the line's own year: "…hold less than ~$190,000 in
2058; about 4 in 100 have run out by then." Its fresh read came back MISREAD RISK on the rosy side. On `healthnc` the
reader took 4 in 100 for the household's odds over the header's 9 of 10 ("only a 4 in 100 chance we run dry"), when 123
of the run's 2,000 futures run out over the whole plan (about 6 in 100), 36 of them after 2058. That form never
shipped. What shipped is Confidence's own whole-plan sentence after the tenth (`slots.cmpSteadyLow`'s `whole`): "Over
the whole plan, about 6 in 100 futures run out of money." A second fresh seat came back SMALL ITCH, and the number it
would repeat was the true one. The register entry (*Three "middle" end balances…*) keeps the by-the-year count as a
NEGATIVE.

What it adds: a reader who asks "what are our odds?" takes the next number on the page as the answer to that question.
A count by one year is a different quantity from the plan's odds, and beside the bold figure it reads as them,
understated. Answer with the quantity the question names, even when a nearer count is already computed, and put any
number that sits at the bold figure's level through a fresh read before it ships: the misreading happens in the reader,
where no test looks.

## Extended (2026-12-15, gap 9's U10 fix round 2, `0c44ab27c` and `be6e22cff`): a word that claims what the other run would have done is a count, measured as a pair before it ships

Fact 3 said "about 29 in 100 futures still run out of money with Guardrails"; "still" claims each of those futures
runs out without the rule too. A council gated its caption on a replay, and the gate failed: on `budgetguardrails` saved
with a typed 5% starting share and the skip off, 101 of 2,000 futures run out only with the rule, each after raises,
while 126 are saved by it; on `dateguardrails` at its rule date 478 of 16,000 run out only with it
(`docs/decisions/spending-rule-council-run-outs.md`; councils `wf_8992970e-325`, `wf_bb695dec-cde`). "Still" was
deleted from every run-out count with no key, and fact 3 prints both counts from the engine's lost and saved fields, or
neither (`0c44ab27c`, `be6e22cff`).

What it adds: "still", "even with", "without it too" and "saved" are claims about the other run, future by future.
Count the pair (lost only with it, saved only with it) through a replay before the word ships, and print the counts
where the word cannot hold everywhere.

## Extended (2026-12-19, b9-116's measurement): the price already on hand can be the one that reads no cost

A spending style can bring the date sooner by cutting spending, so the date must print with its cost. The figure on hand
was the typical future's living spending at 90 as a share of the plan. On `dateloan` at a typed 4% start the date moves
five years, from 2031 to 2026, and all 16,000 futures are cut at least once. That share still reads 100%, most likely
because the budget's large travel line has ended long before 90. Of the 70 measured plans whose date came sooner or only
with the style, 36 printed no spending cost at all: 12 for this reason, and 24 because the cost was tied to the "sooner"
state alone. What was on hand for all 70 was the count of futures with a year below the plan. The ruling prints a price
wherever at least one future has such a year.

What it adds: before calling a figure priced, run the price over every plan that will carry it and look at where it reads
"no cost". A share at one late age misses every cut that came and went earlier. Decide whether to print by the measure
that is above zero whenever the cost is.
