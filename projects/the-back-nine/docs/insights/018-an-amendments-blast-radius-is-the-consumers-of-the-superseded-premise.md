---
title: An amendment's blast radius is the CONSUMERS of the superseded premise, not the producers of the new content — grep for premise phrases, not requirement numbers
date: 2026-06-10
phase: P1 (Track A — the accumulation fold, doc reconciliation)
modules: [docs/plans, docs/brainstorms]
tags: [doc-reconciliation, amendment, supersession, deepening-drift, blast-radius, verbatim-transplant, additive-invariant, verification, claim-sweep, closed-entry, consequence-claim, loose-grep, spelling-variants, prescription-tense, reachability-list, schema-v4, stopgap, doesnt-count-yet, sibling-feature-words, app-copy, feature-lands, loan, home-sale, counts-twice, new-route, only-x-reaches-y, nowhere-else, no-w-run, profile-family, caddie-card, holds-row, cold-read-log, two-records, closing-commit, filed-residual, small-either-way, new-rule, replaced-rule, retirement-hold, age-59-and-a-half, left-over-pay, join-rule, fixed-dollar-income, what-the-old-rule-held]
---

## Problem

Track A folded R26–R39 (the full-projection expansion) into the master requirements, roadmap, and the three phase docs named by the plan's A3 file list. All three units verified green against their own specs — yet the cross-doc coherence reviewer found **four docs still asserting the superseded on-ramp as current**: phase-4's U16 called the tax-blind single-figure on-ramp "a deliberate bet, not an oversight" (and named, as a hypothetical fallback, exactly the design the fold had adopted); phase-1's U2/U3 said the schemaVersion-2 fields are "first written to disk by Phase 3 … since the spine first answer runs with these overlays OFF"; phase-2's own U7 body said the overlays are "OFF for the Phase-2 spine answer" two sections below a banner claiming the unit "stands unchanged"; phase-3's contract #5/U10 still routed bucket collection through the lever-open mini-intake.

## Root Cause

The plan's A3 file list was derived from **"where does the new content land"** (producers: the units' new homes). But the 2026-06-08 fold *inverted a prior decision* (the deferred-bucket-split / tax-blind first beat), and a decision that was deliberately load-bearing had been **cited as a rationale by docs that received no new content**. Phase-4 wasn't in the file list because no C/D unit lands there — yet it had built a whole reframe story ON the superseded premise. The same session's master-doc work hit the identical shape at smaller scale: R5 carried the single-spend claim, and the amendment banner I wrote before striking R5 undercounted its own edits. This is the deepening-drift anti-pattern (header amended, body stale) generalized **across a document set**: amend-the-producers leaves every consumer asserting the dead premise.

## Fix

Swept for the **premise phrases** — "tax-blind", "single total-spend", "lever-open", "written to disk by Phase 3", "OFF for the … spine answer" — instead of R-numbers (the consumers never cite the new requirement; they cite the old *rationale*). Each hit got the dated strikethrough + supersession-pointer treatment; phase-4 got a banner + frontmatter `amended:` as a recorded scope addition (mirroring the approved north-star precedent), and the plan's `amends:`/Sources/A3 lists were re-aligned.

## Key Insight

When a fold **supersedes a decision** (not just adds content), the edit list must be derived twice: once from the new content's landing sites, and once from a **premise-phrase grep** for the old decision's signature wording across the *entire* doc set — including docs the plan never names. A decision good enough to be load-bearing was good enough to be cited as a rationale elsewhere; those citations are the blast radius. Two supporting disciplines proved out: (1) verbatim transplants of large doc bodies must be **programmatic line-range extraction** (cmp-verifiable — 89KB landed byte-identical; retyping would have drifted), and (2) an "additive" amendment commit has a falsifiable invariant — **zero removal hunks** outside named supersessions; counting removals is what caught two Goal lines my amendment notes had silently replaced instead of annotated.

## Also Applies To

- Any future re-plan that flips a Key Decision (e.g. promoting WASM, adopting Argon2id, un-deferring SS-claim-age): grep for the OLD decision's rationale phrases ("fast-follow", "PBKDF2 is acceptable", "held fixed") across docs/ + CLAUDE.md before declaring the cascade done.
- Code-side siblings: a renamed/superseded engine contract cited in comments ("never a contribution back" already needed the §7 update); constants whose *rationale* comments outlive a regime change.
- The copyGuard catalog: superseding a copy decision means sweeping for strings built on the old framing, not just editing the named entry.

## Extended (2026-10-31, the schema-v4 doc sweep, b9-4) — closing a problem supersedes every sentence that says where it still happens, and an exact-phrase grep finds only some of the hits

The schema-v4 bump (`c2864eb9`) cited this insight in its plan's Lessons line
(`docs/plans/features/schema-v4-old-copy-refusal-build-spec.md`), and its doc sweep keyed on the VERSION words. The
inventory (§1f of `repo-research.md` in the `b9-schema-v4-proof` folder) set out to list every line that stated the
current version or called v3 the current shape, and the plan's check for R7 (U5's verification) was a grep for
"schemaVersion 3" stated as current and "no version bump" stated as a rule. Two reviews then found two kinds of
line the sweep missed.

1. **The problem the bump closed.** The bump exists so that a copy of the app built before the pay check refuses a
   current save instead of running it without W. Before it, ten live lines in five docs still described that copy's
   old reach: nine named it as a place where a run without W happens, and architecture §8 said its re-save of a
   current plan drops the working-years stamp. None of the ten says "schemaVersion" or "bump", so the version words
   could not reach them. The bump fixed two (register `:916` and `:2926`), the two that shared a line with the
   "every saved date-route plan carries W" claims its plan had named for another reason. The whole-file review
   (wf_edc27bef-48a, confirmed findings 1 and 5) found the other eight: architecture §7.7 and §8, product D6 and
   R34, the roadmap, the glossary, and register `:2917` and `:2993`. `bb26cbca` re-scoped them. Five of the eight
   cited, by its title, the very register entry the bump CLOSED, and a grep for that title's words "built before the
   pay check" finds all ten.
2. **The rule's own phrase, spelled several ways.** Ten register lines called a field additive-optional within
   version 3. The inventory listed the four spelled exactly "additive-optional within v3" (`:665`, `:3385`,
   `:4241`, `:4265`); the other six said "within schema v3", "in schema v3" or "an additive-optional v3 field". The
   bump changed none of the ten, though its plan's U5 step 5 said to judge each one and point any rule for a future
   field at §7.3. Nine are open prescriptions for fields not built yet (per-year pay, who stops later, a birth month,
   dependents, itemized deductions…). Each changes the answer, so §7.3 rule (a) now bumps the version for it. A peer
   session's re-run of the review named only the three open lines spelled the exact way; its verifiers widened the
   list, one of them to all nine (wf_ec57d2ea-165, verified by wf_60998741-860), and `1fb8b25e` fixed the nine. The
   tenth (`:665`) sits in a CLOSED entry and records a field that did land within version 3, so it stays. A grep
   for "additive" and "v3" on the same line finds all ten, plus one more line to judge.

**Rules:**
- A fix that closes a filed problem supersedes every sentence that says where the problem still happens. Grep the
  closed entry's title and its key words across every live doc, as well as the words for the mechanism you changed
  ([[042]]'s extension: a "where it happens" sentence is a claim about every caller).
- Grep the key words separately, never only the one exact phrase. The inventory and the re-run's finder both stopped
  at the exact phrase here.
- Judge every hit by its tense, including hits the inventory already listed. A dated record of what happened stays.
  An open prescription is a claim about the future, so the new rule governs it.

## Extended (2026-12-09, gap 4's loan half): a feature that lands supersedes "the tool doesn't count this" in the app's own words, its page's stopgap line and a sibling feature's help

Building loans made older sentences on screen false, and no unit's sweep was pointed at them.

1. **The stopgap on the feature's own page** (U7, `0e436752`). Net Worth listed a loan directly above "B9 doesn’t count
   your home, debts or bank accounts yet". The plan had given that line's change to a later unit (U13). Every arm
   stayed green, and only the eye check's screenshot showed it ([[168]]). U7 took the change forward: the line dropped
   "debts" on its five pages.
2. **A sibling feature's help** (review round 1, `62edd3de`, the words lens). The home sale drawer, built before loans
   existed, asked what is kept "after paying off any loan on it". With a loan entered on Net Worth, a household that
   follows it takes the payoff off the sale, and the loan keeps charging its payments (or its balance again as a lump):
   the payoff counted twice, about $284,000 for a 2030 sale on `mortgage`'s $300,000 loan at 6%. Gloomy. With a loan on
   the plan, the help now says not to take that loan off and to set its early payoff year to the sale year.
3. **The fix was new copy on the same premises** (round 2, `578190ed`). On a date-route plan with no working-year cost
   an early payoff's lump is charged nowhere (the next extension), so the fix's "paid once, out of your savings"
   promised a charge that run skips: rosy. The help drops that clause there.

What it adds: this insight's sweep, run over the app's copy. "The tool doesn't model X" is a decision older strings were
built on: the stopgap lines that say so, and the help of each feature that told the household how to work around it.
The unit that first shows X on a page supersedes them all. In that unit, grep `src/ui/copy.ts` for the stopgap's words
("doesn’t count", "isn’t counted", "yet") on every page that prints them, and for X's own nouns ("loan", "mortgage",
"debt") in sibling features' words, and change each hit there, whatever plan unit owns it. A sentence written by that
sweep is checked on every route it renders on ([[101]]), like any other.

## Extended (2026-12-09, the loan half's review round 1, `62edd3de`): a route added by a later act falsifies an "only X reaches Y" sentence that was true when written

The register's Tier 0 *Until the W step is answered, the walk's provisional date runs without the pay check…* said a run
with no working-year cost (W) is seen only on the walk's provisional strip: "Nowhere else in a current copy". That was
true on 2026-10-30. Act 6 then built Profile → Family, where switching a retired person to working moves the plan to the
date route and Save asks nothing about W. So any household can reach a finished answer with no W. The loan half was
planned on the old sentence (its plan and one test said "only old drafts"). A loan in a working year is charged only
through the pay check, which needs W, so on that route the payments and an early payoff's lump are charged nowhere: on
`mortgage` with a 2029 payoff and Alex switched to working, the series' first four years (21,584, 20,915, 20,266, then
262,261 in the payoff year) were dropped. Rosy. Two adversaries found it independently. The W banner names the loans as
a stopgap, and the entry now carries the route.

What it adds to [[042]]'s 2026-10-31 rule (a reach sentence is a claim about every caller): that rule fires when the
feature's own carriage changes. A reach sentence also goes false when another act adds a way in, and that act has no
reason to read the entry. So a unit that adds a way to change a routing fact (who works, the route, a state) greps the
register and the plans for "only … reach", "nowhere else" and "cannot" about the state it now leads to. And a plan that
leans on a reach sentence re-derives it from today's entry points before building on it.

## Extended (2026-12-16, `cfd65c25e` then `277e8afa7`): a Caddie card's HOLDS row is one of the sentences that say where the problem still happens

b9-106 closed the Tier 0 *Where the rule's own run runs out in the drawn future but the plan as entered lasts…*
(`cfd65c25e`, `cc34cead6`) and updated the register, the plan, the roadmap and the TODO. U10's card in
`docs/caddie/cold-read-log.md` still listed it as open, and its verdict still said three questions held the card. The
next session fixed it (`277e8afa7`). Until then a planner reading the card would have planned a build that was done. The
row cited the entry by its title, so the 2026-10-31 rule (search the closed entry's title across every live doc) would
have found it.

What it adds: the cold-read log is a live doc for this sweep. The commit that closes an entry marks the card's row and
its count of open holds too.

## Extended (2026-12-19): a new engine rule supersedes two things no document sweep finds, the size a filed residual was measured at and the cases only the old rule held

- **A filed "small either way" (`8430fb37d`).** The register held a known habit: a working year's premiums and
  conversion tax are drawn from savings while the same year's left over from pay is saved whole. It had been measured as
  a small residual. Then the 59½ hold shut retirement accounts. The same habit now failed the year, because the bill had
  no open account to come from. On `dip` with the hold on, one job kept 5 more years had $20,383 left over from pay
  against a $7,669 premium, and the date came out 3 years late. A $34,000 conversion gave no date at all. The entry never
  mentioned the new rule, and neither did the build's plan. The one fresh reader found it with a probe. Pay's left over
  now covers the part no open account can.
- **A replaced rule (`01e4b18dd`, fixed in `1aa682685`).** The working-year message used to join years into one sentence
  when the same limit set each year's figure. The new rule joined years whose figures sat within $600. A $36,000 pension
  that stays flat in dollars slips more than $600 a year against prices. The old rule joined those years. The new one
  printed a separate item for nearly every year. The tests' fixed-dollar income was $10,000, a $341 step, so none of them
  showed it. The allowance now grows with the money that is fixed in dollars.

What it adds: a measured size is true only under the rules it was measured with. Before a new rule lands, search the
register for residuals filed as small on the quantity the rule touches, and ask what each one does once the rule is on:
a small draw can become a failed year. Before one rule replaces another, list what the old rule held that the new one
does not, and test one household from that list at a size large enough to show.
