---
title: A copy line's meaning is set by what its state renders beside it — a fix to one line can contradict its neighbor, a true figure reads as a bug beside one it should resemble, a joiner attaches to whichever figure it follows, and a label keeps the contrast it was written for after the page drops it
date: 2026-11-23
phase: Build 2 (the surplus question) — U11's Caddie walks 4 to 9, and b9-10's 2026-09-27 price re-pin
modules: [src/ui/copy.ts, src/ui/FuckOffDate.tsx, src/intake/workingYearLeftOver.ts, src/intake/WorkingYearLeftOverQuestion.tsx]
tags: [copy-contract, co-rendered, same-state, sibling-line, label, contrast, joiner, rider, read-top-to-bottom, caddie, cold-read, calm-but-wrong, part-d, working-years, full-budget, fix-sentence, least-true-state, runner-up-note, tie-break, break-even, lifetime-total, refuter-wording, survival-claims, copyguard, lint-gap, whole-file-review, act-6, catastrophe-lexicon, mortality, death-year, survivor-line, engine-terms, household-terms, year-shift, home-sale, borrowed-phrase, direction, late-landing, additive-not-replace, gated-sentence, leave-out, reason-sentence, cross-surface, quoted-figure, paid-directly, own-plan, working-year-fork, same-commit, cold-read-bundle, one-household-per-bundle, cross-household, screenshots, spouse-seat, oopHelp, oopHelpKeyFor, workingCostEnteredPremiumLater, held-count, held-aggregate, loading-veil, landing-order, shared-worker, combined, stress-test, heldFor, heldCombinedFits, every-frame, first-frame, same-fact-other-unit, withdrawn-form, rule-constants, typed-start, trigger-multiple, help-line, default-choice, each-choice-chosen, holdCrossingWords, said-at-open, handed-fact, print-gate, in-flight-form, styleOnly, failed-run, reuse-across-pages, stale-reason, reason-for-absence, deleted-line, lost-owner, pronoun, kept-sentence, branch-states]
---

## Problem

Four copy defects, each in a sentence that was true and had passed its own tests, each misread because of a line
rendered beside it:

- **Two instructions to one household (b9-1, walk 4, 2026-11-08).** Walk 3's fix round reworded the check sentence's
  partial-saver line ("choose Some of it"). The moved line on the other side of the radios still offered its way out
  ("leave this as it is"). Each line was right alone; together they told one household two different things, and walk
  4 filed it as a blocker.
- **A true price read as a bug (b9-10, 2026-09-27).** After the 2030 reset the Part D surcharge prints at about 3×
  the figure beside it. Two seats called it "too big". The number was right.
- **A joiner that attaches to the wrong figure (the typed-below rider, walks 7 to 9).** The rider "plus any income tax
  on it" sat after "$11,000 less". After "less", a "plus" can fold the rider into the quote's side and read as
  shrinking the lean (the rider council's red team, conceded by six seats). Its replacement, "not including any
  difference…", is the price-tag idiom ("$X, not including tax"), and walk 8's readers still heard "ignores tax".
  Walk 9's ruled flip made it ", except for any difference between the two answers in income tax and Medicare's income
  surcharge" (`2f03a6caa`).
- **A label that kept a contrast the page dropped (walk 8's W8-R7, 2026-11-16).** `copy.bandPricesFullBudgetNote`
  ("This range prices your full budget — the same life the date above is measured against.") was written as the
  lifestyle side of a lifestyle-versus-essentials pair. No page that shows it shows the pair. On a date-route page
  whose note names a lower working-year figure, it was the page's only "budget", so it read as "every year at the full
  spending", which is false for the working years. The refuter confirmed it.

## Root Cause

Each line was written and checked against its own predicate and its own test. The reader meets the whole state at
once, and resolves each phrase against whatever sits beside it: an instruction against the other instruction, a
figure against the figure they expect it to resemble, a joiner against the figure it follows, a label against the
other figures on the page. No string test sees a neighbor, and a reword of one line never re-runs the reading of the
lines it shares a state with.

## Fix

- Walk 4's pair went to its fix round as a blocker, and b9-1 wrote the rule: after any copy edit to one line, read
  every line that state renders together, top to bottom.
- The Part D surcharge: the fix is the LABEL that explains why it differs (the reset), never the number.
- The rider: one rider on every comparison, read against every sentence form it ends ("less", "the same", "at
  most"). `RIDER` in `src/intake/__tests__/workingYearLeftOver.test.ts` pins its words by hand, and the same file reds
  if the old "not including any difference" comes back.
- The full-budget label: `FuckOffDate.tsx` now picks `slots.bandCountsWorkingYearsNote(...)` whenever the page carries
  a working-year figure, and keeps the old note only where the pair it was written for is the page's real contrast.

> **Out of date (corrected 2026-12-03):** `FuckOffDate.tsx` was deleted with the old answer page in Act 6 · RC4a
> (`7f56682e9`). The pick between the full-budget note and the working-year note now lives in `src/ui/fanNotes.ts`.

## Key Insight

**A line's meaning belongs to the state it renders in, not to the line alone.** Three checks follow:

- **After editing one line, read the whole state top to bottom**, every line that state shows, on every route that
  shows it. Two true lines can give one household two instructions.
- **When a page gains (or loses) a figure, re-read every label written for the old contrast.** A label means what its
  siblings make it mean; "full budget" means "as opposed to essentials" only where essentials are on the page.
- **Read a joiner against every sentence form it ends and every figure it can follow.** "Plus" after "less", "not
  including" read as "ignores": the joiner's meaning is set by the figure before it.

And when a figure is true but surprising beside its neighbor, explain the difference in the label. Changing the
number to look like the neighbor would be the calm-but-wrong fix.

## Also Applies To

- Insight 109's corollary (a refusal's wrapper is copy too, and only reading the assembled frame catches a mismatch)
  is this law for refusal frames; insight 140 is its scope-claim form (a later line cannot narrow a claim the reader
  finished).
- Insight 069's refuter point runs the other way: a referent supplied by the adjacent line is NOT a violation. The
  neighbor can rescue a line as well as break it, so judge either way off the rendered state, never the string.
- The workbench's facts page and year-by-year table: a label written for the walk ("your spending") reads differently
  beside the table's own columns.
- Any caption that reads the draft beside a headline that reads the answer (walk 9's W9-R7): the two lines describe
  different moments, and the pair is the defect.

## Extended (2026-11-25): a fix's own honesty sentence is a claim too, read it where it is least true

Act 6 milestone 2's whole-file review (b9-12, `a883c5e40`). Round 2 (workflow `wf_5786b0ac-c15`, over round 1's fix
code) found three sentences that round 1 wrote, or left standing beside its fixes, false in a state the fixer never
read:

- **The runner-up note.** Round 1 put a note under a runner-up whose printed figure beats Recommended
  (`slots.recRunnerUpAheadHere`), reusing `copy.recRunnerUpWhy`'s shipped reason: the recommended one "came out a
  little ahead more often across the futures we tested". The ranking (`selectCore` in `src/engine/solver/select.ts`)
  takes the odds first, then the goal's shrunk figure, and a tie in the top set goes to the conventional order. Nothing
  counts "more often", and on a tie-break crown the winner came out behind on both sets of futures. The note renders
  only when the runner-up looks better, so its false reason always sat beside the figure that argued against it.
  Two round-2 lenses found it, and all five refuter votes confirmed it.
- **Social Security's Summary hero.** Round 1's P0 fix (each bar totals its own years) leaves a strategy that runs
  out with "No lifetime total", and the hero still said "the most of these strategies". The refuters judged the
  wording older than the fix, which made the gap easier to see. `slots.claimsSummaryLine` now takes `partial` and says
  "the most of the strategies with a lifetime total here".
- **The no-break-even line.** Round 1's fix picked the leader from the last lead, and its own new test (running totals
  0, 0, 30,000 against 10,000, 20,000, 30,000) pinned `claimsNoBreakEvenLine`'s "stays ahead" through a final year
  where both print ~$30,000, while the same pair's yearly view said "About the same". `slots.claimsLevelByLine` is
  now the tied-year line.

The runner-up note's round-2 rewrite ("came out ahead or the two came out about even") then failed round 3
(`ff4e1c0d4`, P1, three of three refuters). On `?seed=borderline` with Leave more, the crown was won on the odds alone,
by 9 futures in 16,000 (0.6708125 against 0.67025 on the ranking set), while the runner-up left about $10,000 more on
both sets ($331,391 against $321,302 on the ranking set). Readers took "came out ahead" to mean the figure printed
beside it, so a steady $10,000 lead read as a quirk of one set of futures. One sentence was rewritten three times, and
each version was true somewhere and false in the state where it renders.

**What it adds:** a fix sentence gets the same check as the finding it answers. List every route and answer state it
renders in, and read it first where it is least true. For a note gated on a contradiction, that state is the gate
itself. And a test the fix writes can pin the false sentence, so read the test's expected words against its own
fixture.

## Extended (2026-11-25): a refuter's proposed wording is a draft, so run it through the copy laws before adopting it

Round 3 of the same review (b9-1, `ff4e1c0d4`). All three refuters at xhigh voted finding L1-2 (the runner-up note
above) real and P1. All three also said the hunter's fix, an odds clause gated on `gradeStatistic === 'survival'`, was
gated too narrowly, because every crown ranks the odds first. Their wordings split:

- Seat C proposed "there the recommended one had the better odds, or the same odds and a figure ahead or about even":
  a survival win or a survival tie for the crown, stated outright.
- Seat A proposed "strategies are ranked first on the odds the money lasts and only then on this figure … where the
  recommended one came out ahead or the two came out about even". That keeps the round-2 clause, and after "first on
  the odds" it reads as a win or a tie on them.
- Seat B said the hunter's wording broke a ruled law. `docs/decisions/survival-tie-tolerance.md`, "The known cost",
  point 2, says no copy may call or imply that the crown is safer, just as safe, or survival-equivalent, or that it won
  on survival. At tolerance 0 the crown's odds edge can be noise. `SURVIVAL_CLAIMS` in `src/ui/copyGuard.ts` (council
  `wf_6e72eca9-c20`) enforces that law. B linted three wordings against the guard, and all three passed, including
  "came out ahead on the odds the money lasts there", because the pattern `(ahead|better) on (survival|safety|odds)`
  missed "on THE odds". B went further: even "ranked first on the odds" can imply a survival win, so whether the odds
  key may be named at all is a council question. B proposed wording that names no winner on any key.

The guard catches seat C's sentence through "the same odds" (the `(same|identical|…) (odds|chances|safety)` pattern).
Its "had the better odds" passes on its own, and still passes in the current tree. The shipped fix states the ranking
rule in both sentences without saying which key decided this crown. `recRunnerUpAheadHere` now ends "the ranking reads
a separate set of futures and puts the odds the money lasts ahead of this figure, so a hair's difference in those odds,
or this figure as it reads there, can put it first." The pattern became `on (the\s+)?(survival|safety|odds)`, and
"There the recommended one came out ahead on the odds the money lasts." joined `SURVIVAL_MUST_CATCH` in
`src/ui/__tests__/copyGuard.test.ts`. The commit records the wording, which still names the odds as the rule's first
key, as the pilot's call, open to Briggsy's read.

**What it adds:** a refuter votes on the finding, and its wording is a draft prescription (insight 105, applied to
words). Agreement on "real, P1" says nothing about the sentence proposed with it. Here, two of three proposals would
have shipped a banned claim. Before adopting a fix sentence, check it against the project's ruled copy laws (the
decision records, not only the lint). The lint is a list of phrasings: it catches "the same odds" and passes "had the
better odds". When a paraphrase slips through, widen the pattern and pin that sample, as `ff4e1c0d4` did for "on the
odds".

## Extended (2026-11-29, gap 5's U11): a rule in the engine's mortality terms is translated before it becomes a sentence, and its year moves with it

U11 (b9-2, `d4faa717`) put the home sale's survivor case on the sale drawer's read-back. The plan's rule (KTD6) speaks
in the engine's terms, "the death year", so the sentence could not ship as "one of you died in 2028": the copy guard's
catastrophe lexicon (`CATASTROPHE_LEXICON` in `src/ui/copyGuard.ts`) sweeps every slot whose key names a survivor, and
it refused "died". The line reads "In a future where one of you is on your own by 2029, …", the copy's own idiom. The
year moved with the words: the first year on one's own is the year after the death.

What it adds: a sentence built from a plan's rule inherits the rule's vocabulary unless someone translates it. Put a
rule worded in the engine's terms (a death year, a horizon, a depletion index) into the household's calm terms before
it becomes copy, and check that every figure it carries still means the same thing in the new words. Here the year is
one later.

## Extended (2026-12-08, b9-34's Roth notes): a phrase borrowed from the line beside it carries that line's direction

b9-33 gave the Roth row's copay clause "so converting could look better than shown", the funding note's words one line
up. There they mark an upside the numbers leave out (paying the tax from taxable savings); on a cost the engine never
prices (help with copays and deductibles) the same words told the couple reality beats the screen (the b9-34 hunter,
both refuters; shipped in all eight notes, `c247961`, fixed in `eec53b9` to "could turn out worse than shown"). A test
now reds "better than shown" in any note naming the copay help. **What it adds:** before reusing a neighbour's phrase,
read which way the omission it follows runs, and pin the direction across every sibling variant.

## Extended (2026-12-08, b9-36's copay gate): a sentence gated on runs that land after its row draws adds to the caveat, never replaces it

The copay clause's D7 gate first swapped the clause for its opposite once the runs without a conversion landed, 0.4–1 s
after the row drew, with no busy flag: every tray open and every Refresh printed the clause and then reversed it. The
shipped form keeps the clause and adds what the tool knows after it (`8e7dde4`), so the row never says one thing and then
its opposite. Insight 196's 2026-12-07 extension is the walk's half of the same event (wait on the face's own words);
this is the product's. **What it adds:** where a line's words depend on work that finishes after the line is on screen,
the late words must be additive, or the reader sees the page contradict itself.

## Extended (2026-12-10, b9-59's working-year fork, `be5e80fd` then `77243895`): a leave-out added on one surface changes the reason on every surface that quotes the figure

One commit (`be5e80fd`) did two things. It added a leave-out to both spending helps ("Leave out the health-plan premium
for anyone not yet on Medicare too: it has its own question"), and it gave the W fork its reason a premium is usually
missing from the quote: "Health premiums taken out of a paycheck are usually missing from a spending figure, because
that money never reaches your bank account." The quote is the spending figure. Before the leave-out, only a premium
taken from pay was missing from it; after it, a premium paid directly was too, because the help had just told the
household to strip it. A worker who buys their own plan read the fork's reason as "not me" and could press "Yes" over a
figure the same commit had emptied of their premium (the review's adversary, finding 3). `77243895` gives both reasons:
"one taken from pay never reaches your bank account, and the spending question asks you to leave out one you pay
yourself."

**What it adds:** a leave-out changes what a figure holds, so every sentence that explains what the figure holds is now
about a different figure. When a build adds a leave-out on one surface, find each surface that quotes that figure and
re-derive its reasons in the same commit. Here the two lines sat in different drawers, so reading one state top to
bottom could not find the clash; the link is the figure, not the screen.

## Extended (2026-12-10, b9-66, the fresh spouse seat on `133af94dc`): a contradiction across two households is the bundle's, not the app's

The build's cold read handed one fresh seat five screenshots from three households: a retired couple on a budget, a
working couple and a retired couple with no budget. Asked for the most misleading sentence, it named a contradiction
between two of them: the retired help's "Premiums are added on top by the tool" (`copy.oopHelp`) against the working
couple's W drawer, "It adds that premium only once the last of you stops working"
(`slots.workingCostEnteredPremiumLater`). Each is right for its own household, and no household sees both: a working
household reads its own twin of the help (`oopHelpKeyFor`). The seat's real findings were inside single screens, and the
three that were this build's were built.

What it adds: this insight's law runs both ways. A line's meaning is set by the state it renders in, and a bundle that
puts two households' screens side by side builds a state no household sees. Give a cold reader one household per
bundle, or say on each screen whose it is; and before acting on a contradiction a reader finds across screens, check
that one household can see both lines.

## Extended (2026-12-10, b9-67, `e06e95f74`): a held aggregate is honest only beside the parts it ran with, and parts that land one by one change that at every landing

While a Stress Test Refresh runs, each bar keeps its last landed count under "Loading…" (the register's *Stress Test's
whole-file review leftovers…* (c)). The first fix kept Combined's held count whenever Combined's stresses were
unchanged, on the reasoning that each single bar beside it prints its own held size, so the held row is one earlier run,
whole. That is true for the first frame only. The lanes share one engine worker and the singles are asked first. On a
slider's Refresh from 20% to 40%, Social Security landed "40% less: 8 of 10" while Combined still showed the 20% run's
"3 of 10" until its own run, the last, came in. The truth at 40% was 2 of 10, so the held row read better than the
plan: the calm direction. Every unit test and the first browser look passed, because each read the frame right after
the press; the adversary seat found it. Combined's held count now leaves as soon as any bar beside it shows a size it
did not run (`heldCombinedFits` in `src/ui/workbench/useStress.ts`), and the hook's own test lands Social Security
alone and sees Combined's count leave.

What it adds: this insight's law holds over time as well as across a page. A figure held while new runs work is read
against whatever has landed beside it, and that changes at every landing. Write down the order in which the page's
parts really arrive (here one shared worker, the singles first, the aggregate last), and check the claim at each step of
that sequence, never only at its first frame. [[159]] is the store-side form: a state that matches at both ends says
nothing about the frames between.

## Extended (2026-12-15, gap 9's U10 fix round 2, row L-H4): when one form of a figure is withdrawn as false, its other forms on the page are false too

Round 2 dropped the Living drawer's "savings about 17% behind" gloss on a typed starting share, because the builder
knew it no longer held there, and left "That's more than 1.2 times it." beside it: the same fact in another unit
(1 ÷ 1.2 is about 17% behind). On a typed start the check is divided by the typed share over the plan's own, so with
5% typed on a plan that draws about 4.2% a cut waits for about 1.43 times, savings about 30% behind. One calm reader who
followed the drawer onto that state asked what replaced the 17%, and the chair confirmed it in `spendingRule.ts`
(`b9-103-u10-small-read\chair-merged.md`, L-H4).

What it adds: one figure can sit on a page in several units (a multiple, a percent behind, a dollar gap). When a new
parameter changes a rule, re-read every sentence that quotes the rule's constants; when one form is withdrawn as false,
find its other forms before the commit.

## Extended (2026-12-15, gap 9's U6, `2f9b64b14`): a choice's help line written on the default choice goes false on the others

The spending style's help said keeping pace with inflation "is how your plan runs now": true on every plan with no
style, false on `budgetguardrails`, where it sat above a chosen Guardrails. The same review found that a hold crossing
made by an edit elsewhere showed nothing until Save, because the drawer refuses the crossing only there; the drawer
now says it at open too (`holdCrossingWords`, `src/ui/screens/profile/drawers/expensesFields.ts`).

What it adds: read a choice's help with each choice chosen. A state the household would meet only at Save is said
where they first meet it.

## Extended (2026-12-15, gap 9's U7 style-only line, `c8bc3b312`): a fact handed from one page to another leaves its print gate behind

Probability words the style-only pair in its difference cell only once both sides' readings have landed, so its
"not worked out" form never meets a reading in flight. Handed as a fact (`ProbabilityView.styleOnly`) to Comparisons and
Retirement Details, which draw as soon as their own table rows land, the same fact can print before the rule's reading
does; the build gave the tabs an in-flight form ("still being worked out"). The review then found the mirror: where a
styled side's run failed, the tabs fell back to "about the same", a finding no chart ran. Both are fixed in
`c8bc3b312`.

What it adds: when a second surface reuses a fact, list the states in which the first surface prints nothing (in
flight, failed, unread) and give the second surface its own words for each (insight 088: the predicate reads the
producer of the run its surface describes).

## Extended (2026-12-19): a sentence nobody edited turns false when the fact beside it arrives, leaves or changes state

Three units of the headline build, one shape:

- **A reason outlives what it explained (`dcc4dbdf6`).** Five lines on four pages gave "B9 never ranks strategies with a
  spending rule" as why Recommended had no reading with the style. Then Recommended gained that reading. The sentence was
  still true. Standing straight after "without Guardrails" made it a false reason. Each line now says where the reading
  is, and the ranking comes last or is said as "B9 ranked this without Guardrails."
- **A deleted line takes its owner with it (`911a96ebf`).** Probability's column lost its date line ("With Guardrails, your
  plan's date is around 2033…"). The caption under it read "About 14 in 100 futures run out of money with Guardrails", with
  no plan and no year. Beside a what-if on the same style and year, that is either side's count. "It reacts to the markets"
  had lost its noun too. The caption now opens "Stopping in 2033 with Guardrails, about 14 in 100 of your plan's futures run
  out of money", and the later sentence names Guardrails.
- **A line kept "as today" meets new states (`60c1e76a2`).** "The Probability tab reads your date with Guardrails; these
  charts do not move to it." was written for a plan that has such a date. The unit moved those plans to other words, and
  kept this line for the rest: the essentials' own date, and a style not worked out. In both, the date it names does not
  exist.

What it adds: an edit list made of the lines you change misses these. After adding a fact, search for the sentences that
explained its absence. After deleting a line, read what follows it for whose, which year and what "it" is. After changing
which states reach a branch, read each sentence the branch keeps in each state that still reaches it.
