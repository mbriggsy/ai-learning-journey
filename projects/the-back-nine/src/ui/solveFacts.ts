/**
 * What the strategy search's own run priced, for the words beside its figures: read off the params that run was built from
 * (insight 081), on whichever route the plan is on. With someone still working those are the date search's, which the
 * solve runs at the year work stops; the retired builder returns nothing there, and "nothing priced" would be false.
 */
import type { PricedState } from '@engine/constants'
import { buildDateInput, buildSpineParams, dateMedicarePriced, isDateRoute, pricedStateForRun, spineInheritedHeld, spineMedicarePriced } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'

export interface SolveFacts {
  readonly pricedState: PricedState | undefined
  readonly healthcarePriced: boolean
  readonly inheritedHeld: boolean
  /** The run carries set withdrawals, which every strategy keeps. */
  readonly setHeld: boolean
  /** The plan is for the one of a couple who is left, so a sentence about starting ages speaks of one. */
  readonly forOne: boolean
}

export function solveFactsFor(draft: ScenarioDraft): SolveFacts {
  const working = isDateRoute(draft)
  const overlay = (working ? buildDateInput(draft)?.params : buildSpineParams(draft))?.overlay
  return {
    pricedState: pricedStateForRun(draft),
    healthcarePriced: working ? dateMedicarePriced(draft) : spineMedicarePriced(draft),
    inheritedHeld: working ? (buildDateInput(draft)?.params.overlay?.inheritedIras?.length ?? 0) > 0 : spineInheritedHeld(draft),
    setHeld: overlay?.setWithdrawals !== undefined,
    forOne: draft.forOne !== undefined,
  }
}
