---
title: A doc cleanup re-authored "from the ledger" proves coherence, not currency — it cannot catch facts that drifted in the code
date: 2026-06-19
phase: P2 (Act 2 — Where You Stand)
modules: [README.md, docs/roadmap.md, scripts/verify-doc-stats.ts]
tags: [docs, drift, test-count, single-source, verify-gate, coherence-vs-currency, cold-read, summary-surface, spec-drift, reachability-claim, filing-list, verify-against-code, comment-paraphrase, record-folder, inherited-conclusion, direction-bullet, rosy-twin, two-producers, plan-case-list, tier-ladder, gloomy-in-every-case, never-understates, step-down, basis-reset, fixed-nominal, real-dollar, survivor, home-sale, independent-verifier, income-overcount, aca-floor, fpl-floor, eligibility-floor, marketplace-credit, ptc, both-edges, cliff, non-monotone, yearly-yield, high-leans, conservative-choice, plan-word-list, verbatim-list, quoted-copy, copy-ts-at-commit, caddie-round-reword, go-live-date, amendment-note, ship-date, commit-date, copied-date, build-2, builder-docs, cited-source, behaviour-not-symbol, fact-check-rounds, docs-refute, survivor-year, methodology-seat, paper-rounds, cold-reader, fact-check-before-build, checker-rewrite, changed-lines, docs-pass, example-without-setting, no-break-space]
---

## Problem

Weeks after an extensive doc restructure (M2–M6: "re-author present-tense from the ledger"), a 5-agent cold-read of the *fresh* root README found four accuracy bugs immediately:
1. **Stale stat** — "942 tests across 44 files" vs a live 962/45 (and the same number stale in `roadmap.md`).
2. **Summary conflation** — "25 tax/health constants verified against IRS/CMS/HHS/eCFR/**SEC**": SEC has **0** citations in `src/engine/constants/` (SEC EDGAR backs the fund-blend in `tickerBlend.ts`, a *separate* dataset); **SSA** is the heaviest non-IRS source and was *omitted*. The count `25` matched no boundary in code.
3. **Present-tense overclaim** — "mandatory encrypted export **is** the survivor's backstop": the crypto primitives are built+tested, but no UI surface invokes them and the first-Save ceremony (U8) is not-started.
4. **Wrong pointer** — "the confidence-band viz is next" when the roadmap says R40 is the next build.

## Root Cause

A doc refactor authored *from the requirements ledger* audits **narrative coherence** (voice, structure, story), never **empirical currency**. It runs no suite and greps no `src/`, so three failure modes pass straight through it: (a) facts that **drift after** the rewrite (tests added, next-build reordered); (b) **summary-surface conflation**, where a compressed front-door fuses two independently-true facts into a false composite (SEC EDGAR is real — for the fund blend, not these constants); (c) **present-tense-from-the-ledger**, which renders unbuilt *intent* as shipped *capability*. The stat also lived on two surfaces with no guard — so they diverged, violating the engine's own "a number is never re-typed" constants discipline, from which the docs were silently exempt.

## Fix

Corrected all four against source. Shipped `scripts/verify-doc-stats.ts` (`pnpm verify:doc-stats`): a drift gate that extracts each tracked surface's "NNN tests across NN files" claim and asserts it matches the **live suite**. Truth source is vitest's **own collection** (`vitest list`), not a glob — a `src/**` glob *undercounts* (misses `scripts/__tests__/**`), so a glob guard would falsely flag the correct count as stale. A missing claim **fails** (a reworded claim that silently stops being checked is the vacuous-guard trap).

## Key Insight

**A documentation cleanup and a cold-read-against-source audit different axes — coherence vs. currency — and a clean pass on one is no evidence for the other.** Re-authoring docs from a design ledger makes them well-told and self-consistent; it does nothing to make them *true against the running code today*. Any fact a doc shares with the code (counts, what's-built, agency attribution, what's-next) needs a drift gate or it WILL stale — and the most compressed surface (the root README) is where independently-true facts fuse into composite falsehoods. Mirrors externally-derived fixtures (DND 012): a value the engine computes against its own formula proves typing, not correctness; a doc authored from the ledger proves coherence, not correctness-against-reality.

## Also Applies To

- Any duplicated stat/figure across surfaces (README ↔ roadmap ↔ CLAUDE.md) — single-source it or gate it.
- "How it works" prose written in present tense while features are still planned — signpost intent vs. shipped (the mermaid solver/REC nodes, the thesis beats).
- Mechanical-step / fixture hypotheses obsoleted by later work ([[041-a-plans-mechanical-step-is-a-hypothesis-obsoleted-by-a-later-decision-in-the-same-effort]]); verifying a gate's target when writing it ([[033-verify-a-gates-target-when-writing-the-gate-not-when-clearing-it]]).

## Extended (2026-10-31) — drafting from a spec inherits the spec's stale sentences

U11 (b9-8) drafted every doc for the pay check from its spec. Six careful lanes copied R1's "Medicare excepted" and
KTD22's reachability claim into four docs, and both were already false: KTD1 and KTD22's "only dev plants and engine
tests reach a W-absent run" went false the day Phase B ruling 17 made `buildDateInput` carry W only once it is
answered, so the walk's provisional strip runs W-absent before the W step — three lanes found that from the code;
the spec was never re-read. An adversarial verify against the CODE returned 70 findings, 35 of them "wrong", and 0
were rejected on re-check ([[017]]'s extension has the fix pass's own 11). The plan's "file these new entries" list
was a hypothesis too: one of seven was already filed and a second half covered; the scout read entry BODIES, not
headings, before any lane filed.

**Rules:** a docs unit budgets draft → verify against the code → fix → verify the fix. A spec sentence about
reachability ("only X reaches Y") is a claim about every caller: when a carriage rule changes, grep the plan for
"only … reach". A plan's filing list is checked against the register's bodies before anything is filed.

## Extended (2026-11-23): the same inheritance runs through code comments and record folders

**A code comment that paraphrases the plan inherits the plan's mechanism, right or wrong.** Build 2's KTD4 said "a
half-cent tie can print a cent above the float", and the sentence went into `taxOverlay.ts`, though the rounding leaf
it cites rounds a tie down. Seven Phase A review lenses caught it in the code (b9-1). Fixing the comment alone would
have left the plan to re-seed it into U12, so the plan was fixed too. This is [[087]]'s comment channel, with [[146]]'s
grain.

**A docs unit drafted from the record folder inherits the record's conclusions, wrong ones included.** The
frames-outside build's U5 (b9-8) copied b9-7's cause for SHOWCASE's lower doors (DPR; the real cause is `.result`
centering a short frame, [[123]]'s extension on a gap named by the wrong axis) and widened U1's four-frame read-only reading into "every frame
it lowers is already outside or routed". The review's docs lens and three verifiers caught both, plus the unit's own
"worst tall frame" claim (the widest plants read 857.9 and 854.0 px, not 841.5).

**The rule, all three channels:** a spec, a plan's KTD and a record folder are each a draft of the truth. A doc or a
comment written from one is verified against the code and the measurements before it ships, and a wrong sentence is
fixed at its source as well as at the copy.

## Extended (2026-11-27): a direction bullet written from the plan's case list misses the case only the code holds

Gap 4's U11 (b9-17, `969ab33a`) filed the line half's accepted leans as one register entry, *Gap 4's line half leans
harsh in three rare places its plan accepted*, with the Direction "Gloomy in every case". Each case came from the plan
(`docs/plans/features/spending-line-repeat-and-rate-build-spec.md`: KTD4, KTD5, Scope Boundaries), and the plan called
each one harsh. KTD5's case: on a survivor's working year, the part of W held whole is S (never more than W), read
from what the budget charges at k = 0. A sticky repeat that is on in year 0 sits in S at its full amount while W counts it at amount ÷ N, so
more of W is held whole: harsh.

The line half's review (round 1, `4cd23dc8`; its docs lens read U11's docs against the code) found the twin. W's
quote counts a repeat at amount ÷ N whenever it starts inside its first cycle, years 0 to N − 1 (`workingYearQuote`,
`src/intake/workingYearQuote.ts`). S reads only year 0 (`typedStickyAtYearZero`, `src/engine/simulate.ts`). A repeat
that starts in year 2 is in W and missing from S, so on a survivor's working year its share is scaled down by the
survivor ratio instead of held whole: rosy. The direction set the tier. The register's tier ladder sends any entry with
a rosy case to Tier 0 (step 3); "gloomy in every case" had filed it at Tier 1 (step 6). The review moved it to Tier 0,
retitled *Gap 4's line half: four rare places where a repeat or a rate is counted off from what the household said*,
with the Direction "Either".

**The rule:** a direction claim about a rule that two producers read (here intake's W quote and the engine's held
share) is checked against each producer's own list of what it counts, not against the case the plan named. The plan
named the case both producers count. The rosy one was a line one producer counts and the other doesn't. Before writing
"in every case", list what each side counts and walk the lines only one side holds: there the gap can run the other
way. This is the same channel as the extensions above. A doc written from the plan inherits what the plan left out,
not only what it got wrong.

## Extended (2026-11-29, gap 5's U12 verifier): "never understates" fails where a fixed past figure meets a real-dollar one

Gap 5's plan, its constant's note and U12's first draft (b9-4) all said that leaving out the reset of the late spouse's
half of a home's basis "overstates a survivor's taxed gain, never understates it". The draft added that a home worth
less at the death than was paid would step down, "a case those figures cannot reach". The independent verifier showed
the code reaches it. The price paid is a fixed past figure, and intake allows it above the sale amount; the home's
value at a death is the sale amount at that year's prices. So a recent purchase and an early death step the half DOWN:
paid $1.25M, worth $1.2M at the death, sold at a deflator of 1.7, the engine counts $540,000 of gain where the law
counts $565,000. That is rosy, so Tier 0, not Tier 1 (`5f27fef1` filed it so and corrected the plan; the constant's
note in `tax.ts` waits for the next engine commit). The verifier also caught the draft's own prescription (half the
sale amount in today's dollars) as rosy; the entry carries each death year's deflator instead.

What it adds: a direction claim carried from the plan into a doc is checked against the code's own inputs, as above.
Before writing "never understates", put the rule's fixed-nominal input against its real-dollar input at the event's
date, and walk the case where the fixed one is larger.

## Extended (2026-12-03, the yearly yield build's U7 verifier): drafting from the plan's "As built" lines missed the marketplace credit's floor and quoted words a later round had rewritten

The yearly yield build's U7 (b9-8, `543bd645`) drafted the docs and the register from the plan's "As built" lines
(`docs/plans/features/yearly-yield-build-spec.md`). The independent verifier (xhigh) read every new sentence against
the code and caught two kinds of error from that one setup.

**An income over-count filed "gloomy" misses the marketplace credit's floor.** The draft filed the yield's five high
leans as one entry, gloomy, at Tier 1 (*The yearly yield reads income or tax high in five places…*): dollars drawn at
the year's top still pay a year's yield, a basis past its value never books a loss, the tool taxes Treasury interest
that NC and PA exempt, REIT and foreign-tax relief are left out, and a target-date fund's cash reads at the bond rate.
Each reads income or tax high, and more income or tax costs the household more, so gloomy looked safe. The plan's R20
measure had also found the drawn-dollar lean gloomy on every sampled path it moved (0 rosy of 2,613).

The verifier read the Direction against the code. Three of the five (the drawn-dollar yield, the basis past its value,
the target-date cash) overstate the year's income, and the marketplace credit is 0 below 100% of the poverty line
(`slidingScalePtc` in `src/engine/healthOverlay.ts` returns 0 under `eligibilityFloorFplFraction`, 1.0; for a couple
that line is $21,150 in `src/engine/constants/health.ts`). So an overstated income can lift a year before Medicare over
that line and start a credit the truth would not give: rosy. The build had already measured the mechanism with the real
yield, in its U4 crown re-read: the yield lifted `health`'s `taxable-first:0` from ACA income $11,000 to $28,000 and cut
its net premium from $19,200 to $2,979. The entry went to Tier 0 with the Direction "Either" (`543bd645`), by the same
tier-ladder step 3 as the 11-27 and 11-29 cases above; the 0 of 2,613 could not hold it at Tier 1, since "unmeasured"
never lowers it.

What it adds, as this file's third direction case: "more income costs more" holds across most of the marketplace's
range and breaks at its floor. The engine charges the full premium below the line on purpose (`healthOverlay.ts` calls
a 0 credit there the conservative direction), and that is what makes an income error that crosses the line upward read
rosy. The credit has two edges and they point opposite ways: at the floor an over-count is rosy and an under-count
gloomy; at current law's 400% cliff an over-count is gloomy and an under-count rosy. Before writing a direction for any
income error that reaches a year on the marketplace, walk both edges, never the cliff alone. The mirror entry, *The
yearly yield reads low in a few places…*, carries the same walk: its "rosy" items read gloomy where an under-count drops
a year under the floor (its tier holds at Tier 0).

## Extended (2026-12-10, b9-71, build 2's U12, `a62824138`): a date copied from a plan's amendment note is the day the note was written, not the day the code landed

Build 2's go-live was built in the tree on 2026-11-05 and committed on 11-08 (`a9cacf222`, author and commit date both
11-08). The plan's "Amended at the go-live, 2026-11-05" notes are right as a record of when each amendment was written.
Six live sentences, in `docs/product.md`, `docs/architecture.md`, the accumulation decision record and the register,
had copied that date as the day the build went live, against the roadmap's 11-08. The commit's own date settled it,
and the plan's notes stayed as they were.

What it adds: a plan's dates belong to the plan's own story (when a note was written, when a decision was amended). A
doc that states when something shipped takes the date from the commit that shipped it, the same channel as the
extensions above: a sentence drafted from the plan inherits the plan's facts, and a date is one of them.

**A plan's "verbatim" word list holds the words as they were at its own unit, and a later round can rewrite them.**
U5's "As built" carries a list headed "U5's new words (verbatim)". U6's fix round (`31f20815`) had since rewritten three
of those strings, and U6's "As built" says so in prose only, without quoting the new words. The draft quoted all three
from U5's list:

- the working-year question's help, "from money you don’t enter as an account in this tool" (the bullet U7 added to
  *Investment income is asked only of whoever still works…*). The shipped words say "won’t", in `workInvestmentInclude`,
  which replaced `workInvestmentHelp` (`src/ui/copy.ts`).
- the estimate line, "This counts an estimate of what … brokerage account pays…" (the new Tier 3 entry *Tax Strategies'
  Winner card ranks on the estimated yield and never says so…*). The shipped line is "This counts an estimate that …
  brokerage account … pays about $… a year in interest and dividends at today’s balance…" (`yieldEstimateLine`).
- the header of Cash Flows' Income drill, "Interest and dividends counted for tax" (the glossary's *Yearly yield*). It
  shipped as "Interest and dividends kept in the account (counted for tax)" (`cashFlowsYieldTaxed`).

The verifier caught each one against `copy.ts`, and all three were fixed before the commit. The first bullet had even
named the round that reworded it, "(`8abba14b`, its words reworked by U6's round `31f20815`)", in the same sentence as
the stale quote. This is [[087]]'s copy problem from the other end: the reword was clean, and the stale copy was made
after it, from the plan's frozen list.

What it adds: a plan's word list is a fourth channel beside the spec, the KTD and the record folder above, and the word
"verbatim" makes it look like the source. It is verbatim only at its own unit's commit. A screen's words have one home,
`src/ui/copy.ts`, and a later Caddie round rewrites them there and leaves the plan's list behind as history.

**The rule:** a doc that quotes what a screen says copies the string from `copy.ts` at the commit it ships on (grep the
key, or the words you mean to quote), never from a plan's word list or an earlier commit message. Knowing the words
moved is not enough, since the draft that named the rewriting round still quoted the old words. One word can be all
that changed ("don’t" to "won’t"), so read the string; never write it from memory.

## Extended (2026-12-15, gap 9's U10 docs, `cdfc6001b`): a builder's docs about the engine, every sentence with a cited source, were 19 of about 170 claims wrong on the first fact-check

U10's docs pass described gap 9 across six docs, and the writer cited a source for every sentence. The adversarial
fact-check (`b9-99-u10\docs-refute.md`, outside the repo) read every added sentence against the code and found 19
numbered faults in about 170 claims: 13 false, 4 rosy, 2 unsupported. Among them: "a cut never asks for less than the
essentials" (false in a survivor year, where the essential lines step down), "loans, medical, premiums and tax never
move" (the year's tax and premiums follow the draw), and "a plan event fires no cut and no raise in its own year".
Several repeated the plan's own loose words. The second round found 17 of the 19 fixed and 2 partly, and three new
faults in the corrections themselves; it also found "the one exception" in the plan's R5p and in `spendingRule.ts`'s
own header, where there are two.

What it adds: a source cited beside a sentence proves the writer looked at that symbol, not that the sentence describes
what it does. Check a sentence about the engine against the code's behaviour on every branch, and run the fact-check in
rounds, each on the changed lines, until a round finds nothing.

## Extended (2026-12-15, gap 9's U9 methodology seat, b9-98, and U11's docs passes, b9-105 and b9-106): words about the engine go to a fact-checker before the build, the checker's own rewrite is a draft, and each docs pass still earns its check

- **Before the build.** The pilot's first draft of Settings, Methodology (`588443c19`), each figure "checked against
  the record" by its own author, failed 27 of its 46 lines under an adversarial fact-check against the engine and the
  record: two raise directions wrong, a "never less than what has to hold" that is false once one of you is on your
  own, and an earlier B9 rule's cut count set beside RightCapital's name. A cold reader beside it found what no
  fact-check sees: "95.94% to 14.09%" read as "what we would have without the rule". Three paper rounds (27 of 46, 11
  of 57, 6 of the 40 changed lines) cost no code, and the builder then changed no word (the plan's "U9 as built, part
  B"; `b9-98-u9\seat-refute.md`, `-v2`, `-v3`, `seat-read-cold.md`, `-v2`, outside the repo).
- **The checker's rewrite.** Most of the second form's 11 failures were sentences new to the rewrite, and one, the 750
  futures' population, came from the refuter's own first-pass fix. The third pass found the rewrite's tie of the 750 to
  "B9 cuts more often" backwards: in 663 of the 750 the rule spent more at the first difference
  (`seat-refute-v2.md`, `-v3`). Re-check only the changed lines each round, with the changes file as the list, until a
  round finds nothing rosier (insight 105, applied to a verifier's own words).
- **Each docs pass.** U11's docs fact-checks filed 12 findings on round 1's docs (`08789a6a5`), ten of them false
  sentences or omissions, and 4 false sentences of 99 on round 2's (`17e38044c`; `b9-105-u11\r2\docs\`,
  `r3\docs\`). Round 2's four were one kind each: an example figure quoted without the triggers that make it, a "says
  X" true on one branch of the row (an age past, but not a size of 0), a grade cited from a report that grades only one
  of the two items, and a plain space where the app prints a no-break one.

What it adds: words about the engine get an adversarial fact-check, with the engine and the record as its sources, and
a cold reader beside it, before the build. Each round checks only what changed, the checker's own rewrites included,
and every docs pass gets its own check.
