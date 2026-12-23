/**
 * src/ui/yieldEstimateFlag.ts: the yield's source line (the yearly yield build's KTD11, R15, AE15; the U6 fix round's M6
 * and M10). A marketplace-cliff or Medicare-surcharge readout whose reading rests on the yield of an entered brokerage
 * account says where that yield comes from, in one plain line per such account, beside a link that opens THAT account's
 * drawer at its 1099 form: on the estimate, the estimate's dollar figure at today's balance and "Add them"; once the
 * account's forms are saved, the forms' year and their figure and "Change them" (M10: the line keeps its place, so a
 * figure that moved with the forms still names its source).
 *
 * ONE SOURCE (insight 132): the accounts are the run's one producer's lists (`taxableYieldProfile`'s `estimatedAccounts`
 * and `typedAccounts`: every entered brokerage account with dollars, without and with a form), read off the draft the
 * readout's run was built from, and each figure is `yieldDollars.ts`'s, the same functions the drawer's sentence reads,
 * so the readout and the drawer never quote two figures. Money the run itself moves into taxable has no form to type, so
 * it is never flagged here (Settings' "Interest and dividends" row says it is estimated).
 *
 * THE LINK AND ITS DOOR ARE ONE ITEM (insight 100: words that name an action promise a control): the link's words ride with
 * the door they open, so no readout can draw a link where no drawer opens. A read-only tab opens no drawer, so there a
 * flag keeps its line (the figure still rests on the source it names) and carries no link: the health tray's rule
 * (`healthTrayView`: its facts kept, their doors null; U5's review).
 *
 * Each line names its account by the name the household gave it, else by its owner and as a bank or a brokerage account, and by its balance too where that owner
 * holds more than one brokerage account with dollars, or where two were given one name, so two lines never read alike
 * (U5's review).
 *
 * The readouts that draw it: Health Care's marketplace fact in both its arms (the room under the cliff and the over-cliff
 * reading) and its Medicare step card (`healthSheetChrome.ts`'s `withYieldEstimate`), and Tax → Details' Medicare note
 * (`taxRunsView.ts`'s `detailsView`), and since gap 6's U7 the Action Items tray's Roth row wherever either column fills to
 * a line (`trayView.ts`'s `rothLineNotes`: the estimated accounts' lines alone, with no link, as a read-only tab's). Tax
 * Strategies' Winner card carries none in this build (Briggsy's call, the plan's
 * Key Decisions); Cash Flows' and Maps' Medicare figures carry none (they show the year's charge, not the room to a line).
 */
import type { ScenarioDraft } from '@store/memoryModel'
import { isBankAccount } from '@intake/accountKinds'
import { KIND_TO_BUCKET } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import { liveMixPath } from '@intake/mixPath'
import { taxableYieldProfile, type EstimatedAccount } from '@intake/taxableYield'
import { copy, slots } from './copy'
import type { DrawerTarget } from './screens/profile/profileView'
import { tablePerson } from './workbench/tableRun'
import { estimateDollars, formDollars } from './yieldDollars'

/** An account's drawer door, as a readout's link opens it. */
export type AccountDoor = Extract<DrawerTarget, { readonly kind: 'account' }>

/** One entered brokerage account's source line: `estimate` (no form) or `typed` (its saved forms), the line, and the
 *  link with the door it opens (absent on a read-only tab, where no drawer opens). */
export interface YieldEstimateFlag {
  readonly source: 'estimate' | 'typed'
  readonly line: string
  readonly add?: { readonly link: string; readonly door: AccountDoor }
}

/** The flags for a readout run from `draft`: a line each (the estimated accounts, then the typed ones), and a link each
 *  unless the tab is read-only. */
export function yieldEstimateFlags(draft: ScenarioDraft, readOnly: boolean): readonly YieldEstimateFlag[] {
  const withDollars = draft.enteredAccounts.filter((a) => KIND_TO_BUCKET[a.kind] === 'taxable' && (a.valueToday ?? 0) > 0)
  const reading = taxableYieldProfile(draft)
  const path = liveMixPath(draft)
  const flag = (source: YieldEstimateFlag['source'], { index, id }: EstimatedAccount): YieldEstimateFlag => {
    const account = draft.enteredAccounts[index]!
    // Only an account with dollars is flagged (`taxableYieldProfile`), so its balance is in.
    const balance = account.valueToday ?? 0
    // Two that would read alike: one owner's, or (named by the household) two given one name.
    const twins = withDollars.filter((a) => (account.name === undefined ? a.ownerIndex === account.ownerIndex : a.name === account.name)).length > 1
    const whose = tablePerson(draft, account.ownerIndex, 0, 0).possessive
    const holding = twins ? formatMoney(balance) : null
    const door: AccountDoor = { kind: 'account', index, facet: 'holdings', section: 'yield-form', ...(id !== undefined ? { accountId: id } : {}) }
    const form = account.yieldForm
    const line =
      source === 'typed' && form !== undefined
        ? slots.yieldTypedLine(whose, holding, form.taxYear, formDollars(form, balance), account.name, isBankAccount(account))
        : slots.yieldEstimateLine(whose, holding, estimateDollars(draft, balance)?.amount ?? null, account.name, isBankAccount(account))
    const link = source === 'typed' ? copy.yieldTypedChange : copy.yieldEstimateAdd
    return { source, line: path === null ? line : `${line} ${slots.yieldMixMoves(path.byYear)}`, ...(readOnly ? {} : { add: { link, door } }) }
  }
  return [...reading.estimatedAccounts.map((a) => flag('estimate', a)), ...reading.typedAccounts.map((a) => flag('typed', a))]
}
