/**
 * src/ui/yieldEstimateFlag.ts: the estimate line (the yearly yield build's KTD11, R15, AE15). A marketplace-cliff or
 * Medicare-surcharge readout whose reading rests on the estimated yield of an entered brokerage account says so, in one
 * plain line per such account, beside a link ("Add them") that opens THAT account's drawer at its 1099 form.
 *
 * ONE SOURCE (insight 132): the accounts are the run's one producer's list (`taxableYieldProfile`'s `estimatedAccounts`:
 * every entered brokerage account with dollars and no form), read off the draft the readout's run was built from. Money
 * the run itself moves into taxable has no form to type, so it is never flagged here (Settings' "Interest and dividends"
 * row says it is estimated).
 *
 * THE LINK AND ITS DOOR ARE ONE ITEM (insight 100: words that name an action promise a control): the link's words ride with
 * the door they open, so no readout can draw "Add them" where no drawer opens. A read-only tab opens no drawer, so there a
 * flag keeps its line (the figure still rests on the estimate, and says so) and carries no link: the health tray's rule
 * (`healthTrayView`: its facts kept, their doors null; U5's review).
 *
 * Each line names its account by its owner, and by its balance where that owner holds more than one brokerage account
 * with dollars, so two lines never read alike (U5's review).
 *
 * The readouts that draw it: Health Care's marketplace fact in both its arms (the room under the cliff and the over-cliff
 * reading) and its Medicare step card (`healthSheetChrome.ts`'s `withYieldEstimate`), and Tax → Details' Medicare note
 * (`taxRunsView.ts`'s `detailsView`). Tax Strategies' Winner card carries none in this build (Briggsy's call, the plan's
 * Key Decisions); Cash Flows' and Maps' Medicare figures carry none (they show the year's charge, not the room to a line).
 */
import type { ScenarioDraft } from '@store/memoryModel'
import { KIND_TO_BUCKET } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import { taxableYieldProfile } from '@intake/taxableYield'
import { copy, slots } from './copy'
import type { DrawerTarget } from './screens/profile/profileView'
import { tablePerson } from './workbench/tableRun'

/** An account's drawer door, as a readout's link opens it. */
export type AccountDoor = Extract<DrawerTarget, { readonly kind: 'account' }>

/** One entered account resting on the estimate: the line, and the link with the door it opens (absent on a read-only
 *  tab, where no drawer opens). */
export interface YieldEstimateFlag {
  readonly line: string
  readonly add?: { readonly link: string; readonly door: AccountDoor }
}

/** The flags for a readout run from `draft`: a line each, and a link each unless the tab is read-only. */
export function yieldEstimateFlags(draft: ScenarioDraft, readOnly: boolean): readonly YieldEstimateFlag[] {
  const withDollars = draft.enteredAccounts.filter((a) => KIND_TO_BUCKET[a.kind] === 'taxable' && a.valueToday > 0)
  return taxableYieldProfile(draft).estimatedAccounts.map(({ index, id }) => {
    const account = draft.enteredAccounts[index]!
    const twins = withDollars.filter((a) => a.ownerIndex === account.ownerIndex).length > 1
    const door: AccountDoor = { kind: 'account', index, facet: 'holdings', section: 'yield-form', ...(id !== undefined ? { accountId: id } : {}) }
    return {
      line: slots.yieldEstimateLine(tablePerson(draft, account.ownerIndex, 0, 0).possessive, twins ? formatMoney(account.valueToday) : null),
      ...(readOnly ? {} : { add: { link: copy.yieldEstimateAdd, door } }),
    }
  })
}

