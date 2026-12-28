---
title: "Separate stop years, a smaller job, and no retirement money before 59½ (the finish plan's step 5)"
doc-type: plan
status: done (U1 to U7 landed 2026-12-18)
created: 2026-12-18
---

# Separate stop years, a smaller job, and no retirement money before 59½

Step 5 of [the finish plan](../finish-plan.md). It closes two register entries in one build: *Two working spouses always stop
work in the same year…* and *Pay is one steady figure all the way to the stop date…* (its last-years half; raises before the
stop stay open).

**Done means:** the household can say who keeps working after the first stop, for how many years, what that job pays, and
whether its health plan covers them both. It can also say no retirement account is touched before 59½. The date counts all of
it, and every page that names a stop names both. Left blank, today's answer does not move by a cent.

## Measured first

On 2026-12-18, at the final tier, on the two register seeds. One spouse works N more years at the same pay, and the plan at work
covers both. At N = 0 the probe equals the app's own date search on both tracks. The table gives the year offset of the first
stop, then of the last.

| Who works longer | N = 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| `dip`, Alex ($75,000) | 5, 5 | 4, 5 | 3, 5 | 2, 5 | 1, 5 | 0, 5 |
| `dip`, Sam ($35,000) | 5, 5 | 4, 5 | 3, 5 | 2, 5 | 1, 5 | 0, 5 |
| `dateborder`, Alex ($95,000) | 10, 10 | 9, 10 | 9, 11 | 8, 11 | 7, 11 | 6, 11 |
| `dateborder`, Sam ($85,000) | 10, 10 | 9, 10 | 9, 11 | 8, 11 | 7, 11 | 6, 11 |

- **Each extra year moves the first stop about a year earlier.** The last stop moves by a year at most.
- **So today's one date is close to the year the last one stops.** Read as the first stop, it is late by up to N years.

Then the smaller job, through the app's own date search once U2 landed. Alex takes it in both. Today's date is offset 5 on `dip`
and 10 on `dateborder`. The table gives the first stop, then the last.

| Alex's smaller job | `dip` (a working year costs $36,000) | `dateborder` ($74,000) |
|---|---|---|
| 3 years at $15,000 | 3, 6 | 9, 12 |
| 5 years at $15,000 | 1, 6 | 8, 13 |
| 3 years at $30,000 | 2, 5 | 8, 11 |
| 5 years at $30,000 | 1, 6 | 8, 13 |

- **A smaller job still moves the first stop 1 to 4 years earlier.** It does so even where the pay falls far short of the
  year's cost and savings make up the rest.
- **The last stop moves later, by up to 3 years.** So a page that shows only the first stop would read better than the plan is.
  D1's second year is part of the answer, never a footnote.

The probes and their output are in the record folder `b9-132-step5\` (`gap.mts` with `final-*.json`, `smaller.mts` with
`smaller-*.json`). At the same pay, the app's search equals the probe's rows on all four arms checked.

## Decisions

The session decides these (the finish plan: no councils). Each takes the more cautious reading where two were close.

- **D1. The date names the first stop.** The search still tests one number, Y. At Y the main jobs end. The one who keeps
  working stops at Y + N, and the answer shows that year beside the date. Never a second search over N.
- **D2. The years between are working years.** The household already answers what a year costs "while either of you still
  works", so that figure covers them. Pay, payroll tax, income tax, the Social Security earnings test and the shortfall drawn
  from savings all run there as they do today. The retirement budget starts at the last stop.
- **D3. Pay becomes a per-year read.** One function answers "what does person i earn in year t", and no reader can reach the
  flat figure around it (insight 212: the type change is the worklist). The readers are the year's cash terms, the working-year
  tax base, the payroll wages, the earnings test, the bridge mask, and Medicare's working-year income built in intake.
- **D4. The same job goes on saving; a smaller job does not.** With no smaller pay typed, deposits and the match run to that
  person's own stop. With a smaller pay typed, both end at Y. A match nobody confirmed would flatter the date.
- **D5. Medicare follows the cover, not the job.** A person's Medicare start is the later of 65 and the end of their cover at
  work. If the later job gives no cover, that is Y, not Y + N. Reading it as Y + N would drop years of premiums.
- **D6. Before 59½ means before the year that owner turns 60.** Ages are whole years, and the ledger's early-draw note already
  uses this line. The hold is per owner for pre-tax money, which has a ledger per person. The Roth pot has none, so it opens
  when every living owner who holds Roth money is 60.
- **D7. A future that would need held money fails in that year.** It counts as savings running out, so the date moves later
  until the money he allows himself is enough. Never draw it anyway with a note. A conversion to Roth is not a withdrawal and
  stays allowed; its tax is paid from money that is open.
  - The engine takes one yes or no per person: who has a Roth account (`OverlayParams.retirementHold`). It adds each person a
    conversion moves money for, in the year it moves. The solver tries conversions intake never sees, so a list built once in
    intake would have left their money open (found in U4).
  - A failed year empties the run, held money included, as every run-out does today. U5 says so in words: the money he allows
    himself ran out, and what is still held.
- **D8. Presence decides, never a value.** An absent answer adds no key to the run. N of 0 is never saved.

## The one open question, answered

**Would the smaller job come with health insurance for both?** Briggsy, 2026-12-18: build for no. **So U6 is in**, and "no"
now gets a date. A spouse who has already stopped and buys their own cover while the other works is still refused.

## The units, in order

Sizes are full-speed days. The step's size is 3 to 6 days, and it stops for a cut at double.

| Unit | What | Size | Proof |
|---|---|---|---|
| U1 | **Pay by year.** D3's function, with every reader moved to it. No behaviour changes. | 0.5, **done** (`357c076d2`) | Typecheck clean; the reached engine tests unchanged; the commit predicts no identity move |
| U2 | **The later stop in the engine.** The input carries who, N, the later pay and the cover answer. `buildCandidateParams` sets each person's stop, deposits, health window and Medicare start from it (D1, D4, D5). The money picture ends where the first main job does, so no stop falls inside it and its refusal of two stop years goes. | 1 to 1.5, **done** | Curves equal `gap.mts`' rows at the same pay; a hand-worked smaller-job year; a death between the two stops; each new field tested where investment income, state and savings are zero (insight 197) |
| U3 | **The 59½ hold.** D6 and D7 in the withdrawal split, the gross-up and the per-owner ledger. | 1, **done** | A hand-worked couple aged 57 and 61; every withdrawal order; no row before 60 draws held money; absent, the bits are today's |
| U4 | **The save and the asks.** Schema 15 to 16, naming 16 literally, with the version floor raised in the next commit (insight 151). Income has *After the first of you stops*, asked while both work. Goals has *Retirement accounts before 59½*, asked while either is under 60. A line above every page with figures says both, so no page shows the first stop alone before U5. | 1, **done** | Round trip; a frozen version-15 save opens whole; switching the later worker to retired clears the answer |
| U5 | **The pages.** Every reader of a run's stop year is sorted into "the date" (Y) or "the first year nobody works" (Y + N), by type and not by eye. The headline shows both years. The years between get their own line under the money picture: what they bring in, and what savings pay. | 1, **done** | Screens at 1440×731 and on the phone; a seed with two stops; the arms that read the date |
| U6 | **The marketplace beside pay.** The discount's income gains the year's pay and investment income, and the refusal lifts only where those are carried. The premium is drawn from savings, as Medicare's is. | 1.5, **done** | Form 8962 worked by hand on both sides of the 400% line; today's refused household gets a date |
| U7 | **One fresh reader**, once, over the whole build. Fix what it confirms, then close both register entries. | 0.5, **done** | The reader's own repros, run again on the fixed tree |

## U5, as built

- **Both stops are one type.** `StopTimes` (`src/ui/copy.ts`) holds the first stop and, where one works on, who and when. Every
  sentence that names a run's stop year takes it, so none can print the first stop alone. `stopTimesOf` (`tableRun.ts`) reads it
  off the run's own people; `draftStopTimes` reads it off a draft with no run beside it. "The first of you stops work in 2029, the
  year your answer's date gives. Alex will stop in 2032."
- **`stopYear` is the date's year. `firstRetiredYear` is the first year nobody works.** Comparisons, Savings, Retirement Details,
  the rule charts and a budget line's last year count from the second.
- **The ring** says "if the first of you stops in 2029", and the last stop under it (D1).
- **The years between** get their line on Cash Flows, not under the money picture as planned: what comes in after taxes, and what
  savings pay. The picture has no answer behind it, so no years to name. The table's own rows do.
- **A run-out with money still held** says how much (`heldAtRunOut`, D7): on the year's row, and on Cash Flows, Maps, Health Care, Retirement
  Details and the rule charts. The sentences on Snapshot's tax dial, Social Security and Tax give the year alone.
- **Stress Test's "Market drop at retirement" stays at the first stop**, and its row says so. Measured once, on the twelve cases of
  the two tables above, a 20% stock drop: worse at the first stop in ten, the same in one, milder in one (by 0.8 points). The
  printed count was the same in all twelve. Pennsylvania's line on pay now reads the last stop, since someone works until then.
- **The seed:** `datetwostops`, the first smaller-job row of the second table.
- **Deleted:** the old rail's `composeReadings` and its three stop headings. No screen drew them.

## U6, as built

- **Cover has its own end date.** `coverOffset` (`src/engine/healthcareStreams.ts`) is a person's own stop, or the first stop where the
  later job does not cover both. The premiums and each person's Medicare start from it. Out-of-pocket medical still waits for the last stop.
- **One sum for the discount's income.** `marketplaceIncome` (`src/engine/healthOverlay.ts`) adds the year's pay, after pre-tax deposits, and
  its investment income. The premium solve, the limit and every readout use it.
- **No settled answer on the 100% poverty line:** a year with pay is charged the full premium. Neither seed below reached it.
- **A run with no investment figure is still refused**, never read as $0.
- **Cash Flows' Medicare note** stays silent once the worker is charged Medicare too (`lastStop.medicareFrom`), since one figure would hold
  two people's bills.
- **The premium can be counted twice.** The working-year figure may already hold today's premiums. The drawer says so; it leans cautious.
- **Measured at the final tier**, the first stop in years from today:

| Seed | The smaller job | Covers both | Covers neither |
|---|---|---|---|
| `dip` | $15,000 for 3 years | 3 | 4 |
| `dip` | $30,000 for 5 years | 1 | 4 |
| `dateborder` | $15,000 for 3 years | 9 | 9 |
| `dateborder` | $30,000 for 3 years | 8 | 9 |

## U7, as built

One fresh reader, seven findings, all confirmed:

- **Pay covers what open accounts cannot.** With retirement accounts shut, a working year whose premium or conversion tax had no open
  account to come from counted as run out, even with more left over from pay than the bill. Now pay's left over pays the part no open
  account can (`paidFromLeftOver`), last of all, and that year saves that much less. A year the open accounts can pay keeps its bits. On `dip`
  with the hold, same job for 5 years and no cover: the date went from 3 years out to today. With a $34,000 conversion in the first
  two years: from no date to 3 years out, the same as without it (provisional tier).
- **Blueprint's Goals timeline** puts each stop in its own year and counts budget lines from the last one. **Probability's** line-ends year does too.
- **Words:** the 59½ card says when Roth money opens for a couple, what a conversion does to it, and that pay covers such a bill. Four older
  sentences say "main job" where they said "work".
- **Left open, in the register:** a survivor's cover reads $0 after the later worker dies, until the stop they had planned. Closed 2026-12-28 with deaths before 65 (`early-death.md`).

## What must not happen

- Never save N as a working person's `retirementAge`. The saved plan refuses one by design.
- Never a required saved field, and never a search in two dimensions.
- Never a smaller job at $0. That is a stop, and the working-year rule would still read it as a year of work.
- Never price a marketplace year with pay left out of its income. It reads as a near-full discount, which is rosy.
- Never let the hold reach the HSA's medical spending or an inherited IRA. Neither carries the 59½ rule.
- Never let a page work out the second stop itself. It reads the year the run carried (insight 132).

## Where it touches what is written

`docs/decisions/accumulation-fuck-off-date.md` §0, §3b and §7 say every worker stops together and that pay is flat. Each gets an
**[AMENDED]** note in the commit that changes it. R31 in `docs/product.md` loses "no raise or promotion curve" only for the
years after the first stop.
