---
title: A coarse count can make every comparison bar equal, and an equal chart reads as broken — on `?seed=health` all four Stress Test bars print "9 of 10", which covers every success rate from the on-track edge (85%) up to the over-funded edge (98%); say in words when nothing moved a whole step, and never count a bar with no number as one that did not move
date: 2026-11-25
phase: Act 6 (RC11 Stress Test, b9-11; tightened in milestone 2's review, a883c5e4)
modules: [src/ui/screens/retirement/stressView.ts, src/ui/ringReading.ts, src/engine/confidence.ts, src/ui/copy.ts, e2e/rc-screens.spec.ts]
tags: [stress-test, x-of-10, coarse-count, quantization, equal-bars, looks-broken, did-it-run, none-moves, stressNoneMoves, no-number, failed-bar, indeterminate, on-track-band, comparison-chart, e2e-witness, combined, compounding, costs-nothing, equal-count, falling-aggregate, bin-width, widest-bin, size-bound, xOfTenClamp, BANDS, stressSameCount, stressCombinedLowerAfterSame, caddie-walk, homesale, rounding-grain, before-after-pair, print-alike, rise-as-none, risePair, higher-taxes, buckets, parse-check, reassurance, other-half, true-by-logic, rarer, less-likely, stressCombinedHowLikely, all-at-once, order, ordering, worst-first, most-to-least, order-words, measure-free, nearest-noun, order-stability, plan-seeds, roughly, ordered]
---

## Problem

On `?seed=health` (a retired couple of 61 and 59, $4,000 out-of-pocket inside $78,000 of spending) Stress Test draws
four bars: Baseline, Social Security 20% less, out-of-pocket 50% higher, and Combined. The subsidy stress is refused
there as already on current law (insight 172). The RC11 As built block records all four printing "9 of 10" at the same
height. The orchestrator's look read the chart as "did the stress even run?". The counts were true, but the picture
looked broken.

## Root Cause

The count is coarse. A headline's count is `xOfTenClamp` on the 1%-quantized success rate (`confidence.ts`):
round(q × 10), clamped to 9, never 10. Every bar prints through the ring's one composer (`ringFace`), which shows the
over-funded state (98% and up) as "better than 9 in 10". So "9 of 10" is the whole on-track band, from 85% up to 98%,
and a stress can take up to 12 points off the odds and still print the same count. A small stress on a comfortable
plan will often stay inside the step: the out-of-pocket stress at 50% on `health` is $2,000 a year on $78,000.
Equal bars are the right answer to "did any stress move the count?", but a reader can't tell them apart from a chart
whose runs never landed.

## Fix

RC11 (`912caf66`): where every stressed bar reads Baseline's count, `stressView` adds `copy.stressNoneMoves` ("None of
these stresses moves your plan's count by a whole step out of 10.") first after the stopgap line. The RC11 `health` arm
in `e2e/rc-screens.spec.ts` asserts it there, inside the first frame.

Milestone 2's review (`a883c5e4`) tightened the trigger. At RC11 the check dropped bars with no number before comparing
(`bars.slice(1).filter((b) => b.height !== null)`), so a failed or withheld Combined next to two equal bars still
printed "none of these stresses moves", a claim about a stress that never ran. Now every stressed bar must have a
number and match Baseline (`stressed.every((b) => b.height !== null && b.count === baseline.count)`), and the unit test
pins the failed-Combined case. The same pass stopped an indeterminate reading from drawing a zero-height bar
(`barOf`'s `face.arc ?? null`, which was `?? 0`). A reading with no number is no bar, and never the worst bar.

> **Out of date (corrected 2026-12-08):** `copy.stressNoneMoves` and its every-bar-equal trigger are gone (the engine-stresses plan's U1, R9). One grouped line now names each bar that prints Baseline's count, still never a bar with no number, and says no stress can read lower where Baseline already prints "0 of 10". The current lines live in `src/ui/screens/retirement/stressView.ts`, `countNotes`, and the copy slots it calls.

## Key Insight

A comparison on a coarse grid will often have nothing to show, and identical bars look like a page that failed. Where
a page compares counts on a 10-step grid, say in words when nothing moved a whole step. Gate that sentence on every
compared item having a real number: a bar that failed, was withheld or has no reading did not "stay the same". Its
own line says why. The same equality also blinds tests: a seed where nothing moves can't show that a stress landed its
own reading, so a "the stress took effect" arm needs a seed where the count does move.

## Also Applies To

- The register's milestone 2 leftover *No real-browser arm shows a stress landing its own reading*: the `health` arm
  expects no stress to move a count, so the prescription measures `retired` or `dip` for a seed where Social Security
  at 50% less moves it.
- Probability's what-if beside the plan, which compares two counts through the same `ringFace`. The same equal-count
  reading can happen there.
- A bar drawn equal by mistake is the opposite failure, with the same look:
  [[169-a-charts-options-are-not-its-picture-pin-a-comparison-by-its-drawn-heights-and-rebuild-a-highcharts-chart-when-its-scale-changes]].
  Pin the drawn heights to the printed counts, so a true equality and a broken chart can be told apart.

## Extended (2026-12-09, U7's Caddie walk `7cb0fa7b` and the whole-file review `2a4fcc10`): an equal count beside a falling aggregate reads as "costs nothing", and a size written beside it must hold across the count's widest bin

**The case (U7, b9-50; the cold-read log's 2026-12-09 card).** With every stress on, `health` drew seven bars at "9 of
10" beside the grouped line ("…don't move your plan's count by a whole step out of 10") and Combined at "3 of 10". Five
of six seats read it as a data bug, or as "none of these matter to us", the rosy reading. The figure holds: through the
app's own calls `retired`'s Combined compounds 65.80% → 43.65% → 26.45% → 15.65% → 13.80% as each stress joins (12.95%
at the end since the drop year's fix, insight 211's extension). A first fix that explained only the compounding ("each
stress lands on a plan the others have already made weaker") still read as costing nothing to both fresh fix seats.
U7 shipped "Each can still cost less than one future in 10, and together the stresses make each other worse: Combined
reads 3 of 10."

**Its correction (the whole-file review, b9-51).** That bound was false. A printed "9 of 10" is `xOfTenClamp`'s 9
(round(q × 10), capped at 9) under the ceiling's 98% (`BANDS.overFunded` in `src/engine/confidence.ts`; 98% and up
prints "better than 9 in 10"), so it covers 85% to 97%, twelve points, more than one future in 10. Round 2 measured
`homesale`'s Social Security at 30% falling from 97.25% to 85.75% under the same "9 of 10". The grouped line's "by a
whole step" was false the same way: it read as "by less than a step". The shipped words name no size: "Social Security
and Longer life keep your plan at 9 of 10, though each can still lower your odds." (`slots.stressSameCount`), and
Combined's line after it, "Together the stresses make each other worse: Combined reads 3 of 10."
(`slots.stressCombinedLowerAfterSame`). Briggsy approved the clause ("Ok on the fix", 2026-12-09).

What it adds: an equal count can sit beside a sum that falls a long way, and a reader takes "the same count" as "no
cost" unless the page says each one still costs something and that they compound. Measure the aggregate first, through
the app's own calls. And any size written beside a coarse count must hold across the widest bin that count can mean:
read the bin's edges off the code (`BANDS` and `xOfTenClamp`) before writing a bound, and where the bin is wider than
the bound, say the direction without a size.

## Extended (2026-12-10, b9-65, the adversary's finding 1 on `f4a266db4`): a before-and-after pair rounded by its size can print a rise as none

Higher taxes' line in the Action Items tray prints the plan's first-year tax and that tax raised by the slider's size.
The first build rounded both figures on the pair's own humane grain. On `buckets` ($458 of tax) it read "about $500 …
20% higher makes that about $500" at every size, and a $12,600 tax at 5% read "$13,000 … $13,000": the same figure
twice, a rise that reads as none. The unit strings pinned `health`'s figure alone, and the e2e read the line's shape with
`[\d,]+` for each figure, so nothing could see two equal figures. `risePair` (`src/ui/screens/retirement/stressView.ts`)
now takes the coarsest of $1, $10, $100 and $1,000 that is at most half the rise, never coarser than the pair's block:
$460 and $550; $12,600 and $13,200. A test in `stressView.test.ts` holds the two printed figures unlike on every taxed
retired seed, and on taxes from $100 to $60,000 in $37 steps, at every size. Its own first draft parsed the figures with
`[\d,]+`, which took "550," off the sentence, so "500" against "500," would have passed; it now parses
`\d+(?:,\d{3})*`.

What it adds: an equal print hides a real move, as equal counts do above. A pair whose point is the difference is
rounded by the difference, never by its size: a grain at most half the rise keeps the two apart. The check is that the
two never print alike across the whole range of inputs, not only on the seeds at hand. And when a test parses printed
figures, print what it parsed once before trusting it.

## Extended (2026-12-10, b9-65, (d)'s two fresh reads on `f4a266db4`): a reassurance true by logic still needs its other half, and a word the page's main quantity cannot claim

Where Combined reads below Baseline, the page adds one note on how likely "all at once" is
(`slots.stressCombinedHowLikely`). No run holds the odds of the stresses arriving together, so the note can only be
true by logic. The first draft, "All at once is less likely than any one of these alone.", was true, and the hunter held
it. Beside a row of odds the spouse first read "less likely" as lower odds of the money lasting. "These" pointed at
nothing in its own note. "Alone" (this one and none of the others) turned the logic into a guess. And a comfort with
nothing after it read as "9 of 10 unless the near-impossible happens", when a few stresses together is the real case
and the page draws no bar for it. Shipped: "All seven together is rarer than any one, but a few can pile up." The
rewrite's fresh spouse took "rarer" as about the stresses happening, and said "two or three together is a real
possibility this page doesn't size". That gap was filed (the register's *Stress Test's whole-file review leftovers…*,
item (i)) and built next (insight 206's 2026-12-10 extension).

What it adds: a reassurance true by logic is read as a claim about the reader's odds unless it also says what the page
does not show; give it its other half ("but a few can pile up"). And on a page whose main quantity is odds, pick a word
that quantity cannot claim: "less likely" is read as the odds the page counts, "rarer" as the events.

## Extended (2026-12-10, b9-68, the same-count line's order): an order under a coarse count is a claim like a size, and its words name the bad end in front of the list

Where several bars print Baseline's count, the grouped line now names them worst first (the register's *Stress Test's
whole-file review leftovers…* (i); `slots.stressSameCount`'s `ordered`, sorted on the engine's 1% grid, ties keeping
the page's order). Two lessons from the one unit.

- **Measure where the order stops holding, before any words promise one.** Each bar's own run was read across plan
  seeds through the app's own calls: eight retired seeds at eight plan seeds each, 2,000 futures a run, and `dip` and
  `date` at three plan seeds each. On the retired seeds 7 of 72 bar pairs changed places between plan seeds, every one
  a pair within 30 failed futures of 2,000 (1.5 points) of each other; no pair further apart ever did. So the order
  shipped with "roughly".
- **The order's words name the bad end, and sit in front of the list.** The first words, ", listed roughly from most to
  least", named no measure. One fresh reader took it for most to least likely. The false-pass hunter held it for the
  backwards reading: the nearest noun is "odds", so "most odds first" turns the list round, and the reader tests the
  mildest pair and sees 9 of 10 (the calm direction). "Worst first" cannot be turned round. Put after the names, it
  sent the second reader to the chart, whose bars keep the table's order. In front of the names ("Roughly worst first:
  Market drop now, Higher inflation, Lower returns, …") the third reader read it right.

What it adds: an order is a claim like a size (the 2026-12-09 extension above). Under a coarse count, measure across
seeds where the order stops holding, and word it to that. Name the bad end ("worst first"), never a measure-free "most
to least": a reader fills the missing measure from the nearest noun, as [[200]]'s reader fills a missing comparator
from the plan on screen. And put the order's words in front of the list they order, or the reader goes looking for the
order somewhere else on the page.
