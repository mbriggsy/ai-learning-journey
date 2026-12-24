/**
 * The fixtures' INDEPENDENT tax arithmetic (DND-012). Algebraically equal to the engine's
 * rules, OPERATIONALLY distinct (the historical.test blended-multiplier precedent — different
 * op-order, different authorship): the engine walks bands accumulating `(top − prevEdge) ×
 * rate` inside `progressiveOrdinaryTax`; these helpers compute per-band WIDTHS from the edge
 * list first and dot them with rates. Every dated figure is READ from the canonical table via
 * its accessor — never re-typed (the single-source gate) — so a constants vintage bump moves
 * both the engine and the expectation together, loudly, while the ARITHMETIC stays
 * independent.
 */
import {
  chainedIndexGap,
  medicareCostTrend,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  ordinaryBracketsSingle,
  ordinaryBracketsSingle2027,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
  standardDeductionSingle,
  standardDeductionSingle2027,
  type OrdinaryBracket,
} from '@engine/constants'

/** A typed basis that stays above the account's value for every year of a world, so every draw's floored gain is $0
 *  exactly (the yearly yield build's commit A, KTD1: the engine divides the basis by the price rise into each next
 *  year, so a basis equal to the value would realize a gain from year 1 on). The value times the horizon's whole price
 *  rise, counted year by year from the Trustees' table (the near-term average through the printed table's edge, the
 *  ultimate rate beyond it: the rule `priceIndex` follows, worked out here as a running product of the table's rates,
 *  never by calling it), plus $1,000 so float dust can never leave a cent of gain sitting on a line. The figure is a
 *  premise, never an expected value: no closed form below reads it. */
export function handBasisAboveValue(value: number, startCalendarYear: number, horizon: number): number {
  const trend = medicareCostTrend.value
  const tableEdge = trend.anchorYear + trend.premiums.length
  let rise = 1
  for (let year = Math.max(startCalendarYear, trend.anchorYear) + 1; year <= startCalendarYear + horizon; year++) {
    rise *= 1 + (year <= tableEdge ? trend.cpiNearTermAvg : trend.cpiUltimate)
  }
  return value * rise + 1_000
}

/** The year the 2027 tables take over from the 2026 ones. */
const NEW_TABLE = 2027

/** What one printed dollar of `year`'s table is worth in `year`, in 2026 dollars (every fixture's world starts in 2026).
 *  Through 2026 it is $1 of the 2026 table. From 2027 the table is 2027's: its dollars come back one year on the
 *  Trustees' near-term price rate, then lose the chained index's sourced yearly gap in closed form (the engine keeps a
 *  running product). */
export const handChainedShare = (year: number): number =>
  year < NEW_TABLE ? 1 : (1 - chainedIndexGap.value.realShrinkPerYear) ** (year - NEW_TABLE) / (1 + medicareCostTrend.value.cpiNearTermAvg)

const printedBrackets = (filing: 'mfj' | 'single', year: number): readonly OrdinaryBracket[] =>
  year < NEW_TABLE
    ? (filing === 'mfj' ? ordinaryBracketsMFJ : ordinaryBracketsSingle).value
    : (filing === 'mfj' ? ordinaryBracketsMFJ2027 : ordinaryBracketsSingle2027).value

const printedDeduction = (filing: 'mfj' | 'single', year: number): number =>
  year < NEW_TABLE
    ? (filing === 'mfj' ? standardDeductionMFJ : standardDeductionSingle).value
    : (filing === 'mfj' ? standardDeductionMFJ2027 : standardDeductionSingle2027).value

const bracketsFor = (filing: 'mfj' | 'single', year: number): readonly OrdinaryBracket[] =>
  printedBrackets(filing, year).map((band) => ({ rate: band.rate, upTo: band.upTo === null ? null : band.upTo * handChainedShare(year) }))

/** The filing status's standard deduction in `year` (the fixtures' worlds keep count65 = 0 and sit
 *  outside the senior-bonus window's phase-out by construction, so the stack collapses to
 *  the plain SD — a declared rule boundary each fixture names). */
export const handStandardDeduction = (filing: 'mfj' | 'single', year: number): number =>
  printedDeduction(filing, year) * handChainedShare(year)

/** `year`'s progressive ordinary tax on TAXABLE income — the width-vector form: widths[i] = the
 *  income occupying band i, computed from the edge list up front, then Σ widths·rates. */
export function handProgressiveTax(taxableIncome: number, filing: 'mfj' | 'single', year: number): number {
  if (taxableIncome <= 0) return 0
  const bands = bracketsFor(filing, year)
  let tax = 0
  let prev = 0
  for (const band of bands) {
    const top = band.upTo === null ? taxableIncome : Math.min(band.upTo, taxableIncome)
    const width = Math.max(0, top - prev)
    tax += width * band.rate
    prev = band.upTo ?? taxableIncome
    if (band.upTo === null || taxableIncome <= band.upTo) break
  }
  return tax
}

/** `year`'s ordinary tax on ORDINARY INCOME (deduction applied first): tax(max(0, ordinary − SD)).
 *  Valid ONLY in the fixtures' declared worlds (count65 0, no senior bonus, no gains). */
export function handOrdinaryTax(ordinaryIncome: number, filing: 'mfj' | 'single', year: number): number {
  return handProgressiveTax(Math.max(0, ordinaryIncome - handStandardDeduction(filing, year)), filing, year)
}

/** The marginal ordinary rate at TAXABLE income `t` (the band the next dollar lands in). */
export function handMarginalRate(taxableIncome: number, filing: 'mfj' | 'single', year: number): number {
  for (const band of bracketsFor(filing, year)) {
    if (band.upTo === null || taxableIncome < band.upTo) return band.rate
  }
  throw new Error('[handTax] malformed bracket table (burned/062)')
}

/** The upper edge of the band whose rate is `rate` (the fixtures anchor conversions at named
 *  band tops — read from the table, never re-typed). Throws when no such finite band exists. */
export function handBandTop(rate: number, filing: 'mfj' | 'single', year: number): number {
  for (const band of bracketsFor(filing, year)) {
    if (band.rate === rate && band.upTo !== null) return band.upTo
  }
  throw new Error(`[handTax] no finite band at rate ${rate} — the fixture's bracket premise moved (re-derive, never re-pin blind)`)
}
