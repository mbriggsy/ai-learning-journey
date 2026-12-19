---
title: "An 'externally derived' fixture is independent only along the axis its SOURCE is — independent arithmetic over the same misread rule is one witness, not two; for a tax rule the government's own filing form is the oracle, never our research paraphrase"
date: 2026-09-25
phase: Act 4 hardening (the frozen-nominal Tier 0 — the senior bonus's per-person phase-out, found by that build's statute check)
modules: [src/engine/taxCore.ts, src/engine/constants/tax.ts, src/engine/__tests__/taxOverlay.test.ts, src/engine/__tests__/magiLandscape.test.ts, src/engine/constants/__tests__/constants.shape.test.ts, docs/research/engine-validation-and-tax.md]
tags: [dnd-012, externally-derived, fixtures, oracle-independence, primary-source, irs-forms, senior-bonus, obbba, phase-out, calm-but-wrong, rosy-direction, landmine-comments, no-oracle-claim, poms-underline, self-referential-oracle, ties, publisher, one-witness, library-of-congress, aca, presentment, corroboration, ui-clone, rightcapital, screenshots, shipped-css, stack-choice, tailwind, highcharts-styled-mode, clone-research, search-summary, grounded-search, cited-not-read, pennsylvania, home-sale, tax-base-list, agi, settings-row, cold-reader-limit, surtax, by-hand-oracle, page-writer, spread, stop-condition, equality-oracle, what-if, interpolation, missing-month, mechanism-claim, publisher-arithmetic, cpi-u, recount, shared-inputs, clean-bill, covered-list, adversary-brief, medicare-surcharge, rounded-base, second-rate, hand-figure-wrong, missed-step, medical-growth]
---

## Problem

The OBBBA senior bonus ($6,000 per 65+ filer, phased out at 6 % of MAGI over $150k MFJ) was priced from the M3
build until 2026-09-25 as ONE pooled amount: `max(0, 6,000 × count − 0.06 × (MAGI − 150,000))`, so a both-65+
couple kept a bonus until $350k of MAGI. The rule was wrong. IRS Schedule 1-A Part V computes line 35 =
$6,000 − 6 % × (MAGI − $150,000) ONCE and enters it for EACH qualifying spouse (36a, 36b), so the couple's
slope is 0.12 and the bonus is gone at $250k. The engine over-granted up to $6,000 of deduction across the
$150k–$350k band ($1,382 of tax a year at $250k), which is exactly where a conversion solver makes its decision.
Nothing caught it for months. The constant carried a loud LANDMINE comment asserting the $350k reading. A shape
test pinned `mfjBothSpouses65: 350_000`. A council constraint told a future note to quote $350k. Every fixture
in the band was a DND-012 "externally derived" hand worksheet, and every one of them agreed with the engine.

## Root Cause

DND 012 asks for an independent PATH to each expected number, so that the engine's formula cannot certify
itself. The fixtures honoured that. Their arithmetic was typed by hand, never computed by `seniorBonusFor`. But
they drew the RULE from the same place the engine did: the research strand's paraphrase ("MFJ > $350k when BOTH
are 65+"). Independence along the arithmetic axis says nothing about the rule axis. Two derivations that share a
misreading are one witness counted twice, and agreement between them is guaranteed, not evidence. The LANDMINE
comment made it worse. It read like hard-won knowledge ("a flat $250k is the one-spouse case only"), so the
wrong reading looked like the careful one, and nobody re-opened a claim that sounded as if it had already been
fought over. The statute's own words ("the $6,000 amount … shall be reduced", where the $6,000 is
per-individual) and the form that operationalizes them were never consulted after the strand was written.

## Fix

A background agent read the enrolled statute to check a different question (is the bonus inflation-indexed?)
and reported the form's per-spouse arithmetic as a side note. The chair then read Schedule 1-A Part V itself
before acting. `seniorBonusFor` now phases per person, then counts. `fullyGoneAbove` is `{ single: 175_000,
mfj: 250_000 }`, a DERIVED identity (start + $6,000 ÷ 6 %) that a shape test pins, never a count-keyed
figure. Every band fixture was re-derived from the form, not from the engine's new output (two gross-up arms only after the review caught them outside the new, narrower band): $250k → 36,676,
the gain-inclusive MAGI fixture → 21,512, the landscape's 1.12·AGI band algebra, and the IRMAA-rail arm whose
2028 fill now leaves the band entirely. The gross-up contraction was re-derived for the steeper slope. The
research strand, the council constraint and the constant's comment carry dated corrections.

## Key Insight

A fixture is independent only along the axis its SOURCE is independent. Ask two questions of every
"externally derived" expectation. Who computed the number? (DND 012 answers that one.) And where did the RULE
come from? If the answer is the same document the implementation was written from, the fixture proves
typing, not correctness. For a tax rule, the oracle for the rule is the government's own worksheet or form,
because that is the statute operationalized line by line. A research summary is a paraphrase, and a
paraphrase can flip "per person" into "per household" without changing a single number it quotes. When a
statute says "the $X amount" and a household can have several qualifying members, find the form line that
computes it and count how many times it is entered. A confident LANDMINE comment is still a claim. Verify it
against the primary before it becomes a pin.

## Also Applies To

- Every constant whose citation is our own research strand (`findings §Strand N`) rather than a primary text
  or form. The strand is a lead, never an oracle. Audit those citations for a form or statute behind them.
- The IRMAA joint thresholds (150 % of single for the top row, 2× for the others). The same "which amount is
  per what" question, already primary-verified 2026-09-25.
- Any derived ceiling or fully-gone figure stored beside the rule it derives from. Pin it as an identity of
  the rule's inputs, so it can never drift into an independent (and wrong) second statement of the rule.
- The same build's IRMAA sibling: the pilot's statute check confirmed the top tier IS frozen nominal, and
  stopped there. It never asked what the line is COMPARED with (MAGI two years older), so it deflated in the
  wrong price frame and pinned a witness the law contradicts. Checking the rule's inputs is part of checking
  the rule. The review's statute lens caught it before commit.
- Insight 135's lesson ("frozen" means nominal, so deflate) came from the same kind of read. Both defects
  lived in documents that described the law, while the code or the fixtures encoded a paraphrase of it.

## Extended (2026-10-27, the RIB-LIM reorder) — "no oracle exists" is a claim too; and a property that calls the function

- **b9-10.** `ss-computation.md` said no oracle covered the RIB-LIM × age-reduction order and pinned the engine's
  order as deliberate. The RS 00615.322 D worksheet's chart is that oracle — its payable cell is a `poms-underline`
  span, which a plain-text scrape drops — and the order was backwards (the gloomy direction; $623.40 a month where the
  law pays $755.70). A decision record's "no oracle exists" is a claim to check at the primary, rendered, not
  scraped.
- **b9-11.** A property test whose oracle calls the function under test certifies that shared arithmetic, not the
  rule: say what it pins (the composition) and pin the rest by hand goldens. And count a chart row "reached" only on
  strictly ordered amounts — a $0 PIA ties all three, so it reaches every row and proves none. Both were
  mutant-proven.

## Extended (2026-11-23): count independence by publisher, never by URL

The same "one witness counted twice" error, for a law's status rather than a rule. The 2026-11-12 ACA laws check
called the empty presentment feed "corroborated" by govinfo's BILLSTATUS. Its refuter showed both are Library of
Congress data with the same one-day lag, so they were one witness. The gap stayed open until three independent
publishers closed it: the House Clerk, the Senate vote menu and whitehouse.gov (`wf_d2a279ae-84b`; the record's
`nothingEnactedChain`). Two URLs from one provider share that provider's errors and its lag, so count sources by who
publishes the data, not by how many addresses serve it.

## Extended (2026-11-24, the clone research, b9-3): the same rule outside tax — a UI clone's oracle is the target's shipped files and its real screens

When Briggsy ruled the UI a RightCapital clone, the primary source for "what RightCapital does" was RightCapital's own
product, not articles or reviews about it. Six research lanes (`wf_feb3b7ac-8cb`) pulled real screenshots and looked at
each one: 334 screens across the lanes, RightCapital's and its rivals' (64, 55, 77, 66 and 72; `docs/research/rightcapital-ui-reference.md`, *Where
this comes from*). The tooling lane read the shipped CSS and HTML of RightCapital's own app and found its stack:
Tailwind CSS v4.3.3 and Highcharts in styled mode. That became B9's stack, and with the same two pieces their spacing,
radii, palette and chart styling became a matter of CSS; the token sheet's exact values come from that shipped CSS.

For a clone, the target's shipped artifacts are the filing form: read them before choosing tools, and look at each
screen yourself rather than a summary of it. A description of a product is a paraphrase, with the same risk as a
research summary of a statute.

## Extended (2026-11-29, gap 5, the surtax build and the one-time what-if build): a search summary is a paraphrase, a listed tax base is a tax rule, and "by hand" means through the page's writer

Three more cases of one witness counted as two:

- **A summary that cites a primary is not a read of it** (gap 5's U8, b9-1). The pilot told Briggsy two pa.gov
  documents backed Pennsylvania's home-sale rule, when what had been read was a grounded search's summary that cited
  them. The plan was corrected the same session. A search summary citing a primary is one more paraphrase: write "a
  search agreed, citing X" unless X itself was opened.
- **A sentence that lists a tax base is a tax rule** (the surtax build's whole-file review, b9-8, `072435e1`). The
  Settings row on the surtax said the income its line is measured on counts "money taken from retirement accounts
  (conversions to a Roth included)". That reads as counting a Roth withdrawal, and the list left out other taxed income
  such as alimony. Two Caddie rounds cleared it, because cold readers judge whether words are clear, not whether they
  are true to the law. The words lens checked the list against what AGI holds and caught it; the row now counts "the
  taxed part of Social Security and of money taken from retirement accounts (conversions to a Roth included),
  investment income, and any other taxed income". Check each item of such a list against the form's line ("the taxed
  part of"), the way a fixture is checked.
- **An equality oracle "by hand" built with the code's own spread** (the one-time what-if build's whole-file review,
  b9-11, `bd3586c0`, the testing lens). Stop condition 1 says a what-if's inputs equal the plan's with the item
  re-dated by hand. It was tested for a gift only, and its expected draft was built with the arm's own
  `{ ...item, year }`, so a moved sale's kept amount ×1.3 and a moved gift losing its heir both passed all 662 lever
  tests. The expected draft is now built through the Income page's own writers (`buildSale`, `buildOneTime`), the path
  a household's own re-dating takes. This is the 2026-10-27 extension's property-test case (an oracle that calls the
  function under test) at the size of a whole draft: "by hand" means through the page's writer, never the code under
  test's own expression.

## Extended (2026-12-07): a search summary's claim about how a publisher computed a figure is refuted or kept by the publisher's own outputs

Gap 6's U5 step (2) (b9-13): October 2025's CPI-U was never published, and a grounded search summary said agencies
"interpolated" the missing month. Run against CMS's printed Medicare surcharge tables, every interpolation (September,
November, their mean, their geometric mean) misprints two of 2027's lines by $1,000; only the eleven-month mean with a
four-place factor reprints all 32 (insight 098's 2026-12-07 extension has the figures). What it adds: a summary's
account of HOW a publisher computed something is a paraphrase with no arithmetic behind it. Test it against the
publisher's own outputs before building on it.

## Extended (2026-12-15, gap 9's U11 round 1): a recount that takes its inputs from the code it checks shares the code's blind spot, and a seat's clean bill is a claim

The engine seat that recounted three unreviewed engine commits (`73f5bce12`, `8d59995d5`, `0c44ab27c`) on 47 households
reported one low finding. Its adversary was told to treat "everything else held" as a claim. It found that the recount
took each future's run-out year and the plan's terms from the engine, so a misaligned array or a wrong cuttable figure
would pass on both sides. It then replayed 2,000 futures one at a time from the ledger, with the plan's figures worked
by hand from the budget lines, on three more households (`b9-104-u11\engine-rule\adversary\verdicts.txt`). Every count
agreed, and the clean bill then rested on two independent paths.

What it adds: this insight's axis question applies to a recount as much as to a fixture. Ask which inputs an
independent check read from the thing under test; along those inputs it is one witness. Brief the adversary on the
reviewer's covered list as well as its findings, and have it state what the reviewer's recount read.

## Extended (2026-12-19, b9-140 and b9-142): a hand oracle can be a shortcut that agrees at one rate, and a hand figure can be the wrong side

- **The shortcut** (`1f4a08130`). Five tests worked the 2028 Medicare surcharge line by growing the ROUNDED 2026 line by
  the price rate. At the old 3.2% that landed on the law's answer, so the tests looked independent and right. At 2.41% it
  gives $228,000 for a couple. The law's own form gives $230,000: index the 2018 base of $85,000, round once, then double.
  The engine already used the law's form (insight 098's 2026-12-07 extension). The five oracles were moved to it.
- **The hand figure was wrong** (`452483bf7`). A test's hand figure for a 2051 medical cost read $10,213 and the engine
  $10,140. The published path has three steps over prices (1.7% a year to 2035, 2.3% to 2050, 1.4% after), and the hand
  work had stopped at two. The engine was right.

What it adds: agreement at today's constant does not show that a hand method is the rule. Work it at a second rate, or
write it in the law's own order (what is indexed, from which year, rounded when). And when the two sides differ, find the
missing step before changing either: neither the engine nor the hand figure is right by default.
