---
title: A filed prescription does not inherit the trust of its diagnosis — audit the fix, not just the finding
date: 2026-07-27
phase: U17 — the S5 residue sweep (the pre-work before S6)
modules: [TODO.md, src/ui/styles/recommendation.css, src/ui/__tests__/recommendationSaveGesture.test.tsx, src/ui/devSeeds.ts, .claude/workflows/caddie.js]
tags: [process, queue, prescriptions, verification, mobile-first, mutation-testing, dev-seeds, insight-017, entry-premise, impossible-household, prescription-vs-negative, walk-refuter, retired-wordings, copyguard, plan-r-lines, x_t, the-pair, comparison-metric, example-sentence, standing-ban, pointer-arm, dead-pointer, counterAsk, working-route, income-without, calibration, process-clause, solver-bump, ledger-row, solverCodeVersion, pricingVersion, slot-contract, difference-of-medians, median-of-differences, health-line, render-gate, never-renders, filed-from-code, survivor-card, spendingBasisLine, steady, refuted-entry, twin-face, same-facts, compileBudget, budget-leave-out, out-of-pocket-medical, oopHelpKeyFor, setup-order, omission-comment, counted-twice, replaced-screen, act-6, for-u12, stale-findings, walk-findings, register-pass, read-only-seats, cut-not-filed, plan-index, impossibility-claim, research-summary, cannot-be-done, requested-step, measurement-first, KTD15, two-ways-in, run-through-producer, applyBundle, apply-hold, entry-argument, stated-reason, buys-nothing, measure-the-argument, council-ground, net-count, lower-count, in-every-case, medicaid, work-rule, stop-condition, reach, ruled-by-note, owner-note, reviewer-fix, code-review-finding, vault, only-copy, backup, restore, reload, rot, recovery-wrap, otherwise-go-on, blind-reader]
---

## Problem

The S5 residue was filed exactly as this repo's own law demands — "Unfinished Fixes must be
prescriptions, not diagnoses. Write the exact file, line, and change needed." Before working it, a
22-agent audit re-read every claim against source, each verdict adversarially refuted by a second
agent.

**Of 11 claims, ZERO were substantively false. SIX of eleven PRESCRIPTIONS were wrong.** Three were
wrong in ways that would have cost the session:

- **The date-route mutant's recipe would have gone RED on unmutated source.** It prescribed asserting
  `exposureForDraft` is never called on a date mount — but `IntakeApp.tsx:975` calls it
  unconditionally inside the hydrate effect, before the phase the arm names.
- **The phone-CLS fix named a tier that does not exist.** It prescribed "a `@media` bump on
  `.rec-save-slot` at the phone tier" in a **mobile-first** codebase whose only breakpoint is
  `@media (min-width: 68rem)`. The base rule *was* the phone; the repair had to run downward.
- **The Q7a rider's fix re-creates the absurdity its own producer exists to prevent.** Deriving the
  delta from ROUNDED endpoints prints "a difference of about $0" over a real $18,000 delta, and the
  prescribed test (`rendered_B − rendered_A === rendered_delta`) passes it vacuously, 0 === 0.

The same shape appeared in source comments. `devSeeds.ts` stated flatly that the aged surface's
arrived hero "is NOT coherently mintable" — true of the `datesplit` base it was written against
(lifestyle crown 10), false as the general claim it reads as. Measured through the real date search,
`dip` crowns lifestyle at **5**, so the plant the queue had filed as a shape problem is constructible
at aging depth 6.

## Root Cause

A correct diagnosis and its prescription are written in the same breath, by the same author, at the
moment of discovery — so the prescription arrives wearing the diagnosis's credibility. But they are
different claims with different evidence: the diagnosis is a report of something OBSERVED (a mutant
survived, a box grew 18.13px), while the prescription is a PREDICTION about code the author did not
run. Nothing tests it at filing time. It then sits in the queue accumulating the authority of age,
and the next reader — reasonably — treats the whole entry as one verified unit.

Two failure modes recur, and both are invisible to a re-read of the diagnosis:

1. **The prescription names a mechanism that does not exist at the destination** (a phone tier in a
   mobile-first sheet; an `it(` at a line holding an `expect`).
2. **The prescription is scoped to the instance it was discovered on, but is phrased universally**
   ("NOT coherently mintable" — for one base seed, stated for all).

## Fix

The sweep verified each prescription against source *before* executing it, then executed the
corrected version:

- The two surviving mutants got arms that were **planted, proven RED, and restored with Edit** —
  `git diff --stat src/ui/IntakeApp.tsx` empty afterward. The date-route arm carries its control in
  the same `it(` one variable apart, because the memo has five conjuncts and only one is under test.
- The phone reservation inverted to mobile-first (10rem base / 8rem at 68rem), **re-measured across
  the sub-laptop range first**: 390×844 is the governing width at 146.13px, and 320×844 is *shorter*
  (145.25px) — narrower is not monotonically taller. The phone then JOINED the fit reservation loop,
  so the fix is guarded rather than merely made.
- Three mis-cited pointers were corrected **with the strike recorded in place**, so the next reader
  knows the pointer moved instead of re-deriving the old one.
- The false source comment was corrected with the measured crown table beside it.

## Key Insight

**A prescription earns the same source-verification a diagnosis gets, and never inherits trust from
the correct diagnosis sitting above it.** "Prescriptions, not diagnoses" raises the bar on what gets
written down; it does not make what was written down true. Before executing a filed fix, re-read it
against source as if a stranger wrote it — specifically checking that every mechanism it names still
exists, and that any claim phrased universally was not discovered on a single instance.

The cheap tell for the second mode: **if a note says something is impossible, ask "impossible for
WHICH fixture?"** An impossibility claim scoped to one seed and phrased for all is how a
constructible artifact gets filed as a design problem for months.

## Also Applies To

Any long-lived work queue, any `⚑ FILED` note, any in-source comment that tells a future builder what
to do. It is the same class as insight 018 (grep the plan BODIES, headers lie) and insight 081 (a
re-derivation forks at the producer's first early return) — a statement that was true where it was
written, believed somewhere it is not. It also sharpens insight 086: when splitting or reordering,
re-point every consumer *and* re-check every note that described the old shape. And it is
insight 017 at build altitude — 017 found the same law inside a doc-review fold (even confirmed
prescriptions need source-verification before folding), this one inside a filed queue entry.

Insight 097's 2026-12-10 extension is the same law for words prescribed to fit a frame: the register's shorter
Pennsylvania aside still ran four lines on Comparisons, so prescribed words are measured in the live page like any
other candidate.

## Extended (2026-10-29, Phase B, b9-1) — a register entry's PREMISE is checked before its size is measured

The Tier 1 premium entry assumed a marketplace spouse beside a worker — a household the intake refuses outright
(`employerCoverageUnpriced`). The real shape, her share of the plan at work inside an ENTERED W, changed the remedy
from an engine step to words. A diagnosis inherits no more trust than its prescription does: before measuring an
entry's size, check the household it describes can exist in the code.

## Extended (2026-11-23, moved from TODO's distill list): check a prescription's formula against its own entry's NEGATIVE

A register entry can carry a prescription that breaks the binding NEGATIVE written beside it. Build 2's (B) prescribed
the working-year tax as tax(W + X) − tax(W), which charges $0 where Social Security alone is taxable; that broke the
entry's own NEGATIVE, and the plan's KTD1 added the T(0, ss) term before building. Before building a filed
prescription, run its formula through every case the entry's own NEGATIVE names.

## Extended (2026-11-23): a walk refuter's prescription is checked against the target's plan, the retired words and the comparison the defect was found with

Three build 2 walk fixes. Each diagnosis was right and each prescription broke something the refuter never read:
- **The target's own plan.** Walk 8's W8-R10 put dollars and a lean on the methodology row. Build 2's R14 holds that
  row static (no dollars, no direction word), because the row reads the live draft far above the seat (insight 035).
  The clash was resolved in the spec's "As built" and flagged for the walk (b9-4, U4). Before building a card's fix,
  grep the target row's or slot's plan for its R-lines and NEGATIVEs.
- **The retired words.** Walk 7's R1 refuter checked its sentence against every line on TM's screens and handed over
  "Your answer takes none of those shortfalls", a phrase council `wf_7fa86902-35c` had struck two walks earlier.
  copyGuard's retired-wordings sweep caught it only at build (b9-6, `d4c38295`, built instead in B's ruled clause). A
  refuter checks its fix against the page, not against the rulings that shaped the page. The chair's verify step owes a
  pass over the retired-wordings list before a refuter's words become a fix (`docs/landmines.md`, Copy and copyGuard).
- **The comparison the defect was found with.** Walk 6 measured the retype as this answer's credit against the honest
  answer's credit (the pair: $16,985 against $10,985, every year). The walk-7 round review's prescription silently
  switched to x_t (the credit minus the print at the quote), which matches the pair only in year 0, because the
  honest answer stays capped at its own year-0 print while pay rises. Four seats, three refuters and the plan's own
  research inherited it. Only council `wf_f74697d1-f2e`'s red team re-read the comparison: on A, $6,000 in 2033–2034
  where x_t said nothing; on TM, $11,000 where x_t said $762 (the typed-below rebuild spec's KD1).

**Rule:** before building a reviewer's or refuter's prescription, check it against three things it may not have read:
the target's plan (its R-lines and NEGATIVEs), the words a ruling retired, and the comparison the original
measurement made, written beside the new formula to confirm they are the same quantity.

## Extended (2026-12-07, gap 6's U9 first hold): a prescription's example sentence can break a standing ban, and its pointer can point at nothing

The register's *Calibration names a year past the marketplace limit and never says the plan's own conversion takes it
there…* (a Tier 0 hold from U9's walk, b9-cloud-18) prescribed its words by example: "Without its conversion, 2031’s
income would be about $72,800, under the limit: the conversion is what takes it over", and for the cost, "or a pointer
to Health Care's conversion card". The trace before the build (b9-cloud-19, `7183fef`) found both arms broken.

- **The example broke a ban.** It prints the year's income without the conversion, which the health sheet entry's
  ⚑ NEGATIVE and insight 162's 2026-12-03 extension ban: a reader subtracts it from the $83,876 limit and reads about
  $11,400 of room, while on `dip` the $34,000 conversion moves the year's marketplace income by $71,844, about 2.1
  times its size (its tax and the lost discount are paid from pre-tax draws that count as income too).
- **The pointer pointed at nothing.** Health Care prices the conversion block only for an all-retired (headline) answer
  (`counterAsk` in `src/ui/shell/Shell.tsx`), so on `dip`'s working route no page priced the ~$62,000 that year's
  conversion costs.

Built instead: the shipped Health Care shape ("without them, it would stay under"), and Calibration names the cost
itself. **What it adds:** a prescription's example words are new words like any other. Before building one, grep the
register's NEGATIVEs and the insights for the example's shape, and open the surface it points to on the seed's own
route.

## Extended (2026-12-08, b9-cloud-22's RMD rail): a prescription's process clauses (the bump, the ledger row, the gate) are checked against the standing rules too

The register's Tier 1 *The bracket-fill order's marketplace-limit rail gives a $0 draw ceiling when the RMD alone is
over the limit…* prescribed its code fix well, and said to bump `SOLVER_CODE_VERSION` only if a crown moved. The
standing rules say otherwise. The bump discipline at the head of `src/engine/solver/solverCodeVersion.ts` bumps on any
change that can move "a SCORED overlay's pricing", and the ledger's rule (the pin in
`src/engine/__tests__/pricingVersion.test.ts`) says a scored pricing change bumps the solver AND appends a ledger row.
Both cover a change a real household can reach, whatever the dev seeds show. `ee1c7d9` followed the standing rules:
SOLVER 25 → 26 with ledger row v21, its commit message saying why it overrode the prescription.

**What it adds.** A prescription's process clauses are claims, like its code: the version bump, the ledger row, the
identity gate, the review. A clause that loosens a standing rule ("only if a crown moved") is wrong until the rule's own
home says so. Read the rule where it lives (the file's head, the test's pin) before following the clause.

## Extended (2026-12-08, b9-33's health line): a prescription can ask for a statistic the surface's own contract rules out

The rules line group's (i) in the register asked Probability's lifetime health premiums line to "name the difference"
between its two sides: about $35,000 on `healthnc`, ~$380,000 under current law against ~$345,000 under the bigger
discount. The line's contract, in its slot's comment in `src/ui/copy.ts` (`subsidyRegimeCostDelta`, council 2026-07-03),
is each side's own median, never a difference of two medians. The honest difference is the median of each future's own
paired difference, a different number that the readout does not carry. `3024288` built the half of (i) that fit (one
hedge: "could run ~$380,000", never "could run around ~$380,000") and recorded the difference in the register as a
negative: it needs a store-side read first.

**What it adds.** Before building the words a prescription asks for, read the contract of the slot they go in (its
comment, its council row). A prescription written from the screen ("the two figures differ by $35,000, say so") can ask
for a statistic the slot has already ruled out.

## Extended (2026-12-09, gap 4's U11, `f15f0c70`): an entry filed from a sentence's code checks first that the sentence renders for that household

U13 filed Tier 2 *The survivor card's spending-basis line quotes a monthly spend that holds no loan, and says nothing of
the loans…* from reading the line's code beside the other loan words, and prescribed "on top of your loan payments".
U11's register pass read the line's own gate before building on the entry. `spendingBasisLine`
(`src/ui/survivorLines.ts`) returns null unless the basis is `steady`. A retired year's loan sits inside spending and
shrinks each year in today's dollars, so on every plan with a loan the basis is not steady and the line never renders
(`mortgage` is pinned `steady: false` in `survivorSpendingBasisSeedGate.test.tsx`). Its figures also HOLD the loan, so
the prescribed words would have been false had it rendered. The entry was closed as refuted; the plan's KTD11 had said
the card prints no line there.

What it adds to the 2026-10-29 extension above (check the household can exist): check the sentence can exist for that
household. Words found by reading `copy.ts` or a composer are candidates, and the gate decides who reads them. Before
filing what a line says or leaves out, read its render gate for the household the finding names, or open that
household's seed and see the line.

## Extended (2026-12-10, b9-60's budget leave-out list, `20893002`): "the same facts" carried to an input's twin face is a claim that both faces compile alike

The register's Tier 0 *The budget view never says what to leave out…* prescribed, under the budget's intro, "the same
leave-out facts the spending help gives". The pilot built exactly that, with a comment saying out-of-pocket medical
needed no item because the readout says "carried automatically" where a figure was entered. The review's adversary
(finding 1, the one P1) read the two compiles. The one spending figure holds out-of-pocket medical inside it (its help
asks for everything, "the medical costs you pay out of pocket" included). A budget has the Out-of-pocket
medical card's figure added on top of its lines (`compileBudget`). Setup asks for the lines before that card, the
readout's "carried automatically" line shows only once the card's figure is entered, and the card's help then said those
costs "should already be inside your spending figure". So a budget household typed a medical line, then typed the
card's figure, and the cost counted twice (gloomy). Before the commit, the list gained a medical item that sends those
costs to the card, and the card's help gained budget twins (`copy.oopHelpBudget`, `copy.oopHelpWorkingBudget`, chosen by
`oopHelpKeyFor`).

What it adds: an instruction carried from one input face to its twin assumes both faces compile the same way. Before
trusting "the same facts", list what each face's compile does with every cost the instruction names or leaves unnamed,
in the order setup asks for them. And a comment that explains an omission by a state ("where one was entered") is a
prompt to read the other state, here the household that has not reached the card yet.

## Extended (2026-12-10, b9-71, build 2's U12, `20a4fa108`): findings filed against a screen do not outlive the screen

Build 2's reviews and its nine Caddie walks (2026-11-04 to 11-16) left about 35 findings in TODO "for U12". They were
written against the guided walk. Act 6 replaced that whole UI on 11-24, and U12 ran on 12-10. Before anything was
filed, four read-only seats checked each finding against today's tree, and the pilot spot-checked their citations in
source. 13 became new register entries, 10 were appended to the entry that already held them, and about a dozen were
cut: gone with the walk (the provisional strip, the edit behind the sheet, door 4's lifetime health figure), fixed by a
later round ((aj), (aq), (aw)(a)), or already filed ((t), (u), (v), (ax), (l)). Two walk drafts broke a standing rule
when read against today's entries: "name the raise" needs a cause the code does not hold, and "may not hold
Pennsylvania's income tax on your pay" infers the current state from the retirement state. The same pass found the
feature-plan index listing 14 of 35 plans.

What it adds: when the screen a finding was found on is replaced, its diagnosis is a hypothesis again, not only its
prescription (the 2026-10-29 extension's point, at the scale of a whole UI). Before filing a batch of findings that
outlived a rebuild, check each against today's tree and today's register: does its screen still exist, did a later round
fix it, does an entry already hold it, and do its drafted words break a rule written since.

## Extended (2026-12-11, gap 9's plan, b9-73 and b9-74): "that step cannot be done" in a research summary is a claim about the code, and it may not cancel a requested step unread

The council on gap 9 (`wf_1ab54062-e39`) and the plan request (in `4189a08e0`'s message) both asked for a measurement
before any fixture. b9-73's first draft built the engine first instead (its KTD15), because a research summary said a
measurement before the rule existed "cannot run the tax loop", where every budget seed lives. The session even filed a
lesson that the request's wider reading "would have forced a throwaway replay". b9-74's deepening helper opened
`simulate` and found the opposite: the entered run already runs the tax loop, and it can be read one future at a time
today (`buildDraws` is exported, a named future takes one path, ledger rows can be asked for). So the skip's
frequency, the drift from skips alone and each first rail crossing with the skip off were exact with no engine change.
KTD15 was reversed (`1e3ec25ed`: a new U12, the measurement, opens the build), and the filed lesson was wrong on its
facts.

What it adds: the Key Insight's "impossible for WHICH fixture?" also binds a research summary written for a plan. An
impossibility that would drop or reorder a step someone asked for is checked against the source before the plan leans
on it: open the function the summary says cannot do it, and look for the route (an exported helper, an option, a
one-path mode) that would. A helper's "cannot" is a report, the same as a builder's "all green" ([[157]]).

## Extended (2026-12-15, gap 9's U7, `fb427bd61`): a filed "two ways in" held one way the machinery already refuses

The plan's Minor faults filed two ways a what-if could reach Apply with a style that builds no rule. The second, a
what-if that takes the budget from a plan that holds a style, does not exist: `applyBundle` refuses a total typed over
a budget and a bundle that removes every line, each by name, so that way never reaches Apply. The guard went on the
one real way in (a kept what-if holding a rule, reopened on a plan with no budget and no hold figure), and the test
pins both refusals on `budgetguardrails` so the note cannot be filed again.

What it adds: before building a guard for a filed path, run the path through its producer.

## Extended (2026-12-16, the lower count's council, b9-111, `wf_b8b47c15-255`): an entry's argument for its fix is a claim too, so measure it before a council rules on it

The Tier 0 *Where the chosen spending rule lowers the count…* argued that the count could be printed because "a lower
count buys nothing, so there is no gain to read as free". Measured first, over 333 readings: the count was lower in 15,
every one had lost futures that spent above the plan first, and on `healthss` the typical future spent 3.1 to 3.5 times
the plan. The red team then broke the same ground from the other side. On `healthgap` at a typed 7% the lower count is a
net, 417 futures lost against 304 saved, and 718 of the 1,050 that last had a year under the plan, so odds were bought
with cuts there too. The council amended the rule on the one ground left: the line already told the direction, so it
must give the size (`docs/decisions/spending-rule-council-lower-count.md`).

What it adds: the prescription was right and its reason was false. A false reason travels: it would have become the
ruling's ground and been quoted for the next case. Turn the entry's "because" into something a run can refute, and hand
the council the result ([[163]]: measure before the council).

## Extended (2026-12-19): "in every case", "stop if" and "he ruled this" are claims too, so check each one before obeying it

- **"Gloomy in every case" was a claim about law nobody had read** (b9-112, `697c187e4`). The register's entry on the
  Medicaid the tool leaves out said its lean was gloomy in every case, and asked for a council first. A new federal work
  rule (Pub. L. 119-21 §71119, from January 1, 2027) could have made it rosy just above the poverty line. The statute and
  the agency's rule, read at the source, show it does not: a household there passes on its monthly income alone. The lean
  is "too high or exact, never too low". A count then found no year under the line in any of the 30 futures drawn
  across the dev seeds. (Over every future such years exist: 709 of `healthgap`'s 54,553 at 1.75 times its spending.) Nothing was left to argue, so no council sat. Measure the reach and read the primary before convening anyone.
- **A stop condition is a claim about reach** (b9-114, `19c68fb4e`). The after-run-out plan's Phase B said to stop and
  price the missing costs if any household the intake accepts runs out of money while someone still works. Three of the
  plan check's seats each ran one: `dateshort`'s couple with $150,000 saved runs out in 2033 and works through 2035.
  Obeyed, the build would have halted on an ordinary household, for work the same plan had put off. Its own R12 already
  said what such a row prints. Before a stop condition goes in a plan, try to trip it. If an ordinary household does,
  write what happens there instead.
- **A note that names a sentence's owner is a claim** (`6b2499d25`, undone by `f16c6be21`). The rewrite pass left seven
  long sentences alone because the notes beside them said Briggsy had ruled on the words. He had ruled on none of them.
  Keep the fact such a note protects, and look for the ruling itself (a dated quote of his) before treating the words as
  fixed.

What it adds: a line that stops work (a council first, a halt, a "do not touch") gets less checking than a fix, because
obeying it feels safe. It costs a build all the same. Ask what would make it false, and look.

## Extended (2027-01-02): a strong review's fixes are unproven too, and on a person's only copy they are read cold before they are built

A review of the vault found four real faults, and each was filed with an exact fix. Three blind readers of the plan built from
them proved three of the four unsafe or false (`b0f3461ff` built them otherwise):

- **Restoring a backup.** Keep a stored plan that the backup's key opens and this build can decode, "otherwise go on as now".
  A whole plan that only a newer build can decode fell under "otherwise" and would have been overwritten.
- **Saving a backup file.** Repair the disk first, then export. With the disk full or a key record missing the repair fails,
  and the one tab still holding the good plan gives no good file.
- **A changed key record.** Read it as another tab's restore and say to reload. Where the record had only rotted, the reload
  throws away its last good copy.

What it adds: each finding was right, and each fix failed in a state the finding was not about. On code that guards the only
copy of something, list every state the store can be in and walk the fix through each ([[232]]). Look hardest at "otherwise",
at "reload", and at any step that must succeed before the person gets the file.
