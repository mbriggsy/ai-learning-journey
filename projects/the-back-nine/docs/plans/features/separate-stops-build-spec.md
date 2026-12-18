---
title: "Separate stop years, a smaller job, and no retirement money before 59½ (the finish plan's step 5)"
doc-type: plan
status: planned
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
- **Every one of these has one pay that covers the working year or nearly does.** `dip` costs $36,000 a year and Sam earns $35,000.
  `dateborder` costs $74,000 against $85,000. A smaller job below that cost is not measured: the engine holds one pay figure per
  person until U1. U2 measures it before anything is wired to a screen.

The probe and its output are in the record folder `b9-132-step5\` (`gap.mts`, `final-*.json`).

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
- **D8. Presence decides, never a value.** An absent answer adds no key to the run. N of 0 is never saved.

## The one open question

**Would the smaller job come with health insurance for both?** Today the engine refuses a year that has both pay and a
marketplace premium, because the marketplace discount cannot see the pay. "Yes" needs nothing new: the plan at work is read as
it is now. "No" needs U6, about a day and a half. It is Briggsy's to answer, so U6 stands alone and nothing before it waits. Until
U6 ships, "no" is refused in plain words, as the app already does for a retired spouse who buys their own cover.

## The units, in order

Sizes are full-speed days. The step's size is 3 to 6 days, and it stops for a cut at double.

| Unit | What | Size | Proof |
|---|---|---|---|
| U1 | **Pay by year.** D3's function, with every reader moved to it. No behaviour changes. | 0.5 | Typecheck clean; the reached engine tests unchanged; the commit predicts no identity move |
| U2 | **The later stop in the engine.** The input carries who, N, the later pay and the cover answer. `buildCandidateParams` sets each person's stop, deposits, health window and Medicare start from it (D1, D4, D5). The money picture gains a "pay ends" event and a "pay drops" event, and its refusal of two stop years goes in the same commit. | 1 to 1.5 | Curves equal `gap.mts`' rows at the same pay; a hand-worked smaller-job year; a death between the two stops; each new field tested where investment income, state and savings are zero (insight 197) |
| U3 | **The 59½ hold.** D6 and D7 in the withdrawal split, the gross-up and the per-owner ledger. | 1 | A hand-worked couple aged 57 and 61; every withdrawal order; no row before 60 draws held money; absent, the bits are today's |
| U4 | **The save and the asks.** Schema 15 to 16, naming 16 literally, with the version floor raised in the next commit (insight 151). The questions sit on the Income and Goals drawers. | 1 | Round trip; a frozen version-15 save opens whole; switching the later worker to retired clears the answer |
| U5 | **The pages.** Every reader of a run's stop year is sorted into "the date" (Y) or "the first year nobody works" (Y + N), by type and not by eye. The headline shows both years. | 1 | Screens at 1440×731 and on the phone; a seed with two stops; the arms that read the date |
| U6 | **The marketplace beside pay.** The discount's income gains the year's pay and investment income, and the refusal lifts only where those are carried. The premium is drawn from savings, as Medicare's is. | 1.5 | Form 8962 worked by hand on both sides of the 400% line; today's refused household gets a date |
| U7 | **One fresh reader**, once, over the whole build. Fix what it confirms, then close both register entries. | 0.5 | |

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
