---
title: A spec quoted as a prefix hides its deciding clause — the engine-stresses plan quoted RightCapital's market drop as "Subsequently, investments are assumed to grow as they would have in the Baseline plan" and cut ", one year after the market drop", so its mechanism stacked the drop on the year's drawn return, a fifth milder than the stress it said it copied; quote an outside definition whole
date: 2026-12-08
phase: The RightCapital mandate, map item 8's engine half (the engine-stresses plan's check, b9-44; `80311f93` cut, `ca837ddc` fixed)
modules: [docs/plans/features/engine-stresses-build-spec.md, src/engine/simulate.ts, src/engine/decumulation.ts]
tags: [spec, quote, truncated-quote, prefix, deciding-clause, outside-definition, primary-source, rightcapital, help-page, stress-test, market-drop, one-year-after, calm-but-wrong, milder, plan-review, blind-readers, ce-doc-review, curl, whole-sentence, table-cell]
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
