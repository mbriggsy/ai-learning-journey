---
title: A spec quoted as a prefix hides its deciding clause — the engine-stresses plan quoted RightCapital's market drop as "Subsequently, investments are assumed to grow as they would have in the Baseline plan" and cut ", one year after the market drop", so its mechanism stacked the drop on the year's drawn return, a fifth milder than the stress it said it copied; quote an outside definition whole
date: 2026-12-08
phase: The RightCapital mandate, map item 8's engine half (the engine-stresses plan's check, b9-44; `80311f93` cut, `ca837ddc` fixed)
modules: [docs/plans/features/engine-stresses-build-spec.md, src/engine/simulate.ts, src/engine/decumulation.ts]
tags: [spec, quote, truncated-quote, prefix, deciding-clause, outside-definition, primary-source, rightcapital, help-page, stress-test, market-drop, one-year-after, calm-but-wrong, milder, plan-review, blind-readers, ce-doc-review, curl, whole-sentence, table-cell, nominal-vs-real, price-frame, units, translate-units, real-dollar-engine, nominal-zero, shockYearStockReturn, KTD3, market-drop-year, on-screen-frame, after-inflation, neighbour-frame, earn-nothing-more, keep-up-with-prices, sizeBase, caddie, screenshot, chart-picture, restatement, research-doc, record-folder, guardrails, starting-rate, R5r]
---

## Problem

The engine-stresses plan made RightCapital's help page its spec and said each requirement quotes its words. Its market
drop (R1) quoted: "an immediate drop in the equity portion of the client's investments by the percentage indicated.
Subsequently, investments are assumed to grow as they would have in the Baseline plan". The mechanism built on that
quote (KTD3) took the drop at the year's opening and then let the year's drawn stock return run on top. A U3 test pinned
it ("the year's return and every later one are the drawn ones").

Six ce-doc-review reviewers passed it. Two of the three blind readers (owner, rules) curled the page themselves and
found the sentence goes on: "..., one year after the market drop." At the production stock mean of 5% real, a 20% drop
with the year's return on top costs about 16% of the stocks: a fifth milder than RightCapital's stress, on the page
whose whole job is the downside.

## Root Cause

The pilot who wrote the requirement had the whole table cell printed in its own session, and cut the quote at the
sentence's natural-looking end, the comma before "one year after the market drop". The clause after the comma is the
part that decides the mechanism: the drop is the year's whole stock growth, and Baseline's growth resumes the year
after. Everyone downstream reads the quote, not the source. A reviewer checks a mechanism against the plan's own
quote, and the quote and the mechanism agreed, so the six reviewers saw nothing. Only a reader who fetched the primary
source could see the cut.

## Fix

`ca837ddc`: R1 quotes the whole sentence, and KTD3 has two parts. The stocks fall at the opening of the shock year,
before its withdrawal. That year's stock return is set to 0 where the returns are formed, its normal still drawn so the
futures stay paired. Bonds that year and every later year run as drawn. The U3 test pins the zero return, and the plan
names the milder alternative and its size, so no one restores it.

> **Out of date (corrected 2026-12-09):** "set to 0" was a REAL 0, which kept the year's inflation; the whole-file review made it a nominal 0 (`shockYearStockReturn` in `src/engine/simulate.ts`), and against that the drawn-return-on-top mechanism was over a quarter milder, not a fifth. The 2026-12-09 extension below has the case.

## Key Insight

When a plan names an outside definition as its spec, quote the whole sentence, or the whole table cell, never a prefix.
A definition's mechanism often hides in a trailing clause after a comma ("one year after", "except", "up to",
"whichever is later"). A cut quote turns the plan's reviewers into checkers of the cut: they test the mechanism against
the words in front of them, and those agree. Give the source's address beside the quote, so a reader can fetch it, and
treat a reader who fetched the primary as the only check on the quote itself.

## Also Applies To

- Every R-row of the same plan that quotes RightCapital (R3's "across the board", R4's "all inflation rates", R5's
  worked example): each quote should be the whole cell.
- Statute and IRS citations in `src/engine/constants/` (`citation` fields): a threshold quoted without its "for
  taxable years beginning after" clause hides the year it starts.
- Register entries and council briefs that quote Briggsy's rulings: a ruling cut at a comma can drop its condition.
- [[098-a-ratified-mechanism-is-still-a-premise-the-primarys-own-table-outranks-the-councils-guessed-scaling]]: the same
  family. A mechanism is checked against the primary, and here the quote of the primary is checked against the primary
  too.

## Extended (2026-12-09, the engine-stresses build's whole-file review `2a4fcc10`): a definition from a nominal engine lands in a real-dollar engine through its price frame

The fix above quoted RightCapital whole and made the drop year's stock return 0. RightCapital runs in dollars, so its
"the drop is the year's whole return" is a NOMINAL 0: the stocks are worth the dropped dollars at the year's end. B9's
engine runs in today's dollars, and KTD3 set a REAL 0 there, which quietly kept the year's inflation. The review (b9-51)
measured a 20% drop on `retired` at 76.45% under the real 0 against 74.55% under the dollar
drop RightCapital runs: about a seventh milder, on the page whose job is the downside. KTD3 had checked its own
alternative against a real loss and never asked which dollars its "0" was in. The fix is `shockYearStockReturn` =
1/(1 + i + s) − 1 (`src/engine/simulate.ts`), with i the market's own inflation figure (the same frame higher
inflation's returns use) and s the run's price shift, so under Combined the drop year divides by the same 1 + i + s;
`validateParams` now refuses a drop on a market whose inflation figure is not finite or is at or below −100%. Measured
before → after: `retired` drop now at 20% 76.45% → 74.55%, Combined 13.80% → 12.95%; `health` 88.45% → 86.80%. No printed
count moved on either seed. Every plan without a drop stayed byte-identical (`engine:identity` IDENTICAL, 89 of 89).
The plan's own comparison moved with it: the drawn return on top costs about 16% of the stocks against the nominal 0's
22.3% (1 − 0.8/1.03), over a quarter milder, not the fifth this insight first said.

What it adds: quoting the definition whole is half the job; the other half is translating its units into the engine's.
A zero, a rate or a cap in an outside definition is in that tool's frame (dollars of the day, nominal returns, its own
inflation figure). Before building it, write down which frame the source states it in and which frame the engine
computes in, and convert at the seam, with the conversion's inputs (here the market's inflation figure and the run's
shift) taken from the same place every other reader takes them.

## Extended (2026-12-10, b9-64, Caddie panel `wf_475acfc5-0ea`): a return said on screen takes the frame of the rows beside it

Stress Test's drop lines first said a drop takes its dollars "and stocks earn nothing more that year". That is true in
that year's dollars, the frame the drop year's return is set in (`shockYearStockReturn`, above). The rows beside it in
the tray quote returns after inflation (Lower returns: "Your plan has stocks averaging about 5% a year after
inflation"). Read in their frame, "nothing more" is a zero return after inflation: a milder shock than the run's, which
also loses the year's inflation. The walk's hunter found it and both refuters upheld it, one through the engine. The
line now ends "and stocks earn nothing more that year, not even enough to keep up with prices." (`sizeBase` in
`src/ui/screens/retirement/stressView.ts`; `stockDropDollars`' docblock in `src/intake/stress.ts` says why).

What it adds: the frame conversion the extension above asks of the engine also binds the sentence. A reader puts a
stated return in the frame of the returns next to it. When a line states one in another frame, say which side of
inflation it is on, in words that need no conversion ("not even enough to keep up with prices").

## Extended (2026-12-11, gap 9's plan readers, b9-74, `2f282abe8`): a primary source's picture can carry a fact its written restatement dropped

`docs/research/rightcapital-spending-strategies.md` restated RightCapital's Guardrails pages in words, and gap 9's plan
assumed the "calculated" starting rate was the first year's own rate. The rules reader opened RightCapital's own chart
screenshot: its first years' bars sit under the lower rail and spending steps up twice, so the starting rate is some
other figure (now the plan's open row R5r, sent to the rails' council). The settings form's "We will use the client's
age for reference" was likewise only in a screenshot, though the plan quoted it. Both screenshots sat in a record
folder outside the repo. The fix wrote the chart and the form's words into the research doc in the same commit.

What it adds: a restatement in words is a cut quote too, and a chart is the part words drop first. When a rule is
restated from pages that include charts or form screenshots, give one reader the pictures, and write any fact a plan
cites from a picture into the repo's research doc in the commit that cites it.
