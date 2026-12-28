/**
 * The working-years card's pure words (his sit-down's notes 19 and 20): what each of its two boxes holds, beside what
 * this household could owe, and what to leave out. The card asks what they spend now and their health premiums, and B9 adds
 * them; every line here follows the draft, so nobody reads about a cost that can't be theirs.
 */
import { copy, slots } from '@ui/copy'
import type { WorkingYearStateTaxReading } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { formatMoney } from './moneyFormat'
import { anyPre65OrUnknown, hasOtherCover, ownCoverPerson } from './intakeMap'
import { loanEndedBefore } from './loanSchedule'
import { planCountsCare } from './longTermCare'
import { purchasesAhead } from './purchases'
import { enrolledUnder65 } from './marketplaceFigures'
import { stateTaxBelongsInW, workerNearMedicare, workingYearStateTaxReading } from './workingYearQuote'

/** Under the spending, whichever way it is given: what else pay loses that the run never prices. It takes out tax, deposits,
 *  loans and this figure alone, so any other deduction must be counted here. */
export const spendAlsoLines = (d: ScenarioDraft): readonly string[] => [copy.workingCostSpendAlso, ...(stateTaxBelongsInW(d) ? [copy.workingCostSpendStateTax] : [])]

/** Under the premium box: what it holds, a worker's Medicare premiums where a worker is near 65, a stopped member's left
 *  out where someone has stopped, and the premium on Goals → Health care before Medicare, which the run charges
 *  only once cover from work ends. That one shows only where its card does (someone under 65).
 *
 *  Where the one who stopped has cover of their own, the run charges it in these very years (`healthcareStreams.composeCover`):
 *  the lines then leave that plan out, ask him to check a figure he saved before (`saved`), and never tell him to count it. */
export function premiumHelpLines(d: ScenarioDraft, saved: boolean = d.workingYearCost !== undefined): readonly string[] {
  if (ownCoverPerson(d) !== null) {
    return [
      copy.workingCostPremiumsHelpOwn,
      ...(workerNearMedicare(d) ? [copy.workingCostPremiumsMedicare] : []),
      copy.workingCostPremiumsStoppedOwn,
      ...(saved ? [copy.workingCostPremiumsOwnCheck] : []),
    ]
  }
  return [
    copy.workingCostPremiumsHelp,
    ...(workerNearMedicare(d) ? [copy.workingCostPremiumsMedicare] : []),
    ...(d.people.some((p) => p.workStatus !== 'working') ? [copy.workingCostPremiumsStopped] : []),
    ...laterPriceLines(d),
  ]
}

/** The price on Goals the run charges only once cover from work ends: one figure where everyone goes on the marketplace, and
 *  "the prices" where somebody's own plan has a price of its own. */
function laterPriceLines(d: ScenarioDraft): readonly string[] {
  if (!anyPre65OrUnknown(d)) return []
  const later = enrolledUnder65(d) ?? 0
  if (!hasOtherCover(d)) return later > 0 ? [slots.workingCostEnteredPremiumLater(formatMoney(later))] : []
  const others = d.people.some((p, i) => (p.currentAge ?? 0) < 65 && (d.health.preMedicareCoverByPerson?.[i]?.premiumMonthlyToday ?? 0) > 0)
  return later > 0 || others ? [copy.workingCostEnteredPricesLater] : []
}

/** Does B9 work this state's tax on pay out itself? Exhaustive over the persisted reading: only an AGI-derived state's is
 *  named in the leave-out line. A state with none has nothing to name, and the other two's belongs in the spending box. */
const STATE_TAX_WORKED_OUT: Readonly<Record<WorkingYearStateTaxReading, boolean>> = {
  'agi-derived': true,
  'class-based': false,
  none: false,
  unpriced: false,
}

/** What to leave out of the spending: what has a box of its own (`listed`: line by line, medical has one too), the taxes B9
 *  works out, the savings, and the loans on Net Worth, by name, since each is charged beside this figure in every working
 *  year (gap 4's U13, KTD10). */
export function leaveOutItems(d: ScenarioDraft, listed: boolean): readonly string[] {
  const loans = (d.loans ?? []).filter((l) => !loanEndedBefore(l, d.startCalendarYear)).map((l) => l.name)
  return [
    listed ? copy.workingCostLeaveOutOwnBoxes : copy.workingCostLeaveOutPremiums,
    STATE_TAX_WORKED_OUT[workingYearStateTaxReading(d)] ? copy.workingCostLeaveOutState : copy.workingCostLeaveOut,
    copy.workingCostLeaveOutSavings,
    ...(loans.length > 0 ? [slots.workingCostLeaveOutLoans(loans)] : []),
    // Build 1: a care cost entered on Goals is charged beside this figure in a working care year, as it is beside the
    // retirement figure (`spendLeaveOutFor`), so both cards say to leave it out.
    ...(planCountsCare(d.longTermCareByPerson) ? [copy.spendLeaveOutCare] : []),
    ...(purchasesAhead(d, d.startCalendarYear + 100).length > 0 ? [copy.spendLeaveOutPurchases] : []),
  ]
}

/** `d` with `w` as its W — `d` itself when it already holds it (so a memo on the result is stable). */
export function withWorkingYearCost(d: ScenarioDraft, w: ScenarioDraft['workingYearCost']): ScenarioDraft {
  if (d.workingYearCost === w) return d
  if (w !== undefined) return { ...d, workingYearCost: w }
  const { workingYearCost: _held, ...rest } = d
  return rest
}
