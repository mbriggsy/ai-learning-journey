---
title: Spending that reacts to the markets — what the plan as entered shows, measured before any rule code exists
doc-type: decision
status: U12 measured (2026-12-10); the rails' council ruled on this record the same day (wf_f98b61fa-4b1, the plan's R5p, R5r and KTD4); U4's tables join it later
created: 2026-12-10
derives-from: [docs/plans/features/reacting-spending-build-spec.md, docs/research/rightcapital-spending-strategies.md]
sources: [scripts/measure-spending-rule.ts, src/engine/simulate.ts, src/engine/sequencing.ts, src/engine/priceIndex.ts, src/ui/screens/retirement/analysisRuns.ts, src/intake/intakeMap.ts, src/engine/dateSearch.ts]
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

