# A plan's first year keeps the months before Medicare (built 2026-12-24)

A plan moved into the year someone turns 65 was priced on Medicare for all of that year. Any later year was already split at the birthday
month. Now the first one is too, where B9 holds what those months cost. A priced change: a ledger row (reach `first-year-65`) and a solver
version. No saved shape, and no new owed fact.

## The rule
A person who is 65 in the plan's first year, with a birth month from February on, has that year split where one of these holds:
- **Priced** (`marketplaceFigures.pricedAt65`). A plan off the marketplace: its price is in. The marketplace: both figures hold them. COBRA: both
  of those, since a part year takes the dearer. Cover of their own while the other works: also the two facts their discount turns on.
- **At work** (`intakeMap.firstYearCoverOf`): he has said the plan at work covers them, so the months cost $0 while it lasts.

A marketplace figure holds them where it was typed for an earlier year, is B9's own, or is marked (below). A price typed for the plan's own
year was asked for "everyone still under 65 at the end of" it, and does not. Else the year stays whole, to the bit, and Health Care says so.

## In the code
- `OverlayParams.medicareMidFirstYear` is the one run key; `turning65.partYearsFor` requires it of every caller. Nobody working: intake writes it.
  Someone working: `healthcareStreams.buildHealthcareStreams` settles it at each tested stop, since stopping now ends the cover at work.
- **Three sets of people, never one.** The run's price is for whoever it prices (`onRunQuote`). A box, a card and a kept price are for whoever the
  drawer asks about (`onAskedQuote`, `cardPrices`). A typed price is for the people of the year it was typed for. The age curve takes one to another.
- **The mark:** `marketplaceQuoteYear` at the plan's OWN year says the prices were asked for the one of 65 too. The drawer decides it from the form
  as saved, because one Save can change a plan and a price together. Every other reader takes it as today's price.
- **The next move:** `planMove.movedToYear`, the one mover, first takes the one of 65 out of a marked price (`withoutTurned65`). After it nothing
  saved tells such a price from an unmarked one, so the notes about that year's prices quote no figure as his.
- With nobody under 65 and only cover at work, the two lists are explicit zeros: an absent price would be refused, and must be.

## Proof
`src/intake/__tests__/turning65FirstYear.test.ts`: the moved plan's first year is the unmoved plan's second; four cases by hand from 45 CFR 147.102's
curve, KFF's benchmark and Part B's 2027 premium.

## Measured (made-up couples moved to 2027, a December birthday, 16,000 futures)
| | Odds before | after | 2027 premiums before | after |
|---|---|---|---|---|
| Retired, full price | 95.00% | 94.93% | $16,139 | $21,740 |
| Retired, with the discount | 99.65% | 99.66% | $12,063 | $7,924 |
| One still working (cover of their own) | 85.91% at the date | 85.81% | the date does not move: 2035 | |

## Known leans
- A price typed for the plan's own year BEFORE the birth month was in keeps the year whole. The way out is to empty both boxes, save, and
  enter one quote for the two of them. Health Care says the year is whole, not how to change it.
- A plan begun in that year with nobody under 65 has no health card, so it can hold no price.
- COBRA after a move takes the dearer price for one more part year, as any moved COBRA does.
