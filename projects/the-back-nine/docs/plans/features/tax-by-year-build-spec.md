# Tax by year (menu Build 3): the feature's record

Briggsy ordered three things on 2026-12-21: **"Tax rates and brackets, year by year"**, **"What makes up your taxable income"** and
**"The 1040 for any year"**, the way RightCapital shows them ([the reference](../../research/rightcapital-ui-reference.md), 2.17 and 2.18).

**Status:** built 2026-12-23, all four units.

## What the engine keeps

One optional field on the year table's row, `taxParts` (`LedgerTaxParts`, `src/shared/model.ts`), written by `ledgerTaxPartsFor`
(`src/engine/taxOverlay.ts`) and only on a run that asks for the table. No answer reads it.

- **The taxes add up to what the run charged**, to the cent: `taxPaid`, plus `workingYear.taxOnOutsideIncome` in a working year. Payroll tax
  stays apart, in `workingYear.payrollTax`. The 0.9% Additional Medicare Tax is inside that figure and is also kept by itself, because Form
  1040 carries it: never add it to both.
- **A working year is the whole household's**: pay and other income beside what savings add.
- **`unknownKindTax`**: entered investment income has no kind on record, and the run may charge two different costliest readings of it. The
  lines take it as ordinary income (as `bracketIncome` does), and this part holds what the run charges above that return.
- **`gain` is whole**: sales, a home sale's taxed part, gain distributions and qualified dividends. Take `qualifiedDividends` out for a
  line that must not hold them.
- **The run-out year's row carries every part**, though it carries no `taxableYield` and no `homeSaleTaxedGain`: read income from `taxParts`.
- **Absent** in a working year with no priced working-year cost: nothing charges the tax on that pay.

Gain rates for a screen come from `capitalGainsBandsFor`, beside `bracketsFor`, never from the tables.

## Decisions

1. **One new page, Tax → Tax Estimate**, tabs Estimate and Details. The income pieces are two more charts on Calibration.
2. **Second in the Tax row.** RightCapital puts it first. Second keeps the Tax word landing on the recommendation. His to change.
3. **The rate divides by the 1040's total income**, before deductions. A year with none has no rate. RightCapital doesn't say what it divides by.
4. **Three charts over every year**, as RightCapital: the effective rate, the top bracket, the gains rate.
5. **The steady market only**, as Calibration.
6. **The run-out year** is a band on the chart and stays on the slider. The page says no later year is shown.
7. **By kind, never by cause.** No line says what a conversion or a sale cost (the register's rule).
8. **What a year leaves out is said in that year**: Pennsylvania's tax on pay, the 10% tax on an early withdrawal. The state line is every figured
   page's, held back in a Pennsylvania working year, where it would say all the state's tax is counted. The early-withdrawal line says "may owe":
   the flag is a whole age of 59 or less, and can't see 59½ or a former employer's plan drawn from 55.
9. **A plan dated on the essentials alone says so** (`meta.track`): its rows spend the essentials alone once work stops. Both tabs and every
   Calibration chart say it in one sentence, `taxEstimateFloorTrack`.
10. **The gains chart is the next dollar's rate**, true in a year with no gain. The table marks the row the last dollar sits in.
11. **A year with no income has no rate**: an empty slot on the rate chart, never a 0% column.

## The pieces chart and the gains chart (Calibration)

- **What makes up your income for tax**: stacked columns that add up to income before deductions, with what is left after deductions in the
  readout. Its words say "income for tax", because Calibration's "taxable income" is the ordinary part after deductions. Parts, bottom up:
  pay, other income, Social Security (the taxed part), pre-tax withdrawals, Roth conversions, inherited IRAs, interest and dividends,
  long-term gains.
- **Income against the gains rates**: the whole taxable income, gains included (never `bracketIncome`), against the 0% and 15% tops. It says
  nothing about room to fill (the register's rule).

## The 1040's lines (the 2026 form, read at irs.gov 2026-12-23)

| Line | From | Blank, and why |
|---|---|---|
| 1a wages | `payTaxableByPerson`: pay less the pre-tax deposits (Roth and HSA deposits stay in it) | |
| 2a tax-free interest, 3a qualified dividends | `taxFreeInterest`, `qualifiedDividends` | |
| 2b and 3b together | `interest` + `qualifiedDividends` | B9 keeps interest and dividends as one figure |
| 4b and 5b together | `pretaxTaxed` + `conversion` + `inheritedTaxed` | IRA and 401(k) money is one pool |
| 6a, 6b Social Security | `socialSecurity`, `socialSecurityTaxed` | |
| 7a capital gain | `gain` − `qualifiedDividends` | |
| 8 additional income | other income's taxed part + `enteredInvestment` | a pension belongs on 5b, but B9 doesn't keep the kind |
| 9 total income | the sum | |
| 10 adjustments | | not worked out |
| 11a adjusted gross income | `agi` | |
| 12e standard deduction | `deduction` − `seniorBonus`, the usual extra at 65 included | B9 never itemizes |
| 12f, 13b | | not worked out |
| 13a Schedule 1-A | `seniorBonus`, the temporary deduction, through 2028 | |
| 14, 15 taxable income | the sums | |
| 16 tax | `ordinaryTax` + `gainsTax` | |
| 17 | | no alternative minimum tax |
| 19, 20 credits | | the marketplace discount is in the premiums |
| 23 additional taxes | `surtax` + `additionalMedicare` | the 10% early-withdrawal tax is never charged |
| 24a total tax | the sum | |

Under the form: the extra tax B9 adds, state income tax and the rest of payroll tax, to the Estimate tab's own total. Lines 25a to 37
(what is withheld and owed) are not B9's.

## What stays open in map gap 10

The 1040's schedules, the *Tax details* table on Tax Strategies → Details, the effective federal rate on Snapshot, and a drill into Cash
Flows' tax column. He did not order them.

## One rounding

Each figure prints to the dollar, and a total is the sum of its printed parts. `printedIncomeOf` is the one sum of a year's income, so the
Estimate tab, the 1040 and Calibration's pieces never show one year's income a dollar apart. The 1040's foot is the Estimate tab's total.

## Checks

`src/engine/__tests__/taxParts.test.ts` (the parts add up in every kind of year; each tax worked by hand from the 2026 tables and forms),
`taxEstimateView.test.ts`, `form1040View.test.ts` and `calibrationView.test.ts` (`src/ui/screens/tax/__tests__/`), and the "tax by year" arms of `e2e/rc-screens.spec.ts`.
