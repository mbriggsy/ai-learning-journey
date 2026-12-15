import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { RULE_EVENT } from '@engine/spendingRule'
import { yearBarsOptions } from '@viz/charts/incomeSourcesOptions'
import { ruleSpendOptions, RULE_MARK_RADIUS } from '@viz/charts/ruleChartsOptions'
import type { DateOffsetReading, DateSearchOutcome, GuardrailsSettings, LedgerRuleYear, LedgerYearRow, SpendingRule } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { floorCeilingAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { formatDeltaDollar } from '../../../money'
import { tableRunFor, type RuleLineEnd, type TableMeta, type TableView } from '../../../workbench/tableRun'
import { ruleYieldOf, type PartView, type RuleYield } from '../../../workbench/whatIfRun'
import { headlineAnswer } from '../../tax/__tests__/fixtures'
import { endTotal, startTotal, type AnalysisInput, type RunSide } from '../analysisRuns'
import { planRuleDateApart } from '../probabilityView'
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
function ruleLaneOf(key: string, plant?: 'throw'): { readonly settings: SpendingRule; readonly rows: RuleRows; readonly meta: TableMeta; readonly answerKey: string; readonly lineEnds: readonly RuleLineEnd[]; readonly holdsStocks: boolean } {
  return laneFor(answerOf(key), key, plant)
}

/** Any answer's rule lane, as {@link ruleLaneOf} runs a seed's. */
function laneFor(answer: ModelAnswer, key: string, plant?: 'throw'): ReturnType<typeof ruleLaneOf> {
  const run = tableRunFor(answer)
  if (run.kind !== 'run' || run.rule === undefined) throw new Error(`[test setup] ${key}: no rule lane (${run.kind})`)
  const parts: Partial<Record<TableView, PartView<RuleYield>>> = {}
  for (const v of ['steady', 'rough'] as const) {
    const ask = run.rule.views[v]
    if (ask.kind === 'refused') throw new Error(`[test setup] ${key}: the ${v} future is refused`)
    const params = plant !== undefined && v === 'rough' ? { ...ask.request.params, _spendingRulePlant: { pathIndex: 0, fault: plant } } : ask.request.params
    const y = ruleYieldOf({ kind: 'ok', value: simulate(params, ask.request.seed, ask.request.options) as never }, run.meta)
    parts[v] = y === null ? { kind: 'error' } : { kind: 'ready', value: y, answerKey: run.key, updating: false }
  }
  return { settings: run.rule.settings, rows: ruleRowsOf(parts.steady!, parts.rough!, false), meta: run.meta, answerKey: run.key, lineEnds: run.rule.lineEnds, holdsStocks: run.rule.holdsStocks }
}

const LANES = new Map<string, ReturnType<typeof ruleLaneOf>>()
const lane = (key: string) => {
  if (!LANES.has(key)) LANES.set(key, ruleLaneOf(key))
  return LANES.get(key)!
}
/** The committed rough window's years (`roughWindowYears`, the Shell's own read of the series: 1966 to 1995, the drop in
 *  1973). */
const ROUGH_YEARS = { start: 1966, end: 1995, years: 30, dropStart: 1973 } as const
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
  lineEnds: [],
  holdsStocks: true,
  roughYears: ROUGH_YEARS,
  ruleDate: null,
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
  ({
    t,
    ranOut: false,
    alive: [true, true],
    // Each year opens on $1,000,000 and closes on $900,000 (the relief line's end balance, U10's second read, B-O1).
    start: { taxable: 1_000_000, pretax: 0, roth: 0, hsa: 0 },
    end: { taxable: 900_000, pretax: 0, roth: 0, hsa: 0 },
    ruleYear: { watchedRate: 0.05, livingTaken: 60_000 - t * 100, livingEntered: 60_000, events: 0, ...ry },
  }) as unknown as LedgerYearRow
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
    expect(v.checkNotes).toContain(slots.rdRuleLineEnds('cut', { endsAfter: year(6) }, 80))
    expect(v.checkNotes).toContain(slots.rdRuleLineEnds('raise', { endsAfter: year(6) }, 80))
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
    expect(v.spendNotes).toEqual([slots.rdRuleFired('cut', true, [year(1)], '10'), slots.rdRuleFired('raise', false, [year(2)]), slots.rdRuleFired('skip', false, [year(6)]), heldSkip])
    // The held sentences come before the line-ends notes (the council's same-commit list).
    expect(v.checkNotes.indexOf(heldCut)).toBeLessThan(v.checkNotes.indexOf(slots.rdRuleLineEnds('cut', { endsAfter: year(6) }, 80)))
    // Each is built once and read by the description and the held year's own point.
    expect(v.check.description).toContain(heldCut)
    expect(v.check.bars.find((b) => b.year === year(4))!.point).toBe(`${slots.rdRuleBarPoint(slots.rdRuleAt('Year', year(4), year(4)), '130', copy.spendStyleGuardrails, formatDeltaDollar(59_600), formatDeltaDollar(60_000))} ${heldCut}`)
    expect(v.spend.description).toContain(heldSkip)
    expect(v.spend.taken.find((p) => p.year === year(7))!.point.endsWith(` ${heldSkip}`)).toBe(true)
  })

  it('the descriptions name each cut, raise and skip year, the lines’ values and where they end, and the blank year', () => {
    for (const s of [slots.rdRuleFired('cut', true, [year(1)], '10'), slots.rdRuleFired('skip', false, [year(6)]), slots.rdRuleLineEnds('cut', { endsAfter: year(6) }, 80), slots.rdRuleNoRails('no-entered-dollars', [year(8)])])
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
    expect(cut.more).toBe(slots.rdRuleLineEnds('cut', { endsAfter: year(6) }, 80))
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
  // The share typed prints at its entry box's grain ("4", "4.25"; U11's B6), the share drawn as the engine's figure ("5.1").
  const typedLead = (typed: string, own: string | null, level: string, restart: number | null, startT = 0): string =>
    `${[copy.rdRuleExplainerLead, slots.rdRuleTypedStart(typed, year(startT), copy.probabilityRuleSelfPlan, own, level), copy.rdRuleExplainerHigher].join(' ')} ${slots.rdRuleBarDoesntShow(level, restart)}`

  it('typed: the share typed, the share the side drew in the start year, and the level own ÷ typed (5.08 ÷ 4.0: 127%)', () => {
    const rows = [ROW(0, { test: TEST(1.27), watchedRate: 0.0508 }), ROW(1, { test: TEST(1.1) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('4', '5.1', '127', null))
    expect(v.lead).not.toContain(copy.rdRuleExplainerMatch)
    // Above 100 a cut comes sooner, not later: never the cut-line clause.
    expect(v.lead).not.toContain('further behind')
    // Never the steady sentence under a typed rate.
    expect(v.checkNotes).not.toContain(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan))
  })

  it('typed above the plan’s own share (4.2 ÷ 5.0: 84%): the cut-line clause, and the bar-doesn’t-show line at 84%', () => {
    const rows = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('5', '4.2', '84', null))
    expect(slots.rdRuleTypedStart('5.0', 2026, 'your plan', '4.2', '84')).toBe(
      'You typed the rule’s starting share, 5.0%. In 2026 your plan drew 4.2% of savings, so the bars start at 84%, not at 100%, and savings must fall further behind before a bar reaches the cut line.',
    )
  })

  it('typed, with a tested year after the first death’s restart: the level scoped before it, 100% from the year after', () => {
    const rows = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) }), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('5', '4.2', '84', year(2)))
    expect(slots.rdRuleBarDoesntShow('84', 2043)).toBe(
      'A bar near 84% before 2043, or near 100% from 2044, doesn’t show whether both fell: when they fall together the bar barely moves. The living spending chart shows your spending.',
    )
    // No tested year after the restart: the unscoped form.
    const ends = [...rows.slice(0, 3), ROW(3, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' })]
    expect(guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(ends), 'steady')).lead).toBe(typedLead('5', '4.2', '84', null))
    // A calculated start rests at 100% on both sides of a restart: never scoped.
    expect(guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady')).lead.endsWith(slots.rdRuleBarDoesntShow('100', null))).toBe(true)
  })

  it('the level comes from the start year’s row, never the first tested bar: a start year that drew nothing reads 100%', () => {
    // The start year has no rails (it drew nothing); the first tested bar reads 110%.
    const rows = [ROW(0, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars', watchedRate: 0 }), ROW(1, { test: TEST(1.1), watchedRate: 0.05 })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('4', null, '100', null))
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
    expect(v.checkNotes).toContain(slots.rdRuleBlocked([{ year: year(1), pct: '4.5', value: 0.045 }], '4.0', 'four fifths', { kind: 'typed', pct: '5' }))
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
    // The years spending STOOD at the lower limit, with their dollars (U10's second read, B-W10): the bound flag less any
    // year the essentials held above it, each that row's own living spending taken.
    const atLower = rows.rough!.filter((r) => !r.ranOut && (r.ruleYear!.events & RULE_EVENT.atLowerBound) !== 0 && (r.ruleYear!.events & RULE_EVENT.heldAtEssentials) === 0)
    expect(atLower.length, '[test setup] the rough future sits at its lower limit').toBeGreaterThan(0)
    for (const r of atLower) expect(r.ruleYear!.livingTaken, `${START + r.t}: spending at the lower limit is the limit`).toBeCloseTo(r.ruleYear!.bounds!.lower, 6)
    const taken = atLower.map((r) => Math.round(r.ruleYear!.livingTaken!))
    const dollars = { low: Math.min(...taken).toLocaleString('en-US'), high: Math.max(...taken).toLocaleString('en-US') }
    expect(rough.notes).toContain(slots.rdRuleAtLimit('lower', atLower.map((r) => START + r.t), dollars))
    // As the walk's clerk read it on F 02.
    expect(rough.notes).toContain('In 2031, 2032 and each year from 2034 to 2052 spending stood at the lower limit: $49,725 to $66,300 a year, depending on the year. Health premiums and income tax are paid on top of that.')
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
      // The rough relief line carries the rule's own end balance (U10's second read, B-O1): the last row's $120,841.
      'With Guardrails, no year runs out of money in the rough market: about $120,000 of savings is left at the end of 2049, in today’s dollars.',
      'With the spending you entered, this future would have used up your savings by 2044.',
      'Probability shows whether your plan lasts.',
    ])
    // The steady future has no as-entered run-out: there the plan as entered lasts too, and the twin says so right after
    // the rule's own no-run-out line (U10's second read, B-H2), from the engine's own fact on the lane. Its quiet sentence
    // already points at Probability.
    const steady = g('budgetguardrails', 'steady')
    expect(readyOf(lane('budgetguardrails').rows).enteredRanOut).toEqual({ steady: null, rough: 2044 })
    // Its steady future moves nothing (every bar at 100%), so the two sums print alike and the twin carries no price.
    expect(steady.metrics.slice(-2)).toEqual([slots.rdRuleShortNone(copy.spendStyleGuardrails, true), slots.rdRuleAsEnteredLasts(null)])
    expect(steady.metrics.some((m) => m.includes('would have used up your savings'))).toBe(false)
    expect(steady.metrics).not.toContain(slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan))
  })

  it('budgetguardrails: the years at the essentials print their dollars (Probability’s $41,600 for the two of you, $38,000 for one), and the first death’s step in the spending as entered is said', () => {
    const rough = g('budgetguardrails', 'rough')
    expect(rough.spendNotes).toContain('Each year from 2038 to 2049 spending stood at your essentials: $38,000 to $41,600 a year, depending on the year. Health premiums and income tax are paid on top of that.')
    // Its dollars (U10's second read, B-W5): the step row's own living spending as entered.
    for (const v of [rough, g('budgetguardrails', 'steady')]) expect(v.spendNotes.at(-1)).toBe('In 2043 one of you is on your own, so the spending as entered steps down to $51,500 a year, your plan’s figure for one person.')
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
    expect(rough.metrics).toContain('With Floor and Ceiling, no year runs out of money in the rough market: about $420,000 of savings is left at the end of 2052, in today’s dollars.')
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

// ── U10's fix round 2, section B (b9-102): the rule charts' second-read rows, on the seeds' own rule rows ─────────────
describe('U10’s fix round 2, section B', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough', working = false): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future, working),
    lineEnds: l.lineEnds,
    holdsStocks: l.holdsStocks,
  })

  it('B-H2: where the plan as entered also lasts the drawn future, its twin follows the rule’s own no-run-out line, from the engine’s own fact', () => {
    const l = lane('datencguardrails')
    expect(readyOf(l.rows).enteredRanOut, 'the lane carries the entered pass’s own run-out per future').toEqual({ steady: null, rough: null })
    const v = guard(chart(l, 'rough', true))
    const at = v.metrics.findIndex((m) => m.startsWith('With Guardrails, no year runs out of money in the rough market'))
    expect(at).toBeGreaterThanOrEqual(0)
    expect(v.metrics[at + 1]!.startsWith(slots.rdRuleAsEnteredLasts(null).slice(0, -1))).toBe(true)
    // The twin itself ("…in this future either"): the lost future's own sentence opens on the same words (b9-106).
    const twin = (m: readonly string[]) => m.some((x) => x.startsWith('With the spending you entered, no year would have run out of money in this future either'))
    // A lane that carries no such fact says nothing (never read off a missing row marker).
    const { enteredRanOut: _gone, ...bare } = readyOf(l.rows)
    expect(twin(guard({ ...chart(l, 'rough', true), rows: bare }).metrics)).toBe(false)
    // Where the rule's own run ran out, the twin never follows its run-out line, whatever the plan as entered did: where
    // the plan as entered lasts, the lost future's own sentence does.
    const out = [ROW(0, { test: TEST(1) }), { ...ROW(1, { test: TEST(1) }), ranOut: true } as LedgerYearRow]
    const ranOut = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), enteredRanOut: { steady: null, rough: null } }, 'rough'))
    expect(twin(ranOut.metrics)).toBe(false)
    expect(ranOut.metrics).toContain(slots.rdRuleAsEnteredLastsRuleOut('Guardrails', false))
  })

  it('B-W1: a budget line that ends is named where the spending as entered steps down (the walk’s household: budgetguardrails on Floor and Ceiling, its “Mortgage & taxes” through year 8)', () => {
    const base = S.budgetguardrails!
    const draft: ScenarioDraft = { ...base, spendingStyle: floorCeilingAtDefaults(), budget: base.budget!.map((line, i) => (i === 0 ? { ...line, endYear: 8 } : line)) }
    const l = laneFor(headlineAnswer(draft), 'walk F')
    expect(l.lineEnds).toEqual([{ name: 'Mortgage & taxes', lastYear: 2034 }])
    for (const future of ['steady', 'rough'] as const) {
      const v = floorCeilingChart(chart(l, future))!
      expect(v.notes, future).toContain('Your “Mortgage & taxes” line ends after 2034, so from 2035 the spending as entered steps down to $41,600 a year.')
    }
    // Named only where the rows step: a line the lane says ends in a year with no step prints nothing.
    const v = floorCeilingChart({ ...chart(l, 'rough'), lineEnds: [{ name: 'Travel', lastYear: 2030 }] })!
    expect(v.notes.some((n) => n.includes('line ends') || n.includes('lines end'))).toBe(false)
    // A plan with no line that ends carries none.
    expect(lane('budgetguardrails').lineEnds).toEqual([])
  })

  it('B-W6, B-W7: the cut sentence gives the cut’s size; the skip sentence what sets a skip off', () => {
    const v = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(v.spendNotes).toContain('The rule cut spending after 2034 and 2035. Each cut takes up to 10%, its cut size, off the next year’s living spending.')
    expect(v.spendNotes).toContain(
      'It skipped the raise for inflation after 2026, 2029, 2033, 2034 and 2037, years your investments earned nothing or lost money, so the next year’s spending stays the same in dollars, a little less in today’s dollars.',
    )
  })

  it('B-O5: with the skip off, no sentence names a skipped raise', () => {
    const off: GuardrailsSettings = { ...GUARDRAILS, skipInflationAfterLoss: false }
    const quiet = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) })]
    const v = guard(inputOf(off, fixtureRows(quiet), 'rough'))
    expect(v.spendNotes[0]).toBe(copy.rdRuleNothingFiredNoSkip)
    expect(v.metrics).toContain(slots.rdRuleCounts(0, 0, null))
    expect(JSON.stringify(v)).not.toMatch(/skipped no raise|skipped the raise for inflation in/)
    // The skip on keeps its clause.
    expect(guard(inputOf(GUARDRAILS, fixtureRows(quiet), 'rough')).metrics).toContain(slots.rdRuleCounts(0, 0, 0))
  })

  it('B-L1: on a steady market the restart and the lines’ ends come first, and “every bar reads 100%” last (budgetguardrails)', () => {
    const v = guard(chart(lane('budgetguardrails'), 'steady'))
    expect(v.checkNotes.at(-1)).toBe(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan))
    expect(v.checkNotes[0]).toBe(slots.rdRuleRestart(2043, true))
    expect(v.checkNotes.indexOf(slots.rdRuleLineEnds('cut', { endsAfter: 2037 }, 80))).toBeLessThan(v.checkNotes.length - 1)
  })

  describe('a still-working plan in the rough future (the council of 2026-12-14, item 2)', () => {
    const at = (offset: number, draft: ScenarioDraft = S.dateguardrails!) => laneFor(dated(draft, offset), `dateguardrails@${offset}`)

    it('at its date (2035, history’s 1975): the lead says the drop lands while still working; under the tally, the stop year’s savings in both futures, the check’s start and the stopgap', () => {
      const l = at(9)
      const v = guard(chart(l, 'rough', true))
      expect(v.lead.endsWith(slots.rdRuleStillWorking(2035, copy.spendStyleGuardrails, true, { kind: 'after', dropYear: 1973, dropLandsOn: [2033, 2034] }))).toBe(true)
      expect(v.lead).toContain('In this rough market, history’s 1973–74 stock market drop lands on 2033 and 2034, while you’re still working, before these charts start.')
      const rows = readyOf(l.rows)
      const k = 9
      const rough = startTotal(rows.rough!.find((r) => r.t === k)!)
      const steady = startTotal(rows.steady.find((r) => r.t === k)!)
      // m1's measurement: $753,223 against $1,366,225.
      expect(Math.round(rough)).toBe(753_223)
      expect(Math.round(steady)).toBe(1_366_225)
      const counts = v.metrics.findIndex((m) => m.startsWith('It cut spending in '))
      expect(v.metrics.slice(counts + 1, counts + 4)).toEqual([
        'In 2035, the year work stops, savings are about $750,000 in this future and about $1,370,000 in the steady future.',
        'Guardrails starts its check from those savings, at the share of them your plan draws in 2035, so the markets of your working years are not in its bars.',
        slots.rdRuleStressStopgap(copy.spendStyleGuardrails),
      ])
      // The plan as entered runs out in 2058 in this future: its sentence still follows the rule's own line.
      expect(v.metrics).toContain(slots.rdRuleAsEnteredRanOut(2058))
      // The steady future carries none of it.
      const s = guard(chart(l, 'steady', true))
      expect(s.lead.endsWith(slots.rdRuleStillWorking(2035, copy.spendStyleGuardrails, true))).toBe(true)
      expect(s.metrics.some((m) => m.startsWith('In 2035, the year work stops'))).toBe(false)
    })

    it('a typed starting share gets the savings alone, never the check’s start (its check is scaled by typed ÷ own)', () => {
      const d = S.dateguardrails!
      const typed: ScenarioDraft = { ...d, spendingStyle: { ...d.spendingStyle!, startingRate: 0.05 } as ScenarioDraft['spendingStyle'] }
      const v = guard(chart(at(9, typed), 'rough', true))
      expect(v.metrics.some((m) => m.startsWith('In 2035, the year work stops'))).toBe(true)
      expect(v.metrics.some((m) => m.includes('starts its check from those savings'))).toBe(false)
      expect(v.metrics).toContain(slots.rdRuleStressStopgap(copy.spendStyleGuardrails))
    })

    it('stopping in the drop’s first year (2033): the lead says the charts start in it', () => {
      const v = guard(chart(at(7), 'rough', true))
      expect(v.lead).toContain('In this rough market, these charts start in history’s 1973, the first year of its 1973–74 stock market drop.')
    })

    it('a plan whose stop is this year (datencguardrails, k = 0) and a retired plan carry none of it', () => {
      for (const [key, working] of [['datencguardrails', true], ['budgetguardrails', false]] as const) {
        const v = guard(chart(lane(key), 'rough', working))
        expect(v.lead, key).not.toContain('In this rough market')
        expect(v.metrics.some((m) => m.includes('the year work stops') || m.includes(copy.stressDropAtRetirement)), key).toBe(false)
      }
    })

    it('no stocks: no pointer at a stress Stress Test would refuse', () => {
      const v = guard({ ...chart(at(9), 'rough', true), holdsStocks: false })
      expect(v.metrics).not.toContain(slots.rdRuleStressStopgap(copy.spendStyleGuardrails))
    })
  })
})

// ── U10's fix round 3, section B3 (b9-103, the small read): the rule charts' rows, on the seeds' own rule rows ─────────
describe('U10’s fix round 3, section B3', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough', working = false): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future, working),
    lineEnds: l.lineEnds,
    holdsStocks: l.holdsStocks,
  })
  /** The walk's typed-share save (states 80 to 85; the small read's rule-chart state 03): `budgetguardrails` at a typed 5%,
   *  the skip off. */
  const typedSkipOff = (): ReturnType<typeof ruleLaneOf> => {
    const base = S.budgetguardrails!
    const draft: ScenarioDraft = { ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.05, skipInflationAfterLoss: false } }
    return laneFor(headlineAnswer(draft), 'budgetguardrails typed 5% skip off')
  }
  /** The walk's Floor and Ceiling household (`budgetguardrails` on Floor and Ceiling, its "Mortgage & taxes" through year 8). */
  const walkF = (): ReturnType<typeof ruleLaneOf> => {
    const base = S.budgetguardrails!
    const draft: ScenarioDraft = { ...base, spendingStyle: floorCeilingAtDefaults(), budget: base.budget!.map((line, i) => (i === 0 ? { ...line, endYear: 8 } : line)) }
    return laneFor(headlineAnswer(draft), 'walk F')
  }

  it('CH-H1: an end balance under one year of the last row’s living spending says so, both figures from that row; a larger one keeps today’s line', () => {
    const l = typedSkipOff()
    const v = guard(chart(l, 'rough'))
    const last = readyOf(l.rows).rough!.filter((r) => !r.ranOut).at(-1)!
    expect(START + last.t).toBe(2049)
    // The row's own two figures (the clerk's $9,272 and $38,000), compared unrounded.
    expect(Math.round(endTotal(last))).toBeLessThan(Math.round(last.ruleYear!.livingTaken!))
    expect(v.metrics).toContain(
      'With Guardrails, no year runs out of money in the rough market: about $9,300 of savings is left at the end of 2049, in today’s dollars. That is less than one more year of living spending, $38,000 in 2049.',
    )
    // budgetguardrails as saved: $120,841 left against $38,000 of spending, so no such sentence.
    const kept = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(kept.metrics).toContain('With Guardrails, no year runs out of money in the rough market: about $120,000 of savings is left at the end of 2049, in today’s dollars.')
    // Floor and Ceiling reads the same line, and a hand row under its spending fires it at the boundary and not past it.
    const at = (end: number) => {
      const rows = [ROW(0, { test: TEST(1) }), { ...ROW(1, { test: TEST(1), livingTaken: 38_000 }), end: { taxable: end, pretax: 0, roth: 0, hsa: 0 } } as LedgerYearRow]
      return guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough')).metrics.find((m) => m.startsWith('With Guardrails, no year runs out'))!
    }
    expect(at(37_999)).toContain(`That is less than one more year of living spending, $38,000 in ${year(1)}.`)
    expect(at(38_000)).not.toContain('less than one more year')
  })

  it('CH-H2: the lead’s steady path starts where the rule starts (`spendingRule.ts`’ own definition), on a retired plan and a still-working one', () => {
    expect(copy.rdRuleExplainerLead).toBe(
      'In the rule’s yearly check, each bar compares your spending, as a share of what you entered, with your savings, as a share of where a steady market would have left them since the rule started, with the spending you entered.',
    )
    for (const [key, working] of [['budgetguardrails', false], ['datencguardrails', true]] as const) expect(guard(chart(lane(key), 'steady', working)).lead.startsWith(copy.rdRuleExplainerLead), key).toBe(true)
  })

  it('CH-W1: the stop note says why the check has nothing to follow', () => {
    const v = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(v.checkNotes).toContain(
      'From 2044 the rule makes no check: in this future the spending you entered would already have used up your savings, and the check’s steady-market path follows the withdrawals that spending makes, so it has none left to follow. It makes no more cuts or raises.',
    )
  })

  it('CH-W2 (1): where the plan as entered also lasts, the twin carries the price: the key figure’s unrounded sums’ difference, printed on a grain the reader’s own subtraction holds', () => {
    /** The key figure's two printed sums, the twin's printed price, and the unrounded difference. */
    const read = (v: { readonly metrics: readonly string[] }, drawn: readonly LedgerYearRow[]) => {
      const sum = (k: 'livingTaken' | 'livingEntered') => drawn.reduce((s, r) => s + r.ruleYear![k]!, 0)
      const n = (x: string) => Number(x.replace(/,/g, ''))
      const total = /adds up to about \$([\d,]+) from .* adds up to about \$([\d,]+) over the same years\.$/.exec(v.metrics[0]!)!
      const twin = v.metrics.find((m) => m.startsWith('With the spending you entered, no year would have run out'))!
      const price = /would have been about \$([\d,]+) (more|less)\.$/.exec(twin)
      return { twin, taken: n(total[1]!), entered: n(total[2]!), price: price === null ? null : n(price[1]!), dir: price?.[2], diff: sum('livingEntered') - sum('livingTaken') }
    }
    const cases = [
      { who: 'datencguardrails rough (the small read’s state 09)', l: lane('datencguardrails'), f: 'rough' as const, fc: false, working: true },
      { who: 'the walk’s Floor and Ceiling household, rough (state 05)', l: walkF(), f: 'rough' as const, fc: true, working: false },
    ]
    for (const c of cases) {
      const input = chart(c.l, c.f, c.working)
      const v = c.fc ? floorCeilingChart(input)! : guard(input)
      const r = read(v, readyOf(c.l.rows)[c.f]!.filter((x) => !x.ranOut))
      expect(r.price, c.who).not.toBeNull()
      expect(r.dir, c.who).toBe(r.diff > 0 ? 'more' : 'less')
      // The reader's own subtraction of the two printed sums is the printed price.
      expect(Math.abs(r.entered - r.taken), c.who).toBe(r.price)
      // And it is the unrounded difference to within the printed grain (never a difference of two coarser figures).
      expect(Math.abs(Math.abs(r.diff) - r.price!), c.who).toBeLessThanOrEqual(500)
    }
    // As printed (the engine's own sums; the price $477,146 and $137,247 unrounded).
    expect(guard(chart(lane('datencguardrails'), 'rough', true)).metrics).toContain(
      'With the spending you entered, no year would have run out of money in this future either, and living spending would have been about $477,100 more.',
    )
    const fr = floorCeilingChart(chart(walkF(), 'rough'))!
    expect(fr.metrics[0]).toBe('In this future, with Floor and Ceiling, living spending adds up to about $966,500 from 2026 to 2049. The spending you entered adds up to about $1,103,700 over the same years.')
    expect(fr.metrics).toContain('With the spending you entered, no year would have run out of money in this future either, and living spending would have been about $137,200 more.')
    // Floor and Ceiling's steady future moves no year, so its twin carries no price.
    expect(floorCeilingChart(chart(walkF(), 'steady'))!.metrics).toContain(slots.rdRuleAsEnteredLasts(null))
    // At the key figure's own grain the walk's household printed $1,100,000 and $970,000 beside a price of $140,000:
    // the reason the price's lines share one grain.
    const f = walkF()
    const drawn = readyOf(f.rows).rough!.filter((x) => !x.ranOut)
    const sum = (k: 'livingTaken' | 'livingEntered') => drawn.reduce((s, x) => s + x.ruleYear![k]!, 0)
    expect([formatDeltaDollar(sum('livingEntered')), formatDeltaDollar(sum('livingTaken')), formatDeltaDollar(sum('livingEntered') - sum('livingTaken'))]).toEqual(['1,100,000', '970,000', '140,000'])
    // A future the rule moved no dollar in prints the twin without a price, and its key figure at its own grain.
    const steady = guard(chart(lane('budgetguardrails'), 'steady'))
    expect(steady.metrics).toContain(slots.rdRuleAsEnteredLasts(null))
    expect(steady.metrics[0]).toMatch(/about \$[\d,]+0,000 from /)
    // A rule that spent more than entered says "less"; a run-out as entered keeps its own sentence and no price.
    expect(slots.rdRuleAsEnteredLasts({ fig: '20,000', dir: 'less' })).toBe('With the spending you entered, no year would have run out of money in this future either, and living spending would have been about $20,000 less.')
    expect(guard(chart(lane('budgetguardrails'), 'rough')).metrics).toContain(slots.rdRuleAsEnteredRanOut(2044))
  })

  it('CH-W4: the essentials and lower-limit dollars say premiums and income tax come on top; the upper limit’s years carry no dollars and no such line', () => {
    const v = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(v.spendNotes.find((n) => n.includes('spending stood at your essentials'))!.endsWith(` ${copy.rdRuleOnTop}`)).toBe(true)
    const fc = floorCeilingChart(chart(lane('floorceiling'), 'rough'))!
    expect(fc.notes.find((n) => n.includes('spending stood at the lower limit'))!.endsWith(` ${copy.rdRuleOnTop}`)).toBe(true)
    expect(slots.rdRuleAtLimit('upper', [2031])).toBe('In 2031 spending stood at the upper limit.')
  })

  describe('CH-H3: a still-working lead names your plan’s date with the rule beside the charts’ own', () => {
    const at9 = () => laneFor(dated(S.dateguardrails!, 9), 'dateguardrails@9')

    it('the lead names both years where the date with the rule is apart; without one, today’s words', () => {
      const l = at9()
      const v = guard({ ...chart(l, 'rough', true), ruleDate: 'around 2033' })
      expect(v.lead.endsWith(slots.rdRuleStillWorking(2035, copy.spendStyleGuardrails, true, { kind: 'after', dropYear: 1973, dropLandsOn: [2033, 2034] }, 'around 2033'))).toBe(true)
      expect(v.lead).toContain('Both charts start in 2035, your date with spending as entered.')
      expect(v.lead.endsWith('The Probability tab reads your date with Guardrails, around 2033; these charts do not move to it.')).toBe(true)
      expect(guard(chart(l, 'steady', true)).lead.endsWith('The Probability tab reads your date with Guardrails; these charts do not move to it.')).toBe(true)
      // A retired plan carries no still-working lead, whatever is handed.
      expect(guard({ ...chart(lane('budgetguardrails'), 'steady'), ruleDate: 'around 2033' }).lead).not.toContain('around 2033')
    })

    it('Retirement Details hands it to your plan’s own chart only, and only beside the rows of the answer it rode', () => {
      const l = at9()
      const rows = readyOf(l.rows)
      const side = (plan: boolean): RunSide => ({
        id: 'compared',
        title: 'Your plan',
        mid: 'your plan',
        rows: { kind: 'ready', rows: rows.steady, meta: rows.meta, updating: false, answerKey: rows.answerKey },
        ...(plan ? { plan: true } : {}),
        rule: { settings: l.settings, rows: l.rows, lineEnds: l.lineEnds, holdsStocks: l.holdsStocks },
      })
      const lead = (plan: boolean, key: string): string => {
        const view = retirementDetailsView({ ...analysisInput(side(plan), null), working: true, planRuleDate: { answerKey: key, when: 'around 2033' }, chart: 'rule:compared' })
        if (view.kind !== 'guardrails') throw new Error(`[test setup] the view is ${view.kind}`)
        return view.lead
      }
      expect(lead(true, rows.answerKey)).toContain('reads your date with Guardrails, around 2033;')
      expect(lead(true, 'another answer'), 'rows of another answer').not.toContain('around 2033')
      expect(lead(false, rows.answerKey), 'a side that is not your plan').not.toContain('around 2033')
    })

    it('the date is Probability’s own, in short, only where it is apart from the date as entered (`planRuleDateApart`)', () => {
      const curve = Array.from({ length: 11 }, (_, i) => ({ offsetYears: i, survivalFraction: 0.5 + i * 0.05, quantizedLowerBound: 0.5 + i * 0.05, clears: 0.5 + i * 0.05 >= 0.85 }))
      const track = (offsetYears: number) => ({ kind: 'confirmed-date', offsetYears, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.9, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve })
      const draft = S.dateguardrails!
      const facts = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, { lostFuturesAbovePlan: 0 }]))
      const answer = (rule: { kind: 'read'; offset: number } | { kind: 'unread' }) =>
        ({
          kind: 'date',
          tier: 'final',
          draft,
          inputKey: 'k',
          outcome: {
            kind: 'dates',
            tier: 'final',
            floor: track(5),
            lifestyle: track(5),
            windowTopYears: DATE_OFFSET_WINDOW_TOP,
            seed: 1,
            rule: rule.kind === 'read' ? { kind: 'read', style: 'guardrails', track: track(rule.offset), facts } : { kind: 'unread', style: 'guardrails' },
          } as unknown as DateSearchOutcome,
        }) as unknown as ModelAnswer
      const clock = { startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: 0 }
      expect(planRuleDateApart(answer({ kind: 'read', offset: 7 }), clock), 'later').toBe(`around ${draft.startCalendarYear + 7}`)
      expect(planRuleDateApart(answer({ kind: 'read', offset: 5 }), clock), 'the same date').toBeNull()
      expect(planRuleDateApart(answer({ kind: 'unread' }), clock), 'unread').toBeNull()
      expect(planRuleDateApart(headlineAnswer(S.budgetguardrails!), clock), 'an already-retired plan').toBeNull()
    })
  })
})

describe('U11’s H2: the rule chart’s run-out line names the year the plan runs to', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough'): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future),
    lineEnds: l.lineEnds,
    holdsStocks: l.holdsStocks,
  })
  it('Guardrails’ pair: budgetguardrails with its IRA at $450,000 runs out in 2043 in the rough market; the plan runs to Alex’s age 91, in 2049', () => {
    const base = S.budgetguardrails!
    const draft: ScenarioDraft = { ...base, enteredAccounts: base.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 450_000 } : a)) }
    const l = laneFor(headlineAnswer(draft), 'budgetguardrails, IRA $450,000')
    // By hand from the household's fields: Alex is 68 in 2026 and lives to 91 (the lane's middle lifespans), so 2026 + 23.
    const alex = l.meta.people[0]!
    expect([l.meta.startCalendarYear, alex.currentAge, alex.lastAge], '[test setup] the household').toEqual([2026, 68, 91])
    expect(guard(chart(l, 'rough')).metrics).toContain(
      'In the rough market, with Guardrails, the money runs out in 2043, at Alex’s age 85: that year is drawn hatched on both charts, with no figure, and they end there, though the plan runs to Alex’s age 91, in 2049.',
    )
  })
  it('Floor and Ceiling: floorceiling with its account at $700,000 runs out in 2047 in the steady market; the plan runs to Sam’s age 91, in 2052', () => {
    const base = S.floorceiling!
    const draft: ScenarioDraft = { ...base, enteredAccounts: base.enteredAccounts.map((a) => ({ ...a, valueToday: 700_000 })) }
    const l = laneFor(headlineAnswer(draft), 'floorceiling, $700,000')
    // Sam is 65 in 2026 and lives to 91: 2026 + 26.
    const sam = l.meta.people[1]!
    expect([l.meta.startCalendarYear, sam.currentAge, sam.lastAge], '[test setup] the household').toEqual([2026, 65, 91])
    const v = floorCeilingChart(chart(l, 'steady'))
    expect(v?.metrics).toContain(
      'In the steady market, with Floor and Ceiling, the money runs out in 2047, at Sam’s age 86: that year is drawn hatched, with no figure, and the chart ends there, though the plan runs to Sam’s age 91, in 2052.',
    )
  })
  it('a run that ends in the plan’s last year adds nothing (the fixture’s own rows: no clause where the run reaches the plan’s end)', () => {
    const last = META.people.reduce((m, p) => Math.max(m, p.lastAge - p.currentAge), 0)
    const rows = [ROW(0, { test: TEST(1) }), { ...ROW(last, { test: TEST(1) }), ranOut: true } as LedgerYearRow]
    const line = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough')).metrics.find((m) => m.includes('money runs out in'))!
    expect(line).toMatch(/they end there\.$/)
  })
})

// ── U11's fix round 1, part B (b9-105): the rule charts ─────────────────────────────────────────────────────────────
describe('U11’s part B: the rule charts', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough'): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future),
    lineEnds: l.lineEnds,
    holdsStocks: l.holdsStocks,
  })
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const ranOutRow = (t: number, ry: Partial<LedgerRuleYear> = {}): LedgerYearRow => ({ ...ROW(t, ry), ranOut: true }) as LedgerYearRow

  describe('B1: where the rule’s own run ends before the plan as entered’s, the chart names the later year', () => {
    /** The verdict's household (engine-rule [1]): `budgetguardrails` at a typed 8%, the skip off, every account at 70%. */
    const b1 = (): ReturnType<typeof ruleLaneOf> => {
      const base = S.budgetguardrails!
      const scaled = base.enteredAccounts.map((a) => {
        const basis = (a as { basis?: number }).basis
        return { ...a, valueToday: Math.round(a.valueToday * 0.7), ...(basis !== undefined ? { basis: Math.round(basis * 0.7) } : {}) }
      })
      const draft = { ...base, enteredAccounts: scaled, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08, skipInflationAfterLoss: false } } as ScenarioDraft
      return laneFor(headlineAnswer(draft), 'budgetguardrails typed 8% skip off x0.7')
    }

    it('budgetguardrails at a typed 8%, its accounts at 70%: in the steady market the rule runs out in 2041, the plan as entered in 2044, and the chart says so', () => {
      const l = b1()
      const rows = readyOf(l.rows)
      // The two years from the lane itself: the rule rows' run-out row, and the entered pass's own year.
      expect([START + rows.steady.at(-1)!.t, rows.steady.at(-1)!.ranOut, rows.enteredRanOut?.steady], '[test setup] the household').toEqual([2041, true, 2044])
      const v = guard(chart(l, 'steady'))
      // 2044 − 2041 = 3 years, worked by hand from the two years above.
      const said = 'With the spending you entered, this future would have used up your savings in 2044, 3\u00a0years later than with Guardrails.'
      expect(v.metrics).toContain(said)
      // Right after the run-out line, which keeps the plan's last year (H2), so the two never say the same thing twice.
      const at = v.metrics.findIndex((m) => m.startsWith('In the steady market, with Guardrails, the money runs out in 2041'))
      expect(v.metrics[at]).toMatch(/, though the plan runs to .*, in 20\d\d\.$/)
      expect(v.metrics[at + 1]).toBe(said)
    })

    it('the same year: said as the same year; a later year by one: “1 year later”; Floor and Ceiling the same family', () => {
      const out = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), ranOutRow(2)]
      const same = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), enteredRanOut: { steady: year(2), rough: year(2) } }, 'steady'))
      expect(same.metrics).toContain(`With the spending you entered, this future would have used up your savings in the same year, ${year(2)}.`)
      const one = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), enteredRanOut: { steady: year(3), rough: year(3) } }, 'steady'))
      expect(one.metrics).toContain(`With the spending you entered, this future would have used up your savings in ${year(3)}, 1\u00a0year later than with Guardrails.`)
      const fc = floorCeilingChart(inputOf(FC, { ...fixtureRows(out), enteredRanOut: { steady: year(5), rough: year(5) } }, 'steady'))!
      expect(fc.metrics).toContain(`With the spending you entered, this future would have used up your savings in ${year(5)}, 3\u00a0years later than with Floor and Ceiling.`)
      // The lane carries no fact: nothing is said (the lane saying the plan as entered lasts is the lost future's own
      // sentence, below).
      const v = guard(inputOf(GUARDRAILS, fixtureRows(out), 'steady'))
      expect(v.metrics.some((m) => m.startsWith('With the spending you entered'))).toBe(false)
    })
  })

  describe('B2: the age sentence only where a later checked row records the line closed', () => {
    it('a line that ends because the checks end prints no age sentence; one a later check closes keeps it', () => {
      const ends = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), ROW(2, { events: RULE_EVENT.noRails, noRailsCause: 'no-steady-savings' })]
      const quiet = guard(inputOf(GUARDRAILS, fixtureRows(ends), 'steady'))
      expect(quiet.check.lines.find((l) => l.id === 'cut')!.points.map((p) => p.year)).toEqual([year(0), year(1)])
      expect([...quiet.checkNotes, quiet.check.description].some((n) => n.includes('line ends after'))).toBe(false)
      const closed = [...ends.slice(0, 2), ROW(2, { test: TEST(1, { cutOpen: false }) })]
      expect(guard(inputOf(GUARDRAILS, fixtureRows(closed), 'steady')).checkNotes).toContain('The cut line ends after ' + year(1) + ': with these settings the rule makes no cut from age\u00a080.')
    })

    it('open years on both sides of the restart: the sentence says the rule reads the age of the one on their own', () => {
      const rows = [
        ROW(0, { test: TEST(1) }),
        ROW(1, { test: TEST(1, { cutOpen: false }) }),
        ROW(2, { events: RULE_EVENT.reset }),
        ROW(3, { test: TEST(1) }),
        ROW(4, { test: TEST(1, { cutOpen: false }) }),
      ]
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady'))
      // Open in year 0, closed by the age in year 1, open again after the restart in year 3, closed in year 4: every edge is
      // the age's (round 2's C2), so the sentence names the stop, the return and the end.
      expect(v.checkNotes).toContain(`The cut line stops after ${year(0)} and comes back in ${year(3)}, and ends after ${year(3)}: with these settings the rule makes no cut from age\u00a080, and once one of you is on your own it reads that person’s age.`)
    })
  })

  // U11 round 2's C2 (rule-charts [2]): the sentence keys on the line's RUNS. An edge is the age's where a checked row
  // records the move closed beside it (before a run's start, after its end, or between two runs); the clause wherever an
  // open year follows the first death's restart. The words are the verdict's.
  describe('C2: a line that starts late, or stops and comes back, around a first death says so', () => {
    const closed = (t: number) => ROW(t, { test: TEST(1, { cutOpen: false, raiseOpen: false }) })
    const clause = ', and once one of you is on your own it reads that person’s age.'
    const linesOf = (rows: readonly LedgerYearRow[]) => {
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady'))
      return { v, cut: v.check.lines.find((l) => l.id === 'cut'), raise: v.check.lines.find((l) => l.id === 'raise') }
    }

    it('(a) closed until the restart, open after it, closed again: “starts in … and ends after …”, with the clause', () => {
      // Alex past 80 from the start; Sam's age read from the restart (year 2), under 80 for years 3 and 4.
      const { v, cut, raise } = linesOf([closed(0), closed(1), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) }), ROW(4, { test: TEST(1) }), closed(5)])
      expect(cut!.points.map((p) => p.year)).toEqual([year(3), year(4)])
      const s = `The cut line starts in ${year(3)} and ends after ${year(4)}: with these settings the rule makes no cut from age\u00a080${clause}`
      expect(cut!.more).toBe(s)
      expect(v.checkNotes).toContain(s)
      expect(raise!.more).toBe(`The raise line starts in ${year(3)} and ends after ${year(4)}: with these settings the rule makes no raise from age\u00a080${clause}`)
    })

    it('(a) open from the restart to the last drawn year: “starts in …”, with the clause', () => {
      const { cut } = linesOf([closed(0), closed(1), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) }), ROW(4, { test: TEST(1) })])
      expect(cut!.more).toBe(`The cut line starts in ${year(3)}: with these settings the rule makes no cut from age\u00a080${clause}`)
    })

    it('(b) open, closed by the age, open again after the restart: “stops after … and comes back in …”, with the clause', () => {
      const { v, cut } = linesOf([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), closed(2), closed(3), ROW(4, { events: RULE_EVENT.reset }), ROW(5, { test: TEST(1) })])
      expect(cut!.points.map((p) => p.year)).toEqual([year(0), year(1), year(5)])
      const s = `The cut line stops after ${year(1)} and comes back in ${year(5)}: with these settings the rule makes no cut from age\u00a080${clause}`
      expect(cut!.more).toBe(s)
      expect(v.checkNotes).toContain(s)
    })

    it('a gap the checks’ own stop made (no closed row in it) is not the age’s, and a line open in every checked year says nothing', () => {
      const { cut } = linesOf([ROW(0, { test: TEST(1) }), ROW(1, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars' }), ROW(2, { test: TEST(1) }), closed(3)])
      expect(cut!.more).toBe(`The cut line ends after ${year(2)}: with these settings the rule makes no cut from age\u00a080.`)
      expect(linesOf([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) })]).cut!.more).toBe('')
    })
  })

  // U11 round 2's C3 (rule-charts [3]): a first death on or after the year the plan as entered runs out gets no "starts
  // over": the rule makes no check from that run-out year on, and the restart year speaks the run-out sentence.
  describe('C3: a restart on or after the plan-as-entered run-out speaks the run-out sentence, never “starts over”', () => {
    const out = (t: number, extra = 0) => ROW(t, { events: RULE_EVENT.noRails | extra, noRailsCause: 'ran-out-as-entered' })

    it('the restart a year after the run-out (budgetguardrails rough at 90%: run-out 2042, first death 2043)', () => {
      const rows = [ROW(0, { test: TEST(1) }), out(1), ROW(2, { events: RULE_EVENT.reset }), out(3)]
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough'))
      const s = slots.rdRuleNoRails('ran-out-as-entered', [year(1), year(3)])
      expect(s.startsWith(`From ${year(1)} the rule makes no check`)).toBe(true)
      expect(v.checkNotes.join(' ')).not.toContain('starts over')
      expect(v.check.description).not.toContain('starts over')
      expect(v.checkNotes).toContain(s)
      expect(v.check.blanks.map((b) => b.point)).toEqual([1, 2, 3].map((t) => slots.rdRuleBlankPoint(slots.rdRuleAt('Year', year(t), year(t)), s)))
      expect(ruleCompletenessGaps(fixtureRows(rows).meta, rows, [rows])).toEqual([])
    })

    it('the restart in the run-out year itself (94% and 96%: both 2043)', () => {
      const rows = [ROW(0, { test: TEST(1) }), out(1, RULE_EVENT.reset), out(2)]
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough'))
      expect(v.checkNotes.join(' ')).not.toContain('starts over')
      expect(v.checkNotes).toContain(slots.rdRuleNoRails('ran-out-as-entered', [year(1), year(2)]))
      expect(ruleCompletenessGaps(fixtureRows(rows).meta, rows, [rows])).toEqual([])
    })

    it('a restart before the run-out keeps its sentence, first', () => {
      const rows = [ROW(0, { test: TEST(1) }), ROW(1, { events: RULE_EVENT.reset }), out(2), out(3)]
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough'))
      expect(v.checkNotes[0]).toBe(slots.rdRuleRestart(year(1), false))
    })
  })

  // U11 round 2's C4 (tests [4]): H3's held-group key. Two landing-only years with the same causes, one that drew from
  // savings and one that did not, are ONE sentence: the slot reads `drew` only where 'watched-covered' is a cause.
  describe('C4: H3’s held group keys `drew` only beside the savings line’s own cause', () => {
    it('two landing-covered years, drew true and false: one sentence over both years', () => {
      const rows = [
        ROW(0, { test: TEST(1) }),
        ROW(1, { test: TEST(1.3), events: RULE_EVENT.cutWithheld, heldCut: { causes: ['landing-covered'], drew: true } }),
        ROW(2, { test: TEST(1.3), events: RULE_EVENT.cutWithheld, heldCut: { causes: ['landing-covered'], drew: false } }),
        ROW(3, { test: TEST(1) }),
      ]
      const notes = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady')).checkNotes.filter((n) => n.includes('was due and moved no spending'))
      expect(notes).toEqual([`In ${year(1)} and ${year(2)} a cut was due and moved no spending: your income already paid the next year’s spending with Guardrails, so B9’s rule held the cut back.`])
    })
  })

  describe('B3: a rule whose money runs out in the first retired year says so, never “no retired years”', () => {
    const viewOf = (settings: SpendingRule) => {
      const l = lane('budgetguardrails')
      const rows = { ...fixtureRows([ranOutRow(0)]), enteredRanOut: { steady: year(0), rough: year(0) } }
      const side: RunSide = {
        id: 'compared',
        title: 'Your plan',
        mid: 'your plan',
        rows: { kind: 'ready', rows: readyOf(l.rows).steady, meta: l.meta, updating: false, answerKey: l.answerKey },
        plan: true,
        rule: { settings, rows },
      }
      return retirementDetailsView({ ...analysisInput(side, null), chart: 'rule:compared' })
    }
    it('Guardrails and Floor and Ceiling: the run-out year, the plan’s last year and the plan as entered', () => {
      for (const s of [GUARDRAILS, FC]) {
        const v = viewOf(s)
        expect(v.kind, s.style).toBe('words')
        // Alex is 68 in 2026 and lives to 91: the plan runs to 2049 (2026 + 23).
        expect(v.kind === 'words' && v.words, s.style).toBe(
          `In the steady market the money runs out in ${year(0)} on your plan, and the years shown stop there; the plan runs to Alex’s age 91, in 2049. With the spending you entered, this future would have used up your savings in the same year, ${year(0)}.`,
        )
      }
    })
  })

  it('B4: Floor and Ceiling after the plan as entered runs out says why spending stops moving', () => {
    const rows = [ROW(0, {}), ROW(1, {}), ROW(2, { ranOutAsEntered: true }), ROW(3, { ranOutAsEntered: true })]
    const v = floorCeilingChart(inputOf(FC, fixtureRows(rows), 'rough'))!
    const s = `After ${year(2)} the rule has no steady-market path to follow, so it keeps spending at the share of the spending as entered it last set.`
    expect(v.notes).toContain(s)
    expect(v.spend.description).toContain(s)
    expect(floorCeilingChart(inputOf(FC, fixtureRows(rows.slice(0, 2)), 'rough'))!.notes.some((n) => n.includes('no steady-market path'))).toBe(false)
  })

  describe('B5: the key figure’s one-year form; a checked year with no living figure throws, never prints $0', () => {
    it('one drawn year reads “in YEAR”, never “from YEAR to YEAR”', () => {
      const v = guard(inputOf(GUARDRAILS, fixtureRows([ROW(0, { test: TEST(1) })]), 'steady'))
      expect(v.metrics[0]).toBe(`In this future, with Guardrails, living spending is about $60,000 in ${year(0)}. The spending you entered is about $60,000 that year.`)
    })
    it('a checked or at-essentials year with no living figure', () => {
      const noTaken = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1), livingTaken: undefined })]
      expect(() => guard(inputOf(GUARDRAILS, fixtureRows(noTaken), 'steady'))).toThrow(/living spending/)
      const noEntered = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1), livingEntered: undefined })]
      expect(() => guard(inputOf(GUARDRAILS, fixtureRows(noEntered), 'steady'))).toThrow(/living spending/)
      const essentials = [ROW(0, { test: TEST(1) }), ROW(1, { events: RULE_EVENT.heldAtEssentials, livingTaken: undefined })]
      expect(() => floorCeilingChart(inputOf(FC, fixtureRows(essentials), 'steady'))).toThrow(/living spending/)
    })
  })

  describe('B6: every setting printed at the entry box’s own grain', () => {
    const fine: GuardrailsSettings = { ...GUARDRAILS, cutTriggerShare: 0.125, raiseTriggerShare: 0.125, cutSize: 0.125 }
    it('Guardrails: the lines on a worked-out start, the cut size, the raise trigger’s part', () => {
      const rows = [
        ROW(0, { test: TEST(1, { cutLine: 1.125, raiseLine: 0.875 }) }),
        ROW(1, { test: TEST(1.2, { cutLine: 1.125, raiseLine: 0.875 }), events: RULE_EVENT.cut }),
        ROW(2, { test: TEST(0.7, { cutLine: 1.125, raiseLine: 0.875, raiseBlockedByLevel: true, levelLine: 0.04375 }) }),
      ]
      const v = guard(inputOf(fine, fixtureRows(rows), 'steady'))
      expect(v.check.lines.map((l) => l.name)).toEqual(['Cut line: a cut is due above 112.5%', 'Raise line: a raise can come below 87.5%'])
      expect(v.spendNotes).toContain(`The rule cut spending after ${year(1)}. Each cut takes up to 12.5%, its cut size, off the next year’s living spending.`)
      expect(v.checkNotes.find((n) => n.includes('no raise came'))).toContain('is under 4.4%, 87.5% of the 5% your plan drew')
    })
    it('a typed start: the share as typed; the lines are the settings at the box’s grain, never “about” (the engine never scales a line)', () => {
      // The engine writes cutLine = 1 + the cut trigger and raiseLine = 1 − the raise trigger on every start (round 2's
      // rule-charts [1]); a typed start scales only the bars (x = 5.246 ÷ 5 = 1.0492 on budgetguardrails at a typed 5%).
      // Triggers 12.5% and 17.5%: the lines 112.5% and 82.5% by hand; the level line 82.5% of 4.25% = 3.50625%.
      const fine: GuardrailsSettings = { ...GUARDRAILS, cutTriggerShare: 0.125, raiseTriggerShare: 0.175, startingRate: 0.0425 }
      const lines = { cutLine: 1.125, raiseLine: 0.825 }
      const rows = [ROW(0, { test: TEST(1.0492, lines), watchedRate: 0.06 }), ROW(1, { test: TEST(0.8, { ...lines, raiseBlockedByLevel: true, levelLine: 0.0350625 }), watchedRate: 0.05 })]
      const v = guard(inputOf(fine, fixtureRows(rows), 'steady'))
      expect(v.lead).toContain('You typed the rule’s starting share, 4.25%.')
      expect(v.check.lines.map((l) => l.name)).toEqual(['Cut line: a cut is due above 112.5%', 'Raise line: a raise can come below 82.5%'])
      expect(v.checkNotes.find((n) => n.includes('no raise came'))).toContain('the 4.25% you typed as its starting share')
      // The same rows on a worked-out start name the same lines.
      expect(guard(inputOf({ ...fine, startingRate: 'calculated' }, fixtureRows(rows), 'steady')).check.lines.map((l) => l.name)).toEqual(v.check.lines.map((l) => l.name))
    })
    it('Floor and Ceiling: the limits’ names', () => {
      const v = floorCeilingChart(inputOf({ ...FC, lowerShare: 0.125, upperShare: 0.175 }, fixtureRows(FIXTURE), 'steady'))!
      expect(v.spend.lines.map((l) => l.name).slice(1)).toEqual(['Lower limit: 87.5% of the spending as entered that year', 'Upper limit: 117.5% of the spending as entered that year'])
    })
  })

  it('B9: an unread part that is still updating reads as loading; settled, as unread', () => {
    const rows = { kind: 'rows', rows: FIXTURE, meta: META } as const
    const ready = (updating: boolean): PartView<RuleYield> => ({ kind: 'ready', value: rows, answerKey: 'a', updating })
    const unread = (updating: boolean): PartView<RuleYield> => ({ kind: 'ready', value: { kind: 'unread' }, answerKey: 'a', updating })
    expect(ruleRowsOf(unread(true), ready(false), false).kind).toBe('loading')
    expect(ruleRowsOf(ready(true), unread(false), false).kind).toBe('loading')
    expect(ruleRowsOf(unread(false), ready(false), false).kind).toBe('unread')
  })

  it('B10: whether Floor and Ceiling moved a year is the difference on the cent grain (`toCents`)', () => {
    const r = (taken: number) => ROW(0, { livingTaken: taken, livingEntered: 65_600 })
    // Six tenths of a cent rounds to a cent; four tenths to none.
    expect(floorCeilingMoved(r(65_599.994))).toBe(true)
    expect(floorCeilingMoved(r(65_599.996))).toBe(false)
  })

  describe('B11: a what-if side’s rule chart names “this what-if”', () => {
    it('the sentences that name the side read the what-if’s own words', () => {
      const l = lane('budgetguardrails')
      const rows = readyOf(l.rows)
      const plain: RunSide['rows'] = { kind: 'ready', rows: rows.steady, meta: rows.meta, updating: false, answerKey: rows.answerKey }
      const whatIf: RunSide = { id: 'alternative', title: 'New what-if', mid: 'new what-if', rows: plain, rule: { settings: l.settings, rows: l.rows } }
      const plan: RunSide = { id: 'compared', title: 'Your plan', mid: 'your plan', rows: plain, plan: true }
      for (const future of ['steady', 'rough'] as const) {
        const v = retirementDetailsView({ ...analysisInput(plan, whatIf), future, chart: 'rule:alternative' })
        if (v.kind !== 'guardrails') throw new Error(`[test setup] the view is ${v.kind}`)
        const said = [...v.checkNotes, ...v.metrics]
        // The steady future's quiet sentence or the odds pointer, each naming the side.
        expect(said.some((n) => n === slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfWhatIf) || n === slots.rdRuleOddsPointer(copy.probabilityRuleSelfWhatIf)), future).toBe(true)
        expect(JSON.stringify(said), future).not.toContain(copy.probabilityRuleSelfPlan)
      }
    })

    it('planRuleDateApart’s sooner case: a date with the rule before the date as entered is named too', () => {
      const curve = Array.from({ length: 11 }, (_, i) => ({ offsetYears: i, survivalFraction: 0.5 + i * 0.05, quantizedLowerBound: 0.5 + i * 0.05, clears: 0.5 + i * 0.05 >= 0.85 }))
      const track = (offsetYears: number) => ({ kind: 'confirmed-date', offsetYears, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.9, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve })
      const draft = S.dateguardrails!
      const facts = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, { lostFuturesAbovePlan: 0 }]))
      const answer = {
        kind: 'date',
        tier: 'final',
        draft,
        inputKey: 'k',
        outcome: { kind: 'dates', tier: 'final', floor: track(5), lifestyle: track(5), windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, rule: { kind: 'read', style: 'guardrails', track: track(3), facts } },
      } as unknown as ModelAnswer
      expect(planRuleDateApart(answer, { startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: 0 })).toBe(`around ${draft.startCalendarYear + 3}`)
    })
  })
})

describe('a lost future: the rule’s own run runs out and the plan as entered lasts (the register’s Tier 0 entry, b9-106)', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const out = (t: number, ry: Partial<LedgerRuleYear> = {}): LedgerYearRow => ({ ...ROW(t, ry), ranOut: true }) as LedgerYearRow
  /** The rule's run-out line for the fixture's run-out year, and the sentence right after it. */
  const afterRunOut = (metrics: readonly string[], ranOutYear: number): string | undefined => {
    // The run-out line names the rule since b9-106's follow-up (Guardrails' pair, Floor and Ceiling's one chart).
    const at = metrics.findIndex((m) => /^In the steady market, with (Guardrails|Floor and Ceiling), the money runs out in (\d+)/.exec(m)?.[2] === String(ranOutYear))
    expect(at, '[test setup] the run-out line').toBeGreaterThanOrEqual(0)
    return metrics[at + 1]
  }
  const LASTS = { enteredRanOut: { steady: null, rough: null } } as const

  it('lasts with a raise: fact 3’s pairing and its raise clause, right after the run-out line (Guardrails and Floor and Ceiling)', () => {
    // A raise flagged in year 1 lands in year 2: $60,000 + $6,000 = $66,000 taken against $60,000 entered, $6,000 above
    // at the cent; the money runs out in year 3; the lane says the plan as entered lasts.
    const rows = [
      ROW(0, { test: TEST(1), livingTaken: 60_000 }),
      ROW(1, { test: TEST(0.75), events: RULE_EVENT.raise, livingTaken: 60_000 }),
      ROW(2, { test: TEST(1), livingTaken: 60_000 + 6_000 }),
      out(3),
    ]
    const g = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...LASTS }, 'steady'))
    expect(afterRunOut(g.metrics, year(3))).toBe('With the spending you entered, no year would have run out of money in this future; with Guardrails the money runs out, after the rule raised spending above what you entered.')
    const fcRows = [ROW(0, { livingTaken: 60_000 }), ROW(1, { livingTaken: 60_000 + 6_000 }), out(2)]
    const fc = floorCeilingChart(inputOf(FC, { ...fixtureRows(fcRows), ...LASTS }, 'steady'))!
    expect(afterRunOut(fc.metrics, year(2))).toBe('With the spending you entered, no year would have run out of money in this future; with Floor and Ceiling the money runs out, after the rule raised spending above what you entered.')
    // A what-if side prints the same words: like the family's other forms, the sentence names the spending entered, never the side.
    const whatIf = guard({ ...inputOf(GUARDRAILS, { ...fixtureRows(rows), ...LASTS }, 'steady'), self: copy.probabilityRuleSelfWhatIf })
    expect(afterRunOut(whatIf.metrics, year(3))).toBe('With the spending you entered, no year would have run out of money in this future; with Guardrails the money runs out, after the rule raised spending above what you entered.')
  })

  it('lasts with no raise: no clause; a year four tenths of a cent above and the run-out year’s own figure are no year above', () => {
    // Year 1: $0.004 above is 0 cents at the cent (0.4 of a cent rounds to none). Year 2: a cut, $54,000 under $60,000.
    // Year 3, the run-out row: $70,000 is what the year asked for, never paid, so it shows no raise.
    const rows = [
      ROW(0, { test: TEST(1), livingTaken: 60_000 }),
      ROW(1, { test: TEST(1), livingTaken: 60_000.004 }),
      ROW(2, { test: TEST(1.25), events: RULE_EVENT.cut, livingTaken: 54_000 }),
      out(3, { livingTaken: 70_000 }),
    ]
    const g = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...LASTS }, 'steady'))
    expect(afterRunOut(g.metrics, year(3))).toBe('With the spending you entered, no year would have run out of money in this future; with Guardrails the money runs out.')
    // A cent above (year 1 at $60,000.01) is a year above: the clause comes back, so the test above is not vacuous.
    const cent = rows.map((r) => (r.t === 1 ? ROW(1, { test: TEST(1), livingTaken: 60_000.01 }) : r))
    expect(afterRunOut(guard(inputOf(GUARDRAILS, { ...fixtureRows(cent), ...LASTS }, 'steady')).metrics, year(3))).toMatch(/, after the rule raised spending above what you entered\.$/)
  })

  it('no fact on the lane: no sentence (never read from a missing row marker)', () => {
    const rows = [ROW(0, { test: TEST(1), livingTaken: 60_000 + 6_000 }), out(1)]
    for (const enteredRanOut of [undefined, { steady: undefined, rough: undefined }]) {
      const g = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...(enteredRanOut === undefined ? {} : { enteredRanOut }) }, 'steady'))
      const said = JSON.stringify(g.metrics)
      expect(said, JSON.stringify(enteredRanOut)).not.toContain('With the spending you entered')
    }
  })

  it('the engine’s own household: budgetguardrails with a typed 8% starting share, steady market: the rule runs out in 2043, the plan as entered lasts', () => {
    const base = S.budgetguardrails!
    const draft = { ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(draft), 'budgetguardrails typed 8%')
    const rows = readyOf(l.rows)
    expect([START + rows.steady.at(-1)!.t, rows.steady.at(-1)!.ranOut, rows.enteredRanOut?.steady], '[test setup] the household').toEqual([2043, true, null])
    const v = guard({ ...inputOf(l.settings, rows, 'steady'), lineEnds: l.lineEnds, holdsStocks: l.holdsStocks })
    // The raises, read from the rows' own flags (the counts line), apart from the living figures the clause reads.
    expect(v.metrics).toContain(slots.rdRuleCounts(0, 3, 0))
    expect(afterRunOut(v.metrics, 2043)).toBe('With the spending you entered, no year would have run out of money in this future; with Guardrails the money runs out, after the rule raised spending above what you entered.')
  })
})

describe('a lost future’s key figure goes on past the rule’s run-out, and the run-out line names the rule (b9-106 follow-up)', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const out = (t: number, ry: Partial<LedgerRuleYear> = {}): LedgerYearRow => ({ ...ROW(t, ry), ranOut: true }) as LedgerYearRow
  // Three drawn years: taken $60,000, $60,000 and $70,000 ($190,000), entered $60,000 each ($180,000); the rule runs out in
  // year 3 and the plan as entered lasts.
  const rows = [
    ROW(0, { test: TEST(1), livingTaken: 60_000 }),
    ROW(1, { test: TEST(0.75), events: RULE_EVENT.raise, livingTaken: 60_000 }),
    ROW(2, { test: TEST(1), livingTaken: 60_000 + 10_000 }),
    out(3),
  ]
  type Later = { readonly fromYear: number; readonly living: readonly number[] }
  const lostLane = (later?: Later, ruleLater?: Later) => ({
    ...fixtureRows(rows),
    enteredRanOut: { steady: null, rough: null },
    ...(later === undefined ? {} : { enteredLivingFromRuleRunOut: { steady: later, rough: later } }),
    ...(ruleLater === undefined ? {} : { ruleLivingFromRunOut: { steady: ruleLater, rough: ruleLater } }),
  })
  const total = (v: { readonly metrics: readonly string[] }) => v.metrics.find((m) => m.startsWith('In this future, with '))!
  // The source clause, word for word in every multi-year form (the after-run-out plan's U7: the rule's later years are
  // income less tax, premiums, the held medical and the loans, never named "what your other income pays").
  const SOURCE = 'and after that from your other income once tax, health costs and any loan payments are paid.'
  // The planted household's line (`budgetguardrails` at a typed 8%, steady; its test below): drawn $1,307,862.40 taken and
  // $1,013,200 entered; later, U5's $86,219.11 with the rule and 7 × $51,500 = $360,500 as entered; in all $1,394,081.51
  // and $1,373,700. The block's step is $1,000 ($86,219.11's own): 1,308,000 + 86,000 = 1,394,000, the total printed
  // 1,394,000; 1,013,000 + 361,000 (360.5 thousands rounds up) = 1,374,000, the total printed 1,374,000. Both hold at
  // $1,000.
  const PLANTED_TOTAL =
    'In this future, with Guardrails, living spending adds up to about $1,308,000 from 2026 to 2042. The spending you entered adds up to about $1,013,000 over the same years. Over the rest of the plan, 2043 to 2049, the spending you entered adds up to about $361,000. With Guardrails the money runs out in 2043, and living spending over those same years adds up to about $86,000: in 2043 partly from the last of your savings, and after that from your other income once tax, health costs and any loan payments are paid. In all, from 2026 to 2049, living spending adds up to about $1,394,000 with Guardrails, and the spending you entered to about $1,374,000.'

  it('the key figure says what each side’s later years add up to over the same years, and both totals over the whole run, from the lane’s own figures', () => {
    // Years 3 to 5 as entered: $60,000 + $55,000 + $55,000 = $170,000. With the rule, the lane's own later years:
    // $41,250.40 + $20,100.30 + $19,900.20 = $81,250.90. In all: the rule $190,000 + $81,250.90 = $271,250.90; as entered
    // $180,000 + $170,000 = $350,000. One grain, $1,000 ($81,250.90's own step): 190,000 + 81,000 = 271,000, the total
    // printed 271,000; 180,000 + 170,000 = 350,000.
    const g = guard(inputOf(GUARDRAILS, lostLane({ fromYear: year(3), living: [60_000, 55_000, 55_000] }, { fromYear: year(3), living: [41_250.4, 20_100.3, 19_900.2] }), 'steady'))
    expect(total(g)).toBe(
      `In this future, with Guardrails, living spending adds up to about $190,000 from ${year(0)} to ${year(2)}. The spending you entered adds up to about $180,000 over the same years. Over the rest of the plan, ${year(3)} to ${year(5)}, the spending you entered adds up to about $170,000. With Guardrails the money runs out in ${year(3)}, and living spending over those same years adds up to about $81,000: in ${year(3)} partly from the last of your savings, ${SOURCE} In all, from ${year(0)} to ${year(5)}, living spending adds up to about $271,000 with Guardrails, and the spending you entered to about $350,000.`,
    )
    // One later year: its own form, that year's figure. $190,000 + $30,400 = $220,400, on $1,000 220,000 = 190,000 +
    // 30,000; $180,000 + $55,000 = $235,000.
    const one = guard(inputOf(GUARDRAILS, lostLane({ fromYear: year(3), living: [55_000] }, { fromYear: year(3), living: [30_400] }), 'steady'))
    expect(total(one).endsWith(` In the plan’s last year, ${year(3)}, the spending you entered is about $55,000. With Guardrails the money runs out that year, and living spending that year is about $30,000, partly from the last of your savings. In all, from ${year(0)} to ${year(3)}, living spending adds up to about $220,000 with Guardrails, and the spending you entered to about $235,000.`)).toBe(true)
    // Floor and Ceiling's line the same: drawn $60,000 + $70,000 = $130,000 taken, $120,000 entered; later $45,000 +
    // $30,000 = $75,000 with the rule, $120,000 as entered; in all $205,000 and $240,000.
    const fcRows = [ROW(0, { livingTaken: 60_000 }), ROW(1, { livingTaken: 60_000 + 10_000 }), out(2)]
    const fc = floorCeilingChart(
      inputOf(
        FC,
        {
          ...fixtureRows(fcRows),
          enteredRanOut: { steady: null, rough: null },
          enteredLivingFromRuleRunOut: { steady: { fromYear: year(2), living: [60_000, 60_000] }, rough: undefined },
          ruleLivingFromRunOut: { steady: { fromYear: year(2), living: [45_000, 30_000] }, rough: undefined },
        },
        'steady',
      ),
    )!
    expect(total(fc).endsWith(` Over the rest of the plan, ${year(2)} to ${year(3)}, the spending you entered adds up to about $120,000. With Floor and Ceiling the money runs out in ${year(2)}, and living spending over those same years adds up to about $75,000: in ${year(2)} partly from the last of your savings, ${SOURCE} In all, from ${year(0)} to ${year(3)}, living spending adds up to about $205,000 with Floor and Ceiling, and the spending you entered to about $240,000.`)).toBe(true)
  })

  it('the old clause is gone: never "only what your other income pays" or "isn’t shown here" on a lost future', () => {
    const g = guard(inputOf(GUARDRAILS, lostLane({ fromYear: year(3), living: [60_000, 55_000, 55_000] }, { fromYear: year(3), living: [41_250.4, 20_100.3, 19_900.2] }), 'steady'))
    expect(total(g)).not.toMatch(/what your other income pays|isn’t shown here/)
  })

  it('the parts and the totals print on one grain on which the parts add up (the reader’s own sum holds)', () => {
    // Drawn taken: $60,437 + $60,000 + $70,000 = $190,437; entered $180,000. Later with the rule: $43,219.11 + $43,000 =
    // $86,219.11; as entered $55,000 + $55,000 = $110,000. In all $276,656.11 and $290,000.
    // $1,000: 190,000 + 86,000 = 276,000 against 277,000. $100: 190,400 + 86,200 = 276,600 against 276,700. $10: 190,440 +
    // 86,220 = 276,660 against 276,660, and 180,000 + 110,000 = 290,000. Every figure of the line prints on $10.
    const odd = [ROW(0, { test: TEST(1), livingTaken: 60_437 }), ...rows.slice(1)]
    const g = guard(
      inputOf(
        GUARDRAILS,
        {
          ...fixtureRows(odd),
          enteredRanOut: { steady: null, rough: null },
          enteredLivingFromRuleRunOut: { steady: { fromYear: year(3), living: [55_000, 55_000] }, rough: undefined },
          ruleLivingFromRunOut: { steady: { fromYear: year(3), living: [43_219.11, 43_000] }, rough: undefined },
        },
        'steady',
      ),
    )
    expect(total(g)).toBe(
      `In this future, with Guardrails, living spending adds up to about $190,440 from ${year(0)} to ${year(2)}. The spending you entered adds up to about $180,000 over the same years. Over the rest of the plan, ${year(3)} to ${year(4)}, the spending you entered adds up to about $110,000. With Guardrails the money runs out in ${year(3)}, and living spending over those same years adds up to about $86,220: in ${year(3)} partly from the last of your savings, ${SOURCE} In all, from ${year(0)} to ${year(4)}, living spending adds up to about $276,660 with Guardrails, and the spending you entered to about $290,000.`,
    )
  })

  it('no sentence where the lane carries no list, where its first year is not the rule’s run-out year, or where the future is not lost', () => {
    const plain = `In this future, with Guardrails, living spending adds up to about $190,000 from ${year(0)} to ${year(2)}. The spending you entered adds up to about $180,000 over the same years.`
    expect(total(guard(inputOf(GUARDRAILS, lostLane(), 'steady')))).toBe(plain)
    expect(total(guard(inputOf(GUARDRAILS, lostLane(undefined, { fromYear: year(3), living: [30_400] }), 'steady')))).toBe(plain)
    expect(total(guard(inputOf(GUARDRAILS, lostLane({ fromYear: year(4), living: [55_000] }, { fromYear: year(4), living: [30_400] }), 'steady')))).toBe(plain)
    // The rule lasts (no run-out row): lists on the lane say nothing.
    const lists = { enteredLivingFromRuleRunOut: { steady: { fromYear: year(3), living: [55_000] }, rough: undefined }, ruleLivingFromRunOut: { steady: { fromYear: year(3), living: [30_400] }, rough: undefined } }
    const lasting = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows.slice(0, 3)), enteredRanOut: { steady: null, rough: null }, ...lists }, 'steady'))
    expect(lasting.metrics.some((m) => m.includes('Over the rest of the plan') || m.includes('In all, from'))).toBe(false)
    // The plan as entered ran out too (a year on the lane): not lost.
    const both = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), enteredRanOut: { steady: year(4), rough: year(4) }, ...lists }, 'steady'))
    expect(both.metrics.some((m) => m.includes('Over the rest of the plan') || m.includes('In all, from'))).toBe(false)
  })

  it('a lost future whose rule list is missing or does not cover the same years as the entered list is a defect, thrown, never a sentence that stops at the run-out', () => {
    const entered = { fromYear: year(3), living: [60_000, 55_000, 55_000] }
    expect(() => guard(inputOf(GUARDRAILS, lostLane(entered), 'steady'))).toThrow(/later years/)
    expect(() => guard(inputOf(GUARDRAILS, lostLane(entered, { fromYear: year(4), living: [20_000, 20_000] }), 'steady'))).toThrow(/later years/)
    expect(() => guard(inputOf(GUARDRAILS, lostLane(entered, { fromYear: year(3), living: [20_000, 20_000] }), 'steady'))).toThrow(/later years/)
  })

  it('the run-out line names the rule: the Guardrails pair’s own slot, and Floor and Ceiling’s own slot; the plain charts’ line keeps its words', () => {
    const g = guard(inputOf(GUARDRAILS, lostLane(), 'steady'))
    expect(g.metrics.some((m) => m.startsWith(`In the steady market, with Guardrails, the money runs out in ${year(3)}, at `) && m.includes('drawn hatched on both charts'))).toBe(true)
    const fcRows = [ROW(0, { livingTaken: 60_000 }), out(1)]
    const fc = floorCeilingChart(inputOf(FC, fixtureRows(fcRows), 'steady'))!
    expect(fc.metrics.some((m) => m.startsWith(`In the steady market, with Floor and Ceiling, the money runs out in ${year(1)}, at `) && m.includes('drawn hatched, with no figure, and the chart ends there'))).toBe(true)
    // The plain charts' slot, byte for byte as before.
    expect(slots.rdShortRanOut(2047, 'Sam’s age 86', true, { ages: 'Sam’s age 91', year: 2052 })).toBe(
      'In the steady market the money runs out in 2047, at Sam’s age 86: that year is drawn hatched, with no figure, and the chart ends there, though the plan runs to Sam’s age 91, in 2052.',
    )
  })

  it('the engine’s own household: budgetguardrails at a typed 8%, steady: from 2043 to 2049 the spending you entered is $360,500 and the rule’s own later years U5’s $86,219.11', () => {
    const base = S.budgetguardrails!
    const draft = { ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(draft), 'budgetguardrails typed 8%')
    const r = readyOf(l.rows)
    const later = r.enteredLivingFromRuleRunOut?.steady
    const ruleLater = r.ruleLivingFromRunOut?.steady
    const runOut = r.steady.at(-1)!
    // The lane's own lists: from the run-out row's year, seven years to the plan's last (2049); as entered each the run-out
    // row's own figure ($51,500: Alex on his own from 2043 on), 7 × $51,500 = $360,500.
    expect([START + runOut.t, later?.fromYear, later?.living.length, ruleLater?.fromYear, ruleLater?.living.length], '[test setup] the lane').toEqual([2043, 2043, 7, 2043, 7])
    expect(later!.living.every((v) => v === runOut.ruleYear!.livingEntered) && runOut.ruleYear!.livingEntered === 51_500, '[test setup] $51,500 a year').toBe(true)
    // With the rule, U5's recorded years (measurer-U5, T8), to the dollar: $14,814 (2043, the run-out year, partly from the
    // last savings), then $12,029, $11,979, $11,928, $11,876, $11,823 and $11,770. They add up to $86,219 by hand; U5
    // recorded the unrounded sum as $86,219.11.
    expect(ruleLater!.living.map((v) => Math.round(v))).toEqual([14_814, 12_029, 11_979, 11_928, 11_876, 11_823, 11_770])
    expect(14_814 + 12_029 + 11_979 + 11_928 + 11_876 + 11_823 + 11_770, '[test setup] the hand sum').toBe(86_219)
    expect(ruleLater!.living.reduce((a, v) => a + v, 0)).toBeCloseTo(86_219.11, 2)
    // Every year at or below the rule's last ask: the run-out row's own ask, 1.3310 × $51,500 = $68,546.50 (U5).
    expect(runOut.ruleYear!.livingTaken).toBeCloseTo(1.331 * 51_500, 2)
    for (const v of ruleLater!.living) expect(v).toBeLessThanOrEqual(runOut.ruleYear!.livingTaken!)
    const v = guard({ ...inputOf(l.settings, r, 'steady'), lineEnds: l.lineEnds, holdsStocks: l.holdsStocks })
    // The drawn years' own sums, the rows' fields: 2026 to 2042, $1,307,862.40 taken and $1,013,200 entered.
    const drawnRows = r.steady.filter((x) => x.t < runOut.t)
    expect([drawnRows.length, START + drawnRows[0]!.t], '[test setup] the drawn years').toEqual([17, 2026])
    expect(drawnRows.reduce((a, x) => a + x.ruleYear!.livingTaken!, 0), '[test setup] taken').toBeCloseTo(1_307_862.4, 2)
    expect(drawnRows.reduce((a, x) => a + x.ruleYear!.livingEntered!, 0), '[test setup] entered').toBe(1_013_200)
    expect(total(v)).toBe(PLANTED_TOTAL)
  })
})
