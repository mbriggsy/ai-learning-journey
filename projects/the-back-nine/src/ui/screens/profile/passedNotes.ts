/**
 * src/ui/screens/profile/passedNotes.ts: what a card typed for two says once one of them has passed, until it is saved again:
 * the figure B9 uses for one, and what a Save does. On the card and, before Save, in its drawer. Empty with no mark, and once
 * the card is saved.
 */
import { formatMoney } from '@intake/moneyFormat'
import { stillForTwo } from '@intake/applyForOne'
import { firstYearRepeatOf } from '@intake/budgetForm'
import { isDateRoute } from '@intake/intakeMap'
import { raisedWorkingCost } from '@intake/laterStop'
import { countedLoss } from '@intake/lossCarryover'
import { coverKindOf, needsMarketplacePrice } from '@intake/marketplaceFigures'
import { planForOne } from '@intake/planForOne'
import { startedWorkingCost } from '@intake/workingCostStarted'
import type { PassedCard } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import type { CardView } from './profileView'

const dollars = (x: number): string => slots.workbenchFactDollars(formatMoney(Math.round(x)))

export function passedNotes(d: ScenarioDraft, card: PassedCard): readonly string[] {
  if (!stillForTwo(d, card)) return []
  const plan = planForOne(d)
  switch (card) {
    case 'retirement': {
      if (plan.annualSpendingReal === undefined) return []
      const dated = d.budget?.some((l) => l.startYear > 0 || l.endYear !== undefined) === true
      const nowCountsFromFirstYear = dated && d.people.some((p) => p.workStatus === 'working') && !isDateRoute(d)
      return [
        slots.passedSpendingNow(dollars(plan.annualSpendingReal), firstYearRepeatOf(plan.budget) !== null),
        d.budget !== undefined ? copy.passedSaveLines : copy.passedSaveFigure,
        ...(nowCountsFromFirstYear ? [slots.passedLineYears(d.startCalendarYear)] : []),
      ]
    }
    case 'working':
      // Started and not finished, no run reads it, and what is typed there is the couple's.
      if (startedWorkingCost(d) !== undefined) return [copy.passedStartedForTwo]
      return plan.workingYearCost?.kind === 'entered' ? [slots.passedSpendingNow(dollars(raisedWorkingCost(plan) ?? plan.workingYearCost.amountReal)), copy.passedSaveFigure] : []
    case 'deductions': {
      // A loss for another year counts for nobody, and the card says so.
      const loss = countedLoss(plan) ?? 0
      const giving = plan.taxDeductions?.giving?.amount ?? 0
      return [...(loss > 0 ? [slots.passedLossHalf(dollars(loss))] : []), ...(giving > 0 ? [slots.passedGivingNow(dollars(giving))] : [])]
    }
    case 'health': {
      const left = plan.forOne!.leftIndex
      const cover = d.health.preMedicareCoverByPerson?.[left]
      const asked = cover !== undefined && cover.kind !== 'marketplace' && plan.health.preMedicareCoverByPerson === undefined
      // Where the one left has a plan of another kind the prices were the late one's alone, and nobody needs them now.
      const pricesForTwo = plan.forOne!.priceWasForTwo && needsMarketplacePrice(coverKindOf(d.health, left))
      return [...(pricesForTwo ? [copy.passedPricesForTwo] : []), ...(asked ? [copy.passedCoverAgain] : [])]
    }
  }
}

const CARD_OF: Readonly<Record<string, PassedCard>> = { living: 'retirement', 'working-cost': 'working', 'tax-deductions': 'deductions', health: 'health' }

/** A Profile page's cards where one of the two has passed: the late one's pay, outside income and stop age go (they stay
 *  saved, and Undo brings the cards back), and a card typed for two says what B9 uses. The list itself with no mark. */
export function forOneCards(d: ScenarioDraft, cards: readonly CardView[]): readonly CardView[] {
  if (d.passed === undefined) return cards
  const late = d.passed.personIndex
  const gone = new Set([`salary-${late}`, `invest-${late}`, `retirement-${late}`, ...d.enteredAccounts.flatMap((a, i) => (a.ownerIndex === late ? [`account-${i}`] : []))])
  return cards
    .filter((c) => !gone.has(c.id))
    .map((c) => {
      const card = CARD_OF[c.id]
      const notes = card === undefined ? [] : passedNotes(d, card)
      return notes.length === 0 ? c : { ...c, note: [...(c.note !== undefined ? [c.note] : []), ...notes].join(' ') }
    })
}
