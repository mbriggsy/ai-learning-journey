# Tax by year (Build 3): build spec and handoff, from b9-162, parked 2026-12-23

**State: nothing is built.** The branch `wt-taxyear` holds this file and no code: it is one commit past `main` at `d4fd6598c`. What
exists is the reading: the brief, two code maps (pasted whole at the end of this file), the neighbours' answers and a design. This file
stands alone; you need no other record. `pnpm verify:doc-stats` was NOT run on it (the laptop had no memory to spare): run it before this
file reaches `main`, and fix or drop any line citation its fourth arm refuses. When the build lands, cut this file down to what stays true.

What I read myself: `taxOverlay.ts` 2357-2505 and 4330-4519, `taxCore.ts` 296-452, `model.ts` 1085-1124 and 1205-1262, `docs/app-words.md`,
`TODO.md`. Everything else below is a helper's map, read but not run. Line numbers are at `d4fd6598c` and drift daily: grep the names.

## 1. What Briggsy ordered, and what he gets

Briggsy ordered these on his build menu on 2026-12-21 as Build 3, in this order:
1. **"Tax rates and brackets, year by year"**
2. **"What makes up your taxable income"**
3. **"The 1040 for any year"**

The job in the tower's words: on the Tax pages he can pick any year of his plan and see the rates and brackets that year, what his
taxable income is made of, and that year laid out like a 1040, the way RightCapital shows them. **The screens re-derive nothing: the
engine writes the split onto the yearly row and the views read it.** No saved-shape step. No change to any answer.

### My five lines to the tower (sent, no objection came back)
1. He gets: on the Tax pages, choose any plan year and see (a) that year's tax split into federal income tax, capital gains tax, the 3.8%
   surtax, state and payroll, with the rate and the top bracket, charted across all years; (b) two new Calibration charts: what taxable
   income is made of, and income against the capital gains brackets; (c) that year laid out like a 1040, with the lines B9 can't fill
   named, never guessed.
2. Files: new files under `src/ui/screens/tax/` and their tests; own blocks in `calibrationView.ts`, `calibrationOptions.ts`,
   `Calibration.tsx`; one new optional field on the yearly row (`model.ts` beside `bracketIncome`, the row write in `taxOverlay.ts`, parts
   from `taxCore.ts`); own keys in `copy.ts`; one row in `routes.ts` and the tests that pin the page lists.
3. Engine: yes, read-only. One new figure on the row, written only when the year table is asked for, outside the gross-up loop. No answer
   moves. Saved shape: no step. Shared copy: new keys only.
4. Neighbours: b9-154 (constants), b9-158 (Tax words), b9-sitdown-8 (same row write). Section 6.
5. Size: 5 units. U1 the split and the income pieces on the row, with a "parts add up to `taxPaid`" test. U2 the tax-by-year page.
   U3 Calibration's two charts. U4 the 1040 page. U5 one fresh reader, pictures at both sizes, ready.

## 2. Rules that bind this build (from the day's rules for builders working side by side)

- **Version 1 comes first.** A menu build never moves an answer for a household that leaves its new fields blank. This build has no new
  field to enter and must move no answer at all. If it would, stop and tell the tower (`b9-sitdown-5`).
- **Commit message line, required** (the change is in `src/engine`): `engine identity: predicts table.steady and table.rough on every key
  that records a table (the new row field only)`. Not "none": the weekly identity recorder digests every key of the year table's rows
  (`scripts/engine-sweep/record.ts:77-131`). The helper read the moving arms as `table.steady.ledgerRows` and `table.rough.ledgerRows`.
  `SOLVER_CODE_VERSION` (32) needs no bump and no pricing-ledger row is owed, because no ranked figure moves.
- **Saved shape is 23 and does not move here.** The rows are never saved (confirmed: `src/store`, `src/crypto`, `scenarioCodec.ts` hold no
  reference to them).
- **Words:** every new sentence follows `docs/app-words.md` (read it: 71 lines). 20 words at most, one idea, active voice and say who
  ("B9 adds the tax"), "Choose" never "select/pick", "B9" never "the tool/we", a tax term keeps its real name with one plain sentence the
  first time on a page, say the number not a pointer. Words never wait on Briggsy; no app wording is his ruling.
- **Review:** one fresh reader per feature, fix what it confirms, no second round. No councils, no reader panels.
- **Look at every page you changed** at 1440x731 (scale 2) and 390x844, with made-up figures (dev seeds, section 7 of the UI map).
  His own figures never go in the repo, a note or a message. Never port 9009 or 9010.
- **Shared files** (`copy.ts`, `model.ts`, the engine's yearly loop, `copyGuard.test.ts`): change only your own keys and blocks, never
  reorder or reformat.
- **Landing:** message the tower "ready" with the review's result, what he will see and the pictures; land only on its "land". After the
  rebase, if `copy.ts` or another doc-cited file moved lines: `pnpm doc:reanchor <main's tip sha>` previews, `--apply` writes; commit the
  docs last; then `pnpm verify:doc-stats`. Before the commit: `pnpm typecheck`, `pnpm lint`, your own test files
  (`pnpm vitest run <files> --maxWorkers=2`; never all of `src/ui`, never `devSeeds.test.ts` whole). `pnpm typecheck` never reads `e2e/`:
  put a throwaway `tsconfig` (`{ "extends": "./tsconfig.json", "include": ["e2e"] }`) in the project folder, run `tsc -p`, delete it.
- **A step that reaches double its size stops.** Bring the tower a cut.

## 3. What the audit, the menu map and the register say

**The audit (2026-12-21), section tax-investment, quoted:**
- *Yearly tax breakdown page* [not built, size S "once the table exists"]. RC: "The Tax Estimate tab charts each year's effective tax
  rate, split into federal, state, payroll and local tax. It also shows the top income-tax bracket and the capital-gains bracket for every
  year." B9: "There is no Tax Estimate tab. B9 shows one income tax figure per year (federal and state together) on Cash Flows, with
  payroll tax on working years, but no yearly rate, split or top bracket."
- *Projected 1040 tax return* [not built, size M]. RC: "For any future year it fills in a copy of the IRS Form 1040 with projected numbers.
  It also offers Schedules 1 to 3, A, B and D, the AMT form and the Social Security worksheet." B9: "Nothing like it. B9 works out most of
  the tax pieces inside its yearly math but never lays them out as a return."
- *Taxable income makeup charts* [partly built]. RC: "The Calibration tab has a stacked chart of what makes up each year's taxable income,
  and another of income against the capital-gains brackets." B9: "Calibration has three charts: tax brackets, Medicare surcharge lines and
  the marketplace limit. These two are missing."
- "DO NOT DOUBLE COUNT... The yearly tax breakdown, the 1040 and the two missing Calibration charts are all gap 10."
- Already built, so don't rebuild: required minimum withdrawals, the 3.8% tax on investment income, capital gains tax with cost basis and
  yearly tax on interest and dividends, taxable Social Security, payroll tax on working years, the marketplace credit.

**The menu map (2026-12-23), rechecked against today's code by my helpers:** its claims hold. The row has one tax figure (`taxPaid`), the
bracket income (`bracketIncome`) and payroll tax in working years. Federal, the surtax and state are never kept apart. The year's
realized gain and taxed Social Security are in `magiComponentsThisYear` and neither is kept. Its size call: the first item is M, not S,
because the split does not exist yet. Its trap for the 1040: "in a working year, 'other investment income' has no kind on record, and the
bracket figure takes its costliest reading (`bracketLineIncome`). Name the lines B9 can't fill; never guess them. Itemizing isn't built,
so Schedule A stays blank."

**The register (`docs/backlog.md`), negatives and limits, quoted by entry title:**
- *No screen gives a home sale's tax in dollars…*: NEGATIVE "never split one year's tax between causes in the UI (R11)". It names this
  build as its home. Splitting by KIND of tax (federal, gains rate, surtax, state, payroll) is not splitting by cause: allowed. Never
  print "the tax your conversion caused" or "the tax the sale caused".
- *No page shows each answer's income tax and Medicare's income surcharge…*: "read from the engine's own per-year figures, never
  re-derived".
- *Calibration draws no bracket-headroom picture…*: recommendation "keep it deferred"; NEGATIVE "a drawn room is a gap in that line's
  income, never an amount to add or convert… no box carries 'convert this'". So the gains-bracket chart draws lines and income, and says
  nothing about room to fill.
- Each of these is a line a 1040 view leaves blank or lumps, and says so: the 10% early-withdrawal tax is never charged; the standard
  deduction is always used (no itemizing, Schedule A blank); investment income is asked only of whoever still works, as one figure of
  unknown kind; "Other" income is all counted for the surtax; the marketplace discount's repayment is never mentioned; no AMT.
- `docs/plans/features/niit-surtax-build-spec.md:89`: "No new screen shows the surtax in its own dollars. It rides inside federal tax
  until map gap 10…". This build is where it gets its own figure.
- No entry by name for the three items; no never-build mark on any of them. `docs/landmines.md` has no entry on a 1040, an effective
  rate or a tax split.

**The plan of record:** gap 10 of `docs/plans/rightcapital-map.md`. `:116` "Per-year tax: effective rate (federal, state, payroll), top
bracket, capital-gains bracket | Lifetime totals only | Gap: S once the table exists. Calibration's 'Key tax components' … and 'Capital
gains bracket' charts land here too (gap 10)". `:117` "A projected 1040 with schedules for any year | None | Gap: M". `:181` "Per-year
tax detail, then a 1040-style year… [NIIT] gets its own figure when this gap splits federal, state and payroll… The yearly yield is one
more part to split out". Update rows 116-117 and order item 10 when the build lands, and `docs/research/rightcapital-ui-reference.md`
`:1051`, `:1064`.

## 4. RightCapital facts, and where they were checked

All from `docs/research/rightcapital-ui-reference.md` (the text descriptions; the screenshots are not on the laptop and not in the repo).
- `:100` the Tax module's pages: **Tax Estimate · Tax Strategies · Tax Analyzer**. Tax Estimate has two tabs: **Estimate · Details**.
- `:658-671` Estimate is one chart with a switcher (effective rate, federal bracket, gains bracket) and a plan picker. The effective rate
  is a stacked area by age: federal blue, state green, FICA orange. Details is form, year and plan selects over a copy of the 1040.
- `:618-623` Calibration's two extra charts ("Key tax components", "Capital gains bracket").
- **Not checked:** what RightCapital divides by for the "effective rate". The reference does not say. Choose one, and print it on the
  page in plain words (my pick: the year's total income before deductions, the 1040's "total income", so the rate matches the 1040 tab).

## 5. Forks I took (say them in the ready message)

1. **One new page, Tax → Tax Estimate**, tabs Estimate = item 1 and Details = item 3. Item 2 = two more entries in Calibration's chart
   switcher. Not a sixth tab on Tax Strategies: four of its five tabs hang on the solve.
2. **Tax Estimate is SECOND in the Tax row, after Tax Strategies.** RightCapital puts it first, and `routes.ts:81` says "each module's
   pages in RightCapital's order". But first means the "Tax" word lands on the new page, which breaks about eight test helpers that click
   "Tax" and expect Tax Strategies (listed in the UI map, section 6), and moves him off his recommendation. Second breaks none.
3. **A working year shows the household's whole tax**, each part labelled: `taxPaid` (what savings add) + `workingYear.taxOnOutsideIncome`
   (the income tax on pay and other income) + `workingYear.payrollTax`. A rate built on `taxPaid` alone reads far too low for a working
   couple. Told to the tower in the five lines.
4. **The capital gains bracket reader is mine to add**, not b9-154's (section 6).
5. **Not decided, yours:** the years after the money runs out have no row (they sit in `ledgerAfterRunOut` with one combined `taxBilled`,
   `simulate.ts:1047`). My pick: the year control spans the rows, as Calibration's does, and the page says nothing about later years.

## 6. Neighbours, and what was agreed

- **b9-154 (the 2027 figures; owns `src/engine/constants/`; never edit there).** It lands AFTER this lane. Build on today's shapes; when
  it rebases it adds its new argument at your call sites, and typecheck lists every one. Its answer, in full substance: after its change
  every federal lookup in `taxCore.ts` takes the run's `priceShift` as its last argument, and nobody multiplies a printed table by
  `chainedIndexShare` themselves. `bracketsFor(filing, calendarYear, priceShift)` gains an argument (two today).
  `capitalGainsTax(gainSubjectToTax, ordinaryTaxableIncome, filing, calendarYear, priceShift)` gains one. `deductionStack(filing, count65,
  magi, calendarYear, priceShift)` keeps its shape. Unchanged: `ordinaryIncomeTax`, `ordinaryPlusCapitalGainsTax` (with `rateFactor`),
  `ordinaryTaxableIncome`, `netInvestmentIncomeTaxLine`, `netInvestmentIncomeTax`, `seniorBonusFor`, `taxableSocialSecurity`,
  `payrollTaxForYear`, and `stateTax.ts`. In `magiLandscape.ts`, `marginalOrdinaryRate`, `nextBracketEdgeAbove` and `bracketTopLineValue`
  each gain a trailing `priceShift`. `priceShift` is the value the year context carries (`OverlayYearContext.priceShift`, or
  `priceShiftOfRun(params)` outside the loop), never a typed 0 in app code. `chainedIndexShare(year)` will mean "share of that year's own
  printed table" and restart at 1 in 2027, so a figure built as 2026 table × share is wrong from 2027 on: **read only through the
  functions.** I told it: don't export the gains ceilings; this lane adds `capitalGainsLinesFor(filing, calendarYear)` in `taxCore.ts`
  beside `bracketsFor`, on today's two-argument shape, reading `zeroRateUpTo` / `fifteenRateUpTo` off the private `federalYear`; it adds
  the trailing `priceShift` on its rebase. Keep this lane's new federal calls in one block at the row write and in the Tax view files.
- **b9-158 (words on the existing Tax pages).** I told it: a new page Tax → Tax Estimate (second), tabs Estimate and Details; two more
  charts in Calibration's switcher; no Tax Strategies tab added. New keys only, prefixes `taxEstimate*`, `taxYear*`, `form1040*`,
  `shellPageTaxEstimate`, `calibrationPieces*`, `calibrationGains*`. None of its `taxStrat*`, `calibration*`, `conversionLine*` keys
  change. The names in use today: "income tax", "payroll tax" (`workbenchLinePayroll`), "tax bracket", "taxable income", "long-term
  gains", "Roth conversions", "Social Security"; if its pass renames one on the Tax pages, match it. **Its answer:** nothing of its
  crosses this lane; it renames, moves and deletes no `taxStrat*` or `calibration*` key and only changes words inside existing keys; it
  expects all seven names to stand and will say so the same hour if one moves; its Calibration edits stay inside the existing charts'
  keys. `workbenchLinePayroll` is lane 2's key (b9-157), not its own: ask there if its words must hold. The words lead (b9-sitdown-7)
  keeps one name per thing for the results pages; what it has fixed that touches this build: "Roth conversion" is the noun and "convert"
  the verb; "withdrawal order", never sequencing; "strategy" means a withdrawal order plus a Roth conversion choice and nothing else;
  pre-tax accounts, Roth accounts, brokerage accounts, HSA (never taxable account or tax-deferred; "taxable" stays for income and tax);
  "Medicare's income surcharge" then "the surcharge", never IRMAA; "the marketplace discount"; "start Social Security", never claim; B9
  as the doer, never we or the tool; "about $N" in a sentence and "~$N" only where a figure stands alone as a mark, never both; a chart
  "shows", never reads or draws. Send your new keys' names to b9-sitdown-7 before the review, so they need no second pass.
  On Calibration "taxable income" means ordinary taxable income only today (note at `copy.ts:3941`): the new pieces chart must not use
  the same two words for a different total without saying so.
- **b9-sitdown-8** adds a field to the same row write (`taxOverlay.ts`, the `ledgerOut.push` at about 4450-4503). Small; whoever lands
  second rebases. No contact was needed yet.
- **The tower is `b9-sitdown-5`.** It hands out lanes, says "land", and promotes to his address. Never promote yourself.

## 7. The design I reached (unbuilt; change it if the code says otherwise)

**The row field.** One optional field on `LedgerLoopRow` (`src/shared/model.ts`, beside `bracketIncome`), named for what it is, for
example `taxParts?: LedgerTaxParts`, written at the single push site in `recordLedgerRow`. Optional, so the four full-row test literals
keep compiling. In today's dollars like the rest of the row. It carries only what the row lacks:
- the year's federal tax at ordinary rates, federal tax at long-term gain rates, the 3.8% surtax, and state income tax, **for the whole
  household year** (in a working year: what savings add plus the tax on pay and other income);
- in a working year with entered investment income above $0, one more honest part (below);
- the pieces the 1040 needs and the row lacks: taxed Social Security, the gain taxed at long-term rates (shown whole: it holds sales, a
  home sale's taxed part, qualified dividends and gain distributions; never add `taxableYield` to it), the working year's entered
  investment income, the deduction used, AGI, ordinary taxable income and the gain left after the unused deduction.
Everything else the 1040 needs is already on the row: `payTaxableByPerson`, `otherIncomeByPerson[].taxable`, `conversion`, `rmd`,
`draw.pretax`, `inherited[]`, `socialSecurity`, `taxableYield`, `homeSaleTaxedGain`, `workingYear.payrollTax`.

**How to compute it without touching the hot loop.** `ledgerOut` exists only on a one-path named-future run, so a ledger-only helper
costs the simulation nothing. Call it under `if (ledgerOut)` after `alloc` is settled (about `taxOverlay.ts:4405-4408`), not at the
`bracketIncome` line (4359): the state tax needs the final draw.
- Federal: add a sibling to `ordinaryPlusCapitalGainsTax` in `taxCore.ts` that returns the parts (deduction, ordinary taxable, gain
  taxable, ordinary tax, gains tax, surtax, each tax times `rateFactor`), the way `ordinaryTaxableIncome` repeats its first lines. Leave
  the original returning a number. Test that the parts sum to it. **Pass `rateFactor`** (it is optional and a forgotten one compiles and
  reads wrong on the higher-taxes run, insight 212). Inputs on the kept year: ordinary = `c.nonSSordinary + c.ssBenefitTaxable`; gain =
  `c.realizedGain`; investment income = `c.realizedGain + ctx.ongoingInvestment` (+ the yield's ordinary part when a yield rides), the
  same sum as `investmentIncomeThisYear` at 4342-4345.
- State: replay `stateIncomeTax` with the arguments the solve uses at 2448-2467 on the final draw (`pretaxDistribution =
  max(alloc.pretax, rmd)`; the DRAWS' own gain, `max(0, alloc.taxable * (1 - taxableBasis / drawPool.taxable))`, never
  `c.realizedGain`; inherited = paced + booked + tail; `homeSale.stateChannels`; `taxableYield.stateBase`; `rateFactor`). The precedent
  is `runOutYearTax` (about 2702), which replays federal and state on converged components and throws if they miss the gross.
- I rejected returning federal and state from `solveGrossWithdrawal` itself: it is the hot path, and a change there owes a timing
  against its parent (insight 228: per-year work once slowed each simulated year 33 to 39%, seen only as CI timeouts).
- **The invariant and its test:** in a year nobody works, the four parts add up to `taxPaid` to the cent (`toBeCloseTo(taxPaid, 2)`),
  never bit for bit (float dust; a marketplace year can differ by up to $0.01). Never overwrite `taxPaid`. No residual line is needed.
- **Working years.** The solve's working branch charges `workingYearFederalCharge` and `workingYearStateCharge` (2478-2495); the tax on
  pay is `workingYear.taxOnOutsideIncome`, whose federal and state parts exist as `lines.taxOnOutsideIncomeParts` (about 2213) and
  payroll's three parts as `lines.payroll`, both flattened at about 3854-3867. Keep them for the new field. `ledgerWorkingYear` is rewritten by a spread
  at about 4522, so put the parts on the new field, not inside a rebuilt literal. With entered investment income I = 0 there is one
  reading and the two halves sum to exactly one return's federal tax. With I > 0 there are three readings (left out, ordinary,
  preferential, about 1902-1909) and the two maxima can pick different ones, so the run's total can sit above any single return. Lay
  the 1040 out on the ordinary reading (the one `bracketIncome` uses) and add one labelled part: the tax B9 adds because it does not
  know what kind of income this is = the run's federal total less that return's tax. Never guess the kind.
- **Pennsylvania:** its tax on PAY is inside the household's own working-year cost, on no tax field (about 2156-2174).
  `meta.stateTaxReading` says which case; the words precedent is `STATE_ON_PAY` (`comparisonsView.ts:577`). Say it; don't invent a figure.
- **Tests (insight 197: test each new field on the branch an older input's zero takes):** put "parts add up" in
  `src/engine/__tests__/ledgerRows.test.ts`. Cover: nobody works; working with I = 0 and I > 0; no priced state, NC, PA; a marketplace
  year; a home sale; a yield; an inherited IRA; a survivor year; the run-out row; the higher-taxes stress. Hand oracles for each part
  already exist (`oneTimeInflow.test.ts:540` `federalByWorksheet`, `:529` `form8960Line17`). Per insight 137, work a 1040 line from the
  IRS form itself (Form 8960 for the surtax, Schedule 1-A for the senior bonus), never from a paraphrase.

**The pages.**
- Route: add `'tax-estimate'` to the ScreenId union and one row after Tax Strategies in `src/ui/shell/routes.ts`; label
  `shellPageTaxEstimate`. Sub-nav and phone menu read `navModules()`. In `Shell.tsx`: tab and year state held in the shell, the
  `figured` list, and a branch in the render chain (a missing branch is a blank page; never a second `main.result`).
- Data: copy Calibration's wiring (`Shell.tsx:1619-1668`): `planRows(run, results.steady, refiguring)`. Steady and rough rows exist
  after every final answer; no new run. Handle every state Calibration handles (no answer, missing facts as doors, withheld, error,
  loading, updating veil, a `ranOut` last row drawn as a band). Compare `answerKey` before pairing rows with the draft's facts.
- Year control: `YearScrubber` (`Maps.tsx:80`) with `scrubberYearsOf` + `scrubberStopIndex`; hold the calendar year in the shell; one
  year shared by both tabs.
- Estimate tab: `YearBars` stacked (federal slot 0 solid, state slot 1 dots, payroll slot 2 hatch: existing pairs, no new CSS), percent
  ticks as `retirementDetailsView.ts:475-493`; add an optional chosen-year mark as `calibrationOptions.ts:48`. Under it, the chosen
  year's readout: each tax part in dollars, the rate, the top ordinary bracket, the gains bracket, and that year's bracket table from
  `bracketsFor` and the new `capitalGainsLinesFor` (through Calibration's frame, the way `bracketTopLineValue` is reached today).
  Bracket tops fall a little each year in today's dollars: per-year values, never a fixed line.
- Calibration: add the two charts to the chart union, `CHART_ORDER`, family and year-span tables in `calibrationView.ts`. Pieces chart =
  `YearBars`. Gains chart = `CalibrationAreas` with its own line-id type for the 0% and 15% tops (the view is typed to `ConversionLine`
  today). Decide whether the `offChart*` readout lines apply to the two new charts.
- Details tab (the 1040): a hand-built table like `AssetAllocation.tsx:194-232` (`th scope="row"`, `tabular-nums`, wraps at 390 px);
  the kit `DataTable` has no totals row and never wraps. A long page is legal if the title, the year control and the table's header sit
  in the first frame at 1440x731. Figures are in today's dollars, so they will not match that year's printed IRS amounts: say so once.
  Name every line B9 cannot fill, with the reason, and leave it blank.
- Tests and gates that red for certain or must be joined: `Shell.test.tsx:459-477` (exact phone-menu list), `routes.test.ts` (add one
  line pinning Tax's order), `copyGuard.test.ts` (`SLOT_RENDER` sample for every new slot; avoid the key prefixes that must hedge:
  `roth`, `control`, `sequencing`, `irmaaStep`, `recDelta`, and `outcome`, `answer`, `date`, `recommend`, `confidence`, `strategy`),
  `yieldEstimateFlag.test.tsx:254` if the new screen draws the yield lines, `colorblind.test.tsx:234` for any new neighbour pair
  (`RC_PAIRS`), `calibrationView.test.ts` and `calibrationOptions.test.ts`. No gate catches an unaudited chart: add fit arms by the
  pattern at `e2e/rc-screens.spec.ts:3036-3130`, and a visit to the page and both tabs in `e2e/csp.spec.ts:587-609`.

## 8. One find outside this build: tell the tower, don't fix it here

**Possible under-tax today, on the rosy side. Read, not run; no register entry found.** The solve taxes `max(pre-tax draw, total
required withdrawals)` (`taxOverlay.ts:2397`), but the ledger takes out each person's own maximum (about `:1329`). Helper's example
with made-up figures: his required withdrawal is $10k on $100k, hers $0 on $400k, and the draw is $10k; then $18k leaves pre-tax, $10k
is taxed, and $8k lands in taxable as already taxed. If it is real, it makes an answer wrong, so it outranks the closed list. It also
means "pre-tax withdrawals" on a new page can read below `draw.pretax + rmdToTaxable` on Cash Flows. Measure it once on a two-person
seed with unequal balances before printing that line. I reported it to the tower with "parked".

## 9. Build steps, in order

1. `/brief`'s findings are in section 10; read sections 7 and 10, then the two maps below, then open only the lines they name.
2. **U1, engine.** `capitalGainsLinesFor` and the parts sibling in `taxCore.ts` with their tests. The row type in `model.ts`. The
   ledger-only helper and the one push-site line in `taxOverlay.ts`. The "parts add up" tests. Commit with the identity line of section 2.
3. **U2, the Estimate tab** on the new page: route, shell wiring, view file, screen file, words, tests.
4. **U3, Calibration's two charts.**
5. **U4, the Details tab (the 1040).**
6. **U5.** Grep `src/`, `scripts/` and `e2e/` for every changed export, page label and row field (insight 153). Typecheck, lint, own
   tests. Look at every page at both sizes on seeds `dip` (working couple), `datenc` (working, North Carolina), `health` and `healthnc`
   (conversions and gains), `homesale`, `retired`, `healthss`, `failing` (one-year run). One fresh reader. "ready" to the tower.
7. Docs when it lands: `docs/plans/rightcapital-map.md` rows 116-117 and item 10; the reference's `:1051`, `:1064`; close or amend the
   register entries of section 3 that this build is the home of.

## 10. The brief (insights that bite here)

- **137, the filing form is the oracle for a tax rule.** Hand fixtures once agreed with a wrong senior-bonus rule for months. Work each
  1040 line from the IRS form. A sentence that lists what counts as income is a tax rule too: say "the taxed part of".
- **197, test a new field on the branch an older input's zero takes.** A planted fault that dropped the surtax on a working couple's rent
  passed 3,166 tests, because `prepareWorkingYearFloor` keeps one reading when entered investment income is 0 and every fixture set it
  above 0.
- **212, an optional argument with a neutral default compiles at every caller that forgot it.** `rateFactor` is optional in
  `taxCore.ts`, `stateTax.ts` and `payrollTax.ts`.
- **153, find the tests a change reaches by search.** Hand-typed lists: Tax Strategies' five tabs (`e2e/rc-screens.spec.ts` 2844, 2932,
  3075; `Shell.test.tsx:565`), page lists per module (`routes.test.ts`), hand-built rows with `bracketIncome:` (`cashFlowsView`,
  `calibrationView`, `railChrome`, `yearTableChrome`, `inheritedRowTotals` tests: a REQUIRED field reds all five), and the tree-wide
  tests (`constants.shape`: a typed bare tax figure reds it; `importCycles`; `acaProbeInertness`, which counts source lines naming the
  ACA flag in `simulate.ts` and `taxOverlay.ts`, so don't name that flag in new code; `copyGuard`; `breakpoint-mirrors`).
- **169, a chart's options are not its picture.** `YearAreas.tsx` keys each chart on a hand-listed set of inputs: add every new input.
  `defer: false` on data labels. Look in a live browser.
- **135, 134, 176, 132:** a 1040 in today's dollars takes its lines from the engine's year, never the printed table; a ledger row `t`
  is calendar year `startCalendarYear + t`; medians do not add, so never draw the split over many futures (the rows are one named
  future); carry the engine's decision, never re-derive it in the UI.
- `TAX_YEAR` is 2026, and changing any `taxConstants` value reds `vintageStamps.test.ts` (b9-154's business, not this lane's).
- Calibration already reuses Maps' scrubber. `Shell.tsx` owns `main.result`. Folder tabs are page state, not routes.

---

# The two maps, whole (read at `d4fd6598c`; nothing was run)

# Map: one year's tax, split (engine side). Read at `d4fd6598c` in C:/wt/taxyear. Nothing was run.
TO = src/engine/taxOverlay.ts, TC = src/engine/taxCore.ts, SIM = src/engine/simulate.ts, M = src/shared/model.ts, HO = src/engine/healthOverlay.ts

## 1. The tax computation, and does it add up to `taxPaid`?
- TC:415 `ordinaryPlusCapitalGainsTax(ordinary, gain, investment, filing, count65, year, priceShift, rateFactor?)` returns ONE number. Inside: TC:427 deduction, :428 ordinaryTaxable, :430 gainTaxable (after unused deduction), :431 ordinary tax + gains tax, :432 NIIT, :434 times `rateFactor` (higher-taxes stress only).
- Part producers: `progressiveOrdinaryTax` TC:111 (private), `capitalGainsTax` TC:314, `netInvestmentIncomeTax` TC:370, `deductionStack` TC:193, `seniorBonusFor` TC:160, `taxableSocialSecurity` TC:255.
- State: `stateIncomeTax(ctx)` src/engine/stateTax.ts:192, one number (NC, PA, FL).
- Payroll: `payrollTaxForYear` src/engine/payrollTax.ts:57 returns {socialSecurity, medicare, additionalMedicare, total}.
- Not modeled: early-withdrawal 10% (register 1604), AMT, itemizing, marketplace-credit payback (the net premium is `premiums.acaNet`, never tax).
- **Fixed point:** `solveGrossWithdrawal(net, ctx)` TO:2357, stops at 1e-7 (TO:865). Retired branch: federal TO:2436, `nextGross = net + federalTax` :2446, state added :2448. Working branch: `workingYearFederalCharge` :2480/:2481, `workingYearStateCharge` :2485. Returns only `{gross, components}` (:2501); federal and state are locals and are dropped.
- Callers in the year loop: `settleAt` TO:3976 (`fundNet` :4019; marketplace years through `solveAcaFundedGross` :4024, HO:507; others :4036). `settleYear` :4202, the bracket-rail search :4065 and the line search :4307 call it many times a year. **The kept year is `settled` / `solved` at TO:4313-4321** (`solved.components`, `solved.grossUpCtx`, `solved.aca`).
- `taxPaidThisYear = grossWithdrawal - before.fundingNet - acaNetPremiumThisYear` TO:4392. It is a leftover, but of a gross built as net + federal + state, where the taxes were priced on the SAME `components` it returns (`nextGross` is returned, not the lagged gross).
- **So the invariant holds, to a tolerance, never bit for bit.** Everything that can make it differ:
  1. adding and subtracting `fundingNet`: float dust (about 1e-10);
  2. marketplace year: the premium funded vs the premium reported, about 1e-6 (HO:205), hard-capped at $0.01 (HO:207, check HO:650);
  3. state recomputed from the final draw (not the converging pass's): under 1e-7 x the rate;
  4. stress `rateFactor`: parts scaled one by one, dust.
  Not causes: real vs nominal (all real), clamps, HSA spend, `paidFromLeftOver`, a run-out year (the draw is capped at what existed, so its tax is on money really drawn).
- No residual line is needed. Test at `toBeCloseTo(taxPaid, 2)`; runOutTail.test.ts:1078-1080 already uses 4 digits and says why.
- **Precedent to copy:** `runOutYearTax` TO:2702 replays federal and state on converged components and throws if they miss the gross. It assumes nothing drawn; the general replay also needs the inputs below.
- **Replay inputs** (all in scope after TO:4408, so NOT at :4359):
  - federal: ordinary = `c.nonSSordinary + c.ssBenefitTaxable`; gain = `c.realizedGain`; investment = `c.realizedGain + ctx.ongoingInvestment` (+ `yieldReads.ordinary` if a yield rides, as TO:4342-4345);
  - state (arguments at TO:2448-2467): `pretaxDistribution = max(alloc.pretax, rmd)`; the DRAWS' own gain = `max(0, alloc.taxable * (1 - ctx.taxableBasis / ctx.drawPool.taxable))`, never `c.realizedGain`; inherited = `paced + booked + tail`; `homeSale.stateChannels`; `taxableYield.stateBase`.
- **Working years (someone works, date route).** `taxPaid` is only what savings add on top of pay. The tax on pay is `workingYear.taxOnOutsideIncome` (federal + state summed). Its parts exist at `lines.taxOnOutsideIncomeParts` (TO:2213) and `lines.payroll` (three parts), and both are flattened at TO:3854-3867.
  - Year's whole tax on the row = `taxPaid + workingYear.taxOnOutsideIncome + workingYear.payrollTax`. `comparisonsView.ts:595` already sums the first two.
  - The charge = max over readings of [full - base] + zeroTax (TO:1993-2000). The pay side = costliest base - zeroTax (TO:2191).
  - Entered investment income I = 0: one reading, so the two sum to exactly one return's federal tax. NC sums exactly too.
  - I > 0: three readings (left out / ordinary / preferential, TO:1902-1909). The two maxima can pick different readings, so the sum is at or above any single return's tax. A Form 1040 on one reading can then print LESS than the run charges. Honest line: "extra tax B9 counts because it does not know what kind of income this is" = total less the ordinary-reading return.
  - To split: parts(full) - parts(base) + parts(zero) on the reading the charge used. `workingYearFederalCharge` does not return which one; a ledger-only helper can redo it from `floor.readings` (`ordinaryBase`, `gainBase`, `investmentBase`).
  - PA: its tax on PAY is in the household's own working-year cost, on no tax field (TO:2156-2174). `meta.stateTaxReading` ('agi-derived' | 'class-based' | 'none' | 'unpriced') says which case; words precedent `STATE_ON_PAY` comparisonsView.ts:577.

## 2. The row
- `LedgerLoopRow` M:1171, extended by `LedgerYearRow` M:1468. Real (today's) dollars, one named path, never a median. Tax fields: `taxPaid` M:1227 required, `bracketIncome` M:1249 required, `workingYear?` M:1257 (`payrollTax` M:1107, `taxOnOutsideIncome` M:1109), `premiums` M:1231.
- ONE push site: TO:4450 inside `recordLedgerRow` (TO:4439); `taxPaid` :4483, `bracketIncome` :4492. Called at :4561 and :4605 (run-out) and :4823 (funded). `decumulation.ts` writes none; a tax-off run is refused (TO:2947, SIM:2637).
- `ledgerYearRow` SIM:944 spreads `...row` and adds pay, other income, Social Security, spending. A new loop field passes through untouched.
- `table.steady` / `table.rough`: `tableRequestsOn` src/ui/workbench/tableRun.ts:532, views :598-603, `paths: 1` on `steadyFuture` / `roughFuture`. A third user is the spending style's `rule` lane (:604), same push site.

## 3. Readers, copiers, literals
- **Not saved: confirmed.** `src/store`, `src/crypto` and `scenarioCodec.ts` hold no reference to the rows.
- Worker: engineProtocol.ts:180 and engineWire.ts:308 pass the whole array (structured clone). No key list.
- `fitEngineCache.ts` caches only `runDateSearch` (:127); rows never enter it.
- CSV: built from Cash Flows' column list (`cashFlowsView.ts`), so a new field stays out unless a column is added.
- `record.ts:77-131` digests every key, one arm per top-level wire field, and `ledgerRows` is top-level on the wire (engineWire.ts:218), so exactly `table.steady.ledgerRows` and `table.rough.ledgerRows` move, on every key with a table. To prove nothing else in the rows moved, skip only the new key inside `digest` as a local edit, then revert it (landmines.md:1521-1525); `--strip` would drop the whole rows arm. The rule lane is never recorded (landmines.md:1526).
- Full-row literals, which break only if the field is REQUIRED: cashFlowsView.test.ts:81, railChrome.test.ts:87, yearTableChrome.test.ts:71, inheritedRowTotals.test.ts:39. Partial rows are cast `as unknown as LedgerYearRow`.
- Whole-row `toStrictEqual` (both sides from the engine, so expected to hold): ledgerRows.test.ts:573, oneTimeInflow.test.ts:120 and :1092, netInvestmentIncomeTax.test.ts:237, ledgerAfterRunOut.test.ts:884 and :906, spendingRuleTrack.test.ts:604. No snapshot or pinned key list of the row found.

## 4. Pieces of taxable income at the row write
| Piece | Where | On the row today |
|---|---|---|
| Wages (after own pre-tax deposits) | SIM:868 | `payTaxableByPerson` |
| Other income, taxable part | SIM:980 | `otherIncomeByPerson[].taxable` (kind unknown: pension, rent) |
| Pre-tax withdrawals as taxed | `max(alloc.pretax, rmd)` | derivable: `max(draw.pretax, rmd)` |
| Roth conversion | `conversion` | yes |
| Inherited IRA | `paced + booked + tail` | `inherited[]`: sum of `booked + taken` |
| Social Security gross / taxed | `c.ssBenefitFull` / `c.ssBenefitTaxable` | gross `socialSecurity`; **taxed MISSING** |
| Interest + non-qualified dividends (one figure, cannot be split) | `yieldThisYear.ordinary` | `taxableYield.ordinary` |
| Qualified dividends, gain distributions, tax-free interest | `yieldThisYear` | `taxableYield` (type M:923) |
| Gain on brokerage sales | not kept; formula in part 1 | **MISSING** |
| Home sale taxed gain | `homeSaleThisYear.taxedReal` | `homeSaleTaxedGain` |
| Entered investment income I (working year) | `before.workingYear.outside.investmentIncome` | **MISSING** |
| Deduction (standard + 65 add-on + senior) | `deductionStack(...)`; people 65+ = `before.regime.count65` | **MISSING** |
| AGI | `nonSSordinary + realizedGain + ssBenefitTaxable` (TO:4347); working year: add B + I | **MISSING** (`irmaaIncome` = AGI + tax-free interest, and only with healthcare on) |
| Ordinary taxable income | | `bracketIncome` (floored at 0, gains not in it) |
`taxableYield` and `homeSaleTaxedGain` are absent on the run-out row (TO:4472-4474), though its tax includes them.

## 5. Brackets by year
- Tables: src/engine/constants/tax.ts:58 `ordinaryBracketsMFJ`, :82 `...Single` (`{rate, upTo|null}[]`), :103/:109 deductions, :118/:130 age-65, :152 `seniorBonus`, :374 `capitalGainsBreakpoints` (`{single, mfj}: {zeroRateUpTo, fifteenRateUpTo}`), :432 `niit`. Payroll: constants/workingYears.ts:37, :47, :57, :68. State: constants/stateTax.ts `stateRateForYear` :501, `stateStandardDeductionFor` :510.
- Moved by year in REAL dollars: brackets, deduction, age-65 and gains lines shrink 0.28% a year after 2026 (`buildFederalYear` TC:62). Frozen lines (Social Security, NIIT, senior bonus, Additional Medicare, NC deduction) divide by `cumulativePriceIndex(year, priceShift)`. The payroll wage base is flat.
- **Call these and never the tables:** `bracketsFor(filing, year)` TC:104; `deductionStack(filing, count65, magi, year, 0)` TC:193; `netInvestmentIncomeTaxLine` TC:353; `marginalOrdinaryRate(taxable, filing, year)` magiLandscape.ts:485 (rate on the NEXT dollar: at an exact top it gives the band above). **Gains lines have no exported reader** (`federalYear` TC:89 is private): add one beside `bracketsFor`, reading `zeroRateUpTo` / `fifteenRateUpTo` off `federalYear`, so the 2027 re-key (`buildFederalYear`) carries it.
- b9-154 is named nowhere in this copy. Its rule is in health-cost-growth-build-spec.md:40-43: key the table by year, divide each row by its own year's price level.
- Calibration already draws bracket tops per year: `lineValueFor(line, frameOf(...))` calibrationView.ts:539 and :215 -> `bracketTopLineValue` magiLandscape.ts:543 -> `bracketsFor`. `viz/charts/calibrationOptions.ts` only draws the points it is handed. It covers tops 10 to 35%; no gains lines.

## 6. Tests and lint
- Put "parts sum to taxPaid" in `src/engine/__tests__/ledgerRows.test.ts` (has `world()`, `dateRows('date', …)` with a working couple, a marketplace run :331, a run-out). Add NC, a home sale, a yield, an inherited IRA, a survivor year, I > 0.
- Independent hand oracles for each part (DND 012): oneTimeInflow.test.ts:540 `federalByWorksheet` (gains worksheet + Form 8960), :529 `form8960Line17`; netInvestmentIncomeTax.test.ts:96; taxableYield.test.ts:154; stateTax.test.ts; payrollTax.test.ts; chainedIndex.test.ts; taxRateScale.test.ts:164.
- Lint in src/engine: no `Date`, `Math.random`, `performance`, `crypto`, `process`, `globalThis`, `self`, `window`, dynamic import; imports only @shared and @engine.
- acaProbeInertness.test.ts:164-165 counts source lines about the ACA flag in SIM and TO; do not name that flag in new code. No pricing-ledger row or solver bump is owed if nothing scored moves (solverCodeVersion.ts:20).

## 7. Speed
- The year loop is hot (many paths x years x trials x passes). The row push is not: `ledgerOut` exists only on a one-path named-future run (SIM:2632, :2650).
- Write it: a ledger-only helper called under `if (ledgerOut)` after `alloc` (TO:4405-4408). Leave `ordinaryPlusCapitalGainsTax` returning a number; add a sibling parts function in TC (as `ordinaryTaxableIncome` TC:441 repeats its lines) with a test that the parts sum to it. Do not add an object to `solveGrossWithdrawal`'s passes. A change inside the loop owes a timing against its parent (landmines.md:1570).

## 8. Register, landmines, the RightCapital map
- backlog 5362 *No screen gives a home sale's tax in dollars…*: ⚑ NEGATIVE "never split one year's tax between causes in the UI (R11)". Names this build as its home. (Splitting by KIND of tax is not by cause.)
- backlog 3813 *No page shows each answer's income tax and Medicare's income surcharge…*: "read from the engine's own per-year figures, never re-derived".
- backlog 8297 *Calibration draws no bracket-headroom picture…*: recommendation "keep it deferred"; ⚑ NEGATIVE "a drawn room is a gap in that line's income, never an amount to add or convert… no box carries 'convert this'".
- backlog 1604 (10% early tax never charged), 5658 (standard deduction always), 2756 (investment income asked only of workers, one figure of unknown kind), 5891 ("Other" income all counted for NIIT), 1060 (discount repayment never mentioned): each is a line a 1040 view would leave blank or lump.
- niit-surtax-build-spec.md:89: "No new screen shows the surtax in its own dollars. It rides inside federal tax until map gap 10…".
- landmines.md:1612 (health sink's `agi` leaves out a working year's pay and I: do not reuse it), :1617-1618 (investment income is its own argument, each reading its own base), :1584 (`priceShift` comes from context in run code; a literal 0 only in readers of the plan's own run).
- landmines.md: no entry on a 1040, an effective rate or a tax split found.
- rightcapital-map.md:116: "Per-year tax: effective rate (federal, state, payroll), top bracket, capital-gains bracket | Lifetime totals only | Gap: S once the table exists. Calibration's 'Key tax components' … and 'Capital gains bracket' charts land here too (gap 10)". :117 "A projected 1040 with schedules for any year | None | Gap: M". :181 "Per-year tax detail, then a 1040-style year… [NIIT] gets its own figure when this gap splits federal, state and payroll… The yearly yield is one more part to split out".

## Traps
1. **Possible under-tax today (read, not run; no register entry found).** The solve taxes `max(draw.pretax, Σ RMD)`, but the ledger takes out each person's own max (TO:1329). His RMD $10k on $100k, hers $0 on $400k, a $10k draw: $18k leaves pre-tax, $10k is taxed, $8k lands in taxable as already taxed. Rosy. "Pre-tax withdrawals" here will then be below `draw.pretax + rmdToTaxable` on Cash Flows.
2. The year picker has no row after the money runs out. Those years are in `ledgerAfterRunOut` with one `taxBilled` (SIM:1047); its federal/state split exists in `RunOutRetiredEntry.tax` and is summed away.
3. In a working year `c.ssBenefitTaxable` is already figured with pay and I in it, while `c.nonSSordinary` and `c.realizedGain` leave pay and I out.
4. `c.realizedGain` holds sales + home sale + qualified dividends + gain distributions. Show it whole or subtract; never add `taxableYield` to it.
5. Unused deduction shelters gains (TC:429): ordinary income less deduction can be $0 with deduction left over, so "income minus deduction" must be done on the total.
6. NIIT ignores the deduction, and its base is not the gain (it holds rent and interest too).
7. `ledgerWorkingYear` is rewritten at TO:4522 by a spread; parts added there survive, a rebuilt literal would drop them.
8. A two-stop couple's row is a working row until the LAST stop; the years between look retired for one person only.

---

# UI map: tax by year, two Calibration charts, the 1040 page
Read in `C:/wt/taxyear/projects/the-back-nine` (all paths below are under it). Nothing was run: line numbers are read, timings are the repo's own notes.

## 1. The Tax area and where the new pages go
`src/ui/screens/tax/`: `TaxStrategies.tsx` the page frame and its 5 folder tabs · `Strategies.tsx`/`strategiesView.ts` goal pick, Find, Winner card · `Summary.tsx`/`summaryView.ts` two bars after a solve · `Calibration.tsx`/`calibrationView.ts` income against lines, no solve needed · `Comparison.tsx` + `Details.tsx` over `taxRunsView.ts` (only beside an active Winner card) · `__tests__/`.
- **RightCapital's order** (`docs/research/rightcapital-ui-reference.md:100`): Tax = **Tax Estimate** · Tax Strategies · Tax Analyzer; Tax Estimate has two tabs, **Estimate · Details**. `:658-671`: Estimate = one chart with a switcher (effective rate, federal bracket, gains bracket) and a plan picker; effective rate is a stacked area by age (federal blue, state green, FICA orange). Details = form, year and plan selects over a copy of the 1040. Calibration's two extra charts: `:618-623`. Map rows: `docs/plans/rightcapital-map.md:116-117, 181-183`.
- **Recommended home:** one new page **Tax Estimate**, tabs Estimate = (a) and Details = (c); (b) = two entries in Calibration's switcher. A sixth/seventh tab on Tax Strategies would be wrong: four of its tabs hang on the solve.
- Screenshot names (`:660`): `rc-cashflow-tax/help-tax-tax-estimate-effective-tax-rate-51-later.png`, `…-estimate-tab-tax-estimate-51-later.png`, `…-details-tab-tax-estimate-51.png`, `-01.png`. **Not on this laptop** (`:33-36`), not in the repo; the text descriptions stand.
- **Add a page:** `src/ui/shell/routes.ts:30-52` ScreenId union (add `'tax-estimate'`); `:123` the one Tax row (add a row `{ module:'tax', page:'estimate', … }`); label `shellPageTaxEstimate` beside `copy.ts:2865`. Sub-nav (`Shell.tsx:2199-2208`) and phone menu both read `navModules()` (`routes.ts:197`): no list to edit.
- **Row order is a choice with a cost:** first = RightCapital's order, but the "Tax" word then lands on Tax Estimate (`routes.ts:210`) and `#/tax/<unknown>` too, which reds the places in section 6's last row. Second = none of those move. Order rule in the file: "each module's pages in RightCapital's order" (`:81`).
- **Shell.tsx wiring:** `:1530-1541` tab/chart/year state held in the shell (survives a page move); `:1914-1925` `figured` (add the screen: stale/aged banner + stale lines; `figuredPage` follows); `:2222-2420` the render chain (add a branch with `{leave}{staleBanner}`; nothing falls through, a missing branch is a blank page).
- **Add a tab:** the page's own state, not routes: `TaxStrategies.tsx:14-22` (union + `ALL_TABS`), `:47-57` the panel switch. A new page copies this file's shape (`PageFrame` + `DisplayDoor`).

## 2. How a Tax page gets its data
- Rows: `Shell.tsx:625-652` runs steady AND rough on every FINAL answer whichever page shows; `:350-361` `planRows(run, results.steady|rough, refiguring)` returns `RunRows` (`cashFlowsView.ts:48-58`: loading · error · withheld+words · ready{rows, meta, updating, answerKey}). **Copy `Shell.tsx:1619-1668` (Calibration)**: no selector, no solve. A new page needs no new run.
- Calibration reads STEADY only (`:1639`); Comparison/Details have a Market select (`FutureSelect`, `taxFuture` `:1534`). Titles name the market: `slots.taxStratInMarket(title, steady)`; rough also needs `roughCaption` (`taxRunsView.ts:263-272`).
- Chart list pattern: `calibrationView.ts:61-75` (union, label, title, order) · `:98-102` FAMILY · `:206-210` INCOME per chart · `:230-237` years a chart spans · `:524-527` a chart with no year is absent, never empty · `:507-670` the composer.
- **States every page must handle:** (i) no committed answer: `noAnswerWords(waiting)` `:1604-1616` (failed answer, missing facts, idle, indeterminate, withheld), missing facts drawn as doors by `MissingFactsWords` (`:1656-1667`); (ii) committed but `run.kind==='withheld'` (Social Security alone, no date): page words, never Cash Flows' "table" words (`:1808-1813`); Calibration misses this and prints `WITHHELD_WORDS`; (iii) `withheld`/`error`/`loading` from RunRows (`calibrationView.ts:510-514`); (iv) `updating`: `LoadingVeil` (`Calibration.tsx:64`); (v) a `ranOut` last row (what the year asked for, `src/shared/model.ts:1167-1170`): charts band it, never a column.
- **Dollars:** rows are today's (real) dollars (`model.ts:1172` on; `displaySettings.ts:11-12`). The "Today's dollars" door only states that; there is NO future-dollars switch. Its one effect here is the time axis, ages or years: pass `display.timeAxis` into `comparisonAxis(meta, timeAxis, …)` (`taxRunsView.ts:228`). A 1040 in today's dollars will not match printed IRS line amounts of that year: say so.
- Notes the page owes where they apply: spending-style line `planRuleScope(committedAnswer)` (`:1648`), state clause `taxStateClause` (`:1669`), entered-stop line `slots.enteredStop` (landmines `:1052`), brokerage-yield lines `yieldEstimateFlags` + `YieldEstimateLines`.

## 3. Year picker: copy `YearScrubber`
- `src/ui/screens/retirement/Maps.tsx:80` `YearScrubber({ scrubber, heading, keyLine, onYear(t) })`; already reused by `Calibration.tsx:89-97`. Build its props with `scrubberYearsOf(meta, rows)` + `scrubberStopIndex(years)` (`mapsView.ts:321, 332`); clamp as `calibrationView.ts:571-583`; hold the calendar YEAR (not index) in Shell (`calYear`, `:1540`).
- A11y is done: Base UI Slider, sr-only label, `getAriaValueText` = `years[i].spoken` ("2048: Sam is 87…"), arrow keys, a one-year run draws no slider (`:93`). Test hook `[data-maps-thumb] input`.
- No `YearSelect` exists. For the 1040, RightCapital's year select = kit `Select` (`src/ui/kit/Select.tsx:29`, string values, `label` required, `describedByIds`). One shared year across both tabs is the simplest: use the scrubber on both.
- Cash Flows' drill (`CashFlows.tsx:174-181`) moves focus to the panel title on a swap: not needed for a year change (the readout changes in place, no live region).

## 4. Chart kit
- One wrapper `src/viz/charts/Chart.tsx:33` `Chart({options, className, chartId})`; `chartId` becomes `data-chart`. Pure options builders beside it. Components lazy-loaded inside `ChartSeat` (`Comparisons.tsx:28`); charts keyed on their picture (`YearAreas.tsx:13-24`).
- **(a) tax rate split and (b) income pieces: `YearBars`** (`YearBars.tsx:12`, builder `incomeSourcesOptions.ts:112`): any number of `sources {id,name,colorIndex,pattern,points}` stacked bottom-up, own `ticks`, percent or dollars, `ranOut` band, legend. No new chart code. Percent example: `retirementDetailsView.ts:475-493` (ticks via `niceLattice`+`buildYTicks`+`slots.analysisPercent`); its host `RetirementDetails.tsx:137-149`; parts table `:107-128`. It has NO chosen-year mark: add an optional `chosenYear` plot line as `calibrationOptions.ts:48` does (class `b9-cal-chosen`, scoped to `.b9-cal` in `chartTheme.css:392`).
- `StackedAreas` (`stackedAreasOptions.ts:279`) looks closer to RightCapital but its five sources are hard-typed (`:71-94`).
- **(b) gains brackets: `CalibrationAreas`** (`YearAreas.tsx:35`, `calibrationOptions.ts:37`): one or two areas plus thin lines named at their right end. The builder takes string ids; the VIEW is typed to `ConversionLine` (`calibrationView.ts:82, 98, 111`), so gains tops need their own line id type or a widened union. **Top-bracket charts in (a)** are a step line: nearest is `ruleLineSeries` (`ruleChartsOptions.ts`); a one-source `YearBars` with percent ticks is the no-new-code form.
- **Colour + second cue:** `RC_SERIES` slots (`palette.ts:145-160`), patterns `patterns.ts:22` (hatch, dots, lines, cross, vlines, zigzag); inks per pattern are set per chart class (`.b9-years`, `chartTheme.css:617-648`: hatch=orange, dots=green, lines=sky, vlines=light green). Federal blue(0) solid / state green(1) dots / payroll orange(2) hatch works with no CSS, and all three pairs are `floor` rows. Reuse Retirement Details' parts for income (Social Security 9 solid, other income 3 vlines, pre-tax 2 hatch, inherited 13 zigzag). **Any new neighbour pair needs an `RC_PAIRS` row** (`palette.ts:184`), and any two parts can touch when one is $0.
- Table beside a chart: none of the charts offers one; the chosen year's readout in words does that job (`Calibration.tsx:99-120`).
- **Money tables:** kit `DataTable` (`DataTable.tsx:96`; `labelledBy, columns, rows, rowKey, busy`): tabular digits, no `$`, negatives in parentheses, scrolls in its own frame. **No totals row or section support**, `td` never wraps (`:184`), a non-lead row header wraps at 192 px (`:179`): poor for 35 long line labels on a phone. For (c) follow the hand-built two-to-four-column table in `AssetAllocation.tsx:194-232` (`th scope="row"`, `tabular-nums`, wraps, fits 390 px), totals in semibold.

## 5. Words
- `src/ui/copy.ts`: flat strings `copy` (`:87`), Tax block `:3902-4055`; functions `slots` (`:6250`), Tax block about `:10546-10950`. Prefixes in use: `taxStrat*` (Tab, Row, Chart, Source, Table, Col, Details, Compare, Summary…), `calibration*`, `taxAlloc*` (Investment), `conversionLine*`, `trayRoth*`, `shellPageTax*`. **Free: `taxEstimate*`, `taxYear*`, `form1040*`.** Existing payroll words to reuse: `workbenchLinePayroll` 'Payroll tax' (`:3548`), `workingLedgerPayrollTax` (`:660`).
- `src/ui/__tests__/copyGuard.test.ts`: every `copy` string passes false-certainty, advice-verb, survival-claim (`:154-170`); every new SLOT needs a sample in `SLOT_RENDER` (`:710`, exhaustive by type and at `:2740`) and passes the voice gates (`:2743`). Avoid prefixes `roth, control, sequencing, irmaaStep, recDelta…` (must hedge, `copyGuard.ts:112`) and `outcome, answer, date, recommend, confidence, strategy` or a name holding `readout/verdict/headline` (no digits, no superlatives, `:64-73`). A key naming `survivor` bans dies/death/widow. "Never/doesn't run out" is banned everywhere.
- `docs/app-words.md`: ≤20 words a sentence, aim 12 · one idea, one instruction · active, say who ("B9 adds the tax") · simple tenses · one word per thing · ≤3 nouns in a row · condition first · keep small words · ≤6 sentences under a heading · label carries the question · say the number, not a pointer · tax terms keep their real name with one plain sentence the first time · cut first, never cut a fact that keeps the answer honest · "Choose", never "select/pick".
- Names here: **B9** (never the tool/engine/we), **your plan**, **stop working**, **passes / on your own**, **deposit**, **balance**, **health premiums** (word list `:40-62`). The list has NO row for tax, bracket, taxable income, Social Security, withdrawal, Roth conversion or capital gain; the app today says "income tax", "payroll tax", "tax bracket", "taxable income" (= ordinary only on Calibration, note `:3941`), "long-term gains", "required withdrawals", "Roth conversions", "Social Security".

## 6. What reds, and what to add
| File · arm | Add |
|---|---|
| `src/ui/shell/__tests__/Shell.test.tsx:459-477` phone menu, exact page list | the new label, in order |
| `Shell.test.tsx:865-870` missing-fact words · `:902-912` failed/idle words · `:974` StaleBanner routes | a row for the new page (not red by itself; the pattern to join) |
| `Shell.test.tsx:565`; `e2e/rc-screens.spec.ts:2844, 2932, 3075` exact five-tab list | only if a Tax Strategies tab is added |
| `routes.test.ts:18-26` pins every module's pages except tax; `:48` round-trips every row | one line pinning tax's order |
| `src/ui/__tests__/yieldEstimateFlag.test.tsx:254` exact list of files drawing `<YieldEstimateLines` | the new screen file, if it draws them |
| `src/viz/__tests__/colorblind.test.tsx:234` measures every `RC_PAIRS` row; `:322` reads Calibration's strokes from the CSS | rows for new pairs; new line hues |
| `copyGuard.test.ts:2740` | slot samples |
| `calibrationView.test.ts`, `calibrationOptions.test.ts` | charts list and new composers' cases |
| **Only if Tax Estimate is FIRST** (they click "Tax" and expect Tax Strategies) | `rc-screens:685, 2809`; `chart-text-rv.spec.ts:51`; `csp.spec.ts:236, 589-591`; `recSaveNoAutoWrite.test.tsx:265`; `recommendationSaveGesture.test.tsx:365`; `e2e/held/rc-look.spec.ts:50` · then click the sub-nav link too |
- `rc-screens:161` reads `navModules()`: safe. `caddie-walk.spec.ts:3082, 3096` iterate `ROUTE_ROWS`: a new page is walked by itself; its folder tabs are not.
- **No registry of charts exists**: an unaudited chart stays green. Add arms by the pattern at `rc-screens:3036-3130`: `hcAudit`/`assertHcText` with required texts and counts, `hcMarks`/`hcMarkFailures` (`e2e/hcTextAudit.ts:50, 115, 226, 255`), `noSidewaysScroll`, both sizes. `chart-text.spec.ts` is the fan only: nothing to add.
- `csp.spec.ts:587-609`: add a visit to the page and both tabs (project law for the shell arm).
- Harness partition: arms inside `rc-screens.spec.ts` need nothing; a NEW spec file must go in `playwright.config.ts:35` `testIgnore` and `playwright.fit.config.ts:34`.
- `verify:doc-stats` arm 4 checks only that a cited line EXISTS, so added lines never red it; they do make cites wrong (many `copy.ts:NNNN` in `backlog.md`, `after-version-1.md`): `pnpm doc:reanchor`. Docs to update: map rows 116-117 and item 10, ref `:1051, :1064`.

## 7. Fit law
- Sizes: `REAL` 1440×731 @2, `PHONE` 390×844 @3 (`e2e/reviewSurface.ts:21, 88`). A chart page: the first frame at REAL holds title, tabs, switcher, chart, scrubber and readout; notes may follow below (`rc-screens:3077-3079`; Calibration's chart is 300 px, `Calibration.tsx:28`). Phone: order and reach only, never sideways page scroll.
- A long table is legal: the PAGE scrolls down; at REAL the first frame holds the title, the selects and the table's header rows (`rc-screens:3485-3494`, Cash Flows); wide tables scroll sideways inside `[data-table-frame]` only. So a 35-line 1040 may run down the page with its year control and header in the first frame.
- Landmines (`docs/landmines.md`): `:473, :474, :492` e2e is not typechecked and the dev server strips types · `:719-731` pinned clock freezes redraws: set reduced motion before the first navigation, data labels `defer:false` on the series · `:769` a legend that pages is cut unseen: assert `.highcharts-legend-navigation` hidden · `:493` no chart word over the credit · `:736-745` a `figured` page gains a banner of about 46 px on stale seeds · `:746, :782` run heavy arms few at a time · `:1239` Calibration changes words with no busy flag · `:1810` never a second `main.result` · `:1801` compared charts share one scale, keyed.
- `:732` (`assertOneVisibleCaveat`, `verdictDescribedBy`) is stale: neither exists in the code now, only in comments. No caveat to add.
- **Clone section** (`.claude/skills/back-nine-design/SKILL.md:12-32`): reference and Act 6 plan outrank `frontend-design`; load `dataviz` for chart units · colours only from `theme.css` / `palette.ts`; muted text stone-600, blue words blue-ink · every neighbour pair a row of `RC_PAIRS`, colour never alone · kit parts only, every word a prop, tiers `wide:`/`laptop:`/`compact:`, no literal sizes, no truncation or ellipsis · Highcharts styled mode, no runtime `<style>`, no animation library.

## 8. Seeds (`src/ui/devSeeds.ts:2333`; open `/?seed=<key>`, lands on Snapshot; then `#/tax/…`)
- **Working couple:** `dip` (57/57, $75k + $35k pay, no state, $34k conversions in 2030-33) · `tablewidest` ($262k + $188k pay, widest table) · `datenc` (working, North Carolina).
- **Retired, conversions and realized gains:** `health` (61/59, brokerage $900k on $800k basis, $20k conversions 2026-29, Social Security from 67) · `healthnc` the same in North Carolina (federal AND state) · `healthline` fills to the marketplace limit · `homesale` one year with a taxed gain near $438,800, North Carolina.
- **Social Security:** `retired` (66/65, claims at 67, one IRA) · `buckets` (IRA, brokerage with $150k gain, Roth) · `healthss` (both claim at 62). Only three seeds hold a conversion of their own (`:777, 1023, 1732`), plus their spreads.
- **Edge:** `failing` (a run of one year), `inherited` (two inherited IRAs), `budgetguardrails` (a spending style).
- Time to data: rows are asked only after the FINAL answer. Date seeds: `dip` 55-60 s on a quiet laptop, up to 170 s seen (`landmines:782`). Retired seeds: not confirmed (no recorded figure; the harness allows 150 s, `FINAL_TIER_MS`). Styled date seeds 120-250 s. No solve is needed.

## Traps
1. `taxPaid` in a working year is ONLY what savings' own income adds; tax on pay is `workingYear.taxOnOutsideIncome` (federal and state together) and `workingYear.payrollTax` (`model.ts:1097-1109, 1225-1227`). A rate off `taxPaid` alone reads far too low for a working couple.
2. `bracketIncome` is ordinary taxable income, not Form 1040 line 15: long-term gains and qualified dividends are left out (`model.ts:1242-1249`).
3. Bracket tops FALL a little each year in today's dollars (`calibrationBracketsNote`), so a flat income can change bracket: draw per-year lines, never a fixed plot line.
4. The 3.8% surtax has no dollars on any screen and is promised its own figure in this build (map item 10; the yield's tax too).
5. The two new Calibration charts must join `CHART_ORDER`, or a plan with no such year must leave them out: the CSP arm (`csp.spec.ts:601`) and `ChartTitle` treat one chart as a plain title.
6. Calibration's `offChart*` readout lines (`calibrationView.ts:594-597`) print on every chart but their own: decide whether the two new charts want them.
7. `ChartSeat`'s `height` accepts only 236, 244, 280, 360, 156, 140 (`Comparisons.tsx:22`); 300 is not in it, so Calibration passes none.
8. Rows printed beside words from another answer: compare `answerKey` as `calibrationView.ts:513-519` does before pairing rows with the draft's facts.
