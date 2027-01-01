import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { bracketsFor, capitalGainsBandsFor } from '@engine/taxCore'
import { irmaa } from '@engine/constants/health'
import { irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { medicareLineValue } from '@engine/magiLandscape'
import { runEngine } from '@engine/engineProtocol'
import { buildSpineParams } from '@intake/intakeMap'
import { chartableYears, medicareOneLeftYear } from '../../retirement/healthCareView'
import type { DateSearchOutcome, LedgerYearRow, RothConversionPlan } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { formatActionableDollar, formatCeilingDollar } from '../../../money'
import { liveMixPath } from '@intake/mixPath'
import { tableRunFor } from '../../../workbench/tableRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import { form1040View } from '../form1040View'
import { makesHsaDeposits } from '../taxEstimateView'
import { calibrationView, yieldSourceOf, type CalibrationChart, type CalibrationInput, type CalibrationView } from '../calibrationView'

/**
 * Tax → Tax Strategies → Calibration's composer (gap 6's U8; `docs/plans/features/fill-to-a-line-build-spec.md` U8's test
 * scenarios, R11 to R13, KTD9 to KTD11). Real seed rows through the page's own request (`tableRunFor`, the steady future),
 * the without-conversions run as the same draft with its Roth plan taken out (what the slot's `{ roth: none }` lever does).
 * The oracles read the bracket tops from the table itself (`bracketsFor`) and the Medicare line from its schedule, never
 * the composer's own line helper.
 */

type Ready = Extract<RunRows, { kind: 'ready' }>

/** `offsetYears`: a working household's rows at that stop year, as the date route's crowned answer reads them (the stub
 *  `tableRun.test.ts` uses: the band's offset is all the table base reads of the outcome). */
function rowsOf(draft: ScenarioDraft, offsetYears?: number, track: 'lifestyle' | 'floor' = 'lifestyle'): Ready {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run') throw new Error(`no run: ${run.kind}`)
  const ask = run.views.steady
  if (ask.kind !== 'run') throw new Error('the steady future was refused')
  const res = simulate(ask.request.params, ask.request.seed, ask.request.options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { kind: 'ready', rows, after: null, meta: run.meta, updating: false, answerKey: 'k' }
}

const withoutRoth = (d: ScenarioDraft): ScenarioDraft => {
  const { rothConversion: _dropped, ...rest } = d
  return rest as ScenarioDraft
}

const seed = (name: keyof typeof DEV_SEEDS): ScenarioDraft => DEV_SEEDS[name]
/** `health` with $100,000 more in its brokerage account. Since medical costs outgrow prices (2026-12-19), `health` itself draws too
 *  little late in life to pass the 12% top; from $20,000 more, a widowed year does, so the 22% top is drawn. */
const healthPast12 = (): ScenarioDraft => {
  const d = seed('health')
  return { ...d, enteredAccounts: d.enteredAccounts!.map((a) => (a.kind === 'brokerage' ? { ...a, valueToday: a.valueToday! + 100_000 } : a)) }
}
const withPlan = (d: ScenarioDraft, plan: RothConversionPlan): ScenarioDraft => ({ ...d, rothConversion: plan })

function viewOf(draft: ScenarioDraft, chart: CalibrationChart, over: Partial<CalibrationInput> = {}): Extract<CalibrationView, { kind: 'chart' }> {
  const v = calibrationView({
    chart,
    year: null,
    plan: rowsOf(draft),
    without: draft.rothConversion !== undefined ? rowsOf(withoutRoth(draft)) : null,
    rothPlan: draft.rothConversion,
    enhancedSubsidies: draft.enhancedSubsidies === true,
    timeAxis: 'ages',
    trayRoth: false,
    ...over,
  })
  if (v.kind !== 'chart') throw new Error(`no chart: ${v.kind}`)
  return v
}

/** A bracket's top in `year`'s real dollars; printed, it rounds up as the income does. */
const topOf = (filing: LedgerYearRow['filing'], percent: number, year: number): number => bracketsFor(filing, year, 0).find((b) => Math.round(b.rate * 100) === percent)!.upTo!
/** A top as the page prints it. */
const printedTop = (filing: LedgerYearRow['filing'], percent: number, year: number): number => Math.ceil(Math.round(topOf(filing, percent, year) * 100) / 100)
/** The readout's income as the page prints it: to the dollar, rounded up. */
const printedIncome = (income: number): number => Math.ceil(Math.round(income * 100) / 100)
/** Every dollar figure a sentence prints, in order. */
const dollarsIn = (s: string): number[] => [...s.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, '')))
const usd = (n: number): string => n.toLocaleString('en-US')

describe('calibrationView: the charts and their lines (KTD10, R13)', () => {
  it('health with $100,000 more: the bracket chart draws both areas and, judged in each year’s own frame, every line bounding its income, each named at its right end', () => {
    const d = healthPast12()
    const v = viewOf(d, 'brackets')
    expect(v.areas.map((a) => a.name)).toEqual([copy.calibrationWith, copy.calibrationWithout])
    expect(v.lines.map((l) => l.id)).toEqual(['bracket-10', 'bracket-12', 'bracket-22'])
    expect(v.lines.map((l) => l.end)).toEqual(['10% top', '12% top', '22% top'])
    // Independently: in every year of either run, the top under its income and the top at or over it are drawn, at the
    // year's own filing (the 10% top halves after the first death, so a range across years would draw other lines).
    const plan = rowsOf(d)
    const without = rowsOf(withoutRoth(d))
    const drawn = new Set(v.lines.map((l) => l.id))
    const percents = [10, 12, 22, 24, 32, 35]
    for (const r of [...plan.rows, ...without.rows]) {
      const tops = percents.map((p) => ({ p, top: topOf(r.filing, p, plan.meta.startCalendarYear + r.t) }))
      const under = tops.filter((x) => x.top < r.bracketIncome).at(-1)
      const over = tops.find((x) => x.top >= r.bracketIncome)
      if (under !== undefined) expect(drawn.has(`bracket-${under.p}` as never), `${r.t} under`).toBe(true)
      if (over !== undefined) expect(drawn.has(`bracket-${over.p}` as never), `${r.t} over`).toBe(true)
    }
    // Each line is the year's own: the 12% top halves from the year after the first death (R4).
    const twelve = v.lines.find((l) => l.id === 'bracket-12')!
    for (const [i, r] of plan.rows.entries()) expect(twelve.points[i]!.value, `${r.t}`).toBe(topOf(r.filing, 12, plan.meta.startCalendarYear + r.t))
  })

  it('the Medicare chart spans the billed income years, two years short of the run, and names each year’s bill', () => {
    const d = seed('health')
    const plan = rowsOf(d)
    const v = viewOf(d, 'medicare')
    const billed = plan.rows.filter((r) => r.premiums.medicare > 0).map((r) => r.t)
    const lastT = plan.rows.at(-1)!.t
    expect(v.scrubber.years.at(-1)!.t).toBe(lastT - 2)
    expect(v.scrubber.years.map((y) => y.t)).toEqual(billed.map((t) => t - 2).filter((t) => t >= 0))
    for (const y of v.scrubber.years.slice(0, 4)) {
      const at = viewOf(d, 'medicare', { year: y.year })
      expect(at.readout.income).toContain(`It sets the ${y.year + 2} bill.`)
    }
  })

  it('absent, not empty: no marketplace chart under the enhanced rules, and no Medicare chart on a run that bills no year', () => {
    const d = seed('health')
    expect(viewOf(d, 'brackets').charts.map((c) => c.id)).toEqual(['brackets', 'medicare', 'marketplace', 'pieces', 'gains'])
    const enhanced = viewOf({ ...d, enhancedSubsidies: true }, 'marketplace')
    expect(enhanced.charts.map((c) => c.id)).toEqual(['brackets', 'medicare', 'pieces', 'gains'])
    expect(enhanced.chart).toBe('brackets')
    // A run whose rows price no Medicare bill (premiums.medicare 0 everywhere): the composer's own rule, on its rows.
    const plan = rowsOf(d)
    const unbilled: Ready = { ...plan, rows: plan.rows.map((r) => ({ ...r, premiums: { ...r.premiums, medicare: 0 } })) }
    const v = calibrationView({ chart: 'medicare', year: null, plan: unbilled, without: null, rothPlan: undefined, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false })
    expect(v.kind === 'chart' && v.charts.map((c) => c.id)).toEqual(['brackets', 'marketplace', 'pieces', 'gains'])
  })

  it('with no Roth plan: the plan’s area alone, named so, and no conversion sentence', () => {
    const d = withoutRoth(seed('health'))
    const v = viewOf(d, 'brackets')
    expect(v.areas.map((a) => a.name)).toEqual([copy.calibrationPlanAlone])
    expect(v.readout.conversion).toBeNull()
  })
})

describe('calibrationView: the chosen year’s readout (KTD11, R12)', () => {
  it('the gap under a line is the line less the plan’s own income that year, over years whose income moves; the without run’s never prints', () => {
    const d = seed('health')
    const plan = rowsOf(d)
    const v0 = viewOf(d, 'brackets')
    const incomes = new Set(plan.rows.map((r) => Math.round(r.bracketIncome)))
    expect(incomes.size, 'a witness whose income moves year to year (insight 139)').toBeGreaterThan(10)
    for (const y of v0.scrubber.years) {
      const r = plan.rows.find((x) => x.t === y.t)!
      const v = viewOf(d, 'brackets', { year: y.year })
      const twelve = v.readout.lines.find((l) => l.id === 'bracket-12')
      const top = printedTop(r.filing, 12, y.year)
      if (twelve === undefined || twelve.state !== 'under') continue
      expect(twelve.words, `${y.year}`).toContain(`$${usd(top - printedIncome(r.bracketIncome))} under`)
    }
    // The without run moved by $500 a year (no bounding line changes): every readout is the same.
    const without = rowsOf(withoutRoth(d))
    const moved: Ready = { ...without, rows: without.rows.map((r) => ({ ...r, bracketIncome: r.bracketIncome + 500 })) }
    for (const y of v0.scrubber.years.slice(0, 6)) {
      const a = viewOf(d, 'brackets', { year: y.year })
      const b = viewOf(d, 'brackets', { year: y.year, without: moved })
      expect(b.readout).toEqual(a.readout)
    }
  })

  it('the U9 card’s (d): every over and gap on the shown chart adds up with the printed income and the printed line, on every chart and year', () => {
    // A reader checks a gap by subtracting it from the line, an over by adding it to the line. Rounded to a step the two
    // implied $49,800 beside "$48,943" (`health` 2026).
    let checked = 0
    for (const key of ['health', 'healthss', 'healthline'] as const) {
      const d = seed(key)
      const base: CalibrationInput = {
        chart: 'brackets',
        year: null,
        plan: rowsOf(d),
        without: d.rothConversion !== undefined ? rowsOf(withoutRoth(d)) : null,
        rothPlan: d.rothConversion,
        enhancedSubsidies: d.enhancedSubsidies === true,
        timeAxis: 'ages',
        trayRoth: false,
      }
      for (const chart of ['brackets', 'medicare', 'marketplace'] as const) {
        const v0 = calibrationView({ ...base, chart })
        if (v0.kind !== 'chart' || v0.chart !== chart) continue
        for (const y of v0.scrubber.years) {
          const v = calibrationView({ ...base, chart, year: y.year })
          if (v.kind !== 'chart') throw new Error(`${key} ${chart} ${y.year}: no chart`)
          const income = dollarsIn(v.readout.income)[0]!
          for (const l of v.readout.lines) {
            if (v.lines.every((drawn) => drawn.id !== l.id)) continue // off the shown chart: its income isn't printed
            // The figure first; the line (or, under a Medicare line, the aim the gap counts to) next.
            const [fig, line] = dollarsIn(l.words)
            // A bracket a $0 year leaves unused prints its top alone, no gap to add up (B27).
            if (l.state === 'under' && line === undefined) {
              expect(income, `${key} ${chart} ${y.year}: ${l.words}`).toBe(0)
              checked += 1
              continue
            }
            if (l.state === 'over') expect(line! + fig!, `${key} ${chart} ${y.year}: ${l.words}`).toBe(income)
            if (l.state === 'under') expect(line! - fig!, `${key} ${chart} ${y.year}: ${l.words}`).toBe(income)
            if (l.state === 'over' || l.state === 'under') checked += 1
          }
        }
      }
    }
    expect(checked, 'overs and gaps checked across the three seeds').toBeGreaterThan(100)
    expect(viewOf(seed('health'), 'brackets').readout.lines.map((l) => l.words).slice(0, 2)).toEqual([
      slots.calibrationOver('24,143', copy.conversionLineBracket10, '24,800'),
      slots.calibrationUnder('51,857', copy.conversionLineBracket12, '100,800'),
    ])
    expect(viewOf(seed('health'), 'brackets').readout.income).toBe(slots.calibrationIncomeBrackets(2026, '48,943'))
  })

  it('AE7: a line year’s conversion floors ($43,612 prints about $43,000) and $612 over the first Medicare line prints to the dollar', () => {
    const d = withPlan(seed('health'), { line: 'bracket-22', startYearOffset: 0, years: 4 })
    const plan = rowsOf(d)
    const start = plan.meta.startCalendarYear
    const row1 = plan.rows[1]!
    expect(row1.lineFill?.kind).toBe('bracket-22')
    const medT = 2
    const line1 = medicareLineValue('medicare-1', irmaaScheduleAsCompared(irmaa.value, start + medT, 0), plan.rows[medT]!.filing)
    const rows = plan.rows.map((r) =>
      r.t === 1 ? { ...r, conversion: 43_612 } : r.t === medT ? { ...r, irmaaIncome: line1 + 612 } : r,
    )
    const input: CalibrationInput = { chart: 'brackets', year: start + 1, plan: { ...plan, rows }, without: null, rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false }
    const v = calibrationView(input)
    expect(v.kind === 'chart' && v.readout.conversion).toBe(`In ${start + 1} your plan converts about $43,000, up to ${copy.conversionLineBracket22}.`)
    const m = calibrationView({ ...input, chart: 'medicare', year: start + medT })
    const first = m.kind === 'chart' ? m.readout.lines.find((l) => l.id === 'medicare-1') : undefined
    expect(first?.state).toBe('over')
    expect(first?.words).toMatch(/^\$[\d,]+ over the first Medicare surcharge line \(\$[\d,]+\), so a surcharge on the \d{4} bill\.$/)
    expect(dollarsIn(first!.words)[0]).toBe(printedIncome(line1 + 612) - Math.round(line1))
    expect(first?.words).toContain(`the ${start + medT + 2} bill`)
  })

  it('U5’s ruling: a year filled to the first Medicare line shows no gap under it, and names the line it stops short of', () => {
    const d = withPlan(seed('health'), { line: 'medicare-1', startYearOffset: 2, years: 4 })
    const v = viewOf(d, 'medicare')
    const filled = v.scrubber.years.filter((y) => y.t >= 2 && y.t < 6)
    expect(filled.length).toBeGreaterThan(0)
    for (const y of filled) {
      const line = viewOf(d, 'medicare', { year: y.year }).readout.lines.find((l) => l.id === 'medicare-1')!
      expect(['at', 'past-aim'], `${y.year}: ${line.words}`).toContain(line.state)
      // The line it stops short of, then the line's own value last (the U9 card's rewording).
      expect(line.words).toMatch(/^(At|Over) \$[\d,]+, a year’s price rise below the first Medicare surcharge line(, but under the line itself)? \(\$[\d,]+\)\.$/)
    }
  })

  it('healthss (the 85% band): a gap is worded as a gap in that line’s income, never an amount to add or convert', () => {
    const v = viewOf(seed('healthss'), 'brackets')
    const words = v.scrubber.years.flatMap((y) => viewOf(seed('healthss'), 'brackets', { year: y.year }).readout.lines.map((l) => l.words))
    expect(words.some((w) => /^\$[\d,]+ under /.test(w))).toBe(true)
    // The guard after a cliff gap says the gap is NOT an amount to convert (its words are the ban's own negation).
    for (const w of words) expect(w.replace(copy.calibrationGapGuard, '')).not.toMatch(/\b(add|convert|room|more)\b/i)
    expect(v.readout.income).toMatch(/^Taxable income in \d{4}: \$[\d,]+\.$/)
  })

  it('a fill that lands within float dust of its line reads "At" it, and the income beside it agrees to the dollar', () => {
    const d = seed('healthline')
    const v = viewOf(d, 'marketplace')
    expect(v.readout.lines.map((l) => l.state)).toEqual(['at'])
    const limit = v.readout.lines[0]!.words.match(/\(\$([\d,]+)\)/)![1]
    expect(v.readout.income).toContain(`: $${limit}.`)
    // Planted: the same row a hundredth of a cent over, and a full cent over.
    const plan = rowsOf(d)
    const t0 = plan.rows[0]!
    const value = Number(limit!.replace(/,/g, ''))
    const at = (acaIncome: number) => {
      const rows = plan.rows.map((r) => (r.t === t0.t ? { ...r, acaIncome } : r))
      const w = calibrationView({ chart: 'marketplace', year: null, plan: { ...plan, rows }, without: null, rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false })
      return w.kind === 'chart' ? w.readout.lines[0]!.state : 'none'
    }
    expect(at(value + 0.0001)).toBe('at')
    expect(at(value + 0.01)).toBe('over')
  })

  it('the U9 card’s (h): the scale tops at the incomes and the line just over them, so a line’s far-off years run off the top (`health` with $100,000 more: the 22% top at a couple’s $211,400)', () => {
    const v = viewOf(healthPast12(), 'brackets')
    const top22 = v.lines.find((l) => l.id === 'bracket-22')!
    expect(top22.points[0]!.value, 'premise: a couple’s 22% top, far over any income').toBeGreaterThan(200_000)
    const incomes = v.areas.flatMap((a) => a.points.map((p) => p.value))
    expect(Math.max(...incomes), 'premise: incomes under $60,000').toBeLessThan(60_000)
    expect(v.lattice.ceiling, 'not set by the couple’s 22% top').toBeLessThan(top22.points[0]!.value)
    // Every income, and every line's right end (where its name sits), inside the plot.
    expect(v.lattice.ceiling).toBeGreaterThanOrEqual(Math.max(...incomes))
    for (const l of v.lines) expect(v.lattice.ceiling, l.end).toBeGreaterThanOrEqual(l.points.at(-1)!.value)
  })

  it('a chosen year clamps to the shown chart’s years, and an unapplied Roth change in the tray is said', () => {
    const d = seed('health')
    const m = viewOf(d, 'medicare', { year: d.startCalendarYear, trayRoth: true })
    expect(m.heading).toBe(m.scrubber.years[0]!.text)
    expect(m.scrubber.years[0]!.t).toBe(2)
    expect(m.notes).toEqual([copy.calibrationTrayRoth])
    expect(m.chartNotes).toContain(copy.trayRothMedicareLineNote)
  })

  it('gap 9’s U9 (R23): the host’s line closes the notes, after the tray’s; nothing with none', () => {
    const d = seed('health')
    expect(viewOf(d, 'medicare', { trayRoth: true, ruleClause: 'LINE' }).notes).toEqual([copy.calibrationTrayRoth, 'LINE'])
    expect(viewOf(d, 'medicare', { ruleClause: 'LINE' }).notes).toEqual(['LINE'])
    expect(viewOf(d, 'medicare').notes).toEqual([])
  })
})

describe('calibrationView: the year the plan’s conversions take past the marketplace limit (the Tier 0, b9-cloud-19)', () => {
  /** The year's crossing sentence on each chart, and the two runs' rows behind it. */
  function crossingOf(d: ScenarioDraft, offsetYears?: number) {
    const plan = rowsOf(d, offsetYears)
    const without = rowsOf(withoutRoth(d), offsetYears)
    const at = (chart: CalibrationChart, year: number) => {
      const v = calibrationView({ chart, year, plan, without, rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false })
      if (v.kind !== 'chart') throw new Error(`no chart: ${v.kind}`)
      return v
    }
    const limitOf = (year: number): number =>
      Number(at('marketplace', year).readout.lines.find((l) => l.id === 'marketplace-limit')!.words.match(/\(\$([\d,]+)\)/)![1]!.replace(/,/g, ''))
    return { plan, without, at, limitOf }
  }

  /** The cost the page must name: the year's tax and net premium, with against without, rounded up. */
  const costWords = (p: LedgerYearRow, w: LedgerYearRow, year: number): string =>
    ` So in ${year} they cost about $${formatCeilingDollar(p.taxPaid - w.taxPaid + p.premiums.acaNet - w.premiums.acaNet)}: the year’s whole discount, about $${formatCeilingDollar(p.premiums.acaNet - w.premiums.acaNet)}, plus more income tax.`

  it('health: each converting marketplace year its conversion takes past the limit names the cause and the cost on every chart, and no other year does', () => {
    const d: ScenarioDraft = { ...seed('health'), annualSpendingReal: 79_250 }
    const { plan, without, at, limitOf } = crossingOf(d)
    const start = plan.meta.startCalendarYear
    const crossing: number[] = []
    for (const p of plan.rows) {
      const year = start + p.t
      const w = without.rows.find((x) => x.t === p.t)!
      const v = at('brackets', year)
      const limit = p.acaIncome !== undefined && p.conversion >= 1 ? limitOf(year) : null
      if (limit === null || !(p.acaIncome! > limit && w.acaIncome! <= limit)) {
        expect(v.readout.crossing, `${year}`).toBeNull()
        continue
      }
      crossing.push(year)
      expect(at('marketplace', year).readout.crossing).toBe(
        `Your plan’s conversions take ${year}’s income over that limit. Without them, it would stay under.${costWords(p, w, year)}`,
      )
      expect(v.readout.crossing).toBe(
        `Your plan’s conversions take ${year}’s income for the marketplace over the income limit for the discount ($${limit.toLocaleString('en-US')}). Without them, it would stay under.${costWords(p, w, year)}`,
      )
    }
    // Re-measured 2026-12-23 on the 2027 tax tables (ledger v30), spending $1,250 a year more than `health` (whose own 2029 sits
    // $210 under): each year past the limit with its conversion, under without (~$91,100 to ~$92,000; ~$65,900 to ~$67,500).
    expect(crossing).toEqual([start, start + 1, start + 2, start + 3])
  })

  it('`health` built in 2027: the words’ limit is 2027’s printed $86,560, and the cost is worked by hand from the 2027 figures as printed', () => {
    const h = seed('health')
    // The same couple a year on (the same ages and balances), so every figure of 2027 meets the plan's own dollars.
    const d: ScenarioDraft = { ...h, startCalendarYear: 2027, people: [{ ...h.people[0], birthYear: h.people[0].birthYear! + 1 }, { ...h.people[1]!, birthYear: h.people[1]!.birthYear! + 1 }] }
    const { plan, without, at, limitOf } = crossingOf(d)
    const p = plan.rows[0]!
    const w = without.rows[0]!

    // BY HAND, both sides of 2027 (Rev. Proc. 2026-35; Rev. Proc. 2026-26; HHS' 2026 guidelines). The year pays $78,000 of
    // spending, the marketplace premium ($1,600 × 12 = $19,200 before the discount) and its own tax D from the three
    // accounts by balance: $900,000 brokerage, $900,000 IRA, $150,000 Roth; a $20,000 conversion moves the last two to
    // $880,000 and $170,000 first. Taken from the row, as an input: the brokerage's yield (its yield table's matter).
    const yields = p.taxableYield!
    const gainShare = 1 - (800_000 + yields.ordinary + yields.qualified) / 900_000 // $800,000 of basis, the year's yield kept in it
    const TOTAL = 1_950_000
    // With the conversion, over the limit: no discount. Ordinary income o = D × 880/1950 + 20,000 + the ordinary yield; the
    // tax is 10% of $25,600 + 12% of the rest over the $33,200 deduction = 12% × o − 4,496, solved for D.
    const iraWith = 880_000 / TOTAL
    const drawWith = (78_000 + 19_200 - 4_496 + 0.12 * (20_000 + yields.ordinary)) / (1 - 0.12 * iraWith)
    const taxWith = drawWith - 78_000 - 19_200
    const incomeWith = drawWith * iraWith + 20_000 + yields.ordinary + yields.qualified + gainShare * drawWith * (900_000 / TOTAL)
    // Without it, under the limit and over 300% of $21,640: the share is 10.22% of income M, and the discount is the
    // benchmark ($1,400 × 12 = $16,800) less it, so the premium paid is 2,400 + 0.1022 × M. The ordinary income over the
    // deduction stays in the 10% bracket. Both are straight lines in D.
    const iraOut = 900_000 / TOTAL
    const flat = yields.ordinary + yields.qualified
    const slope = iraOut + gainShare * iraOut
    const drawOut = (78_000 + 2_400 + 0.1022 * flat + 0.1 * (yields.ordinary - 33_200)) / (1 - 0.1022 * slope - 0.1 * iraOut)
    const incomeOut = flat + slope * drawOut
    const taxOut = 0.1 * (drawOut * iraOut + yields.ordinary - 33_200)
    const premiumOut = 2_400 + 0.1022 * incomeOut
    // The brackets and the lines the two closed forms assumed.
    expect(drawWith * iraWith + 20_000 + yields.ordinary - 33_200, 'premise: into the 12% bracket').toBeGreaterThan(25_600)
    expect(drawOut * iraOut + yields.ordinary - 33_200, 'premise: inside the 10% bracket').toBeLessThan(25_600)
    expect(incomeWith - 33_200, 'premise: every gain at 0%, under the 2027 top').toBeLessThan(102_100)
    expect(incomeOut, 'premise: the flat 10.22% row').toBeGreaterThan(3 * 21_640)
    // The run priced those figures.
    expect(p.acaIncome!).toBeCloseTo(incomeWith, 2)
    expect(w.acaIncome!).toBeCloseTo(incomeOut, 2)
    expect(p.taxPaid - w.taxPaid).toBeCloseTo(taxWith - taxOut, 2)
    expect(p.premiums.acaNet - w.premiums.acaNet).toBeCloseTo(19_200 - premiumOut, 2)
    // $90,804 with, $65,288 without, against 4 × $21,640 = $86,560; $10,128 of discount + $2,944 of tax = $13,071.
    expect([incomeWith, incomeOut, 19_200 - premiumOut, taxWith - taxOut].map(Math.round)).toEqual([90_804, 65_288, 10_128, 2_944])
    const cost = 'So in 2027 they cost about $14,000: the year’s whole discount, about $11,000, plus more income tax.'
    expect(at('marketplace', 2027).readout.crossing).toBe(`Your plan’s conversions take 2027’s income over that limit. Without them, it would stay under. ${cost}`)
    expect(at('brackets', 2027).readout.crossing).toBe(
      `Your plan’s conversions take 2027’s income for the marketplace over the income limit for the discount ($86,560). Without them, it would stay under. ${cost}`,
    )
    // No later guideline is printed, so the limit holds: 2028's income sits under it, where one price rise off ($84,523) it would cross.
    const next = plan.rows[1]!
    expect(limitOf(2028)).toBe(86_560)
    expect(next.acaIncome!).toBeGreaterThan(84_523)
    expect(next.acaIncome!).toBeLessThan(86_560)
    expect(at('marketplace', 2028).readout.crossing).toBeNull()
  })

  it('dip (the date route, at its crowned stop year): 2031 to 2033 cross; the extra draws are exactly the extra tax and the lost discount, and the income moves by the conversion plus the extra pre-tax draws', () => {
    // dip's final search crowns a stop five years out (measured 2026-12-07); the table base reads only that offset.
    const { plan, without, at } = crossingOf(seed('dip'), 5)
    const start = plan.meta.startCalendarYear
    for (const year of [2031, 2032, 2033]) {
      const p = plan.rows.find((r) => start + r.t === year)!
      const w = without.rows.find((r) => r.t === p.t)!
      const words = at('marketplace', year).readout.crossing
      expect(words, `${year}`).toBe(`Your plan’s conversions take ${year}’s income over that limit. Without them, it would stay under.${costWords(p, w, year)}`)
      // The trace (the register entry's "unexplained, trace first"): nothing counts twice.
      const draws = (r: LedgerYearRow) => r.draw.pretax + r.draw.roth + r.draw.taxable
      expect(draws(p) - draws(w)).toBeCloseTo(p.taxPaid - w.taxPaid + p.premiums.acaNet - w.premiums.acaNet, 0)
      expect(p.acaIncome! - w.acaIncome!).toBeCloseTo(p.conversion + p.draw.pretax - w.draw.pretax, 0)
      // The footprint is about twice the conversion, so taking the conversion off the income is far off.
      expect(p.acaIncome! - w.acaIncome!).toBeGreaterThan(1.8 * p.conversion)
    }
  })

  it('the income chart says the Social Security cut its benefit counts, and nothing with none', () => {
    const at = (cutLine: string | null) => {
      const v = calibrationView({ chart: 'pieces', year: null, plan: rowsOf(seed('homesale')), without: null, rothPlan: undefined, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false, cutLine })
      return v.kind === 'pieces' ? v.chartNotes : null
    }
    expect(at('the cut')).toContain('the cut')
    expect(at(null)).not.toContain('the cut')
  })

  it('a year past the limit without its conversions too says nothing more (over anyway is true there), and neither does a plan with no without run', () => {
    const d = seed('health')
    const { plan, without, limitOf } = crossingOf(d)
    const start = plan.meta.startCalendarYear
    const limit = limitOf(start)
    const moved = (acaIncome: number): Ready => ({ ...without, rows: without.rows.map((r) => (r.t === 0 ? { ...r, acaIncome } : r)) })
    const input: CalibrationInput = { chart: 'marketplace', year: start, plan, without: moved(limit + 1), rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false }
    const crossingWith = (over: Partial<CalibrationInput>) => {
      const v = calibrationView({ ...input, ...over })
      return v.kind === 'chart' ? v.readout.crossing : 'no chart'
    }
    expect(crossingWith({})).toBeNull()
    expect(crossingWith({ without: moved(limit) })).not.toBeNull()
    expect(crossingWith({ without: null })).toBeNull()
  })
})

describe('calibrationView: the U11 review’s fixes (gap 6’s closing review, b9-cloud-20)', () => {
  const at = (v: Extract<CalibrationView, { kind: 'chart' }>, id: string) => v.readout.lines.find((l) => l.id === id)

  it('the tooltip prints an income area rounded UP to the dollar and a line to the dollar, never the shared $10,000 step, and with no “~” (the readout prints the same figures bare: the U9 card’s (d))', () => {
    const v = viewOf(seed('health'), 'brackets')
    expect(v.areaFigure(233_658.2)).toBe('$233,659')
    expect(v.areaFigure(210_000.01)).toBe('$210,001')
    const line = v.lines[0]!
    expect(v.pointWords(2026, line.end, 232_859.4).endsWith(': $232,859')).toBe(true)
    expect(v.pointWords(2026, copy.calibrationWith, 233_658.2).endsWith(': $233,659')).toBe(true)
    const years = viewOf(seed('health'), 'brackets', { timeAxis: 'years' })
    expect(years.pointWords(2026, copy.calibrationWith, 233_658.2).endsWith(': $233,659')).toBe(true)
    expect(years.pointWords(2026, line.end, 232_859.4).endsWith(': $232,859')).toBe(true)
  })

  it('yieldSourceOf: no typed form reads the estimate, every brokerage typed reads the forms, both reads mixed', () => {
    const form = { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 400_000 }
    const h = seed('healthline')
    const typed = { ...h, enteredAccounts: h.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: form } : a)) }
    const second = h.enteredAccounts.find((a) => a.kind === 'brokerage')!
    const mixed = { ...typed, enteredAccounts: [...typed.enteredAccounts, { ...second, id: undefined, yieldForm: undefined, valueToday: 50_000 }] }
    expect([yieldSourceOf(h), yieldSourceOf(typed), yieldSourceOf(mixed)]).toEqual(['estimate', 'forms', 'mixed'])
  })

  it('a year filled to its own line a dollar or two under it (the search’s whole-dollar grain) reads "at", with the at-the-limit words', () => {
    const d = seed('health')
    const fifteen = withPlan(d, { line: 'marketplace-limit', startYearOffset: 0, years: 15 })
    const v = viewOf(fifteen, 'marketplace')
    const plan = rowsOf(fifteen)
    for (const y of v.scrubber.years) {
      const r = plan.rows.find((x) => x.t === y.t)!
      if (!(r.lineFill !== undefined && r.conversion >= 1 && r.conversion < r.start.pretax - r.rmd - 0.01)) continue
      expect(at(viewOf(fifteen, 'marketplace', { year: y.year }), 'marketplace-limit')?.state, `${y.year}`).toBe('at')
    }
  })

  it('healthline under bracket-fill: every line year below the pre-tax cap fills to the marketplace limit and says "up to" it (the bracket-fill rail entry’s K1, fixed in the engine)', () => {
    // The rail now counts the gain the taxable draw after the fill realizes, so the search fills each line year to the
    // limit; before the fix it stopped $2,041 to $14,103 short and the page said "stops short of" it (b9-cloud-23's
    // stopgap, retired with the fix).
    const d: ScenarioDraft = { ...seed('healthline'), drawdownPolicy: 'bracket-fill' }
    const plan = rowsOf(d)
    // The limit each year reads, from the row's own coverage year: 2026's $84,600; from 2027, 4 × $21,640 ÷ 1.0241.
    const limitOf = (t: number) => (t === 0 ? 84_600 : (4 * 21_640) / 1.0241)
    const lineYears = plan.rows.filter((r) => r.lineFill?.kind === 'marketplace-limit' && r.conversion >= 1 && r.conversion < r.start.pretax - r.rmd - 0.01)
    expect(lineYears.length, '[non-vacuity] the plan has line years below the pre-tax cap').toBeGreaterThan(2)
    for (const r of lineYears) {
      const year = d.startCalendarYear + r.t
      expect(r.acaIncome!, `${year}: at or under the limit`).toBeLessThanOrEqual(limitOf(r.t))
      expect(limitOf(r.t) - r.acaIncome!, `${year}: filled to the limit, inside the whole-dollar grain`).toBeLessThan(3)
      expect(viewOf(d, 'marketplace', { year }).readout.conversion, `${year}`).toBe(
        slots.calibrationConvertsToLine(year, formatActionableDollar(r.conversion), copy.conversionLineMarketplaceLimit),
      )
    }
  })

  it('health filling to the 22% top for ten years: a year stopped by the pre-tax money left never says "up to" the top', () => {
    const d = withPlan(seed('health'), { line: 'bracket-22', startYearOffset: 0, years: 10 })
    const plan = rowsOf(d)
    const capped = plan.rows.filter((r) => r.lineFill !== undefined && r.conversion >= 1 && r.conversion >= r.start.pretax - r.rmd - 0.01)
    expect(capped.length).toBeGreaterThan(0)
    for (const r of capped) {
      const year = d.startCalendarYear + r.t
      const v = viewOf(d, 'brackets', { year })
      expect(v.readout.conversion).toBe(slots.calibrationConvertsAllLeft(year, formatActionableDollar(r.conversion), copy.conversionLineBracket22, r.rmd >= 1))
      // And the year really sits under its top, so "up to" it would have been false.
      expect(at(v, 'bracket-22')?.state).toBe('under')
    }
    // Giving from an IRA past the required withdrawal comes out before the conversion, so a year that converts the rest still
    // converts all that is left (made up: $5,000 given, $2,000 of it met the withdrawal).
    const cap = capped[0]!
    const year = d.startCalendarYear + cap.t
    const gave = { ...cap, conversion: cap.conversion - 3_000, iraGift: { total: 5_000, byPerson: [5_000, 0], towardRequired: 2_000 } }
    const saidOf = (row: LedgerYearRow) => viewOf(d, 'brackets', { year, plan: { ...plan, rows: plan.rows.map((r) => (r.t === cap.t ? row : r)) } }).readout.conversion
    expect(saidOf(gave)).toMatch(/all that is left in your pre-tax accounts after the year’s (required withdrawal and )?giving\./)
    expect(saidOf({ ...gave, conversion: gave.conversion - 100 }), 'short of it, the search reached its line').toContain('up to')
    // A year the search stopped at the top keeps "up to".
    const full = plan.rows.find((r) => r.lineFill !== undefined && r.conversion >= 1 && r.conversion < r.start.pretax - r.rmd - 1)!
    expect(viewOf(d, 'brackets', { year: d.startCalendarYear + full.t }).readout.conversion).toContain(`up to ${copy.conversionLineBracket22}`)
  })

  it('healthline 2026 on the brackets chart: the marketplace limit it sits at is said, with no gap, beside the 12% top’s room', () => {
    const v = viewOf(seed('healthline'), 'brackets')
    expect(at(v, 'bracket-12')?.state).toBe('under')
    const m = at(v, 'marketplace-limit')
    expect(m?.state).toBe('at')
    expect(m?.words).toBe(slots.calibrationMarketplaceOffChart('84,600', null))
    // On the Medicare chart too, in a year priced on the marketplace.
    const med = viewOf(seed('healthline'), 'medicare')
    expect(at(med, 'marketplace-limit')?.state).toBe('at')
  })

  it('healthss 2026 (an amount plan, under the limit): the brackets readout names the limit’s gap, floored, then the guard once (the register’s Tier 1 *Calibration’s readout across its charts…*, (2))', () => {
    // The gap the run leaves: the limit less the year's own income for the marketplace, $561 (a bare "under" read the
    // same as $50,000 beside "About $65,000 under the top of the 12% tax bracket").
    const r = rowsOf(seed('healthss')).rows[0]!
    const gap = 84_600 - r.acaIncome!
    expect(gap, 'premise: the year sits a few hundred dollars under the limit').toBeGreaterThan(500)
    expect(gap).toBeLessThan(600)
    const v = viewOf(seed('healthss'), 'brackets')
    expect(at(v, 'bracket-12')?.words).toBe(slots.calibrationUnder(usd(Math.round(topOf(r.filing, 12, 2026)) - printedIncome(r.bracketIncome)), copy.conversionLineBracket12, usd(topOf(r.filing, 12, 2026))))
    const m = at(v, 'marketplace-limit')
    expect(m?.state).toBe('under')
    expect(m?.words).toBe(`${slots.calibrationMarketplaceOffChart('84,600', '500')} ${copy.calibrationGapGuard}`)
    expect(v.readout.lines.map((l) => l.words).join(' ').split(copy.calibrationGapGuard)).toHaveLength(2)
  })

  it('surplus converting $130,000 a year: the brackets chart names the first Medicare line’s aim $600 away beside the 22% top’s $26,000, read as the Medicare chart reads it (the register’s Tier 1, (1))', () => {
    const d = withPlan(seed('surplus'), { annualAmountReal: 130_000, startYearOffset: 0, years: 5 })
    const v = viewOf(d, 'brackets')
    expect(v.heading).toMatch(/^2026/)
    const r0 = rowsOf(d).rows[0]!
    expect(at(v, 'bracket-22')?.words).toMatch(new RegExp(`^\\$${usd(Math.round(topOf(r0.filing, 22, 2026)) - printedIncome(r0.bracketIncome))} under the top of the 22% tax bracket`))
    const twin = at(v, 'medicare-1')
    expect(twin?.state).toBe('under')
    expect(twin?.words).toBe(
      `${slots.calibrationMedicareOffChart('600', null, copy.conversionLineMedicare1, '224,000', '230,000', 2028, true)} ${copy.calibrationGapGuard}`,
    )
    // The Medicare chart's own line for the year reads the same state against the same aim (one reading), and carries no
    // twin. Its gap prints to the dollar, since that chart prints the income it counts from; the twin's stays floored.
    const med = viewOf(d, 'medicare')
    expect(at(med, 'medicare-1')?.words).toMatch(
      new RegExp(`^\\$${usd(224_000 - printedIncome(r0.irmaaIncome!))} under \\$224,000, a year’s price rise below the first Medicare surcharge line \\(\\$230,000\\)\\.`),
    )
    expect(med.readout.lines.filter((l) => l.id === 'medicare-1')).toHaveLength(1)
    // A year whose bill the run does not price names no Medicare line: `health` 2026 (both under 63).
    expect(viewOf(seed('health'), 'brackets').readout.lines.some((l) => l.id.startsWith('medicare-'))).toBe(false)
  })

  it('a year filled to its first Medicare line reads "at" its aim on the brackets chart too, with no gap and no guard', () => {
    const v = viewOf(withPlan(seed('surplus'), { line: 'medicare-1', startYearOffset: 0, years: 5 }), 'brackets')
    const twin = at(v, 'medicare-1')
    expect(twin?.state).toBe('at')
    expect(twin?.words).toBe(slots.calibrationMedicareOffChart(null, null, copy.conversionLineMedicare1, '224,000', '230,000', 2028, true))
    expect(v.readout.lines.some((l) => l.words.includes(copy.calibrationGapGuard))).toBe(false)
  })

  it('healthgap on taxable-first filling to the limit for eight years, 2039: a year that converts nothing, taken past the limit by the earlier conversions, names them and the cost (the register’s Tier 1, (3))', () => {
    const d = { ...withPlan(seed('healthgap'), { line: 'marketplace-limit', startYearOffset: 0, years: 8 }), drawdownPolicy: 'taxable-first' } as ScenarioDraft
    const plan = rowsOf(d)
    const bare = rowsOf(withoutRoth(d))
    const t = 2039 - plan.meta.startCalendarYear
    const r = plan.rows.find((x) => x.t === t)!
    const w = bare.rows.find((x) => x.t === t)!
    // The premise from the two runs: no conversion this year, over the limit with the plan, under it without.
    const limit = 84_523
    expect(r.conversion).toBeLessThan(1)
    expect(r.acaIncome!).toBeGreaterThan(limit + 1)
    expect(w.acaIncome!).toBeLessThan(limit)
    const cost = formatCeilingDollar(r.taxPaid - w.taxPaid + (r.premiums.acaNet - w.premiums.acaNet))
    const discount = formatCeilingDollar(r.premiums.acaNet - w.premiums.acaNet)
    const m = viewOf(d, 'marketplace', { year: 2039 })
    expect(m.readout.conversion).toBe(slots.calibrationConvertsNothing(2039))
    expect(m.readout.crossing).toBe(slots.calibrationMarketplaceCrossing(2039, null, cost, discount, true))
    // $7,700 before 2026-12-24. By hand: the one still under 65 is 52 on January 1, 2039, priced off 60 and 39 in 2026: 1.952 ÷
    // (2.714 + 1.262) of the benchmark, 0.4909, where the age reached gave 2.040 ÷ (2.810 + 1.278), 0.4990.
    expect(m.readout.crossing).toMatch(/^Your plan’s earlier conversions take 2039’s income over that limit\. Without them, it would stay under\. So in 2039 they cost about \$18,000: the year’s whole discount, about \$7,500, plus more income tax\.$/)
    expect(viewOf(d, 'brackets', { year: 2039 }).readout.crossing).toBe(slots.calibrationMarketplaceCrossing(2039, '84,523', cost, discount, true))
  })

  it('U11 round 3: health 2028 (a billed year, no plan) keeps the guard on its marketplace gap on both charts, where a Medicare line follows', () => {
    const d = withoutRoth(seed('health'))
    for (const chart of ['marketplace', 'brackets'] as const) {
      const v = viewOf(d, chart, { year: 2028 })
      const m = at(v, 'marketplace-limit')
      expect(m?.state, chart).toBe('under')
      expect(m?.words.endsWith(copy.calibrationGapGuard), chart).toBe(true)
      expect(v.readout.lines.some((l) => l.id.startsWith('medicare-')), `${chart}: premise, a Medicare line follows`).toBe(true)
    }
  })

  it('U11 round 3: a year past the first Medicare aim names its income for Medicare on the brackets chart ($414 under the line: healthss on pre-tax-first converting $127,300)', () => {
    const d = { ...withPlan(seed('healthss'), { annualAmountReal: 127_300, startYearOffset: 0, years: 5 }), drawdownPolicy: 'pre-tax-first' } as ScenarioDraft
    const r = rowsOf(d).rows.find((x) => x.t === 2030 - 2026)!
    const twin = at(viewOf(d, 'brackets', { year: 2030 }), 'medicare-1')
    expect(twin?.state).toBe('past-aim')
    const income = Math.ceil(Math.round(r.irmaaIncome! * 100) / 100).toLocaleString('en-US') // the page's grain: up to the dollar
    expect(twin?.words).toMatch(new RegExp(`^If income for Medicare goes over the first Medicare surcharge line \\(\\$[\\d,]+\\), the 2032 bill carries a surcharge\\. That line is a forecast, so B9 measures from (\\$[\\d,]+), a year’s price rise below it\\. Income for Medicare \\(\\$${income}\\) is over \\1 this year, but still under the line\\.$`))
  })

  it('U11 round 3: a year whose discount is $0 either way names no crossing (healthgap 2030 to 2033 on its own plan)', () => {
    const d = seed('healthgap')
    const plan = rowsOf(d)
    const bare = rowsOf(withoutRoth(d))
    for (const year of [2030, 2031, 2032, 2033]) {
      const t = year - plan.meta.startCalendarYear
      const r = plan.rows.find((x) => x.t === t)!
      const w = bare.rows.find((x) => x.t === t)!
      expect(r.premiums.acaNet - w.premiums.acaNet, `${year}: premise, no discount lost`).toBeLessThan(1)
      expect(viewOf(d, 'marketplace', { year }).readout.crossing, `${year}`).toBeNull()
    }
  })

  it('the guard is said once per readout, after the gap under the limit where one is named (else the last gap under an aim), on every chart and year of a household priced on both', () => {
    const d = withoutRoth(seed('healthgap'))
    let both = 0
    for (const chart of ['brackets', 'marketplace', 'medicare'] as const) {
      const v = viewOf(d, chart)
      for (const y of v.scrubber.years) {
        const lines = viewOf(d, chart, { year: y.year }).readout.lines
        const cliffGaps = lines.flatMap((l, i) => (l.state === 'under' && (l.id === 'marketplace-limit' || l.id.startsWith('medicare-')) ? [i] : []))
        const marketplace = lines.findIndex((l) => l.state === 'under' && l.id === 'marketplace-limit')
        const guarded = lines.flatMap((l, i) => (l.words.includes(copy.calibrationGapGuard) ? [i] : []))
        // U11 round 3: the gap under the limit (the cliff a reader can reach) carries it wherever it is named.
        expect(guarded, `${chart} ${y.year}`).toEqual(cliffGaps.length === 0 ? [] : [marketplace !== -1 ? marketplace : cliffGaps.at(-1)!])
        if (cliffGaps.length >= 2) both += 1
      }
    }
    expect(both, 'premise: some readout names a gap under the limit AND under a Medicare aim').toBeGreaterThan(0)
  })

  it('a gap under the marketplace limit or a Medicare aim carries, in its own sentence, that it is income and converting it can cross', () => {
    const noPlan = withoutRoth(seed('health'))
    const m = viewOf(noPlan, 'marketplace')
    expect(at(m, 'marketplace-limit')?.state).toBe('under')
    const gap = usd(84_600 - printedIncome(rowsOf(noPlan).rows[0]!.acaIncome!))
    expect(at(m, 'marketplace-limit')?.words).toMatch(
      new RegExp(`^\\$${gap} under the income limit for the marketplace discount \\(\\$84,600\\)\\. That is income, not an amount to convert. .+ converting even part of that gap can put the year over\\.$`),
    )
    const med = viewOf(seed('health'), 'medicare')
    const under = med.readout.lines.find((l) => l.state === 'under' && l.id.startsWith('medicare-'))!
    expect(under.words).toContain('That is income, not an amount to convert')
  })

  it('the Medicare gap counts from the published line’s last safe dollar, never from the line itself (an independent aim)', () => {
    const d = seed('health')
    const plan = rowsOf(d)
    const v = viewOf(d, 'medicare')
    const checked = v.scrubber.years.flatMap((y) => {
      const r = plan.rows.find((x) => x.t === y.t)!
      const line = at(viewOf(d, 'medicare', { year: y.year }), 'medicare-1')
      if (line?.state !== 'under') return []
      // The aim from the schedule's printed line for the year's filing (tier 1 surcharges only ABOVE it, so its last
      // safe dollar is the line itself), capped by the grown line: the published-line ruling, read off the table.
      const sched = irmaaScheduleAsCompared(irmaa.value, y.year, 0)
      const printed = r.filing === 'mfj' ? sched.publishedLines[0]!.mfjMagiThreshold : sched.publishedLines[0]!.singleMagiThreshold
      const aim = Math.min(printed, medicareLineValue('medicare-1', sched, r.filing))
      expect(line.words.startsWith(`$${usd(Math.round(aim) - printedIncome(r.irmaaIncome!))} under`), `${y.year}: ${line.words}`).toBe(true)
      return [y.year]
    })
    expect(checked.length).toBeGreaterThan(5)
  })

  it('healthline: every marketplace year prints its own coverage year’s limit (2026’s from the 2025 guidelines, later years’ from 2026’s, deflated)', () => {
    const d = seed('healthline')
    const v = viewOf(d, 'marketplace')
    expect(v.scrubber.years.length).toBe(6)
    for (const y of v.scrubber.years) {
      const words = at(viewOf(d, 'marketplace', { year: y.year }), 'marketplace-limit')!.words
      // Four times the two-person guideline (HHS: $21,150 for coverage 2026; $21,640 from coverage 2027, in 2026's
      // dollars at the engine's 2027 price level of 1.0241).
      const expected = y.year === 2026 ? 84_600 : Math.round((4 * 21_640) / 1.0241)
      expect(words, `${y.year}`).toContain(`($${expected.toLocaleString('en-US')})`)
    }
  })

  it('council wf_02dc59f7-de3: healthline’s year at the limit names its estimated brokerage payout, and the chart says the fill assumes income known to the dollar', () => {
    const d = seed('healthline')
    const y0 = rowsOf(d).rows[0]!.taxableYield!
    expect(Math.round((y0.ordinary + y0.qualified + y0.capitalGainDistributions + y0.taxFree) / 100) * 100).toBe(20_400)
    const v = viewOf(d, 'marketplace')
    expect(at(v, 'marketplace-limit')?.words).toBe(slots.calibrationAtMarketplace(copy.conversionLineMarketplaceLimit, '84,600', 2026, '20,400', 'estimate'))
    expect(v.chartNotes).toContain(copy.calibrationMarketplaceFillNote)
    // A plan with no year at the limit carries no such note.
    expect(viewOf(withoutRoth(seed('health')), 'marketplace').chartNotes).not.toContain(copy.calibrationMarketplaceFillNote)
  })

  it('mid-refigure: a without run from another answer waits, and rows from another answer than the plan’s name no conversion and no crossing', () => {
    const d = seed('dip')
    const plan = rowsOf(d, 5)
    const without = rowsOf(withoutRoth(d), 5)
    const base: CalibrationInput = { chart: 'marketplace', year: 2031, plan, without, rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false, answerKey: 'k' }
    const now = calibrationView(base)
    expect(now.kind === 'chart' && now.readout.crossing).toBeTruthy()
    expect(calibrationView({ ...base, without: { ...without, answerKey: 'old' } }).kind).toBe('waiting')
    const stale = calibrationView({ ...base, answerKey: 'next' })
    expect(stale.kind === 'chart' && [stale.readout.conversion, stale.readout.crossing]).toEqual([null, null])
  })
})

describe('calibrationView: the first year one of them is on their own (the Tier 2 Calibration leftovers, (a))', () => {
  it('health: where the chart draws both sides of the first death, a note says whose lifespan ends, when, and why the lines step down', () => {
    const d = seed('health')
    const plan = rowsOf(d)
    // The oracle: the table's own lifespans (`lastAge`, from the run's death years), never the composer's row scan.
    const [alex, sam] = plan.meta.people
    expect([alex!.mid, sam!.mid]).toEqual(['Alex', 'Sam'])
    const alexLast = plan.meta.startCalendarYear + (alex!.lastAge - alex!.currentAge)
    expect(alexLast < plan.meta.startCalendarYear + (sam!.lastAge - sam!.currentAge), 'Alex’s lifespan ends first in the steady future').toBe(true)
    const lead = `In the steady market, with its middle lifespans, Alex lives through ${alexLast}, at ${alex!.lastAge}. From ${alexLast + 1} Sam is on their own, and`
    expect(viewOf(d, 'brackets').chartNotes, 'brackets').toContain(`${lead} the bracket tops here are one person’s. They are lower than a couple’s, so it takes less income to reach them.`)
    expect(viewOf(d, 'medicare').chartNotes, 'medicare').toContain(`${lead} the surcharge lines here are one person’s. They are lower than a couple’s, so it takes less income to reach them.`)
    // Its death-year half (the register's Tier 2 *Three "middle" end balances…*, b9-41): Alex's year here is the middle of
    // Alex's own lifespan, and the many futures lose one of the two sooner: their halfway year, right after the lead.
    const notes = viewOf(d, 'brackets').chartNotes
    const halfway = plan.meta.firstDeathHalfway!
    expect(halfway, 'the halfway year comes before the first year alone here').toBeLessThan(alexLast + 1)
    const middle = slots.calibrationOnTheirOwnMiddle(alex!, halfway, alex!.currentAge + (halfway - plan.meta.startCalendarYear))
    expect(middle).toBe(`Alex’s year here is the middle of Alex’s own lifespan. One of you usually passes sooner: by ${halfway}, when Alex is ${alex!.currentAge + (halfway - plan.meta.startCalendarYear)}, in more than half of the futures.`)
    expect(notes.indexOf(middle), 'right after the lead').toBe(notes.findIndex((n) => n.startsWith(lead)) + 1)
    // The witness, off the many futures' own sampled paths (the health readout, another engine surface): Health Care's
    // one-left year counts the LIVING futures on Medicare, so it can only fall at or after the halfway year (exactly one
    // living plus both gone is at least exactly one living over at least one living): 2048 against 2047 on `health`, the
    // futures where both are gone (about one in ten at 82 and 80) holding Health Care's count back a year. Both pages'
    // "more than half … by" claims then hold together, and both come before the steady future's first year alone.
    const wire = runEngine(buildSpineParams(d)!, d.seed!, { healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('[test setup] health: no readout')
    const oneLeft = medicareOneLeftYear(chartableYears(wire.healthReadout, Array.from(wire.depletionYears)))!
    const hcYear = d.startCalendarYear + oneLeft.yearsFromNow - 1
    expect(hcYear, 'Health Care’s one-left year, off the sampled paths, never before the halfway year').toBeGreaterThanOrEqual(halfway)
    expect(hcYear, 'and before the steady future’s first year alone').toBeLessThan(alexLast + 1)
    // And the lines it explains do step down that year (the 12% top is a single filer's from then).
    const twelve = viewOf(d, 'brackets').lines.find((l) => l.id === 'bracket-12')!.points
    const at = twelve.findIndex((p) => p.year === alexLast + 1)
    expect(twelve[at]!.value).toBeLessThan(twelve[at - 1]!.value)
  })

  it('each chart defines its own income, first among its notes (the Tier 2 Calibration leftovers’ (e))', () => {
    expect(viewOf(seed('health'), 'brackets').chartNotes[0]).toBe(copy.calibrationBracketsNote)
    expect(viewOf(seed('health'), 'medicare').chartNotes[0]).toBe(copy.calibrationMedicareIncomeNote)
    expect(viewOf(seed('health'), 'marketplace').chartNotes[0]).toBe(copy.calibrationMarketplaceIncomeNote)
  })

  it('the bracket note says the tops fall every year after 2027, the newest printed tables: on a plan built in 2026 they step up into 2027 first', () => {
    expect(copy.calibrationBracketsNote).toContain('In today’s dollars, each bracket’s top falls a little every year after 2027.')
    const twelve = viewOf(seed('health'), 'brackets').lines.find((l) => l.id === 'bracket-12')!
    const top = (year: number): number => twelve.points[year - 2026]!.value
    // By hand, a couple's 12% top in 2026's dollars: 100,800 printed; 104,050 ÷ 1.0241 = 101,601.41; then × 0.9972 a year.
    expect(top(2026)).toBe(100_800)
    expect(top(2027)).toBeCloseTo(104_050 / 1.0241, 6)
    expect(top(2028)).toBeCloseTo((104_050 / 1.0241) * 0.9972, 6)
    expect(top(2029)).toBeCloseTo((104_050 / 1.0241) * 0.9972 ** 2, 6)
    expect(top(2027), 'up first, so "every year" alone would be false').toBeGreaterThan(top(2026))
  })

  it('no note where the chart’s years never reach the first death (the marketplace years end at 65)', () => {
    const v = viewOf(seed('health'), 'marketplace')
    expect(v.chartNotes.filter((n) => n.includes('middle lifespans'))).toEqual([])
  })
})

describe('calibrationView: a year with no taxable income (the U11 cold read, B27)', () => {
  it('budgetguardrails: on a year whose taxable income prints $0 the bracket is unused, said once with its top, never "$24,800 under … ($24,800)"; a year with income keeps its gap', () => {
    const d = seed('budgetguardrails')
    const plan = rowsOf(d)
    const zero = plan.rows.find((r) => printedIncome(r.bracketIncome) === 0)
    if (zero === undefined) throw new Error('[test setup] a year whose taxable income prints $0')
    const year = plan.meta.startCalendarYear + zero.t
    const v = viewOf(d, 'brackets', { year })
    expect(v.readout.income).toBe(slots.calibrationIncomeBrackets(year, '0'))
    const ten = v.readout.lines.find((l) => l.id === 'bracket-10')
    expect(ten?.words).toBe(slots.calibrationBracketUnused(10, usd(printedTop(zero.filing, 10, year))))
    expect(ten?.words).toBe(`None of the 10% tax bracket is used (its top is $${usd(printedTop(zero.filing, 10, year))}).`)
    expect(dollarsIn(ten!.words), 'the top said once').toEqual([printedTop(zero.filing, 10, year)])
    // A year with income under the 10% top keeps its gap, where the plan has one.
    const paid = plan.rows.find((r) => printedIncome(r.bracketIncome) > 0 && printedIncome(r.bracketIncome) < topOf(r.filing, 10, plan.meta.startCalendarYear + r.t))
    if (paid !== undefined) {
      const top = printedTop(paid.filing, 10, plan.meta.startCalendarYear + paid.t)
      const w = viewOf(d, 'brackets', { year: plan.meta.startCalendarYear + paid.t }).readout.lines.find((l) => l.id === 'bracket-10')
      expect(w?.words).toBe(slots.calibrationUnder(usd(top - printedIncome(paid.bracketIncome)), copy.conversionLineBracket10, usd(top)))
    }
  })
})

describe('tax by year: what makes up the income, and the income against the gains rates', () => {
  const at = (plan: Ready, chart: CalibrationChart, year: number | null = null, ownHsaDeposits = false) =>
    calibrationView({ chart, year, plan, without: null, rothPlan: undefined, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false, ownHsaDeposits })
  const pieces = (plan: Ready, year: number | null = null) => {
    const v = at(plan, 'pieces', year)
    if (v.kind !== 'pieces') throw new Error(v.kind)
    return v
  }

  it('every year: the printed pieces add up to the income before deductions, and what is left is the taxable income the engine taxed', () => {
    for (const plan of [rowsOf(seed('healthnc')), rowsOf(seed('inherited')), rowsOf(seed('datenc'), 4)])
      for (const r of plan.rows) {
        const v = pieces(plan, plan.meta.startCalendarYear + r.t)
        const p = r.taxParts!
        const sum = v.pieces.reduce((s, x) => s + dollarsIn(x.amount)[0]!, 0)
        expect(sum, `t=${r.t}`).toBe(dollarsIn(v.total)[0])
        expect(Math.abs(sum - p.agi), `t=${r.t}`).toBeLessThan(5) // each piece rounds to the dollar
        expect(Math.abs(dollarsIn(v.taxable)[0]! - (p.ordinaryTaxable + p.gainTaxable)), `t=${r.t}`).toBeLessThan(6)
      }
    const working = pieces(rowsOf(seed('datenc'), 4))
    expect(working.sources.map((s) => s.id)).toContain('pay')
    expect(working.sources.every((s) => s.points.some((x) => x.value > 0)), 'a piece no year has is left out').toBe(true)
  })

  it('past losses: a row of their own in parentheses, only in a year that takes some off other income; the total and the taxable income stay the engine’s', () => {
    const d = seed('healthnc')
    const plan = rowsOf({ ...d, lossCarryover: { amount: 40_000, year: d.startCalendarYear } })
    const seen = new Set<boolean>()
    for (const r of plan.rows) {
      const v = pieces(plan, plan.meta.startCalendarYear + r.t)
      const p = r.taxParts!
      const loss = v.pieces.find((x) => x.id === 'past-losses')
      const other = Math.round(p.capitalLoss?.other ?? 0)
      expect(loss, `t=${r.t}`).toEqual(other === 0 ? undefined : { id: 'past-losses', name: copy.calibrationPiecesPastLosses, amount: `($${usd(other)})` })
      seen.add(loss !== undefined)
      const sum = v.pieces.reduce((s, x) => s + (x.id === 'past-losses' ? -1 : 1) * dollarsIn(x.amount)[0]!, 0)
      expect(sum, `t=${r.t}`).toBe(dollarsIn(v.total)[0])
      expect(Math.abs(sum - p.agi), `t=${r.t}`).toBeLessThan(5)
      expect(Math.abs(dollarsIn(v.taxable)[0]! - (p.ordinaryTaxable + p.gainTaxable)), `t=${r.t}`).toBeLessThan(6)
    }
    expect(seen, 'years with the row and years without').toEqual(new Set([true, false]))
    // A column stacks the other income whole, so it stands above the year's income by the row and never by more than the
    // limit the note names; the lines' charts say theirs is already off.
    expect(pieces(plan).chartNotes).toContain('In a year that uses past losses, a column can be up to $3,000 taller than that year’s income.')
    const { sources } = pieces(plan)
    plan.rows.forEach((r, i) => {
      if (r.ranOut) return
      const column = sources.reduce((s, src) => s + src.points[i]!.value, 0)
      expect(column - r.taxParts!.agi, `t=${r.t}`).toBeCloseTo(r.taxParts!.capitalLoss?.other ?? 0, 4)
      expect(column - r.taxParts!.agi, `t=${r.t}`).toBeLessThan(3_000.01)
    })
    expect(pieces(plan).sources.map((s) => s.id)).not.toContain('past-losses')
    for (const chart of ['brackets', 'gains', 'medicare'] as const) {
      expect(notesOf(at(plan, chart)), chart).toContain(copy.calibrationPastLossesNote)
      expect(notesOf(at(rowsOf(d), chart)), chart).not.toContain(copy.calibrationPastLossesNote)
    }
    for (const n of pieces(rowsOf(d)).chartNotes) expect(n).not.toMatch(/past losses/i)
  })

  it('past losses over the rest of a year’s income: the total goes under $0, no deduction is used, and nothing is taxable', () => {
    const plan = rowsOf(seed('healthnc'))
    const r = plan.rows[0]!
    const bare = { ...r, conversion: 0, otherIncomeByPerson: [], taxParts: { ...r.taxParts!, pretaxTaxed: 0, interest: 400, qualifiedDividends: 0, gain: 0, socialSecurityTaxed: 0, agi: -2_500, ordinaryTaxable: 0, gainTaxable: 0, capitalLoss: { gains: 0, other: 2_900, kept: 0, left: 21_000 } } }
    const v = pieces({ ...plan, rows: [bare, ...plan.rows.slice(1)] })
    expect([v.total, v.deduction, v.taxable]).toEqual(['($2,500)', '$0', '$0'])
  })

  /** Line 15 of the 1040 as the Details tab prints it. */
  const lineFifteen = (plan: Ready, year: number): number => {
    const v = form1040View({ year, plan, stateClause: null })
    if (v.kind !== 'form') throw new Error(v.kind)
    return dollarsIn(v.sections.flatMap((s) => s.lines).find((l) => l.line === '15')!.amount!)[0]!
  }

  it('one taxable income, one figure: the gains chart’s sentence, hover, spoken point and gaps read the 1040’s line 15 in every year, as the income chart does; over, at or under stays the engine’s', () => {
    let apart = 0
    for (const plan of [rowsOf(seed('health')), rowsOf(seed('datemixed'), 10, 'floor'), rowsOf(seed('healthnc'))])
      for (const r of plan.rows) {
        const year = plan.meta.startCalendarYear + r.t
        const who = `${year}`
        const v = at(plan, 'gains', year)
        if (v.kind !== 'chart') throw new Error(v.kind)
        const line15 = lineFifteen(plan, year)
        const engine = r.taxParts!.ordinaryTaxable + r.taxParts!.gainTaxable
        if (printedIncome(engine) !== line15) apart += 1
        expect(dollarsIn(v.readout.income)[0], who).toBe(line15)
        const point = v.areas[0].points.find((p) => p.year === year)!.value
        expect(v.areaFigure(point), who).toBe(`$${usd(line15)}`)
        expect(dollarsIn(v.pointWords(year + v.axisOffset, v.areas[0].name, point)), who).toEqual([line15])
        expect(dollarsIn(pieces(plan, year).taxable)[0], who).toBe(line15)
        for (const l of v.readout.lines) {
          const top = capitalGainsBandsFor(r.filing, year, 0)[l.id === 'gains-0' ? 0 : 1]!.upTo!
          expect(l.state, who).toBe(engine > top + 0.005 ? 'over' : top - engine < 1 ? 'at' : 'under')
          const [gap, printed] = dollarsIn(l.words)
          if (l.state === 'over') expect(printed! + gap!, who).toBe(line15)
          if (l.state === 'under' && line15 > 0) expect(printed! - gap!, who).toBe(line15)
        }
      }
    expect(apart, 'years where the engine’s figure rounded up is another dollar').toBeGreaterThan(5)
  })

  it('the income chart’s two blues part by pattern: gains are checked, Social Security and pay are its only solid parts, and no two others share a pattern', () => {
    const drawn = [rowsOf(seed('healthnc')), rowsOf(seed('inherited')), rowsOf(seed('datenc'), 4)].flatMap((plan) => pieces(plan).sources)
    const patternOf = new Map(drawn.map((s) => [s.id, s.pattern]))
    expect(patternOf.get('gains')).toBe('checks')
    expect([...patternOf].filter(([, p]) => p === 'solid').map(([id]) => id).sort()).toEqual(['pay', 'social-security'])
    const patterned = [...patternOf.values()].filter((p) => p !== 'solid')
    expect(new Set(patterned).size).toBe(patterned.length)
  })

  it('the age axis runs past the first person’s last year: the income chart says so, and never on the years axis or where they outlive the chart', () => {
    const plan = rowsOf(seed('health'))
    const [alex, sam] = plan.meta.people
    const past = slots.taxYearAxisPast(alex!, plan.meta.startCalendarYear + alex!.lastAge - alex!.currentAge, alex!.lastAge)
    expect(alex!.lastAge - alex!.currentAge).toBeLessThan(sam!.lastAge - sam!.currentAge)
    expect(pieces(plan).chartNotes).toContain(past)
    const years = calibrationView({ chart: 'pieces', year: null, plan, without: null, rothPlan: undefined, enhancedSubsidies: false, timeAxis: 'years', trayRoth: false })
    expect(notesOf(years)).not.toContain(past)
    expect(notesOf(at(rowsOf(seed('datemixed'), 10, 'floor'), 'pieces')).some((n) => n.includes('would be'))).toBe(false)
  })

  it('the gains chart reads the whole taxable income against the year’s own tops, and is absent with no taxable gain in any year', () => {
    const plan = rowsOf(seed('homesale'))
    const sold = plan.rows.find((r) => (r.homeSaleTaxedGain ?? 0) > 0)!
    const year = plan.meta.startCalendarYear + sold.t
    const v = at(plan, 'gains', year)
    if (v.kind !== 'chart') throw new Error(v.kind)
    const income = sold.taxParts!.ordinaryTaxable + sold.taxParts!.gainTaxable
    const shown = lineFifteen(plan, year)
    expect(Math.abs(shown - income)).toBeLessThan(6) // each piece rounds to the dollar
    expect(dollarsIn(v.readout.income)[0]).toBe(shown)
    const zero = Math.ceil(Math.round(capitalGainsBandsFor(sold.filing, year, 0)[0]!.upTo! * 100) / 100)
    expect(v.readout.lines.map((l) => [l.id, l.state])).toEqual([['gains-0', 'over'], ['gains-15', 'under']])
    expect(v.readout.lines[0]!.words).toBe(slots.calibrationOver(usd(shown - zero), slots.calibrationGainsTop(0), usd(zero)))
    expect(v.areas[0].points.find((p) => p.year === year)!.value).toBe(shown)
    expect(v.lines.map((l) => l.id)).toEqual(['gains-0', 'gains-15'])
    // A plan whose income never comes near the 15% top draws the 0% top alone, on a scale its income fills.
    const modest = at(rowsOf(seed('healthnc')), 'gains')
    if (modest.kind !== 'chart') throw new Error(modest.kind)
    expect(modest.lines.map((l) => l.id)).toEqual(['gains-0'])
    expect(modest.lattice.ceiling).toBeLessThanOrEqual(150_000)
    const none = at(rowsOf(seed('failing')), 'gains')
    if (none.kind !== 'chart') throw new Error(none.kind)
    expect(none.charts.map((c) => c.id)).not.toContain('gains')
  })

  const notesOf = (v: CalibrationView): readonly string[] => {
    if (v.kind !== 'chart' && v.kind !== 'pieces') throw new Error(v.kind)
    return v.chartNotes
  }

  it('a plan dated on the essentials alone says so first on every chart it draws; a plan on its full budget on none', () => {
    const floor = rowsOf(seed('datemixed'), 10, 'floor')
    expect(floor.meta.track).toBe('floor')
    const full = rowsOf(seed('healthnc'))
    for (const [plan, says] of [[floor, true], [full, false]] as const) {
      const first = at(plan, 'brackets')
      if (first.kind !== 'chart') throw new Error(first.kind)
      expect(first.charts.length).toBeGreaterThan(2)
      for (const { id } of first.charts) {
        const v = at(plan, id)
        expect((v.kind === 'chart' || v.kind === 'pieces') && v.chart).toBe(id)
        expect(notesOf(v)[0] === copy.taxEstimateFloorTrack, id).toBe(says)
      }
    }
  })

  it('the income chart speaks of pay only where a pre-tax deposit comes off it, and of HSA deposits only where the household makes them', () => {
    const widest = seed('tablewidest')
    const working = notesOf(at(rowsOf(widest, 4), 'pieces', null, makesHsaDeposits(widest)))
    expect(working).toEqual(expect.arrayContaining([copy.calibrationPiecesPayNote, copy.taxEstimateHsaNote]))
    const date = seed('date')
    expect(notesOf(at(rowsOf(date, 4), 'pieces', null, makesHsaDeposits(date)))).not.toContain(copy.taxEstimateHsaNote)
    const noDeposits = rowsOf(seed('datemixed'), 4)
    expect(noDeposits.rows[0]!.payByPerson.some((x) => x > 0)).toBe(true)
    expect(notesOf(at(noDeposits, 'pieces'))).not.toContain(copy.calibrationPiecesPayNote)
    // Premiums taken before tax come off the pay too, and the same line names both.
    const plain = rowsOf(date, 4)
    const withPremiums = at({ ...plain, rows: plain.rows.map((r) => (r.workingYear !== undefined ? { ...r, pretaxPremium: 6_000 } : r)) }, 'pieces')
    expect(notesOf(withPremiums)).toContain(copy.calibrationPiecesBeforeTaxNote)
    expect(notesOf(withPremiums)).not.toContain(copy.calibrationPiecesPayNote)
    const retired = notesOf(at(rowsOf(seed('healthnc')), 'pieces'))
    for (const n of [copy.calibrationPiecesPayNote, copy.taxEstimateHsaNote]) expect(retired).not.toContain(n)
  })

  it('the Medicare chart’s income for a working year is that year’s income for tax, deposits out; HSA deposits are named where they are in it', () => {
    const deposits = rowsOf(seed('date65'), 4)
    const first = deposits.rows[0]!
    expect(first.contribution.pretax, 'the seed deposits before tax').toBeGreaterThan(0)
    expect(first.irmaaIncome! - first.taxParts!.agi - first.taxParts!.taxFreeInterest).toBeCloseTo(0, 4)
    const says = (hsa: number, own: boolean) => {
      const v = at({ ...deposits, rows: deposits.rows.map((r) => (r.workingYear !== undefined ? { ...r, contribution: { ...r.contribution, hsa } } : r)) }, 'medicare', null, own)
      expect(v.kind === 'chart' && v.chart).toBe('medicare')
      return notesOf(v).includes(copy.calibrationMedicareHsaNote)
    }
    expect([says(0, false), says(4_000, true), says(4_000, false)], 'none, their own, the employer’s alone').toEqual([false, true, false])
    // What is out of it is said right after what it is, and only where a shown working year took something off.
    const leftOut = (plan: Ready) => notesOf(at(plan, 'medicare')).includes(copy.taxEstimateDepositsNote)
    expect([leftOut(deposits), leftOut(rowsOf(seed('datemixed'), 4)), leftOut(rowsOf(seed('health')))], 'deposits, pay with nothing off it, retired').toEqual([true, false, false])
  })

  it('investment income entered for a working year: the income chart says which piece holds it', () => {
    const plan = rowsOf(seed('datenc'), 4)
    const entered: Ready = { ...plan, rows: plan.rows.map((r, i) => (i === 0 ? { ...r, taxParts: { ...r.taxParts!, enteredInvestment: 20_000, interest: 1_500 } } : r)) }
    const v = pieces(entered)
    expect(v.chartNotes).toContain(copy.calibrationPiecesEntered)
    expect(v.pieces.find((p) => p.id === 'investment')!.amount).toBe('$21,500')
    expect(pieces(rowsOf(seed('healthnc'))).chartNotes).not.toContain(copy.calibrationPiecesEntered)
  })

  it('a plan that runs out: its last year says the withdrawals are only what was left, other years don’t', () => {
    const plan = rowsOf({ ...seed('failing'), enteredAccounts: seed('failing').enteredAccounts!.map((a) => ({ ...a, valueToday: a.valueToday! * 8 })) })
    const last = plan.meta.startCalendarYear + plan.rows.at(-1)!.t
    expect(plan.rows.at(-1)!.ranOut).toBe(true)
    expect(pieces(plan, last).chartNotes).toEqual(expect.arrayContaining([copy.calibrationPiecesRanOut, slots.calibrationPiecesRunsOut(last)]))
    expect(pieces(plan).chartNotes).not.toContain(copy.calibrationPiecesRanOut)
    expect(pieces(plan).chartNotes).toContain(slots.calibrationPiecesRunsOut(last))
  })

  it('a year with no taxable income uses none of the 0% gains rate: its top is said once', () => {
    const plan = rowsOf(seed('healthnc'))
    const zero: Ready = { ...plan, rows: plan.rows.map((r, i) => (i === 0 ? { ...r, taxParts: { ...r.taxParts!, deduction: r.taxParts!.agi, ordinaryTaxable: 0, gainTaxable: 0 } } : r)) }
    const v = at(zero, 'gains')
    if (v.kind !== 'chart') throw new Error(v.kind)
    expect(v.readout.lines.map((l) => l.words)).toEqual([slots.calibrationGainsUnused('98,900')])
  })

  it('the gains chart names the 3.8% tax where some year of the plan owes it, and not elsewhere', () => {
    const plan = rowsOf(seed('healthnc'))
    const withSurtax = (surtax: number): Ready => ({ ...plan, rows: plan.rows.map((r, i) => ({ ...r, taxParts: { ...r.taxParts!, surtax: i === 3 ? surtax : 0 } })) })
    expect(notesOf(at(withSurtax(500), 'gains'))).toContain(copy.calibrationGainsSurtax)
    expect(notesOf(at(withSurtax(0), 'gains'))).not.toContain(copy.calibrationGainsSurtax)
    expect(notesOf(at(withSurtax(500), 'brackets'))).not.toContain(copy.calibrationGainsSurtax)
  })
})

describe('calibrationView: a plan whose mix shifts with age', () => {
  const PATH = { stockPct: 40, bondPct: 50, cashPct: 10, byYear: 2036 } as const

  it('the marketplace sentence says the payout moves with the mix; without a path it does not', () => {
    const plain = seed('healthline')
    const shifting: ScenarioDraft = { ...plain, mixPath: PATH }
    expect(liveMixPath(shifting)).not.toBeNull()
    expect(liveMixPath(plain)).toBeNull()
    const words = (d: ScenarioDraft) => viewOf(d, 'marketplace', { mixMoves: liveMixPath(d) !== null }).readout.lines.find((l) => l.id === 'marketplace-limit')!.words
    expect(words(shifting)).toBe(slots.calibrationAtMarketplace(copy.conversionLineMarketplaceLimit, '84,600', 2026, '20,400', 'estimate', true))
    expect(words(shifting)).toContain('B9 adjusts this as your mix changes')
    expect(words(plain)).not.toContain('as your mix changes')
  })

  it('the gains lines read the same with and without the flag, on a plan with a path', () => {
    const d: ScenarioDraft = { ...seed('health'), mixPath: PATH }
    const lines = (mixMoves: boolean) => viewOf(d, 'gains', { mixMoves }).readout.lines
    expect(lines(true).length).toBeGreaterThan(0)
    expect(lines(true).every((l) => l.id === 'gains-0' || l.id === 'gains-15')).toBe(true)
    expect(lines(true)).toEqual(lines(false))
  })
})

describe('a plan of several stretches', () => {
  const start = seed('health').startCalendarYear
  const plan = withPlan(seed('health'), { stretches: [{ line: 'bracket-22', startYearOffset: 0, years: 2 }, { annualAmountReal: 5_000, startYearOffset: 3, years: 1 }, { line: 'bracket-24', startYearOffset: 5, years: 2 }] })

  it('draws every line its stretches fill to; a year names its own stretch’s line, its own amount, or nothing between', () => {
    const at = (year: number) => viewOf(plan, 'brackets', { year })
    expect(at(start).lines.map((l) => l.id)).toEqual(expect.arrayContaining(['bracket-22', 'bracket-24']))
    expect([at(start), at(start + 3), at(start + 5)].map((v) => v.readout.lines.filter((l) => l.id === 'bracket-24').length), 'the later stretch’s line, in its own years alone').toEqual([0, 0, 1])
    expect(at(start).readout.conversion).toContain(copy.conversionLineBracket22)
    expect(at(start + 2).readout.conversion).toBe(slots.calibrationConvertsNothing(start + 2))
    expect(at(start + 3).readout.conversion).toBe(slots.calibrationConverts(start + 3, '5,000'))
    expect(at(start + 5).readout.conversion).toContain(copy.conversionLineBracket24)
  })

  it('two stretches that touch at one amount read as one long stretch on every year of every chart', () => {
    const one = withPlan(seed('health'), { annualAmountReal: 9_000, startYearOffset: 0, years: 4 })
    const two = withPlan(seed('health'), { stretches: [{ annualAmountReal: 9_000, startYearOffset: 0, years: 2 }, { annualAmountReal: 9_000, startYearOffset: 2, years: 2 }] })
    for (const chart of ['brackets', 'medicare', 'marketplace'] as const) {
      for (const year of [start, start + 2, start + 4]) expect(JSON.stringify(viewOf(two, chart, { year }))).toBe(JSON.stringify(viewOf(one, chart, { year })))
    }
  })
})
