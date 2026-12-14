import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { RULE_EVENT } from '@engine/spendingRule'
import { yearBarsOptions } from '@viz/charts/incomeSourcesOptions'
import { ruleSpendOptions, RULE_MARK_RADIUS } from '@viz/charts/ruleChartsOptions'
import type { DateOffsetReading, DateSearchOutcome, GuardrailsSettings, LedgerRuleYear, LedgerYearRow, SpendingRule } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { formatDeltaDollar } from '../../../money'
import { tableRunFor, type TableMeta, type TableView } from '../../../workbench/tableRun'
import { ruleYieldOf, type PartView, type RuleYield } from '../../../workbench/whatIfRun'
import { headlineAnswer } from '../../tax/__tests__/fixtures'
import type { AnalysisInput, RunSide } from '../analysisRuns'
import { detailsMenu, retirementDetailsView } from '../retirementDetailsView'
import { comparisonAxis } from '../../tax/taxRunsView'
import {
  floorCeilingChart,
  floorCeilingMoved,
  guardrailsChart,
  ruleCompletenessGaps,
  ruleRowsOf,
  RULE_MARK_LIFT,
  RULE_MARK_ROOM,
  checkAxis,
  type GuardrailsChartView,
  type RuleChartInput,
  type RuleRows,
  type SideRule,
} from '../ruleChartView'

/**
 * Retirement Details' two spending-rule charts (map gap 9's U8, "Step 3 as ruled"): every drawn figure is the rule
 * lane's own row field; the lines stop where `cutOpen` / `raiseOpen` say; "fired" is a `RULE_FIRED` bit on a present
 * row, never `events === 0`; a failed rule pass shows R16's unread words; the menu offers a side's rule chart only by
 * that side's own style; each side's tops are one figure across both futures; and the completeness law holds on the
 * Guardrails seeds' rows in both futures. The seeds' rows are the engine's own, through the page's own request
 * (`tableRunFor`'s rule lane); the hand fixture below carries what no seed does (a raise, a raise held back, a raise the
 * level line stopped, a year with no entered dollars).
 */

const S = DEV_SEEDS as unknown as Record<string, ScenarioDraft>

/** A date answer at a planted band offset (the seeds' rule-date offsets, `rows.ts`' 7 and 0). */
function dated(draft: ScenarioDraft, offset: number): ModelAnswer {
  const curve: DateOffsetReading[] = Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) =>
    offsetReading({ offsetYears: y, survivalFraction: Math.min(1, 0.8 + y * 0.01) }, DATE_SEARCH_PATHS.final),
  )
  const track = { kind: 'confirmed-date', offsetYears: offset, grade: { quantizedLowerBound: curve[offset]!.quantizedLowerBound, survivalFraction: curve[offset]!.survivalFraction, marginAboveBar: 0 }, nonMonotoneOffsets: [], curve }
  const outcome = { kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, lifestyle: track, floor: track, band: { offsetYears: offset, track: 'lifestyle' } } as unknown as DateSearchOutcome
  return { kind: 'date', tier: 'final', draft, outcome, inputKey: 'k1' } as ModelAnswer
}

const answerOf = (key: string): ModelAnswer => (key === 'dateguardrails' ? dated(S[key]!, 7) : key === 'datencguardrails' ? dated(S[key]!, 0) : headlineAnswer(S[key]!))

/** A seed's rule lane run through the engine, both futures, as the Shell reads it. */
function ruleLaneOf(key: string, plant?: 'throw'): { readonly settings: SpendingRule; readonly rows: RuleRows; readonly meta: TableMeta; readonly answerKey: string } {
  const run = tableRunFor(answerOf(key))
  if (run.kind !== 'run' || run.rule === undefined) throw new Error(`[test setup] ${key}: no rule lane (${run.kind})`)
  const parts: Partial<Record<TableView, PartView<RuleYield>>> = {}
  for (const v of ['steady', 'rough'] as const) {
    const ask = run.rule.views[v]
    if (ask.kind === 'refused') throw new Error(`[test setup] ${key}: the ${v} future is refused`)
    const params = plant !== undefined && v === 'rough' ? { ...ask.request.params, _spendingRulePlant: { pathIndex: 0, fault: plant } } : ask.request.params
    const y = ruleYieldOf({ kind: 'ok', value: simulate(params, ask.request.seed, ask.request.options) as never }, run.meta)
    parts[v] = y === null ? { kind: 'error' } : { kind: 'ready', value: y, answerKey: run.key, updating: false }
  }
  return { settings: run.rule.settings, rows: ruleRowsOf(parts.steady!, parts.rough!, false), meta: run.meta, answerKey: run.key }
}

const LANES = new Map<string, ReturnType<typeof ruleLaneOf>>()
const lane = (key: string) => {
  if (!LANES.has(key)) LANES.set(key, ruleLaneOf(key))
  return LANES.get(key)!
}
const readyOf = (rows: RuleRows): Extract<RuleRows, { kind: 'ready' }> => {
  if (rows.kind !== 'ready') throw new Error(`[test setup] the rule rows are ${rows.kind}`)
  return rows
}
const inputOf = (settings: SpendingRule, rows: Extract<RuleRows, { kind: 'ready' }>, future: 'steady' | 'rough', working = false): RuleChartInput => ({
  settings,
  rows,
  future,
  axis: comparisonAxis(rows.meta, 'years'),
  self: copy.probabilityRuleSelfPlan,
  tail: ['TAIL'],
  updating: false,
  medicalApart: false,
  working,
})
const guard = (i: RuleChartInput): GuardrailsChartView => {
  const v = guardrailsChart(i)
  if (v === null) throw new Error('[test setup] no Guardrails chart')
  return v
}

// ── A hand fixture: one Guardrails future with what no seed carries ─────────────────────────────────────────────────
const BASE = lane('budgetguardrails')
const META = BASE.meta
const START = META.startCalendarYear
const TEST = (x: number, o: Partial<NonNullable<LedgerRuleYear['test']>> = {}): NonNullable<LedgerRuleYear['test']> => ({
  x,
  cutLine: 1.2,
  raiseLine: 0.8,
  levelLine: 0.04,
  cutOpen: true,
  raiseOpen: true,
  raiseBlockedByLevel: false,
  ...o,
})
const ROW = (t: number, ry: Partial<LedgerRuleYear>): LedgerYearRow =>
  ({ t, ranOut: false, alive: [true, true], ruleYear: { watchedRate: 0.05, livingTaken: 60_000 - t * 100, livingEntered: 60_000, events: 0, ...ry } }) as unknown as LedgerYearRow
const FIXTURE: readonly LedgerYearRow[] = [
  ROW(0, { test: TEST(1) }),
  ROW(1, { test: TEST(1.25), events: RULE_EVENT.cut }),
  ROW(2, { test: TEST(0.75), events: RULE_EVENT.raise }),
  ROW(3, { test: TEST(0.7, { raiseBlockedByLevel: true }), watchedRate: 0.0512 }),
  ROW(4, { test: TEST(1.3), events: RULE_EVENT.cutWithheld, heldCut: { causes: ['watched-covered', 'landing-covered'], drew: true } }),
  ROW(5, { test: TEST(0.7), events: RULE_EVENT.raiseWithheld }),
  ROW(6, { test: TEST(1), events: RULE_EVENT.skip }),
  ROW(7, { test: TEST(1.3, { cutOpen: false, raiseOpen: false }), events: RULE_EVENT.skipWithheld, heldSkip: { causes: ['essentials'], drew: true } }),
  ROW(8, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars' }),
]
const GUARDRAILS: GuardrailsSettings = { style: 'guardrails', cutBeforeAge: 80, raiseBeforeAge: 80, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: true, startingRate: 'calculated' }
const fixtureRows = (rows: readonly LedgerYearRow[] = FIXTURE): Extract<RuleRows, { kind: 'ready' }> => ({ kind: 'ready', steady: rows, rough: rows, meta: { ...META, route: 'spine' }, updating: false, answerKey: 'k' })
const year = (t: number) => START + t

describe('the Guardrails view: every drawn figure is a row field', () => {
  const v = guard(inputOf(GUARDRAILS, fixtureRows(), 'steady'))

  it('the bars are the raw x of each tested year (the series holds the row exactly; only the label multiplies)', () => {
    const tested = FIXTURE.filter((r) => r.ruleYear!.test !== undefined)
    expect(v.check.bars.map((b) => b.year)).toEqual(tested.map((r) => year(r.t)))
    for (const [i, b] of v.check.bars.entries()) expect(Object.is(b.value, tested[i]!.ruleYear!.test!.x), `${b.year}`).toBe(true)
    expect(v.check.bars[1]!.point).toBe(slots.rdRuleBarPoint(slots.rdRuleAt('Year', year(1), year(1)), '125', copy.spendStyleGuardrails, formatDeltaDollar(59_900), formatDeltaDollar(60_000)))
  })

  it('a year with no test is a blank slot with its own sentence, never a bar at 0', () => {
    expect(v.check.bars.some((b) => b.year === year(8))).toBe(false)
    expect(v.check.blanks).toEqual([{ year: year(8), value: 0, point: slots.rdRuleBlankPoint(slots.rdRuleAt('Year', year(8), year(8)), slots.rdRuleNoRails('no-entered-dollars', [year(8)])) }])
  })

  it('the cut and raise lines stand only in the years their records say the move is open, at the row’s own line value', () => {
    const cut = v.check.lines.find((l) => l.id === 'cut')!
    const raise = v.check.lines.find((l) => l.id === 'raise')!
    expect(cut.points).toEqual([0, 1, 2, 3, 4, 5, 6].map((t) => ({ year: year(t), value: 1.2 })))
    expect(raise.points).toEqual([0, 1, 2, 3, 4, 5, 6].map((t) => ({ year: year(t), value: 0.8 })))
    expect(cut.name).toBe(slots.rdRuleCutLine('120'))
    expect(raise.name).toBe(slots.rdRuleRaiseLine('80'))
    // Each ends before the last drawn year: the sentence names the record's last open year and the settings' age.
    expect(v.checkNotes).toContain(slots.rdRuleLineEnds('cut', year(6), 80))
    expect(v.checkNotes).toContain(slots.rdRuleLineEnds('raise', year(6), 80))
  })

  it('a cut and a raise carry a triangle on both charts on the flag’s year; the skip its own mark on the spending chart only', () => {
    const at = (marks: GuardrailsChartView['check']['marks'], id: string) => marks.find((m) => m.id === id)!.points.map((p) => p.year)
    expect(at(v.check.marks, 'cut')).toEqual([year(1)])
    expect(at(v.check.marks, 'raise')).toEqual([year(2)])
    expect(v.check.marks.map((m) => m.id)).toEqual(['cut', 'raise'])
    expect(at(v.spend.marks, 'cut')).toEqual([year(1)])
    expect(at(v.spend.marks, 'raise')).toEqual([year(2)])
    expect(at(v.spend.marks, 'skip')).toEqual([year(6)])
    // Each mark sits over its own bar (the check) or over the year's higher figure (spending), lifted by the top's share.
    expect(v.check.marks[0]!.points[0]!.value).toBeCloseTo(1.25 + v.check.top * RULE_MARK_LIFT, 12)
  })

  it('the spending area and the dashed line are the row’s living spending taken and as entered', () => {
    expect(v.spend.taken.map((p) => p.value)).toEqual(FIXTURE.filter((r) => r.ruleYear!.livingTaken !== undefined).map((r) => r.ruleYear!.livingTaken))
    expect(v.spend.lines.find((l) => l.id === 'entered')!.points.map((p) => p.value)).toEqual(FIXTURE.map((r) => r.ruleYear!.livingEntered))
  })

  it('a held cut and skip name their recorded causes; a held raise, a raise the level line stopped and a year with no rails their own fact', () => {
    const heldCut = slots.rdRuleHeldWhy('cut', [year(4)], ['watched-covered', 'landing-covered'], undefined, true, copy.probabilityRuleEssentialsBudget)
    expect(v.checkNotes).toContain(heldCut)
    expect(v.checkNotes).toContain(slots.rdRuleHeld('raise', [year(5)]))
    // The raise's level is four fifths of the start year's drawn share (row 0: 5%; `guardrailsDue`'s level line), that share
    // to the hundredth of a percent, trailing zeros dropped.
    expect(v.checkNotes).toContain(slots.rdRuleBlocked([{ year: year(3), pct: '5.1', value: 0.0512 }], '4.0', 'four fifths', { kind: 'start', pct: '5', year: year(0), self: copy.probabilityRuleSelfPlan }))
    expect(v.checkNotes).toContain(slots.rdRuleNoRails('no-entered-dollars', [year(8)]))
    const heldSkip = slots.rdRuleHeldWhy('skip', [year(7)], ['essentials'], undefined, true, copy.probabilityRuleEssentialsBudget)
    expect(v.spendNotes).toEqual([slots.rdRuleFired('cut', true, [year(1)]), slots.rdRuleFired('raise', false, [year(2)]), slots.rdRuleFired('skip', false, [year(6)]), heldSkip])
    // The held sentences come before the line-ends notes (the council's same-commit list).
    expect(v.checkNotes.indexOf(heldCut)).toBeLessThan(v.checkNotes.indexOf(slots.rdRuleLineEnds('cut', year(6), 80)))
    // Each is built once and read by the description and the held year's own point.
    expect(v.check.description).toContain(heldCut)
    expect(v.check.bars.find((b) => b.year === year(4))!.point).toBe(`${slots.rdRuleBarPoint(slots.rdRuleAt('Year', year(4), year(4)), '130', copy.spendStyleGuardrails, formatDeltaDollar(59_600), formatDeltaDollar(60_000))} ${heldCut}`)
    expect(v.spend.description).toContain(heldSkip)
    expect(v.spend.taken.find((p) => p.year === year(7))!.point.endsWith(` ${heldSkip}`)).toBe(true)
  })

  it('the descriptions name each cut, raise and skip year, the lines’ values and where they end, and the blank year', () => {
    for (const s of [slots.rdRuleFired('cut', true, [year(1)]), slots.rdRuleFired('skip', false, [year(6)]), slots.rdRuleLineEnds('cut', year(6), 80), slots.rdRuleNoRails('no-entered-dollars', [year(8)])])
      expect(v.check.description).toContain(s)
    expect(v.check.description).toContain(`${slots.rdRuleCutLine('120')}.`)
    expect(v.spend.description).toContain(slots.rdRuleFired('raise', false, [year(2)]))
  })

  it('the completeness law holds on the fixture, and a bar past a drawn line with no sentence is found (the check is not vacuous)', () => {
    expect(ruleCompletenessGaps(fixtureRows().meta, FIXTURE, [FIXTURE])).toEqual([])
    const planted = [...FIXTURE.slice(0, 8), ROW(8, { test: TEST(1.4) })]
    expect(ruleCompletenessGaps(fixtureRows().meta, planted, [planted])).toEqual([`${year(8)}: past the cut line with no sentence`])
    const blank = [...FIXTURE.slice(0, 8), ROW(8, { events: 0 })]
    expect(ruleCompletenessGaps(fixtureRows().meta, blank, [blank])).toEqual([`${year(8)}: a blank year with no sentence`])
  })

  it('the pair’s one lead paragraph: the explainer naming the check, then the warning; neither among the check’s notes', () => {
    expect(v.lead).toBe(`${[copy.rdRuleExplainerLead, copy.rdRuleExplainerMatch, copy.rdRuleExplainerHigher].join(' ')} ${slots.rdRuleBarDoesntShow('100', null)}`)
    expect(v.lead.startsWith('In the rule’s yearly check, each bar compares')).toBe(true)
    expect(v.lead).not.toContain('beside it')
    expect(v.lead).not.toContain('on plan')
    expect(v.checkNotes.some((n) => n.includes('Each bar compares') || n.includes('each bar compares') || n.includes('doesn’t show whether both fell'))).toBe(false)
  })

  it('every line speaks its name once: the series says only its further words; the chart’s description reads both', () => {
    const cut = v.check.lines.find((l) => l.id === 'cut')!
    expect(cut.more).toBe(slots.rdRuleLineEnds('cut', year(6), 80))
    expect(cut.more).not.toContain(cut.name)
    expect(v.check.description).toContain(`${cut.name}. ${cut.more}`)
    expect(v.spend.lines.find((l) => l.id === 'entered')!.more).toBe('')
  })

  it('the odds pointer closes the metrics where no line gives it (a fired future); the rule’s own run is named where it lasts', () => {
    expect(v.metrics.at(-1)).toBe(slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan))
    expect(v.metrics).toContain(slots.rdRuleShortNone(copy.spendStyleGuardrails, true))
    expect(v.metrics.join(' ')).not.toContain(slots.rdShortNone(true))
  })

  it('the check’s ticks are whole percents from 0 and the 100 tick reads "100%" and nothing else', () => {
    expect(v.check.ticks[0]).toEqual({ value: 0, label: '0%' })
    expect(v.check.ticks.filter((t) => t.value === 1)).toEqual([{ value: 1, label: '100%' }])
  })
})

describe('fired is a RULE_FIRED bit on a present row, never events === 0', () => {
  it('a future whose rows carry only observations (held at the essentials, a reset) says nothing fired and draws no mark', () => {
    const quiet = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1), events: RULE_EVENT.heldAtEssentials }), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) })]
    const v = guard(inputOf(GUARDRAILS, fixtureRows(quiet), 'rough'))
    expect(v.spendNotes[0]).toBe(copy.rdRuleNothingFired)
    expect([...v.check.marks, ...v.spend.marks].every((m) => m.points.length === 0), 'the marks series are there, empty').toBe(true)
    expect(v.spend.marks.map((m) => m.id)).toEqual(['cut', 'raise', 'skip'])
    expect(v.checkNotes).toContain(slots.rdRuleRestart(year(2), true))
  })

  it('the restart says what 100% means after it only where a tested year follows it in this future', () => {
    // A tested year after the death: the whole sentence.
    expect(slots.rdRuleRestart(2043, true)).toMatch(/From 2044, 100% means your spending and your savings have moved together since 2043\.$/)
    // No tested year after it (every later year has no rails): the sentence stops at "no check that year".
    const after = [ROW(0, { test: TEST(1) }), ROW(1, { events: RULE_EVENT.reset }), ROW(2, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' }), ROW(3, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' })]
    const v = guard(inputOf(GUARDRAILS, fixtureRows(after), 'rough'))
    expect(v.checkNotes).toContain(slots.rdRuleRestart(year(1), false))
    expect(v.checkNotes.join(' ')).not.toContain(`From ${year(2)}, 100% means`)
    expect(slots.rdRuleRestart(year(1), false)).toBe(`In ${year(1)} one of you is on your own and the rule starts over. It makes no check that year.`)
    // The seed that showed it: budgetguardrails' rough future dies in 2043 and has no rails from 2044.
    const l = lane('budgetguardrails')
    const rough = guard(inputOf(l.settings, readyOf(l.rows), 'rough'))
    expect(rough.checkNotes).toContain(slots.rdRuleRestart(2043, false))
    const steady = guard(inputOf(l.settings, readyOf(l.rows), 'steady'))
    expect(steady.checkNotes).toContain(slots.rdRuleRestart(2043, true))
  })

  it('a future with only skips shows its skip marks and names them, never the nothing-fired sentence', () => {
    const skips = [ROW(0, { test: TEST(1), events: RULE_EVENT.skip }), ROW(1, { test: TEST(1) }), ROW(2, { test: TEST(1), events: RULE_EVENT.skip })]
    const v = guard(inputOf(GUARDRAILS, fixtureRows(skips), 'rough'))
    expect(v.spend.marks.find((m) => m.id === 'skip')!.points.map((p) => p.year)).toEqual([year(0), year(2)])
    expect(v.spendNotes).toEqual([slots.rdRuleFired('skip', true, [year(0), year(2)])])
    expect(v.spend.description).not.toContain(copy.rdRuleNothingFired)
  })

  it('the steady future with a calculated rate says the rule never acts on a steady market (budgetguardrails, every bar 100%)', () => {
    const l = lane('budgetguardrails')
    const v = guard(inputOf(l.settings, readyOf(l.rows), 'steady'))
    expect(v.checkNotes).toContain(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan))
    expect(v.spendNotes).not.toContain(copy.rdRuleNothingFired)
    expect(v.check.bars.every((b) => Math.round(b.value * 100) === 100)).toBe(true)
  })
})

describe('a typed starting rate and a first death take their own words', () => {
  const typedLead = (typed: string, own: string | null, level: string, restart: number | null, startT = 0): string =>
    `${[copy.rdRuleExplainerLead, slots.rdRuleTypedStart(typed, year(startT), copy.probabilityRuleSelfPlan, own, level), copy.rdRuleExplainerHigher].join(' ')} ${slots.rdRuleBarDoesntShow(level, restart)}`

  it('typed: the share typed, the share the side drew in the start year, and the level own ÷ typed (5.08 ÷ 4.0: 127%)', () => {
    const rows = [ROW(0, { test: TEST(1.27), watchedRate: 0.0508 }), ROW(1, { test: TEST(1.1) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('4.0', '5.1', '127', null))
    expect(v.lead).not.toContain(copy.rdRuleExplainerMatch)
    // Above 100 a cut comes sooner, not later: never the cut-line clause.
    expect(v.lead).not.toContain('further behind')
    // Never the steady sentence under a typed rate.
    expect(v.checkNotes).not.toContain(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan))
  })

  it('typed above the plan’s own share (4.2 ÷ 5.0: 84%): the cut-line clause, and the bar-doesn’t-show line at 84%', () => {
    const rows = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('5.0', '4.2', '84', null))
    expect(slots.rdRuleTypedStart('5.0', 2026, 'your plan', '4.2', '84')).toBe(
      'You typed the rule’s starting share, 5.0%. In 2026 your plan drew 4.2% of savings, so the bars start at 84%, not at 100%, and savings must fall further behind before a bar reaches the cut line.',
    )
  })

  it('typed, with a tested year after the first death’s restart: the level scoped before it, 100% from the year after', () => {
    const rows = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) }), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('5.0', '4.2', '84', year(2)))
    expect(slots.rdRuleBarDoesntShow('84', 2043)).toBe(
      'A bar near 84% before 2043, or near 100% from 2044, doesn’t show whether both fell: when they fall together the bar barely moves. The living spending chart shows your spending.',
    )
    // No tested year after the restart: the unscoped form.
    const ends = [...rows.slice(0, 3), ROW(3, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' })]
    expect(guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(ends), 'steady')).lead).toBe(typedLead('5.0', '4.2', '84', null))
    // A calculated start rests at 100% on both sides of a restart: never scoped.
    expect(guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady')).lead.endsWith(slots.rdRuleBarDoesntShow('100', null))).toBe(true)
  })

  it('the level comes from the start year’s row, never the first tested bar: a start year that drew nothing reads 100%', () => {
    // The start year has no rails (it drew nothing); the first tested bar reads 110%.
    const rows = [ROW(0, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars', watchedRate: 0 }), ROW(1, { test: TEST(1.1), watchedRate: 0.05 })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('4.0', null, '100', null))
    expect(v.lead).not.toContain('110%')
  })

  it('a raise the level line stopped names where its level comes from: the typed share, and after a restart that year’s drawn share', () => {
    const rows = [
      ROW(0, { test: TEST(0.84), watchedRate: 0.042 }),
      ROW(1, { test: TEST(0.7, { raiseBlockedByLevel: true, levelLine: 0.04 }), watchedRate: 0.045 }),
      ROW(2, { events: RULE_EVENT.reset, watchedRate: 0.06 }),
      ROW(3, { test: TEST(0.7, { raiseBlockedByLevel: true, levelLine: 0.048 }), watchedRate: 0.051 }),
    ]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.checkNotes).toContain(slots.rdRuleBlocked([{ year: year(1), pct: '4.5', value: 0.045 }], '4.0', 'four fifths', { kind: 'typed', pct: '5.0' }))
    expect(v.checkNotes).toContain(slots.rdRuleBlocked([{ year: year(3), pct: '5.1', value: 0.051 }], '4.8', 'four fifths', { kind: 'restart', pct: '6', year: year(2), self: copy.probabilityRuleSelfPlan }))
    // A start year's share whose one-decimal form would not multiply to the level's (5.4%: four fifths is 4.32, printed 4.4):
    // to the hundredth, 5.44, whose four fifths rounds to it.
    const odd = [ROW(0, { test: TEST(1), watchedRate: 0.0544 }), ROW(1, { test: TEST(0.7, { raiseBlockedByLevel: true, levelLine: 0.8 * 0.0544 }), watchedRate: 0.062 })]
    expect(guard(inputOf(GUARDRAILS, fixtureRows(odd), 'rough')).checkNotes).toContain(
      slots.rdRuleBlocked([{ year: year(1), pct: '6.2', value: 0.062 }], '4.4', 'four fifths', { kind: 'start', pct: '5.44', year: year(0), self: copy.probabilityRuleSelfPlan }),
    )
    expect(slots.rdRuleBlocked([{ year: 2047, pct: '6.2', value: 0.062 }], '4.4', 'four fifths', { kind: 'start', pct: '5.5', year: 2035, self: 'your plan' })).toBe(
      'In 2047 the bar was under the raise line and no raise came: a raise also waits until the share of your savings you draw in a year is under 4.4%, four fifths of the 5.5% your plan drew in 2035, its first year under the rule. It was 6.2% in 2047.',
    )
  })

  it('a first bar that prints 100% ends at "so the bars start at 100%."', () => {
    expect(slots.rdRuleTypedStart('4.0', 2033, 'your plan', '4.0', '100')).toMatch(/so the bars start at 100%\.$/)
  })
})

describe('a failed rule pass shows R16’s unread words, never "nothing fired" (KTD6)', () => {
  it('a planted throw in the lane’s rough rule pass: no rows, the rule unread, the chart’s words unread', () => {
    const failed = ruleLaneOf('budgetguardrails', 'throw')
    expect(failed.rows.kind).toBe('unread')
    const l = lane('budgetguardrails')
    const plan = tableRunFor(answerOf('budgetguardrails'))
    if (plan.kind !== 'run' || plan.views.steady.kind !== 'run') throw new Error('[test setup]')
    const rows = simulate(plan.views.steady.request.params, plan.views.steady.request.seed, plan.views.steady.request.options) as { distribution: { ledgerRows: readonly LedgerYearRow[] } }
    const side: RunSide = {
      id: 'compared',
      title: 'Your plan',
      mid: 'your plan',
      rows: { kind: 'ready', rows: rows.distribution.ledgerRows, meta: l.meta, updating: false, answerKey: l.answerKey },
      plan: true,
      rule: { settings: failed.settings, rows: failed.rows },
    }
    const view = retirementDetailsView({ ...analysisInput(side, null), chart: 'rule:compared' })
    expect(view.kind).toBe('words')
    expect(view.kind === 'words' && view.words).toBe(slots.probabilityRuleUnreadFailed(copy.spendStyleGuardrails))
    expect(JSON.stringify(view)).not.toContain(copy.rdRuleNothingFired)
  })

  it('the two futures’ parts: an error or a wait holds the chart, two answers never mix', () => {
    const rows = { kind: 'rows', rows: FIXTURE, meta: META } as const
    const ready = (answerKey: string): PartView<RuleYield> => ({ kind: 'ready', value: rows, answerKey, updating: false })
    expect(ruleRowsOf({ kind: 'loading' }, ready('a'), false).kind).toBe('loading')
    expect(ruleRowsOf({ kind: 'error' }, ready('a'), false).kind).toBe('error')
    expect(ruleRowsOf(ready('a'), ready('b'), false).kind).toBe('loading')
    expect(ruleRowsOf(ready('a'), { kind: 'ready', value: { kind: 'refused' }, answerKey: 'a', updating: false }, false)).toMatchObject({ kind: 'ready', rough: null })
    expect(ruleRowsOf(ready('a'), ready('a'), true)).toMatchObject({ kind: 'ready', updating: true })
  })
})

const analysisInput = (compared: RunSide, alternative: RunSide | null): AnalysisInput => ({
  future: 'steady',
  compared,
  alternative,
  timeAxis: 'years',
  stateClause: null,
  roughYears: { start: 1966, end: 1995, years: 30, dropStart: 1973 },
  readOnly: false,
  planFan: null,
  styleOnly: null,
})

describe('the chart menu offers a rule’s chart only by each side’s own style', () => {
  const g: SideRule = { settings: GUARDRAILS, rows: { kind: 'loading' } }
  const fc: SideRule = { settings: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }, rows: { kind: 'loading' } }

  it('one side with no style: no rule item', () => {
    expect(detailsMenu([{ id: 'compared', mid: 'your plan' }]).map((m) => m.id)).toEqual(['income:compared', 'rate:compared', 'spending:compared'])
  })

  it('one side with Guardrails: its item right after its Spending item, named in-sentence', () => {
    const menu = detailsMenu([{ id: 'compared', mid: 'your plan', rule: g }])
    expect(menu.map((m) => m.id)).toEqual(['income:compared', 'rate:compared', 'spending:compared', 'rule:compared'])
    expect(menu.at(-1)!.label).toBe(slots.rdGuardrailsOf('your plan'))
  })

  it('two sides: each by its own style (a Floor and Ceiling what-if beside an unstyled plan; then Guardrails beside Floor and Ceiling)', () => {
    const one = detailsMenu([
      { id: 'alternative', mid: 'new what-if', rule: fc },
      { id: 'compared', mid: 'your plan' },
    ])
    expect(one.map((m) => m.id)).toEqual(['income:alternative', 'income:compared', 'income-comparison', 'rate:alternative', 'rate:compared', 'spending:alternative', 'rule:alternative', 'spending:compared', 'spending-comparison'])
    expect(one.find((m) => m.id === 'rule:alternative')!.label).toBe(slots.rdFloorCeilingOf('new what-if'))
    const both = detailsMenu([
      { id: 'alternative', mid: 'new what-if', rule: g },
      { id: 'compared', mid: 'your plan', rule: fc },
    ])
    expect(both.filter((m) => m.id.startsWith('rule:')).map((m) => m.label)).toEqual([slots.rdGuardrailsOf('new what-if'), slots.rdFloorCeilingOf('your plan')])
  })

  it('a side asked for whose style is gone falls back to that kind on your plan’s side, else the first chart', () => {
    const view = retirementDetailsView({
      ...analysisInput({ id: 'compared', title: 'Your plan', mid: 'your plan', rows: { kind: 'loading' } }, null),
      chart: 'rule:compared',
    })
    expect(view.chart).toBe('income:compared')
  })
})

describe('the check’s top passes 200% only where a bar or its mark needs it (round 2)', () => {
  const topOf = (key: string) => {
    const l = lane(key)
    return guard(inputOf(l.settings, readyOf(l.rows), 'steady')).check.top
  }
  it('budgetguardrails and dateguardrails top at 200%; datencguardrails, whose highest reading is 196%, at 250%', () => {
    expect(topOf('budgetguardrails')).toBe(2)
    expect(topOf('dateguardrails')).toBe(2)
    expect(topOf('datencguardrails')).toBe(2.5)
  })
  it('the top is the larger of 200% and the highest reading plus a mark’s room; every mark sits inside it', () => {
    const room = 2 * (RULE_MARK_LIFT + RULE_MARK_ROOM)
    expect(checkAxis(2 - room - 0.01, []).at(-1)!.value, 'a reading whose mark’s room fits under 200%').toBe(2)
    expect(checkAxis(2 - room + 0.01, []).at(-1)!.value, 'one whose room does not').toBe(2.5)
    expect(checkAxis(2.6, []).at(-1)!.value, 'the planted 2.6, no mark on it').toBe(3)
    const marked26 = checkAxis(2.6, [2.6]).at(-1)!.value
    expect(2.6 + marked26 * (RULE_MARK_LIFT + RULE_MARK_ROOM), 'the planted 2.6 with a cut on it: its mark inside the top').toBeLessThanOrEqual(marked26)
    expect(marked26, 'the next nice top up').toBe(4)
    const marked = guard(inputOf(GUARDRAILS, fixtureRows([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1.9), events: RULE_EVENT.cut })]), 'steady')).check
    expect(marked.top).toBe(2.5)
    const mark = marked.marks.find((m) => m.id === 'cut')!.points[0]!
    expect(mark.value + marked.top * RULE_MARK_ROOM).toBeLessThanOrEqual(marked.top)
  })
})

describe('one scale per side across both futures; the lines hold still', () => {
  for (const key of ['budgetguardrails', 'dateguardrails', 'datencguardrails'] as const) {
    it(`${key}: the steady and rough options carry the same y axis and the same line data`, () => {
      const l = lane(key)
      const rows = readyOf(l.rows)
      const [s, r] = (['steady', 'rough'] as const).map((f) => guard(inputOf(l.settings, rows, f)))
      expect(s!.years, '[test setup] both futures draw the same years').toEqual(r!.years)
      const opts = [s!, r!].map((v) =>
        yearBarsOptions({
          sources: [{ id: 'check', name: v.check.title, colorIndex: 4, pattern: 'solid', points: v.check.bars }],
          ticks: v.check.ticks,
          valueText: String,
          pointWords: String,
          words: { title: 't', description: v.check.description, credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
          height: 236,
          axisTitle: v.axisTitle,
          axisOffset: v.axisOffset,
          legend: true,
          rule: { blanks: v.check.blanks, lines: v.check.lines, marks: v.check.marks, years: v.years },
        }),
      )
      // The axes' own figures (the tick formatter is a function, a new one per build: its labels are the ticks', compared).
      const axis = (o: (typeof opts)[number]) => {
        const { labels: _l, ...y } = o.yAxis as Record<string, unknown>
        return { y, x: o.xAxis }
      }
      expect(axis(opts[0]!)).toEqual(axis(opts[1]!))
      expect(s!.check.ticks).toEqual(r!.check.ticks)
      const lineData = (o: (typeof opts)[number]) => (o.series ?? []).filter((x) => String(x.id).startsWith('rule-line-') || String(x.id).startsWith('rule-halo-')).map((x) => ({ id: x.id, data: (x as { data?: unknown }).data }))
      expect(lineData(opts[0]!).length, '[test setup] the lines drew').toBeGreaterThan(0)
      expect(lineData(opts[0]!)).toEqual(lineData(opts[1]!))
      expect(s!.spend.ticks).toEqual(r!.spend.ticks)
    })
  }

  it('a planted x of 2.6 stays inside the frame: the top clears every bar and every mark with a triangle’s room', () => {
    const big = FIXTURE.map((r) => (r.t === 1 ? ROW(1, { test: TEST(2.6), events: RULE_EVENT.cut }) : r))
    const v = guard(inputOf(GUARDRAILS, fixtureRows(big), 'steady'))
    const o = yearBarsOptions({
      sources: [{ id: 'check', name: 'c', colorIndex: 4, pattern: 'solid', points: v.check.bars }],
      ticks: v.check.ticks,
      valueText: String,
      pointWords: String,
      words: { title: 't', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
      height: 236,
      axisTitle: v.axisTitle,
      axisOffset: v.axisOffset,
      legend: true,
      rule: { blanks: v.check.blanks, lines: v.check.lines, marks: v.check.marks, years: v.years },
    })
    const max = (o.yAxis as { max: number }).max
    // A mark's radius at the plot's smallest height (the phone's chart less its legend and axes, about 150 px).
    const markRoom = (RULE_MARK_RADIUS / 150) * max
    for (const s of o.series ?? []) for (const p of ((s as { data?: { y?: number | null }[] }).data ?? [])) if (typeof p.y === 'number') expect(p.y + (String(s.id).startsWith('rule-mark') ? markRoom : 0), `${s.id}`).toBeLessThanOrEqual(max)
    expect(max).toBeGreaterThan(2.6)
  })
})

describe('the completeness law over the Guardrails seeds’ rule rows, both futures', () => {
  // Floor and Ceiling reads no test (its rows carry none by design), so the law is Guardrails': `floorceiling` is read
  // below by its own sentences.
  for (const key of ['budgetguardrails', 'dateguardrails', 'datencguardrails'] as const) {
    for (const future of ['steady', 'rough'] as const) {
      it(`${key} · ${future}: every bar past a drawn line, and every blank year, carries a sentence`, () => {
        const rows = readyOf(lane(key).rows)
        const shown = future === 'steady' ? rows.steady : rows.rough!
        expect(shown.length, '[test setup] the lane ran').toBeGreaterThan(10)
        expect(ruleCompletenessGaps(rows.meta, shown, [rows.steady, rows.rough!])).toEqual([])
      })
    }
  }
})

describe('Floor and Ceiling’s one chart', () => {
  const l = lane('floorceiling')
  const rows = readyOf(l.rows)

  it('the limits run every drawn year, each the row’s own bounds; the limit words carry the side’s percents', () => {
    const v = floorCeilingChart(inputOf(l.settings, rows, 'rough'))!
    const drawn = rows.rough!.filter((r) => !r.ranOut)
    expect(v.spend.lines.find((x) => x.id === 'lower')!.points.map((p) => p.value)).toEqual(drawn.map((r) => r.ruleYear!.bounds!.lower))
    expect(v.spend.lines.find((x) => x.id === 'upper')!.points.map((p) => p.value)).toEqual(drawn.map((r) => r.ruleYear!.bounds!.upper))
    expect(v.spend.lines.map((x) => x.name)).toEqual([copy.rdRuleEntered, slots.rdRuleLowerLimit('85'), slots.rdRuleUpperLimit('120')])
    // Its description names its main series first (U10's B-O2), each line once.
    expect(v.spend.description.startsWith(`${copy.rdRuleTakenFloorCeiling}. ${copy.rdRuleEntered}. ${slots.rdRuleLowerLimit('85')}.`)).toBe(true)
    // Never the bare word for the essentials (R21): every word the chart and its column print.
    const words = [...v.spend.lines.map((x) => x.name), v.spend.takenName, v.spend.description, ...v.metrics, ...v.notes, ...v.spend.taken.map((p) => p.point)]
    for (const w of words) expect(w).not.toMatch(/\bfloor\b(?! and Ceiling)/i)
  })

  it('the steady future moved nothing (each year at a cent): its sentence says the rule never moves a steady market, for any plan; the rough one names its years at the lower limit', () => {
    const steady = floorCeilingChart(inputOf(l.settings, rows, 'steady'))!
    expect(steady.notes).toContain(slots.rdRuleFloorCeilingSteady(copy.probabilityRuleSelfPlan))
    expect(steady.notes).not.toContain(copy.rdFloorCeilingNothingMoved)
    // That sentence carries the pointer to the odds, so the metrics do not repeat it.
    expect(steady.metrics).not.toContain(slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan))
    const rough = floorCeilingChart(inputOf(l.settings, rows, 'rough'))!
    expect(rough.notes).not.toContain(copy.rdFloorCeilingNothingMoved)
    expect(rough.notes).not.toContain(slots.rdRuleFloorCeilingSteady(copy.probabilityRuleSelfPlan))
    // A rough future that moved nothing keeps the plain words (a fixture whose taken equals entered every year).
    const flat = rows.rough!.map((r) => ({ ...r, ruleYear: { ...r.ruleYear!, livingTaken: r.ruleYear!.livingEntered, events: 0 } }))
    expect(floorCeilingChart(inputOf(l.settings, { ...rows, rough: flat }, 'rough'))!.notes).toContain(copy.rdFloorCeilingNothingMoved)
    const lower = rows.rough!.filter((r) => (r.ruleYear!.events & RULE_EVENT.atLowerBound) !== 0).map((r) => START + r.t)
    expect(lower.length, '[test setup] the rough future sits at its lower limit').toBeGreaterThan(0)
    expect(rough.notes).toContain(slots.rdRuleAtLimit('lower', lower))
  })

  it('whether a year moved is taken against entered at a cent, never the events', () => {
    const r = (taken: number) => ROW(0, { livingTaken: taken, livingEntered: 65_600 })
    expect(floorCeilingMoved(r(65_599.99999999997))).toBe(false)
    expect(floorCeilingMoved(r(65_599.98))).toBe(true)
  })

  it('the key figure is the rule rows’ own two sums', () => {
    const v = floorCeilingChart(inputOf(l.settings, rows, 'rough'))!
    const drawn = rows.rough!.filter((r) => !r.ranOut)
    const sum = (k: 'livingTaken' | 'livingEntered') => drawn.reduce((s, x) => s + x.ruleYear![k]!, 0)
    expect(v.metrics[0]).toContain(`with ${copy.spendStyleFloorCeiling}, living spending adds up to about $`)
    expect(sum('livingTaken')).toBeLessThan(sum('livingEntered'))
  })
})

describe('the spending chart’s options draw the rows', () => {
  it('Floor and Ceiling: the area and the three stepped lines, every series still, its marks none', () => {
    const l = lane('floorceiling')
    const v = floorCeilingChart(inputOf(l.settings, readyOf(l.rows), 'rough'))!
    const o = ruleSpendOptions({
      taken: { name: v.spend.takenName, points: v.spend.taken },
      lines: v.spend.lines,
      marks: v.spend.marks,
      ticks: v.spend.ticks,
      years: v.years,
      axisTitle: v.axisTitle,
      axisOffset: v.axisOffset,
      words: { title: 't', description: v.spend.description, credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
      height: 236,
    })
    expect((o.series ?? []).map((s) => s.id)).toEqual(['rule-taken', 'rule-line-entered', 'rule-line-lower', 'rule-line-upper'])
    expect((o.series ?? []).every((s) => (s as { animation?: unknown }).animation === false)).toBe(true)
    // The area's real points are the rows' taken (the pads at each run's ends carry no sentence and are never spoken).
    const area = (o.series![0] as { data: { y: number | null; custom?: { point?: string; pad?: true } }[] }).data
    expect(area.filter((p) => p.custom?.pad !== true && p.y !== null).map((p) => p.y)).toEqual(v.spend.taken.map((p) => p.value))
  })
})

describe('U10’s fix round, section B, on the seeds’ own rule rows', () => {
  const g = (key: string, future: 'steady' | 'rough', working = false) => {
    const l = lane(key)
    return guard(inputOf(l.settings, readyOf(l.rows), future, working))
  }

  it('budgetguardrails’ rough future: the rule’s own run lasts, and as entered the plan ran out by 2044 (measured ruling 3)', () => {
    const v = g('budgetguardrails', 'rough')
    expect(v.metrics).toEqual([
      expect.stringMatching(/^In this future, with Guardrails, living spending adds up to about \$[\d,]+ from 2026 to 2049\. The spending you entered adds up to about \$[\d,]+ over the same years\.$/),
      expect.stringMatching(/^It cut spending in /),
      'With Guardrails, no year runs out of money in the rough market.',
      'With the spending you entered, this future would have used up your savings by 2044.',
      'Probability shows whether your plan lasts.',
    ])
    // The steady future has no as-entered run-out, and its quiet sentence already points at Probability.
    const steady = g('budgetguardrails', 'steady')
    expect(steady.metrics.some((m) => m.startsWith('With the spending you entered'))).toBe(false)
    expect(steady.metrics).not.toContain(slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan))
  })

  it('budgetguardrails: the years at the essentials print their dollars (Probability’s $41,600 for the two of you, $38,000 for one), and the first death’s step in the spending as entered is said', () => {
    const rough = g('budgetguardrails', 'rough')
    expect(rough.spendNotes).toContain('Each year from 2038 to 2049 spending stood at your essentials: $38,000 to $41,600 a year, depending on the year.')
    for (const v of [rough, g('budgetguardrails', 'steady')]) expect(v.spendNotes.at(-1)).toBe('In 2043 one of you is on your own, so the spending as entered steps down to your plan’s figure for one person.')
  })

  it('datencguardrails’ rough future: each held cut names the cause its row records (income paid both years), with the taxes-and-premiums line', () => {
    const v = g('datencguardrails', 'rough')
    expect(v.checkNotes).toContain(
      'Each year from 2036 to 2039 a cut was due and moved no spending: your income already paid that year’s and the next year’s spending with Guardrails, so B9’s rule held the cut back. Your savings still paid that year’s taxes and health premiums.',
    )
    expect(v.checkNotes.some((n) => /^(In|Each year).* a cut was due and moved no spending\.$/.test(n)), 'no held cut left without its cause').toBe(false)
  })

  it('a still-working plan’s lead says the pair is drawn at its date with spending as entered (datencguardrails: 2026)', () => {
    const v = g('datencguardrails', 'steady', true)
    expect(v.lead.endsWith(slots.rdRuleStillWorking(2026, copy.spendStyleGuardrails, true))).toBe(true)
    // An already-retired plan's lead carries none.
    expect(g('budgetguardrails', 'steady', true).lead).not.toContain('your date with spending as entered')
  })

  it('floorceiling: the lead line says what moves spending; the rough future’s as-entered run-out (2051, section E’s record) is said', () => {
    const l = lane('floorceiling')
    const rough = floorCeilingChart(inputOf(l.settings, readyOf(l.rows), 'rough'))!
    expect(rough.lead).toBe(copy.rdFloorCeilingLead)
    expect(rough.metrics).toContain('With Floor and Ceiling, no year runs out of money in the rough market.')
    expect(rough.metrics).toContain('With the spending you entered, this future would have used up your savings by 2051.')
    expect(rough.metrics.at(-1)).toBe(slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan))
  })

  it('the check draws the lines’ halo UNDER the columns and the lines over them (U10’s B-H2)', () => {
    const v = g('budgetguardrails', 'rough')
    const o = yearBarsOptions({
      sources: [{ id: 'check', name: v.check.title, colorIndex: 4, pattern: 'solid', points: v.check.bars }],
      ticks: v.check.ticks,
      valueText: String,
      pointWords: String,
      words: { title: 't', description: v.check.description, credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
      height: 280,
      axisTitle: v.axisTitle,
      axisOffset: v.axisOffset,
      legend: true,
      rule: { blanks: v.check.blanks, lines: v.check.lines, marks: v.check.marks, years: v.years },
    })
    const z = (pred: (id: string) => boolean) => (o.series ?? []).filter((x) => pred(String(x.id))).map((x) => (x as { zIndex?: number }).zIndex)
    const [columns] = z((id) => id.startsWith('year-'))
    expect(columns, 'the columns carry their own z (unset, a series group sits at 0.1, under any halo)').toBeTypeOf('number')
    for (const h of z((id) => id.startsWith('rule-halo-'))) expect(h!).toBeLessThan(columns!)
    for (const line of z((id) => id.startsWith('rule-line-'))) expect(line!).toBeGreaterThan(columns!)
    // No line's spoken description repeats its name.
    for (const s of (o.series ?? []).filter((x) => String(x.id).startsWith('rule-line-')))
      expect((s as { accessibility?: { description?: string } }).accessibility?.description ?? '').not.toContain(String(s.name))
  })
})
