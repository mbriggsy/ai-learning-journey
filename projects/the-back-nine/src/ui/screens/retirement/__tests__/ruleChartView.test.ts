import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { fromWire, runEngine } from '@engine/engineProtocol'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { RULE_EVENT } from '@engine/spendingRule'
import { framePriceStep } from '@engine/priceIndex'
import { yearBarsOptions } from '@viz/charts/incomeSourcesOptions'
import { ruleSpendOptions, RULE_MARK_RADIUS } from '@viz/charts/ruleChartsOptions'
import type { DateOffsetReading, DateSearchOutcome, GuardrailsSettings, LedgerRuleYear, LedgerYearRow, OneYearCost, SpendingRule } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { createLaneGroup, type EngineRunRequest } from '@store/runLanes'
import { lineDisplayName } from '@intake/budgetLines'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { formatDeltaDollar } from '../../../money'
import { tableRunFor, type RuleLaneMeta, type RuleLineEnd, type TableView } from '../../../workbench/tableRun'
import { createWhatIfSlot, enteredWhyOf, ruleYieldOf, whatIfSlotView, type EnteredWhy, type PartView, type RuleYield } from '../../../workbench/whatIfRun'
import { headlineAnswer } from '../../tax/__tests__/fixtures'
import { STYLED_ENTERED, STYLED_WORKING } from '../../../__tests__/styledAnswers'
import { endTotal, raisedAnalysis, startTotal, type AnalysisInput, type RunSide } from '../analysisRuns'
import { detailsMenu, retirementDetailsView, ruleChartOpensRough } from '../retirementDetailsView'
import { comparisonAxis } from '../../tax/taxRunsView'
import {
  floorCeilingChart,
  floorCeilingMoved,
  guardrailsChart,
  ruleCompletenessGaps,
  ruleRowsOf,
  RULE_MARK_LIFT,
  RULE_MARK_ROOM,
  RULE_MARK_STACK,
  RULE_SPEND_MARK_ROOM,
  checkAxis,
  type FloorCeilingChartView,
  type GuardrailsChartView,
  type RuleChartInput,
  type RuleRows,
  type EnteredLater,
  type SideRule,
  ruleStartOf,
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
/**
 * THE FIGURES THAT MOVED WHEN CASH GOT ITS OWN RETURN (2026-12-23, `cashRealReturn`), and how each was worked. A year’s growth is
 * rebuilt outside the engine: the lognormal middle of each leg, the replayed years’ scores from the committed Shiller series, and
 * 0.68% on the share in cash (9.61% of `budgetguardrails`’ savings). What each year draws is the ledger’s, from the build before.
 * Worked again 2026-12-24 on the printed 2027 figures (ledger v33 on v32): “while cash grew as bonds” is v32’s own run.
 *  - Steady: cash earns 0.68% where bonds’ middle year earns 0.82%, so the savings grow by 0.0137 points a year less.
 *  - Rough: the replay is 1966 to 1995, at the plan's own market. Its bonds lose most to prices in 1974, 1975, 1979 and 1980
 *    (4.9%, 7.1%, 2.1% and 5.6%, on 2034, 2035, 2039 and 2040), and cash does not. They win from 1982 on (6.1% to 8.7% a
 *    year, 2042 to 2045). So a plan that is out of money by 2044 has more left with cash as cash.
 */
/** `budgetguardrails` with $12,000 more in its IRA ($842,000), so its typed shares run out in the years the tests below need.
 *  At 8% that is 2043 steady and 2042 rough. At 5.5% it is 2049 steady and 2047 rough. At 4.4% with the skip off, the rough
 *  market lasts with under a year of spending left. $834,500 to $847,000 keep all of those (tried every $500, 2026-12-24, with
 *  cash earning its own return on the 2027 tax figures). Of those, $836,000, $839,500, $842,000 and $845,500 need the $100 step
 *  below. It was $837,500 while cash grew as bonds: that one now adds up on $1,000. The 8%, 6% and 5% typed before share no balance
 *  from $760,000 to $1,100,000 (tried every $5,000). */
const BG_842 = { ...S.budgetguardrails!, enteredAccounts: S.budgetguardrails!.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 842_000 } : a)) } as ScenarioDraft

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
function ruleLaneOf(key: string, plant?: 'throw'): { readonly settings: SpendingRule; readonly rows: RuleRows; readonly meta: RuleLaneMeta; readonly answerKey: string; readonly lineEnds: readonly RuleLineEnd[]; readonly oneTimeYears: readonly number[]; readonly medicalBlank: boolean; readonly enteredWhy: EnteredWhy | null } {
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
    const y = ruleYieldOf({ kind: 'ok', value: simulate(params, ask.request.seed, ask.request.options) as never }, run.rule.meta)
    parts[v] = y === null ? { kind: 'error' } : { kind: 'ready', value: y, answerKey: run.key, updating: false }
  }
  return { settings: run.rule.settings, rows: ruleRowsOf(parts.steady!, parts.rough!, false), meta: run.rule.meta, answerKey: run.key, lineEnds: run.rule.lineEnds, oneTimeYears: run.rule.oneTimeYears, medicalBlank: run.rule.medicalBlank, enteredWhy: enteredWhyOf(answer) }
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
const inputOf = (settings: SpendingRule, rows: Extract<RuleRows, { kind: 'ready' }>, future: 'steady' | 'rough', working = false, enteredWhy: EnteredWhy | null = null): RuleChartInput => ({
  settings,
  rows,
  future,
  axis: comparisonAxis(rows.meta, 'years'),
  self: copy.probabilityRuleSelfPlan,
  tail: ['TAIL'],
  updating: false,
  medicalApart: false,
  medicalBlank: false,
  working,
  // The headline reading's own reason, as the Shell reads it off the answer (`enteredWhyOf`); null on a hand fixture.
  enteredWhy,
  lineEnds: [],
  oneTimeYears: [],
  roughYears: ROUGH_YEARS,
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
/** `taken` after a whole skipped raise: the same dollars, one price step later, in today's dollars (what the engine records
 *  where the skip alone moved the year). */
const SKIPPED = (t: number, taken: number): number => taken / framePriceStep(START, START + t, 0)
const FIXTURE: readonly LedgerYearRow[] = [
  ROW(0, { test: TEST(1) }),
  ROW(1, { test: TEST(1.25), events: RULE_EVENT.cut }),
  ROW(2, { test: TEST(0.75), events: RULE_EVENT.raise }),
  ROW(3, { test: TEST(0.7, { raiseBlockedByLevel: true }), watchedRate: 0.0512 }),
  ROW(4, { test: TEST(1.3), events: RULE_EVENT.cutWithheld, heldCut: { causes: ['watched-covered', 'landing-covered'], drew: true } }),
  ROW(5, { test: TEST(0.7), events: RULE_EVENT.raiseWithheld }),
  ROW(6, { test: TEST(1), events: RULE_EVENT.skip }),
  ROW(7, { test: TEST(1.3, { cutOpen: false, raiseOpen: false }), livingTaken: SKIPPED(6, 59_400), events: RULE_EVENT.skipWithheld, heldSkip: { causes: ['essentials'], drew: true } }),
  ROW(8, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars' }),
]
const GUARDRAILS: GuardrailsSettings = { style: 'guardrails', cutBeforeAge: 80, raiseBeforeAge: 80, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: true, startingRate: 'calculated' }
const fixtureRows = (rows: readonly LedgerYearRow[] = FIXTURE): Extract<RuleRows, { kind: 'ready' }> => ({ kind: 'ready', steady: rows, rough: rows, meta: { ...META, route: 'spine' }, updating: false, answerKey: 'k' })
const year = (t: number) => START + t
/** What the engine writes beside the rows on a lane whose rule ran out in year `ruleOut`, on a plan whose last year is two
 *  years later, $60,000 a year as entered: the years as entered and with the rule from the run-out on, and what the plan as
 *  entered did: lasted with $200,000 left (`enteredOut` null), or ran out in year `enteredOut`, having paid $60,000 a year
 *  to then, $25,000 in it and $10,000 a year after it. The same in both futures. */
type LaneFacts = Pick<Extract<RuleRows, { kind: 'ready' }>, 'enteredRanOut' | 'enteredLivingFromRuleRunOut' | 'ruleLivingFromRunOut' | 'enteredLivingPaid' | 'enteredSavingsLeft'>
const laneAfter = (ruleOut: number, enteredOut: number | null): LaneFacts => {
  const both = <T,>(v: T): { readonly steady: T; readonly rough: T } => ({ steady: v, rough: v })
  const last = Math.max(ruleOut, enteredOut ?? 0) + 2
  return {
    enteredRanOut: both(enteredOut === null ? null : year(enteredOut)),
    enteredLivingFromRuleRunOut: both({ fromYear: year(ruleOut), living: Array.from({ length: last - ruleOut + 1 }, () => 60_000) }),
    ruleLivingFromRunOut: both({ fromYear: year(ruleOut), living: Array.from({ length: last - ruleOut + 1 }, (_, i) => (i === 0 ? 30_000 : 10_000)) }),
    ...(enteredOut === null
      ? { enteredSavingsLeft: both(200_000) }
      : { enteredLivingPaid: both({ fromYear: year(0), living: Array.from({ length: last + 1 }, (_, t) => (t < enteredOut ? 60_000 : t === enteredOut ? 25_000 : 10_000)) }) }),
  }
}

// ── Households no seed carries, at the default Guardrails, through the engine ────────────────────────────────────────
const PERSON = (name: string, sex: 'male' | 'female', currentAge: number, pia: number, socialSecurityClaimAge: number) => ({ name, sex, birthYear: 2026 - currentAge, currentAge, workStatus: 'retired', retirementAge: Math.min(currentAge, 60), earnedIncomeReal: 0, pia, socialSecurityClaimAge })
const ACCOUNT = (ownerIndex: number, kind: string, valueToday: number) => ({ id: `acct-${ownerIndex}-${kind}`, ownerIndex, kind, valueToday, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } })
/** A couple on a seed's other facts, with no budget: their people, accounts, spending, hold and health are `over`'s. */
const coupleLane = (name: string, seed: 'health' | 'retired', over: object): ReturnType<typeof ruleLaneOf> => {
  const { budget: _b, ...base } = S[seed]!
  return laneFor(headlineAnswer({ ...base, incomeStreams: [], spendingStyle: guardrailsAtDefaults(), ...over } as unknown as ScenarioDraft), name)
}
const MARKETPLACE = { enrolledPremiumMonthlyToday: 1_300, slcspMonthlyToday: 1_150, oopMedicalAnnual: 4_000 }
/** Two people of 60, retired, $330,000 in one IRA, $18,000 of rent from 65 on and both claims at 70: out of money early,
 *  then years on next to nothing, then the plan's full spending again. */
const spanLane = () =>
  coupleLane('span', 'health', {
    people: [PERSON('Saul', 'male', 60, 30_000, 70), PERSON('Tina', 'female', 60, 26_000, 70)],
    enteredAccounts: [ACCOUNT(0, 'traditional-ira', 330_000)],
    incomeStreams: [{ type: 'rental', ownerIndex: 0, annualRealToday: 18_000, startAge: 65, colaMode: 'real-flat', survivorPct: 1 }],
    annualSpendingReal: 12 * 6_000,
    spendEntryPeriod: 'month',
    holdFigureReal: 46_000,
    health: { ...S.health!.health, ...MARKETPLACE },
  })
/** 57 and 56, retired on $540,000, both claims at 67: out of money years before the first benefit. */
const earlyClaimsLane = () =>
  coupleLane('early claims', 'health', {
    people: [PERSON('Gwen', 'female', 57, 30_000, 67), PERSON('Neil', 'male', 56, 26_000, 67)],
    enteredAccounts: [ACCOUNT(0, 'traditional-ira', 480_000), ACCOUNT(1, 'roth-ira', 60_000)],
    annualSpendingReal: 64_000,
    spendEntryPeriod: 'month',
    holdFigureReal: 42_000,
    health: { ...S.health!.health, ...MARKETPLACE },
  })
/** 70 and 72 on Medicare with $23,000 a year of their own medical costs. After the first death, in 2041, one benefit no longer covers
 *  those and the premiums, so every year from then on leaves nothing for living. Before it, each year leaves a little.
 *  It was $26,000 in $74,000 of spending. Growing medical costs then emptied 2040 and 2041 too (2026-12-19). $23,000 to
 *  $25,000 keep it. */
const heldMedicalLane = () =>
  coupleLane('held medical', 'retired', {
    people: [PERSON('Ida', 'female', 70, 24_000, 67), PERSON('Max', 'male', 72, 18_000, 67)],
    enteredAccounts: [ACCOUNT(0, 'traditional-ira', 420_000)],
    annualSpendingReal: 71_000,
    holdFigureReal: 48_000,
    health: { irmaaMagiSeed: [40_000, 40_000], oopMedicalAnnual: 23_000 },
  })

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
    expect(v.lead.startsWith('In the yearly check, each bar compares')).toBe(true)
    expect(v.lead).not.toContain('beside it')
    expect(v.lead).not.toContain('on plan')
    expect(v.checkNotes.some((n) => n.includes('Each bar compares') || n.includes('each bar compares') || n.includes('doesn’t show whether both shares fell'))).toBe(false)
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
    expect(v.metrics.join(' ')).not.toContain(slots.rdShortNone('steady'))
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
    expect(slots.rdRuleRestart(2043, true)).toMatch(/From 2044, 100% means the two shares have moved together since 2043\.$/)
    // No tested year after it (every later year has no rails): the sentence stops at "no check that year".
    const after = [ROW(0, { test: TEST(1) }), ROW(1, { events: RULE_EVENT.reset }), ROW(2, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' }), ROW(3, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' })]
    const v = guard(inputOf(GUARDRAILS, fixtureRows(after), 'rough'))
    expect(v.checkNotes).toContain(slots.rdRuleRestart(year(1), false))
    expect(v.checkNotes.join(' ')).not.toContain(`From ${year(2)}, 100% means`)
    expect(slots.rdRuleRestart(year(1), false)).toBe(`In ${year(1)} one of you is on your own. B9 starts Guardrails again, with no check that year.`)
    // The seed that showed it: budgetguardrails' rough future dies in 2043 and has no rails from 2044.
    const l = lane('budgetguardrails')
    const rough = guard(inputOf(l.settings, readyOf(l.rows), 'rough'))
    expect(rough.checkNotes).toContain(slots.rdRuleRestart(2043, false))
    const steady = guard(inputOf(l.settings, readyOf(l.rows), 'steady'))
    expect(steady.checkNotes).toContain(slots.rdRuleRestart(2043, true))
  })

  it('a future with only skips shows its skip marks and names them, never the nothing-fired sentence', () => {
    const skips = [
      ROW(0, { test: TEST(1), events: RULE_EVENT.skip }),
      ROW(1, { test: TEST(1), livingTaken: SKIPPED(0, 60_000) }),
      ROW(2, { test: TEST(1), events: RULE_EVENT.skip }),
      ROW(3, { test: TEST(1), livingTaken: SKIPPED(2, 59_800) }),
    ]
    const v = guard(inputOf(GUARDRAILS, fixtureRows(skips), 'rough'))
    expect(v.spend.marks.find((m) => m.id === 'skip')!.points.map((p) => p.year)).toEqual([year(0), year(2)])
    expect(v.spendNotes).toEqual([slots.rdRuleFired('skip', true, [year(0), year(2)])])
    expect(v.spend.description).not.toContain(copy.rdRuleNothingFired)
  })

  it('a skipped raise says its next year stood still in dollars only where it did: beside a raise or a cut, a change in the spending as entered, a skip stopped part way or the year the money ran out, the line and each mark say what happened (the U8 walk’s panel, [15])', () => {
    const E = RULE_EVENT
    const rows = [
      // The skip alone: $60,000 again in dollars.
      ROW(0, { test: TEST(1), livingTaken: 60_000, events: E.skip }),
      // With a raise of a tenth: up in dollars.
      ROW(1, { test: TEST(0.7), livingTaken: SKIPPED(0, 60_000), events: E.skip | E.raise }),
      // With a cut of a tenth: down in dollars.
      ROW(2, { test: TEST(1.3), livingTaken: 64_000, events: E.skip | E.cut }),
      // The spending as entered steps from $60,000 to $50,000 into the next year, the skip and nothing else the rule's.
      ROW(3, { test: TEST(1), livingTaken: 56_000, events: E.skip }),
      // The skip stopped part way (at the essentials): next year down $200 in today's dollars, under a whole price step.
      ROW(4, { test: TEST(1), livingTaken: 45_000, livingEntered: 50_000, events: E.skip }),
      ROW(5, { test: TEST(1), livingTaken: 44_800, livingEntered: 50_000, events: E.skip }),
      { ...ROW(6, { livingTaken: 43_000, livingEntered: 50_000 }), ranOut: true } as LedgerYearRow,
    ]
    const v = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...laneAfter(6, null) }, 'rough'))
    const [y0, y1, y2, y3, y4, y5] = [0, 1, 2, 3, 4, 5].map(year)
    const line =
      `It skipped the raise for inflation after each year from ${y0} to ${y5}. Those years had no investment gain. ` +
      `After ${y0} the next year’s spending stayed the same in dollars, a little less in today’s dollars. ` +
      `After ${y1} Guardrails also raised spending, so the next year’s spending rose in dollars. ` +
      `After ${y2} Guardrails also cut spending, so the next year’s spending fell in dollars. ` +
      `After ${y3} spending as entered also changed, so the next year’s spending changed in dollars. ` +
      `After ${y4} only part of that raise was skipped, so the next year’s spending rose a little in dollars. ` +
      `After ${y5} the money ran out the next year, which shows what it spent.`
    expect(v.spendNotes).toContain(line)
    expect(v.spend.description).toContain(line)
    expect(v.spend.marks.find((m) => m.id === 'skip')!.points.map((p) => p.point)).toEqual([
      `Year ${y0}: a skipped raise for inflation. The next year’s spending stayed the same in dollars.`,
      `Year ${y1}: a skipped raise for inflation. Guardrails also raised spending, so the next year’s spending rose in dollars.`,
      `Year ${y2}: a skipped raise for inflation. Guardrails also cut spending, so the next year’s spending fell in dollars.`,
      `Year ${y3}: a skipped raise for inflation. Spending as entered also changed, so the next year’s spending changed in dollars.`,
      `Year ${y4}: a skipped raise for inflation. Only part of that raise was skipped, so the next year’s spending rose a little in dollars.`,
      `Year ${y5}: a skipped raise for inflation. The money ran out the next year, which shows what it spent.`,
    ])
  })

  it('a cut or a raise whose next year is the run-out year says so, on both charts’ marks and in its line (the U8 review); every other one still shows in the next year', () => {
    const E = RULE_EVENT
    const end = (t: number) => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
    const of = (rows: readonly LedgerYearRow[]) => guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...laneAfter(rows.length - 1, null) }, 'rough'))
    const points = (v: GuardrailsChartView, id: string) => [v.check.marks, v.spend.marks].map((marks) => marks.find((m) => m.id === id)!.points.map((p) => p.point))
    const [y0, y1, y2] = [0, 1, 2].map(year)
    const RAN_OUT = 'The money ran out the next year, which shows what it spent.'
    const ranOut = RAN_OUT.replace('The', 'the')
    const cuts = of([ROW(0, { test: TEST(1.3), events: E.cut }), ROW(1, { test: TEST(1) }), ROW(2, { test: TEST(1.3), events: E.cut }), end(3)])
    const cutPoints = [`Year ${y0}: a cut, shown in the next year’s spending.`, `Year ${y2}: a cut. ${RAN_OUT}`]
    expect(points(cuts, 'cut')).toEqual([cutPoints, cutPoints])
    expect(cuts.spendNotes).toContain(`Guardrails cut spending after ${y0} and ${y2}. Each cut lowers the next year’s spending by up to 10%. After ${y2} ${ranOut}`)
    const raises = of([ROW(0, { test: TEST(0.7), events: E.raise }), ROW(1, { test: TEST(0.7), events: E.raise }), end(2)])
    const raisePoints = [`Year ${y0}: a raise, shown in the next year’s spending.`, `Year ${y1}: a raise. ${RAN_OUT}`]
    expect(points(raises, 'raise')).toEqual([raisePoints, raisePoints])
    expect(raises.spendNotes).toContain(`Guardrails raised spending after ${y0} and ${y1}. Each raise shows in the next year, except after ${y1}. ${RAN_OUT}`)
    const one = of([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(0.7), events: E.raise }), end(2)])
    expect(one.spendNotes).toContain(`Guardrails raised spending after ${y1}. ${RAN_OUT}`)
    // A raise the year before that one shows as ever.
    const earlier = of([ROW(0, { test: TEST(0.7), events: E.raise }), ROW(1, { test: TEST(1) }), end(2)])
    expect(earlier.spendNotes).toContain(`Guardrails raised spending after ${y0}. Each raise shows in the next year.`)
  })

  it('the same on the engine’s own rows (borderline with Guardrails at a typed 12.1% start, rough): the cut and the skip of 2037 agree that the next year shows what it spent', () => {
    // Every share from 11.5% to 15% runs out in 2038, with the cut and the skip in 2037 (2026-12-19, medical growth).
    // One spending figure and no budget, so the rule needs a figure that can’t be cut: 60% of it.
    const draft = { ...S.borderline!, holdFigureReal: 0.6 * S.borderline!.annualSpendingReal!, spendingStyle: { ...GUARDRAILS, startingRate: 0.121 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(draft), 'borderline at 12.1%')
    const r = readyOf(l.rows)
    expect([START + r.rough!.at(-1)!.t, r.rough!.at(-1)!.ranOut], '[test setup] out in 2038').toEqual([2038, true])
    const v = guard(inputOf(l.settings, r, 'rough'))
    const at2037 = (marks: GuardrailsChartView['check']['marks'], id: string) => marks.find((m) => m.id === id)!.points.find((p) => p.year === 2037)?.point
    const cut = 'Year 2037: a cut. The money ran out the next year, which shows what it spent.'
    expect([at2037(v.check.marks, 'cut'), at2037(v.spend.marks, 'cut'), at2037(v.spend.marks, 'skip')]).toEqual([cut, cut, 'Year 2037: a skipped raise for inflation. The money ran out the next year, which shows what it spent.'])
    expect(v.spendNotes).toContain('Guardrails cut spending after each year from 2035 to 2037. Each cut lowers the next year’s spending by up to 10%. After 2037 the money ran out the next year, which shows what it spent.')
  })

  it('the same on the panel’s own state, the engine’s rows (budgetguardrails with $842,000 in its IRA, at a typed 8% start): 2026 rose with its raise, 2037 fell with its cut, the money ran out in 2042, and three years stood still', () => {
    const typed = { ...BG_842, spendingStyle: { ...GUARDRAILS, startingRate: 0.08 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(typed), 'budgetguardrails at 8%')
    const v = guard(inputOf(l.settings, readyOf(l.rows), 'rough'))
    expect(v.spendNotes).toContain(
      'It skipped the raise for inflation after 2026, 2029, 2033, 2034, 2037 and 2041. Those years had no investment gain. After 2029, 2033 and 2034 the next year’s spending stayed the same in dollars, a little less in today’s dollars. After 2026 Guardrails also raised spending, so the next year’s spending rose in dollars. After 2037 Guardrails also cut spending, so the next year’s spending fell in dollars. After 2041 the money ran out the next year, which shows what it spent.',
    )
  })

  it('the steady future with a calculated rate leads with the fact that the rule never acts on a steady market (budgetguardrails, every bar 100%)', () => {
    const l = lane('budgetguardrails')
    const v = guard(inputOf(l.settings, readyOf(l.rows), 'steady'))
    expect(v.lead.startsWith(`${slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, copy.spendStyleGuardrails, true)} ${copy.rdRuleExplainerLead}`)).toBe(true)
    expect(v.checkNotes.some((n) => n.includes('never moves spending'))).toBe(false)
    expect(v.spendNotes).not.toContain(copy.rdRuleNothingFired)
    expect(v.check.bars.every((b) => Math.round(b.value * 100) === 100)).toBe(true)
  })
})

describe('a typed starting rate and a first death take their own words', () => {
  // The share typed prints at its entry box's grain ("4", "4.25"; U11's B6), the share drawn as the engine's figure ("5.1").
  const typedLead = (typed: string, own: string | null, level: string, restart: number | null, sits: 'cut' | 'raise' | 'between' = 'between', startT = 0): string =>
    `${[copy.rdRuleExplainerLead, slots.rdRuleTypedStart(typed, year(startT), copy.probabilityRuleSelfPlan, own, level, sits), copy.rdRuleExplainerHigher].join(' ')} ${slots.rdRuleBarDoesntShow(level, restart)}`

  it('typed: the share typed, the share the side drew in the start year, and the level own ÷ typed (5.08 ÷ 4.0: 127%)', () => {
    const rows = [ROW(0, { test: TEST(1.27), watchedRate: 0.0508 }), ROW(1, { test: TEST(1.1) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(rows), 'steady'))
    // 127% is over the 120% cut line in the start year's own check: a cut is due whatever the market does.
    expect(v.lead).toBe(typedLead('4', '5.1', '127', null, 'cut'))
    expect(v.lead).not.toContain(copy.rdRuleExplainerMatch)
    // Above 100 a cut comes sooner, not later: never the cut-line clause.
    expect(v.lead).not.toContain('further behind')
    // Never the steady sentence under a typed rate.
    expect(v.lead).not.toContain('never moves spending')
  })

  it('typed above the plan’s own share (4.2 ÷ 5.0: 84%): the cut-line clause, and the bar-doesn’t-show line at 84%', () => {
    const rows = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('5', '4.2', '84', null))
    expect(slots.rdRuleTypedStart('5.0', 2026, 'your plan', '4.2', '84', 'between')).toBe(
      'You entered a starting share of 5.0%. In 2026 your plan drew 4.2% of savings. So the bars start at 84%, not 100%. Savings must fall further behind before a bar reaches the cut line.',
    )
  })

  it('typed, with a tested year after the first death’s restart: the level scoped before it, 100% from the year after', () => {
    const rows = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) }), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) })]
    const v = guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(rows), 'steady'))
    expect(v.lead).toBe(typedLead('5', '4.2', '84', year(2)))
    expect(slots.rdRuleBarDoesntShow('84', 2043)).toBe(
      'A bar near 84% before 2043, or near 100% from 2044, doesn’t show whether both shares fell. If they fall together, the bar barely moves. The spending chart shows your spending.',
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
      'In 2047 the bar was under the raise line but no raise came. A raise also waits until you draw under 4.4% of your savings in a year. That is four fifths of the 5.5% your plan drew in 2035, its first year with Guardrails. You drew 6.2% in 2047.',
    )
  })

  describe('a what-if in which a stock falls today: the check starts from the savings before the fall', () => {
    const FELL = { lostTodayReal: 200_000 }
    const FROM = 'Here that market starts from your savings before the fall in this what-if.'
    const drawn = (settings: SpendingRule, rows: readonly LedgerYearRow[]) => guard(inputOf(settings, fixtureRows(rows), 'steady'))
    const next = ROW(1, { test: TEST(1.1) })

    it('a typed share and a car in the first year: the bar named is the bar drawn, and the share is said to be of the savings before', () => {
      // $1,000,000 less $200,000, $40,000 of spending: 4% of what was there. The engine's bar is 1,000,000 ÷ 800,000 × 4% ÷ typed
      // (`spendingRulePass.test.ts` works it through both loops): 167% on a typed 3%, 125% on 4%, 100% on 5%.
      for (const [typed, x, level] of [[0.03, 5 / 3, '167'], [0.04, 1.25, '125'], [0.05, 1, '100']] as const) {
        const start = ROW(0, { test: TEST(x), watchedRate: 0.125, startingShare: 0.04, startingShareWithout: ['purchase'] })
        const { lead } = drawn({ ...GUARDRAILS, ...FELL, startingRate: typed }, [start, next])
        expect(lead, `${typed}`).toContain(`drew 4.0% of savings. The 4.0% leaves out any purchase that does not come every year. The 4.0% is of your savings before the fall. So the bars start at ${level}%`)
        expect(lead, `${typed}`).not.toContain('Savings must fall further behind')
        expect(lead.includes('That is over the cut line'), `${typed}`).toBe(x > 1.2)
      }
      // With no one-time cost the year's own rate is the share, of the savings left: nothing to add.
      const plain = drawn({ ...GUARDRAILS, ...FELL, startingRate: 0.04 }, [ROW(0, { test: TEST(1.25), watchedRate: 0.05 }), next]).lead
      expect(plain).toContain('drew 5.0% of savings. So the bars start at 125%')
    })

    it('a raise the level line held names a share of the savings before the fall, with a car in that year or not', () => {
      const held = ROW(1, { test: TEST(0.7, { raiseBlockedByLevel: true, levelLine: 0.032 }), watchedRate: 0.035 })
      const said = (without: readonly OneYearCost[], settings: SpendingRule) =>
        drawn(settings, [ROW(0, { test: TEST(1.25), watchedRate: 0.05, startingShare: 0.04, startingShareWithout: without }), held]).checkNotes.find((n) => n.includes('no raise came'))
      for (const without of [[], ['purchase']] as const) expect(said(without, { ...GUARDRAILS, ...FELL }), String(without)).toContain('The 4% is of your savings before the fall.')
      expect(said(['purchase'], GUARDRAILS)).not.toContain('before the fall')
    })

    it('a raise for inflation skipped after the first year counts the fall: the market itself can have gained', () => {
      const skip = (t: number) => ROW(t, { events: RULE_EVENT.skip, test: TEST(1) })
      const said = (settings: SpendingRule, ...rows: LedgerYearRow[]) => drawn(settings, rows).spendNotes.find((n) => n.includes('skipped the raise'))
      expect(said({ ...GUARDRAILS, ...FELL }, skip(0), next)).toContain('Counting the fall, that year had no investment gain.')
      expect(said({ ...GUARDRAILS, ...FELL }, skip(0), skip(1), ROW(2, { test: TEST(1) }))).toContain('Counting the fall, those years had no investment gain.')
      expect(said({ ...GUARDRAILS, ...FELL }, ROW(0, { test: TEST(1) }), skip(1), ROW(2, { test: TEST(1) }))).toContain('. That year had no investment gain.')
      expect(said(GUARDRAILS, skip(0), next)).toContain('. That year had no investment gain.')
    })

    it('either lead says where that market starts, and neither says the style never acts in a steady one', () => {
      const flat = [0, 1].map((t) => ROW(t, { test: TEST(1), livingTaken: 60_000, livingEntered: 60_000 }))
      expect(drawn({ ...GUARDRAILS, ...FELL }, flat).lead).toContain(FROM)
      expect(drawn({ ...GUARDRAILS, ...FELL }, flat).lead).not.toContain('for any plan')
      expect(drawn(GUARDRAILS, flat).lead).toContain('for any plan')
      const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0.2, holdFigureReal: 0 }
      const floor = (settings: SpendingRule) => floorCeilingChart(inputOf(settings, fixtureRows(flat), 'steady'))!
      expect(floor({ ...FC, ...FELL }).lead).toBe(`${copy.rdFloorCeilingLead} ${FROM}`)
      expect(floor({ ...FC, ...FELL }).notes).toContain(copy.rdFloorCeilingNothingMoved)
      expect(floor(FC).lead).toBe(`${slots.rdRuleFloorCeilingSteady(false, true)} ${copy.rdFloorCeilingLead}`)
    })
  })

  it('a start year that also drew for a purchase that does not come every year: the share quoted leaves it out, and says so', () => {
    const CLAUSE = 'leaves out any purchase that does not come every year.'
    // The year drew 8.2%, the purchase in it, and its share without the purchase is 5.08%: 5.08 ÷ 4 = 127%.
    const start = ROW(0, { test: TEST(1.27), watchedRate: 0.082, startingShare: 0.0508, startingShareWithout: ['purchase'] })
    const typed = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows([start, ROW(1, { test: TEST(1.1) })]), 'steady')).lead
    expect(typed).toContain(`In ${year(0)} your plan drew 5.1% of savings. The 5.1% ${CLAUSE} So the bars start at 127%, not 100%.`)
    // Income paid for it, so the two shares print the same: what the year drew is true as it stands.
    const paid = ROW(0, { test: TEST(1.27), watchedRate: 0.0508, startingShare: 0.0508, startingShareWithout: ['purchase'] })
    expect(guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows([paid, ROW(1, { test: TEST(1.1) })]), 'steady')).lead).toBe(typedLead('4', '5.1', '127', null, 'cut'))
    // Savings paid for the purchase alone.
    const only = ROW(0, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars', watchedRate: 0.03, startingShare: 0, startingShareWithout: ['purchase'] })
    expect(guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows([only, ROW(1, { test: TEST(1.1), watchedRate: 0.05 })]), 'steady')).lead).toContain(
      `In ${year(0)} your plan drew from savings only for a purchase that does not come every year. So your 4% sets only when a raise can come`,
    )
    // A raise the level line stopped, from a worked-out start and from a first death's restart; a typed start never says it.
    const blocked = (t: number, levelLine: number) => ROW(t, { test: TEST(0.7, { raiseBlockedByLevel: true, levelLine }), watchedRate: 0.062 })
    const rows = [start, blocked(1, 0.0406), ROW(2, { events: RULE_EVENT.reset, watchedRate: 0.09, startingShare: 0.06, startingShareWithout: ['purchase'] }), blocked(3, 0.048)]
    const notes = (rate: 'calculated' | number) => guard(inputOf({ ...GUARDRAILS, startingRate: rate }, fixtureRows(rows), 'steady')).checkNotes
    expect(notes('calculated')).toContainEqual(expect.stringContaining(`That is four fifths of the 5.08% your plan drew in ${year(0)}, its first year with Guardrails. The 5.08% ${CLAUSE} You drew 6.2% in ${year(1)}.`))
    expect(notes('calculated')).toContainEqual(expect.stringContaining(`The 6% ${CLAUSE} You drew 6.2% in ${year(3)}.`))
    expect(notes(0.05).filter((n) => n.includes(CLAUSE))).toHaveLength(1)
  })

  it('a start year that sold a home or paid a loan off early: each cause gets its own sentence, only where the shares print apart', () => {
    const lead = (watchedRate: number, startingShare: number, without: readonly OneYearCost[]) =>
      guard(inputOf({ ...GUARDRAILS, startingRate: 0.08 }, fixtureRows([ROW(0, { test: TEST(1), watchedRate, startingShare, startingShareWithout: without }), ROW(1, { test: TEST(1) })]), 'steady')).lead
    expect(lead(0.137, 0.0805, ['homeSale'])).toContain(' drew 8.1% of savings. The 8.1% leaves out what your home’s sale did to that year’s bills. So the bars')
    expect(lead(0.429, 0.0805, ['loanPayoff'])).toContain(' drew 8.1% of savings. The 8.1% leaves out any loan you paid off early that year. So the bars')
    expect(lead(0.5, 0.0805, ['purchase', 'homeSale', 'loanPayoff'])).toContain(
      'The 8.1% leaves out any purchase that does not come every year. It also leaves out what your home’s sale did to that year’s bills. It also leaves out any loan you paid off early that year.',
    )
    expect(lead(0.0805, 0.0805, ['homeSale'])).not.toContain('leaves out')
    // Under the raise line, but the year's own draw, the sale's tax in it, is over the level line: no raise is due (a typed 12%).
    const due = (raiseBlockedByLevel: boolean) => ruleStartOf([ROW(0, { test: TEST(0.67, { raiseBlockedByLevel }), watchedRate: 0.137, startingShare: 0.0805, startingShareWithout: ['homeSale'] })])!.sits
    expect([due(true), due(false)]).toEqual(['between', 'raise'])
    expect(lead(0.03, 0, ['homeSale'])).toContain('your plan drew from savings only for the bills your home’s sale brought.')
    expect(lead(0.03, 0, ['loanPayoff'])).toContain('your plan drew from savings only to pay off a loan early.')
    expect(lead(0.03, 0, ['homeSale', 'loanPayoff'])).toContain('your plan drew from savings only for one-time costs.')
  })

  it('a first bar that prints 100% ends at "So the bars start at 100%."', () => {
    expect(slots.rdRuleTypedStart('4.0', 2033, 'your plan', '4.0', '100', 'between')).toMatch(/ So the bars start at 100%\.$/)
  })

  // R4 and W12 of the U11 cold read: a typed share can put the start year's own check over the cut line (offtrack at 4%
  // against an 11% draw, 275%) or under the raise line (dateborder at 6% against 3.4%, 57%), and that check reads the bar
  // before any market move. The note says so there, keyed on the engine's own record of that check, and only there.
  it('typed, the start year’s check over the cut line or under the raise line: a move is due whatever the market does', () => {
    const over = [ROW(0, { test: TEST(2.75), watchedRate: 0.11 }), ROW(1, { test: TEST(2.4) })]
    const o = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(over), 'steady'))
    expect(o.lead).toBe(typedLead('4', '11', '275', null, 'cut'))
    expect(slots.rdRuleTypedStart('4', 2026, 'your plan', '11', '275', 'cut')).toBe(
      'You entered a starting share of 4%. In 2026 your plan drew 11% of savings. So the bars start at 275%, not 100%. That is over the cut line: a cut is due whatever the market does.',
    )
    const under = [ROW(0, { test: TEST(0.57), watchedRate: 0.034 }), ROW(1, { test: TEST(0.6) })]
    const u = guard(inputOf({ ...GUARDRAILS, startingRate: 0.06 }, fixtureRows(under), 'steady'))
    expect(u.lead).toBe(typedLead('6', '3.4', '57', null, 'raise'))
    expect(slots.rdRuleTypedStart('6', 2036, 'your plan', '3.4', '57', 'raise')).toBe(
      'You entered a starting share of 6%. In 2036 your plan drew 3.4% of savings. So the bars start at 57%, not 100%. That is under the raise line: a raise is due whatever the market does. Savings must fall further behind before a bar reaches the cut line.',
    )
    // A move no longer open by age is never said to be due; nor is any between the lines (84%).
    const closed = [ROW(0, { test: TEST(2.75, { cutOpen: false }), watchedRate: 0.11 }), ROW(1, { test: TEST(2.4, { cutOpen: false }) })]
    expect(guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows(closed), 'steady')).lead).toBe(typedLead('4', '11', '275', null))
    const between = [ROW(0, { test: TEST(0.84), watchedRate: 0.042 }), ROW(1, { test: TEST(0.86) })]
    expect(guard(inputOf({ ...GUARDRAILS, startingRate: 0.05 }, fixtureRows(between), 'steady')).lead).not.toMatch(/is due whatever/)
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
      rows: { kind: 'ready', rows: rows.distribution.ledgerRows, after: null, meta: l.meta, updating: false, answerKey: l.answerKey },
      plan: true,
      rule: { settings: failed.settings, oneTimeYears: [], medicalBlank: false, roughRefused: false, rows: failed.rows },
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
  ringsReadStyle: true,
  enteredWhy: null,
})

describe('the chart menu offers a rule’s chart only by each side’s own style', () => {
  const g: SideRule = { settings: GUARDRAILS, oneTimeYears: [], medicalBlank: false, roughRefused: false, rows: { kind: 'loading' } }
  const fc: SideRule = { settings: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }, oneTimeYears: [], medicalBlank: false, roughRefused: false, rows: { kind: 'loading' } }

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

  it('the steady future moved nothing (each year at a cent): its lead opens on the rule never moving a steady market, for any plan; the rough one names its years at the lower limit', () => {
    const steady = floorCeilingChart(inputOf(l.settings, rows, 'steady'))!
    expect(steady.lead).toBe(`${slots.rdRuleFloorCeilingSteady(false, true)} ${copy.rdFloorCeilingLead}`)
    expect(steady.notes.some((n) => n.includes('never moves spending'))).toBe(false)
    expect(steady.notes).not.toContain(copy.rdFloorCeilingNothingMoved)
    // The lead points at Probability for what the rule costs; the metrics still close on whether the plan lasts.
    expect(steady.metrics.at(-1)).toBe(slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan))
    const rough = floorCeilingChart(inputOf(l.settings, rows, 'rough'))!
    expect(rough.notes).not.toContain(copy.rdFloorCeilingNothingMoved)
    expect(rough.lead).not.toContain('never moves spending')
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
    expect(rough.notes).toContain('In 2031, 2032 and each year from 2034 to 2052 spending was at the lower limit: $49,725 to $66,300 a year. Income tax, health premiums, loan payments, long-term care and purchases come on top.')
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
    expect(v.metrics[0]).toContain(`with ${copy.spendStyleFloorCeiling}, your spending adds up to about $`)
    expect(sum('livingTaken')).toBeLessThan(sum('livingEntered'))
  })
})

describe('the spending chart’s options draw the rows', () => {
  it('Floor and Ceiling: the area, the three stepped lines and the run-out mark of the spending as entered, every series still', () => {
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
    expect((o.series ?? []).map((s) => s.id)).toEqual(['rule-taken', 'rule-line-entered', 'rule-line-lower', 'rule-line-upper', 'rule-mark-entered-out'])
    expect((o.series ?? []).every((s) => (s as { animation?: unknown }).animation === false)).toBe(true)
    // The area's real points are the rows' taken (the pads at each run's ends carry no sentence and are never spoken).
    const area = (o.series![0] as { data: { y: number | null; custom?: { point?: string; pad?: true } }[] }).data
    expect(area.filter((p) => p.custom?.pad !== true && p.y !== null).map((p) => p.y)).toEqual(v.spend.taken.map((p) => p.value))
  })
})

describe('U10’s fix round, section B, on the seeds’ own rule rows', () => {
  const g = (key: string, future: 'steady' | 'rough', working = false) => {
    const l = lane(key)
    return guard(inputOf(l.settings, readyOf(l.rows), future, working, l.enteredWhy))
  }

  it('budgetguardrails’ rough future: the rule’s own run lasts, and as entered the plan ran out by 2044 (measured ruling 3)', () => {
    const v = g('budgetguardrails', 'rough')
    expect(v.metrics).toEqual([
      // The key figure's council (2026-12-16): the plan as entered's figure is what it PAID, $1,116,674 (in full through
      // 2043, part of 2044, then what its other income left), never the $1,373,700 it asked for. By hand: 17 × $59,600 +
      // $51,500 + 2044’s $18,655 + $33,319 for 2045 to 2049 (each worked below). With Guardrails: $2,290 more than while cash
      // grew as bonds, for 2037 at $43,890 and not $41,600, its third cut a year later (B-W6 below).
      'In this future, with Guardrails, your spending adds up to about $1,128,000 from 2026 to 2049. With spending as entered, it is about $1,117,000 over the same years. As entered, the money ran out in 2044. After that, as entered, your spending comes from your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases. As entered, 2049 spends about $5,900. Your plan asks for $51,500 for one of you.',
      expect.stringMatching(/^Guardrails made /),
      // The rough relief line carries the rule's own end balance (U10's second read, B-O1): the last row's $69,783. By hand:
      // the old draws at the new growth leave $73,428. 2037 also draws $2,338 more (that year's $2,290, and the tax on it),
      // which by the end of 2049 would have grown to $3,645.
      'With Guardrails, your money lasts in the rough market. About $70,000 of savings is left at the end of 2049, in today’s dollars.',
      'With spending as entered, the money ran out by 2044 in this future.',
      'Probability shows the odds for your plan.',
    ])
    // The steady future has no as-entered run-out: there the plan as entered lasts too, and the twin says so right after
    // the rule's own no-run-out line (U10's second read, B-H2), from the engine's own fact on the lane. Its quiet sentence
    // already points at Probability.
    const steady = g('budgetguardrails', 'steady')
    expect(readyOf(lane('budgetguardrails').rows).enteredRanOut).toEqual({ steady: null, rough: 2044 })
    // Its steady future moves nothing (every bar at 100%), so the two sums print alike and the twin carries no price.
    // Council G: the two run-out lines fold into one, and the odds pointer closes the metrics.
    expect(steady.metrics.slice(-2)).toEqual([slots.rdRuleSteadyOut(copy.spendStyleGuardrails, null), slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan)])
    expect(steady.metrics.some((m) => m.includes('the money ran out'))).toBe(false)
  })

  it('budgetguardrails: the years at the essentials print their dollars (Probability’s $41,600 for the two of you, $38,000 for one), and the first death’s step in the spending as entered is said', () => {
    const rough = g('budgetguardrails', 'rough')
    // From 2038, the year after the third cut (B-W6 below).
    expect(rough.spendNotes).toContain('Each year from 2038 to 2049 spending was at your Essential lines: $38,000 to $41,600 a year. Income tax, health premiums, loan payments, long-term care and purchases come on top.')
    // Its dollars (U10's second read, B-W5): the step row's own living spending as entered.
    for (const v of [rough, g('budgetguardrails', 'steady')]) expect(v.spendNotes).toContain('In 2043 one of you is on your own. Spending as entered steps down to $51,500 that year, your plan’s figure for one person.')
  })

  it('datencguardrails’ rough future: each held cut names the cause its row records (income paid both years), with the taxes-and-premiums line', () => {
    const v = g('datencguardrails', 'rough')
    expect(v.checkNotes).toContain(
      'Each year from 2035 to 2039 a cut was due but changed nothing. Your income already paid that year’s and the next year’s spending with Guardrails, so B9 held the cut back. Your savings paid the part of that year’s taxes and health premiums that your income did not.',
    )
    expect(v.checkNotes.some((n) => /^(In|Each year).* a cut was due but changed nothing\.$/.test(n)), 'no held cut left without its cause').toBe(false)
  })

  it('a still-working plan’s lead, its style not read (a search with no reading of it), says the pair is drawn at its date with spending as entered (datencguardrails: 2026)', () => {
    const v = g('datencguardrails', 'steady', true)
    expect(lane('datencguardrails').enteredWhy).toBe('unread')
    expect(v.lead.endsWith(slots.rdRuleStartYear({ year: 2026 }, copy.spendStyleGuardrails, true, { kind: 'entered', track: 'full', why: 'unread' }))).toBe(true)
    // An already-retired plan's lead carries none.
    expect(g('budgetguardrails', 'steady', true).lead).not.toContain('your date with spending as entered')
  })

  it('floorceiling: the lead line says what moves spending; the rough future’s as-entered run-out (2051) is said', () => {
    const l = lane('floorceiling')
    const rough = floorCeilingChart(inputOf(l.settings, readyOf(l.rows), 'rough'))!
    expect(rough.lead).toBe(`${slots.rdRuleRoughLead('Floor and Ceiling')} ${copy.rdFloorCeilingLead}`)
    expect(rough.metrics).toContain('With Floor and Ceiling, your money lasts in the rough market. About $440,000 of savings is left at the end of 2052, in today’s dollars.')
    expect(rough.metrics).toContain('With spending as entered, the money ran out by 2051 in this future.')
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
    ...inputOf(l.settings, readyOf(l.rows), future, working, l.enteredWhy),
    lineEnds: l.lineEnds,
  })

  it('B-H2: where the plan as entered also lasts the drawn future, its twin follows the rule’s own no-run-out line, from the engine’s own fact', () => {
    const l = lane('datencguardrails')
    expect(readyOf(l.rows).enteredRanOut, 'the lane carries the entered pass’s own run-out per future').toEqual({ steady: null, rough: null })
    const v = guard(chart(l, 'rough', true))
    const at = v.metrics.findIndex((m) => m.startsWith('With Guardrails, your money lasts in the rough market'))
    expect(at).toBeGreaterThanOrEqual(0)
    expect(v.metrics[at + 1]!.startsWith(slots.rdRuleAsEnteredLasts(null).slice(0, -1))).toBe(true)
    // The twin itself ("…in this future too"): the lost future's own sentence opens on the same words (b9-106).
    const twin = (m: readonly string[]) => m.some((x) => x.startsWith('With spending as entered, your money lasts in this future too'))
    // A lane that carries no such fact says nothing (never read off a missing row marker).
    const { enteredRanOut: _gone, ...bare } = readyOf(l.rows)
    expect(twin(guard({ ...chart(l, 'rough', true), rows: bare }).metrics)).toBe(false)
    // Where the rule's own run ran out, the twin never follows its run-out line, whatever the plan as entered did: where
    // the plan as entered lasts, the lost future's own sentence does.
    const out = [ROW(0, { test: TEST(1) }), { ...ROW(1, { test: TEST(1) }), ranOut: true } as LedgerYearRow]
    const ranOut = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), ...laneAfter(1, null) }, 'rough'))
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
      expect(v.notes, future).toContain('Your “Mortgage & taxes” line ends after 2034, so in 2035 spending as entered steps down to $41,600.')
    }
    // Named only where the rows step: a line the lane says ends in a year with no step prints nothing.
    const v = floorCeilingChart({ ...chart(l, 'rough'), lineEnds: [{ name: 'Travel', lastYear: 2030 }] })!
    expect(v.notes.some((n) => n.includes('line ends') || n.includes('lines end'))).toBe(false)
    // A plan with no line that ends carries none.
    expect(lane('budgetguardrails').lineEnds).toEqual([])
  })

  it('B-W6, B-W7: the cut sentence gives the cut’s size; the skip sentence what sets a skip off', () => {
    const shipped = guard(chart(lane('budgetguardrails'), 'rough'))
    // 2036's check reads 119.8%, just under the 120% that cuts (121.7% while cash grew as bonds: 2036 opens with $5,866 more,
    // $426,270 for $420,404, against a steady market 0.17% lower, and 1.2165 × 0.98624 × 0.9983 is 1.1977). So the third cut
    // waits for 2037, a losing year.
    expect(shipped.spendNotes).toContain('Guardrails cut spending after 2034, 2035 and 2037. Each cut lowers the next year’s spending by up to 10%.')
    // Its third cut reaches the essentials (90% of $43,890 is $39,501, under $41,600), so 2037's skip has nothing left to take (a note of its own) and is not named here.
    expect(shipped.spendNotes).toContain(
      'It skipped the raise for inflation after 2026, 2029, 2033 and 2034. Those years had no investment gain. After 2026, 2029 and 2033 the next year’s spending stayed the same in dollars, a little less in today’s dollars. After 2034 Guardrails also cut spending, so the next year’s spending fell in dollars.',
    )
    // A skip stopped part way: the same household with its cut size typed at 12%, where two cuts leave 2037 just above them.
    const v = guard(chart(laneFor(headlineAnswer({ ...S.budgetguardrails!, spendingStyle: { ...GUARDRAILS, cutSize: 0.12 } } as ScenarioDraft), 'budgetguardrails, 12% cuts'), 'rough'))
    expect(v.spendNotes).toContain('Guardrails cut spending after 2034 and 2035. Each cut lowers the next year’s spending by up to 12%.')
    expect(v.spendNotes).toContain(
      // 2034's skip came with a cut; 2037's stopped at the essentials ($41,961 then $41,600 in today's dollars, $637 more in
      // the next year's own), so only the other three stood still.
      'It skipped the raise for inflation after 2026, 2029, 2033, 2034 and 2037. Those years had no investment gain. After 2026, 2029 and 2033 the next year’s spending stayed the same in dollars, a little less in today’s dollars. After 2034 Guardrails also cut spending, so the next year’s spending fell in dollars. After 2037 only part of that raise was skipped, so the next year’s spending rose a little in dollars.',
    )
  })

  it('B-O5: with the skip off, no sentence names a skipped raise', () => {
    const off: GuardrailsSettings = { ...GUARDRAILS, skipInflationAfterLoss: false }
    const quiet = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) })]
    const v = guard(inputOf(off, fixtureRows(quiet), 'rough'))
    expect(v.spendNotes[0]).toBe(copy.rdRuleNothingFiredNoSkip)
    expect(v.metrics).toContain(slots.rdRuleCounts(0, 0, null))
    expect(JSON.stringify(v)).not.toMatch(/skipped no raise|, and skipped/)
    // The skip on keeps its clause.
    expect(guard(inputOf(GUARDRAILS, fixtureRows(quiet), 'rough')).metrics).toContain(slots.rdRuleCounts(0, 0, 0))
  })

  it('B-L1, then council G: on a steady market the restart and the lines’ ends lead the check’s notes, and “every bar here is 100%” has moved up into the lead (budgetguardrails)', () => {
    const v = guard(chart(lane('budgetguardrails'), 'steady'))
    expect(v.checkNotes[0]).toBe(slots.rdRuleRestart(2043, true))
    expect(v.checkNotes).toContain(slots.rdRuleLineEnds('cut', { endsAfter: 2037 }, 80))
    expect(v.checkNotes.some((n) => n.includes('every bar here'))).toBe(false)
    expect(v.lead.startsWith(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, copy.spendStyleGuardrails, true))).toBe(true)
  })

  describe('a still-working plan in the rough future (the council of 2026-12-14, item 2)', () => {
    const at = (offset: number, draft: ScenarioDraft = S.dateguardrails!) => laneFor(dated(draft, offset), `dateguardrails@${offset}`)

    it('at its date (2035, history’s 1975): the lead says the drop lands while still working; under the tally, the stop year’s savings in both futures, the check’s start and the stopgap', () => {
      const l = at(9)
      const v = guard(chart(l, 'rough', true))
      expect(v.lead.endsWith(slots.rdRuleStartYear({ year: 2035 }, copy.spendStyleGuardrails, true, { kind: 'entered', track: 'full', why: 'unread' }, { kind: 'after', dropYear: 1973, dropLandsOn: [2033, 2034] }))).toBe(true)
      expect(v.lead).toContain('In this rough market, the 1973–74 stock market drop lands on 2033 and 2034, while you’re still working. These charts start after it.')
      const rows = readyOf(l.rows)
      const k = 9
      const rough = startTotal(rows.rough!.find((r) => r.t === k)!)
      const steady = startTotal(rows.steady.find((r) => r.t === k)!)
      // $1,288,000 grown nine years with nothing drawn or added, 5% of it in cash. Steady: × 1.025985^9 (0.0071 points a year
      // less than with cash as bonds). Rough: × the nine replayed years, 1966 to 1974, whose last lost bonds 4.9%.
      expect(Math.round(rough)).toBe(900_694)
      expect(Math.round(steady)).toBe(1_622_499)
      const counts = v.metrics.findIndex((m) => m.startsWith('Guardrails made '))
      expect(v.metrics.slice(counts + 1, counts + 3)).toEqual([
        'In 2035, when you stop working, your savings are about $900,000 here and about $1,620,000 in the steady market.',
        'Guardrails starts from those savings, and the share of them your plan draws in 2035, without one-time costs. So its bars leave out the markets of your working years.',
      ])
      // The plan as entered runs out in 2058 in this future: its sentence still follows the rule's own line.
      expect(v.metrics).toContain(slots.rdRuleAsEnteredRanOut(2058))
      // The steady future carries none of it.
      const s = guard(chart(l, 'steady', true))
      expect(s.lead.endsWith(slots.rdRuleStartYear({ year: 2035 }, copy.spendStyleGuardrails, true, { kind: 'entered', track: 'full', why: 'unread' }))).toBe(true)
      expect(s.metrics.some((m) => m.startsWith('In 2035, when you stop working'))).toBe(false)
    })

    it('a typed starting share gets the savings alone, never the check’s start (its check is scaled by typed ÷ own)', () => {
      const d = S.dateguardrails!
      const typed: ScenarioDraft = { ...d, spendingStyle: { ...d.spendingStyle!, startingRate: 0.05 } as ScenarioDraft['spendingStyle'] }
      const v = guard(chart(at(9, typed), 'rough', true))
      expect(v.metrics.some((m) => m.startsWith('In 2035, when you stop working'))).toBe(true)
      expect(v.metrics.some((m) => m.includes('starts from those savings'))).toBe(false)
    })

    it('stopping in the drop’s first year (2033): the lead says the charts start in it', () => {
      const v = guard(chart(at(7), 'rough', true))
      expect(v.lead).toContain('In this rough market, these charts start by replaying 1973, the first year of the 1973–74 stock market drop.')
    })

    it('a plan dated only on the essentials: the lead names that date for what it is', () => {
      const l = at(9)
      const i = chart(l, 'rough', true)
      const v = guard({ ...i, rows: { ...i.rows, meta: { ...i.rows.meta, track: 'floor' } } })
      expect(v.lead).toContain('Both charts start in 2035, your date on the essentials alone. B9 didn’t work out your date with your Guardrails. Probability says why.')
      expect(JSON.stringify([v.lead, v.metrics])).not.toMatch(/your date with spending as entered|stop working, with spending as entered/)
    })

    it('a plan whose stop is this year (datencguardrails, k = 0) and a retired plan carry none of it', () => {
      for (const [key, working] of [['datencguardrails', true], ['budgetguardrails', false]] as const) {
        const v = guard(chart(lane(key), 'rough', working))
        expect(v.lead, key).not.toContain('In this rough market')
        expect(v.metrics.some((m) => m.includes('when you stop working') || m.includes(copy.stressDropAtRetirement)), key).toBe(false)
      }
    })
  })
})

// ── U10's fix round 3, section B3 (b9-103, the small read): the rule charts' rows, on the seeds' own rule rows ─────────
describe('U10’s fix round 3, section B3', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough', working = false): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future, working, l.enteredWhy),
    lineEnds: l.lineEnds,
  })
  /** The walk's typed-share save (states 80 to 85; the small read's rule-chart state 03): `budgetguardrails` at a typed 4.4%,
   *  the skip off, on {@link BG_842}. At the 5% the walk typed, medical growth runs it out in 2047 (2026-12-19). */
  const typedSkipOff = (): ReturnType<typeof ruleLaneOf> => {
    const base = BG_842
    const draft: ScenarioDraft = { ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.044, skipInflationAfterLoss: false } }
    return laneFor(headlineAnswer(draft), 'budgetguardrails typed 4.4% skip off')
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
    // The row's own two figures ($18,686 and $38,000), compared unrounded. The $18,686 by hand: $912,000, less
    // each year's draw, through the 24 replayed years' growth.
    expect(Math.round(endTotal(last))).toBeLessThan(Math.round(last.ruleYear!.livingTaken!))
    expect(v.metrics).toContain(
      'With Guardrails, your money lasts in the rough market. About $19,000 of savings is left at the end of 2049, in today’s dollars. That is less than one more year of spending, $38,000 in 2049.',
    )
    // budgetguardrails as saved: $69,783 left against $38,000 of spending, so no such sentence.
    const kept = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(kept.metrics).toContain('With Guardrails, your money lasts in the rough market. About $70,000 of savings is left at the end of 2049, in today’s dollars.')
    // Floor and Ceiling reads the same line, and a hand row under its spending fires it at the boundary and not past it.
    const at = (end: number) => {
      const rows = [ROW(0, { test: TEST(1) }), { ...ROW(1, { test: TEST(1), livingTaken: 38_000 }), end: { taxable: end, pretax: 0, roth: 0, hsa: 0 } } as LedgerYearRow]
      return guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough')).metrics.find((m) => m.startsWith('With Guardrails, your money lasts'))!
    }
    expect(at(37_999)).toContain(`That is less than one more year of spending, $38,000 in ${year(1)}.`)
    expect(at(38_000)).not.toContain('less than one more year')
  })

  it('CH-H2: the lead’s steady path starts where the rule starts (`spendingRule.ts`’ own definition), on a retired plan and a still-working one', () => {
    expect(copy.rdRuleExplainerLead).toBe(
      'In the yearly check, each bar compares two shares. The spending share is your spending as a percent of what you entered. The savings share is your savings as a percent of what a steady market would give. That market starts when Guardrails does, with spending as entered.',
    )
    // On the steady market the rule never acts on, the explainer follows that fact (council G); in the rough one, the scope.
    for (const [key, working] of [['budgetguardrails', false], ['datencguardrails', true]] as const) {
      expect(guard(chart(lane(key), 'steady', working)).lead.startsWith(`${slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, copy.spendStyleGuardrails, true)} ${copy.rdRuleExplainerLead}`), key).toBe(true)
      expect(guard(chart(lane(key), 'rough', working)).lead.startsWith(`${slots.rdRuleRoughLead(copy.spendStyleGuardrails)} ${copy.rdRuleExplainerLead}`), key).toBe(true)
    }
  })

  it('CH-W1: the stop note says why the check has nothing to follow', () => {
    const v = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(v.checkNotes).toContain(
      'From 2044 Guardrails makes no check, and no more cuts or raises. In this future, with spending as entered, the money ran out by then. The check’s steady market follows that spending, so it has nothing left to follow.',
    )
  })

  it('CH-W2 (1): where the plan as entered also lasts, the twin carries the price: the key figure’s unrounded sums’ difference, printed on a grain the reader’s own subtraction holds', () => {
    /** The key figure's two printed sums, the twin's printed price, and the unrounded difference. */
    const read = (v: { readonly metrics: readonly string[] }, drawn: readonly LedgerYearRow[]) => {
      const sum = (k: 'livingTaken' | 'livingEntered') => drawn.reduce((s, r) => s + r.ruleYear![k]!, 0)
      const n = (x: string) => Number(x.replace(/,/g, ''))
      const total = /adds up to about \$([\d,]+) from .* adds up to about \$([\d,]+) over the same years\.$/.exec(v.metrics[0]!)!
      const twin = v.metrics.find((m) => m.startsWith('With spending as entered, your money lasts'))!
      const price = /your spending is about \$([\d,]+) (more|less)\.$/.exec(twin)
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
    // As printed (the price $476,922 and $137,358 unrounded). The first plan holds under 0.1% in cash, and no year of its spending
    // moved. The second by hand: Floor and Ceiling spends the savings' share of the steady market's savings, so 2027 is
    // $59,600 × $821,707 ÷ $885,128 = $55,330. That year and 2028, 2029, 2030 and 2033, the five between its two limits, add
    // $132 to $966,210; every other year sits on a limit or as entered.
    expect(guard(chart(lane('datencguardrails'), 'rough', true)).metrics).toContain(
      'With spending as entered, your money lasts in this future too, and your spending is about $477,000 more.',
    )
    const fr = floorCeilingChart(chart(walkF(), 'rough'))!
    expect(fr.metrics[0]).toBe('In this future, with Floor and Ceiling, your spending adds up to about $966,300 from 2026 to 2049. Spending as entered adds up to about $1,103,700 over the same years.')
    expect(fr.metrics).toContain('With spending as entered, your money lasts in this future too, and your spending is about $137,400 more.')
    // Floor and Ceiling's steady future moves no year, so its twin carries no price.
    expect(floorCeilingChart(chart(walkF(), 'steady'))!.metrics).toContain(slots.rdRuleAsEnteredLasts(null))
    // At the key figure's own grain the walk's household printed $1,100,000 and $970,000 beside a price of $140,000:
    // the reason the price's lines share one grain.
    const f = walkF()
    const drawn = readyOf(f.rows).rough!.filter((x) => !x.ranOut)
    const sum = (k: 'livingTaken' | 'livingEntered') => drawn.reduce((s, x) => s + x.ruleYear![k]!, 0)
    expect([formatDeltaDollar(sum('livingEntered')), formatDeltaDollar(sum('livingTaken')), formatDeltaDollar(sum('livingEntered') - sum('livingTaken'))]).toEqual(['1,100,000', '970,000', '140,000'])
    // A future the rule moved no dollar in: on the steady market it never acts on, the twin and the rule's own line fold
    // into one (council G), and its key figure prints at its own grain; the twin's no-price form reads as its slot says.
    const steady = guard(chart(lane('budgetguardrails'), 'steady'))
    expect(steady.metrics).toContain(slots.rdRuleSteadyOut(copy.spendStyleGuardrails, null))
    expect(steady.metrics[0]).toMatch(/about \$[\d,]+0,000 from /)
    expect(slots.rdRuleAsEnteredLasts(null)).toBe('With spending as entered, your money lasts in this future too.')
    // A rule that spent more than entered says "less"; a run-out as entered keeps its own sentence and no price.
    expect(slots.rdRuleAsEnteredLasts({ fig: '20,000', dir: 'less' })).toBe('With spending as entered, your money lasts in this future too, and your spending is about $20,000 less.')
    expect(guard(chart(lane('budgetguardrails'), 'rough')).metrics).toContain(slots.rdRuleAsEnteredRanOut(2044))
  })

  it('CH-W4: the essentials and lower-limit dollars say income tax, premiums, any medical held apart and loan payments come on top; the upper limit’s years carry no dollars and no such line', () => {
    const v = guard(chart(lane('budgetguardrails'), 'rough'))
    expect(v.spendNotes.find((n) => n.includes('spending was at your Essential lines'))!.endsWith(` ${slots.rdRuleOnTop(false)}`)).toBe(true)
    const fc = floorCeilingChart(chart(lane('floorceiling'), 'rough'))!
    expect(fc.notes.find((n) => n.includes('spending was at the lower limit'))!.endsWith(` ${slots.rdRuleOnTop(false)}`)).toBe(true)
    expect(slots.rdRuleAtLimit('upper', [2031])).toBe('In 2031 spending was at the upper limit.')
    // A lane that leaves a medical figure out of these dollars names it (the fresh read, 2026-12-23): it is on top too.
    const apart = 'Income tax, health premiums, medical costs, loan payments, long-term care and purchases come on top.'
    expect(guard({ ...chart(lane('budgetguardrails'), 'rough'), medicalApart: true }).spendNotes.filter((n) => n.endsWith(` ${apart}`))).toHaveLength(1)
    expect(floorCeilingChart({ ...chart(lane('floorceiling'), 'rough'), medicalApart: true })!.notes.filter((n) => n.endsWith(` ${apart}`))).toHaveLength(1)
    expect(slots.rdRuleEssentialsKept([2040], 'your essentials', '41,600', '41,600', true)).toBe('In 2040 Floor and Ceiling asked for less. Spending stopped at your essentials: $41,600 a year, plus medical costs.')
  })

  describe('RULE CHARTS, with S15: still working, the charts start in the year your plan’s rings read, and the lead says whose year it is', () => {
    const lead = (answer: ModelAnswer, future: 'steady' | 'rough' = 'steady') => guard(chart(laneFor(answer, 'styled'), future, true)).lead

    it('dateguardrails as shipped: the lane is the style’s own, at 2033, and the lead says so with the dashed line’s year; the table stays at 2035', () => {
      const answer = STYLED_WORKING.sooner.answer
      const run = tableRunFor(answer)
      if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no lane')
      expect(run.meta.stopYear).toBe(2035)
      expect(run.rule.meta).toMatchObject({ stopYear: 2033, route: 'dated', track: 'full', yearFromStyle: true })
      expect(run.rule.meta.enteredStop, 'the headline year is the answer’s own: no reason it stops elsewhere').toBeUndefined()
      const steady = lead(answer)
      expect(steady.endsWith('Both charts start in 2033, your date with your Guardrails. The dashed line is your plan without Guardrails from that same year.')).toBe(true)
      expect(steady, 'never the date as entered').not.toContain('2035')
      // In the rough future 2033 meets history's 1973, the first year of its drop: said after the dashed line's sentence.
      expect(lead(answer, 'rough').endsWith(
        'Both charts start in 2033, your date with your Guardrails. The dashed line is your plan without Guardrails from that same year. In this rough market, these charts start by replaying 1973, the first year of the 1973–74 stock market drop.',
      )).toBe(true)
    })

    it('Floor and Ceiling’s one chart: the same words for one chart (datefloorceiling, 2034)', () => {
      const l = laneFor(STYLED_WORKING.soonerFloorCeiling.answer, 'datefloorceiling')
      const v = floorCeilingChart(chart(l, 'steady', true))!
      expect(v.lead.endsWith('This chart starts in 2034, your date with your Floor and Ceiling. The dashed line is your plan without Floor and Ceiling from that same year.')).toBe(true)
      expect(v.working).toBe(true)
    })

    it('no date with the style: the window’s last year, said for what it is; no note under the charts says it again', () => {
      for (const f of [STYLED_WORKING.noneWith, STYLED_WORKING.neither]) {
        const l = laneFor(f.answer, f.name)
        expect(l.meta, f.name).toMatchObject({ route: 'no-date', yearFromStyle: true })
        const year = l.meta.stopYear!
        expect(guard(chart(l, 'steady', true)).lead.endsWith(`Both charts start in ${year}, the last year B9 tries. B9 found no date with your Guardrails.`), f.name).toBe(true)
        const rows = readyOf(l.rows)
        const view = retirementDetailsView({
          ...analysisInput({ id: 'compared', title: 'Your plan', mid: 'your plan', rows: { kind: 'ready', rows: rows.steady, after: null, meta: rows.meta, updating: false, answerKey: rows.answerKey }, plan: true, rule: { settings: l.settings, rows: l.rows, lineEnds: l.lineEnds, oneTimeYears: l.oneTimeYears, medicalBlank: l.medicalBlank, roughRefused: false } }, null),
          working: true,
          chart: 'rule:compared',
        })
        if (view.kind !== 'guardrails') throw new Error(`[test setup] the view is ${view.kind}`)
        expect(view.spendNotes.join(' ') + view.checkNotes.join(' '), f.name).not.toContain('found no date in its window')
      }
    })

    it('on the essentials’ own date the style is not read: the lane is the table’s year and track, and the lead says that with the style the plan has no date (Probability’s ring reads the essentials too, S20)', () => {
      const answer = STYLED_ENTERED.essentials.answer
      const l = laneFor(answer, 'datemixed on Guardrails')
      expect(l.meta).toMatchObject({ track: 'floor', yearFromStyle: false })
      expect(l.enteredWhy, 'the headline reading’s own reason').toBe('essentials')
      const first = `Both charts start in ${l.meta.stopYear}, your date on the essentials alone. B9 found none with your Guardrails in the years it tries.`
      expect(lead(answer).endsWith(first)).toBe(true)
      // In the rough future history's sentence follows it, where it sat before.
      const rough = lead(answer, 'rough')
      expect(rough).toContain(`${first} In this rough market, `)
      for (const v of [lead(answer), rough]) expect(v, 'there the tab reads no date with the style').not.toMatch(/reads your date with|move to it/)
    })

    it('its style’s date not worked out: the lead says so at the date as entered and sends the reader to Probability for why, never that the tab reads a date with the style (dateguardrails, 2035)', () => {
      const answer = STYLED_ENTERED.dateFailed.answer
      const l = laneFor(answer, 'dateguardrails, its style’s date not read')
      expect(l.meta).toMatchObject({ stopYear: 2035, track: 'full', yearFromStyle: false })
      expect(l.enteredWhy, 'the headline reading’s own reason').toBe('unread')
      const first = 'Both charts start in 2035, your date with spending as entered. B9 didn’t work out your date with your Guardrails. Probability says why.'
      expect(lead(answer).endsWith(first)).toBe(true)
      expect(lead(answer, 'rough').endsWith(`${first} In this rough market, the 1973–74 stock market drop lands on 2033 and 2034, while you’re still working. These charts start after it.`)).toBe(true)
      for (const v of [lead(answer), lead(answer, 'rough')]) expect(v, 'there is no reading with the style to read').not.toMatch(/reads your date with|move to it/)
    })

    it('a lane at the date as entered whose reading gives no reason (an older answer’s rows under the veil) carries no lead: no reason is guessed', () => {
      const l = laneFor(STYLED_ENTERED.dateFailed.answer, 'dateguardrails, its style’s date not read')
      const v = guard({ ...chart(l, 'steady', true), enteredWhy: null })
      expect(v.lead).not.toMatch(/Both charts start in/)
    })

    it('the savings line is the style’s own stop year’s', () => {
      const l = laneFor(STYLED_WORKING.sooner.answer, 'dateguardrails')
      const v = guard(chart(l, 'rough', true))
      expect(v.metrics.some((m) => m.startsWith('In 2033, when you stop working, your savings are about $'))).toBe(true)
    })
  })
})

describe('U11’s H2: the rule chart’s run-out line names the year the plan runs to', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough'): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future, false, l.enteredWhy),
    lineEnds: l.lineEnds,
  })
  it('Guardrails’ pair: budgetguardrails with its IRA at $500,000 runs out in 2042 in the rough market; the plan runs to Alex’s age 91, in 2049', () => {
    const base = S.budgetguardrails!
    const draft: ScenarioDraft = { ...base, enteredAccounts: base.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 500_000 } : a)) }
    const l = laneFor(headlineAnswer(draft), 'budgetguardrails, IRA $500,000')
    // By hand from the household's fields: Alex is 68 in 2026 and lives to 91 (the lane's middle lifespans), so 2026 + 23.
    const alex = l.meta.people[0]!
    expect([l.meta.startCalendarYear, alex.currentAge, alex.lastAge], '[test setup] the household').toEqual([2026, 68, 91])
    // Both are living in 2042: Alex 68 + 16 = 84, Sam 70 + 16 = 86 ($479,000 to $513,000 run out that year: re-measured 2026-12-24, cash’s own return on the 2027 figures (ledger v33)).
    expect(guard(chart(l, 'rough')).metrics).toContain(
      'In the rough market, with Guardrails, the money ran out in 2042, at ages 84 and 86. That year is hatched on both charts. From then on the spending chart shows what each year still spends. The plan runs to Alex’s age 91, in 2049.',
    )
  })
  it('Floor and Ceiling: floorceiling with its account at $710,000 runs out in 2047 in the steady market; the plan runs to Sam’s age 91, in 2052', () => {
    const base = S.floorceiling!
    const draft: ScenarioDraft = { ...base, enteredAccounts: base.enteredAccounts.map((a) => ({ ...a, valueToday: 710_000 })) }
    const l = laneFor(headlineAnswer(draft), 'floorceiling, $710,000')
    // Sam is 65 in 2026 and lives to 91: 2026 + 26. $701,000 to $723,000 run out in 2047 (re-measured 2026-12-24, cash’s own return on the 2027 figures (ledger v33)).
    const sam = l.meta.people[1]!
    expect([l.meta.startCalendarYear, sam.currentAge, sam.lastAge], '[test setup] the household').toEqual([2026, 65, 91])
    const v = floorCeilingChart(chart(l, 'steady'))
    expect(v?.metrics).toContain(
      'In the steady market, with Floor and Ceiling, the money ran out in 2047, at Sam’s age 86. That year is hatched. From then on the chart shows what each year still spends. The two limits end there. The plan runs to Sam’s age 91, in 2052.',
    )
  })
  it('a run that ends in the plan’s last year names no later one (the fixture’s own rows: no clause where the run reaches the plan’s end)', () => {
    const last = META.people.reduce((m, p) => Math.max(m, p.lastAge - p.currentAge), 0)
    const rows = [ROW(0, { test: TEST(1) }), { ...ROW(last, { test: TEST(1) }), ranOut: true } as LedgerYearRow]
    const one = (v: number) => ({ steady: { fromYear: year(last), living: [v] }, rough: { fromYear: year(last), living: [v] } })
    const lane = { ...fixtureRows(rows), enteredLivingFromRuleRunOut: one(60_000), ruleLivingFromRunOut: one(30_000) }
    expect(guard(inputOf(GUARDRAILS, lane, 'rough')).metrics.find((m) => m.includes('money ran out in'))).toMatch(/ That year is hatched on both charts, and the spending chart shows what it spent\.$/)
    const fc = floorCeilingChart(inputOf(floorCeilingAtDefaults(), lane, 'rough'))!
    expect(fc.metrics.find((m) => m.includes('money ran out in'))).toMatch(/ That year is hatched, and the chart shows what it spent\.$/)
  })
})

// ── U11's fix round 1, part B (b9-105): the rule charts ─────────────────────────────────────────────────────────────
describe('U11’s part B: the rule charts', () => {
  const chart = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough'): RuleChartInput => ({
    ...inputOf(l.settings, readyOf(l.rows), future, false, l.enteredWhy),
    lineEnds: l.lineEnds,
  })
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const ranOutRow = (t: number, ry: Partial<LedgerRuleYear> = {}): LedgerYearRow => ({ ...ROW(t, ry), ranOut: true }) as LedgerYearRow

  describe('B1: where the rule’s own run ends before the plan as entered’s, the chart names the later year', () => {
    /** The verdict's household (engine-rule [1]): `budgetguardrails` at a typed 8%, the skip off, every account at 70%. */
    const b1 = (): ReturnType<typeof ruleLaneOf> => {
      const base = S.budgetguardrails!
      const scaled = base.enteredAccounts.map((a) => {
        const basis = (a as { basis?: number }).basis
        return { ...a, valueToday: Math.round(a.valueToday! * 0.7), ...(basis !== undefined ? { basis: Math.round(basis * 0.7) } : {}) }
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
      const said = 'With spending as entered, the money ran out in 2044, 3\u00a0years later than with Guardrails.'
      expect(v.metrics).toContain(said)
      // Right after the run-out line, which keeps the plan's last year (H2), so the two never say the same thing twice.
      const at = v.metrics.findIndex((m) => m.startsWith('In the steady market, with Guardrails, the money ran out in 2041'))
      expect(v.metrics[at]).toMatch(/ The plan runs to .*, in 20\d\d\.$/)
      expect(v.metrics[at + 1]).toBe(said)
    })

    it('the same year: said as the same year; a later year by one: “1 year later”; Floor and Ceiling the same family', () => {
      const out = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), ranOutRow(2)]
      // The rough market: on a steady one the rule never acts on, two run-outs in one year fold into one line (council G).
      const same = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), ...laneAfter(2, 2) }, 'rough'))
      expect(same.metrics).toContain(`With spending as entered, the money ran out in the same year, ${year(2)}.`)
      const one = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), ...laneAfter(2, 3) }, 'steady'))
      expect(one.metrics).toContain(`With spending as entered, the money ran out in ${year(3)}, 1\u00a0year later than with Guardrails.`)
      const fc = floorCeilingChart(inputOf(FC, { ...fixtureRows(out), ...laneAfter(2, 5) }, 'steady'))!
      expect(fc.metrics).toContain(`With spending as entered, the money ran out in ${year(5)}, 3\u00a0years later than with Floor and Ceiling.`)
      // The lane carries no fact: nothing is said (the lane saying the plan as entered lasts is the lost future's own
      // sentence, below).
      const { enteredRanOut: _none, ...lists } = laneAfter(2, null)
      const v = guard(inputOf(GUARDRAILS, { ...fixtureRows(out), ...lists }, 'steady'))
      expect(v.metrics.some((m) => m.startsWith('With spending as entered'))).toBe(false)
    })
  })

  describe('B2: the age sentence only where a later checked row records the line closed', () => {
    it('a line that ends because the checks end prints no age sentence; one a later check closes keeps it', () => {
      const ends = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), ROW(2, { events: RULE_EVENT.noRails, noRailsCause: 'no-steady-savings' })]
      const quiet = guard(inputOf(GUARDRAILS, fixtureRows(ends), 'steady'))
      expect(quiet.check.lines.find((l) => l.id === 'cut')!.points.map((p) => p.year)).toEqual([year(0), year(1)])
      expect([...quiet.checkNotes, quiet.check.description].some((n) => n.includes('line ends after'))).toBe(false)
      const closed = [...ends.slice(0, 2), ROW(2, { test: TEST(1, { cutOpen: false }) })]
      expect(guard(inputOf(GUARDRAILS, fixtureRows(closed), 'steady')).checkNotes).toContain('The cut line ends after ' + year(1) + '. These settings allow no cut from age\u00a080.')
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
      expect(v.checkNotes).toContain(`The cut line stops after ${year(0)} and comes back in ${year(3)}, and ends after ${year(3)}. These settings allow no cut from age\u00a080. Once one of you is on your own, B9 uses that person’s age.`)
    })
  })

  // U11 round 2's C2 (rule-charts [2]): the sentence keys on the line's RUNS. An edge is the age's where a checked row
  // records the move closed beside it (before a run's start, after its end, or between two runs); the clause wherever an
  // open year follows the first death's restart. The words are the verdict's.
  describe('C2: a line that starts late, or stops and comes back, around a first death says so', () => {
    const closed = (t: number) => ROW(t, { test: TEST(1, { cutOpen: false, raiseOpen: false }) })
    const clause = '. Once one of you is on your own, B9 uses that person’s age.'
    const linesOf = (rows: readonly LedgerYearRow[]) => {
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady'))
      return { v, cut: v.check.lines.find((l) => l.id === 'cut'), raise: v.check.lines.find((l) => l.id === 'raise') }
    }

    it('(a) closed until the restart, open after it, closed again: “starts in … and ends after …”, with the clause', () => {
      // Alex past 80 from the start; Sam's age read from the restart (year 2), under 80 for years 3 and 4.
      const { v, cut, raise } = linesOf([closed(0), closed(1), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) }), ROW(4, { test: TEST(1) }), closed(5)])
      expect(cut!.points.map((p) => p.year)).toEqual([year(3), year(4)])
      const s = `The cut line starts in ${year(3)} and ends after ${year(4)}. These settings allow no cut from age\u00a080${clause}`
      expect(cut!.more).toBe(s)
      expect(v.checkNotes).toContain(s)
      expect(raise!.more).toBe(`The raise line starts in ${year(3)} and ends after ${year(4)}. These settings allow no raise from age\u00a080${clause}`)
    })

    it('(a) open from the restart to the last drawn year: “starts in …”, with the clause', () => {
      const { cut } = linesOf([closed(0), closed(1), ROW(2, { events: RULE_EVENT.reset }), ROW(3, { test: TEST(1) }), ROW(4, { test: TEST(1) })])
      expect(cut!.more).toBe(`The cut line starts in ${year(3)}. These settings allow no cut from age\u00a080${clause}`)
    })

    it('(b) open, closed by the age, open again after the restart: “stops after … and comes back in …”, with the clause', () => {
      const { v, cut } = linesOf([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), closed(2), closed(3), ROW(4, { events: RULE_EVENT.reset }), ROW(5, { test: TEST(1) })])
      expect(cut!.points.map((p) => p.year)).toEqual([year(0), year(1), year(5)])
      const s = `The cut line stops after ${year(1)} and comes back in ${year(5)}. These settings allow no cut from age\u00a080${clause}`
      expect(cut!.more).toBe(s)
      expect(v.checkNotes).toContain(s)
    })

    it('a gap the checks’ own stop made (no closed row in it) is not the age’s, and a line open in every checked year says nothing', () => {
      const { cut } = linesOf([ROW(0, { test: TEST(1) }), ROW(1, { events: RULE_EVENT.noRails, noRailsCause: 'no-entered-dollars' }), ROW(2, { test: TEST(1) }), closed(3)])
      expect(cut!.more).toBe(`The cut line ends after ${year(2)}. These settings allow no cut from age\u00a080.`)
      expect(linesOf([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) })]).cut!.more).toBe('')
    })
  })

  // U11 round 2's C3 (rule-charts [3]): a first death on or after the year the plan as entered runs out gets no "B9 starts
  // Guardrails again": the rule makes no check from that run-out year on, and the restart year speaks the run-out sentence.
  describe('C3: a restart on or after the plan-as-entered run-out speaks the run-out sentence, never “B9 starts Guardrails again”', () => {
    const out = (t: number, extra = 0) => ROW(t, { events: RULE_EVENT.noRails | extra, noRailsCause: 'ran-out-as-entered' })

    it('the restart a year after the run-out (budgetguardrails rough at 90%: run-out 2042, first death 2043)', () => {
      const rows = [ROW(0, { test: TEST(1) }), out(1), ROW(2, { events: RULE_EVENT.reset }), out(3)]
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough'))
      const s = slots.rdRuleNoRails('ran-out-as-entered', [year(1), year(3)])
      expect(s.startsWith(`From ${year(1)} Guardrails makes no check`)).toBe(true)
      expect(v.checkNotes.join(' ')).not.toContain('starts Guardrails again')
      expect(v.check.description).not.toContain('starts Guardrails again')
      expect(v.checkNotes).toContain(s)
      expect(v.check.blanks.map((b) => b.point)).toEqual([1, 2, 3].map((t) => slots.rdRuleBlankPoint(slots.rdRuleAt('Year', year(t), year(t)), s)))
      expect(ruleCompletenessGaps(fixtureRows(rows).meta, rows, [rows])).toEqual([])
    })

    it('the restart in the run-out year itself (94% and 96%: both 2043)', () => {
      const rows = [ROW(0, { test: TEST(1) }), out(1, RULE_EVENT.reset), out(2)]
      const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough'))
      expect(v.checkNotes.join(' ')).not.toContain('starts Guardrails again')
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
      const notes = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'steady')).checkNotes.filter((n) => n.includes('was due but changed nothing'))
      expect(notes).toEqual([`In ${year(1)} and ${year(2)} a cut was due but changed nothing. Your income already paid the next year’s spending with Guardrails, so B9 held the cut back.`])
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
        rows: { kind: 'ready', rows: readyOf(l.rows).steady, after: null, meta: l.meta, updating: false, answerKey: l.answerKey },
        plan: true,
        rule: { settings, oneTimeYears: [], medicalBlank: false, roughRefused: false, rows },
      }
      return retirementDetailsView({ ...analysisInput(side, null), chart: 'rule:compared' })
    }
    it('Guardrails and Floor and Ceiling: the run-out year, the plan’s last year and the plan as entered', () => {
      for (const s of [GUARDRAILS, FC]) {
        const v = viewOf(s)
        expect(v.kind, s.style).toBe('words')
        // Alex is 68 in 2026 and lives to 91: the plan runs to 2049 (2026 + 23).
        expect(v.kind === 'words' && v.words, s.style).toBe(
          `In the steady market, with ${s.style === 'guardrails' ? 'Guardrails' : 'Floor and Ceiling'}, the money ran out in ${year(0)} on your plan. The years shown stop there. The plan runs to Alex’s age 91, in 2049. With spending as entered, the money ran out in the same year, ${year(0)}.`,
        )
      }
    })
  })

  it('B4: Floor and Ceiling after the plan as entered runs out says why spending stops moving', () => {
    const rows = [ROW(0, {}), ROW(1, {}), ROW(2, { ranOutAsEntered: true }), ROW(3, { ranOutAsEntered: true })]
    const v = floorCeilingChart(inputOf(FC, fixtureRows(rows), 'rough'))!
    const s = `After ${year(2)} B9 has no steady market to compare with. So your spending keeps its last share of spending as entered.`
    expect(v.notes).toContain(s)
    expect(v.spend.description).toContain(s)
    expect(floorCeilingChart(inputOf(FC, fixtureRows(rows.slice(0, 2)), 'rough'))!.notes.some((n) => n.includes('no steady market to compare with'))).toBe(false)
    // The rule's own money runs out later: the share is kept until then (the whole-file review, 2026-12-16).
    const until = floorCeilingChart(inputOf(FC, { ...fixtureRows([...rows, ranOutRow(4)]), ...laneAfter(4, 2) }, 'rough'))!.notes
    expect(until).toContain(`${s.slice(0, -1)}, until your money runs out in ${year(4)}.`)
    expect(until.find((n) => n.startsWith(`From ${year(2)} the dashed line`))).toMatch(
      new RegExp(`\\(the round mark\\)\\. The two limits, and the share B9 keeps, still go by spending as entered\\. They end in ${year(4)}, when your money runs out with Floor and Ceiling\\.$`),
    )
    // No funded year follows that record (the rule out the year after): the rule keeps nothing, and neither note says it does.
    const none = floorCeilingChart(inputOf(FC, { ...fixtureRows([...rows.slice(0, 3), ranOutRow(3)]), ...laneAfter(3, 2) }, 'rough'))!
    expect(JSON.stringify([none.notes, none.spend.description])).not.toMatch(/keeps its last share|the share B9 keeps/)
    expect(none.notes.find((n) => n.startsWith(`From ${year(2)} the dashed line`))).toMatch(new RegExp(` The two limits still go by spending as entered\\. They end in ${year(3)}, when your money runs out with Floor and Ceiling\\.$`))
    // The rule out first, or in the same year: both have ended, so the note says nothing of them.
    for (const entered of [3, 4]) {
      const ended = floorCeilingChart(inputOf(FC, { ...fixtureRows([ROW(0, {}), ROW(1, {}), ROW(2, {}), ranOutRow(3)]), ...laneAfter(3, entered) }, 'rough'))!
      expect(ended.notes.find((n) => n.startsWith(`From ${year(entered)} the dashed line`)), String(entered)).toMatch(/\(the round mark\)\.$/)
    }
  })

  describe('B5: the key figure’s one-year form; a checked year with no living figure throws, never prints $0', () => {
    it('one drawn year reads “in YEAR”, never “from YEAR to YEAR”', () => {
      const v = guard(inputOf(GUARDRAILS, fixtureRows([ROW(0, { test: TEST(1) })]), 'steady'))
      expect(v.metrics[0]).toBe(`In this future, with Guardrails, your spending is about $60,000 in ${year(0)}. Spending as entered is about $60,000 that year.`)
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
      expect(v.spendNotes).toContain(`Guardrails cut spending after ${year(1)}. Each cut lowers the next year’s spending by up to 12.5%.`)
      expect(v.checkNotes.find((n) => n.includes('no raise came'))).toContain('until you draw under 4.4% of your savings in a year. That is 87.5% of the 5% your plan drew')
    })
    it('a typed start: the share as typed; the lines are the settings at the box’s grain, never “about” (the engine never scales a line)', () => {
      // The engine writes cutLine = 1 + the cut trigger and raiseLine = 1 − the raise trigger on every start (round 2's
      // rule-charts [1]); a typed start scales only the bars (x = 5.246 ÷ 5 = 1.0492 on budgetguardrails at a typed 5%).
      // Triggers 12.5% and 17.5%: the lines 112.5% and 82.5% by hand; the level line 82.5% of 4.25% = 3.50625%.
      const fine: GuardrailsSettings = { ...GUARDRAILS, cutTriggerShare: 0.125, raiseTriggerShare: 0.175, startingRate: 0.0425 }
      const lines = { cutLine: 1.125, raiseLine: 0.825 }
      const rows = [ROW(0, { test: TEST(1.0492, lines), watchedRate: 0.06 }), ROW(1, { test: TEST(0.8, { ...lines, raiseBlockedByLevel: true, levelLine: 0.0350625 }), watchedRate: 0.05 })]
      const v = guard(inputOf(fine, fixtureRows(rows), 'steady'))
      expect(v.lead).toContain('You entered a starting share of 4.25%.')
      expect(v.check.lines.map((l) => l.name)).toEqual(['Cut line: a cut is due above 112.5%', 'Raise line: a raise can come below 82.5%'])
      expect(v.checkNotes.find((n) => n.includes('no raise came'))).toContain('the 4.25% you entered as the starting share')
      // The same rows on a worked-out start name the same lines.
      expect(guard(inputOf({ ...fine, startingRate: 'calculated' }, fixtureRows(rows), 'steady')).check.lines.map((l) => l.name)).toEqual(v.check.lines.map((l) => l.name))
    })
    it('Floor and Ceiling: the limits’ names', () => {
      const v = floorCeilingChart(inputOf({ ...FC, lowerShare: 0.125, upperShare: 0.175 }, fixtureRows(FIXTURE), 'steady'))!
      expect(v.spend.lines.map((l) => l.name).slice(1)).toEqual(['Lower limit: 87.5% of spending as entered that year', 'Upper limit: 117.5% of spending as entered that year'])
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
      const plain: RunSide['rows'] = { kind: 'ready', rows: rows.steady, after: null, meta: rows.meta, updating: false, answerKey: rows.answerKey }
      const whatIf: RunSide = { id: 'alternative', title: 'New what-if', mid: 'new what-if', rows: plain, rule: { settings: l.settings, oneTimeYears: [], medicalBlank: false, roughRefused: false, rows: l.rows } }
      const plan: RunSide = { id: 'compared', title: 'Your plan', mid: 'your plan', rows: plain, plan: true }
      for (const future of ['steady', 'rough'] as const) {
        const v = retirementDetailsView({ ...analysisInput(plan, whatIf), future, chart: 'rule:alternative' })
        if (v.kind !== 'guardrails') throw new Error(`[test setup] the view is ${v.kind}`)
        const said = [...v.checkNotes, ...v.metrics]
        // The odds pointer names the side in both futures; on the steady market the lead names it too.
        expect(v.metrics.at(-1), future).toBe(slots.rdRuleOddsPointer(copy.probabilityRuleSelfWhatIf))
        if (future === 'steady') expect(v.lead.startsWith(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfWhatIf, copy.spendStyleGuardrails, true))).toBe(true)
        expect(JSON.stringify([said, v.lead]), future).not.toContain(copy.probabilityRuleSelfPlan)
      }
    })
  })
})

describe('a lost future: the rule’s own run runs out and the plan as entered lasts (the register’s Tier 0 entry, b9-106)', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const out = (t: number, ry: Partial<LedgerRuleYear> = {}): LedgerYearRow => ({ ...ROW(t, ry), ranOut: true }) as LedgerYearRow
  /** The rule's run-out line for the fixture's run-out year, and the sentence right after it. */
  const afterRunOut = (metrics: readonly string[], ranOutYear: number): string | undefined => {
    // The run-out line names the rule since b9-106's follow-up (Guardrails' pair, Floor and Ceiling's one chart).
    const at = metrics.findIndex((m) => /^In the steady market, with (Guardrails|Floor and Ceiling), the money ran out in (\d+)/.exec(m)?.[2] === String(ranOutYear))
    expect(at, '[test setup] the run-out line').toBeGreaterThanOrEqual(0)
    return metrics[at + 1]
  }
  const LASTS = laneAfter(3, null)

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
    expect(afterRunOut(g.metrics, year(3))).toBe('With spending as entered, your money lasts in this future. With Guardrails, it ran out, after your spending rose above what you entered.')
    const fcRows = [ROW(0, { livingTaken: 60_000 }), ROW(1, { livingTaken: 60_000 + 6_000 }), out(2)]
    const fc = floorCeilingChart(inputOf(FC, { ...fixtureRows(fcRows), ...laneAfter(2, null) }, 'steady'))!
    expect(afterRunOut(fc.metrics, year(2))).toBe('With spending as entered, your money lasts in this future. With Floor and Ceiling, it ran out, after your spending rose above what you entered.')
    // A what-if side prints the same words: like the family's other forms, the sentence names the spending entered, never the side.
    const whatIf = guard({ ...inputOf(GUARDRAILS, { ...fixtureRows(rows), ...LASTS }, 'steady'), self: copy.probabilityRuleSelfWhatIf })
    expect(afterRunOut(whatIf.metrics, year(3))).toBe('With spending as entered, your money lasts in this future. With Guardrails, it ran out, after your spending rose above what you entered.')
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
    expect(afterRunOut(g.metrics, year(3))).toBe('With spending as entered, your money lasts in this future. With Guardrails, it ran out.')
    // A cent above (year 1 at $60,000.01) is a year above: the clause comes back, so the test above is not vacuous.
    const cent = rows.map((r) => (r.t === 1 ? ROW(1, { test: TEST(1), livingTaken: 60_000.01 }) : r))
    expect(afterRunOut(guard(inputOf(GUARDRAILS, { ...fixtureRows(cent), ...LASTS }, 'steady')).metrics, year(3))).toMatch(/, after your spending rose above what you entered\.$/)
  })

  it('no fact on the lane: no sentence (never read from a missing row marker)', () => {
    const rows = [ROW(0, { test: TEST(1), livingTaken: 60_000 + 6_000 }), out(1)]
    for (const enteredRanOut of [undefined, { steady: undefined, rough: undefined }]) {
      const { enteredRanOut: _none, ...lists } = laneAfter(1, null)
      const g = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...lists, ...(enteredRanOut === undefined ? {} : { enteredRanOut }) }, 'steady'))
      const said = JSON.stringify(g.metrics)
      expect(said, JSON.stringify(enteredRanOut)).not.toContain('With spending as entered')
      // Nor totals that stop at the run-out (the key figure's council, 2026-12-16).
      expect(said, JSON.stringify(enteredRanOut)).not.toContain('adds up to about')
      expect(said, JSON.stringify(enteredRanOut)).not.toContain('Spending as entered is about')
    }
  })

  it('the engine’s own household: budgetguardrails with a typed 8% starting share, steady market: the rule runs out in 2043, the plan as entered lasts', () => {
    const base = S.budgetguardrails!
    const draft = { ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(draft), 'budgetguardrails typed 8%')
    const rows = readyOf(l.rows)
    expect([START + rows.steady.at(-1)!.t, rows.steady.at(-1)!.ranOut, rows.enteredRanOut?.steady], '[test setup] the household').toEqual([2043, true, null])
    const v = guard({ ...inputOf(l.settings, rows, 'steady'), lineEnds: l.lineEnds })
    // The raises, read from the rows' own flags (the counts line), apart from the living figures the clause reads.
    expect(v.metrics).toContain(slots.rdRuleCounts(0, 3, 0))
    expect(afterRunOut(v.metrics, 2043)).toBe('With spending as entered, your money lasts in this future. With Guardrails, it ran out, after your spending rose above what you entered.')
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
  const lostLane = (later?: Later, ruleLater?: Later, left = 162_267) => ({
    ...fixtureRows(rows),
    enteredRanOut: { steady: null, rough: null },
    enteredSavingsLeft: { steady: left, rough: left },
    ...(later === undefined ? {} : { enteredLivingFromRuleRunOut: { steady: later, rough: later } }),
    ...(ruleLater === undefined ? {} : { ruleLivingFromRunOut: { steady: ruleLater, rough: ruleLater } }),
  })
  const total = (v: { readonly metrics: readonly string[] }) => v.metrics.find((m) => m.startsWith('In this future, with '))!
  /** The close's own line, right after the key figure (the key figure's council, 2026-12-16). */
  const close = (v: { readonly metrics: readonly string[] }) => {
    const at = v.metrics.indexOf(total(v))
    expect(v.metrics[at + 1], 'the two totals follow as their own line').toMatch(/^In all, your spending from /)
    return v.metrics[at + 1]!
  }
  // The source sentences, word for word in every multi-year form (the after-run-out plan's U7: the rule's later years are
  // income less tax, premiums, the held medical and the loans, never named "what your other income pays").
  const SOURCE = 'After that, it comes from your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases.'
  // The engine's own household's line (`budgetguardrails` with $842,000 in its IRA, at a typed 8%, steady; its test below):
  // drawn $1,307,862.40 taken and $1,013,200 entered; later $103,512.87 with the rule and 7 × $51,500 = $360,500 as entered;
  // in all $1,411,375.27 and $1,373,700. On $1,000 the parts don't add: 1,308,000 + 104,000 = 1,412,000, the total 1,411,000.
  // So the block's step is $100: 1,307,900 + 103,500 = 1,411,400, the total printed 1,411,400; 1,013,200 + 360,500 =
  // 1,373,700, the total printed 1,373,700.
  const PLANTED_TOTAL =
    'In this future, with Guardrails, your spending adds up to about $1,307,900 from 2026 to 2042. Spending as entered adds up to about $1,013,200 over the same years. With Guardrails, the money ran out in 2043. From 2043 to 2049 your spending comes to about $103,500 with Guardrails and about $360,500 as entered. With Guardrails, that comes partly from the last of your savings in 2043. After that, it comes from your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases. With Guardrails, 2049 spends about $5,900. Your plan asks for $51,500 for one of you.'
  // The close: the two totals never without both sides' savings (four of six cold readers took the bare pair as Guardrails
  // winning). As entered the plan ends 2049 with $183,085.10, its table's own closing balance: on the line's $100, 183,100.
  const PLANTED_CLOSE =
    'In all, your spending from 2026 to 2049 is about $1,411,400 with Guardrails and about $1,373,700 as entered. With Guardrails, the money ran out in 2043. With spending as entered, about $183,100 of savings is left at the end, before any tax owed on it.'

  it('the key figure says what each side’s later years add up to over the same years, and both totals over the whole run, from the lane’s own figures', () => {
    // Years 3 to 5 as entered: $60,000 + $55,000 + $55,000 = $170,000. With the rule, the lane's own later years:
    // $41,250.40 + $20,100.30 + $19,900.20 = $81,250.90. In all: the rule $190,000 + $81,250.90 = $271,250.90; as entered
    // $180,000 + $170,000 = $350,000. One grain, $1,000 ($81,250.90's own step): 190,000 + 81,000 = 271,000, the total
    // printed 271,000; 180,000 + 170,000 = 350,000.
    const g = guard(inputOf(GUARDRAILS, lostLane({ fromYear: year(3), living: [60_000, 55_000, 55_000] }, { fromYear: year(3), living: [41_250.4, 20_100.3, 19_900.2] }), 'steady'))
    expect(total(g)).toBe(
      `In this future, with Guardrails, your spending adds up to about $190,000 from ${year(0)} to ${year(2)}. Spending as entered adds up to about $180,000 over the same years. With Guardrails, the money ran out in ${year(3)}. From ${year(3)} to ${year(5)} your spending comes to about $81,000 with Guardrails and about $170,000 as entered. With Guardrails, that comes partly from the last of your savings in ${year(3)}. ${SOURCE} With Guardrails, ${year(5)} spends about $20,000. Your plan asks for $55,000.`,
    )
    // $19,900.20 on its own $1,000 step is 20,000 (above). The savings left, $162,267, on the line's $1,000.
    expect(close(g)).toBe(
      `In all, your spending from ${year(0)} to ${year(5)} is about $271,000 with Guardrails and about $350,000 as entered. With Guardrails, the money ran out in ${year(3)}. With spending as entered, about $162,000 of savings is left at the end, before any tax owed on it.`,
    )
    // One later year: its own form, that year's figure. $190,000 + $30,400 = $220,400, on $1,000 220,000 = 190,000 +
    // 30,000; $180,000 + $55,000 = $235,000.
    const one = guard(inputOf(GUARDRAILS, lostLane({ fromYear: year(3), living: [55_000] }, { fromYear: year(3), living: [30_400] }), 'steady'))
    expect(total(one).endsWith(` In ${year(3)}, the plan’s last year, spending as entered is about $55,000. With Guardrails, the money ran out that year, and your spending is about $30,000. Part of that is the last of your savings.`)).toBe(true)
    expect(close(one)).toBe(
      `In all, your spending from ${year(0)} to ${year(3)} is about $220,000 with Guardrails and about $235,000 as entered. With Guardrails, the money ran out in ${year(3)}. With spending as entered, about $162,000 of savings is left at the end, before any tax owed on it.`,
    )
    // Floor and Ceiling's line the same: drawn $60,000 + $70,000 = $130,000 taken, $120,000 entered; later $45,000 +
    // $30,000 = $75,000 with the rule, $120,000 as entered; in all $205,000 and $240,000.
    const fcRows = [ROW(0, { livingTaken: 60_000 }), ROW(1, { livingTaken: 60_000 + 10_000 }), out(2)]
    const fc = floorCeilingChart(
      inputOf(
        FC,
        {
          ...fixtureRows(fcRows),
          rough: null,
          enteredRanOut: { steady: null, rough: null },
          enteredLivingFromRuleRunOut: { steady: { fromYear: year(2), living: [60_000, 60_000] }, rough: undefined },
          ruleLivingFromRunOut: { steady: { fromYear: year(2), living: [45_000, 30_000] }, rough: undefined },
          enteredSavingsLeft: { steady: 80_000, rough: undefined },
        },
        'steady',
      ),
    )!
    expect(total(fc).endsWith(` With Floor and Ceiling, the money ran out in ${year(2)}. From ${year(2)} to ${year(3)} your spending comes to about $75,000 with Floor and Ceiling and about $120,000 as entered. With Floor and Ceiling, that comes partly from the last of your savings in ${year(2)}. ${SOURCE} With Floor and Ceiling, ${year(3)} spends about $30,000. Your plan asks for $60,000.`)).toBe(true)
    expect(close(fc)).toBe(
      `In all, your spending from ${year(0)} to ${year(3)} is about $205,000 with Floor and Ceiling and about $240,000 as entered. With Floor and Ceiling, the money ran out in ${year(2)}. With spending as entered, about $80,000 of savings is left at the end, before any tax owed on it.`,
    )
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
          rough: null,
          enteredRanOut: { steady: null, rough: null },
          enteredLivingFromRuleRunOut: { steady: { fromYear: year(3), living: [55_000, 55_000] }, rough: undefined },
          ruleLivingFromRunOut: { steady: { fromYear: year(3), living: [43_219.11, 43_000] }, rough: undefined },
          enteredSavingsLeft: { steady: 162_267, rough: undefined },
        },
        'steady',
      ),
    )
    expect(total(g)).toBe(
      `In this future, with Guardrails, your spending adds up to about $190,440 from ${year(0)} to ${year(2)}. Spending as entered adds up to about $180,000 over the same years. With Guardrails, the money ran out in ${year(3)}. From ${year(3)} to ${year(4)} your spending comes to about $86,220 with Guardrails and about $110,000 as entered. With Guardrails, that comes partly from the last of your savings in ${year(3)}. ${SOURCE} With Guardrails, ${year(4)} spends about $43,000. Your plan asks for $55,000.`,
    )
    // The savings left on the same $10: $162,267 is 162,270.
    expect(close(g)).toBe(
      `In all, your spending from ${year(0)} to ${year(4)} is about $276,660 with Guardrails and about $290,000 as entered. With Guardrails, the money ran out in ${year(3)}. With spending as entered, about $162,270 of savings is left at the end, before any tax owed on it.`,
    )
  })

  it('a rule that ran out with a later list missing, starting in another year or over other years, or with no savings figure, is a defect, thrown, never totals that stop at the run-out or close without the savings', () => {
    const entered = { fromYear: year(3), living: [60_000, 55_000, 55_000] }
    const ruled = { fromYear: year(3), living: [40_000, 20_000, 20_000] }
    const draw = (rows: Extract<RuleRows, { kind: 'ready' }>) => () => guard(inputOf(GUARDRAILS, rows, 'steady'))
    expect(draw(lostLane(entered, ruled)), '[test setup] the whole lane draws').not.toThrow()
    expect(draw(lostLane())).toThrow(/later years/)
    expect(draw(lostLane(undefined, ruled))).toThrow(/later years/)
    expect(draw(lostLane(entered))).toThrow(/later years/)
    expect(draw(lostLane({ fromYear: year(4), living: [55_000] }, { fromYear: year(4), living: [30_400] }))).toThrow(/later years/)
    expect(draw(lostLane(entered, { fromYear: year(4), living: [20_000, 20_000] }))).toThrow(/later years/)
    expect(draw(lostLane(entered, { fromYear: year(3), living: [20_000, 20_000] }))).toThrow(/later years/)
    const { enteredSavingsLeft: _gone, ...noLeft } = lostLane(entered, ruled)
    expect(draw(noLeft)).toThrow(/no savings left/)
    // The plan as entered ran out too: what it paid must be there and reach the plan's last year, with the rule out or not.
    const { enteredLivingPaid: paid, ...noPaid } = laneAfter(3, 4)
    expect(draw({ ...fixtureRows(rows), ...noPaid })).toThrow(/the plan as entered paid for/)
    expect(draw({ ...fixtureRows(rows), ...noPaid, enteredLivingPaid: { steady: { ...paid!.steady!, living: paid!.steady!.living.slice(0, -1) }, rough: undefined } })).toThrow(/the plan as entered paid for/)
    expect(draw({ ...fixtureRows(rows.slice(0, 3)), enteredRanOut: noPaid.enteredRanOut })).toThrow(/the plan as entered paid for/)
  })

  it('the savings left never print as $0: under $10,000 on their own $100, and "less than $100" only where that is so', () => {
    const entered = { fromYear: year(3), living: [60_000, 55_000, 55_000] }
    const ruled = { fromYear: year(3), living: [41_250.4, 20_100.3, 19_900.2] }
    const left = (v: number) => / With spending as entered, (.*) of savings is left /.exec(close(guard(inputOf(GUARDRAILS, lostLane(entered, ruled, v), 'steady'))))?.[1]
    expect([162_267, 620, 412, 60, 40, 0].map(left)).toEqual(['about $162,000', 'about $600', 'about $400', 'about $100', 'less than $100', 'less than $100'])
  })

  it('a few dollars in the plan’s last year say less than $100; a last year that leaves nothing to spend has its own sentence with why, never bills paid', () => {
    const entered = { fromYear: year(3), living: [60_000, 55_000] }
    const last = (v: number) => total(guard(inputOf(GUARDRAILS, lostLane(entered, { fromYear: year(3), living: [41_000, v] }), 'steady'))).split(SOURCE)[1]
    expect([11_770, 320, 30].map(last)).toEqual([` With Guardrails, ${year(4)} spends about $12,000. Your plan asks for $55,000.`, ` With Guardrails, ${year(4)} spends about $300. Your plan asks for $55,000.`, ` With Guardrails, ${year(4)} spends less than $100. Your plan asks for $55,000.`])
    expect(last(0)).toBe(
      ` With Guardrails, nothing is left to spend in ${year(4)}. Your plan asks for $55,000. In a year that leaves nothing, the bills take all your other income. B9 doesn’t work out what goes unpaid.`,
    )
  })

  it('both last: the two sums over the drawn years alone, the pair’s old words', () => {
    const lasting = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows.slice(0, 3)), enteredRanOut: { steady: null, rough: null } }, 'steady'))
    expect(total(lasting)).toBe(`In this future, with Guardrails, your spending adds up to about $190,000 from ${year(0)} to ${year(2)}. Spending as entered adds up to about $180,000 over the same years.`)
    expect(lasting.metrics.some((m) => m.startsWith('In all, your spending from'))).toBe(false)
  })

  it('the run-out line names the rule: the Guardrails pair’s own slot, and Floor and Ceiling’s own slot; the plain charts’ line keeps its words', () => {
    const g = guard(inputOf(GUARDRAILS, { ...fixtureRows(rows), ...laneAfter(3, null) }, 'steady'))
    expect(g.metrics.some((m) => m.startsWith(`In the steady market, with Guardrails, the money ran out in ${year(3)}, at `) && m.includes(' That year is hatched on both charts. From then on'))).toBe(true)
    const fcRows = [ROW(0, { livingTaken: 60_000 }), out(1)]
    const fc = floorCeilingChart(inputOf(FC, { ...fixtureRows(fcRows), ...laneAfter(1, null) }, 'steady'))!
    expect(fc.metrics.some((m) => m.startsWith(`In the steady market, with Floor and Ceiling, the money ran out in ${year(1)}, at `) && m.includes(' That year is hatched. From then on the chart shows what each year still spends. The two limits end there. '))).toBe(true)
    // The plain charts' slot, byte for byte as before.
    expect(slots.rdShortRanOut(2047, 'Sam’s age 86', 'steady', { ages: 'Sam’s age 91', year: 2052 })).toBe(
      'In the steady market the money ran out in 2047, at Sam’s age 86. That year is hatched, with no figure, and the chart ends there. The plan runs to Sam’s age 91, in 2052.',
    )
  })

  it('the engine’s own household: budgetguardrails with $842,000 in its IRA, at a typed 8%, steady: from 2043 to 2049 the spending you entered is $360,500 and the rule’s own later years $103,512.87', () => {
    const base = BG_842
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
    // With the rule, to the dollar: $62,460 in 2043, the run-out year, partly from the last savings. By hand: $912,000, less
    // each year's draw, at 1.023067 a year (0.5615 stocks, 0.3423 bonds, 0.0962 cash) opens 2043 with $62,814.92. Add
    // Alex's $24,639.60. Take $8,429.04 of federal tax ($57,994 out of the IRA and 85% of the benefit, less the $17,459
    // deduction, 2027's printed $18,700 in 2026's dollars, shrunk 0.28% a year), $8,376.16 of medical, $4,296.61 of extras and $3,893.18 of Part B: $62,459.52.
    // The years after it by hand. Alex's benefit is $24,639.60 ($2,053.30 a month: $2,000 and four months' credit).
    // Less the $6,000 of medical, up 1.7% a year over prices to 2035, then 2.3%: $8,568.81 in 2044, $9,600.61 in 2049.
    // Less the Medicare extras, $2,927.88 in 2026 (12 × $243.99). Their supplement part, $205, grows at the same rates.
    // Their drug-plan part, $38.99, follows the printed premiums to 2035 ($77.81), then 1.7%: $4,390.26, then $4,890.43.
    // Less that year's Part B premium: 12 × $360.60 ÷ 1.0241^9 = $3,492.41 in 2035, and 1.038 ÷ 1.024 more each year.
    // That is $3,946.41 in 2044 and $4,223.66 in 2049. So 2044 leaves $7,734.12 and 2049 $5,924.90; the seven add up to $103,512.87.
    expect(ruleLater!.living.map((v) => Math.round(v))).toEqual([62_460, 7_734, 7_387, 7_033, 6_672, 6_302, 5_925])
    expect(62_460 + 7_734 + 7_387 + 7_033 + 6_672 + 6_302 + 5_925, '[test setup] the hand sum').toBe(103_513)
    expect(ruleLater!.living.reduce((a, v) => a + v, 0)).toBeCloseTo(103_512.87, 2)
    // Every year at or below the rule's last ask: the run-out row's own ask, 1.3310 × $51,500 = $68,546.50 (U5).
    expect(runOut.ruleYear!.livingTaken).toBeCloseTo(1.331 * 51_500, 2)
    for (const v of ruleLater!.living) expect(v).toBeLessThanOrEqual(runOut.ruleYear!.livingTaken!)
    const v = guard({ ...inputOf(l.settings, r, 'steady'), lineEnds: l.lineEnds })
    // The drawn years' own sums, the rows' fields: 2026 to 2042, $1,307,862.40 taken and $1,013,200 entered.
    const drawnRows = r.steady.filter((x) => x.t < runOut.t)
    expect([drawnRows.length, START + drawnRows[0]!.t], '[test setup] the drawn years').toEqual([17, 2026])
    expect(drawnRows.reduce((a, x) => a + x.ruleYear!.livingTaken!, 0), '[test setup] taken').toBeCloseTo(1_307_862.4, 2)
    expect(drawnRows.reduce((a, x) => a + x.ruleYear!.livingEntered!, 0), '[test setup] entered').toBe(1_013_200)
    expect(total(v)).toBe(PLANTED_TOTAL)
    expect(r.enteredSavingsLeft?.steady, 'the entered pass’s own end, $183,085.10').toBeCloseTo(183_085.1, 2)
    expect(close(v)).toBe(PLANTED_CLOSE)
  })
})

describe('a future where the plan as entered runs out (the key figure’s council, 2026-12-16): both sides in dollars paid, over the same years to the plan’s last', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  // Three drawn years taken at $60,000, $60,000 and $70,000 ($190,000); the rule runs out in year 3.
  const drawn = [ROW(0, { test: TEST(1), livingTaken: 60_000 }), ROW(1, { test: TEST(0.75), events: RULE_EVENT.raise, livingTaken: 60_000 }), ROW(2, { test: TEST(1), livingTaken: 70_000 })]
  const out = (t: number): LedgerYearRow => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
  const key = (v: { readonly metrics: readonly string[] }) => v.metrics.filter((m) => m.startsWith('In this future, with ') || m.startsWith('In all, your spending from'))
  const SOURCE = 'After your money runs out, your spending comes from your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases'
  const both = <T,>(v: T) => ({ steady: v, rough: v })
  const oneYear = { enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: [60_000] }), ruleLivingFromRunOut: both({ fromYear: year(3), living: [30_000] }) }

  it('both run out, the plan as entered later: one line, the whole run, then the years from the rule’s run-out on, then the plan’s last year', () => {
    // The rule out in year 3, the plan as entered in year 4, the plan's last year 6. With the rule: $190,000 + $30,000 + 3 ×
    // $10,000 = $250,000, of it $60,000 from year 3. As entered it paid 4 × $60,000 + $25,000 + 2 × $10,000 = $285,000, of it
    // $60,000 + $25,000 + $20,000 = $105,000 from year 3 (it asked for 7 × $60,000 = $420,000, never printed).
    const v = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, 4) }, 'steady'))
    expect(key(v)).toEqual([
      `In this future, with Guardrails, your spending adds up to about $250,000 from ${year(0)} to ${year(6)}. With spending as entered, it is about $285,000 over the same years. With Guardrails, the money ran out in ${year(3)}. The years from ${year(3)} come to about $60,000 with Guardrails and about $105,000 as entered. ${SOURCE}. ${year(6)} spends about $10,000 either way. Your plan asks for $60,000.`,
    ])
    // Never the ask, and never the old pair that stopped at year 2.
    expect(JSON.stringify(v.metrics)).not.toMatch(/420,000|Spending as entered adds up to/)
  })

  it('the same year, and the plan as entered earlier: the same one form (Floor and Ceiling’s too)', () => {
    // Both out in year 3, the last year 5. Rule: $190,000 + $30,000 + $20,000 = $240,000, $50,000 from year 3. As entered:
    // $180,000 + $25,000 + $20,000 = $225,000, $45,000 from year 3.
    const same = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, 3) }, 'rough'))
    expect(key(same)).toEqual([
      `In this future, with Guardrails, your spending adds up to about $240,000 from ${year(0)} to ${year(5)}. With spending as entered, it is about $225,000 over the same years. With Guardrails, the money ran out in ${year(3)}. The years from ${year(3)} come to about $50,000 with Guardrails and about $45,000 as entered. ${SOURCE}. ${year(5)} spends about $10,000 either way. Your plan asks for $60,000.`,
    ])
    // As entered out in year 1: it paid $60,000 + $25,000 + 4 × $10,000 = $125,000, $30,000 of it from year 3.
    const fc = floorCeilingChart(inputOf(FC, { ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, 1) }, 'steady'))!
    expect(key(fc)).toEqual([
      `In this future, with Floor and Ceiling, your spending adds up to about $240,000 from ${year(0)} to ${year(5)}. With spending as entered, it is about $125,000 over the same years. With Floor and Ceiling, the money ran out in ${year(3)}. The years from ${year(3)} come to about $50,000 with Floor and Ceiling and about $30,000 as entered. ${SOURCE}. ${year(5)} spends about $10,000 either way. Your plan asks for $60,000.`,
    ])
  })

  it('the closing contrast sets what BOTH sides paid that last year beside what was entered (the U8 review): apart, each its own figure; a plan as entered that runs out in that very year, partly from its last savings; nothing on both, once', () => {
    // The rule out in year 3, the plan's last year 6. Year 6's own figures: the rule's $12,200 and $60,000 asked for.
    const lane = (enteredOut: number, paid: readonly number[], ruled = 12_200) => ({
      ...fixtureRows([...drawn, out(3)]),
      enteredRanOut: both(year(enteredOut)),
      enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: [60_000, 60_000, 60_000, 60_000] }),
      ruleLivingFromRunOut: both({ fromYear: year(3), living: [30_000, ruled, ruled, ruled] }),
      enteredLivingPaid: both({ fromYear: year(0), living: paid }),
    })
    const end = (rows: Parameters<typeof inputOf>[1]) => key(guard(inputOf(GUARDRAILS, rows, 'steady')))[0]!.split(`${SOURCE}. `)[1]
    // The plan as entered's run-out year, 4, paid less than its last: its one low, by name.
    expect(end(lane(4, [60_000, 60_000, 60_000, 60_000, 25_000, 34_100, 34_100]))).toBe(
      `${year(6)} spends about $12,000 with Guardrails and about $34,000 as entered. Your plan asks for $60,000. With spending as entered, the years before ${year(6)} spend as little as about $25,000.`,
    )
    // Apart by less than the line prints: one figure, once.
    expect(end(lane(4, [60_000, 60_000, 60_000, 60_000, 25_000, 12_300, 12_300]))).toBe(`${year(6)} spends about $12,000 either way. Your plan asks for $60,000.`)
    // Out in year 6 itself: that year's $25,000 is not other income alone.
    expect(end(lane(6, [60_000, 60_000, 60_000, 60_000, 60_000, 60_000, 25_000]))).toBe(
      `${year(6)} spends about $12,000 with Guardrails and about $25,000 as entered. As entered, part of that is the last of your savings. Your plan asks for $60,000.`,
    )
    // A last year that leaves nothing is never in the close as paid: both, then one side alone.
    const tail = (rows: Parameters<typeof inputOf>[1]) => key(guard(inputOf(GUARDRAILS, rows, 'steady')))[0]!.split(SOURCE)[1]
    const WHY = 'In a year that leaves nothing, the bills take all your other income. B9 doesn’t work out what goes unpaid.'
    expect(tail(lane(4, [60_000, 60_000, 60_000, 60_000, 25_000, 0, 0], 0))).toBe(
      `. Nothing is left to spend from ${year(4)} on with Guardrails and from ${year(5)} on as entered. In ${year(6)} your plan asks for $60,000. ${WHY}`,
    )
    expect(tail(lane(6, [60_000, 60_000, 60_000, 60_000, 60_000, 60_000, 25_000], 0))).toBe(
      `. ${year(6)} spends about $25,000 as entered. As entered, part of that is the last of your savings. Your plan asks for $60,000. With Guardrails, nothing is left to spend from ${year(4)} on. ${WHY}`,
    )
  })

  it('the rule out in the plan’s last year: one-year words and no figure for a year after it; where the money as entered had run out sooner, its later years’ source is still said', () => {
    // The last year is 3. Rule: $190,000 + $30,000 = $220,000. As entered out in year 1: $60,000 + $25,000 + 2 × $10,000 =
    // $105,000, $10,000 of it in year 3. Out in year 3 itself: $180,000 + $25,000 = $205,000.
    const lane = (enteredOut: number, living: readonly number[]) => ({ ...fixtureRows([...drawn, out(3)]), enteredRanOut: both(year(enteredOut)), ...oneYear, enteredLivingPaid: both({ fromYear: year(0), living }) })
    expect(key(guard(inputOf(GUARDRAILS, lane(1, [60_000, 25_000, 10_000, 10_000]), 'steady')))).toEqual([
      `In this future, with Guardrails, your spending adds up to about $220,000 from ${year(0)} to ${year(3)}. With spending as entered, it is about $105,000 over the same years. With Guardrails, the money ran out in ${year(3)}. That year comes to about $30,000 with Guardrails and about $10,000 as entered. With Guardrails, part of that is the last of your savings. ${SOURCE}.`,
    ])
    expect(key(guard(inputOf(GUARDRAILS, lane(3, [60_000, 60_000, 60_000, 25_000]), 'steady')))).toEqual([
      `In this future, with Guardrails, your spending adds up to about $220,000 from ${year(0)} to ${year(3)}. With spending as entered, it is about $205,000 over the same years. With Guardrails, the money ran out in ${year(3)}. That year comes to about $30,000 with Guardrails and about $25,000 as entered.`,
    ])
  })

  it('the rule lasts and the plan as entered runs out: its figure is what it paid over the drawn years, and where the money came from after', () => {
    const lane = (enteredOut: number, living: readonly number[]) => ({ ...fixtureRows(drawn), enteredRanOut: both(year(enteredOut)), enteredLivingPaid: both({ fromYear: year(0), living }) })
    // $60,000 + $25,400 + $10,000 = $95,400, on $1,000: 95,000. It asked for $180,000.
    expect(key(guard(inputOf(GUARDRAILS, lane(1, [60_000, 25_400, 10_000]), 'steady')))).toEqual([
      `In this future, with Guardrails, your spending adds up to about $190,000 from ${year(0)} to ${year(2)}. With spending as entered, it is about $95,000 over the same years. As entered, the money ran out in ${year(1)}. After that, as entered, your spending comes from your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases. As entered, ${year(2)} spends about $10,000. Your plan asks for $60,000.`,
    ])
    // Out in the last year itself: no year follows, so no clause about one.
    expect(key(guard(inputOf(GUARDRAILS, lane(2, [60_000, 60_000, 25_000]), 'steady')))[0]).toMatch(new RegExp(` With spending as entered, it is about \\$145,000 over the same years. As entered, the money ran out in ${year(2)}\\.$`))
    // A last year that leaves nothing says so by this side's name, with why: with Guardrails that year has its $70,000.
    expect(key(guard(inputOf(GUARDRAILS, lane(1, [60_000, 25_400, 0]), 'steady')))[0]!.split(' purchases.')[1]).toBe(
      ` With spending as entered, nothing is left to spend in ${year(2)}. Your plan asks for $60,000. In a year that leaves nothing, the bills take all your other income. B9 doesn’t work out what goes unpaid.`,
    )
    // A list that starts before the chart's first drawn year is read from that year on, never from its own first entry.
    const early = { ...lane(1, [60_000, 25_400, 10_000]), enteredLivingPaid: both({ fromYear: year(-1), living: [99_000, 60_000, 25_400, 10_000] }) }
    expect(key(guard(inputOf(GUARDRAILS, early, 'steady')))[0]).toContain('about $95,000 over the same years')
  })

  it('one-time money dated in or after a side’s run-out: which side counts it, by the two run-out years (a stopgap until the engine counts it)', () => {
    const said = (ruleOut: number | null, enteredOut: number | null, oneTimeYears: readonly number[]) => {
      const rows = ruleOut === null ? { ...fixtureRows(drawn), enteredRanOut: both(year(enteredOut!)), enteredLivingPaid: both({ fromYear: year(0), living: [60_000, 25_000, 10_000] }) } : { ...fixtureRows([...drawn, out(ruleOut)]), ...laneAfter(ruleOut, enteredOut) }
      const line = key(guard({ ...inputOf(GUARDRAILS, rows, 'steady'), oneTimeYears: oneTimeYears.map(year) })).at(-1)!
      return /(?:The figures|The Guardrails figures|Both sets of figures).*$/.exec(line)?.[0] ?? null
    }
    // The plan as entered lasts: on the close's own line.
    expect(said(3, null, [4])).toBe(`The figures with spending as entered count money your plan adds after ${year(3)}. The Guardrails figures leave it out.`)
    // The run-out year forfeits its own money too, so "after" would be false there.
    expect(said(3, null, [3, 5])).toBe(`The figures with spending as entered count money your plan adds in ${year(3)} and ${year(5)}. The Guardrails figures leave it out.`)
    // Both run out, year 3 and year 5: year 4's is in one side's figures, year 6's in neither's.
    expect(said(3, 5, [4])).toBe(`The figures with spending as entered count money your plan adds after ${year(3)}. The Guardrails figures leave it out.`)
    expect(said(3, 5, [4, 6])).toBe(`The figures with spending as entered count money your plan adds in ${year(4)}. The Guardrails figures leave it out. Both sets of figures leave out money your plan adds in ${year(6)}.`)
    expect(said(3, 3, [4])).toBe(`Both sets of figures leave out money your plan adds in ${year(4)}.`)
    // The mirror: the rule lasts, or outlasts.
    expect(said(null, 1, [2])).toBe(`The Guardrails figures count money your plan adds after ${year(1)}. The figures with spending as entered leave it out.`)
    expect(said(3, 1, [2])).toBe(`The Guardrails figures count money your plan adds after ${year(1)}. The figures with spending as entered leave it out.`)
    // Money both sides count, or none: nothing said.
    expect([said(3, null, [1]), said(3, 5, [0, 2]), said(3, null, [])]).toEqual([null, null, null])
  })

  it('the engine’s own household (budgetguardrails with $842,000 in its IRA, at a typed 8%, rough): the council’s words, from the engine’s own lists', () => {
    const base = BG_842
    const at8 = { ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(at8), 'budgetguardrails typed 8%')
    const r = readyOf(l.rows)
    expect([START + r.rough!.at(-1)!.t, r.rough!.at(-1)!.ranOut, r.enteredRanOut?.rough], '[test setup] the rule runs out in 2042, the plan as entered in 2044').toEqual([2042, true, 2044])
    const paid = r.enteredLivingPaid!.rough!
    // In full through 2043 (its rows' own spending as entered), then $27,343, then the five years the rule's own list pays.
    // The $27,343 by hand: $912,000, less each year's draw, through the replayed years opens 2044 with $20,915.45 ($12,857
    // while cash grew as bonds: see THE FIGURES THAT MOVED, at the top). Add Alex's $24,639.60. Take $1,307.00 of federal tax,
    // $8,568.81 of medical, $4,390.26 of extras and $3,946.41 of Part B.
    expect([paid.fromYear, paid.living.length]).toEqual([2026, 24])
    expect(Math.round(paid.living[18]!)).toBe(27_343)
    for (const [i, v] of paid.living.slice(19).entries()) expect(v).toBeCloseTo(r.ruleLivingFromRunOut!.rough!.living[3 + i]!, 2)
    // The sums: with Guardrails $1,048,724 through 2041, then $43,221 in 2042 and $49,127 over the seven years after it. As
    // entered 17 × $59,600 + $51,500 + $27,343 + $33,319, of it $171,762 from 2042.
    expect(key(guard({ ...inputOf(l.settings, r, 'rough'), lineEnds: l.lineEnds }))).toEqual([
      'In this future, with Guardrails, your spending adds up to about $1,141,000 from 2026 to 2049. With spending as entered, it is about $1,125,000 over the same years. With Guardrails, the money ran out in 2042. The years from 2042 come to about $92,000 with Guardrails and about $172,000 as entered. After your money runs out, your spending comes from your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases. 2049 spends about $5,900 either way. Your plan asks for $51,500 for one of you.',
    ])
  })

  it('a gift dated after the rule’s run-out reaches Retirement Details’ words through the what-if slot (the U8 review: nothing guarded that path)', async () => {
    // The walked household with $1,000 in 2046: steady, the rule runs out in 2043 and the plan as entered lasts.
    const base = S.budgetguardrails!
    const draft = { ...base, oneTimeInflows: [{ id: 'g', kind: 'gift', name: 'g', year: 2046, amountReal: 1_000 }] } as ScenarioDraft
    const group = createLaneGroup({ runsInWorker: () => true })
    const lane = () =>
      group.lane((q: EngineRunRequest) => {
        const back = fromWire(runEngine(q.params, q.seed, q.options))
        return Promise.resolve(back.ok ? { ok: true as const, value: back.result } : { ok: false as const, reason: back.reason })
      })
    // The many-futures run feeds the ring, which nothing here reads: never answered.
    const slot = createWhatIfSlot({ many: group.lane(() => new Promise<never>(() => {})), steady: lane(), rough: lane(), ruleSteady: lane(), ruleRough: lane() })
    const typed = { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 }
    const answer = headlineAnswer(draft)
    if (answer.kind !== 'headline') throw new Error('[test setup] a retired plan')
    slot.ask(answer, answer.result.seed, { bundle: [{ kind: 'spending-style', choice: { kind: 'rule', rule: typed } }], balancesYear: draft.startCalendarYear, keepRule: true })
    for (let i = 0; i < 20; i++) await new Promise<void>((r) => setTimeout(r, 0))
    const v = whatIfSlotView(slot.getSnapshot())
    if (v.kind !== 'shown' || v.rule === undefined || v.steady.kind !== 'ready') throw new Error(`[test setup] the slot is ${JSON.stringify(v).slice(0, 300)}`)
    const { steady, rough, ...carried } = v.rule
    const rows = ruleRowsOf(steady, rough, false)
    expect([START + readyOf(rows).steady.at(-1)!.t, readyOf(rows).enteredRanOut?.steady], '[test setup] the rule out in 2043, the plan as entered lasting').toEqual([2043, null])
    // The Shell's own hand-off (`slotRule`): the view's fields, whole.
    const side: RunSide = { id: 'compared', title: 'New what-if', mid: 'the what-if', rows: { kind: 'ready', rows: v.steady.value.rows, after: null, meta: v.steady.value.meta, updating: false, answerKey: v.steady.answerKey }, rule: { ...carried, rows } }
    const view = retirementDetailsView({ ...analysisInput(side, null), chart: 'rule:compared' })
    if (view.kind !== 'guardrails') throw new Error(`[test setup] the view is ${view.kind}`)
    const said = slots.rdRuleOneTimeApart(copy.spendStyleGuardrails, copy.probabilityRuleSelfWhatIf, { side: 'entered', ranOutIn: 2043, years: null }, [])
    expect(said).toBe('The figures with spending as entered count money this what-if adds after 2043. The Guardrails figures leave it out.')
    expect(view.metrics.filter((m) => m.endsWith(` ${said}`))).toHaveLength(1)
  })

  it('the lane’s one-time years are the years the engine’s own rows credit it, a dead heir’s left-to-someone-else money and any dated past the plan out', () => {
    // Alex's last year is 2049 and Sam's 2042 in the lane's futures. Sam's money left to someone else counts in 2042, his
    // last year, and not in 2046; left to Alex, it counts in 2047; 2030 carries two items; 2055 is past the plan.
    const gift = (id: string, year: number, leftTo?: 'someone-else' | 'other-member') => ({ id, kind: 'gift', name: id, year, amountReal: 1_000, ...(leftTo === undefined ? {} : { heirIndex: 1, leftTo }) })
    const draft = {
      ...S.budgetguardrails!,
      oneTimeInflows: [gift('a', 2030), gift('b', 2030), gift('c', 2042, 'someone-else'), gift('d', 2046, 'someone-else'), gift('e', 2047, 'other-member'), gift('f', 2055)],
    } as ScenarioDraft
    const run = tableRunFor(headlineAnswer(draft))
    if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('[test setup] no run')
    expect(run.meta.people.map((p) => run.meta.startCalendarYear + p.lastAge - p.currentAge), '[test setup] the last years').toEqual([2049, 2042])
    const ask = run.views.steady.request
    const landed = simulate(ask.params, ask.seed, ask.options)
    if (landed.indeterminate || landed.infeasible) throw new Error('[test setup] the plan’s own table did not run')
    const credited = landed.distribution.ledgerRows!.filter((x) => (x.oneTimeIn ?? 0) > 0).map((x) => START + x.t)
    expect(credited, '[test setup] the plan as entered lasts, so its rows reach every year').toEqual([2030, 2042, 2047])
    expect(run.rule!.oneTimeYears).toEqual(credited)
    expect(tableRunFor(headlineAnswer(S.budgetguardrails!))).toMatchObject({ rule: { oneTimeYears: [] } })
  })
})

describe('the plan as entered runs out on the chart: the dashed line draws what it paid, marked and said (the second cold read, 2026-12-16)', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const both = <T,>(v: T) => ({ steady: v, rough: v })
  const out = (t: number): LedgerYearRow => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
  const drawn = [0, 1, 2, 3].map((t) => ROW(t, { livingTaken: 50_000, bounds: { lower: 51_000, upper: 69_000 } }))
  const paidLane = (enteredOut: number, living: readonly number[]) => ({ ...fixtureRows(drawn), enteredRanOut: both(year(enteredOut)), enteredLivingPaid: both({ fromYear: year(0), living }) })
  const dashed = (v: { readonly spend: GuardrailsChartView['spend'] }) => v.spend.lines.find((l) => l.id === 'entered')!.points.map((p) => p.value)
  const runOutMark = (v: { readonly spend: GuardrailsChartView['spend'] }) => v.spend.marks.filter((m) => m.id === 'entered-out')

  it('both styles: the ask to the run-out, what each year paid from it on; one round mark on the line at that year; each point and the note say so', () => {
    // Floor and Ceiling's rows carry the engine's record of that run-out from its year on.
    const recorded = drawn.map((r) => (r.t < 2 ? r : ({ ...r, ruleYear: { ...r.ruleYear, ranOutAsEntered: true } }) as LedgerYearRow))
    const rows = { ...paidLane(2, [60_000, 60_000, 25_400, 12_300]), steady: recorded, rough: recorded }
    const note = `From ${year(2)} the dashed line shows what each year paid, not spending as entered. With spending as entered, the money ran out in ${year(2)} (the round mark).`
    const g = guard(inputOf(GUARDRAILS, rows, 'steady'))
    const fc = floorCeilingChart(inputOf(FC, rows, 'steady'))!
    for (const v of [g, fc]) {
      expect(dashed(v)).toEqual([60_000, 60_000, 25_400, 12_300])
      expect(runOutMark(v)).toEqual([
        { id: 'entered-out', name: 'Money ran out, as entered', points: [{ year: year(2), value: 25_400, point: `Year ${year(2)}: with spending as entered, the money ran out. From here the dashed line shows what each year paid.` }] },
      ])
      expect(v.spend.description).toContain(note)
    }
    expect(g.spend.taken.map((p) => p.point)).toEqual([
      `Year ${year(0)}: your spending ~$50,000 with Guardrails, ~$60,000 as entered.`,
      `Year ${year(1)}: your spending ~$50,000 with Guardrails, ~$60,000 as entered.`,
      `Year ${year(2)}: your spending ~$50,000 with Guardrails, ~$25,000 as entered. With spending as entered, the money ran out that year. The ~$25,000 is what was paid.`,
      `Year ${year(3)}: your spending ~$50,000 with Guardrails, ~$12,000 as entered. With spending as entered, the money had run out in ${year(2)}. The ~$12,000 is what was paid.`,
    ])
    expect(fc.spend.taken.at(-1)!.point).toBe(
      `Year ${year(3)}: your spending ~$50,000 with Floor and Ceiling, ~$12,000 as entered; lower limit ~$51,000, upper limit ~$69,000. With spending as entered, the money had run out in ${year(2)}. The ~$12,000 is what was paid.`,
    )
    expect(g.spendNotes).toContain(note)
    // Floor and Ceiling's limits stay shares of what was entered, and the note says so.
    expect(fc.notes).toContain(`${note} The two limits, and the share B9 keeps, still go by spending as entered.`)
    expect(fc.spend.lines.find((l) => l.id === 'lower')!.points.every((p) => p.value === 51_000)).toBe(true)
  })

  it('a step in a year after that run-out is said in both figures, what the year paid and what was entered, never the ask under the paid line’s name (the last review, 2026-12-16)', () => {
    // As entered out in year 1 ($25,400), then $22,600 and, one of them on their own from year 3, $12,300 of the $51,500
    // the plan then has: "steps down to $51,500" stood over a line at $22,600 the year before.
    const alone = (rows: readonly LedgerYearRow[]) => rows.map((r) => (r.t < 3 ? r : ({ ...r, alive: [true, false], ruleYear: { ...r.ruleYear, livingEntered: 51_500 } }) as LedgerYearRow))
    const on = (rows: readonly LedgerYearRow[], enteredOut: number, living: readonly number[]) => ({ ...paidLane(enteredOut, living), steady: rows, rough: rows })
    const PAID = `In ${year(3)} one of you is on your own. That year paid about $12,000 (the dashed line). Your plan asks for $51,500 for one of you.`
    const rows = on(alone(drawn), 1, [60_000, 25_400, 22_600, 12_300])
    const g = guard(inputOf(GUARDRAILS, rows, 'steady'))
    const fc = floorCeilingChart(inputOf(FC, rows, 'steady'))!
    for (const [said, v] of [[g.spendNotes, g], [fc.notes, fc]] as const) {
      expect(said.filter((n) => n.includes('on your own'))).toEqual([PAID])
      expect(v.spend.description).toContain(PAID)
    }
    expect(guard({ ...inputOf(GUARDRAILS, on(alone(drawn), 1, [60_000, 25_400, 22_600, 0]), 'steady'), self: copy.probabilityRuleSelfWhatIf }).spendNotes).toContain(
      `In ${year(3)} one of you is on your own. That year paid nothing (the dashed line). This what-if asks for $51,500 for one of you.`,
    )
    // In the run-out year itself the step is the ask's, and the run-out note right after it says the line has changed.
    const tied = guard(inputOf(GUARDRAILS, on(alone(drawn), 3, [60_000, 60_000, 60_000, 25_400]), 'steady')).spendNotes.slice(-2)
    expect(tied[0]).toBe(`In ${year(3)} one of you is on your own. Spending as entered steps down to $51,500 that year, your plan’s figure for one person.`)
    expect(tied[1]).toMatch(new RegExp(`^In ${year(3)} the dashed line shows what that year paid`))
    // A budget line that ends in year 2, both living: after the run-out, then with the plan as entered lasting.
    const ended = drawn.map((r) => (r.t < 3 ? r : ({ ...r, ruleYear: { ...r.ruleYear, livingEntered: 41_600 } }) as LedgerYearRow))
    const lineEnds = [{ name: 'Travel', lastYear: year(2) }]
    const endNote = (r: Parameters<typeof inputOf>[1]) => guard({ ...inputOf(GUARDRAILS, r, 'steady'), lineEnds }).spendNotes.filter((n) => n.includes('line ends'))
    expect(endNote(on(ended, 1, [60_000, 25_400, 22_600, 12_300]))).toEqual([`Your “Travel” line ends after ${year(2)}, so in ${year(3)} spending as entered steps down to $41,600. The dashed line shows what each year paid.`])
    expect(endNote({ ...fixtureRows(ended), enteredRanOut: both(null) })).toEqual([`Your “Travel” line ends after ${year(2)}, so in ${year(3)} spending as entered steps down to $41,600.`])
  })

  it('a step after the rule’s run-out gets its note too: a budget line that ends, in that year’s figure and never every later year’s; the same year’s first death takes the one note', () => {
    // The rule out in year 4, the plan's last year 8. “Travel” ends after year 5 and a line starts in year 7, so the plan
    // asks for $60,000, $60,000, $41,600, $55,000 and $55,000 from year 4 on.
    const asked = [60_000, 60_000, 41_600, 55_000, 55_000]
    const lineEnds = [{ name: 'Travel', lastYear: year(5) }]
    const of = (facts: object, meta: RuleLaneMeta = { ...META, route: 'spine' }, ends = lineEnds) => {
      const rows = { ...fixtureRows([...drawn, out(4)]), enteredLivingFromRuleRunOut: both({ fromYear: year(4), living: asked }), ruleLivingFromRunOut: both({ fromYear: year(4), living: [30_000, 10_000, 10_000, 10_000, 10_000] }), meta, ...facts }
      const g = guard({ ...inputOf(GUARDRAILS, rows, 'steady'), lineEnds: ends })
      const fc = floorCeilingChart({ ...inputOf(FC, rows, 'steady'), lineEnds: ends })!
      const notes = (all: readonly string[]) => all.filter((n) => /line ends|on your own/.test(n))
      expect(notes(fc.notes).map((n) => n.replace('Floor and Ceiling', 'Guardrails'))).toEqual(notes(g.spendNotes))
      for (const n of notes(g.spendNotes)) expect(g.spend.description).toContain(n)
      return notes(g.spendNotes)
    }
    const lasts = { enteredRanOut: both(null), enteredSavingsLeft: both(200_000) }
    const ended = (enteredOut: number) => ({ enteredRanOut: both(year(enteredOut)), enteredLivingPaid: both({ fromYear: year(0), living: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => (t < enteredOut ? (asked[t - 4] ?? 60_000) : 10_000)) }) })
    expect(of(lasts)).toEqual([`Your “Travel” line ends after ${year(5)}, so in ${year(6)} spending as entered steps down to $41,600.`])
    // Both out by then: the dashed line shows paid dollars, so the paid form. Out only in year 6 itself: still what was asked.
    expect(of(ended(5))).toEqual([`Your “Travel” line ends after ${year(5)}, so in ${year(6)} spending as entered steps down to $41,600. The dashed line shows what each year paid.`])
    expect(of(ended(6))).toEqual([`Your “Travel” line ends after ${year(5)}, so in ${year(6)} spending as entered steps down to $41,600.`])
    // The first death in that same year: one note, the death's.
    const until = (t: number): RuleLaneMeta => ({ ...META, route: 'spine', people: META.people.map((p, i) => (i === 0 ? p : { ...p, lastAge: p.currentAge + t })) })
    expect(of(lasts, until(5))).toEqual([`In ${year(6)} one of you is on your own. Spending as entered steps down to $41,600 that year, your plan’s figure for one person.`])
    // A household of one, its line ending the year before the rule's run-out: no row says who is living from there on.
    const one: RuleLaneMeta = { ...META, route: 'spine', people: META.people.slice(0, 1) }
    const alone = drawn.map((r) => ({ ...r, alive: [true] }) as LedgerYearRow)
    const rows = { ...fixtureRows([...alone, { ...out(4), alive: [true] } as LedgerYearRow]), ...laneAfter(4, null), enteredLivingFromRuleRunOut: both({ fromYear: year(4), living: [41_600, 41_600, 41_600] }), meta: one }
    expect(guard({ ...inputOf(GUARDRAILS, rows, 'steady'), lineEnds: [{ name: 'Travel', lastYear: year(3) }] }).spendNotes.filter((n) => n.includes('line ends'))).toEqual([
      `Your “Travel” line ends after ${year(3)}, so in ${year(4)} spending as entered steps down to $41,600.`,
    ])
  })

  it('a first death whose ask stays level is said where what was paid steps down: by the dashed line’s plan after its own run-out, by the rule after its own while that plan still has money', () => {
    const until = (t: number): RuleLaneMeta => ({ ...META, route: 'spine', people: META.people.map((p, i) => (i === 0 ? p : { ...p, lastAge: p.currentAge + t })) })
    const deaths = (v: { readonly spendNotes: readonly string[] }) => v.spendNotes.filter((n) => n.includes('on your own'))
    // The rule lasts, the plan as entered is out in year 1 and asks for $60,000 throughout: year 3, the first on one's own,
    // paid $12,300 after $22,600, or 1 cent less than the year before, or just as much.
    const level = drawn.map((r) => (r.t < 3 ? r : ({ ...r, alive: [true, false] }) as LedgerYearRow))
    const entered = (last: number) => deaths(guard(inputOf(GUARDRAILS, { ...paidLane(1, [60_000, 25_400, 22_600, last]), steady: level, rough: level }, 'steady')))
    const PAID = (fig: string) => [`In ${year(3)} one of you is on your own. That year paid about $${fig} (the dashed line). Your plan asks for $60,000 for one of you.`]
    expect([entered(12_300), entered(22_599.99), entered(22_600)]).toEqual([PAID('12,000'), PAID('23,000'), []])
    // The rule out in year 4, the plan as entered lasting on $60,000 a year: year 6, the first on one's own, paid $8,000 with
    // the rule after $10,000. Level at $10,000, nothing the chart draws moved. In the run-out year itself the step is the
    // run-out's, which its own line says.
    const ruled = (later: readonly number[], alone: number, facts: object = {}) =>
      deaths(guard({ ...inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(4)]), ...laneAfter(4, null), enteredLivingFromRuleRunOut: both({ fromYear: year(4), living: later.map(() => 60_000) }), ruleLivingFromRunOut: both({ fromYear: year(4), living: later }), meta: until(alone - 1), ...facts }, 'steady') }))
    const RULED = `In ${year(6)} one of you is on your own. With Guardrails, that year paid about $8,000. Your plan asks for $60,000 for one of you.`
    expect(ruled([30_000, 10_000, 8_000, 8_000], 6)).toEqual([RULED])
    expect(ruled([30_000, 10_000, 10_000, 10_000], 6)).toEqual([])
    expect(ruled([30_000, 10_000, 8_000, 8_000], 4)).toEqual([])
    // The plan as entered out too by then: one note, its own paid form.
    expect(ruled([30_000, 10_000, 8_000, 8_000], 6, { enteredRanOut: both(year(5)), enteredLivingPaid: both({ fromYear: year(0), living: [60_000, 60_000, 60_000, 60_000, 60_000, 25_000, 8_000, 8_000] }) })).toEqual([
      `In ${year(6)} one of you is on your own. That year paid about $8,000 (the dashed line). Your plan asks for $60,000 for one of you.`,
    ])
  })

  it('the engine’s own household whose spending stops when care begins: the step is care’s, never the first death’s or a line’s that ends that year', () => {
    // budgetguardrails with $3,000,000 in its first account, so its money lasts. In the steady future Alex lives to 91 (to
    // 2049) and Sam to 86, whose last year is 2042: 2043 is the first year on one's own.
    const base = S.budgetguardrails!
    const rich = { ...base, enteredAccounts: base.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 3_000_000 } : a)), careHomeChanges: { stopsLiving: true } } as ScenarioDraft
    const nursing = (years: number) => ({ kind: 'nursing-home', yearlyCost: 134_200, years }) as const
    const notesOf = (d: ScenarioDraft, name: string) => {
      const l = laneFor(headlineAnswer(d), name)
      return { meta: readyOf(l.rows).meta, view: guard({ ...inputOf(l.settings, readyOf(l.rows), 'steady'), lineEnds: l.lineEnds }) }
    }
    const step = (year: number) => slots.rdRuleCareStep(year)
    // Three years each: the last to die is in care from 2047.
    const three = notesOf({ ...rich, longTermCareByPerson: [nursing(3), nursing(3)] }, 'care, three years each')
    expect(three.meta.careStopsFrom).toBe(2047)
    expect(three.view.spendNotes).toContain(step(2047))
    // Ten years for the one who lives longer, none for the other: care takes over in the year of the first death.
    const ten = notesOf({ ...rich, longTermCareByPerson: [nursing(10), { kind: 'none' }] }, 'care, ten years for one')
    expect(ten.view.spendNotes).toContain(step(2043))
    expect(ten.view.spendNotes.join(' ')).not.toContain('steps down to $0')
    // A line that ends the year before is not the reason either.
    const ended = { ...rich, budget: base.budget!.map((l) => (lineDisplayName(l).startsWith('Mortgage') ? { ...l, endYear: 18 } : l)), longTermCareByPerson: [nursing(5), nursing(5)] } as ScenarioDraft
    const line = notesOf(ended, 'care, a line that ends with it')
    expect(ended.budget, '[test setup] one line moved').not.toEqual(base.budget)
    expect(line.view.spendNotes).toContain(step(line.meta.careStopsFrom!))
    expect(line.view.spendNotes.join(' ')).not.toContain('steps down to $0')
    // The seed's own savings run out first: the years with nothing for living give care as the reason.
    const poor = notesOf({ ...rich, enteredAccounts: base.enteredAccounts, longTermCareByPerson: [nursing(3), nursing(3)] }, 'care, the money run out')
    expect(poor.view.metrics.join(' ')).toContain('In 2047, 2048 and 2049, care has stopped your plan’s spending.')
  })

  it('the engine’s own household with lines that end after the rule’s run-out (budgetguardrails at a typed 8%, its travel and gifts to 2045): the note is said in both futures, each in its own form', () => {
    // Alex alone from 2043 has $51,500; without the $18,000 of travel and gifts (at 75%, $13,500) it is $38,000 in 2046.
    const base = S.budgetguardrails!
    const draft = { ...base, budget: base.budget!.map((l) => (l.tier === 'discretionary' ? { ...l, endYear: 19 } : l)), spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 } } as ScenarioDraft
    const l = laneFor(headlineAnswer(draft), 'budgetguardrails typed 8%, two lines to 2045')
    const notes = (future: 'steady' | 'rough') => guard({ ...inputOf(l.settings, readyOf(l.rows), future), lineEnds: l.lineEnds }).spendNotes.filter((n) => n.includes('lines end'))
    expect([readyOf(l.rows).enteredRanOut!.steady, readyOf(l.rows).enteredRanOut!.rough], '[test setup] the plan as entered lasts; runs out in 2044').toEqual([null, 2044])
    expect(notes('steady')).toEqual(['Your “See the kids” and “Gifts & giving” lines end after 2045, so in 2046 spending as entered steps down to $38,000.'])
    expect(notes('rough')).toEqual(['Your “See the kids” and “Gifts & giving” lines end after 2045, so in 2046 spending as entered steps down to $38,000. The dashed line shows what each year paid.'])
  })

  it('the engine’s own household (borderline on default Guardrails, rough): out as entered before the first death, the note says what that year paid beside the plan’s figure', () => {
    const base = S.borderline!
    const draft = { ...base, spendingStyle: guardrailsAtDefaults(), holdFigureReal: 0.6 * base.annualSpendingReal! } as ScenarioDraft
    const l = laneFor(headlineAnswer(draft), 'borderline on Guardrails')
    const v = guard({ ...inputOf(l.settings, readyOf(l.rows), 'rough'), lineEnds: l.lineEnds })
    const line = v.spend.lines.find((x) => x.id === 'entered')!.points
    // The line itself steps from $51,258 to $16,450 that year, under the $53,700 entered for one. The $51,258 by hand: 2042 opens
    // with $26,586.98 ($21,110 while cash grew as bonds: see THE FIGURES THAT MOVED, at the top). Add the two benefits,
    // $41,492.40. Take $730.40 of federal tax and $16,091.32 of Medicare and its extras for two. 2043 has no savings in it.
    expect([2042, 2043].map((y) => Math.round(line.find((p) => p.year === y)!.value))).toEqual([51_258, 16_450])
    expect(v.spendNotes.filter((n) => n.includes('on your own'))).toEqual(['In 2043 one of you is on your own. That year paid about $16,000 (the dashed line). Your plan asks for $53,700 for one of you.'])
  })

  it('a plan as entered that lasts keeps its ask to the plan’s last year, with no mark and no note, whether the rule lasts or not', () => {
    const lasts = guard(inputOf(GUARDRAILS, { ...fixtureRows(drawn), enteredRanOut: both(null) }, 'steady'))
    expect(dashed(lasts)).toEqual([60_000, 60_000, 60_000, 60_000])
    // The rule out in year 4, the plan's last year 6.
    const ruleOut = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(4)]), ...laneAfter(4, null) }, 'steady'))
    expect(dashed(ruleOut)).toEqual([60_000, 60_000, 60_000, 60_000, 60_000, 60_000, 60_000])
    for (const v of [lasts, ruleOut]) {
      expect(runOutMark(v)).toEqual([])
      expect(JSON.stringify([v.spendNotes, v.spend])).not.toMatch(/dashed line shows|is what was paid/)
    }
  })

  it('a plan as entered that runs out after the rule, or in the same year: marked and said past the hatch or on it, the line at what each year paid', () => {
    // Out in year 5, the plan's last 7: $60,000 a year to then, $25,000 in it, $10,000 a year after. Out in year 4 itself,
    // the last 6.
    const later = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(4)]), ...laneAfter(4, 5) }, 'steady'))
    const same = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(4)]), ...laneAfter(4, 4) }, 'steady'))
    expect(dashed(later)).toEqual([60_000, 60_000, 60_000, 60_000, 60_000, 25_000, 10_000, 10_000])
    expect(dashed(same)).toEqual([60_000, 60_000, 60_000, 60_000, 25_000, 10_000, 10_000])
    for (const [v, at] of [[later, 5], [same, 4]] as const) {
      expect(runOutMark(v)).toEqual([
        { id: 'entered-out', name: 'Money ran out, as entered', points: [{ year: year(at), value: 25_000, point: `Year ${year(at)}: with spending as entered, the money ran out. From here the dashed line shows what each year paid.` }] },
      ])
      const note = `From ${year(at)} the dashed line shows what each year paid, not spending as entered. With spending as entered, the money ran out in ${year(at)} (the round mark).`
      expect(v.spendNotes).toContain(note)
      expect(v.spend.description).toContain(note)
    }
  })

  it('both run out, the plan as entered sooner: the line is what it paid from its own run-out on, through the rule’s and to the plan’s last year', () => {
    const v = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(4)]), ...laneAfter(4, 2) }, 'rough'))
    expect(dashed(v)).toEqual([60_000, 60_000, 25_000, 10_000, 10_000, 10_000, 10_000])
    expect(runOutMark(v)[0]!.points.map((p) => p.year)).toEqual([year(2)])
    expect(v.ranOut).toEqual({ year: year(4), label: copy.rdRanOutBand })
  })

  it('out in the chart’s last year: the one-year note, and no word of a later year; a year that paid nothing keeps its mark inside the frame', () => {
    const v = guard(inputOf(GUARDRAILS, paidLane(3, [60_000, 60_000, 60_000, 0]), 'steady'))
    expect(v.spendNotes).toContain(`In ${year(3)} the dashed line shows what that year paid, not spending as entered. With spending as entered, the money ran out that year (the round mark).`)
    expect(dashed(v).at(-1)).toBe(0)
    expect(runOutMark(v)[0]!.points[0]!.value).toBeCloseTo(v.spend.top * RULE_MARK_ROOM, 6)
  })

  it('a missing list of what the plan as entered paid is a defect, thrown, never the ask drawn on', () => {
    expect(() => guard(inputOf(GUARDRAILS, { ...paidLane(2, []), enteredLivingPaid: undefined }, 'steady'))).toThrow(/the years the plan as entered paid for should cover/)
  })

  it('the engine’s own seeds, rough: budgetguardrails out in 2044 and floorceiling in 2051, the dashed line the rows’ ask, then the engine’s paid list', () => {
    for (const [key, at] of [['budgetguardrails', 2044], ['floorceiling', 2051]] as const) {
      const l = lane(key)
      const rows = readyOf(l.rows)
      const input = { ...inputOf(l.settings, rows, 'rough'), lineEnds: l.lineEnds }
      const v = key === 'floorceiling' ? floorCeilingChart(input)! : guard(input)
      const paid = rows.enteredLivingPaid!.rough!
      const living = rows.rough!.filter((r) => !r.ranOut && r.ruleYear!.livingEntered !== undefined)
      expect(rows.enteredRanOut!.rough, key).toBe(at)
      expect(dashed(v), key).toEqual(living.map((r) => (START + r.t < at ? r.ruleYear!.livingEntered : paid.living[START + r.t - paid.fromYear])))
      expect(runOutMark(v)[0]!.points.map((p) => p.year), key).toEqual([at])
      // Floor and Ceiling's two notes keyed on that year: the share the rule keeps is of what was entered, and the line
      // of that name no longer draws it, so the second note covers the first (the last review, 2026-12-16).
      if ('notes' in v && key === 'floorceiling') {
        expect(v.notes).toContain('After 2051 B9 has no steady market to compare with. So your spending keeps its last share of spending as entered.')
        expect(v.notes.find((n) => n.startsWith('From 2051 the dashed line'))).toMatch(/ The two limits, and the share B9 keeps, still go by spending as entered\.$/)
      }
      // The page's key figure and its picture are one sum.
      const printed = /With spending as entered, it is about \$([\d,]+) over the same years/.exec(v.metrics[0]!)![1]!
      expect(Math.abs(Number(printed.replace(/,/g, '')) - dashed(v).reduce((a, x) => a + x, 0)), `${key}: ${printed}`).toBeLessThanOrEqual(500)
    }
    // 2044 by hand: it opens with $10,920.52 ($3,020.47 while cash grew as bonds, which lost to prices in 1974, 1975, 1979 and
    // 1980's replays: see THE FIGURES THAT MOVED, at the top). Add Alex's $24,639.60, no tax (the income is under the deduction),
    // less $16,905.48 of medical, extras and Part B. 2045 to 2049 are the years worked by hand for the typed-8% household above.
    const g = guard(inputOf(lane('budgetguardrails').settings, readyOf(lane('budgetguardrails').rows), 'rough'))
    expect(dashed(g).slice(-7).map(Math.round)).toEqual([51_500, 18_655, 7_387, 7_033, 6_672, 6_302, 5_925])
    // One year holding both (2052): the step in what was entered is said before the line leaves it. The household is
    // dateguardrails with $1,060,000 in its first account. $1,040,000 to $1,080,000 hold both; as shipped ($1,130,000) it
    // now runs out as entered in 2054 (re-measured 2026-12-29 with deaths before 65: the middle lifespans end a year sooner).
    const date = S.dateguardrails!
    const both = laneFor(dated({ ...date, enteredAccounts: date.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 1_060_000 } : a)) }, 7), 'dateguardrails, $1,060,000')
    expect([readyOf(both.rows).enteredRanOut!.rough, START + both.meta.people[1]!.lastAge - both.meta.people[1]!.currentAge + 1], '[test setup] both in 2052').toEqual([2052, 2052])
    const tied = guard(inputOf(both.settings, readyOf(both.rows), 'rough')).spendNotes.slice(-2)
    expect(tied.map((n) => n.slice(0, 25))).toEqual(['In 2052 one of you is on y', 'From 2052 the dashed line '].map((n) => n.slice(0, 25)))
  })
})

describe('a figure entered for two is never credited to the household as typed for one (the second cold read, 2026-12-16)', () => {
  const both = <T,>(v: T) => ({ steady: v, rough: v })
  const out = (t: number): LedgerYearRow => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
  const drawn = [0, 1, 2].map((t) => ROW(t, { test: TEST(1), livingTaken: 70_000 }))
  /** The fixture's couple with the second of them living through year `t`. */
  const until = (t: number): RuleLaneMeta => ({ ...META, route: 'spine', people: META.people.map((p, i) => (i === 0 ? p : { ...p, lastAge: p.currentAge + t })) })
  /** The rule out in year 3, the plan's last year 6; the plan as entered lasts, or ran out in year 4. */
  const lost = (meta: RuleLaneMeta, asked: readonly number[], enteredOut: 4 | null = null) => ({
    ...fixtureRows([...drawn, out(3)]),
    ...laneAfter(3, enteredOut),
    meta,
    enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: asked }),
    ruleLivingFromRunOut: both({ fromYear: year(3), living: [30_000, 10_000, 10_000, 10_000] }),
  })
  const STEP = (t: number) => `In ${year(t)} one of you is on your own. Spending as entered steps down to $51,500 that year, your plan’s figure for one person.`
  const said = (v: { readonly metrics: readonly string[] }) => JSON.stringify(v.metrics)

  it('a first death in or after the rule’s run-out year: every form names the plan’s one-person figure, and the step-down note prints from the lane’s later years', () => {
    for (const [alone, asked] of [[3, [51_500, 51_500, 51_500, 51_500]], [5, [60_000, 60_000, 51_500, 51_500]]] as const) {
      const meta = until(alone - 1)
      const a = guard(inputOf(GUARDRAILS, lost(meta, asked), 'steady'))
      expect(said(a)).toContain(`${year(6)} spends about $10,000. Your plan asks for $51,500 for one of you.`)
      expect(a.spendNotes).toContain(STEP(alone))
      expect(a.spend.description).toContain(STEP(alone))
      const b = guard({ ...inputOf(GUARDRAILS, lost(meta, asked, 4), 'steady'), self: copy.probabilityRuleSelfWhatIf })
      expect(said(b)).toContain(`${year(6)} spends about $10,000 either way. This what-if asks for $51,500 for one of you.`)
      expect(said(b)).not.toContain('where you entered')
    }
  })

  it('a first death after both run-outs: what that year paid, the dashed line named, since it is drawn to the plan’s last year', () => {
    // As entered out in year 2, the rule in year 3, the second of them gone from year 5: that year paid $10,000.
    const { enteredRanOut, enteredLivingPaid } = laneAfter(4, 2)
    const v = guard(inputOf(GUARDRAILS, { ...lost(until(4), [60_000, 60_000, 51_500, 51_500]), enteredRanOut: enteredRanOut!, enteredLivingPaid: enteredLivingPaid! }, 'steady'))
    expect(v.spendNotes.filter((n) => n.includes('on your own'))).toEqual([`In ${year(5)} one of you is on your own. That year paid about $10,000 (the dashed line). Your plan asks for $51,500 for one of you.`])
  })

  it('the rule out in the plan’s last year: the one-year form says the plan’s figure for one too (the last review, 2026-12-16)', () => {
    const one = (meta: RuleLaneMeta) => said(guard(inputOf(GUARDRAILS, { ...lost(meta, [51_500]), ruleLivingFromRunOut: both({ fromYear: year(3), living: [30_000] }) }, 'steady')))
    expect(one(until(2))).toContain(`In ${year(3)}, the plan’s last year, your plan asks for about $52,000 for one of you. With Guardrails, the money ran out that year,`)
    expect(one(until(40))).toContain(`In ${year(3)}, the plan’s last year, spending as entered is about $52,000. With Guardrails`)
    // The engine's own household: budgetguardrails with $842,000 in its IRA, at a typed 5.5%, steady, out in 2049, Alex alone since 2043.
    // The line's parts add up on $1,000 (1,448,000 + 28,000 = 1,476,000; 1,322,000 + 52,000 = 1,374,000), so its $51,500 a year
    // prints as about $52,000. The run-out year pays $27,801; about $22,060 took the $10 step.
    const base = BG_842
    const l = laneFor(headlineAnswer({ ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.055 } } as ScenarioDraft), 'budgetguardrails typed 5.5%')
    const v = guard({ ...inputOf(l.settings, readyOf(l.rows), 'steady'), lineEnds: l.lineEnds })
    expect(said(v)).toContain('In 2049, the plan’s last year, your plan asks for about $52,000 for one of you.')
    expect(said(v)).not.toContain('spending as entered is about')
  })

  it('two of them living that last year: what they entered, and no note; a death that moves no figure gets no note either', () => {
    const two = guard(inputOf(GUARDRAILS, lost(until(40), [60_000, 60_000, 60_000, 60_000]), 'steady'))
    expect(said(two)).toContain(`${year(6)} spends about $10,000. Your plan asks for $60,000.`)
    const flat = guard(inputOf(GUARDRAILS, lost(until(4), [60_000, 60_000, 60_000, 60_000]), 'steady'))
    for (const v of [two, flat]) expect(v.spendNotes.some((n) => n.includes('on your own'))).toBe(false)
  })

  it('the run’s last ages say who is living as the engine’s own rows do, both futures of every rule seed', () => {
    for (const key of ['budgetguardrails', 'floorceiling', 'dateguardrails', 'datencguardrails'] as const) {
      const rows = readyOf(lane(key).rows)
      for (const r of [...rows.steady, ...rows.rough!]) expect(rows.meta.people.map((p) => r.t <= p.lastAge - p.currentAge), `${key} ${START + r.t}`).toEqual(r.alive)
    }
  })

  it('the engine’s own household (budgetguardrails with $842,000 in its IRA, at a typed 8%): the 2043 step-down is said in both futures, in or after the year the rule’s money runs out (2043 or 2042)', () => {
    const base = BG_842
    const l = laneFor(headlineAnswer({ ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate: 0.08 } } as ScenarioDraft), 'budgetguardrails typed 8%')
    for (const future of ['steady', 'rough'] as const) {
      const v = guard({ ...inputOf(l.settings, readyOf(l.rows), future), lineEnds: l.lineEnds })
      expect([v.ranOut?.year, v.years.through]).toEqual([future === 'steady' ? 2043 : 2042, 2049])
      expect(v.spendNotes.filter((n) => n === 'In 2043 one of you is on your own. Spending as entered steps down to $51,500 that year, your plan’s figure for one person.')).toHaveLength(1)
    }
  })
})

describe('the key figure’s close, with the years drawn: the plan’s last year, the lowest figure before it, and why a year leaves nothing, with no year listed (the after-run-out plan’s U13)', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const both = <T,>(v: T) => ({ steady: v, rough: v })
  const out = (t: number): LedgerYearRow => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
  const drawn = [0, 1, 2].map((t) => ROW(t, { test: TEST(1), livingTaken: 60_000 }))
  const ASK = 60_000
  /** The rule out in year 3, then what each later year paid; the plan as entered lasting, or out in year `enteredOut` with
   *  what it paid from that year on ($60,000 a year until then). $60,000 a year asked for throughout, or `asked`. */
  const lane = (ruled: readonly number[], entered: { readonly out: number; readonly paid: readonly number[] } | null = null, asked: readonly number[] = ruled.map(() => ASK)) => ({
    ...fixtureRows([...drawn, out(3)]),
    enteredRanOut: both(entered === null ? null : year(entered.out)),
    enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: asked }),
    ruleLivingFromRunOut: both({ fromYear: year(3), living: ruled }),
    ...(entered === null ? { enteredSavingsLeft: both(200_000) } : { enteredLivingPaid: both({ fromYear: year(0), living: [...Array.from({ length: entered.out }, () => ASK), ...entered.paid] }) }),
  })
  /** The rule lasting its three drawn years and the plan as entered out in year 1: what it paid from then on. */
  const lasting = (paid: readonly number[], rows: readonly LedgerYearRow[] = drawn) => ({ ...fixtureRows(rows), enteredRanOut: both(year(1)), enteredLivingPaid: both({ fromYear: year(0), living: [ASK, ...paid] }) })
  const line = (v: { readonly metrics: readonly string[] }) => v.metrics.find((m) => m.startsWith('In this future, '))!
  const said = (rows: Parameters<typeof inputOf>[1], over: Partial<RuleChartInput> = {}) => line(guard({ ...inputOf(GUARDRAILS, rows, 'steady'), ...over }))
  const PAID = 'your other income. That income pays these bills first: tax, health costs, loan payments, long-term care and purchases'
  /** The line after its source sentences. */
  const after = (rows: Parameters<typeof inputOf>[1], over: Partial<RuleChartInput> = {}) => said(rows, over).split(PAID)[1]
  /** What the plan asks for beside what a year pays: never what it "has" (a cold read took it as $36,000 still in hand). */
  const ASKS = 'Your plan asks for $60,000.'
  const BILLS = 'the bills take all your other income. B9 doesn’t work out what goes unpaid.'
  const WHY = `In a year that leaves nothing, ${BILLS}`
  /** The same where no source sentence has named the bills: they are named here, once. */
  const WHY_NAMED = 'In a year that leaves nothing, the bills take all your other income. Those are tax, health costs, loan payments, long-term care and purchases. B9 doesn’t work out what goes unpaid.'
  /** The couple with the second of them living through year `t`. */
  const until = (t: number): RuleLaneMeta => ({ ...META, route: 'spine', people: META.people.map((p, i) => (i === 0 ? p : { ...p, lastAge: p.currentAge + t })) })

  it('the lowest later figure joins the last year’s sentence: once where both sides print alike, the run-out year among the years it reads; where one side alone is out, by that side’s name', () => {
    // Out in year 3 ($30,000), nothing in years 4 and 5, then $12,300, and $40,000 in the plan's last year, 7.
    const ruled = [30_000, 0, 0, 12_300, 40_000]
    expect(after(lane(ruled, { out: 3, paid: ruled }))).toBe(`. ${year(7)} spends about $40,000 either way. ${ASKS} The years before ${year(7)} spend as little as $0 either way. ${WHY}`)
    expect(after(lane(ruled))).toBe(`. With Guardrails, ${year(7)} spends about $40,000. ${ASKS} With Guardrails, the years before ${year(7)} spend as little as $0. ${WHY}`)
    expect(after(lasting([0, 40_000]))).toBe(`. As entered, ${year(2)} spends about $40,000. ${ASKS} With spending as entered, the years before ${year(2)} spend as little as $0. ${WHY}`)
    // Floor and Ceiling's chart reads the same.
    expect(line(floorCeilingChart(inputOf(FC, lane(ruled), 'rough'))!)).toContain(` With Floor and Ceiling, the years before ${year(7)} spend as little as $0. ${WHY}`)
    // Every year paid something: the run-out year's $5,000 is the lowest of $5,000, $14,400 and $12,107 under $16,678, and no
    // year leaves nothing, so no reason follows.
    const some = [5_000, 14_400, 12_107, 16_678]
    expect(after(lane(some, { out: 3, paid: some }))).toBe(`. ${year(6)} spends about $17,000 either way. ${ASKS} The years before ${year(6)} spend as little as about $5,000 either way.`)
    expect(after(lane([30_000, ...some.slice(1)]))).toBe(`. With Guardrails, ${year(6)} spends about $17,000. ${ASKS} With Guardrails, the years before ${year(6)} spend as little as about $12,000.`)
    // $30 is a few dollars, never "$0" or "less than $100".
    expect(after(lane([30_000, 30, 40_000]))).toBe(`. With Guardrails, ${year(5)} spends about $40,000. ${ASKS} With Guardrails, the years before ${year(5)} spend as little as a few dollars.`)
  })

  it('each side from its own run-out year, by name where the two differ or one alone has a low', () => {
    const last = `. ${year(6)} spends about $40,000 either way. ${ASKS}`
    // The plan as entered a year sooner: its year 3 is already other income alone, nothing, where the rule's later years
    // paid $30,000, $9,000 and $12,300.
    expect(after(lane([30_000, 9_000, 12_300, 40_000], { out: 2, paid: [25_000, 0, 9_000, 12_300, 40_000] }))).toBe(`${last} The years before ${year(6)} spend as little as about $9,000 with Guardrails and $0 as entered. ${WHY}`)
    // Nothing in year 2, a year the rule still had money for; from year 3 on neither side pays under the last year's $8,000.
    expect(after(lane([30_000, 9_000, 8_000], { out: 1, paid: [25_000, 0, 9_000, 9_000, 8_000] }))).toBe(`. ${year(5)} spends about $8,000 either way. ${ASKS} With spending as entered, the years before ${year(5)} spend as little as $0. ${WHY}`)
    // The plan as entered out in the last year itself has no year before it to read: the rule's low alone.
    expect(after(lane([6_000, 40_000], { out: 4, paid: [35_000] }))).toBe(
      `. ${year(4)} spends about $40,000 with Guardrails and about $35,000 as entered. As entered, part of that is the last of your savings. ${ASKS} With Guardrails, the years before ${year(4)} spend as little as about $6,000.`,
    )
    // The last years apart, the lows alike.
    expect(after(lane([30_000, 0, 12_300, 14_000], { out: 3, paid: [30_000, 0, 12_300, 40_000] }))).toBe(
      `. ${year(6)} spends about $14,000 with Guardrails and about $40,000 as entered. ${ASKS} The years before ${year(6)} spend as little as $0 either way. ${WHY}`,
    )
  })

  it('no lowest figure where none prints under the last year’s, and never from a year the plan itself has nothing for', () => {
    // $12,600 and $13,310 both print $13,000; a lower year that IS the last is the close's own; inflation's drift down.
    for (const quiet of [[30_000, 12_600, 13_310], [30_000, 13_310, 12_000], [30_000, 11_979, 11_770]]) expect(said(lane(quiet))).not.toMatch(/as little as|leaves nothing/)
    // Year 4 asks for nothing and pays nothing; year 5's $9,000 is the low, and no year left nothing of what the plan has.
    expect(after(lane([30_000, 0, 9_000, 20_000], null, [ASK, 0, ASK, ASK]))).toBe(`. With Guardrails, ${year(6)} spends about $20,000. ${ASKS} With Guardrails, the years before ${year(6)} spend as little as about $9,000.`)
  })

  it('a last year alone that leaves nothing is never in the sentence that says bills are paid: its own after it, then why, in every form', () => {
    const ruled = [30_000, 12_000, 0]
    expect(after(lane(ruled, { out: 3, paid: ruled }))).toBe(`. In ${year(5)} nothing is left to spend, either way. ${ASKS} ${WHY}`)
    expect(after(lane(ruled))).toBe(`. With Guardrails, nothing is left to spend in ${year(5)}. ${ASKS} ${WHY}`)
    // The rule lasts, and the line opens on it: a bare "nothing is left" would be false of its side.
    expect(after(lasting([25_000, 0]))).toBe(`. With spending as entered, nothing is left to spend in ${year(2)}. ${ASKS} ${WHY}`)
    // One of the two: the other's figure, with the plan's, stays right after the source sentence.
    expect(after(lane([30_000, 0], { out: 4, paid: [25_000] }))).toBe(
      `. ${year(4)} spends about $25,000 as entered. As entered, part of that is the last of your savings. ${ASKS} With Guardrails, nothing is left to spend in ${year(4)}. ${WHY}`,
    )
    expect(after(lane([6_000, 12_000], { out: 3, paid: [30_000, 0] }))).toBe(
      `. ${year(4)} spends about $12,000 with Guardrails. ${ASKS} With Guardrails, the years before ${year(4)} spend as little as about $6,000. With spending as entered, nothing is left to spend in ${year(4)}. ${WHY}`,
    )
  })

  it('nothing left over several years to the plan’s last says since when, each side from its own start, the plan’s figure in a sentence of its own (the cold read of held_medical: “one year, 2047”)', () => {
    const LAST = (t: number) => `In ${year(t)} your plan asks for $60,000. ${WHY}`
    // $30,000 in the run-out year, nothing in years 4 and 5, the last: one side, then both.
    const ruled = [30_000, 0, 0]
    expect(after(lane(ruled))).toBe(`. With Guardrails, nothing is left to spend from ${year(4)} on. ${LAST(5)}`)
    expect(after(lane(ruled, { out: 3, paid: ruled }))).toBe(`. From ${year(4)} on nothing is left to spend, either way. ${LAST(5)}`)
    expect(line(floorCeilingChart(inputOf(FC, lane(ruled), 'rough'))!)).toContain(` With Floor and Ceiling, nothing is left to spend from ${year(4)} on. ${LAST(5)}`)
    // Two starts: the plan as entered out in year 2 with nothing from that very year; then one start that is the last year.
    expect(after(lane(ruled, { out: 2, paid: [0, 0, 0, 0] }))).toBe(`. Nothing is left to spend from ${year(4)} on with Guardrails and from ${year(2)} on as entered. ${LAST(5)}`)
    expect(after(lane([30_000, 9_000, 0], { out: 3, paid: ruled }))).toBe(`. Nothing is left to spend in ${year(5)} with Guardrails and from ${year(4)} on as entered. ${LAST(5)}`)
    expect(after(lane(ruled, { out: 3, paid: [30_000, 9_000, 0] }))).toBe(`. Nothing is left to spend from ${year(4)} on with Guardrails and in ${year(5)} as entered. ${LAST(5)}`)
    // One of the two alone, either one: the plan's figure stands beside the other's.
    expect(after(lane(ruled, { out: 5, paid: [25_000] }))).toBe(
      `. ${year(5)} spends about $25,000 as entered. As entered, part of that is the last of your savings. ${ASKS} With Guardrails, nothing is left to spend from ${year(4)} on. ${WHY}`,
    )
    expect(after(lane([30_000, 12_000, 12_000], { out: 3, paid: ruled }))).toBe(`. ${year(5)} spends about $12,000 with Guardrails. ${ASKS} With spending as entered, nothing is left to spend from ${year(4)} on. ${WHY}`)
    // The rule lasts.
    expect(after(lasting([0, 0]))).toBe(`. With spending as entered, nothing is left to spend from ${year(1)} on. ${LAST(2)}`)
    // Only the run that reaches the end: a year of nothing before a paid one is not its start, nor one before a year the plan
    // itself has nothing for.
    expect(after(lane([30_000, 0, 9_000, 0, 0]))).toBe(`. With Guardrails, nothing is left to spend from ${year(6)} on. ${LAST(7)}`)
    expect(after(lane([30_000, 0, 0, 0, 0], null, [ASK, ASK, 0, ASK, ASK]))).toBe(`. With Guardrails, nothing is left to spend from ${year(6)} on. ${LAST(7)}`)
  })

  it('every later year with nothing: "nothing either way" for the two sums, no last savings in a run-out year that paid none', () => {
    const none = [0, 0, 0, 0]
    expect(said(lane(none, { out: 3, paid: none })).split(' over the same years.')[1]).toBe(
      ` With Guardrails, the money ran out in ${year(3)}. The years from ${year(3)} come to nothing either way. After your money runs out, your spending comes from ${PAID}. From ${year(3)} on nothing is left to spend, either way. In ${year(6)} your plan asks for $60,000. ${WHY}`,
    )
    expect(said(lane(none)).split(`ran out in ${year(3)}`)[1]).toBe(`. From ${year(3)} to ${year(6)} your spending comes to nothing with Guardrails and about $240,000 as entered. With Guardrails, nothing is left to spend from ${year(3)} on. In ${year(6)} your plan asks for $60,000. ${WHY_NAMED}`)
    // The run-out year alone with nothing: $12,378 + $12,107 + $33,829 + $16,678 = $74,992, on $1,000.
    const first = said(lane([0, 12_378, 12_107, 33_829, 16_678]))
    expect(first).toContain(`your spending comes to about $75,000 with Guardrails and about $300,000 as entered. With Guardrails, that comes from ${PAID}. With Guardrails, ${year(7)} spends about $17,000.`)
    expect(first).not.toContain('the last of your savings')
  })

  it('the rule out in the plan’s last year: why that year leaves nothing, and the plan as entered’s lowest year before it', () => {
    // The plan as entered lasts.
    expect(said(lane([0])).split(' With Guardrails, the money')[1]).toBe(
      ' ran out that year, and nothing is left to spend. The bills take all your other income that year. Those are tax, health costs, loan payments, long-term care and purchases. B9 doesn’t work out what goes unpaid.',
    )
    // One of them on their own that year: what the plan asks for, whether the year paid nothing or something. ($51,500
    // prints whole beside a part of $0, whose own step is $100, and on the line's $1,000 beside $30,000.)
    const alone = (paid: number) => said({ ...lane([paid], null, [51_500]), meta: until(2) }).split(` In ${year(3)}, the plan’s last year, `)[1]!.split(' With Guardrails')[0]
    expect([alone(0), alone(30_000)]).toEqual(['your plan asks for about $51,500 for one of you.', 'your plan asks for about $52,000 for one of you.'])
    const ends = (rows: Parameters<typeof inputOf>[1]) => said(rows).split(`With Guardrails, the money ran out in ${year(3)}. That year `)[1]
    // Out with it that very year, or years sooner.
    expect(ends(lane([0], { out: 3, paid: [0] }))).toBe(`comes to nothing either way. ${WHY_NAMED}`)
    expect(ends(lane([0], { out: 1, paid: [25_000, 12_000, 0] }))).toBe(`comes to nothing either way. After your money runs out, your spending comes from ${PAID}. ${WHY}`)
    expect(ends(lane([30_000], { out: 1, paid: [25_000, 0, 12_000] }))).toBe(
      `comes to about $30,000 with Guardrails and about $12,000 as entered. With Guardrails, part of that is the last of your savings. After your money runs out, your spending comes from ${PAID}. With spending as entered, the years before ${year(3)} spend as little as $0. ${WHY}`,
    )
  })

  it('years the plan itself has nothing for: never called a shortfall; they close the line in place of the last year’s figure, and a reason after them is an earlier year’s', () => {
    // Every budget line ends before year 6 of 8: $60,000 asked for in years 3 to 5, $0 from 6 on, paid $20,000 and $14,000 after
    // a run-out year of $30,000.
    const asked = [ASK, ASK, ASK, 0, 0, 0]
    const ruled = [30_000, 20_000, 14_000, 0, 0, 0]
    const CLOSE = ` In ${year(6)}, ${year(7)} and ${year(8)} your plan asks for no spending.`
    const EARLIER = ` In an earlier year that leaves nothing, ${BILLS}`
    expect(after(lane(ruled, { out: 3, paid: ruled }, asked))).toBe(`.${CLOSE}`)
    expect(after(lane(ruled, null, asked))).toBe(`.${CLOSE}`)
    // A what-if's own words; and a year before them that leaves nothing of the $60,000 its plan has.
    const short = [30_000, 20_000, 0, 0, 0, 0]
    expect(after(lane(short, null, asked), { self: 'this what-if' })).toBe(`.${CLOSE.replace('your plan', 'this what-if')}${EARLIER}`)
    expect(after(lane(short, { out: 3, paid: short }, asked))).toBe(`.${CLOSE}${EARLIER}`)
    // Four and more read as a span. And where the rule lasts, over the chart's own rows ($0 asked for in year 2).
    expect(after(lane([30_000, 0, 0, 0, 0], null, [ASK, 0, 0, 0, 0]))).toBe(`. From ${year(4)} to ${year(7)} your plan asks for no spending.`)
    const rows = drawn.map((r, t) => (t === 2 ? ROW(2, { test: TEST(1), livingTaken: 0, livingEntered: 0 }) : r))
    expect(after(lasting([25_000, 0], rows))).toBe(`. In ${year(2)} your plan asks for no spending.`)
    expect(after(lasting([0, 0], rows))).toBe(`. In ${year(2)} your plan asks for no spending.${EARLIER}`)
    // The rule out in the plan's last year, one its plan has nothing for: no "$0", no reason, and no last of the savings.
    expect(said(lane([0], null, [0])).endsWith(` In ${year(3)}, the plan’s last year, your plan asks for no spending. With Guardrails, the money ran out that year.`)).toBe(true)
    // Long-term care's box stops the spending in that same year: care is the reason given, not the plan's own figures.
    const boxed = lane([0], null, [0])
    expect(said({ ...boxed, meta: { ...boxed.meta, careStopsFrom: year(3) } }).endsWith(` In ${year(3)}, the plan’s last year, care has stopped your plan’s spending. With Guardrails, the money ran out that year.`)).toBe(true)
  })

  it('a blank out-of-pocket medical card: "health premiums", and any medical counted in the spending figure still to pay, in all three forms (Probability’s own words)', () => {
    const STILL = 'Any medical costs you counted in your spending figure have to come out of that too.'
    const ruled = [30_000, 0, 12_300, 40_000]
    const empty = [30_000, 12_300, 0]
    const blank = { medicalBlank: true }
    for (const [i, rows] of [lane(ruled, { out: 3, paid: ruled }), lane(ruled), lasting([0, 10_000]), lane(empty, { out: 3, paid: empty }), lane(empty), lasting([25_400, 0])].entries()) {
      const words = said(rows, blank)
      expect(words, String(i)).toContain('your other income. That income pays these bills first: tax, health premiums, loan payments, long-term care and purchases.')
      expect(words.split(STILL), String(i)).toHaveLength(2)
      expect(words, String(i)).toContain('In a year that leaves nothing, the bills take all your other income. B9')
      expect(words, String(i)).not.toContain('health costs')
      // Right after what the last year pays (or after the source, where it leaves nothing), before the plan's own figure and
      // any year that leaves nothing.
      expect(words.split(` ${STILL} `)[0], String(i)).toMatch(/( \d{4} spends about [^.]*| purchases)\.$/)
      expect(words.split(` ${STILL} `)[1], String(i)).toMatch(/^Your plan asks for |nothing is left to spend/)
      expect(said(rows), `${i}, a filled card`).not.toMatch(/health premiums|Any medical costs/)
    }
    // No later year paid a dollar, so no source sentence names the bills: the reason does, once, in the blank card's words.
    expect(said(lane([0, 0, 0]), blank)).toContain('the bills take all your other income. Those are tax, health premiums, loan payments, long-term care and purchases. B9')
    expect(copy.probabilityRuleAfterRunOutHeadMedicalBlank.endsWith(` ${STILL}`)).toBe(true)
  })

  it('a year paid no more than the plan has never prints as more of it by its rounding; one truly above it prints as it is', () => {
    // $46,500 of $46,500 is $47,000 on its own $1,000; $51,150 of $46,500 (a rule's raised last ask) is $51,000. A lowest
    // year paid in full prints the plan's figure for it too ($12,700 of $12,700), never $13,000.
    const alone = (ruled: number, low = 30_000) => lane([30_000, low, ruled], { out: 3, paid: [30_000, low, 46_500] }, [ASK, low === 12_700 ? low : ASK, 46_500])
    const LOW = (fig: string) => ` The years before ${year(5)} spend as little as about $${fig} either way.`
    expect(after(alone(46_500))).toBe(`. ${year(5)} spends about $46,500 either way. Your plan asks for $46,500.${LOW('30,000')}`)
    expect(after(alone(51_150))).toBe(`. ${year(5)} spends about $51,000 with Guardrails and about $46,500 as entered. Your plan asks for $46,500.${LOW('30,000')}`)
    expect(after(alone(46_500, 12_700))).toBe(`. ${year(5)} spends about $46,500 either way. Your plan asks for $46,500.${LOW('12,700')}`)
    // Under the plan by more than its rounding: its own step, as before ($43,660 is $44,000).
    expect(after(alone(43_660))).toContain(`${year(5)} spends about $44,000 with Guardrails`)
    // The step-down note's figure too: $46,500 paid, where one of them has $46,500 for the year.
    expect(guard(inputOf(GUARDRAILS, { ...lane([30_000, ASK, 46_500], { out: 3, paid: [30_000, ASK, 46_500] }, [ASK, ASK, 46_500]), meta: until(4) }, 'steady')).spendNotes).toContain(
      `In ${year(5)} one of you is on your own. That year paid about $46,500 (the dashed line). Your plan asks for $46,500 for one of you.`,
    )
  })

  it('a year paid less than the plan has never prints at its figure: the next finer step until it prints under it', () => {
    // $125,718 of $129,000 rounds to $130,000 on $10,000, so it prints on $1,000; $128,960 rounds to $129,000 there too, so on
    // $100 to $129,000 again, and on $10; 40 cents short is a dollar under. $124,000 rounds under $129,000 on its own step.
    const of = (paid: number) => lane([30_000, 172_000, paid], { out: 3, paid: [30_000, 172_000, paid] }, [172_000, 172_000, 129_000])
    for (const [paid, fig] of [[125_718, '126,000'], [128_960, '128,960'], [128_999.6, '128,999'], [124_000, '120,000'], [129_000, '129,000']] as const)
      expect(after(of(paid)), String(paid)).toContain(`. ${year(5)} spends about $${fig} either way. Your plan asks for $129,000. The years before`)
  })

  it('both out in one year, the first death later: the note says what that year paid, never the ask alone; a death in or before that run-out keeps the ask', () => {
    const asked = (alone: number) => [3, 4, 5, 6].map((t) => (t < alone ? ASK : 45_000))
    const note = (alone: number, enteredOut: 3 | 5) => {
      const paid = { 3: [30_000, 21_000, 20_589, 20_400], 5: [25_000, 20_400] }[enteredOut]
      const rows = { ...lane([30_000, 21_000, 20_589, 20_400], { out: enteredOut, paid }, asked(alone)), meta: until(alone - 1) }
      return guard(inputOf(GUARDRAILS, rows, 'steady')).spendNotes.filter((n) => n.includes('on your own'))
    }
    expect(note(5, 3)).toEqual([`In ${year(5)} one of you is on your own. That year paid about $21,000 (the dashed line). Your plan asks for $45,000 for one of you.`])
    const ASKED = `In ${year(4)} one of you is on your own. Spending as entered steps down to $45,000 that year, your plan’s figure for one person.`
    expect(note(4, 5)).toEqual([ASKED])
    expect(note(3, 3)).toEqual([ASKED.replace(String(year(4)), String(year(3)))])
  })

  it('the engine’s own household (the health seed on $585,000, both claiming at 70, at the default Guardrails): nothing before the first claim in 2035, said as the lowest, with no year named', () => {
    // Alex is 61 and Sam 59 in 2026, so the first benefit starts in 2035 (61 + 9 = 70). Neither has other income, so a year
    // after the money is gone and before 2035 has none at all, worked by hand: nothing for living. The run-out year, 2033,
    // pays nothing either: the last savings went to its premiums and medical (the engine's own figure).
    const base = S.health!
    const draft = {
      ...base,
      people: base.people.map((p) => ({ ...p, socialSecurityClaimAge: 70 })),
      enteredAccounts: base.enteredAccounts.map((a) => ({ ...a, valueToday: Math.round(a.valueToday! * 0.3), ...(a.basis === undefined ? {} : { basis: Math.round(a.basis * 0.3) }) })),
      spendingStyle: guardrailsAtDefaults(),
      holdFigureReal: 46_800,
    } as unknown as ScenarioDraft
    expect([draft.startCalendarYear, ...draft.people.map((p) => p.currentAge), draft.enteredAccounts.reduce((a, x) => a + x.valueToday!, 0), draft.incomeStreams ?? []], '[test setup] the household').toEqual([2026, 61, 59, 585_000, []])
    const l = laneFor(headlineAnswer(draft), 'health on $585,000')
    const rows = readyOf(l.rows)
    const ruled = rows.ruleLivingFromRunOut!.steady!
    expect([ruled.fromYear, rows.enteredRanOut!.steady, ...ruled.living.slice(0, 3).map((v) => Math.round(v * 100) > 0)], 'both out in 2033, the first dollar for living in 2035').toEqual([2033, 2033, false, false, true])
    expect(after(rows, { settings: l.settings, lineEnds: l.lineEnds, medicalBlank: l.medicalBlank })).toBe(`. 2057 spends about $17,000 either way. Your plan asks for $55,500 for one of you. The years before 2057 spend as little as $0 either way. ${WHY}`)
  })

  it('the engine’s own households whose income starts late or never covers their bills: both totals kept, the close from the lane’s own lists, the reason once', () => {
    // `span`, both out in 2029. From there to 2057, by the lane's list, the years before the claims pay $0 (2030) to about
    // $1,000, and the last pays about $35,200 of the $51,000 its one person has (75% of $68,000: $72,000 less $4,000 medical).
    const span = spanLane()
    expect(after(readyOf(span.rows))).toBe(`. 2057 spends about $36,000 either way. Your plan asks for $51,000 for one of you. The years before 2057 spend as little as $0 either way. ${WHY}`)
    // `early_claims`, both out in 2033, nothing from then through 2035, the first benefit in 2036; the last year pays
    // $11,595 of $45,000 (75% of $60,000).
    const early = earlyClaimsLane()
    expect(after(readyOf(early.rows))).toBe(`. 2060 spends about $12,000 either way. Your plan asks for $45,000 for one of you. The years before 2060 spend as little as $0 either way. ${WHY}`)
    // `held_medical`: out in 2037, which pays $42,143. By hand: the savings, a tenth of them in cash, at 1.024089 a year open
    // it with $39,515.78 ($39,932.87 at the 1.024231 of cash as bonds). Add the two benefits, $44,719.20. Take $3,496.78 of
    // tax, $10,581.54 of Medicare and its extras, and $28,013.52 of medical ($23,000 grown 11 years). Then $5,308 falling to $2,750 in 2041, and from 2042, one of them on their own, nothing.
    const held = heldMedicalLane()
    expect(readyOf(held.rows).ruleLivingFromRunOut!.steady!.living.map((v) => Math.round(v)), '[test setup] held_medical').toEqual([42_143, 5_308, 4_473, 3_621, 2_750, 0, 0, 0, 0, 0, 0])
    expect(after(readyOf(held.rows))).toBe(`. From 2042 on nothing is left to spend, either way. In 2047 your plan asks for $36,000 for one of you. ${WHY}`)
    for (const l of [span, early, held]) {
      const rows = readyOf(l.rows)
      const words = said(rows)
      const ruled = rows.ruleLivingFromRunOut!.steady!
      const paid = rows.enteredLivingPaid!.steady!
      const sum = (living: readonly number[]) => living.reduce((a, v) => a + v, 0)
      const before = rows.steady.filter((r) => !r.ranOut).reduce((a, r) => a + r.ruleYear!.livingTaken!, 0)
      // "… adds up to about $A … it is about $B … The years from Y come to about $C with Guardrails and about $D as entered."
      const figs = [...words.matchAll(/about \$([\d,]+)/g)].slice(0, 4).map((m) => Number(m[1]!.replace(/,/g, '')))
      const want = [before + sum(ruled.living), sum(paid.living), sum(ruled.living), sum(paid.living.slice(ruled.fromYear - paid.fromYear))]
      for (const [i, w] of want.entries()) expect(Math.abs(figs[i]! - w), `${words}: ${w}`).toBeLessThanOrEqual(500)
      expect(words.split('that leaves nothing,'), 'the reason once').toHaveLength(2)
    }
  })

  it('no paragraph names a year after the run-out but the last one, the plan’s own empty years, and where nothing is left to the end, the year that starts: not on the engine’s households, and not on the hand lanes', () => {
    const namesOnly = (rows: Extract<RuleRows, { kind: 'ready' }>, future: 'steady' | 'rough', settings: SpendingRule, allowed: readonly number[]) => {
      const i = inputOf(settings, rows, future)
      const words = line(settings.style === 'guardrails' ? guard(i) : floorCeilingChart(i)!)
      const ruleOut = rows[future]!.at(-1)!.ranOut ? START + rows[future]!.at(-1)!.t : null
      const enteredOut = rows.enteredRanOut![future]!
      const first = Math.min(ruleOut ?? Infinity, enteredOut ?? Infinity)
      // Each side's run-out year, and the year before the rule's, where its own sum stops.
      const own = [ruleOut, ruleOut === null ? null : ruleOut - 1, enteredOut]
      expect(Number.isFinite(first), '[test setup] a side runs out').toBe(true)
      // Each side's run of nothing to the plan's last year, read off its list by its last paid year; none where the plan has
      // nothing for that last year.
      const last = allowed.at(-1)!
      const since = (list: EnteredLater | undefined, from: number | null): number[] => {
        if (list === undefined || from === null || allowed.length > 1) return []
        const start = Math.max(from, list.fromYear + list.living.findLastIndex((v) => v > 0) + 1)
        return start <= last ? [start] : []
      }
      const starts = [...since(rows.ruleLivingFromRunOut?.[future], ruleOut), ...since(rows.enteredLivingPaid?.[future], enteredOut)]
      const named = [...new Set([...words.matchAll(/\b20\d\d\b/g)].map((m) => Number(m[0])))].filter((y) => y > first)
      expect(named.filter((y) => !own.includes(y) && !allowed.includes(y) && !starts.includes(y)), words).toEqual([])
      for (const y of starts) expect(words).toContain(y === last ? ` ${y}` : `rom ${y} on`)
      return starts
    }
    for (const [l, last] of [[spanLane(), 2057], [earlyClaimsLane(), 2060], [heldMedicalLane(), 2047]] as const)
      for (const future of ['steady', 'rough'] as const) expect(namesOnly(readyOf(l.rows), future, l.settings, [last]), String(last)).toEqual(last === 2047 ? [2042, 2042] : [])
    namesOnly(readyOf(BASE.rows), 'rough', BASE.settings, [2049])
    const mixed = [30_000, 0, 9_000, 0, 12_300, 40_000]
    const empties = [30_000, 0, 9_000, 0, 0, 0]
    for (const settings of [GUARDRAILS, FC]) {
      for (const rows of [lane(mixed), lane(mixed, { out: 2, paid: [25_000, ...mixed] }), lane(mixed, { out: 5, paid: [9_000, 0, 12_300, 40_000] })]) namesOnly(rows, 'steady', settings, [year(8)])
      // A year of nothing, a paid one, then nothing to the end: the second start alone may be named.
      expect(namesOnly(lane([30_000, 0, 9_000, 0, 0, 0]), 'steady', settings, [year(8)])).toEqual([year(6)])
      namesOnly(lasting([0, 12_300]), 'steady', settings, [year(2)])
      namesOnly(lane(empties, null, [ASK, ASK, ASK, 0, 0, 0]), 'steady', settings, [year(6), year(7), year(8)])
    }
  })
})

// ── The years after the rule's money runs out, drawn (the after-run-out plan's U12) ──────────────────────────────────
describe('the rule charts draw every year to the plan’s last', () => {
  const FC: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }
  const both = <T,>(v: T) => ({ steady: v, rough: v })
  const out = (t: number, ry: Partial<LedgerRuleYear> = {}): LedgerYearRow => ({ ...ROW(t, ry), ranOut: true }) as LedgerYearRow
  const BOUNDS = { lower: 0.85 * 60_000, upper: 1.2 * 60_000 }
  const drawn = [0, 1, 2].map((t) => ROW(t, { test: TEST(1), livingTaken: 60_000, bounds: BOUNDS }))
  const dashed = (v: { readonly spend: GuardrailsChartView['spend'] }) => v.spend.lines.find((l) => l.id === 'entered')!.points
  const draw = (l: ReturnType<typeof ruleLaneOf>, future: 'steady' | 'rough') => {
    const input = { ...inputOf(l.settings, readyOf(l.rows), future), lineEnds: l.lineEnds, medicalBlank: l.medicalBlank }
    return l.settings.style === 'guardrails' ? guard(input) : floorCeilingChart(input)!
  }
  const typed = (startingRate: number) => {
    const base = BG_842
    return laneFor(headlineAnswer({ ...base, spendingStyle: { ...(base.spendingStyle as GuardrailsSettings), startingRate } } as ScenarioDraft), `budgetguardrails typed ${startingRate}`)
  }
  const mortgage = (style: SpendingRule) => laneFor(headlineAnswer({ ...S.mortgage!, holdFigureReal: 46_800, spendingStyle: style } as ScenarioDraft), 'mortgage with a style')

  it('through the engine, every shape: each year from the rule’s run-out on is the lane’s own list, both sides, to the plan’s last year', () => {
    // [the lane, the future, the rule's run-out, the plan as entered's, the plan's last year]. The last years by hand:
    // Alex, 68 in 2026, lives to 91 (2026 + 23 = 2049); the mortgage couple's Sam, 65, to 91 (2052).
    const at8 = typed(0.08)
    const at55 = typed(0.055)
    for (const [name, l, future, ruleOut, enteredOut, last] of [
      ['the rule alone', at8, 'steady', 2043, null, 2049],
      ['both, the rule first', at8, 'rough', 2042, 2044, 2049],
      ['both, as entered first', at55, 'rough', 2047, 2044, 2049],
      ['both in one year', spanLane(), 'steady', 2029, 2029, 2057],
      ['the plan’s last year', at55, 'steady', 2049, null, 2049],
      ['Floor and Ceiling, both in one year', mortgage(floorCeilingAtDefaults()), 'steady', 2048, 2048, 2052],
      ['Floor and Ceiling, as entered first', mortgage(floorCeilingAtDefaults()), 'rough', 2044, 2041, 2052],
    ] as const) {
      const rows = readyOf(l.rows)
      const shown = future === 'steady' ? rows.steady : rows.rough!
      expect([START + shown.at(-1)!.t, shown.at(-1)!.ranOut, rows.enteredRanOut![future]], `[test setup] ${name}`).toEqual([ruleOut, true, enteredOut])
      const v = draw(l, future)
      const years = Array.from({ length: last - ruleOut + 1 }, (_, i) => ruleOut + i)
      expect([v.years.through, v.ranOut?.year], name).toEqual([last, ruleOut])
      const ruled = rows.ruleLivingFromRunOut![future]!
      expect(v.spend.taken.filter((p) => p.year >= ruleOut).map((p) => [p.year, p.value]), name).toEqual(years.map((y) => [y, ruled.living[y - ruled.fromYear]]))
      const list = enteredOut === null ? rows.enteredLivingFromRuleRunOut![future]! : rows.enteredLivingPaid![future]!
      expect(dashed(v).filter((p) => p.year >= ruleOut), name).toEqual(years.map((y) => ({ year: y, value: list.living[y - list.fromYear] })))
      // One point a year from the first to the last, on both series: no gap at the run-out and no year twice.
      const all = Array.from({ length: last - v.years.from + 1 }, (_, i) => v.years.from + i)
      expect([v.spend.taken.map((p) => p.year), dashed(v).map((p) => p.year)], name).toEqual([all, all])
      if (v.kind === 'guardrails') {
        // The check beside it: a blank slot for each of those years, never a bar.
        expect(v.check.blanks.filter((b) => b.year >= ruleOut).map((b) => b.year), name).toEqual(years)
        expect(v.check.bars.some((b) => b.year >= ruleOut), name).toBe(false)
      }
    }
    // The household the plan quotes (AE3), the typed-8% household's own years above: $62,460 in 2043, not the $68,546.50 its row asked
    // for, and $5,925 in 2049; as entered $51,500 a year.
    const v = draw(at8, 'steady')
    expect(v.spend.taken.slice(-7).map((p) => Math.round(p.value))).toEqual([62_460, 7_734, 7_387, 7_033, 6_672, 6_302, 5_925])
    expect(dashed(v).slice(-7).map((p) => p.value)).toEqual(Array.from({ length: 7 }, () => 51_500))
  })

  it('a rule that lasts draws its rows alone, point for point (budgetguardrails and floorceiling as shipped, both futures)', () => {
    for (const key of ['budgetguardrails', 'floorceiling'] as const)
      for (const future of ['steady', 'rough'] as const) {
        const rows = readyOf(lane(key).rows)
        const shown = future === 'steady' ? rows.steady : rows.rough!
        const v = draw(lane(key), future)
        expect(shown.at(-1)!.ranOut, '[test setup] the rule lasts').toBe(false)
        expect(v.spend.taken.map((p) => [p.year, p.value]), `${key} ${future}`).toEqual(shown.map((r) => [START + r.t, r.ruleYear!.livingTaken]))
        expect([v.years.through, v.ranOut], `${key} ${future}`).toEqual([START + shown.at(-1)!.t, undefined])
      }
  })

  it('Floor and Ceiling: “as entered” is said to the run-out and no further, in print and in the description, steady and rough', () => {
    const v = draw(mortgage(floorCeilingAtDefaults()), 'steady') as NonNullable<ReturnType<typeof floorCeilingChart>>
    // Council G: the steady sentence leads the lead, with the can't-show clause and the pointer.
    const STEADY = 'In a steady market Floor and Ceiling never moves spending, for any plan. So spending stays as entered until your money runs out, and this view can’t show what it costs. The Rough market view shows it at work. Probability shows what it costs across many futures.'
    expect(v.lead.startsWith(`${STEADY} `)).toBe(true)
    expect(v.notes.some((n) => n.includes('never moves spending'))).toBe(false)
    const rough = floorCeilingChart(inputOf(FC, { ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, 3) }, 'rough'))!
    expect(rough.notes).toContain('In this future your spending stayed as entered until the money ran out.')
    for (const c of [v, rough]) expect(JSON.stringify([c.lead, c.notes, c.metrics, c.spend])).not.toContain('as entered every year')
  })

  it('the two lines and the two limits stop the year before the run-out, though the other future’s records run on', () => {
    // Steady: out in year 3 of 5. Rough: funded to year 5, both moves open and the limits recorded in every year.
    const rows = { ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, null), rough: [0, 1, 2, 3, 4, 5].map((t) => ROW(t, { test: TEST(1), bounds: BOUNDS })) }
    const funded = [0, 1, 2].map(year)
    const g = guard(inputOf(GUARDRAILS, rows, 'steady'))
    expect(g.check.lines.map((l) => [l.id, l.points.map((p) => p.year)])).toEqual([['cut', funded], ['raise', funded]])
    // Nor is the stop put down to the rule's age: the no-check sentence says why.
    expect(g.checkNotes).toEqual([`From ${year(3)} on Guardrails makes no check: no savings are left to compare.`])
    expect(guard(inputOf(GUARDRAILS, rows, 'rough')).check.lines.map((l) => l.points.at(-1)!.year)).toEqual([year(5), year(5)])
    const fc = floorCeilingChart(inputOf(FC, rows, 'steady'))!
    expect(fc.spend.lines.map((l) => [l.id, l.points.at(-1)!.year])).toEqual([['entered', year(5)], ['lower', year(2)], ['upper', year(2)]])
  })

  it('the dollar top holds a later year drawn above every row, one value in both futures, and never the ask of a plan out of money', () => {
    // Only the steady future runs out; each row is at $60,000 and the top without a later year is $80,000 (60,000 / 0.8 is
    // 75,000) for Guardrails.
    const lasts = [0, 1, 2, 3, 4, 5].map((t) => ROW(t, { test: TEST(1), livingTaken: 60_000, bounds: BOUNDS }))
    const of = (over: Partial<LaneFacts>) => ({ ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, 3), ...over, rough: lasts, enteredRanOut: { steady: year(3), rough: null } })
    const tops = (rows: ReturnType<typeof of>) => (['steady', 'rough'] as const).flatMap((f) => [guard(inputOf(GUARDRAILS, rows, f)).spend.top, floorCeilingChart(inputOf(FC, rows, f))!.spend.top])
    const quiet = tops(of({}))
    const list = (last: number) => ({ steady: { fromYear: year(3), living: [60_000, 60_000, last] }, rough: undefined })
    const paid = (last: number) => ({ steady: { fromYear: year(0), living: [60_000, 60_000, 60_000, 25_000, 10_000, last] }, rough: undefined })
    for (const [who, high] of [['the rule', tops(of({ ruleLivingFromRunOut: list(150_000) }))], ['as entered', tops(of({ enteredLivingPaid: paid(150_000) }))]] as const) {
      for (const t of high) expect(t, who).toBeGreaterThanOrEqual(150_000)
      expect([high[0], high[1]], `${who}: one top in both futures`).toEqual([high[2], high[3]])
    }
    // Asked for and never paid: not drawn, so the scale does not read it.
    expect(tops(of({ enteredLivingFromRuleRunOut: list(150_000) }))).toEqual(quiet)
    expect(quiet.every((t) => t < 150_000), '[test setup] the rows alone stand under it').toBe(true)
  })

  it('the check says once why its later years are blank, in print and in its description, and each blank year speaks it', () => {
    const NONE = `From ${year(3)} on Guardrails makes no check: no savings are left to compare.`
    const at = (v: GuardrailsChartView, t: number) => v.check.blanks.find((b) => b.year === year(t))!.point
    const count = (v: GuardrailsChartView, s: string) => [v.checkNotes.filter((n) => n === s).length, v.check.description.split(s).length - 1]
    const v = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(3)]), ...laneAfter(3, null) }, 'steady'))
    expect(count(v, NONE)).toEqual([1, 1])
    expect([3, 4, 5].map((t) => at(v, t))).toEqual([3, 4, 5].map((t) => `Year ${year(t)}: ${NONE}`))
    // The plan as entered out first: its own "From YEAR the rule makes no check" covers them, so this one stays away.
    const stopped = [...drawn.slice(0, 2), ROW(2, { events: RULE_EVENT.noRails, noRailsCause: 'ran-out-as-entered' }), out(3)]
    const first = guard(inputOf(GUARDRAILS, { ...fixtureRows(stopped), ...laneAfter(3, 2) }, 'steady'))
    const COVERS = slots.rdRuleNoRails('ran-out-as-entered', [year(2)])
    expect([count(first, COVERS), first.checkNotes.join(' ').includes('no savings are left')]).toEqual([[1, 1], false])
    expect(at(first, 5)).toBe(`Year ${year(5)}: ${COVERS}`)
    // So does the steady path's own stop.
    const steadyGone = [...drawn.slice(0, 2), ROW(2, { events: RULE_EVENT.noRails, noRailsCause: 'no-steady-savings' }), out(3)]
    const gone = guard(inputOf(GUARDRAILS, { ...fixtureRows(steadyGone), ...laneAfter(3, null) }, 'steady'))
    expect([at(gone, 4), gone.checkNotes.join(' ').includes('no savings are left')]).toEqual([`Year ${year(4)}: ${slots.rdRuleNoRails('no-steady-savings', [year(2)])}`, false])
    // A funded year with no savings right before the run-out joins the one sentence; an earlier one alone keeps its own.
    const none = (t: number) => ROW(t, { events: RULE_EVENT.noRails, noRailsCause: 'no-reading' })
    const tail = guard(inputOf(GUARDRAILS, { ...fixtureRows([none(0), drawn[1]!, none(2), out(3)]), ...laneAfter(3, null) }, 'steady'))
    const FROM_2 = `From ${year(2)} on Guardrails makes no check: no savings are left to compare.`
    expect(tail.checkNotes.filter((n) => n.includes('no savings are left'))).toEqual([`In ${year(0)} Guardrails makes no check: no savings are left to compare.`, FROM_2])
    expect([2, 3].map((t) => at(tail, t))).toEqual([2, 3].map((t) => `Year ${year(t)}: ${FROM_2}`))
    // The run-out in the plan's last year: that one year, with no word of a later one.
    const one = { ...fixtureRows([...drawn, out(3)]), enteredRanOut: both(null), enteredSavingsLeft: both(1), enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: [60_000] }), ruleLivingFromRunOut: both({ fromYear: year(3), living: [30_000] }) }
    expect(guard(inputOf(GUARDRAILS, one, 'steady')).checkNotes[0]).toBe(`In ${year(3)} Guardrails makes no check: no savings are left to compare.`)
  })

  it('each chart’s description says the rule’s run-out in the page’s own line, once', () => {
    for (const [l, future] of [[typed(0.08), 'steady'], [typed(0.08), 'rough'], [mortgage(floorCeilingAtDefaults()), 'rough'], [typed(0.055), 'steady']] as const) {
      const v = draw(l, future)
      const line = v.metrics.find((m) => m.includes('the money ran out in') && m.startsWith('In the '))!
      expect(line, future).toContain(`the money ran out in ${v.ranOut!.year}, at `)
      for (const d of [v.spend.description, ...(v.kind === 'guardrails' ? [v.check.description] : [])]) expect(d.split(line), future).toHaveLength(2)
    }
  })

  it('each later year speaks both sides’ figures and who is out of money; the run-out year what it paid beside what it asked for', () => {
    // The run-out year asked for $48,622 and paid $46,922.40; then $12,029, 40 dollars, nothing. As entered: $60,000 in full
    // in year 3, $18,371 in year 4, its own run-out, then $12,029 and nothing.
    const rows = (over: Partial<LaneFacts> = {}) => ({
      ...fixtureRows([...drawn, out(3, { livingTaken: 48_622 })]),
      enteredRanOut: both(year(4)),
      enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: [60_000, 60_000, 60_000, 60_000] }),
      ruleLivingFromRunOut: both({ fromYear: year(3), living: [46_922.4, 12_029, 40, 0] }),
      enteredLivingPaid: both({ fromYear: year(0), living: [60_000, 60_000, 60_000, 60_000, 18_371, 12_029, 0] }),
      ...over,
    })
    const said = (v: { readonly spend: GuardrailsChartView['spend'] }) => v.spend.taken.slice(3).map((p) => p.point)
    const words = (G: string) => [
      `Year ${year(3)}: the money ran out with ${G}. That year paid ~$46,922 of the ~$48,622 it asked for. With spending as entered, it paid ~$60,000.`,
      `Year ${year(4)}: with no savings left, it spent ~$12,000 with ${G}. With spending as entered, the money ran out that year, and it spent ~$18,000.`,
      `Year ${year(5)}: with no savings left, it spent less than $100 with ${G}. With spending as entered, the money ran out too, and it spent ~$12,000.`,
      `Year ${year(6)}: with no savings left, it spent nothing with ${G}. With spending as entered, the money ran out too, and it spent nothing.`,
    ]
    expect(said(guard(inputOf(GUARDRAILS, rows(), 'steady')))).toEqual(words('Guardrails'))
    expect(said(floorCeilingChart(inputOf(FC, rows(), 'steady'))!)).toEqual(words('Floor and Ceiling'))
    // A plan as entered that lasts: its spending in full, its own figure, and no word of savings gone.
    const lasts = rows({ enteredRanOut: both(null), enteredSavingsLeft: both(200_000), enteredLivingFromRuleRunOut: both({ fromYear: year(3), living: [60_000, 51_500, 51_500, 51_500] }) })
    expect(said(guard(inputOf(GUARDRAILS, lasts, 'steady')))[1]).toBe(`Year ${year(4)}: with no savings left, it spent ~$12,000 with Guardrails. With spending as entered, it spent ~$51,500.`)
    const first = (over: Partial<LaneFacts>, ask = 48_622) =>
      guard(inputOf(GUARDRAILS, { ...rows(over), steady: [...drawn, out(3, { livingTaken: ask })], rough: null }, 'steady')).spend.taken[3]!.point
    const ruled = (v: number) => ({ ruleLivingFromRunOut: both({ fromYear: year(3), living: [v, 0, 0, 0] }) })
    // Both sides' figures in whole dollars that year, so two that paid alike never read apart; the plan as entered's own
    // run-out said by when it came.
    const paidFrom = (at: number, v: number) => ({ enteredRanOut: both(year(at)), enteredLivingPaid: both({ fromYear: year(0), living: [60_000, 60_000, 60_000, v, 0, 0, 0] }) })
    expect(first({ ...ruled(41_864), ...paidFrom(3, 41_864) })).toBe(`Year ${year(3)}: the money ran out with Guardrails. That year paid ~$41,864 of the ~$48,622 it asked for. With spending as entered, the money ran out that year too, and it paid ~$41,864.`)
    expect(first({ ...ruled(0), ...paidFrom(2, 0) })).toBe(`Year ${year(3)}: the money ran out with Guardrails. That year paid nothing of the ~$48,622 it asked for. With spending as entered, the money had run out in ${year(2)}, and it paid nothing.`)
    // Cents short is a dollar under, never the ask's own figure; paid in full says so; a plan with nothing for living that year.
    expect(first(ruled(48_621.6))).toContain('. That year paid ~$48,621 of the ~$48,622 it asked for.')
    expect(first(ruled(48_622))).toContain('. That year paid ~$48,622, all it asked for.')
    expect(first(ruled(0), 0)).toContain('. That year paid nothing, and asked for nothing.')
  })

  it('a lane that says nothing of the plan as entered draws that line over its rows alone, and its later years speak the rule’s side', () => {
    const { enteredRanOut: _none, ...lists } = laneAfter(3, null)
    const v = guard(inputOf(GUARDRAILS, { ...fixtureRows([...drawn, out(3)]), ...lists }, 'steady'))
    expect(dashed(v).map((p) => p.year)).toEqual([0, 1, 2].map(year))
    expect(v.spend.taken.map((p) => p.value)).toEqual([60_000, 60_000, 60_000, 30_000, 10_000, 10_000])
    expect(v.spend.taken.at(-1)!.point).toBe(`Year ${year(5)}: with no savings left, it spent ~$10,000 with Guardrails.`)
  })
})

// ── Council G (`docs/decisions/spending-rule-council-u11-read.md`, section G): which future the rule charts open on, and
// the words that open each future's lead ──────────────────────────────────────────────────────────────────────────────
describe('council G: the rough lead, the steady lead and its folded key metrics, on the seeds’ own rule rows', () => {
  const G = copy.spendStyleGuardrails
  const FC_NAME = 'Floor and Ceiling'
  const seedGuard = (key: string, future: 'steady' | 'rough', rows?: Extract<RuleRows, { kind: 'ready' }>) => {
    const l = lane(key)
    return guard(inputOf(l.settings, rows ?? readyOf(l.rows), future, false, l.enteredWhy))
  }

  it('every rule chart’s rough lead opens on the market’s scope and where its cost is read, before the explainer (Guardrails, Floor and Ceiling, a typed start)', () => {
    const rough = seedGuard('budgetguardrails', 'rough')
    expect(rough.lead.startsWith(`${slots.rdRuleRoughLead(G)} ${copy.rdRuleExplainerLead}`)).toBe(true)
    expect(slots.rdRuleRoughLead(G)).toBe('This rough market is one history, not a forecast. Markets can do worse. Probability shows what Guardrails costs across many futures.')
    const l = lane('floorceiling')
    expect(floorCeilingChart(inputOf(l.settings, readyOf(l.rows), 'rough'))!.lead.startsWith(`${slots.rdRuleRoughLead(FC_NAME)} ${copy.rdFloorCeilingLead}`)).toBe(true)
    // A typed start keeps its own explainer after the scope.
    const typed = guard(inputOf({ ...GUARDRAILS, startingRate: 0.04 }, fixtureRows([ROW(0, { test: TEST(1.27), watchedRate: 0.0508 }), ROW(1, { test: TEST(1.1) })]), 'rough'))
    expect(typed.lead.startsWith(`${slots.rdRuleRoughLead(G)} ${copy.rdRuleExplainerLead} You entered a starting share`)).toBe(true)
    // Never on the steady market.
    expect(seedGuard('budgetguardrails', 'steady').lead).not.toContain('one history')
  })

  it('the steady market the rule never acts on (budgetguardrails): the fact leads the lead; the totals and counts fold into one scoped line, the two run-out lines into one, the odds pointer last', () => {
    const v = seedGuard('budgetguardrails', 'steady')
    const fact = slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, G, true)
    expect(fact).toBe(
      'In a steady market Guardrails never moves spending, for any plan. That’s so when it starts from the share your plan draws in its first year with no one working. So every bar here is 100%, and this view can’t show what it costs. The Rough market view shows it at work. Probability shows what it costs across many futures.',
    )
    expect(v.lead.startsWith(`${fact} ${copy.rdRuleExplainerLead}`)).toBe(true)
    // The equal sums, read off the rows the old line printed: one figure on the key figure's own grain.
    const drawn = readyOf(lane('budgetguardrails').rows).steady.filter((r) => !r.ranOut && r.t >= 0 && r.ruleYear!.livingTaken !== undefined && r.ruleYear!.livingEntered !== undefined)
    const sum = drawn.reduce((s, r) => s + r.ruleYear!.livingTaken!, 0)
    expect(v.metrics).toEqual([slots.rdRuleSteadySame(G, formatDeltaDollar(sum), 2026, 2049), slots.rdRuleSteadyOut(G, null), slots.rdRuleOddsPointer(copy.probabilityRuleSelfPlan)])
    expect(v.metrics[0]).toBe('Guardrails never acts here, so your spending is the same with or without it: about $1,370,000 from 2026 to 2049.')
    expect(v.metrics[1]).toBe('With or without Guardrails, your money lasts in this steady market.')
    expect(v.metrics.some((m) => /^Guardrails made /.test(m))).toBe(false)
    // Item 5: no description says nothing fired, as no note does; the check's group hears the lead.
    expect(v.spend.description).not.toContain(copy.rdRuleNothingFired)
    expect(v.check.description).not.toContain(copy.rdRuleNothingFired)
    expect(v.check.description).not.toContain('never moves spending')
    expect(v.spendNotes).not.toContain(copy.rdRuleNothingFired)
    // The rough market of the same plan keeps its own lines: the totals pair, the counts, both run-out lines.
    const rough = seedGuard('budgetguardrails', 'rough')
    expect(rough.metrics.some((m) => /^Guardrails made /.test(m))).toBe(true)
    expect(rough.metrics.some((m) => m.startsWith('With or without'))).toBe(false)
  })

  it('a side whose rough market is refused: the steady leads point at Probability alone, never at a Rough view the menu cannot draw', () => {
    const rows = readyOf(lane('budgetguardrails').rows)
    const v = seedGuard('budgetguardrails', 'steady', { ...rows, rough: null })
    expect(v.lead.startsWith(`${slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, G, false)} ${copy.rdRuleExplainerLead}`)).toBe(true)
    expect(v.lead).not.toContain(copy.workbenchViewRough)
    expect(slots.rdRuleSteadyNeverActs('your plan', G, false).endsWith('So every bar here is 100%, and this view can’t show what it costs. Probability shows what it costs across many futures.')).toBe(true)
    const l = lane('floorceiling')
    const fc = floorCeilingChart(inputOf(l.settings, { ...readyOf(l.rows), rough: null }, 'steady'))!
    expect(fc.lead).toBe(`${slots.rdRuleFloorCeilingSteady(false, false)} ${copy.rdFloorCeilingLead}`)
    expect(fc.lead).not.toContain(copy.workbenchViewRough)
  })

  it('the run-out lines fold only where the lane’s facts agree: both out in one year names it; the rule out alone keeps both lines; the totals over a run-out never fold', () => {
    const end = (t: number) => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
    const quiet = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1) }), ROW(2, { test: TEST(1) }), end(3)]
    const both = guard(inputOf(GUARDRAILS, { ...fixtureRows(quiet), ...laneAfter(3, 3) }, 'steady'))
    const said = both.metrics.find((m) => m.startsWith(`With or without ${G}, the money ran out in ${year(3)}, at `))
    expect(said, both.metrics.join(' | ')).toMatch(/, in this steady market\. That year is hatched on both charts\. From then on the spending chart shows what each year still spends\. The plan runs to .*\.$/)
    expect(both.metrics.some((m) => m.startsWith('In the steady market, with Guardrails') || m.includes('in the same year'))).toBe(false)
    // Its totals keep the both-out line, which carries what each side paid after the run-out; the counts go.
    expect(both.metrics[0]!.startsWith('In this future, with Guardrails, your spending adds up to about $')).toBe(true)
    expect(both.metrics.some((m) => /^Guardrails made /.test(m))).toBe(false)
    // The rule out and the plan as entered lasting: no fold, both lines stand.
    const apart = guard(inputOf(GUARDRAILS, { ...fixtureRows(quiet), ...laneAfter(3, null) }, 'steady'))
    expect(apart.metrics.some((m) => m.startsWith('With or without'))).toBe(false)
    expect(apart.metrics).toContain(slots.rdRuleAsEnteredLastsRuleOut(G, false))
    // A lane with no entered fact folds nothing.
    const { enteredRanOut: _gone, ...bare } = readyOf(lane('budgetguardrails').rows)
    const unknown = seedGuard('budgetguardrails', 'steady', bare)
    expect(unknown.metrics).toContain(slots.rdRuleShortNone(G, true))
    expect(unknown.metrics.some((m) => m.startsWith('With or without'))).toBe(false)
  })

  it('item 6: a skip over a cut in one year stands clear of it, a mark’s height and a pixel above, and the top makes room for both; a chart with no such year keeps its scale', () => {
    const rows = [ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1.3), events: RULE_EVENT.cut | RULE_EVENT.skip }), ROW(2, { test: TEST(1) })]
    const v = guard(inputOf(GUARDRAILS, fixtureRows(rows), 'rough'))
    const at = (marks: GuardrailsChartView['spend']['marks'], id: string) => marks.find((m) => m.id === id)!.points.find((p) => p.year === year(1))!.value
    expect(at(v.spend.marks, 'skip') - at(v.spend.marks, 'cut')).toBeCloseTo(v.spend.top * RULE_MARK_STACK, 6)
    expect(at(v.spend.marks, 'skip') + v.spend.top * RULE_SPEND_MARK_ROOM, 'the stacked diamond inside the top').toBeLessThanOrEqual(v.spend.top)
    // On the shortest spending plot drawn (the phone's 82 px) the two centres stand a mark, its two half rings and a pixel apart.
    expect(RULE_MARK_STACK * 82).toBeGreaterThanOrEqual(12 + 1.5 + 1)
    // The same year with the cut alone: the scale the room above the highest figure gives ($60,000 / 0.8, then a nice step).
    const plain = guard(inputOf(GUARDRAILS, fixtureRows([rows[0]!, ROW(1, { test: TEST(1.3), events: RULE_EVENT.cut }), rows[2]!]), 'rough'))
    expect(plain.spend.top).toBe(80_000)
    expect(v.spend.top).toBeGreaterThan(plain.spend.top)
    // The shipped household the register names: budgetguardrails' rough future cuts and skips in 2034.
    const rough = seedGuard('budgetguardrails', 'rough')
    const y2034 = (id: string) => rough.spend.marks.find((m) => m.id === id)!.points.find((p) => p.year === 2034)?.value
    expect([y2034('cut') !== undefined, y2034('skip') !== undefined], '[test setup] 2034 carries a cut and a skip').toEqual([true, true])
    expect(y2034('skip')! - y2034('cut')!).toBeCloseTo(rough.spend.top * RULE_MARK_STACK, 6)
    expect(y2034('skip')! + rough.spend.top * RULE_SPEND_MARK_ROOM).toBeLessThanOrEqual(rough.spend.top)
  })

  it('the register’s entry, its part (b): each rule chart’s spoken description names the year the rule’s money runs out, in the line the page prints', () => {
    const end = (t: number) => ({ ...ROW(t, {}), ranOut: true }) as LedgerYearRow
    const rows = { ...fixtureRows([ROW(0, { test: TEST(1) }), ROW(1, { test: TEST(1.3), events: RULE_EVENT.cut }), ROW(2, { test: TEST(1) }), end(3)]), ...laneAfter(3, null) }
    const v = guard(inputOf(GUARDRAILS, rows, 'rough'))
    const line = v.metrics.find((m) => m.startsWith(`In the rough market, with ${G}, the money ran out in ${year(3)}`))
    expect(line, v.metrics.join(' | ')).toBeDefined()
    expect(v.check.description).toContain(line!)
    expect(v.spend.description).toContain(line!)
    const fc = floorCeilingChart(inputOf({ style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 } as SpendingRule, rows, 'rough'))!
    const fcLine = fc.metrics.find((m) => m.startsWith(`In the rough market, with ${FC_NAME}, the money ran out in ${year(3)}`))
    expect(fcLine, fc.metrics.join(' | ')).toBeDefined()
    expect(fc.spend.description).toContain(fcLine!)
  })

  it('a pick opens on the rough market only for Guardrails on a worked-out start or Floor and Ceiling, only where that side’s rough market is not refused', () => {
    const side = (rule: SideRule | undefined, id: 'compared' | 'alternative'): RunSide => ({ id, title: id, mid: id, rows: { kind: 'loading' }, ...(rule !== undefined ? { rule } : {}) })
    const rule = (settings: SpendingRule, roughRefused = false): SideRule => ({ settings, oneTimeYears: [], medicalBlank: false, roughRefused, rows: { kind: 'loading' } })
    const fc = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 } as SpendingRule
    const opens = (r: SideRule | undefined, chart: Parameters<typeof ruleChartOpensRough>[1] = 'rule:compared') => ruleChartOpensRough({ compared: side(r, 'compared'), alternative: null }, chart)
    expect(opens(rule(GUARDRAILS))).toBe(true)
    expect(opens(rule(fc))).toBe(true)
    expect(opens(rule({ ...GUARDRAILS, startingRate: 0.08 })), 'a typed start never moves it').toBe(false)
    expect(opens(rule(GUARDRAILS, true)), 'refused').toBe(false)
    expect(opens(rule(fc, true)), 'refused').toBe(false)
    expect(opens(rule(GUARDRAILS), 'spending:compared'), 'another chart').toBe(false)
    expect(opens(undefined), 'no rule').toBe(false)
    // Each side by its own rule: the what-if's Floor and Ceiling beside a plan with none.
    expect(ruleChartOpensRough({ compared: side(undefined, 'compared'), alternative: side(rule(fc), 'alternative') }, 'rule:alternative')).toBe(true)
    expect(ruleChartOpensRough({ compared: side(rule(GUARDRAILS), 'compared'), alternative: null }, 'rule:alternative')).toBe(false)
  })
})

describe('future dollars on the spending-rule charts', () => {
  /** Prices against 2026, worked here from the sources and never from the module: 2.41% a year to 2035, then 2.4%. */
  const price = (y: number) => 1.0241 ** Math.min(y - 2026, 9) * 1.024 ** Math.max(0, y - 2035)
  const WORDS = 'The chart is in future dollars. The sentences use today’s dollars.'
  /** The page's own view of one side's rule chart, off and on. The side's table rows are the lane's: only the gate reads them. */
  const pair = (settings: SpendingRule, rows: Extract<RuleRows, { kind: 'ready' }>, future: 'steady' | 'rough') => {
    const compared: RunSide = {
      id: 'compared',
      title: 'Your plan',
      mid: 'your plan',
      plan: true,
      rows: { kind: 'ready', rows: rows.steady, after: null, meta: rows.meta, updating: false, answerKey: 'k' },
      rule: { settings, rows, oneTimeYears: [], medicalBlank: false, roughRefused: false },
    }
    const o: AnalysisInput = { future, compared, alternative: null, timeAxis: 'years', stateClause: null, roughYears: ROUGH_YEARS, readOnly: false, planFan: null, styleOnly: null, ringsReadStyle: true, enteredWhy: null }
    const shown = (i: AnalysisInput): GuardrailsChartView | FloorCeilingChartView => {
      const v = retirementDetailsView({ ...i, chart: 'rule:compared' })
      if (v.kind !== 'guardrails' && v.kind !== 'floor-ceiling') throw new Error(`${v.kind}: ${v.kind === 'words' ? v.words : ''}`)
      return v
    }
    return [shown(o), shown(raisedAnalysis(o, false))] as const
  }
  const expectTurned = (off: GuardrailsChartView | FloorCeilingChartView, on: GuardrailsChartView | FloorCeilingChartView) => {
    const raised = (a: readonly { readonly year: number; readonly value: number }[], b: readonly { readonly year: number; readonly value: number }[]) => {
      expect(a.map((p) => p.year)).toEqual(b.map((p) => p.year))
      a.forEach((p, i) => expect(p.value).toBeCloseTo(b[i]!.value * price(p.year), 4))
    }
    raised(on.spend.taken, off.spend.taken)
    on.spend.lines.forEach((l, i) => raised(l.points, off.spend.lines[i]!.points))
    // The marks keep their years and their sentences, inside the raised axis.
    expect(on.spend.marks.map((m) => m.points.map((p) => [p.year, p.point]))).toEqual(off.spend.marks.map((m) => m.points.map((p) => [p.year, p.point])))
    for (const p of [...on.spend.taken, ...on.spend.lines.flatMap((l) => l.points), ...on.spend.marks.flatMap((m) => m.points)]) expect(p.value).toBeLessThanOrEqual(on.spend.top)
    // Every key figure, count and lead is today's.
    expect([on.metrics, on.lead, on.years, on.ranOut]).toEqual([off.metrics, off.lead, off.years, off.ranOut])
  }

  it('the seeds in both futures: the spending is drawn in its years’ dollars, and every key figure, count, mark and check bar is the same', () => {
    for (const key of ['budgetguardrails', 'floorceiling'])
      for (const future of ['steady', 'rough'] as const) {
        const l = lane(key)
        const [off, on] = pair(l.settings, readyOf(l.rows), future)
        expectTurned(off, on)
        const notes = (v: typeof on) => (v.kind === 'guardrails' ? v.spendNotes : v.notes)
        expect(notes(on).filter((n) => !notes(off).includes(n) && n !== WORDS)).toEqual([
          'Spending as entered is your own figure, in future dollars.',
          expect.stringMatching(/^In 20\d\d, \$100 is about \$\d\d in today’s dollars\.$/),
          'Future dollars count prices rising about 2.4% a year. A bigger figure here is not a better plan.',
        ])
        expect(notes(on).filter((n) => notes(off).includes(n))).toEqual(notes(off))
        if (off.kind === 'guardrails' && on.kind === 'guardrails') {
          expect(on.spendNotes[0]).toBe(WORDS)
          expect(on.check.bars.map((b) => [b.year, b.value])).toEqual(off.check.bars.map((b) => [b.year, b.value]))
          expect([on.check.lines, on.check.marks, on.check.top, on.check.blanks]).toEqual([off.check.lines, off.check.marks, off.check.top, off.check.blanks])
          expect(on.check.bars.at(-1)!.point).not.toBe(off.check.bars.at(-1)!.point)
        } else if (on.kind === 'floor-ceiling') expect(on.dollars).toBe(WORDS)
      }
  })

  it('a skipped raise: the two years are drawn level, and the sentence is the one it was', () => {
    const [off, on] = pair(GUARDRAILS, fixtureRows(), 'steady')
    expectTurned(off, on)
    const at = (v: typeof on, y: number) => v.spend.taken.find((p) => p.year === y)!.value
    // The fixture skips in its seventh year: the same dollars the year after, less in today's.
    expect(Math.abs(at(on, year(7)) - at(on, year(6)))).toBeLessThan(1)
    expect(at(off, year(6)) - at(off, year(7))).toBeGreaterThan(1_000)
  })

  it('past the rule’s run-out the drawn years turn too, with no cliff, and a point’s figures are rounded', () => {
    const drawn = [0, 1, 2].map((t) => ROW(t, { test: TEST(1), livingTaken: 60_000 }))
    const out = { ...ROW(3, { livingTaken: 60_000 }), ranOut: true } as LedgerYearRow
    const [off, on] = pair(GUARDRAILS, { ...fixtureRows([...drawn, out]), ...laneAfter(3, 4) }, 'steady')
    expectTurned(off, on)
    // The dashed line pays $60,000 through the rule's run-out year: raised, 2029 stands over 2028.
    const dashed = on.spend.lines.find((l) => l.id === 'entered')!.points
    expect(dashed.find((p) => p.year === year(3))!.value).toBeGreaterThan(dashed.find((p) => p.year === year(2))!.value)
    // By hand: $60,000 and $30,000 times 1.0241 three times are $64,443 and $32,221.
    expect(on.spend.taken.find((p) => p.year === year(3))!.point).toContain('That year paid ~$32,000 of the ~$64,000 it asked for.')
    expect(off.spend.taken.find((p) => p.year === year(3))!.point).toContain('That year paid ~$30,000 of the ~$60,000 it asked for.')
  })

  it('the lane the switch never touched is the lane handed in, and it is raised once', () => {
    const rows = fixtureRows()
    const o = { compared: { id: 'compared', title: 'a', mid: 'a', rows: { kind: 'loading' }, rule: { settings: GUARDRAILS, rows, oneTimeYears: [], medicalBlank: false, roughRefused: false } }, alternative: null } as unknown as AnalysisInput
    const up = raisedAnalysis(o, false)
    const lane = readyOf(up.compared.rule!.rows)
    expect(lane.today).toBe(rows)
    expect(rows.today).toBeUndefined()
    expect(raisedAnalysis(up, false).compared.rule!.rows).toBe(lane)
  })
})
