---
title: Spending that reacts to the markets — what the plan as entered shows, measured before any rule code exists
doc-type: decision
status: U12 measured (2026-12-10); the rails' council ruled on this record the same day (wf_f98b61fa-4b1, the plan's R5p, R5r and KTD4); U4's steps 1 and 2 measured (2026-12-11, engine at a8cf41c81), its fixtures and its judgments follow
created: 2026-12-10
derives-from: [docs/plans/features/reacting-spending-build-spec.md, docs/research/rightcapital-spending-strategies.md]
sources: [scripts/measure-spending-rule.ts, src/engine/simulate.ts, src/engine/spendingRule.ts, src/engine/taxOverlay.ts, src/engine/sequencing.ts, src/engine/priceIndex.ts, src/ui/screens/retirement/analysisRuns.ts, src/intake/intakeMap.ts, src/engine/dateSearch.ts]
---

# The spending rules, measured on the plan as entered

## What this record is

Gap 9 builds RightCapital's two spending rules that react to the markets: Guardrails, and Floor and Ceiling
([the plan](../plans/features/reacting-spending-build-spec.md); [RightCapital's rules](../research/rightcapital-spending-strategies.md)).
The plan's first unit, U12, changes no behaviour. It measures everything about the rules that can be read from the plan
**as entered**, before any engine code or fixture exists, and takes one question to the council with this record as
its evidence: how Guardrails' rails are centred, and whether the plan's own events may fire the rule (the plan's R5p
and R5r).

Every number below is printed by `pnpm tsx scripts/measure-spending-rule.ts` (about 12 minutes: the six still-working
seeds each run the app's own final-tier date search first). Measured 2026-12-10 on the engine at `566e2268e`. The
tables under *The tables* are that run's output, whole.

U4's steps 1 and 2 follow U12's tables, from §6 on: the rule itself, run through the engine U1 to U3 built, at
RightCapital's defaults on the same 20 seeds. They measure what U12 could not: the rule's own count, every cut and
raise, what the rails' ruling's centre fires, how far each of B9's readings pushes the count, and the rule pass's
cost in time.

## §1 — The method, and its proof

- **Each seed's run is built by the app's own calls:** `buildSpineParams` for a retired household; for one still
  working, the final-tier date search and the candidate at its entered date.
- **Each future is read one at a time:** `buildDraws` gives the run's own market and lifespan scores, and `simulate`
  runs that one future by name with its year rows asked for.
- **The proof, on all 20 seeds:** every future's run-out year, read from its rows, equals that future's run-out year in
  the seed's own many-futures run (2,000 of 2,000 on each retired seed, 16,000 of 16,000 on each still-working one).
  Each year's return rebuilt from the scores equals the row's own growth factor to within 1.3e-11, no row's living
  flags disagree with the rebuilt lifespans, and the savings identity the cause rule leans on (next year's opening
  savings = this year's less the dollars withdrawn, grown, plus the year-end credits) holds to within 1e-15 of the
  year's savings.
- **An independent verifier re-derived the counts with its own code** on up to six seeds, three times as the cause
  rule changed, and matched the script's figure in every cell each time. Its findings were all about how a crossing's
  cause was labelled (§4).

**What is exact, and what is not.** Until a future's first rule event the rule's pass is the entered pass. So three
things read exactly today: what reads only the year's return (the skip's frequency and the drift from skips alone);
each future's **first** rail crossing with the skip off, by year and direction; and Floor and Ceiling's second year.
A crossing's cause is a labelling rule, not a measurement. Anything after a future's first event needs the rule's own
feedback and is U4's; where a table reads past it, the table says "as entered".

**The seeds.** Twenty, chosen to cover: retired and still working; with and without a budget; a claim that starts
after the rule does (`retired` and its family: ages 66 and 65, both claiming at 67) and one already running
(`borderline`, `budget`, `dip`); a conversion (an amount on `health`, a fill to a line on `healthline`); pre-65
premiums; a much younger spouse (`healthgap`); income above spending (`surplus`); other income; a loan; a repeat
budget line; a line at its own rate; one-time money; an inherited IRA; and plans that run out often. `failing` runs
out in year 0 in every future, so the rule never has a funded year and its rows are empty on purpose. `dateloan` was
read and left out: its loan ends before the rule starts, so it reads the same as `dip` to the future.

## §2 — What the measurement shows

**1. The skipped raise fires in nearly every future, and wears spending down by a tenth to a quarter.**
- The year's nominal return is zero or less in 29.1% to 30.0% of rule years at 56% to 61% stocks, 31.3% at 67%, and
  35.0% to 35.2% at 97% to 98% (25.5% on `failing`'s 40%). The council's red team guessed about one year in four.
- Between 97.9% and 100% of futures take at least one skip. The middle future takes 5 to 14.
- From skips alone, before the essentials stop it (U4 reads that), the middle future's living spending is 80.8% to
  91.0% of the plan at the first person's 80 and 74.1% to 84.7% at 90, across the 19 seeds in play. On `retired`:
  88.9% at 80, 85.4% at 85, 82.7% at 90, with the 1-in-10 lowest future at 76.5% at 90.
- **The skip's size (KTD5):** sizing it by the market's 3% in place of the price index reads from half a point higher to 4 points lower.
- **The reading KTD5 rejected** (a skip whenever the real return is zero or less) would fire in 39.5% to 42.0% of
  years and take `retired`'s middle future to 77.1% at 90 in place of 82.7%.

**2. With the skip off, the first rail crossing is a raise wherever a plan event follows the rule's start, and the
plan alone causes it.** At B9's rate (R5d) and the start year's own rate as the starting rate:
- `retired`: 1,959 of 2,000 futures (98.0%) raise first, 31 (1.6%) cut first, 10 cross no rail. Of the 1,959
  raises, 1,950 (99.5%) cross on a middle market too, and a claim starting is the named event in 1,755. Only 9
  needed the markets.
- The same shape holds across the family that claims after the rule starts: `surplus` 98.5% raise first, `inherited`
  98.0%, `homesale` 97.6%, `mortgage` 96.2%, `offtracktypical` 91.2%, and the still-working `date65` 98.2% (15,540 of
  its 15,707 raises cross on a middle market).
- **Claims are not the only plan event that crosses a rail.** Each count is first crossings where that change is
  the one named. Premiums changing: 1,423 of `healthss`'s 1,667 first cuts by the plan alone (85.4%), and 4,945 of
  `dip`'s 7,911 raises (its couple moves to Medicare at 65). A conversion's tax: 142 of `healthss`'s 308 raises.
  Required withdrawals starting: 353 of `surpluswidestrelief`'s 1,191 cuts. A line at its own rate stepping: 4,482
  of `datefixed`'s 7,337 raises. The year's tax stepping: 23 of `inherited`'s 36 cuts and 31 of `homesale`'s 45.
- **Where no plan event follows the start, the rule does what its name says.** On `borderline` (claims already
  running) 78.1% of futures cut first and 11.5% raise first; every raise needs the markets, and 863 of the 1,563 cuts
  (55.2%) are the markets alone. On `date` and `datesplit`, whose couples claim in the year they stop, 98.0% and
  99.0% of first raises and 89.8% and 82.1% of first cuts are the markets alone.
- **Even there, a third of the cuts cross on a middle market too.** On `budget`, 544 of 1,482 first cuts (36.7%)
  would cross with a middle return every year, and its steady future itself cuts at year 5: the plan's drawdown and
  the slow growth of tax and premiums carry the rate over the upper rail with no bad market. `borderline` 33.9%,
  `surpluswidestrelief` 37.7%.

**3. Once a plan event starts the raises, they run.** Counted by arithmetic on the entered rows (each raise adds a
tenth of the year's spending to the dollars withdrawn; indicative in both directions, and U4 reads the real count):
- `retired`: the middle future takes 4 raises running (2 to 6 across the middle eight in ten), to 146% of the plan.
  This is the pilot's "about four raises, close to half again", now measured.
- `surplus` 6 raises to 177%; `health` 3 to 133%; `date65` 4 to 146%; `mortgage` 2 to 121%.
- Where income covers most of the spending the arithmetic never climbs back: `dip` 10 raises to 259%, `daterepeat` 9
  to 236%, `datefixed` 11 to 285%. Those futures raise every year until the first person is 80.
- As entered, the rate stays under the lower rail for a middle 12 years on `retired` (the upper limit on the run).

**4. The other starting rate (R5r) starts any plan with income under its lower rail.** With the starting rate read as
the start year's whole outflow over savings, before income, every future of `borderline`, `budget`,
`surpluswidestrelief`, `healthss` and `dip` raises first, in the start year itself, and 99.9% of `date`'s. This is
the shape RightCapital's own chart shows. On `retired` the two starting rates read close but not the same: 98.0% of
futures raise first under the start year's own rate and 99.9% under the whole outflow (the two tables below; corrected
2026-12-10 on the rails' council's finding: this sentence said "the same figure").

**5. What the watched rate counts (R5d) moves the split where premiums or a conversion are large.**
- Premiums left out of the rate: `retired` does not move (1,960 raises, 31 cuts). `healthss` flips from 83.4% cutting
  first to 98.3% raising first, and `surpluswidestrelief` goes from 3.4% crossing no rail to 82.1%.
- RightCapital's literal rate (a conversion's amount and a moved required withdrawal counted): `health` goes from
  67.5% raising first to 80.2%, `healthss` from 15.4% to 54.0%. `retired` barely moves (1,959 raises, 35 cuts).

**6. With the skip on, a skip is the first rule event in a third to nine in ten futures.** `retired`: a skip first
in 32.6%, a rail first in 48.0%, both in the same year in 19.3%. `borderline`: a skip first in 87.9%. `date`: 70.0%.
So on most plans the rule's first act is to hold spending flat in dollars.

**7. No future has a zero starting rate** (R5n) on any seed, under either starting rate.

**8. Floor and Ceiling's second year** (the first year its spending can differ from the plan): opening savings are
already at or under 85% of the start year's in 2.9% to 39.1% of futures (`retired` 14.9%, `dip` 29.7%, `daterepeat`
39.1%), and at or over 120% in 1.3% to 14.3%. As entered, the middle future's savings first reach 85% of the start
year's 2 to 9 years in on every seed that draws its savings down, and never on the three that do not (`surplus`,
`healthss`, `surpluswidestrelief`). That last reading is past the second year, so it is indicative only.

**9. The steady future fires no skip on any seed** (its return is the middle one every year), and on 18 of the 19
seeds in play it crosses a rail anyway (all but `date`). No market moved in it, so each of those crossings is the
plan's own.

## §3 — For the council: what this says about the rails' question

The plan's Open Questions frames three choices: (a) RightCapital's rule to the letter, (b) the starting rate set
again in any year a planned step in income or spending lands, (c) the rails centred each year on the rate the plan
itself runs in the steady future.

- **The plan's flip condition toward (b) is not met.** It asked whether claims are the only plan event that crosses a
  rail. They are not: premiums at 65, a conversion's tax, required withdrawals starting, a line at its own rate and a
  tax step each cause first crossings by the plan alone (§2, finding 2).
- **Under (a), the rule's first act on the flagship seed is not the markets'.** 99.5% of `retired`'s first raises
  cross on a middle market, and by arithmetic they run to about 146% of the plan.
- **A list of events (b) does not reach the slow crossings.** A third of the first cuts on `budget`, `borderline`
  and `surpluswidestrelief` cross on a middle market with no single event behind them: the drawdown, and tax and
  premiums growing a little every year.
- **What (c) would do is not measured here.** It needs the rule's own pass. This record measures only how often the
  plan as entered crosses rails that are centred the other two ways.
- **The same holds for Floor and Ceiling:** on a plan that draws its savings down, the middle future reaches the
  lower bound 2 to 9 years in, as entered, on a middle market or not.

**What the council ruled on this record (2026-12-10, `wf_f98b61fa-4b1`, 7.5 of 10; `docs/council-log.md`).** Neither
(a) nor (b), and (c) only as built per future: each rule is centred on the future's own plan as entered on a steady
market (its entered dollars over the savings §4's replay gives, carried as running state), and a raise must also pass
RightCapital's level test. The plan's R5p, R5r and KTD4 carry it. U4 measures what that centre fires, and judges four
named results that reopen the ruling (the plan's U4, step 4).

## §4 — How a crossing's cause is assigned, and what the verifier changed

The plan first wrote one rule (U12 step 4): a crossing is the markets' when it would still cross with last year's
dollars, and otherwise goes to the first change the row shows, in a fixed order. The verifier showed two faults in
it, with counts:

- **It called a planned drawdown the markets.** On `budget`, 479 of the 1,251 cuts it labelled "the markets" cross on
  a middle market too.
- **Its event label had no size or direction test.** On `health`, all 107 raises it labelled "a conversion" fell in
  the year the first person moves to Medicare, where premiums moved the dollars more than the conversion's tax did.
  On `surpluswidestrelief`, 158 cuts were labelled with events that moved the dollars by nothing.

The rule this record uses, from two sufficiency tests on the crossing year:

- **Does the plan alone cross?** The year's own dollars over the savings a middle market would have left. Those
  savings are that future's own, replayed from the rule's start: its own withdrawn dollars out each year, the rest
  grown at the steady future's rate, its own year-end credits in.
- **Does the market alone cross?** Last year's dollars over the year's real savings (the plan's first test).
- Market alone: **the markets**. Neither alone: **both were needed**, and the plan change named is the largest one
  that is enough with the market. Both: **either would have done it**. Plan alone: split by what tipped it on the
  middle market (one event that year, several small changes that year, a crossing a middle market would have made in
  an earlier year, or the plan's own savings path).
- A plan change is measured by its own dollar effect in the crossing's direction. A change in spending or income
  counts only by what it moves the year's shortfall, so income the plan does not keep is netted out. The tax change
  goes to a conversion that changed, else to required withdrawals that started, else to the tax itself.

The tables print the plan's first rule's "markets" count beside the new split, so the difference shows. The plan's
U12 step 4 is corrected to this rule in the same commit.

**Limits the verifier measured.** The replay uses each future's own as-entered dollars, which carry that future's
market in its tax and required withdrawals. Against the exact middle-market version (the steady future, on a retired
seed before a first death) no label changes on `retired`, `budget` or `surpluswidestrelief`; 26 of 1,953 change on
`health`, all inside the plan's own labels; and on `healthss` 21 raises (6.8% of its raises) read "either" where the
exact version says the markets. No exact version exists for a still-working seed.

**One thing to read with care.** "An event that year" can be small. Where the plan's own path has carried the rate to
within a few dollars of a rail, a year's ordinary growth in premiums or tax is enough to cross and is the change
named: `budget`'s steady future cuts at year 5 on $173 of premium growth. The middle-market total (the first column
of each split) is the figure that does not depend on how that last step is named.

## §5 — What is not measured here

U4's part, from §6 on, measures the first three through the rule.

- Anything after a future's first rule event: the rule's own count of 10, how deep cuts go, every later crossing, the
  real number of raises. All U4's, through the rule.
- The essentials stop (R7): the drift in §2 is what the rule asks before it.
- What choice (c) would fire.
- A one-person household: every seed is a couple.

## The tables

The run's output, whole. "Middle" is the median; "1 in 10" is the 10th or 90th percentile; each table names the
futures it counts.

## The seeds, and the method’s proof

| Seed | The run read | Shape | Futures | Run-out year from the rows = the seed’s own run | Run out (rows) | Run out (the seed’s own run) | The seed’s own share lasting | Largest growth gap | Rows whose living flags disagree | Largest gap in the savings identity (share of the year’s savings) |
|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, no budget | 2,000 | 2,000 of 2,000 | 239 | 239 | 88.05% | 7.3e-15 | 0 | 5.6e-16 |
| `borderline` | retired | ages 68/70, stop 64/66, claim 67/67, 56% stocks, no budget | 2,000 | 2,000 of 2,000 | 637 | 637 | 68.15% | 8.1e-14 | 0 | 6.0e-16 |
| `offtracktypical` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, no budget | 2,000 | 2,000 of 2,000 | 1,440 | 1,440 | 28.00% | 2.4e-14 | 0 | 4.0e-16 |
| `failing` | retired | ages 72/73, stop 66/65, claim 67/67, 40% stocks, no budget | 2,000 | 2,000 of 2,000 | 2,000 | 2,000 | 0.00% | 0.0e+0 | 0 | 0.0e+0 |
| `budget` | retired | ages 68/70, stop 64/66, claim 67/67, 56% stocks, budget | 2,000 | 2,000 of 2,000 | 598 | 598 | 70.10% | 1.1e-12 | 0 | 5.2e-16 |
| `surpluswidestrelief` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, budget, other income | 2,000 | 2,000 of 2,000 | 95 | 95 | 95.25% | 1.9e-13 | 0 | 5.2e-16 |
| `health` | retired | ages 61/59, stop 60/58, claim 67/67, 61% stocks, no budget, conversion, pre-65 cover | 2,000 | 2,000 of 2,000 | 110 | 110 | 94.50% | 1.7e-13 | 0 | 5.8e-16 |
| `healthss` | retired | ages 62/62, stop 60/58, claim 62/62, 61% stocks, no budget, conversion, pre-65 cover | 2,000 | 2,000 of 2,000 | 0 | 0 | 100.00% | 8.9e-16 | 0 | 7.1e-16 |
| `healthgap` | retired | ages 61/40, stop 60/40, claim 67/67, 61% stocks, no budget, conversion, pre-65 cover | 2,000 | 2,000 of 2,000 | 837 | 837 | 58.15% | 1.1e-12 | 0 | 6.4e-16 |
| `healthline` | retired | ages 61/59, stop 60/58, claim 67/67, 61% stocks, no budget, conversion, pre-65 cover | 2,000 | 2,000 of 2,000 | 102 | 102 | 94.90% | 3.3e-14 | 0 | 5.3e-16 |
| `surplus` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, no budget | 2,000 | 2,000 of 2,000 | 0 | 0 | 100.00% | 6.7e-16 | 0 | 5.0e-16 |
| `inherited` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, no budget, inherited IRA | 2,000 | 2,000 of 2,000 | 22 | 22 | 98.90% | 3.9e-15 | 0 | 8.8e-16 |
| `mortgage` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, no budget, loan | 2,000 | 2,000 of 2,000 | 1,052 | 1,052 | 47.40% | 3.4e-13 | 0 | 4.3e-16 |
| `homesale` | retired | ages 66/65, stop 65/63, claim 67/67, 60% stocks, no budget, one-time money | 2,000 | 2,000 of 2,000 | 55 | 55 | 97.25% | 1.6e-14 | 0 | 4.9e-16 |
| `date` | still working, stops in 9 years (its entered date) | ages 58/60, stop 67/58, claim 67/67, 98% stocks, no budget, pre-65 cover | 16,000 | 16,000 of 16,000 | 2,081 | 2,081 | 86.99% | 2.4e-13 | 0 | 7.4e-16 |
| `date65` | still working, stops in 0 years (its entered date) | ages 66/65, stop 66/63, claim 67/67, 98% stocks, no budget | 16,000 | 16,000 of 16,000 | 1,234 | 1,234 | 92.29% | 1.3e-11 | 0 | 7.0e-16 |
| `dip` | still working, stops in 5 years (its entered date) | ages 57/57, stop 62/62, claim 62/62, 97% stocks, budget, conversion, pre-65 cover | 16,000 | 16,000 of 16,000 | 1,816 | 1,816 | 88.65% | 1.3e-11 | 0 | 7.0e-16 |
| `datesplit` | still working, stops in 9 years (its entered date) | ages 58/59, stop 67/68, claim 67/67, 67% stocks, budget, pre-65 cover | 16,000 | 16,000 of 16,000 | 2,350 | 2,350 | 85.31% | 4.4e-13 | 0 | 6.8e-16 |
| `daterepeat` | still working, stops in 7 years (its entered date) | ages 57/57, stop 64/64, claim 62/62, 97% stocks, budget, conversion, pre-65 cover | 16,000 | 16,000 of 16,000 | 1,908 | 1,908 | 88.08% | 7.9e-12 | 0 | 6.3e-16 |
| `datefixed` | still working, stops in 0 years (its entered date) | ages 57/57, stop 57/57, claim 62/62, 97% stocks, budget (a line at its own rate), conversion, pre-65 cover | 16,000 | 16,000 of 16,000 | 770 | 770 | 95.19% | 6.3e-13 | 0 | 6.6e-16 |

| Seed | Futures | The rule never starts (no living year with everyone retired) | It starts in a year the money has already run out | In play: the start year is funded | Start year, the middle future (first person’s age) | Start year 0 |
|---|---|---|---|---|---|---|
| `retired` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `borderline` | 2,000 | 0 | 0 | 2,000 | year 0 (age 68) | 2,000 (100.0%) |
| `offtracktypical` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `failing` | 2,000 | 0 | 2,000 | 0 | none in play | 0 of 0 |
| `budget` | 2,000 | 0 | 0 | 2,000 | year 0 (age 68) | 2,000 (100.0%) |
| `surpluswidestrelief` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `health` | 2,000 | 0 | 0 | 2,000 | year 0 (age 61) | 2,000 (100.0%) |
| `healthss` | 2,000 | 0 | 0 | 2,000 | year 0 (age 62) | 2,000 (100.0%) |
| `healthgap` | 2,000 | 0 | 0 | 2,000 | year 0 (age 61) | 2,000 (100.0%) |
| `healthline` | 2,000 | 0 | 0 | 2,000 | year 0 (age 61) | 2,000 (100.0%) |
| `surplus` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `inherited` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `mortgage` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `homesale` | 2,000 | 0 | 0 | 2,000 | year 0 (age 66) | 2,000 (100.0%) |
| `date` | 16,000 | 16 | 0 | 15,984 | year 9 (age 67) | 0 (0.0%) |
| `date65` | 16,000 | 0 | 0 | 16,000 | year 0 (age 66) | 16,000 (100.0%) |
| `dip` | 16,000 | 0 | 0 | 16,000 | year 5 (age 62) | 0 (0.0%) |
| `datesplit` | 16,000 | 13 | 0 | 15,987 | year 9 (age 67) | 0 (0.0%) |
| `daterepeat` | 16,000 | 0 | 0 | 16,000 | year 7 (age 64) | 0 (0.0%) |
| `datefixed` | 16,000 | 0 | 0 | 16,000 | year 0 (age 57) | 16,000 (100.0%) |

## The skipped raise: how often the year’s return would fire it (read from the return alone, exact)

A rule year is a year from the rule’s start with a living year after it, in every future whose rule starts, counted whether or not the money has run out as entered (the shares are the same over funded years alone). The nominal test is the plan’s (KTD5): the real return at or below 1/(1 + 3%) − 1. The real test is the reading KTD5 rejected.

| Seed | Rule years, all futures | Nominal return zero or less | Skips per future: middle (1 in 10 lowest to 1 in 10 highest) | Futures with at least one skip (of those whose rule starts) | Real return zero or less (rejected) | Skips per future under it: middle |
|---|---|---|---|---|---|---|
| `retired` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `borderline` | 45,273 | 13,183 (29.1%) | 6 (3 to 11) | 1,986 (99.3%) | 18,246 (40.3%) | 9 |
| `offtracktypical` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `failing` | 39,777 | 10,144 (25.5%) | 5 (2 to 9) | 1,958 (97.9%) | 15,723 (39.5%) | 8 |
| `budget` | 45,273 | 13,195 (29.1%) | 6 (3 to 11) | 1,987 (99.4%) | 18,251 (40.3%) | 9 |
| `surpluswidestrelief` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `health` | 62,678 | 18,650 (29.8%) | 9 (5 to 14) | 2,000 (100.0%) | 25,306 (40.4%) | 12 |
| `healthss` | 58,620 | 17,580 (30.0%) | 9 (5 to 13) | 1,996 (99.8%) | 23,895 (40.8%) | 12 |
| `healthgap` | 94,496 | 28,277 (29.9%) | 14 (9 to 19) | 2,000 (100.0%) | 38,226 (40.5%) | 19 |
| `healthline` | 62,678 | 18,650 (29.8%) | 9 (5 to 14) | 2,000 (100.0%) | 25,306 (40.4%) | 12 |
| `surplus` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `inherited` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `mortgage` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `homesale` | 51,539 | 15,463 (30.0%) | 8 (4 to 12) | 1,993 (99.7%) | 20,976 (40.7%) | 10 |
| `date` | 374,225 | 131,686 (35.2%) | 8 (4 to 13) | 15,891 (99.4%) | 156,976 (41.9%) | 10 |
| `date65` | 413,652 | 145,628 (35.2%) | 9 (5 to 14) | 15,966 (99.8%) | 173,583 (42.0%) | 11 |
| `dip` | 466,460 | 163,426 (35.0%) | 10 (6 to 15) | 15,989 (99.9%) | 195,233 (41.9%) | 12 |
| `datesplit` | 380,172 | 118,904 (31.3%) | 7 (3 to 12) | 15,880 (99.3%) | 155,781 (41.0%) | 10 |
| `daterepeat` | 434,460 | 152,207 (35.0%) | 9 (5 to 14) | 15,977 (99.9%) | 181,807 (41.8%) | 11 |
| `datefixed` | 546,460 | 191,357 (35.0%) | 12 (7 to 17) | 16,000 (100.0%) | 228,694 (41.9%) | 14 |

## The drift from skips alone (a skip reads only the year’s return; exact but for the run-out year)

Living spending under the rule against the plan, before the essentials stop it (R7 is not applied here; U4 reads it through the rule). Each figure is over the futures with someone living at that age of the first person; a future whose rule has not started counts at 100%. The rule stops reacting once the money is gone (R5o), and under the rule that year comes no earlier than it does as entered, so two readings bracket the real figure: "frozen" stops the skips in the year the money ran out as entered, "never frozen" lets them run on. Where few futures have run out the two are the same.

| Seed | First person’s age | Futures with someone living (of all) | Of them, run out as entered by then | Middle future: spending against the plan, frozen at the entered run-out (skip sized by the price index) | The 1 in 10 lowest, frozen | Middle, never frozen | The 1 in 10 lowest, never frozen | Middle, never frozen, skip sized by the market’s 3% | Middle, never frozen, under the rejected real-return test |
|---|---|---|---|---|---|---|---|---|---|
| `retired` | 80 | 1,896 (94.8%) | 0 (0.0%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `retired` | 85 | 1,679 (84.0%) | 22 (1.3%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `retired` | 90 | 1,316 (65.8%) | 108 (8.2%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `borderline` | 80 | 1,871 (93.5%) | 2 (0.1%) | 91.0% | 85.4% | 91.0% | 85.4% | 91.5% | 86.8% |
| `borderline` | 85 | 1,621 (81.0%) | 136 (8.4%) | 87.4% | 82.1% | 87.4% | 81.5% | 86.3% | 82.7% |
| `borderline` | 90 | 1,157 (57.9%) | 338 (29.2%) | 84.7% | 79.5% | 84.7% | 78.3% | 83.7% | 78.9% |
| `offtracktypical` | 80 | 1,896 (94.8%) | 319 (16.8%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `offtracktypical` | 85 | 1,679 (84.0%) | 893 (53.2%) | 86.8% | 82.1% | 85.4% | 79.6% | 83.7% | 80.8% |
| `offtracktypical` | 90 | 1,316 (65.8%) | 1,002 (76.1%) | 85.4% | 80.8% | 82.7% | 76.5% | 81.3% | 77.1% |
| `failing` | 80 | 1,929 (96.5%) | 1,929 (100.0%) | 100.0% | 100.0% | 93.9% | 88.2% | 94.3% | 91.0% |
| `failing` | 85 | 1,755 (87.8%) | 1,755 (100.0%) | 100.0% | 100.0% | 91.7% | 85.4% | 91.5% | 86.1% |
| `failing` | 90 | 1,297 (64.8%) | 1,297 (100.0%) | 100.0% | 100.0% | 88.9% | 82.1% | 88.8% | 82.1% |
| `budget` | 80 | 1,871 (93.5%) | 0 (0.0%) | 91.0% | 85.4% | 91.0% | 85.4% | 91.5% | 86.8% |
| `budget` | 85 | 1,621 (81.0%) | 89 (5.5%) | 87.4% | 81.5% | 87.4% | 81.5% | 86.3% | 82.7% |
| `budget` | 90 | 1,157 (57.9%) | 273 (23.6%) | 84.7% | 78.9% | 84.7% | 78.3% | 83.7% | 78.9% |
| `surpluswidestrelief` | 80 | 1,896 (94.8%) | 0 (0.0%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `surpluswidestrelief` | 85 | 1,679 (84.0%) | 12 (0.7%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `surpluswidestrelief` | 90 | 1,316 (65.8%) | 31 (2.4%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `health` | 80 | 1,916 (95.8%) | 0 (0.0%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `health` | 85 | 1,717 (85.9%) | 18 (1.0%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `health` | 90 | 1,345 (67.3%) | 41 (3.0%) | 80.2% | 73.5% | 80.2% | 73.5% | 76.6% | 73.5% |
| `healthss` | 80 | 1,865 (93.3%) | 0 (0.0%) | 86.8% | 80.2% | 86.8% | 80.2% | 86.3% | 82.1% |
| `healthss` | 85 | 1,669 (83.5%) | 0 (0.0%) | 83.4% | 76.5% | 83.4% | 76.5% | 81.3% | 78.3% |
| `healthss` | 90 | 1,246 (62.3%) | 0 (0.0%) | 80.8% | 73.5% | 80.8% | 73.5% | 78.9% | 74.7% |
| `healthgap` | 80 | 2,000 (100.0%) | 38 (1.9%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `healthgap` | 85 | 2,000 (100.0%) | 180 (9.0%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `healthgap` | 90 | 1,950 (97.5%) | 363 (18.6%) | 80.2% | 74.6% | 79.5% | 72.9% | 76.6% | 73.5% |
| `healthline` | 80 | 1,916 (95.8%) | 0 (0.0%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `healthline` | 85 | 1,717 (85.9%) | 18 (1.0%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `healthline` | 90 | 1,345 (67.3%) | 41 (3.0%) | 80.2% | 73.5% | 80.2% | 73.5% | 76.6% | 73.5% |
| `surplus` | 80 | 1,896 (94.8%) | 0 (0.0%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `surplus` | 85 | 1,679 (84.0%) | 0 (0.0%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `surplus` | 90 | 1,316 (65.8%) | 0 (0.0%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `inherited` | 80 | 1,896 (94.8%) | 0 (0.0%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `inherited` | 85 | 1,679 (84.0%) | 0 (0.0%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `inherited` | 90 | 1,316 (65.8%) | 1 (0.1%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `mortgage` | 80 | 1,896 (94.8%) | 108 (5.7%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `mortgage` | 85 | 1,679 (84.0%) | 464 (27.6%) | 85.4% | 80.8% | 85.4% | 79.6% | 83.7% | 80.8% |
| `mortgage` | 90 | 1,316 (65.8%) | 686 (52.1%) | 84.0% | 78.9% | 82.7% | 76.5% | 81.3% | 77.1% |
| `homesale` | 80 | 1,896 (94.8%) | 0 (0.0%) | 88.9% | 83.4% | 88.9% | 83.4% | 88.8% | 84.7% |
| `homesale` | 85 | 1,679 (84.0%) | 0 (0.0%) | 85.4% | 79.6% | 85.4% | 79.6% | 83.7% | 80.8% |
| `homesale` | 90 | 1,316 (65.8%) | 5 (0.4%) | 82.7% | 76.5% | 82.7% | 76.5% | 81.3% | 77.1% |
| `date` | 80 | 14,694 (91.8%) | 379 (2.6%) | 88.8% | 84.7% | 88.8% | 84.7% | 86.3% | 88.8% |
| `date` | 85 | 12,765 (79.8%) | 922 (7.2%) | 86.7% | 80.8% | 86.7% | 80.8% | 83.7% | 82.7% |
| `date` | 90 | 9,180 (57.4%) | 1,184 (12.9%) | 82.7% | 77.0% | 82.7% | 77.0% | 78.9% | 78.9% |
| `date65` | 80 | 15,128 (94.5%) | 12 (0.1%) | 86.8% | 81.5% | 86.8% | 81.5% | 86.3% | 84.7% |
| `date65` | 85 | 13,658 (85.4%) | 209 (1.5%) | 83.4% | 77.1% | 83.4% | 77.1% | 81.3% | 80.2% |
| `date65` | 90 | 10,419 (65.1%) | 553 (5.3%) | 80.2% | 74.1% | 80.2% | 73.5% | 78.9% | 76.5% |
| `dip` | 80 | 14,935 (93.3%) | 625 (4.2%) | 85.4% | 79.5% | 85.4% | 79.5% | 83.7% | 82.7% |
| `dip` | 85 | 13,191 (82.4%) | 936 (7.1%) | 82.1% | 75.8% | 82.1% | 75.8% | 78.9% | 78.3% |
| `dip` | 90 | 9,882 (61.8%) | 1,027 (10.4%) | 78.9% | 72.9% | 78.3% | 72.3% | 74.4% | 74.6% |
| `datesplit` | 80 | 14,815 (92.6%) | 156 (1.1%) | 90.9% | 86.7% | 90.9% | 86.7% | 88.8% | 88.8% |
| `datesplit` | 85 | 13,003 (81.3%) | 676 (5.2%) | 86.7% | 82.7% | 86.7% | 82.7% | 83.7% | 84.7% |
| `datesplit` | 90 | 9,516 (59.5%) | 1,148 (12.1%) | 84.7% | 78.9% | 84.7% | 78.9% | 81.3% | 80.8% |
| `daterepeat` | 80 | 14,935 (93.3%) | 589 (3.9%) | 86.7% | 82.1% | 86.7% | 82.1% | 83.7% | 84.7% |
| `daterepeat` | 85 | 13,191 (82.4%) | 1,001 (7.6%) | 84.0% | 78.3% | 84.0% | 77.7% | 81.3% | 80.8% |
| `daterepeat` | 90 | 9,882 (61.8%) | 1,120 (11.3%) | 80.8% | 74.6% | 80.2% | 74.1% | 76.6% | 77.0% |
| `datefixed` | 80 | 14,935 (93.3%) | 179 (1.2%) | 80.8% | 74.1% | 80.8% | 74.1% | 78.9% | 77.1% |
| `datefixed` | 85 | 13,191 (82.4%) | 353 (2.7%) | 77.1% | 71.2% | 77.1% | 70.7% | 74.4% | 73.5% |
| `datefixed` | 90 | 9,882 (61.8%) | 447 (4.5%) | 74.1% | 67.9% | 74.1% | 67.4% | 70.1% | 70.1% |

## The steady future and the rough future

One future each (the year-by-year table’s two). The crossings are at B9’s rate with the skip off.

| Seed | Future | As entered | Skips | First crossing, starting rate = the start year’s own watched rate | First crossing, starting rate = the start year’s whole outflow over savings, before income | The watched rate as entered over the start year’s, the rule’s first ten years (under 80% is below the lower rail) | Floor and Ceiling: savings first at or under 85% of the start year’s (as entered, indicative) |
|---|---|---|---|---|---|---|---|
| `retired` | steady | lasts | 0 in 26 rule years | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | 100%, 70%, 39%, 42%, 43%, 44%, 45%, 46%, 47%, 49% | year 9 (age 75) |
| `retired` | rough | runs out in year 25 (age 91) | 7 in 26 rule years, the first after year 0 | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 8 years running as entered; by arithmetic 3 raises running, to 133% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 8 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 76%, 42%, 45%, 51%, 54%, 56%, 56%, 67%, 87% | year 3 (age 69) |
| `borderline` | steady | lasts | 0 in 23 rule years | a cut from year 5 (age 73): either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | a raise from year 0 (age 68): the start year itself; under the lower rail 10 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 103%, 107%, 115%, 120%, 125%, 131%, 138%, 146%, 155% | year 6 (age 74) |
| `borderline` | rough | runs out in year 16 (age 84) | 6 in 23 rule years, the first after year 0 | a cut from year 3 (age 71): a market move and a plan change, both needed (the year’s tax stepping) | a raise from year 0 (age 68): the start year itself; under the lower rail 6 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 111%, 113%, 122%, 142%, 155%, 165%, 170%, 209%, 284% | year 4 (age 72) |
| `offtracktypical` | steady | runs out in year 18 (age 84) | 0 in 26 rule years | a raise from year 2 (age 68): the plan alone: an event that year (a claim starting); under the lower rail 4 years running as entered; by arithmetic 2 raises running, to 121% of the plan | a raise from year 2 (age 68): the plan alone: an event that year (a claim starting); under the lower rail 4 years running as entered; by arithmetic 2 raises running, to 121% of the plan | 100%, 82%, 64%, 69%, 73%, 78%, 83%, 90%, 97%, 106% | year 3 (age 69) |
| `offtracktypical` | rough | runs out in year 13 (age 79) | 7 in 26 rule years, the first after year 0 | a raise from year 2 (age 68): the plan alone: an event that year (a claim starting); under the lower rail 2 years running as entered; by arithmetic 1 raises running, to 110% of the plan | a raise from year 2 (age 68): the plan alone: an event that year (a claim starting); under the lower rail 2 years running as entered; by arithmetic 1 raises running, to 110% of the plan | 100%, 89%, 68%, 74%, 88%, 99%, 108%, 115%, 149%, 220% | year 1 (age 67) |
| `failing` | steady | runs out in year 0 (age 72) | 0 in 20 rule years | crosses no rail | crosses no rail | no rate | never |
| `failing` | rough | runs out in year 0 (age 72) | 6 in 20 rule years | crosses no rail | crosses no rail | no rate | never |
| `budget` | steady | lasts | 0 in 23 rule years | a cut from year 5 (age 73): the plan alone: an event that year (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)) | a raise from year 0 (age 68): the start year itself; under the lower rail 12 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 102%, 105%, 112%, 116%, 121%, 125%, 131%, 136%, 143% | year 7 (age 75) |
| `budget` | rough | runs out in year 18 (age 86) | 6 in 23 rule years, the first after year 0 | a cut from year 4 (age 72): the markets alone | a raise from year 0 (age 68): the start year itself; under the lower rail 8 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 110%, 111%, 119%, 137%, 149%, 156%, 159%, 192%, 257% | year 4 (age 72) |
| `surpluswidestrelief` | steady | lasts | 0 in 26 rule years | a cut from year 9 (age 75): the plan alone: an event that year (required withdrawals starting (their tax)) | a raise from year 0 (age 66): the start year itself; under the lower rail 14 years running as entered; by arithmetic 8 raises running, to 214% of the plan | 100%, 98%, 98%, 98%, 98%, 98%, 98%, 99%, 100%, 356% | never |
| `surpluswidestrelief` | rough | lasts | 7 in 26 rule years, the first after year 0 | a cut from year 5 (age 71): a market move and a plan change, both needed (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)) | a raise from year 0 (age 66): the start year itself; under the lower rail 14 years running as entered; by arithmetic 7 raises running, to 195% of the plan | 100%, 106%, 104%, 104%, 116%, 120%, 120%, 117%, 136%, 373% | year 9 (age 75) |
| `health` | steady | lasts | 0 in 32 rule years | a raise from year 6 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 1 raises running, to 110% of the plan | a raise from year 6 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 1 raises running, to 110% of the plan | 100%, 103%, 107%, 111%, 104%, 107%, 77%, 78%, 52%, 53% | year 5 (age 66) |
| `health` | rough | lasts | 7 in 32 rule years, the first after year 0 | a cut from year 5 (age 66): the markets alone | a cut from year 5 (age 66): the markets alone | 100%, 102%, 102%, 106%, 120%, 129%, 94%, 94%, 72%, 91% | year 4 (age 65) |
| `healthss` | steady | lasts | 0 in 30 rule years | a cut from year 1 (age 63): the plan alone: an event that year (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)) | a raise from year 0 (age 62): the start year itself; under the lower rail 18 years running as entered; by arithmetic 7 raises running, to 195% of the plan | 100%, 155%, 155%, 99%, 77%, 77%, 77%, 78%, 79%, 80% | never |
| `healthss` | rough | lasts | 7 in 30 rule years, the first after year 0 | a cut from year 9 (age 71): the markets alone | a raise from year 0 (age 62): the start year itself; under the lower rail 18 years running as entered; by arithmetic 5 raises running, to 161% of the plan | 100%, 106%, 105%, 102%, 91%, 94%, 93%, 90%, 104%, 131% | year 8 (age 70) |
| `healthgap` | steady | runs out in year 48 (age 109) | 0 in 48 rule years | a raise from year 6 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 2 years running as entered; by arithmetic 1 raises running, to 110% of the plan | a raise from year 6 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 2 years running as entered; by arithmetic 1 raises running, to 110% of the plan | 100%, 103%, 107%, 111%, 102%, 105%, 78%, 80%, 82%, 84% | year 5 (age 66) |
| `healthgap` | rough | runs out in year 22 (age 83) | 7 in 48 rule years, the first after year 0 | a cut from year 5 (age 66): the markets alone | a cut from year 5 (age 66): the markets alone | 100%, 101%, 102%, 106%, 118%, 127%, 96%, 96%, 114%, 148% | year 4 (age 65) |
| `healthline` | steady | lasts | 0 in 32 rule years | a raise from year 8 (age 69): the plan alone: an event that year (a claim starting); under the lower rail 11 years running as entered; by arithmetic 3 raises running, to 133% of the plan | a raise from year 8 (age 69): the plan alone: an event that year (a claim starting); under the lower rail 11 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 103%, 105%, 108%, 116%, 120%, 82%, 84%, 56%, 57% | year 6 (age 67) |
| `healthline` | rough | lasts | 7 in 32 rule years, the first after year 0 | a cut from year 4 (age 65): the markets alone | a cut from year 4 (age 65): the markets alone | 100%, 112%, 112%, 116%, 140%, 153%, 103%, 103%, 78%, 100% | year 4 (age 65) |
| `surplus` | steady | lasts | 0 in 26 rule years | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 7 raises running, to 195% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 7 raises running, to 195% of the plan | 100%, 55%, 19%, 19%, 19%, 19%, 19%, 19%, 19%, 47% | never |
| `surplus` | rough | lasts | 7 in 26 rule years, the first after year 0 | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 5 raises running, to 161% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 5 raises running, to 161% of the plan | 100%, 59%, 21%, 20%, 23%, 23%, 23%, 22%, 26%, 55% | year 8 (age 74) |
| `inherited` | steady | lasts | 0 in 26 rule years | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | 100%, 69%, 41%, 43%, 44%, 44%, 40%, 71%, 42%, 46% | never |
| `inherited` | rough | lasts | 7 in 26 rule years, the first after year 0 | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 11 years running as entered; by arithmetic 3 raises running, to 133% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 11 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 74%, 43%, 45%, 50%, 52%, 49%, 77%, 56%, 72% | year 4 (age 70) |
| `mortgage` | steady | runs out in year 23 (age 89) | 0 in 26 rule years | a raise from year 1 (age 67): the plan alone: several small changes that year; under the lower rail 9 years running as entered; by arithmetic 2 raises running, to 121% of the plan | a raise from year 1 (age 67): the plan alone: several small changes that year; under the lower rail 9 years running as entered; by arithmetic 2 raises running, to 121% of the plan | 100%, 79%, 58%, 62%, 64%, 67%, 69%, 72%, 76%, 80% | year 3 (age 69) |
| `mortgage` | rough | runs out in year 15 (age 81) | 7 in 26 rule years, the first after year 0 | a raise from year 2 (age 68): the plan alone: an event that year (a claim starting); under the lower rail 3 years running as entered; by arithmetic 2 raises running, to 121% of the plan | a raise from year 2 (age 68): the plan alone: an event that year (a claim starting); under the lower rail 3 years running as entered; by arithmetic 2 raises running, to 121% of the plan | 100%, 86%, 62%, 66%, 77%, 84%, 89%, 91%, 113%, 156% | year 1 (age 67) |
| `homesale` | steady | lasts | 0 in 26 rule years | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 3 years running as entered; by arithmetic 3 raises running, to 133% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 3 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 70%, 39%, 41%, 193%, 32%, 51%, 33%, 34%, 37% | never |
| `homesale` | rough | lasts | 7 in 26 rule years, the first after year 0 | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 3 years running as entered; by arithmetic 3 raises running, to 133% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 3 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 75%, 41%, 44%, 230%, 37%, 59%, 37%, 43%, 55% | year 3 (age 69) |
| `date` | steady | lasts | 0 in 24 rule years | crosses no rail | a raise from year 9 (age 67): the start year itself; under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | 100%, 100%, 100%, 99%, 99%, 99%, 99%, 99%, 105%, 105% | never |
| `date` | rough | runs out in year 30 (age 88) | 5 in 24 rule years, the first after year 11 | a cut from year 13 (age 71): the markets alone | a raise from year 9 (age 67): the start year itself; under the lower rail 7 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 91%, 96%, 120%, 124%, 131%, 135%, 180%, 179%, 181% | year 12 (age 70) |
| `date65` | steady | lasts | 0 in 26 rule years | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | 100%, 69%, 40%, 41%, 41%, 41%, 41%, 41%, 41%, 46% | never |
| `date65` | rough | lasts | 8 in 26 rule years, the first after year 0 | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 8 years running as entered; by arithmetic 3 raises running, to 133% of the plan | a raise from year 1 (age 67): the plan alone: an event that year (a claim starting); under the lower rail 8 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 80%, 44%, 46%, 55%, 58%, 58%, 55%, 72%, 105% | year 1 (age 67) |
| `dip` | steady | lasts | 0 in 30 rule years | a raise from year 8 (age 65): the plan alone: an event that year (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)); under the lower rail 15 years running as entered; by arithmetic 12 raises running, to 314% of the plan | a raise from year 5 (age 62): the start year itself; under the lower rail 1 years running as entered; by arithmetic 1 raises running, to 110% of the plan | 100%, 108%, 116%, 64%, 18%, 17%, 17%, 17%, 17%, 17% | year 8 (age 65) |
| `dip` | rough | lasts | 7 in 30 rule years, the first after year 7 | a raise from year 9 (age 66): the plan alone: a crossing a middle market would have made in an earlier year; under the lower rail 14 years running as entered; by arithmetic 4 raises running, to 146% of the plan | a raise from year 5 (age 62): the start year itself; under the lower rail 1 years running as entered; by arithmetic 1 raises running, to 110% of the plan | 100%, 111%, 119%, 87%, 37%, 33%, 34%, 42%, 43%, 44% | year 8 (age 65) |
| `datesplit` | steady | lasts | 0 in 24 rule years | a cut from year 21 (age 79): either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | a raise from year 9 (age 67): the start year itself; under the lower rail 13 years running as entered; by arithmetic 4 raises running, to 146% of the plan | 100%, 101%, 102%, 103%, 104%, 105%, 106%, 107%, 114%, 116% | year 27 (age 85) |
| `datesplit` | rough | runs out in year 32 (age 90) | 3 in 24 rule years, the first after year 11 | a cut from year 12 (age 70): a market move and a plan change, both needed | a raise from year 9 (age 67): the start year itself; under the lower rail 7 years running as entered; by arithmetic 3 raises running, to 133% of the plan | 100%, 96%, 102%, 120%, 125%, 133%, 141%, 175%, 174%, 176% | year 12 (age 70) |
| `daterepeat` | steady | lasts | 0 in 28 rule years | a raise from year 8 (age 65): the plan alone: an event that year (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)); under the lower rail 15 years running as entered; by arithmetic 9 raises running, to 236% of the plan | a raise from year 8 (age 65): the plan alone: an event that year (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)); under the lower rail 15 years running as entered; by arithmetic 9 raises running, to 236% of the plan | 100%, 40%, 41%, 42%, 9%, 38%, 9%, 9%, 9%, 9% | never |
| `daterepeat` | rough | runs out in year 35 (age 92) | 7 in 28 rule years, the first after year 7 | a raise from year 8 (age 65): the plan alone: several small changes that year; under the lower rail 1 years running as entered; by arithmetic 1 raises running, to 110% of the plan | a raise from year 8 (age 65): the plan alone: an event that year (premiums changing (a step at 65 or at a surcharge line, or their yearly growth)); under the lower rail 4 years running as entered; by arithmetic 2 raises running, to 121% of the plan | 100%, 53%, 80%, 79%, 19%, 97%, 26%, 27%, 27%, 34% | year 8 (age 65) |
| `datefixed` | steady | lasts | 0 in 35 rule years | a raise from year 4 (age 61): the plan alone: an event that year (the spending stepping); under the lower rail 19 years running as entered; by arithmetic 11 raises running, to 285% of the plan | a raise from year 4 (age 61): the plan alone: an event that year (the spending stepping); under the lower rail 19 years running as entered; by arithmetic 11 raises running, to 285% of the plan | 100%, 105%, 111%, 118%, 64%, 18%, 16%, 15%, 18%, 18% | year 3 (age 60) |
| `datefixed` | rough | lasts | 9 in 35 rule years, the first after year 0 | a cut from year 1 (age 58): the markets alone | a cut from year 1 (age 58): the markets alone | 100%, 121%, 124%, 133%, 88%, 26%, 23%, 21%, 32%, 46% | year 1 (age 58) |

## Each future’s first rail crossing at the defaults, the skip off

The crossing’s year and direction are exact from the entered run. Counted over the futures in play (the rule’s start year is funded). A crossing counts before the first person is 80, in a year with a living year after it, never in the first-death year (which sets the starting rate again) and never in the year the money runs out. "Years from the start" is the middle future’s.

Why it crossed is a labelling rule, from two tests on the crossing year. Does the plan alone cross: the year’s own dollars over the savings a middle market would have left (that future’s own savings replayed from the rule’s start: its own withdrawn dollars out each year, the rest grown at the steady future’s rate, its own year-end credits in)? Does the market alone cross: last year’s dollars over the year’s real savings? Where only the plan does, the columns split it by what tipped it on the middle market: one event that year (its own effect added to last year’s dollars is enough, and the largest such is named), several small changes that year, a crossing the middle market would have made in an earlier year (a market move only delayed it), or the plan’s drawdown. The last column is the plan’s first rule (U12 step 4 as first written: the market-alone test by itself), which called a planned drawdown the markets.

### The rate: B9’s reading (R5d): dollars leaving savings to fund the year. The starting rate: the start year’s own watched rate

| Seed | Futures in play | First crossing a raise | First crossing a cut | No crossing | Of those, no rails (starting rate zero) | A raise: years from the start | A cut: years from the start |
|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 1,959 (98.0%) | 31 (1.6%) | 10 (0.5%) | 0 | 1 | 5 |
| `borderline` | 2,000 | 229 (11.5%) | 1,563 (78.1%) | 208 (10.4%) | 0 | 4 | 4 |
| `offtracktypical` | 2,000 | 1,824 (91.2%) | 163 (8.2%) | 13 (0.7%) | 0 | 2 | 6 |
| `failing` | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 |  |  |
| `budget` | 2,000 | 261 (13.1%) | 1,482 (74.1%) | 257 (12.8%) | 0 | 4 | 4 |
| `surpluswidestrelief` | 2,000 | 741 (37.0%) | 1,191 (59.6%) | 68 (3.4%) | 0 | 4 | 6 |
| `health` | 2,000 | 1,351 (67.5%) | 637 (31.9%) | 12 (0.6%) | 0 | 6 | 4 |
| `healthss` | 2,000 | 308 (15.4%) | 1,667 (83.4%) | 25 (1.3%) | 0 | 4 | 1 |
| `healthgap` | 2,000 | 1,232 (61.6%) | 744 (37.2%) | 24 (1.2%) | 0 | 6 | 4 |
| `healthline` | 2,000 | 918 (45.9%) | 1,077 (53.8%) | 5 (0.3%) | 0 | 6 | 3 |
| `surplus` | 2,000 | 1,970 (98.5%) | 26 (1.3%) | 4 (0.2%) | 0 | 1 | 8 |
| `inherited` | 2,000 | 1,960 (98.0%) | 36 (1.8%) | 4 (0.2%) | 0 | 1 | 7 |
| `mortgage` | 2,000 | 1,924 (96.2%) | 63 (3.1%) | 13 (0.7%) | 0 | 1 | 6 |
| `homesale` | 2,000 | 1,952 (97.6%) | 45 (2.3%) | 3 (0.1%) | 0 | 1 | 4 |
| `date` | 15,984 | 6,934 (43.4%) | 8,491 (53.1%) | 559 (3.5%) | 0 | 3 | 3 |
| `date65` | 16,000 | 15,707 (98.2%) | 244 (1.5%) | 49 (0.3%) | 0 | 1 | 4 |
| `dip` | 16,000 | 7,911 (49.4%) | 8,089 (50.6%) | 0 (0.0%) | 0 | 3 | 1 |
| `datesplit` | 15,987 | 5,007 (31.3%) | 9,291 (58.1%) | 1,689 (10.6%) | 0 | 4 | 4 |
| `daterepeat` | 16,000 | 15,992 (100.0%) | 7 (0.0%) | 1 (0.0%) | 0 | 1 | 2 |
| `datefixed` | 16,000 | 7,337 (45.9%) | 8,663 (54.1%) | 0 (0.0%) | 0 | 4 | 2 |

| Seed | Crossings | Count | Crosses on a middle market too, in all (the next columns from "either" on) | The markets alone | Both needed: a market move and a plan change | Either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | The plan alone, in all | Of it: an event that year | Of it: several small changes that year | Of it: delayed from an earlier year | Of it: the plan’s own savings path | The start year itself | The plan change, where one was needed (the plan alone, or with the market) | Called "the markets" by the plan’s first rule |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | first raises | 1,959 | 1,950 (99.5%) | 9 (0.5%) | 0 (0.0%) | 63 (3.2%) | 1,887 (96.3%) | 1,755 (89.6%) | 0 (0.0%) | 132 (6.7%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,755 (100.0%) | 72 (3.7%) |
| `retired` | first cuts | 31 | 12 (38.7%) | 17 (54.8%) | 2 (6.5%) | 9 (29.0%) | 3 (9.7%) | 1 (3.2%) | 0 (0.0%) | 2 (6.5%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 2 (66.7%); no one change was enough (several together) 1 (33.3%) | 26 (83.9%) |
| `borderline` | first raises | 229 | 0 (0.0%) | 229 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 229 (100.0%) |
| `borderline` | first cuts | 1,563 | 530 (33.9%) | 863 (55.2%) | 170 (10.9%) | 487 (31.2%) | 43 (2.8%) | 0 (0.0%) | 0 (0.0%) | 30 (1.9%) | 13 (0.8%) | 0 (0.0%) | the year’s tax stepping 127 (74.7%); no one change was enough (several together) 33 (19.4%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 7 (4.1%); required withdrawals starting (their tax) 3 (1.8%) | 1,350 (86.4%) |
| `offtracktypical` | first raises | 1,824 | 1,013 (55.5%) | 19 (1.0%) | 792 (43.4%) | 139 (7.6%) | 874 (47.9%) | 874 (47.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,628 (97.7%); no one change was enough (several together) 38 (2.3%) | 158 (8.7%) |
| `offtracktypical` | first cuts | 163 | 36 (22.1%) | 121 (74.2%) | 6 (3.7%) | 35 (21.5%) | 1 (0.6%) | 0 (0.0%) | 0 (0.0%) | 1 (0.6%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 4 (66.7%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 2 (33.3%) | 156 (95.7%) |
| `budget` | first raises | 261 | 0 (0.0%) | 261 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 261 (100.0%) |
| `budget` | first cuts | 1,482 | 544 (36.7%) | 757 (51.1%) | 181 (12.2%) | 494 (33.3%) | 50 (3.4%) | 12 (0.8%) | 0 (0.0%) | 37 (2.5%) | 1 (0.1%) | 0 (0.0%) | the year’s tax stepping 112 (58.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 47 (24.4%); no one change was enough (several together) 32 (16.6%); required withdrawals starting (their tax) 2 (1.0%) | 1,251 (84.4%) |
| `surpluswidestrelief` | first raises | 741 | 0 (0.0%) | 741 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 741 (100.0%) |
| `surpluswidestrelief` | first cuts | 1,191 | 449 (37.7%) | 571 (47.9%) | 171 (14.4%) | 84 (7.1%) | 365 (30.6%) | 355 (29.8%) | 1 (0.1%) | 7 (0.6%) | 2 (0.2%) | 0 (0.0%) | required withdrawals starting (their tax) 353 (67.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 169 (32.1%); no one change was enough (several together) 5 (0.9%) | 655 (55.0%) |
| `health` | first raises | 1,351 | 942 (69.7%) | 300 (22.2%) | 109 (8.1%) | 116 (8.6%) | 826 (61.1%) | 646 (47.8%) | 49 (3.6%) | 131 (9.7%) | 0 (0.0%) | 0 (0.0%) | a claim starting 646 (80.3%); no one change was enough (several together) 106 (13.2%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 52 (6.5%) | 416 (30.8%) |
| `health` | first cuts | 637 | 4 (0.6%) | 630 (98.9%) | 3 (0.5%) | 3 (0.5%) | 1 (0.2%) | 0 (0.0%) | 0 (0.0%) | 1 (0.2%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 3 (100.0%) | 633 (99.4%) |
| `healthss` | first raises | 308 | 271 (88.0%) | 29 (9.4%) | 8 (2.6%) | 130 (42.2%) | 141 (45.8%) | 141 (45.8%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 142 (95.3%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 7 (4.7%) | 159 (51.6%) |
| `healthss` | first cuts | 1,667 | 1,426 (85.5%) | 203 (12.2%) | 38 (2.3%) | 2 (0.1%) | 1,424 (85.4%) | 1,423 (85.4%) | 0 (0.0%) | 1 (0.1%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1,429 (97.8%); required withdrawals starting (their tax) 30 (2.1%); the year’s tax stepping 1 (0.1%); no one change was enough (several together) 1 (0.1%) | 205 (12.3%) |
| `healthgap` | first raises | 1,232 | 718 (58.3%) | 352 (28.6%) | 162 (13.1%) | 86 (7.0%) | 632 (51.3%) | 632 (51.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 632 (79.6%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 88 (11.1%); no one change was enough (several together) 74 (9.3%) | 438 (35.6%) |
| `healthgap` | first cuts | 744 | 8 (1.1%) | 734 (98.7%) | 2 (0.3%) | 8 (1.1%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 2 (100.0%) | 742 (99.7%) |
| `healthline` | first raises | 918 | 76 (8.3%) | 307 (33.4%) | 535 (58.3%) | 6 (0.7%) | 70 (7.6%) | 70 (7.6%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 491 (81.2%); no one change was enough (several together) 71 (11.7%); a conversion starting, ending or changing (its tax) 36 (6.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 7 (1.2%) | 313 (34.1%) |
| `healthline` | first cuts | 1,077 | 145 (13.5%) | 786 (73.0%) | 146 (13.6%) | 139 (12.9%) | 6 (0.6%) | 0 (0.0%) | 6 (0.6%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 101 (66.4%); a conversion starting, ending or changing (its tax) 34 (22.4%); no one change was enough (several together) 17 (11.2%) | 925 (85.9%) |
| `surplus` | first raises | 1,970 | 1,951 (99.0%) | 19 (1.0%) | 0 (0.0%) | 59 (3.0%) | 1,892 (96.0%) | 1,892 (96.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,892 (100.0%) | 78 (4.0%) |
| `surplus` | first cuts | 26 | 10 (38.5%) | 13 (50.0%) | 3 (11.5%) | 1 (3.8%) | 9 (34.6%) | 8 (30.8%) | 0 (0.0%) | 1 (3.8%) | 0 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 8 (72.7%); the year’s tax stepping 2 (18.2%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (9.1%) | 14 (53.8%) |
| `inherited` | first raises | 1,960 | 1,950 (99.5%) | 3 (0.2%) | 7 (0.4%) | 63 (3.2%) | 1,887 (96.3%) | 1,810 (92.3%) | 0 (0.0%) | 77 (3.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,810 (99.6%); the year’s tax stepping 7 (0.4%) | 66 (3.4%) |
| `inherited` | first cuts | 36 | 28 (77.8%) | 7 (19.4%) | 1 (2.8%) | 4 (11.1%) | 24 (66.7%) | 22 (61.1%) | 0 (0.0%) | 2 (5.6%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 23 (100.0%) | 11 (30.6%) |
| `mortgage` | first raises | 1,924 | 1,912 (99.4%) | 11 (0.6%) | 1 (0.1%) | 139 (7.2%) | 1,773 (92.2%) | 728 (37.8%) | 1,045 (54.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | no one change was enough (several together) 1,045 (58.9%); a claim starting 728 (41.0%); the spending stepping 1 (0.1%) | 150 (7.8%) |
| `mortgage` | first cuts | 63 | 22 (34.9%) | 41 (65.1%) | 0 (0.0%) | 22 (34.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 63 (100.0%) |
| `homesale` | first raises | 1,952 | 1,950 (99.9%) | 2 (0.1%) | 0 (0.0%) | 56 (2.9%) | 1,894 (97.0%) | 1,773 (90.8%) | 0 (0.0%) | 121 (6.2%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,773 (100.0%) | 58 (3.0%) |
| `homesale` | first cuts | 45 | 38 (84.4%) | 4 (8.9%) | 3 (6.7%) | 5 (11.1%) | 33 (73.3%) | 28 (62.2%) | 0 (0.0%) | 4 (8.9%) | 1 (2.2%) | 0 (0.0%) | the year’s tax stepping 31 (100.0%) | 9 (20.0%) |
| `date` | first raises | 6,934 | 64 (0.9%) | 6,795 (98.0%) | 75 (1.1%) | 64 (0.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 64 (85.3%); no one change was enough (several together) 11 (14.7%) | 6,859 (98.9%) |
| `date` | first cuts | 8,491 | 467 (5.5%) | 7,626 (89.8%) | 398 (4.7%) | 344 (4.1%) | 123 (1.4%) | 77 (0.9%) | 11 (0.1%) | 31 (0.4%) | 4 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 189 (38.9%); no one change was enough (several together) 126 (25.9%); the year’s tax stepping 102 (21.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 69 (14.2%) | 7,970 (93.9%) |
| `date65` | first raises | 15,707 | 15,540 (98.9%) | 167 (1.1%) | 0 (0.0%) | 1,925 (12.3%) | 13,615 (86.7%) | 11,508 (73.3%) | 0 (0.0%) | 2,107 (13.4%) | 0 (0.0%) | 0 (0.0%) | a claim starting 11,508 (100.0%) | 2,092 (13.3%) |
| `date65` | first cuts | 244 | 35 (14.3%) | 182 (74.6%) | 27 (11.1%) | 29 (11.9%) | 6 (2.5%) | 2 (0.8%) | 1 (0.4%) | 3 (1.2%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 19 (63.3%); no one change was enough (several together) 7 (23.3%); required withdrawals starting (their tax) 4 (13.3%) | 211 (86.5%) |
| `dip` | first raises | 7,911 | 6,354 (80.3%) | 1,231 (15.6%) | 326 (4.1%) | 572 (7.2%) | 5,782 (73.1%) | 4,721 (59.7%) | 948 (12.0%) | 113 (1.4%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 4,945 (82.5%); no one change was enough (several together) 1,013 (16.9%); the spending stepping 37 (0.6%) | 1,803 (22.8%) |
| `dip` | first cuts | 8,089 | 1,816 (22.5%) | 6,044 (74.7%) | 229 (2.8%) | 1,796 (22.2%) | 20 (0.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 20 (0.2%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 229 (100.0%) | 7,840 (96.9%) |
| `datesplit` | first raises | 5,007 | 9 (0.2%) | 4,959 (99.0%) | 39 (0.8%) | 9 (0.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 36 (92.3%); no one change was enough (several together) 3 (7.7%) | 4,968 (99.2%) |
| `datesplit` | first cuts | 9,291 | 951 (10.2%) | 7,628 (82.1%) | 712 (7.7%) | 844 (9.1%) | 107 (1.2%) | 52 (0.6%) | 7 (0.1%) | 42 (0.5%) | 6 (0.1%) | 0 (0.0%) | required withdrawals starting (their tax) 312 (40.5%); no one change was enough (several together) 202 (26.2%); the year’s tax stepping 154 (20.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 103 (13.4%) | 8,472 (91.2%) |
| `daterepeat` | first raises | 15,992 | 15,991 (100.0%) | 0 (0.0%) | 1 (0.0%) | 433 (2.7%) | 15,558 (97.3%) | 10,974 (68.6%) | 4,584 (28.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 10,974 (70.5%); no one change was enough (several together) 4,585 (29.5%) | 433 (2.7%) |
| `daterepeat` | first cuts | 7 | 1 (14.3%) | 6 (85.7%) | 0 (0.0%) | 1 (14.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 7 (100.0%) |
| `datefixed` | first raises | 7,337 | 4,820 (65.7%) | 2,323 (31.7%) | 194 (2.6%) | 422 (5.8%) | 4,398 (59.9%) | 4,314 (58.8%) | 0 (0.0%) | 84 (1.1%) | 0 (0.0%) | 0 (0.0%) | the spending stepping 4,482 (99.4%); no one change was enough (several together) 26 (0.6%) | 2,745 (37.4%) |
| `datefixed` | first cuts | 8,663 | 0 (0.0%) | 8,663 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 8,663 (100.0%) |

### The rate: B9’s reading (R5d): dollars leaving savings to fund the year. The starting rate: the start year’s whole outflow over savings, before income

| Seed | Futures in play | First crossing a raise | First crossing a cut | No crossing | Of those, no rails (starting rate zero) | A raise: years from the start | A cut: years from the start |
|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `borderline` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `offtracktypical` | 2,000 | 1,891 (94.5%) | 104 (5.2%) | 5 (0.3%) | 0 | 2 | 6 |
| `failing` | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 |  |  |
| `budget` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `surpluswidestrelief` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `health` | 2,000 | 1,377 (68.8%) | 622 (31.1%) | 1 (0.1%) | 0 | 6 | 4 |
| `healthss` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `healthgap` | 2,000 | 1,232 (61.6%) | 744 (37.2%) | 24 (1.2%) | 0 | 6 | 4 |
| `healthline` | 2,000 | 930 (46.5%) | 1,070 (53.5%) | 0 (0.0%) | 0 | 6 | 3 |
| `surplus` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `inherited` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `mortgage` | 2,000 | 1,976 (98.8%) | 20 (1.0%) | 4 (0.2%) | 0 | 1 | 6 |
| `homesale` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `date` | 15,984 | 15,963 (99.9%) | 0 (0.0%) | 21 (0.1%) | 0 | 0 |  |
| `date65` | 16,000 | 15,957 (99.7%) | 19 (0.1%) | 24 (0.1%) | 0 | 1 | 1 |
| `dip` | 16,000 | 16,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `datesplit` | 15,987 | 15,968 (99.9%) | 0 (0.0%) | 19 (0.1%) | 0 | 0 |  |
| `daterepeat` | 16,000 | 15,999 (100.0%) | 0 (0.0%) | 1 (0.0%) | 0 | 1 |  |
| `datefixed` | 16,000 | 7,337 (45.9%) | 8,663 (54.1%) | 0 (0.0%) | 0 | 4 | 2 |

| Seed | Crossings | Count | Crosses on a middle market too, in all (the next columns from "either" on) | The markets alone | Both needed: a market move and a plan change | Either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | The plan alone, in all | Of it: an event that year | Of it: several small changes that year | Of it: delayed from an earlier year | Of it: the plan’s own savings path | The start year itself | The plan change, where one was needed (the plan alone, or with the market) | Called "the markets" by the plan’s first rule |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 110 (5.5%) | 1,887 (94.5%) | 1,755 (87.9%) | 0 (0.0%) | 132 (6.6%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,755 (100.0%) | 110 (5.5%) |
| `borderline` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `offtracktypical` | first raises | 1,891 | 1,073 (56.7%) | 26 (1.4%) | 792 (41.9%) | 199 (10.5%) | 874 (46.2%) | 874 (46.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,628 (97.7%); no one change was enough (several together) 38 (2.3%) | 225 (11.9%) |
| `offtracktypical` | first cuts | 104 | 2 (1.9%) | 99 (95.2%) | 3 (2.9%) | 2 (1.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 2 (66.7%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (33.3%) | 101 (97.1%) |
| `budget` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `surpluswidestrelief` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `health` | first raises | 1,377 | 981 (71.2%) | 289 (21.0%) | 107 (7.8%) | 155 (11.3%) | 826 (60.0%) | 646 (46.9%) | 49 (3.6%) | 131 (9.5%) | 0 (0.0%) | 0 (0.0%) | a claim starting 646 (80.5%); no one change was enough (several together) 106 (13.2%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 50 (6.2%) | 444 (32.2%) |
| `health` | first cuts | 622 | 0 (0.0%) | 619 (99.5%) | 3 (0.5%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 3 (100.0%) | 619 (99.5%) |
| `healthss` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `healthgap` | first raises | 1,232 | 718 (58.3%) | 352 (28.6%) | 162 (13.1%) | 86 (7.0%) | 632 (51.3%) | 632 (51.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 632 (79.6%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 88 (11.1%); no one change was enough (several together) 74 (9.3%) | 438 (35.6%) |
| `healthgap` | first cuts | 744 | 8 (1.1%) | 734 (98.7%) | 2 (0.3%) | 8 (1.1%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 2 (100.0%) | 742 (99.7%) |
| `healthline` | first raises | 930 | 92 (9.9%) | 304 (32.7%) | 534 (57.4%) | 22 (2.4%) | 70 (7.5%) | 70 (7.5%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 491 (81.3%); no one change was enough (several together) 71 (11.8%); a conversion starting, ending or changing (its tax) 36 (6.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 6 (1.0%) | 326 (35.1%) |
| `healthline` | first cuts | 1,070 | 142 (13.3%) | 782 (73.1%) | 146 (13.6%) | 136 (12.7%) | 6 (0.6%) | 0 (0.0%) | 6 (0.6%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 101 (66.4%); a conversion starting, ending or changing (its tax) 34 (22.4%); no one change was enough (several together) 17 (11.2%) | 918 (85.8%) |
| `surplus` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 105 (5.3%) | 1,892 (94.7%) | 1,892 (94.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,892 (100.0%) | 105 (5.3%) |
| `inherited` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 110 (5.5%) | 1,887 (94.5%) | 1,810 (90.6%) | 0 (0.0%) | 77 (3.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,810 (100.0%) | 110 (5.5%) |
| `mortgage` | first raises | 1,976 | 1,966 (99.5%) | 10 (0.5%) | 0 (0.0%) | 191 (9.7%) | 1,775 (89.8%) | 728 (36.8%) | 1,045 (52.9%) | 2 (0.1%) | 0 (0.0%) | 0 (0.0%) | no one change was enough (several together) 1,045 (58.9%); a claim starting 728 (41.1%) | 201 (10.2%) |
| `mortgage` | first cuts | 20 | 1 (5.0%) | 19 (95.0%) | 0 (0.0%) | 1 (5.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 20 (100.0%) |
| `homesale` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 103 (5.2%) | 1,894 (94.8%) | 1,773 (88.8%) | 0 (0.0%) | 121 (6.1%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,773 (100.0%) | 103 (5.2%) |
| `date` | first raises | 15,963 | 15,963 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 15,963 (100.0%) | none | 0 (0.0%) |
| `date65` | first raises | 15,957 | 15,952 (100.0%) | 5 (0.0%) | 0 (0.0%) | 2,337 (14.6%) | 13,615 (85.3%) | 11,508 (72.1%) | 0 (0.0%) | 2,107 (13.2%) | 0 (0.0%) | 0 (0.0%) | a claim starting 11,508 (100.0%) | 2,342 (14.7%) |
| `date65` | first cuts | 19 | 0 (0.0%) | 19 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 19 (100.0%) |
| `dip` | first raises | 16,000 | 16,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 16,000 (100.0%) | none | 0 (0.0%) |
| `datesplit` | first raises | 15,968 | 15,968 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 15,968 (100.0%) | none | 0 (0.0%) |
| `daterepeat` | first raises | 15,999 | 15,999 (100.0%) | 0 (0.0%) | 0 (0.0%) | 3,037 (19.0%) | 12,962 (81.0%) | 12,724 (79.5%) | 238 (1.5%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 12,724 (98.2%); no one change was enough (several together) 238 (1.8%) | 3,037 (19.0%) |
| `datefixed` | first raises | 7,337 | 4,820 (65.7%) | 2,323 (31.7%) | 194 (2.6%) | 422 (5.8%) | 4,398 (59.9%) | 4,314 (58.8%) | 0 (0.0%) | 84 (1.1%) | 0 (0.0%) | 0 (0.0%) | the spending stepping 4,482 (99.4%); no one change was enough (several together) 26 (0.6%) | 2,745 (37.4%) |
| `datefixed` | first cuts | 8,663 | 0 (0.0%) | 8,663 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 8,663 (100.0%) |

### The rate: the same with health premiums left out of the rate. The starting rate: the start year’s own watched rate

| Seed | Futures in play | First crossing a raise | First crossing a cut | No crossing | Of those, no rails (starting rate zero) | A raise: years from the start | A cut: years from the start |
|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 1,960 (98.0%) | 31 (1.6%) | 9 (0.4%) | 0 | 1 | 5 |
| `borderline` | 2,000 | 225 (11.3%) | 1,556 (77.8%) | 219 (10.9%) | 0 | 4 | 3 |
| `offtracktypical` | 2,000 | 1,915 (95.8%) | 75 (3.8%) | 10 (0.5%) | 0 | 1 | 5 |
| `failing` | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 |  |  |
| `budget` | 2,000 | 247 (12.3%) | 1,464 (73.2%) | 289 (14.4%) | 0 | 4 | 4 |
| `surpluswidestrelief` | 2,000 | 67 (3.4%) | 291 (14.5%) | 1,642 (82.1%) | 1,642 | 8 | 9 |
| `health` | 2,000 | 1,099 (54.9%) | 897 (44.9%) | 4 (0.2%) | 0 | 6 | 3 |
| `healthss` | 2,000 | 1,966 (98.3%) | 26 (1.3%) | 8 (0.4%) | 0 | 4 | 13 |
| `healthgap` | 2,000 | 1,059 (52.9%) | 935 (46.8%) | 6 (0.3%) | 0 | 6 | 3 |
| `healthline` | 2,000 | 1,036 (51.8%) | 961 (48.0%) | 3 (0.1%) | 0 | 6 | 3 |
| `surplus` | 2,000 | 1,971 (98.6%) | 25 (1.3%) | 4 (0.2%) | 0 | 1 | 8 |
| `inherited` | 2,000 | 1,960 (98.0%) | 36 (1.8%) | 4 (0.2%) | 0 | 1 | 7 |
| `mortgage` | 2,000 | 1,941 (97.0%) | 48 (2.4%) | 11 (0.5%) | 0 | 1 | 5 |
| `homesale` | 2,000 | 1,952 (97.6%) | 45 (2.3%) | 3 (0.1%) | 0 | 1 | 4 |
| `date` | 15,984 | 6,948 (43.5%) | 8,466 (53.0%) | 570 (3.6%) | 0 | 3 | 3 |
| `date65` | 16,000 | 15,745 (98.4%) | 208 (1.3%) | 47 (0.3%) | 0 | 1 | 3 |
| `dip` | 16,000 | 8,082 (50.5%) | 7,904 (49.4%) | 14 (0.1%) | 0 | 4 | 2 |
| `datesplit` | 15,987 | 5,024 (31.4%) | 9,297 (58.2%) | 1,666 (10.4%) | 0 | 4 | 4 |
| `daterepeat` | 16,000 | 15,905 (99.4%) | 95 (0.6%) | 0 (0.0%) | 0 | 1 | 3 |
| `datefixed` | 16,000 | 7,377 (46.1%) | 8,623 (53.9%) | 0 (0.0%) | 0 | 4 | 2 |

| Seed | Crossings | Count | Crosses on a middle market too, in all (the next columns from "either" on) | The markets alone | Both needed: a market move and a plan change | Either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | The plan alone, in all | Of it: an event that year | Of it: several small changes that year | Of it: delayed from an earlier year | Of it: the plan’s own savings path | The start year itself | The plan change, where one was needed (the plan alone, or with the market) | Called "the markets" by the plan’s first rule |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | first raises | 1,960 | 1,950 (99.5%) | 10 (0.5%) | 0 (0.0%) | 35 (1.8%) | 1,915 (97.7%) | 1,861 (94.9%) | 0 (0.0%) | 54 (2.8%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,861 (100.0%) | 45 (2.3%) |
| `retired` | first cuts | 31 | 12 (38.7%) | 17 (54.8%) | 2 (6.5%) | 9 (29.0%) | 3 (9.7%) | 1 (3.2%) | 0 (0.0%) | 2 (6.5%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 3 (100.0%) | 26 (83.9%) |
| `borderline` | first raises | 225 | 0 (0.0%) | 225 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 225 (100.0%) |
| `borderline` | first cuts | 1,556 | 708 (45.5%) | 672 (43.2%) | 176 (11.3%) | 676 (43.4%) | 32 (2.1%) | 6 (0.4%) | 0 (0.0%) | 26 (1.7%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 179 (98.4%); required withdrawals starting (their tax) 3 (1.6%) | 1,348 (86.6%) |
| `offtracktypical` | first raises | 1,915 | 1,908 (99.6%) | 7 (0.4%) | 0 (0.0%) | 131 (6.8%) | 1,777 (92.8%) | 1,777 (92.8%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,777 (100.0%) | 138 (7.2%) |
| `offtracktypical` | first cuts | 75 | 32 (42.7%) | 40 (53.3%) | 3 (4.0%) | 32 (42.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 3 (100.0%) | 72 (96.0%) |
| `budget` | first raises | 247 | 0 (0.0%) | 247 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 247 (100.0%) |
| `budget` | first cuts | 1,464 | 503 (34.4%) | 770 (52.6%) | 191 (13.0%) | 480 (32.8%) | 23 (1.6%) | 0 (0.0%) | 0 (0.0%) | 17 (1.2%) | 6 (0.4%) | 0 (0.0%) | the year’s tax stepping 189 (99.0%); required withdrawals starting (their tax) 2 (1.0%) | 1,250 (85.4%) |
| `surpluswidestrelief` | first raises | 67 | 2 (3.0%) | 65 (97.0%) | 0 (0.0%) | 2 (3.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 67 (100.0%) |
| `surpluswidestrelief` | first cuts | 291 | 97 (33.3%) | 189 (64.9%) | 5 (1.7%) | 82 (28.2%) | 15 (5.2%) | 0 (0.0%) | 0 (0.0%) | 15 (5.2%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 4 (80.0%); required withdrawals starting (their tax) 1 (20.0%) | 271 (93.1%) |
| `health` | first raises | 1,099 | 763 (69.4%) | 307 (27.9%) | 29 (2.6%) | 75 (6.8%) | 688 (62.6%) | 629 (57.2%) | 0 (0.0%) | 59 (5.4%) | 0 (0.0%) | 0 (0.0%) | a claim starting 629 (95.6%); a conversion starting, ending or changing (its tax) 29 (4.4%) | 382 (34.8%) |
| `health` | first cuts | 897 | 3 (0.3%) | 894 (99.7%) | 0 (0.0%) | 3 (0.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 897 (100.0%) |
| `healthss` | first raises | 1,966 | 1,841 (93.6%) | 48 (2.4%) | 77 (3.9%) | 185 (9.4%) | 1,656 (84.2%) | 1,474 (75.0%) | 0 (0.0%) | 144 (7.3%) | 38 (1.9%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 1,474 (95.0%); the year’s tax stepping 77 (5.0%) | 233 (11.9%) |
| `healthss` | first cuts | 26 | 16 (61.5%) | 8 (30.8%) | 2 (7.7%) | 1 (3.8%) | 15 (57.7%) | 11 (42.3%) | 0 (0.0%) | 4 (15.4%) | 0 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 13 (100.0%) | 9 (34.6%) |
| `healthgap` | first raises | 1,059 | 722 (68.2%) | 298 (28.1%) | 39 (3.7%) | 84 (7.9%) | 638 (60.2%) | 638 (60.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 638 (94.2%); a conversion starting, ending or changing (its tax) 39 (5.8%) | 382 (36.1%) |
| `healthgap` | first cuts | 935 | 12 (1.3%) | 923 (98.7%) | 0 (0.0%) | 12 (1.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 935 (100.0%) |
| `healthline` | first raises | 1,036 | 643 (62.1%) | 331 (31.9%) | 62 (6.0%) | 50 (4.8%) | 593 (57.2%) | 550 (53.1%) | 0 (0.0%) | 43 (4.2%) | 0 (0.0%) | 0 (0.0%) | a claim starting 550 (89.9%); a conversion starting, ending or changing (its tax) 62 (10.1%) | 381 (36.8%) |
| `healthline` | first cuts | 961 | 3 (0.3%) | 911 (94.8%) | 47 (4.9%) | 3 (0.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 47 (100.0%) | 914 (95.1%) |
| `surplus` | first raises | 1,971 | 1,951 (99.0%) | 20 (1.0%) | 0 (0.0%) | 59 (3.0%) | 1,892 (96.0%) | 1,892 (96.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,892 (100.0%) | 79 (4.0%) |
| `surplus` | first cuts | 25 | 10 (40.0%) | 13 (52.0%) | 2 (8.0%) | 1 (4.0%) | 9 (36.0%) | 8 (32.0%) | 0 (0.0%) | 1 (4.0%) | 0 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 8 (80.0%); the year’s tax stepping 2 (20.0%) | 14 (56.0%) |
| `inherited` | first raises | 1,960 | 1,950 (99.5%) | 3 (0.2%) | 7 (0.4%) | 44 (2.2%) | 1,906 (97.2%) | 1,884 (96.1%) | 0 (0.0%) | 22 (1.1%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,884 (99.6%); the year’s tax stepping 7 (0.4%) | 47 (2.4%) |
| `inherited` | first cuts | 36 | 29 (80.6%) | 7 (19.4%) | 0 (0.0%) | 4 (11.1%) | 25 (69.4%) | 23 (63.9%) | 0 (0.0%) | 2 (5.6%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 23 (100.0%) | 11 (30.6%) |
| `mortgage` | first raises | 1,941 | 1,930 (99.4%) | 10 (0.5%) | 1 (0.1%) | 114 (5.9%) | 1,816 (93.6%) | 1,816 (93.6%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,816 (99.9%); the spending stepping 1 (0.1%) | 124 (6.4%) |
| `mortgage` | first cuts | 48 | 20 (41.7%) | 28 (58.3%) | 0 (0.0%) | 19 (39.6%) | 1 (2.1%) | 0 (0.0%) | 0 (0.0%) | 1 (2.1%) | 0 (0.0%) | 0 (0.0%) | none | 47 (97.9%) |
| `homesale` | first raises | 1,952 | 1,950 (99.9%) | 2 (0.1%) | 0 (0.0%) | 33 (1.7%) | 1,917 (98.2%) | 1,872 (95.9%) | 0 (0.0%) | 45 (2.3%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,872 (100.0%) | 35 (1.8%) |
| `homesale` | first cuts | 45 | 38 (84.4%) | 4 (8.9%) | 3 (6.7%) | 5 (11.1%) | 33 (73.3%) | 28 (62.2%) | 0 (0.0%) | 4 (8.9%) | 1 (2.2%) | 0 (0.0%) | the year’s tax stepping 31 (100.0%) | 9 (20.0%) |
| `date` | first raises | 6,948 | 65 (0.9%) | 6,874 (98.9%) | 9 (0.1%) | 65 (0.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 9 (100.0%) | 6,939 (99.9%) |
| `date` | first cuts | 8,466 | 444 (5.2%) | 7,688 (90.8%) | 334 (3.9%) | 319 (3.8%) | 125 (1.5%) | 98 (1.2%) | 0 (0.0%) | 26 (0.3%) | 1 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 257 (59.5%); the year’s tax stepping 175 (40.5%) | 8,007 (94.6%) |
| `date65` | first raises | 15,745 | 15,585 (99.0%) | 160 (1.0%) | 0 (0.0%) | 1,554 (9.9%) | 14,031 (89.1%) | 12,929 (82.1%) | 0 (0.0%) | 1,102 (7.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 12,929 (100.0%) | 1,714 (10.9%) |
| `date65` | first cuts | 208 | 31 (14.9%) | 153 (73.6%) | 24 (11.5%) | 27 (13.0%) | 4 (1.9%) | 2 (1.0%) | 0 (0.0%) | 2 (1.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 21 (80.8%); required withdrawals starting (their tax) 5 (19.2%) | 180 (86.5%) |
| `dip` | first raises | 8,082 | 4,311 (53.3%) | 2,051 (25.4%) | 1,720 (21.3%) | 747 (9.2%) | 3,564 (44.1%) | 3,562 (44.1%) | 0 (0.0%) | 0 (0.0%) | 2 (0.0%) | 0 (0.0%) | the spending stepping 3,560 (67.4%); a conversion starting, ending or changing (its tax) 1,627 (30.8%); the year’s tax stepping 95 (1.8%) | 2,798 (34.6%) |
| `dip` | first cuts | 7,904 | 1,333 (16.9%) | 6,571 (83.1%) | 0 (0.0%) | 1,333 (16.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 7,904 (100.0%) |
| `datesplit` | first raises | 5,024 | 9 (0.2%) | 5,010 (99.7%) | 5 (0.1%) | 9 (0.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 5 (100.0%) | 5,019 (99.9%) |
| `datesplit` | first cuts | 9,297 | 988 (10.6%) | 7,673 (82.5%) | 636 (6.8%) | 819 (8.8%) | 169 (1.8%) | 125 (1.3%) | 0 (0.0%) | 41 (0.4%) | 3 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 494 (64.9%); the year’s tax stepping 267 (35.1%) | 8,492 (91.3%) |
| `daterepeat` | first raises | 15,905 | 15,897 (99.9%) | 2 (0.0%) | 6 (0.0%) | 459 (2.9%) | 15,438 (97.1%) | 15,019 (94.4%) | 386 (2.4%) | 33 (0.2%) | 0 (0.0%) | 0 (0.0%) | the spending stepping 15,019 (97.5%); no one change was enough (several together) 392 (2.5%) | 461 (2.9%) |
| `daterepeat` | first cuts | 95 | 16 (16.8%) | 79 (83.2%) | 0 (0.0%) | 16 (16.8%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 95 (100.0%) |
| `datefixed` | first raises | 7,377 | 4,841 (65.6%) | 2,332 (31.6%) | 204 (2.8%) | 396 (5.4%) | 4,445 (60.3%) | 4,413 (59.8%) | 0 (0.0%) | 32 (0.4%) | 0 (0.0%) | 0 (0.0%) | the spending stepping 4,598 (99.6%); no one change was enough (several together) 19 (0.4%) | 2,728 (37.0%) |
| `datefixed` | first cuts | 8,623 | 0 (0.0%) | 8,623 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 8,623 (100.0%) |

### The rate: the same with health premiums left out of the rate. The starting rate: the start year’s whole outflow over savings, before income

| Seed | Futures in play | First crossing a raise | First crossing a cut | No crossing | Of those, no rails (starting rate zero) | A raise: years from the start | A cut: years from the start |
|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `borderline` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `offtracktypical` | 2,000 | 1,972 (98.6%) | 24 (1.2%) | 4 (0.2%) | 0 | 1 | 5 |
| `failing` | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 |  |  |
| `budget` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `surpluswidestrelief` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `health` | 2,000 | 1,116 (55.8%) | 884 (44.2%) | 0 (0.0%) | 0 | 6 | 3 |
| `healthss` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `healthgap` | 2,000 | 1,059 (52.9%) | 935 (46.8%) | 6 (0.3%) | 0 | 6 | 3 |
| `healthline` | 2,000 | 1,049 (52.4%) | 951 (47.5%) | 0 (0.0%) | 0 | 6 | 3 |
| `surplus` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `inherited` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `mortgage` | 2,000 | 1,988 (99.4%) | 8 (0.4%) | 4 (0.2%) | 0 | 1 | 6 |
| `homesale` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `date` | 15,984 | 15,963 (99.9%) | 0 (0.0%) | 21 (0.1%) | 0 | 0 |  |
| `date65` | 16,000 | 15,976 (99.9%) | 1 (0.0%) | 23 (0.1%) | 0 | 1 | 7 |
| `dip` | 16,000 | 16,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `datesplit` | 15,987 | 15,968 (99.9%) | 0 (0.0%) | 19 (0.1%) | 0 | 0 |  |
| `daterepeat` | 16,000 | 16,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `datefixed` | 16,000 | 7,377 (46.1%) | 8,623 (53.9%) | 0 (0.0%) | 0 | 4 | 2 |

| Seed | Crossings | Count | Crosses on a middle market too, in all (the next columns from "either" on) | The markets alone | Both needed: a market move and a plan change | Either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | The plan alone, in all | Of it: an event that year | Of it: several small changes that year | Of it: delayed from an earlier year | Of it: the plan’s own savings path | The start year itself | The plan change, where one was needed (the plan alone, or with the market) | Called "the markets" by the plan’s first rule |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 82 (4.1%) | 1,915 (95.9%) | 1,861 (93.2%) | 0 (0.0%) | 54 (2.7%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,861 (100.0%) | 82 (4.1%) |
| `borderline` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `offtracktypical` | first raises | 1,972 | 1,966 (99.7%) | 6 (0.3%) | 0 (0.0%) | 189 (9.6%) | 1,777 (90.1%) | 1,777 (90.1%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,777 (100.0%) | 195 (9.9%) |
| `offtracktypical` | first cuts | 24 | 0 (0.0%) | 23 (95.8%) | 1 (4.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 1 (100.0%) | 23 (95.8%) |
| `budget` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `surpluswidestrelief` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `health` | first raises | 1,116 | 787 (70.5%) | 300 (26.9%) | 29 (2.6%) | 99 (8.9%) | 688 (61.6%) | 629 (56.4%) | 0 (0.0%) | 59 (5.3%) | 0 (0.0%) | 0 (0.0%) | a claim starting 629 (95.6%); a conversion starting, ending or changing (its tax) 29 (4.4%) | 399 (35.8%) |
| `health` | first cuts | 884 | 0 (0.0%) | 884 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 884 (100.0%) |
| `healthss` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `healthgap` | first raises | 1,059 | 722 (68.2%) | 298 (28.1%) | 39 (3.7%) | 84 (7.9%) | 638 (60.2%) | 638 (60.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 638 (94.2%); a conversion starting, ending or changing (its tax) 39 (5.8%) | 382 (36.1%) |
| `healthgap` | first cuts | 935 | 12 (1.3%) | 923 (98.7%) | 0 (0.0%) | 12 (1.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 935 (100.0%) |
| `healthline` | first raises | 1,049 | 663 (63.2%) | 324 (30.9%) | 62 (5.9%) | 70 (6.7%) | 593 (56.5%) | 550 (52.4%) | 0 (0.0%) | 43 (4.1%) | 0 (0.0%) | 0 (0.0%) | a claim starting 550 (89.9%); a conversion starting, ending or changing (its tax) 62 (10.1%) | 394 (37.6%) |
| `healthline` | first cuts | 951 | 0 (0.0%) | 904 (95.1%) | 47 (4.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 47 (100.0%) | 904 (95.1%) |
| `surplus` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 105 (5.3%) | 1,892 (94.7%) | 1,892 (94.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,892 (100.0%) | 105 (5.3%) |
| `inherited` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 91 (4.6%) | 1,906 (95.4%) | 1,884 (94.3%) | 0 (0.0%) | 22 (1.1%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,884 (100.0%) | 91 (4.6%) |
| `mortgage` | first raises | 1,988 | 1,982 (99.7%) | 6 (0.3%) | 0 (0.0%) | 166 (8.4%) | 1,816 (91.3%) | 1,816 (91.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,816 (100.0%) | 172 (8.7%) |
| `mortgage` | first cuts | 8 | 0 (0.0%) | 8 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 8 (100.0%) |
| `homesale` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 80 (4.0%) | 1,917 (96.0%) | 1,872 (93.7%) | 0 (0.0%) | 45 (2.3%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,872 (100.0%) | 80 (4.0%) |
| `date` | first raises | 15,963 | 15,963 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 15,963 (100.0%) | none | 0 (0.0%) |
| `date65` | first raises | 15,976 | 15,975 (100.0%) | 1 (0.0%) | 0 (0.0%) | 1,944 (12.2%) | 14,031 (87.8%) | 12,929 (80.9%) | 0 (0.0%) | 1,102 (6.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 12,929 (100.0%) | 1,945 (12.2%) |
| `date65` | first cuts | 1 | 0 (0.0%) | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 1 (100.0%) |
| `dip` | first raises | 16,000 | 16,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 16,000 (100.0%) | none | 0 (0.0%) |
| `datesplit` | first raises | 15,968 | 15,968 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 15,968 (100.0%) | none | 0 (0.0%) |
| `daterepeat` | first raises | 16,000 | 16,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 16,000 (100.0%) | none | 0 (0.0%) |
| `datefixed` | first raises | 7,377 | 4,841 (65.6%) | 2,332 (31.6%) | 204 (2.8%) | 396 (5.4%) | 4,445 (60.3%) | 4,413 (59.8%) | 0 (0.0%) | 32 (0.4%) | 0 (0.0%) | 0 (0.0%) | the spending stepping 4,598 (99.6%); no one change was enough (several together) 19 (0.4%) | 2,728 (37.0%) |
| `datefixed` | first cuts | 8,623 | 0 (0.0%) | 8,623 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 8,623 (100.0%) |

### The rate: RightCapital’s literal rate: a required withdrawal moved to the brokerage account and a conversion’s amount counted too. The starting rate: the start year’s own watched rate

| Seed | Futures in play | First crossing a raise | First crossing a cut | No crossing | Of those, no rails (starting rate zero) | A raise: years from the start | A cut: years from the start |
|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 1,959 (98.0%) | 35 (1.8%) | 6 (0.3%) | 0 | 1 | 6 |
| `borderline` | 2,000 | 147 (7.3%) | 1,572 (78.6%) | 281 (14.1%) | 0 | 3 | 4 |
| `offtracktypical` | 2,000 | 1,824 (91.2%) | 163 (8.2%) | 13 (0.7%) | 0 | 2 | 6 |
| `failing` | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 |  |  |
| `budget` | 2,000 | 169 (8.5%) | 1,488 (74.4%) | 343 (17.2%) | 0 | 3 | 4 |
| `surpluswidestrelief` | 2,000 | 736 (36.8%) | 1,202 (60.1%) | 62 (3.1%) | 0 | 4 | 7 |
| `health` | 2,000 | 1,604 (80.2%) | 391 (19.6%) | 5 (0.3%) | 0 | 5 | 3 |
| `healthss` | 2,000 | 1,081 (54.0%) | 916 (45.8%) | 3 (0.1%) | 0 | 4 | 1 |
| `healthgap` | 2,000 | 1,494 (74.7%) | 498 (24.9%) | 8 (0.4%) | 0 | 4 | 3 |
| `healthline` | 2,000 | 894 (44.7%) | 1,106 (55.3%) | 0 (0.0%) | 0 | 3 | 2 |
| `surplus` | 2,000 | 1,970 (98.5%) | 26 (1.3%) | 4 (0.2%) | 0 | 1 | 8 |
| `inherited` | 2,000 | 1,960 (98.0%) | 36 (1.8%) | 4 (0.2%) | 0 | 1 | 7 |
| `mortgage` | 2,000 | 1,924 (96.2%) | 63 (3.1%) | 13 (0.7%) | 0 | 1 | 6 |
| `homesale` | 2,000 | 1,952 (97.6%) | 45 (2.3%) | 3 (0.1%) | 0 | 1 | 4 |
| `date` | 15,984 | 6,725 (42.1%) | 8,869 (55.5%) | 390 (2.4%) | 0 | 3 | 3 |
| `date65` | 16,000 | 15,702 (98.1%) | 259 (1.6%) | 39 (0.2%) | 0 | 1 | 4 |
| `dip` | 16,000 | 7,978 (49.9%) | 8,022 (50.1%) | 0 (0.0%) | 0 | 3 | 1 |
| `datesplit` | 15,987 | 4,668 (29.2%) | 10,500 (65.7%) | 819 (5.1%) | 0 | 3 | 4 |
| `daterepeat` | 16,000 | 15,999 (100.0%) | 0 (0.0%) | 1 (0.0%) | 0 | 1 |  |
| `datefixed` | 16,000 | 6,598 (41.2%) | 9,402 (58.8%) | 0 (0.0%) | 0 | 4 | 2 |

| Seed | Crossings | Count | Crosses on a middle market too, in all (the next columns from "either" on) | The markets alone | Both needed: a market move and a plan change | Either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | The plan alone, in all | Of it: an event that year | Of it: several small changes that year | Of it: delayed from an earlier year | Of it: the plan’s own savings path | The start year itself | The plan change, where one was needed (the plan alone, or with the market) | Called "the markets" by the plan’s first rule |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | first raises | 1,959 | 1,950 (99.5%) | 9 (0.5%) | 0 (0.0%) | 63 (3.2%) | 1,887 (96.3%) | 1,755 (89.6%) | 0 (0.0%) | 132 (6.7%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,755 (100.0%) | 72 (3.7%) |
| `retired` | first cuts | 35 | 16 (45.7%) | 17 (48.6%) | 2 (5.7%) | 8 (22.9%) | 8 (22.9%) | 1 (2.9%) | 0 (0.0%) | 6 (17.1%) | 1 (2.9%) | 0 (0.0%) | the year’s tax stepping 2 (66.7%); no one change was enough (several together) 1 (33.3%) | 25 (71.4%) |
| `borderline` | first raises | 147 | 0 (0.0%) | 147 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 147 (100.0%) |
| `borderline` | first cuts | 1,572 | 539 (34.3%) | 863 (54.9%) | 170 (10.8%) | 491 (31.2%) | 48 (3.1%) | 0 (0.0%) | 0 (0.0%) | 35 (2.2%) | 13 (0.8%) | 0 (0.0%) | the year’s tax stepping 127 (74.7%); no one change was enough (several together) 33 (19.4%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 7 (4.1%); required withdrawals starting (their tax) 3 (1.8%) | 1,354 (86.1%) |
| `offtracktypical` | first raises | 1,824 | 1,013 (55.5%) | 19 (1.0%) | 792 (43.4%) | 139 (7.6%) | 874 (47.9%) | 874 (47.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,628 (97.7%); no one change was enough (several together) 38 (2.3%) | 158 (8.7%) |
| `offtracktypical` | first cuts | 163 | 36 (22.1%) | 121 (74.2%) | 6 (3.7%) | 35 (21.5%) | 1 (0.6%) | 0 (0.0%) | 0 (0.0%) | 1 (0.6%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 4 (66.7%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 2 (33.3%) | 156 (95.7%) |
| `budget` | first raises | 169 | 0 (0.0%) | 169 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 169 (100.0%) |
| `budget` | first cuts | 1,488 | 550 (37.0%) | 757 (50.9%) | 181 (12.2%) | 498 (33.5%) | 52 (3.5%) | 12 (0.8%) | 0 (0.0%) | 39 (2.6%) | 1 (0.1%) | 0 (0.0%) | the year’s tax stepping 112 (58.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 47 (24.4%); no one change was enough (several together) 32 (16.6%); required withdrawals starting (their tax) 2 (1.0%) | 1,255 (84.3%) |
| `surpluswidestrelief` | first raises | 736 | 0 (0.0%) | 736 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 736 (100.0%) |
| `surpluswidestrelief` | first cuts | 1,202 | 460 (38.3%) | 571 (47.5%) | 171 (14.2%) | 83 (6.9%) | 377 (31.4%) | 355 (29.5%) | 1 (0.1%) | 19 (1.6%) | 2 (0.2%) | 0 (0.0%) | required withdrawals starting (their tax) 354 (67.2%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 168 (31.9%); no one change was enough (several together) 5 (0.9%) | 654 (54.4%) |
| `health` | first raises | 1,604 | 714 (44.5%) | 299 (18.6%) | 591 (36.8%) | 108 (6.7%) | 606 (37.8%) | 534 (33.3%) | 0 (0.0%) | 72 (4.5%) | 0 (0.0%) | 0 (0.0%) | a claim starting 534 (47.5%); a conversion starting, ending or changing (its tax) 414 (36.8%); no one change was enough (several together) 175 (15.6%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 2 (0.2%) | 407 (25.4%) |
| `health` | first cuts | 391 | 4 (1.0%) | 387 (99.0%) | 0 (0.0%) | 2 (0.5%) | 2 (0.5%) | 2 (0.5%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 2 (100.0%) | 389 (99.5%) |
| `healthss` | first raises | 1,081 | 854 (79.0%) | 23 (2.1%) | 204 (18.9%) | 106 (9.8%) | 748 (69.2%) | 748 (69.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 748 (78.6%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 178 (18.7%); no one change was enough (several together) 26 (2.7%) | 129 (11.9%) |
| `healthss` | first cuts | 916 | 704 (76.9%) | 210 (22.9%) | 2 (0.2%) | 88 (9.6%) | 616 (67.2%) | 582 (63.5%) | 27 (2.9%) | 7 (0.8%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 577 (94.4%); no one change was enough (several together) 27 (4.4%); required withdrawals starting (their tax) 7 (1.1%) | 298 (32.5%) |
| `healthgap` | first raises | 1,494 | 570 (38.2%) | 294 (19.7%) | 630 (42.2%) | 105 (7.0%) | 465 (31.1%) | 465 (31.1%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 465 (42.5%); a conversion starting, ending or changing (its tax) 404 (36.9%); no one change was enough (several together) 226 (20.6%) | 399 (26.7%) |
| `healthgap` | first cuts | 498 | 2 (0.4%) | 495 (99.4%) | 1 (0.2%) | 2 (0.4%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (100.0%) | 497 (99.8%) |
| `healthline` | first raises | 894 | 282 (31.5%) | 286 (32.0%) | 326 (36.5%) | 16 (1.8%) | 266 (29.8%) | 30 (3.4%) | 232 (26.0%) | 4 (0.4%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 325 (55.3%); no one change was enough (several together) 232 (39.5%); a claim starting 30 (5.1%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (0.2%) | 302 (33.8%) |
| `healthline` | first cuts | 1,106 | 199 (18.0%) | 483 (43.7%) | 424 (38.3%) | 180 (16.3%) | 19 (1.7%) | 16 (1.4%) | 2 (0.2%) | 1 (0.1%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 385 (87.1%); no one change was enough (several together) 30 (6.8%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 24 (5.4%); required withdrawals starting (their tax) 3 (0.7%) | 663 (59.9%) |
| `surplus` | first raises | 1,970 | 1,951 (99.0%) | 19 (1.0%) | 0 (0.0%) | 59 (3.0%) | 1,892 (96.0%) | 1,892 (96.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,892 (100.0%) | 78 (4.0%) |
| `surplus` | first cuts | 26 | 10 (38.5%) | 13 (50.0%) | 3 (11.5%) | 1 (3.8%) | 9 (34.6%) | 8 (30.8%) | 0 (0.0%) | 1 (3.8%) | 0 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 8 (72.7%); the year’s tax stepping 2 (18.2%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (9.1%) | 14 (53.8%) |
| `inherited` | first raises | 1,960 | 1,950 (99.5%) | 3 (0.2%) | 7 (0.4%) | 63 (3.2%) | 1,887 (96.3%) | 1,810 (92.3%) | 0 (0.0%) | 77 (3.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,810 (99.6%); the year’s tax stepping 7 (0.4%) | 66 (3.4%) |
| `inherited` | first cuts | 36 | 28 (77.8%) | 7 (19.4%) | 1 (2.8%) | 4 (11.1%) | 24 (66.7%) | 22 (61.1%) | 0 (0.0%) | 2 (5.6%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 23 (100.0%) | 11 (30.6%) |
| `mortgage` | first raises | 1,924 | 1,912 (99.4%) | 11 (0.6%) | 1 (0.1%) | 139 (7.2%) | 1,773 (92.2%) | 728 (37.8%) | 1,045 (54.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | no one change was enough (several together) 1,045 (58.9%); a claim starting 728 (41.0%); the spending stepping 1 (0.1%) | 150 (7.8%) |
| `mortgage` | first cuts | 63 | 22 (34.9%) | 41 (65.1%) | 0 (0.0%) | 22 (34.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 63 (100.0%) |
| `homesale` | first raises | 1,952 | 1,950 (99.9%) | 2 (0.1%) | 0 (0.0%) | 56 (2.9%) | 1,894 (97.0%) | 1,773 (90.8%) | 0 (0.0%) | 121 (6.2%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,773 (100.0%) | 58 (3.0%) |
| `homesale` | first cuts | 45 | 38 (84.4%) | 4 (8.9%) | 3 (6.7%) | 5 (11.1%) | 33 (73.3%) | 28 (62.2%) | 0 (0.0%) | 4 (8.9%) | 1 (2.2%) | 0 (0.0%) | the year’s tax stepping 31 (100.0%) | 9 (20.0%) |
| `date` | first raises | 6,725 | 61 (0.9%) | 6,589 (98.0%) | 75 (1.1%) | 61 (0.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 64 (85.3%); no one change was enough (several together) 11 (14.7%) | 6,650 (98.9%) |
| `date` | first cuts | 8,869 | 1,173 (13.2%) | 7,365 (83.0%) | 331 (3.7%) | 379 (4.3%) | 794 (9.0%) | 698 (7.9%) | 13 (0.1%) | 79 (0.9%) | 4 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 749 (71.9%); no one change was enough (several together) 127 (12.2%); the year’s tax stepping 100 (9.6%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 66 (6.3%) | 7,744 (87.3%) |
| `date65` | first raises | 15,702 | 15,539 (99.0%) | 163 (1.0%) | 0 (0.0%) | 1,924 (12.3%) | 13,615 (86.7%) | 11,508 (73.3%) | 0 (0.0%) | 2,107 (13.4%) | 0 (0.0%) | 0 (0.0%) | a claim starting 11,508 (100.0%) | 2,087 (13.3%) |
| `date65` | first cuts | 259 | 53 (20.5%) | 180 (69.5%) | 26 (10.0%) | 29 (11.2%) | 24 (9.3%) | 16 (6.2%) | 1 (0.4%) | 7 (2.7%) | 0 (0.0%) | 0 (0.0%) | required withdrawals starting (their tax) 18 (41.9%); the year’s tax stepping 18 (41.9%); no one change was enough (several together) 7 (16.3%) | 209 (80.7%) |
| `dip` | first raises | 7,978 | 6,694 (83.9%) | 1,251 (15.7%) | 33 (0.4%) | 537 (6.7%) | 6,157 (77.2%) | 2,051 (25.7%) | 4,104 (51.4%) | 2 (0.0%) | 0 (0.0%) | 0 (0.0%) | no one change was enough (several together) 4,129 (66.7%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 2,058 (33.3%); the spending stepping 1 (0.0%) | 1,788 (22.4%) |
| `dip` | first cuts | 8,022 | 1,765 (22.0%) | 6,080 (75.8%) | 177 (2.2%) | 1,748 (21.8%) | 17 (0.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 17 (0.2%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 177 (100.0%) | 7,828 (97.6%) |
| `datesplit` | first raises | 4,668 | 9 (0.2%) | 4,620 (99.0%) | 39 (0.8%) | 9 (0.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 36 (92.3%); no one change was enough (several together) 3 (7.7%) | 4,629 (99.2%) |
| `datesplit` | first cuts | 10,500 | 3,041 (29.0%) | 6,966 (66.3%) | 493 (4.7%) | 1,005 (9.6%) | 2,036 (19.4%) | 1,784 (17.0%) | 9 (0.1%) | 231 (2.2%) | 12 (0.1%) | 0 (0.0%) | required withdrawals starting (their tax) 1,837 (80.4%); no one change was enough (several together) 202 (8.8%); the year’s tax stepping 150 (6.6%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 97 (4.2%) | 7,971 (75.9%) |
| `daterepeat` | first raises | 15,999 | 15,999 (100.0%) | 0 (0.0%) | 0 (0.0%) | 433 (2.7%) | 15,566 (97.3%) | 4,051 (25.3%) | 11,515 (72.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | no one change was enough (several together) 11,515 (74.0%); a conversion starting, ending or changing (its tax) 4,043 (26.0%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 8 (0.1%) | 433 (2.7%) |
| `datefixed` | first raises | 6,598 | 3,243 (49.2%) | 2,714 (41.1%) | 641 (9.7%) | 592 (9.0%) | 2,651 (40.2%) | 2,593 (39.3%) | 0 (0.0%) | 58 (0.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 2,593 (80.2%); the spending stepping 615 (19.0%); no one change was enough (several together) 26 (0.8%) | 3,306 (50.1%) |
| `datefixed` | first cuts | 9,402 | 0 (0.0%) | 9,402 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 9,402 (100.0%) |

### The rate: RightCapital’s literal rate: a required withdrawal moved to the brokerage account and a conversion’s amount counted too. The starting rate: the start year’s whole outflow over savings, before income

| Seed | Futures in play | First crossing a raise | First crossing a cut | No crossing | Of those, no rails (starting rate zero) | A raise: years from the start | A cut: years from the start |
|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `borderline` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `offtracktypical` | 2,000 | 1,891 (94.5%) | 104 (5.2%) | 5 (0.3%) | 0 | 2 | 6 |
| `failing` | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 |  |  |
| `budget` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `surpluswidestrelief` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `health` | 2,000 | 1,628 (81.4%) | 372 (18.6%) | 0 (0.0%) | 0 | 5 | 3 |
| `healthss` | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 |  |
| `healthgap` | 2,000 | 1,494 (74.7%) | 498 (24.9%) | 8 (0.4%) | 0 | 4 | 3 |
| `healthline` | 2,000 | 901 (45.1%) | 1,099 (54.9%) | 0 (0.0%) | 0 | 3 | 2 |
| `surplus` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `inherited` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `mortgage` | 2,000 | 1,976 (98.8%) | 20 (1.0%) | 4 (0.2%) | 0 | 1 | 6 |
| `homesale` | 2,000 | 1,997 (99.9%) | 0 (0.0%) | 3 (0.1%) | 0 | 1 |  |
| `date` | 15,984 | 15,963 (99.9%) | 0 (0.0%) | 21 (0.1%) | 0 | 0 |  |
| `date65` | 16,000 | 15,957 (99.7%) | 19 (0.1%) | 24 (0.1%) | 0 | 1 | 1 |
| `dip` | 16,000 | 12,511 (78.2%) | 3,489 (21.8%) | 0 (0.0%) | 0 | 3 | 2 |
| `datesplit` | 15,987 | 15,968 (99.9%) | 0 (0.0%) | 19 (0.1%) | 0 | 0 |  |
| `daterepeat` | 16,000 | 15,999 (100.0%) | 0 (0.0%) | 1 (0.0%) | 0 | 1 |  |
| `datefixed` | 16,000 | 6,598 (41.2%) | 9,402 (58.8%) | 0 (0.0%) | 0 | 4 | 2 |

| Seed | Crossings | Count | Crosses on a middle market too, in all (the next columns from "either" on) | The markets alone | Both needed: a market move and a plan change | Either alone would have done it (the plan on a middle market, or the market on last year’s dollars) | The plan alone, in all | Of it: an event that year | Of it: several small changes that year | Of it: delayed from an earlier year | Of it: the plan’s own savings path | The start year itself | The plan change, where one was needed (the plan alone, or with the market) | Called "the markets" by the plan’s first rule |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 110 (5.5%) | 1,887 (94.5%) | 1,755 (87.9%) | 0 (0.0%) | 132 (6.6%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,755 (100.0%) | 110 (5.5%) |
| `borderline` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `offtracktypical` | first raises | 1,891 | 1,073 (56.7%) | 26 (1.4%) | 792 (41.9%) | 199 (10.5%) | 874 (46.2%) | 874 (46.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,628 (97.7%); no one change was enough (several together) 38 (2.3%) | 225 (11.9%) |
| `offtracktypical` | first cuts | 104 | 2 (1.9%) | 99 (95.2%) | 3 (2.9%) | 2 (1.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | the year’s tax stepping 2 (66.7%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (33.3%) | 101 (97.1%) |
| `budget` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `surpluswidestrelief` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `health` | first raises | 1,628 | 749 (46.0%) | 290 (17.8%) | 589 (36.2%) | 143 (8.8%) | 606 (37.2%) | 534 (32.8%) | 0 (0.0%) | 72 (4.4%) | 0 (0.0%) | 0 (0.0%) | a claim starting 534 (47.6%); a conversion starting, ending or changing (its tax) 414 (36.9%); no one change was enough (several together) 175 (15.6%) | 433 (26.6%) |
| `health` | first cuts | 372 | 0 (0.0%) | 372 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 372 (100.0%) |
| `healthss` | first raises | 2,000 | 2,000 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | none | 0 (0.0%) |
| `healthgap` | first raises | 1,494 | 570 (38.2%) | 294 (19.7%) | 630 (42.2%) | 105 (7.0%) | 465 (31.1%) | 465 (31.1%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 465 (42.5%); a conversion starting, ending or changing (its tax) 404 (36.9%); no one change was enough (several together) 226 (20.6%) | 399 (26.7%) |
| `healthgap` | first cuts | 498 | 2 (0.4%) | 495 (99.4%) | 1 (0.2%) | 2 (0.4%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 1 (100.0%) | 497 (99.8%) |
| `healthline` | first raises | 901 | 292 (32.4%) | 284 (31.5%) | 325 (36.1%) | 26 (2.9%) | 266 (29.5%) | 30 (3.3%) | 232 (25.7%) | 4 (0.4%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 325 (55.4%); no one change was enough (several together) 232 (39.5%); a claim starting 30 (5.1%) | 310 (34.4%) |
| `healthline` | first cuts | 1,099 | 193 (17.6%) | 482 (43.9%) | 424 (38.6%) | 178 (16.2%) | 15 (1.4%) | 13 (1.2%) | 2 (0.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 385 (87.7%); no one change was enough (several together) 30 (6.8%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 24 (5.5%) | 660 (60.1%) |
| `surplus` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 105 (5.3%) | 1,892 (94.7%) | 1,892 (94.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,892 (100.0%) | 105 (5.3%) |
| `inherited` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 110 (5.5%) | 1,887 (94.5%) | 1,810 (90.6%) | 0 (0.0%) | 77 (3.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,810 (100.0%) | 110 (5.5%) |
| `mortgage` | first raises | 1,976 | 1,966 (99.5%) | 10 (0.5%) | 0 (0.0%) | 191 (9.7%) | 1,775 (89.8%) | 728 (36.8%) | 1,045 (52.9%) | 2 (0.1%) | 0 (0.0%) | 0 (0.0%) | no one change was enough (several together) 1,045 (58.9%); a claim starting 728 (41.1%) | 201 (10.2%) |
| `mortgage` | first cuts | 20 | 1 (5.0%) | 19 (95.0%) | 0 (0.0%) | 1 (5.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 20 (100.0%) |
| `homesale` | first raises | 1,997 | 1,997 (100.0%) | 0 (0.0%) | 0 (0.0%) | 103 (5.2%) | 1,894 (94.8%) | 1,773 (88.8%) | 0 (0.0%) | 121 (6.1%) | 0 (0.0%) | 0 (0.0%) | a claim starting 1,773 (100.0%) | 103 (5.2%) |
| `date` | first raises | 15,963 | 15,963 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 15,963 (100.0%) | none | 0 (0.0%) |
| `date65` | first raises | 15,957 | 15,952 (100.0%) | 5 (0.0%) | 0 (0.0%) | 2,337 (14.6%) | 13,615 (85.3%) | 11,508 (72.1%) | 0 (0.0%) | 2,107 (13.2%) | 0 (0.0%) | 0 (0.0%) | a claim starting 11,508 (100.0%) | 2,342 (14.7%) |
| `date65` | first cuts | 19 | 0 (0.0%) | 19 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 19 (100.0%) |
| `dip` | first raises | 12,511 | 7,191 (57.5%) | 5,302 (42.4%) | 18 (0.1%) | 561 (4.5%) | 6,630 (53.0%) | 5,328 (42.6%) | 1,293 (10.3%) | 9 (0.1%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 5,330 (80.3%); no one change was enough (several together) 1,305 (19.7%); the spending stepping 4 (0.1%) | 5,863 (46.9%) |
| `dip` | first cuts | 3,489 | 254 (7.3%) | 3,183 (91.2%) | 52 (1.5%) | 254 (7.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 52 (100.0%) | 3,437 (98.5%) |
| `datesplit` | first raises | 15,968 | 15,968 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 15,968 (100.0%) | none | 0 (0.0%) |
| `daterepeat` | first raises | 15,999 | 15,999 (100.0%) | 0 (0.0%) | 0 (0.0%) | 2,353 (14.7%) | 13,646 (85.3%) | 12,361 (77.3%) | 1,285 (8.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | a conversion starting, ending or changing (its tax) 7,634 (55.9%); premiums changing (a step at 65 or at a surcharge line, or their yearly growth) 4,727 (34.6%); no one change was enough (several together) 1,285 (9.4%) | 2,353 (14.7%) |
| `datefixed` | first raises | 6,598 | 3,243 (49.2%) | 2,714 (41.1%) | 641 (9.7%) | 592 (9.0%) | 2,651 (40.2%) | 2,593 (39.3%) | 0 (0.0%) | 58 (0.9%) | 0 (0.0%) | 0 (0.0%) | a claim starting 2,593 (80.2%); the spending stepping 615 (19.0%); no one change was enough (several together) 26 (0.8%) | 3,306 (50.1%) |
| `datefixed` | first cuts | 9,402 | 0 (0.0%) | 9,402 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | none | 9,402 (100.0%) |

## Where the plan alone causes the first raise: how long the rate stays under the lower rail

B9’s rate. Over the futures whose first crossing is a raise the plan alone caused, or the start year itself. Two counts. "As entered" is years running from the crossing with the entered rate still under the lower rail; it is an upper limit, since each raise lifts the rate back toward the rail. "By arithmetic" replays the raises on the entered rows until the rate is back over the lower rail, the first person is 80, a first death sets the rate again or the money runs out: each raise adds a tenth of the year’s spending figure, less any income the year does not keep, to the dollars withdrawn. It leaves savings, tax and premiums as entered (the real rule would draw savings down faster and pay more tax, which end the run sooner) and it raises the whole spending figure where the rule raises living spending only (which makes each raise too big, so the real run is longer). Indicative in both directions; U4 reads the real count through the rule.

| Seed | Starting rate | Futures | Years under the rail as entered: middle (1 in 10 longest; longest) | Raises running by arithmetic: middle (1 in 10 fewest to most) | 2 or more raises | 3 or more | 4 or more | 5 or more | Spending after them against the plan: middle (1 in 10 lowest to highest) |
|---|---|---|---|---|---|---|---|---|---|
| `retired` | the start year’s own watched rate | 1,887 | 12 (13; 13) | 4 (2 to 6) | 1,826 (96.8%) | 1,637 (86.8%) | 1,075 (57.0%) | 565 (29.9%) | 146% (121% to 177%) |
| `retired` | the start year’s whole outflow over savings, before income | 1,887 | 12 (13; 13) | 4 (2 to 6) | 1,826 (96.8%) | 1,637 (86.8%) | 1,075 (57.0%) | 565 (29.9%) | 146% (121% to 177%) |
| `borderline` | the start year’s own watched rate | 0 |  |  |  |  |  |  |  |
| `borderline` | the start year’s whole outflow over savings, before income | 2,000 | 8 (12; 12) | 3 (2 to 5) | 1,950 (97.5%) | 1,438 (71.9%) | 554 (27.7%) | 204 (10.2%) | 133% (121% to 161%) |
| `offtracktypical` | the start year’s own watched rate | 874 | 2 (8; 12) | 1 (1 to 2) | 264 (30.2%) | 59 (6.8%) | 12 (1.4%) | 6 (0.7%) | 110% (110% to 121%) |
| `offtracktypical` | the start year’s whole outflow over savings, before income | 874 | 2 (8; 12) | 1 (1 to 2) | 264 (30.2%) | 59 (6.8%) | 12 (1.4%) | 6 (0.7%) | 110% (110% to 121%) |
| `failing` | the start year’s own watched rate | 0 |  |  |  |  |  |  |  |
| `failing` | the start year’s whole outflow over savings, before income | 0 |  |  |  |  |  |  |  |
| `budget` | the start year’s own watched rate | 0 |  |  |  |  |  |  |  |
| `budget` | the start year’s whole outflow over savings, before income | 2,000 | 10 (12; 12) | 3 (2 to 5) | 1,951 (97.5%) | 1,712 (85.6%) | 862 (43.1%) | 371 (18.6%) | 133% (121% to 161%) |
| `surpluswidestrelief` | the start year’s own watched rate | 0 |  |  |  |  |  |  |  |
| `surpluswidestrelief` | the start year’s whole outflow over savings, before income | 2,000 | 14 (14; 14) | 8 (4 to 10) | 1,950 (97.5%) | 1,901 (95.0%) | 1,848 (92.4%) | 1,790 (89.5%) | 214% (146% to 259%) |
| `health` | the start year’s own watched rate | 826 | 11 (13; 13) | 3 (1 to 6) | 500 (60.5%) | 435 (52.7%) | 351 (42.5%) | 215 (26.0%) | 133% (110% to 177%) |
| `health` | the start year’s whole outflow over savings, before income | 826 | 11 (13; 13) | 3 (1 to 6) | 500 (60.5%) | 435 (52.7%) | 351 (42.5%) | 215 (26.0%) | 133% (110% to 177%) |
| `healthss` | the start year’s own watched rate | 141 | 6 (11; 12) | 1 (1 to 1) | 10 (7.1%) | 2 (1.4%) | 0 (0.0%) | 0 (0.0%) | 110% (110% to 110%) |
| `healthss` | the start year’s whole outflow over savings, before income | 2,000 | 18 (18; 18) | 7 (5 to 10) | 2,000 (100.0%) | 2,000 (100.0%) | 1,985 (99.3%) | 1,850 (92.5%) | 195% (161% to 259%) |
| `healthgap` | the start year’s own watched rate | 632 | 4 (13; 13) | 2 (1 to 4) | 323 (51.1%) | 147 (23.3%) | 80 (12.7%) | 41 (6.5%) | 121% (110% to 146%) |
| `healthgap` | the start year’s whole outflow over savings, before income | 632 | 4 (13; 13) | 2 (1 to 4) | 323 (51.1%) | 147 (23.3%) | 80 (12.7%) | 41 (6.5%) | 121% (110% to 146%) |
| `healthline` | the start year’s own watched rate | 70 | 7 (11; 11) | 2 (1 to 3) | 44 (62.9%) | 14 (20.0%) | 4 (5.7%) | 3 (4.3%) | 121% (110% to 133%) |
| `healthline` | the start year’s whole outflow over savings, before income | 70 | 7 (11; 11) | 2 (1 to 3) | 44 (62.9%) | 14 (20.0%) | 4 (5.7%) | 3 (4.3%) | 121% (110% to 133%) |
| `surplus` | the start year’s own watched rate | 1,892 | 13 (13; 13) | 6 (4 to 8) | 1,843 (97.4%) | 1,791 (94.7%) | 1,725 (91.2%) | 1,586 (83.8%) | 177% (146% to 214%) |
| `surplus` | the start year’s whole outflow over savings, before income | 1,892 | 13 (13; 13) | 6 (4 to 8) | 1,843 (97.4%) | 1,791 (94.7%) | 1,725 (91.2%) | 1,586 (83.8%) | 177% (146% to 214%) |
| `inherited` | the start year’s own watched rate | 1,887 | 12 (13; 13) | 4 (2 to 6) | 1,833 (97.1%) | 1,693 (89.7%) | 1,146 (60.7%) | 570 (30.2%) | 146% (121% to 177%) |
| `inherited` | the start year’s whole outflow over savings, before income | 1,887 | 12 (13; 13) | 4 (2 to 6) | 1,833 (97.1%) | 1,693 (89.7%) | 1,146 (60.7%) | 570 (30.2%) | 146% (121% to 177%) |
| `mortgage` | the start year’s own watched rate | 1,773 | 6 (13; 13) | 2 (1 to 4) | 1,339 (75.5%) | 687 (38.7%) | 300 (16.9%) | 133 (7.5%) | 121% (110% to 146%) |
| `mortgage` | the start year’s whole outflow over savings, before income | 1,775 | 6 (13; 13) | 2 (1 to 4) | 1,339 (75.4%) | 687 (38.7%) | 300 (16.9%) | 133 (7.5%) | 121% (110% to 146%) |
| `homesale` | the start year’s own watched rate | 1,894 | 3 (3; 3) | 3 (2 to 3) | 1,835 (96.9%) | 1,610 (85.0%) | 0 (0.0%) | 0 (0.0%) | 133% (121% to 133%) |
| `homesale` | the start year’s whole outflow over savings, before income | 1,894 | 3 (3; 3) | 3 (2 to 3) | 1,835 (96.9%) | 1,610 (85.0%) | 0 (0.0%) | 0 (0.0%) | 133% (121% to 133%) |
| `date` | the start year’s own watched rate | 0 |  |  |  |  |  |  |  |
| `date` | the start year’s whole outflow over savings, before income | 15,963 | 9 (13; 14) | 3 (2 to 8) | 14,904 (93.4%) | 11,528 (72.2%) | 7,896 (49.5%) | 5,221 (32.7%) | 133% (121% to 214%) |
| `date65` | the start year’s own watched rate | 13,615 | 12 (13; 13) | 4 (2 to 8) | 12,744 (93.6%) | 10,640 (78.1%) | 7,866 (57.8%) | 5,529 (40.6%) | 146% (121% to 214%) |
| `date65` | the start year’s whole outflow over savings, before income | 13,615 | 12 (13; 13) | 4 (2 to 8) | 12,744 (93.6%) | 10,640 (78.1%) | 7,866 (57.8%) | 5,529 (40.6%) | 146% (121% to 214%) |
| `dip` | the start year’s own watched rate | 5,782 | 15 (15; 15) | 10 (4 to 15) | 5,633 (97.4%) | 5,513 (95.3%) | 5,371 (92.9%) | 5,179 (89.6%) | 259% (146% to 418%) |
| `dip` | the start year’s whole outflow over savings, before income | 16,000 | 1 (18; 18) | 1 (1 to 2) | 3,596 (22.5%) | 1,579 (9.9%) | 1,576 (9.8%) | 1,532 (9.6%) | 110% (110% to 121%) |
| `datesplit` | the start year’s own watched rate | 0 |  |  |  |  |  |  |  |
| `datesplit` | the start year’s whole outflow over savings, before income | 15,968 | 11 (13; 13) | 4 (2 to 6) | 15,096 (94.5%) | 13,116 (82.1%) | 8,765 (54.9%) | 5,025 (31.5%) | 146% (121% to 177%) |
| `daterepeat` | the start year’s own watched rate | 15,558 | 14 (15; 15) | 9 (2 to 14) | 14,776 (95.0%) | 12,861 (82.7%) | 12,536 (80.6%) | 9,514 (61.2%) | 236% (121% to 380%) |
| `daterepeat` | the start year’s whole outflow over savings, before income | 12,962 | 14 (15; 15) | 9 (2 to 14) | 12,556 (96.9%) | 11,567 (89.2%) | 11,264 (86.9%) | 9,015 (69.5%) | 236% (121% to 380%) |
| `datefixed` | the start year’s own watched rate | 4,398 | 19 (19; 19) | 11 (6 to 19) | 4,398 (100.0%) | 4,398 (100.0%) | 4,389 (99.8%) | 4,346 (98.8%) | 285% (177% to 612%) |
| `datefixed` | the start year’s whole outflow over savings, before income | 4,398 | 19 (19; 19) | 11 (6 to 19) | 4,398 (100.0%) | 4,398 (100.0%) | 4,389 (99.8%) | 4,346 (98.8%) | 285% (177% to 612%) |

## With the skip on: each future’s first rule event of either kind (exact)

B9’s rate, over the futures in play. A skip counts in a funded rule year with a living year after it.

| Seed | Starting rate | Futures in play | A skip first | A rail crossing first | Both in the same year | No event at all |
|---|---|---|---|---|---|---|
| `retired` | the start year’s own watched rate | 2,000 | 652 (32.6%) | 960 (48.0%) | 386 (19.3%) | 2 (0.1%) |
| `retired` | the start year’s whole outflow over savings, before income | 2,000 | 633 (31.6%) | 971 (48.5%) | 394 (19.7%) | 2 (0.1%) |
| `borderline` | the start year’s own watched rate | 2,000 | 1,758 (87.9%) | 178 (8.9%) | 57 (2.9%) | 7 (0.4%) |
| `borderline` | the start year’s whole outflow over savings, before income | 2,000 | 0 (0.0%) | 1,392 (69.6%) | 608 (30.4%) | 0 (0.0%) |
| `offtracktypical` | the start year’s own watched rate | 2,000 | 811 (40.6%) | 824 (41.2%) | 363 (18.1%) | 2 (0.1%) |
| `offtracktypical` | the start year’s whole outflow over savings, before income | 2,000 | 784 (39.2%) | 840 (42.0%) | 374 (18.7%) | 2 (0.1%) |
| `failing` | the start year’s own watched rate | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |
| `failing` | the start year’s whole outflow over savings, before income | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |
| `budget` | the start year’s own watched rate | 2,000 | 1,749 (87.5%) | 182 (9.1%) | 62 (3.1%) | 7 (0.4%) |
| `budget` | the start year’s whole outflow over savings, before income | 2,000 | 0 (0.0%) | 1,392 (69.6%) | 608 (30.4%) | 0 (0.0%) |
| `surpluswidestrelief` | the start year’s own watched rate | 2,000 | 1,525 (76.3%) | 336 (16.8%) | 136 (6.8%) | 3 (0.1%) |
| `surpluswidestrelief` | the start year’s whole outflow over savings, before income | 2,000 | 0 (0.0%) | 1,378 (68.9%) | 622 (31.1%) | 0 (0.0%) |
| `health` | the start year’s own watched rate | 2,000 | 1,594 (79.7%) | 273 (13.7%) | 133 (6.7%) | 0 (0.0%) |
| `health` | the start year’s whole outflow over savings, before income | 2,000 | 1,592 (79.6%) | 276 (13.8%) | 132 (6.6%) | 0 (0.0%) |
| `healthss` | the start year’s own watched rate | 2,000 | 710 (35.5%) | 932 (46.6%) | 358 (17.9%) | 0 (0.0%) |
| `healthss` | the start year’s whole outflow over savings, before income | 2,000 | 0 (0.0%) | 1,383 (69.2%) | 617 (30.9%) | 0 (0.0%) |
| `healthgap` | the start year’s own watched rate | 2,000 | 1,598 (79.9%) | 285 (14.2%) | 117 (5.9%) | 0 (0.0%) |
| `healthgap` | the start year’s whole outflow over savings, before income | 2,000 | 1,598 (79.9%) | 285 (14.2%) | 117 (5.9%) | 0 (0.0%) |
| `healthline` | the start year’s own watched rate | 2,000 | 1,590 (79.5%) | 282 (14.1%) | 128 (6.4%) | 0 (0.0%) |
| `healthline` | the start year’s whole outflow over savings, before income | 2,000 | 1,588 (79.4%) | 285 (14.2%) | 127 (6.3%) | 0 (0.0%) |
| `surplus` | the start year’s own watched rate | 2,000 | 648 (32.4%) | 960 (48.0%) | 390 (19.5%) | 2 (0.1%) |
| `surplus` | the start year’s whole outflow over savings, before income | 2,000 | 633 (31.6%) | 971 (48.5%) | 394 (19.7%) | 2 (0.1%) |
| `inherited` | the start year’s own watched rate | 2,000 | 652 (32.6%) | 960 (48.0%) | 386 (19.3%) | 2 (0.1%) |
| `inherited` | the start year’s whole outflow over savings, before income | 2,000 | 633 (31.6%) | 971 (48.5%) | 394 (19.7%) | 2 (0.1%) |
| `mortgage` | the start year’s own watched rate | 2,000 | 736 (36.8%) | 897 (44.9%) | 365 (18.3%) | 2 (0.1%) |
| `mortgage` | the start year’s whole outflow over savings, before income | 2,000 | 715 (35.8%) | 911 (45.6%) | 372 (18.6%) | 2 (0.1%) |
| `homesale` | the start year’s own watched rate | 2,000 | 645 (32.3%) | 963 (48.1%) | 390 (19.5%) | 2 (0.1%) |
| `homesale` | the start year’s whole outflow over savings, before income | 2,000 | 633 (31.6%) | 971 (48.5%) | 394 (19.7%) | 2 (0.1%) |
| `date` | the start year’s own watched rate | 15,984 | 11,189 (70.0%) | 3,063 (19.2%) | 1,665 (10.4%) | 67 (0.4%) |
| `date` | the start year’s whole outflow over savings, before income | 15,984 | 0 (0.0%) | 10,366 (64.9%) | 5,597 (35.0%) | 21 (0.1%) |
| `date65` | the start year’s own watched rate | 16,000 | 5,878 (36.7%) | 6,573 (41.1%) | 3,536 (22.1%) | 13 (0.1%) |
| `date65` | the start year’s whole outflow over savings, before income | 16,000 | 5,787 (36.2%) | 6,647 (41.5%) | 3,554 (22.2%) | 12 (0.1%) |
| `dip` | the start year’s own watched rate | 16,000 | 10,664 (66.6%) | 3,478 (21.7%) | 1,858 (11.6%) | 0 (0.0%) |
| `dip` | the start year’s whole outflow over savings, before income | 16,000 | 0 (0.0%) | 10,371 (64.8%) | 5,629 (35.2%) | 0 (0.0%) |
| `datesplit` | the start year’s own watched rate | 15,987 | 12,556 (78.5%) | 2,306 (14.4%) | 1,045 (6.5%) | 80 (0.5%) |
| `datesplit` | the start year’s whole outflow over savings, before income | 15,987 | 0 (0.0%) | 10,978 (68.7%) | 4,990 (31.2%) | 19 (0.1%) |
| `daterepeat` | the start year’s own watched rate | 16,000 | 5,665 (35.4%) | 6,803 (42.5%) | 3,532 (22.1%) | 0 (0.0%) |
| `daterepeat` | the start year’s whole outflow over savings, before income | 16,000 | 5,665 (35.4%) | 6,803 (42.5%) | 3,532 (22.1%) | 0 (0.0%) |
| `datefixed` | the start year’s own watched rate | 16,000 | 11,669 (72.9%) | 2,815 (17.6%) | 1,516 (9.5%) | 0 (0.0%) |
| `datefixed` | the start year’s whole outflow over savings, before income | 16,000 | 11,669 (72.9%) | 2,815 (17.6%) | 1,516 (9.5%) | 0 (0.0%) |

## Futures whose starting rate is zero (R5n)

| Seed | Futures in play | Zero under the start year’s own watched rate | Zero under the start year’s whole outflow over savings, before income |
|---|---|---|---|
| `retired` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `borderline` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `offtracktypical` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `failing` | 0 | 0 of 0 | 0 of 0 |
| `budget` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `surpluswidestrelief` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `health` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `healthss` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `healthgap` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `healthline` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `surplus` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `inherited` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `mortgage` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `homesale` | 2,000 | 0 (0.0%) | 0 (0.0%) |
| `date` | 15,984 | 0 (0.0%) | 0 (0.0%) |
| `date65` | 16,000 | 0 (0.0%) | 0 (0.0%) |
| `dip` | 16,000 | 0 (0.0%) | 0 (0.0%) |
| `datesplit` | 15,987 | 0 (0.0%) | 0 (0.0%) |
| `daterepeat` | 16,000 | 0 (0.0%) | 0 (0.0%) |
| `datefixed` | 16,000 | 0 (0.0%) | 0 (0.0%) |

## Floor and Ceiling’s second year (exact: the first year its spending can differ from the plan)

The rule’s spending in a year is the plan’s times that year’s opening savings over the start year’s, held between 85% and 120%. Over the futures in play with a second rule year. The last column reads past the second year on the entered run, so it is indicative only: the year opening savings are first at or under 85% of the start year’s.

| Seed | Futures with a second rule year | At the lower bound (savings at or under 85%) | At the upper bound (at or over 120%) | Opening savings over the start year’s, every such future: middle (1 in 10 lowest to highest) | Middle future: first year at or under 85%, as entered (years from the start) | Futures that never get there, as entered |
|---|---|---|---|---|---|---|
| `retired` | 2,000 | 299 (14.9%) | 43 (2.1%) | 0.942 (0.830 to 1.089) | 4 | 378 (18.9%) |
| `borderline` | 2,000 | 161 (8.1%) | 54 (2.7%) | 0.971 (0.860 to 1.112) | 5 | 250 (12.5%) |
| `offtracktypical` | 2,000 | 458 (22.9%) | 26 (1.3%) | 0.914 (0.805 to 1.056) | 3 | 70 (3.5%) |
| `failing` | 0 | 0 of 0 | 0 of 0 | none in play | none in play | 0 of 0 |
| `budget` | 2,000 | 138 (6.9%) | 62 (3.1%) | 0.977 (0.865 to 1.119) | 6 | 299 (14.9%) |
| `surpluswidestrelief` | 2,000 | 59 (2.9%) | 165 (8.3%) | 1.022 (0.901 to 1.181) | never | 1,037 (51.8%) |
| `health` | 2,000 | 212 (10.6%) | 65 (3.3%) | 0.973 (0.848 to 1.119) | 5 | 413 (20.6%) |
| `healthss` | 2,000 | 86 (4.3%) | 128 (6.4%) | 1.012 (0.892 to 1.170) | never | 1,157 (57.9%) |
| `healthgap` | 2,000 | 223 (11.2%) | 52 (2.6%) | 0.967 (0.844 to 1.121) | 4 | 257 (12.8%) |
| `healthline` | 2,000 | 192 (9.6%) | 66 (3.3%) | 0.977 (0.852 to 1.124) | 5 | 455 (22.8%) |
| `surplus` | 2,000 | 93 (4.7%) | 122 (6.1%) | 1.001 (0.882 to 1.156) | never | 1,142 (57.1%) |
| `inherited` | 2,000 | 168 (8.4%) | 81 (4.0%) | 0.973 (0.857 to 1.124) | 9 | 685 (34.3%) |
| `mortgage` | 2,000 | 421 (21.1%) | 27 (1.4%) | 0.920 (0.810 to 1.063) | 3 | 119 (5.9%) |
| `homesale` | 2,000 | 311 (15.6%) | 39 (1.9%) | 0.939 (0.828 to 1.085) | 4 | 616 (30.8%) |
| `date` | 15,963 | 2,608 (16.3%) | 2,277 (14.3%) | 1.003 (0.810 to 1.245) | 6 | 4,956 (31.0%) |
| `date65` | 15,997 | 3,338 (20.9%) | 1,673 (10.5%) | 0.971 (0.787 to 1.206) | 5 | 4,563 (28.5%) |
| `dip` | 16,000 | 4,745 (29.7%) | 1,036 (6.5%) | 0.930 (0.744 to 1.153) | 2 | 2,673 (16.7%) |
| `datesplit` | 15,968 | 1,330 (8.3%) | 975 (6.1%) | 0.995 (0.860 to 1.161) | 8 | 4,813 (30.1%) |
| `daterepeat` | 16,000 | 6,252 (39.1%) | 761 (4.8%) | 0.893 (0.707 to 1.123) | 2 | 3,136 (19.6%) |
| `datefixed` | 16,000 | 4,196 (26.2%) | 1,197 (7.5%) | 0.944 (0.767 to 1.168) | 3 | 2,648 (16.6%) |

## U4: the rule's own measurement (steps 1 and 2)

## §6 — What U4 measured, and how

U12 could read only what the plan as entered shows. U4 runs the rule itself. Steps 1 and 2 of the plan's U4 are here:
the measurement and the timing line. The fixtures (step 3) and the judgment of stop condition 3 and of the rails'
ruling's four reopen results (step 4) come after, in their own commit. §8 and §9 give those results' raw figures
only.

- **What ran.** The engine at `a8cf41c81` (U1 to U3 built). The script, extended for U4, was uncommitted when it ran,
  on 2026-12-11. Every table from §7 on is its output. The commands, each run from the project folder with
  `pnpm exec tsx --tsconfig ./tsconfig.json scripts/measure-spending-rule.ts`:
  - `--u4 --seeds=<the 14 retired seeds> --commit=a8cf41c81 --json=<a file>` (2 minutes), then the six still-working
    seeds three to a call (3 and 4 minutes), then `--u4-print=<the files>` for the tables;
  - `--counts --rules=G,G0,FC` for the flips' count (§9, §10), once with nothing planted and once under each plant;
  - `--timing --seeds=dip` and `--timing --seeds=date` for the timing line (§11).
- **The rules.** RightCapital's defaults, typed in the script, since the engine reads no default. Guardrails cuts
  living spending 10% when the year's rate runs more than 20% above its centre, and raises it 10% when the rate runs
  more than 20% below the lower of the centre and the starting rate, each only before the first person is 80. The
  skip is on, and each future works out its own starting rate. Floor and Ceiling holds living spending between 15%
  below and 20% above the plan. "Guardrails, skip off" is Guardrails with the skip box unchecked.
- **The two figures a rule carries.** A plan with no budget needs a hold figure (R8), and no dev seed has one yet. The
  script types 60% of the spending figure, the figure the U3 tests use. A plan with a budget carries its entered
  out-of-pocket medical as the held medical, the same figure the budget folds into its fixed part. The first U4 table
  names each seed's figures, and the share of living spending a cut may take in the first year everyone is retired.
- **The still-working seeds' stops.** The first U4 run of each ran the app's final-tier date search. It found `date`
  9 years out, `date65` 0, `dip` 5, `datesplit` 9, `daterepeat` 7 and `datefixed` 0, the same stops as U12. Later runs
  in the same session were handed those stops and read the candidate there, as U12 did, at 16,000 futures.
- **The method.** For each seed and rule, `simulate` runs the seed's own futures with the rule on the params. That run
  gives the count and `Distribution.rule`. Then each future runs alone twice: on the rule's ledger track, and as
  entered with no rule. The tables that read years read those rows. Nothing re-implements the rule. What the engine
  does not expose (the steady-market savings each year, the centre, the multiplier) is rebuilt from the rows, in the
  engine's own order of arithmetic, and held against the engine's own figures before any table uses it.
- **The proof, on all 20 seeds and all three rules** (table U4.1):
  - each future's run-out year under the rule, read alone, equals the many-futures run's: 2,000 of 2,000 on every
    retired seed and 16,000 of 16,000 on every still-working one;
  - each future's thirteen tallies (its cuts, cuts stopped whole, raises, skips, years at the essentials, at each
    bound and above the plan, cuts after the first death, and its deepest year's four figures) equal the
    many-futures run's, in every future;
  - the events counted from the rows' own flags equal the engine's tallies, in every future;
  - the rebuilt rails equal the rails on every Guardrails row that has them, to the last bit (the largest gap is 0),
    and the rebuild and the rows never disagree on whether a year had rails;
  - the replayed multiplier equals each row's living spending taken over entered to within 4.4e-16 (a year held at
    the essentials, and the year the money runs out, are left out of this check);
  - the script's own 1-in-10 deepest year equals `reduceRuleFacts`' own;
  - fixture F8's check: on the steady future, the steady-market savings rebuilt from the entered rows equal the rule
    pass's own opening savings in every year from the start to the first death, to within 1.4e-14 of the year's
    savings;
  - with the rule on, the entered pass is unchanged: its run-out years equal the run without the rule, future by
    future.
- **One check caught the script, not the engine.** The first version of the multiplier check also read the year the
  money ran out, and on `budget` it found a gap of 8.3%. That year's spending stood at the essentials, but the year
  never settles, so its row carries no hold flag. The check now leaves that year out, and the gap is 2.0e-16.

## §7 — What U4's measurement shows

Figures only. The words for the household, and every judgment, come later.

**1. The count (table U4.2).** With Guardrails at its defaults, the share of futures that last rises on 15 of the 19
seeds in play, stays the same on 2 (`healthss` and `surplus`, 100% either way) and falls on 2.
- It rises from 88.05% to 99.05% on `retired`, 68.15% to 89.95% on `borderline`, 70.10% to 89.45% on `budget`, 58.15%
  to 82.80% on `healthgap` and 86.99% to 95.57% on `date`.
- It falls from 88.65% to 88.44% on `dip` and from 88.08% to 87.55% on `daterepeat`. Both stay 9 of 10.
- With the skip off it also falls on `offtracktypical` (28.00% to 22.80%, 3 of 10 to 2) and `mortgage` (47.40% to
  42.90%, 5 of 10 to 4), and on `dip` (87.77%) and `daterepeat` (87.00%).
- Floor and Ceiling's count is never lower than the plan's. It rises from 88.05% to 97.80% on `retired`.
- R14: in every case where the rule's count is lower, every lost future took a raise. A lost future runs out under
  the rule and lasts as entered. `offtracktypical` with the skip off loses 188 futures, all 188 with a raise;
  `mortgage` 258 of 258; `dip` 121 of 121 (skip on) and 188 of 188 (skip off); `daterepeat` 149 of 149 and 208 of 208.

**2. How often each rule acts (table U4.3).**
- Guardrails, skip on: a cut that changed spending in 14.1% (`retired`) to 59.9% (`surpluswidestrelief`) of futures on
  the retired seeds, and 34.5% (`datesplit`) to 56.9% (`date`) on the still-working ones. A raise in 16.3% to 87.1%
  and 42.3% to 81.8%. A skip in 99.4% to 100%.
- With the skip off, a cut in 43.3% to 69.6% of futures on the retired seeds and 54.0% to 77.0% on the still-working
  ones.
- Cuts stopped at the essentials, read from each cut's own landing year: from none (`retired`, `borderline`,
  `inherited`, `homesale`) to 21% (`datesplit`) of the cuts that landed on 15 seeds; 42% on `healthss` (1,124 of
  2,648); and 91% to 93% on `dip`, `daterepeat` and `datefixed`, whose budgets leave little or nothing to cut in most
  rule years (73,770 of `dip`'s 83,478 landed cuts changed nothing at all).
- Floor and Ceiling spends at its lower bound in some year in 47.3% (`offtracktypical`) to 75.1% (`datefixed`) of
  futures, and at its upper bound in 11.5% to 72.4%.
- Fact 2, as `reduceRuleFacts` counts it: Guardrails 13.1% to 59.7% of futures on the retired seeds and 33.1% to
  54.4% on the still-working ones; Floor and Ceiling 47.3% to 82.4%. No seed reads 9 or more in 10 for either rule.
- The hold flag the plan's U4 trap (a) warns of: no year on any seed was a hold the float decided, for either rule.

**3. The steady lane (table U4.4).** On all 20 seeds and all three rules, the steady future fires no cut, no raise and
no skip, and no year's living spending moves more than a cent off the plan. The steady future never reaches Floor and
Ceiling's lower bound. It does set one flag: Floor and Ceiling marks `dip` (15 years), `daterepeat` (1) and
`datefixed` (28) as held at the essentials with nothing moved. In those years the budget has no extras, and the
multiplier, savings over steady-market savings, comes out a hair under 1 by rounding.

**4. The tilt (table U4.5).** The steady growth runs 0.39 to 0.41 points a year under the blend's own middle growth
at 56% to 61% stocks, 0.36 at 67% (`datesplit`) and 0.03 to 0.05 at 97% and 98%. With the rule off, the share of
futures whose savings sit above the steady-market savings 10 years from the rule's start is 49.7% to 56.1%. The arm
that grows the steady-market savings at the blend's own middle growth is §8 (iii).

**5. No rails (table U4.9).** In Guardrails' tested years, a year had no rails because the future had already run out
as entered in up to 13.5% of them (`healthgap`), and because the steady-market savings were gone in up to 2.3%
(`offtracktypical`). No year anywhere had no rails because the entered plan drew nothing, or because the centre was
zero.

**6. The typical future's spending (table U4.10, fact 1).** Guardrails' middle future at the first person's 90 spends
81.4% (`surpluswidestrelief`) to 100% (`dip`, `daterepeat`, `datefixed`) of the plan. On `retired` it is 91.0%, where
U12's figure from skips alone, recomputed on the same futures, is 82.7%. On `dip`, `daterepeat` and `datefixed` it is
100%, where skips alone give 78.9%, 80.8% and 74.1%: their extras run out, so the skips have nothing to take. With the
skip off: 97.0% to 100%. Floor and Ceiling: 100% on 14 seeds and above the plan on 5 (`healthss` 113.5%, `surplus`
112.3%, `inherited` 106.1%, `homesale` 105.7%, `date65` 103.4%).

**7. The deepest year (table U4.11).** Guardrails' 1-in-10 deepest year is 32.6% of the plan (`surpluswidestrelief`,
$156,353 against $480,000) to 85.2% (`daterepeat`); on `retired` it is 75.1% ($43,927 against $58,500, at 88). With
the skip off: 43.0% to 90.0%. Floor and Ceiling: 85.0% on every seed in play, its lower bound.

**8. After the first death (table U4.12, fact 4).** Guardrails cuts in the three years after the first death in 0.8%
(`borderline`) to 6.5% (`date`) of futures, and 2.8% to 8.8% with the skip off. No cut lands in the first year after
the death on any seed: the first-death year itself fires nothing. Floor and Ceiling's middle future sits at the plan in
every one of the ten years after the death on 12 seeds; above it on `surpluswidestrelief`, `healthss`, `surplus`,
`inherited`, `homesale` and `date65` (up to 110.8%); and a hair above it in three of those years on `datefixed`.

**9. Cuts that cannot lower the draw (the second table of U4.3).** Where a household's income covers its living
spending, the year's draw is only tax and premiums, and a cut lowers living spending without lowering the draw. The
cut cannot bring the rate back, so it fires again the next year (R5m).
- On `surpluswidestrelief`, 88.3% of Guardrails' landed cuts land in a year whose income covered its spending even
  before the cut, in 41.9% of its futures (the verifier's stricter test, below; 98.2% and 57.2% if a year counts when
  income covers its spending only after the cut, which also counts 487 cuts that did lower the draw). On `healthss`
  85.4% (21.5% of futures) and `surplus` 50.2% (11.7%). By the looser test `datefixed` reads 74.4% (62.6%), nearly all
  of them cuts the essentials stopped whole, and every other seed 0% to 8.5% of the landed cuts.
- The first death adds to it. The rule starts again with the centre scaled by the rule's dollars over the entered
  dollars that year (R5f). On `surpluswidestrelief` that scale is under one half in 37.3% of its first-death
  restarts and under one tenth in 2.6%. On every other seed it is under one half in 4.4% or fewer.
- One future, read from its rows (`surpluswidestrelief`, future 12, Guardrails at the defaults). Its income is
  $500,000 to $554,000 a year against $480,000 of living spending, so the plan as entered draws only its premiums,
  about $8,000; after the first death it is $280,000 against $390,000. The markets take savings from $3.0 million to $1.77
  million in five years, the $8,000 draw's rate crosses the upper rail, and a cut fires every year from year 2 to year
  5. Living spending falls to 64% of the plan, and the income it no longer spends rises from $20,000 to $245,000, so
  the rule pass's savings stay exactly the plan's through year 6. At the first death (year 6) the rule pass draws $5,811 and the entered pass $144,964, so
  the centre's scale is 0.04. In year 9 the first required withdrawal is more than the rule pass needs, its tax goes
  from $0 to $10,474, and the rule's draw nearly triples, while the entered draw, which already holds that withdrawal,
  barely moves. Against the restart's scale this fires a cut every year until the first person is 80, while the
  rule's savings run 25% to 170% ahead of a steady path that drains at the entered pace. So these later cuts are set
  off by a plan event, with savings ahead: the case §8 (i) counts.
  Living spending is 32% of the plan at 80, with $1.65 million saved against the plan's $0.53 million.

**10. The cost in time (§11).** A styled 16,000-future run takes 1.39 times an unstyled one on `dip` (a budget) and
1.93 times on `date` (no budget).

## §8 — The rails' ruling's four reopen results: raw figures

Each is given as the plan words it (U4, step 4), with its figures. Nothing here judges it.

### (i) A cut while at or under the plan and at or above the steady path, or a raise the other way

Guardrails, in any year, the futures that cut with the multiplier at or under 1 while their savings sat at or above
the steady-market savings, and the futures that raised with it at or over 1 while their savings sat at or below
(table U4.7). The worst year on each seed where any such year reaches half a percent of futures:
- `surpluswidestrelief`, skip on: year 10 (the first person 76), 49 futures, 2.45% of its 2,000 futures (2.49% of the
  1,965 with a rule year then). Skip off: year 13, 31 futures, 1.55%.
- `healthss`, skip on: year 15, 14 futures, 0.70%. Skip off: year 15, 12 futures, 0.60%.
- Every other seed's worst year is under 0.25% of its futures for cuts. Raises of that kind, skip on: none on 15
  seeds; 1 on `date`, 1 on `date65`, 8 on `dip`, 6 on `daterepeat` and 71 on `datefixed` (its worst year 19 futures,
  0.12%).
- Floor and Ceiling's form (spending under the plan while savings sat at or above the steady path): its worst year
  is 11 futures, 0.55%, on `healthgap` at the first person's 98. Spending over the plan while behind it: at most 1
  future in any year.
- §7 finding 9 is what the rows show on `surpluswidestrelief`. All such cuts on `surpluswidestrelief` (202) and
  `healthss` (51) come after a first-death restart, and on `surpluswidestrelief` every one follows a restart whose
  scale is under one half.

### (ii) Plan-event years or survivor years against an ordinary year

Events per future-year in each kind of year, over an ordinary year's rate (table U4.6). Survivor years run under
ordinary years on every seed: Guardrails' cut rate 0.08 to 0.71 of an ordinary year's, its raise rate 0.03 to 0.29
(skip on). The kinds of plan-event year at more than twice an ordinary year's rate, Guardrails:
- the first required withdrawal, cuts: `surplus` 3.03 times (skip on), `borderline` 2.77, `budget` 2.66, `healthss`
  2.30, `datesplit` 2.12, `date65` 2.10;
- a claim starting, raises: `healthline` 3.15 times (skip on) and 2.90 (skip off), `health` 2.85 and 2.67;
- either person turning 65, cuts: `healthline` 2.49 (skip on) and 2.08 (skip off), `health` 2.31 and 2.02; raises:
  `dip` 2.46 and 2.33, `health` 2.03 and 2.09.
- Of the raises in those claim and 65 years, the share the level cap had held back the year before (the rate was
  already under the centre's lower rail, not under RightCapital's): `health` 166 of 1,099 claim-year raises (skip on),
  `healthline` 308 of 1,242, `dip` 1,624 of 4,266 at 65.
- No kind of plan-event year, taken all together, reaches twice: the most is 1.72 times (`health`, raises, skip on).

### (iii) The arm at the blend's own middle growth

The steady-market savings grown at the blend's own middle growth in place of `steadyGrowthFactor`, as a planted edit
(§10). The change in the share of futures with at least one cut, or one raise, against the shipped rule:
- Guardrails, skip on: cuts +0.13 (`dip`) to +6.00 points (`healthss`); raises −4.60 (`surplus`) to +0.10 points.
- Guardrails, skip off: cuts −0.06 to +4.60 points (`healthline`); raises −3.35 (`healthline`) to +0.10 points.
- Floor and Ceiling: futures at the lower bound +0.22 to +6.80 points (`inherited`); futures above the plan −2.30
  (`healthss`) to +1.00 points (`retired`).
- The largest move on any seed and rule is 6.80 points, under 1 in 10 futures. The count moves too: `healthgap` 82.80%
  to 87.25% (skip on), `mortgage` 51.60% to 56.70%.

### (iv) Run-outs that took no cut first, on each seed whose steady future lasts

The seeds whose steady future lasts as entered are the 16 other than `offtracktypical`, `failing`, `healthgap` and
`mortgage`. Of the futures that run out under Guardrails, those with no cut event before running out (table U4.8):
- skip on: `retired` 18 of 19 (94.7%), `borderline` 149 of 201 (74.1%), `budget` 139 of 211 (65.9%),
  `surpluswidestrelief` 2 of 4, `health` 2 of 2, `healthline` 2 of 2, `homesale` 2 of 2, `date` 227 of 709 (32.0%),
  `date65` 18 of 44 (40.9%), `dip` 161 of 1,849 (8.7%), `datesplit` 499 of 1,105 (45.2%), `daterepeat` 187 of 1,992
  (9.4%), `datefixed` 0 of 688; `healthss`, `surplus` and `inherited` have no run-outs;
- skip off: `retired` 34 of 91 (37.4%), `borderline` 197 of 446 (44.2%), `budget` 179 of 409 (43.8%),
  `surpluswidestrelief` 14 of 31 (45.2%), `health` 3 of 10, `healthline` 3 of 9, `inherited` 1 of 1, `homesale` 5 of
  9, `date` 198 of 1,030 (19.2%), `date65` 29 of 166 (17.5%), `dip` 132 of 1,957 (6.7%), `datesplit` 476 of 1,489
  (32.0%), `daterepeat` 136 of 2,080 (6.5%), `datefixed` 0 of 730;
- counting only cuts that changed spending, `dip` reads 46.6% (skip on), `daterepeat` 55.0% and `datefixed` 42.3%:
  their cuts mostly land where nothing is left to cut.
- Why no cut fired, from the rows. The second table of U4.8 files each such future under the first cause it meets: a
  rate past the upper rail only at or after the cut's age, 80 (`retired` 15 of 18, `date65` 18 of 18), or a future the
  entered plan had already run out in, which leaves no rails (`borderline` 112 of 149, `budget` 93 of 139, `datesplit`
  294 of 499). The verifier read every row of the 306 such futures on `retired`, `borderline` and `budget`, and the
  second bucket is not a cause there: every year before 80 had rails, the rate stayed under the upper rail in all of
  them (its highest reading against the rail before 80 has a middle value of 0.89 to 0.94), the entered plan ran out
  at or after 80 wherever it ran out, and the rule's run-out came between 87 and 110. So on those three seeds no cut
  fired because no rail was crossed before 80, and none can fire after it. `datesplit` and `date65` were not re-read.
  With the skip on, the middle such run-out comes at the first person's 84 (`dip`, `daterepeat`) to 103 (`homesale`).

## §9 — Stop condition 3: which flips move the rule's "of 10" count, and on which seed

Each reading of R5 flipped one at a time (§10), Guardrails at the defaults unless named. The R5 Source column is
quoted from the plan beside each. A flip with no "of 10" change on any seed is listed as such.

| Reading flipped | R5's Source column | Seeds whose "of 10" count moves |
|---|---|---|
| R5b: one starting rate for the plan | council | none |
| R5c: a skipped raise made up | council | `borderline` 9 to 8, `offtracktypical` 3 to 2, `budget` 9 to 8, `healthgap` 8 to 7, `mortgage` 5 to 4 |
| R5d: RightCapital's literal rate | council; premiums and a conversion's tax counted are the pilot's | none |
| R5d: premiums and a conversion's tax left out | (the pilot's part of the same row) | none |
| R5e: the start year's living spending, level | council; the bounds' consequence is named by the pilot | Guardrails: `borderline` 9 to 7, `offtracktypical` 3 to 2, `budget` 9 to 8, `healthgap` 8 to 6, `mortgage` 5 to 3, `dip` 9 to 8, `daterepeat` 9 to 5, `datefixed` 9 to 6. Floor and Ceiling: `borderline` 8 to 6, `offtracktypical` 3 to 2, `budget` 8 to 7, `healthgap` 7 to 5, `mortgage` 5 to 4, `dip` 9 to 5, `daterepeat` 9 to 3, `datefixed` 9 to 1 |
| R5e: the start year's living spending and cuttable dollars only | (the same row) | Guardrails: `healthgap` 8 to 9. Floor and Ceiling: `mortgage` 5 to 6 |
| R5f: no restart at the first death | council (both); the multiplier carrying through is the pilot's | none |
| R5f: the multiplier back to 1 at the first death | (the pilot's part of the same row) | `budget` 9 to 8 |
| R5g: the second person's age | RightCapital's form; "living or not" is the pilot's | `healthgap` 8 to 9 |
| R5g: the living person's age | (the pilot's part of the same row) | `healthgap` 8 to 9 |
| R5i: the skip sized by the market's 3% | the council's frame rule; the two figures are the pilot's | `healthgap` 8 to 9 |
| R5j: a cut or a raise that year wins over the skip | pilot | none |
| R5l: the multiplier keeps counting down after a hold | council (its architect seat: "state = spend taken") | none |
| R5m: a rail fires once per crossing | pilot, the literal reading | `offtracktypical` 3 to 4, `healthgap` 8 to 9, `mortgage` 5 to 6 |

Every change in the share that lasts, seed by seed, is in the flip tables after §12. `healthgap` (82.80%) sits about
1.7 points under the line between 8 and 9 of 10, and moves on seven of the Guardrails flips.

## §10 — The flips: what each changed, how it was seen to land, and its restore

Each flip was a planted edit on the working tree, one at a time, never committed. A scratch tool copied each file
aside with its SHA-256, replaced an anchor that had to occur exactly once, and after the count copied the file back
and proved its hash equal to the one recorded; `git diff --stat -- src` read empty before every plant and after every
restore. No plant was undone with `git checkout`, `git restore` or `git stash`. A plant was known to have landed only
when a probe value moved for the plant's own reason (the `--probe` rows, before and after), and every count's
fingerprint of the whole rule reading moved too.

| Flip | Where | How it was seen to land |
|---|---|---|
| R5b | no edit: the script types each seed's steady-future start-year rate as the starting rate | the typed rate is printed per seed; it moves only the seeds whose start year differs by future (`date` 95.57% to 98.96%) |
| R5c | `spendingRule.ts`, the skip in the settle: a year that skips nothing divides out every skip owed | `retired`'s rough future skips in year 0 and not in year 1; year 2's living spending goes from $75,581.40 back to $78,000.00 |
| R5d, literal | `taxOverlay.ts` where the loop hands the settle its dollars, `spendingRule.ts` (the centre's numerator), `simulate.ts` (one more record array): the rate and the centre count a conversion's amount and a required withdrawal moved to the brokerage account; the steady-market savings still step on the dollars that left savings | `health`'s steady future: the rails move in its conversion years (year 0's from 0.042..0.063 to 0.050..0.075), and it still fires nothing |
| R5d, premiums out | the same three files: the rate and the centre leave out premiums and a conversion's tax (the year's tax less the tax it settles to with no conversion) | `health`'s steady rails move every year (year 0's to 0.033..0.049), and it still fires nothing |
| R5e, level | `simulate.ts`, after the year terms: each rule year's living spending and cuttable dollars are the start year's, and the year's need moves with them | `dip`'s steady future: from year 9, where its window ends, living spending reads $78,000 in place of $36,000, and Floor and Ceiling then cuts on a steady market (year 10, $74,348.66) |
| R5e, L and X only | the same place, the year's need left as entered | `dip`'s rows read the start year's $78,000 as living spending from year 9 |
| R5f, no restart | `spendingRule.ts`: the first-death branch never taken | `retired`'s rough future: year 20 loses its restart flag and carries rails (0.040..0.060) |
| R5f, carry | `spendingRule.ts`: the multiplier set to 1 in the first-death year | `retired`'s rough future: year 21's living spending goes from $44,266.96 to the plan's $58,500.00 |
| R5g, second person | `simulate.ts`, the opening facts: the second person's age | `borderline` (second person older): futures with a cut 289 to 245, with a raise 326 to 279; `healthgap` (21 years younger): cuts 888 to 1,352, raises 1,473 to 1,730 |
| R5g, living person | `simulate.ts` and `spendingRule.ts`: the second person's age from the year the first person dies | `healthgap`: cuts 888 to 1,249, raises 1,473 to 1,617 |
| R5i | `simulate.ts`, the skip's price rates: the market's 3% each year | `retired`'s rough future: the first skip gives $78,000 / 1.03 = $75,728.16 in place of $78,000 / 1.032 = $75,581.40 |
| R5j | `spendingRule.ts`: no skip in a year a cut or raise fired | `offtracktypical`'s rough future: year 8 reads a cut alone, and year 9 is $92,802.80 × 0.9 = $83,522.52 (was $80,932.67) |
| R5l | `spendingRule.ts`: the hold no longer sets the multiplier to the one taken | `healthss`'s rough future: years 19 to 23 stay held at the essentials, where they read free before |
| R5m | `spendingRule.ts`, the rails: a rail fires again only after a year back between them | `surpluswidestrelief`'s rough future: the repeat cuts in years 9 and 10 no longer fire |
| Tilt arm | `simulate.ts`: the steady growth handed in by the script, the blend's own middle growth (the quadrature figure of table U4.5) | `retired`'s rough rails move from year 1; on a steady market Floor and Ceiling then drifts under the plan (98% at 71, 94% at 91), since the steady future earns the steady factor |

Each restore printed the file's hash equal to the recorded original, and `git diff --stat -- src` read empty.

## §11 — The timing line (step 2)

A styled and an unstyled 16,000-future run of the same candidate, alternated in one sitting with nothing else heavy
running: a warm-up pair not counted, then four pairs. Styled is Guardrails at the defaults. Node runs the engine about
2.5 times slower than a browser, so only the ratio is the finding.

| Seed | Unstyled, four runs (s) | Styled, four runs (s) | Ratio, pair by pair | Middle ratio |
|---|---|---|---|---|
| `dip` (a budget) | 6.29, 6.32, 6.39, 6.45 | 8.73, 8.79, 8.89, 8.93 | 1.387, 1.391, 1.390, 1.383 | 1.387 |
| `date` (no budget) | 2.91, 2.88, 2.89, 2.84 | 5.59, 5.56, 5.57, 5.52 | 1.923, 1.932, 1.928, 1.943 | 1.928 |

The plan's Risks table looks past 1.6 with a budget and 2.1 without.

## §12 — What U4's measurement does not cover

- The judgments: stop condition 3, the four reopen results and each reading's push for the methodology seat. They
  come with the fixtures, on a measurement taken with those fixtures passing.
- The rule's own date on the date route (the date sweep with the rule on). Every still-working seed here is read at
  its entered stop only.
- R5's other rows were not flipped: R5h (no screen reaches it), R5k (Floor and Ceiling at a death), R5n (no seed has a
  zero starting rate, per U12), R5o and R5q.
- The R5d flips keep the steady-market savings stepping on the dollars that left savings. A plant that changed only
  the dollars the loop hands the settle would also move that path, so it would no longer be a path of savings; it
  was not measured.
- The council's dissent named one more test: whether these cuts barely move `borderline`'s run-out age where the
  letter's rule did. The letter's rule is not built, so it was not measured.
- A different hold figure. Every no-budget seed holds 60% of its spending; the counts depend on that figure.
- A one-person household: every seed is a couple.

## §13 — The verifier's check, and the pilot's first reading (2026-12-11)

**What an independent verifier checked.** A second seat wrote its own script from the engine's rows, without the
measuring script's analysis code, and tried to break five things the council will lean on (Guardrails at the
defaults, the skip on). Its rebuild of the rails matched the engine's on every row it walked (about 290,000 rows on
six seeds, largest gap 0), and its run-out years agreed in 2,000 of 2,000 futures on each seed.
- The worked future of §7 finding 9: every figure reproduced but the income, which this record had wrong, and the
  cause of the later cuts, which it had misnamed. Both are corrected in finding 9 above.
- The reach of cuts that cannot lower the draw: the counts reproduced under this record's test, and that test
  overstated them. The stricter test (income covers the spending with the cut and without it): `surpluswidestrelief`
  4,370 of 4,948 landed cuts (88.3%) in 837 futures (41.9%); `healthss` 2,261 of 2,648 (85.4%) in 430 futures (21.5%),
  1,123 of them landing in a year held at the essentials; `surplus` 710 of 1,414 (50.2%) in 234 futures (11.7%).
- Reopen result (i) on `surpluswidestrelief`: 49 futures in year 10, confirmed, the same with savings strictly above
  the steady path. All 202 such cuts on that seed follow a first-death restart whose scale is under one half.
- Reopen result (iv) on `retired`, `borderline` and `budget`: the counts confirmed, and the cause this record gave
  for two of them was wrong (corrected in §8 (iv)).
- The counts of table U4.2 on `retired`, `borderline`, `budget`, `healthgap`, `dip` and `daterepeat`: confirmed, with
  every lost future on `dip` (121) and `daterepeat` (149) taking a raise.
- Not checked by the verifier: the same claims with the skip off, under Floor and Ceiling and on the still-working
  seeds; `datefixed`'s 74.4%; the causes on `datesplit` and `date65`; tables U4.4 to U4.7 and U4.9 to U4.12; the tilt
  arm; the flips of §9 and §10; the timing line.

**The pilot's first reading.** The plan's last step judges the stop conditions on a measurement taken with the
readings' fixtures passing. Two of the four reopen results read so far past their lines on these raw figures that
the fixtures would be written to a ruling about to be reopened, so the ruling goes back to `/council` first (the
plan's stop condition 6), and the fixtures and the final judgments follow its answer.
- Result (i) is past its line: 2.45% of futures in one year on `surpluswidestrelief`, against 1 in 100. Its cause is
  finding 9. A cut cannot lower the draw of a household whose income covers its living spending, so it repeats every
  year (R5m). Then the restart at the first death (R5f, KTD4) scales the centre by the rule's dollars over the entered
  dollars, which is a twenty-fifth in the worked future, and an ordinary plan event then fires cuts with savings far
  ahead of the steady path. KTD4's own reason for reading the entered dollars, that a cut brings the rate back between
  the rails, does not hold for these households.
- Result (iv) is past its line as worded: `retired` 18 of 19, `borderline` 74%, `budget` 66%, against 1 in 10. On
  those three seeds the cause is not a drain the rule ignores before 80: no rail was crossed before the cut's age, and
  RightCapital's own setting stops every cut after it.
- Result (ii) is under its line for plan-event years taken together (1.72 times at most) and over it for single
  kinds (the first required withdrawal's cuts at 3.03 times on `surplus`, a claim year's raises at 3.15 times on
  `healthline`). The council judges whether a single kind counts.
- Result (iii) is under its line: 6.80 points at most, against 1 in 10 futures.
- Stop condition 3: four readings that are the pilot's own move an "of 10" count when flipped (R5m on three seeds,
  the multiplier carrying through a death on `budget`, "living or not" in R5g on `healthgap`, and R5i's two figures
  on `healthgap`). They go to the same council. `healthgap` sits 1.7 points under the line between 8 and 9 of 10 and
  moves on seven flips, so its moves say more about that seed than about any one reading.

## The U4 tables

The U4 run’s output, whole: the engine at `a8cf41c81`, the script uncommitted when it ran (2026-12-11). Then the flip tables, from the `--counts` runs with each plant in place (§10), and the tilt arm’s.

### U4.1 The seeds, the rule’s two figures, and the method’s proof

Each rule is RightCapital’s defaults on the seed’s own params. "Futures read" counts futures run one at a time on the rule’s ledger track. Every proof column should read all of its futures, or a gap at float noise; anything else means the rebuild is not the engine’s and its tables are not used.

| Seed | Rule | Futures | The rule’s two figures | Share of living spending a cut may take (first year, both living) | Entered pass unchanged with the rule on | Futures read | Run-out year = the many-futures run’s | Thirteen tallies = the many-futures run’s | Events on the rows = the engine’s tallies | Rails rebuilt: rows, largest gap, disagreements | Multiplier replayed: rows, largest gap | Deepest year = reduceRuleFacts’ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 49,987, 0, 0 | 53,446, 2.0e-16 | yes |
| `retired` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 49,861, 0, 0 | 53,150, 1.7e-16 | yes |
| `retired` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 53,330, 2.0e-16 | yes |
| `borderline` | Guardrails | 2,000 | hold figure 42,960 (60% of 71,600) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 40,552, 0, 0 | 46,324, 2.0e-16 | yes |
| `borderline` | Guardrails, skip off | 2,000 | hold figure 42,960 (60% of 71,600) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 40,425, 0, 0 | 44,886, 1.5e-16 | yes |
| `borderline` | Floor and Ceiling | 2,000 | hold figure 42,960 (60% of 71,600) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 44,921, 2.0e-16 | yes |
| `offtracktypical` | Guardrails | 2,000 | hold figure 61,200 (60% of 102,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 33,986, 0, 0 | 40,622, 1.8e-16 | yes |
| `offtracktypical` | Guardrails, skip off | 2,000 | hold figure 61,200 (60% of 102,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 33,517, 0, 0 | 38,540, 1.7e-16 | yes |
| `offtracktypical` | Floor and Ceiling | 2,000 | hold figure 61,200 (60% of 102,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 40,490, 1.3e-16 | yes |
| `failing` | Guardrails | 2,000 | hold figure 57,600 (60% of 96,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 0, 0, 0 | 0, 0 | yes |
| `failing` | Guardrails, skip off | 2,000 | hold figure 57,600 (60% of 96,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 0, 0, 0 | 0, 0 | yes |
| `failing` | Floor and Ceiling | 2,000 | hold figure 57,600 (60% of 96,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 0, 0 | yes |
| `budget` | Guardrails | 2,000 | held medical 6,000 | 30.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 41,293, 0, 0 | 45,682, 2.0e-16 | yes |
| `budget` | Guardrails, skip off | 2,000 | held medical 6,000 | 30.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 41,187, 0, 0 | 45,079, 1.7e-16 | yes |
| `budget` | Floor and Ceiling | 2,000 | held medical 6,000 | 30.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 45,253, 2.0e-16 | yes |
| `surpluswidestrelief` | Guardrails | 2,000 | held medical 0 | 75.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 50,883, 0, 0 | 52,869, 4.4e-16 | yes |
| `surpluswidestrelief` | Guardrails, skip off | 2,000 | held medical 0 | 75.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 50,838, 0, 0 | 53,368, 4.4e-16 | yes |
| `surpluswidestrelief` | Floor and Ceiling | 2,000 | held medical 0 | 75.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 53,494, 2.0e-16 | yes |
| `health` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 61,905, 0, 0 | 64,540, 2.2e-16 | yes |
| `health` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 61,885, 0, 0 | 64,617, 1.9e-16 | yes |
| `health` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 64,539, 1.9e-16 | yes |
| `healthss` | Guardrails | 2,000 | hold figure 22,800 (60% of 38,000); medical 4,000 | 44.7% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 58,689, 0, 0 | 58,353, 2.0e-16 | yes |
| `healthss` | Guardrails, skip off | 2,000 | hold figure 22,800 (60% of 38,000); medical 4,000 | 44.7% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 58,689, 0, 0 | 59,690, 1.9e-16 | yes |
| `healthss` | Floor and Ceiling | 2,000 | hold figure 22,800 (60% of 38,000); medical 4,000 | 44.7% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 60,620, 2.1e-16 | yes |
| `healthgap` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 77,818, 0, 0 | 91,477, 2.2e-16 | yes |
| `healthgap` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 75,937, 0, 0 | 89,059, 1.9e-16 | yes |
| `healthgap` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 88,501, 1.9e-16 | yes |
| `healthline` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 61,936, 0, 0 | 64,535, 2.2e-16 | yes |
| `healthline` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 61,914, 0, 0 | 64,621, 1.9e-16 | yes |
| `healthline` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000); medical 4,000 | 42.2% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 64,536, 1.9e-16 | yes |
| `surplus` | Guardrails | 2,000 | hold figure 36,000 (60% of 60,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 51,584, 0, 0 | 52,691, 2.0e-16 | yes |
| `surplus` | Guardrails, skip off | 2,000 | hold figure 36,000 (60% of 60,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 51,584, 0, 0 | 53,354, 1.7e-16 | yes |
| `surplus` | Floor and Ceiling | 2,000 | hold figure 36,000 (60% of 60,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 53,539, 2.0e-16 | yes |
| `inherited` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 51,497, 0, 0 | 53,527, 2.0e-16 | yes |
| `inherited` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 51,495, 0, 0 | 53,537, 1.7e-16 | yes |
| `inherited` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 53,534, 2.0e-16 | yes |
| `mortgage` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 40,140, 0, 0 | 47,000, 2.0e-16 | yes |
| `mortgage` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 39,582, 0, 0 | 45,081, 1.7e-16 | yes |
| `mortgage` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 47,012, 2.0e-16 | yes |
| `homesale` | Guardrails | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 51,284, 0, 0 | 53,522, 2.1e-16 | yes |
| `homesale` | Guardrails, skip off | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 51,255, 0, 0 | 53,499, 1.7e-16 | yes |
| `homesale` | Floor and Ceiling | 2,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | 2,000 of 2,000 | — | 53,521, 2.0e-16 | yes |
| `date` | Guardrails | 16,000 | hold figure 50,400 (60% of 84,000) | 40.0% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 355,836, 0, 0 | 379,612, 2.2e-16 | yes |
| `date` | Guardrails, skip off | 16,000 | hold figure 50,400 (60% of 84,000) | 40.0% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 355,387, 0, 0 | 381,335, 2.1e-16 | yes |
| `date` | Floor and Ceiling | 16,000 | hold figure 50,400 (60% of 84,000) | 40.0% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | — | 379,494, 2.1e-16 | yes |
| `date65` | Guardrails | 16,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 404,681, 0, 0 | 425,411, 2.2e-16 | yes |
| `date65` | Guardrails, skip off | 16,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 404,484, 0, 0 | 428,229, 2.1e-16 | yes |
| `date65` | Floor and Ceiling | 16,000 | hold figure 46,800 (60% of 78,000) | 40.0% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | — | 427,219, 2.0e-16 | yes |
| `dip` | Guardrails | 16,000 | held medical 0 | 53.8% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 445,300, 0, 0 | 325,837, 2.2e-16 | yes |
| `dip` | Guardrails, skip off | 16,000 | held medical 0 | 53.8% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 444,835, 0, 0 | 378,718, 2.1e-16 | yes |
| `dip` | Floor and Ceiling | 16,000 | held medical 0 | 53.8% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | — | 270,915, 2.2e-16 | yes |
| `datesplit` | Guardrails | 16,000 | held medical 8,000 | 30.3% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 362,372, 0, 0 | 377,041, 4.2e-16 | yes |
| `datesplit` | Guardrails, skip off | 16,000 | held medical 8,000 | 30.3% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 361,988, 0, 0 | 382,966, 4.1e-16 | yes |
| `datesplit` | Floor and Ceiling | 16,000 | held medical 8,000 | 30.3% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | — | 385,381, 2.2e-16 | yes |
| `daterepeat` | Guardrails | 16,000 | held medical 0 | 35.6% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 413,173, 0, 0 | 306,506, 2.2e-16 | yes |
| `daterepeat` | Guardrails, skip off | 16,000 | held medical 0 | 35.6% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 412,685, 0, 0 | 358,889, 2.1e-16 | yes |
| `daterepeat` | Floor and Ceiling | 16,000 | held medical 0 | 35.6% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | — | 254,866, 2.2e-16 | yes |
| `datefixed` | Guardrails | 16,000 | held medical 0 | 72.4% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 539,359, 0, 0 | 385,215, 2.2e-16 | yes |
| `datefixed` | Guardrails, skip off | 16,000 | held medical 0 | 72.4% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 539,315, 0, 0 | 440,725, 2.1e-16 | yes |
| `datefixed` | Floor and Ceiling | 16,000 | held medical 0 | 72.4% | yes | 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | 16,000 of 16,000 | — | 313,108, 2.2e-16 | yes |

### U4.2 Each seed’s entered count beside the rule’s (R14)

The count is the share of futures that last, and the "of 10" the app would print from it (`quantizeSurvival`, then `xOfTenClamp`). A lost future runs out under the rule and lasts as entered; a rescued one is the other way round. "Took a raise" counts the lost futures with at least one Guardrails raise; "above the plan" those with any year of living spending above the plan (R14’s own test).

| Seed | Futures | Entered: lasting (of 10) | Guardrails: lasting (of 10) | Guardrails, skip off: lasting (of 10) | Floor and Ceiling: lasting (of 10) | Guardrails: lost (took a raise; above the plan) / rescued | Guardrails, skip off: lost (took a raise; above the plan) / rescued | Floor and Ceiling: lost (took a raise; above the plan) / rescued |
|---|---|---|---|---|---|---|---|---|
| `retired` | 2,000 | 88.05% (9) | 99.05% (9) | 95.45% (9) | 97.80% (9) | 9 (9; 9) / 229 | 35 (35; 35) / 183 | 1 (0; 1) / 196 |
| `borderline` | 2,000 | 68.15% (7) | 89.95% (9) | 77.70% (8) | 77.65% (8) | 1 (1; 1) / 437 | 19 (19; 19) / 210 | 19 (0; 19) / 209 |
| `offtracktypical` | 2,000 | 28.00% (3) | 29.30% (3) | 22.80% (2) **lower** | 31.35% (3) | 154 (154; 154) / 180 | 188 (188; 188) / 84 | 22 (0; 22) / 89 |
| `failing` | 2,000 | 0.00% (0) | 0.00% (0) | 0.00% (0) | 0.00% (0) | 0 (0; 0) / 0 | 0 (0; 0) / 0 | 0 (0; 0) / 0 |
| `budget` | 2,000 | 70.10% (7) | 89.45% (9) | 79.55% (8) | 80.40% (8) | 0 (0; 0) / 387 | 18 (18; 18) / 207 | 16 (0; 16) / 222 |
| `surpluswidestrelief` | 2,000 | 95.25% (9) | 99.80% (9) | 98.45% (9) | 99.50% (9) | 3 (3; 3) / 94 | 8 (8; 8) / 72 | 1 (0; 1) / 86 |
| `health` | 2,000 | 94.50% (9) | 99.90% (9) | 99.50% (9) | 98.55% (9) | 2 (2; 2) / 110 | 4 (4; 4) / 104 | 0 (0; 0) / 81 |
| `healthss` | 2,000 | 100.00% (9) | 100.00% (9) | 100.00% (9) | 100.00% (9) | 0 (0; 0) / 0 | 0 (0; 0) / 0 | 0 (0; 0) / 0 |
| `healthgap` | 2,000 | 58.15% (6) | 82.80% (8) | 65.15% (7) | 69.10% (7) | 102 (102; 102) / 595 | 260 (260; 260) / 400 | 8 (0; 8) / 227 |
| `healthline` | 2,000 | 94.90% (9) | 99.90% (9) | 99.55% (9) | 98.55% (9) | 2 (2; 2) / 102 | 4 (4; 4) / 97 | 0 (0; 0) / 73 |
| `surplus` | 2,000 | 100.00% (9) | 100.00% (9) | 100.00% (9) | 100.00% (9) | 0 (0; 0) / 0 | 0 (0; 0) / 0 | 0 (0; 0) / 0 |
| `inherited` | 2,000 | 98.90% (9) | 100.00% (9) | 99.95% (9) | 99.95% (9) | 0 (0; 0) / 22 | 1 (1; 1) / 22 | 0 (0; 0) / 21 |
| `mortgage` | 2,000 | 47.40% (5) | 51.60% (5) | 42.90% (4) **lower** | 54.30% (5) | 197 (197; 197) / 281 | 258 (258; 258) / 168 | 15 (0; 15) / 153 |
| `homesale` | 2,000 | 97.25% (9) | 99.90% (9) | 99.55% (9) | 99.75% (9) | 2 (2; 2) / 55 | 6 (6; 6) / 52 | 0 (0; 0) / 50 |
| `date` | 16,000 | 86.99% (9) | 95.57% (9) | 93.56% (9) | 91.79% (9) | 36 (36; 36) / 1,408 | 105 (105; 105) / 1,156 | 24 (0; 24) / 791 |
| `date65` | 16,000 | 92.29% (9) | 99.72% (9) | 98.96% (9) | 97.52% (9) | 10 (10; 10) / 1,200 | 53 (53; 53) / 1,121 | 0 (0; 0) / 838 |
| `dip` | 16,000 | 88.65% (9) | 88.44% (9) **lower** | 87.77% (9) **lower** | 89.57% (9) | 121 (121; 121) / 88 | 188 (188; 188) / 47 | 7 (0; 7) / 154 |
| `datesplit` | 16,000 | 85.31% (9) | 93.09% (9) | 90.69% (9) | 90.41% (9) | 13 (13; 13) / 1,258 | 83 (83; 83) / 944 | 34 (0; 34) / 849 |
| `daterepeat` | 16,000 | 88.08% (9) | 87.55% (9) **lower** | 87.00% (9) **lower** | 88.86% (9) | 149 (149; 149) / 65 | 208 (208; 208) / 36 | 9 (0; 9) / 135 |
| `datefixed` | 16,000 | 95.19% (9) | 95.70% (9) | 95.44% (9) | 95.94% (9) | 1 (1; 1) / 83 | 9 (9; 9) / 49 | 3 (0; 3) / 123 |

### U4.3 How often a cut and a raise fire (Guardrails)

From `Distribution.rule`’s per-future tallies and, for "every event", the rule-track rows’ own flags. A cut counts in the tallies in the year it lands and only if it changed that year’s spending; a cut the essentials stopped whole is counted apart; a cut fired in a future’s last year has no year to land in and is in the events column only. "Stopped at the essentials" reads each cut’s own landing year (whole or in part), never the years-held count, which float rounding inflates under Guardrails. Fact 2 is `reduceRuleFacts`’ count of futures cut at least once outside the three years after the first death.

| Seed | Rule | Futures with a cut that changed spending | Cut events, every one (in futures) | Years flagged held at the essentials (future-years); of them, holds the float decides | Cuts that changed spending per future: middle (1 in 10 most) | Cuts stopped at the essentials (events) | Cuts the essentials stopped whole (in futures) | Futures with a raise | Raise events | Raises per future: middle (1 in 10 most) | Futures with a skip | Skips per future: middle (1 in 10 most) | Fact 2: futures cut outside the after-death window; cuts in the middle future |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 282 (14.1%) | 303 in 283 (14.1%) futures | 9; 0 (0.0%) | 0 (1) | 0 of 301 landed | 0 in 0 (0.0%) | 1,438 (71.9%) | 2,849 | 1 (3) | 1,995 (99.8%) | 8 (12) | 261 (13.1%); the middle future 0 |
| `retired` | Guardrails, skip off | 1,153 (57.6%) | 1,648 in 1,154 (57.7%) futures | 0; 0 of 0 | 1 (2) | 0 of 1,641 landed | 0 in 0 (0.0%) | 1,199 (60.0%) | 2,229 | 1 (3) | 0 (0.0%) | 0 (0) | 1,130 (56.5%); the middle future 1 |
| `borderline` | Guardrails | 289 (14.4%) | 311 in 289 (14.4%) futures | 4; 0 (0.0%) | 0 (1) | 0 of 310 landed | 0 in 0 (0.0%) | 326 (16.3%) | 449 | 0 (1) | 1,992 (99.6%) | 7 (10) | 275 (13.8%); the middle future 0 |
| `borderline` | Guardrails, skip off | 866 (43.3%) | 1,267 in 868 (43.4%) futures | 0; 0 of 0 | 0 (2) | 0 of 1,262 landed | 0 in 0 (0.0%) | 268 (13.4%) | 359 | 0 (1) | 0 (0.0%) | 0 (0) | 836 (41.8%); the middle future 0 |
| `offtracktypical` | Guardrails | 568 (28.4%) | 705 in 569 (28.4%) futures | 11; 0 (0.0%) | 0 (1) | 1 of 702 landed | 0 in 0 (0.0%) | 1,071 (53.5%) | 2,130 | 1 (3) | 1,995 (99.8%) | 6 (9) | 551 (27.6%); the middle future 0 |
| `offtracktypical` | Guardrails, skip off | 1,131 (56.5%) | 2,062 in 1,133 (56.6%) futures | 0; 0 of 0 | 1 (3) | 0 of 2,053 landed | 0 in 0 (0.0%) | 879 (44.0%) | 1,667 | 0 (3) | 0 (0.0%) | 0 (0) | 1,102 (55.1%); the middle future 1 |
| `failing` | Guardrails | 0 (0.0%) | 0 in 0 (0.0%) futures | 0; 0 of 0 | 0 (0) | 0 of 0 landed | 0 in 0 (0.0%) | 0 (0.0%) | 0 | 0 (0) | 0 (0.0%) | 0 (0) | 0 (0.0%); the middle future 0 |
| `failing` | Guardrails, skip off | 0 (0.0%) | 0 in 0 (0.0%) futures | 0; 0 of 0 | 0 (0) | 0 of 0 landed | 0 in 0 (0.0%) | 0 (0.0%) | 0 | 0 (0) | 0 (0.0%) | 0 (0) | 0 (0.0%); the middle future 0 |
| `budget` | Guardrails | 321 (16.1%) | 371 in 322 (16.1%) futures | 545; 0 (0.0%) | 0 (1) | 38 of 367 landed | 7 in 6 (0.3%) | 354 (17.7%) | 489 | 0 (1) | 1,993 (99.7%) | 7 (10) | 305 (15.3%); the middle future 0 |
| `budget` | Guardrails, skip off | 868 (43.4%) | 1,317 in 871 (43.5%) futures | 107; 0 (0.0%) | 0 (2) | 49 of 1,308 landed | 13 in 10 (0.5%) | 300 (15.0%) | 402 | 0 (1) | 0 (0.0%) | 0 (0) | 843 (42.1%); the middle future 0 |
| `surpluswidestrelief` | Guardrails | 1,198 (59.9%) | 4,955 in 1,199 (60.0%) futures | 656; 0 (0.0%) | 1 (8) | 62 of 4,948 landed | 20 in 20 (1.0%) | 785 (39.3%) | 1,763 | 0 (3) | 1,995 (99.8%) | 8 (12) | 1,193 (59.7%); the middle future 1 |
| `surpluswidestrelief` | Guardrails, skip off | 1,392 (69.6%) | 5,273 in 1,393 (69.7%) futures | 31; 0 (0.0%) | 1 (8) | 3 of 5,265 landed | 1 in 1 (0.1%) | 727 (36.4%) | 1,650 | 0 (3) | 0 (0.0%) | 0 (0) | 1,362 (68.1%); the middle future 1 |
| `health` | Guardrails | 795 (39.8%) | 1,223 in 799 (40.0%) futures | 123; 0 (0.0%) | 0 (2) | 12 of 1,218 landed | 3 in 3 (0.1%) | 1,730 (86.5%) | 5,288 | 2 (6) | 2,000 (100.0%) | 9 (14) | 779 (39.0%); the middle future 0 |
| `health` | Guardrails, skip off | 1,279 (63.9%) | 2,740 in 1,282 (64.1%) futures | 8; 0 (0.0%) | 1 (3) | 8 of 2,735 landed | 3 in 2 (0.1%) | 1,516 (75.8%) | 4,197 | 2 (5) | 0 (0.0%) | 0 (0) | 1,257 (62.8%); the middle future 1 |
| `healthss` | Guardrails | 647 (32.4%) | 2,661 in 652 (32.6%) futures | 2,267; 0 (0.0%) | 0 (4) | 1,124 of 2,648 landed | 403 in 158 (7.9%) | 1,403 (70.2%) | 2,764 | 1 (3) | 1,996 (99.8%) | 9 (13) | 630 (31.5%); the middle future 0 |
| `healthss` | Guardrails, skip off | 1,228 (61.4%) | 3,829 in 1,233 (61.7%) futures | 930; 0 (0.0%) | 1 (6) | 930 of 3,816 landed | 118 in 66 (3.3%) | 1,200 (60.0%) | 2,211 | 1 (3) | 0 (0.0%) | 0 (0) | 1,210 (60.5%); the middle future 1 |
| `healthgap` | Guardrails | 888 (44.4%) | 1,752 in 888 (44.4%) futures | 1,761; 0 (0.0%) | 0 (3) | 193 of 1,752 landed | 131 in 46 (2.3%) | 1,473 (73.7%) | 5,358 | 2 (7) | 2,000 (100.0%) | 14 (19) | 868 (43.4%); the middle future 0 |
| `healthgap` | Guardrails, skip off | 1,266 (63.3%) | 3,371 in 1,266 (63.3%) futures | 191; 0 (0.0%) | 1 (4) | 191 of 3,371 landed | 125 in 48 (2.4%) | 1,299 (65.0%) | 4,311 | 1 (6) | 0 (0.0%) | 0 (0) | 1,246 (62.3%); the middle future 1 |
| `healthline` | Guardrails | 799 (40.0%) | 1,323 in 803 (40.2%) futures | 132; 0 (0.0%) | 0 (2) | 20 of 1,318 landed | 9 in 7 (0.4%) | 1,742 (87.1%) | 5,358 | 2 (6) | 2,000 (100.0%) | 9 (14) | 782 (39.1%); the middle future 0 |
| `healthline` | Guardrails, skip off | 1,267 (63.3%) | 2,772 in 1,270 (63.5%) futures | 10; 0 (0.0%) | 1 (3) | 10 of 2,767 landed | 3 in 2 (0.1%) | 1,523 (76.1%) | 4,209 | 2 (5) | 0 (0.0%) | 0 (0) | 1,246 (62.3%); the middle future 1 |
| `surplus` | Guardrails | 655 (32.8%) | 1,425 in 662 (33.1%) futures | 848; 0 (0.0%) | 0 (2) | 231 of 1,414 landed | 128 in 85 (4.3%) | 1,553 (77.6%) | 3,319 | 1 (4) | 1,995 (99.8%) | 8 (12) | 637 (31.9%); the middle future 0 |
| `surplus` | Guardrails, skip off | 1,172 (58.6%) | 2,711 in 1,173 (58.7%) futures | 185; 0 (0.0%) | 1 (4) | 185 of 2,700 landed | 86 in 67 (3.4%) | 1,401 (70.0%) | 2,996 | 1 (4) | 0 (0.0%) | 0 (0) | 1,155 (57.8%); the middle future 1 |
| `inherited` | Guardrails | 434 (21.7%) | 508 in 437 (21.9%) futures | 12; 0 (0.0%) | 0 (1) | 0 of 503 landed | 0 in 0 (0.0%) | 1,455 (72.8%) | 2,981 | 1 (3) | 1,995 (99.8%) | 8 (12) | 414 (20.7%); the middle future 0 |
| `inherited` | Guardrails, skip off | 1,172 (58.6%) | 1,823 in 1,173 (58.7%) futures | 0; 0 of 0 | 1 (2) | 0 of 1,815 landed | 0 in 0 (0.0%) | 1,240 (62.0%) | 2,409 | 1 (3) | 0 (0.0%) | 0 (0) | 1,145 (57.3%); the middle future 1 |
| `mortgage` | Guardrails | 573 (28.6%) | 743 in 576 (28.8%) futures | 49; 0 (0.0%) | 0 (1) | 4 of 736 landed | 0 in 0 (0.0%) | 1,320 (66.0%) | 3,262 | 1 (4) | 1,995 (99.8%) | 7 (10) | 557 (27.9%); the middle future 0 |
| `mortgage` | Guardrails, skip off | 1,121 (56.0%) | 2,053 in 1,122 (56.1%) futures | 15; 0 (0.0%) | 1 (3) | 15 of 2,045 landed | 3 in 2 (0.1%) | 1,107 (55.4%) | 2,517 | 1 (3) | 0 (0.0%) | 0 (0) | 1,100 (55.0%); the middle future 1 |
| `homesale` | Guardrails | 462 (23.1%) | 551 in 464 (23.2%) futures | 6; 0 (0.0%) | 0 (1) | 0 of 546 landed | 0 in 0 (0.0%) | 1,542 (77.1%) | 3,026 | 1 (3) | 1,995 (99.8%) | 8 (12) | 433 (21.6%); the middle future 0 |
| `homesale` | Guardrails, skip off | 1,111 (55.5%) | 1,749 in 1,114 (55.7%) futures | 0; 0 of 0 | 1 (2) | 0 of 1,740 landed | 0 in 0 (0.0%) | 1,275 (63.7%) | 2,332 | 1 (3) | 0 (0.0%) | 0 (0) | 1,088 (54.4%); the middle future 1 |
| `date` | Guardrails | 9,100 (56.9%) | 16,991 in 9,155 (57.2%) futures | 5,181; 0 (0.0%) | 1 (3) | 853 of 16,842 landed | 486 in 240 (1.5%) | 10,646 (66.5%) | 22,767 | 1 (4) | 15,921 (99.5%) | 8 (13) | 8,702 (54.4%); the middle future 1 |
| `date` | Guardrails, skip off | 11,240 (70.3%) | 26,719 in 11,290 (70.6%) futures | 1,068; 0 (0.0%) | 1 (4) | 1,068 of 26,514 landed | 492 in 255 (1.6%) | 10,059 (62.9%) | 20,673 | 1 (3) | 0 (0.0%) | 0 (0) | 10,850 (67.8%); the middle future 1 |
| `date65` | Guardrails | 8,983 (56.1%) | 14,305 in 9,016 (56.4%) futures | 4,070; 0 (0.0%) | 1 (2) | 623 of 14,239 landed | 352 in 155 (1.0%) | 13,088 (81.8%) | 37,808 | 2 (5) | 15,978 (99.9%) | 9 (14) | 8,594 (53.7%); the middle future 1 |
| `date65` | Guardrails, skip off | 12,319 (77.0%) | 28,392 in 12,347 (77.2%) futures | 710; 0 (0.0%) | 2 (4) | 710 of 28,269 landed | 367 in 168 (1.1%) | 12,401 (77.5%) | 34,040 | 2 (5) | 0 (0.0%) | 0 (0) | 11,999 (75.0%); the middle future 1 |
| `dip` | Guardrails | 7,304 (45.6%) | 83,734 in 12,168 (76.0%) futures | 136,325; 0 (0.0%) | 0 (2) | 75,996 of 83,478 landed | 73,770 in 9,880 (61.8%) | 10,051 (62.8%) | 37,949 | 1 (6) | 15,993 (100.0%) | 10 (15) | 7,010 (43.8%); the middle future 0 |
| `dip` | Guardrails, skip off | 9,342 (58.4%) | 90,487 in 13,362 (83.5%) futures | 82,251; 0 (0.0%) | 1 (2) | 79,743 of 90,215 landed | 76,204 in 10,063 (62.9%) | 9,881 (61.8%) | 35,024 | 1 (6) | 0 (0.0%) | 0 (0) | 9,062 (56.6%); the middle future 1 |
| `datesplit` | Guardrails | 5,520 (34.5%) | 8,644 in 5,563 (34.8%) futures | 11,600; 0 (0.0%) | 0 (2) | 1,789 of 8,561 landed | 414 in 262 (1.6%) | 6,775 (42.3%) | 11,451 | 0 (2) | 15,906 (99.4%) | 7 (12) | 5,290 (33.1%); the middle future 0 |
| `datesplit` | Guardrails, skip off | 8,644 (54.0%) | 16,441 in 8,681 (54.3%) futures | 2,942; 0 (0.0%) | 1 (3) | 1,965 of 16,322 landed | 35 in 35 (0.2%) | 6,109 (38.2%) | 10,062 | 0 (2) | 0 (0.0%) | 0 (0) | 8,351 (52.2%); the middle future 1 |
| `daterepeat` | Guardrails | 6,637 (41.5%) | 69,971 in 11,875 (74.2%) futures | 122,954; 0 (0.0%) | 0 (1) | 63,875 of 69,706 landed | 61,712 in 9,514 (59.5%) | 9,807 (61.3%) | 33,479 | 1 (6) | 15,984 (99.9%) | 9 (14) | 6,325 (39.5%); the middle future 0 |
| `daterepeat` | Guardrails, skip off | 9,172 (57.3%) | 76,289 in 13,214 (82.6%) futures | 69,618; 0 (0.0%) | 1 (2) | 66,936 of 76,008 landed | 63,399 in 9,680 (60.5%) | 9,703 (60.6%) | 31,677 | 1 (6) | 0 (0.0%) | 0 (0) | 8,856 (55.4%); the middle future 1 |
| `datefixed` | Guardrails | 7,534 (47.1%) | 116,508 in 12,769 (79.8%) futures | 170,584; 0 (0.0%) | 0 (2) | 108,493 of 116,255 landed | 106,005 in 10,273 (64.2%) | 10,829 (67.7%) | 56,254 | 2 (9) | 16,000 (100.0%) | 12 (17) | 7,273 (45.5%); the middle future 0 |
| `datefixed` | Guardrails, skip off | 10,299 (64.4%) | 125,702 in 14,169 (88.6%) futures | 114,635; 0 (0.0%) | 1 (2) | 112,405 of 125,427 landed | 108,371 in 10,351 (64.7%) | 10,758 (67.2%) | 51,658 | 2 (8) | 0 (0.0%) | 0 (0) | 10,093 (63.1%); the middle future 1 |

#### Guardrails: cuts that cannot lower the draw, and the restart’s scale

The fourth column counts cuts that land in a year whose income covers the rule’s spending after the cut (the rule pass keeps less income than it receives). Where income covered the spending before the cut too, the cut lowers living spending without lowering the year’s draw, so it cannot bring the rate back. Some of the counted years had spending above income before the cut, so that cut did lower the draw: 487 such cuts on `surpluswidestrelief`, 208 on `healthss` and 272 on `surplus` (the verifier’s count, Guardrails with the skip on; §13). And at the first death the rule starts again with the centre scaled by the rule’s dollars over the entered dollars that year (R5f); a scale far under 1 lowers the rails by that much for the rest of the future.

| Seed | Rule | Cuts that landed (events) | Of them, into a year whose income covered the rule’s spending | Futures with such a cut | First-death restarts (futures) | Of them, a scale under one half | Under one tenth |
|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 301 | 1 (0.3%) | 1 (0.1%) | 1,945 | 8 (0.4%) | 0 (0.0%) |
| `retired` | Guardrails, skip off | 1,641 | 0 (0.0%) | 0 (0.0%) | 1,934 | 6 (0.3%) | 0 (0.0%) |
| `borderline` | Guardrails | 310 | 0 (0.0%) | 0 (0.0%) | 1,919 | 1 (0.1%) | 0 (0.0%) |
| `borderline` | Guardrails, skip off | 1,262 | 0 (0.0%) | 0 (0.0%) | 1,859 | 2 (0.1%) | 0 (0.0%) |
| `offtracktypical` | Guardrails | 702 | 0 (0.0%) | 0 (0.0%) | 1,334 | 1 (0.1%) | 0 (0.0%) |
| `offtracktypical` | Guardrails, skip off | 2,053 | 0 (0.0%) | 0 (0.0%) | 1,241 | 0 (0.0%) | 0 (0.0%) |
| `failing` | Guardrails | 0 | 0 of 0 | 0 (0.0%) | 0 | 0 of 0 | 0 of 0 |
| `failing` | Guardrails, skip off | 0 | 0 of 0 | 0 (0.0%) | 0 | 0 of 0 | 0 of 0 |
| `budget` | Guardrails | 367 | 0 (0.0%) | 0 (0.0%) | 1,932 | 0 (0.0%) | 0 (0.0%) |
| `budget` | Guardrails, skip off | 1,308 | 0 (0.0%) | 0 (0.0%) | 1,912 | 0 (0.0%) | 0 (0.0%) |
| `surpluswidestrelief` | Guardrails | 4,948 | 4,857 (98.2%) | 1,144 (57.2%) | 1,947 | 727 (37.3%) | 50 (2.6%) |
| `surpluswidestrelief` | Guardrails, skip off | 5,265 | 4,958 (94.2%) | 1,215 (60.8%) | 1,947 | 577 (29.6%) | 37 (1.9%) |
| `health` | Guardrails | 1,218 | 12 (1.0%) | 9 (0.4%) | 1,948 | 16 (0.8%) | 0 (0.0%) |
| `health` | Guardrails, skip off | 2,735 | 25 (0.9%) | 19 (0.9%) | 1,948 | 15 (0.8%) | 0 (0.0%) |
| `healthss` | Guardrails | 2,648 | 2,469 (93.2%) | 526 (26.3%) | 1,931 | 48 (2.5%) | 0 (0.0%) |
| `healthss` | Guardrails, skip off | 3,816 | 3,249 (85.1%) | 938 (46.9%) | 1,931 | 46 (2.4%) | 0 (0.0%) |
| `healthgap` | Guardrails | 1,752 | 0 (0.0%) | 0 (0.0%) | 1,960 | 14 (0.7%) | 0 (0.0%) |
| `healthgap` | Guardrails, skip off | 3,371 | 0 (0.0%) | 0 (0.0%) | 1,931 | 9 (0.5%) | 0 (0.0%) |
| `healthline` | Guardrails | 1,318 | 14 (1.1%) | 11 (0.5%) | 1,948 | 16 (0.8%) | 0 (0.0%) |
| `healthline` | Guardrails, skip off | 2,767 | 29 (1.0%) | 23 (1.1%) | 1,948 | 16 (0.8%) | 0 (0.0%) |
| `surplus` | Guardrails | 1,414 | 982 (69.4%) | 385 (19.3%) | 1,947 | 10 (0.5%) | 0 (0.0%) |
| `surplus` | Guardrails, skip off | 2,700 | 1,255 (46.5%) | 501 (25.1%) | 1,947 | 10 (0.5%) | 0 (0.0%) |
| `inherited` | Guardrails | 503 | 5 (1.0%) | 5 (0.3%) | 1,947 | 14 (0.7%) | 0 (0.0%) |
| `inherited` | Guardrails, skip off | 1,815 | 4 (0.2%) | 4 (0.2%) | 1,947 | 2 (0.1%) | 0 (0.0%) |
| `mortgage` | Guardrails | 736 | 0 (0.0%) | 0 (0.0%) | 1,677 | 0 (0.0%) | 0 (0.0%) |
| `mortgage` | Guardrails, skip off | 2,045 | 0 (0.0%) | 0 (0.0%) | 1,591 | 0 (0.0%) | 0 (0.0%) |
| `homesale` | Guardrails | 546 | 3 (0.5%) | 3 (0.1%) | 1,947 | 5 (0.3%) | 0 (0.0%) |
| `homesale` | Guardrails, skip off | 1,740 | 1 (0.1%) | 1 (0.1%) | 1,946 | 2 (0.1%) | 0 (0.0%) |
| `date` | Guardrails | 16,842 | 433 (2.6%) | 258 (1.6%) | 14,130 | 273 (1.9%) | 0 (0.0%) |
| `date` | Guardrails, skip off | 26,514 | 459 (1.7%) | 269 (1.7%) | 14,053 | 182 (1.3%) | 0 (0.0%) |
| `date65` | Guardrails | 14,239 | 1,205 (8.5%) | 693 (4.3%) | 15,514 | 690 (4.4%) | 0 (0.0%) |
| `date65` | Guardrails, skip off | 28,269 | 1,187 (4.2%) | 616 (3.9%) | 15,510 | 378 (2.4%) | 0 (0.0%) |
| `dip` | Guardrails | 83,478 | 0 (0.0%) | 0 (0.0%) | 14,713 | 0 (0.0%) | 0 (0.0%) |
| `dip` | Guardrails, skip off | 90,215 | 0 (0.0%) | 0 (0.0%) | 14,669 | 0 (0.0%) | 0 (0.0%) |
| `datesplit` | Guardrails | 8,561 | 0 (0.0%) | 0 (0.0%) | 14,438 | 0 (0.0%) | 0 (0.0%) |
| `datesplit` | Guardrails, skip off | 16,322 | 0 (0.0%) | 0 (0.0%) | 14,358 | 0 (0.0%) | 0 (0.0%) |
| `daterepeat` | Guardrails | 69,706 | 0 (0.0%) | 0 (0.0%) | 14,669 | 0 (0.0%) | 0 (0.0%) |
| `daterepeat` | Guardrails, skip off | 76,008 | 0 (0.0%) | 0 (0.0%) | 14,641 | 0 (0.0%) | 0 (0.0%) |
| `datefixed` | Guardrails | 116,255 | 86,536 (74.4%) | 10,020 (62.6%) | 15,178 | 0 (0.0%) | 0 (0.0%) |
| `datefixed` | Guardrails, skip off | 125,427 | 89,354 (71.2%) | 10,635 (66.5%) | 15,159 | 0 (0.0%) | 0 (0.0%) |

#### Floor and Ceiling’s limits

| Seed | Futures at the lower bound in some year | Years at the lower bound (future-years) | Futures at the essentials in some year | Of them, held only in holds the float decides | Fact 2: futures at the rule’s limit (lower bound or essentials) | The same, without the holds the float decides | Limit years in the middle future | Futures at the upper bound in some year | Years at the upper bound | Futures with a year above the plan |
|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | 1,125 (56.3%) | 11,135 | 0 (0.0%) | 0 | 1,125 (56.3%) | 1,125 (56.3%) | 1 | 821 (41.0%) | 7,292 | 1,461 (73.0%) |
| `borderline` | 1,016 (50.8%) | 7,695 | 0 (0.0%) | 0 | 1,016 (50.8%) | 1,016 (50.8%) | 1 | 510 (25.5%) | 2,991 | 1,326 (66.3%) |
| `offtracktypical` | 947 (47.3%) | 6,190 | 0 (0.0%) | 0 | 947 (47.3%) | 947 (47.3%) | 0 | 230 (11.5%) | 1,237 | 778 (38.9%) |
| `failing` | 0 (0.0%) | 0 | 0 (0.0%) | 0 | 0 (0.0%) | 0 (0.0%) | 0 | 0 (0.0%) | 0 | 0 (0.0%) |
| `budget` | 1,053 (52.6%) | 8,276 | 0 (0.0%) | 0 | 1,053 (52.6%) | 1,053 (52.6%) | 1 | 608 (30.4%) | 3,894 | 1,424 (71.2%) |
| `surpluswidestrelief` | 1,236 (61.8%) | 12,850 | 0 (0.0%) | 0 | 1,236 (61.8%) | 1,236 (61.8%) | 2 | 1,312 (65.6%) | 14,885 | 1,811 (90.5%) |
| `health` | 1,189 (59.5%) | 15,834 | 0 (0.0%) | 0 | 1,189 (59.5%) | 1,189 (59.5%) | 2 | 1,047 (52.3%) | 13,478 | 1,578 (78.9%) |
| `healthss` | 1,270 (63.5%) | 15,612 | 0 (0.0%) | 0 | 1,270 (63.5%) | 1,270 (63.5%) | 3 | 1,447 (72.4%) | 21,182 | 1,830 (91.5%) |
| `healthgap` | 1,169 (58.5%) | 20,073 | 0 (0.0%) | 0 | 1,169 (58.5%) | 1,169 (58.5%) | 2 | 831 (41.5%) | 15,554 | 1,446 (72.3%) |
| `healthline` | 1,204 (60.2%) | 16,083 | 0 (0.0%) | 0 | 1,204 (60.2%) | 1,204 (60.2%) | 2 | 1,074 (53.7%) | 14,071 | 1,600 (80.0%) |
| `surplus` | 1,223 (61.2%) | 13,346 | 0 (0.0%) | 0 | 1,223 (61.2%) | 1,223 (61.2%) | 2 | 1,376 (68.8%) | 17,501 | 1,821 (91.0%) |
| `inherited` | 1,203 (60.2%) | 12,771 | 0 (0.0%) | 0 | 1,203 (60.2%) | 1,203 (60.2%) | 2 | 1,310 (65.5%) | 15,186 | 1,760 (88.0%) |
| `mortgage` | 1,013 (50.6%) | 8,164 | 0 (0.0%) | 0 | 1,013 (50.6%) | 1,013 (50.6%) | 1 | 336 (16.8%) | 2,338 | 916 (45.8%) |
| `homesale` | 1,222 (61.1%) | 11,570 | 0 (0.0%) | 0 | 1,222 (61.1%) | 1,222 (61.1%) | 2 | 1,367 (68.3%) | 14,814 | 1,801 (90.0%) |
| `date` | 11,386 (71.2%) | 128,062 | 0 (0.0%) | 0 | 11,386 (71.2%) | 11,386 (71.2%) | 5 | 10,650 (66.6%) | 121,369 | 13,564 (84.8%) |
| `date65` | 11,719 (73.2%) | 150,466 | 0 (0.0%) | 0 | 11,719 (73.2%) | 11,719 (73.2%) | 6 | 11,498 (71.9%) | 151,603 | 13,887 (86.8%) |
| `dip` | 11,594 (72.5%) | 168,835 | 12,610 (78.8%) | 0 | 12,833 (80.2%) | 12,833 (80.2%) | 11 | 9,283 (58.0%) | 130,745 | 11,570 (72.3%) |
| `datesplit` | 9,690 (60.6%) | 99,143 | 0 (0.0%) | 0 | 9,690 (60.6%) | 9,690 (60.6%) | 2 | 8,822 (55.1%) | 91,888 | 13,251 (82.8%) |
| `daterepeat` | 11,555 (72.2%) | 153,095 | 12,538 (78.4%) | 0 | 12,848 (80.3%) | 12,848 (80.3%) | 10 | 9,443 (59.0%) | 125,121 | 11,710 (73.2%) |
| `datefixed` | 12,020 (75.1%) | 212,305 | 12,964 (81.0%) | 0 | 13,177 (82.4%) | 13,177 (82.4%) | 14 | 10,543 (65.9%) | 177,918 | 12,742 (79.6%) |

### U4.4 The steady lane (any cut, raise, skip or spending move here is an engine defect)

One future per seed and rule: every market score 0 and the couple’s middle lifespans. "Moved" counts years whose living spending taken sits more than a cent off entered. The last column is fixture F8’s check: the steady-market savings rebuilt from the entered rows against the rule pass’s own opening savings, every year from the start to the first death.

| Seed | Rule | As entered | Under the rule | Rows | Cuts | Raises | Skips | Moved | Held at the essentials | At the lower bound | At the upper bound | No-rails years | Reset (first-death) year | Steady-market savings = opening savings: largest gap (years) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 2.3e-15 (20) |
| `retired` | Guardrails, skip off | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 2.3e-15 (20) |
| `retired` | Floor and Ceiling | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 2.3e-15 (20) |
| `borderline` | Guardrails | lasts | lasts | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 17 | 6.3e-16 (17) |
| `borderline` | Guardrails, skip off | lasts | lasts | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 17 | 6.3e-16 (17) |
| `borderline` | Floor and Ceiling | lasts | lasts | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 6.3e-16 (17) |
| `offtracktypical` | Guardrails | runs out | runs out | 19 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.4e-14 (19) |
| `offtracktypical` | Guardrails, skip off | runs out | runs out | 19 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.4e-14 (19) |
| `offtracktypical` | Floor and Ceiling | runs out | runs out | 19 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.4e-14 (19) |
| `failing` | Guardrails | runs out | runs out | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 0 (1) |
| `failing` | Guardrails, skip off | runs out | runs out | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 0 (1) |
| `failing` | Floor and Ceiling | runs out | runs out | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 0 (1) |
| `budget` | Guardrails | lasts | lasts | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 17 | 8.9e-16 (17) |
| `budget` | Guardrails, skip off | lasts | lasts | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 17 | 8.9e-16 (17) |
| `budget` | Floor and Ceiling | lasts | lasts | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 7.6e-16 (17) |
| `surpluswidestrelief` | Guardrails | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 1.1e-15 (20) |
| `surpluswidestrelief` | Guardrails, skip off | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 1.1e-15 (20) |
| `surpluswidestrelief` | Floor and Ceiling | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.1e-15 (20) |
| `health` | Guardrails | lasts | lasts | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 25 | 2.9e-15 (25) |
| `health` | Guardrails, skip off | lasts | lasts | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 25 | 2.9e-15 (25) |
| `health` | Floor and Ceiling | lasts | lasts | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 2.9e-15 (25) |
| `healthss` | Guardrails | lasts | lasts | 31 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 24 | 2.7e-15 (24) |
| `healthss` | Guardrails, skip off | lasts | lasts | 31 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 24 | 2.7e-15 (24) |
| `healthss` | Floor and Ceiling | lasts | lasts | 31 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 2.2e-15 (24) |
| `healthgap` | Guardrails | runs out | runs out | 49 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 25 | 4.8e-15 (25) |
| `healthgap` | Guardrails, skip off | runs out | runs out | 49 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 25 | 4.8e-15 (25) |
| `healthgap` | Floor and Ceiling | runs out | runs out | 49 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 4.8e-15 (25) |
| `healthline` | Guardrails | lasts | lasts | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 25 | 3.7e-15 (25) |
| `healthline` | Guardrails, skip off | lasts | lasts | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 25 | 3.7e-15 (25) |
| `healthline` | Floor and Ceiling | lasts | lasts | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 3.7e-15 (25) |
| `surplus` | Guardrails | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 8.8e-16 (20) |
| `surplus` | Guardrails, skip off | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 8.8e-16 (20) |
| `surplus` | Floor and Ceiling | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 5.9e-16 (20) |
| `inherited` | Guardrails | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 9.8e-16 (20) |
| `inherited` | Guardrails, skip off | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 9.8e-16 (20) |
| `inherited` | Floor and Ceiling | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 9.8e-16 (20) |
| `mortgage` | Guardrails | runs out | runs out | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 1.1e-15 (20) |
| `mortgage` | Guardrails, skip off | runs out | runs out | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 1.1e-15 (20) |
| `mortgage` | Floor and Ceiling | runs out | runs out | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.1e-15 (20) |
| `homesale` | Guardrails | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 8.0e-16 (20) |
| `homesale` | Guardrails, skip off | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 8.0e-16 (20) |
| `homesale` | Floor and Ceiling | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 5.5e-16 (20) |
| `date` | Guardrails | lasts | lasts | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 26 | 9.9e-16 (17) |
| `date` | Guardrails, skip off | lasts | lasts | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 26 | 9.9e-16 (17) |
| `date` | Floor and Ceiling | lasts | lasts | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 6.1e-16 (17) |
| `date65` | Guardrails | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 1.5e-15 (20) |
| `date65` | Guardrails, skip off | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 20 | 1.5e-15 (20) |
| `date65` | Floor and Ceiling | lasts | lasts | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.1e-15 (20) |
| `dip` | Guardrails | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 29 | 4.0e-16 (24) |
| `dip` | Guardrails, skip off | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 29 | 4.0e-16 (24) |
| `dip` | Floor and Ceiling | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 15 | 0 | 0 | 0 | none | 5.2e-16 (24) |
| `datesplit` | Guardrails | lasts | lasts | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 27 | 4.0e-16 (18) |
| `datesplit` | Guardrails, skip off | lasts | lasts | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 27 | 4.0e-16 (18) |
| `datesplit` | Floor and Ceiling | lasts | lasts | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | 1.2e-15 (18) |
| `daterepeat` | Guardrails | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 29 | 8.2e-16 (22) |
| `daterepeat` | Guardrails, skip off | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 29 | 8.2e-16 (22) |
| `daterepeat` | Floor and Ceiling | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | none | 8.2e-16 (22) |
| `datefixed` | Guardrails | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 29 | 1.2e-15 (29) |
| `datefixed` | Guardrails, skip off | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | year 29 | 1.2e-15 (29) |
| `datefixed` | Floor and Ceiling | lasts | lasts | 36 | 0 | 0 | 0 | 0 | 28 | 0 | 0 | 0 | none | 1.2e-15 (29) |

### U4.5 The tilt, by name: the steady growth against the blend’s own middle growth

The steady factor is `steadyGrowthFactor`: each asset’s middle return, blended. The blend’s own middle growth is the yearly growth of the middle future of the blended portfolio, exp(E[ln g]), worked by quadrature from the run’s market figures (its check: the same quadrature’s average growth equals the blend of the two means, "mean gap"), and read again from the run’s own draws. Then, with the rule off, the share of futures whose savings sit above the steady-market savings 10, 20 and 30 years from the rule’s start, over the futures still funded then ("living" counts every future with someone living, run out or not), and again over the funded futures whose steady-market savings are still above 0 (on a plan that drains on a steady market they fall below 0, and every funded future then sits above them).

| Seed | Stocks | Steady factor | Blend’s middle growth (quadrature) | From the draws | Mean gap | Gap a year | Year 10: above the steady savings, of funded (living); of funded with the steady savings above 0 | Year 20: above the steady savings, of funded (living); of funded with the steady savings above 0 | Year 30: above the steady savings, of funded (living); of funded with the steady savings above 0 |
|---|---|---|---|---|---|---|---|---|---|
| `retired` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,045 (53.2%) (1,965); 1,045 (53.2%) | 884 (55.5%) (1,626); 884 (55.5%) | 359 (72.1%) (604); 336 (70.7%) |
| `borderline` | 56% | 1.023219 | 1.027289 | 1.027591 | 2.2e-15 | 0.41% | 1,066 (55.3%) (1,929); 1,066 (55.3%) | 769 (72.6%) (1,353); 769 (72.6%) | 135 (100.0%) (305); 0 of 0 |
| `offtracktypical` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,032 (52.9%) (1,965); 1,032 (52.9%) | 662 (100.0%) (1,626); 89 (100.0%) | 76 (100.0%) (604); 0 of 0 |
| `failing` | 40% | 1.018895 | 1.022881 | 1.023121 | 2.2e-16 | 0.40% | 0 of 0 (1,880); 0 of 0 | 0 of 0 (1,062); 0 of 0 | 0 of 0 (131); 0 of 0 |
| `budget` | 56% | 1.023235 | 1.027303 | 1.027606 | 2.2e-16 | 0.41% | 1,065 (55.2%) (1,929); 1,065 (55.2%) | 761 (66.3%) (1,353); 761 (66.3%) | 143 (100.0%) (305); 0 of 0 |
| `surpluswidestrelief` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,045 (53.2%) (1,965); 1,045 (53.2%) | 922 (57.2%) (1,626); 921 (57.2%) | 364 (63.7%) (604); 333 (61.7%) |
| `health` | 61% | 1.024436 | 1.028375 | 1.028953 | 2.2e-16 | 0.39% | 1,107 (55.5%) (1,995); 1,107 (55.5%) | 1,068 (56.7%) (1,887); 1,068 (56.7%) | 711 (59.0%) (1,253); 707 (58.9%) |
| `healthss` | 61% | 1.024436 | 1.028375 | 1.028790 | 2.2e-16 | 0.39% | 1,110 (56.1%) (1,979); 1,110 (56.1%) | 1,039 (57.8%) (1,797); 1,039 (57.8%) | 589 (57.0%) (1,034); 588 (56.9%) |
| `healthgap` | 61% | 1.024436 | 1.028375 | 1.028979 | 2.2e-16 | 0.39% | 1,083 (54.1%) (2,000); 1,083 (54.1%) | 1,119 (57.9%) (2,000); 1,119 (57.9%) | 1,085 (70.7%) (1,926); 1,074 (70.5%) |
| `healthline` | 61% | 1.024436 | 1.028375 | 1.028953 | 2.2e-16 | 0.39% | 1,104 (55.3%) (1,995); 1,104 (55.3%) | 1,061 (56.3%) (1,887); 1,061 (56.3%) | 706 (58.4%) (1,253); 702 (58.3%) |
| `surplus` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,047 (53.3%) (1,965); 1,047 (53.3%) | 926 (56.9%) (1,626); 926 (56.9%) | 365 (60.4%) (604); 361 (60.2%) |
| `inherited` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,047 (53.3%) (1,965); 1,047 (53.3%) | 907 (55.8%) (1,626); 907 (55.8%) | 365 (61.0%) (604); 364 (61.0%) |
| `mortgage` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,034 (52.7%) (1,965); 1,034 (52.7%) | 861 (78.3%) (1,626); 857 (78.2%) | 192 (100.0%) (604); 0 of 0 |
| `homesale` | 60% | 1.024231 | 1.028196 | 1.028526 | 0 | 0.40% | 1,050 (53.4%) (1,965); 1,050 (53.4%) | 910 (56.0%) (1,626); 910 (56.0%) | 372 (64.7%) (604); 362 (64.1%) |
| `date` | 98% | 1.034406 | 1.034708 | 1.034701 | 0 | 0.03% | 7,534 (49.7%) (15,300); 7,531 (49.6%) | 5,633 (53.8%) (11,526); 5,500 (53.2%) | 1,487 (58.4%) (3,222); 1,211 (53.3%) |
| `date65` | 98% | 1.034462 | 1.034731 | 1.034752 | 2.2e-16 | 0.03% | 7,874 (50.2%) (15,671); 7,874 (50.2%) | 6,569 (51.1%) (13,149); 6,562 (51.1%) | 2,442 (55.1%) (4,979); 2,241 (53.0%) |
| `dip` | 97% | 1.034085 | 1.034576 | 1.034551 | 6.7e-16 | 0.05% | 7,817 (49.7%) (15,881); 7,809 (49.7%) | 7,011 (51.3%) (14,417); 6,962 (51.2%) | 3,841 (54.0%) (8,058); 3,690 (53.0%) |
| `datesplit` | 67% | 1.026149 | 1.029787 | 1.029778 | 2.2e-16 | 0.36% | 8,119 (52.9%) (15,362); 8,119 (52.9%) | 6,331 (57.9%) (11,832); 6,230 (57.5%) | 1,701 (65.6%) (3,428); 1,401 (61.1%) |
| `daterepeat` | 97% | 1.034085 | 1.034576 | 1.034551 | 6.7e-16 | 0.05% | 7,905 (50.7%) (15,777); 7,898 (50.7%) | 6,643 (52.1%) (13,703); 6,578 (51.8%) | 2,993 (56.1%) (6,239); 2,848 (54.9%) |
| `datefixed` | 97% | 1.034085 | 1.034576 | 1.034551 | 6.7e-16 | 0.05% | 7,965 (49.8%) (15,993); 7,965 (49.8%) | 7,643 (49.7%) (15,468); 7,643 (49.7%) | 5,875 (50.3%) (12,090); 5,848 (50.2%) |

### U4.6 Events in plan-event years and survivor years, against an ordinary year (reopen result ii)

Over every settled rule year of every future read (future-years: from the start year, opened with savings, not the year the money ran out). A year is counted in each class it belongs to. A rate is events per future-year in that class; the last columns are each class’s rate over the ordinary year’s. An event in year t moves year t + 1’s spending; it is counted in year t, the year whose rate fired it.

| Seed | Rule | Class | Future-years | Cut rate (× ordinary) | Raise rate | Skip rate | Share of years below the plan | Share of years at the lower bound | Of the raises, released from the level cap |
|---|---|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | a claim starting (either person) | 3,930 | 0.66% (0.86×) | 4.94% (0.54×) | 29.13% (0.96×) | 40.81% (0.71×) | — | 0 (0.0%) |
| `retired` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.03×) | 0.00% (0.00×) | — | — |
| `retired` | Guardrails | the first required withdrawal | 1,967 | 0.97% (1.25×) | 14.95% (1.64×) | 31.06% (1.02×) | 51.86% (0.90×) | — | 2 (0.7%) |
| `retired` | Guardrails | the first-death year | 1,945 | 0.00% (0.00×) | 0.00% (0.00×) | 28.53% (0.94×) | 56.76% (0.99×) | — | — |
| `retired` | Guardrails | a survivor year (after the first-death year) | 19,675 | 0.39% (0.51×) | 0.66% (0.07×) | 29.71% (0.98×) | 70.27% (1.22×) | — | 62 (47.7%) |
| `retired` | Guardrails | any of the first four | 9,766 | 0.46% (0.60×) | 5.00% (0.55×) | 29.81% (0.98×) | 37.86% (0.66×) | — | 2 (0.4%) |
| `retired` | Guardrails | an ordinary year (none of the above) | 24,482 | 0.77% | 9.13% | 30.34% | 57.43% | — | 0 (0.0%) |
| `retired` | Guardrails, skip off | a claim starting (either person) | 3,930 | 5.37% (1.22×) | 4.48% (0.64×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `retired` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `retired` | Guardrails, skip off | the first required withdrawal | 1,967 | 6.76% (1.54×) | 11.85% (1.69×) | 0.00% | 42.70% (1.05×) | — | 2 (0.9%) |
| `retired` | Guardrails, skip off | the first-death year | 1,934 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 43.43% (1.07×) | — | — |
| `retired` | Guardrails, skip off | a survivor year (after the first-death year) | 19,394 | 1.32% (0.30×) | 0.56% (0.08×) | 0.00% | 45.90% (1.13×) | — | 48 (44.4%) |
| `retired` | Guardrails, skip off | any of the first four | 9,755 | 3.53% (0.80×) | 4.19% (0.60×) | 0.00% | 17.69% (0.44×) | — | 2 (0.5%) |
| `retired` | Guardrails, skip off | an ordinary year (none of the above) | 24,469 | 4.40% | 7.01% | 0.00% | 40.64% | — | 0 (0.0%) |
| `retired` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.30% (1.13×) | 7.91% (0.34×) | — |
| `retired` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `retired` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 43.52% (1.02×) | 22.57% (0.98×) | — |
| `retired` | Floor and Ceiling | the first-death year | 1,942 | — | — | — | 38.21% (0.90×) | 22.25% (0.97×) | — |
| `retired` | Floor and Ceiling | a survivor year (after the first-death year) | 19,558 | — | — | — | 35.02% (0.82×) | 22.61% (0.98×) | — |
| `retired` | Floor and Ceiling | any of the first four | 9,763 | — | — | — | 35.47% (0.83×) | 12.06% (0.52×) | — |
| `retired` | Floor and Ceiling | an ordinary year (none of the above) | 24,477 | — | — | — | 42.57% | 23.01% | — |
| `borderline` | Guardrails | the first required withdrawal | 1,992 | 2.26% (2.77×) | 2.31% (1.73×) | 29.07% (1.01×) | 77.71% (1.11×) | — | 39 (84.8%) |
| `borderline` | Guardrails | the first-death year | 1,919 | 0.00% (0.00×) | 0.00% (0.00×) | 29.08% (1.01×) | 84.47% (1.21×) | — | — |
| `borderline` | Guardrails | a survivor year (after the first-death year) | 17,172 | 0.37% (0.45×) | 0.38% (0.29×) | 29.48% (1.02×) | 91.49% (1.31×) | — | 41 (62.1%) |
| `borderline` | Guardrails | any of the first four | 3,816 | 1.18% (1.45×) | 1.21% (0.90×) | 29.09% (1.01×) | 81.08% (1.16×) | — | 39 (84.8%) |
| `borderline` | Guardrails | an ordinary year (none of the above) | 25,517 | 0.82% | 1.34% | 28.88% | 69.75% | — | 212 (62.2%) |
| `borderline` | Guardrails, skip off | the first required withdrawal | 1,992 | 6.38% (1.68×) | 1.51% (1.41×) | 0.00% | 22.89% (0.85×) | — | 24 (80.0%) |
| `borderline` | Guardrails, skip off | the first-death year | 1,859 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 36.20% (1.34×) | — | — |
| `borderline` | Guardrails, skip off | a survivor year (after the first-death year) | 15,960 | 1.18% (0.31×) | 0.39% (0.36×) | 0.00% | 38.28% (1.42×) | — | 33 (53.2%) |
| `borderline` | Guardrails, skip off | any of the first four | 3,756 | 3.38% (0.89×) | 0.80% (0.75×) | 0.00% | 29.37% (1.09×) | — | 24 (80.0%) |
| `borderline` | Guardrails, skip off | an ordinary year (none of the above) | 25,347 | 3.80% | 1.07% | 0.00% | 27.05% | — | 154 (56.8%) |
| `borderline` | Floor and Ceiling | the first required withdrawal | 1,992 | — | — | — | 45.08% (1.21×) | 18.27% (1.12×) | — |
| `borderline` | Floor and Ceiling | the first-death year | 1,851 | — | — | — | 35.01% (0.94×) | 17.50% (1.07×) | — |
| `borderline` | Floor and Ceiling | a survivor year (after the first-death year) | 15,980 | — | — | — | 30.44% (0.82×) | 18.16% (1.11×) | — |
| `borderline` | Floor and Ceiling | any of the first four | 3,748 | — | — | — | 39.86% (1.07×) | 17.88% (1.09×) | — |
| `borderline` | Floor and Ceiling | an ordinary year (none of the above) | 25,370 | — | — | — | 37.17% | 16.37% | — |
| `offtracktypical` | Guardrails | a claim starting (either person) | 3,930 | 1.58% (0.71×) | 5.22% (0.65×) | 29.13% (0.96×) | 40.81% (0.67×) | — | 0 (0.0%) |
| `offtracktypical` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.02×) | 0.00% (0.00×) | — | — |
| `offtracktypical` | Guardrails | the first required withdrawal | 1,967 | 2.69% (1.20×) | 8.59% (1.07×) | 31.06% (1.02×) | 56.63% (0.93×) | — | 8 (4.7%) |
| `offtracktypical` | Guardrails | the first-death year | 1,334 | 0.00% (0.00×) | 0.00% (0.00×) | 29.16% (0.96×) | 58.10% (0.95×) | — | — |
| `offtracktypical` | Guardrails | a survivor year (after the first-death year) | 10,757 | 1.24% (0.55×) | 0.69% (0.09×) | 29.66% (0.98×) | 71.64% (1.18×) | — | 42 (56.8%) |
| `offtracktypical` | Guardrails | any of the first four | 9,155 | 1.26% (0.56×) | 4.09% (0.51×) | 29.98% (0.99×) | 37.79% (0.62×) | — | 8 (2.1%) |
| `offtracktypical` | Guardrails | an ordinary year (none of the above) | 21,189 | 2.24% | 8.00% | 30.38% | 60.93% | — | 54 (3.2%) |
| `offtracktypical` | Guardrails, skip off | a claim starting (either person) | 3,930 | 5.60% (0.81×) | 5.09% (0.81×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `offtracktypical` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `offtracktypical` | Guardrails, skip off | the first required withdrawal | 1,967 | 8.03% (1.17×) | 6.05% (0.96×) | 0.00% | 41.74% (1.12×) | — | 6 (5.0%) |
| `offtracktypical` | Guardrails, skip off | the first-death year | 1,241 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 36.50% (0.98×) | — | — |
| `offtracktypical` | Guardrails, skip off | a survivor year (after the first-death year) | 9,426 | 3.31% (0.48×) | 0.66% (0.10×) | 0.00% | 40.69% (1.10×) | — | 32 (51.6%) |
| `offtracktypical` | Guardrails, skip off | any of the first four | 9,062 | 4.17% (0.61×) | 3.52% (0.56×) | 0.00% | 14.57% (0.39×) | — | 6 (1.9%) |
| `offtracktypical` | Guardrails, skip off | an ordinary year (none of the above) | 20,520 | 6.88% | 6.32% | 0.00% | 37.12% | — | 43 (3.3%) |
| `offtracktypical` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.17% (1.32×) | 7.94% (0.42×) | — |
| `offtracktypical` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `offtracktypical` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 39.71% (1.09×) | 22.11% (1.18×) | — |
| `offtracktypical` | Floor and Ceiling | the first-death year | 1,330 | — | — | — | 29.70% (0.81×) | 15.26% (0.82×) | — |
| `offtracktypical` | Floor and Ceiling | a survivor year (after the first-death year) | 10,835 | — | — | — | 23.70% (0.65×) | 13.14% (0.70×) | — |
| `offtracktypical` | Floor and Ceiling | any of the first four | 9,151 | — | — | — | 33.19% (0.91×) | 10.27% (0.55×) | — |
| `offtracktypical` | Floor and Ceiling | an ordinary year (none of the above) | 20,972 | — | — | — | 36.51% | 18.69% | — |
| `budget` | Guardrails | the first required withdrawal | 1,992 | 2.41% (2.66×) | 1.96% (1.29×) | 29.12% (1.01×) | 76.46% (1.11×) | — | 32 (82.1%) |
| `budget` | Guardrails | the first-death year | 1,932 | 0.00% (0.00×) | 0.00% (0.00×) | 29.09% (1.01×) | 83.85% (1.21×) | — | — |
| `budget` | Guardrails | a survivor year (after the first-death year) | 16,992 | 0.57% (0.63×) | 0.39% (0.26×) | 29.57% (1.02×) | 90.92% (1.32×) | — | 38 (56.7%) |
| `budget` | Guardrails | any of the first four | 3,829 | 1.25% (1.38×) | 1.02% (0.67×) | 29.12% (1.01×) | 80.15% (1.16×) | — | 32 (82.1%) |
| `budget` | Guardrails | an ordinary year (none of the above) | 25,583 | 0.91% | 1.51% | 28.93% | 69.06% | — | 223 (57.6%) |
| `budget` | Guardrails, skip off | the first required withdrawal | 1,992 | 6.43% (1.68×) | 1.20% (0.97×) | 0.00% | 22.74% (0.83×) | — | 19 (79.2%) |
| `budget` | Guardrails, skip off | the first-death year | 1,912 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 36.72% (1.34×) | — | — |
| `budget` | Guardrails, skip off | a survivor year (after the first-death year) | 16,049 | 1.38% (0.36×) | 0.40% (0.32×) | 0.00% | 38.06% (1.39×) | — | 34 (53.1%) |
| `budget` | Guardrails, skip off | any of the first four | 3,809 | 3.36% (0.88×) | 0.63% (0.51×) | 0.00% | 29.67% (1.09×) | — | 19 (79.2%) |
| `budget` | Guardrails, skip off | an ordinary year (none of the above) | 25,505 | 3.83% | 1.24% | 0.00% | 27.30% | — | 170 (53.6%) |
| `budget` | Floor and Ceiling | the first required withdrawal | 1,992 | — | — | — | 45.63% (1.18×) | 18.83% (1.09×) | — |
| `budget` | Floor and Ceiling | the first-death year | 1,912 | — | — | — | 37.34% (0.97×) | 19.98% (1.15×) | — |
| `budget` | Floor and Ceiling | a survivor year (after the first-death year) | 16,099 | — | — | — | 31.33% (0.81×) | 19.52% (1.13×) | — |
| `budget` | Floor and Ceiling | any of the first four | 3,809 | — | — | — | 41.22% (1.07×) | 19.38% (1.12×) | — |
| `budget` | Floor and Ceiling | an ordinary year (none of the above) | 25,522 | — | — | — | 38.54% | 17.34% | — |
| `surpluswidestrelief` | Guardrails | a claim starting (either person) | 3,930 | 6.06% (0.37×) | 5.09% (0.89×) | 29.13% (0.96×) | 40.81% (0.56×) | — | 0 (0.0%) |
| `surpluswidestrelief` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.02×) | 0.00% (0.00×) | — | — |
| `surpluswidestrelief` | Guardrails | the first required withdrawal | 1,967 | 24.10% (1.46×) | 0.46% (0.08×) | 31.06% (1.02×) | 66.80% (0.92×) | — | 6 (66.7%) |
| `surpluswidestrelief` | Guardrails | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 28.51% (0.94×) | 73.45% (1.02×) | — | — |
| `surpluswidestrelief` | Guardrails | a survivor year (after the first-death year) | 19,737 | 1.37% (0.08×) | 0.80% (0.14×) | 29.70% (0.98×) | 81.60% (1.13×) | — | 92 (58.2%) |
| `surpluswidestrelief` | Guardrails | any of the first four | 9,768 | 7.29% (0.44×) | 2.14% (0.37×) | 29.80% (0.98×) | 44.15% (0.61×) | — | 6 (2.9%) |
| `surpluswidestrelief` | Guardrails | an ordinary year (none of the above) | 24,488 | 16.49% | 5.74% | 30.35% | 72.28% | — | 0 (0.0%) |
| `surpluswidestrelief` | Guardrails, skip off | a claim starting (either person) | 3,930 | 6.08% (0.35×) | 5.09% (0.92×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `surpluswidestrelief` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `surpluswidestrelief` | Guardrails, skip off | the first required withdrawal | 1,967 | 24.05% (1.38×) | 0.20% (0.04×) | 0.00% | 38.64% (1.01×) | — | 3 (75.0%) |
| `surpluswidestrelief` | Guardrails, skip off | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 40.93% (1.07×) | — | — |
| `surpluswidestrelief` | Guardrails, skip off | a survivor year (after the first-death year) | 19,611 | 1.81% (0.10×) | 0.46% (0.08×) | 0.00% | 44.46% (1.16×) | — | 42 (46.7%) |
| `surpluswidestrelief` | Guardrails, skip off | any of the first four | 9,768 | 7.29% (0.42×) | 2.09% (0.38×) | 0.00% | 16.42% (0.43×) | — | 3 (1.5%) |
| `surpluswidestrelief` | Guardrails, skip off | an ordinary year (none of the above) | 24,488 | 17.43% | 5.55% | 0.00% | 38.32% | — | 0 (0.0%) |
| `surpluswidestrelief` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.83% (1.03×) | 8.04% (0.29×) | — |
| `surpluswidestrelief` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `surpluswidestrelief` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 46.87% (0.99×) | 26.08% (0.94×) | — |
| `surpluswidestrelief` | Floor and Ceiling | the first-death year | 1,947 | — | — | — | 45.35% (0.96×) | 28.15% (1.01×) | — |
| `surpluswidestrelief` | Floor and Ceiling | a survivor year (after the first-death year) | 19,706 | — | — | — | 40.04% (0.84×) | 24.18% (0.87×) | — |
| `surpluswidestrelief` | Floor and Ceiling | any of the first four | 9,768 | — | — | — | 37.78% (0.80×) | 13.99% (0.50×) | — |
| `surpluswidestrelief` | Floor and Ceiling | an ordinary year (none of the above) | 24,488 | — | — | — | 47.44% | 27.81% | — |
| `health` | Guardrails | a claim starting (either person) | 3,907 | 1.77% (0.77×) | 28.13% (2.85×) | 28.87% (0.97×) | 66.55% (1.35×) | — | 166 (15.1%) |
| `health` | Guardrails | either living person turning 65 | 4,000 | 5.33% (2.31×) | 20.03% (2.03×) | 29.70% (1.00×) | 72.32% (1.47×) | — | 291 (36.3%) |
| `health` | Guardrails | the first required withdrawal | 1,971 | 2.99% (1.30×) | 14.71% (1.49×) | 31.30% (1.05×) | 51.40% (1.04×) | — | 3 (1.0%) |
| `health` | Guardrails | the first-death year | 1,948 | 0.00% (0.00×) | 0.00% (0.00×) | 28.90% (0.97×) | 52.72% (1.07×) | — | — |
| `health` | Guardrails | a survivor year (after the first-death year) | 20,988 | 0.79% (0.34×) | 1.12% (0.11×) | 29.77% (1.00×) | 60.00% (1.22×) | — | 67 (28.5%) |
| `health` | Guardrails | any of the first four | 9,798 | 2.88% (1.25×) | 17.02% (1.72×) | 29.60% (0.99×) | 61.87% (1.26×) | — | 294 (17.6%) |
| `health` | Guardrails | an ordinary year (none of the above) | 34,453 | 2.31% | 9.87% | 29.76% | 49.27% | — | 97 (2.9%) |
| `health` | Guardrails, skip off | a claim starting (either person) | 3,907 | 6.68% (1.26×) | 20.83% (2.67×) | 0.00% | 33.45% (0.99×) | — | 122 (15.0%) |
| `health` | Guardrails, skip off | either living person turning 65 | 4,000 | 10.72% (2.02×) | 16.35% (2.09×) | 0.00% | 24.90% (0.73×) | — | 235 (35.9%) |
| `health` | Guardrails, skip off | the first required withdrawal | 1,971 | 6.54% (1.23×) | 12.73% (1.63×) | 0.00% | 45.81% (1.35×) | — | 2 (0.8%) |
| `health` | Guardrails, skip off | the first-death year | 1,948 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 44.35% (1.31×) | — | — |
| `health` | Guardrails, skip off | a survivor year (after the first-death year) | 20,950 | 1.47% (0.28×) | 0.99% (0.13×) | 0.00% | 46.02% (1.36×) | — | 62 (29.8%) |
| `health` | Guardrails, skip off | any of the first four | 9,798 | 6.59% (1.24×) | 13.40% (1.72×) | 0.00% | 35.18% (1.04×) | — | 237 (18.1%) |
| `health` | Guardrails, skip off | an ordinary year (none of the above) | 34,453 | 5.31% | 7.80% | 0.00% | 33.90% | — | 89 (3.3%) |
| `health` | Floor and Ceiling | a claim starting (either person) | 3,907 | — | — | — | 44.13% (1.10×) | 24.78% (1.08×) | — |
| `health` | Floor and Ceiling | either living person turning 65 | 4,000 | — | — | — | 45.23% (1.13×) | 21.95% (0.95×) | — |
| `health` | Floor and Ceiling | the first required withdrawal | 1,971 | — | — | — | 40.59% (1.01×) | 27.70% (1.20×) | — |
| `health` | Floor and Ceiling | the first-death year | 1,941 | — | — | — | 37.71% (0.94×) | 26.94% (1.17×) | — |
| `health` | Floor and Ceiling | a survivor year (after the first-death year) | 20,884 | — | — | — | 36.45% (0.91×) | 27.01% (1.17×) | — |
| `health` | Floor and Ceiling | any of the first four | 9,791 | — | — | — | 42.47% (1.06×) | 24.78% (1.08×) | — |
| `health` | Floor and Ceiling | an ordinary year (none of the above) | 34,440 | — | — | — | 40.06% | 23.01% | — |
| `healthss` | Guardrails | a claim starting (either person) | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 30.85% (1.03×) | 0.00% (0.00×) | — | — |
| `healthss` | Guardrails | either living person turning 65 | 2,000 | 2.50% (0.40×) | 13.50% (1.89×) | 28.80% (0.97×) | 64.90% (1.16×) | — | 134 (49.6%) |
| `healthss` | Guardrails | the first required withdrawal | 1,962 | 14.32% (2.30×) | 0.87% (0.12×) | 30.17% (1.01×) | 53.98% (0.96×) | — | 0 (0.0%) |
| `healthss` | Guardrails | the first-death year | 1,931 | 0.00% (0.00×) | 0.00% (0.00×) | 29.41% (0.99×) | 63.96% (1.14×) | — | — |
| `healthss` | Guardrails | a survivor year (after the first-death year) | 19,573 | 1.49% (0.24×) | 0.39% (0.06×) | 30.24% (1.01×) | 74.01% (1.32×) | — | 21 (27.3%) |
| `healthss` | Guardrails | any of the first four | 7,839 | 4.22% (0.68×) | 3.66% (0.51×) | 29.79% (1.00×) | 45.49% (0.81×) | — | 134 (46.7%) |
| `healthss` | Guardrails | an ordinary year (none of the above) | 33,629 | 6.24% | 7.14% | 29.84% | 56.10% | — | 58 (2.4%) |
| `healthss` | Guardrails, skip off | a claim starting (either person) | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `healthss` | Guardrails, skip off | either living person turning 65 | 2,000 | 8.25% (0.92×) | 11.25% (1.99×) | 0.00% | 12.55% (0.34×) | — | 112 (49.8%) |
| `healthss` | Guardrails, skip off | the first required withdrawal | 1,962 | 16.06% (1.79×) | 0.61% (0.11×) | 0.00% | 45.77% (1.24×) | — | 0 (0.0%) |
| `healthss` | Guardrails, skip off | the first-death year | 1,931 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 46.97% (1.28×) | — | — |
| `healthss` | Guardrails, skip off | a survivor year (after the first-death year) | 19,573 | 1.98% (0.22×) | 0.36% (0.06×) | 0.00% | 50.65% (1.38×) | — | 26 (37.1%) |
| `healthss` | Guardrails, skip off | any of the first four | 7,839 | 6.12% (0.68×) | 3.02% (0.53×) | 0.00% | 25.97% (0.71×) | — | 112 (47.3%) |
| `healthss` | Guardrails, skip off | an ordinary year (none of the above) | 33,629 | 8.99% | 5.66% | 0.00% | 36.79% | — | 37 (1.9%) |
| `healthss` | Floor and Ceiling | a claim starting (either person) | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `healthss` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 47.95% (1.10×) | 18.20% (0.76×) | — |
| `healthss` | Floor and Ceiling | the first required withdrawal | 1,962 | — | — | — | 45.26% (1.03×) | 28.03% (1.18×) | — |
| `healthss` | Floor and Ceiling | the first-death year | 1,931 | — | — | — | 43.14% (0.99×) | 29.83% (1.25×) | — |
| `healthss` | Floor and Ceiling | a survivor year (after the first-death year) | 19,573 | — | — | — | 43.27% (0.99×) | 31.95% (1.34×) | — |
| `healthss` | Floor and Ceiling | any of the first four | 7,839 | — | — | — | 33.91% (0.77×) | 18.84% (0.79×) | — |
| `healthss` | Floor and Ceiling | an ordinary year (none of the above) | 33,629 | — | — | — | 43.76% | 23.83% | — |
| `healthgap` | Guardrails | a claim starting (either person) | 3,916 | 1.30% (0.43×) | 12.79% (1.33×) | 31.97% (1.07×) | 64.89% (1.26×) | — | 109 (21.8%) |
| `healthgap` | Guardrails | either living person turning 65 | 4,000 | 3.82% (1.26×) | 8.77% (0.91×) | 29.80% (1.00×) | 65.15% (1.26×) | — | 160 (45.6%) |
| `healthgap` | Guardrails | the first required withdrawal | 1,961 | 3.77% (1.24×) | 18.10% (1.88×) | 29.47% (0.99×) | 54.82% (1.06×) | — | 3 (0.8%) |
| `healthgap` | Guardrails | the first-death year | 1,960 | 0.00% (0.00×) | 0.00% (0.00×) | 30.66% (1.03×) | 54.59% (1.06×) | — | — |
| `healthgap` | Guardrails | a survivor year (after the first-death year) | 42,025 | 0.48% (0.16×) | 0.30% (0.03×) | 29.69% (0.99×) | 64.75% (1.25×) | — | 65 (52.0%) |
| `healthgap` | Guardrails | any of the first four | 11,683 | 2.38% (0.78×) | 10.33% (1.07×) | 30.61% (1.02×) | 61.67% (1.19×) | — | 272 (22.5%) |
| `healthgap` | Guardrails | an ordinary year (none of the above) | 41,778 | 3.05% | 9.64% | 29.91% | 51.68% | — | 229 (5.7%) |
| `healthgap` | Guardrails, skip off | a claim starting (either person) | 3,915 | 4.04% (0.67×) | 10.32% (1.34×) | 0.00% | 39.64% (1.10×) | — | 83 (20.5%) |
| `healthgap` | Guardrails, skip off | either living person turning 65 | 4,000 | 6.53% (1.08×) | 7.90% (1.02×) | 0.00% | 34.40% (0.96×) | — | 139 (44.0%) |
| `healthgap` | Guardrails, skip off | the first required withdrawal | 1,947 | 7.19% (1.19×) | 14.07% (1.82×) | 0.00% | 46.69% (1.30×) | — | 6 (2.2%) |
| `healthgap` | Guardrails, skip off | the first-death year | 1,931 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 46.61% (1.30×) | — | — |
| `healthgap` | Guardrails, skip off | a survivor year (after the first-death year) | 38,191 | 0.79% (0.13×) | 0.27% (0.03×) | 0.00% | 48.62% (1.35×) | — | 58 (56.9%) |
| `healthgap` | Guardrails, skip off | any of the first four | 11,640 | 4.80% (0.80×) | 8.54% (1.11×) | 0.00% | 40.03% (1.12×) | — | 228 (22.9%) |
| `healthgap` | Guardrails, skip off | an ordinary year (none of the above) | 41,653 | 6.03% | 7.72% | 0.00% | 35.89% | — | 205 (6.4%) |
| `healthgap` | Floor and Ceiling | a claim starting (either person) | 3,829 | — | — | — | 39.75% (1.01×) | 26.35% (1.10×) | — |
| `healthgap` | Floor and Ceiling | either living person turning 65 | 3,940 | — | — | — | 41.45% (1.05×) | 25.05% (1.04×) | — |
| `healthgap` | Floor and Ceiling | the first required withdrawal | 1,931 | — | — | — | 39.77% (1.01×) | 28.17% (1.17×) | — |
| `healthgap` | Floor and Ceiling | the first-death year | 1,885 | — | — | — | 35.33% (0.90×) | 27.43% (1.14×) | — |
| `healthgap` | Floor and Ceiling | a survivor year (after the first-death year) | 37,856 | — | — | — | 25.95% (0.66×) | 20.52% (0.85×) | — |
| `healthgap` | Floor and Ceiling | any of the first four | 11,435 | — | — | — | 39.59% (1.00×) | 26.29% (1.09×) | — |
| `healthgap` | Floor and Ceiling | an ordinary year (none of the above) | 41,353 | — | — | — | 39.42% | 24.01% | — |
| `healthline` | Guardrails | a claim starting (either person) | 3,907 | 1.84% (0.73×) | 31.79% (3.15×) | 28.87% (0.97×) | 68.83% (1.39×) | — | 308 (24.8%) |
| `healthline` | Guardrails | either living person turning 65 | 4,000 | 6.25% (2.49×) | 18.18% (1.80×) | 29.70% (1.00×) | 73.52% (1.49×) | — | 359 (49.4%) |
| `healthline` | Guardrails | the first required withdrawal | 1,971 | 2.74% (1.09×) | 15.17% (1.50×) | 31.30% (1.05×) | 51.80% (1.05×) | — | 2 (0.7%) |
| `healthline` | Guardrails | the first-death year | 1,948 | 0.00% (0.00×) | 0.00% (0.00×) | 28.90% (0.97×) | 52.77% (1.07×) | — | — |
| `healthline` | Guardrails | a survivor year (after the first-death year) | 20,992 | 0.78% (0.31×) | 1.17% (0.12×) | 29.77% (1.00×) | 60.16% (1.22×) | — | 67 (27.3%) |
| `healthline` | Guardrails | any of the first four | 9,798 | 3.20% (1.28×) | 16.85% (1.67×) | 29.60% (0.99×) | 62.54% (1.26×) | — | 361 (21.9%) |
| `healthline` | Guardrails | an ordinary year (none of the above) | 34,453 | 2.51% | 10.08% | 29.76% | 49.48% | — | 81 (2.3%) |
| `healthline` | Guardrails, skip off | a claim starting (either person) | 3,907 | 6.25% (1.16×) | 23.09% (2.90×) | 0.00% | 33.68% (0.99×) | — | 240 (26.6%) |
| `healthline` | Guardrails, skip off | either living person turning 65 | 4,000 | 11.20% (2.08×) | 14.35% (1.80×) | 0.00% | 24.95% (0.73×) | — | 289 (50.3%) |
| `healthline` | Guardrails, skip off | the first required withdrawal | 1,971 | 6.39% (1.18×) | 12.89% (1.62×) | 0.00% | 45.76% (1.35×) | — | 2 (0.8%) |
| `healthline` | Guardrails, skip off | the first-death year | 1,948 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 44.40% (1.31×) | — | — |
| `healthline` | Guardrails, skip off | a survivor year (after the first-death year) | 20,956 | 1.46% (0.27×) | 1.05% (0.13×) | 0.00% | 45.89% (1.35×) | — | 61 (27.9%) |
| `healthline` | Guardrails, skip off | any of the first four | 9,798 | 6.64% (1.23×) | 12.84% (1.61×) | 0.00% | 35.27% (1.04×) | — | 291 (23.1%) |
| `healthline` | Guardrails, skip off | an ordinary year (none of the above) | 34,453 | 5.40% | 7.97% | 0.00% | 33.98% | — | 81 (3.0%) |
| `healthline` | Floor and Ceiling | a claim starting (either person) | 3,907 | — | — | — | 44.54% (1.10×) | 25.34% (1.08×) | — |
| `healthline` | Floor and Ceiling | either living person turning 65 | 4,000 | — | — | — | 45.57% (1.12×) | 22.38% (0.96×) | — |
| `healthline` | Floor and Ceiling | the first required withdrawal | 1,971 | — | — | — | 41.45% (1.02×) | 28.01% (1.20×) | — |
| `healthline` | Floor and Ceiling | the first-death year | 1,941 | — | — | — | 38.54% (0.95×) | 27.61% (1.18×) | — |
| `healthline` | Floor and Ceiling | a survivor year (after the first-death year) | 20,884 | — | — | — | 36.98% (0.91×) | 27.35% (1.17×) | — |
| `healthline` | Floor and Ceiling | any of the first four | 9,791 | — | — | — | 43.06% (1.06×) | 25.26% (1.08×) | — |
| `healthline` | Floor and Ceiling | an ordinary year (none of the above) | 34,437 | — | — | — | 40.52% | 23.40% | — |
| `surplus` | Guardrails | a claim starting (either person) | 3,930 | 0.38% (0.09×) | 5.85% (0.55×) | 29.13% (0.96×) | 40.81% (0.74×) | — | 0 (0.0%) |
| `surplus` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.02×) | 0.00% (0.00×) | — | — |
| `surplus` | Guardrails | the first required withdrawal | 1,967 | 12.40% (3.03×) | 16.78% (1.57×) | 31.06% (1.02×) | 45.35% (0.83×) | — | 0 (0.0%) |
| `surplus` | Guardrails | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 28.51% (0.94×) | 55.98% (1.02×) | — | — |
| `surplus` | Guardrails | a survivor year (after the first-death year) | 19,751 | 1.15% (0.28×) | 0.71% (0.07×) | 29.70% (0.98×) | 69.11% (1.26×) | — | 7 (5.0%) |
| `surplus` | Guardrails | any of the first four | 9,768 | 2.65% (0.65×) | 5.73% (0.54×) | 29.80% (0.98×) | 36.43% (0.66×) | — | 0 (0.0%) |
| `surplus` | Guardrails | an ordinary year (none of the above) | 24,488 | 4.10% | 10.70% | 30.35% | 54.84% | — | 0 (0.0%) |
| `surplus` | Guardrails, skip off | a claim starting (either person) | 3,930 | 5.42% (0.69×) | 5.47% (0.57×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `surplus` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `surplus` | Guardrails, skip off | the first required withdrawal | 1,967 | 14.59% (1.86×) | 15.91% (1.65×) | 0.00% | 44.79% (1.13×) | — | 0 (0.0%) |
| `surplus` | Guardrails, skip off | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 41.86% (1.05×) | — | — |
| `surplus` | Guardrails, skip off | a survivor year (after the first-death year) | 19,751 | 1.80% (0.23×) | 0.58% (0.06×) | 0.00% | 44.87% (1.13×) | — | 3 (2.6%) |
| `surplus` | Guardrails, skip off | any of the first four | 9,768 | 5.12% (0.65×) | 5.41% (0.56×) | 0.00% | 17.82% (0.45×) | — | 0 (0.0%) |
| `surplus` | Guardrails, skip off | an ordinary year (none of the above) | 24,488 | 7.82% | 9.62% | 0.00% | 39.75% | — | 0 (0.0%) |
| `surplus` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.60% (1.04×) | 8.02% (0.30×) | — |
| `surplus` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `surplus` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 46.87% (1.00×) | 26.08% (0.97×) | — |
| `surplus` | Floor and Ceiling | the first-death year | 1,947 | — | — | — | 44.22% (0.95×) | 27.07% (1.01×) | — |
| `surplus` | Floor and Ceiling | a survivor year (after the first-death year) | 19,751 | — | — | — | 41.71% (0.89×) | 27.94% (1.04×) | — |
| `surplus` | Floor and Ceiling | any of the first four | 9,768 | — | — | — | 37.46% (0.80×) | 13.77% (0.51×) | — |
| `surplus` | Floor and Ceiling | an ordinary year (none of the above) | 24,488 | — | — | — | 46.68% | 26.91% | — |
| `inherited` | Guardrails | a claim starting (either person) | 3,930 | 0.84% (0.60×) | 4.73% (0.49×) | 29.13% (0.96×) | 40.81% (0.69×) | — | 0 (0.0%) |
| `inherited` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.02×) | 0.00% (0.00×) | — | — |
| `inherited` | Guardrails | the first required withdrawal | 1,967 | 1.47% (1.06×) | 13.12% (1.36×) | 31.06% (1.02×) | 54.04% (0.91×) | — | 5 (1.9%) |
| `inherited` | Guardrails | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 28.51% (0.94×) | 58.14% (0.98×) | — | — |
| `inherited` | Guardrails | a survivor year (after the first-death year) | 19,751 | 0.61% (0.44×) | 0.99% (0.10×) | 29.70% (0.98×) | 68.98% (1.16×) | — | 79 (40.5%) |
| `inherited` | Guardrails | any of the first four | 9,768 | 0.63% (0.46×) | 4.55% (0.47×) | 29.80% (0.98×) | 38.53% (0.65×) | — | 5 (1.1%) |
| `inherited` | Guardrails | an ordinary year (none of the above) | 24,488 | 1.39% | 9.63% | 30.35% | 59.23% | — | 0 (0.0%) |
| `inherited` | Guardrails, skip off | a claim starting (either person) | 3,930 | 5.24% (1.04×) | 4.55% (0.60×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `inherited` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `inherited` | Guardrails, skip off | the first required withdrawal | 1,967 | 6.91% (1.37×) | 11.44% (1.50×) | 0.00% | 41.28% (1.06×) | — | 4 (1.8%) |
| `inherited` | Guardrails, skip off | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 42.06% (1.08×) | — | — |
| `inherited` | Guardrails, skip off | a survivor year (after the first-death year) | 19,749 | 1.43% (0.28×) | 0.78% (0.10×) | 0.00% | 44.96% (1.16×) | — | 65 (42.2%) |
| `inherited` | Guardrails, skip off | any of the first four | 9,768 | 3.50% (0.70×) | 4.14% (0.54×) | 0.00% | 17.17% (0.44×) | — | 4 (1.0%) |
| `inherited` | Guardrails, skip off | an ordinary year (none of the above) | 24,488 | 5.04% | 7.61% | 0.00% | 38.92% | — | 0 (0.0%) |
| `inherited` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.50% (1.06×) | 7.99% (0.31×) | — |
| `inherited` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `inherited` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 46.26% (1.01×) | 25.17% (0.98×) | — |
| `inherited` | Floor and Ceiling | the first-death year | 1,947 | — | — | — | 43.40% (0.95×) | 25.63% (1.00×) | — |
| `inherited` | Floor and Ceiling | a survivor year (after the first-death year) | 19,746 | — | — | — | 40.61% (0.89×) | 26.75% (1.04×) | — |
| `inherited` | Floor and Ceiling | any of the first four | 9,768 | — | — | — | 37.13% (0.81×) | 13.29% (0.52×) | — |
| `inherited` | Floor and Ceiling | an ordinary year (none of the above) | 24,488 | — | — | — | 45.77% | 25.71% | — |
| `mortgage` | Guardrails | a claim starting (either person) | 3,930 | 1.68% (0.81×) | 5.14% (0.46×) | 29.13% (0.96×) | 40.81% (0.72×) | — | 0 (0.0%) |
| `mortgage` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.02×) | 0.00% (0.00×) | — | — |
| `mortgage` | Guardrails | the first required withdrawal | 1,967 | 2.85% (1.38×) | 16.62% (1.49×) | 31.06% (1.02×) | 56.74% (1.00×) | — | 7 (2.1%) |
| `mortgage` | Guardrails | the first-death year | 1,677 | 0.00% (0.00×) | 0.00% (0.00×) | 28.03% (0.92×) | 53.55% (0.94×) | — | — |
| `mortgage` | Guardrails | a survivor year (after the first-death year) | 14,545 | 1.09% (0.53×) | 0.93% (0.08×) | 29.96% (0.98×) | 65.52% (1.15×) | — | 56 (41.5%) |
| `mortgage` | Guardrails | any of the first four | 9,498 | 1.28% (0.62×) | 5.57% (0.50×) | 29.75% (0.98×) | 37.74% (0.66×) | — | 7 (1.3%) |
| `mortgage` | Guardrails | an ordinary year (none of the above) | 23,474 | 2.06% | 11.13% | 30.41% | 56.86% | — | 0 (0.0%) |
| `mortgage` | Guardrails, skip off | a claim starting (either person) | 3,930 | 5.60% (0.93×) | 4.99% (0.57×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `mortgage` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `mortgage` | Guardrails, skip off | the first required withdrawal | 1,967 | 8.08% (1.35×) | 11.54% (1.33×) | 0.00% | 41.18% (1.09×) | — | 9 (4.0%) |
| `mortgage` | Guardrails, skip off | the first-death year | 1,591 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 38.97% (1.03×) | — | — |
| `mortgage` | Guardrails, skip off | a survivor year (after the first-death year) | 13,128 | 2.57% (0.43×) | 0.85% (0.10×) | 0.00% | 40.23% (1.06×) | — | 49 (43.8%) |
| `mortgage` | Guardrails, skip off | any of the first four | 9,412 | 4.03% (0.67×) | 4.49% (0.52×) | 0.00% | 15.68% (0.41×) | — | 9 (2.1%) |
| `mortgage` | Guardrails, skip off | an ordinary year (none of the above) | 23,024 | 6.00% | 8.67% | 0.00% | 37.91% | — | 0 (0.0%) |
| `mortgage` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.27% (1.24×) | 8.04% (0.38×) | — |
| `mortgage` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `mortgage` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 41.33% (1.06×) | 23.39% (1.10×) | — |
| `mortgage` | Floor and Ceiling | the first-death year | 1,671 | — | — | — | 32.56% (0.84×) | 17.24% (0.81×) | — |
| `mortgage` | Floor and Ceiling | a survivor year (after the first-death year) | 14,720 | — | — | — | 25.18% (0.65×) | 15.24% (0.71×) | — |
| `mortgage` | Floor and Ceiling | any of the first four | 9,492 | — | — | — | 33.94% (0.87×) | 11.10% (0.52×) | — |
| `mortgage` | Floor and Ceiling | an ordinary year (none of the above) | 23,268 | — | — | — | 38.84% | 21.36% | — |
| `homesale` | Guardrails | a claim starting (either person) | 3,930 | 0.66% (0.39×) | 4.96% (0.52×) | 29.13% (0.96×) | 40.81% (0.68×) | — | 0 (0.0%) |
| `homesale` | Guardrails | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 31.10% (1.02×) | 0.00% (0.00×) | — | — |
| `homesale` | Guardrails | the first required withdrawal | 1,967 | 1.27% (0.76×) | 13.93% (1.47×) | 31.06% (1.02×) | 53.53% (0.89×) | — | 0 (0.0%) |
| `homesale` | Guardrails | the first-death year | 1,947 | 0.00% (0.00×) | 0.00% (0.00×) | 28.51% (0.94×) | 59.12% (0.99×) | — | — |
| `homesale` | Guardrails | a survivor year (after the first-death year) | 19,740 | 0.50% (0.30×) | 1.29% (0.14×) | 29.70% (0.98×) | 69.80% (1.17×) | — | 38 (14.9%) |
| `homesale` | Guardrails | any of the first four | 9,768 | 0.52% (0.31×) | 4.80% (0.51×) | 29.80% (0.98×) | 38.66% (0.65×) | — | 0 (0.0%) |
| `homesale` | Guardrails | an ordinary year (none of the above) | 24,488 | 1.68% | 9.50% | 30.35% | 59.85% | — | 99 (4.3%) |
| `homesale` | Guardrails, skip off | a claim starting (either person) | 3,930 | 5.37% (1.12×) | 4.50% (0.63×) | 0.00% | 1.50% (0.04×) | — | 0 (0.0%) |
| `homesale` | Guardrails, skip off | either living person turning 65 | 2,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `homesale` | Guardrails, skip off | the first required withdrawal | 1,967 | 6.61% (1.38×) | 11.34% (1.59×) | 0.00% | 40.37% (1.06×) | — | 0 (0.0%) |
| `homesale` | Guardrails, skip off | the first-death year | 1,946 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 40.75% (1.07×) | — | — |
| `homesale` | Guardrails, skip off | a survivor year (after the first-death year) | 19,716 | 1.37% (0.29×) | 1.03% (0.14×) | 0.00% | 43.54% (1.15×) | — | 36 (17.7%) |
| `homesale` | Guardrails, skip off | any of the first four | 9,767 | 3.49% (0.73×) | 4.10% (0.57×) | 0.00% | 16.71% (0.44×) | — | 0 (0.0%) |
| `homesale` | Guardrails, skip off | an ordinary year (none of the above) | 24,484 | 4.79% | 7.15% | 0.00% | 37.92% | — | 68 (3.9%) |
| `homesale` | Floor and Ceiling | a claim starting (either person) | 3,930 | — | — | — | 48.30% (1.08×) | 7.89% (0.35×) | — |
| `homesale` | Floor and Ceiling | either living person turning 65 | 2,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `homesale` | Floor and Ceiling | the first required withdrawal | 1,967 | — | — | — | 44.38% (0.99×) | 20.74% (0.92×) | — |
| `homesale` | Floor and Ceiling | the first-death year | 1,946 | — | — | — | 42.65% (0.95×) | 23.59% (1.04×) | — |
| `homesale` | Floor and Ceiling | a survivor year (after the first-death year) | 19,734 | — | — | — | 40.21% (0.90×) | 25.03% (1.10×) | — |
| `homesale` | Floor and Ceiling | any of the first four | 9,767 | — | — | — | 36.53% (0.82×) | 11.95% (0.53×) | — |
| `homesale` | Floor and Ceiling | an ordinary year (none of the above) | 24,488 | — | — | — | 44.75% | 22.66% | — |
| `date` | Guardrails | a claim starting (either person) | 15,720 | 0.00% (0.00×) | 0.00% (0.00×) | 34.97% (0.99×) | 0.00% (0.00×) | — | — |
| `date` | Guardrails | the first required withdrawal | 15,610 | 11.22% (1.92×) | 6.22% (0.63×) | 35.62% (1.01×) | 56.83% (0.95×) | — | 163 (16.8%) |
| `date` | Guardrails | the first-death year | 14,648 | 0.00% (0.00×) | 0.00% (0.00×) | 35.60% (1.01×) | 61.15% (1.03×) | — | — |
| `date` | Guardrails | a survivor year (after the first-death year) | 160,474 | 3.12% (0.53×) | 2.41% (0.24×) | 35.04% (0.99×) | 69.93% (1.17×) | — | 612 (15.8%) |
| `date` | Guardrails | any of the first four | 44,823 | 3.91% (0.67×) | 2.17% (0.22×) | 35.45% (1.01×) | 38.67% (0.65×) | — | 163 (16.8%) |
| `date` | Guardrails | an ordinary year (none of the above) | 183,880 | 5.86% | 9.87% | 35.24% | 59.63% | — | 2,273 (12.5%) |
| `date` | Guardrails, skip off | a claim starting (either person) | 15,720 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `date` | Guardrails, skip off | the first required withdrawal | 15,608 | 15.45% (1.57×) | 5.23% (0.58×) | 0.00% | 52.13% (1.18×) | — | 126 (15.4%) |
| `date` | Guardrails, skip off | the first-death year | 14,571 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 50.83% (1.15×) | — | — |
| `date` | Guardrails, skip off | a survivor year (after the first-death year) | 158,511 | 4.36% (0.44×) | 2.22% (0.25×) | 0.00% | 56.77% (1.29×) | — | 553 (15.7%) |
| `date` | Guardrails, skip off | any of the first four | 44,744 | 5.39% (0.55×) | 1.82% (0.20×) | 0.00% | 33.67% (0.76×) | — | 126 (15.4%) |
| `date` | Guardrails, skip off | an ordinary year (none of the above) | 183,532 | 9.86% | 9.01% | 0.00% | 44.16% | — | 1,897 (11.5%) |
| `date` | Floor and Ceiling | a claim starting (either person) | 15,720 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `date` | Floor and Ceiling | the first required withdrawal | 15,609 | — | — | — | 49.80% (1.02×) | 35.65% (1.08×) | — |
| `date` | Floor and Ceiling | the first-death year | 14,425 | — | — | — | 46.53% (0.96×) | 35.03% (1.07×) | — |
| `date` | Floor and Ceiling | a survivor year (after the first-death year) | 156,423 | — | — | — | 46.79% (0.96×) | 37.71% (1.15×) | — |
| `date` | Floor and Ceiling | any of the first four | 44,599 | — | — | — | 31.44% (0.65×) | 23.06% (0.70×) | — |
| `date` | Floor and Ceiling | an ordinary year (none of the above) | 182,856 | — | — | — | 48.67% | 32.88% | — |
| `date65` | Guardrails | a claim starting (either person) | 31,450 | 7.66% (1.85×) | 12.07% (0.84×) | 34.96% (0.99×) | 45.39% (0.81×) | — | 0 (0.0%) |
| `date65` | Guardrails | either living person turning 65 | 16,000 | 0.00% (0.00×) | 0.00% (0.00×) | 35.61% (1.01×) | 0.00% (0.00×) | — | — |
| `date65` | Guardrails | the first required withdrawal | 15,714 | 8.70% (2.10×) | 20.27% (1.41×) | 35.01% (0.99×) | 54.28% (0.97×) | — | 3 (0.1%) |
| `date65` | Guardrails | the first-death year | 15,514 | 0.00% (0.00×) | 0.00% (0.00×) | 35.23% (1.00×) | 56.98% (1.01×) | — | — |
| `date65` | Guardrails | a survivor year (after the first-death year) | 161,134 | 1.81% (0.44×) | 1.87% (0.13×) | 35.25% (1.00×) | 66.42% (1.18×) | — | 412 (13.6%) |
| `date65` | Guardrails | any of the first four | 78,071 | 4.84% (1.17×) | 8.94% (0.62×) | 35.16% (1.00×) | 40.15% (0.71×) | — | 3 (0.0%) |
| `date65` | Guardrails | an ordinary year (none of the above) | 194,109 | 4.14% | 14.38% | 35.20% | 56.25% | — | 0 (0.0%) |
| `date65` | Guardrails, skip off | a claim starting (either person) | 31,450 | 14.71% (1.65×) | 11.67% (0.91×) | 0.00% | 6.66% (0.14×) | — | 0 (0.0%) |
| `date65` | Guardrails, skip off | either living person turning 65 | 16,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `date65` | Guardrails, skip off | the first required withdrawal | 15,714 | 15.16% (1.70×) | 18.51% (1.45×) | 0.00% | 54.87% (1.11×) | — | 10 (0.3%) |
| `date65` | Guardrails, skip off | the first-death year | 15,510 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 50.01% (1.01×) | — | — |
| `date65` | Guardrails, skip off | a survivor year (after the first-death year) | 160,601 | 2.94% (0.33×) | 1.74% (0.14×) | 0.00% | 56.42% (1.14×) | — | 405 (14.5%) |
| `date65` | Guardrails, skip off | any of the first four | 78,067 | 8.98% (1.01×) | 8.43% (0.66×) | 0.00% | 23.47% (0.48×) | — | 10 (0.2%) |
| `date65` | Guardrails, skip off | an ordinary year (none of the above) | 194,104 | 8.90% | 12.76% | 0.00% | 49.30% | — | 0 (0.0%) |
| `date65` | Floor and Ceiling | a claim starting (either person) | 31,450 | — | — | — | 49.89% (1.02×) | 20.27% (0.56×) | — |
| `date65` | Floor and Ceiling | either living person turning 65 | 16,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `date65` | Floor and Ceiling | the first required withdrawal | 15,714 | — | — | — | 49.26% (1.00×) | 36.27% (1.00×) | — |
| `date65` | Floor and Ceiling | the first-death year | 15,457 | — | — | — | 48.70% (0.99×) | 37.39% (1.03×) | — |
| `date65` | Floor and Ceiling | a survivor year (after the first-death year) | 159,151 | — | — | — | 48.55% (0.99×) | 40.03% (1.10×) | — |
| `date65` | Floor and Ceiling | any of the first four | 78,014 | — | — | — | 39.29% (0.80×) | 22.64% (0.62×) | — |
| `date65` | Floor and Ceiling | an ordinary year (none of the above) | 193,887 | — | — | — | 49.02% | 36.34% | — |
| `dip` | Guardrails | a claim starting (either person) | 16,000 | 0.00% (0.00×) | 0.00% (0.00×) | 35.18% (1.00×) | 0.00% (0.00×) | — | — |
| `dip` | Guardrails | either living person turning 65 | 15,999 | 12.47% (0.47×) | 26.66% (2.46×) | 34.24% (0.98×) | 68.77% (12.19×) | — | 1,624 (38.1%) |
| `dip` | Guardrails | the first required withdrawal | 15,466 | 36.21% (1.37×) | 16.62% (1.53×) | 35.05% (1.00×) | 0.00% (0.00×) | — | 11 (0.4%) |
| `dip` | Guardrails | the first-death year | 14,713 | 0.00% (0.00×) | 0.00% (0.00×) | 34.95% (1.00×) | 0.00% (0.00×) | — | — |
| `dip` | Guardrails | a survivor year (after the first-death year) | 144,852 | 5.99% (0.23×) | 2.17% (0.20×) | 35.21% (1.01×) | 0.00% (0.00×) | — | 447 (14.2%) |
| `dip` | Guardrails | any of the first four | 61,680 | 12.32% (0.47×) | 11.08% (1.02×) | 34.86% (1.00×) | 17.84% (3.16×) | — | 1,635 (23.9%) |
| `dip` | Guardrails | an ordinary year (none of the above) | 259,070 | 26.37% | 10.85% | 35.02% | 5.64% | — | 243 (0.9%) |
| `dip` | Guardrails, skip off | a claim starting (either person) | 16,000 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `dip` | Guardrails, skip off | either living person turning 65 | 15,998 | 20.13% (0.71×) | 23.42% (2.33×) | 0.00% | 26.73% (31.39×) | — | 1,448 (38.7%) |
| `dip` | Guardrails, skip off | the first required withdrawal | 15,438 | 37.89% (1.34×) | 15.51% (1.54×) | 0.00% | 0.00% (0.00×) | — | 7 (0.3%) |
| `dip` | Guardrails, skip off | the first-death year | 14,669 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `dip` | Guardrails, skip off | a survivor year (after the first-death year) | 144,143 | 6.39% (0.23×) | 2.08% (0.21×) | 0.00% | 0.00% (0.00×) | — | 408 (13.6%) |
| `dip` | Guardrails, skip off | any of the first four | 61,607 | 14.72% (0.52×) | 9.97% (0.99×) | 0.00% | 6.94% (8.15×) | — | 1,455 (23.7%) |
| `dip` | Guardrails, skip off | an ordinary year (none of the above) | 258,652 | 28.26% | 10.06% | 0.00% | 0.85% | — | 238 (0.9%) |
| `dip` | Floor and Ceiling | a claim starting (either person) | 16,000 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `dip` | Floor and Ceiling | either living person turning 65 | 16,000 | — | — | — | 49.54% (8.06×) | 29.70% (0.82×) | — |
| `dip` | Floor and Ceiling | the first required withdrawal | 15,499 | — | — | — | 0.00% (0.00×) | 40.22% (1.11×) | — |
| `dip` | Floor and Ceiling | the first-death year | 14,814 | — | — | — | 0.00% (0.00×) | 39.60% (1.09×) | — |
| `dip` | Floor and Ceiling | a survivor year (after the first-death year) | 146,152 | — | — | — | 0.00% (0.00×) | 40.56% (1.12×) | — |
| `dip` | Floor and Ceiling | any of the first four | 61,814 | — | — | — | 12.82% (2.09×) | 26.95% (0.74×) | — |
| `dip` | Floor and Ceiling | an ordinary year (none of the above) | 259,903 | — | — | — | 6.14% | 36.28% | — |
| `datesplit` | Guardrails | a claim starting (either person) | 15,720 | 0.00% (0.00×) | 0.00% (0.00×) | 31.19% (1.00×) | 0.00% (0.00×) | — | — |
| `datesplit` | Guardrails | the first required withdrawal | 15,624 | 5.65% (2.12×) | 2.43% (0.49×) | 31.24% (1.00×) | 64.90% (1.01×) | — | 175 (46.2%) |
| `datesplit` | Guardrails | the first-death year | 14,801 | 0.00% (0.00×) | 0.00% (0.00×) | 31.78% (1.02×) | 68.00% (1.06×) | — | — |
| `datesplit` | Guardrails | a survivor year (after the first-death year) | 154,686 | 1.88% (0.71×) | 1.09% (0.22×) | 31.14% (0.99×) | 76.66% (1.19×) | — | 511 (30.4%) |
| `datesplit` | Guardrails | any of the first four | 45,182 | 1.95% (0.73×) | 0.84% (0.17×) | 31.41% (1.00×) | 43.68% (0.68×) | — | 175 (46.2%) |
| `datesplit` | Guardrails | an ordinary year (none of the above) | 192,774 | 2.67% | 4.93% | 31.30% | 64.20% | — | 2,261 (23.8%) |
| `datesplit` | Guardrails, skip off | a claim starting (either person) | 15,720 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `datesplit` | Guardrails, skip off | the first required withdrawal | 15,624 | 9.25% (1.60×) | 2.07% (0.48×) | 0.00% | 40.13% (1.15×) | — | 155 (48.0%) |
| `datesplit` | Guardrails, skip off | the first-death year | 14,721 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 42.97% (1.23×) | — | — |
| `datesplit` | Guardrails, skip off | a survivor year (after the first-death year) | 152,319 | 2.80% (0.48×) | 1.00% (0.23×) | 0.00% | 47.19% (1.35×) | — | 464 (30.5%) |
| `datesplit` | Guardrails, skip off | any of the first four | 45,102 | 3.20% (0.55×) | 0.72% (0.17×) | 0.00% | 27.24% (0.78×) | — | 155 (48.0%) |
| `datesplit` | Guardrails, skip off | an ordinary year (none of the above) | 192,488 | 5.80% | 4.32% | 0.00% | 34.87% | — | 1,863 (22.4%) |
| `datesplit` | Floor and Ceiling | a claim starting (either person) | 15,720 | — | — | — | 0.00% (0.00×) | 0.00% (0.00×) | — |
| `datesplit` | Floor and Ceiling | the first required withdrawal | 15,624 | — | — | — | 46.63% (1.03×) | 27.12% (1.11×) | — |
| `datesplit` | Floor and Ceiling | the first-death year | 14,696 | — | — | — | 42.58% (0.94×) | 27.28% (1.12×) | — |
| `datesplit` | Floor and Ceiling | a survivor year (after the first-death year) | 151,966 | — | — | — | 41.51% (0.92×) | 29.65% (1.21×) | — |
| `datesplit` | Floor and Ceiling | any of the first four | 45,077 | — | — | — | 29.27% (0.65×) | 17.81% (0.73×) | — |
| `datesplit` | Floor and Ceiling | an ordinary year (none of the above) | 192,339 | — | — | — | 45.33% | 24.46% | — |
| `daterepeat` | Guardrails | either living person turning 65 | 16,000 | 8.38% (0.37×) | 9.16% (0.84×) | 34.24% (0.98×) | 35.41% (4.78×) | — | 0 (0.0%) |
| `daterepeat` | Guardrails | the first required withdrawal | 15,496 | 36.53% (1.63×) | 15.64% (1.43×) | 35.00% (1.00×) | 0.00% (0.00×) | — | 88 (3.6%) |
| `daterepeat` | Guardrails | the first-death year | 14,669 | 0.00% (0.00×) | 0.00% (0.00×) | 35.01% (1.00×) | 2.97% (0.40×) | — | — |
| `daterepeat` | Guardrails | a survivor year (after the first-death year) | 144,103 | 6.48% (0.29×) | 2.25% (0.21×) | 35.24% (1.01×) | 0.17% (0.02×) | — | 287 (8.8%) |
| `daterepeat` | Guardrails | any of the first four | 45,666 | 15.33% (0.68×) | 8.52% (0.78×) | 34.75% (0.99×) | 13.36% (1.80×) | — | 88 (2.3%) |
| `daterepeat` | Guardrails | an ordinary year (none of the above) | 243,140 | 22.45% | 10.97% | 35.04% | 7.41% | — | 8 (0.0%) |
| `daterepeat` | Guardrails, skip off | either living person turning 65 | 16,000 | 13.43% (0.55×) | 9.16% (0.89×) | 0.00% | 0.00% (0.00×) | — | 0 (0.0%) |
| `daterepeat` | Guardrails, skip off | the first required withdrawal | 15,479 | 38.45% (1.57×) | 14.77% (1.43×) | 0.00% | 0.00% (0.00×) | — | 70 (3.1%) |
| `daterepeat` | Guardrails, skip off | the first-death year | 14,641 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.94% (0.37×) | — | — |
| `daterepeat` | Guardrails, skip off | a survivor year (after the first-death year) | 143,460 | 6.75% (0.28×) | 2.20% (0.21×) | 0.00% | 0.03% (0.01×) | — | 273 (8.6%) |
| `daterepeat` | Guardrails, skip off | any of the first four | 45,621 | 17.76% (0.73×) | 8.22% (0.80×) | 0.00% | 0.30% (0.12×) | — | 70 (1.9%) |
| `daterepeat` | Guardrails, skip off | an ordinary year (none of the above) | 242,871 | 24.49% | 10.32% | 0.00% | 2.53% | — | 6 (0.0%) |
| `daterepeat` | Floor and Ceiling | either living person turning 65 | 16,000 | — | — | — | 50.52% (8.17×) | 16.28% (0.48×) | — |
| `daterepeat` | Floor and Ceiling | the first required withdrawal | 15,527 | — | — | — | 0.00% (0.00×) | 38.86% (1.15×) | — |
| `daterepeat` | Floor and Ceiling | the first-death year | 14,779 | — | — | — | 2.44% (0.40×) | 38.28% (1.13×) | — |
| `daterepeat` | Floor and Ceiling | a survivor year (after the first-death year) | 145,574 | — | — | — | 0.12% (0.02×) | 39.86% (1.18×) | — |
| `daterepeat` | Floor and Ceiling | any of the first four | 45,807 | — | — | — | 18.43% (2.98×) | 30.82% (0.91×) | — |
| `daterepeat` | Floor and Ceiling | an ordinary year (none of the above) | 243,962 | — | — | — | 6.18% | 33.74% | — |
| `datefixed` | Guardrails | a claim starting (either person) | 16,000 | 36.31% (1.36×) | 12.13% (0.96×) | 35.18% (1.00×) | 0.00% (0.00×) | — | 0 (0.0%) |
| `datefixed` | Guardrails | either living person turning 65 | 16,000 | 36.46% (1.36×) | 21.74% (1.72×) | 34.24% (0.98×) | 0.00% (0.00×) | — | 0 (0.0%) |
| `datefixed` | Guardrails | the first required withdrawal | 15,668 | 36.59% (1.37×) | 21.77% (1.72×) | 34.98% (1.00×) | 0.00% (0.00×) | — | 4 (0.1%) |
| `datefixed` | Guardrails | the first-death year | 15,178 | 0.00% (0.00×) | 0.00% (0.00×) | 34.95% (1.00×) | 0.00% (0.00×) | — | — |
| `datefixed` | Guardrails | a survivor year (after the first-death year) | 154,039 | 5.31% (0.20×) | 2.86% (0.23×) | 35.22% (1.01×) | 0.00% (0.00×) | — | 380 (8.6%) |
| `datefixed` | Guardrails | any of the first four | 62,342 | 27.87% (1.04×) | 14.16% (1.12×) | 34.84% (1.00×) | 0.00% (0.00×) | — | 4 (0.0%) |
| `datefixed` | Guardrails | an ordinary year (none of the above) | 342,907 | 26.75% | 12.65% | 35.01% | 7.43% | — | 2,540 (5.9%) |
| `datefixed` | Guardrails, skip off | a claim starting (either person) | 16,000 | 40.28% (1.39×) | 11.19% (0.96×) | 0.00% | 0.00% (0.00×) | — | 0 (0.0%) |
| `datefixed` | Guardrails, skip off | either living person turning 65 | 16,000 | 38.09% (1.32×) | 19.02% (1.64×) | 0.00% | 0.00% (0.00×) | — | 0 (0.0%) |
| `datefixed` | Guardrails, skip off | the first required withdrawal | 15,655 | 38.16% (1.32×) | 20.04% (1.73×) | 0.00% | 0.00% (0.00×) | — | 4 (0.1%) |
| `datefixed` | Guardrails, skip off | the first-death year | 15,159 | 0.00% (0.00×) | 0.00% (0.00×) | 0.00% | 0.00% (0.00×) | — | — |
| `datefixed` | Guardrails, skip off | a survivor year (after the first-death year) | 153,772 | 5.78% (0.20×) | 2.76% (0.24×) | 0.00% | 0.00% (0.00×) | — | 359 (8.5%) |
| `datefixed` | Guardrails, skip off | any of the first four | 62,310 | 29.71% (1.03×) | 12.79% (1.10×) | 0.00% | 0.00% (0.00×) | — | 4 (0.1%) |
| `datefixed` | Guardrails, skip off | an ordinary year (none of the above) | 342,763 | 28.91% | 11.61% | 0.00% | 1.86% | — | 2,329 (5.9%) |
| `datefixed` | Floor and Ceiling | a claim starting (either person) | 16,000 | — | — | — | 0.00% (0.00×) | 33.46% (0.93×) | — |
| `datefixed` | Floor and Ceiling | either living person turning 65 | 16,000 | — | — | — | 0.00% (0.00×) | 36.75% (1.03×) | — |
| `datefixed` | Floor and Ceiling | the first required withdrawal | 15,669 | — | — | — | 0.00% (0.00×) | 42.29% (1.18×) | — |
| `datefixed` | Floor and Ceiling | the first-death year | 15,204 | — | — | — | 0.00% (0.00×) | 41.99% (1.17×) | — |
| `datefixed` | Floor and Ceiling | a survivor year (after the first-death year) | 154,313 | — | — | — | 0.00% (0.00×) | 43.39% (1.21×) | — |
| `datefixed` | Floor and Ceiling | any of the first four | 62,369 | — | — | — | 0.00% (0.00×) | 38.55% (1.08×) | — |
| `datefixed` | Floor and Ceiling | an ordinary year (none of the above) | 343,056 | — | — | — | 6.94% | 35.79% | — |

### U4.7 Cuts and raises against the steady path (reopen result i)

Guardrails: a cut whose year’s multiplier was at or under 1 while the year’s opening savings sat at or above the steady-market savings, and a raise with the multiplier at or over 1 while the savings sat at or below. The multiplier is the one the year’s rails were tested with (after a hold at the essentials), read as the row’s living spending taken over entered, which the replay proves in U4.1. Floor and Ceiling: a year spending under the plan while its savings sat at or above the steady-market savings, or over it while at or below. "Worst year" is the sim year with the most such futures; its share is given of all the seed’s futures and of the futures with a settled rule year then.

| Seed | Rule | Such cuts (events) | Worst year for cuts | Highest share of a year’s own futures (cuts) | Such raises (events) | Worst year for raises | Highest share of a year’s own futures (raises) |
|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 0 | none | none | 0 | none | none |
| `retired` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `retired` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 8 | year 33: 3 (0.15% of all; 0.94% of 320) | year 33: 0.94% (3 of 320) | 0 | none | none |
| `borderline` | Guardrails | 0 | none | none | 0 | none | none |
| `borderline` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `borderline` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 4 | year 20: 2 (0.10% of all; 0.15% of 1,308) | year 20: 0.15% (2 of 1,308) | 0 | none | none |
| `offtracktypical` | Guardrails | 0 | none | none | 0 | none | none |
| `offtracktypical` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `offtracktypical` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 9 | year 16: 3 (0.15% of all; 0.18% of 1,698) | year 16: 0.18% (3 of 1,698) | 0 | none | none |
| `budget` | Guardrails | 0 | none | none | 0 | none | none |
| `budget` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `budget` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 6 | year 23: 4 (0.20% of all; 0.41% of 972) | year 23: 0.41% (4 of 972) | 0 | none | none |
| `surpluswidestrelief` | Guardrails | 202 | year 10: 49 (2.45% of all; 2.49% of 1,965) | year 10: 2.49% (49 of 1,965) | 0 | none | none |
| `surpluswidestrelief` | Guardrails, skip off | 131 | year 13: 31 (1.55% of all; 1.61% of 1,923) | year 13: 1.61% (31 of 1,923) | 0 | none | none |
| `surpluswidestrelief` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 11 | year 21: 2 (0.10% of all; 0.13% of 1,556) | year 32: 0.25% (1 of 400) | 0 | none | none |
| `health` | Guardrails | 0 | none | none | 0 | none | none |
| `health` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `health` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `healthss` | Guardrails | 51 | year 15: 14 (0.70% of all; 0.73% of 1,931) | year 15: 0.73% (14 of 1,931) | 0 | none | none |
| `healthss` | Guardrails, skip off | 43 | year 15: 12 (0.60% of all; 0.62% of 1,931) | year 15: 0.62% (12 of 1,931) | 0 | none | none |
| `healthss` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `healthgap` | Guardrails | 0 | none | none | 0 | none | none |
| `healthgap` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `healthgap` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 74 | year 37: 11 (0.55% of all; 0.75% of 1,472) | year 37: 0.75% (11 of 1,472) | 0 | none | none |
| `healthline` | Guardrails | 0 | none | none | 0 | none | none |
| `healthline` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `healthline` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `surplus` | Guardrails | 6 | year 10: 4 (0.20% of all; 0.20% of 1,965) | year 10: 0.20% (4 of 1,965) | 0 | none | none |
| `surplus` | Guardrails, skip off | 6 | year 10: 3 (0.15% of all; 0.15% of 1,965) | year 10: 0.15% (3 of 1,965) | 0 | none | none |
| `surplus` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `inherited` | Guardrails | 1 | year 7: 1 (0.05% of all; 0.05% of 1,982) | year 7: 0.05% (1 of 1,982) | 0 | none | none |
| `inherited` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `inherited` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `mortgage` | Guardrails | 0 | none | none | 0 | none | none |
| `mortgage` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `mortgage` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 7 | year 20: 3 (0.15% of all; 0.21% of 1,461) | year 20: 0.21% (3 of 1,461) | 0 | none | none |
| `homesale` | Guardrails | 0 | none | none | 0 | none | none |
| `homesale` | Guardrails, skip off | 1 | year 4: 1 (0.05% of all; 0.05% of 1,995) | year 4: 0.05% (1 of 1,995) | 0 | none | none |
| `homesale` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `date` | Guardrails | 0 | none | none | 1 | year 21: 1 (0.01% of all; 0.01% of 14,903) | year 21: 0.01% (1 of 14,903) |
| `date` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `date` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 54 | year 32: 4 (0.03% of all; 0.05% of 8,515) | year 51: 1.41% (1 of 71) | 5 | year 32: 1 (0.01% of all; 0.01% of 8,515) | year 36: 0.02% (1 of 4,904) |
| `date65` | Guardrails | 7 | year 8: 2 (0.01% of all; 0.01% of 15,827) | year 13: 0.01% (2 of 15,309) | 1 | year 9: 1 (0.01% of all; 0.01% of 15,768) | year 9: 0.01% (1 of 15,768) |
| `date65` | Guardrails, skip off | 14 | year 13: 4 (0.03% of all; 0.03% of 15,309) | year 13: 0.03% (4 of 15,309) | 0 | none | none |
| `date65` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 4 | year 27: 1 (0.01% of all; 0.01% of 7,582) | year 38: 0.15% (1 of 669) | 0 | none | none |
| `dip` | Guardrails | 0 | none | none | 8 | year 20: 2 (0.01% of all; 0.01% of 15,095) | year 20: 0.01% (2 of 15,095) |
| `dip` | Guardrails, skip off | 0 | none | none | 8 | year 18: 2 (0.01% of all; 0.01% of 15,438) | year 21: 0.01% (2 of 14,848) |
| `dip` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `datesplit` | Guardrails | 0 | none | none | 0 | none | none |
| `datesplit` | Guardrails, skip off | 0 | none | none | 0 | none | none |
| `datesplit` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 16 | year 31: 3 (0.02% of all; 0.03% of 9,801) | year 42: 0.07% (1 of 1,369) | 0 | none | none |
| `daterepeat` | Guardrails | 44 | year 12: 7 (0.04% of all; 0.04% of 15,931) | year 13: 0.04% (7 of 15,897) | 6 | year 16: 2 (0.01% of all; 0.01% of 15,748) | year 21: 0.01% (2 of 14,977) |
| `daterepeat` | Guardrails, skip off | 30 | year 11: 5 (0.03% of all; 0.03% of 15,978) | year 13: 0.03% (5 of 15,895) | 3 | year 18: 1 (0.01% of all; 0.01% of 15,479) | year 22: 0.01% (1 of 14,580) |
| `daterepeat` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |
| `datefixed` | Guardrails | 0 | none | none | 71 | year 22: 19 (0.12% of all; 0.13% of 15,035) | year 22: 0.13% (19 of 15,035) |
| `datefixed` | Guardrails, skip off | 0 | none | none | 62 | year 22: 17 (0.11% of all; 0.11% of 15,022) | year 22: 0.11% (17 of 15,022) |
| `datefixed` | Floor and Ceiling (under the plan while ahead / over it while behind, future-years) | 0 | none | none | 0 | none | none |

### U4.8 Run-outs that took no cut first (reopen result iv)

Futures that run out under the rule, and of them those with no Guardrails cut event before running out (a cut fired the year before the money ran out lands in the run-out year and counts), those with no cut that changed spending, and, for Floor and Ceiling, those never below the plan in any year up to running out. The steady future’s outcome as entered is the filter the reopen result names.

| Seed | The steady future as entered | Guardrails: run out; no cut event; no cut that changed spending; never below the plan | Guardrails, skip off: run out; no cut event; no cut that changed spending; never below the plan | Floor and Ceiling: run out; no cut event; no cut that changed spending; never below the plan |
|---|---|---|---|---|
| `retired` | lasts | 19; 18 (94.7%); 18 (94.7%); 7 (36.8%) | 91; 34 (37.4%); 34 (37.4%); 35 (38.5%) | 44; —; —; 0 (0.0%) |
| `borderline` | lasts | 201; 149 (74.1%); 149 (74.1%); 0 (0.0%) | 446; 197 (44.2%); 197 (44.2%); 197 (44.2%) | 447; —; —; 27 (6.0%) |
| `offtracktypical` | runs out | 1,414; 965 (68.2%); 965 (68.2%); 184 (13.0%) | 1,544; 628 (40.7%); 628 (40.7%); 677 (43.8%) | 1,373; —; —; 182 (13.3%) |
| `failing` | runs out | 2,000; 2,000 (100.0%); 2,000 (100.0%); 2,000 (100.0%) | 2,000; 2,000 (100.0%); 2,000 (100.0%); 2,000 (100.0%) | 2,000; —; —; 2,000 (100.0%) |
| `budget` | lasts | 211; 139 (65.9%); 139 (65.9%); 0 (0.0%) | 409; 179 (43.8%); 179 (43.8%); 179 (43.8%) | 392; —; —; 16 (4.1%) |
| `surpluswidestrelief` | lasts | 4; 2 (50.0%); 2 (50.0%); 2 (50.0%) | 31; 14 (45.2%); 14 (45.2%); 21 (67.7%) | 10; —; —; 1 (10.0%) |
| `health` | lasts | 2; 2 (100.0%); 2 (100.0%); 1 (50.0%) | 10; 3 (30.0%); 3 (30.0%); 4 (40.0%) | 29; —; —; 0 (0.0%) |
| `healthss` | lasts | 0; 0 of 0; 0 of 0; 0 of 0 | 0; 0 of 0; 0 of 0; 0 of 0 | 0; —; —; 0 of 0 |
| `healthgap` | runs out | 344; 175 (50.9%); 175 (50.9%); 44 (12.8%) | 697; 250 (35.9%); 250 (35.9%); 315 (45.2%) | 618; —; —; 8 (1.3%) |
| `healthline` | lasts | 2; 2 (100.0%); 2 (100.0%); 1 (50.0%) | 9; 3 (33.3%); 3 (33.3%); 4 (44.4%) | 29; —; —; 0 (0.0%) |
| `surplus` | lasts | 0; 0 of 0; 0 of 0; 0 of 0 | 0; 0 of 0; 0 of 0; 0 of 0 | 0; —; —; 0 of 0 |
| `inherited` | lasts | 0; 0 of 0; 0 of 0; 0 of 0 | 1; 1 (100.0%); 1 (100.0%); 1 (100.0%) | 1; —; —; 0 (0.0%) |
| `mortgage` | runs out | 968; 651 (67.3%); 651 (67.3%); 133 (13.7%) | 1,142; 442 (38.7%); 442 (38.7%); 486 (42.6%) | 914; —; —; 59 (6.5%) |
| `homesale` | lasts | 2; 2 (100.0%); 2 (100.0%); 2 (100.0%) | 9; 5 (55.6%); 5 (55.6%); 5 (55.6%) | 5; —; —; 0 (0.0%) |
| `date` | lasts | 709; 227 (32.0%); 227 (32.0%); 33 (4.7%) | 1,030; 198 (19.2%); 198 (19.2%); 221 (21.5%) | 1,314; —; —; 49 (3.7%) |
| `date65` | lasts | 44; 18 (40.9%); 18 (40.9%); 7 (15.9%) | 166; 29 (17.5%); 29 (17.5%); 41 (24.7%) | 396; —; —; 0 (0.0%) |
| `dip` | lasts | 1,849; 161 (8.7%); 862 (46.6%); 275 (14.9%) | 1,957; 132 (6.7%); 747 (38.2%); 1,062 (54.3%) | 1,669; —; —; 247 (14.8%) |
| `datesplit` | lasts | 1,105; 499 (45.2%); 499 (45.2%); 13 (1.2%) | 1,489; 476 (32.0%); 476 (32.0%); 483 (32.4%) | 1,535; —; —; 89 (5.8%) |
| `daterepeat` | lasts | 1,992; 187 (9.4%); 1,095 (55.0%); 454 (22.8%) | 2,080; 136 (6.5%); 836 (40.2%); 1,250 (60.1%) | 1,782; —; —; 292 (16.4%) |
| `datefixed` | lasts | 688; 0 (0.0%); 291 (42.3%); 48 (7.0%) | 730; 0 (0.0%); 231 (31.6%); 274 (37.5%) | 650; —; —; 56 (8.6%) |

Why no cut fired, read from the rows of the run-outs with no cut event (first match wins): a year whose rate ran past the upper rail at or past the cut’s age (80); else a year with no rails because the future had run out as entered; else a year with no rails because the steady-market savings were gone; else a rate that never ran past the upper rail. The four sum to the rows’ own count of such run-outs, which should equal the tallies’ count above. Then the first person’s age in the year the money ran out: middle (youngest to oldest).

| Seed | Rule | Run-outs with no cut event (from the rows) | A rate past the upper rail, at or past the cut’s age | No rails: run out as entered | No rails: the steady-market savings gone | Never past the upper rail | Age at the run-out: middle (youngest to oldest) |
|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 18 | 15 (83.3%) | 3 (16.7%) | 0 (0.0%) | 0 (0.0%) | 99 (93 to 106) |
| `retired` | Guardrails, skip off | 34 | 33 (97.1%) | 0 (0.0%) | 0 (0.0%) | 1 (2.9%) | 97 (92 to 109) |
| `borderline` | Guardrails | 149 | 36 (24.2%) | 112 (75.2%) | 0 (0.0%) | 1 (0.7%) | 95 (88 to 106) |
| `borderline` | Guardrails, skip off | 197 | 124 (62.9%) | 0 (0.0%) | 24 (12.2%) | 49 (24.9%) | 93 (86 to 106) |
| `offtracktypical` | Guardrails | 965 | 164 (17.0%) | 470 (48.7%) | 164 (17.0%) | 167 (17.3%) | 87 (81 to 100) |
| `offtracktypical` | Guardrails, skip off | 628 | 237 (37.7%) | 0 (0.0%) | 190 (30.3%) | 201 (32.0%) | 86 (82 to 99) |
| `failing` | Guardrails | 2,000 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | 72 (72 to 72) |
| `failing` | Guardrails, skip off | 2,000 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2,000 (100.0%) | 72 (72 to 72) |
| `budget` | Guardrails | 139 | 46 (33.1%) | 93 (66.9%) | 0 (0.0%) | 0 (0.0%) | 94 (87 to 110) |
| `budget` | Guardrails, skip off | 179 | 124 (69.3%) | 0 (0.0%) | 20 (11.2%) | 35 (19.6%) | 94 (86 to 104) |
| `surpluswidestrelief` | Guardrails | 2 | 2 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 97 (97 to 99) |
| `surpluswidestrelief` | Guardrails, skip off | 14 | 9 (64.3%) | 0 (0.0%) | 4 (28.6%) | 1 (7.1%) | 95 (86 to 107) |
| `health` | Guardrails | 2 | 2 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 98 (98 to 104) |
| `health` | Guardrails, skip off | 3 | 3 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 99 (96 to 110) |
| `healthss` | Guardrails | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |
| `healthss` | Guardrails, skip off | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |
| `healthgap` | Guardrails | 175 | 148 (84.6%) | 21 (12.0%) | 5 (2.9%) | 1 (0.6%) | 107 (92 to 128) |
| `healthgap` | Guardrails, skip off | 250 | 236 (94.4%) | 0 (0.0%) | 11 (4.4%) | 3 (1.2%) | 104 (90 to 121) |
| `healthline` | Guardrails | 2 | 2 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 101 (101 to 105) |
| `healthline` | Guardrails, skip off | 3 | 3 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 100 (96 to 111) |
| `surplus` | Guardrails | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |
| `surplus` | Guardrails, skip off | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |
| `inherited` | Guardrails | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |
| `inherited` | Guardrails, skip off | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 106 (106 to 106) |
| `mortgage` | Guardrails | 651 | 239 (36.7%) | 242 (37.2%) | 77 (11.8%) | 93 (14.3%) | 91 (82 to 107) |
| `mortgage` | Guardrails, skip off | 442 | 274 (62.0%) | 0 (0.0%) | 81 (18.3%) | 87 (19.7%) | 90 (81 to 102) |
| `homesale` | Guardrails | 2 | 2 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 103 (103 to 106) |
| `homesale` | Guardrails, skip off | 5 | 5 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 99 (96 to 105) |
| `date` | Guardrails | 227 | 99 (43.6%) | 82 (36.1%) | 29 (12.8%) | 17 (7.5%) | 90 (74 to 109) |
| `date` | Guardrails, skip off | 198 | 126 (63.6%) | 0 (0.0%) | 46 (23.2%) | 26 (13.1%) | 90 (73 to 110) |
| `date65` | Guardrails | 18 | 18 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 100 (94 to 111) |
| `date65` | Guardrails, skip off | 29 | 29 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 98 (91 to 105) |
| `dip` | Guardrails | 161 | 64 (39.8%) | 6 (3.7%) | 39 (24.2%) | 52 (32.3%) | 84 (66 to 106) |
| `dip` | Guardrails, skip off | 132 | 65 (49.2%) | 0 (0.0%) | 30 (22.7%) | 37 (28.0%) | 85 (65 to 109) |
| `datesplit` | Guardrails | 499 | 164 (32.9%) | 294 (58.9%) | 17 (3.4%) | 24 (4.8%) | 92 (75 to 109) |
| `datesplit` | Guardrails, skip off | 476 | 286 (60.1%) | 0 (0.0%) | 94 (19.7%) | 96 (20.2%) | 92 (75 to 108) |
| `daterepeat` | Guardrails | 187 | 76 (40.6%) | 4 (2.1%) | 31 (16.6%) | 76 (40.6%) | 84 (66 to 108) |
| `daterepeat` | Guardrails, skip off | 136 | 62 (45.6%) | 0 (0.0%) | 20 (14.7%) | 54 (39.7%) | 84 (66 to 108) |
| `datefixed` | Guardrails | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |
| `datefixed` | Guardrails, skip off | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | — |

### U4.9 Guardrails’ no-rails years by cause

Future-years among the settled years whose rails were tested (every settled year but a later first-death year). The cause is the rebuild’s, in the engine’s order; every no-rails flag on a row got one (U4.1’s disagreements column).

| Seed | Rule | Years tested | the future had run out as entered | the entered plan drew nothing that year | the steady-market savings were gone | the centre was zero or not a number |
|---|---|---|---|---|---|---|
| `retired` | Guardrails | 51,510 | 1,450 (2.8%) | 0 (0.0%) | 73 (0.1%) | 0 (0.0%) |
| `retired` | Guardrails, skip off | 51,216 | 1,269 (2.5%) | 0 (0.0%) | 86 (0.2%) | 0 (0.0%) |
| `borderline` | Guardrails | 44,409 | 3,577 (8.1%) | 0 (0.0%) | 280 (0.6%) | 0 (0.0%) |
| `borderline` | Guardrails, skip off | 43,027 | 2,283 (5.3%) | 0 (0.0%) | 319 (0.7%) | 0 (0.0%) |
| `offtracktypical` | Guardrails | 39,299 | 4,402 (11.2%) | 0 (0.0%) | 911 (2.3%) | 0 (0.0%) |
| `offtracktypical` | Guardrails, skip off | 37,299 | 3,026 (8.1%) | 0 (0.0%) | 756 (2.0%) | 0 (0.0%) |
| `failing` | Guardrails | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |
| `failing` | Guardrails, skip off | 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |
| `budget` | Guardrails | 44,295 | 2,756 (6.2%) | 0 (0.0%) | 246 (0.6%) | 0 (0.0%) |
| `budget` | Guardrails, skip off | 43,274 | 1,801 (4.2%) | 0 (0.0%) | 286 (0.7%) | 0 (0.0%) |
| `surpluswidestrelief` | Guardrails | 51,578 | 528 (1.0%) | 0 (0.0%) | 167 (0.3%) | 0 (0.0%) |
| `surpluswidestrelief` | Guardrails, skip off | 51,452 | 447 (0.9%) | 0 (0.0%) | 167 (0.3%) | 0 (0.0%) |
| `health` | Guardrails | 62,715 | 792 (1.3%) | 0 (0.0%) | 18 (0.0%) | 0 (0.0%) |
| `health` | Guardrails, skip off | 62,677 | 771 (1.2%) | 0 (0.0%) | 21 (0.0%) | 0 (0.0%) |
| `healthss` | Guardrails | 58,689 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |
| `healthss` | Guardrails, skip off | 58,689 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |
| `healthgap` | Guardrails | 91,278 | 12,363 (13.5%) | 0 (0.0%) | 1,097 (1.2%) | 0 (0.0%) |
| `healthgap` | Guardrails, skip off | 87,319 | 10,247 (11.7%) | 0 (0.0%) | 1,135 (1.3%) | 0 (0.0%) |
| `healthline` | Guardrails | 62,719 | 765 (1.2%) | 0 (0.0%) | 18 (0.0%) | 0 (0.0%) |
| `healthline` | Guardrails, skip off | 62,683 | 748 (1.2%) | 0 (0.0%) | 21 (0.0%) | 0 (0.0%) |
| `surplus` | Guardrails | 51,592 | 0 (0.0%) | 0 (0.0%) | 8 (0.0%) | 0 (0.0%) |
| `surplus` | Guardrails, skip off | 51,592 | 0 (0.0%) | 0 (0.0%) | 8 (0.0%) | 0 (0.0%) |
| `inherited` | Guardrails | 51,592 | 90 (0.2%) | 0 (0.0%) | 5 (0.0%) | 0 (0.0%) |
| `inherited` | Guardrails, skip off | 51,590 | 90 (0.2%) | 0 (0.0%) | 5 (0.0%) | 0 (0.0%) |
| `mortgage` | Guardrails | 45,372 | 4,576 (10.1%) | 0 (0.0%) | 656 (1.4%) | 0 (0.0%) |
| `mortgage` | Guardrails, skip off | 43,505 | 3,352 (7.7%) | 0 (0.0%) | 571 (1.3%) | 0 (0.0%) |
| `homesale` | Guardrails | 51,581 | 283 (0.5%) | 0 (0.0%) | 14 (0.0%) | 0 (0.0%) |
| `homesale` | Guardrails, skip off | 51,553 | 279 (0.5%) | 0 (0.0%) | 19 (0.0%) | 0 (0.0%) |
| `date` | Guardrails | 370,663 | 13,581 (3.7%) | 0 (0.0%) | 1,246 (0.3%) | 0 (0.0%) |
| `date` | Guardrails, skip off | 368,350 | 11,730 (3.2%) | 0 (0.0%) | 1,233 (0.3%) | 0 (0.0%) |
| `date65` | Guardrails | 413,967 | 8,718 (2.1%) | 0 (0.0%) | 568 (0.1%) | 0 (0.0%) |
| `date65` | Guardrails, skip off | 413,429 | 8,361 (2.0%) | 0 (0.0%) | 584 (0.1%) | 0 (0.0%) |
| `dip` | Guardrails | 447,449 | 1,633 (0.4%) | 0 (0.0%) | 516 (0.1%) | 0 (0.0%) |
| `dip` | Guardrails, skip off | 446,300 | 948 (0.2%) | 0 (0.0%) | 517 (0.1%) | 0 (0.0%) |
| `datesplit` | Guardrails | 374,203 | 10,461 (2.8%) | 0 (0.0%) | 1,370 (0.4%) | 0 (0.0%) |
| `datesplit` | Guardrails, skip off | 371,550 | 8,155 (2.2%) | 0 (0.0%) | 1,407 (0.4%) | 0 (0.0%) |
| `daterepeat` | Guardrails | 414,791 | 1,024 (0.2%) | 0 (0.0%) | 594 (0.1%) | 0 (0.0%) |
| `daterepeat` | Guardrails, skip off | 413,866 | 617 (0.1%) | 0 (0.0%) | 564 (0.1%) | 0 (0.0%) |
| `datefixed` | Guardrails | 540,621 | 1,051 (0.2%) | 0 (0.0%) | 211 (0.0%) | 0 (0.0%) |
| `datefixed` | Guardrails, skip off | 540,201 | 667 (0.1%) | 0 (0.0%) | 219 (0.0%) | 0 (0.0%) |

### U4.10 The typical future’s spending against the plan, by the first person’s age

The median, over the futures with someone living that year, of living spending under the rule over that year’s living spending as entered (`Distribution.rule`’s own per-year median; a future that has run out stays in at what the rule was asking when the money ran out). Each cell gives the futures it is over. The last columns are U12’s figure from skips alone (the middle future, frozen at the entered run-out, the skip sized by the price index, before the essentials stop it), recomputed here on the same futures.

| Seed | Rule | Age 70 | Age 75 | Age 80 | Age 85 | Age 90 | Age 95 | Fact 1 (age, median, futures) | U12 skips alone at 80 / 85 / 90 |
|---|---|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 96.9% (1,995) | 97.0% (1,973) | 97.7% (1,896) | 93.9% (1,679) | 91.0% (1,316) | 88.2% (713) | 90, 91.0%, 1,316 | 88.9% / 85.4% / 82.7% |
| `retired` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 99.0% (1,896) | 99.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `retired` | Floor and Ceiling | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `borderline` | Guardrails | 100.0% (1,999) | 93.9% (1,974) | 91.0% (1,871) | 87.4% (1,621) | 84.7% (1,157) | 82.1% (589) | 90, 84.7%, 1,157 | 91.0% / 87.4% / 84.7% |
| `borderline` | Guardrails, skip off | 100.0% (1,999) | 100.0% (1,974) | 100.0% (1,871) | 100.0% (1,621) | 100.0% (1,157) | 100.0% (589) | 90, 100.0%, 1,157 | — |
| `borderline` | Floor and Ceiling | 100.0% (1,999) | 100.0% (1,974) | 100.0% (1,871) | 100.0% (1,621) | 100.0% (1,157) | 100.0% (589) | 90, 100.0%, 1,157 | — |
| `offtracktypical` | Guardrails | 96.9% (1,995) | 96.9% (1,973) | 92.5% (1,896) | 89.5% (1,679) | 88.9% (1,316) | 88.6% (713) | 90, 88.9%, 1,316 | 88.9% / 86.8% / 85.4% |
| `offtracktypical` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 99.0% (1,896) | 99.0% (1,679) | 99.0% (1,316) | 99.0% (713) | 90, 99.0%, 1,316 | — |
| `offtracktypical` | Floor and Ceiling | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `failing` | Guardrails | — | 100.0% (1,996) | 100.0% (1,929) | 100.0% (1,755) | 100.0% (1,297) | 100.0% (684) | 90, 100.0%, 1,297 | 100.0% / 100.0% / 100.0% |
| `failing` | Guardrails, skip off | — | 100.0% (1,996) | 100.0% (1,929) | 100.0% (1,755) | 100.0% (1,297) | 100.0% (684) | 90, 100.0%, 1,297 | — |
| `failing` | Floor and Ceiling | — | 100.0% (1,996) | 100.0% (1,929) | 100.0% (1,755) | 100.0% (1,297) | 100.0% (684) | 90, 100.0%, 1,297 | — |
| `budget` | Guardrails | 100.0% (1,999) | 93.9% (1,974) | 91.0% (1,871) | 87.4% (1,621) | 84.7% (1,157) | 82.1% (589) | 90, 84.7%, 1,157 | 91.0% / 87.4% / 84.7% |
| `budget` | Guardrails, skip off | 100.0% (1,999) | 100.0% (1,974) | 100.0% (1,871) | 100.0% (1,621) | 100.0% (1,157) | 100.0% (589) | 90, 100.0%, 1,157 | — |
| `budget` | Floor and Ceiling | 100.0% (1,999) | 100.0% (1,974) | 100.0% (1,871) | 100.0% (1,621) | 100.0% (1,157) | 100.0% (589) | 90, 100.0%, 1,157 | — |
| `surpluswidestrelief` | Guardrails | 96.9% (1,995) | 93.9% (1,973) | 88.9% (1,896) | 84.7% (1,679) | 81.4% (1,316) | 79.4% (713) | 90, 81.4%, 1,316 | 88.9% / 85.4% / 82.7% |
| `surpluswidestrelief` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `surpluswidestrelief` | Floor and Ceiling | 100.6% (1,995) | 101.3% (1,973) | 100.0% (1,896) | 100.4% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `health` | Guardrails | 96.9% (1,997) | 98.6% (1,977) | 99.9% (1,916) | 96.9% (1,717) | 93.2% (1,345) | 89.6% (770) | 90, 93.2%, 1,345 | 85.4% / 82.7% / 80.2% |
| `health` | Guardrails, skip off | 100.0% (1,997) | 100.0% (1,977) | 100.0% (1,916) | 100.0% (1,717) | 100.0% (1,345) | 100.0% (770) | 90, 100.0%, 1,345 | — |
| `health` | Floor and Ceiling | 100.0% (1,997) | 100.0% (1,977) | 100.0% (1,916) | 100.0% (1,717) | 100.0% (1,345) | 100.0% (770) | 90, 100.0%, 1,345 | — |
| `healthss` | Guardrails | 96.9% (1,992) | 97.7% (1,962) | 95.4% (1,865) | 91.8% (1,669) | 88.9% (1,246) | 85.4% (691) | 90, 88.9%, 1,246 | 86.8% / 83.4% / 80.8% |
| `healthss` | Guardrails, skip off | 100.0% (1,992) | 100.0% (1,962) | 99.0% (1,865) | 99.0% (1,669) | 99.0% (1,246) | 99.0% (691) | 90, 99.0%, 1,246 | — |
| `healthss` | Floor and Ceiling | 104.0% (1,992) | 105.6% (1,962) | 108.9% (1,865) | 111.1% (1,669) | 113.5% (1,246) | 115.1% (691) | 90, 113.5%, 1,246 | — |
| `healthgap` | Guardrails | 93.9% (2,000) | 97.7% (2,000) | 97.8% (2,000) | 94.7% (2,000) | 91.7% (1,950) | 88.1% (1,824) | 90, 91.7%, 1,950 | 85.4% / 82.7% / 80.2% |
| `healthgap` | Guardrails, skip off | 100.0% (2,000) | 100.0% (2,000) | 100.0% (2,000) | 100.0% (2,000) | 100.0% (1,950) | 100.0% (1,824) | 90, 100.0%, 1,950 | — |
| `healthgap` | Floor and Ceiling | 100.0% (2,000) | 100.0% (2,000) | 100.0% (2,000) | 100.0% (2,000) | 100.0% (1,950) | 100.0% (1,824) | 90, 100.0%, 1,950 | — |
| `healthline` | Guardrails | 96.9% (1,997) | 98.5% (1,977) | 99.9% (1,916) | 96.9% (1,717) | 93.2% (1,345) | 89.6% (770) | 90, 93.2%, 1,345 | 85.4% / 82.7% / 80.2% |
| `healthline` | Guardrails, skip off | 100.0% (1,997) | 100.0% (1,977) | 100.0% (1,916) | 100.0% (1,717) | 100.0% (1,345) | 100.0% (770) | 90, 100.0%, 1,345 | — |
| `healthline` | Floor and Ceiling | 100.0% (1,997) | 100.0% (1,977) | 100.0% (1,916) | 100.0% (1,717) | 100.0% (1,345) | 100.0% (770) | 90, 100.0%, 1,345 | — |
| `surplus` | Guardrails | 96.9% (1,995) | 100.1% (1,973) | 97.0% (1,896) | 93.2% (1,679) | 91.0% (1,316) | 88.0% (713) | 90, 91.0%, 1,316 | 88.9% / 85.4% / 82.7% |
| `surplus` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `surplus` | Floor and Ceiling | 101.0% (1,995) | 102.8% (1,973) | 103.9% (1,896) | 107.5% (1,679) | 112.3% (1,316) | 117.0% (713) | 90, 112.3%, 1,316 | — |
| `inherited` | Guardrails | 96.9% (1,995) | 97.0% (1,973) | 97.7% (1,896) | 93.9% (1,679) | 91.6% (1,316) | 88.7% (713) | 90, 91.6%, 1,316 | 88.9% / 85.4% / 82.7% |
| `inherited` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `inherited` | Floor and Ceiling | 100.0% (1,995) | 100.0% (1,973) | 100.9% (1,896) | 103.5% (1,679) | 106.1% (1,316) | 109.5% (713) | 90, 106.1%, 1,316 | — |
| `mortgage` | Guardrails | 96.9% (1,995) | 96.9% (1,973) | 97.6% (1,896) | 93.9% (1,679) | 91.7% (1,316) | 91.1% (713) | 90, 91.7%, 1,316 | 88.9% / 85.4% / 84.0% |
| `mortgage` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `mortgage` | Floor and Ceiling | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `homesale` | Guardrails | 96.9% (1,995) | 97.0% (1,973) | 97.7% (1,896) | 94.5% (1,679) | 91.5% (1,316) | 88.7% (713) | 90, 91.5%, 1,316 | 88.9% / 85.4% / 82.7% |
| `homesale` | Guardrails, skip off | 100.0% (1,995) | 100.0% (1,973) | 100.0% (1,896) | 100.0% (1,679) | 100.0% (1,316) | 100.0% (713) | 90, 100.0%, 1,316 | — |
| `homesale` | Floor and Ceiling | 100.0% (1,995) | 103.6% (1,973) | 104.5% (1,896) | 107.9% (1,679) | 105.7% (1,316) | 100.7% (713) | 90, 105.7%, 1,316 | — |
| `date` | Guardrails | 97.7% (15,902) | 95.4% (15,544) | 90.9% (14,694) | 87.9% (12,765) | 83.9% (9,180) | 81.1% (4,689) | 90, 83.9%, 9,180 | 88.8% / 86.7% / 82.7% |
| `date` | Guardrails, skip off | 100.0% (15,902) | 99.0% (15,544) | 97.0% (14,694) | 98.0% (12,765) | 97.0% (9,180) | 98.0% (4,689) | 90, 97.0%, 9,180 | — |
| `date` | Floor and Ceiling | 100.0% (15,902) | 100.0% (15,544) | 100.0% (14,694) | 100.0% (12,765) | 100.0% (9,180) | 100.0% (4,689) | 90, 100.0%, 9,180 | — |
| `date65` | Guardrails | 96.9% (15,957) | 97.0% (15,768) | 95.3% (15,128) | 91.7% (13,658) | 88.2% (10,419) | 84.6% (5,834) | 90, 88.2%, 10,419 | 86.8% / 83.4% / 80.2% |
| `date65` | Guardrails, skip off | 100.0% (15,957) | 99.0% (15,768) | 98.0% (15,128) | 98.0% (13,658) | 98.0% (10,419) | 98.0% (5,834) | 90, 98.0%, 10,419 | — |
| `date65` | Floor and Ceiling | 100.0% (15,957) | 101.1% (15,768) | 101.4% (15,128) | 102.4% (13,658) | 103.4% (10,419) | 102.4% (5,834) | 90, 103.4%, 10,419 | — |
| `dip` | Guardrails | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | 85.4% / 82.1% / 78.9% |
| `dip` | Guardrails, skip off | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | — |
| `dip` | Floor and Ceiling | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | — |
| `datesplit` | Guardrails | 97.7% (15,919) | 95.4% (15,591) | 90.9% (14,815) | 88.8% (13,003) | 85.9% (9,516) | 82.7% (5,000) | 90, 85.9%, 9,516 | 90.9% / 86.7% / 84.7% |
| `datesplit` | Guardrails, skip off | 100.0% (15,919) | 100.0% (15,591) | 99.0% (14,815) | 99.0% (13,003) | 99.0% (9,516) | 99.0% (5,000) | 90, 99.0%, 9,516 | — |
| `datesplit` | Floor and Ceiling | 100.0% (15,919) | 100.0% (15,591) | 100.0% (14,815) | 100.0% (13,003) | 100.0% (9,516) | 100.0% (5,000) | 90, 100.0%, 9,516 | — |
| `daterepeat` | Guardrails | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | 86.7% / 84.0% / 80.8% |
| `daterepeat` | Guardrails, skip off | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | — |
| `daterepeat` | Floor and Ceiling | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | — |
| `datefixed` | Guardrails | 100.0% (15,947) | 100.0% (15,707) | 102.4% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | 80.8% / 77.1% / 74.1% |
| `datefixed` | Guardrails, skip off | 100.0% (15,947) | 100.0% (15,707) | 107.8% (14,935) | 106.7% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | — |
| `datefixed` | Floor and Ceiling | 100.0% (15,947) | 100.0% (15,707) | 100.0% (14,935) | 100.0% (13,191) | 100.0% (9,882) | 100.0% (5,299) | 90, 100.0%, 9,882 | — |

### U4.11 The deepest year at the 1-in-10 future

Each future’s lowest year of living spending under the rule against that year’s plan, up to the year it runs out; the futures ranked by it and the tenth taken (nearest rank; a future the rule never took below the plan counts at 100%). Over all futures (`reduceRuleFacts`’ fact 2 depth) and over the futures that last under the rule. "none" means that future’s rule never asked for less than the plan.

| Seed | Rule | All futures | Futures that last under the rule (how many) |
|---|---|---|---|
| `retired` | Guardrails | 75.1% at age 88: $43,927 against $58,500 | 75.1% at age 91: $43,943 against $58,500 (1,981) |
| `retired` | Guardrails, skip off | 81.0% at age 76: $47,385 against $58,500 | 81.0% at age 72: $63,180 against $78,000 (1,909) |
| `retired` | Floor and Ceiling | 85.0% at age 70: $66,300 against $78,000 | 85.0% at age 86: $66,300 against $78,000 (1,956) |
| `borderline` | Guardrails | 73.3% at age 83: $39,375 against $53,700 | 75.1% at age 84: $40,305 against $53,700 (1,799) |
| `borderline` | Guardrails, skip off | 81.0% at age 78: $57,996 against $71,600 | 81.0% at age 73: $57,996 against $71,600 (1,554) |
| `borderline` | Floor and Ceiling | 85.0% at age 75: $60,860 against $71,600 | 85.0% at age 70: $60,860 against $71,600 (1,553) |
| `offtracktypical` | Guardrails | 72.7% at age 85: $55,637 against $76,500 | 77.5% at age 79: $59,277 against $76,500 (586) |
| `offtracktypical` | Guardrails, skip off | 72.9% at age 77: $74,358 against $102,000 | 81.0% at age 73: $82,620 against $102,000 (456) |
| `offtracktypical` | Floor and Ceiling | 85.0% at age 70: $86,700 against $102,000 | 85.0% at age 77: $86,700 against $102,000 (627) |
| `failing` | Guardrails | none | none (0) |
| `failing` | Guardrails, skip off | none | none (0) |
| `failing` | Floor and Ceiling | none | none (0) |
| `budget` | Guardrails | 73.8% at age 101: $38,000 against $51,500 | 75.1% at age 94: $38,654 against $51,500 (1,789) |
| `budget` | Guardrails, skip off | 81.0% at age 79: $41,715 against $51,500 | 81.0% at age 77: $48,276 against $59,600 (1,591) |
| `budget` | Floor and Ceiling | 85.0% at age 69: $50,660 against $59,600 | 85.0% at age 70: $50,660 against $59,600 (1,608) |
| `surpluswidestrelief` | Guardrails | 32.6% at age 85: $156,353 against $480,000 | 32.6% at age 85: $156,353 against $480,000 (1,996) |
| `surpluswidestrelief` | Guardrails, skip off | 43.0% at age 80: $206,624 against $480,000 | 43.0% at age 80: $167,882 against $390,000 (1,969) |
| `surpluswidestrelief` | Floor and Ceiling | 85.0% at age 68: $408,000 against $480,000 | 85.0% at age 70: $408,000 against $480,000 (1,990) |
| `health` | Guardrails | 66.7% at age 108: $37,014 against $55,500 | 66.7% at age 108: $37,014 against $55,500 (1,998) |
| `health` | Guardrails, skip off | 72.9% at age 68: $40,460 against $55,500 | 72.9% at age 78: $53,946 against $74,000 (1,990) |
| `health` | Floor and Ceiling | 85.0% at age 84: $62,900 against $74,000 | 85.0% at age 68: $62,900 against $74,000 (1,971) |
| `healthss` | Guardrails | 55.3% at age 77: $18,800 against $34,000 | 55.3% at age 77: $18,800 against $34,000 (2,000) |
| `healthss` | Guardrails, skip off | 55.3% at age 72: $18,800 against $34,000 | 55.3% at age 72: $18,800 against $34,000 (2,000) |
| `healthss` | Floor and Ceiling | 85.0% at age 67: $28,900 against $34,000 | 85.0% at age 67: $28,900 against $34,000 (2,000) |
| `healthgap` | Guardrails | 57.8% at age 87: $32,100 against $55,500 | 57.8% at age 72: $42,800 against $74,000 (1,656) |
| `healthgap` | Guardrails, skip off | 65.6% at age 94: $36,414 against $55,500 | 65.6% at age 93: $36,414 against $55,500 (1,303) |
| `healthgap` | Floor and Ceiling | 85.0% at age 64: $62,900 against $74,000 | 85.0% at age 82: $47,175 against $55,500 (1,382) |
| `healthline` | Guardrails | 66.3% at age 67: $49,082 against $74,000 | 66.3% at age 67: $49,082 against $74,000 (1,998) |
| `healthline` | Guardrails, skip off | 72.9% at age 67: $53,946 against $74,000 | 72.9% at age 67: $53,946 against $74,000 (1,991) |
| `healthline` | Floor and Ceiling | 85.0% at age 73: $47,175 against $55,500 | 85.0% at age 63: $62,900 against $74,000 (1,971) |
| `surplus` | Guardrails | 63.3% at age 94: $28,490 against $45,000 | 63.3% at age 94: $28,490 against $45,000 (2,000) |
| `surplus` | Guardrails, skip off | 72.9% at age 84: $32,805 against $45,000 | 72.9% at age 84: $32,805 against $45,000 (2,000) |
| `surplus` | Floor and Ceiling | 85.0% at age 88: $38,250 against $45,000 | 85.0% at age 88: $38,250 against $45,000 (2,000) |
| `inherited` | Guardrails | 73.3% at age 102: $42,878 against $58,500 | 73.3% at age 102: $42,878 against $58,500 (2,000) |
| `inherited` | Guardrails, skip off | 81.0% at age 74: $63,180 against $78,000 | 81.0% at age 74: $63,180 against $78,000 (1,999) |
| `inherited` | Floor and Ceiling | 85.0% at age 69: $66,300 against $78,000 | 85.0% at age 69: $66,300 against $78,000 (1,999) |
| `mortgage` | Guardrails | 71.4% at age 75: $55,701 against $78,000 | 74.9% at age 82: $43,824 against $58,500 (1,032) |
| `mortgage` | Guardrails, skip off | 72.9% at age 78: $56,862 against $78,000 | 81.0% at age 74: $63,180 against $78,000 (858) |
| `mortgage` | Floor and Ceiling | 85.0% at age 68: $66,300 against $78,000 | 85.0% at age 67: $66,300 against $78,000 (1,086) |
| `homesale` | Guardrails | 74.7% at age 103: $43,686 against $58,500 | 74.7% at age 103: $43,686 against $58,500 (1,998) |
| `homesale` | Guardrails, skip off | 81.0% at age 77: $47,385 against $58,500 | 81.0% at age 77: $63,180 against $78,000 (1,991) |
| `homesale` | Floor and Ceiling | 85.0% at age 82: $66,300 against $78,000 | 85.0% at age 82: $66,300 against $78,000 (1,995) |
| `date` | Guardrails | 61.7% at age 82: $38,902 against $63,000 | 61.8% at age 93: $38,919 against $63,000 (15,291) |
| `date` | Guardrails, skip off | 65.6% at age 78: $55,112 against $84,000 | 71.4% at age 76: $45,013 against $63,000 (14,970) |
| `date` | Floor and Ceiling | 85.0% at age 73: $71,400 against $84,000 | 85.0% at age 68: $71,400 against $84,000 (14,686) |
| `date65` | Guardrails | 63.6% at age 102: $37,205 against $58,500 | 63.7% at age 79: $37,293 against $58,500 (15,956) |
| `date65` | Guardrails, skip off | 72.2% at age 78: $56,293 against $78,000 | 72.2% at age 74: $56,293 against $78,000 (15,834) |
| `date65` | Floor and Ceiling | 85.0% at age 78: $66,300 against $78,000 | 85.0% at age 83: $66,300 against $78,000 (15,604) |
| `dip` | Guardrails | 84.5% at age 65: $65,914 against $78,000 | 84.5% at age 65: $65,914 against $78,000 (14,151) |
| `dip` | Guardrails, skip off | 90.0% at age 65: $70,200 against $78,000 | 90.0% at age 64: $70,200 against $78,000 (14,043) |
| `dip` | Floor and Ceiling | 85.0% at age 63: $66,300 against $78,000 | 85.0% at age 63: $66,300 against $78,000 (14,331) |
| `datesplit` | Guardrails | 73.7% at age 103: $42,000 against $57,000 | 73.7% at age 90: $42,000 against $57,000 (14,895) |
| `datesplit` | Guardrails, skip off | 73.7% at age 79: $42,000 against $57,000 | 80.2% at age 76: $52,925 against $66,000 (14,511) |
| `datesplit` | Floor and Ceiling | 85.0% at age 72: $56,100 against $66,000 | 85.0% at age 69: $56,100 against $66,000 (14,465) |
| `daterepeat` | Guardrails | 85.2% at age 67: $66,429 against $78,000 | 85.2% at age 67: $66,429 against $78,000 (14,008) |
| `daterepeat` | Guardrails, skip off | 90.0% at age 66: $70,200 against $78,000 | 90.0% at age 66: $70,200 against $78,000 (13,920) |
| `daterepeat` | Floor and Ceiling | 85.0% at age 67: $66,300 against $78,000 | 85.0% at age 66: $66,300 against $78,000 (14,218) |
| `datefixed` | Guardrails | 84.5% at age 60: $64,390 against $76,197 | 84.5% at age 59: $64,882 against $76,779 (15,312) |
| `datefixed` | Guardrails, skip off | 90.0% at age 59: $69,101 against $76,779 | 90.0% at age 59: $69,101 against $76,779 (15,270) |
| `datefixed` | Floor and Ceiling | 85.0% at age 59: $65,262 against $76,779 | 85.0% at age 59: $65,262 against $76,779 (15,350) |

### U4.12 After the first death

Guardrails: cuts by the year they land, counted from the first-death year (year 0 is the first-death year, the survivor’s first; fact 4’s window is years 1 to 3), with the future-years a cut could have landed in and the rate. Only futures with a first death inside the run. Floor and Ceiling: the median of living spending taken over entered, k years from the first-death year, over the futures with a row that year; then fact 4 as `reduceRuleFacts` reads it.

| Seed | Rule | Before the death | Year 0 | Year 1 | Year 2 | Year 3 | Year 4 | Year 5 | Year 6 to 10 | Year 11 on | Fact 4: futures with a cut in years 1 to 3 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | Guardrails | 204 in 28,682 (0.71%) | 10 in 1,946 (0.51%) | 0 in 1,824 (0.00%) | 7 in 1,717 (0.41%) | 17 in 1,594 (1.07%) | 11 in 1,488 (0.74%) | 11 in 1,387 (0.79%) | 24 in 5,487 (0.44%) | 5 in 6,195 (0.08%) | 24 (1.2%) |
| `retired` | Guardrails, skip off | 1,292 in 28,674 (4.51%) | 53 in 1,941 (2.73%) | 0 in 1,815 (0.00%) | 27 in 1,710 (1.58%) | 38 in 1,584 (2.40%) | 38 in 1,475 (2.58%) | 38 in 1,376 (2.76%) | 89 in 5,434 (1.64%) | 19 in 6,078 (0.31%) | 63 (3.1%) |
| `borderline` | Guardrails | 235 in 24,353 (0.96%) | 9 in 1,926 (0.47%) | 0 in 1,791 (0.00%) | 3 in 1,669 (0.18%) | 12 in 1,540 (0.78%) | 11 in 1,430 (0.77%) | 13 in 1,297 (1.00%) | 22 in 4,928 (0.45%) | 1 in 4,689 (0.02%) | 15 (0.8%) |
| `borderline` | Guardrails, skip off | 994 in 24,253 (4.10%) | 52 in 1,876 (2.77%) | 0 in 1,740 (0.00%) | 18 in 1,620 (1.11%) | 38 in 1,489 (2.55%) | 33 in 1,378 (2.39%) | 34 in 1,252 (2.72%) | 60 in 4,676 (1.28%) | 2 in 4,159 (0.05%) | 55 (2.8%) |
| `offtracktypical` | Guardrails | 531 in 26,171 (2.03%) | 26 in 1,410 (1.84%) | 0 in 1,290 (0.00%) | 9 in 1,173 (0.77%) | 25 in 1,079 (2.32%) | 21 in 991 (2.12%) | 25 in 892 (2.80%) | 42 in 3,265 (1.29%) | 8 in 2,835 (0.28%) | 32 (1.6%) |
| `offtracktypical` | Guardrails, skip off | 1,608 in 25,620 (6.28%) | 81 in 1,326 (6.11%) | 0 in 1,202 (0.00%) | 25 in 1,099 (2.27%) | 45 in 1,001 (4.50%) | 49 in 910 (5.38%) | 44 in 813 (5.41%) | 120 in 2,938 (4.08%) | 21 in 2,266 (0.93%) | 66 (3.3%) |
| `failing` | Guardrails | — | — | — | — | — | — | — | — | — | 0 (0.0%) |
| `failing` | Guardrails, skip off | — | — | — | — | — | — | — | — | — | 0 (0.0%) |
| `budget` | Guardrails | 256 in 24,394 (1.05%) | 13 in 1,942 (0.67%) | 0 in 1,800 (0.00%) | 4 in 1,682 (0.24%) | 16 in 1,555 (1.03%) | 15 in 1,440 (1.04%) | 19 in 1,314 (1.45%) | 38 in 4,949 (0.77%) | 1 in 4,448 (0.02%) | 20 (1.0%) |
| `budget` | Guardrails, skip off | 1,009 in 24,353 (4.14%) | 53 in 1,919 (2.76%) | 0 in 1,785 (0.00%) | 18 in 1,665 (1.08%) | 40 in 1,533 (2.61%) | 39 in 1,415 (2.76%) | 41 in 1,289 (3.18%) | 76 in 4,794 (1.59%) | 1 in 3,940 (0.03%) | 56 (2.8%) |
| `surpluswidestrelief` | Guardrails | 4,325 in 28,687 (15.08%) | 185 in 1,947 (9.50%) | 0 in 1,825 (0.00%) | 16 in 1,719 (0.93%) | 42 in 1,596 (2.63%) | 54 in 1,489 (3.63%) | 56 in 1,389 (4.03%) | 95 in 5,501 (1.73%) | 1 in 6,222 (0.02%) | 48 (2.4%) |
| `surpluswidestrelief` | Guardrails, skip off | 4,541 in 28,687 (15.83%) | 196 in 1,947 (10.07%) | 0 in 1,825 (0.00%) | 34 in 1,719 (1.98%) | 62 in 1,596 (3.88%) | 65 in 1,489 (4.37%) | 56 in 1,389 (4.03%) | 119 in 5,501 (2.16%) | 11 in 6,123 (0.18%) | 87 (4.3%) |
| `health` | Guardrails | 1,017 in 38,376 (2.65%) | 23 in 1,948 (1.18%) | 0 in 1,835 (0.00%) | 12 in 1,728 (0.69%) | 21 in 1,627 (1.29%) | 26 in 1,529 (1.70%) | 28 in 1,424 (1.97%) | 61 in 5,622 (1.09%) | 13 in 7,225 (0.18%) | 32 (1.6%) |
| `health` | Guardrails, skip off | 2,335 in 38,376 (6.08%) | 50 in 1,948 (2.57%) | 0 in 1,835 (0.00%) | 31 in 1,728 (1.79%) | 46 in 1,627 (2.83%) | 50 in 1,529 (3.27%) | 47 in 1,424 (3.30%) | 106 in 5,616 (1.89%) | 22 in 7,201 (0.31%) | 72 (3.6%) |
| `healthss` | Guardrails | 2,137 in 35,502 (6.02%) | 115 in 1,931 (5.96%) | 0 in 1,835 (0.00%) | 18 in 1,717 (1.05%) | 35 in 1,576 (2.22%) | 40 in 1,471 (2.72%) | 41 in 1,364 (3.01%) | 131 in 5,356 (2.45%) | 16 in 6,254 (0.26%) | 35 (1.8%) |
| `healthss` | Guardrails, skip off | 3,142 in 35,502 (8.85%) | 143 in 1,931 (7.41%) | 0 in 1,835 (0.00%) | 32 in 1,717 (1.86%) | 48 in 1,576 (3.05%) | 58 in 1,471 (3.94%) | 48 in 1,364 (3.52%) | 161 in 5,356 (3.01%) | 30 in 6,254 (0.48%) | 69 (3.5%) |
| `healthgap` | Guardrails | 1,514 in 46,641 (3.25%) | 26 in 1,967 (1.32%) | 0 in 1,926 (0.00%) | 19 in 1,893 (1.00%) | 32 in 1,861 (1.72%) | 29 in 1,825 (1.59%) | 28 in 1,793 (1.56%) | 76 in 8,447 (0.90%) | 17 in 24,601 (0.07%) | 44 (2.2%) |
| `healthgap` | Guardrails, skip off | 2,999 in 46,558 (6.44%) | 50 in 1,937 (2.58%) | 0 in 1,901 (0.00%) | 22 in 1,865 (1.18%) | 51 in 1,827 (2.79%) | 43 in 1,780 (2.42%) | 39 in 1,746 (2.23%) | 121 in 8,134 (1.49%) | 24 in 21,581 (0.11%) | 66 (3.3%) |
| `healthline` | Guardrails | 1,121 in 38,376 (2.92%) | 21 in 1,948 (1.08%) | 0 in 1,835 (0.00%) | 12 in 1,728 (0.69%) | 22 in 1,627 (1.35%) | 26 in 1,529 (1.70%) | 24 in 1,424 (1.69%) | 61 in 5,622 (1.09%) | 14 in 7,229 (0.19%) | 33 (1.7%) |
| `healthline` | Guardrails, skip off | 2,375 in 38,376 (6.19%) | 44 in 1,948 (2.26%) | 0 in 1,835 (0.00%) | 31 in 1,728 (1.79%) | 46 in 1,627 (2.83%) | 50 in 1,529 (3.27%) | 48 in 1,424 (3.37%) | 104 in 5,616 (1.85%) | 21 in 7,206 (0.29%) | 72 (3.6%) |
| `surplus` | Guardrails | 1,085 in 28,687 (3.78%) | 58 in 1,947 (2.98%) | 0 in 1,825 (0.00%) | 8 in 1,719 (0.47%) | 31 in 1,596 (1.94%) | 26 in 1,489 (1.75%) | 24 in 1,389 (1.73%) | 102 in 5,501 (1.85%) | 26 in 6,232 (0.42%) | 38 (1.9%) |
| `surplus` | Guardrails, skip off | 2,170 in 28,687 (7.56%) | 97 in 1,947 (4.98%) | 0 in 1,825 (0.00%) | 33 in 1,719 (1.92%) | 47 in 1,596 (2.94%) | 50 in 1,489 (3.36%) | 45 in 1,389 (3.24%) | 143 in 5,501 (2.60%) | 27 in 6,232 (0.43%) | 79 (4.0%) |
| `inherited` | Guardrails | 354 in 28,687 (1.23%) | 22 in 1,947 (1.13%) | 0 in 1,825 (0.00%) | 14 in 1,719 (0.81%) | 16 in 1,596 (1.00%) | 18 in 1,489 (1.21%) | 24 in 1,389 (1.73%) | 36 in 5,501 (0.65%) | 7 in 6,232 (0.11%) | 30 (1.5%) |
| `inherited` | Guardrails, skip off | 1,424 in 28,687 (4.96%) | 61 in 1,947 (3.13%) | 0 in 1,825 (0.00%) | 31 in 1,719 (1.80%) | 47 in 1,596 (2.94%) | 44 in 1,489 (2.96%) | 38 in 1,389 (2.74%) | 93 in 5,500 (1.69%) | 22 in 6,232 (0.35%) | 75 (3.8%) |
| `mortgage` | Guardrails | 537 in 27,977 (1.92%) | 29 in 1,726 (1.68%) | 0 in 1,598 (0.00%) | 12 in 1,481 (0.81%) | 25 in 1,357 (1.84%) | 19 in 1,269 (1.50%) | 30 in 1,157 (2.59%) | 58 in 4,343 (1.34%) | 8 in 4,019 (0.20%) | 34 (1.7%) |
| `mortgage` | Guardrails, skip off | 1,580 in 27,648 (5.71%) | 82 in 1,649 (4.97%) | 0 in 1,521 (0.00%) | 27 in 1,416 (1.91%) | 46 in 1,290 (3.57%) | 45 in 1,190 (3.78%) | 52 in 1,096 (4.74%) | 137 in 3,985 (3.44%) | 22 in 3,391 (0.65%) | 64 (3.2%) |
| `homesale` | Guardrails | 421 in 28,687 (1.47%) | 14 in 1,947 (0.72%) | 0 in 1,825 (0.00%) | 16 in 1,719 (0.93%) | 19 in 1,596 (1.19%) | 16 in 1,488 (1.08%) | 7 in 1,388 (0.50%) | 28 in 5,499 (0.51%) | 7 in 6,227 (0.11%) | 35 (1.8%) |
| `homesale` | Guardrails, skip off | 1,364 in 28,684 (4.76%) | 61 in 1,946 (3.13%) | 0 in 1,824 (0.00%) | 31 in 1,718 (1.80%) | 37 in 1,595 (2.32%) | 36 in 1,488 (2.42%) | 39 in 1,388 (2.81%) | 98 in 5,495 (1.78%) | 21 in 6,216 (0.34%) | 64 (3.2%) |
| `date` | Guardrails | 10,981 in 186,365 (5.89%) | 545 in 14,160 (3.85%) | 0 in 13,779 (0.00%) | 517 in 13,094 (3.95%) | 649 in 12,483 (5.20%) | 645 in 11,836 (5.45%) | 547 in 11,019 (4.96%) | 1,836 in 43,461 (4.22%) | 675 in 54,616 (1.24%) | 1,036 (6.5%) |
| `date` | Guardrails, skip off | 18,171 in 186,100 (9.76%) | 896 in 14,096 (6.36%) | 0 in 13,711 (0.00%) | 740 in 13,025 (5.68%) | 907 in 12,398 (7.32%) | 827 in 11,751 (7.04%) | 769 in 10,933 (7.03%) | 2,547 in 43,049 (5.92%) | 923 in 53,699 (1.72%) | 1,412 (8.8%) |
| `date65` | Guardrails | 10,490 in 226,398 (4.63%) | 450 in 15,514 (2.90%) | 0 in 14,669 (0.00%) | 459 in 13,786 (3.33%) | 497 in 12,909 (3.85%) | 415 in 12,091 (3.43%) | 361 in 11,239 (3.21%) | 962 in 43,905 (2.19%) | 156 in 52,577 (0.30%) | 869 (5.4%) |
| `date65` | Guardrails, skip off | 21,881 in 226,397 (9.66%) | 901 in 15,510 (5.81%) | 0 in 14,666 (0.00%) | 740 in 13,780 (5.37%) | 768 in 12,899 (5.95%) | 670 in 12,080 (5.55%) | 585 in 11,227 (5.21%) | 1,593 in 43,844 (3.63%) | 248 in 52,265 (0.47%) | 1,306 (8.2%) |
| `dip` | Guardrails | 69,608 in 275,743 (25.24%) | 2,704 in 14,801 (18.27%) | 0 in 13,838 (0.00%) | 680 in 12,962 (5.25%) | 981 in 12,117 (8.10%) | 1,052 in 11,223 (9.37%) | 976 in 10,348 (9.43%) | 3,747 in 40,289 (9.30%) | 1,022 in 45,085 (2.27%) | 434 (2.7%) |
| `dip` | Guardrails, skip off | 75,440 in 275,388 (27.39%) | 2,878 in 14,750 (19.51%) | 0 in 13,801 (0.00%) | 789 in 12,928 (6.10%) | 1,047 in 12,077 (8.67%) | 1,123 in 11,188 (10.04%) | 1,042 in 10,316 (10.10%) | 3,907 in 40,110 (9.74%) | 1,063 in 44,792 (2.37%) | 557 (3.5%) |
| `datesplit` | Guardrails | 5,283 in 196,124 (2.69%) | 293 in 14,466 (2.03%) | 0 in 13,858 (0.00%) | 149 in 13,334 (1.12%) | 300 in 12,673 (2.37%) | 357 in 11,784 (3.03%) | 368 in 10,927 (3.37%) | 1,188 in 42,451 (2.80%) | 475 in 50,003 (0.95%) | 428 (2.7%) |
| `datesplit` | Guardrails, skip off | 11,271 in 195,922 (5.75%) | 539 in 14,403 (3.74%) | 0 in 13,789 (0.00%) | 258 in 13,251 (1.95%) | 493 in 12,591 (3.92%) | 548 in 11,702 (4.68%) | 501 in 10,840 (4.62%) | 1,725 in 41,905 (4.12%) | 624 in 48,886 (1.28%) | 690 (4.3%) |
| `daterepeat` | Guardrails | 55,872 in 244,818 (22.82%) | 2,417 in 14,766 (16.37%) | 0 in 13,794 (0.00%) | 718 in 12,936 (5.55%) | 1,048 in 12,067 (8.68%) | 1,107 in 11,165 (9.91%) | 1,078 in 10,304 (10.46%) | 4,005 in 40,089 (9.99%) | 1,145 in 44,854 (2.55%) | 421 (2.6%) |
| `daterepeat` | Guardrails, skip off | 61,409 in 244,587 (25.11%) | 2,612 in 14,736 (17.73%) | 0 in 13,768 (0.00%) | 824 in 12,907 (6.38%) | 1,094 in 12,044 (9.08%) | 1,151 in 11,127 (10.34%) | 1,113 in 10,267 (10.84%) | 4,093 in 39,950 (10.25%) | 1,169 in 44,562 (2.62%) | 545 (3.4%) |
| `datefixed` | Guardrails | 101,596 in 356,654 (28.49%) | 2,959 in 15,204 (19.46%) | 0 in 14,258 (0.00%) | 692 in 13,404 (5.16%) | 945 in 12,558 (7.53%) | 974 in 11,665 (8.35%) | 916 in 10,804 (8.48%) | 3,447 in 42,461 (8.12%) | 988 in 49,224 (2.01%) | 494 (3.1%) |
| `datefixed` | Guardrails, skip off | 109,654 in 356,527 (30.76%) | 3,105 in 15,187 (20.45%) | 0 in 14,243 (0.00%) | 808 in 13,388 (6.04%) | 1,041 in 12,547 (8.30%) | 1,070 in 11,652 (9.18%) | 982 in 10,788 (9.10%) | 3,712 in 42,391 (8.76%) | 1,040 in 49,120 (2.12%) | 686 (4.3%) |

| Seed | Year 0 | Year 1 | Year 2 | Year 3 | Year 4 | Year 5 | Year 6 | Year 7 | Year 8 | Year 9 | Year 10 | Fact 4 (median at fact 1’s year, survivor futures) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | 100.0% (1,944) | 100.0% (1,820) | 100.0% (1,713) | 100.0% (1,592) | 100.0% (1,485) | 100.0% (1,383) | 100.0% (1,290) | 100.0% (1,183) | 100.0% (1,081) | 100.0% (996) | 100.0% (914) | 100.0% (986) |
| `borderline` | 100.0% (1,880) | 100.0% (1,732) | 100.0% (1,616) | 100.0% (1,493) | 100.0% (1,385) | 100.0% (1,257) | 100.0% (1,144) | 100.0% (1,025) | 100.0% (924) | 100.0% (834) | 100.0% (730) | 100.0% (933) |
| `offtracktypical` | 100.0% (1,396) | 100.0% (1,281) | 100.0% (1,186) | 100.0% (1,093) | 100.0% (1,012) | 100.0% (923) | 100.0% (830) | 100.0% (738) | 100.0% (675) | 100.0% (603) | 100.0% (529) | 100.0% (986) |
| `failing` | — | — | — | — | — | — | — | — | — | — | — | 100.0% (990) |
| `budget` | 100.0% (1,924) | 100.0% (1,787) | 100.0% (1,662) | 100.0% (1,526) | 100.0% (1,419) | 100.0% (1,292) | 100.0% (1,186) | 100.0% (1,066) | 100.0% (957) | 100.0% (856) | 100.0% (750) | 100.0% (933) |
| `surpluswidestrelief` | 104.3% (1,947) | 103.9% (1,825) | 103.9% (1,719) | 104.7% (1,596) | 104.3% (1,489) | 105.7% (1,389) | 106.2% (1,294) | 104.5% (1,189) | 102.4% (1,090) | 100.5% (1,005) | 100.0% (923) | 100.0% (986) |
| `health` | 100.0% (1,943) | 100.0% (1,831) | 100.0% (1,726) | 100.0% (1,625) | 100.0% (1,525) | 100.0% (1,418) | 100.0% (1,318) | 100.0% (1,206) | 100.0% (1,107) | 100.0% (1,025) | 100.0% (942) | 100.0% (1,030) |
| `healthss` | 107.8% (1,931) | 107.7% (1,835) | 109.0% (1,717) | 108.8% (1,576) | 107.9% (1,471) | 108.9% (1,364) | 107.9% (1,260) | 108.1% (1,179) | 110.4% (1,074) | 110.4% (964) | 110.8% (879) | 112.0% (949) |
| `healthgap` | 100.0% (1,897) | 100.0% (1,853) | 100.0% (1,815) | 100.0% (1,782) | 100.0% (1,744) | 100.0% (1,704) | 100.0% (1,656) | 100.0% (1,619) | 100.0% (1,582) | 100.0% (1,542) | 100.0% (1,500) | 100.0% (1,296) |
| `healthline` | 100.0% (1,943) | 100.0% (1,831) | 100.0% (1,726) | 100.0% (1,625) | 100.0% (1,524) | 100.0% (1,418) | 100.0% (1,318) | 100.0% (1,205) | 100.0% (1,108) | 100.0% (1,025) | 100.0% (943) | 100.0% (1,030) |
| `surplus` | 105.1% (1,947) | 105.3% (1,825) | 105.7% (1,719) | 106.8% (1,596) | 107.1% (1,489) | 109.3% (1,389) | 110.8% (1,294) | 109.7% (1,189) | 108.9% (1,090) | 109.4% (1,005) | 110.2% (923) | 112.3% (986) |
| `inherited` | 101.6% (1,947) | 101.5% (1,825) | 101.9% (1,719) | 102.2% (1,596) | 103.0% (1,489) | 104.0% (1,389) | 105.6% (1,294) | 104.2% (1,189) | 103.5% (1,090) | 103.8% (1,005) | 103.0% (923) | 106.1% (986) |
| `mortgage` | 100.0% (1,713) | 100.0% (1,594) | 100.0% (1,491) | 100.0% (1,379) | 100.0% (1,279) | 100.0% (1,186) | 100.0% (1,082) | 100.0% (978) | 100.0% (891) | 100.0% (795) | 100.0% (709) | 100.0% (986) |
| `homesale` | 102.1% (1,947) | 102.1% (1,824) | 102.6% (1,719) | 103.9% (1,596) | 105.3% (1,489) | 106.5% (1,389) | 107.2% (1,294) | 105.8% (1,189) | 106.8% (1,090) | 104.4% (1,004) | 103.8% (923) | 105.8% (986) |
| `date` | 100.0% (14,484) | 100.0% (13,811) | 100.0% (13,139) | 100.0% (12,502) | 100.0% (11,615) | 100.0% (10,808) | 100.0% (10,045) | 100.0% (9,227) | 100.0% (8,498) | 100.0% (7,765) | 100.0% (7,071) | 100.0% (7,510) |
| `date65` | 100.9% (15,470) | 100.9% (14,625) | 101.2% (13,739) | 101.3% (12,857) | 101.7% (12,034) | 102.9% (11,179) | 101.8% (10,282) | 102.1% (9,490) | 102.2% (8,690) | 102.4% (7,920) | 102.3% (7,179) | 102.9% (7,910) |
| `dip` | 100.0% (14,884) | 100.0% (13,926) | 100.0% (13,049) | 100.0% (12,194) | 100.0% (11,305) | 100.0% (10,430) | 100.0% (9,624) | 100.0% (8,875) | 100.0% (8,121) | 100.0% (7,378) | 100.0% (6,650) | 100.0% (7,638) |
| `datesplit` | 100.0% (14,746) | 100.0% (14,161) | 100.0% (13,455) | 100.0% (12,562) | 100.0% (11,656) | 100.0% (10,812) | 100.0% (9,940) | 100.0% (9,141) | 100.0% (8,332) | 100.0% (7,584) | 100.0% (6,907) | 100.0% (7,573) |
| `daterepeat` | 100.0% (14,862) | 100.0% (13,898) | 100.0% (13,029) | 100.0% (12,166) | 100.0% (11,255) | 100.0% (10,393) | 100.0% (9,586) | 100.0% (8,836) | 100.0% (8,076) | 100.0% (7,358) | 100.0% (6,627) | 100.0% (7,638) |
| `datefixed` | 100.0% (15,229) | 100.0% (14,280) | 100.0% (13,418) | 100.0% (12,574) | 100.0% (11,675) | 100.2% (10,815) | 100.0% (10,030) | 100.0% (9,261) | 100.0% (8,495) | 100.1% (7,753) | 101.6% (6,999) | 100.0% (7,638) |

Seconds per seed: retired 4, borderline 4, offtracktypical 3, failing 1, budget 5, surpluswidestrelief 6, health 8, healthss 8, healthgap 32, healthline 27, surplus 4, inherited 6, mortgage 4, homesale 6, date 46, date65 35, dip 76, datesplit 60, daterepeat 66, datefixed 128

### Which way each flip pushes the rule’s count

Each cell is the change in the share of futures that last under the rule, in points, against the shipped reading at the defaults; a changed "of 10" is named in bold. Fingerprint the same as the shipped run is marked "no move".

#### Guardrails

| Seed | Shipped: lasting (of 10) | R5b: one starting rate for the plan (the steady future’s), typed | R5c: a skipped raise made up after the next year that skips nothing | R5d: RightCapital’s literal rate (a conversion’s amount and a required withdrawal moved to the brokerage account counted) | R5d: premiums and a conversion’s tax left out of the rate | R5e: the start year’s living spending, level (the year’s need moves with it) | R5e: the start year’s living spending and cuttable dollars only (the year’s need as entered) | R5f: no restart at the first death | R5f: the multiplier back to 1 at the first death | R5g: the second person’s age | R5g: the living person’s age (the second person’s once the first has died) | R5i: the skip sized by the market’s inflation figure | R5j: a cut or a raise that year wins over the skip | R5l: the multiplier keeps counting down after a year at the essentials | R5m: a rail fires once per crossing |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `retired` | 99.05% (9) | no move | -3.95 | -2.65 | -1.05 | -11.20 | +0.30 | -0.10 | -1.60 | +0.15 | +0.05 | +0.40 | -0.25 | 0 | +0.35 |
| `borderline` | 89.95% (9) | no move | -12.40 **9 to 8 of 10** | +0.10 | -2.20 | -18.60 **9 to 7 of 10** | +3.15 | +0.30 | -5.30 | -0.55 | 0 | +1.60 | -0.35 | 0 | -0.05 |
| `offtracktypical` | 29.30% (3) | no move | -6.35 **3 to 2 of 10** | 0 | -2.20 | -14.75 **3 to 2 of 10** | +2.25 | -3.30 | +0.35 | +0.05 | +0.10 | +0.80 | -0.65 | 0 | +5.70 **3 to 4 of 10** |
| `failing` | 0.00% (0) | no move | no move | no move | no move | no move | no move | no move | no move | no move | no move | no move | no move | no move | no move |
| `budget` | 89.45% (9) | no move | -10.05 **9 to 8 of 10** | +0.05 | -1.45 | -7.75 **9 to 8 of 10** | +2.15 | +0.15 | -5.00 **9 to 8 of 10** | -0.25 | 0 | +0.70 | -0.15 | 0 | +0.05 |
| `surpluswidestrelief` | 99.80% (9) | no move | -1.00 | +0.05 | +0.20 | -5.50 | +0.05 | +0.20 | -0.05 | 0 | 0 | +0.10 | 0 | 0 | +0.20 |
| `health` | 99.90% (9) | no move | -0.40 | -0.25 | -0.10 | -0.60 | -0.05 | 0 | -0.15 | +0.05 | 0 | 0 | 0 | 0 | +0.10 |
| `healthss` | 100.00% (9) | no move | 0 | 0 | 0 | 0 | 0 | 0 | 0 | no move | no move | 0 | 0 | 0 | 0 |
| `healthgap` | 82.80% (8) | no move | -16.75 **8 to 7 of 10** | -3.75 | -0.05 | -24.95 **8 to 6 of 10** | +3.20 **8 to 9 of 10** | -1.05 | -6.00 | +2.50 **8 to 9 of 10** | +1.90 **8 to 9 of 10** | +2.70 **8 to 9 of 10** | -1.20 | 0 | +4.00 **8 to 9 of 10** |
| `healthline` | 99.90% (9) | no move | -0.30 | -0.15 | -0.05 | -0.50 | -0.05 | 0 | -0.15 | +0.05 | 0 | +0.05 | 0 | 0 | +0.10 |
| `surplus` | 100.00% (9) | no move | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `inherited` | 100.00% (9) | no move | -0.10 | 0 | 0 | -0.05 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `mortgage` | 51.60% (5) | no move | -8.55 **5 to 4 of 10** | -0.35 | -1.90 | -20.65 **5 to 3 of 10** | +2.15 | -3.80 | +0.25 | -0.40 | +0.05 | +1.65 | -1.15 | 0 | +8.25 **5 to 6 of 10** |
| `homesale` | 99.90% (9) | no move | -0.35 | -0.70 | +0.05 | -1.05 | -0.05 | -0.05 | -0.20 | 0 | 0 | 0 | -0.05 | 0 | +0.10 |
| `date` | 95.57% (9) | +3.39 | -1.99 | +0.11 | -1.01 | -4.12 | +1.06 | +0.16 | -1.48 | -0.29 | -0.03 | +0.44 | -0.11 | 0 | -0.37 |
| `date65` | 99.72% (9) | no move | -0.76 | -0.33 | -0.33 | -2.01 | +0.12 | -0.01 | -0.96 | +0.04 | +0.01 | +0.08 | 0 | 0 | +0.02 |
| `dip` | 88.44% (9) | +1.86 | -0.90 | -0.43 | +0.52 | -7.61 **9 to 8 of 10** | +6.03 | -0.13 | +0.19 | no move | no move | +0.10 | -0.11 | +0.06 | +0.50 |
| `datesplit` | 93.09% (9) | +3.42 | -2.49 | +0.10 | -0.60 | -2.39 | +0.72 | +0.10 | -1.44 | -0.02 | 0 | +0.58 | -0.05 | 0 | -0.06 |
| `daterepeat` | 87.55% (9) | +1.91 | -0.96 | -0.45 | +0.69 | -37.39 **9 to 5 of 10** | +7.55 | -0.16 | +0.24 | no move | no move | +0.07 | -0.10 | +0.10 | +0.58 |
| `datefixed` | 95.70% (9) | no move | -0.34 | 0 | -0.16 | -31.28 **9 to 6 of 10** | +1.16 | +0.01 | 0 | no move | no move | -0.01 | -0.07 | +0.01 | -0.03 |

#### Floor and Ceiling

| Seed | Shipped: lasting (of 10) | R5e: the start year’s living spending, level (the year’s need moves with it) | R5e: the start year’s living spending and cuttable dollars only (the year’s need as entered) |
|---|---|---|---|
| `retired` | 97.80% (9) | -10.10 | +0.60 |
| `borderline` | 77.65% (8) | -18.10 **8 to 6 of 10** | +1.15 |
| `offtracktypical` | 31.35% (3) | -13.40 **3 to 2 of 10** | +0.25 |
| `failing` | 0.00% (0) | no move | no move |
| `budget` | 80.40% (8) | -9.00 **8 to 7 of 10** | +0.50 |
| `surpluswidestrelief` | 99.50% (9) | -11.35 | 0 |
| `health` | 98.55% (9) | -2.75 | +0.35 |
| `healthss` | 100.00% (9) | 0 | 0 |
| `healthgap` | 69.10% (7) | -17.20 **7 to 5 of 10** | +1.80 |
| `healthline` | 98.55% (9) | -2.50 | +0.35 |
| `surplus` | 100.00% (9) | 0 | 0 |
| `inherited` | 99.95% (9) | -0.70 | 0 |
| `mortgage` | 54.30% (5) | -16.90 **5 to 4 of 10** | +0.80 **5 to 6 of 10** |
| `homesale` | 99.75% (9) | -2.65 | +0.10 |
| `date` | 91.79% (9) | -4.59 | +0.57 |
| `date65` | 97.52% (9) | -4.11 | +0.56 |
| `dip` | 89.57% (9) | -40.25 **9 to 5 of 10** | +5.29 |
| `datesplit` | 90.41% (9) | -2.97 | +0.31 |
| `daterepeat` | 88.86% (9) | -57.50 **9 to 3 of 10** | +5.13 |
| `datefixed` | 95.94% (9) | -81.85 **9 to 1 of 10** | +1.02 |

### The tilt arm: cuts and raises with the steady-market savings grown at the blend’s own middle growth

| Seed | Rule | Futures with a cut: shipped / arm (change, share of all futures) | Futures with a raise: shipped / arm (change, share) | Cuts / raises, events that changed spending: shipped / arm | Lasting: shipped / arm |
|---|---|---|---|---|---|
| `retired` | Guardrails | 282 / 366 (+84, +4.20 points) | 1,438 / 1,352 (-86, -4.30 points) | 301 / 2,849 against 397 / 2,543 | 99.05% / 99.40% |
| `retired` | Guardrails, skip off | 1,153 / 1,230 (+77, +3.85 points) | 1,199 / 1,151 (-48, -2.40 points) | 1,641 / 2,229 against 1,829 / 2,034 | 95.45% / 96.30% |
| `retired` | Floor and Ceiling (at the lower bound; above the plan) | 1,125 / 1,260 (+135, +6.75 points) | 1,461 / 1,481 (+20, +1.00 points) | — | 97.80% / 97.85% |
| `borderline` | Guardrails | 289 / 365 (+76, +3.80 points) | 326 / 327 (+1, +0.05 points) | 310 / 449 against 402 / 450 | 89.95% / 91.10% |
| `borderline` | Guardrails, skip off | 866 / 952 (+86, +4.30 points) | 268 / 269 (+1, +0.05 points) | 1,262 / 359 against 1,452 / 361 | 77.70% / 79.50% |
| `borderline` | Floor and Ceiling (at the lower bound; above the plan) | 1,016 / 1,119 (+103, +5.15 points) | 1,326 / 1,330 (+4, +0.20 points) | — | 77.65% / 80.65% |
| `offtracktypical` | Guardrails | 568 / 668 (+100, +5.00 points) | 1,071 / 1,047 (-24, -1.20 points) | 702 / 2,130 against 845 / 2,062 | 29.30% / 31.20% |
| `offtracktypical` | Guardrails, skip off | 1,131 / 1,215 (+84, +4.20 points) | 879 / 872 (-7, -0.35 points) | 2,053 / 1,667 against 2,281 / 1,621 | 22.80% / 24.80% |
| `offtracktypical` | Floor and Ceiling (at the lower bound; above the plan) | 947 / 1,054 (+107, +5.35 points) | 778 / 782 (+4, +0.20 points) | — | 31.35% / 32.15% |
| `failing` | Guardrails | 0 / 0 (+0, 0 points) | 0 / 0 (+0, 0 points) | 0 / 0 against 0 / 0 | 0.00% / 0.00% |
| `failing` | Guardrails, skip off | 0 / 0 (+0, 0 points) | 0 / 0 (+0, 0 points) | 0 / 0 against 0 / 0 | 0.00% / 0.00% |
| `failing` | Floor and Ceiling (at the lower bound; above the plan) | 0 / 0 (+0, 0 points) | 0 / 0 (+0, 0 points) | — | 0.00% / 0.00% |
| `budget` | Guardrails | 321 / 399 (+78, +3.90 points) | 354 / 356 (+2, +0.10 points) | 360 / 489 against 458 / 493 | 89.45% / 90.10% |
| `budget` | Guardrails, skip off | 868 / 955 (+87, +4.35 points) | 300 / 301 (+1, +0.05 points) | 1,295 / 402 against 1,496 / 404 | 79.55% / 81.20% |
| `budget` | Floor and Ceiling (at the lower bound; above the plan) | 1,053 / 1,147 (+94, +4.70 points) | 1,424 / 1,437 (+13, +0.65 points) | — | 80.40% / 82.55% |
| `surpluswidestrelief` | Guardrails | 1,198 / 1,251 (+53, +2.65 points) | 785 / 724 (-61, -3.05 points) | 4,928 / 1,763 against 5,476 / 1,598 | 99.80% / 99.85% |
| `surpluswidestrelief` | Guardrails, skip off | 1,392 / 1,434 (+42, +2.10 points) | 727 / 668 (-59, -2.95 points) | 5,264 / 1,650 against 5,782 / 1,495 | 98.45% / 98.70% |
| `surpluswidestrelief` | Floor and Ceiling (at the lower bound; above the plan) | 1,236 / 1,352 (+116, +5.80 points) | 1,811 / 1,774 (-37, -1.85 points) | — | 99.50% / 99.75% |
| `health` | Guardrails | 795 / 897 (+102, +5.10 points) | 1,730 / 1,664 (-66, -3.30 points) | 1,215 / 5,288 against 1,441 / 4,705 | 99.90% / 99.95% |
| `health` | Guardrails, skip off | 1,279 / 1,369 (+90, +4.50 points) | 1,516 / 1,457 (-59, -2.95 points) | 2,732 / 4,197 against 3,068 / 3,779 | 99.50% / 99.75% |
| `health` | Floor and Ceiling (at the lower bound; above the plan) | 1,189 / 1,289 (+100, +5.00 points) | 1,578 / 1,591 (+13, +0.65 points) | — | 98.55% / 98.55% |
| `healthss` | Guardrails | 647 / 767 (+120, +6.00 points) | 1,403 / 1,323 (-80, -4.00 points) | 2,245 / 2,764 against 2,748 / 2,534 | 100.00% / 100.00% |
| `healthss` | Guardrails, skip off | 1,228 / 1,308 (+80, +4.00 points) | 1,200 / 1,139 (-61, -3.05 points) | 3,698 / 2,211 against 4,290 / 2,029 | 100.00% / 100.00% |
| `healthss` | Floor and Ceiling (at the lower bound; above the plan) | 1,270 / 1,369 (+99, +4.95 points) | 1,830 / 1,784 (-46, -2.30 points) | — | 100.00% / 100.00% |
| `healthgap` | Guardrails | 888 / 992 (+104, +5.20 points) | 1,473 / 1,427 (-46, -2.30 points) | 1,621 / 5,358 against 1,941 / 5,101 | 82.80% / 87.25% |
| `healthgap` | Guardrails, skip off | 1,266 / 1,344 (+78, +3.90 points) | 1,299 / 1,270 (-29, -1.45 points) | 3,246 / 4,311 against 3,682 / 4,137 | 65.15% / 72.40% |
| `healthgap` | Floor and Ceiling (at the lower bound; above the plan) | 1,169 / 1,299 (+130, +6.50 points) | 1,446 / 1,462 (+16, +0.80 points) | — | 69.10% / 73.00% |
| `healthline` | Guardrails | 799 / 903 (+104, +5.20 points) | 1,742 / 1,678 (-64, -3.20 points) | 1,309 / 5,358 against 1,534 / 4,792 | 99.90% / 99.95% |
| `healthline` | Guardrails, skip off | 1,267 / 1,359 (+92, +4.60 points) | 1,523 / 1,456 (-67, -3.35 points) | 2,764 / 4,209 against 3,091 / 3,788 | 99.55% / 99.75% |
| `healthline` | Floor and Ceiling (at the lower bound; above the plan) | 1,204 / 1,302 (+98, +4.90 points) | 1,600 / 1,611 (+11, +0.55 points) | — | 98.55% / 98.55% |
| `surplus` | Guardrails | 655 / 759 (+104, +5.20 points) | 1,553 / 1,461 (-92, -4.60 points) | 1,286 / 3,319 against 1,546 / 2,992 | 100.00% / 100.00% |
| `surplus` | Guardrails, skip off | 1,172 / 1,252 (+80, +4.00 points) | 1,401 / 1,367 (-34, -1.70 points) | 2,614 / 2,996 against 2,957 / 2,771 | 100.00% / 100.00% |
| `surplus` | Floor and Ceiling (at the lower bound; above the plan) | 1,223 / 1,342 (+119, +5.95 points) | 1,821 / 1,777 (-44, -2.20 points) | — | 100.00% / 100.00% |
| `inherited` | Guardrails | 434 / 529 (+95, +4.75 points) | 1,455 / 1,384 (-71, -3.55 points) | 503 / 2,981 against 626 / 2,693 | 100.00% / 100.00% |
| `inherited` | Guardrails, skip off | 1,172 / 1,249 (+77, +3.85 points) | 1,240 / 1,189 (-51, -2.55 points) | 1,815 / 2,409 against 2,001 / 2,177 | 99.95% / 100.00% |
| `inherited` | Floor and Ceiling (at the lower bound; above the plan) | 1,203 / 1,339 (+136, +6.80 points) | 1,760 / 1,744 (-16, -0.80 points) | — | 99.95% / 99.95% |
| `mortgage` | Guardrails | 573 / 661 (+88, +4.40 points) | 1,320 / 1,249 (-71, -3.55 points) | 736 / 3,262 against 871 / 2,964 | 51.60% / 56.70% |
| `mortgage` | Guardrails, skip off | 1,121 / 1,203 (+82, +4.10 points) | 1,107 / 1,056 (-51, -2.55 points) | 2,042 / 2,517 against 2,283 / 2,312 | 42.90% / 46.80% |
| `mortgage` | Floor and Ceiling (at the lower bound; above the plan) | 1,013 / 1,122 (+109, +5.45 points) | 916 / 920 (+4, +0.20 points) | — | 54.30% / 56.55% |
| `homesale` | Guardrails | 462 / 536 (+74, +3.70 points) | 1,542 / 1,488 (-54, -2.70 points) | 546 / 3,026 against 644 / 2,774 | 99.90% / 99.90% |
| `homesale` | Guardrails, skip off | 1,111 / 1,199 (+88, +4.40 points) | 1,275 / 1,227 (-48, -2.40 points) | 1,740 / 2,332 against 1,950 / 2,164 | 99.55% / 99.60% |
| `homesale` | Floor and Ceiling (at the lower bound; above the plan) | 1,222 / 1,343 (+121, +6.05 points) | 1,801 / 1,756 (-45, -2.25 points) | — | 99.75% / 99.75% |
| `date` | Guardrails | 9,100 / 9,140 (+40, +0.25 points) | 10,646 / 10,637 (-9, -0.06 points) | 16,356 / 22,767 against 16,476 / 22,738 | 95.57% / 95.57% |
| `date` | Guardrails, skip off | 11,240 / 11,271 (+31, +0.19 points) | 10,059 / 10,059 (+0, 0 points) | 26,022 / 20,673 against 26,162 / 20,669 | 93.56% / 93.59% |
| `date` | Floor and Ceiling (at the lower bound; above the plan) | 11,386 / 11,421 (+35, +0.22 points) | 13,564 / 13,550 (-14, -0.09 points) | — | 91.79% / 91.82% |
| `date65` | Guardrails | 8,983 / 9,027 (+44, +0.27 points) | 13,088 / 13,068 (-20, -0.13 points) | 13,887 / 37,808 against 13,973 / 37,658 | 99.72% / 99.73% |
| `date65` | Guardrails, skip off | 12,319 / 12,344 (+25, +0.16 points) | 12,401 / 12,401 (+0, 0 points) | 27,902 / 34,040 against 28,039 / 33,946 | 98.96% / 98.97% |
| `date65` | Floor and Ceiling (at the lower bound; above the plan) | 11,719 / 11,754 (+35, +0.22 points) | 13,887 / 13,874 (-13, -0.08 points) | — | 97.52% / 97.52% |
| `dip` | Guardrails | 7,304 / 7,325 (+21, +0.13 points) | 10,051 / 9,996 (-55, -0.34 points) | 9,708 / 37,949 against 9,722 / 37,556 | 88.44% / 88.48% |
| `dip` | Guardrails, skip off | 9,342 / 9,340 (-2, -0.01 points) | 9,881 / 9,828 (-53, -0.33 points) | 14,011 / 35,024 against 14,016 / 34,659 | 87.77% / 87.84% |
| `dip` | Floor and Ceiling (at the lower bound; above the plan) | 11,594 / 11,663 (+69, +0.43 points) | 11,570 / 11,554 (-16, -0.10 points) | — | 89.57% / 89.57% |
| `datesplit` | Guardrails | 5,520 / 6,227 (+707, +4.42 points) | 6,775 / 6,778 (+3, +0.02 points) | 8,147 / 11,451 against 9,547 / 11,390 | 93.09% / 93.29% |
| `datesplit` | Guardrails, skip off | 8,644 / 9,205 (+561, +3.51 points) | 6,109 / 6,125 (+16, +0.10 points) | 16,287 / 10,062 against 18,106 / 10,018 | 90.69% / 91.17% |
| `datesplit` | Floor and Ceiling (at the lower bound; above the plan) | 9,690 / 10,374 (+684, +4.28 points) | 13,251 / 13,179 (-72, -0.45 points) | — | 90.41% / 90.76% |
| `daterepeat` | Guardrails | 6,637 / 6,659 (+22, +0.14 points) | 9,807 / 9,740 (-67, -0.42 points) | 7,994 / 33,479 against 8,021 / 33,144 | 87.55% / 87.57% |
| `daterepeat` | Guardrails, skip off | 9,172 / 9,162 (-10, -0.06 points) | 9,703 / 9,631 (-72, -0.45 points) | 12,609 / 31,677 against 12,613 / 31,369 | 87.00% / 86.99% |
| `daterepeat` | Floor and Ceiling (at the lower bound; above the plan) | 11,555 / 11,606 (+51, +0.32 points) | 11,710 / 11,695 (-15, -0.09 points) | — | 88.86% / 88.86% |
| `datefixed` | Guardrails | 7,534 / 7,567 (+33, +0.21 points) | 10,829 / 10,777 (-52, -0.33 points) | 10,250 / 56,254 against 10,312 / 55,677 | 95.70% / 95.71% |
| `datefixed` | Guardrails, skip off | 10,299 / 10,313 (+14, +0.09 points) | 10,758 / 10,709 (-49, -0.31 points) | 17,056 / 51,658 against 17,079 / 51,133 | 95.44% / 95.44% |
| `datefixed` | Floor and Ceiling (at the lower bound; above the plan) | 12,020 / 12,065 (+45, +0.28 points) | 12,742 / 12,726 (-16, -0.10 points) | — | 95.94% / 95.94% |
