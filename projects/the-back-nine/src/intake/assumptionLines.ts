/** The AssumptionPanel's two pure reads of the draft: the working-year row's methodology arm and the W answer's one
 *  value line. Moved out of `AssumptionPanel.tsx` by Act 6's RC0, unchanged. */
import { copy, slots } from '@ui/copy'
import type { MethodologyArm } from '@ui/assumptionRegistry'
import type { ScenarioDraft } from '@store/memoryModel'
import { isDateRoute, workingYearCostFigure, workingYearCostForRun } from './intakeMap'
import { formatMoney } from './moneyFormat'
import { startedWords } from './workingCostStarted'
import { workingYearCostStaleness, workingYearQuote } from './workingYearQuote'

/** Which arm the working-year row renders for a draft (the pay check's U9). The BUILT run decides
 *  (insight 132): `'priced'` — the run carries W — reads the pay check's arm, `'unpriced'` today's
 *  row (KTD22). Where no run can be built (`'unknown'`) there is no run to read, so it reads the arm of
 *  the run that WILL show: on the date route every run that can show carries W (W is a missing fact there
 *  until it carries, council wf_4e81f0de-84e), so the pay check's arm, never today's row, whose "your plan
 *  has no working year" is false of a plan with someone working; off the date route, today's row. */
export function methodologyArmFor(d: ScenarioDraft): MethodologyArm {
  const read = workingYearCostForRun(d)
  if (read === 'priced') return 'workingCost'
  if (read === 'unpriced') return 'default'
  return isDateRoute(d) ? 'workingCost' : 'default'
}

/** The W answer's one value line: unanswered (on the date route the answer waits for it: a missing fact), stale,
 *  confirmed (from the spending or the budget), kept, or the household's own figure. ONE home, read by Settings' W row
 *  and Profile's working-years card (and Goals' money picture card over a stale W), so none words the
 *  same answer two ways. */
export function workingCostValueLine(d: ScenarioDraft): string {
  const w = d.workingYearCost
  if (w === undefined) return startedWords(d) ?? copy.assumptionWorkingCostUnanswered
  const figure = formatMoney(workingYearCostFigure(w))
  if (workingYearCostStaleness(d) !== null) return slots.assumptionWorkingCostStale(figure)
  // The card is still the couple's on a plan for the one left: the figure is B9's own share of it, and nobody entered it.
  if (d.forOne?.forTwo.working === true) return slots.workingCostForOne(figure)
  if (w.kind === 'confirmed') {
    // Fresh, so the current quote IS the one confirmed: its source names where the figure came from.
    return workingYearQuote(d).source === 'budget'
      ? slots.assumptionWorkingCostConfirmedBudget(figure)
      : slots.assumptionWorkingCostConfirmed(figure)
  }
  // A yes kept through the stale note's door carries the keep stamp (KTD10): "kept", never "You entered it" —
  // the household never typed it.
  return w.keptOverQuoteReal !== undefined
    ? slots.assumptionWorkingCostKept(figure)
    : slots.assumptionWorkingCostEntered(figure)
}
