/**
 * src/intake/oneTimeInflow.ts: one-time money in, its intake half (gap 5's plan, `docs/plans/features/one-time-money-in-
 * build-spec.md`, U3; KTD2, KTD11, KTD12). One home for the form an inheritance or gift is entered through, the ONE
 * decision tree that builds the saved item or names what blocks it (the `incomeForm.ts` pattern), the rules that re-judge
 * a stored item against the live draft, and the params the engine runs, so the drawer, the "still needed" list and the run
 * can never disagree about which items count or which year is in range.
 *
 * The year range is the engine's own (`oneTimeInflowsRefusal` in `src/engine/simulate.ts`): the plan's first calendar year
 * through its last horizon year. The caller hands it over (`oneTimeYearRange` in `intakeMap.ts` derives it from the same
 * horizon `buildParams` passes as `maxHorizonYears`), so this module reads no horizon of its own and imports no builder.
 *
 * What can go wrong AFTER an item is saved is what the household edits elsewhere: a birth year moved in Family moves the
 * last horizon year, so a year that was inside can fall past it. `oneTimeInflowProblems` re-judges the stored item on every
 * read and `missingRequiredFacts` names it: an absent fact the drawer re-asks, never a silent drop, a guess or an engine
 * throw (KTD11). Whose it is cannot go stale: a saved draft always holds two people (`draftFromScenario` refuses any
 * other count), and an item with no heir is both people's (KTD12).
 *
 * The year the balances were saved (R17) is the caller's too: the persisted plan's `savedAt` year, or the plan's first
 * year on a plan never saved. Intake reads no clock.
 *
 * A HOME SALE (the plan's U10; R4, R8, R17; KTD4, KTD6) has its own form and tree beside the gift's, and its params carry
 * the figures its gain is taxed from: what it sells for (today's dollars), what was paid (its own dollars), the deflator
 * for its year (`nominalDeflator`, the household-figure frame) and whether any of the gain may be left out (KTD6's
 * two-year rule over the list, decided here and handed to the engine). The drawer's read-back calls the engine's own
 * `homeSaleTaxableGain` on those same figures, so the words can never compute the gain differently from the run
 * (insight 081).
 */
import { keptAfterLoans, salePaidLoans, type SaleCosts } from './saleCosts'
import type { PriceShift } from '@engine/priceIndex'
import type { CatalogMessage, CopyKey } from '@ui/copy'
import { homeSaleDeathOffsets, homeSaleTaxableGain, type HomeSaleGain } from '@engine/homeSale'
import type {
  HomeSaleGainInput,
  InheritedLeftTo,
  OneTimeGift,
  OneTimeHomeSale,
  OneTimeInflow,
  OneTimeInflowKind,
  OneTimeInflowParams,
} from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { oneTimeFlagged } from '@store/staleness'
import { formatMoney } from './moneyFormat'
import { nominalDeflator } from './priceFrame'
import { priceFrameOf } from './ownRates'
import { planForOne } from './planForOne'

/** The calendar years an item can fall in: the plan's first year through its last horizon year, both inclusive. `last`
 *  is undefined while a person's age is unknown: the horizon reads the youngest age, and the household's own missing
 *  birth year already blocks the run, so no year is judged against a guessed horizon. */
export interface OneTimeYearRange {
  readonly first: number
  readonly last: number | undefined
}

/** What the decision tree reads beside the form: the year range, whether the plan is a couple's (whose it is is asked
 *  of a couple only), and the calendar year the plan's balances were last saved (R17). */
export interface OneTimeInflowContext {
  readonly range: OneTimeYearRange
  readonly couple: boolean
  readonly saveYear: number
  /** The balances on screen were entered this session (a plan never saved, or balances changed since its save): R17's
   *  question is in the present tense, so its unanswered refusal is too. Words only; no decision reads it. */
  readonly balancesNow?: boolean
}

/** The form an inheritance or gift is entered through. `whose` is a couple's answer to whose it is: one person, by
 *  index, or both. `arrivedBySave` is R17's answer, asked only for an item dated in the save year and never saved: a
 *  saved item is one whose money had not come in (an arrived gift is refused), so the drawer asks it again on every
 *  edit of an item in that year rather than claim an answer given against an earlier save. */
export interface OneTimeInflowForm {
  readonly name: string | undefined
  readonly year: number | undefined
  readonly amountReal: number | undefined
  readonly whose: 0 | 1 | 'both' | undefined
  readonly leftTo: InheritedLeftTo | undefined
  readonly arrivedBySave: boolean | undefined
}

/** The field each refusal belongs to, so the one rendered error's id matches that field's `aria-describedby`. */
export type OneTimeInflowField = 'name' | 'year' | 'arrivedBySave' | 'amountReal' | 'whose' | 'leftTo'

/** The form a saved inheritance or gift seeds (an absent item: a new, empty form). A couple's item with no heir reads as
 *  both people's; R17's answer is never seeded (the form's note). A home sale has its own form (the plan's U10). */
export function oneTimeInflowFormFrom(item: OneTimeGift | undefined, couple: boolean): OneTimeInflowForm {
  return {
    name: item?.name,
    year: item?.year,
    amountReal: item?.amountReal,
    whose: item === undefined || !couple ? undefined : item.heirIndex === undefined ? 'both' : (item.heirIndex as 0 | 1),
    leftTo: item?.leftTo,
    arrivedBySave: undefined,
  }
}

/** Is R17's question asked of a GIFT dated this year: it is dated in the year the balances were last saved. */
export const asksArrivedBySave = (year: number | undefined, saveYear: number): boolean => year === saveYear

/** Is R17's question asked of a HOME SALE dated this year: any year in or before the one the balances were last saved
 *  (the U10 review, wf_efe2d165-3c0). A sale dated before the save may have closed before it, and saying so is how its
 *  money counts once while its tax still counts: the gate points there and never says to delete a sale, which would drop
 *  a tax still owed and take it off the two-year rule's list. A year after the save year is never asked. ONE window with
 *  R15's: it is the store's `sale-open` flag rule itself, so the question shows for every year a sale can be flagged in
 *  and the card's "open it and say so" always finds it (the home-sale half's whole-file review). */
export const asksSaleClosedBySave = (year: number | undefined, saveYear: number): boolean =>
  year !== undefined && oneTimeFlagged('sale-open', year, saveYear)

/** The words a year outside the range takes, naming the range (the first year alone while the last is unknown). */
function yearRangeMessage(range: OneTimeYearRange): CatalogMessage {
  return range.last === undefined
    ? { messageKey: 'errOneTimeYearFrom', params: { limitFormatted: String(range.first) } }
    : { messageKey: 'errOneTimeYearRange', params: { firstYear: String(range.first), lastYear: String(range.last) } }
}

/** …and a home sale's, in its own name for its year ("the year it closes"). */
function saleYearRangeMessage(range: OneTimeYearRange): CatalogMessage {
  return range.last === undefined
    ? { messageKey: 'errOneTimeSaleYearFrom', params: { limitFormatted: String(range.first) } }
    : { messageKey: 'errOneTimeSaleYearRange', params: { firstYear: String(range.first), lastYear: String(range.last) } }
}

/** Is a year inside the plan's years: the one range rule the tree, the problems and the drawer's read-back share. */
export const inOneTimeYearRange = (year: number, range: OneTimeYearRange): boolean =>
  Number.isInteger(year) && year >= range.first && (range.last === undefined || year <= range.last)
const inRange = inOneTimeYearRange

/** Everything that blocks a Save, one refusal a field, in the drawer's field order (his sit-down's note 37: every blank is
 *  named at once, as the loan drawer does, never one a press). */
export type OneTimeRefusals<K extends string> = readonly { readonly field: K; readonly message: CatalogMessage }[]

/**
 * Build the saved item, or name everything that blocks it, in the drawer's field order: a name; a year, inside the plan's
 * years; for a year that is the save year, whether the money had already come in (a yes is refused: that money belongs in
 * the account balances, or it counts twice); an amount above $0; and for a couple, whose it is and, for one person's,
 * whether it would still come to the other (KTD12: never inferred, never defaulted to both). A discriminated result, so a
 * blocked Save always names what blocks it (WCAG 3.3.1). `id` is the item's own (kept on an edit, minted by the caller
 * for a new one).
 */
export function buildOneTimeInflow(
  form: OneTimeInflowForm,
  ctx: OneTimeInflowContext,
  id: string,
):
  | { readonly ok: true; readonly item: OneTimeGift }
  | { readonly ok: false; readonly refusals: OneTimeRefusals<OneTimeInflowField> } {
  const refusals: { field: OneTimeInflowField; message: CatalogMessage }[] = []
  const refuse = (field: OneTimeInflowField, message: CatalogMessage): void => void refusals.push({ field, message })
  const key = (messageKey: CopyKey): CatalogMessage => ({ messageKey })
  const { year, amountReal } = form
  const name = form.name?.trim() ?? ''
  if (name === '') refuse('name', key('errOneTimeNameRequired'))
  if (year === undefined) refuse('year', key('errOneTimeYearRequired'))
  else if (!inRange(year, ctx.range)) refuse('year', yearRangeMessage(ctx.range))
  else if (asksArrivedBySave(year, ctx.saveYear)) {
    if (form.arrivedBySave === undefined) refuse('arrivedBySave', key(ctx.balancesNow === true ? 'errOneTimeArrivedRequiredNow' : 'errOneTimeArrivedRequired'))
    else if (form.arrivedBySave) refuse('arrivedBySave', key('errOneTimeArrivedGift'))
  }
  if (amountReal === undefined) refuse('amountReal', key('errOneTimeAmountRequired'))
  else if (!(amountReal > 0)) refuse('amountReal', key('errOneTimeAmountZero'))
  let heir: { readonly heirIndex: number; readonly leftTo: InheritedLeftTo } | undefined
  if (ctx.couple) {
    if (form.whose === undefined) refuse('whose', key('errOneTimeWhoseRequired'))
    else if (form.whose !== 'both') {
      if (form.leftTo === undefined) refuse('leftTo', key('errOneTimeLeftToRequired'))
      else heir = { heirIndex: form.whose, leftTo: form.leftTo }
    }
  }
  if (refusals.length > 0 || year === undefined || amountReal === undefined) return { ok: false, refusals }
  return {
    ok: true,
    item: { id, kind: 'gift', name, year, amountReal, ...(heir ?? {}) },
  }
}

/** One problem a stored item has against the live draft: the copy key that names it after "Still needed:". Every one is
 *  a fact the household can give (a new year), so each is `absent`. */
export interface OneTimeInflowProblem {
  readonly labelKey: CopyKey
  readonly kind: 'absent'
}

/** The year an item is re-asked by, named for its kind (an exhaustive record, insight 147: a new kind fails to compile
 *  here rather than borrow another's words). */
const YEAR_PROBLEM: Readonly<Record<OneTimeInflowKind, OneTimeInflowProblem>> = {
  gift: { labelKey: 'oneTimeYearLabel', kind: 'absent' },
  homeSale: { labelKey: 'oneTimeSaleYearLabel', kind: 'absent' },
}

/** What stands between a stored item and a run, judged against the live draft's year range: empty when the engine can
 *  run it. The year is the one fact another card can move out from under it (a birth year moved in Family moves the
 *  last horizon year), and the engine refuses a year outside the range by name. A home sale's other answers can't go
 *  stale: each is the household's own, saved only once the sale's tree accepted it (`buildHomeSale`). */
export function oneTimeInflowProblems(item: OneTimeInflow, range: OneTimeYearRange): readonly OneTimeInflowProblem[] {
  return inRange(item.year, range) ? [] : [YEAR_PROBLEM[item.kind]]
}

/** One item as the engine runs it (KTD12): its calendar year, its amount as the cash that joins the taxable account,
 *  and, only for a couple's item that is one person's, the heir and who it goes to if that person has died first; for
 *  a home sale, the figures its gain is taxed from ({@link homeSaleGainInput}). Called only on a draft with no missing
 *  fact (`buildParams`' gate), so the year is in range. Exhaustive over the kind (insight 147), so no kind runs as
 *  another: a home sale never runs as a tax-free gift. */
export function oneTimeInflowParams(d: ScenarioDraft, item: OneTimeInflow, priceShift: PriceShift): OneTimeInflowParams {
  switch (item.kind) {
    case 'gift':
      return {
        year: item.year,
        cashReal: item.amountReal,
        ...(d.people.length > 1 && item.heirIndex !== undefined && item.leftTo !== undefined
          ? { heirIndex: item.heirIndex, leftTo: item.leftTo }
          : {}),
      }
    case 'homeSale':
      // A home is the household's: no heir fields (KTD10). A closed sale's kept money is $0 (R17); its tax still counts.
      // A loan it pays off never reaches savings; the tax reads the whole sale.
      return { year: item.year, cashReal: keptAfterLoans(item, salePaidLoans(d, priceShift)), homeSale: homeSaleGainInput(d, item, priceShift) }
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

// ---------------------------------------------------------------------------
// A home sale (the plan's U10)
// ---------------------------------------------------------------------------

/**
 * KTD6's two-year rule, on whole calendar years and read gloomily: a sale's gain may be left out only when the household
 * said it was the main home AND no OTHER main-home sale in the list falls in the same calendar year or the 2 before it
 * (the federal and Pennsylvania rules, §121(b)(3) and 61 Pa. Code §103.13(h)). Same year counts on purpose: the household
 * gives the year, never the date, so neither of two same-year sales is known to be the first, and both lose it (the
 * gloomy side; a household selling two main homes in one year is the far edge). Any earlier main-home sale counts, even
 * one that itself could not leave anything out (the plan's wording; the law would let it through, so this is gloomy too).
 * Another sale is told apart by its id, so an edited sale never counts against its own saved self.
 */
export function homeSaleExcludable(item: OneTimeHomeSale, list: readonly OneTimeInflow[]): boolean {
  if (!item.mainHome) return false
  return !list.some((other) => other.id !== item.id && other.kind === 'homeSale' && other.mainHome && item.year - other.year >= 0 && item.year - other.year <= 2)
}

/** The figures a sale's gain is taxed from, as the engine and the read-back both read them (KTD4): what it sells for in
 *  today's dollars, what was paid in its own dollars, the excludable flag over the draft's list ({@link homeSaleExcludable};
 *  the item itself need not be in it yet, so a drawer can read back a sale before it is saved) and the household-figure
 *  deflator for its year, `nominalDeflator(startCalendarYear, t)`: exactly `cumulativePriceIndex` for a plan built in
 *  or before the price index's anchor year (`priceFrame.ts`'s header, test-pinned). The year must be in the plan's
 *  years (the deflator refuses a year before its first). `priceShift`: a stress copy's higher-inflation shift (the
 *  engine-stresses plan's KTD6.3; 0 on every plan's own build and every read-back): the price paid and the exclusion are
 *  fixed dollars, so a faster price rise shrinks both in real terms and the taxed gain grows. */
export function homeSaleGainInput(d: ScenarioDraft, item: OneTimeHomeSale, priceShift: PriceShift): HomeSaleGainInput {
  return {
    soldForReal: item.soldForReal,
    paidDollars: item.paidDollars,
    excludable: homeSaleExcludable(item, d.oneTimeInflows ?? []),
    deflator: nominalDeflator(d.startCalendarYear, item.year - d.startCalendarYear, priceShift),
  }
}

/** A sale's gain read back for the drawer (R11), from the engine's own rule (`homeSaleTaxableGain`), never a second
 *  formula. In today's dollars; `deflator` turns any figure into the sale year's dollars (× it). */
export interface HomeSaleReadBack {
  readonly year: number
  readonly deflator: number
  /** Whether any of the gain may be left out (KTD6). */
  readonly excludable: boolean
  /** While both are living, and in the first year after a death (a one-person plan's only case). */
  readonly gain: HomeSaleGain
  /** A couple's survivor in any later year, PRESENT only when a path can reach it (the sale in sim year 2 or later) and it
   *  differs from {@link gain} (a smaller amount left out): never on a one-person plan, a sale that leaves nothing out, or
   *  a gain the smaller amount still covers. */
  readonly survivorGain?: HomeSaleGain
}

/** The earliest sim year a sampled path can have a person not living: `sampleDeathYearOffset` (`src/engine/longevity.ts`)
 *  returns a first year not living of at least 1 (everyone is living in year 0). The engine exports no name for it. */
const EARLIEST_FIRST_YEAR_NOT_LIVING = 1

/**
 * The read-back of one sale (R11; KTD6's table). The engine's paths are spoken as two cases: both living (each person's
 * first year not living after the sale year), and, for a couple, a survivor whose partner's last year living was two or
 * more years before the sale (the first not-living year the year before it), which takes the smaller amount. The first
 * year after a death takes the joint amount, so it reads as the couple's case. The survivor's case is read only for a
 * sale year some path can reach it in: its partner's first year not living, `t − 1`, is no earlier than
 * {@link EARLIEST_FIRST_YEAR_NOT_LIVING}, so not before sim year 2 (U10's review, wf_efe2d165-3c0: in years 0 and 1 every
 * path leaves out the joint amount, and naming a smaller one would be a case no path runs).
 */
export function homeSaleReadBack(typed: ScenarioDraft, item: OneTimeHomeSale): HomeSaleReadBack {
  const d = planForOne(typed)
  // The plan's own figures (a read-back is never a stress copy's).
  const input = homeSaleGainInput(d, item, priceFrameOf(d))
  const t = item.year - d.startCalendarYear
  const couple = d.people.length > 1
  const gain = homeSaleTaxableGain(input, t, couple ? [t + 1, t + 1] : homeSaleDeathOffsets([t + 1], d.forOne?.year, d.startCalendarYear))
  const survivorReachable = couple && t - 1 >= EARLIEST_FIRST_YEAR_NOT_LIVING
  const survivor = survivorReachable ? homeSaleTaxableGain(input, t, [t - 1, t + 1]) : undefined
  return {
    year: item.year,
    deflator: input.deflator,
    excludable: input.excludable,
    gain,
    ...(survivor !== undefined && survivor.taxedReal !== gain.taxedReal ? { survivorGain: survivor } : {}),
  }
}

/** The form a home sale is entered through (R4, R17). `arrivedBySave` is R17's answer for a sale: had it closed by the
 *  time the balances were saved. A saved sale seeds it only when it was saved closed; a sale saved open is asked again on
 *  every edit dated in or before the save year (the gift's rule, over a sale's wider years). `rentedOrDepreciated` is R4's
 *  last question: a saved sale answered no (a yes is refused, never saved), so a saved sale seeds `false`. */
export interface HomeSaleForm {
  readonly name: string | undefined
  readonly year: number | undefined
  readonly arrivedBySave: boolean | undefined
  /** What it would sell for today after agent fees and closing costs, in today's dollars. */
  readonly soldForReal: number | undefined
  /** The basis the law reads, in the dollars it was paid in (R4): what was paid, plus buying costs and improvements, less
   *  any home energy tax credit claimed, insurance money for damage (or a casualty loss deducted) not spent on repairs,
   *  and any gain rolled into it from a home sold before May 1997. */
  readonly paidDollars: number | undefined
  /** What is kept to invest, in today's dollars. Not asked of a closed sale (its money is in the balances). */
  readonly amountReal: number | undefined
  /** What the next home is worth, in today's dollars, for net worth alone: blank is never refused. Not asked of a closed
   *  sale (that home is owned today, so Net Worth's own box holds it). */
  readonly nextHomeReal: number | undefined
  /** What this home and the next one cost a year, in today's dollars (`saleCosts.ts` saves them, never the sale's item):
   *  both blank, or both answered. */
  readonly costBeforeReal: number | undefined
  readonly costAfterReal: number | undefined
  readonly mainHome: boolean | undefined
  readonly rentedOrDepreciated: boolean | undefined
}

/** The field each of a sale's refusals belongs to. */
export type HomeSaleField = 'name' | 'year' | 'arrivedBySave' | 'soldForReal' | 'paidDollars' | 'amountReal' | 'nextHomeReal' | 'costBeforeReal' | 'costAfterReal' | 'mainHome' | 'rentedOrDepreciated'

/** The form a saved home sale seeds (absent: a new, empty form). A closed sale seeds its R17 answer and a blank kept
 *  figure (its $0 is not an answer to "how much would you keep": answering not closed asks it afresh, the plan's U11).
 *  `costs`: the two homes' yearly costs the plan holds for it (`saleCostsOf`). */
export function homeSaleFormFrom(item: OneTimeHomeSale | undefined, costs?: SaleCosts): HomeSaleForm {
  const closed = item?.closed === true
  return {
    name: item?.name,
    year: item?.year,
    arrivedBySave: closed ? true : undefined,
    soldForReal: item?.soldForReal,
    paidDollars: item?.paidDollars,
    amountReal: item === undefined || closed ? undefined : item.amountReal,
    nextHomeReal: item?.nextHomeReal,
    costBeforeReal: costs?.before,
    costAfterReal: costs?.after,
    mainHome: item?.mainHome,
    rentedOrDepreciated: item === undefined ? undefined : false,
  }
}

/**
 * Build the saved home sale, or name everything that blocks it, in the drawer's field order (R4, R17): a name; a year
 * inside the plan's years; for a year in or before the save year ({@link asksSaleClosedBySave}), whether the sale had
 * closed by then (a yes saves it `closed`, its kept money $0, its gain's figures kept: the tax still counts); what it
 * would sell for, above $0; unless closed, what is kept, from $0 to what it sells for (the drawer pairs the two today's-
 * dollars figures in one row, gap 5's U11); the two homes' yearly costs, both or neither; what was paid ($0 allowed, in its own dollars, its own full row); whether
 * it was the main home (never defaulted: a yes leaves part of the gain out); and whether it was ever rented out or
 * depreciated (a yes is refused: the tool can't price that sale yet). A year after the save year is never closed.
 */
export function buildHomeSale(
  form: HomeSaleForm,
  ctx: OneTimeInflowContext,
  id: string,
):
  | { readonly ok: true; readonly item: OneTimeHomeSale }
  | { readonly ok: false; readonly refusals: OneTimeRefusals<HomeSaleField> } {
  const refusals: { field: HomeSaleField; message: CatalogMessage }[] = []
  const refuse = (field: HomeSaleField, message: CatalogMessage): void => void refusals.push({ field, message })
  const key = (messageKey: CopyKey): CatalogMessage => ({ messageKey })
  const { year, soldForReal, amountReal, paidDollars, nextHomeReal, mainHome } = form
  const name = form.name?.trim() ?? ''
  if (name === '') refuse('name', key('errOneTimeNameRequired'))
  if (year === undefined) refuse('year', key('errOneTimeSaleYearRequired'))
  else if (!inRange(year, ctx.range)) refuse('year', saleYearRangeMessage(ctx.range))
  // The closed question is drawn for any year at or before the save year, one before the plan's first included, so it is
  // refused beside that year's own refusal.
  const asked = asksSaleClosedBySave(year, ctx.saveYear)
  if (asked && form.arrivedBySave === undefined) {
    refuse('arrivedBySave', key(ctx.balancesNow === true ? 'errOneTimeClosedRequiredNow' : 'errOneTimeClosedRequired'))
  }
  const closed = asked && form.arrivedBySave === true
  if (soldForReal === undefined) refuse('soldForReal', key('errOneTimeSoldForRequired'))
  // A closed sale is never sent to Delete: that would drop the tax its gain still owes (R15's rule; the home-sale half's
  // whole-file review).
  else if (!(soldForReal > 0)) refuse('soldForReal', key(closed ? 'errOneTimeSoldForZeroClosed' : 'errOneTimeSoldForZero'))
  if (!closed) {
    if (amountReal === undefined || !(amountReal >= 0)) refuse('amountReal', key('errOneTimeKeptRequired'))
    // Judged only against a price that stands: a $0 price already names itself.
    else if (soldForReal !== undefined && soldForReal > 0 && amountReal > soldForReal) {
      refuse('amountReal', { messageKey: 'errOneTimeKeptAboveSoldFor', params: { limitFormatted: formatMoney(soldForReal) } })
    }
  }
  // One home's cost beside a blank would charge the other home nothing, with no word of it.
  const costs = [['costBeforeReal', form.costBeforeReal], ['costAfterReal', form.costAfterReal]] as const
  if (!closed && costs.some(([, v]) => v !== undefined)) for (const [field, v] of costs) if (v === undefined || !(v >= 0)) refuse(field, key('errHomeSaleCostRequired'))
  if (paidDollars === undefined || !(paidDollars >= 0)) refuse('paidDollars', key('errOneTimePaidRequired'))
  if (mainHome === undefined) refuse('mainHome', key('errOneTimeMainHomeRequired'))
  if (form.rentedOrDepreciated === undefined) refuse('rentedOrDepreciated', key('errOneTimeRentedRequired'))
  else if (form.rentedOrDepreciated) refuse('rentedOrDepreciated', key('errOneTimeRentedYes'))
  if (refusals.length > 0 || year === undefined || soldForReal === undefined || paidDollars === undefined || mainHome === undefined) {
    return { ok: false, refusals }
  }
  return {
    ok: true,
    item: {
      id,
      kind: 'homeSale',
      name,
      year,
      amountReal: closed ? 0 : amountReal!,
      soldForReal,
      paidDollars,
      mainHome,
      ...(closed ? { closed: true as const } : nextHomeReal !== undefined ? { nextHomeReal } : {}),
    },
  }
}
