# A plan's first year keeps the months before Medicare (plan, lane-move-65, 2026-12-24)

**Fault, reproduced:** a couple of 64 and 60 in 2026, the older born in October, prices 2027 (its second year) as nine months of
marketplace cover, then three of Medicare. Moved to 2027 (`asOfYear`), the same year is priced on Medicare for all twelve.
`turning65.partYearsFor` never splits sim year 0, and intake leaves out everyone whose `currentAge` is 65. Rosy at full price.

## Rule
Split sim year 0 for a person who is 65 in it, with a birth month from February on, only where B9 **holds** what those months cost. Else the
year is today's, to the bit, and Health Care says so. "Holds", for person `i` of a draft:

- **priced** (they pay for their own cover those months). All of these:
  - A plan off the marketplace (`coverKindOf` is not `marketplace`): its `premiumMonthlyToday` is in.
  - Marketplace or COBRA (`needsMarketplacePrice`): the marketplace prices hold them. Each of the two figures is either typed with
    `health.marketplaceQuoteYear` present, or blank with a valid `marketplaceArea` (B9's own). A price typed with NO `marketplaceQuoteYear` was
    asked for "everyone still under 65 at the end of" the year: it does not hold them, and then B9's own figure beside it leaves them out too.
    COBRA needs both its own price and the marketplace's, because `composeCover` charges the dearer in a part year.
  - Cover of their own while the other works (`employerPlanCoversRetiredMember === false`) on the marketplace: `couldJoinPlanAtWork` is
    answered and, on a no, `stoppedInvestmentIncome` is in (else the discount reads an income B9 does not have).
- **atWork** (the plan at work covers them, $0): retired, the other works, and `employerPlanCoversRetiredMember === true`; or a worker who stops
  first while the other's later job covers them both (`laterStopFor(d)?.coversBoth === true`).

Never owed: `missingRequiredFacts` keeps its `< 65` tests. A plan that answers today still answers.

## Unit 1, engine (`turning65.ts`, `healthcareStreams.ts`, `dateSearch.ts`, `simulate.ts`, `solveAnchor.ts`, `shared/model.ts`)
1. `OverlayParams.medicareMidFirstYear?: readonly boolean[]`, people-aligned, presence-keyed. `partYearsFor(people, onset, firstYear, cover?)`: the
   third argument is required, so the compiler finds all six callers. A start of 0 splits only where `firstYear?.[i] === true`.
2. `validateParams` refuses a list of another length, and a `true` for anyone not 65 with a month from February on. The existing check then
   demands finite prices at sim year 0 (an explicit 0 is "no price": cover at work).
3. The date route sweeps stop years from 0, so who covers those months turns on the tested date. `DateSearchInput.firstYearCover?: readonly
   { priced: boolean; atWork: boolean }[]` goes to `buildHealthcareStreams`, which returns `medicareMidFirstYear` for each candidate: onset 0, and
   `atWork` where a plan at work still covers them in sim year 0 (`coverEnds > 0` and no cover of their own), else `priced`. So stopping now with
   no price held stays whole. Someone still working in sim year 0 has a later onset and is never split.

## Unit 2, intake (`marketplaceFigures.ts`, `intakeMap.ts`, `steps.ts`, `goalsFields.ts`, `planMove.ts`)
1. In `marketplaceFigures.ts`: `monthsToPriceAt65(p)`, `quoteHolds65(d)`, `coverPricedAt65(d, i)` (the **priced** test) and
   `needsCoverPrice(d, i)` = under 65, or priced at 65. The two prices are for the RUN's people: marketplace kind and `needsCoverPrice`.
   `marketplaceAges` and `ageStep` read that set; B9's list prices the one of 65 at 64, their age that January 1.
2. A typed price is for the people it was asked for: under 65 in the year it was typed; and where `marketplaceQuoteYear` is the plan's OWN year
   (the mark, below), everyone 65 or younger. Whoever is in it and not in the run's set is taken out by the age curve.
3. The mark. In the drawer, `asks65(d)` is true where someone of 65 on the marketplace has months to price and the typed prices are not the
   unmarked own-year kind (so: moved, marked, or none typed yet). Then the drawer asks one quote for all of them at their January 1 ages, and
   `healthPricedThisYear` writes `marketplaceQuoteYear = startCalendarYear` in place of dropping it. Otherwise it drops it, as today. The
   codec takes the value and every reader of the year treats it as today's price.
4. The next move. A marked price moved again would read as one asked of the under-65s alone. `movedToYear` (the one mover) first takes the
   one of 65 out of the typed prices by the age curve, and leaves the year. The notes that quote what he typed ("For 2027, you entered $X")
   then name no figure: `carriedPrices` flags it wherever someone on the marketplace reached 65 in the year the price is for.
5. `intakeMap.ts`: `firstYearCoverOf(d)` returns the list or undefined. `escalateQuote`, `marketplaceSharesByYear` take a person of 65 only where a
   birth month is handed in; callers hand one in only for `needsCoverPrice`. The spine writes `medicareMidFirstYear` from **priced**; the date input
   writes `firstYearCover`. A Medicare-only couple with **atWork** alone gets two explicit zero lists.

### Every "under 65" test
| Where | Decision |
|---|---|
| `anyPre65OrUnknown`, `anyRetiredPre65WhileAnotherWorks`, `missingRequiredFacts` (two) | stay: they own what is owed. The card, the drawer and `spendLeaveOutPre65` get their own wider test |
| `ownCoverPerson` | also a priced 65, so the run and the discount's income follow |
| `escalateQuote`, `marketplaceSharesByYear`, `coverInputs` | moved (step 5) |
| `healthcarePriced` | also true with nobody under 65 and a priced 65 |
| `medicareOnlyPriced` | false where `healthcarePriced` |
| `marketplaceDiscountApplies`, `hasOtherCover`, `nobodyOnMarketplace` | `needsCoverPrice` |
| `chargesMedicareOnceAnswered` | stays: 65 or older opens the overlay by its own test, which asks `healthcarePriced` |
| `marketplaceAges`, `ageStep` | moved (steps 1, 2) |
| `stress.ts` other prices | `needsCoverPrice` |
| `workingCostFace.laterPriceLines` | stays: it is about prices charged after work ends, and a first year split at stop year 0 only |
| `goalsFields.quotedPeople`, `GoalsDrawers` person section | also a 65 the drawer asks about |
| `balancesFields.moveChecks`, `profileView` cover rows and carried notes | `needsCoverPrice` |
| `conversionLines` all-medicare reason | sim year 0 names only those NOT split |

## Unit 3, words
- `turning65Line` prints in sim year 0 where the run split it (read off the run's own key). Not split, with a blank month or no price held:
  "B9 counts Alex on Medicare for all of 2027. The months before the birthday can cost more or less than that." The blank month's own
  sentence, which says to add it, prints only where adding it would split the year.
- Drawer: "Get one quote for both of you. Use your ages on January 1, 2027." and why.

## Unit 4, the priced change
Ledger row 32, solver 37 (main's plus one; the lander renumbers). Families `aca`, `medicare`, and any whose digest moves. New reach
`first-year-65`: a plan whose run holds the key. One new dev seed: moved to 2027, birth month in, typed price.
`engine identity: predicts none` on today's keys. Order: constant, ledger, solver version, recorded solve, tests. No saved shape.

## Proof
Witness: the moved plan's first year equals the unmoved plan's second (both lists, each one's months). By hand from 45 CFR 147.102's curve and
the KFF step: October with the other under 65; both turn 65; COBRA; at work. To the bit: blank, January, nobody 65, no price held, later years.
Moved twice; moved then retyped then moved; the discount's limit on the whole year's income; stop year 0 against 1.

## Known leans
COBRA after a move takes the dearer price for one more part year (as today). COBRA with no marketplace price held stays whole.
