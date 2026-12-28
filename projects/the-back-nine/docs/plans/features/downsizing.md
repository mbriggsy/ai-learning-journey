# Downsizing or moving: the housing costs on the sale, and the loan the sale pays off

> U1 (the words) is `ready/downsize-1`. This plans U2 and U3. The job is the tower's brief, `git show origin/tower/downsize:projects/the-back-nine/docs/tower/downsize.md`;
> its section 7 forks are decided. Before the last ready this file becomes the feature's short record, with no line citations.

**What he gets.** He enters a move in one place, the home sale's drawer. Trying a later year, or no sale, moves the costs and the mortgage payoff with it. The sale's own money
pays off the mortgage. The engine's yearly loop is not touched.

## Rules both units keep

- R1. A plan with no linked cost and no loan paid off in an open sale's year builds the same params, key for key.
- R2. A cost never vanishes by itself. With the sale gone, this home's cost goes on with no last year.
- R3. One helper does each change, and every writer calls it: Profile's Save and Delete, the what-if's arm, Apply (which runs the arm).
- R4. A linked purchase whose sale is not in the plan is an ordinary purchase. It never locks the plan, the codec never checks that the sale exists.

## U2. Housing costs on the sale (saved shape 50 on this branch; 51 once `true-costs` is on main)

### Saved
1. `PurchaseRecord` (`src/shared/model.ts:4838`) takes `saleId?: string` and `saleSide?: 'before' | 'after'`. Both or neither.
2. `checkPurchaseV30` (`src/shared/scenarioCodec.ts:1088`) checks them: an id, a value of `SALE_SIDES`, and both or neither. The finder `versionFiftyFieldIn` looks in the plan's
   `purchases` and in each kept what-if's `new-purchase` lever, then the label-only step 49 to 50. Record `SALE_SIDES` in the codec test's two vocabulary lists.
3. Every place the number is typed: the list in `docs/landmines.md:17`. The floor (`schemaVersionFloor.test.ts:26`) rises in its own commit. `docs/architecture.md` §7.3 gets its
   judgment: rule (c), since an older copy's purchase drawer drops the two fields.

### The helpers, in a new `src/intake/saleCosts.ts`
4. `linkedSaleIndex(d, purchase)`: the index in `oneTimeInflows` of the home sale it names, else -1.
5. `saleCostsOf(d, saleId)`: the first linked record of each side.
6. `withSaleCosts(d, sale, costs, names)`: writes the pair from two typed figures. "Before": every year from the plan's first year (an existing record keeps its own first year)
   through the sale's year. "After": every year from the next year, with no last year. A $0 side has no record. Two blanks, or two zeros, remove the pair: he cleared what he typed.
   A stored record keeps its id, name and place in the list. New ids come from `freshStableId(idsInUse(d))`, the second minted with the first counted.
7. `withSaleMoved(d, sale, oldYear)`: re-dates the pair to `sale.year`. Then each loan whose `payoffYear` is `oldYear` moves to `sale.year`, unless another open sale stays in
   `oldYear` (the loan can be that one's) or the loan's first year is later. Where the payments alone end the loan before the new year, its `payoffYear` key goes. It writes
   `payoffYear` itself: `changeLoan` refuses a later year.
8. `withoutSale(d, saleId)`: an OPEN sale: "after" goes, "before" loses its last year and its link. The payoff year of a loan as in step 7 goes too, so the loan runs on its own payments,
   except where they never end it (`naturalPayoff` null). A CLOSED sale: the move happened, so both costs keep their years and lose only the link, and no loan changes.

### The writers
9. `buildHomeSale` (`src/intake/oneTimeInflow.ts:354`): the form gains `costBeforeReal` and `costAfterReal`, each named and refused after the next home and before what was paid. Both blank
   is fine. One typed and one blank refuses the blank one: "Enter 0 if there is none." Below $0 refuses. The built item does not change. `careFields.ts:45` passes both blank.
10. `buildSale` (`oneTimeFields.ts:275`) seeds and writes the pair, moves the loans on an edit of the year, and answers "nothing changed" only when the sale, purchases and loans all match.
11. `deleteOneTime` (`:135`): `withoutSale` for a home sale.
12. The `one-time-inflow` arm (`src/intake/whatIf.ts:627`): leave-out calls `withoutSale`; a move calls `withSaleMoved`. The bundle runs one-time levers before `loan` levers, so their
    order never changes an answer. `loansUnder` (`:759`) takes one-time levers too, or Cash Flows and Net worth show the old payoff.
13. `READS_BEYOND_ANSWER_KEY` (`src/ui/workbench/whatIfRun.ts:249`): the row for `one-time-inflow` reads both the balances' year and the draft, through a new value `'balances-and-draft'`.
14. `purchaseFields.ts` carries the two fields through a rebuild. A linked purchase never opens there: its Goals card and Blueprint tile open the sale, and `drawerHost.tsx:76` sends a
    linked id to the sale's drawer.

### The screens
15. The sale drawer, after the next home: "What this home costs you a year" and "What your next home will cost you a year", in today's dollars. The first's help: "Count rent, property tax,
    insurance, upkeep and fees. Leave out loan payments. Then take these costs out of [card] under Profile → Expenses." A closed sale shows them only where the plan already holds one.
16. The housing words (`homeSaleHousingLine`): with no costs typed, U1's words, pointing to the two boxes in place of Goals. With costs typed, what the run does: "B9 charges $24,000 a
    year from 2026 to 2031, then $14,000 a year from 2032."
17. The tray's row: a move says the housing costs move with the sale; leave-out says this home's costs go on and the next home's never start. A moved or dropped payoff names its loan.
    U1's warning counts only yearly purchases that are not this sale's. Beside Apply, "with everything you entered for it" adds that this home's costs stay as a purchase.
18. Goals → Add gets "Home sale" (`profileView.ts:1112`; pinned at `profileView.test.ts:324`).
19. The two keys take their rows in `PURCHASE_FACTS` (`factRegistry.ts:302`).

### Tests
Blank builds identical params. Save, re-date, clear, delete open, delete closed, leave out, move, Apply: each one's purchases and loans, and that leave-out equals Delete. Two sales in one year.
A `saleId` that names no sale. An edit to one box alone saves. A stale what-if after an edit of a linked cost asks again. The codec: each half alone, a bad side, both homes of the
record at version 49. Whole-year sums by hand: 24,000 through the sale year, 14,000 after.

**Done when** the made-up couple of the brief's section 2 is entered in one drawer, and "Leave it out" and "A different year" match the same plan typed by hand.

## U3. The sale pays off the loan (solver version 43, no pricing row)

1. `salePaidLoans(d, horizonYears, priceShift)` in `saleCosts.ts`. For each open home sale in list order, each loan whose `payoffLump` falls in the sale's year (`lastChargeYear`): the lump over
   `nominalDeflator`, up to what is left of `amountReal`. It returns the dollars taken by sale, by year and by loan. Closed sales and the care card's sale take part in nothing.
2. `buildParams` works it out once and hands it to both sites: `oneTimeInflowParams` (`intakeMap.ts:1038`) lowers `cashReal`; `loanPaymentsRealFor` (`:1297`) lowers
   `loanPaymentsReal` and `loanPayoffsReal` in that year. Each is `Math.max(0, …)`, and a payoff never passes its year: `validateParams` refuses either, and then there is no answer.
3. A part the sale can't cover is charged as today: that year's income, then savings.
4. After a run-out before the sale, the sale's money never comes and the loan is not paid. `netWorthYears` (`src/intake/netWorth.ts:187`) holds that loan as not known from the
   sale's year, in place of $0 beside an unsold home. The odds do not move: that future has already run out.
5. Readers that work the payoff out for themselves read the same helper: `oneYearCosts.ts:20`, `cashCushionView.ts:164`, `tableRun.ts:843` and its Cash Flows note, `analysisRuns.ts:472` (a sale
   whose whole kept money paid a loan is not late money).
6. Words that become false: `homeSaleKeptHelpLoans`, `homeSaleReadBackKept` ("B9 adds $X": now what is left, naming the loan paid), `loanLumpReadBack` (the loan drawer and the tray), the Cash
   Flows loan note, `cushionPayoffLump`. "Kept to invest" on the cards stays the figure he typed.
7. The version note at 43, `pricingVersion.test.ts:240`, then `node scripts/record-dev-solve.mjs` alone.

**Tests.** A hand-worked loan from a published amortization figure (the $300,000, 6%, 30-year textbook loan already used by `loanPaymentsReal.test.ts`), sold in a year whose balance the
published schedule gives: the lump leaves `cashReal` and the loan's year by the same dollars; kept below the lump; two loans; two sales in one year; the lump over the price path; no pair, same
params. A couple short of savings no longer runs out in the sale's year. Net worth in a future that ran out first. The odds before and after, once, on a made-up couple.

**Stop at** any edit in `taxOverlay.ts` or the yearly loop.

## What the three readers changed (2026-12-28). These lines win over the ones above

- **Seeding.** `homeSaleFormFrom(item, costs)` seeds the two boxes from the records. Where one side has a record and the other has none, the other seeds 0.
- **Closed.** The boxes show for an open sale, and for a closed one where the plan already holds a cost. A yes to closed clears typed costs where the plan holds none. Marking a sale closed
  moves no loan. The drawer says: if the sale paid off the loan, delete that loan under Profile → Net Worth, since his balances no longer owe it.
- **A sale whose year has passed** (before the plan's first year) happened: Delete treats it as closed.
- **The drawer says what Save and Delete do to a loan.** Its loan lines read the loans as the new year leaves them. A line names each loan whose payoff moves, and a delete note names the
  loan whose payoff goes and says this home's costs stay as a purchase.
- **Order.** One-time levers run first, in the plan's own list order, before `loan` and `new-loan`.
- **The key.** `whatIfBundleKey` tests the new value in both of its parts.
- **A linked cost is never a one-off:** `comesEveryYear` is true of it, so a sale in the plan's first year does not drop a year of housing from Guardrails' share. A sale in the plan's last year
  names no year after it, and writes no "after".
- **Snapshot's month of expenses** counts a linked cost paid that year, or his cash would look like it lasts longer.
- **Names:** "Costs of this home" and "Costs of the next home". The card named in the help is U1's own choice.
- **U3, dust:** a rest under half a cent is 0. **U3, net worth:** a home's `saleLeftOut` (a run-out in or before the sale's year) keys the unknown loan, and both pages give that reason.
- **U3, more readers:** the money picture's `loanPaidOff` event and its first-year loan line; "Kept to invest" on the Income card, Blueprint, Settings and the tray shows what is left.
- **Closing work:** `docs/backlog.md:5295`, `docs/plans/finish-plan.md:83`, `docs/plans/rightcapital-map.md:74` and `:84`; each `intakeMap` commit says `engine identity: predicts none`.
- **U3 is done when** a couple short of savings gets through the sale's year, and every page that names the payoff says the sale paid it. U3 fixes an answer that is too careful, never too good.

## Left out, on purpose
Two sales in different years: the first one's next-home cost runs on past the second sale, so housing counts twice (too careful, rare). The care card's "Stop your retirement expenses" does not
stop these costs (too careful; its help already says purchases go on). In a future that ran out before the sale, that one year's loan is not in what it owed.
A home in another state, a rented or once-second home, partial exclusions, the next home's property tax as a deduction, costs entered part by part, an own yearly rise on a linked cost (a
purchase he adds himself can have one), and a new sale made in the tray.
