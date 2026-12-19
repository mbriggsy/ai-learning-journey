---
title: "A ratified MECHANISM is still a premise: the primary's own table outranks the council's guessed scaling (and only per-figure verbatim consumption survives a formula reset)"
date: 2026-07-19
phase: Act 4 (solver & recommendation)
modules: []
tags: [council, ratified-mechanism, premise, primary-source, part-d, irmaa, formula-reset, verbatim-table, probe-at-quoted-figure, clerk, proxy, rounded-table, fingerprint, interval-per-cell, round-after, compounded-rounded-line, statute-form, irmaa-lines, missing-month, cpi-u, october-2025, eleven-month-mean, four-place-factor, downstream-table, reprint-every-cell, arithmetic-figure, branch-assumed, budget-fixed-costs, survivor-limit, price-rate, trustees-report, second-table, table-ii-d1, implied-rate, test-fences-the-answer]
---

# 098 — A ratified MECHANISM is still a premise: the primary's own table outranks the council's guessed scaling (and only per-figure verbatim consumption survives a formula reset)

## Problem

**Context (the Part D sourcing pass, 2026-07-19).** The trend council (wf_c673339e-257) ratified
the Part D surcharge arm as "its OWN IRA-2022 6%-capped path **tied to the Part D base
premium**" — a plausible mechanism mirroring the Part B design (surcharge ∝ base via the
cost-share identity, which the primary CONFIRMS for Part B to ≤0.2% across V.E3). The primary
falsified it for Part D: across the 2030 §11201 formula reset the per-tier add-ons jump by
DIFFERENT ratios (tier 1 ≈ 3.57×, tier 5 ≈ 2.46×) while the base premium jumps 1.77× — no
scalar scale, and no derivation off the base, can reproduce Table V.E4's own rows.

## Root Cause

**The insight-074 tail, extended one level:** 074 said a council-ratified premise about ENGINE
BEHAVIOR is still a premise. This is the same law one level up — a ratified premise about the
SOURCE's OWN STRUCTURE (how a table's rows relate) is still a premise, verifiable only by the
table itself. A council can settle the decision arms; it cannot settle what a primary prints.

## Fix

The implementation shipped V.E4 VERBATIM per tier (the scales interface went per-tier so the
scalar shape is structurally unrepresentable), with the mechanism correction recorded as a
dated note in the build spec and the council log's action cell — the ARM (source-it) stood;
only the guessed mechanics moved.

## Key Insight

**Rules:**
1. **When a council ratifies "derive Y from X via mechanism M," the build's first act is to
   check M against the primary's own printed values for Y** — the identity either reproduces
   the table (Part B: derived vs V.E3 ≤ 0.2% → derivation sanctioned, table = cross-check) or
   it doesn't (Part D: divergent per-tier ratios → consume the table verbatim, mechanism
   corrected on the record). Never ship the ratified mechanism unchecked because ratification
   felt like verification.
2. **A statutory formula RESET (a cap lapsing, a base-percentage redefinition) breaks every
   proportionality assumption across its boundary.** Fit no single rate, ratio, or scaling
   across such a boundary; the reset year's values are DATA. (The sibling of insight 022's
   frozen-base trap — there the formula's base diverged from the sibling figure; here the
   formula itself is replaced mid-table.)
3. **Record mechanism corrections as dated notes at BOTH decision homes** (the build spec's
   stamp + the council log's action cell) so the next reader sees the ruling's arm honored and
   the mechanics superseded — never a silent divergence from a ratified text.

## Also Applies To

**Also applies to:** any constants family where a council/plan names a derivation shape before
the primary is fully transcribed; tax provisions with scheduled formula changes (the IRMAA
top-tier 2028 re-index; bracket-methodology changes); any "scale the old table forward" refresh.

## Extended (2026-11-23): a council's own figure is a premise too, so probe the engine at the quoted figure

The same law reaches past a source's structure to a council's working numbers. In the 2026-09-26 trim clause's
council, a proxy figure read as honest to all eight machine seats; the clerk's first engine run at the quoted figure
showed it off by about 2×. Every seat had argued the clause's words from a number nobody had run. A council can settle
the words; only the engine can settle the figure they describe. Run the engine at the figure a draft quotes before the
words are debated ([[163]] makes the same point for a walk seat's or an adversary's figure).

## Extended (2026-12-07): a rounded table is a fingerprint of its formula, so test the projected form against every cell

Gap 6's U5 step (1) (b9-12, `6fb4d21`) read CMS's 2027 Medicare surcharge table at the primary. The engine grew each
year's line from last year's rounded line: round₁₀₀₀(the pinned 2026 line × one growth factor). CMS rounds each line to
$1,000, so each printed cell confines the factor to an interval, and the intervals must overlap. They do not: tier 1
($109,000 → $112,000) needs a factor under 1.032110, and tier 3 ($171,000 → $177,000) needs one at or above 1.032164.
No single factor prints both, so the table alone refuted the engine's form. Indexing the 2019 statutory amounts instead
fits all four tiers with one ratio, and 42 U.S.C. 1395r(i)(5) says exactly that: index the base, round after. The
engine's bill-2027 tier-3 line was $176,000 against the printed $177,000. A 2026-09-26 ruling had reduced both tier
classes to one form ("round1000(pinned × index(Y − 1))") without testing that reduction against a published table.

**What it adds:** rounding does not hide a formula; it fingerprints it. Before trusting a projected form, run it against
every cell of the newest published table. Each rounded cell gives an interval for the form's parameter, and a form whose
intervals do not overlap is wrong, however well it reads.

## Extended (2026-12-07): a missing month in a primary input is settled by the publisher's own downstream table, never by a fill that looks reasonable

Step (2) (b9-13, `6d0de62`) built the statute's form, which needs the 12-month CPI-U average ending August 2026. BLS
never published October 2025 ("Data unavailable due to the 2025 lapse in appropriations"), so that window has eleven
months. Each plausible fill was run through CMS's eight printed tables (2020 to 2027, 32 lines). Filling October from
September, November, their mean or their geometric mean prints 2027's tiers 3 and 4 at $176,000 / $211,000, where CMS
printed $177,000 / $212,000. The eleven-month mean at full precision (factor 1.3224328) lands $0.30 over a rounding edge
and prints tier 2 at $142,000, where CMS printed $141,000. Only the eleven-month mean with the factor carried to four
places (1.3224) reprints all 32. A grounded search summary had said agencies "interpolated" the month; the arithmetic
refuted it (insight 137's 2026-12-07 extension).

**What it adds:** when a primary input has a hole, the publisher's own printed outputs say how it was filled. List the
candidate fills, run each through every published table, and keep only the one that reprints every cell. A fill that
looks reasonable is a guess.

## Extended (2026-12-15, gap 9's fact 4, `d25fe9512`): an arithmetic figure in a ruling holds only on the branch the arithmetic assumed

The R5e bounds council left "about 64%" (0.85 × 0.75) as a survivor's lower limit against the couple's spending,
flagged as not run. Run on seven seeds it is 63.7% with no budget, and 69.1% and 74.5% on the two with a budget,
because a budget's fixed costs do not step down at a death (`docs/decisions/spending-rule-measure.md`, "Fact 4's
dollars, measured"). The engine hands over three dollar amounts, and no string prints the percent.

What it adds: run a ruling's arithmetic figure on the seeds before any sentence carries it, and name the branch it
assumed.

## Extended (2026-12-19, b9-140, `1f4a08130`): a figure read off one table is checked against the same report's other tables before it is used

The engine ran prices at 3.2% a year to 2035. That was the CPI column of Table II.D1 in the Medicare Trustees' report, a
table that splits cost growth into parts. The same report contradicts it: its costs per person (Table V.D1) over the same
costs in constant dollars (Figure II.F2) give 2.46% for 2027, then about 2.4% a year. The Social Security Trustees' index
says the same (100.00 in 2026, 123.87 in 2035). The old rate put 2035's price level at 1.328 against 1.239. Medicare
premiums read too low in today's dollars (the rosy side) and frozen tax lines shrank too fast (the harsh side).

The right reading had been seen in July. The research packet called a 2.4% near-term rate a trap, on the strength of that
one table, and a test was written with an upper bound to keep it out. The fence stood for five months.

What it adds: "read it at the primary" is not enough when the primary prints the quantity more than once. Find a second
place in the same report that implies the figure and work it out. Do that above all before writing a test that calls the
other reading a trap: such a test defends the mistake from everyone who finds it later.
