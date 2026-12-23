# Cash Flows readings: build spec and handoff (four items from the build menu)

Written 2026-12-23 by the session that started this lane, for the session that finishes it. Read at `d4fd6598c`.
Branch: `wt-cashflows`. This file stands alone: everything the lane learned is here or in the two appendices.
**Delete this file in the commit that lands the last item** (it is a handoff, not a standing plan), or `pnpm doc:reanchor` it:
its `file:line` citations were true at `d4fd6598c` and `pnpm verify:doc-stats` checks line citations in live docs.

## What is being built, in landing order

Each item lands by itself, as its own commit (or short run of commits), in this order.

1. **Investment growth in dollars** (build menu, Build 4). Each year he sees how much of the change in his savings came from
   the market. Cash Flows gets a new tab, "Invested assets": savings at the start of the year, deposits, withdrawals, growth
   from the market, savings at the end. Savings gets a chart of the market's part beside the money added.
2. **Yearly totals in Cash Flows** (Build 4). The Summary prints total in, total out and the difference, each year, and the
   health premiums move onto the Summary so the totals have every part in view.
3. **Loan balances by year** (Build 5). Each loan's balance at the end of each year.
4. **The years after the money runs out** (Build 5). The income chart keeps going after the run-out year and marks the
   shortage; Cash Flows prints what the run-out year paid and the years after it.

What RightCapital does and what B9 does today (the 2026-12-21 audit, about the code only):
- Growth: "RC: An Invested Asset tab shows each year's starting balance, deposits, withdrawals, investment return and ending
  balance. The Savings tab also charts how much came from returns. B9: Cash Flows has Maps, Summary and Accounts. Starting
  and ending balances exist, but no page shows a year's growth in dollars, and Savings has no returns chart."
- Totals: RightCapital's Summary closes each band with Total Inflows and Total Outflows columns, then Net Flows.
- Loans: "RC: … Loan balances show year by year. B9: … its yearly balance is not shown."
- After run-out: "RC: The income chart keeps going and marks the shortage in red, so you see how much is missing. B9: The
  income chart and the plan's own yearly rows end at the year the money runs out."

## The laws of this lane

- **The screens re-derive nothing.** A figure comes from a reader in `src/engine/` (or `src/intake/` for loans) or a field
  the engine already writes. The register's negatives on the totals entry: **never a total made by subtraction in the
  screen, never an unexplained gap.** The register entry on health premiums missing from the Summary is done together
  with the totals.
- **No saved-shape step. No change to any answer.** If a step would move an answer, stop and say so.
- **Every commit that changes `src/engine` or `intakeMap` code** carries `engine identity: predicts none` or the arms it
  means to move. As mapped, all four items are "predicts none": readers and view work only.
- **Search `docs/backlog.md` before filing anything, and read these entries whole before each item** (titles, grep them):
  *Portfolio-return dollars per year are not a ledger field…* (item 1; it asks for an engine field, and a reader in the
  engine folder keeps its law); *Cash Flows can't print… Total inflows and Total outflows* and *Cash Flows' Summary leaves
  the health premiums out…* (item 2); *Loans stop at today's record…*, step 2 only (item 3); the after-run-out entry near
  line 132 with the ⚑ blocks near 151 and 162, and the net-worth negative near 8209 (items 3 and 4).
- **Words:** new sentences follow `docs/app-words.md`. Names already in the app: "deposit" (not contribution or saving),
  "balance", "health premiums", "B9", "your plan", "Invested assets", "taken out", "put in".
- **One review per feature, by one fresh reader.** Fix what it confirms. No second round, no panels.
- **Look at every changed page** at 1440x731 (scale 2) and 390x844 with a dev seed's made-up figures before saying ready.
- **Landing** is the tower session's call (`b9-sitdown-5` on 2026-12-23): say "ready" with the review's result and the
  pictures, and land on its word. After a rebase, and only then: `pnpm doc:reanchor <main's tip>` (preview), `--apply`,
  then `pnpm verify:doc-stats`.

## State of the branch

- One code commit past main: five readers added to `src/engine/sequencing.ts`, after `ledgerRowWatchedDollars`:
  `ledgerRowDeposits`, `ledgerRowLeftTheRun`, `ledgerRowMoneyOut`, `ledgerRowMoneyIn`, `ledgerRowMarketGrowth`.
  **Not typechecked, not tested, no caller yet** (the laptop ran out of memory before the first check). Appendix A's
  helper read an earlier draft against the engine's loop and found the formula right; the draft was then changed to
  return `undefined` on the run-out row. Treat them as a draft: typecheck, then write the test in step 2 of item 1.
- Nothing else is built. No copy key, no view, no test.

## What the lane decided, and what is still open

- **Item 2 needs no new field on the yearly row** (Appendix A, "Stale or wrong in the brief"). The morning's plan was to
  add the employer's share at the row write in `taxOverlay.ts`. Maps already balances every funded year from existing
  fields, and an engine reader can give the employer's share (`Σcontribution − workingYear.ownDeposits`, undefined on a
  run-out row or with no `workingYear`). So `taxOverlay.ts` is not touched, no identity arm moves, and there is no shared
  edit with the tax-by-year lane. If a field is wanted after all, it goes in `ledgerYearRow` (`src/engine/simulate.ts`,
  near 944), optional, never at the row push in `taxOverlay.ts`: the overlay sees the match already merged into pre-tax.
- **The run-out year (my fork, told to the tower):** that row holds spending, loan payments and premiums as the year
  ASKED, not as paid (insight 218), and it does not reconcile. Until item 4 prints the paid figures, item 2 leaves that
  one row's total out and difference blank, with a plain line saying why. Never a false figure. On a working run-out row
  the readers return `undefined` in any case. Appendix A shows a retired run-out row's difference equals
  `incomeLeft − shortBy` from the row's own fields, and Appendix B recommends carrying the engine's after-run-out list to
  the screens first (its step A1, half a unit) so total out can be what was PAID with "Short by" beside it. Either is
  honest; blank-with-words is the smaller one.
- **Item 2's open fork (take one, say so in the ready message):** in a funded year, total in less total out is "Income not
  kept" to within $2, so a Difference column mostly repeats that column. And "Total inflows" / "Total outflows" are
  already Maps' printed names, where the out side INCLUDES income not kept. One name must mean one number. Appendix A's
  pick: "Total inflows" as on Maps; the Summary's out total headed differently ("Total spent and saved"), leaving income
  not kept out, with Difference beside it.
- **The other session on these pages.** A plain-words session (`b9-157`, branch `wt-words2`) is rewording the existing
  sentences on Cash Flows, Savings and Maps. I proposed: it keeps every existing word and key; this lane only ADDS keys,
  columns, tabs and chart series, and never rewords, reorders or reformats an existing one; this lane tells it before
  each landing. **It had not answered when this lane parked.** Two things break the add-only rule and need its yes or a
  hand-over of the edit: item 2 removes the premiums note (`cashFlowsPremiumsNote`, and the two "where" sentences
  `cashFlowsPremiumsWherePage` and `cashFlowsPremiumsWhereFile`, which say premiums sit only under Expenses and that the
  file has no column for them); item 4 makes about ten existing sentences false (Appendix B, "Words that turn false").
  The other way through: add a new key and point the view at it, leaving the old key for that session to delete.
- **Long-term care** (another lane) adds a cost line to Cash Flows. If it gets its own row field, item 2's total out must
  add it. If it sits inside `spending`, adding it counts it twice. Whoever lands second runs the all-seeds balance test.
- **Money held until 59½ at a run-out** (`heldAtRunOut`): the engine prices the later years with an empty pool, so for
  those runs item 4 shows no later years and keeps today's ending and its sentence (Appendix B, Forks).
- **The written plan for item 4** (`docs/plans/features/after-run-out-phase-b-build-spec.md`, U15a to U18) does not draw
  the income chart on: it leaves that chart alone. The chart is what was picked, so it is a new unit (Appendix B, step A2).
  The plan's review, cold-read and panel steps (U17, U18) are void under the finish plan: one fresh reader. Its dollar
  examples predate the 12-19 cost changes: derive figures from an engine run in the test, never pin the plan's.

## Lessons from the insights that bite here

- **058:** a total is right only when every reader uses the one engine helper. `end − start` is not growth: deposits, the
  left-over credit and one-time money land after growth, and an inherited balance can leave the run.
  `src/ui/__tests__/inheritedRowTotals.test.ts` scans the UI for hand-made bucket totals.
- **181:** `contribution` already includes the employer's share (the new figure is a part of it, never an addition);
  `workingYear.ownDeposits` leaves the match out; `irmaaSurcharge` is inside `medicare` (use `premiumsOf`,
  `analysisRuns.ts`); a required withdrawal moved to taxable and a Roth conversion are transfers, neither in nor out.
- **218:** a true figure misleads beside a side that has ended; a blank loan cell reads as paid off. Loan balances are the
  schedule, not what a plan that ran out paid: one footnote says the balance assumes every payment is made.
- **148:** only if a row field is added after all: prove "only added" by skipping exactly the new key in `digest`
  (`scripts/engine-sweep/record.ts`) for one all-keys run against HEAD, then revert the skip.
- **169, 197, 134, 186, 195, 202:** test drawn heights, not chart options; test a new figure where the older input is
  zero; a row is the END of its year; held columns and the scroll box on the phone table; only a no-break space stops a
  wrap, and tests then match it as a plain space.

## Build steps, in order

Sizes: one unit is about one focused commit. Item 1 about 1, item 2 about 1 to 2, item 3 about 1, item 4 about 4.

**Item 1, investment growth (predicts none).** Appendix A, sections A1, B1 to B3, C and E.
1. Typecheck the readers on the branch. The engine's arithmetic: `growthScale = growthOnlyTotal / afterWithdrawal`
   (`taxOverlay.ts` near 4680), and in a funded year
   `start − money out + growth + money in = end` (`LedgerLoopRow`'s docblock, `src/shared/model.ts` near 1154).
2. Test in `src/engine/__tests__/ledgerRows.test.ts` (its reconcile loop is near 146 to 175): the identity to the cent over
   a retired run, a working run, a year with the left-over credit, one with one-time money, one with an inherited IRA
   (one that leaves the run too); the run-out row reads `undefined`; HSA money left at a run-out shows no fake loss.
   Expected figures by hand where returns are held at 0 or an exact rate (the pattern in
   `inheritedLedgerReaders.test.ts`), not by the reader's own formula.
3. `cashFlowsView.ts`: add `'invested'` to `CashFlowsTab` (line 38) and to the tab items (near 850), between Summary and
   Accounts as RightCapital orders them. A new tab must be handled in three places that assume two table tabs: the
   `else` near 1041 (it would build the Accounts table), `crumbs` near 876 (null gives an empty title in
   `CashFlows.tsx`), and `showsTotal` near 1070 (the heirs' note a table of balances owes). Columns, each one field or one
   engine reader, empty ones dropping out through `holds`: start of year (`ledgerRowStartTotal`, a balance), deposits
   (`ledgerRowDeposits`, with the employer-match note), kept in taxable (`leftOverCredit`), one-time money (id
   `one-time-taxable`, which brings its note), withdrawals (`ledgerRowWatchedDollars`), left to someone else
   (`ledgerRowLeftTheRun`), growth from the market (`ledgerRowMarketGrowth`, signed), end of year (`ledgerRowEndTotal`).
   Notes: growth is after rising prices and includes interest and dividends; the year the money runs out shows none; each
   figure is rounded on its own, so a row can miss by a few dollars; where an inherited IRA exists, withdrawals here
   leave out the part moved to the brokerage account. The CSV and the phone table come free.
4. `savingsView.ts`: a new kind, last in the menu, over the working rows: money added (`ledgerRowMoneyIn`) and the
   market's part, a falling year drawn below the line in its own pattern (colour is never the only signal: slot and
   pattern both). `YearBars` already stacks and draws below $0, so no chart code changes; copy the left-over branch for
   signed ticks. State up years and down years apart, never netted. The metric says "in the steady market".
5. Tests that red or need an arm: `mapsView.test.ts` near 498 (the tab list), a view test for the new tab, a
   `SLOT_RENDER` sample in `copyGuard.test.ts` for each new slot, the Cash Flows arm in `e2e/rc-screens.spec.ts`
   (near 3468) and the Savings arm (near 7647). `e2e/` is outside `pnpm typecheck`.
6. Close the register entry, saying a reader was built in place of its field.

**Item 2, yearly totals (predicts none).** Appendix A, sections A3, B4, C, D and E.
1. Readers in `src/engine/sequencing.ts`: cash in, cash out, the difference (undefined with no `workingYear` or on a
   working run-out row), the employer's share of deposits. The in and out lists are in Appendix A, A3. Sum the signed
   `taxPaid`. Never add `irmaaSurcharge` or `loanPayments` (already inside their parents).
2. Test over every dev seed in both futures: on funded rows the difference is within $2 of `incomeNotKept`.
3. `summarySpecs`: a total closing each band; the difference; drop `drillOnly` on the three premium columns; the
   employer's share headed as a part of the deposits; the premiums note goes (see the other session, above). Un-drilling
   the premiums removes the Expenses drill on plans with no surcharge and no loan: `Shell.test.tsx` near 381 presses it.
4. Tests in Appendix A, section C, "Will red, item 2". One of them bans any header matching /Total/: that ban is what
   this item lifts, on purpose. Close both register entries.

**Item 3, loan balances (one commit).** Appendix B, "Item 1". A new field on the loan schedule, a small reader in a new
`src/intake/loanBalances.ts`, a sixth choice in the Accounts table switcher shown only when the plan holds a loan, one
footnote. Never a Net Worth tab, never a loan subtracted from the accounts' total, and never balances on `TableMeta`
inside `tableRequestsOn` (the weekly identity run digests it).

**Item 4, after the run-out (about 4 units).** Appendix B, "Item 2" and "Build order": A1 carry the list, A2 the income
chart with Shortage on top, B1 the run-out row as paid, B2 the later rows with their notes. The paired form's later years
are left out unless asked.

---

## Appendix A: the code map for items 1 and 2

A helper read the code at `d4fd6598c` and ran nothing. Where it says "your worktree" it means this branch. Its own heading follows.

# Cash Flows Build 4: the map (read at `d4fd6598c`; nothing was run)

Paths from `C:/wt/cashflows/projects/the-back-nine/`. CFV = `src/ui/screens/retirement/cashFlowsView.ts`, SAV = `…/savingsView.ts`, MAPS = `…/mapsView.ts`, TO = `src/engine/taxOverlay.ts`, SIM = `src/engine/simulate.ts`, SEQ = `src/engine/sequencing.ts`, M = `src/shared/model.ts`. "Read" = from code. "Inferred" = reasoned, not run.

## Stale or wrong in the brief
1. **Item 2 needs no new row field for the totals to close.** Maps already balances every funded year from existing fields: `workingYear.ownDeposits` (M:1111) is on the row, and `mapsView.test.ts:93` proves no gap over every dev seed in both futures. The register's "two flows have no field" is out of date: its own text says `ownDeposits` balances the match exactly. The employer share is only needed to EXPLAIN the put-in columns, and an engine reader can give it (A3).
2. **"Total inflows / Total outflows" are already printed names, on Maps** (`copy.ts:3701-3702`), and Maps' out side INCLUDES "Income not kept" (MAPS:239). A Summary "Total outflows" that leaves it out would be one name for two numbers.
3. **`LedgerYearPaid.shortBy` (M:1541) never reaches a screen.** It crosses the wire (`engineProtocol.ts:182`), but nothing in `src/ui` or `src/store` reads `ledgerAfterRunOut`. It is not needed: on a retired run-out row, in − out equals −`shortBy` (+ `incomeLeft`) from the row's own fields.
4. The premiums entry removes an existing sentence (`cashFlowsPremiumsNote`), which clashes with "never reword" and with b9-157. Tell that session.
5. Line numbers that hold: SEQ:73-123, M:1158-1166 and 1218, CFV tab type :38, SAV kinds :40, M:1195, the row push TO:4449-4502, `contribution` TO:4462.

## A. The accounting
**A1. The loop.** Type `LedgerLoopRow` (M:1171); `LedgerYearRow extends` it (M:1468) with pay, Social Security, `spending`, `incomeNotKept`. All REAL dollars (M:1089): growth is after inflation. Order (`decumulation.ts:74-99`): money leaves at the top of the year, the rest grows, deposits land at the end and earn nothing that year.
- Start / end: `ledgerRowStartTotal` / `ledgerRowEndTotal` (SEQ:73, 79). Row t+1's start equals row t's end (`inheritedLedgerReaders.test.ts:205`).
- In at year end: Σ`contribution` (employer included), `leftOverCredit`, `oneTimeIn` (absent on most runs).
- Out at the top: `ledgerRowWatchedDollars` (three draws + `hsaSpend` + inherited spent, SEQ:122), and Σ`inherited.leftTheRun` (an account left to someone else).
- Taxes and premiums are INSIDE the draws (gross-up, TO:4392), never a separate term. Conversion, `rmdToTaxable` and inherited `movedToTaxable` stay inside the total.
- **Reader:** `growth = ranOut ? undefined : (ledgerRowOpeningSavings(r) − ledgerRowWatchedDollars(r)) × (r.growthScale − 1)`. `growthScale` = `growthOnlyTotal / afterWithdrawal` (TO:4680), and that base is exactly opening savings less watched dollars (TO:4670-4673).
- **Identity:** `start − leftTheRun − watched + growth + Σcontribution + leftOverCredit + (oneTimeIn ?? 0) = end`.

| Case | Holds? | Guard |
|---|---|---|
| (a) working, (b) retired, (d) conversion | yes | none |
| (e) RMD moved, credit, one-time money | yes, only with credit and one-time as their own terms | a bare "deposits" column misses them |
| (c) run-out row | **no** | `growthScale` is 0 only because that is its initial value (TO:3560); the unguarded formula prints a fake loss of any HSA or held money left. Return `undefined`. Held money has words (`heldAtRunOut`, `yearTableChrome.ts:366`); stranded HSA money has none |
| `growthScale` 0 on a funded row (knife edge, TO:4779) | yes to float dust | none needed: base is about 0 |
| pay covers a held bill (`paidFromLeftOver`, TO:4519) | yes, draws are capped to open money | none |
| death year | yes; the spouse's money rolls over inside pre-tax | `leftTheRun` is the only outflow |
| partial year, market drop | not modeled on rows; a drop beside `ledgerRows` is refused (SIM:2636) | none |

**A2. Existing readers.** None at HEAD. While I read, uncommitted readers landed in the tree (`ledgerRowMoneyOut`, `ledgerRowMoneyIn`, `ledgerRowMarketGrowth`, SEQ after :123): I checked them against the loop and the formula is the same as mine. They give 0, not `undefined`, on a run-out row; the table prints that as a blank (`tableFigure` drops a 0), so either is fine. Other sites: The formula appears only in tests (`ledgerRows.test.ts:105`, `inheritedLedgerReaders.test.ts:131`) and `scripts/measure-spending-rule.ts:321`. `ledgerRowEndTotal` callers: CFV:454, `analysisRuns.ts:315`, `taxRunsView.ts:184`, `railChrome.ts:718`.

**A3. Every flow of a year.**

| Flow | Where | On the Summary today |
|---|---|---|
| Pay, Social Security, other income | row | top |
| Draws; HSA spend; inherited `taken` | row | top |
| One-time money | row, both in and out | top; "kept" in the Saving drill |
| Required withdrawal, its move to taxable | row | drill (not a cash flow) |
| Spending (medical and loans inside it) | row; **absent in a working year with no W** (SIM:949) | top |
| Marketplace, Medicare (surcharge inside), extras | row `premiums` | **Expenses drill only** |
| Income tax `taxPaid` (federal + state, savings' part) | row | top |
| Income tax and payroll tax on pay | `workingYear` | top |
| Deposits, employer included | row `contribution` | top |
| Own deposits; credit kept | `workingYear.ownDeposits`; `leftOverCredit` | Saving drill |
| Employer share | derivable only | no |
| Income not kept | row | "Also in this plan" band |

- In = pay + SS + other gross + draws + `hsaSpend` + Σ`taken` + `oneTimeIn`.
- Out = `spending` + acaNet + medicare + medicareExtras + `taxPaid` + `taxOnOutsideIncome` + `payrollTax` + `ownDeposits` + `leftOverCredit` + Σ`movedToTaxable` + `oneTimeIn`.
- **Difference = `incomeNotKept`** in a funded year, under $2 (`MAP_GAP_MIN`, MAPS:184; the credit snaps to whole dollars). So it is blank or $0 in most years and repeats "Income not kept" in the others.
- **Retired run-out row:** Difference = `incomeLeft − shortBy` (from TO:4548, 4593 and SIM:1041). Unmet need shows with no sidecar.
- **Working run-out row:** the row still holds `ownDeposits` the run forfeited, and the engine says no figure there tells the shortfall (`LedgerWorkingYearAfterRunOut`, M:1581). Return `undefined`.
- **No W:** return `undefined`. No product plan reaches it (MAPS:44-46).
- **Employer share:** `ranOut || workingYear === undefined ? undefined : Σcontribution − workingYear.ownDeposits`. Both sides come from `contributionsForYear` with the same arguments (SIM:884 through 1111, and 2976). Safe as an ENGINE reader; the register bans the subtraction only in the UI.
- If you still want a field: put it on `LedgerYearRow` in `ledgerYearRow` (SIM:944), optional, from an `employerDepositsForYear` beside `ownDepositsForYear` (SIM:1103) via `LedgerYearCash` (SIM:2916). NOT at TO:4462: the overlay sees the match already merged into pre-tax (SIM:1301), and b9-162 is editing there.

**A4. Who builds rows.** Engine: one push (TO:4449) and one join (`ledgerYearRow`, SIM:944), the join called at SIM:3190 and 3405. Hand-built full rows, which a REQUIRED field breaks: `cashFlowsView.test.ts:66`, `railChrome.test.ts:87`, `yearTableChrome.test.ts:56`, `inheritedRowTotals.test.ts:29`; check `spendingRuleYearTerms.test.ts:291` too. None in `e2e/`. Double-count risk if the employer share also shows: CFV:405-408 and 458-464, SAV:115, 141, 157, 187, `railChrome.ts:702-705`, `yearTableChrome.ts:208-267`. All include the employer, so any employer column must read "part of".

**A5. Identity run.** `recordTable` (`record.ts:283-300`) runs `runEngine`; `putArm` (:136) digests each top-level result field, so the arms are **`table.steady.ledgerRows`** and **`table.rough.ledgerRows`**. An optional field moves only seeds where it is present. Readers move nothing. Either way a commit touching `src/engine` needs its line: `engine identity: predicts none`.

## B. The screens
**B1. Cash Flows.** Route `#/retirement/cash-flows`; tab, drill and table are Shell state (`Shell.tsx:1042-1044`, passed at :1146), not routes.
- Tabs: `CashFlowsTab` CFV:38, items CFV:850-852 (Maps, Summary, Accounts). RightCapital's order puts Invested Asset between Summary and Accounts (ref §2.16, line 570).
- Table: `FieldSpec {id, header, read, sign, entered, balance, always, drillOnly}` → `holds` (drops a column with nothing in any year) → `CfLeaf` → `singleRows`. Closest pattern: **Accounts → Ending balance** (CFV:441-455, built at CFV:1041-1056).
- **A new tab breaks three spots that assume two table tabs:** the `else` at CFV:1041 would build the Accounts table; `crumbs` (CFV:876) returns null, so `CashFlows.tsx`'s title falls through to an EMPTY `h2`; `showsTotal` (CFV:1070) drives the heirs' note, which a table of balances owes too.
- CSV: free. `cashFlowsCsv` writes the shown cells, and `nameFor` uses the tab id. Phone: the same `DataTable` scrolls in its frame with Year and Age held.
- Future select, plan select and notes ride unchanged. The paired pick shows the pair on any table tab, as Accounts does; leave it.
- RightCapital: Summary has Total Inflows and Total Outflows as COLUMNS closing each band, then Net Flows. Invested Assets: Beginning | Planned Saving | Employer Match | Planned Distribution | Net Cash Flows | Portfolio Return | Ending. Screens: `rc-cashflow-tax/help-retirement-cash-flows-summary-tab-cash-flows-51.png`, `-02`, `-06`, `…-invested-asset-tab-cash-flows-01.png`; Savings `rc-analysis/savings-tab-retirement-analysis__…13-16-56-2x.png`, `…-13-28-20/30/39/48-2x.png`.

**B2. Savings** (Retirement → Analysis → Savings; working households; an all-retired one sees one chart, SAV:97). `Savings.tsx` draws `kind: 'years'` through `YearBars` (`chartId="sav-years"`) over `yearBarsOptions` (`incomeSourcesOptions.ts:103`). It stacks, takes values below $0 and draws a zero line, so **a deposits-and-market chart needs no viz, CSS or CSP change**. Copy the left-over branch (from SAV:230) for signed ticks. RightCapital's is a cumulative stacked area; it cannot draw a falling year, so use yearly columns.
- Colour law: every series has a slot AND a pattern (`patterns.ts`; the `.b9-years` inks, `chartTheme.css:616-623`). Dots, hatch and lines mean Roth, pre-tax and HSA on this tab. Free: deposits 0 solid, market up 3 `vlines`, market down 5 `cross`.
- Chart text: rem tokens, words from the composer, no `useHTML`. A metric must say "in the steady market" (`rc-screens.spec.ts:7664`). Audit with `auditRc17Text(page, who, {'axis-label': 4, 'legend-item': 2})`.

**B3. Copy.** Cash Flows keys `copy.ts:3589-3731`, slots 8749-8942; Savings keys 3325-3331, slots 12674-12705. `copyGuard.test.ts`: every new SLOT needs a `SLOT_RENDER` sample (:2739); all keys pass the certainty, advice and survival gates. Names: "deposit" (not contribution or saving), "balance", "health premiums", "B9" (not "the tool"), "your plan". `app-words.md` has no row for growth, withdrawals, income or taxes. The app already uses "Invested assets" (3228, 4005) and "taken out" / "put in" on columns.

**B4. Maps totals.** Yes: `inSpecs` / `outSpecs` (MAPS:197-242), summed from PRINTED whole dollars, so an exact Summary total can differ by a few dollars (`mapsRoundingNote`). In sides agree. Out sides differ by "Income not kept".

## C. Tests and gates
- Engine: `ledgerRows.test.ts:146-175` (the reconcile loop; put the growth identity here), `inheritedLedgerReaders.test.ts`, `ledgerAfterRunOut.test.ts` (`shortBy` by hand), `spendingRuleTrack.test.ts:120`.
- **Will red, item 1:** `mapsView.test.ts:498` (tabs equal `['maps','summary','accounts']`). The 4 savings menu ids are not pinned for a working household.
- **Will red, item 2:** `cashFlowsView.test.ts` :215 (top column list), :229 (drills), :303 (**no header may match /Total/**), :593-620 (CSV closing), :923-1009 (premiums line); `rc-screens.spec.ts:3407` `TABLE_WIDEST_COLUMNS`, :3753-3757 and :3853 (premiums line in page and file); `copyGuard.test.ts:1385`; probably `Shell.test.tsx:381` (see D).
- `inheritedRowTotals.test.ts:108` scans the UI for hand-made bucket totals: use the readers.
- e2e that must stay green: RC6 (`rc-screens.spec.ts:3468`: header rows inside 731 px, no sideways scroll), U13 (:3583), gap 5 (:6251: Other inflows spans exactly one column), RC17 (:7647). `csp.spec.ts:447-490` visits Summary, Accounts and Maps by name; a new tab breaks nothing. Add the new tab to the RC6 arm and the new chart to RC17's `dateshort` arm.
- No test counts row fields.

## D. Traps
- **b9-160 (long-term care) and Total out:** if that cost gets its own row field, `Out` must add it or the difference is silently wrong. If it sits inside `spending`, adding it counts twice. Whoever lands second runs the all-seeds identity test.
- Un-drilling the premiums leaves only the surcharge and loans in the Expenses drill, so **the drill disappears on plans with neither** (`drillable`, CFV:541). `Shell.test.tsx:381` presses it.
- `taxPaid` can be below zero in a marketplace year and prints unsigned (`mapsView.test.ts:365`): sum the signed field.
- Never add `irmaaSurcharge` (inside `medicare`) or `loanPayments` (inside `spending`). `taxableYield` is already inside growth.
- Accounts → Withdrawals prints inherited `taken`; the growth tab's withdrawals leave out the part moved to taxable. Say so where an inherited IRA exists.
- Printed cells round down one by one (`moneyGrain.ts:32`), so a printed roll-forward can miss by a few dollars: it owes a rounding line.
- `docs/landmines.md`: :474 `e2e/` is outside typecheck; :532 a one-column group fails the held-name check; :537 a click on a far header scrolls the frame; :767 the Accounts switcher sits outside `[data-cash-flows-controls]`; :1836 headers must break between words; :493 chart words over the credit red.
- `docs/insights/`: 058 (a total is right only when every reader uses it), 134 (a row is the END of its year), 141, 169 (options are not the picture), 175 and 176 (a run-out year in a shared window), 186 and 195 (held names; key the frame), 197 (test a new field where the old input is zero), 218 (a side that has already ended).
- Lines added to `copy.ts` shift line-numbered doc citations: run `pnpm doc:reanchor`, then `verify:doc-stats`. The test count waits for Monday.

## E. Build order
**Item 1 (one commit, predicts none)**
1. SEQ: the three readers already in the tree, plus one for Σ`contribution` alone: `ledgerRowMoneyIn` also holds the credit and one-time money, so it is right for one "Money added" column and wrong under a "Deposits" header.
2. `ledgerRows.test.ts`: the A1 identity over a retired, a working, a credited, a one-time and an inherited run; the run-out row reads no growth; a planted HSA left at run-out shows no fake loss.
3. CFV: add `'invested'` to `CashFlowsTab` and the tab items; an `investedFields(meta)` branch; crumb = the tab's label; the heirs' note. Columns: Starting balance (`balance`, exact in year 0), Deposits, Kept in taxable (`leftOverCredit`), one-time money (id `one-time-taxable`, which brings its note), Withdrawals, Left to someone else, Investment growth (`signed`), Ending balance. Empty ones drop out by `holds`.
4. `copy.ts`: new keys only: tab, columns, one note (growth is after inflation and includes interest and dividends), one rounding note. Bring `workbenchMatchNote` with Deposits.
5. SAV: kind `'growth'`, last in the menu; two parts plus a market-down part; one metric per direction, never netted.
6. Tests: `mapsView.test.ts:498`, a view test, `analysisTabs.test.ts`, `SLOT_RENDER`, the two e2e arms. Close the register entry (`backlog.md:5741`), saying a reader was built in place of its field.

**Item 2 (one commit, predicts none)**
1. SEQ: `ledgerRowCashIn`, `ledgerRowCashOut`, `ledgerRowCashDifference` (undefined with no W or on a working run-out row), `ledgerRowEmployerDeposits`.
2. Test over every dev seed in both futures: difference within $2 of `incomeNotKept` on funded rows; equal to `incomeLeft − shortBy` on retired run-out rows.
3. CFV `summarySpecs`: a total leaf closing each band; Difference (signed) in "Also in this plan"; drop `drillOnly` on `aca-net`, `medicare`, `medicare-extras`; an employer column in Planned saving headed as a part of the deposits; remove `premiumsNote` and its three strings.
4. Update the tests in C; close both register entries (`backlog.md:230`, `:5798`).

**Forks, with one answer each**
- *Does total out include "Income not kept"?* No. Counted in, the difference is $0 every year. Then do not reuse Maps' words "Total outflows": head it "Total spent and saved". "Total inflows" can match Maps.
- *Employer money in the totals?* Out of both, as on Maps. A note says why the put-in columns add to more than the total.
- *Tab name?* "Invested assets", the name Comparisons already uses.
- *Field or reader for the employer share?* Reader: no identity move, no fixture edits, no clash with b9-162 or b9-160.

---

## Appendix B: the code map for items 3 and 4

A second helper read the code at `d4fd6598c` and ran nothing. Its "Item 1" is this spec's item 3 (loans) and its "Item 2" is this spec's item 4 (after the run-out). Its own heading follows.

# Map: Cash Flows Build 5 (loan balances by year; the years after the money runs out)

Read at `d4fd6598c` (worktree `wt-cashflows`). Nothing was run: figures marked (plan) are the plan's, not re-measured.
Short names: CFV = `src/ui/screens/retirement/cashFlowsView.ts`, RDV = `src/ui/screens/retirement/retirementDetailsView.ts`, SPEC = `docs/plans/features/after-run-out-phase-b-build-spec.md`.

## Stale or wrong in the brief

1. **The plan's units do not build what he picked.** SPEC's reader table leaves Retirement Details' income chart "Left alone", its Open Question 2 says no to later years on the plain spending chart, and U16 adds only a pointer line there. U15a to U16 are Cash Flows tables. "The income chart keeps going and marks the shortage" needs a new unit (Commit A below). The engine figures for it exist.
2. **The engine is done and no screen reads it.** `Distribution.ledgerAfterRunOut` is written (`simulate.ts:3186-3210`) and crosses the wire (`engineProtocol.ts:182`, `engineWire.ts:221`, `:310`). A grep of `src/ui` finds no reader.
3. **It reaches your totals item too.** The register's totals entry (`docs/backlog.md:5798`) measured 61 run-out rows where in and out miss by "the unmet need". That figure is `shortBy` on the run-out entry. Do Commit A's carrying step before the totals columns, or the run-out row will not balance and you may add a field the engine already has.
4. Loan step 2 is at `docs/backlog.md:5214`. `loanSchedule.ts:70-72` (declared) and `:98` (written) are right.
5. **Reword clash.** U15a and U15b reword existing Cash Flows and Maps sentences that turn false (listed in "Words" below). Your rule forbids that while b9-157 is in them: add new keys and point the view at them, or hand b9-157 the list.
6. SPEC's AE dollar figures (57,493 / 5,506 / 20,678 / 42,322) predate the 12-19 price, premium and medical growth commits (`1f4a08130`, `44f15d649`, `452483bf7`, `279cf7104`). Do not pin them. Re-derive from the engine run in the test.

## Item 1: loan balances by year

**The walk.** `walk()` (`src/intake/loanSchedule.ts:76-102`) steps month by month from the read month, up to 1,200 months. It returns `paid` by calendar year, `balanceAtStart` by calendar year (each year entered after the read year, before January's payment; the read year holds the read balance) and `naturalPayoff`. `loanSchedule()` (`:108-131`) returns `byYear`, `naturalPayoff`, `payoffLump?`, `lastChargeYear`, and reads `balanceAtStart` only for the lump (`:114`).

**Callers** (none compares the whole returned object, so a new field is safe): `intakeMap.ts:1095` (engine series), `:1879` (money picture events); `workingYearLedgerRows.ts:67`; `loanSchedule.ts:159`; `blueprintView.ts:539`; `drawers/loanFields.ts:59`, `:195`, `:227`; `drawers/oneTimeFields.ts:305`.

**Smallest change.** Add `endBalanceByYear: readonly (number | null)[]` to `LoanSchedule`, index 0 = `firstYear`:
- year before `balanceYear`: `null` (nothing was read yet);
- early payoff year or later, natural payoff year or later: 0;
- else `w.balanceAtStart.get(y + 1) ?? null` (null only past the century).

**Dollars.** The walk is in the loan's fixed dollars (module header `:27-28`). The tables print today's dollars; there is no future-dollar view (`copy.displayTodaysDollarsLine`, `copy.ts:3058`). Divide by `nominalDeflator(startCalendarYear, t, 0)` (`src/intake/priceFrame.ts:38`), the divisor the payments take in `loanPaymentsRealFor` (`intakeMap.ts:1092-1099`). That series is `params.loanPaymentsReal`; it lands on the row as `loanPayments` (`model.ts:1487`), inside `spending`, and shows in the Expenses drill (CFV:383).

**Traps in the figures.**
- Balance and payments do not roll forward in the first year: a year charges 12 payments even if the balance was read in July (header `:16-19`). Never print opening, paid and closing side by side.
- Early payoff: that year pays the balance held at its start, so its year-end balance is 0.
- After a run-out a loan can go unpaid (`loanPaid < loanOwed`) while the walk's balance keeps falling. The run-out row can have it too. One footnote: the balance assumes every payment is made.
- No missing-fact case: every `LoanRecord` field but `payoffYear` is required (`model.ts:4045-4074`) and the drawer refuses a bad payment (`loanProblems`, `:166`).
- ⚑ NEGATIVE (`docs/backlog.md:8209`): never a net worth total without the house. So no "Net Worth" tab, and never subtract a loan from the accounts' Total.

**Where loans show today.** Profile Net Worth (`profileView.ts:923`), Blueprint tiles (`blueprintView.ts:271`, `:538`), Balance Sheet (`src/ui/screens/dashboard/balanceSheetView.ts:116`), the Expenses drill. All show today's balance or the payment, never a balance by year.

**RightCapital, one line:** Cash Flows has a Net Worth tab: Year, Age, asset classes, debts, Net Worth (`rightcapital-ui-reference.md:582`).

**Home.** Cash Flows, Accounts tab: a sixth choice in its table switcher, drawn only when the plan holds a loan. Pattern: the `'end'` case of `accountsFields` (CFV:445), with `balance: true` so a paid-off year prints 0 and a `null` year (read as `undefined`) prints blank (`tableFigure`, `yearTableChrome.ts:128`).

**Trap: do not put balances on `TableMeta` inside `tableRequestsOn`.** The Monday identity tool digests that meta whole (`scripts/engine-sweep/record.ts:290-293`). Pass them in as a `CashFlowsInput` field from `cfAnswer.draft` (`Shell.tsx:1145`). No what-if changes a loan, so one set serves every run.

**Edits, in order (one commit):**
1. `loanSchedule.ts`: the field above.
2. New `src/intake/loanBalances.ts`: `loanBalancesReal(loans, startCalendarYear, years)` gives `{ id, name, endByT }[]`. A new file keeps it out of `intakeMap.ts`, whose changes need an "engine identity" line.
3. CFV: `AccountsTable` gains `'loans'` (`:42`); `ACCOUNTS_ITEMS` (`:618`) filtered by loans present; a pick of `'loans'` with none reads `'end'`; `accountsFields` (`:432`) gets one column per loan by its name; a footnote in `singleFootnotes` (`:714`).
4. `Shell.tsx:1145`: pass it. `cfAnswer` is already in the memo's list (`:1172`).
5. `copy.ts` near `:3625`: table name and footnote. The new keys need copyGuard samples only if they are slots.

**Tests that pin this:** `loanSchedule.test.ts` (closed-form oracle `closedForm`, `:24`; end of 2035 on AE3 = $251,057.43, already derived there), `loanPaymentsReal.test.ts`, `cashFlowsView.test.ts:860-920` (loan column) and `:442` (every Accounts table). Fit arms: `e2e/rc-screens.spec.ts:3539-3600` (switcher), `:5797` (loan column). Seeds: `mortgage` (retired), `dateloan` (working).

## Item 2: the years after the money runs out

**What the engine hands over** (`model.ts:1501-1594`): `{ years }` or `{ unread: true, reason }`; the key is absent when the money lasts. The first entry is the run-out year. Kinds:

| kind | carries |
|---|---|
| `run-out` (`:1551`) | `LedgerYearPaid` plus `alive`, `hsaLeft`. Income, tax and premiums are NOT copied: join the last row |
| `retired` (`:1562`) | `LedgerYearPaid` plus `socialSecurity`, `otherIncomeByPerson`, `taxBilled`, `premiums`, `alive` |
| `working` (`:1581`) | income only; its costs are priced nowhere |

`LedgerYearPaid` (`:1528`): `spendingAsked`, `spendingPaid`, `loanOwed`, `loanPaid`, `shortBy`, `unpaidBills`, `incomeLeft`. Writers: `paidFromRunOutOn` (`simulate.ts:989`), `ledgerYearAfterRunOut` (`:1030`).

**It balances to the cent** (`ledgerAfterRunOut.test.ts:820-828`). Run-out year: income + draws + HSA + inherited + `shortBy` = spending asked + tax + premiums + `incomeLeft`. Later year: income + `shortBy` = the same right side. So a stack of income parts with Shortage on top stands as high as the year's full need, as funded columns do.

**Where each screen ends today**

| Screen | Guard |
|---|---|
| Income, rate, spending charts | `retiredPaidRows` drops the run-out row (`analysisRuns.ts:370`), used at RDV:452; band from `shortYears` (RDV:264); axis `max: ranOutX` (`src/viz/charts/incomeSourcesOptions.ts:155`) |
| Cash Flows Summary and Accounts | the rows end there; `singleRows` (CFV:562) maps them all. Word column "Short year" (CFV:423) |
| Paired form | `composePaired` (`railChrome.ts:751`) by `t`; a missing side is blank |
| Maps | words, no map (`mapsView.ts:373`); end mark `:356` |

**The remaining units against today's code**

- **U15a** (run-out row says what was paid). Still right, every path exists. Carry sites today: `RunRows` CFV:48, `ViewResult` `Shell.tsx:326`, `planRows` `:350`, `slotRows` `:364`, deliveries at `Shell.tsx:418`, `:644`, `:1084` and `whatIfRun.ts:983`, `WhatIfRows` `whatIfRun.ts:835`. Make the member required so typecheck lists the test builders (about 8 files).
- **U15b** (later rows, words row, notes). Right in shape. `FieldSpec.read` takes a `LedgerYearRow` (CFV:224), so add `later?: (y) => number | undefined` per field. The words row needs a new prop on `src/ui/kit/DataTable.tsx`, which has no test file. Never run `rowNotes` or `composeYearTable` on a later year (KTD11).
- **U16** (pair and pointer). `gateSides` copies fields by name (`analysisRuns.ts:155`), so the list stops there until added. With the income chart drawing the years, the pointer matters only on the spending chart.
- **U17** cold read and **U18** whole-file review, blind seats and adversaries: void (project CLAUDE.md, finish plan). Keep: one fresh reader, the register entry (`docs/backlog.md:132`), the changed lines in `docs/architecture.md`, `/distill`.
- **Newer than the plan, not in it:**
  - `heldAtRunOut` (`model.ts:1266`, 12-18): money still shut until 59½ at the run-out. The later years are priced with an empty pool (`priceRunOutTail`, `taxOverlay.ts:2593`), so they ignore that money even after it opens. See Forks.
  - Separate stop years (12-18): a run can now end between the two stops, so `working` entries are ordinary, not rare.

**Engine, saved shape, solver.** Nothing left touches them. SPEC: "Nothing is persisted, so there is no schema change… and no `SOLVER_CODE_VERSION` bump"; U15a and U15b each say `engine identity: predicts none`. KTD12's 170 arms were U14's, already landed.

**Chart and colour law**
- `back-nine-design`: colour is never the only signal. The reference asks for Shortage cross-hatched, on top (`rightcapital-ui-reference.md:499`, `:776`).
- Ready to use: `PATTERN_IDS.cross`, red slot 5, and the CSS for a crossed series in `.b9-years` (`chartTheme.css:622`, `:641`). `RC_PAIRS` already has red beside every income part (`palette.ts:187-188`, `:330-332`, `:369`; green and red is a `cue` row, `:195`). Update their `where` words only.
- **Clash:** the run-out band wears the same red cross (`chartTheme.css:649`), full height. Over a drawn column it reads as "the whole year is short".
- The text audit (`docs/architecture.md` §12, `e2e/hcTextAudit.ts:59-68`) reads the band's label and each legend item: whole, visible, inside the chart, clear of the credit. The label must take the side with room: `ruleBandSide` (`ruleChartsOptions.ts:76`).
- One line of page height matters here (`docs/landmines.md:786`). Keep the new run-out sentence no longer than `rdShortRanOut` (`copy.ts:11995`).

**Seeds that run out.** Steady: `mortgage`, `healthgap`, `paofftrackone` (out 2045, plan to 2052), `pafailingone`, and `failing` and its family (first year). Rough: `date` (2056 of 2059), `retired`, `budgetguardrails`. `dateshort` at low balances gives working years. `mortgage` serves both items. The e2e file confirms `paofftrackone`, `healthgap` (steady) and `retired` (rough); the rest are (plan).

**Arms and tests that will red or need an edit**
- `e2e/rc-screens.spec.ts:7698-7722` (`retired` rough income: band width, and "the band stands beside the last column").
- `:8715` (Maps takes the run-out year from the Summary's LAST row: wrong once later rows print).
- RC6 `:3385-3500`; the held `e2e/held/rc-look.spec.ts:514`, `:640`.
- `analysisTabs.test.ts:592-608` (no column in the run-out year; exact sentence) and the options test for the band.
- `mapsView.test.ts:195`; `cashFlowsView.test.ts:336`, `:642`, `:980-1008`.

**Words that turn false** (new keys, or b9-157)
- When the income chart draws on: `rdShortRanOut` ("drawn hatched, with no figure, and the chart ends there"). The rate and spending charts still need it, so add a second key.
- When the run-out row prints paid: `mapsRanOut` (`copy.ts:8900`), `workbenchApproxNote` (`:3508`, only when the first year runs out).
- When later rows print: `cashFlowsPremiumsNote` "their highest" (`:8859`), `cashFlowsLoanNote` "until the loan is paid off" (`:3615`), `claimsRanOut` (`:10980`), `healthRanOut` (`:11030`), `taxStratRanOut` (`:10911`), `taxStratDetailsRanOut` (`:10926`), `snapshotStatNoTaxRetired` and `…Working` (`:2796`).

## Traps

- `docs/backlog.md:162` ⚑: never work an after-run-out figure out on the screen; never a figure from income alone that leaves out tax and premiums.
- `docs/backlog.md:151` ⚑: never print totals that stop at a run-out as if whole; never "nothing left" or "ahead".
- `docs/landmines.md:1580`: a working year after a run-out has no cost priced. Print its income and words, never "short by 0".
- `docs/landmines.md:472`: many after-run-out words show on no seed, so a green fit run proves little. `:474`: `e2e/` is outside typecheck.
- Insight 175: a run that ends early cuts a shared window. Leave both comparison charts alone.
- Insight 218: a true figure beside a side that has ended misleads; one year hides a worse one. Draw every year.
- Insight 169: test the drawn heights, not the options. `YearBars` rebuilds on its key (`YearBars.tsx:16`), so any new input must join that key.
- Insight 212: thread the new member as required. Insight 186: in a sideways-scrolling table, hold the words row's text at the left edge. Insight 195: the table is keyed by where the reader is.
- Late one-time money and a late Social Security claim are not re-priced after a run-out (`docs/backlog.md:175` and the entry above it). Rows in those years need a note.
- If the long-term care line adds a cost outside `spending`, the later years will not hold it. Ask that session where it lands.

## Build order

**Item 1:** one commit, the five edits above.

**Item 2, smallest version that keeps the laws: 4 units.** The full plan plus the chart is about 7.

1. **A1, carry the list** (half a unit; before your totals item). Required `after: LedgerAfterRunOut | null` on `RunRows`, `ViewResult`, `WhatIfRows` and `ReadySide`, filled at the four delivery sites and in `gateSides`. No screen changes.
2. **A2, the income chart** (1 unit). In RDV's `income` branch (`:496-520`): add points for the run-out year (row parts) and each later year (`socialSecurity`, other income); add a Shortage part from `shortBy`, last in the list so it stacks on top, drawn only when present; include later years in `tops`. In `incomeSourcesOptions.ts`: an axis end separate from `ranOut.year`, the label's side, and a plain band (no hatch) for this chart. New run-out sentence key. The "isn't a withdrawal" share stays on funded years, which it names.
3. **B1, Cash Flows run-out row** (three quarters of a unit). Spending = `spendingPaid`; new "Short by" column beside it; loan payments = `loanPaid`; Income not kept = `incomeLeft`; all with "~". Unread or `working`: blank, with words. New Maps key.
4. **B2, Cash Flows later rows** (1.5 units, two commits). Later rows in the Summary, the Expenses and Income drills and the CSV; the words row; one table note (what is counted, no low-income help, income left is not carried on, HSA money left); year notes for late one-time money, a home sale, a late claim, an unpaid loan and unpaid bills; the eight sentences above ("When later rows print"); the Maps e2e arm.
5. **Left out unless he asks** (about 2 units): the paired form's later years (blank there today) and the pointer lines. If the pair is left, add one sentence saying where a run's later years are.

## Forks, one answer each

- **Does the income chart draw the years, against SPEC?** Yes. It is what he picked.
- **The band on that chart:** keep the band and its label, drop its hatch there, so the cross means Shortage alone.
- **`heldAtRunOut` present:** print and draw no later years. Keep today's ending and its sentence about the money still shut. Showing "short by" the full year beside money that opens at 59½ would be wrong. File the gap in that register entry.
- **Totals on the run-out row:** total out = what was paid (spending + tax + premiums less `shortBy`), with "Short by" beside it; it then equals total in, less any `incomeLeft`. Read it from one function in `src/engine/`, never a sum in the view.
- **Money gone in the first retired year (`failing`):** keep the words in place of the chart, as now; Cash Flows prints its years.
