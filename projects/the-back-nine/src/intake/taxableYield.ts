/**
 * The taxable money's yearly yield profile: ONE producer (the yearly yield build, `docs/plans/features/
 * yearly-yield-build-spec.md`, KTD4; R5 to R8). The run reads it (`buildOverlay` attaches it to every tax-on run as
 * `OverlayParams.taxableYield`), and so do the account drawer's dollar sentence and the estimate flag (`yieldEstimateFlag.ts`,
 * both since U5), and the readouts' estimate and source lines (one derivation, `src/ui/yieldDollars.ts`, since U6's round
 * `31f20815`): never a second derivation (insight 132). The engine only multiplies.
 *
 * THREE READINGS, each a {@link TaxableYieldRates} (four fractions of the year's opening taxable balance):
 *  - A TYPED FORM (R5): a brokerage account's 1099 figures, each over the same tax year's December 31 balance
 *    ({@link formRates}): ordinary = (1a − 1b + INT box 1 + INT box 3) ÷ balance, qualified = 1b ÷ balance,
 *    capital-gain distributions = 2a ÷ balance, tax-free = (INT box 8 + DIV box 12) ÷ balance.
 *  - THE ESTIMATE (R6; AE6's formula, {@link estimateRates}): the household's own stock, bond and cash shares (the blend
 *    its growth uses, `householdMix.ts`) times each sleeve's row of the dated table (`@engine/constants`' yield table):
 *    distributions = Σ share × rate × d, qualified = Σ share × rate × q, ordinary = Σ share × rate × (1 − q − d), with q
 *    and d each sleeve's qualified and distribution shares (fractions of its WHOLE yield). Tax-free interest is never
 *    estimated (R10): 0. Where the household's shares do not resolve (no accounts, $0 in all of them, a mix that does not
 *    resolve), the run grows at a stock weight of 0 (`buildParams`), so the shares follow it: stocks 0, bonds 1, cash 0.
 *  - THE POOL (R8, AE8): the dollar-weighted mean over the entered BROKERAGE accounts at `valueToday` (`KIND_TO_BUCKET`'s
 *    one taxable kind), a typed account at its form's rates and an untyped one at the estimate. When no brokerage account
 *    with dollars carries a form (none entered, all at $0, or none typed), the pool IS the estimate object itself, never a
 *    re-computed mean of the same rates, which can miss them by one rounding step ((3 × 0.1) ÷ 3 is 0.10000000000000002);
 *    so KTD7's "pool equals built" skip holds by design.
 *
 * `estimatedAccounts` lists the entered brokerage accounts with dollars and no form (R15's source: the readout flag and
 * its link, U5); `typedAccounts`, those with dollars and a form (the readouts' source line once forms are saved, the U6
 * fix round's M10). Neither rides the params.
 *
 * PURE: the table is an argument ({@link taxableYieldProfileFrom}), so a test feeds hand readings; the run's wrapper
 * ({@link taxableYieldProfile}) passes the shipped table.
 */
import type { EnteredAccount, TaxableYieldProfile, TaxableYieldRates, YieldFormV12 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { yieldTableBonds, yieldTableCash, yieldTableStocks, type SleeveYield } from '@engine/constants'
import { MIX_PARTS, blendedMix, type Mix, type MixPart } from './householdMix'
import { KIND_TO_BUCKET } from './intakeMap'

/** Each sleeve's row, keyed by the household mix's own parts. */
export type YieldTable = Readonly<Record<MixPart, SleeveYield>>

/** The shipped table (`@engine/constants`, KTD3), keyed by the mix's parts. */
export const SHIPPED_YIELD_TABLE: YieldTable = {
  stock: yieldTableStocks.value,
  bond: yieldTableBonds.value,
  cash: yieldTableCash.value,
}

/** A brokerage account's own rates from its 1099 figures (R5; AE4). Each figure over the December 31 balance of the same
 *  tax year; box 3 (Treasury interest) joins box 1, which leaves it out. */
export function formRates(form: YieldFormV12): TaxableYieldRates {
  const b = form.decemberBalance
  return {
    ordinary: (form.ordinaryDividends - form.qualifiedDividends + form.interest + form.treasuryInterest) / b,
    qualified: form.qualifiedDividends / b,
    capitalGainDistributions: form.capitalGainDistributions / b,
    taxFree: form.taxFreeInterest / b,
  }
}

/** The household's stock, bond and cash shares the estimate reads: the blend over EVERY entered account (the one growth
 *  uses), or stocks 0, bonds 1, cash 0 where it does not resolve, exactly as `buildParams` grows at a stock weight of 0. */
export function householdYieldMix(d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>): Mix {
  return blendedMix(d.enteredAccounts, d.tickerClassifications)?.mix ?? { stock: 0, bond: 1, cash: 0 }
}

/** The estimate at a mix (R6; AE6's formula). Tax-free interest is never estimated (R10). */
export function estimateRates(mix: Mix, table: YieldTable): TaxableYieldRates {
  let ordinary = 0
  let qualified = 0
  let capitalGainDistributions = 0
  for (const part of MIX_PARTS) {
    const { yield: rate, qualifiedShare: q, distributionShare: dist } = table[part]
    const paid = mix[part] * rate
    ordinary += paid * (1 - q - dist)
    qualified += paid * q
    capitalGainDistributions += paid * dist
  }
  return { ordinary, qualified, capitalGainDistributions, taxFree: 0 }
}

/** What moving from one mix to another does to the estimate, rate by rate (a mix that shifts, `TaxableYieldShift.change`).
 *  Signed: a rate the move lowers is below 0. The estimate holds no tax-free interest at any mix, so typed tax-free
 *  interest is never moved. */
export function yieldChangeBetween(from: Mix, to: Mix, table: YieldTable = SHIPPED_YIELD_TABLE): TaxableYieldRates {
  const a = estimateRates(from, table)
  const b = estimateRates(to, table)
  return {
    ordinary: b.ordinary - a.ordinary,
    qualified: b.qualified - a.qualified,
    capitalGainDistributions: b.capitalGainDistributions - a.capitalGainDistributions,
    taxFree: b.taxFree - a.taxFree,
  }
}

/** An entered brokerage account resting on the estimate: its place in the draft's list, and its id where it has one
 *  (`EnteredAccount.id` is optional). */
export interface EstimatedAccount {
  readonly index: number
  readonly id?: string
}

/** The producer's output: the two profiles the run carries, and the accounts on the estimate (never on the params). */
export interface TaxableYieldReading extends TaxableYieldProfile {
  readonly estimatedAccounts: readonly EstimatedAccount[]
  /** The entered brokerage accounts with dollars and a saved form (the same shape: place and id). */
  readonly typedAccounts: readonly EstimatedAccount[]
}

/** A taxable account, by the ONE kind→bucket map (today only `brokerage`; the codec holds the form to that kind). */
const isBrokerage = (a: EnteredAccount): boolean => KIND_TO_BUCKET[a.kind] === 'taxable'

/** The profile from a given table (KTD4): pure, so a test reads it on hand readings. */
export function taxableYieldProfileFrom(
  d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>,
  table: YieldTable,
): TaxableYieldReading {
  const built = estimateRates(householdYieldMix(d), table)
  const estimatedAccounts: EstimatedAccount[] = []
  const typedAccounts: EstimatedAccount[] = []
  d.enteredAccounts.forEach((a, index) => {
    if (isBrokerage(a) && (a.valueToday ?? 0) > 0) {
      ;(a.yieldForm === undefined ? estimatedAccounts : typedAccounts).push(a.id !== undefined ? { index, id: a.id } : { index })
    }
  })
  if (typedAccounts.length === 0) return { pool: built, built, estimatedAccounts, typedAccounts }
  let total = 0
  const sums = { ordinary: 0, qualified: 0, capitalGainDistributions: 0, taxFree: 0 }
  for (const a of d.enteredAccounts) {
    const v = a.valueToday
    if (!isBrokerage(a) || v === undefined || !(v > 0)) continue
    const rates = a.yieldForm !== undefined ? formRates(a.yieldForm) : built
    total += v
    sums.ordinary += rates.ordinary * v
    sums.qualified += rates.qualified * v
    sums.capitalGainDistributions += rates.capitalGainDistributions * v
    sums.taxFree += rates.taxFree * v
  }
  const pool: TaxableYieldRates = {
    ordinary: sums.ordinary / total,
    qualified: sums.qualified / total,
    capitalGainDistributions: sums.capitalGainDistributions / total,
    taxFree: sums.taxFree / total,
  }
  return { pool, built, estimatedAccounts, typedAccounts }
}

/** The run's profile, from the shipped table. */
export function taxableYieldProfile(d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>): TaxableYieldReading {
  return taxableYieldProfileFrom(d, SHIPPED_YIELD_TABLE)
}
