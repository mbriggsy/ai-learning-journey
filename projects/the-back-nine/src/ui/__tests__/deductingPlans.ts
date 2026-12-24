/**
 * Two made-up plans with every question on the Tax deductions card answered (lane tax-b5's Build B), for the tests that walk
 * a whole run: a retired couple in North Carolina with home loans over the law's limit, a care cost, and giving straight from
 * an IRA beside a 401(k); and a couple still working. Each has years that itemize and years that do not.
 */
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'

const homeLoans = (year: number): NonNullable<ScenarioDraft['loans']> => [
  { id: 'loan-home', name: 'Mortgage', owner: 'both', balance: 700_000, balanceYear: year, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 5_015, payoffYear: year + 14 },
  { id: 'loan-second', name: 'Second mortgage', owner: 'both', balance: 200_000, balanceYear: year, balanceMonth: 1, interestRate: 0.07, monthlyPayment: 2_322 },
]

const retired = DEV_SEEDS.healthnc
export const DEDUCTING_RETIRED: ScenarioDraft = {
  ...retired,
  enteredAccounts: retired.enteredAccounts.map((a) => (a.valueToday === undefined ? a : { ...a, valueToday: a.valueToday * 3 })),
  loans: homeLoans(retired.startCalendarYear),
  longTermCareByPerson: [{ kind: 'home', yearlyCost: 80_000, years: 2 }, { kind: 'none' }],
  taxDeductions: {
    propertyTax: { amount: 12_000, inExpenses: true },
    giving: { amount: 9_000, inExpenses: true, fromIra: true },
    homeLoanIds: ['loan-home', 'loan-second'],
    medical: true,
    care: true,
  },
}

const working = DEV_SEEDS.tablewidest
export const DEDUCTING_WORKING: ScenarioDraft = {
  ...working,
  loans: homeLoans(working.startCalendarYear),
  taxDeductions: { propertyTax: { amount: 15_000, inExpenses: true }, giving: { amount: 20_000, inExpenses: true, fromIra: true }, homeLoanIds: ['loan-home', 'loan-second'], medical: true },
}
