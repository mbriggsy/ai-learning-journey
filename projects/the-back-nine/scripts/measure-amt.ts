/**
 * The alternative minimum tax, MEASURED (lane-tax-b5, item 2). B9 charges none; this script works Form 6251 on the year
 * rows B9 already writes and prints who would owe any. It changes no product code and writes nothing.
 *
 * Law: Form 6251 (2026) and Rev. Proc. 2025-32 sec. 4.10 / 2026-35 sec. 3.11 (the 2027 amounts on the 2026 line layout);
 * IRC 55, 56(b)(1). The senior bonus is taken back out (line 1a, 56(b)(1)(D)); section 68 does not apply to the minimum
 * tax (56(b)(1)(E)), so its cut is given back on line 3.
 *
 * Run: `pnpm exec tsx scripts/measure-amt.ts`            the form's checks, every dev seed, the made-up households
 *      `pnpm exec tsx scripts/measure-amt.ts --price`    also charge the minimum tax and run the odds and the date again
 *      `--keys=a,b` keeps only those households.
 */
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { confirmedWorkingYearCost } from '@intake/workingYearQuote'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, buildCandidateParams, runDateSearch, type DateSearchInput } from '@engine/dateSearch'
import { runEngine } from '@engine/engineProtocol'
import { simulate, steadyFuture } from '@engine/simulate'
import { roughFuture } from '@engine/reference/roughSequence'
import { capitalGainsBandsFor, chainedIndexShare, federalTaxParts } from '@engine/taxCore'
import { frameDollarsPer, priceShiftFor, type PriceShift } from '@engine/priceIndex'
import type { ScenarioDraft } from '@store/memoryModel'
import { planAsEntered, type DateTrackOutcome, type FilingStatus, type LedgerTaxParts, type LedgerYearRow, type NamedFuture, type SimulationParams } from '@shared/model'

// ---------------------------------------------------------------------------------------------
// Form 6251, pure
// ---------------------------------------------------------------------------------------------

/** One year's indexed figures, all in one set of dollars. */
interface AmtFigures {
  readonly exemption: number
  readonly phaseOutStart: number
  /** The 28% rate starts above this. */
  readonly rate28Above: number
  /** The regular tax's 0% and 15% gains tops (lines 19 and 25). */
  readonly gains0Top: number
  readonly gains15Top: number
}

type AmtPrinted = Omit<AmtFigures, 'gains0Top' | 'gains15Top'>
const PRINTED: Readonly<Record<number, Readonly<Record<FilingStatus, AmtPrinted>>>> = {
  2026: {
    mfj: { exemption: 140_200, phaseOutStart: 1_000_000, rate28Above: 244_500 },
    single: { exemption: 90_100, phaseOutStart: 500_000, rate28Above: 244_500 },
  },
  2027: {
    mfj: { exemption: 144_700, phaseOutStart: 1_031_900, rate28Above: 252_500 },
    single: { exemption: 93_000, phaseOutStart: 515_950, rate28Above: 252_500 },
  },
}

/** The fields of a row's {@link LedgerTaxParts} the form reads. */
type AmtRow = Pick<LedgerTaxParts, 'agi' | 'deduction' | 'seniorBonus' | 'ordinaryTaxable' | 'gainTaxable' | 'ordinaryTax' | 'gainsTax' | 'gain'>

/** Present only in a year the household itemizes: then `deduction` is the itemized total after section 68's cut (plus the
 *  senior bonus), and the standard deduction is not added back. */
interface Itemized {
  /** Schedule A line 7: the state and local tax deducted, after its cap. Added back (line 2a). */
  readonly stateLocalTax?: number
  /** What section 68 cut from the itemized total. Given back (line 3). */
  readonly section68Reduction?: number
}

interface Amt {
  readonly line4: number
  readonly exemption: number
  /** Line 9, the tentative minimum tax. */
  readonly tentative: number
  /** Line 10. */
  readonly regular: number
  /** Line 11. */
  readonly owed: number
}

/** `allowedBesideStandard`: a deduction a standard-deduction household also takes that the minimum tax allows (line 12f's
 *  giving, tips), so it is not added back. */
function form6251(row: AmtRow, f: AmtFigures, itemized?: Itemized, allowedBesideStandard = 0): Amt {
  const line1a = row.deduction - row.seniorBonus
  const line1b = row.agi - line1a
  const line2a = itemized === undefined ? line1a - allowedBesideStandard : (itemized.stateLocalTax ?? 0)
  const line3 = -(itemized?.section68Reduction ?? 0)
  const line4 = line1b + line2a + line3
  const exemption = Math.max(0, f.exemption - 0.5 * Math.max(0, line4 - f.phaseOutStart))
  const line6 = Math.max(0, line4 - exemption)
  const rates = (x: number) => 0.26 * x + 0.02 * Math.max(0, x - f.rate28Above)
  // Part III. Lines 20 and 27 are the REGULAR return's ordinary taxable income (trap 1), never the minimum tax's.
  const gain = Math.max(0, row.gain)
  const regularOrdinary = Math.max(0, row.ordinaryTaxable + row.gainTaxable - gain)
  const line16 = Math.min(line6, gain)
  const line18 = rates(line6 - line16)
  const line21 = Math.max(0, f.gains0Top - regularOrdinary)
  const line23 = Math.min(line21, line16)
  const line24 = line16 - line23
  const line30 = Math.min(line24, Math.max(0, f.gains15Top - (line21 + regularOrdinary)))
  const line34 = 0.2 * (line16 - line23 - line30)
  const tentative = Math.min(line18 + 0.15 * line30 + line34, rates(line6))
  const regular = row.ordinaryTax + row.gainsTax
  return { line4, exemption, tentative, regular, owed: Math.max(0, tentative - regular) }
}

/**
 * The figures for a calendar year in the run's real dollars, by the engine's own rule (`taxCore.federalYear`): the newest
 * printed table at or before the year, brought into the run's frame (`frameDollarsPer`), then shrunk 0.28% a year from that
 * table's year (`chainedIndexShare`), because section 55(d)(3) indexes these figures by the same chained index as the
 * brackets. The table year is the ENGINE's: the newest year whose share is exactly 1. So while the engine holds 2026 tables
 * alone a 2027 row reads 2026's figures carried forward, and the day it gains 2027's this reads them too. The gains tops
 * are the engine's own, never typed here.
 */
function amtFiguresFor(filing: FilingStatus, calendarYear: number, priceShift: PriceShift): AmtFigures {
  let tableYear = Math.max(2026, calendarYear)
  while (tableYear > 2026 && chainedIndexShare(tableYear) !== 1) tableYear--
  const printed = PRINTED[tableYear]?.[filing]
  if (printed === undefined) throw new Error(`the engine reads a ${tableYear} table: add that year's minimum tax figures to PRINTED`)
  const scale = chainedIndexShare(calendarYear) * frameDollarsPer(tableYear, priceShift)
  const bands = capitalGainsBandsFor(filing, calendarYear, priceShift)
  return {
    exemption: printed.exemption * scale,
    phaseOutStart: printed.phaseOutStart * scale,
    rate28Above: printed.rate28Above * scale,
    gains0Top: bands[0]!.upTo!,
    gains15Top: bands[1]!.upTo!,
  }
}

/** A row's itemized figures, in a year it itemized; undefined in a standard-deduction year. */
const itemizedOf = ({ itemized }: LedgerTaxParts): Itemized | undefined =>
  itemized === undefined ? undefined : { stateLocalTax: itemized.stateAndLocal, section68Reduction: itemized.cut }

/** What a standard-deduction row also takes off that the minimum tax allows (line 12f, gifts without itemizing). */
const besideStandardOf = (parts: LedgerTaxParts): number => parts.nonItemizerGiving ?? 0

const amtOfRow = (r: LedgerYearRow, start: number, shift: PriceShift): (Amt & { readonly share: number }) | undefined => {
  if (r.taxParts === undefined) return undefined
  const f = amtFiguresFor(r.filing, start + r.t, shift)
  const a = form6251(r.taxParts, f, itemizedOf(r.taxParts), besideStandardOf(r.taxParts))
  return { ...a, share: a.line4 / f.phaseOutStart }
}

// ---------------------------------------------------------------------------------------------
// The checks: the law file's worked returns
// ---------------------------------------------------------------------------------------------

function checkFixtures(): void {
  const g26 = { gains0Top: 98_900, gains15Top: 613_700 }
  const g27 = { gains0Top: 102_100, gains15Top: 633_600 }
  const f26 = { ...PRINTED[2026]!.mfj, ...g26 }
  const f27 = { ...PRINTED[2027]!.mfj, ...g27 }
  // One return: AGI, the gain, the whole deduction, the senior bonus, the ordinary rate's shortcut (rate, subtraction).
  const ret = (agi: number, gain: number, deduction: number, seniorBonus: number, ordinaryTax: (x: number) => number, gains15Top: number): AmtRow => {
    const ordinaryTaxable = agi - deduction - gain
    const at15 = Math.min(gain, Math.max(0, gains15Top - ordinaryTaxable))
    return { agi, deduction, seniorBonus, gain, ordinaryTaxable, gainTaxable: gain, ordinaryTax: ordinaryTax(ordinaryTaxable), gainsTax: 0.15 * at15 + 0.2 * (gain - at15) }
  }
  const R68 = 0.054 * Math.min(55_000, 1_200_000 - 768_700)
  const R68y27 = (2 / 37) * Math.min(55_000, 1_200_000 - 793_650)
  const a26 = ret(1_156_455, 890_240, 35_500, 0, (x) => 0.24 * x - 14_804, g26.gains15Top)
  const b26 = ret(1_200_000, 951_000, 55_000 - R68, 0, (x) => 0.22 * x - 10_576, g26.gains15Top)
  const c26 = ret(190_000, 47_000, 42_700, 7_200, (x) => 0.12 * x - 496, g26.gains15Top)
  // 2027: only the regular tax is given, so it goes in whole (the form reads the two parts' sum).
  const given = (r: AmtRow, regular: number): AmtRow => ({ ...r, ordinaryTax: regular, gainsTax: 0 })
  const zero = () => 0
  const a27 = given(ret(1_156_455, 890_240, 36_600, 0, zero, g27.gains15Top), 197_674.35)
  const b27 = given(ret(1_200_000, 951_000, 55_000 - R68y27, 0, zero, g27.gains15Top), 200_785.7)
  const c27 = given(ret(190_000, 47_000, 36_600 + 7_200, 7_200, zero, g27.gains15Top), 18_007)
  const checks: readonly (readonly [string, Amt, number, number])[] = [
    ['A 2026, standard', form6251(a26, f26), 212_001.8, 12_535.45],
    ['B 2026, itemized, the statute', form6251(b26, f26, { stateLocalTax: 10_000, section68Reduction: R68 }), 206_101.5, 3_980.6],
    ['B 2026, itemized, the form as printed', form6251(b26, f26, { stateLocalTax: 10_000 }), 207_259.8, 5_138.9],
    ['C 2026, control', form6251(c26, f26), 7_778, 0],
    ['A 2027', form6251(a27, f27), 205_634.8, 7_960.45],
    ['B 2027, the statute', form6251(b27, f27, { stateLocalTax: 10_000, section68Reduction: R68y27 }), 199_789.65, 0],
    ['B 2027, the form as printed', form6251(b27, f27, { stateLocalTax: 10_000 }), 200_949.11, 163.41],
    ['C 2027, control', form6251(c27, f27), 6_360, 0],
  ]
  console.log('## Form 6251 against the worked returns\n\n| Return | Tentative | Expected | Owed | Expected | |\n|---|---:|---:|---:|---:|---|')
  let bad = 0
  for (const [name, got, tentative, owed] of checks) {
    const ok = Math.abs(got.tentative - tentative) < 0.011 && Math.abs(got.owed - owed) < 0.011
    if (!ok) bad++
    console.log(`| ${name} | ${got.tentative.toFixed(2)} | ${tentative.toFixed(2)} | ${got.owed.toFixed(2)} | ${owed.toFixed(2)} | ${ok ? 'ok' : 'WRONG'} |`)
  }
  // The engine's own 2026 return for A, through the row fields and the framed figures this script reads on every row.
  const e = federalTaxParts(1_156_455 - 890_240, 890_240, 0, 'mfj', 2, 2026, 0, undefined, undefined)
  const viaEngine = form6251({ ...e, gain: 890_240 }, amtFiguresFor('mfj', 2026, 0))
  const engineOk = Math.abs(viaEngine.owed - 12_535.45) < 0.011
  console.log(`\nA through the engine's own 2026 return and tables: owes ${viaEngine.owed.toFixed(2)} (${engineOk ? 'ok' : 'WRONG'}).`)
  const y40 = amtFiguresFor('mfj', 2040, 0)
  console.log(`A joint return's figures in 2040, today's dollars: exemption ${money(y40.exemption)}, phase-out start ${money(y40.phaseOutStart)}, 28% above ${money(y40.rate28Above)}.\n`)
  if (bad > 0 || !engineOk) throw new Error('a worked return is wrong: nothing below would mean anything')
}

// ---------------------------------------------------------------------------------------------
// The households
// ---------------------------------------------------------------------------------------------

const money = (x: number) => `${x < 0 ? '-' : ''}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`

const withW = (d: ScenarioDraft): ScenarioDraft => {
  const w = confirmedWorkingYearCost({ ...d, workingYearCost: undefined, workingYearLeftOver: undefined })
  if (w === null) throw new Error('a made-up household quotes $0')
  const { workingYearLeftOver: _drop, ...rest } = d
  return { ...rest, workingYearCost: w }
}
const paid = (d: ScenarioDraft, a: number, b: number): ScenarioDraft => ({
  ...d,
  people: [{ ...d.people[0], earnedIncomeReal: a }, { ...d.people[1], earnedIncomeReal: b }],
})
const Y0 = DEV_SEEDS.dateborder.startCalendarYear
/** `dateborder`'s working couple (pay $95,000 and $85,000, spending $74,000) selling a home in 2029 and keeping 40% of the price. */
const homeSale = (soldForReal: number, paidDollars: number, mainHome = true): ScenarioDraft =>
  withW({
    ...DEV_SEEDS.dateborder,
    oneTimeInflows: [{ id: 'sale', kind: 'homeSale', name: 'House', year: Y0 + 3, amountReal: 0.4 * soldForReal, soldForReal, paidDollars, mainHome }],
  })
const converting = (balance: number, annualAmountReal: number): ScenarioDraft => {
  const d: ScenarioDraft = DEV_SEEDS.dateborder
  return withW({
    ...d,
    enteredAccounts: d.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: balance } : a)),
    rothConversion: { annualAmountReal, startYearOffset: 1, years: 10 },
  })
}
/** The same couple with a brokerage account bought long ago, drawn first, and one big purchase in the first year stopped. */
const bigDraw = (brokerage: number, basis: number, purchase: number): ScenarioDraft => {
  const d: ScenarioDraft = DEV_SEEDS.datesplit
  return withW({
    ...d,
    drawdownPolicy: 'taxable-first',
    enteredAccounts: [
      ...d.enteredAccounts,
      { id: 'acct-0-brokerage', ownerIndex: 0, kind: 'brokerage', valueToday: brokerage, basis, manualBlend: { kind: 'exact', stockPct: 65, bondPct: 30, cashPct: 5 } },
    ],
    budget: [...d.budget!, { id: 'line-house', category: 'other', label: 'A house', annualAmountReal: purchase, tier: 'discretionary', startYear: 0, endYear: 0 }],
    annualSpendingReal: d.annualSpendingReal! + purchase,
  })
}
const wideSpend = (annual: number, brokerage: number, basis: number): ScenarioDraft => {
  const d: ScenarioDraft = DEV_SEEDS.tablewidest
  return withW({
    ...d,
    annualSpendingReal: annual,
    drawdownPolicy: 'taxable-first',
    enteredAccounts: d.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, valueToday: brokerage, basis } : a)),
  })
}
/** The widest working couple itemizing, with what they deduct added to what they spend. */
const itemizing = (pay: number, propertyTax: number, giving: number, more: Partial<ScenarioDraft> = {}): ScenarioDraft => {
  const d = paid(DEV_SEEDS.tablewidest, pay, pay)
  return withW({
    ...d,
    ...more,
    annualSpendingReal: d.annualSpendingReal! + propertyTax + giving,
    taxDeductions: { propertyTax: { amount: propertyTax, inExpenses: true }, giving: { amount: giving, inExpenses: true } },
  })
}
const widest = DEV_SEEDS.surpluswidest.annualSpendingReal!
const widestOfAll = DEV_SEEDS.failingwidest.annualSpendingReal!

const MADE_UP: Readonly<Record<string, () => ScenarioDraft>> = {
  'High pay: $300,000 + $300,000': () => withW(paid(DEV_SEEDS.tablewidest, 300_000, 300_000)),
  'High pay: $450,000 + $450,000': () => withW(paid(DEV_SEEDS.tablewidest, 450_000, 450_000)),
  'High pay: $700,000 + $600,000': () => withW(paid(DEV_SEEDS.tablewidest, 700_000, 600_000)),
  'Itemizes: $250,000 + $250,000 in North Carolina, $40,000 property tax': () => itemizing(250_000, 40_000, 0, { retirementState: 'NC' }),
  'Itemizes: $450,000 + $450,000, $150,000 giving': () => itemizing(450_000, 0, 150_000),
  'Converts $150,000 a year, ten years (IRA $2.5M)': () => converting(2_500_000, 150_000),
  'Converts $400,000 a year, ten years (IRA $6M)': () => converting(6_000_000, 400_000),
  'Converts $1,000,000 a year, ten years (IRA $15M)': () => converting(15_000_000, 1_000_000),
  'Home sale 2029: $1.1M, bought for $250,000': () => homeSale(1_100_000, 250_000),
  'Home sale 2029: $1.5M, bought for $250,000': () => homeSale(1_500_000, 250_000),
  'Home sale 2029: $1.75M, bought for $250,000': () => homeSale(1_750_000, 250_000),
  'Home sale 2029: $2M, bought for $250,000': () => homeSale(2_000_000, 250_000),
  'Home sale 2029: $2.5M, bought for $250,000': () => homeSale(2_500_000, 250_000),
  'Second home sale 2029: $1.4M, bought for $250,000': () => homeSale(1_400_000, 250_000, false),
  'One $400,000 purchase from a $1M brokerage (basis $200,000)': () => bigDraw(1_000_000, 200_000, 400_000),
  'One $800,000 purchase from a $2.5M brokerage (basis $300,000)': () => bigDraw(2_500_000, 300_000, 800_000),
  'One $1,200,000 purchase from a $3M brokerage (basis $300,000)': () => bigDraw(3_000_000, 300_000, 1_200_000),
  [`Spends ${money(widest)} a year, $4M brokerage (basis $800,000)`]: () => wideSpend(widest, 4_000_000, 800_000),
  [`Spends ${money(widestOfAll)} a year, $9M brokerage (basis $1.5M)`]: () => wideSpend(widestOfAll, 9_000_000, 1_500_000),
}

// ---------------------------------------------------------------------------------------------
// The rows: the year table's two one-path runs
// ---------------------------------------------------------------------------------------------

interface Found {
  readonly amt: Amt
  readonly year: number
  readonly share: number
  readonly where: string
  readonly view: 'steady' | 'rough'
  readonly offset?: number
  readonly t: number
}
interface Reading {
  readonly rows: number
  readonly noParts: number
  readonly found: readonly Found[]
  readonly refused: readonly string[]
}

/** Both views' rows of one run, as `tableRequestsOn` asks for them. */
function readRun(base: SimulationParams, track: 'full' | 'floor', where: string, offset: number | undefined, into: { rows: number; noParts: number; found: Found[]; refused: string[] }): void {
  const params: SimulationParams = { ...planAsEntered(base), paths: 1 }
  const start = params.overlay!.startCalendarYear
  const shift = priceShiftFor(params.inflationShift, start, params.inflationRate)
  const views: [Found['view'], NamedFuture][] = [['steady', steadyFuture(params)]]
  const rough = roughFuture(params)
  if (rough.ok) views.push(['rough', rough.future])
  else into.refused.push(`${where} rough: ${rough.reason}`)
  for (const [view, namedFuture] of views) {
    const out = simulate(params, 1, { namedFuture, ledgerRows: true, ...(track === 'floor' ? { ledgerTrack: 'floor' as const } : {}) })
    if (out.indeterminate || out.infeasible) {
      into.refused.push(`${where} ${view}: refused`)
      continue
    }
    for (const r of out.distribution.ledgerRows ?? []) {
      into.rows++
      const a = amtOfRow(r, start, shift)
      if (a === undefined) into.noParts++
      else into.found.push({ amt: a, year: start + r.t, share: a.share, where: `${where}, ${view}`, view, offset, t: r.t })
    }
  }
}

/** A retired household's one run; a working one's at EVERY stop the date search tries (0 to 10 years), so the reading holds
 *  the stop the app would crown without running the search. Both tracks where the plan has a budget. */
function readHousehold(d: ScenarioDraft): Reading {
  const into = { rows: 0, noParts: 0, found: [] as Found[], refused: [] as string[] }
  const tracks = (p: SimulationParams) => (p.budget !== undefined ? (['full', 'floor'] as const) : (['full'] as const))
  const each = (p: SimulationParams, where: string, offset?: number) => {
    for (const track of tracks(p)) {
      try {
        readRun(p, track, track === 'floor' ? `${where}, essentials` : where, offset, into)
      } catch (e) {
        into.refused.push(`${where} ${track}: ${e instanceof Error ? e.message.slice(0, 140) : String(e)}`)
      }
    }
  }
  if (d.people.some((p) => p.workStatus === 'working')) {
    const input = buildDateInput(d)
    if (input === null) return { ...into, refused: ['the draft builds no run'] }
    for (let k = 0; k <= DATE_OFFSET_WINDOW_TOP; k++) each(buildCandidateParams(input, k, 1), `stop ${d.startCalendarYear + k}`, k)
  } else {
    const spine = buildSpineParams(d)
    if (spine === null) return { ...into, refused: ['the draft builds no run'] }
    if (spine.overlay?.taxEnabled !== true) return { ...into, refused: ['no tax on this run'] }
    each(spine, 'retired')
  }
  return into
}

function printReading(name: string, r: Reading): void {
  if (r.found.length === 0) {
    console.log(`| ${name} | ${r.rows} | n/a | n/a | n/a | n/a | ${r.refused[0] ?? ''} |`)
    return
  }
  const owing = r.found.filter((f) => f.amt.owed > 0.5)
  // How near: among years with a tentative tax at all (a year with none is $0 against $0, which is not near).
  const priced = r.found.filter((f) => f.amt.tentative > 0)
  const near = priced.length === 0 ? undefined : priced.reduce((m, f) => (f.amt.tentative - f.amt.regular > m.amt.tentative - m.amt.regular ? f : m))
  const top = r.found.reduce((m, f) => (f.share > m.share ? f : m))
  const most = owing.length === 0 ? undefined : owing.reduce((m, f) => (f.amt.owed > m.amt.owed ? f : m))
  // Years owing on the worst single run, never summed across the stops tried.
  const byRun = new Map<string, number>()
  for (const f of owing) byRun.set(f.where, (byRun.get(f.where) ?? 0) + 1)
  const years = Math.max(0, ...byRun.values())
  const dollars = most === undefined ? '$0' : `up to ${money(most.amt.owed)} in ${most.year} (${most.where}; line 4 ${money(most.amt.line4)}; regular ${money(most.amt.regular)})`
  const nearWords = near === undefined ? 'no tentative tax in any year' : `${money(near.amt.tentative - near.amt.regular)} (${near.year}, ${near.where}; tentative ${money(near.amt.tentative)})`
  console.log(`| ${name} | ${r.rows}${r.noParts > 0 ? ` (${r.noParts} with no tax lines)` : ''} | ${years} | ${dollars} | ${owing.length > 0 ? 'owes' : nearWords} | ${(top.share * 100).toFixed(0)}% | ${r.refused.length > 0 ? `${r.refused.length} runs refused: ${r.refused[0]}` : ''} |`)
}

const HEAD = '| Household | Rows read | Years owing (most on one run) | Dollars | Nearest: tentative less regular | Income at most, share of the phase-out start | Note |\n|---|---:|---:|---|---|---:|---|'

/** Where a one-year gain first owes: ordinary income (pay and the rest) against the gain, a 2026 joint return under 65. */
function printThreshold(): void {
  console.log('\n## The gain at which a 2026 joint return first owes (standard deduction, both under 65)\n\n| Ordinary income | First gain that owes | Income then | Owed at $500,000 more |\n|---:|---:|---:|---:|')
  const at = (ordinary: number, gain: number) => {
    const e = federalTaxParts(ordinary, gain, 0, 'mfj', 0, 2026, 0, undefined, undefined)
    return form6251({ ...e, gain }, amtFiguresFor('mfj', 2026, 0)).owed
  }
  for (const ordinary of [50_000, 100_000, 180_000, 250_000, 350_000, 450_000, 600_000, 900_000]) {
    let gain = 0
    while (gain <= 5_000_000 && at(ordinary, gain) <= 0.5) gain += 1_000
    console.log(gain > 5_000_000 ? `| ${money(ordinary)} | never, to $5,000,000 | | |` : `| ${money(ordinary)} | ${money(gain)} | ${money(ordinary + gain)} | ${money(at(ordinary, gain + 500_000))} |`)
  }
}

// ---------------------------------------------------------------------------------------------
// --price: the dollars charged, and the odds and the date again
// ---------------------------------------------------------------------------------------------

const trackWords = (t: DateTrackOutcome, y0: number): string => (t.kind === 'no-date-in-window' ? 'no date in 10 years' : t.kind === 'at-typed-stop' ? `${y0 + t.atStop.offsetYears} (typed, survival ${t.atStop.survivalFraction.toFixed(4)})` : `${y0 + t.offsetYears} (${t.kind}, survival ${t.grade.survivalFraction.toFixed(4)})`)

/**
 * The minimum tax as a real cost in its calendar year, whatever the stop. In a year with a home sale it comes out of the
 * money the sale adds to savings; its gain is untouched. The run pays the sale's own tax by drawing on savings instead, and a
 * pre-tax draw is taxed too, so this charge is a little light: the odds falls it prints are a floor. In any other year it goes on the
 * run's loan-payment line (both tracks, grossed up for the tax on what is sold to pay it). Never the loan line in a sale
 * year someone still works: there it would be paid from pay left over that the run otherwise drops, and cost the plan
 * nothing (measured: $18,255 moved no future), where the engine takes the tax on savings' own income from savings.
 */
const charged = (p: SimulationParams, dollars: ReadonlyMap<number, number>): SimulationParams => {
  const overlay = p.overlay!
  const left = new Map(dollars)
  const inflows = overlay.oneTimeInflows?.map((x) => {
    const t = x.year - overlay.startCalendarYear
    const owed = left.get(t) ?? 0
    if (owed === 0 || x.cashReal < owed) return x
    left.delete(t)
    return { ...x, cashReal: x.cashReal - owed }
  })
  return {
    ...p,
    overlay: { ...overlay, ...(inflows !== undefined ? { oneTimeInflows: inflows } : {}) },
    ...(left.size > 0 ? { loanPaymentsReal: Array.from({ length: p.maxHorizonYears }, (_, t) => (p.loanPaymentsReal?.[t] ?? 0) + (left.get(t) ?? 0)) } : {}),
  }
}

async function price(name: string, d: ScenarioDraft, r: Reading): Promise<void> {
  const input = buildDateInput(d)
  if (input === null || d.seed === undefined) return
  const seed = d.seed
  const y0 = d.startCalendarYear
  // What that stop's own rows owe, year by year, the dearer of the two markets.
  const dollarsAt = (k: number): Map<number, number> => {
    const m = new Map<number, number>()
    for (const f of r.found) if (f.offset === k && f.amt.owed > 0.5) m.set(f.t, Math.max(m.get(f.t) ?? 0, f.amt.owed))
    return m
  }
  const words = (m: ReadonlyMap<number, number>) => (m.size === 0 ? 'none' : [...m].sort((a, b) => a[0] - b[0]).map(([t, x]) => `${y0 + t} ${money(x)}`).join(', '))
  const withCharge = (m: ReadonlyMap<number, number>): DateSearchInput => (m.size === 0 ? input : { ...input, params: charged(input.params, m) })
  console.log(`\n### ${name}\n\n| Stop | Charged | Odds without | Odds with |\n|---|---|---|---|`)
  for (let k = 0; k <= DATE_OFFSET_WINDOW_TOP; k++) {
    const odds = (i: DateSearchInput) => {
      const w = runEngine(planAsEntered(buildCandidateParams(i, k, DATE_SEARCH_PATHS.final)), seed)
      return w.kind === 'resolved' ? `${w.headline.xOfTen.value} of 10 (${(w.survivalFraction * 100).toFixed(2)}%)` : w.kind
    }
    const m = dollarsAt(k)
    console.log(`| ${y0 + k} | ${words(m)} | ${odds(input)} | ${m.size === 0 ? 'the same' : odds(withCharge(m))} |`)
  }
  // The search tries every stop on one set of charges, so it takes the dollars owed at the date it found without them.
  const before = await runDateSearch(input, seed, { tier: 'final' })
  if (before.kind !== 'dates') {
    console.log(`\nDate: ${before.kind}`)
    return
  }
  const line = (o: typeof before) => `full plan ${trackWords(o.lifestyle, y0)}; essentials ${trackWords(o.floor, y0)}`
  const m = dollarsAt(before.lifestyle.kind === 'no-date-in-window' ? DATE_OFFSET_WINDOW_TOP : before.lifestyle.kind === 'at-typed-stop' ? before.lifestyle.atStop.offsetYears : before.lifestyle.offsetYears)
  console.log(`\nDate without: ${line(before)}`)
  if (m.size === 0) {
    console.log('\nDate with: the same (that stop owes none)')
    return
  }
  const after = await runDateSearch(withCharge(m), seed, { tier: 'final' })
  console.log(`\nDate with ${words(m)}: ${after.kind === 'dates' ? line(after) : after.kind}`)
}

// ---------------------------------------------------------------------------------------------

async function main(): Promise<void> {
  checkFixtures()
  const keys = process.argv.find((a) => a.startsWith('--keys='))?.slice(7).split(',')
  const pricing = process.argv.includes('--price')
  const wanted = (k: string) => keys === undefined || keys.some((x) => k.startsWith(x))
  const owing: [string, ScenarioDraft, Reading][] = []
  const run = (name: string, d: ScenarioDraft) => {
    const t0 = Date.now()
    const r = readHousehold(d)
    printReading(name, r)
    if (r.found.some((f) => f.amt.owed > 0.5)) owing.push([name, d, r])
    process.stderr.write(`[amt] ${name} ${((Date.now() - t0) / 1000).toFixed(1)}s\n`)
  }
  console.log(`## Every dev seed\n\n${HEAD}`)
  for (const [key, d] of Object.entries(DEV_SEEDS)) if (wanted(key)) run(`\`${key}\``, d)
  console.log(`\n## Made-up working couples\n\n${HEAD}`)
  for (const [name, make] of Object.entries(MADE_UP)) if (wanted(name)) run(name, make())
  printThreshold()
  if (!pricing) return
  console.log('\n## The dollars charged: the odds and the date again')
  for (const [name, d, r] of owing) await price(name, d, r)
}

main().catch((e: unknown) => {
  process.stderr.write(`[amt] FAILED: ${e instanceof Error ? (e.stack ?? e.message) : String(e)}\n`)
  process.exit(1)
})
