import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { buildSpineParams } from '@intake/intakeMap'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { NEVER_DEPLETED, type BandFanYear, type DateOffsetReading, type DateSearchOutcome, type DateTrackOutcome, type SimulationResult } from '@shared/model'
import { composeAnswerNotes } from '../../../answerNotes'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import type { TimeAxis } from '../../../displaySettings'
import { axisTicks } from '@viz/charts/fanOptions'
import { confidenceView, runOutCounts, type ConfidenceView } from '../confidenceView'
import { runOutShare } from '../../../runOutShare'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { STYLED_RETIRED, STYLED_WORKING } from '../../../__tests__/styledAnswers'

/**
 * Confidence's composer (Act 6 · RC7, the plan's RC7 test scenarios that belong to the tab): the run-out share's count
 * and its words, the retired route's two charts and key metrics read off a REAL engine run of the `retired` seed, the
 * working route's stop marker and stopgap line, and an aged plan's named moments. `Confidence.tsx` draws what this
 * returns (insight 048).
 */

const RETIRED = DEV_SEEDS.retired
const DIP = DEV_SEEDS.dip

function realRun(draft: ScenarioDraft): SimulationResult {
  const params = buildSpineParams(draft)
  if (params === null) throw new Error('no spine params')
  const decoded = fromWire(runEngine(params, draft.seed!, { bandFan: true, survivorConditioned: true }))
  if (!decoded.ok) throw new Error(decoded.reason)
  return decoded.result
}
const RETIRED_RUN = realRun(RETIRED)

const headlineAnswer = (draft: ScenarioDraft, result: SimulationResult): ModelAnswer =>
  ({ kind: 'headline', tier: 'final', draft, inputKey: 'k1', result }) as unknown as ModelAnswer

const snap = (draft: ScenarioDraft, answer: ModelAnswer): MemoryModelSnapshot => ({
  draft,
  answer,
  solve: { kind: 'idle' },
  spend: { kind: 'idle' },
  refiguring: false,
  runningInWorker: false,
})

const view = (
  s: MemoryModelSnapshot,
  wallCalendarYear = s.draft.startCalendarYear,
  over: { readonly readOnly?: boolean; readonly agedBalancesYear?: number; readonly timeAxis?: TimeAxis; readonly futureDollars?: boolean } = {},
): ConfidenceView =>
  confidenceView({
    snapshot: s,
    onRetry: () => {},
    readOnly: over.readOnly ?? false,
    timeAxis: over.timeAxis ?? 'ages',
    ...(over.futureDollars !== undefined ? { futureDollars: over.futureDollars } : {}),
    notes: composeAnswerNotes(s, {
      readOnly: over.readOnly ?? false,
      stalenessNote: false,
      leftOverClauseHost: false,
      wallCalendarYear,
      agedBalancesYear: over.agedBalancesYear,
    }),
  })

const chart = (v: ConfidenceView) => {
  if (v.kind !== 'chart') throw new Error(`[test] ${v.kind}`)
  return v
}

describe('runOutCounts: the futures run out by each year', () => {
  it('counts the real depletions before each year, never the never-depleted sentinel, and never goes down', () => {
    // Depleted in simulated years 0, 2, 2 and 9; two never deplete. A path depleted in year d is at $0 by the fan's
    // year d + 1.
    const d = [2, NEVER_DEPLETED, 0, 9, NEVER_DEPLETED, 2]
    const counts = runOutCounts(d, 12)
    expect(counts).toEqual([0, 1, 1, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4])
    for (let x = 0; x <= 12; x++) {
      expect(counts[x]).toBe(d.filter((y) => y !== NEVER_DEPLETED && y < x).length)
      if (x > 0) expect(counts[x]!).toBeGreaterThanOrEqual(counts[x - 1]!)
    }
    // The sentinel is never a run-out, at any year.
    expect(runOutCounts([NEVER_DEPLETED, NEVER_DEPLETED], 40).every((c) => c === 0)).toBe(true)
  })

  it('a depletion past the last year asked for is not counted inside it', () => {
    expect(runOutCounts([30, 1], 10)).toEqual([0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1])
  })
})

describe('runOutShare: "about N of 100 futures", never a percent, never "0 of 100"', () => {
  it('0.3% says fewer than 1 of 100; 3% about 3 of 100; 99.7% more than 99 of 100', () => {
    expect(runOutShare(3, 1000).words).toBe(slots.confidenceShareFewer())
    expect(runOutShare(30, 1000).words).toBe(slots.confidenceShareAbout(3))
    expect(runOutShare(997, 1000).words).toBe(slots.confidenceShareMore())
  })

  it('a share of none is a bound ("fewer than 1 of 100 futures"), never "no future": the 10-of-10 clamp’s false certainty', () => {
    expect(runOutShare(0, 16_000)).toMatchObject({ kind: 'fewer', plural: true, words: slots.confidenceShareFewer() })
    expect(runOutShare(0, 2_000).words).toBe(slots.confidenceShareFewer())
    for (let c = 0; c <= 1000; c++) expect(runOutShare(c, 1000).words).not.toMatch(/\bno future\b/)
  })

  it('exactly every future is said so; the edges round on whole counts', () => {
    expect(runOutShare(16_000, 16_000)).toMatchObject({ kind: 'every', plural: false })
    // One future of 16,000 runs out: never "0 of 100", never "none".
    expect(runOutShare(1, 16_000).kind).toBe('fewer')
    // On the .5 line (80 of 16,000 is exactly 0.5 of 100) it rounds up to 1, the same on every engine.
    expect(runOutShare(80, 16_000)).toMatchObject({ kind: 'about', n: 1 })
    expect(runOutShare(79, 16_000).kind).toBe('fewer')
    // One future of 16,000 holds: never "100 of 100".
    expect(runOutShare(15_999, 16_000).kind).toBe('more')
    // 99.5 of 100 sits on the line and is more than 99; just under it rounds to 99.
    expect(runOutShare(15_920, 16_000).kind).toBe('more')
    expect(runOutShare(15_919, 16_000)).toMatchObject({ kind: 'about', n: 99 })
  })

  it('no count from 0 to every future prints a percent, "0 of 100" or "100 of 100"', () => {
    for (let c = 0; c <= 1000; c++) {
      const w = runOutShare(c, 1000).words
      expect(w).not.toMatch(/%|percent|\b0 of 100|100 of 100/)
    }
  })

  it('a count outside the paths is refused, never worded', () => {
    expect(() => runOutShare(5, 4)).toThrow(RangeError)
    expect(() => runOutShare(-1, 4)).toThrow(RangeError)
    expect(() => runOutShare(1, 0)).toThrow(RangeError)
  })
})

describe('Confidence on the retired route (`retired`, a real engine run)', () => {
  const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
  const v = chart(view(s))
  const depletions = RETIRED_RUN.distribution.depletionYears
  const paths = depletions.length

  it('the run-out share over the plan’s whole horizon is exactly 1 − survivalFraction, and the run has some run-outs', () => {
    const rawLast = RETIRED_RUN.distribution.bandFan!.byYear.at(-1)!.yearsFromNow
    const whole = runOutCounts(depletions, rawLast).at(-1)!
    expect(whole / paths).toBeCloseTo(1 - RETIRED_RUN.distribution.survivalFraction, 12)
    expect(whole).toBeGreaterThan(0)
  })

  it('the run-out chart runs on the fan’s own years, each point the count over every path, non-decreasing', () => {
    const run = v.runOut!
    expect(run.points.map((p) => p.x)).toEqual(v.fan.byYear.map((y) => y.yearsFromNow))
    const counts = runOutCounts(depletions, v.fan.byYear.at(-1)!.yearsFromNow)
    run.points.forEach((p, i) => {
      expect(p.per100).toBeCloseTo((counts[i]! * 100) / paths, 12)
      if (i > 0) expect(p.per100).toBeGreaterThanOrEqual(run.points[i - 1]!.per100)
      expect(p.tip).toContain(runOutShare(counts[i]!, paths).words)
    })
  })

  it('the fan is cut short of the plan (the facts on `retired`): the charts stop at the cut, and more futures run out past it', () => {
    const rawLast = RETIRED_RUN.distribution.bandFan!.byYear.at(-1)!.yearsFromNow
    const last = v.fan.byYear.at(-1)!.yearsFromNow
    expect(last).toBeLessThan(rawLast)
    expect(depletions.filter((d) => d !== NEVER_DEPLETED && d >= last).length, 'run-outs after the cut').toBeGreaterThan(0)
  })

  it('two spans, never two answers: the chart’s last point is the share by the cut; the whole plan’s names the years past it', () => {
    const last = v.fan.byYear.at(-1)!.yearsFromNow
    const atEnd = runOutShare(runOutCounts(depletions, last).at(-1)!, paths)
    const whole = runOutShare(depletions.filter((d) => d !== NEVER_DEPLETED).length, paths)
    const a = RETIRED.people[0]!.currentAge! + last
    const b = RETIRED.people[1]!.currentAge! + last
    // The chart's last point and the lead sentence are one figure.
    expect(v.runOut!.points.at(-1)!.tip).toContain(atEnd.words)
    expect(v.metrics[0]).toBe(slots.confidenceRunOutBy(a, b, atEnd.words, atEnd.plural))
    // The whole plan's figure is worded as the longer span, naming where the chart stops; never the bare "Over the whole plan".
    expect(v.metrics[1]).toBe(slots.confidenceRunOutWholePast(a, b, whole.words, whole.plural))
    expect(v.metrics).not.toContain(slots.confidenceRunOutWhole(whole.words, whole.plural))
    // That sentence also says why the charts stop there, so the separate cut line is not repeated.
    expect(v.metrics[1]).toContain(`The charts stop at ages ${a} and ${b}`)
    expect(v.metrics).not.toContain(slots.confidenceCutNote(a, b, 2))
  })

  it('the right-hand moment says what that edge is: "Range ends" at the cut, never "Plan ends"', () => {
    const end = v.moments.find((m) => m.yearsFromNow === v.fan.byYear.at(-1)!.yearsFromNow && m.label !== '')!
    expect(end.label).toBe(copy.bandClockCutLabel)
    expect(v.moments.map((m) => m.label)).not.toContain(copy.bandClockHorizonLabel)
  })

  it('a fan that runs to the plan’s horizon: "Plan ends", the chart’s last point IS the whole plan’s share, said once, no cut line', () => {
    const fullCohort = { ...RETIRED_RUN.distribution.bandFan!, byYear: RETIRED_RUN.distribution.bandFan!.byYear.map((y) => ({ ...y, cohortFraction: 1 })) }
    const uncut = { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, bandFan: fullCohort } }
    const w = chart(view(snap(RETIRED, headlineAnswer(RETIRED, uncut))))
    const last = w.fan.byYear.at(-1)!.yearsFromNow
    expect(last).toBe(fullCohort.byYear.at(-1)!.yearsFromNow)
    const end = w.moments.find((m) => m.yearsFromNow === last && m.label !== '')!
    expect(end.label).toBe(copy.bandClockHorizonLabel)
    const whole = runOutShare(depletions.filter((d) => d !== NEVER_DEPLETED).length, paths)
    expect(w.runOut!.points.at(-1)!.per100).toBeCloseTo(100 * (1 - RETIRED_RUN.distribution.survivalFraction), 9)
    expect(w.metrics[0]).toBe(slots.confidenceRunOutWhole(whole.words, whole.plural))
    expect(w.metrics.some((l) => l.startsWith('By ages') || l.startsWith('The charts stop'))).toBe(false)
  })

  it('no word on the tab prints a percent, "0 of 100" or an X-of-10 count', () => {
    const words = [...v.metrics, ...v.runOut!.points.flatMap((p) => [p.tip, p.sentence]), v.runOut!.title, v.title]
    for (const w of words) expect(w).not.toMatch(/%|\b0 of 100|\bof 10\b/)
  })

  it('the fan is the plan’s own, cut where the cohort thins, its moments Today and where the range ends', () => {
    expect(v.fan.byYear.at(-1)!.cohortFraction).toBeGreaterThanOrEqual(0.5)
    expect(v.fan.byYear.length).toBeLessThan(RETIRED_RUN.distribution.bandFan!.byYear.length)
    expect(v.moments.filter((m) => m.label !== '').map((m) => m.label)).toEqual([copy.bandClockTodayLabel, copy.bandClockCutLabel])
    expect(v.title).toBe(copy.confidenceChartTitle)
  })

  it('an aged plan names when it was built and where today sits', () => {
    const aged = chart(view(s, RETIRED.startCalendarYear + 3))
    const named = aged.moments.filter((m) => m.label !== '').map((m) => m.label)
    expect(named).toContain(copy.bandClockBuiltLabel)
    expect(named).toContain(copy.bandClockTodayLabel)
  })

  it('an aged fan ships beside its premise (U17 §S2): the build year on a re-save, the save year on an old save, the door only where the tab can write', () => {
    expect(v.premise, 'a fresh plan draws no "Plan start", so no premise').toBeUndefined()
    const fresh = chart(view(s, RETIRED.startCalendarYear + 3))
    expect(fresh.premise).toEqual({ text: slots.bandAgedPremiseFresh(RETIRED.startCalendarYear), door: { label: copy.bandPremiseReconfirmCta } })
    const saved = chart(view(s, RETIRED.startCalendarYear + 3, { agedBalancesYear: RETIRED.startCalendarYear + 1 }))
    expect(saved.premise?.text).toBe(slots.bandAgedPremiseSaved(RETIRED.startCalendarYear + 1))
    const readOnly = chart(view(s, RETIRED.startCalendarYear + 3, { readOnly: true }))
    expect(readOnly.premise).toEqual({ text: `${slots.bandAgedPremiseFresh(RETIRED.startCalendarYear)} ${copy.bandPremiseReadOnly}` })
  })

  it('a cut fan with no run-out past the cut: the one whole-plan line, then the cut line (never dropped)', () => {
    const none = { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, depletionYears: depletions.map(() => NEVER_DEPLETED) } }
    const w = chart(view(snap(RETIRED, headlineAnswer(RETIRED, none))))
    const last = w.fan.byYear.at(-1)!.yearsFromNow
    const a = RETIRED.people[0]!.currentAge! + last
    const b = RETIRED.people[1]!.currentAge! + last
    // Two charts drawn (the fan and the run-out chart): the plural (U11 round 2's C5).
    expect(w.metrics.slice(0, 2)).toEqual([slots.confidenceRunOutWhole(slots.confidenceShareFewer(), true), slots.confidenceCutNote(a, b, 2)])
    expect(w.metrics[1]).toBe(`The charts stop at ages ${a} and ${b}. Past them, fewer than half of the futures still have one of you living. Your plan goes past them.`)
  })

  it('the time axis (Act 6 · RC18): ages by default, as before; on the years axis both charts tick on the calendar year and their words say "year"', () => {
    const age0 = RETIRED.people[0]!.currentAge!
    const year0 = RETIRED.startCalendarYear
    const last = v.fan.byYear.at(-1)!.yearsFromNow
    // The default: the fan and the run-out chart on the first person's age, the run-out words about an age.
    expect(v.labels.tickAt(5)).toBe(age0 + 5)
    expect(v.labels.xAxisTitle).toBe(slots.snapshotFanAgeAxis(RETIRED.people[0]!.name!))
    expect(v.runOut!.labels.tickAt(5)).toBe(age0 + 5)
    expect(v.runOut!.title).toBe(slots.confidenceRunOutTitle())
    expect(v.runOut!.labels.words.title).toBe(copy.confidenceRunOutName)
    expect(v.runOut!.labels.description).toBe(slots.confidenceRunOutDescription())
    // The years axis: the same points (the run-out chart's years and its words are untouched), on the calendar year.
    const y = chart(view(s, undefined, { timeAxis: 'years' }))
    expect(y.labels.tickAt(5)).toBe(year0 + 5)
    expect(y.labels.xAxisTitle).toBe(copy.chartAxisYear)
    expect(y.runOut!.labels.tickAt(5)).toBe(year0 + 5)
    expect(axisTicks(last, y.runOut!.labels.tickAt).every((t) => (year0 + t) % 10 === 0)).toBe(true)
    expect(y.runOut!.points).toEqual(v.runOut!.points)
    expect(y.runOut!.title).toBe('Futures that run out of money by this year, out of every 100')
    expect(y.runOut!.labels.words.title).toBe(copy.confidenceRunOutNameYear)
    expect(y.runOut!.labels.description).toBe(slots.confidenceRunOutDescription('year'))
    expect(y.runOut!.labels.description).toContain('by each year')
    expect(y.metrics).toEqual(v.metrics)
  })
})

describe('Confidence in future dollars', () => {
  const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
  const off = chart(view(s))
  const on = chart(view(s, undefined, { futureDollars: true }))
  /** By hand: 2.41% a year from 2026 to 2035, then 2.4%. */
  const prices = (k: number) => 1.0241 ** Math.min(k, 9) * 1.024 ** Math.max(0, k - 9)
  const figures = (y: BandFanYear) => [y.p10, y.p25, y.p50, y.p75, y.p90]

  it('off, asked for or left out, is one page with no line of it', () => {
    expect(JSON.stringify(view(s, undefined, { futureDollars: false }))).toBe(JSON.stringify(off))
    expect(off.dollarLines).toBeUndefined()
    expect(off.labels.yAxisTitle).toBe('Savings, in today’s dollars')
  })

  it('every figure of the fan is today’s times the prices of the years to it: today’s point stays, the point ten years out has ten years in it', () => {
    expect(RETIRED.startCalendarYear, '[test setup] the hand prices start here').toBe(2026)
    expect(on.fan.byYear[0]).toEqual(off.fan.byYear[0])
    expect(on.fan.byYear[10]!.p50 / off.fan.byYear[10]!.p50).toBeCloseTo(1.0241 ** 9 * 1.024, 10)
    on.fan.byYear.forEach((y, k) => {
      figures(y).forEach((v, i) => expect(v).toBeCloseTo(figures(off.fan.byYear[k]!)[i]! * prices(k), 3))
      expect([y.yearsFromNow, y.cohortFraction]).toEqual([off.fan.byYear[k]!.yearsFromNow, off.fan.byYear[k]!.cohortFraction])
    })
  })

  it('nothing else moves: the cut, the moments, the run-outs, the key figures and the notes', () => {
    const rest = (v: typeof on) => ({ ...v, fan: null, labels: null, dollarLines: null, runOut: null })
    expect(rest(on)).toEqual(rest(off))
    expect(on.runOut!.points).toEqual(off.runOut!.points)
    expect(on.runOut!.title).toBe(off.runOut!.title)
    expect(on.labels.yAxisTitle).toBe('Savings, in future dollars')
    expect(on.labels.description).toMatch(/^Your savings in future dollars, year by year\./)
  })

  it('under the fan: which dollars, what the middle future’s last year above $0 is in today’s, the rate, and what looks low', () => {
    const last = off.fan.byYear.filter((y) => y.p50 > 0).at(-1)!
    const grouped = (v: number) => (v >= 100_000 ? Math.round(v / 10_000) * 10_000 : v >= 10_000 ? Math.round(v / 1_000) * 1_000 : Math.round(v / 100) * 100).toLocaleString('en-US')
    expect(on.dollarLines).toEqual([
      'This chart is in future dollars.',
      `About $${grouped(last.p50 * prices(last.yearsFromNow))} in ${2026 + last.yearsFromNow} is about $${grouped(last.p50)} in today’s dollars.`,
      'Future dollars count prices rising about 2.4% a year. A bigger figure here is not a better plan.',
      'B9 takes 3% a year off stock and bond growth for inflation, more than prices rise here. So later balances can look low.',
    ])
  })

  it('a middle future that runs out is quoted at its last year above $0, never at $0', () => {
    const band = RETIRED_RUN.distribution.bandFan!
    const byYear = band.byYear.map((y) => (y.yearsFromNow > 10 ? { ...y, p10: 0, p25: 0, p50: 0 } : { ...y, p50: 1_000_000 }))
    const ruined = { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, bandFan: { ...band, byYear } } }
    const v = chart(view(snap(RETIRED, headlineAnswer(RETIRED, ruined)), undefined, { futureDollars: true }))
    // 1.0241^9 x 1.024 = 1.2688.
    expect(v.dollarLines![1]).toBe('About $1,270,000 in 2036 is about $1,000,000 in today’s dollars.')
    expect(v.fan.byYear[11]!.p50).toBe(0)
  })

  it('his own inflation: his rate in the figures and in the words, with no line about growth; at 0% nothing rises, so nothing is said of a rate', () => {
    const at = (inflationPct: number) => {
      const d = { ...RETIRED, ownRates: { inflationPct } } as ScenarioDraft
      return chart(view(snap(d, headlineAnswer(d, RETIRED_RUN)), undefined, { futureDollars: true }))
    }
    const v = at(4)
    expect(v.fan.byYear[20]!.p90 / off.fan.byYear[20]!.p90).toBeCloseTo(1.04 ** 20, 10)
    expect(v.dollarLines).toHaveLength(3)
    expect(v.dollarLines![2]).toBe('Future dollars count your 4% inflation. A bigger figure here is not a better plan.')
    expect(at(0).fan).toEqual(off.fan)
    expect(at(0).dollarLines).toEqual(['This chart is in future dollars.'])
  })

  it('for the seconds after a move, the fan keeps the answered plan’s years, never the live one’s', () => {
    const moved = { ...RETIRED, startCalendarYear: 2027 } as ScenarioDraft
    const v = chart(view(snap(moved, headlineAnswer(RETIRED, RETIRED_RUN)), undefined, { futureDollars: true }))
    expect(v.fan).toEqual(on.fan)
    expect(v.dollarLines).toEqual(on.dollarLines)
  })

  it('a plan built before 2026 keeps the dollars it was typed in through 2026: ten years out holds eight years of prices', () => {
    const old = { ...RETIRED, startCalendarYear: 2024 } as ScenarioDraft
    const v = chart(view(snap(old, headlineAnswer(old, RETIRED_RUN)), undefined, { futureDollars: true }))
    expect(v.fan.byYear.slice(0, 3)).toEqual(off.fan.byYear.slice(0, 3))
    expect(v.fan.byYear[10]!.p50 / off.fan.byYear[10]!.p50).toBeCloseTo(1.0241 ** 8, 10)
  })
})

describe('Confidence on the working route (`dip`)', () => {
  const year = (t: number): BandFanYear => ({ yearsFromNow: t, p10: 500_000, p25: 800_000, p50: 1_000_000 + t, p75: 1_300_000, p90: 1_800_000, cohortFraction: 1 })
  const reading = (offsetYears: number, qlb: number): DateOffsetReading => ({ offsetYears, survivalFraction: qlb, quantizedLowerBound: qlb, clears: qlb >= 0.85 })
  const curve = [0.5, 0.7, 0.8, 0.86, 0.9, 0.92].map((q, i) => reading(i, q))
  const track: DateTrackOutcome = {
    kind: 'confirmed-date',
    offsetYears: 3,
    grade: { quantizedLowerBound: 0.86, survivalFraction: 0.86, marginAboveBar: 0.01 },
    nonMonotoneOffsets: [],
    curve,
  }
  const answer = {
    kind: 'date',
    tier: 'final',
    draft: DIP,
    inputKey: 'k1',
    outcome: {
      kind: 'dates',
      tier: 'final',
      floor: track,
      lifestyle: track,
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      band: { offsetYears: 3, track: 'lifestyle', fan: { byYear: Array.from({ length: 30 }, (_, t) => year(t)) }, outcomeState: 'on-track' },
    } as unknown as DateSearchOutcome,
  } as unknown as ModelAnswer
  const v = chart(view(snap(DIP, answer)))
  /** The same answer on another draft and band (its track, its cohort). */
  const withBand = (draft: ScenarioDraft, band: object): ModelAnswer =>
    ({ ...answer, draft, outcome: { ...(answer as { outcome: object }).outcome, band } }) as unknown as ModelAnswer

  it('a working fan cut where the cohort thins (every real working household’s): "Range ends" at the cut and the cut line, never "Plan ends"', () => {
    const thinning = Array.from({ length: 30 }, (_, t) => ({ ...year(t), cohortFraction: t <= 20 ? 0.9 : 0.3 }))
    const w = chart(view(snap(DIP, withBand(DIP, { offsetYears: 3, track: 'lifestyle', fan: { byYear: thinning }, outcomeState: 'on-track' }))))
    expect(w.fan.byYear.at(-1)!.yearsFromNow).toBe(20)
    const end = w.moments.find((m) => m.yearsFromNow === 20 && m.label !== '')!
    expect(end.label).toBe(copy.bandClockCutLabel)
    expect(w.moments.map((m) => m.label)).not.toContain(copy.bandClockHorizonLabel)
    expect(w.metrics).toContain(slots.confidenceCutNote(DIP.people[0]!.currentAge! + 20, DIP.people[1]!.currentAge! + 20, 1))
  })

  it('a floor-keyed band (`datemixed`: the lifestyle track undated) says under the fan that it prices the essentials only, with both levels', () => {
    const mixed = DEV_SEEDS.datemixed
    const noDate: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve }
    const floorAnswer = {
      ...(withBand(mixed, { offsetYears: 3, track: 'floor', fan: { byYear: Array.from({ length: 30 }, (_, t) => year(t)) }, outcomeState: 'on-track' }) as object),
    } as { outcome: object }
    const a = { ...floorAnswer, outcome: { ...floorAnswer.outcome, lifestyle: noDate } } as unknown as ModelAnswer
    const w = chart(view(snap(mixed, a)))
    // Essentials lines $52,000 plus $8,000 of medical; the full budget's $90,000 of lines plus the same medical.
    expect(w.trackNote).toBe(slots.bandPricesEssentialsWithLevels('60,000', '98,000'))
    expect(w.trackNote).toMatch(/only your Essential lines/)
    // On a plan that holds a style the note opens on the same spending, never "as entered"; the key column says nothing of it.
    const styled = { ...mixed, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft
    const s = chart(view(snap(styled, { ...(a as object), draft: styled } as unknown as ModelAnswer)))
    expect(s.trackNote).toBe(
      'On the essentials alone, without Guardrails, you stop working in 2029. The range with your Guardrails isn’t built yet. This range uses only your Essential lines and medical costs, about $60,000 a year to start. Your full spending is about $98,000.',
    )
    expect(s.metrics).toEqual(w.metrics)
  })

  it('in future dollars the note under the fan says its typed figures are in today’s, and the figures stay', () => {
    const on = chart(view(snap(DIP, answer), undefined, { futureDollars: true }))
    expect(on.trackNote).toBe(`${v.trackNote} Those spending figures are in today’s dollars.`)
    expect(on.dollarLines![0]).toBe('This chart is in future dollars.')
    expect(on.metrics).toEqual(v.metrics)
    expect(on.moments).toEqual(v.moments)
  })

  it('a lifestyle-keyed band affirms the full budget under the fan (every band says whose world it draws)', () => {
    expect(v.trackNote).toBeDefined()
    expect(v.trackNote).toMatch(/full spending/)
    expect(v.trackNote).not.toMatch(/date above/)
  })

  it('still working, the run-outs are the fan’s own run’s: the same chart and words as a retired plan’s, “without” a style, and said to be the essentials’ on an essentials fan', () => {
    const last = v.fan.byYear[v.fan.byYear.length - 1]!.yearsFromNow
    // 100 futures: two run out by year 10, one in the drawn range's last year, the rest never.
    const depletionYears = Array.from({ length: 100 }, (_, i) => (i < 2 ? 10 : i === 2 ? last - 1 : -1))
    const withRun = (draft: ScenarioDraft, track: 'lifestyle' | 'floor' = 'lifestyle') => {
      const a = { ...(answer as object), draft, outcome: { ...(answer as unknown as { outcome: object }).outcome, atDate: { offsetYears: 3, track, depletionYears } } }
      return chart(view(snap(draft, a as unknown as ModelAnswer)))
    }
    const w = withRun(DIP)
    expect(w.runOut!.points[last]!.per100).toBe(3)
    expect(w.runOut!.points[9]!.per100).toBe(0)
    expect(w.metrics[0]).toBe(slots.confidenceRunOutWhole('about 3 of 100 futures', true, null))
    const styled = withRun({ ...DIP, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft)
    expect(styled.runOut!.title).toBe(slots.confidenceRunOutWithout(slots.confidenceRunOutTitle('age'), copy.spendStyleGuardrails))
    expect(styled.metrics[0]).toMatch(/^Without Guardrails/)
    expect(w.metrics).not.toContain(copy.confidenceRunOutEssentials)
    expect(withRun(DIP, 'floor').metrics).toContain(copy.confidenceRunOutEssentials)
  })

  it('the stop-year marker sits at the band’s offset; a run with no run-out years draws no second chart', () => {
    expect(v.route).toBe('date')
    const stop = v.moments.find((m) => m.label === copy.bandClockWorkStopsLabel || m.label === copy.bandClockWorkStopsSplitLabel)
    expect(stop?.yearsFromNow).toBe(3)
    expect(v.runOut).toBeUndefined()
    // This hand-built band is never cut (its cohort stays whole): its edge is the plan's horizon and no cut line shows.
    expect(v.moments.find((m) => m.yearsFromNow === 29)?.label).toBe(copy.bandClockHorizonLabel)
    expect(v.metrics.some((l) => l.startsWith('The charts stop'))).toBe(false)
    expect(v.metrics.join(' ')).not.toMatch(/of 100 futures/)
  })
})

/**
 * U11 round 1, D2 (R23): on a plan that holds a spending style, the column says the charts are drawn with spending as
 * entered, after the charts' own lines and before the page's notes, and takes the wider share. Words typed by hand.
 */
describe('Confidence on a plan that holds a spending style (U11 round 1, D2)', () => {
  /** An answer whose style was read: the run's futures, `runOuts` of 2,000 run out with it. Its other facts are
   *  `budgetguardrails`' own, recorded (`styledAnswers.ts`); this page reads the run-outs alone. */
  const recorded = STYLED_RETIRED.higher.answer
  if (recorded.kind !== 'headline' || recorded.result.ruleSummary?.kind !== 'read') throw new Error('[test setup]')
  const summary = recorded.result.ruleSummary
  const readWith = (run: SimulationResult, runOuts: number): SimulationResult => ({ ...run, ruleSummary: { ...summary, facts: { ...summary.facts, runOuts } } })
  const styled = { ...RETIRED, spendingStyle: guardrailsAtDefaults(), holdFigureReal: 0.6 * RETIRED.annualSpendingReal! } as ScenarioDraft
  const plain = chart(view(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))))

  it('all retired, the style read: the share by the charts’ last year stays without it, and the whole plan’s is given both ways, after why the charts stop', () => {
    // `budgetguardrails`' 174 of 2,000 with the style, over this run's own 14 of 100 without it.
    const v = chart(view(snap(styled, headlineAnswer(styled, readWith(RETIRED_RUN, 174)))))
    expect(v.metrics.slice(0, 3)).toEqual([
      'Without Guardrails, by ages 93 and 92, about 9 of 100 futures have run out of money.',
      'The charts stop at ages 93 and 92. Past them, fewer than half of the futures still have one of you living. Over the whole plan, about 9 of 100 futures run out of money with your Guardrails. Without it, about 14 of 100 do.',
      'These charts show your plan with spending as entered, without Guardrails.',
    ])
  })

  it('all retired, the style read: both shares where nobody runs out without it and someone does with it, and today’s line where nobody runs out either way', () => {
    // `healthss` on Guardrails at an 8% start: 0 and 277 of 2,000. Nobody runs out, so the charts reach no run-out to stop short of.
    const none = { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, depletionYears: RETIRED_RUN.distribution.depletionYears.map(() => NEVER_DEPLETED) } } as SimulationResult
    const said = (runOuts: number) => chart(view(snap(styled, headlineAnswer(styled, readWith(none, runOuts))))).metrics.filter((m) => m.includes('run out of money'))
    expect(said(277)).toEqual(['Over the whole plan, about 14 of 100 futures run out of money with your Guardrails. Without it, fewer than 1 of 100 do.'])
    expect(said(0)).toEqual(['Without Guardrails, over the whole plan, fewer than 1 of 100 futures run out of money while one of you is still living.'])
  })

  it('all retired, the style not worked out: "These charts…" (the fan and the run-out share) right after the two run-out lines; the column at the wider share', () => {
    const v = chart(view(snap(styled, headlineAnswer(styled, RETIRED_RUN))))
    const line = 'These charts show your plan with spending as entered, without Guardrails.'
    // With no reading of the style to set beside it, each share says what it leaves out before its count.
    expect(v.metrics.slice(0, 2)).toEqual([
      'Without Guardrails, by ages 93 and 92, about 9 of 100 futures have run out of money.',
      'The charts stop at ages 93 and 92. Past them, fewer than half of the futures still have one of you living. Without Guardrails, over the whole plan, about 14 of 100 futures run out of money.',
    ])
    expect(plain.metrics.slice(0, 2), 'no style: as they were').toEqual([
      'By ages 93 and 92, about 9 of 100 futures have run out of money.',
      'The charts stop at ages 93 and 92. Past them, fewer than half of the futures still have one of you living. Over the whole plan, about 14 of 100 futures run out of money.',
    ])
    expect(v.metrics[2]).toBe(line)
    expect(v.metrics.slice(3)).toEqual(plain.metrics.slice(2))
    expect(v.split).toBe('notes')
    expect(plain.split, 'no style: the narrow column').toBeUndefined()
    expect(plain.metrics.join(' ')).not.toMatch(/spending as entered/)
  })

  it('all retired: the run-out chart’s printed title and its accessible name say it is without the style, on either axis', () => {
    const years = (d: ScenarioDraft, timeAxis: TimeAxis) => chart(view(snap(d, headlineAnswer(d, RETIRED_RUN)), undefined, { timeAxis })).runOut!
    const ages = years(styled, 'ages')
    expect(ages.title).toBe('Futures that run out of money by this age, out of every 100, without Guardrails')
    expect(ages.labels.words.title).toBe('Futures run out by this age, without Guardrails')
    const calendar = years(styled, 'years')
    expect(calendar.title).toBe('Futures that run out of money by this year, out of every 100, without Guardrails')
    expect(calendar.labels.words.title).toBe('Futures run out by this year, without Guardrails')
    expect(years(RETIRED, 'ages').title, 'no style: as it was').toBe('Futures that run out of money by this age, out of every 100')
    expect(years(RETIRED, 'ages').labels.words.title).toBe('Futures run out by this age')
  })

  it('all retired, the charts reaching the plan’s end: the one run-out line says it once', () => {
    // The last drawn year holds every run-out, so the whole plan's share stands alone.
    const whole = { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, depletionYears: RETIRED_RUN.distribution.depletionYears.map((d) => (d > 20 ? NEVER_DEPLETED : d)) } } as SimulationResult
    const one = (d: ScenarioDraft) => chart(view(snap(d, headlineAnswer(d, whole)))).metrics.filter((m) => m.includes('run out of money'))
    expect(one(RETIRED)).toEqual(['Over the whole plan, about 2 of 100 futures run out of money while one of you is still living.'])
    expect(one(styled)).toEqual(['Without Guardrails, over the whole plan, about 2 of 100 futures run out of money while one of you is still living.'])
  })

  it('still working, no fan for want of a date: a plan dated only with its style says whose range is missing', () => {
    const { answer } = STYLED_WORKING.onlyWith
    if (answer.kind !== 'date') throw new Error('[test setup] a date answer')
    const v = view(snap(answer.draft, answer))
    expect(v.kind === 'words' && v.words).toBe('Without your Guardrails, B9 found no date through 2036, so it has no range to show. The range with your Guardrails isn’t built yet.')
    const neither = STYLED_WORKING.neither.answer
    if (neither.kind !== 'date') throw new Error('[test setup] a date answer')
    const n = view(snap(neither.draft, neither))
    expect(n.kind === 'words' && n.words).toBe('B9 found no date in the years it tries, so there’s no range to show.')
  })

  it('still working: the fan’s own note says its basis and its year, the column nothing of it; the column at the wider share', () => {
    const dip = { ...DIP, spendingStyle: floorCeilingAtDefaults() } as ScenarioDraft
    const year = (t: number): BandFanYear => ({ yearsFromNow: t, p10: 500_000, p25: 800_000, p50: 1_000_000 + t, p75: 1_300_000, p90: 1_800_000, cohortFraction: t <= 20 ? 0.9 : 0.3 })
    const track: DateTrackOutcome = { kind: 'confirmed-date', offsetYears: 3, grade: { quantizedLowerBound: 0.86, survivalFraction: 0.86, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve: [] }
    const answer = (draft: ScenarioDraft) =>
      ({
        kind: 'date',
        tier: 'final',
        draft,
        inputKey: 'k1',
        outcome: { kind: 'dates', tier: 'final', floor: track, lifestyle: track, windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, band: { offsetYears: 3, track: 'lifestyle', fan: { byYear: Array.from({ length: 30 }, (_, t) => year(t)) }, outcomeState: 'on-track' } },
      }) as unknown as ModelAnswer
    const v = chart(view(snap(dip, answer(dip))))
    const w = chart(view(snap(DIP, answer(DIP))))
    // The working route draws the fan alone: one chart, so the singular (U11 round 2's C5).
    const cut = slots.confidenceCutNote(DIP.people[0]!.currentAge! + 20, DIP.people[1]!.currentAge! + 20, 1)
    expect(cut).toBe(`The chart stops at ages ${DIP.people[0]!.currentAge! + 20} and ${DIP.people[1]!.currentAge! + 20}. Past them, fewer than half of the futures still have one of you living. Your plan goes past them.`)
    expect(w.metrics[0], '[test setup] the cut line leads').toBe(cut)
    expect(v.metrics).toEqual(w.metrics)
    const levels = 'This range uses your full spending, about $78,000 a year to start. Your Essential lines and medical costs are about $36,000.'
    expect(v.trackNote).toBe(`Without Floor and Ceiling, you stop working in 2029. The range with your Floor and Ceiling isn’t built yet. ${levels}`)
    expect(w.trackNote, 'no style: as it was').toBe(levels)
    expect(v.split).toBe('notes')
    expect(w.split).toBeUndefined()
  })
})
