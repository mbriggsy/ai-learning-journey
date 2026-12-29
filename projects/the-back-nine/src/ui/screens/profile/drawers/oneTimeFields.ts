/**
 * src/ui/screens/profile/drawers/oneTimeFields.ts: the one-time list's drawers, their pure half (gap 5's U4 for an
 * inheritance or gift, U11 for a home sale; plan `docs/plans/features/one-time-money-in-build-spec.md`, R1 to R4, R11, R14,
 * R15, R17; KTD11, KTD12). The forms and their ONE decision tree per kind are intake's (`buildOneTimeInflow` and
 * `buildHomeSale` in `src/intake/oneTimeInflow.ts`); this places the built item in the draft's list, deletes one, and
 * writes the drawers' and the cards' words: the read-backs, the save-year flags, the no-savings line.
 *
 * R15'S FLAG KEYS ON ONE RULE: `oneTimeFlagKind` and `oneTimeFlagged` in `src/store/staleness.ts`, the rule the re-entry
 * gate reads, so a card, a drawer and the gate can never disagree about which items are flagged (the gift half's review
 * found the split written as three compares that agreed only by accident). A sale's flag never says to delete it; only a sale the plan
 * has moved past does ({@link beforePlanWords}), because no year of the plan can hold it.
 *
 * THE YEAR THE BALANCES ON SCREEN WERE ENTERED (R15, R17) is handed down from `IntakeApp` to the shell and the stepper
 * alike (`balancesYearFor` in `src/ui/resultSave.ts`): the last save's year while the balances are unchanged since, today's
 * year once they were changed this session. The draft's own `savedAt` is the stamp it was loaded with: a re-save in a
 * later year re-stamps the disk but not the draft, so reading the draft would hide the flag a re-save in an item's own
 * year turns on (KTD11). Where nothing is handed down (a plan never saved) the draft's own reading is the same rule: its
 * `savedAt`, else its first year, with the balances this session's.
 *
 * The list is presence-keyed (KTD2): the last item deleted removes the key, never an empty list.
 */
import {
  asksSaleClosedBySave,
  buildHomeSale,
  buildOneTimeInflow,
  homeSaleReadBack,
  inOneTimeYearRange,
  type HomeSaleField,
  type HomeSaleForm,
  type OneTimeInflowContext,
  type OneTimeInflowField,
  type OneTimeInflowForm,
  type OneTimeRefusals,
} from '@intake/oneTimeInflow'
import { oneTimeYearRange, isDateRoute } from '@intake/intakeMap'
import { withOneTimeInflows } from '@intake/whatIf'
import { fieldErrorText } from '@intake/fieldErrors'
import { formatMoney } from '@intake/moneyFormat'
import { nominalDeflator } from '@intake/priceFrame'
import { priceFrameOf } from '@intake/ownRates'
import { loanEndedBefore, loanSchedule, loansPaidEarlyBetween } from '@intake/loanSchedule'
import { countedLoss } from '@intake/lossCarryover'
import { homeSaleExclusion } from '@engine/constants'
import { isPricedState, type PricedState } from '@engine/constants/stateTax'
import type { LoanRecord, OneTimeGift, OneTimeHomeSale, OneTimeInflow } from '@shared/model'
import { canonicalIdentityToken, countedBalance, owesBalance } from '@shared/model'
import { oneTimeFlagged, oneTimeFlagKind, type OneTimeFlagKind } from '@store/staleness'
import { askHomesAgain, saleGap } from '@intake/netWorth'
import { comesEveryYear } from '@intake/purchases'
import { keptAfterLoans, leavesAnything, linkedSaleIndex, saleCostsOf, saleEffects, saleLeavesBehind, salePaidLoans, saleHappened, withoutSale, withSaleCosts, withSaleMoved, type SaleCosts } from '@intake/saleCosts'
import { careHomeSaleOf } from '@intake/longTermCare'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { oneTimeSaveYear, type BalancesYear } from '../../../resultSave'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn, livingIn, runsOn, speaksToOne } from '../forOne'
import type { FieldErrors } from './drawerSave'

export type OneTimeField = OneTimeInflowField

/** The saved inheritance or gift the drawer edits (`'new'`: none). Exhaustive over the kind (insight 147, gap 5's U7): a
 *  home sale THROWS, because the gift drawer's Save would rebuild it as a tax-free gift and drop its sale figures. Every
 *  card and tile routes by kind (`oneTimeTargetOf` in `profileView.ts`, gap 5's U11), so the throw is unreachable from
 *  the app; {@link storedSaleAt} is its mirror. */
export function storedGiftAt(d: ScenarioDraft, index: number | 'new'): OneTimeGift | undefined {
  if (index === 'new') return undefined
  const item = d.oneTimeInflows?.[index]
  if (item === undefined) return undefined
  switch (item.kind) {
    case 'gift':
      return item
    case 'homeSale':
      throw new Error(`storedGiftAt: a home sale ("${item.name}") reached the inheritance-or-gift drawer; its own drawer is gap 5's U11`)
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

/** Were the balances on screen entered this session: changed since the last save, or a plan never saved (nothing handed
 *  down). R17 then asks in the present tense and the in-year flag names no year. */
export const oneTimeBalancesNow = (handed: BalancesYear | undefined): boolean => handed?.enteredNow ?? true

/** What the decision tree reads beside the form (KTD11): the engine's year range, whether the plan is a couple's, and
 *  the save year; plus, for the drawer's words, whether the balances were entered now. */
export function oneTimeContext(d: ScenarioDraft, handed: BalancesYear | undefined): OneTimeInflowContext & { readonly balancesNow: boolean } {
  return { range: oneTimeYearRange(d), couple: d.people.length > 1, saveYear: oneTimeSaveYear(d, handed), balancesNow: oneTimeBalancesNow(handed) }
}

/** Whether the drawer asks who gets it: of a couple, and once one of them has passed only of an item saved as theirs. */
export const asksWhose = (d: ScenarioDraft, stored: OneTimeGift | undefined): boolean =>
  d.people.length > 1 && (lateIn(d) === null || (stored?.heirIndex !== undefined && stored.heirIndex === lateIn(d)))

/** What the drawer doesn't ask once one of the two has passed: a new item is the one left's. Whether it would still come to the
 *  other has no answer now, so a blank saves as no, the lower figure if Undo brings back two. A saved answer stays. */
function withUnasked(d: ScenarioDraft, form: OneTimeInflowForm): OneTimeInflowForm {
  if (lateIn(d) === null) return form
  const left = livingIn(d)[0]!
  const whose = form.whose ?? left
  return { ...form, whose, ...(whose === left && form.leftTo === undefined ? { leftTo: 'someone-else' as const } : {}) }
}

/** Has this item gone to someone else, as answered for the one who passed: B9 counts none of it (`planForOne`). */
export const goneElsewhere = (d: ScenarioDraft, form: Pick<OneTimeInflowForm, 'whose' | 'leftTo'>): boolean =>
  lateIn(d) !== null && form.whose === lateIn(d) && form.leftTo === 'someone-else'

/** Every refusal in words, under its own field. */
const refusedFields = <K extends string>(refusals: OneTimeRefusals<K>): FieldErrors<K> =>
  Object.fromEntries(refusals.map((r) => [r.field, fieldErrorText(r.message)])) as FieldErrors<K>

/**
 * Save: the item built by intake's one tree, an edit in its own place, a new one on the list's end. `id` is the item's
 * own on an edit, freshly minted by the drawer for a new one. A Save with nothing changed writes nothing.
 */
export function buildOneTime(
  d: ScenarioDraft,
  index: number | 'new',
  seed: OneTimeInflowForm,
  form: OneTimeInflowForm,
  ctx: OneTimeInflowContext,
  id: string,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<OneTimeField> } {
  const built = buildOneTimeInflow(withUnasked(d, form), ctx, id)
  if (!built.ok) return { ok: false, fields: refusedFields(built.refusals) }
  // Nothing changed past R17's answer (never saved): the stored item stands as it was.
  if (index !== 'new' && canonicalIdentityToken({ ...form, arrivedBySave: undefined }) === canonicalIdentityToken({ ...seed, arrivedBySave: undefined })) {
    return { ok: true, draft: d }
  }
  const list = [...(d.oneTimeInflows ?? [])]
  if (index === 'new') list.push(built.item)
  else list[index] = built.item
  return { ok: true, draft: { ...d, oneTimeInflows: list } }
}

/** Delete: the item leaves the list; the last one takes the key with it (KTD2), through the list's one writer
 *  (`withOneTimeInflows`), the same write a what-if's leave-out makes. */
export function deleteOneTime(d: ScenarioDraft, index: number): ScenarioDraft {
  const item = d.oneTimeInflows?.[index]
  const rest = item?.kind === 'homeSale' ? withoutSale(d, item) : d
  return askHomesAgain(d, withOneTimeInflows(rest, (d.oneTimeInflows ?? []).filter((_, j) => j !== index)))
}

/** R15's words by flag kind (exhaustive, insight 147), for an item the rule flags. In the save year itself, balances
 *  entered now are this year's, so the words name no year (and on the stepper's Income step they may not be entered yet).
 *  A sale's words never say delete (U10's review): with money kept they point at R17's question; counting $0 kept, only
 *  its tax can count twice. */
const FLAG_WORDS: Readonly<Record<OneTimeFlagKind, (year: number, saveYear: number, balancesNow: boolean) => string>> = {
  gift: (year, saveYear, now) => (year === saveYear && now ? copy.oneTimeFlagInYearNow : slots.oneTimeFlagSaved(saveYear)),
  'sale-open': (year, saveYear, now) =>
    year < saveYear ? slots.homeSaleFlagOpenBefore(saveYear) : now ? copy.homeSaleFlagOpenInYearNow : slots.homeSaleFlagOpenInYear(saveYear),
  'sale-tax': (_year, saveYear) => slots.homeSaleFlagTax(saveYear),
}

/** R15's words for a GIFT (null when the rule doesn't flag it): the gift drawer, over its live year. */
export function oneTimeFlagWords(year: number | undefined, saveYear: number, balancesNow: boolean): string | null {
  if (year === undefined || !oneTimeFlagged('gift', year, saveYear)) return null
  return FLAG_WORDS.gift(year, saveYear, balancesNow)
}

/** A saved item the plan has moved past: B9 gives no answer until it is deleted or its year is in the plan, so nothing counts
 *  twice, and the ways on are said. Null where its year is not behind the plan's first. A sale that goes also leaves the two-year
 *  rule's list (`homeSaleExcludable`), so a later main home's tax can read too low: said where there is one. */
export function beforePlanWords(d: Pick<ScenarioDraft, 'startCalendarYear' | 'oneTimeInflows'>, item: OneTimeInflow): string | null {
  const first = d.startCalendarYear
  if (item.year >= first) return null
  if (item.kind === 'gift') return slots.oneTimeBeforePlan(first, item.year)
  const next = !item.mainHome ? undefined : (d.oneTimeInflows ?? []).find((o) => o.kind === 'homeSale' && o.mainHome && o.id !== item.id && o.year >= first && o.year - item.year <= 2)
  const words = item.closed === true ? slots.homeSaleClosedBeforePlan(first, item.year) : slots.homeSaleBeforePlan(first, item.year)
  return next === undefined ? words : `${words} ${slots.homeSaleBeforePlanNext(next.name)}`
}

/** R15's words on a saved item's card (and its Blueprint tile), either kind: null when the rule doesn't flag it. */
export function oneTimeCardFlagWords(d: ScenarioDraft, item: OneTimeInflow, saveYear: number, balancesNow: boolean): string | null {
  const passed = beforePlanWords(d, item)
  if (passed !== null) return passed
  const flag = oneTimeFlagKind(item)
  return oneTimeFlagged(flag, item.year, saveYear) ? FLAG_WORDS[flag](item.year, saveYear, balancesNow) : null
}

/** The other person of a couple's (who an item left to the other goes to). */
const otherOf = (i: 0 | 1): 0 | 1 => (i === 0 ? 1 : 0)

/** A plan nobody works in, with $0 saved: it runs out in its first year. Never while a balance is still owed (note 27). Read on
 *  the plan the run reads: an account that went to someone else is no savings. */
const nothingSaved = (typed: ScenarioDraft): boolean => {
  const d = runsOn(typed)
  return !isDateRoute(d) && !d.enteredAccounts.some(owesBalance) && d.enteredAccounts.reduce((s, a) => s + countedBalance(a), 0) <= 0
}

/**
 * R11's read-back over the form as it stands: the amount added at the end of its year, in today's dollars and that
 * year's (the household-figure deflator, `nominalDeflator`, the one the plan's other price frames read), on the paths
 * where it still comes. Null until the year is in range and the amount is above $0 (nothing to read back yet). A plan
 * with $0 saved on the spine route runs out in its first year, so it reads that instead.
 */
export function oneTimeReadBack(d: ScenarioDraft, form: OneTimeInflowForm, ctx: OneTimeInflowContext): string | null {
  const { year, amountReal } = form
  if (year === undefined || amountReal === undefined || !(amountReal > 0)) return null
  if (!inOneTimeYearRange(year, ctx.range) || goneElsewhere(d, form)) return null
  if (nothingSaved(d)) return copy.oneTimeNoSavings
  const deflator = nominalDeflator(d.startCalendarYear, year - d.startCalendarYear, priceFrameOf(d))
  const nominal = deflator === 1 ? null : formatMoney(Math.round(amountReal * deflator))
  // KTD12's condition (counted only while its heir is living) is said where it is answered: the still-comes question's help.
  return slots.oneTimeReadBack(formatMoney(Math.round(amountReal)), year, nominal)
}

/** The leftTo question's words for the heir `i` (KTD12). For the one who has passed it asks what happens now. */
export function oneTimeLeftToWords(d: ScenarioDraft, i: 0 | 1): { readonly legend: string; readonly help?: string; readonly yes: string; readonly no: string } {
  const heir = tablePerson(d, i, 0, 0)
  const other = tablePerson(d, otherOf(i), 0, 0)
  if (i === lateIn(d)) return { legend: copy.oneTimeLeftToLegendOne, yes: slots.oneTimeLeftToYes(other.mid), no: copy.oneTimeLeftToNoOne }
  return {
    legend: slots.oneTimeLeftToLegend(heir.mid, heir.you, other.mid),
    help: slots.oneTimeLeftToHelp(heir.mid, heir.you),
    yes: slots.oneTimeLeftToYes(other.label),
    no: copy.oneTimeLeftToNo,
  }
}

/** The rows a saved item's card draws on Income (and, through its first, its Blueprint tile), by its kind (exhaustive):
 *  a gift's amount and year and, for a couple, whose it is; a sale's money kept and year (a home is the household's, so
 *  no "For"), or, closed by the save (R17), that it closed and that its gain's tax still counts, never "Adds $0". */
export function oneTimeCardRows(d: ScenarioDraft, item: OneTimeInflow): readonly { readonly label: string; readonly value: string }[] {
  switch (item.kind) {
    case 'gift': {
      const comes = { label: copy.profileRowComesIn, value: slots.oneTimeComesIn(formatMoney(Math.round(item.amountReal)), item.year) }
      if (d.people.length < 2) return [comes]
      const whose = item.heirIndex === undefined ? copy.blueprintBothOfYou : tablePerson(d, item.heirIndex, 0, 0).label
      return [comes, { label: copy.profileRowFor, value: whose }]
    }
    case 'homeSale':
      return item.closed === true
        ? [
            { label: copy.profileRowClosed, value: slots.homeSaleClosedIn(item.year) },
            // Never where the plan has moved past it: no year of the plan holds that tax.
            ...(item.year < d.startCalendarYear ? [] : [{ label: copy.profileRowGainTax, value: slots.homeSaleTaxCounted(item.year) }]),
          ]
        : [{ label: copy.profileRowKept, value: slots.oneTimeComesIn(formatMoney(Math.round(saleKept(d, item))), item.year) }]
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

// ---------------------------------------------------------------------------
// A home sale's drawer (gap 5's U11)
// ---------------------------------------------------------------------------

export type HomeSaleDrawerField = HomeSaleField

/** The saved home sale the sale drawer edits (`'new'`: none). The mirror of {@link storedGiftAt}: a gift THROWS, because
 *  the sale drawer's Save would rebuild it as a sale. Every card and tile routes by kind (`oneTimeTargetOf` in
 *  `profileView.ts`), so the throw is unreachable from the app. */
export function storedSaleAt(d: ScenarioDraft, index: number | 'new'): OneTimeHomeSale | undefined {
  if (index === 'new') return undefined
  const item = d.oneTimeInflows?.[index]
  if (item === undefined) return undefined
  switch (item.kind) {
    case 'homeSale':
      return item
    case 'gift':
      throw new Error(`storedSaleAt: an inheritance or gift ("${item.name}") reached the home-sale drawer`)
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

/** The care card's own home sale, where the plan the run reads still counts it. */
/** Under "What you paid for it", where one of the two has passed: half of a home the couple owned together, or all of one the late
 *  one owned alone, takes its value on that day (26 U.S.C. §1014(a), §1014(b)(9), §2040(b)). B9 asks for the figure, so it says so
 *  there and works nothing out. */
export const paidLateLine = (d: ScenarioDraft): string | null => {
  const late = lateIn(d)
  return late === null ? null : slots.homeSalePaidLate(tablePerson(d, late, 0, 0))
}
export const countedCareSale = (d: ScenarioDraft): boolean => careHomeSaleOf(runsOn(d)) !== undefined

/** A care sale that only the late one's care home counted sells nothing now, and its box is gone from the card. A plan holds one
 *  home sale (the codec), so a dated one takes its place. */
function withoutLateCareSale(d: ScenarioDraft): ScenarioDraft {
  if (lateIn(d) === null || careHomeSaleOf(d) === undefined) return d
  const { careHomeChanges, ...rest } = d
  const { homeSale: _sold, ...boxes } = careHomeChanges!
  return Object.keys(boxes).length > 0 ? { ...rest, careHomeChanges: boxes } : rest
}

/**
 * Save a sale: built by intake's one tree (`buildHomeSale`), an edit in its own place, a new one on the list's end. A
 * Save whose built item equals the stored one writes nothing (R17's "no" on an open sale saves nothing new). The sale's
 * yearly costs are saved with it, and a new year takes them and the loans it pays off along (`saleCosts.ts`).
 */
export function buildSale(
  d: ScenarioDraft,
  index: number | 'new',
  form: HomeSaleForm,
  ctx: OneTimeInflowContext,
  id: string,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<HomeSaleDrawerField> } {
  if (countedCareSale(d)) return { ok: false, fields: { name: speaksToOne(d) ? copy.errSaleBesideCareOne : copy.errSaleBesideCare } }
  const built = buildHomeSale(form, ctx, id)
  if (!built.ok) return { ok: false, fields: refusedFields(built.refusals) }
  const stored = index === 'new' ? undefined : d.oneTimeInflows?.[index]
  const costs = saleCostsTyped(d, form, ctx, id)
  const same = stored !== undefined && canonicalIdentityToken(stored) === canonicalIdentityToken(built.item)
  if (same && canonicalIdentityToken(saleCostsOf(d, id)) === canonicalIdentityToken(costs)) return { ok: true, draft: d }
  const list = [...(d.oneTimeInflows ?? [])]
  if (index === 'new') list.push(built.item)
  else list[index] = built.item
  const moved = saleRedated(d, stored, built.item)
  return { ok: true, draft: askHomesAgain(d, withSaleCosts({ ...withoutLateCareSale(moved), oneTimeInflows: list }, built.item, costs, { before: copy.homeSaleCostBeforeName, after: copy.homeSaleCostAfterName })) }
}

/** Whether the drawer asks what each home costs a year: of an open sale, and of a closed one where the plan holds a cost. A
 *  closed sale with none is not asked: his expenses already are the next home's. */
export function asksSaleCosts(d: ScenarioDraft, form: HomeSaleForm, ctx: OneTimeInflowContext, id: string): boolean {
  return !homeSaleFormClosed(form, ctx) || saleCostsOf(d, id).before !== undefined
}

/** The costs Save writes: what is typed, where it is asked. A figure typed before “closed” hid its box waits in the form. */
const saleCostsTyped = (d: ScenarioDraft, form: HomeSaleForm, ctx: OneTimeInflowContext, id: string): SaleCosts =>
  asksSaleCosts(d, form, ctx, id) ? { before: form.costBeforeReal, after: form.costAfterReal } : { before: undefined, after: undefined }

/** What a saved sale brings to savings, once it has paid its loans off: what every page that names it prints. A sale the plan
 *  has moved past is read from its own year: no run counts it, but what it kept is still what was left after its loans. */
export const saleKept = (d: ScenarioDraft, item: OneTimeHomeSale): number =>
  keptAfterLoans(item, salePaidLoans(item.year < d.startCalendarYear ? { ...d, startCalendarYear: item.year } : d, priceFrameOf(d)))

/** The plan with an open sale's costs and loans in its new year, the sale itself not yet rewritten. A sale answered closed
 *  moves no loan: it was paid then, or it was not, and the drawer asks. */
function saleRedated(d: ScenarioDraft, stored: OneTimeInflow | undefined, next: { readonly year: number; readonly closed?: true }): ScenarioDraft {
  return stored?.kind === 'homeSale' && next.closed !== true && next.year !== stored.year ? withSaleMoved(d, stored, next.year) : d
}

/** Once a sale has closed, where the home it bought goes: a figure already there would hide that this one is missing. */
export const nextHomeWords = (d: Pick<ScenarioDraft, 'homeKept'>): string => ((d.homeKept?.worthReal ?? 0) > 0 ? copy.homeSaleClosedNextAdd : copy.homeSaleClosedNext)

/** What Delete also does, said between its two presses; null where the sale alone goes. */
export function saleDeleteNote(d: ScenarioDraft, index: number): string | null {
  const item = d.oneTimeInflows?.[index]
  if (item?.kind !== 'homeSale') return null
  const e = saleEffects(d, deleteOneTime(d, index), item, null)
  const held = e.before || e.after
  const happened = saleHappened(d, item)
  const words = [
    // Its year is behind the plan and he never said it closed: the costs read as sold, so an unsold home would cost nothing.
    ...(item.closed === true ? (held ? [copy.homeSaleDeleteKeepsCosts] : []) : happened ? (held ? [slots.homeSaleDeletePassed(item.year)] : []) : e.before ? [copy.homeSaleDeleteKeepsBefore] : []),
    ...(e.loansFreed.length > 0 ? [slots.homeSaleLoansFreed(e.loansFreed)] : []),
    ...(!happened && leavesAnything(saleLeavesBehind(d, d.loans ?? [], item)) ? [copy.homeSaleOthersStay] : []),
    // The drawer of a sale the plan has moved past says none of this, and the sale's own next home and loan go unsaid after it.
    ...(item.year < d.startCalendarYear ? [...(item.nextHomeReal === 0 ? [] : [nextHomeWords(d)]), ...closedSaleLoans(d, item.year)] : []),
  ]
  return words.length === 0 ? null : words.join(' ')
}

/** Has the live form's sale closed by the save (R17): asked for its year and answered yes. */
export const homeSaleFormClosed = (form: HomeSaleForm, ctx: OneTimeInflowContext): boolean =>
  asksSaleClosedBySave(form.year, ctx.saveYear) && form.arrivedBySave === true

/** R15 in the sale drawer, over the live form: only the tax words (a sale counting $0 kept, dated before the save year).
 *  A sale with money kept draws none: R17's question shows for every year it is flagged in, and its help says why. */
export function homeSaleDrawerFlag(form: HomeSaleForm, ctx: OneTimeInflowContext): string | null {
  if (form.year === undefined) return null
  const closed = homeSaleFormClosed(form, ctx)
  const flag = oneTimeFlagKind({ kind: 'homeSale', ...(closed ? { closed: true as const } : {}), amountReal: closed ? 0 : form.amountReal })
  return flag === 'sale-tax' && oneTimeFlagged(flag, form.year, ctx.saveYear) ? FLAG_WORDS[flag](form.year, ctx.saveYear, ctx.balancesNow === true) : null
}

/** In a sale's drawer (dated, or care's), where the plan also holds a figure for a home with no sale. */
export const homeAlsoKept = (d: ScenarioDraft): readonly string[] =>
  d.homeKept !== undefined && d.homeKept.worthReal > 0 ? [slots.homeSaleAlsoKept(formatMoney(Math.round(d.homeKept.worthReal)))] : []

/** Where what is kept and the next home don't add to what the sale pays: over it, something else pays; under it, a loan on
 *  the home that he took off and never entered has net worth too high until the sale. */
export function nextHomeGap(form: Pick<HomeSaleForm, 'soldForReal' | 'amountReal' | 'nextHomeReal'>): readonly string[] {
  const { soldForReal, amountReal, nextHomeReal } = form
  if (soldForReal === undefined || amountReal === undefined) return []
  const gap = saleGap({ soldForReal, amountReal, nextHomeReal })
  return gap === 0 ? [] : [gap < 0 ? slots.homeSaleNextOver(formatMoney(-gap), amountReal > 0) : slots.homeSaleNextUnder(formatMoney(gap))]
}

/** To the nearest $100: the read-back's computed figures are "about" figures. */
const toHundred = (v: number): number => Math.round(v / 100) * 100

/** The plan's priced states by name, for the state line (the state picker's own words). */
const STATE_NAME: Readonly<Record<PricedState, string>> = { NC: copy.stateOptionNC, PA: copy.stateOptionPA, FL: copy.stateOptionFL }

/** R11's state line by the plan's priced state (R9; exhaustive): North Carolina taxes the federally taxed part;
 *  Pennsylvania none of a main home's gain and all of any other's; Florida has no income tax. */
const STATE_LINE: Readonly<Record<PricedState, (name: string, excludable: boolean) => string>> = {
  NC: (name) => slots.homeSaleStateSamePart(name),
  PA: (name, excludable) => (excludable ? slots.homeSaleStateNoneOfMainHome(name) : slots.homeSaleStateAll(name)),
  FL: (name) => slots.homeSaleStateNoIncomeTax(name),
}

/** The state's line under the care card's sale: the plan's priced state, or that B9 counts none. */
export function careSaleStateLine(d: ScenarioDraft, mainHome: boolean): string {
  const state = d.retirementState
  return state === undefined ? copy.homeSaleStateUnanswered : isPricedState(state) ? STATE_LINE[state](STATE_NAME[state], mainHome) : copy.homeSaleStateUnpriced
}

/** The sale drawer's read-back (R11), each part its own paragraph: the money (kept, none, closed, or no savings), the
 *  gain and the parts left out and taxed at the sale year's prices for the couple and, where it differs, a survivor (the
 *  engine's own `homeSaleTaxableGain`, through intake's `homeSaleReadBack`; never a dollar of tax), the plan's state, and
 *  the housing sentences by route. (The surtax note left with the surtax build's U5: the sale's surtax is charged.) */
export interface HomeSaleReadBackLines {
  readonly money: string | null
  readonly gain: readonly string[]
  readonly state: readonly string[]
  readonly housing: string
  /** The kept question's help (`homeSaleKeptHelp` for a plan with no loan). */
  readonly keptHelp: string
  /** One line per loan whose last payment comes after the sale year; empty until the drawer has a year. */
  readonly loans: readonly string[]
}

/** The loans as Save leaves them, and the line for each payoff it moves: a new year takes along the loans the sale pays off. */
function loansOnSave(d: ScenarioDraft, stored: OneTimeInflow | undefined, year: number, closed: boolean): { readonly draft: ScenarioDraft; readonly lines: readonly string[] } {
  const after = saleRedated(d, stored, { year, ...(closed ? { closed: true as const } : {}) })
  if (stored?.kind !== 'homeSale') return { draft: after, lines: [] }
  const e = saleEffects(d, after, stored, year)
  const others = !closed && year !== stored.year && leavesAnything(saleLeavesBehind(d, after.loans ?? [], stored))
  return {
    draft: after,
    lines: [...(others ? [copy.homeSaleOthersStay] : []), ...(e.loansMoved.length > 0 ? [slots.homeSaleLoansMoved(e.loansMoved, year)] : []), ...(e.loansFreed.length > 0 ? [slots.homeSaleLoansEndFirst(e.loansFreed, year)] : [])],
  }
}

/** A closed sale's loans: one still charged in its year or later may have been paid from it, and the plan would pay it again. */
function closedSaleLoans(d: ScenarioDraft, year: number): readonly string[] {
  const names = (d.loans ?? []).flatMap((l) => {
    if ((l.startsThen === true && l.balanceYear > year) || loanEndedBefore(l, d.startCalendarYear)) return []
    const end = loanSchedule(l, l.balanceYear, l.balanceYear).lastChargeYear
    return end === null || end >= year ? [l.name] : []
  })
  return names.length === 0 ? [] : [slots.homeSaleClosedLoans(names)]
}

/**
 * The kept question's help and the loans' read-back (b9-56, the loan half's review). A loan entered on Net Worth keeps
 * charging after a sale (the sale never ends it), or charges what is still owed as one lump in its early payoff year, so
 * with a loan on the plan the help says not to take it off the kept figure and to set its early payoff year to the sale
 * year if it is on this home; and each loan still charging after the sale year (its walk's last charge, `loanSchedule`'s
 * `lastChargeYear`, later, or never) is named under the fields. Once the year is known, only those loans are told to set
 * the payoff year (round 2); until then, every loan. A plan with no loan reads today's words exactly. The help always
 * says how the payoff is paid (that year's income first, then savings, before the sale's money arrives; or the sale pays it, `salePaidLoans`): it describes
 * the answer the plan will show, and every such answer charges the lump (on the date route a run without the
 * working-year cost, which charged a working year's lump nowhere, no longer shows: council wf_4e81f0de-84e, 2026-12-09;
 * this drawer opens while that cost is still owed, so its words are about the run that will show once it is given).
 */
export function homeSaleLoanWords(d: ScenarioDraft, year: number | undefined, passed = false): Pick<HomeSaleReadBackLines, 'keptHelp' | 'loans'> {
  // A loan that starts after the sale's year is no part of it.
  // One the plan counts as finished before its first year is no part of it either, and an early payoff it has passed is said:
  // B9 charges nothing for that loan, so a sale's money would be counted with the debt gone.
  const held = (d.loans ?? []).filter((l) => l.startsThen !== true || year === undefined || l.balanceYear <= year)
  const loans = held.filter((l) => !loanEndedBefore(l, d.startCalendarYear))
  const gone = loansPaidEarlyBetween(held, -Infinity, d.startCalendarYear).map((l) => slots.loanCountsPaid(l.name, l.payoffYear))
  if (loans.length === 0) return { keptHelp: copy.homeSaleKeptHelp, loans: gone }
  const names = loans.map((l) => l.name)
  if (year === undefined) return { keptHelp: slots.homeSaleKeptHelpLoans(names, passed ? [] : names, null), loans: gone }
  const runsPast = loans.filter((l) => {
    const end = loanSchedule(l, l.balanceYear, l.balanceYear).lastChargeYear
    return end === null || end > year
  })
  // A balance read after the sale's year was still owed then: that sale can't pay it, and the loan's drawer takes no such year.
  const readAfter = (l: LoanRecord): boolean => l.balanceYear > year
  return {
    keptHelp: slots.homeSaleKeptHelpLoans(names, runsPast.filter((l) => !readAfter(l)).map((l) => l.name), year),
    loans: [...gone, ...runsPast.map((l) => (readAfter(l) ? slots.homeSaleLoanReadAfter(l.name, year, l.balanceYear) : slots.homeSaleLoanRunsPast(l.name, year)))],
  }
}

export function homeSaleReadBackLines(typed: ScenarioDraft, form: HomeSaleForm, ctx: OneTimeInflowContext, id: string): HomeSaleReadBackLines {
  // Every line says what the run does, so each reads the plan the run reads.
  const d = runsOn(typed)
  const dateRoute = isDateRoute(d)
  const year = form.year !== undefined && inOneTimeYearRange(form.year, ctx.range) ? form.year : undefined
  const closed = homeSaleFormClosed(form, ctx)
  const typedCosts = saleCostsTyped(d, form, ctx, id)
  const holdsCosts = (c: SaleCosts): boolean => (c.before ?? 0) > 0 || (c.after ?? 0) > 0
  const twice = holdsCosts(typedCosts) && (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale' && i.id !== id && i.closed !== true && holdsCosts(saleCostsOf(d, i.id)))
  const line = slots.homeSaleHousingLine({
    first: d.startCalendarYear,
    last: ctx.range.last,
    sold: year ?? null,
    closed,
    expenses: dateRoute ? 'both' : 'retired',
    ...(typedCosts.before !== undefined && typedCosts.after !== undefined && (typedCosts.before > 0 || typedCosts.after > 0)
      ? { costs: { before: formatMoney(Math.round(typedCosts.before)), after: formatMoney(Math.round(typedCosts.after)), ownPurchases: (d.purchases ?? []).some((p) => comesEveryYear(p) && linkedSaleIndex(d, p) < 0 && p.saleId !== id) } }
      : {}),
  })
  const housing = twice ? `${line} ${copy.homeSaleCostsTwice}` : line
  const saved = year === undefined ? { draft: d, lines: [] } : loansOnSave(d, d.oneTimeInflows?.find((i) => i.id === id), year, closed)
  // A year behind the plan is none it can close in: the loan box would refuse it as an early payoff year.
  const loanWords = homeSaleLoanWords(saved.draft, year, form.year !== undefined && form.year < d.startCalendarYear)
  const none = {
    money: null,
    gain: [],
    state: [],
    housing,
    keptHelp: loanWords.keptHelp,
    loans: closed && year !== undefined ? closedSaleLoans(d, year) : [...saved.lines, ...loanWords.loans],
  }
  if (year === undefined) return none
  const deflator = nominalDeflator(d.startCalendarYear, year - d.startCalendarYear, priceFrameOf(d))
  const money = ((): string | null => {
    if (closed) return slots.homeSaleReadBackClosed(year, ctx.balancesNow === true)
    const kept = form.amountReal
    if (kept === undefined || !(kept >= 0)) return null
    if (kept === 0) return copy.homeSaleKeptNone
    if (nothingSaved(d)) return copy.oneTimeNoSavings
    // The loans as Save leaves them, against this sale as typed.
    const asTyped: OneTimeHomeSale = { id, kind: 'homeSale', name: form.name ?? '', year, amountReal: kept, soldForReal: 0, paidDollars: 0, mainHome: false }
    const others = (d.oneTimeInflows ?? []).filter((i) => i.id !== id)
    const at = (d.oneTimeInflows ?? []).findIndex((i) => i.id === id)
    const list = at === -1 ? [...others, asTyped] : (d.oneTimeInflows ?? []).map((i) => (i.id === id ? asTyped : i))
    const paid = salePaidLoans({ ...saved.draft, oneTimeInflows: list }, priceFrameOf(d))
    const mine = paid.filter((p) => p.saleId === id)
    const net = keptAfterLoans(asTyped, paid)
    const pays = mine.map((p) => slots.homeSalePaysLoan(d.loans!.find((l) => l.id === p.loanId)!.name, formatMoney(Math.round(p.real)), p.leftOver > 0))
    const adds = Math.round(net) === 0 ? copy.homeSaleLoansTookAll : slots.homeSaleReadBackKept(formatMoney(Math.round(net)), year, deflator === 1 ? null : formatMoney(Math.round(net * deflator)))
    return [...pays, adds].join(' ')
  })()
  const { soldForReal, paidDollars, mainHome } = form
  if (soldForReal === undefined || !(soldForReal > 0) || paidDollars === undefined || !(paidDollars >= 0)) return { ...none, money }
  // The sale as its tree would save it, for the engine's own rule. Until the main-home question is answered, only the gain.
  const item: OneTimeHomeSale = { id, kind: 'homeSale', name: form.name ?? '', year, amountReal: 0, soldForReal, paidDollars, mainHome: mainHome === true }
  const rb = homeSaleReadBack(d, item)
  // The gain to the nearest $100, unless that would round a taxed part away (a gain within about $50 of the amount left
  // out, or a whole gain under $50): then to the dollar, so "none of it is taxed" is never said of a gain the engine
  // taxes, and the state line below, which reads the unrounded part, never speaks beside it (the home-sale half's
  // whole-file review).
  const gainHundred = toHundred(rb.gain.wholeGainReal * rb.deflator)
  const gainShown =
    rb.gain.taxedReal > 0 && gainHundred - Math.round(rb.gain.excludedReal * rb.deflator) <= 0
      ? Math.round(rb.gain.wholeGainReal * rb.deflator)
      : gainHundred
  const soldFor = deflator === 1 ? formatMoney(Math.round(soldForReal)) : formatMoney(toHundred(soldForReal * rb.deflator))
  const gainLine = slots.homeSaleGainLine(year, soldFor, deflator === 1, formatMoney(Math.round(paidDollars)), gainShown > 0 ? formatMoney(gainShown) : null, closed)
  if (gainShown <= 0 || mainHome === undefined) return { ...none, money, gain: [gainLine] }
  // The statute's amount left out is exact in the sale year's dollars; the taxed part is the rest of the shown gain, so
  // the two shown figures always add up to it.
  const excludedShown = (g: HomeSaleGainParts): number => Math.round(g.excludedReal * rb.deflator)
  const taxedShown = (g: HomeSaleGainParts): number => (g.taxedReal > 0 ? Math.max(0, gainShown - excludedShown(g)) : 0)
  // The taxed part in today's dollars where the sale year's differ: the figure Cash Flows and Maps print for it.
  const taxedToday = (g: HomeSaleGainParts): string | null => (deflator === 1 ? null : formatMoney(toHundred(g.taxedReal)))
  const gain: string[] = [gainLine]
  if (!rb.excludable) {
    gain.push(mainHome ? slots.homeSaleTwoYearLine(formatMoney(gainShown), year, taxedToday(rb.gain)) : slots.homeSaleNotMainLine(formatMoney(gainShown), year, taxedToday(rb.gain)))
  } else {
    const taxed = taxedShown(rb.gain)
    gain.push(slots.homeSaleLeftOutLine(formatMoney(excludedShown(rb.gain)), taxed > 0 ? formatMoney(taxed) : null, year, taxed > 0 ? taxedToday(rb.gain) : null))
    // A survivor on their own by the year before the sale (KTD6's single amount; `homeSaleReadBack`'s survivor case: the
    // partner's first year not living is the year before the sale's, the first year on one's own the sale's own is joint).
    if (rb.survivorGain !== undefined) gain.push(slots.homeSaleSurvivorLine(year - 1, formatMoney(excludedShown(rb.survivorGain)), formatMoney(taxedShown(rb.survivorGain))))
    // The law's 2 years after a passing run from the day; the run counts the year after it and no more.
    const passed = d.forOne
    if (passed !== undefined && year === passed.year + 2 && rb.gain.taxedReal > 0) {
      gain.push(slots.homeSaleLateTwoYears(formatMoney(homeSaleExclusion.value.joint), tablePerson(d, 1, 0, 0).mid, passed.year + 1))
    }
  }
  // The state speaks only where some part is taxed (a gain all left out is taxed by none of the priced states).
  const anyTaxed = rb.gain.taxedReal > 0 || (rb.survivorGain?.taxedReal ?? 0) > 0
  // A loss from past years comes off this gain too, so the taxed figures above can be more than the run taxes.
  if (anyTaxed && countedLoss(d) !== undefined) gain.push(d.retirementState === 'NC' ? copy.homeSalePastLossesNC : copy.homeSalePastLosses)
  const state = d.retirementState
  const stateLines = state !== undefined && isPricedState(state) ? [STATE_LINE[state](STATE_NAME[state], rb.excludable), copy.homeSaleOtherStateNote] : [state === undefined ? copy.homeSaleStateUnanswered : copy.homeSaleStateUnpriced]
  return {
    ...none,
    money,
    gain,
    state: anyTaxed ? stateLines : [],
  }
}

type HomeSaleGainParts = { readonly excludedReal: number; readonly taxedReal: number }
