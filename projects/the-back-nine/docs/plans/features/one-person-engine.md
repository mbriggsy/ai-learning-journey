# Planning on, for the one of a couple who is left: Part 1, the engine

**Built 2026-12-24** (`lane-oneperson`, Part 1). No screen, no saved shape and no intake: nothing in the app writes the key yet. Part 2 is the mark on Family, the pages and the words.

## What it does
A run of ONE person can carry the other's Social Security record beside it (`SimulationParams.lateSpouse`, `src/shared/model.ts`; the code is `src/engine/lateSpouse.ts`). `params.people` stays one person everywhere, so filing, headcounts, ages and lifespans are one person's with no code. Absent key: every run is what it was, to the bit.

| Field | Meaning |
|---|---|
| `pia` | Their full benefit, a year, in today's dollars |
| `startedAge?` | The whole age their own benefit started, 62 to 70. ABSENT: they never started it |
| `birthYear`, `birthMonth?` | As on a person |
| `passedYear` | The calendar year they passed, no later than the plan's first |
| `survivorStartAge?` | The age the one left starts the survivor benefit. ABSENT: the first age allowed |

It moves three things:
1. **Social Security.** The couple's own rules (`survivorYearBenefit`, `earningsTestSchedule`) are called with the pair `withLateSpouse` builds. No rule is copied. Never pass that pair as the run's own people: a second person makes `cashTermsForYear` take the survivor share off the spending.
2. **Medicare's look-back** (`Household.jointReturnThrough`). A year before the plan, up to the year of the passing, was a joint return, so it meets the couple's lines. `overlay.filing` must stay `'single'`, and `validateParams` holds it: the solver's frames read it as entered.
3. **A home sale** (`homeSaleDeathOffsets`). One dated by the year after the passing leaves out $500,000. A later one leaves out $250,000.

**Never started.** The engine works out the record: the full benefit for a passing before full retirement age, else the credits up to the whole age reached by that January, 70 at most. Never a planned age.

**A named start age.** Nothing on that record before it, and its own reduction from then on, flat. With the birth month in, it starts at the birthday month; the blank rule starts in January, so naming the same age is not the same figure. ⚑ Never pick it by a search that reads one future's lifespan.

**A passing in the plan's own first year** pays nothing on that record until the next January, as in a couple's run. The month isn't known, and a whole year of it would count months before the passing.

## What Part 2 has to know
- The figures on the run are one person's already: hand over the stepped-down spending, half of a past loss, both people's accounts as one, the one left as the HSA's owner, and the income that is left.
- A Social Security cut (the stress and the plan's own) edits each person's `pia`. It must cut `lateSpouse.pia` too, or the cut skips the survivor benefit.
- The working-year picture names the start of the survivor benefit with the code it has (`claim`, `claimFullYear`). It can have words of its own.
- `validateParams` refuses a record for a birth before 1943 that waited past full retirement age: B9 doesn't hold that credit. The page owes that household a reason.
- **Rosy, small:** a home sold when care begins, by the year after the passing, leaves out $500,000 even where the late one had been in care for four years or more. Both people's care cards are in the saved plan, so Part 2 can hand the sale over as `singleOnly`.

## Left on the cautious side
- The passing's own year, above, and that year's tax: one person's rates, so its Medicare bill two years on meets one person's lines.
- Never started, and passed after full retirement age: the credits stop at the whole age reached by that January, so up to about 23 months of them are lost.
- A full retirement age that is not a whole year (births in 1938 to 1942 and 1955 to 1959), never started, passed before it or up to the year after: the limit for an early start is applied too, up to 5.6% low for a late survivor start. With the credits above, about 13% low in the case measured (born January 1957, passed late in 2024). A couple's run has the same limit.
- A survivor benefit named to start in the year of full retirement age, birth month blank, still at work: the pay test may hold back most of it at high pay, as it reads the benefit as begun at 60 (`earningsTest.ts`, not changed here). With the birth month in it holds none from that month.

## How it was proven
`src/engine/__tests__/lateSpouse.test.ts`: figures worked by hand from the statutes and regulations (SSA's own site could not be reached, so POMS was not opened); the tail, where a one-person run agrees with the later years of a couple's own run, to float dust in one price frame and scaled by the price path in another; and the pay test held to a couple's, year by year, with and without birth months.
