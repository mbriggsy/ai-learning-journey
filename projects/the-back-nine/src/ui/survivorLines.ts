/**
 * The survivor row's two lines on Probability (the old survivor card's, moved out of `SurvivorReadout.tsx` by Act 6's RC0;
 * the card left at RC4): the spending basis, the line of 2026-10-14 ("B9 starts from about $X a month of spending on
 * your own (today: $Y together)."), and the income step-down. FAIL TO ABSENT (insight 044): no basis, a basis that is not
 * steady, a non-finite figure, or either figure rounding to "$0" renders no basis line; a step-down that prints no step
 * renders none either.
 */
import { copy, slots } from './copy'
import { formatPerMonth } from './money'
import type { CareBesideSpending } from '@intake/longTermCare'
import type { SurvivorReading, SurvivorSpendingBasis } from '@shared/model'

/** `working` (both lines): someone still works, so the couple's figure is their retirement spending, never today's, and the
 *  income lost can be pay as well as a Social Security benefit. */
/** The basis line's text, or null when it must not render (absent / not steady / non-finite / either figure "$0"). `without`:
 *  the spending style the survivor count is read without (R8 and B16 of the U11 cold read), `either` for two sides' two
 *  styles, else null. `care`: the plan counts a long-term care cost, which the count holds and this figure never does ('stops': the
 *  spending stops with care too, which this figure does not show); `purchases`: the same of a purchase still to pay for. */
export function spendingBasisLine(basis: SurvivorSpendingBasis | undefined, without: { readonly rule: string } | 'either' | null, working = false, care: CareBesideSpending = false, purchases = false): string | null {
  if (basis === undefined || basis.steady !== true) return null
  const { survivorMonthlyReal, coupleMonthlyReal } = basis
  if (!Number.isFinite(survivorMonthlyReal) || !Number.isFinite(coupleMonthlyReal)) return null
  const survivor = formatPerMonth(survivorMonthlyReal)
  const couple = formatPerMonth(coupleMonthlyReal)
  if (survivor === '0' || couple === '0') return null
  const line = slots.verdictSurvivorSpendBasis(survivor, couple, without, working)
  return [line, ...(care === false ? [] : [copy.careOnTopNote]), ...(care === 'stops' ? [copy.careStopsNote] : []), ...(purchases ? [copy.purchasesOnTopNote] : [])].join(' ')
}

/** The income step-down line (B26 of the U11 cold read: both ends, one hedge each), or null where the drop prints as "$0"
 *  (the survivor dying before the steady-state anchor) or its two ends print alike, read through the same formatter the
 *  line prints. `noBenefitEnds`: the line says nothing of a benefit ending, because pay may be what ends (someone still
 *  works) or the plan counts no Social Security. */
export function stepDownLine(reading: Pick<SurvivorReading, 'incomeStepDownMonthlyReal' | 'incomeBeforeStepMonthlyReal' | 'incomeAfterStepMonthlyReal'>, noBenefitEnds = false): string | null {
  if (formatPerMonth(reading.incomeStepDownMonthlyReal) === '0') return null
  const before = formatPerMonth(reading.incomeBeforeStepMonthlyReal)
  const after = formatPerMonth(reading.incomeAfterStepMonthlyReal)
  return before === after ? null : slots.verdictSurvivorStepDown(before, after, noBenefitEnds)
}
