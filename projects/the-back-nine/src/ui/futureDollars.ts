/**
 * src/ui/futureDollars.ts: the Display drawer's "Show future dollars" (lane-future, 2026-12-24). PURE. The engine runs in
 * today's dollars; with the switch on, a page made of years shows each year in that year's own dollars, as a statement in
 * that year would read. View only: no run, no saved shape and no answer reads anything here.
 *
 * ONE LEVEL. A year's figure is its today's-dollars figure times the run's own price level for that calendar year
 * ({@link levelAt}: `cumulativePriceIndex` on `priceFrameOfMeta`), so his own inflation is in it, and a fixed-dollar thing
 * (a loan's payment, a printed tax table) comes back to the dollar it was typed or printed in. Never a second rate.
 *
 * TWO SETS OF ROWS. A raised run carries the run it came from (`TableMeta.eachYear`). A figure that names one year is read
 * off the raised rows. A total over years, a share, a year picked and every yes/no is read off today's ({@link inTodaysDollars}):
 * raised sums mix dollars of different worth, and a verdict must never differ with the switch.
 *
 * OFF BY DEFAULT, BY PAGE. The shell raises a run only where it hands it to a page that turns ({@link DOLLARS_ON}); every
 * composer reads the mark on the run it is given. A caller that raises nothing (the printed Summary) is in today's dollars.
 */
import { cumulativePriceIndex, priceFrameBase, type PriceShift } from '@engine/priceIndex'
import type { BandFanYear, LedgerAfterRunOut, LedgerYearAfterRunOut, LedgerYearRow, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import type { ScreenId } from './shell/routes'
import { priceFrameOfMeta, type TableMeta } from './workbench/tableRun'

// ── Every field, sorted ──────────────────────────────────────────────────────────────────────────────────────────────

/** How one field is sorted: a bare number, or a list of them, must be called 'dollars' or 'keep'; words and flags can only
 *  be kept; an object is sorted field by field. */
type Sort<T> = [NonNullable<T>] extends [string | boolean]
  ? 'keep'
  : [NonNullable<T>] extends [number]
    ? 'dollars' | 'keep'
    : NonNullable<T> extends readonly (infer E)[]
      ? [E] extends [string | boolean]
        ? 'keep'
        : [E] extends [number]
          ? 'dollars' | 'keep'
          : readonly [FieldSort<E>]
      : FieldSort<NonNullable<T>>
/** Every key, the optional ones too (`-?`): a field added to the type fails typecheck in the tables below until it is sorted. */
type FieldSort<T> = { readonly [K in keyof T]-?: Sort<T[K]> }

const BALANCES = { taxable: 'dollars', pretax: 'dollars', roth: 'dollars', hsa: 'dollars' } as const
const PREMIUMS = { acaNet: 'dollars', medicare: 'dollars', irmaaSurcharge: 'dollars', medicareExtras: 'dollars' } as const
const OTHER_INCOME = [{ gross: 'dollars', taxable: 'dollars' }] as const
const HELD = { causes: 'keep', residual: 'keep', drew: 'keep' } as const

/** A ledger row. Kept: years, ages, flags, and the numbers that are rates, shares or bit flags (`growthScale`, `ruleYear`'s
 *  rates and `events`), which no type can tell from dollars. */
const ROW = {
  t: 'keep',
  start: BALANCES,
  pretaxStartByPerson: 'dollars',
  conversion: 'dollars',
  lineFill: { kind: 'keep', target: 'dollars' },
  setWithdrawals: [{ pot: 'keep', personIndex: 'keep', asked: 'dollars', taken: 'dollars', short: 'keep' }],
  setAboveRequired: 'dollars',
  rmd: 'dollars',
  draw: { taxable: 'dollars', pretax: 'dollars', roth: 'dollars' },
  pretaxDrawByPerson: 'dollars',
  hsaSpend: 'dollars',
  iraGift: { total: 'dollars', byPerson: 'dollars', towardRequired: 'dollars' },
  rmdToTaxable: 'dollars',
  contribution: BALANCES,
  leftOverCredit: 'dollars',
  oneTimeIn: 'dollars',
  oneTimeInByItem: 'dollars',
  homeSaleTaxedGain: 'dollars',
  taxableYield: { ordinary: 'dollars', qualified: 'dollars', capitalGainDistributions: 'dollars', taxFree: 'dollars' },
  growthScale: 'keep',
  end: BALANCES,
  pretaxEndByPerson: 'dollars',
  inherited: [
    {
      start: 'dollars',
      booked: 'dollars',
      required: 'dollars',
      taken: 'dollars',
      aboveRequired: 'dollars',
      movedToTaxable: 'dollars',
      leftTheRun: 'dollars',
      end: 'dollars',
      last: 'keep',
    },
  ],
  taxPaid: 'dollars',
  incomeLeft: 'dollars',
  incomeSaved: 'dollars',
  premiums: PREMIUMS,
  premiumsByPerson: [{ ...PREMIUMS, cover: 'keep' }],
  acaIncome: 'dollars',
  irmaaIncome: 'dollars',
  bracketIncome: 'dollars',
  taxParts: {
    ordinaryTax: 'dollars',
    gainsTax: 'dollars',
    surtax: 'dollars',
    stateTax: 'dollars',
    additionalMedicare: 'dollars',
    unknownKindTax: 'dollars',
    pretaxTaxed: 'dollars',
    inheritedTaxed: 'dollars',
    interest: 'dollars',
    qualifiedDividends: 'dollars',
    taxFreeInterest: 'dollars',
    gain: 'dollars',
    capitalLoss: { gains: 'dollars', other: 'dollars', kept: 'dollars', left: 'dollars' },
    enteredInvestment: 'dollars',
    socialSecurityTaxed: 'dollars',
    agi: 'dollars',
    deduction: 'dollars',
    seniorBonus: 'dollars',
    itemized: { stateAndLocal: 'dollars', homeInterest: 'dollars', giving: 'dollars', medical: 'dollars', cut: 'dollars', total: 'dollars' },
    nonItemizerGiving: 'dollars',
    ordinaryTaxable: 'dollars',
    gainTaxable: 'dollars',
  },
  filing: 'keep',
  alive: 'keep',
  rolledOver: 'keep',
  workingYear: {
    pay: 'dollars',
    socialSecurity: 'dollars',
    otherIncome: 'dollars',
    payrollTax: 'dollars',
    taxOnOutsideIncome: 'dollars',
    ownDeposits: 'dollars',
    workingYearCost: 'dollars',
    spentWhileWorking: 'dollars',
    loanPayments: 'dollars',
    careCost: 'dollars',
    purchaseCost: 'dollars',
    leftOver: 'dollars',
    shortfall: 'dollars',
    paidFromLeftOver: 'dollars',
  },
  earlyPretaxDraw: 'keep',
  ranOut: 'keep',
  heldAtRunOut: 'dollars',
  ruleYear: {
    watchedRate: 'keep',
    startingShare: 'keep',
    startingShareWithout: 'keep',
    livingTaken: 'dollars',
    livingEntered: 'dollars',
    test: { x: 'keep', cutLine: 'keep', raiseLine: 'keep', levelLine: 'keep', cutOpen: 'keep', raiseOpen: 'keep', raiseBlockedByLevel: 'keep' },
    noRailsCause: 'keep',
    heldCut: HELD,
    heldSkip: HELD,
    ranOutAsEntered: 'keep',
    bounds: { lower: 'dollars', upper: 'dollars' },
    events: 'keep',
  },
  payByPerson: 'dollars',
  payTaxableByPerson: 'dollars',
  pretaxPremium: 'dollars',
  otherIncomeByPerson: OTHER_INCOME,
  socialSecurity: 'dollars',
  spending: 'dollars',
  loanPayments: 'dollars',
  careCost: 'dollars',
  purchaseCost: 'dollars',
  incomeNotKept: 'dollars',
} as const satisfies FieldSort<LedgerYearRow>

const PAID = {
  spendingAsked: 'dollars',
  spendingPaid: 'dollars',
  loanOwed: 'dollars',
  loanPaid: 'dollars',
  shortBy: 'dollars',
  unpaidBills: 'dollars',
  incomeLeft: 'dollars',
  payoffsMissed: 'keep',
} as const

/** The years from a run-out on, by kind. */
const LATER = {
  'run-out': { ...PAID, kind: 'keep', t: 'keep', alive: 'keep', hsaLeft: 'dollars' },
  retired: {
    ...PAID,
    kind: 'keep',
    t: 'keep',
    alive: 'keep',
    socialSecurity: 'dollars',
    otherIncomeByPerson: OTHER_INCOME,
    taxBilled: 'dollars',
    premiums: PREMIUMS,
    careCost: 'dollars',
  },
  working: { kind: 'keep', t: 'keep', alive: 'keep', payoffsMissed: 'keep', payByPerson: 'dollars', otherIncomeByPerson: OTHER_INCOME, socialSecurity: 'dollars', hsaLeft: 'dollars' },
} as const satisfies { readonly [K in LedgerYearAfterRunOut['kind']]: FieldSort<Extract<LedgerYearAfterRunOut, { readonly kind: K }>> }

/** One year of the range of futures. */
const FAN = { yearsFromNow: 'keep', p10: 'dollars', p25: 'dollars', p50: 'dollars', p75: 'dollars', p90: 'dollars', cohortFraction: 'keep' } as const satisfies FieldSort<BandFanYear>

type LooseSort = 'dollars' | 'keep' | readonly [LooseSort] | { readonly [key: string]: LooseSort }

/** `value` with every dollar in it times `level`. It walks the value's own keys, so an absent field stays absent. */
function raise(value: unknown, sort: LooseSort, level: number): unknown {
  if (value === undefined || sort === 'keep') return value
  if (sort === 'dollars') return Array.isArray(value) ? value.map((v: number) => v * level) : (value as number) * level
  if (Array.isArray(sort)) return (value as readonly unknown[]).map((v) => raise(v, (sort as readonly [LooseSort])[0], level))
  return Object.fromEntries(
    Object.entries(value as object).map(([key, v]) => {
      const s = (sort as Readonly<Record<string, LooseSort>>)[key]
      if (s === undefined) throw new Error(`[futureDollars] "${key}" is on a run and in no table: sort it as dollars or not`)
      return [key, raise(v, s, level)]
    }),
  )
}

// ── The level, and the runs ──────────────────────────────────────────────────────────────────────────────────────────

/** A run as a page reads it: its rows, its years from a run-out on, and its facts. */
export interface DollarRun {
  readonly rows: readonly LedgerYearRow[]
  readonly after: LedgerAfterRunOut | null
  readonly meta: TableMeta
}

/** The run's price level in sim year `t` against today: 1 in the plan's first year. */
const priceLevel = (meta: TableMeta, t: number): number => cumulativePriceIndex(meta.startCalendarYear + t, priceFrameOfMeta(meta))

/** What a today's-dollars figure of year `t` is multiplied by to stand beside this run's rows: the year's price level where
 *  the rows are raised, else exactly 1. */
export const levelAt = (meta: TableMeta, t: number): number => (meta.eachYear === undefined ? 1 : priceLevel(meta, t))

/** Whether the rows beside this meta stand in each year's own dollars. */
export const inEachYearsDollars = (meta: Pick<TableMeta, 'eachYear'>): boolean => meta.eachYear !== undefined

const raisedRows = (rows: readonly LedgerYearRow[], meta: TableMeta): readonly LedgerYearRow[] =>
  rows.map((r) => {
    const level = priceLevel(meta, r.t)
    return level === 1 ? r : (raise(r, ROW, level) as LedgerYearRow)
  })

const raisedAfter = (after: LedgerAfterRunOut | null, meta: TableMeta): LedgerAfterRunOut | null =>
  after === null || 'unread' in after ? after : { years: after.years.map((y) => raise(y, LATER[y.kind], priceLevel(meta, y.t)) as LedgerYearAfterRunOut) }

/** The run with each year in its own dollars: its rows, its years from a run-out on and its yearly one-off purchases, on one
 *  copy of its facts that carries the run it came from. Anything else on `run` passes through. A raised run is returned as it
 *  is. `fixedIncome`: the plan has income that doesn't rise with prices ({@link hasFixedIncome}). */
export function raisedRun<T extends DollarRun>(run: T, fixedIncome = false): T {
  if (inEachYearsDollars(run.meta)) return run
  const { rows, after, meta } = run
  return {
    ...run,
    rows: raisedRows(rows, meta),
    after: raisedAfter(after, meta),
    meta: {
      ...meta,
      ...(meta.oneOffPurchases !== undefined ? { oneOffPurchases: meta.oneOffPurchases.map((v, t) => v * priceLevel(meta, t)) } : {}),
      eachYear: { rows, after, meta, fixedIncome },
    },
  }
}

/** The same run in today's dollars: the one it was raised from, or itself. */
export const inTodaysDollars = <T extends DollarRun>(run: T): T => {
  const from = run.meta.eachYear
  return from === undefined ? run : { ...run, rows: from.rows, after: from.after, meta: from.meta }
}

/** Some income in the plan stays flat or rises by a set percent. The engine nets it at the market's 3% inflation and prices
 *  rise more slowly, so its raised figure is under what it will pay (`futureIncomeLow` says so). Not where he entered an
 *  inflation of his own: one rate does both, unless the plan starts before the year prices rise from. `bundle`: a what-if's
 *  own changes, which can add such income. */
export const hasFixedIncome = (draft: Pick<ScenarioDraft, 'incomeStreams' | 'ownRates' | 'startCalendarYear'>, bundle: readonly WhatIfLeverV6[] = []): boolean =>
  (draft.ownRates?.inflationPct === undefined || draft.startCalendarYear < priceFrameBase(draft.startCalendarYear)) &&
  (draft.incomeStreams.some((s) => s.colaMode !== 'real-flat') || bundle.some((l) => l.kind === 'new-income' && l.stream.colaMode !== 'real-flat'))

/** A list by calendar year (`living[i]` is the figure of `fromYear + i`), each year in its own dollars. */
export const raisedByYear = <T extends { readonly fromYear: number; readonly living: readonly number[] }>(list: T, meta: TableMeta): T => ({
  ...list,
  living: list.living.map((v, i) => v * priceLevel(meta, list.fromYear - meta.startCalendarYear + i)),
})

/** A table's ready rows raised; a table still waiting, withheld or failed is returned as it is. */
export const raisedReady = <R extends { readonly kind: string }>(rows: R, fixedIncome: boolean): R =>
  rows.kind === 'ready' ? (raisedRun(rows as unknown as DollarRun, fixedIncome) as unknown as R) : rows

/** The range of futures with each point in the dollars of the year printed at it: `yearsFromNow` years after the plan's first,
 *  so today's point is today's balance and the point ten years out has ten years' prices in it. */
export const raisedFan = (byYear: readonly BandFanYear[], startCalendarYear: number, frame: PriceShift): readonly BandFanYear[] =>
  byYear.map((y) => {
    const level = cumulativePriceIndex(startCalendarYear + y.yearsFromNow, frame)
    return level === 1 ? y : (raise(y, FAN, level) as BandFanYear)
  })

// ── Which page turns ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * What each page does while the switch is on. `turns`: it shows each year's own dollars. `fan`: its range of futures turns and
 * the rest stays. `stays`: it is in today's dollars, and the shell says so above it. `none`: it holds no figure in today's
 * dollars, so there is nothing to say. A new page fails typecheck here until it is sorted.
 */
export const DOLLARS_ON: Readonly<Record<ScreenId, 'turns' | 'fan' | 'stays' | 'none'>> = {
  snapshot: 'fan',
  confidence: 'turns',
  'cash-flows': 'turns',
  'analysis-savings': 'turns',
  'retirement-details': 'turns',
  'tax-estimate': 'turns',
  'balance-sheet': 'stays',
  'cash-cushion': 'stays',
  'past-spending': 'none',
  probability: 'stays',
  comparisons: 'stays',
  'social-security': 'stays',
  'health-care': 'stays',
  'stress-test': 'stays',
  'tax-strategies': 'stays',
  'asset-allocation': 'stays',
  'single-stocks': 'stays',
  'tax-allocation': 'stays',
  'allocation-path': 'none',
  holdings: 'stays',
  'estate-flowchart': 'stays',
  'profile-net-worth': 'stays',
  'profile-goals': 'stays',
  'profile-income': 'stays',
  'profile-savings': 'stays',
  'profile-expenses': 'stays',
  'profile-family': 'none',
  'profile-blueprint': 'stays',
  'profile-notes': 'none',
  summary: 'stays',
  settings: 'stays',
}
