/**
 * Gap 6's U2 (`docs/plans/features/fill-to-a-line-build-spec.md` KTD4): the line search's premise, as properties. The
 * search keeps a yes/no bracket and ends where the answer turns, so it needs the answer ("the settled year sits at or
 * under the line's aim") to turn from yes to no AT MOST ONCE in the conversion c. That is proven here per line, per
 * drawdown policy (the four searched plus `custom`), in a retired year billed by Medicare, a year priced on the
 * marketplace, a clamped working year and a year with an inherited IRA riding — reading the settled answer through the
 * `yearSettled` probe by running AMOUNT plans at chosen c, never by reaching into the loop. Beside it: the line search
 * lands on that turn (c* answers yes, c* + 1 answers no, or c* is the cap), and the second property: each line's income
 * never falls as c grows. ONE KIND OF YEAR IS LEFT OUT OF BOTH: a marketplace year on the poverty line, which pays the full
 * premium because no premium fits its own income (solver 28, {@link onPovertyLine}). Funding it lifts the income over the
 * line, and the next converted dollars start the discount and drop it again.
 */
import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { runTaxAwareDecumulation, type Household, type SettledYearReading, type TaxYearInputs } from '@engine/taxOverlay'
import { bracketTopLineValue, lineAim, type LineFrame } from '@engine/magiLandscape'
import { acaTableForCoverageYear, fplForHousehold, irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { irmaa } from '@engine/constants'
import type { AccountBuckets } from '@engine/sequencing'
import {
  BRACKET_TOP_LINES,
  DRAWDOWN_ORDER_KEYS,
  DRAWDOWN_POLICIES,
  MARKETPLACE_LIMIT_LINE,
  MEDICARE_LINES,
  isBracketTopLine,
  isMedicareLine,
  type ConversionLine,
  type DrawdownOrderKey,
  type DrawdownPolicy,
  type FilingStatus,
  type InheritedLedgerParams,
  type LedgerLoopRow,
} from '@shared/model'

const START = 2026
const H = 3 // income year 0 is billed at sim year 2, inside the horizon
const zeros = (n: number): number[] => new Array<number>(n).fill(0)
/** Float dust on a flat metric: the gross-up converges to 1e-7, and under `bracket-fill` the derived ceiling's bisection
 *  lands within 1e-6 fill dollars of its rail, so a year held at a rail as c grows wobbles by about a millionth of a
 *  dollar (seen at 1,500 runs: 1.06e-6). A hundredth of a cent is far below any line's whole-dollar grain. */
const DUST = 1e-4
/** Under `bracket-fill`, where the taxable draw after the fill realizes a gain, the rail's ceiling is re-solved on settled
 *  trials (`taxOverlay`'s `settleOnRails`, b9-cloud-24), which stop with the held fill within half a cent of the largest
 *  held one: a year held at a rail lands up to about two cents under it (an income moves up to about two dollars per fill
 *  dollar, with the Social Security torpedo), so two c's held on one rail can read up to that far apart. */
const RAIL_DUST = 0.02

type YearKind = 'medicare' | 'marketplace' | 'clamped' | 'inherited'

interface Case {
  readonly kind: YearKind
  readonly policy: DrawdownPolicy
  readonly order: readonly DrawdownOrderKey[]
  readonly buckets: AccountBuckets
  readonly basisShare: number
  readonly net: number
  readonly ss: number
  readonly ownerBirth: number
  readonly spouseBirth: number | undefined
  readonly pay: number
  readonly invest: number
  readonly cs: readonly number[]
}

const household = (k: Case): Household => ({
  startCalendarYear: START,
  filing: k.spouseBirth === undefined ? 'single' : 'mfj',
  owner: { birthYear: k.ownerBirth },
  ...(k.spouseBirth !== undefined ? { spouse: { birthYear: k.spouseBirth } } : {}),
})

/** An inherited IRA the heir (the owner, sim person 0) took over from a parent who died in 2023 past the required
 *  beginning date: a law-minimum pace, so every year books and paces ordinary income beside the line. */
const inheritedLedger: InheritedLedgerParams = {
  ownerBirthYear: 1945,
  ownerDeathYear: 2023,
  heirIndex: 0,
  balance: 100_000,
  openYear: START,
  openYearFigure: 3_496.5,
  takenInOpenYear: 0,
  earlierWithdrawals: [],
  pace: { kind: 'law-minimum' },
}

function inputsFor(k: Case): TaxYearInputs {
  const ssBenefits = zeros(H).map(() => k.ss)
  const basis = { initialTaxableBasis: k.buckets.taxable * k.basisShare }
  switch (k.kind) {
    case 'medicare':
      return { ...basis, ssBenefits, healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000] }
    case 'inherited':
      return { ...basis, ssBenefits, healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000], inheritedLedgers: [inheritedLedger] }
    case 'marketplace':
      return { ...basis, healthcareEnabled: true, enrolledPremium: zeros(H).map(() => 16_000), slcsp: zeros(H).map(() => 13_000) }
    case 'clamped':
      return {
        ...basis,
        contributions: [],
        bridgeYearMask: zeros(H).map(() => true),
        workingYearOutsideIncome: zeros(H).map(() => ({ ordinaryBase: k.pay, investmentIncome: k.invest, ordinaryBaseInvestment: 0 })),
      }
  }
}

const policyOrder = (k: Case) => (k.policy === 'custom' ? k.order : undefined)

/** Run the case with year 0's conversions entry (later years convert nothing): year 0's settled readings (every trial,
 *  in order) and its row. */
function run(k: Case, entry: number | { readonly line: ConversionLine }) {
  const readings: SettledYearReading[] = []
  const ledgerOut: LedgerLoopRow[] = []
  runTaxAwareDecumulation(
    k.buckets,
    zeros(H),
    zeros(H),
    zeros(H).map(() => k.net),
    0.6,
    k.policy,
    { taxEnabled: true, rmdEnabled: true, household: household(k) },
    {
      ...inputsFor(k),
      conversions: [entry],
      ledgerOut,
      _workingYearProbe: { yearSettled: (t, r) => (t === 0 ? readings.push(r) : undefined) },
    },
    policyOrder(k),
  )
  return { readings, row: ledgerOut[0]! }
}

/** Year 0's one settled reading under an amount plan converting `c`. */
const readAt = (k: Case, c: number): SettledYearReading => {
  const { readings } = run(k, c)
  expect(readings, 'an amount year settles exactly once').toHaveLength(1)
  return readings[0]!
}

/** Year 0 of a marketplace case converting `c` sits ON the poverty line: over it, under the limit, and paying the full
 *  premium ($16,000; every other year between the two lines has a discount at this $13,000 benchmark). */
const onPovertyLine = (k: Case, c: number): boolean => {
  if (k.kind !== 'marketplace') return false
  const r = readAt(k, c)
  return r.acaOverLimit === false && r.acaIncome > fplForHousehold(k.spouseBirth === undefined ? 1 : 2, START, 0) && run(k, c).row.premiums.acaNet >= 16_000
}

/** The lines that exist in year 0 of the case (KTD6): every bracket top; the Medicare lines in a year billed on the path
 *  (a retiree's, healthcare on); the marketplace limit in a year priced on the marketplace under the cliff rules. */
function linesFor(kind: YearKind): readonly ConversionLine[] {
  if (kind === 'marketplace') return [...BRACKET_TOP_LINES, MARKETPLACE_LIMIT_LINE]
  if (kind === 'clamped') return BRACKET_TOP_LINES
  return [...BRACKET_TOP_LINES, ...MEDICARE_LINES]
}

function frameFor(k: Case): LineFrame {
  return {
    calendarYear: START,
    priceShift: 0,
    filing: household(k).filing,
    irmaaSchedule: irmaaScheduleAsCompared(irmaa.value, START, 0),
    acaTable: k.kind === 'marketplace' ? acaTableForCoverageYear(false, START) : undefined,
    livingCount: k.spouseBirth === undefined ? 1 : 2,
  }
}

/** The line's yes/no answer for a settled reading (KTD5's metric and predicate, through the probe). */
function answers(line: ConversionLine, r: SettledYearReading, frame: LineFrame, filing: FilingStatus): boolean {
  if (isBracketTopLine(line)) return r.bracketIncome <= bracketTopLineValue(line, filing, START, 0)
  if (isMedicareLine(line)) return r.irmaaIncome <= lineAim(line, frame)!
  if (r.acaOverLimit === undefined) throw new Error('a marketplace reading without the solve’s flag')
  return !r.acaOverLimit
}

/** The line's settled income for a reading, and the line's aim. */
function incomeAndAim(line: ConversionLine, r: SettledYearReading, frame: LineFrame, filing: FilingStatus): readonly [number, number] {
  if (isBracketTopLine(line)) return [r.bracketIncome, bracketTopLineValue(line, filing, START, 0)]
  if (isMedicareLine(line)) return [r.irmaaIncome, lineAim(line, frame)!]
  return [r.acaIncome, lineAim(line, frame)!]
}

/**
 * The answer where it is DECISIVE, or `undefined` for a reading ON the line (within {@link DUST} of the aim). Measured
 * at 1,500 runs a case: under the `bracket-fill` order the policy's own rail can hold the year's income on the very line
 * the plan fills to for a stretch of c (each converted dollar displaces a pre-tax spending dollar, so the balances and
 * the tax are the same at every c on the stretch), and there the answer flips with the gross-up's and the rail's
 * millionth-of-a-dollar dust (a $1 taxable draw at a 0.00001 gain moved one reading 1e-6 over the 22% top). That is no
 * jump; a jump would show a decisive yes after a decisive no.
 */
function decisive(line: ConversionLine, r: SettledYearReading, frame: LineFrame, filing: FilingStatus): boolean | undefined {
  const [income, aim] = incomeAndAim(line, r, frame, filing)
  return Math.abs(income - aim) <= DUST ? undefined : answers(line, r, frame, filing)
}

const orderArb = fc.shuffledSubarray([...DRAWDOWN_ORDER_KEYS], { minLength: 3, maxLength: 3 })
const commonArb = {
  policy: fc.constantFrom<DrawdownPolicy>(...DRAWDOWN_POLICIES),
  order: orderArb,
  buckets: fc.record({
    taxable: fc.integer({ min: 0, max: 600_000 }),
    pretax: fc.integer({ min: 50_000, max: 2_500_000 }),
    roth: fc.integer({ min: 0, max: 600_000 }),
  }),
  basisShare: fc.double({ min: 0.2, max: 1, noNaN: true }),
  net: fc.integer({ min: 0, max: 160_000 }),
  cs: fc.array(fc.integer({ min: 0, max: 1_000_000 }), { minLength: 6, maxLength: 10 }),
}

const caseArb = (kind: YearKind): fc.Arbitrary<Case> => {
  const ages =
    kind === 'marketplace'
      ? { ownerBirth: fc.integer({ min: 1963, max: 1974 }), spouseBirth: fc.option(fc.integer({ min: 1963, max: 1976 }), { nil: undefined }) }
      : kind === 'clamped'
        ? { ownerBirth: fc.integer({ min: 1964, max: 1980 }), spouseBirth: fc.option(fc.integer({ min: 1964, max: 1982 }), { nil: undefined }) }
        : kind === 'inherited'
          ? // One heir (a couple's ledger needs a `leftTo`; the ledger's own tests cover that): the owner holds it.
            { ownerBirth: fc.integer({ min: 1946, max: 1961 }), spouseBirth: fc.constant(undefined) }
          : { ownerBirth: fc.integer({ min: 1946, max: 1961 }), spouseBirth: fc.option(fc.integer({ min: 1946, max: 1961 }), { nil: undefined }) }
  return fc.record({
    ...commonArb,
    ...ages,
    kind: fc.constant(kind),
    ss: kind === 'medicare' || kind === 'inherited' ? fc.integer({ min: 0, max: 80_000 }) : fc.constant(0),
    pay: kind === 'clamped' ? fc.integer({ min: 0, max: 250_000 }) : fc.constant(0),
    invest: kind === 'clamped' ? fc.integer({ min: 0, max: 40_000 }) : fc.constant(0),
  })
}

const KINDS: readonly YearKind[] = ['medicare', 'marketplace', 'clamped', 'inherited']

/** The case fast-check found about once in 800 draws once U5's aim landed (b9-15), run first on every pass. Its year-0
 *  income crosses medicare-3's aim at c ≈ $253,900 and its line at c ≈ $263,900 (the grid's 263,909 sits between). With
 *  a $0 bracket-fill ceiling between the aim and the line the year sold the taxable account (80% gain) instead of
 *  spending the RMD's cash, so its Medicare income jumped about $60,000, past medicare-4's aim, then fell back once the
 *  income crossed the line: medicare-4 answered yes, no, yes, no. The rail now stops at the RMD there (KTD7). */
const AIM_BAND_CASE: Case = {
  kind: 'medicare',
  policy: 'bracket-fill',
  order: ['taxable', 'pretax', 'roth'],
  buckets: { taxable: 75_002, pretax: 1_882_065, roth: 0 },
  basisShare: 0.2,
  net: 0,
  ss: 21_063,
  ownerBirth: 1949,
  spouseBirth: 1946,
  pay: 0,
  invest: 0,
  cs: [146_626, 0, 0, 0, 0, 0],
}

/** CI's counterexample at `229d93f` (fast-check seed -1256723523, b9-33): a single heir on bracket-fill whose 2026
 *  bracket-fill rail search "did not settle in 64 trials" between fills 36 cents apart, so the line search threw. */
const RAIL_SETTLE_CASE: Case = {
  kind: 'inherited',
  policy: 'bracket-fill',
  order: ['taxable', 'pretax', 'roth'],
  buckets: { taxable: 36_393, pretax: 50_002, roth: 0 },
  basisShare: 0.2,
  net: 18_552,
  ss: 79_988,
  ownerBirth: 1954,
  spouseBirth: undefined,
  pay: 0,
  invest: 0,
  cs: [0, 0, 0, 0, 0, 0],
}

describe('gap 6 · the line search’s premise (KTD4): each line’s yes/no answer turns at most once in c', () => {
  for (const kind of KINDS) {
    it(`${kind} year: per line and policy, the answer turns from yes to no at most once, and the search lands on the turn`, { timeout: 120_000 }, () => {
      // Non-vacuity: how many line searches landed strictly inside (0, cap), and how many grids saw both answers.
      const reached = { interior: 0, turned: 0, onLine: 0, byLine: new Set<ConversionLine>() }
      fc.assert(
        fc.property(caseArb(kind), (k) => {
          const frame = frameFor(k)
          const filing = household(k).filing
          const zeroRow = run(k, 0).row
          const cap = zeroRow.start.pretax - zeroRow.rmd
          for (const line of linesFor(kind)) {
            // The search's own answer, then the grid: the sampled c's (scaled into [0, cap]) plus c* and its neighbours.
            const lineRun = run(k, { line })
            const cStar = lineRun.row.conversion
            const grid = new Set<number>([0, cStar])
            for (const c of k.cs) grid.add(Math.floor((c / 1_000_000) * cap))
            for (const d of [-2, -1, 1, 2]) if (cStar + d >= 0 && cStar + d <= cap) grid.add(Math.floor(cStar) + d)
            const sorted = [...grid].filter((c) => c <= cap).sort((a, b) => a - b)
            const all = sorted.map((c) => (onPovertyLine(k, c) ? undefined : decisive(line, readAt(k, c), frame, filing)))
            const seq = all.filter((a): a is boolean => a !== undefined)
            if (seq.length < all.length) reached.onLine++
            // At most one turn among the decisive answers, and only from yes to no.
            const firstNo = seq.indexOf(false)
            if (firstNo > 0) reached.turned++
            if (firstNo >= 0 && seq.slice(firstNo).includes(true)) {
              throw new Error(`${line}: the answer turns back to yes after a no — ${JSON.stringify(sorted.map((c, i) => [c, all[i]]))}`)
            }
            // The search lands on the turn: the line row names the line, c* answers yes (or is $0 where c = 0 already
            // answers no), and c* + 1 answers no unless c* is the cap.
            expect(lineRun.row.lineFill?.kind, line).toBe(line)
            const yesAtStar = answers(line, readAt(k, cStar), frame, filing)
            if (cStar === 0 && !yesAtStar) continue
            if (cStar > 0 && cStar < cap) {
              reached.interior++
              reached.byLine.add(line)
            }
            expect(yesAtStar, `${line}: c* = ${cStar} answers yes`).toBe(true)
            if (cStar < cap) expect(answers(line, readAt(k, cStar + 1), frame, filing), `${line}: c* + 1 = ${cStar + 1} answers no`).toBe(false)
          }
        }),
        { numRuns: 100, examples: kind === 'medicare' ? [[AIM_BAND_CASE]] : kind === 'inherited' ? [[RAIL_SETTLE_CASE]] : [] },
      )
      expect(reached.interior, 'searches that landed strictly inside (0, cap)').toBeGreaterThan(20)
      expect(reached.turned, 'grids that saw the answer turn').toBeGreaterThan(20)
      // Every kind's lines are reached: the bracket tops in every kind, the marketplace limit in a marketplace year, a
      // Medicare line in a billed year.
      if (kind === 'marketplace') expect(reached.byLine.has(MARKETPLACE_LIMIT_LINE)).toBe(true)
      if (kind === 'medicare' || kind === 'inherited') expect(MEDICARE_LINES.some((l) => reached.byLine.has(l))).toBe(true)
      expect(BRACKET_TOP_LINES.filter((l) => reached.byLine.has(l)).length).toBeGreaterThanOrEqual(3)
    })
  }
})

describe('gap 6 · the second property: each line’s settled income never falls as c grows, a year on the poverty line aside', () => {
  for (const kind of KINDS) {
    it(`${kind} year: the bracket, Medicare and marketplace incomes are non-decreasing in c (a year on the poverty line aside; under bracket-fill the bracket income only where no Medicare or marketplace rail can bind against a taxable draw at a gain)`, { timeout: 120_000 }, () => {
      fc.assert(
        fc.property(caseArb(kind), (k) => {
          const zeroRow = run(k, 0).row
          const cap = zeroRow.start.pretax - zeroRow.rmd
          const sorted = [...new Set([0, ...k.cs.map((c) => Math.floor((c / 1_000_000) * cap))])].sort((a, b) => a - b)
          const readings = sorted.map((c) => readAt(k, c))
          const dust = k.policy === 'bracket-fill' ? RAIL_DUST : DUST
          // Under bracket-fill, while a Medicare or marketplace rail holds the year's income at its line and the taxable
          // draw after the fill realizes a gain, a converted dollar displaces MORE than a dollar of pre-tax draw (the
          // taxable money that replaces it adds its gain to the same income), so the ordinary income, and the bracket
          // income with it, falls as c grows (b9-cloud-24; the closed form that ignored the gain held it flat). Both
          // incomes the rails hold stay non-decreasing; the bracket income is asserted where no such rail can bind.
          const magiRailCanBindOnAGain = k.policy === 'bracket-fill' && kind !== 'clamped' && k.buckets.taxable > 0 && k.basisShare < 1
          for (let i = 1; i < readings.length; i++) {
            const a = readings[i - 1]!
            const b = readings[i]!
            if (onPovertyLine(k, sorted[i - 1]!)) continue
            if (!magiRailCanBindOnAGain) {
              expect(b.bracketIncome, `bracket income from c = ${sorted[i - 1]} to ${sorted[i]}`).toBeGreaterThanOrEqual(a.bracketIncome - dust)
            }
            expect(b.irmaaIncome, `Medicare income from c = ${sorted[i - 1]} to ${sorted[i]}`).toBeGreaterThanOrEqual(a.irmaaIncome - dust)
            expect(b.acaIncome, `marketplace income from c = ${sorted[i - 1]} to ${sorted[i]}`).toBeGreaterThanOrEqual(a.acaIncome - dust)
          }
        }),
        { numRuns: 100 },
      )
    })
  }
})
