# Lane `downsize`: downsizing or moving

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.
>
> **Lane orders.** Branch `wt-downsize`, cut from `origin/main`. The forks in section 7 are decided as picked; build on them. U1 comes first because
> gaps b and e in section 2 read too good today.
> - **U1** is `ready/downsize-1`, wanted by Wednesday 2026-12-30, noon Eastern, for that evening's promote. Words only: no shape, no solver version.
>   Check each new sentence against what the run does, with a test for the tray's note on a plan that holds a yearly purchase and no budget.
> - **U2** takes **saved shape 51**. Another lane, `true-costs`, holds 50 and lands first; build on main as it is, and renumber when 50 is there. Before U2, the
>   three blind plan readers on your plan for U2 and U3 together (`playbook/plan-readers.workflow.js`).
> - **U3** takes **solver version 43**, no pricing row. Another lane may take a number first: renumber at your last rebase.
> - U2 and U3 are `ready/downsize-2` and `-3`. They land after January 2, never before: no hurry, and no cut check.
> - Before each `ready/`, one fresh reader, the unit files your change reaches, and before `-2` and `-3` the whole unit suite once, in shards side by side.
> - Measure gaps b and e once, on a made-up couple, before U1: the odds with and without the missing cost. Put both in the report.


Project: `projects/the-back-nine`. Lines are at HEAD `49c99b1f3`, read in the code, not run. Read first: `CLAUDE.md`, `docs/app-words.md`, `docs/plans/features/one-time-money-in-build-spec.md`, `docs/plans/features/spending-by-year-build-spec.md`, `docs/architecture.md` §7.3. Couples below are made up.

**Short answer: a screen job.** The entries that exist already give the right answer on both routes (retired and still working), with one gloomy exception: a mortgage paid off by the sale. What is missing is one place to enter the move, and a what-if that moves all of it.

## 1. What the couple gets

They pick the year they sell. B9 adds the money freed, taxes the gain, ends this home's costs and starts the next home's (bought or rented). Trying a later year moves all of it.

**RightCapital**, only as the repo has it: a "Goals → Primary Home Relocation card that prices the capital-gains tax", read second-hand (`one-time-money-in-build-spec.md:34`), which "also models the next home" (`:69`); and the tray's "Existing asset sales" rows, a dropdown each (`docs/research/rightcapital-ui-reference.md:400-404`). No repo doc says whether its card changes housing costs.

## 2. What works today

Example: they sell in 2031 for $700,000 after fees, buy for $400,000, and yearly housing costs fall from $24,000 to $14,000.

1. **Income → Add → Home sale.** Year 2031; sale price $700,000; money left to invest $300,000; next home $400,000 (0 if renting); what they paid; main home, yes. B9 adds the $300,000 to the taxable account at the end of 2031 and taxes the gain in 2031.
2. **Goals → Add → Purchase, "Costs of this home".** $24,000, every 1 year, from the plan's first year, last year 2031. Take the $24,000 out of Expenses, and out of the working-year cost if anyone works.
3. **Goals → Add → Purchase, "Costs of the next home" or "Rent".** $14,000, every 1 year, from 2032, no last year. It can rise at its own rate.
4. **A mortgage: Net Worth → Loans.** Set its early payoff year to 2031, and do not take it off the money left to invest.

Shortcuts: where the next home costs more, one purchase for the extra is enough. On a retired plan with budget lines, a line's own start and end years work too (`BudgetLines.tsx:276-298`). Purchases keep their calendar year whatever stop is tested (`src/intake/purchases.ts:37`; `purchases.test.ts:93`), and a working year charges them as their own line (`simulate.ts:1174`).

**What comes out wrong, missing or awkward**

| # | What | Lean |
|---|---|---|
| a | The payoff is charged from that year's income and savings, taxed as a withdrawal, before the sale's money lands at year end (`intakeMap.ts:1328-1345`; `taxOverlay.ts:5496-5507`). A couple short of savings can run out that year and lose the sale's money | gloomy |
| b | A what-if that leaves the sale out keeps the cheaper costs from 2032. The tray's warning prints only on a plan with a budget (`trayView.ts:1090`) and speaks of spending lines, never purchases | **rosy** |
| c | A what-if that moves the sale later moves neither the costs nor the payoff year. The tray's loan row cannot follow: it refuses a later payoff (`loanSchedule.ts:265`, `year-later`) | mixed |
| d | The sale drawer sends housing costs to Expenses, and while they work adds that lines "can't match the sale's year exactly" (`homeSaleHousingLine`, `copy.ts:9346`). Purchases on Goals have done that since 2026-12-23; it never says so | misleads |
| e | Next home dearer than the sale: the drawer names only a loan for the rest (`homeSaleNextOver`, `copy.ts:9329`). `nextHomeReal` is read by net worth alone, so if savings pay, nothing is charged unless they add a purchase | **rosy** |
| f | Costs entered as purchases are not in Snapshot's month of expenses (`cashCushionView.ts:155-169`), and do not stop with the care card's "stop expenses" box (`simulate.ts:1050-1062`, then `:1089`) | small |
| g | Property tax and home-loan interest stop counting as deductions after the sale "even if you buy another home" (`taxDeductions.ts:94`; said at `copy.ts:13832`) | gloomy, small |
| h | Four pages for one decision (Income, Goals, Net Worth, Expenses) | awkward |

## 3. What must be built, and where

**The yearly loop is not touched** by any unit. The saved shape changes in U2 only; U3 bumps the solver version.

**The sale (exists).**
- Form and refusals: `src/intake/oneTimeInflow.ts:306-408`. Params: `:201-219`, `:247-254`. Drawer: `drawers/HomeSaleDrawer.tsx`. Its save, delete and lines: `drawers/oneTimeFields.ts:135` (delete), `:275` (save), `:312` (next-home gap), `:366` (loan words), `:383` (read-back).
- Params read at `intakeMap.ts:1038` and `:1190`. Net worth: `src/intake/netWorth.ts:102-159`. What-if: `whatIf.ts:627-662`; `:391` says which choices are shut.
- Tests: `intake/__tests__/oneTimeInflow.test.ts`, `whatIf.test.ts`, `netWorth.test.ts`; `drawers/__tests__/homeSaleDrawer.test.tsx` (`:229`, `:312-317` pin the housing sentence, `:429-474` the loan words); `retirement/__tests__/trayView.test.ts:1561-1579`; `ActionItemsTray.test.tsx:1150-1179`; `copyGuard.test.ts:1168-1187`, `:1779-1781`; `e2e/rc-screens.spec.ts:2244` and `:7334` (`?seed=homesale`, `devSeeds.ts:1321`).

**Purchases (exist).** Record: `PurchaseRecord` (`model.ts:4838`). Codec: `checkPurchaseV30` (`scenarioCodec.ts:1088`), also used by the `new-purchase` lever (`:1828`). Every reader of the saved list:
- run and events: `intakeMap.ts:1307`, `:1726`, `:2319`
- intake: `budgetForm.ts:346`, `:361`; `workingCostFace.ts:75`; `workingYearLedgerRows.ts:133`, `:365`; `workingYearLeftOver.ts:276`; `oneYearCosts.ts:26`; `whatIf.ts:728`
- screens: `profileView.ts:1209`, `blueprintView.ts:621`, `drawerHost.tsx:76`, `balancesFields.ts:131`, `:145`, `cashCushionView.ts:169`, `WorkingCostDrawer.tsx:528`, `purchaseFields.ts`, `planMove.ts:86`
- ids and registry: `stableIds.ts:80`, `factRegistry.ts:302-310`

Costs saved as ordinary purchases reach all of these with no new code. That is why U2 writes them that way.

**Blank stays blank.** U2's field is absent unless a move's costs are entered. U3 acts only where a loan's payoff falls in an open sale's year. Every other plan must build the same params, key for key (the pattern: `purchases.test.ts:61`).

## 4. Tax rules, and where the code has them

- **Exclusion: built.** $250,000, or $500,000 on a joint return, not indexed: `homeSaleExclusion` (`src/engine/constants/tax.ts:519`). Joint while both live and in the first year after a death, single after that: `src/engine/homeSale.ts:52-55`.
- **Gain: built.** Sale price after fees, less what was paid in the dollars paid, deflated to the sale year; a loss counts as $0 (`homeSale.ts:72-79`). The taxed part is a long-term gain (`taxOverlay.ts:4317`, `:4343`), and the 3.8% surtax counts it. A second main-home sale within 2 years excludes nothing (`oneTimeInflow.ts:234`). A rented or depreciated home is refused (`:390`).
- **North Carolina: built.** It taxes the federally taxed part (`constants/stateTax.ts:195`, `:205`). Pennsylvania exempts an excludable sale (`:346`); Florida has no income tax.
- **Not built, each with its own register entry; leave them out:** a home in a state other than the plan's (`docs/backlog.md:3348`), a survivor's stepped-up half (`:3360`), partial exclusions and rented homes (`:8418`). B9 prices one state for the whole plan, so **moving to another state is out**.

## 5. Units, in order

**U1. The words tell the truth (small, no shape change).** Fixes d, e and the silent half of b.
- `homeSaleHousingLine`: send both routes to purchases on Goals, with the years: this home's costs through the sale year, the next one's from the year after, and take this home's costs out of Expenses. A retired plan may still use its lines.
- `homeSaleNextOver`: add the savings case, "If your savings pay the rest, add it as a purchase under Profile → Goals."
- `trayView.ts:1090`: print the housing note too where the plan holds a purchase that comes every year, and name purchases in it.
- *Stop at:* any new field or box.

**U2. Housing costs on the sale (medium, one shape step).** Fixes b, c and h.
- Two optional boxes in the sale drawer: "What this home costs you a year" and "What your next home will cost you a year". The help says what belongs (rent, property tax, insurance, upkeep, fees; never a loan payment) and to take the first out of Expenses.
- Save writes them as yearly purchases with two new flat, optional fields, `saleId` and `saleSide: 'before' | 'after'`. "Before" runs from the plan's first year through the sale year; "after" starts the next year.
- Changing the sale's year re-dates both. Deleting the sale, or leaving it out in a what-if, removes "after" and lets "before" run on with no last year. **Never remove "before": that cost would vanish (rosy).**
- A what-if's move re-dates both, and moves the payoff year of a loan paid off in the old sale year. If the loan ends by itself before the new year, drop its payoff year.
- A linked purchase's card on Goals opens the sale's drawer. Add "Home sale" to Goals' Add menu (`profileView.ts:1112`, pinned at `blueprintView.test.ts:84`).
- Tests: blank builds identical params; each of save, re-date, delete, leave out, move, Apply; a `saleId` that names no sale reads as an ordinary purchase and never locks the plan.
- *Stop at:* asking for each cost apart, or a new-sale lever in the tray.

**U3. The sale pays off the loan (small to medium, intake only).** Fixes a. It is the register's own prescription (`docs/backlog.md:5295`).
- One helper: for each open sale, the loans whose `payoffLump` falls in its year. Take the lump, deflated with the build's own `priceShift`, off the sale's `cashReal`, up to what is kept. Take the same dollars off `loanPaymentsReal` and `loanPayoffsReal` for that year. Any rest is charged as today.
- Both sides must read the one helper (`intakeMap.ts:1038` and `:1299`), or the payoff counts twice or never.
- Words that become false: `homeSaleKeptHelpLoans` (`copy.ts:9331`, "before the sale's money arrives"), the Cash Flows loan note (`cashFlowsView.ts:962`), `oneYearCosts.ts:21-24` and the cushion's payoff line (`cashCushionView.ts:163-167`). The sale's Cash Flows column now shows what is left after the payoff.
- `loanPayoffsReal` may never pass its year of `loanPaymentsReal` (`simulate.ts:2641`).
- *Stop at:* any edit in `taxOverlay.ts`. If it needs one, bring it back.

If time is short, U1 alone is worth landing. One reader after U3. Then close or update `docs/backlog.md:5295`, `docs/plans/finish-plan.md:83` and `docs/plans/rightcapital-map.md:74`, `:84`.

## 6. Traps and "do not" blocks

- `docs/backlog.md:5408` (one-time money): "never route it through the income-stream workaround (the surplus floor drops it)."
- `docs/backlog.md:3346`: "never subtract the money from the year's need (`fundingNet`)"; "Never fold it into `contributionTotal`"; never credit it at the year's start. U3 nets a loan against the sale, never against the need.
- `docs/backlog.md:3358`: "never infer the home's state from the plan's."
- `docs/backlog.md:8433`: "never accept a rented, depreciated or once-second home's sale at the main-home figures."
- `docs/backlog.md:3265`: "never reinterpret today's Through year as a calendar year." So do not re-date budget lines for him.
- `docs/landmines.md:17`: two branches that both type "the next number" merge without a conflict. Main is at shape 49, solver 42, pricing row 37. **Ask the lead for the numbers.** The same entry lists every place a shape step is typed.
- **The purchase drawer rebuilds the record from its form** (`purchaseFields.ts:50-66`), so an edit there drops `saleId`. An older copy of the app does the same, which is the reason the shape step is owed (§7.3's rule c).
- **A stale what-if.** The run holds purchases and loans as summed series, with no ids. Once the `one-time-inflow` lever reads them, its row in `READS_BEYOND_ANSWER_KEY` (`whatIfRun.ts:249`) must add `'draft'` and keep the balances' year. The table takes one value a lever today.
- `docs/landmines.md:1846`: the sale drawer's field order and `buildHomeSale`'s refusal order must match.
- A plan holds a dated sale or the care card's sale, never both (`scenarioCodec.ts:1627`).
- No dev seed holds a purchase (`docs/landmines.md:347`). Build the test couple by hand.
- Purchases cannot be negative (`simulate.ts:2677`), so "costs fall by $10,000" cannot be one purchase.

## 7. Forks, each with a pick

1. **One "costs go down by" box, or both homes' costs?** Pick both costs. One signed figure is easier to type, but it needs a new term in the yearly loop. If he forgets to take the old cost out of Expenses, it counts twice, which is gloomy, never rosy.
2. **Where it lives.** Pick the sale's own drawer on Income, opened from Goals too. No second record of the same sale.
3. **The sale year's costs.** Pick this home's for the whole sale year, the next home's from the year after. It matches the money, which lands at year end.
4. **Which loans the sale pays.** Pick any loan whose early payoff year is the sale's year (the register's rule). No new question.
5. **U3's record.** Pick a solver version bump and no pricing row: no family names a loan, and `pricingVersion.ts:26-31` sets that precedent. The lead can overrule.
6. **The next home's property tax as a deduction.** Leave out; the app already says so.
