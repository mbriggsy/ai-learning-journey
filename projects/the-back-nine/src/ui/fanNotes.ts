/**
 * src/ui/fanNotes.ts: the lines that ride with a balance fan wherever it draws (Snapshot's fan card and Confidence;
 * plan docs/plans/6-rightcapital-ui-plan.md, 4.0's disclosure map). Pure; every word through `copy.ts`.
 *
 * - THE TRACK NOTE (`bandTrackNote`, the old date hero's `bandTracknote`, ported whole when RC4a deleted
 *   `FuckOffDate.tsx` and left it with no reader): on the date route every fan says whose world it prices, read off the
 *   band's OWN published track (`band.track`), never split-ness (council 2026-07-30). Floor-keyed (the lifestyle track
 *   undated, the band on the essentials pass): "uses only your Essential lines and medical costs"; lifestyle-keyed: it affirms the full
 *   budget, with the working-year figure where the run counts one apart from the spending (W8-R7). With a budget both
 *   spending levels are named; without one there is no second level to name (never a fabricated figure). Where the
 *   note quotes a figure and the plan holds a loan, it adds that the loan payments come on top of those figures,
 *   through their last year (gap 4's U13, R12). While a run on newer inputs is in flight, the line adds that the latest change isn't in
 *   these figures yet.
 *   Where the plan holds a spending style, the note opens on what the fan is (`slots.fanWithoutStyle`): the plan as entered,
 *   the year work stops in it, and that no range read with the style exists. It stands on every such fan, one whose date is
 *   the same both ways included, since the fan's spending is never the style's. With no budget the level sentence then
 *   never ends on "as your date does": the date may be the style's.
 * - THE WORDS WHERE NO FAN DRAWS FOR WANT OF A DATE (`fanNoDateWords`), on both screens: a plan dated only with its style
 *   has an answer with a date, so the words say whose range is missing.
 * - THE AGED PREMISE (`fanPremise`, U17 §S2): a fan that draws the "Plan start" moment draws modelled years between the
 *   build and today, so it ships beside the sentence saying so: the oldest balance's year where one was entered in an
 *   earlier year (`agedBalancesYear`), else the build year (a re-saver's balances are this year's, the picture still runs
 *   from the build). Its door, the balances drawer's, rides only where the tab can write.
 * - FUTURE DOLLARS (`fanInFutureDollars`; the Display drawer's switch, `futureDollars.ts`): both composers raise the range at
 *   their exit, after its thin years are cut, so the cut and every count under it are read as entered. Its years and prices are
 *   the ANSWERED draft's: for the seconds after a move the live one starts a year later.
 */
import { cumulativePriceIndex } from '@engine/priceIndex'
import { priceFrameOf } from '@intake/ownRates'
import type { BandFan } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import type { XAnnotation } from '@viz/bandData'
import type { FuckOffDateView } from './answerView'
import { copy, saidToOne, slots, workingFigureOfB9 } from './copy'
import { raisedFan } from './futureDollars'
import { futureBuysWords } from './futureDollarsWords'
import { formatAbsoluteDollar } from './money'
import { styleName } from './spendingStyleName'

type DatesView = Extract<FuckOffDateView, { kind: 'dates' }>

/** The fan's track note on the date route; null where no band draws. `future`: the fan beside it stands in future dollars, and
 *  the figures here stay as he typed them, so a note that quotes one says so. */
export function bandTrackNote(view: Pick<DatesView, 'band' | 'spendLevels' | 'workingYearFigure' | 'forOne' | 'refiguring' | 'loans' | 'care' | 'purchaseNames' | 'spendsFromFirst' | 'unstyledFan'> & Partial<Pick<DatesView, 'lifestyle'>>, future = false): string | null {
  const band = view.band
  if (band === undefined) return null
  // At a stop they entered there is no date for the range to match: it matches the odds there.
  const typed = view.lifestyle?.kind === 'at-typed-stop'
  const styled = view.unstyledFan
  const rule = styled === undefined ? null : styleName(styled.style)
  const t = band.track
  const s = view.spendLevels
  const w = view.workingYearFigure
  let note: string
  // Whether the note quotes a figure: only then do the loans follow it (gap 4's U13), since a note with no figure has
  // nothing for them to come on top of.
  let quotes = true
  if (s === undefined) {
    quotes = t !== 'floor' && w !== undefined
    note =
      t === 'floor'
        ? copy.bandPricesEssentialsNote
        : w !== undefined
          ? (typed ? slots.bandCountsWorkingYearsTyped : slots.bandCountsWorkingYearsNote)(w.figure, w.quote, w.last, rule, view.spendsFromFirst)
          : rule === null
            ? typed
              ? copy.bandPricesFullBudgetTyped
              : copy.bandPricesFullBudgetNote
            : slots.bandPricesFullBudgetWithout(rule)
  } else {
    const full = formatAbsoluteDollar(s.full)
    const essentials = formatAbsoluteDollar(s.essentials)
    // Both levels are the first year's ("to start"); a repeat charged in it is named (gap 4's U15) right after the FULL
    // figure, which holds it: after the essentials figure an extra's repeat would read as inside the essentials (the
    // review of gap 4's line half). On the floor arm the full figure is the last sentence, so it follows it there.
    const repeat = s.firstYearRepeat
    note =
      t === 'floor'
        ? slots.bandPricesEssentialsWithLevels(essentials, full) + (repeat !== undefined ? ` ${repeat}` : '')
        : w === undefined
          ? slots.bandPricesFullBudgetWithLevels(full, essentials, repeat)
          : slots.bandCountsWorkingYearsWithLevels(w.figure, w.last, full, essentials, repeat, view.spendsFromFirst)
  }
  if (view.forOne !== undefined) note = view.forOne.b9sFigure ? workingFigureOfB9(saidToOne(note)) : saidToOne(note)
  if (quotes && future) note = `${note} ${copy.fanTypedToday}`
  const loans = view.loans
  if (quotes && loans !== undefined) note = `${note} ${slots.bandLoansOnTop(loans.lastYear)}`
  if (quotes && view.care !== undefined) note = `${note} ${copy.careBandOnTop}${view.care === 'stops' ? ` ${copy.careStopsNote}` : view.care === 'stops-one' ? ` ${copy.careStopsNoteOne}` : ''}`
  if (quotes && view.purchaseNames !== undefined) note = `${note} ${slots.bandPurchasesOnTop(view.purchaseNames)}`
  if (rule !== null && styled?.stop !== undefined) note = `${slots.fanWithoutStyle(rule, t === 'floor' ? 'floor' : 'full', styled.stop)} ${note}`
  return view.refiguring === true ? `${note} ${copy.answerRefiguringCaption}` : note
}

/** A drawn fan with each year in its own dollars, and what the page says once beside it: what the middle future's last year
 *  above $0 is in today's dollars, the rate, and what looks low. No lines where prices never rise. */
export function fanInFutureDollars(fan: BandFan, draft: Pick<ScenarioDraft, 'startCalendarYear' | 'ownRates'>): { readonly fan: BandFan; readonly lines: readonly string[] } {
  const start = draft.startCalendarYear
  const frame = priceFrameOf(draft)
  const byYear = raisedFan(fan.byYear, start, frame)
  const raised = { ...fan, byYear }
  const lastYear = start + (byYear[byYear.length - 1]?.yearsFromNow ?? 0)
  if (cumulativePriceIndex(lastYear, frame) === 1) return { fan: raised, lines: [] }
  const large = byYear.filter((y) => y.p50 > 0).pop()
  const buys = large === undefined ? null : futureBuysWords(start + large.yearsFromNow, large.p50, cumulativePriceIndex(start + large.yearsFromNow, frame))
  // No percent stands beside the odds (Confidence's own law), so these two leave their rates to the other pages.
  const own = draft.ownRates?.inflationPct !== undefined
  const lines = [buys, own ? copy.futureFanRateOwn : copy.futureFanRate, own ? null : copy.futureFanGrowthLow]
  return { fan: raised, lines: lines.filter((l) => l !== null) }
}

/** The words in a working fan's place, on both screens that draw it, where its run found no date to stop at. */
export const fanNoDateWords = ({ unstyledFan: fan }: Pick<DatesView, 'unstyledFan'>): string =>
  fan?.datedOnlyWith !== undefined ? slots.fanNoDateWithoutStyle(styleName(fan.style), fan.datedOnlyWith.lastYear) : copy.snapshotFanNoDate

/** The aged fan's premise line and its door. */
export interface FanPremise {
  readonly text: string
  /** The balances drawer; absent on a read-only tab, whose words say where it happens. */
  readonly door?: { readonly label: string }
}

/** The premise beside a fan whose moments draw "Plan start" (an aged plan); null on a fresh one. */
export function fanPremise(
  moments: readonly XAnnotation[],
  agedBalancesYear: number | undefined,
  buildYear: number,
  readOnly: boolean,
): FanPremise | null {
  if (!moments.some((m) => m.id === 'built')) return null
  const text = agedBalancesYear !== undefined ? slots.bandAgedPremiseSaved(agedBalancesYear) : slots.bandAgedPremiseFresh(buildYear)
  // A read-only tab has no door, so its words say where the update happens.
  return readOnly ? { text: `${text} ${copy.bandPremiseReadOnly}` } : { text, door: { label: copy.bandPremiseReconfirmCta } }
}
