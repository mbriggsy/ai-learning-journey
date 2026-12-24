# Health costs for each of you (built 2026-12-23, lane H)

Retirement → Health Care → **Each of you** shows what each person pays in health premiums: by age (before 65, 65 to 79, 80 and
later), year by year, and over their life. It is the money the run already charged, split by person. No answer moved, and nothing
new is saved.

## The split (`premiumsByPerson`, `src/engine/healthOverlay.ts`)
- **Part B and the income surcharge** are the same for each person the engine enrolled that year.
- **Premiums beyond Part B** are each person's own figure, never a count times an average.
- **The marketplace premium, after the discount,** follows the price's own build: the living people under 65 share it by their age
  factors that year, at their ages on January 1 (`marketplaceAge`, the age the law prices). The quote, its growth and the first year's ages are common to both, so they cancel. In a state that does not
  follow the federal age curve the split is an estimate, and the page says so.
- **Who is covered how is the engine's word** (`cover`: marketplace, medicare or none), never read off an age.
- **A death before 65 can't happen in a run:** the mortality table starts at 65 (`longevity.ts`). The price is built from ages alone,
  so it would still hold the person who died. If the table ever gains earlier deaths, the survivor carries that whole charge here,
  and the charge itself (two people's price for one) becomes a fault to fix in `escalateQuote`.

## Where the figures ride
- `LedgerLoopRow.premiumsByPerson`: a sibling of `premiums`, so nothing that adds up `premiums` counts it twice.
- `HealthReadout.byPerson`: each person's lifetime, years and age bands. It crosses the worker inside the readout.
- Both are made only where a run asks for that sink. The date search's tested stops and the solver ask for neither.

## How the middles are taken
- A year's figure: the middle of the futures where that person is alive and the year was paid. A year after a death never counts as $0.
- An age band's: the middle of each future's own sum, over the futures that reach the band. A lifetime's: over every future.
- So the two people need not add up to the household, and a person's bars can add up to more than their lifetime. The page says both.
- Every share is of ALL futures. A year or a band draws only where at least half of them have that person alive and paying.
- The steady market is one future: there everything adds up. A lifetime prints as the sum of its bars as printed.

## The page (`healthPeopleView.ts`)
- One column a person, in the plan's order, told apart by name and place. The two people's charts share one dollar scale a pair.
- A year B9 priced nothing for a person (cover through work) has no bar and a line that names the years. It is never a $0 bar.
- The bands are the builder's call. RightCapital shows this picture inside Cost Analysis; B9 gives it its own tab, because Cost
  Analysis already fills its first frame.
