# Long-term care's three extras: the plan

Lane `ltc-tidy`, Part 2. Three things RightCapital has and B9 lacks, on the Long-term care card that is already on main:
**A** the odds with and without the care cost, **B** a box that stops retirement expenses when care begins, **C** a box that
sells the home when care begins. This file is a work plan: before the ready it becomes the feature's short record, with no
line numbers. Short names: sim = `src/engine/simulate.ts`, rule = `src/engine/spendingRule.ts`, imap = `src/intake/intakeMap.ts`.

## Where this stands (read first)

**Built: A**, the odds with and without the care cost, on Health Care: `useCareOdds.ts`, `careOddsView.ts`, `CareOdds.tsx`,
`withoutCare` in `src/intake/longTermCare.ts`. **Left: B, then C**, below, checked by three blind plan readers; their faults are
already folded in. What a builder of B needs that the text assumes:

- `withoutCare` must drop `careHomeChanges` too, and the bars then need two lines A does not have: with a box on, the first bar holds
  the boxes too, so it can stand higher, for a reason `careOddsHigher` does not give.
- Spending styles: `foldRuleFuture` pushes four things a year (ratio, run-out count, and the survivor's two). Skip all four for a
  stopped year, or the counts stop fitting and `reduceRuleFacts` throws. Floor and Ceiling sets its two limit flags from the
  bound alone, in `settleRuleYear`: gate both on `stoppedByCare`, never on "living above $0", which would move a plan whose
  budget lines all end.
- The sale's tax is in its year's need and its money lands at that year's end, so the sale itself can cause the run-out: count
  those futures in the measurement.
- A care-stopped year is still a year with income: money above the smaller need is not saved, as today, so B helps less than the
  dollars it stops.

**Must hold.** Both boxes blank and no care cost: today's answer to the byte, on every dev seed. A care cost with both boxes
blank: today's answer to the byte. No pricing-ledger row, no solver number. One saved-shape step for both boxes (main's
number plus one: 29 today); the floor rises in its own commit after it.

## The year care takes over (one rule, B and C)

"Care home" = `assisted-living` or `nursing-home`. Home care does not count: the household still eats and keeps a home. A
person's own amount (`own`) does not count either, because B9 does not know what kind it is; the drawer says so.

The rule's year, for one future: the first year in which **every person still living is in a care-home year**. With `death` a
person's first year not living and `start = max(0, death − years)`: the largest, over the people, of `start` for a person with
care-home care and `death` for one without; it exists only when it is before the last death. Once true it stays true to the end.
So where only the first to die has care, it never comes. One pure function in `src/engine/longTermCare.ts`,
`careHomeStart(longTermCare, inCareHome, deathOffsets): number | undefined`: the engine's care param holds no kind, so
the flags come from the box's own param. **The drawer says the rule in words** beside the boxes: who must be in care, which kinds
count, and that an own amount counts if he chooses the kind and types his figure there. Where nobody has care-home care the
boxes are not drawn, and one line says when they would be.

## Engine params

`SimulationParams.careHome?: { inCareHome: readonly boolean[]; stopLiving?: { heldMedicalReal: number }; homeSale?: { soldForReal; cashReal; paidDollars; deflatorByYear: readonly number[] } }`.
Presence-keyed: intake writes it only when a box is on. `validateParams` refuses it without `longTermCare`; with neither box
(one OFF shape); with a flag list not one per person or a flag on a person with no care; with nobody flagged; with a bad figure
or a short deflator list; `homeSale` without `taxEnabled` or beside a home sale in `oneTimeInflows`.

## B. "Stop your retirement expenses when care begins"

1. **`cashTermsForYear`** (sim). Right after `clamped` is known and before medical growth, loans and care join: if
   `stopLiving` is on, the year is not clamped and `t >= careHomeStart`, then `spending` and `essentialsSpending` each become the
   smaller of themselves and `heldMedicalReal`, and `ruleLiving` and `ruleCuttable` become 0. Medical growth, loans and care then
   add as today; premiums and tax are elsewhere and untouched. A clamped working year is untouched: its cost stays as entered.
   Lane E adds purchases on these same lines: they join after this block, so the box leaves them alone.
2. **`heldMedicalReal`** is the entered yearly medical figure (`health.oopMedicalAnnual`), carried on the box's own param, because
   a plan with a budget and no spending style has no other param that holds it. It is flat; its growth is `medicalGrowthReal`.
3. **The two helpers that use made-up deaths** drop `careHome`: `survivorSpendingBasis` and `ruleSurvivorPlanByYear`. The survivor's line on Probability stays the spending they start from; its care sentence gains the box's fact.
4. **Spending styles.** With nothing to act on, the style makes no cut and no raise (the code already handles living spending of
   $0, which a budget whose lines end gives it today). Two readings change, keyed on a new optional `stoppedByCare: true` on the
   year's terms: the yearly medians leave that future's year out (its ratio would read as "100% of plan", too rosy), with its
   run-out counts, so the counts still fit; the sentences that print
   that count (`probabilityRuleFactDrift` and its no-year, run-out and survivor twins) say with the box on that futures in a care
   home are left out; and Floor and Ceiling is not "at a limit" in a year with nothing to spend.
5. **After a run-out** nothing new: the later years read the same cash terms.
6. **Which way it leans.** The box stops everything in the expenses, property tax and home insurance too. With B on and C off
   nobody pays for a home still owned, so the answer can look too good: one drawer sentence says so.

## C. "Sell your home when care begins"

1. **When:** the rule's year, so nobody still living at home loses it. A working year sells it too.
2. **How:** `simulate` builds each future's one-time list where it hands `taxInputs` to the tax loop: the plan's items, then one
   more, `{ year: start + careHomeStart, cashReal, homeSale: { soldForReal, paidDollars, excludable, singleOnly?, deflator: deflatorByYear[careHomeStart] } }`.
   A future where the year never comes gets the plan's own list, or no key where there is none (an empty list is refused). The
   tax loop needs no edit: gain tax, state tax, the investment surtax, marketplace income, Medicare's surcharge
   two years later and the exclusion all read the item's year and this future's deaths.
   **The exclusion (26 U.S.C. 121(d)(7), Publication 523):** time in a licensed care home counts as living at home only with a
   year lived there in the 5 before the sale, and the joint $500,000 needs both people to pass. So where either person's care
   began 4 or more calendar years before the sale, the smaller $250,000 is used: `singleOnly: true` on the item, read by
   `homeSaleTaxableGain`. The last person at home always passes, or passes their time on (121(d)(2)), so $250,000 stands.
3. **Money at the year's end, never into a future that has run out:** today's rule for every sale. The sale's tax falls in its year
   and its money after it, so care or the tax can empty the savings first. Measure how many futures that touches on a made-up
   couple; say it on the drawer in words, and put the count in the report. No refill.
4. **`deflatorByYear`:** `nominalDeflator(start, t, priceShift)` for each year, with the build's shift (higher inflation's copy).
5. **Where one sale year was assumed:** `saleYears` in `src/engine/dateSearch.ts` (with a care sale and anyone still working the
   walk answers `priced`, the over-reading it already allows); `consumedConstants.ts` (the state's sale treatments); imap's
   overlay early return and its yield exposure; `tableRun.ts`'s `meta.oneTime` (the sale's name added last, in the engine's
   order; the per-item array on a row is made the same length); `analysisRuns.ts`'s late-money note leaves it out.
   `oneTimeYearsOf` (the style chart's one-time words) reads the same item. A row the tax loop wrote with a shorter per-item
   list is filled where `tableRun` names the items; the tables call it "Home sale".
   Left as is, and named: `homeSaleCommittedGainAllLiving`, which plans a conversion while everyone is living, does not see it.
6. **What it asks:** the home sale drawer's questions less the name and the year: what
   it would sell for today after fees, what they would keep to invest, what they paid, whether it is their main home, and whether it was ever
   rented out (a yes is refused, as there). Its own small builder sits beside `buildHomeSale`, with the same refusals. It keeps
   that drawer's state-tax lines, and says: with C on and B off, the home's costs inside the expenses go on. The kept-money help says a loan on Net Worth goes on being paid, so not to take it off.
7. **No home is sold twice,** both ways: a plan with a home sale saved shows a line in place of the box (B9 counts one home sale in a plan); with the box
   on, Income's home sale Save is refused, naming Goals. The codec refuses a file that holds both.

## A. The odds with and without

1. **Where:** Retirement → Health Care, under the charts and over the notes, only on a plan that counts a care cost. Nothing saved.
2. **What:** two bars, the same chart as Stress Test's (`StressBars`): "With long-term care" (the plan) and "Without long-term
   care", each with its name and its "N of 10 futures" printed. The odds, not the savings left: the odds are B9's headline.
3. **How:** one copy slot (`createCopySlot`, `src/ui/workbench/whatIfRun.ts`) in a small hook beside `useStress`; the copy is the
   committed plan with the care entries and both boxes taken off, on the plan's own futures. It starts when the page is open.
4. **A couple still working:** a copy never searches for a date, so both bars stand at the plan's own stop year, and a line says
   so, as Stress Test's does. A plan with a spending style: both bars use spending as entered, and the line says so.
5. **Same count:** "9 of 10" covers a range, so where both bars print one count a line says the cost can still lower the odds
   (Stress Test's rule, insight 174). **With a box on:** a line says the first bar holds the boxes too, so it can stand higher.
6. **Files:** `HealthCare.tsx` (between the veil and the notes; a page of words, with no charts, gets the bars too),
   `healthCareView.ts`, `Shell.tsx`, the new hook, and `barOf` exported from `stressView.ts`.

## Saved shape (one step)

A new top-level optional field, `careHomeChanges?: { stopsLiving?: true; homeSale?: { soldForReal; amountReal; paidDollars; mainHome } }`,
present only with a box on. The codec refuses it with neither box, with nobody in care-home care, or beside a home sale. The step
is label only; a file labelled below the new number that carries the field is refused. The step to copy is `mixPath`'s (25 to
26), a top-level field too: `model.ts` (`CurrentScenario`, `SCENARIO_V3_FIELDS`, the constant), `scenarioCodec.ts`, `memoryModel.ts`,
`assumptionRegistry.ts`, `factRegistry.ts`, and the tests `factDrafts.ts` (its couple needs care-home care), `scenarioCodec`, `session`,
`scenarioFromDraft`, `setupDraft`; the floor in its own commit (`31668a76e`). The step lands with B's drawer, which stamps the field,
and holds `stopsLiving` alone; C adds `homeSale` to the same number, so a cut C leaves nothing behind. Main is at 28 today and
lane E wants the next number too: expect to renumber. Half-typed setups kept at 23 and every later shape open as typed; `frozenBackup.test.ts` passes untouched.
The drawer's Save writes the boxes with the care entries, and drops them when nobody has care-home care any more.

## Words

`careIntro` says "Your retirement expenses continue in those years." With box B on that is false, so the sentence is drawn from
the form's own state. The card's row says which boxes are on. Every sentence that quotes the care cost beside the spending is
checked with the box on: `careBandOnTop`, `careVerdictOnTop`, `careOnTopNote`, Cash Flows' care note.

## Order, tests, done

Each unit is a commit that passes its tests, typecheck and lint; engine and `intakeMap` commits say `engine identity: predicts none`.

| Unit | Size | Done when |
|---|---|---|
| 0. One register entry for the three | 10 lines | the header's count is right |
| 1. **A** | 250 lines | both bars print on `retired` with a care cost, a working couple says its year, equal counts say so |
| 2. **B**, with the shape step; the floor after it | 500 lines | the hand years pass, both drawer states read true, blank boxes are byte-identical |
| 3. **C** | 700 lines | the hand sale passes, the tables name it, a second sale is refused both ways |
| 4. Docs, timing, pictures, one fresh reader, ready | | the brief's checks |

At double its size a unit stops and what is whole is pushed. C is cut first, and nothing of it stays in the shape.

- **B by hand** (`src/engine/__tests__/`): spending, care and medical in round numbers, deaths chosen: one in a care home and one
  well (no stop); both in a care home (stop); the survivor's own care years (stop); a life shorter than its care (stop from year
  0); home care only (never); a working year (unchanged). With a budget and without. Expected figures added up on paper.
- **C by hand:** one future's sale year, its gain, the exclusion in that year ($500,000 through the first year alone, then
  $250,000; $250,000 at once where either person's care began 4 or more years before) and the money joining savings at that year's end; a future that ran out in that year gets none.
- **Style by hand:** a year stopped by care is in no median and no count, and at no limit.
- **Blank boxes:** a one-off script hashes every dev seed's built params and a 40-future run, here and on the lane's base, and one
  seed with a care cost.
- **Existing tests to change:** `copyGuard` (a sample for every new slot) and the fact registry's field walk.
- **Timing:** on `docs/tower/y2027-bench/` (`origin/tower/y2027-identity-1`): `simulate()` alone, a retired and a working plan, boxes blank, against the commit before the engine change, six runs
  a side, alternating, nothing else running. Medians and spread. Over 3% slower is said first.
- **Looked at:** the drawer with each box, Cash Flows' drill, Health Care's bars, at 1440x731 and 390x844.
- **The report** gives the odds before and after each box on a made-up couple.

## Forks, with the lean built

| Fork | Lean |
|---|---|
| Home care, the card's default, starts neither box (RightCapital's starts them) | Food and housing go on at home |
| `own` amounts count as a care home? | No: B9 does not know the kind |
| One in a care home, one well at home | Expenses go on and the home stays |
| The odds or the savings left, for the bars | The odds |
| A working couple's bars | Both at the plan's stop year, said on the page |
| Medians of a style's late years | Leave out years care has stopped |
| The sale's money before or after the year's bills | After, as every sale today |
| The care year the home is sold in is a working year | Sold all the same |
