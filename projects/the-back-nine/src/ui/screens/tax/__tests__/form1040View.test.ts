import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import type { DateSearchOutcome, LedgerYearRow } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy } from '../../../copy'
import { levelAt, raisedReady } from '../../../futureDollars'
import { DEDUCTING_RETIRED } from '../../../__tests__/deductingPlans'
import { tableRunFor } from '../../../workbench/tableRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import { form1040View, type FormLine } from '../form1040View'
import { taxEstimateView } from '../taxEstimateView'

/** The 1040 on real seed rows: the form's own arithmetic, line against line, and the Estimate tab's total at its foot. */
function rowsOf(draft: ScenarioDraft, offsetYears?: number, track: 'lifestyle' | 'floor' = 'lifestyle'): Extract<RunRows, { kind: 'ready' }> {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('no steady run')
  const { params, seed, options } = run.views.steady.request
  const res = simulate(params, seed, options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { kind: 'ready', rows, after: null, meta: run.meta, updating: false, answerKey: 'k' }
}
const formOf = (plan: RunRows, year: number | null = null, stateClause: string | null = null) => {
  const v = form1040View({ year, plan, stateClause })
  if (v.kind !== 'form') throw new Error(v.words)
  return v
}
/** A printed figure, in parentheses when it is under $0. */
const usd = (s: string | null): number => (s === null ? 0 : (s.startsWith('(') ? -1 : 1) * Number(s.replace(/[$,()]/g, '')))
/** `d` with a loss carried into its first year (lane tax-b5). */
const withLoss = (d: ScenarioDraft, amount: number): ScenarioDraft => ({ ...d, lossCarryover: { amount, year: d.startCalendarYear } })
const linesOf = (plan: RunRows, year: number | null = null) => {
  const all = formOf(plan, year).sections.flatMap((s) => s.lines)
  const of = (no: string): FormLine => all.find((l) => l.line === no)!
  return { all, of, n: (no: string) => usd(of(no).amount) }
}

describe('form1040View', () => {
  it('a Social Security cut is said beside the form, whose line 6a counts it', () => {
    const v = form1040View({ year: null, plan: rowsOf(DEV_SEEDS.healthnc), stateClause: null, cutLine: 'the cut' })
    expect(v.kind === 'form' && v.notes[0]).toBe('the cut')
    expect(formOf(rowsOf(DEV_SEEDS.healthnc)).notes).not.toContain('the cut')
  })

  it('line 1a says premiums taken before tax are out of it, in a year they came off and in no other', () => {
    const w = DEV_SEEDS.date.workingYearCost!
    if (w.kind !== 'confirmed') throw new Error('[test setup] a yes')
    const cost = { kind: 'entered', amountReal: w.quotedReal, entryPeriod: 'year', stateTaxReading: w.stateTaxReading, premiumsReal: 6_000 } as const
    const [without, plan] = [cost, { ...cost, pretaxPremiumsByPerson: [6_000, 0] }].map((workingYearCost) => rowsOf({ ...DEV_SEEDS.date, workingYearCost }, 4))
    const label = (p: RunRows) => linesOf(p).of('1a').label
    expect([label(without!), label(plan!)]).toEqual([copy.form1040Wages, copy.form1040WagesPremiums])
    expect(linesOf(without!).n('1a') - linesOf(plan!).n('1a')).toBe(6_000)
    if (plan!.kind !== 'ready') throw new Error('no rows')
    const later = { ...plan!, rows: plan!.rows.map(({ pretaxPremium: _off, ...r }) => r) }
    expect(label(later)).toBe(copy.form1040Wages)
  })

  it('every year of eight plans, three with past losses, in today’s and in future dollars: the form adds up line by line, to the engine’s own tax, and its foot is the Estimate tab’s total', () => {
    const plans = [rowsOf(DEV_SEEDS.healthnc), rowsOf(DEV_SEEDS.homesale), rowsOf(DEV_SEEDS.inherited), rowsOf(DEV_SEEDS.failing), rowsOf(DEV_SEEDS.tablewidest, 4),
      rowsOf(withLoss(DEV_SEEDS.healthnc, 40_000)), rowsOf(withLoss(DEV_SEEDS.homesale, 200_000)), rowsOf(withLoss(DEV_SEEDS.tablewidest, 30_000), 4)]
    expect(plans.slice(5).every((plan) => plan.rows.some((r) => (r.taxParts!.capitalLoss?.other ?? 0) >= 1)), '[non-vacuity] each uses some against other income').toBe(true)
    const future = plans.map((plan) => raisedReady(plan, false))
    expect(future.every((plan, i) => plan.rows.length < 2 || plan.rows.at(-1)!.taxParts!.deduction > plans[i]!.rows.at(-1)!.taxParts!.deduction), '[non-vacuity] raised').toBe(true)
    for (const plan of [...plans, ...future])
      for (const r of plan.rows) {
        const year = plan.meta.startCalendarYear + r.t
        const { all, n } = linesOf(plan, year)
        const p = r.taxParts!
        expect(n('9'), `${year} line 9`).toBe(n('1a') + n('2b, 3b') + n('4b, 5b') + n('6b') + n('7a') + n('8'))
        expect(Math.abs(n('11a') - p.agi), `${year} AGI`).toBeLessThan(5)
        expect(n('14')).toBe(n('12e') + n('13a'))
        expect(n('15')).toBe(Math.max(0, n('11a') - n('14')))
        expect(n('24a')).toBe(n('16') + n('23'))
        expect(Math.abs(n('24a') - (p.ordinaryTax + p.gainsTax + p.surtax + p.additionalMedicare)), `${year} line 24a`).toBeLessThan(3)
        const e = taxEstimateView({ chart: 'rate', year, plan, timeAxis: 'ages', stateClause: null, ownHsaDeposits: false })
        if (e.kind !== 'chart') throw new Error(e.words)
        expect(all.at(-1)!.amount, `${year}: the two tabs end on one total`).toBe(e.total.amount)
        expect(e.income).toContain(all.find((l) => l.line === '9')!.amount)
      }
  })

  it('a plan that itemizes, in future dollars: the parts still add to line 12e, line 14 to its three, and each is today’s figure in its own year’s dollars', () => {
    const plan = rowsOf(DEDUCTING_RETIRED)
    const future = raisedReady(plan, false)
    let itemized = 0
    future.rows.forEach((r, i) => {
      const year = plan.meta.startCalendarYear + r.t
      const { all, n } = linesOf(future, year)
      expect(n('14'), `${year} line 14`).toBe(n('12e') + n('12f') + n('13a'))
      const was = plan.rows[i]!.taxParts!.itemized
      if (was === undefined) return
      itemized++
      const at = all.findIndex((l) => l.line === '12e')
      const parts = all.slice(at + 1, all.findIndex((l) => l.line === '12f'))
      expect(parts.reduce((sum, l) => sum + usd(l.amount), 0), `${year} the parts`).toBe(n('12e'))
      expect(Math.abs(n('12e') - was.total * levelAt(future.meta, r.t)), `${year} line 12e`).toBeLessThan(5)
    })
    expect(itemized, '[non-vacuity] years that itemize').toBeGreaterThan(3)
  })

  it('a high-paid working couple: the 0.9% Medicare tax and the surtax sit on line 23, and only the rest of payroll tax is off the form', () => {
    const plan = rowsOf(DEV_SEEDS.tablewidest, 4)
    const r = plan.rows[0]!
    const { all, n } = linesOf(plan)
    expect(n('23')).toBeGreaterThanOrEqual(1_800)
    expect(usd(all.find((l) => l.label === copy.form1040AdditionalMedicare)!.amount)).toBe(1_800)
    expect(usd(all.find((l) => l.label === copy.form1040Payroll)!.amount)).toBe(Math.round(r.workingYear!.payrollTax) - 1_800)
  })

  it('a couple over 65 in 2026: the standard deduction and the senior bonus on their own lines, by the form', () => {
    const plan = rowsOf(DEV_SEEDS.retired) // 66 and 65: $32,200 + 2 × $1,650, and up to $6,000 each on Schedule 1-A
    const { n } = linesOf(plan)
    expect(n('12e')).toBe(35_500)
    expect(n('13a')).toBe(12_000)
    expect(linesOf(plan, 2029).n('13a'), 'the bonus ends after 2028').toBe(0)
  })

  it('in future dollars: the figures the law and the IRS print in dollars come back to the dollar, and the head names the year', () => {
    const off = rowsOf(DEV_SEEDS.retired)
    const on = raisedReady(off, false)
    // The senior deduction is $6,000 a person in each year it lasts, never raised with prices (IRC §151(d)(5)(C)).
    expect([2026, 2027, 2028, 2029].map((year) => linesOf(on, year).of('13a').amount)).toEqual(['$12,000', '$12,000', '$12,000', '$0'])
    expect(linesOf(off, 2028).of('13a').amount, '[non-vacuity] today’s dollars show less').not.toBe('$12,000')
    // Rev. Proc. 2026-35: $33,200 for a joint return, and $1,700 more for each spouse at 65.
    expect(linesOf(on, 2027).of('12e').amount).toBe('$36,600')
    const [later, first] = [formOf(on, 2045), formOf(on)]
    expect(later.about).toBe('B9’s estimate on the lines of the 2026 form, in 2045 dollars. It uses the tax law as it stands today. Nobody can know future law. It isn’t a return to file.')
    expect([first.about.includes('in 2026 dollars.'), formOf(off, 2045).about]).toEqual([true, copy.form1040NotAReturn])
    // Its income in today's dollars sits under line 9: the Estimate tab's own sentence, and none in a year at today's prices.
    const e = taxEstimateView({ chart: 'rate', year: 2045, plan: on, timeAxis: 'ages', stateClause: null, ownHsaDeposits: false })
    expect(e.kind === 'chart' && e.incomeToday).toMatch(/ in 2045 is about \$/)
    expect(linesOf(on, 2045).of('9').why).toBe(e.kind === 'chart' ? e.incomeToday : '')
    expect([linesOf(on).of('9').why, linesOf(off, 2045).of('9').why]).toEqual([undefined, undefined])
    const rate = 'Future dollars count prices rising about 2.4% a year. A bigger figure here is not a better plan.'
    expect(later.notes).toEqual([rate, ...formOf(off, 2045).notes])
    expect(first.notes).toEqual(formOf(off).notes)
  })

  it('a line B9 can’t fill is blank with its reason, never $0', () => {
    const { all } = linesOf(rowsOf(DEV_SEEDS.retired))
    const blanks = all.filter((l) => l.amount === null)
    expect(blanks.map((l) => l.line)).toEqual(['10', '12f', '13b', '17', '19, 20'])
    expect(all.find((l) => l.line === '12e')!.why).toBe('To compare it with your own costs, fill in the Tax deductions card under Profile → Income.')
    for (const b of blanks) expect((b.why ?? '').length, b.line).toBeGreaterThan(0)
  })

  it('line 8 gives a reason only for income the household has, and names a pension or an annuity only as an if', () => {
    const plan = rowsOf(DEV_SEEDS.tablewidest, 4)
    expect(linesOf(plan).of('8').why).toBe(copy.form1040AdditionalWhy)
    const r = plan.rows[0]!
    const entered = { ...r, otherIncomeByPerson: [], taxParts: { ...r.taxParts!, enteredInvestment: 10_000 } }
    expect(linesOf({ ...plan, rows: [entered] }).of('8').why).toBe(copy.form1040EnteredWhy)
    expect(linesOf(rowsOf(DEV_SEEDS.healthnc)).of('8').why).toBeUndefined()
  })

  it('each figure sits on its own line: a row whose fields all differ, every line typed by hand', () => {
    const plan = rowsOf(DEV_SEEDS.tablewidest, 4)
    const r = plan.rows[0]!
    const row: LedgerYearRow = {
      ...r,
      payTaxableByPerson: [101_000, 52_000],
      otherIncomeByPerson: [{ ...r.otherIncomeByPerson[0]!, taxable: 8_800 }],
      conversion: 17_000,
      socialSecurity: 38_000,
      workingYear: { ...r.workingYear!, payrollTax: 12_345 },
      taxParts: {
        taxFreeInterest: 3_100, interest: 2_300, qualifiedDividends: 4_200, gain: 15_200, pretaxTaxed: 21_000, inheritedTaxed: 5_900,
        socialSecurityTaxed: 29_700, enteredInvestment: 1_700, agi: 254_600, deduction: 47_300, seniorBonus: 11_800, ordinaryTaxable: 193_200,
        gainTaxable: 14_100, ordinaryTax: 33_333, gainsTax: 2_222, surtax: 741, additionalMedicare: 96, unknownKindTax: 615, stateTax: 9_400,
      },
    }
    const { all } = linesOf({ ...plan, meta: { ...plan.meta, statePriced: true }, rows: [row] })
    const numbered = Object.fromEntries(all.filter((l) => l.line !== '' && l.amount !== null).map((l) => [l.line, l.amount]))
    expect(numbered).toEqual({
      '1a': '$153,000', '2a': '$3,100', '3a': '$4,200', '2b, 3b': '$6,500', '4b, 5b': '$43,900', '6a': '$38,000', '6b': '$29,700', '7a': '$11,000',
      '8': '$10,500', '9': '$254,600', '11a': '$254,600', '12e': '$35,500', '13a': '$11,800', '14': '$47,300', '15': '$207,300', '16': '$35,555',
      '23': '$837', '24a': '$36,392',
    })
    expect(all.filter((l) => l.line === '').map((l) => [l.label, l.amount])).toEqual([
      [copy.form1040RetirementDraw, '$21,000'],
      [copy.form1040RetirementConversion, '$17,000'],
      [copy.form1040RetirementInherited, '$5,900'],
      [copy.form1040GainsTax, '$2,222'],
      [copy.taxEstimatePartSurtax, '$741'],
      [copy.form1040AdditionalMedicare, '$96'],
      [copy.taxEstimatePartUnknown, '$615'],
      [copy.taxEstimatePartState, '$9,400'],
      [copy.form1040Payroll, '$12,249'],
      [copy.form1040AllTaxes, '$58,656'],
    ])
  })

  it('the taxes off the form: their heading stands over at least one, and with none only the year’s total is left', () => {
    const plan = rowsOf(DEV_SEEDS.retired)
    const foot = (statePriced: boolean) => {
      const s = formOf({ ...plan, meta: { ...plan.meta, statePriced } }).sections.at(-1)!
      return [s.title, ...s.lines.map((l) => l.label)]
    }
    expect(foot(true)).toEqual([copy.form1040OffForm, copy.taxEstimatePartState, copy.form1040AllTaxes])
    expect(foot(false)).toEqual([null, copy.form1040AllTaxes])
  })

  it('past losses: line 7a is one net figure, in parentheses once it is under $0, and says where each dollar went', () => {
    const plan = rowsOf(DEV_SEEDS.healthnc)
    const r = plan.rows[0]!
    // Made up: $9,000 of qualified dividends (never offset) and $6,000 of gains left after losses, then a year where they took it all.
    const at = (gain: number, capitalLoss: { gains: number; other: number; kept: number; left: number } | undefined, rest: Partial<NonNullable<LedgerYearRow['taxParts']>> = {}) =>
      linesOf({ ...plan, rows: [{ ...r, payTaxableByPerson: [0, 0], otherIncomeByPerson: [], conversion: 0, taxParts: { ...r.taxParts!, qualifiedDividends: 9_000, interest: 1_000, pretaxTaxed: 50_000, inheritedTaxed: 0, enteredInvestment: 0, socialSecurityTaxed: 0, gain, ...rest, ...(capitalLoss !== undefined ? { capitalLoss } : {}) } }] })
    const none = at(15_000, undefined)
    expect([none.of('7a').amount, none.of('7a').why, none.of('9').amount]).toEqual(['$6,000', undefined, '$66,000'])
    const gainsOnly = at(15_000, { gains: 8_000, other: 0, kept: 0, left: 0 })
    expect([gainsOnly.of('7a').amount, gainsOnly.of('7a').why, gainsOnly.of('9').amount]).toEqual(['$6,000', `For federal tax in ${plan.meta.startCalendarYear}, past losses took $8,000 off your gains.`, '$66,000'])
    const both = at(9_000, { gains: 8_000, other: 3_000, kept: 0, left: 13_000 })
    expect([both.of('7a').amount, both.of('9').amount, both.of('11a').amount]).toEqual(['($3,000)', '$57,000', '$57,000'])
    expect(both.of('7a').why).toBe(`For federal tax in ${plan.meta.startCalendarYear}, past losses took $8,000 off your gains and $3,000 off the rest of your income. That leaves $13,000 at the end of the year.`)
    expect(both.of('3a').amount, 'qualified dividends keep their line').toBe('$9,000')
    // A year that lives on Roth money: the losses take the whole year under $0, and line 15 stops at $0 as the form says.
    const under = at(0, { gains: 0, other: 2_900, kept: 0, left: 21_000 }, { qualifiedDividends: 0, interest: 400, pretaxTaxed: 0, agi: -2_500 })
    expect(['7a', '9', '11a', '15'].map((no) => under.of(no).amount)).toEqual(['($2,900)', '($2,500)', '($2,500)', '$0'])
  })

  it('line 1a is pay less the pre-tax deposits, worked from the household: $262,000 − $22,000 + $188,000 − $19,000', () => {
    expect(linesOf(rowsOf(DEV_SEEDS.tablewidest, 4)).of('1a').amount).toBe('$409,000')
  })

  it('a plan dated on the essentials alone says so first; a plan on its full budget does not', () => {
    const floor = rowsOf(DEV_SEEDS.datemixed, 10, 'floor')
    expect(floor.meta.track).toBe('floor')
    expect(formOf(floor, 2040).notes[0]).toBe(copy.taxEstimateFloorTrack)
    expect(formOf(rowsOf(DEV_SEEDS.healthnc)).notes).not.toContain(copy.taxEstimateFloorTrack)
  })

  it('an early draw: line 23 says the Estimate tab’s one sentence, and the notes don’t repeat it', () => {
    const plan = rowsOf(DEV_SEEDS.healthnc)
    const early = { ...plan, rows: [{ ...plan.rows[0]!, earlyPretaxDraw: true }] }
    expect(linesOf(early).of('23').why).toBe(copy.taxYearEarlyDraw)
    expect(formOf(early).notes).not.toContain(copy.taxYearEarlyDraw)
    expect(linesOf(plan).of('23').why).toBeUndefined()
  })

  it('a working year in Pennsylvania never says its state tax is all counted, and links the last line to Cash Flows', () => {
    const state = 'the state’s tax is all counted'
    const pa = rowsOf({ ...DEV_SEEDS.datenc, retirementState: 'PA' }, 4)
    const yearOf = (working: boolean) => pa.meta.startCalendarYear + pa.rows.find((r) => (r.workingYear !== undefined) === working)!.t
    const work = formOf(pa, yearOf(true), state).notes
    expect(work).toEqual(expect.arrayContaining([copy.taxYearWorking, copy.taxYearStateOnPay]))
    expect(work).not.toContain(state)
    const retired = formOf(pa, yearOf(false), state).notes
    expect(retired).toContain(state)
    for (const n of [copy.taxYearWorking, copy.taxYearStateOnPay]) expect(retired).not.toContain(n)
  })

  it('the credits line speaks of the marketplace discount only in a year on the marketplace', () => {
    const plan = rowsOf(DEV_SEEDS.healthnc)
    const why = (on: boolean) => linesOf(plan, plan.meta.startCalendarYear + plan.rows.find((r) => (r.acaIncome !== undefined) === on)!.t).of('19, 20').why
    expect([why(true), why(false)]).toEqual([copy.form1040CreditsWhy, copy.form1040NoCredits])
  })

  it('line 10 talks of deposits only in a year with pay, and line 15 of gains only where some are taxed', () => {
    expect(linesOf(rowsOf(DEV_SEEDS.tablewidest, 4)).of('10').why).toBe(copy.form1040AdjustmentsWhy)
    const plan = rowsOf(DEV_SEEDS.healthnc)
    expect(linesOf(plan).of('10').why).toBe(copy.form1040NotCounted)
    const gains = (gainTaxable: number) => linesOf({ ...plan, rows: [{ ...plan.rows[0]!, taxParts: { ...plan.rows[0]!.taxParts!, gainTaxable } }] }).of('15').why
    expect(gains(100_000)).toBe(copy.form1040TaxableWhy)
    expect(gains(0)).toBeUndefined()
  })
})
