---
title: A refusal arm's copy must describe the predicate's whole extension — never its poster-child household
date: 2026-07-23
phase: The median-advantage + typed-refusal steer increment (review wf_6f89fe6f-35a)
modules: [src/ui/copy.ts, src/intake/solveDispatch.ts, src/engine/solver/candidates.ts]
tags: [copy-contract, refusal-arm, predicate-extension, calm-but-wrong, no-pretax, superset, stopgap-help, household-shapes, ruled-words, render-sites, conditional-sentence, judging-side, time-axis, dated-figure, when-you-answered, decider-input, narrowest-witness, remedy, inherited-words, new-kind, closed-vocabulary, delete-advice, home-sale, gift, cross-page-instruction, asksArrivedBySave, counts-twice, per-person, each-member, whose-end, lifespans, line-plan-window, reason, lineAbsences, plan-copy-rule, undefined-referent, never-met, leave-out-words, loan-drawer, all-retired, review-fix, fix-gate, fallback, medicare-extras, w-withhold, own-figure, what-the-tool-did, hasnt-added, docblock-rule, same-commit, asked-twice, entered-premium, worked-example, ruling-example, construct-the-household, blind-lens, cold-panel-limit, hold-over-spending, two-bases, recorded-readings, settled-words, rule-vs-example, acceptance-test, ruling-reason, named-case, phrase-list, year-gate, note-over-many-years, in-some-years, chart-note, has-it-this-year]
---

## Problem

The same copy defect shipped TWICE in one day, by two different authors, on one
refusal arm. The original `recommendBucketsNote` claimed "your savings are entered
as one lump sum" — describing a household the intake **cannot produce** (every
`EnteredAccount` carries a mandatory `kind`; a lump-sum entry does not exist).
The same-day replacement claimed "this plan has none entered" — true for the
poster-child household (zero pre-tax dollars) but **false for a reachable
sibling**: a household with a $25k traditional IRA sitting below every
rail-anchored conversion amount (`candidates.ts:731` rejects over-headroom
amounts) yields a conversion-free roster and lands the SAME `'no-pretax'` arm.
That household read a confident claim about its own entries that was simply wrong
— the calm-but-wrong cardinal sin, inside a note that had just been rewritten to
fix exactly that sin.

## Root Cause

Both drafts were authored from a **modal example** of the arm ("who typically
lands here?") instead of from the arm's **predicate** ("what exactly routes
here?"). The predicate was `no anchored conversion candidate in the roster` —
whose extension includes zero-pretax households, degenerate no-account households,
AND entered-but-under-every-rail households. Copy written from the example is true
on the example and unfalsified until someone enumerates the extension; the review
refuters found the third member in one trace. A comment in the builder that
*equated* the predicate with the example ("no pre-tax dollars at all") laundered
the error forward — the next author trusts the comment, not the enumeration.

## Fix

`recommendNoPretaxNote` now states the predicate's shared truth — "doesn't have
enough of them entered for one order to beat another" — true on every member
(zero is not enough; $25k under every rail is not enough). The builder comments
name the widened extension explicitly. Both non-poster arms got REAL-builder
witnesses (probed before pinning): the degenerate $0-accounts draft and the
small-IRA draft each assert `buildSolveRequest(...) === 'no-pretax'`, so the
reworded sentence's justification is bitten, not narrated.

## Key Insight

When a structured refusal reason gets a rendered sentence, derive the sentence
from the refusal's **predicate** and enumerate the predicate's extension before
writing: every guard clause that returns the reason is a household the sentence
must be true FOR. If the sentence needs an example to read humanely, pick
phrasing whose truth is monotone across the extension ("not enough" covers zero
and small alike; "none entered" does not). And when a code comment claims the
predicate equals its example, that comment is itself a copy-contract defect —
correct it in the same commit, or it mints the next false sentence.

## Extended (2026-10-30, Phase B's Caddie card) — a STOPGAP help sentence is read by every household shape too

The same enumerate-the-extension law holds for help text written as a stopgap. Phase B's ruling 1 told the W step to
count "health premiums before anyone's Medicare starts" — right for its poster child (a retired spouse on the
worker's plan), and it told `dateshort` (one spouse already on Medicare, one working) to count no premium at all. And
"leave out Medicare premiums" turned a register gap (no sentence covers it) into an instruction that hides the cost.
Walk a help sentence against each seed's household shape before shipping it (b9-3's Caddie card).

## Extended (2026-11-23, moved from TODO's distill list): a ruled word change can be false on a route its ruling never saw

A word Briggsy rules is ruled for the screens he saw. b9-1 (2026-10-16) traced every render site of a ruled string
through a workflow before the first edit, and the trace found two routes where the new words were false: the aged
plan ("starting now") and the wide gap ("add none"). The same law as this insight's: copy describes every household
its predicate reaches, so trace each render site of a ruled string before changing it, and bring a route that
falsifies it back to him with the measured case.

## Extended (2026-11-23): the law holds on the JUDGING side, across TIME, and for a decider's INPUT

Three cases from U11's walks on the working-year left-over question, each the extension law applied somewhere new:

- **Judge a conditional sentence over the extension it states, never at the one point on screen (b9-3, walk 2).** "Any
  working year your pay doesn't cover" is empty for `datesavedrisen` at $90,000, so the walk-2 chair first called the
  counterweight vacuous. The refuter caught that "a check at $90,000 or more" spans every figure at or above the
  spending, which includes the figures where it bites. The same reading kept the non-saved "can look better" honest:
  across that whole range it only adds cost. A reviewer who judges a conditional at the screen's one value makes this
  insight's authoring error in reverse.
- **A fix that dates a stored figure must hold for every household and every LATER answer (walk 2; walk 5's round).**
  "The $16,985 left over at $84,000" was false for the later couple, whose left over at $84,000 is now $26,985. The
  same wording came back in walk 5's round and was false after a later "Yes" at another figure. "When you answered"
  is true in every case. Date a stored figure by when it was answered, never by the figure held today: the extension
  runs across time as well as across households.
- **A decider keyed on one answer leaves every other answer reading the old promise (the walk-6 round review).** R3's
  sheet half (`865e7426`) keyed B's "no until" words on `workingYearCheckAtQuote`, which reads a "saved" answer only.
  An unanswered, spent or not-sure B kept "Until then, no money left over is added", though on B no honest update
  brings the money back under any answer. Three of four review lenses found it; `360bea64` keyed the words on the
  predicate's real input (year 0 at the quote). The sentence's extension is every answer the household can hold, so
  the decider must read the quantity that sets the truth, never the narrowest witness that happens to carry it.

## Extended (2026-11-29, gap 5's home sale and the one-time what-if build): a REMEDY is checked for every kind it covers, and on the branch it sends the household to

- **A remedy inherited by a new kind** (U10's review `wf_efe2d165-3c0`, b9-1). The re-entry gate gave a home sale the
  gift's words. The gift's remedy, that the money "counts twice until the item is deleted", is right for a gift and
  rosy for a sale: deleting a closed sale drops the tax it still owes, and lets a later sale take the main-home exclusion the
  two-year rule would have denied. (The home-sale half's review, b9-12 `23a97c8b`, found the same remedy once more:
  `buildHomeSale`'s refusal of a closed sale's $0 price said "delete it instead".)
- **A remedy that sends the household to a page that does something else on that branch** (the one-time what-if
  build's whole-file review, b9-11 `bd3586c0`, the money adversary). On balances as of 2028 the tray's words said "To
  plan on it in 2027, change its year on the Income page". The Income page's drawer asks whether the money has already
  come only at the balances' own year (`asksArrivedBySave`), so 2027 there saves with no question and the money counts
  twice. The clause after it ("which asks whether it came") was already gated to the balances' year; the instruction
  before it was not. The whole sentence now shows only for the balances' own year.

What they add: a remedy is a claim about what an action does to the run, so it belongs to the predicate's extension
too. When a new kind joins a closed vocabulary, re-check each inherited sentence's remedy for that kind, not only its
facts. When a remedy sends the household to another page, check what that page does on that branch, the instruction as
well as its reassurance.

## Extended (2026-12-08, b9-cloud-26's line plan window): a reason said to the household must hold for each person in it, and for the future it is read in

`78d461a` made every page that names a line plan say why some years of its window have no line ("In 2033 you're both on
Medicare, so there's no marketplace limit to fill up to."). Review `wf_4a660acb-0e9` confirmed four of five findings,
three of them this law:
- "Health cover comes through work, not the marketplace" was said to a couple whose other spouse the run already billed
  for Medicare.
- "One of you is still working" was said to a retired couple whose marketplace quote was $0: no one worked at all.
- "Your plan runs through 2052" was said where the steady future's middle lifespans ended the rows; the plan runs to
  2080.

Each reason now reads off the run, person by person (who works, who is billed for Medicare, who is living), and a path's
end is said as that future's lifespans, with the years staying in the plan.

**What it adds.** "The household" is not one subject. A reason about a couple must be true of each member the run treats
separately, and a reason about an end must say whose end it is: a future's, not the plan's. Derive the reason from the
run's own facts about each person, never from a household-level stand-in (a quote, the number of rows).

## Extended (2026-12-09, gap 4's U7, `0e436752`): a plan's rule for what the words must name is read by every household shape too

The loan plan's U7 said the loan drawer's leave-out words "name all three places" a payment may already be counted:
living expenses, the one spending figure, and what a working year costs
(`docs/plans/features/spending-line-repeat-and-rate-build-spec.md`). The third is a figure only a household with someone
still working is ever asked. Typed as written, an all-retired couple would be told to leave the payment out of "what a
working year costs", a thing the tool never showed them. U7 checked the rule against each shape before typing it:
`loanLeaveOutWords` (`src/ui/screens/profile/drawers/loanFields.ts`) names three places where someone works
(`loanLeaveOutWorking`) and two otherwise (`loanLeaveOutRetired`).

What it adds: the law runs one step before the sentence. A plan's copy rule is written from its poster child (here the
working household whose W could hide a payment). Before typing it, list the household shapes that render the string and
ask of each noun the rule requires: has this household met it? Where it has not, the rule gets a form for that shape.

## Extended (2026-12-09, the W withhold's review, `2698a544` → `d91bb9af`): a review FIX is written from the finding's poster child too

The review found that Goals' Medicare card printed a chosen "use the tool's figure" as "Not answered yet" while the
working-year cost was owed, because the card reads a built run and none can build. Round 1's fix printed the tool's
figure "while a fact is owed". That gate was the finding's household, written as a general rule. Round 2's adversary
built the household the rule also covered: all retired, no accounts, no premium, no other income, its spending owed.
Its eventual run prices no Medicare at all, so the card named "$244 a month, the tool's own figure" and then flipped
to "Not answered yet" the moment the fact was given. The gate that is true is the route the finding came from: on the
date route every run that can build prices the extras (a date needs savings to test, so the overlay always opens with
its health arm on). Round 2 narrowed the fallback to it and pinned the other household.

The same review reworded "paid once, out of your savings that year": true for the retired household the loan build
pictured, false in a working year where pay covers the payoff. The engine nets a year's income first on every route.

What it adds: the condition on a fix is a predicate with an extension like any other. Before shipping it, ask what the
figure or sentence claims (here: "the run will charge this"), find the code that decides that claim, and gate on that
or on a route where it is proven, never on the state the finding happened to be in. A fix made after a review is new
code no reviewer has read; this one was caught only because round 2 read it.

## Extended (2026-12-10, b9-59's entered-premium line, `be5e80fd` then `77243895`): a rule written in one docblock binds the same commit's other new strings

The W fork's docblock in `be5e80fd` set the rule: "“Usually”, never “are not in it”: the tool cannot see what the
household put in its own figure." The next slot in the same commit, the line under the count list that names a premium
entered on Goals, said: "The $1,100 a month under “Health care before Medicare” is not in this figure. … If you pay it
today, add it to this figure too." For a household that pays that premium today and had already typed it into its
figure, the first sentence is false, and the line then asked for the premium a second time (the review's fidelity seat).
`77243895` says what the tool did: "The tool hasn’t added the $1,100 a month ($13,200 a year) under … to this figure",
and "If you pay it today, this figure should hold it."

What it adds: the line's extension includes every household whose own figure already holds the cost, so a sentence
about a figure the household owns can state only what the tool did ("hasn't added"), never what the figure contains.
And when a commit writes such a rule in one docblock, grep the commit's other new strings for the claim it bans: here
the author broke the rule one slot below where they wrote it.

## Extended (2026-12-15, gap 9's U7, b9-94 and b9-96): a ruling's worked sentence is one household, and only a review that builds the household on which each sentence is false finds what no reader can see

- **The ruling's example.** The caption council ruled "the engine's count at that level, and the limit's dollars in
  both bases", with one worked sentence from `floorceiling`, where both bases share 85%. Built to it (`e987eba1f`), the
  sentence printed a count taken at one level beside dollars at another (`dateguardrails`: "about 12 in 100 futures have
  a year cut to 70% ..." where about 22 in 100 have their lowest year at one of the two printed floors), and on a budget
  whose lines change, the basis year's essentials under "its lower limit, 85%" (a draft with an extras line and a
  travel line printed $41,600 instead of $45,600, 91%, where the counted futures are cut to $64,260 of $75,600). One
  blind seat found both, and two more, by a charge the builder never had: for each sentence the page can print,
  construct the household on which it is false and run it through the real engine (`b9-94-u7-walk\review.md`, four
  blockers, each reproduced). The council's red team had named the first risk (attack 5) and the brief repeated it;
  naming a risk in a brief did not build its test.
- **The cold panel's blind spot.** Two Caddie panels re-reading U7 (172 seats, `wf_8de016d8-6ff` and `wf_b23e0b99-7ea`)
  found wording faults and missed the one high defect: "never asks you to spend less than ... $46,800" over an engine
  floor of $40,000 where a what-if drops spending under the hold (`floorceiling` with "spend $40,000": 690 of 2,000
  futures cut a couple's year below $46,800). Two of five blind review lenses found it, each by building that household,
  and each adversary reproduced it (`wf_dcf70d48-110`; fixed in `650f65928`, item A).

What it adds: a sentence-bearing change gets both a cold read and a blind review through the engine, and the review's
lenses are told to build households no seed has. A ruling's worked sentence is its poster child: check the rule on the
households where its parts come apart.

## Extended (2026-12-19): run a ruling's settled words over every recorded reading, and its example through its own rule

The headline ruling was finished in the plan step: 26 settled items filled the states its councils had given no words.
Two checks found what reading them as prose could not.

- **The words against the data (b9-117, `7b96a4c07`).** One of six review seats applied the settled words to all 478
  recorded readings and returned ten findings. The worst put the odds straight after the year: "today (better than 9 in
  10 odds), with your Guardrails or without it". That gives one count to both halves of the sentence, and it was false on
  6 of the 58 readings at default settings.
- **The example against the rule (b9-118, `77fb77f05`).** Item S8's example priced `dateborder` (a typed 6% start) in 2029
  with "about 98 in 100 have a year below your plan". Item S3, a few lines above, allows that form only where fewer than
  10 in 100 futures reach the limit. There, 21 in 100 do. An acceptance test named the same household, so a builder would
  have had to break the rule to match the example.

What it adds: once readings are recorded, checking a sentence against all of them is cheap, so give one review seat only
that job. And work each example through the rule it illustrates before anyone builds to it. A builder copies the example.

## Extended (2026-12-19): a ruling that names one case and gives its reason covers every case the reason covers

The ruling put a what-if's price under its ring "wherever its caption opens on the run-outs, which is where the caption
names no cut". A second caption names no cut either: "at least 9 in 10 futures never spend below what this what-if
spends". It lands on 14 of the 333 retired readings recorded, so a count raised by cuts would have stood there with no
cost beside it. The test sweep passed, because its list of phrases that name a cut held "never spend below"
(`1f5fb3e5e` fixed both).

What it adds: build to the reason, not the named case. List every state the reason is true of, and compare that list with
the one the ruling names. A test's phrase list can hold the same mistake, so read each phrase in it for what it says.

## Extended (2027-01-02): a note over many years is gated on the years it is true in, never on the plan

Three notes written in one day were true of the household and false of most of the years they stood over. A fresh reader
found each one.

- The gains chart draws every year, and its note put the 3.8% tax on investment income on top of the rate. Only some years
  owe that tax. The note now opens "In some years you also owe" (`9d89ee198`).
- Cash Flows' note on a care cost after the money runs out printed on plans with no care left to pay (`8f2c0da44`).
- The note on a loan paid off early claimed a lump that nobody paid in a year after the money ran out (the same commit).

What it adds: the years on the page are part of the predicate's reach. Ask whether a year HAS the thing, never whether the
plan ever does. Where one note has to speak for the whole span, it says "in some years".
