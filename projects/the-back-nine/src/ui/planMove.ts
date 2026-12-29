/**
 * src/ui/planMove.ts: a plan moved to a later year, whole. The ONE function that moves one: the balances drawer
 * (`balancesFields.ts`), and, on a plan never saved, the pick-up of a setup kept in the browser (`IntakeApp`) and an account's
 * own drawer in a setup left open over New Year.
 *
 * `asOfYear` (`src/store/setupDraft.ts`) moves every year and age. It can't write the spending total: the store may not
 * import the budget's writer. A retired couple's lines move with the plan, so a line that starts in the gap, or a repeating
 * one not due in the new first year, changes what that year costs, and the engine refuses a budget whose first-year total
 * isn't `annualSpendingReal` (the reconciliation check in `validateParams`): no answer on any page, and nothing named as
 * needed (the review's finding 1, 2026-12-23). So the total is written here, in the same step.
 *
 * WHAT TURNS ON WHO MOVES IT:
 *  - `drawer`, the balances drawer, every balance entered and dated there: nothing more to do.
 *  - `pick-up`, a plan never saved, by either of its doors: a balance entered before balances
 *    had days (schema version 29) gets the last day of the setup's own first year: the year is the one it was entered in, so
 *    the old-balance line speaks. Undated, the line stays quiet, and the open after the first Save dates it that day
 *    (`draftFromScenario`): last year's balance would read as this year's (finding 4). A setup in its own year stays undated.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { commitBudgetPatch } from '@budget/budgetToSpending'
import { isWorkingOwner } from '@intake/intakeMap'
import { loansPaidEarlyBetween } from '@intake/loanSchedule'
import { careHomeSaleOf, planCountsCare } from '@intake/longTermCare'
import { withoutTurned65 } from '@intake/marketplaceFigures'
import { mixPathPassed } from '@intake/mixPath'
import { lastYearOf } from '@intake/setWithdrawals'
import { purchasesLeftBehind, purchaseYears } from '@intake/purchases'
import { depositsAsOfYear, everDeposits } from '@shared/depositSteps'
import { payInCalendarYear } from '@shared/paySteps'
import { withUndatedFrom } from '@store/balanceDates'
import { canonicalIdentityToken, PASSED_CARDS, type CoupleFiguresV49 } from '@shared/model'
import { livingOf, undoPassed, withCard } from '@shared/passed'
import { cardFigures, spendingSavedForOne } from '@intake/applyForOne'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { asOfYear, depositChangesReachedBy, keptDepositsPassedBy, linesPassedBy, payChangesReachedBy } from '@store/setupDraft'
import { lineDisplayName } from '@intake/budgetLines'
import { copy, slots, type MovedFigure } from './copy'
import { pricesCarried } from './screens/profile/drawers/balancesFields'
import { problemsBroughtIn } from './screens/profile/drawers/drawerSave'
import { storedPerson } from '@intake/planForOne'
import { enteredAccountName, tablePerson } from './workbench/tableRun'
import { spoken } from './screens/profile/forOne'

export type PlanMover = 'drawer' | 'pick-up'

/** The plan as of `year`. The SAME object where the calendar has not passed its first year.
 *
 *  WHERE ONE OF THE TWO HAS PASSED, two plans move: the couple's, by its own rules, so Undo gives back what it would have been;
 *  and the plan as marked, for the cards saved for one since. A list of lines whose years count from the first year for one, and
 *  not for the couple (only the late one still worked), is saved as one person's here, so each keeps its own years. */
export function movedToYear(d: ScenarioDraft, year: number, by: PlanMover): ScenarioDraft {
  if (year <= d.startCalendarYear) return d
  if (d.passed === undefined) return movedPlan(d, year, by)
  const couple = movedPlan(undoPassed(d), year, by)
  const retired = (p: { readonly workStatus?: string | undefined }): boolean => p.workStatus === 'retired'
  const linesPart = d.budget !== undefined && !d.people.every(retired) && livingOf<PersonDraft>(d).every(retired)
  const marked = linesPart ? spendingSavedForOne(d) : d
  const { savedSince, ...mark } = marked.passed!
  const cards = PASSED_CARDS.filter((c) => savedSince?.[c] !== undefined)
  const moved = movedPlan(marked, year, by)
  const forOne = new Map((moved.keptWhatIfs ?? []).filter((k) => k.madeForOne === true).map((k) => [k.id, k]))
  return {
    ...cards.reduce((o, c) => withCard(o, c, moved, moved.health), couple),
    ...(couple.keptWhatIfs !== undefined ? { keptWhatIfs: couple.keptWhatIfs.map((k) => forOne.get(k.id) ?? k) } : {}),
    passed: { ...mark, ...(cards.length > 0 ? { savedSince: Object.fromEntries(cards.map((c) => [c, cardFigures(couple, c)])) as CoupleFiguresV49 } : {}) },
  }
}

function movedPlan(d: ScenarioDraft, year: number, by: PlanMover): ScenarioDraft {
  const dated = by === 'pick-up' ? { ...d, enteredAccounts: withUndatedFrom(d.enteredAccounts, d.startCalendarYear) } : d
  const moved = asOfYear(withoutTurned65(dated), year)
  // The budget moved: only a retired couple's does (`asOfYear` leaves the others the same list).
  return moved.budget === undefined || moved.budget === d.budget ? moved : { ...moved, ...commitBudgetPatch(moved.budget, moved.health.oopMedicalAnnual) }
}

/** What a move's words tell him to check for the new first year (`slots.planMovedYear`, `slots.balancesMoveCheck`): only what
 *  the plan holds a figure for, so a half-typed setup is never sent to a card that says "Not answered yet" (the browser look,
 *  2026-12-23). `balances`: whether the caller has any to name (after the balances drawer's move, he has just entered them).
 *  A pick-up alone names balances, and it has no other line for a purchase the move just passed, so last year's counts there.
 *  Pay and deposits count only for someone who works; a retired person's old deposit runs nothing (`isWorkingOwner`). */
export function figuresToCheck(d: ScenarioDraft, balances: boolean): readonly MovedFigure[] {
  const held: Readonly<Record<MovedFigure, boolean>> = {
    balances: balances && d.enteredAccounts.some((a) => a.valueToday !== undefined),
    pay: d.people.some((p) => p.workStatus === 'working' && p.earnedIncomeReal !== undefined),
    spending: d.annualSpendingReal !== undefined || budgetGoverns(d.budget) || d.workingYearCost !== undefined,
    deposits: d.enteredAccounts.some((a) => isWorkingOwner(d, a.ownerIndex) && everDeposits(a)),
    // A year's care at the old first year's prices; how many of the last years it lasts needs no change.
    'long-term care cost': planCountsCare(d.longTermCareByPerson),
    // Dated on Income or once everyone still living is in a care home: its price and the money kept are at the old first
    // year's prices. One that has closed is past checking.
    'home sale figures': careHomeSaleOf(d) !== undefined || (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale' && i.closed !== true),
    // What a home he keeps is worth, for net worth: he entered it at the old first year's prices.
    'home’s worth': (d.homeKept?.worthReal ?? 0) > 0,
    // What each would cost today, where a payment is still to come.
    purchases: (d.purchases ?? []).some((p) => purchaseYears(p, d.startCalendarYear - (balances ? 1 : 0), d.startCalendarYear + 150).length > 0),
    // The loss carried into the old first year counts for nothing after a move (`src/intake/lossCarryover.ts`): its card, on
    // Income, says so and asks for the new year's.
    'past losses': (d.lossCarryover?.amount ?? 0) > 0,
    // Property tax and giving are a year's dollars of the old first year, asked again on the same card.
    // Each a year's dollars of the old first year, where a year is still to come.
    'set withdrawals': (d.setWithdrawals ?? []).some((w) => lastYearOf(w) >= d.startCalendarYear),
    'tax deductions': [d.taxDeductions?.propertyTax, d.taxDeductions?.giving].some((cost) => (cost?.amount ?? 0) > 0),
  }
  return (['balances', 'pay', 'spending', 'deposits', 'long-term care cost', 'home sale figures', 'home’s worth', 'purchases', 'past losses', 'tax deductions', 'set withdrawals'] as const).filter((f) => held[f])
}

/** What the move from `from` changed that he typed no change for, a sentence each: a cost that has ended and is still counted, a
 *  dated change of a deposit or of pay now reached, a kept what-if that lost its own deposit; and what `moveChecks` tells him before a saved plan
 *  moves: a loan counted as paid, a purchase it no longer charges, health prices B9 worked out from his, a change of mix now over, a rule the new year trips. The line over the pages says them (`IntakeApp`):
 *  a kept setup moves by itself, so the balances drawer, which says them before a saved plan moves, never opens. Read against
 *  the plan as it stands (`now`), so each one goes once he has acted on it. */
export function movedChanges(from: ScenarioDraft, now: ScenarioDraft): readonly string[] {
  const year = now.startCalendarYear
  const passed = linesPassedBy(from, year).filter((l) => (now.budget ?? []).some((n) => n.id === l.id && n.startYear === 0 && n.endYear === 0))
  const deposits = depositChangesReachedBy(from, year).flatMap((a) => {
    const held = now.enteredAccounts.find((n) => n.id === a.id)
    return held !== undefined && isWorkingOwner(now, held.ownerIndex) && held.annualContribution === depositsAsOfYear(a, year).annualContribution ? [enteredAccountName(now, held)] : []
  })
  // A person has no id: `from` can be the plan for one, where the one left stands first, so they are found in `now` by their own place.
  const pay = payChangesReachedBy(from, year).flatMap((i) => {
    const at = storedPerson(from, i)
    const held = now.people[at]
    return held?.workStatus === 'working' && now.passed?.personIndex !== at && held.earnedIncomeReal === payInCalendarYear(from.people[i]!, year) ? [tablePerson(spoken(now), at, 0, 0).possessive] : []
  })
  const whatIfs = keptDepositsPassedBy(from, year).filter((name) => (now.keptWhatIfs ?? []).some((k) => k.name === name))
  const loans = loansPaidEarlyBetween(from.loans, from.startCalendarYear, year).filter((l) => (now.loans ?? []).some((n) => n.id === l.id && n.payoffYear === l.payoffYear))
  const purchases = purchasesLeftBehind(from, year).filter((p) => (now.purchases ?? []).some((n) => canonicalIdentityToken(n) === canonicalIdentityToken(p.purchase)))
  const lines = [
    ...loans.map((l) => slots.balancesMoveLoan(l.name, l.payoffYear, true)),
    ...purchases.map((p) => slots.balancesMovePurchase(p.purchase.name, p.years, p.later, p.purchase.everyYears !== undefined, true)),
    ...pricesCarried(now, true),
    ...(now.mixPath !== undefined && mixPathPassed(now) && !mixPathPassed(from) ? [slots.balancesMoveTrips(copy.balancesMoveYourMix, slots.mixPathPassed(now.mixPath.byYear, year), true)] : []),
    ...problemsBroughtIn(from, now).map((p) => slots.balancesMoveTrips(p.place, p.words, true)),
    ...(passed.length > 0 ? [slots.balancesMovePassed(passed.map(lineDisplayName), year)] : []),
    ...(pay.length > 0 ? [slots.balancesMovePay(pay, year)] : []),
    ...(deposits.length > 0 ? [slots.balancesMoveDeposits(deposits, year)] : []),
    ...(whatIfs.length > 0 ? [slots.balancesMoveWhatIfs(whatIfs, year)] : []),
  ]
  // Two loans, purchases or accounts of one name say it once.
  return [...new Set(lines)]
}
