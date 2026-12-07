import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { bracketsFor } from '@engine/taxCore'
import { irmaa } from '@engine/constants/health'
import { irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { medicareLineValue } from '@engine/magiLandscape'
import type { DateSearchOutcome, LedgerYearRow, RothConversionPlan } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy } from '../../../copy'
import { formatActionableDollar, formatCeilingDollar } from '../../../money'
import { tableRunFor } from '../../../workbench/tableRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import { calibrationView, type CalibrationChart, type CalibrationInput, type CalibrationView } from '../calibrationView'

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
function rowsOf(draft: ScenarioDraft, offsetYears?: number): Ready {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run') throw new Error(`no run: ${run.kind}`)
  const ask = run.views.steady
  if (ask.kind !== 'run') throw new Error('the steady future was refused')
  const res = simulate(ask.request.params, ask.request.seed, ask.request.options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { kind: 'ready', rows, meta: run.meta, updating: false, answerKey: 'k' }
}

const withoutRoth = (d: ScenarioDraft): ScenarioDraft => {
  const { rothConversion: _dropped, ...rest } = d
  return rest as ScenarioDraft
}

const seed = (name: keyof typeof DEV_SEEDS): ScenarioDraft => DEV_SEEDS[name]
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
  if (v.kind !== 'chart') throw new Error(`no chart: ${v.words}`)
  return v
}

const topOf = (filing: LedgerYearRow['filing'], percent: number): number => bracketsFor(filing).find((b) => Math.round(b.rate * 100) === percent)!.upTo!

describe('calibrationView: the charts and their lines (KTD10, R13)', () => {
  it('health: the bracket chart draws both areas and, judged in each year’s own frame, every line bounding its income, each named at its right end', () => {
    const d = seed('health')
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
      const tops = percents.map((p) => ({ p, top: topOf(r.filing, p) }))
      const under = tops.filter((x) => x.top < r.bracketIncome).at(-1)
      const over = tops.find((x) => x.top >= r.bracketIncome)
      if (under !== undefined) expect(drawn.has(`bracket-${under.p}` as never), `${r.t} under`).toBe(true)
      if (over !== undefined) expect(drawn.has(`bracket-${over.p}` as never), `${r.t} over`).toBe(true)
    }
    // Each line is the year's own: the 12% top halves from the year after the first death (R4).
    const twelve = v.lines.find((l) => l.id === 'bracket-12')!
    for (const [i, r] of plan.rows.entries()) expect(twelve.points[i]!.value, `${r.t}`).toBe(topOf(r.filing, 12))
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
    expect(viewOf(d, 'brackets').charts.map((c) => c.id)).toEqual(['brackets', 'medicare', 'marketplace'])
    const enhanced = viewOf({ ...d, enhancedSubsidies: true }, 'marketplace')
    expect(enhanced.charts.map((c) => c.id)).toEqual(['brackets', 'medicare'])
    expect(enhanced.chart).toBe('brackets')
    // A run whose rows price no Medicare bill (premiums.medicare 0 everywhere): the composer's own rule, on its rows.
    const plan = rowsOf(d)
    const unbilled: Ready = { ...plan, rows: plan.rows.map((r) => ({ ...r, premiums: { ...r.premiums, medicare: 0 } })) }
    const v = calibrationView({ chart: 'medicare', year: null, plan: unbilled, without: null, rothPlan: undefined, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false })
    expect(v.kind === 'chart' && v.charts.map((c) => c.id)).toEqual(['brackets', 'marketplace'])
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
      const top = topOf(r.filing, 12)
      if (twelve === undefined || twelve.state !== 'under') continue
      expect(twelve.words, `${y.year}`).toContain(`About $${formatActionableDollar(top - r.bracketIncome)} under`)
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

  it('AE7: a line year’s conversion floors ($43,612 prints about $43,000) and $612 over the first Medicare line prints about $700', () => {
    const d = withPlan(seed('health'), { line: 'bracket-22', startYearOffset: 0, years: 4 })
    const plan = rowsOf(d)
    const start = plan.meta.startCalendarYear
    const row1 = plan.rows[1]!
    expect(row1.lineFill?.kind).toBe('bracket-22')
    const medT = 2
    const line1 = medicareLineValue('medicare-1', irmaaScheduleAsCompared(irmaa.value, start + medT), plan.rows[medT]!.filing)
    const rows = plan.rows.map((r) =>
      r.t === 1 ? { ...r, conversion: 43_612 } : r.t === medT ? { ...r, irmaaIncome: line1 + 612 } : r,
    )
    const input: CalibrationInput = { chart: 'brackets', year: start + 1, plan: { ...plan, rows }, without: null, rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false }
    const v = calibrationView(input)
    expect(v.kind === 'chart' && v.readout.conversion).toBe(`In ${start + 1} your plan converts about $43,000, up to ${copy.conversionLineBracket22}.`)
    const m = calibrationView({ ...input, chart: 'medicare', year: start + medT })
    const first = m.kind === 'chart' ? m.readout.lines.find((l) => l.id === 'medicare-1') : undefined
    expect(first?.state).toBe('over')
    expect(first?.words).toMatch(/^About \$700 over the first Medicare surcharge line \(\$[\d,]+\), so a surcharge on the \d{4} bill\.$/)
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
      expect(line.words).toMatch(/^(At|Past) \$[\d,]+, a year’s price rise below the first Medicare surcharge line(, but under the line itself)? \(\$[\d,]+\)\.$/)
    }
  })

  it('healthss (the 85% band): a gap is worded as a gap in that line’s income, never an amount to add or convert', () => {
    const v = viewOf(seed('healthss'), 'brackets')
    const words = v.scrubber.years.flatMap((y) => viewOf(seed('healthss'), 'brackets', { year: y.year }).readout.lines.map((l) => l.words))
    expect(words.some((w) => w.startsWith('About $') && w.includes(' under '))).toBe(true)
    for (const w of words) expect(w).not.toMatch(/\b(add|convert|room|more)\b/i)
    expect(v.readout.income).toMatch(/^Taxable income in \d{4}: ~\$[\d,]+\.$/)
  })

  it('a fill that lands within float dust of its line reads "At" it, and the income beside it agrees to the dollar', () => {
    const d = seed('healthline')
    const v = viewOf(d, 'marketplace')
    expect(v.readout.lines.map((l) => l.state)).toEqual(['at'])
    const limit = v.readout.lines[0]!.words.match(/\(\$([\d,]+)\)/)![1]
    expect(v.readout.income).toContain(`~$${limit}.`)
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

  it('a chosen year clamps to the shown chart’s years, and an unapplied Roth change in the tray is said', () => {
    const d = seed('health')
    const m = viewOf(d, 'medicare', { year: d.startCalendarYear, trayRoth: true })
    expect(m.heading).toBe(m.scrubber.years[0]!.text)
    expect(m.scrubber.years[0]!.t).toBe(2)
    expect(m.notes).toEqual([copy.calibrationTrayRoth])
    expect(m.chartNotes).toContain(copy.trayRothMedicareLineNote)
  })
})

describe('calibrationView: the year the plan’s conversions take past the marketplace limit (the Tier 0, b9-cloud-19)', () => {
  /** The year's crossing sentence on each chart, and the two runs' rows behind it. */
  function crossingOf(d: ScenarioDraft, offsetYears?: number) {
    const plan = rowsOf(d, offsetYears)
    const without = rowsOf(withoutRoth(d), offsetYears)
    const at = (chart: CalibrationChart, year: number) => {
      const v = calibrationView({ chart, year, plan, without, rothPlan: d.rothConversion, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false })
      if (v.kind !== 'chart') throw new Error(`no chart: ${v.words}`)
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
    const d = seed('health')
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
        `Your plan’s conversions are what take ${year}’s income past that limit; without them, it would stay under.${costWords(p, w, year)}`,
      )
      expect(v.readout.crossing).toBe(
        `Your plan’s conversions take ${year}’s income for the marketplace past its discount limit ($${limit.toLocaleString('en-US')}); without them, it would stay under.${costWords(p, w, year)}`,
      )
    }
    // Measured 2026-12-07 through the app's own calls: health converts in 2026 to 2029, each year past the limit with its
    // conversion and under it without (with ~$90,900, without ~$65,000 to ~$67,000, the limit ~$84,600).
    expect(crossing).toEqual([start, start + 1, start + 2, start + 3])
  })

  it('dip (the date route, at its crowned stop year): 2031 to 2033 cross; the extra draws are exactly the extra tax and the lost discount, and the income moves by the conversion plus the extra pre-tax draws', () => {
    // dip's final search crowns a stop five years out (measured 2026-12-07); the table base reads only that offset.
    const { plan, without, at } = crossingOf(seed('dip'), 5)
    const start = plan.meta.startCalendarYear
    for (const year of [2031, 2032, 2033]) {
      const p = plan.rows.find((r) => start + r.t === year)!
      const w = without.rows.find((r) => r.t === p.t)!
      const words = at('marketplace', year).readout.crossing
      expect(words, `${year}`).toBe(`Your plan’s conversions are what take ${year}’s income past that limit; without them, it would stay under.${costWords(p, w, year)}`)
      // The trace (the register entry's "unexplained, trace first"): nothing counts twice.
      const draws = (r: LedgerYearRow) => r.draw.pretax + r.draw.roth + r.draw.taxable
      expect(draws(p) - draws(w)).toBeCloseTo(p.taxPaid - w.taxPaid + p.premiums.acaNet - w.premiums.acaNet, 0)
      expect(p.acaIncome! - w.acaIncome!).toBeCloseTo(p.conversion + p.draw.pretax - w.draw.pretax, 0)
      // The footprint is about twice the conversion, so taking the conversion off the income is far off.
      expect(p.acaIncome! - w.acaIncome!).toBeGreaterThan(1.8 * p.conversion)
    }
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
