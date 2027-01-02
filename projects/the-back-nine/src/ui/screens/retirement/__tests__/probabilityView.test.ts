import { describe, expect, it } from 'vitest'
import type { DateSurvivor } from '@shared/model'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, lastYearTried, offsetReading } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import { createLaneGroup, type EngineRunRequest } from '@store/runLanes'
import { rawDisplayed, type MemoryModelSnapshot, type ModelAnswer, type ScenarioDraft } from '@store/memoryModel'
import type { SavedRecommendationStatus } from '@store/savedRecommendation'
import {
  isDepleted,
  type DateOffsetReading,
  type DateRuleOutcome,
  type DateSearchOutcome,
  type DateTrackOutcome,
  type Headline,
  type SavedRecommendationV3,
  type SimulationResult,
  type RuleDeepestLevel, type RuleLimitBase, type SpendingRuleFacts, type SpendingRuleRead,
  type SpendingRuleSummary,
  type LedgerYearRow,
  type SpendingRule,
} from '@shared/model'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { BAR_RUNG } from '@viz/curveMarks'
import { ODDS_GUTTER_PLAIN } from '@viz/charts/oddsByStopYearOptions'
import { niceLattice } from '@viz/bandData'
import { composeAnswerNotes } from '../../../answerNotes'
import { lintCopy } from '../../../copyGuard'
import { copy, slots } from '../../../copy'
import { dateOddsText } from '../../../dateOdds'
import { DEV_SEEDS } from '../../../devSeeds'
import { atTypedStop, STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING, UNSTYLED, WORKING_SAID } from '../../../__tests__/styledAnswers'
import { gainsDate, stopYearPrice, stylePriceForm } from '../../../headlineWords'
import { essentialLinesAtYearZero } from '@intake/budgetForm'
import { budgetGoverns } from '@budget/budgetModel'
import { spendingBasisLine } from '../../../survivorLines'
import { verdictReadingText } from '../../../verdictSentence'
import { deltaDollarBlock, formatPerMonth, mmAxisFormatterFor } from '../../../money'
import { recommendationBundle, workingWhatIfName } from '../../../workbench/railChrome'
import { createWhatIfSlot, headlineExtras, headlineReadingFor, ruleYieldOf, whatIfSlotView, type PartView, type RuleYield, type WhatIfReading, type WhatIfSlotLanes, type WhatIfSlotView } from '../../../workbench/whatIfRun'
import { styleLaneFor, type RuleLaneMeta } from '../../../workbench/tableRun'
import { runOutShare } from '../../../runOutShare'
import { buildLiving, livingFormFrom, stagedShare } from '../../profile/drawers/expensesFields'
import { landingPick, probabilityView, recommendedOffer, shareRowNotes, type HalfView, type ProbabilityInput, type ProbabilityView, type RuleFact } from '../probabilityView'
import { ruleStartOf } from '../ruleChartView'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * Probability's composer (Act 6 · RC4, the plan's RC4 test scenarios that belong to the page): every honesty law of the
 * two halves, the intro, the key-metric column, the states and the Odds by stop year chart is decided here and read by
 * `Probability.tsx` (insight 048). The retired route reads a REAL engine run of the `retired` seed (never a typed
 * reading); the working route's curves are hand-built so each law is pinned on the curve it names.
 */

/** Everything a fact prints, in order: its sentences, then each table, a line a row (its name, its detail, its cells). */
const said = (f: RuleFact): string =>
  [f.text, ...f.tables.map((t) => [t.heads.join(' | '), ...t.rows.map((r) => `${r.name}${r.detail === undefined ? '' : ` (${r.detail})`}: ${r.cells.join(' | ')}`)].join('; '))].join(' ')

const RETIRED = DEV_SEEDS.retired
const DIP = DEV_SEEDS.dip

function realRun(draft: ScenarioDraft): SimulationResult {
  const params = buildSpineParams(draft)
  if (params === null) throw new Error('no spine params')
  const decoded = fromWire(runEngine(params, draft.seed!, { bandFan: true, survivorConditioned: true }))
  if (!decoded.ok) throw new Error(decoded.reason)
  return decoded.result
}

/** An all-retired plan's rule lane, its steady future, as the Shell asks it on Probability (`styleLaneFor` at the headline
 *  year, run through the worker's own call): the record a typed start's caption reads where its start sits. */
function realRuleSteady(draft: ScenarioDraft): PartView<RuleYield> {
  const lane = styleLaneFor({ kind: 'headline', tier: 'final', draft, inputKey: 'k' } as unknown as Extract<ModelAnswer, { kind: 'headline' }>, 'headline')
  if (lane === undefined || lane.views.steady.kind !== 'run') throw new Error('[test] no rule lane')
  const { params, seed, options } = lane.views.steady.request
  const decoded = fromWire(runEngine(params, seed, options))
  const value = ruleYieldOf(decoded.ok ? { kind: 'ok', value: decoded.result } : { kind: 'error', reason: decoded.reason }, lane.meta)
  if (value === null) throw new Error('[test] the rule lane yielded nothing')
  return { kind: 'ready', value, answerKey: 'k', updating: false }
}
const RETIRED_RUN = realRun(RETIRED)

function applyBundleOk(draft: ScenarioDraft, bundle: ProbabilityInput['whatIf']['bundle']): ScenarioDraft {
  const applied = applyBundle(draft, bundle, BALANCES_YEAR)
  if (!applied.ok) throw new Error(`[test setup] refused: ${applied.refusal.kind}`)
  return applied.draft
}

const headlineAnswer = (draft: ScenarioDraft, result: SimulationResult): ModelAnswer =>
  ({ kind: 'headline', tier: 'final', draft, inputKey: 'k1', result }) as unknown as ModelAnswer

const snap = (draft: ScenarioDraft, answer: ModelAnswer, over: Partial<MemoryModelSnapshot> = {}): MemoryModelSnapshot => ({
  draft,
  answer,
  solve: { kind: 'idle' },
  spend: { kind: 'idle' },
  refiguring: false,
  runningInWorker: false,
  ...over,
})

const reading = (offsetYears: number, qlb: number): DateOffsetReading => ({ offsetYears, survivalFraction: qlb, quantizedLowerBound: qlb, clears: qlb >= 0.85 })
/** A curve over offsets 0..n-1 from the given quantized lower bounds. */
const curveOf = (qlbs: readonly number[]): DateOffsetReading[] => qlbs.map((q, i) => reading(i, q))

// A dipped curve: offset 2 clears then 3 dips below the line, the durable date is 5; offsets 8 to 10 read at the ceiling,
// so the TALLEST column (10, at the ceiling) is not the crown.
const DIP_CURVE = curveOf([0.5, 0.7, 0.88, 0.8, 0.84, 0.86, 0.9, 0.92, 0.96, 0.97, 0.97])
const confirmed = (curve: DateOffsetReading[], offsetYears: number, dips: readonly number[] = []): DateTrackOutcome => ({
  kind: 'confirmed-date',
  offsetYears,
  grade: { quantizedLowerBound: curve[offsetYears]!.quantizedLowerBound, survivalFraction: curve[offsetYears]!.quantizedLowerBound, marginAboveBar: 0.01 },
  nonMonotoneOffsets: dips,
  curve,
})
const LIFESTYLE = confirmed(DIP_CURVE, 5, [2])

const dateAnswer = (
  draft: ScenarioDraft,
  floor: DateTrackOutcome,
  lifestyle: DateTrackOutcome,
  band: { offsetYears: number; track: 'floor' | 'lifestyle' } | undefined,
  tier: 'final' | 'provisional' = 'final',
): ModelAnswer =>
  ({
    kind: 'date',
    tier,
    draft,
    inputKey: 'k1',
    outcome: {
      kind: 'dates',
      tier,
      floor,
      lifestyle,
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      ...(band !== undefined ? { band: { ...band, fan: { byYear: [] }, outcomeState: 'on-track' } } : {}),
    } as unknown as DateSearchOutcome,
  }) as unknown as ModelAnswer

function input(snapshot: MemoryModelSnapshot, over: Partial<ProbabilityInput> = {}): ProbabilityInput {
  const wallCalendarYear = snapshot.draft.startCalendarYear
  return {
    snapshot,
    wallCalendarYear,
    readOnly: false,
    onRetry: () => {},
    planRuleSteady: null,
    notes: composeAnswerNotes(snapshot, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear }),
    whatIf: { pick: 'new', bundle: [], view: null },
    chart: 'rings',
    sameScale: true,
    ...over,
  }
}

const reads = (v: ProbabilityView) => {
  if (v.kind !== 'reading') throw new Error(`[test] ${v.kind}`)
  return v
}
const ringCentre = (h: { ring: { kind: string; face?: { centre?: string } } }): string | undefined => (h.ring.kind === 'face' ? h.ring.face?.centre : undefined)

/** A ready what-if slot view for one reading (and the spine's extras). */
const readyView = (whatIf: WhatIfReading, plan: WhatIfReading, extras?: object): WhatIfSlotView => ({
  kind: 'shown',
  many: { kind: 'ready', value: { plan, whatIf, ...(extras !== undefined ? { extras } : {}) }, answerKey: 'a', updating: false },
  steady: { kind: 'loading' },
  rough: { kind: 'loading' },
  planHealth: { kind: 'loading' },
})

const headline = (n: number, state: Headline['outcomeState'] = 'on-track'): Headline => ({ outcomeState: state, xOfTen: { value: n, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 })
const SPEND_LEVER = [{ kind: 'spending', op: 'total', annualSpendingReal: 80_000 }] as unknown as ProbabilityInput['whatIf']['bundle']

describe('Probability, the retired route (`retired`, a real engine run)', () => {
  const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
  const v = reads(probabilityView(input(s)))

  it('the right ring reads the headline, its count through the X-of-10 slots', () => {
    const h = RETIRED_RUN.headline
    expect(ringCentre(v.halves.compared)).toBe(h.outcomeState === 'over-funded' ? slots.xOfTenAtCeiling() : slots.xOfTen(h.xOfTen.value))
    expect(v.halves.compared.title).toBe(copy.probabilityPlanTitle)
  })

  it('the survivor row appears exactly when the run carries a survivor reading, with its spending basis', () => {
    const sr = RETIRED_RUN.survivorReading
    const row = v.halves.compared.rows.find((r) => r.text.startsWith(slots.probabilitySurvivorRow('').trim()))
    expect(row !== undefined).toBe(sr !== undefined)
    // Without a survivor reading, no survivor row.
    const { survivorReading: _gone, ...noSurvivor } = RETIRED_RUN
    const bare = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, noSurvivor as SimulationResult)))))
    expect(bare.halves.compared.rows.some((r) => r.text.startsWith('On your own'))).toBe(false)
  })

  it('the survivor row prints the survivor reading’s own count, never the headline’s, and its spending basis is said once under both halves', () => {
    const sr = RETIRED_RUN.survivorReading
    if (sr === undefined) throw new Error('[test] the retired seed is a couple: its run carries a survivor reading')
    const basis = spendingBasisLine(sr.spendingBasis, null)
    // The retired seed's basis is steady, so the line is drawn (the e2e retired frame arm reads it on the page too).
    expect(basis?.startsWith('B9 starts from about $')).toBe(true)
    const planted = { ...RETIRED_RUN, headline: headline(5, 'borderline'), survivorReading: { ...sr, outcomeState: 'on-track' as const, xOfTen: { ...sr.xOfTen, value: 8 } } }
    const w = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, planted)))))
    for (const side of ['alternative', 'compared'] as const) {
      const row = w.halves[side].rows.find((r) => r.text.startsWith('On your own'))
      expect(row?.text, `${side}: the survivor’s own count`).toBe(`On your own: ${slots.xOfTen(8)}`)
      expect(row?.notes, `${side}: the basis is shared, not repeated in the half`).toEqual([])
    }
    expect(w.sharedNotes).toContain(basis)
  })

  /** B26 of the U11 cold read: the step's two ends, one hedge each, through the app's $/month formatter. */
  const stepDownLine = (before: number, after: number) =>
    `If one of you is on your own later, your monthly income falls from about $${formatPerMonth(before)} to about $${formatPerMonth(after)}. One Social Security benefit ends then. You also pay tax as a single filer.`

  it('the survivor row carries the income step-down after its basis (the old survivor card’s context), said once under both halves when both match', () => {
    const sr = RETIRED_RUN.survivorReading
    if (sr === undefined) throw new Error('[test] the retired seed is a couple: its run carries a survivor reading')
    const drop = formatPerMonth(sr.incomeStepDownMonthlyReal)
    expect(drop, '[test setup] the retired couple’s income steps down').not.toBe('0')
    expect(v.sharedNotes).toEqual([spendingBasisLine(sr.spendingBasis, null), stepDownLine(sr.incomeBeforeStepMonthlyReal, sr.incomeAfterStepMonthlyReal)])
    // The two ends the engine read differ by its median drop, so the step and the gap agree.
    expect(sr.incomeBeforeStepMonthlyReal - sr.incomeAfterStepMonthlyReal).toBeCloseTo(sr.incomeStepDownMonthlyReal, 6)
    // A drop that rounds to $0 prints no step-down line, never "about $0".
    const flat = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, survivorReading: { ...sr, incomeStepDownMonthlyReal: 0.2 } })))))
    expect(flat.sharedNotes).toEqual([spendingBasisLine(sr.spendingBasis, null)])
    expect(JSON.stringify(flat)).not.toContain('steps down')
  })

  it('with a Social Security cut the step-down is followed by the line that says so; all of it cut, no benefit is said to end', () => {
    const sr = RETIRED_RUN.survivorReading!
    const line = stepDownLine(sr.incomeBeforeStepMonthlyReal, sr.incomeAfterStepMonthlyReal)
    const notes = (pct: number) => {
      const d = { ...RETIRED, socialSecurityCutPct: pct }
      return reads(probabilityView(input(snap(d, headlineAnswer(d, RETIRED_RUN))))).sharedNotes
    }
    expect(notes(15)).toEqual([spendingBasisLine(sr.spendingBasis, null), line, slots.ssCutOn(15)])
    expect(notes(100)).toEqual([spendingBasisLine(sr.spendingBasis, null), line.replace(' One Social Security benefit ends then.', ''), slots.ssCutOn(100)])
  })

  it('a what-if that moves the step-down (a claim age): each half keeps its own, the basis they share said once', () => {
    const sr = RETIRED_RUN.survivorReading
    if (sr === undefined) throw new Error('[test] the retired seed is a couple: its run carries a survivor reading')
    const planExtras = headlineExtras(RETIRED_RUN)
    const whatIfExtras = { ...planExtras, survivorReading: { ...sr, incomeStepDownMonthlyReal: sr.incomeStepDownMonthlyReal + 500, incomeAfterStepMonthlyReal: sr.incomeAfterStepMonthlyReal - 500 } }
    const plan: WhatIfReading = { kind: 'headline', headline: RETIRED_RUN.headline }
    const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView(plan, plan, whatIfExtras) } })))
    const survivorNotes = (side: 'alternative' | 'compared') => w.halves[side].rows.find((r) => r.text.startsWith('On your own'))?.notes
    expect(survivorNotes('compared')).toEqual([stepDownLine(sr.incomeBeforeStepMonthlyReal, sr.incomeAfterStepMonthlyReal)])
    expect(survivorNotes('alternative')).toEqual([stepDownLine(sr.incomeBeforeStepMonthlyReal, sr.incomeAfterStepMonthlyReal - 500)])
    expect(w.sharedNotes).toEqual([spendingBasisLine(sr.spendingBasis, null)])
  })

  it('the first purchase, added by the what-if alone: its half says B9 adds it, and your plan’s never does; a plan with one says it for both', () => {
    const sr = RETIRED_RUN.survivorReading
    if (sr === undefined) throw new Error('[test] the retired seed is a couple: its run carries a survivor reading')
    const plan: WhatIfReading = { kind: 'headline', headline: RETIRED_RUN.headline }
    const boat = { id: 'p-boat', name: 'Boat', year: RETIRED.startCalendarYear + 4, amount: 25_000 }
    const seen = (draft: ScenarioDraft) => reads(probabilityView(input(snap(draft, headlineAnswer(draft, RETIRED_RUN)), { whatIf: { pick: 'new', bundle: [{ kind: 'new-purchase', purchase: boat }], view: readyView(plan, plan, headlineExtras(RETIRED_RUN)) } })))
    const v = seen(RETIRED)
    const notes = (side: 'alternative' | 'compared') => v.halves[side].rows.find((r) => r.kind === 'survivor')?.notes
    expect(notes('alternative')).toEqual([copy.purchasesWhatIfNote])
    expect(notes('compared')).toEqual([])
    expect(v.sharedNotes?.[0]).toBe(spendingBasisLine(sr.spendingBasis, null))
    expect(seen({ ...RETIRED, purchases: [{ ...boat, id: 'own' }] }).sharedNotes?.[0]).toBe(spendingBasisLine(sr.spendingBasis, null, false, false, true))
  })

  it('the essentials row appears only when the floor reading differs from the headline (the relief gate)', () => {
    const same = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, floorReading: RETIRED_RUN.headline })))))
    expect(same.halves.compared.rows.some((r) => r.text.startsWith('Essentials alone'))).toBe(false)
    const differs = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: headline(6, 'borderline'), floorReading: headline(9) })))))
    expect(differs.halves.compared.rows.map((r) => r.text)).toContain(slots.probabilityEssentialsRow(slots.xOfTen(9)))
  })

  it('the essentials count’s own assumption leads the shared notes: from the start in the plan’s first year, and since that year on a plan opened later', () => {
    const relief = snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: headline(6, 'borderline'), floorReading: headline(9) }))
    const openedIn = (wallCalendarYear: number) =>
      reads(probabilityView(input(relief, { wallCalendarYear, notes: composeAnswerNotes(relief, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear }) })))
    const first = RETIRED.startCalendarYear
    expect(openedIn(first).sharedTrim).toBe('That assumes you spend only the essentials from the start, not just after a bad stretch.')
    for (const later of [1, 3]) {
      const aged = openedIn(first + later)
      expect(aged.sharedTrim).toBe(`That assumes you’ve spent only the essentials since ${first}, not just after a bad stretch.`)
      expect(aged.sharedNotes ?? []).not.toContain(aged.sharedTrim)
    }
  })

  it('the bar’s median equals the median of terminalValuesReal, and its label says “when the second of you passes”', () => {
    const sorted = [...RETIRED_RUN.distribution.terminalValuesReal].sort((a, b) => a - b)
    const n = sorted.length
    const median = n % 2 === 1 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2
    expect(v.halves.compared.barMedian).toBe(median)
    expect(v.bars).toBeDefined()
    expect(v.bars!.label).toContain('when the second of you passes')
    expect(v.bars!.caption).toContain('when the second of you passes')
    expect(JSON.stringify(v)).not.toMatch(/ending assets/i)
    // The empty what-if is the plan itself: its bar reads the plan's median, on one shared scale.
    expect(v.halves.alternative.barMedian).toBe(median)
    expect(v.bars!.scales.alternative).toBe(v.bars!.scales.compared)
    expect(v.bars!.scales.compared.lattice.ceiling).toBeGreaterThanOrEqual(median)
    // Each printed figure is a projected dollar figure: it wears "~".
    expect(v.bars!.figures.compared?.startsWith('~')).toBe(true)
    expect(v.bars!.figures.alternative?.startsWith('~')).toBe(true)
  })

  it('the Display drawer’s "same scale" (Act 6 · RC18): on, ONE lattice for both bars and no line; off, each bar on the lattice over its own median and the line that says the heights don’t compare', () => {
    const planExtras = headlineExtras(RETIRED_RUN)
    const median = v.halves.compared.barMedian!
    // A what-if whose median is 40% of the plan's: on one scale its bar stands well short of the plan's.
    const small = median * 0.4
    const plan: WhatIfReading = { kind: 'headline', headline: RETIRED_RUN.headline }
    const at = (sameScale: boolean) =>
      reads(probabilityView(input(s, { sameScale, whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView(plan, plan, { ...planExtras, terminalMedianReal: small }) } }))).bars!
    const one = at(true)
    expect(one.scales.alternative).toBe(one.scales.compared)
    expect(one.scales.compared.lattice).toEqual(niceLattice(median))
    expect(one.ownScales).toBeUndefined()
    const own = at(false)
    expect(own.scales.alternative.lattice).toEqual(niceLattice(small))
    expect(own.scales.compared.lattice).toEqual(niceLattice(median))
    expect(own.scales.alternative.lattice.ceiling, '[test setup] the two own scales differ').toBeLessThan(own.scales.compared.lattice.ceiling)
    expect(own.scales.alternative.axisDollar(own.scales.alternative.lattice.ceiling)).toBe(mmAxisFormatterFor(own.scales.alternative.lattice.ceiling)(own.scales.alternative.lattice.ceiling))
    expect(own.ownScales).toBe(copy.probabilityBarOwnScales)
    expect(own.figures).toEqual(one.figures)
    // Off, but both medians the same (no lever pulled: the empty what-if IS the plan): one lattice, so the heights
    // still compare and no line says otherwise.
    const same = reads(probabilityView(input(s, { sameScale: false }))).bars!
    expect(same.scales.alternative.lattice).toEqual(same.scales.compared.lattice)
    expect(same.ownScales).toBeUndefined()
  })

  // The register's *The rules line's door lands on the comparison…* (g): `healthnc`'s two bars printed "~$1.6mm" each over
  // an $83,907 gap their heights showed (the medians measured through the engine, b9-32's card).
  it('two bars that print alike over a gap they show go one step finer, both; alike at that step, or already apart, they stay', () => {
    const planExtras = headlineExtras(RETIRED_RUN)
    const plan: WhatIfReading = { kind: 'headline', headline: RETIRED_RUN.headline }
    const pair = (alt: number, cmp: number) =>
      reads(
        probabilityView(
          input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, terminalValuesReal: [cmp] } })), {
            whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView(plan, plan, { ...planExtras, terminalMedianReal: alt }) },
          }),
        ),
      ).bars!.figures
    expect(pair(1_553_396, 1_637_303)).toEqual({ alternative: '~$1.55mm', compared: '~$1.64mm' })
    expect(pair(1_601_234, 1_603_456), 'alike at the finer step: a pixel of bar').toEqual({ alternative: '~$1.6mm', compared: '~$1.6mm' })
    expect(pair(1_553_396, 1_737_303), 'already apart at one decimal').toEqual({ alternative: '~$1.6mm', compared: '~$1.7mm' })
    expect(pair(553_396, 557_303), 'under a million the k grain already shows it').toEqual({ alternative: '~$553k', compared: '~$557k' })
  })

  it('every median at $0 (half or more of the futures use their savings up first): words in the bars’ place, never a silent gap', () => {
    const spent = { ...RETIRED_RUN, distribution: { ...RETIRED_RUN.distribution, terminalValuesReal: [0, 0, 0, 5] } }
    const w = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, spent)))))
    expect(w.bars).toBeUndefined()
    expect(w.barsNone).toBe(copy.probabilityBarNone)
    expect(w.halves.compared.barMedian).toBe(0)
  })

  it('no lever pulled: the left half reads the plan’s own reading, and the line beside the halves says “No changes yet”', () => {
    expect(v.halves.alternative.status, 'said once, in the key-metric column').toBeUndefined()
    expect(v.halves.alternative.ring).toEqual(v.halves.compared.ring)
    expect(v.metrics.difference).toBe(copy.probabilityNoChanges)
    expect(v.halves.alternative.title).toBe(copy.probabilityPickNew)
  })

  it('no lever run yet but one waiting in the tray: the line says what the tray says, never “No changes yet” (the Tier 2 Calibration leftovers’ (g))', () => {
    const waiting = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: [], view: null, pendingDiffers: true } })))
    expect(waiting.metrics.difference).toBe(copy.trayPending)
    expect(waiting.halves.alternative.ring, 'the half still reads the plan until Refresh runs the edit').toEqual(waiting.halves.compared.ring)
  })

  it('the intro is the confidence statement, and the key-metric column carries its spend clause', () => {
    const h = RETIRED_RUN.headline
    expect(v.intro.lead).toMatch(/^[A-Z][a-z ]+: your money lasts in .* futures\.$/)
    expect(v.intro.lead).toContain(h.outcomeState === 'over-funded' ? slots.xOfTenAtCeiling() : slots.xOfTen(h.xOfTen.value))
    expect(v.metrics.lines.length).toBeGreaterThan(0)
    expect(v.charts.map((c) => c.id)).toEqual(['rings'])
    expect(v.odds).toBeUndefined()
  })

  it('the difference line speaks the two printed counts, and nothing else where a side’s run gives no share', () => {
    const plan: WhatIfReading = { kind: 'headline', headline: headline(7) }
    const w = reads(
      probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: headline(7) })), { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView({ kind: 'headline', headline: headline(8) }, plan) } })),
    )
    expect(w.metrics.difference).toBe(slots.probabilityDifference(slots.xOfTen(7), slots.xOfTen(8), copy.probabilityPickNew.toLowerCase()))
    expect(ringCentre(w.halves.alternative)).toBe(slots.xOfTen(8))
  })

  it('a what-if in flight with no figure shows the working words; with an older figure it fades under Loading and keeps it', () => {
    const pending = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: null } })))
    expect(pending.halves.alternative.status).toBe(copy.workbenchRailWorking)
    expect(pending.metrics.difference).toBeNull()
    const older: WhatIfSlotView = {
      kind: 'shown',
      many: { kind: 'ready', value: { plan: { kind: 'headline', headline: headline(7) }, whatIf: { kind: 'headline', headline: headline(6) } }, answerKey: 'old', updating: true },
      steady: { kind: 'loading' },
      rough: { kind: 'loading' },
      planHealth: { kind: 'loading' },
    }
    const veiled = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: older } })))
    expect(veiled.halves.alternative.loading).toBe(true)
    expect(ringCentre(veiled.halves.alternative)).toBe(slots.xOfTen(6))
  })

  it('a refused what-if says why by name, and runs nothing', () => {
    const refused = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: { kind: 'refused', refusal: { kind: 'no-seed' } } } })))
    expect(refused.halves.alternative.status).toBeDefined()
    expect(refused.halves.alternative.ring.kind).toBe('empty')
  })
})

describe('the page’s extras carry a run’s spending rule as the engine tagged it (gap 9’s U7)', () => {
  it('a rule seed’s real run: the rule’s own count and facts, passed through; a plan with no style carries no `rule` key', () => {
    const run = realRun(DEV_SEEDS.floorceiling)
    const rule = headlineExtras(run).rule
    expect(run.ruleSummary).toBeDefined()
    expect(rule).toBe(run.ruleSummary)
    if (rule?.kind !== 'read') throw new Error('[test] the Floor and Ceiling seed’s rule reads')
    expect(rule.style).toBe('floor-and-ceiling')
    expect(rule.facts.futures).toBe(run.distribution.depletionYears.length)
    expect('rule' in headlineExtras(RETIRED_RUN)).toBe(false)
  })
})

describe('Probability, the working route (hand-built curves on `dip`)', () => {
  const answer = dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })
  const s = snap(DIP, answer)
  const v = reads(probabilityView(input(s)))

  it('the right ring equals round(quantizedLowerBound·10) of the committed curve at the base offset, captioned with its year', () => {
    const expected = Math.round(DIP_CURVE[5]!.quantizedLowerBound * 10)
    expect(ringCentre(v.halves.compared)).toBe(slots.xOfTen(expected))
    const ring = v.halves.compared.ring
    expect(ring.kind === 'face' && ring.face.caption).toBe(slots.snapshotRingStopIn(DIP.startCalendarYear + 5))
  })

  it('no bar on either half; an answer with no survivor reading adds no row', () => {
    expect(v.bars).toBeUndefined()
    expect(v.halves.compared.barMedian).toBeUndefined()
    expect(v.halves.compared.rows).toEqual([])
  })

  // Step 6. The share that lasts among the futures that leave one of them on their own, at the ring's own stop year.
  const at = (offsetYears: number, quantizedLowerBound: number) => ({ offsetYears, survivalFraction: quantizedLowerBound + 0.01, quantizedLowerBound, clears: false })
  const left = (offsetYears: number, full: number, essentials: number): DateSurvivor => ({
    offsetYears,
    futures: 15_500,
    lifestyle: at(offsetYears, full),
    floor: at(offsetYears, essentials),
    incomeStepDownMonthlyReal: 1_500,
    incomeBeforeStepMonthlyReal: 4_000,
    incomeAfterStepMonthlyReal: 2_500,
    spendingBasis: { survivorMonthlyReal: 4_875, coupleMonthlyReal: 6_500, steady: true },
  })
  const withLeft = (a: ModelAnswer, survivorByOffset: readonly DateSurvivor[]): ModelAnswer => ({ ...a, outcome: { ...(a as unknown as { outcome: object }).outcome, survivorByOffset } }) as unknown as ModelAnswer
  const pageFor = (d: ScenarioDraft, a: ModelAnswer) => reads(probabilityView(input(snap(d, a))))

  it('the survivor is read at the ring’s stop year, on both halves, in words true of a household still working', () => {
    const page = pageFor(DIP, withLeft(answer, [left(4, 0.31, 0.41), left(5, 0.72, 0.9), left(6, 0.51, 0.61)]))
    for (const half of [page.halves.compared, page.halves.alternative]) {
      expect(half.rows.map((r) => [r.kind, r.text])).toEqual([['survivor', 'On your own: 7 of 10']])
    }
    // Said once under both halves. The couple's figure is what they will spend retired, never "today"; the income lost can
    // be pay.
    expect(page.sharedNotes).toEqual([
      'B9 starts from about $4,880 a month of spending on your own (the two of you: $6,500).',
      'If one of you is on your own later, your monthly income falls from about $4,000 to about $2,500. You also pay tax as a single filer.',
    ])
  })

  it('where only the essentials have a date, the survivor is read on the essentials, says so, and quotes no full-budget figure', () => {
    const noDate = { ...LIFESTYLE, kind: 'no-date-in-window' } as unknown as DateTrackOutcome
    const mixed = withLeft(dateAnswer(DIP, LIFESTYLE, noDate, { offsetYears: 5, track: 'floor' }), [left(5, 0.33, 0.9)])
    const page = pageFor(DIP, mixed)
    expect(page.halves.compared.rows).toMatchObject([{ kind: 'survivor', text: 'On your own: 9 of 10' }])
    expect(page.sharedNotes).toEqual([copy.probabilitySurvivorEssentials])
  })

  it('a stop-year what-if’s ring names its own year', () => {
    const plan: WhatIfReading = { kind: 'offset', reading: DIP_CURVE[5]!, track: 'full' }
    const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView({ kind: 'offset', reading: DIP_CURVE[8]!, track: 'full' }, plan) } })))
    const ring = w.halves.alternative.ring
    expect(ring.kind === 'face' && ring.face.caption).toBe(slots.snapshotRingStopIn(DIP.startCalendarYear + 8))
    expect(ringCentre(w.halves.alternative)).toBe(slots.xOfTenAtCeiling())
    // The difference line on offset readings: the plan's 9 against the what-if's ceiling are two counts, never "Both show".
    expect(w.metrics.difference).toBe(
      `${slots.probabilityDifference(dateOddsText(DIP_CURVE[5]!.quantizedLowerBound), dateOddsText(DIP_CURVE[8]!.quantizedLowerBound), copy.probabilityPickNew.toLowerCase())} Out of 100 futures, your plan lasts in about 86, and new what-if in about 96.`,
    )
    // Two offsets that both print 9 read even.
    const nine = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView({ kind: 'offset', reading: DIP_CURVE[6]!, track: 'full' }, plan) } })))
    expect(nine.metrics.difference).toBe(`${slots.workbenchRailEven(dateOddsText(DIP_CURVE[5]!.quantizedLowerBound))} Out of 100 futures, your plan lasts in about 86, and new what-if in about 90.`)
  })

  it('the intro is the hero date sentence; the dip note rides it; Recommended waits for a saved strategy', () => {
    for (const tab of ['here', 'elsewhere'] as const) expect(v.intro.lines[tab]).toContain(copy.dateNonMonotoneNote)
    expect(v.picker.items.map((i) => i.value)).toEqual(['new'])
    expect(v.charts.map((c) => c.id)).toEqual(['rings', 'odds'])
  })

  it('a provisional answer wears the provisional tag; a re-figuring one the re-figuring line over the old answer', () => {
    const prov = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }, 'provisional')))))
    expect(prov.intro.eyebrow).toBe(copy.answerProvisionalTag)
    const refig = reads(probabilityView(input(snap(DIP, answer, { refiguring: true }))))
    expect(refig.intro.eyebrow).toBe(copy.answerRefiguringDate)
    expect(ringCentre(refig.halves.compared)).toBe(ringCentre(v.halves.compared))
  })

  it('a what-if waiting on the final tier says so (U14 runs what-ifs at the final tier only)', () => {
    const prov = snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }, 'provisional'))
    const w = reads(probabilityView(input(prov, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: null } })))
    expect(w.halves.alternative.status).toBe(copy.probabilityWaitingFinal)
  })

  it('a date in the last year B9 tries says so in the intro, by its year', () => {
    const edge: DateTrackOutcome = {
      kind: 'window-edge-unconfirmed',
      offsetYears: 10,
      grade: { quantizedLowerBound: 0.97, survivalFraction: 0.97, marginAboveBar: 0.12 },
      nonMonotoneOffsets: [],
      curve: DIP_CURVE,
    }
    const e = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, edge, edge, { offsetYears: 10, track: 'lifestyle' })))))
    for (const tab of ['here', 'elsewhere'] as const) expect(e.intro.lines[tab]).toContain(slots.dateWindowEdgeNote(DIP.startCalendarYear + 10))
  })
})

describe('Probability, a floor-dated household (`datemixed`): both rings read the floor curve', () => {
  const floorCurve = curveOf([0.6, 0.86, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9])
  const lifeCurve = curveOf([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.8, 0.8])
  const floor = confirmed(floorCurve, 1)
  const life: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: lifeCurve }
  const d = DEV_SEEDS.datemixed
  const s = snap(d, dateAnswer(d, floor, life, { offsetYears: 1, track: 'floor' }))
  const note = (h: HalfView) => (h.ring.kind === 'face' ? h.ring.face.note : undefined)
  const floorAt = (offsetYears: number): WhatIfReading => ({ kind: 'offset', reading: floorCurve[offsetYears]!, track: 'floor' })

  it('the plan’s ring reads the floor track at the band’s offset, never the lifestyle curve', () => {
    const v = reads(probabilityView(input(s)))
    expect(ringCentre(v.halves.compared)).toBe(slots.xOfTen(Math.round(floorCurve[1]!.quantizedLowerBound * 10)))
    // The empty what-if reads the plan: the floor curve too.
    expect(ringCentre(v.halves.alternative)).toBe(ringCentre(v.halves.compared))
  })

  it('both rings name the essentials pass, under the no-date lead: a floor count never reads as the full budget’s', () => {
    const v = reads(probabilityView(input(s)))
    expect(v.intro.lead).toBe(slots.noDateInWindow(lastYearTried(d.startCalendarYear)))
    expect(note(v.halves.compared)).toBe(copy.snapshotRingEssentialsNote)
    expect(note(v.halves.alternative)).toBe(copy.snapshotRingEssentialsNote)
    // A landed what-if on the floor track names it too (one pass on both sides, never the plan's alone).
    const extras = [{ kind: 'spending', op: 'remove', lineId: 'line-travel' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: extras, view: readyView(floorAt(1), floorAt(1)) } })))
    expect(note(w.halves.alternative)).toBe(copy.snapshotRingEssentialsNote)
  })

  it('an extras-only what-if beside your plan says why the odds can’t move, in place of "Both show" (U15’s floorUnread line)', () => {
    const extras = [{ kind: 'spending', op: 'remove', lineId: 'line-travel' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: extras, view: readyView(floorAt(1), floorAt(1)) } })))
    expect(w.metrics.difference).toBe(copy.workbenchRailFloorUnread)
    expect(w.metrics.differenceReserve.length, 'the reserve holds the reason, so its landing moves nothing').toBeGreaterThanOrEqual(copy.workbenchRailFloorUnread.length)
    // An essential line moves the floor: equal counts there are the even line, never the reason.
    const essentials = [{ kind: 'spending', op: 'remove', lineId: 'line-food' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const e = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: essentials, view: readyView(floorAt(1), floorAt(1)) } })))
    expect(e.metrics.difference).toBe(`${slots.workbenchRailEven(dateOddsText(floorCurve[1]!.quantizedLowerBound))} On the essentials alone, out of 100 futures, both last in about 86.`)
    // The full track (a lifestyle-keyed band) never prints it.
    const full = snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
    const fullAt: WhatIfReading = { kind: 'offset', reading: DIP_CURVE[5]!, track: 'full' }
    const f = reads(probabilityView(input(full, { whatIf: { pick: 'new', bundle: extras, view: readyView(fullAt, fullAt) } })))
    expect(f.metrics.difference).not.toBe(copy.workbenchRailFloorUnread)
  })

  it('your plan on the LEFT (the empty what-if) beside an extras-only kept what-if says the same reason, never "Both show"', () => {
    const extras = [{ kind: 'spending', op: 'remove', lineId: 'line-travel' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const dk: ScenarioDraft = { ...d, keptWhatIfs: [{ id: 'x', name: 'Fewer trips', levers: extras }] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']> }
    const sk = snap(dk, dateAnswer(dk, floor, life, { offsetYears: 1, track: 'floor' }))
    const v = reads(probabilityView(input(sk, { whatIf: { pick: 'new', bundle: [], view: null }, compared: { pick: 'kept:x', bundle: extras, view: readyView(floorAt(1), floorAt(1)) } })))
    expect(v.halves.compared.title).toBe('Fewer trips')
    expect(v.metrics.difference).toBe(copy.workbenchRailFloorUnread)
  })
})

describe('the finer count after the two counts (his go, 2026-12-19): how many of every 100 futures each side’s savings last in', () => {
  // EVERY EXPECTED FIGURE IS WORKED BY HAND from the futures that run out: their count × 100 ÷ the run's futures, to the
  // nearest whole, taken from 100. Each ring's count is typed by hand too, as the engine would give it for that share.
  type Side = readonly [runOuts: number, ring: Headline]
  const NINE = headline(9)
  const EIGHT = headline(8, 'borderline')
  const TOP = headline(9, 'over-funded')
  const NONE = headline(0, 'already-failing')
  const lasting = (runOuts: number, futures: number): number => (futures - runOuts) / futures
  const EDIT = { pick: 'new', bundle: SPEND_LEVER } as const

  /** All retired: the plan's run of 2,000 futures beside a what-if's, each with its own run-outs and ring. */
  const retiredAnswerAt = ([runOuts, ring]: Side, draft: ScenarioDraft = RETIRED): ModelAnswer =>
    headlineAnswer(draft, { ...RETIRED_RUN, headline: ring, distribution: { ...RETIRED_RUN.distribution, survivalFraction: lasting(runOuts, 2_000) } })
  const retiredReading = ([runOuts, ring]: Side): WhatIfReading => ({ kind: 'headline', headline: ring, survivalFraction: lasting(runOuts, 2_000) })
  const retiredPair = (plan: Side, whatIf: Side, over: Partial<ProbabilityInput> = {}) =>
    reads(probabilityView(input(snap(RETIRED, retiredAnswerAt(plan)), { whatIf: { ...EDIT, view: readyView(retiredReading(whatIf), retiredReading(plan)) }, ...over })))

  /** Still working: the same over 16,000 futures, each side's reading the date search's own (its share and its lower bound). */
  const workingReading = (runOuts: number, track: 'full' | 'floor' = 'full', offsetYears = 5): Extract<WhatIfReading, { kind: 'offset' }> => ({
    kind: 'offset',
    reading: offsetReading({ offsetYears, survivalFraction: lasting(runOuts, 16_000) }, 16_000),
    track,
  })
  const workingAnswerAt = (runOuts: number): ModelAnswer => {
    const curve = DIP_CURVE.map((r, i) => (i === 5 ? workingReading(runOuts).reading : r))
    const track = confirmed(curve, 5, [2])
    return dateAnswer(DIP, track, track, { offsetYears: 5, track: 'lifestyle' })
  }
  const workingPair = (plan: number, whatIf: number) =>
    reads(probabilityView(input(snap(DIP, workingAnswerAt(plan)), { whatIf: { ...EDIT, view: readyView(workingReading(whatIf), workingReading(plan)) } })))
  const centres = (v: ReturnType<typeof reads>) => [ringCentre(v.halves.compared), ringCentre(v.halves.alternative)]

  it('[test setup] the retired run holds the 2,000 futures these counts are of', () => {
    expect(RETIRED_RUN.distribution.depletionYears).toHaveLength(2_000)
  })

  it('all retired, his own case: 71 and 147 of 2,000 run out, so both rings read 9 of 10 and the line says 96 and 93', () => {
    // 71 × 100 ÷ 2,000 = 3.55, about 4 run out. 147: 7.35, about 7.
    const v = retiredPair([71, NINE], [147, NINE])
    expect(centres(v)).toEqual(['9 of 10', '9 of 10'])
    expect(v.metrics.difference).toBe('Both show 9 of 10. Out of 100 futures, your plan lasts in about 96, and new what-if in about 93.')
    expect(v.ruleSpoken, 'a pair with no style lands silent, as before').toEqual({})
  })

  it('still working: 2,305 of 16,000 run out, so 86 last and about 14 run out, which add to 100; the ring’s own lower bound (85) is never printed as a share', () => {
    // 2,305 × 100 ÷ 16,000 = 14.4, about 14. 1,631: 10.2, about 10. The bounds under the rings are lower: 85 and 89.
    expect([workingReading(2_305), workingReading(1_631)].map((r) => Math.round(r.reading.quantizedLowerBound * 100)), '[test setup] the bounds').toEqual([85, 89])
    const v = workingPair(2_305, 1_631)
    expect(centres(v)).toEqual(['9 of 10', '9 of 10'])
    expect(v.metrics.difference).toBe('Both show about 9 of 10 futures. Out of 100 futures, your plan lasts in about 86, and new what-if in about 90.')
    expect(runOutShare(2_305, 16_000).words, 'what the page says runs out').toBe('about 14 of 100 futures')
  })

  it('still working, a share of 85 under a ring that reads 8 of 10: one in 100 of rounding never hides the figure, whichever side it is on', () => {
    // 2,417 × 100 ÷ 16,000 = 15.1, so 85 last, which rounds to 9 of 10; its bound is 84, and its ring reads 8 of 10.
    expect([2_417, 2_564, 2_657].map((n) => Math.round(workingReading(n).reading.quantizedLowerBound * 100)), '[test setup] three bounds').toEqual([84, 83, 83])
    for (const v of [workingPair(2_564, 2_417), workingPair(2_417, 2_564)]) expect(centres(v)).toEqual(['8 of 10', '8 of 10'])
    // 2,564 is 16.0 (84 last), and 2,657 is 16.6 (83 last).
    expect(workingPair(2_564, 2_417).metrics.difference).toBe('Both show about 8 of 10 futures. Out of 100 futures, your plan lasts in about 84, and new what-if in about 85.')
    expect(workingPair(2_417, 2_564).metrics.difference).toBe('Both show about 8 of 10 futures. Out of 100 futures, your plan lasts in about 85, and new what-if in about 84.')
    expect(workingPair(2_564, 2_657).metrics.difference).toBe('Both show about 8 of 10 futures. Out of 100 futures, your plan lasts in about 84, and new what-if in about 83.')
  })

  it('all retired, a share right on a tenth’s edge: 310 of 2,000 is 15.5, so 84 stands under a ring that reads 9 of 10', () => {
    expect(retiredPair([310, NINE], [147, NINE]).metrics.difference).toBe('Both show 9 of 10. Out of 100 futures, your plan lasts in about 84, and new what-if in about 93.')
    expect(retiredPair([147, NINE], [310, NINE]).metrics.difference).toBe('Both show 9 of 10. Out of 100 futures, your plan lasts in about 93, and new what-if in about 84.')
  })

  it('a figure further off than that is another run’s: no sentence, whichever side it is on', () => {
    // 340 of 2,000 is 17.0, so 83 last: two short of the least that reads 9 of 10.
    expect(retiredPair([340, NINE], [147, NINE]).metrics.difference).toBe('Both show 9 of 10.')
    expect(retiredPair([147, NINE], [340, NINE]).metrics.difference).toBe('Both show 9 of 10.')
  })

  it('with nothing to compare yet, no room is held for the sentence; from the press it is', () => {
    const open = reads(probabilityView(input(snap(RETIRED, retiredAnswerAt([71, NINE])))))
    expect(open.metrics.differenceReserve).not.toMatch(/out of 100 futures/i)
    expect(retiredPair([71, NINE], [147, NINE]).metrics.differenceReserve).toMatch(/ Out of 100 futures, /)
  })

  it('two shares that print alike are said once', () => {
    // 71 is 3.55 and 85 is 4.25: both about 4.
    expect(retiredPair([71, NINE], [85, NINE]).metrics.difference).toBe('Both show 9 of 10. Out of 100 futures, both last in about 96.')
  })

  it('the two ends are bounds: “more than 99” where none or under 1 of 100 run out, “fewer than 1” where all or over 99 do; never every future, 0 or 100', () => {
    // 40 of 2,000 is 2.0. 9 is 0.45, under 1. 1,995 is 99.75, over 99.
    const top = retiredPair([0, TOP], [40, TOP])
    expect(centres(top)).toEqual(['better than 9 of 10', 'better than 9 of 10'])
    expect(top.metrics.difference).toBe('Both show better than 9 of 10. Out of 100 futures, your plan lasts in more than 99, and new what-if in about 98.')
    expect(retiredPair([0, TOP], [9, TOP]).metrics.difference).toBe('Both show better than 9 of 10. Out of 100 futures, both last in more than 99.')
    expect(retiredPair([2_000, NONE], [1_995, NONE]).metrics.difference).toBe('Both show 0 of 10. Out of 100 futures, both last in fewer than 1.')
    // 1,980 is 99.0: about 1 lasts, and 0 of 10 is its ring's count.
    expect(retiredPair([2_000, NONE], [1_980, NONE]).metrics.difference).toBe('Both show 0 of 10. Out of 100 futures, your plan lasts in fewer than 1, and new what-if in about 1.')
    // Still working the top ring starts at a bound of 95: none of 16,000 run out, and 160 (1.0).
    expect(workingPair(0, 160).metrics.difference).toBe('Both show better than 9 of 10 futures. Out of 100 futures, your plan lasts in more than 99, and new what-if in about 99.')
  })

  it('two counts that differ: the finer count follows them too, on both routes', () => {
    // 420 of 2,000 is 21.0, so 79 last.
    expect(retiredPair([71, NINE], [420, EIGHT]).metrics.difference).toBe('Your plan shows 9 of 10. New what-if shows 8 of 10. Out of 100 futures, your plan lasts in about 96, and new what-if in about 79.')
    // 3,200 of 16,000 is 20.0, so 80 last.
    expect(workingPair(2_305, 3_200).metrics.difference).toBe('Your plan shows about 9 of 10 futures. New what-if shows about 8 of 10 futures. Out of 100 futures, your plan lasts in about 86, and new what-if in about 80.')
  })

  it('both rings on the essentials alone: the sentence says so first', () => {
    const d = DEV_SEEDS.datemixed
    const essentials = [{ kind: 'spending', op: 'remove', lineId: 'line-food' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const life: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: curveOf([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.8, 0.8]) }
    const floorPair = (plan: number, whatIf: number) => {
      const curve = curveOf([0.6, 0.86, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9]).map((r, i) => (i === 1 ? workingReading(plan, 'floor', 1).reading : r))
      const s = snap(d, dateAnswer(d, confirmed(curve, 1), life, { offsetYears: 1, track: 'floor' }))
      const v = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: essentials, view: readyView(workingReading(whatIf, 'floor', 1), workingReading(plan, 'floor', 1)) } })))
      const before = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: essentials, view: null } })))
      expect(before.metrics.differenceReserve).toBe(v.metrics.differenceReserve)
      expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
      return v.metrics.difference
    }
    expect(floorPair(2_305, 1_631)).toBe('Both show about 9 of 10 futures. On the essentials alone, out of 100 futures, your plan lasts in about 86, and new what-if in about 90.')
    expect(floorPair(2_305, 2_305)).toBe('Both show about 9 of 10 futures. On the essentials alone, out of 100 futures, both last in about 86.')
  })

  it('a side whose run gives no share: no sentence, whichever side it is', () => {
    const bare: WhatIfReading = { kind: 'headline', headline: NINE }
    const what = reads(probabilityView(input(snap(RETIRED, retiredAnswerAt([71, NINE])), { whatIf: { ...EDIT, view: readyView(bare, bare) } })))
    expect(what.metrics.difference).toBe('Both show 9 of 10.')
    const { survivalFraction: _gone, ...distribution } = RETIRED_RUN.distribution
    const noShare = headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: NINE, distribution } as unknown as SimulationResult)
    const plan = reads(probabilityView(input(snap(RETIRED, noShare), { whatIf: { ...EDIT, view: readyView(retiredReading([147, NINE]), bare) } })))
    expect(plan.metrics.difference).toBe('Both show 9 of 10.')
  })

  it('the room is held from the press: one reserve before and after a run lands, as long as every form the pair can print, kept names too', () => {
    const NAMES = [{ id: 'a', name: 'Spend a little less', levers: SPEND_LEVER }, { id: 'b', name: 'Pre-tax savings first', levers: SPEND_LEVER }] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>
    const draft: ScenarioDraft = { ...RETIRED, keptWhatIfs: NAMES }
    // Each share with the ring the engine gives it: 900 of 2,000 is 45.0, so 55 last, which is 6 of 10.
    const sides: readonly Side[] = [[0, TOP], [40, TOP], [71, NINE], [147, NINE], [420, EIGHT], [900, headline(6, 'off-track')], [1_995, NONE], [2_000, NONE]]
    const held = new Set<string>()
    let said = 0
    for (const plan of sides) {
      for (const other of sides) {
        const landed = retiredPair(plan, other)
        const pressed = reads(probabilityView(input(snap(RETIRED, retiredAnswerAt(plan)), { whatIf: { ...EDIT, view: null } })))
        expect(pressed.metrics.difference).toBeNull()
        expect(pressed.metrics.differenceReserve).toBe(landed.metrics.differenceReserve)
        held.add(landed.metrics.differenceReserve)
        const view = (s: Side) => readyView(retiredReading(s), retiredReading(plan))
        const two = (shown: boolean) =>
          reads(
            probabilityView(
              input(snap(draft, retiredAnswerAt([71, NINE], draft)), {
                whatIf: { pick: 'kept:b', bundle: SPEND_LEVER, view: shown ? view(other) : null },
                compared: { pick: 'kept:a', bundle: SPEND_LEVER, view: shown ? view(plan) : null },
              }),
            ),
          )
        expect(two(false).metrics.differenceReserve).toBe(two(true).metrics.differenceReserve)
        for (const v of [landed, two(true)]) {
          expect(v.metrics.differenceReserve.length, v.metrics.difference!).toBeGreaterThanOrEqual(v.metrics.difference!.length)
          if (/out of 100 futures/i.test(v.metrics.difference!)) said += 1
        }
      }
    }
    expect(held.size, 'the two bundles decide it, never the counts').toBe(1)
    expect(said, '[non-vacuity] every pair says it').toBe(2 * sides.length ** 2)
    for (const plan of [0, 160, 1_631, 2_305, 2_417, 8_800, 15_990, 16_000]) {
      for (const other of [0, 160, 1_631, 2_305, 2_417, 8_800, 15_990, 16_000]) {
        const v = workingPair(plan, other)
        expect(v.metrics.differenceReserve.length, v.metrics.difference!).toBeGreaterThanOrEqual(v.metrics.difference!.length)
      }
    }
  })

  it('two kept what-ifs side by side, and one beside your plan on the left: each by its own name, the right side first', () => {
    const NAMES = [{ id: 'a', name: 'Spend a little less', levers: SPEND_LEVER }, { id: 'b', name: 'Pre-tax savings first', levers: SPEND_LEVER }] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>
    const draft: ScenarioDraft = { ...RETIRED, keptWhatIfs: NAMES }
    const s = snap(draft, retiredAnswerAt([71, NINE], draft))
    const view = (side: Side) => readyView(retiredReading(side), retiredReading([71, NINE]))
    const right = { pick: 'kept:a', bundle: SPEND_LEVER, view: view([147, NINE]) } as const
    // 200 of 2,000 is 10.0, so 90 last.
    const two = reads(probabilityView(input(s, { whatIf: { pick: 'kept:b', bundle: SPEND_LEVER, view: view([200, NINE]) }, compared: right })))
    expect(two.metrics.difference).toBe('Both show 9 of 10. Out of 100 futures, Spend a little less lasts in about 93, and Pre-tax savings first in about 90.')
    const left = reads(probabilityView(input(s, { compared: right })))
    expect(left.metrics.difference).toBe('Both show 9 of 10. Out of 100 futures, Spend a little less lasts in about 93, and your plan in about 96.')
  })
})

describe('Probability on an aged plan whose crowned stop year has passed (`datearrived`’s shape)', () => {
  it('the ring keeps the plan’s own count (the "Stopping then" count) and says the year is past, never "if you stop in" it', () => {
    // Built six years ago; the lifestyle crown at offset 5 is last year.
    const wall = DIP.startCalendarYear + 6
    const s = snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
    const v = reads(probabilityView(input(s, {
      wallCalendarYear: wall,
      notes: composeAnswerNotes(s, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear: wall }),
    })))
    const ring = v.halves.compared.ring
    expect(ring.kind === 'face' && ring.face.caption).toBe(slots.snapshotRingStoppedIn(DIP.startCalendarYear + 5))
    expect(ringCentre(v.halves.compared)).toBe(slots.xOfTen(Math.round(DIP_CURVE[5]!.quantizedLowerBound * 10)))
  })
})

describe('Odds by stop year: the four honesty rules, and the lines under the chart', () => {
  const s = snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
  const odds = reads(probabilityView(input(s, { chart: 'odds' }))).odds!
  const hero = odds.series[0]!

  it('the on-track line is drawn at BAR_RUNG (8.5), so clearing reads by position', () => {
    expect(odds.barRung).toBe(BAR_RUNG)
    expect(BAR_RUNG).toBe(8.5)
    for (const c of hero.columns) expect(c.rung >= 9).toBe(c.clears)
  })

  it('the crown sits on the durable date, never the tallest column', () => {
    const crowned = hero.columns.filter((c) => c.isCrown)
    expect(crowned.map((c) => c.year)).toEqual([DIP.startCalendarYear + 5])
    const tallest = Math.max(...hero.columns.map((c) => c.rung))
    expect(crowned[0]!.rung).toBeLessThan(tallest)
    expect(crowned[0]!.lines[0]).toBe(copy.ladderCrownLabel)
    expect(crowned[0]!.inline).toBe(slots.oddsInline([copy.ladderCrownLabel, slots.xOfTen(crowned[0]!.rung)]))
  })

  it('a dipped year wears its “doesn’t hold” word', () => {
    const dipped = hero.columns.find((c) => c.year === DIP.startCalendarYear + 2)!
    expect(dipped.isDip).toBe(true)
    expect(dipped.lines).toEqual([slots.xOfTen(dipped.rung), copy.oddsDipWord])
    expect(dipped.inline).toBe(slots.oddsInline([slots.xOfTen(dipped.rung), copy.oddsDipWord]))
  })

  it('a column at the ceiling prints “better than 9 of 10”, never “10 of 10”', () => {
    const ceiling = hero.columns.filter((c) => c.rung >= 10)
    expect(ceiling.length).toBeGreaterThan(0)
    // The ceiling's words, over two lines, read whole as "better than 9 of 10".
    for (const c of ceiling) expect(c.lines.slice(-2).join(' ')).toBe(slots.xOfTenAtCeiling())
    for (const c of ceiling) expect(c.inline.endsWith(slots.xOfTenAtCeiling())).toBe(true)
    expect(JSON.stringify(odds.series)).not.toContain('10 of 10')
    expect(odds.labels.yTick(10)).not.toBe('10 of 10')
  })

  it('a no-date track draws no crown, and the curve’s explanation stands under it', () => {
    const none: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: curveOf([0.5, 0.6, 0.7, 0.8, 0.82, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8]) }
    const o = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, none, none, undefined)), { chart: 'odds' }))).odds!
    expect(o.series.flatMap((x) => x.columns).some((c) => c.isCrown)).toBe(false)
    expect(o.notes).toContain(slots.noDateHowClose(slots.xOfTen(8)))
  })

  it('a provisional curve wears the provisional tag', () => {
    const o = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }, 'provisional')), { chart: 'odds' }))).odds!
    expect(o.tag).toBe(copy.answerProvisionalTag)
  })

  it('on an aged plan no passed stop year is plotted', () => {
    const aged = input(s, { chart: 'odds', wallCalendarYear: DIP.startCalendarYear + 3 })
    const o = reads(probabilityView({ ...aged, notes: composeAnswerNotes(s, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear: DIP.startCalendarYear + 3, agedBalancesYear: DIP.startCalendarYear }) })).odds!
    const years = o.series[0]!.columns.map((c) => c.year)
    expect(Math.min(...years)).toBe(DIP.startCalendarYear + 3)
    expect(o.notes).toContain(slots.ladderCaveatAgedBalances(DIP.startCalendarYear))
  })

  it('a split household draws the essentials track beside it, hatched and named, every bar printing its count', () => {
    const floorCurve = curveOf([0.86, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9])
    const floor = confirmed(floorCurve, 0)
    const o = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, floor, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })), { chart: 'odds' }))).odds!
    expect(o.series.map((x) => [x.id, x.pattern])).toEqual([
      ['hero', 'solid'],
      ['floor', 'hatch'],
    ])
    for (const c of o.series[1]!.columns) expect(c.lines.length).toBeGreaterThan(0)
    expect(o.series[1]!.name).toBe(copy.oddsSeriesFloor)
    expect(o.series[1]!.columns.some((c) => c.isCrown)).toBe(false)
  })

  it('a split household’s essentials columns never say “your date” in their tooltip or screen-reader words (no crown is drawn there)', () => {
    // The essentials track is dated at offset 0 (`curveMarks` crowns it), but the chart draws the crown on the hero only.
    const floorCurve = curveOf([0.86, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9])
    const o = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, confirmed(floorCurve, 0), LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })), { chart: 'odds' }))).odds!
    const yourDate = 'That’s your date'
    const floorCols = o.series[1]!.columns
    expect(floorCols.some((c) => c.describe.includes(yourDate))).toBe(false)
    // The undrawn crown reads as the year it is: clearing the line.
    expect(floorCols[0]!.describe).toBe(slots.oddsPoint(DIP.startCalendarYear, 'floor', slots.xOfTen(floorCols[0]!.rung), 'clears', false))
    // The hero's drawn crown keeps its words.
    expect(o.series[0]!.columns.filter((c) => c.describe.includes(yourDate)).map((c) => c.year)).toEqual([DIP.startCalendarYear + 5])
  })

  it('the retired route offers no Odds by stop year', () => {
    const r = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN)), { chart: 'odds' })))
    expect(r.chart).toBe('rings')
    expect(r.odds).toBeUndefined()
  })
})

describe('Odds by stop year carries the answer’s notes (it has no key-metric column)', () => {
  it('dip (a working household, its state unpriced): exactly one state clause on the odds view, in its footnote row', () => {
    const s = snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
    const inp = input(s, { chart: 'odds' })
    expect(inp.notes.stateNote, '[test] dip carries a state clause').not.toBeNull()
    const v = reads(probabilityView(inp))
    expect(v.chart).toBe('odds')
    expect(v.noteLines).toEqual([inp.notes.stateNote])
    const his = { ...DIP, ownRates: { stockPct: 7 } }
    expect(reads(probabilityView(input(snap(his, dateAnswer(his, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })), { chart: 'odds' }))).noteLines[0], 'his own rates come first').toBe('Your answer uses your own figure for stock growth, not B9’s.')
    // Everything the odds view prints under its chart and in its footnote row (the rings view's key-metric column is not drawn).
    const printed = [...v.odds!.notes, ...v.noteLines, ...v.footnotes]
    expect(printed.filter((l) => l === inp.notes.stateNote)).toHaveLength(1)
    // The rings view keeps it last in the key-metric column, once.
    expect(v.metrics.lines.filter((l) => l === inp.notes.stateNote)).toHaveLength(1)
  })

  it('date65 (Medicare priced): the affirmation rides with the residual it qualifies, just above it', () => {
    const d = DEV_SEEDS.date65
    const s = snap(d, dateAnswer(d, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
    const inp = input(s, { chart: 'odds' })
    const priced = inp.notes.medicarePriced
    if (priced === null) throw new Error('[test] date65 is Medicare-priced')
    const v = reads(probabilityView(inp))
    const row = [...v.noteLines, ...v.footnotes]
    expect(row.indexOf(priced.affirmation)).toBeGreaterThanOrEqual(0)
    expect(row.indexOf(priced.affirmation) + 1).toBe(row.indexOf(priced.residual))
  })
})

describe('The rows’ second lines: said once when both halves carry the same ones', () => {
  // The rows pair by their kind (gap 9's U7), so each planted row carries one: the survivor's, then the essentials'.
  const KINDS = ['survivor', 'essentials'] as const
  const half = (side: 'alternative' | 'compared', notes: readonly string[][]): HalfView =>
    ({ side, title: side, ring: { kind: 'empty', caption: '' }, loading: false, rows: notes.map((n, i) => ({ kind: KINDS[i], text: `row ${i}`, notes: n })) }) as unknown as HalfView
  // The essentials row holds one line at most, the relief note, so where both halves carry it, it is the shared list's first
  // line (`sharedTrim`), and the survivor's lines follow it (`sharedNotes`).
  it('the same lines on both halves: one shared list, the halves keep their rows’ headlines only', () => {
    const s = shareRowNotes(half('alternative', [['a'], ['b']]), half('compared', [['a'], ['b']]))
    expect([s.sharedTrim, s.sharedNotes]).toEqual(['b', ['a']])
    expect(s.halves.alternative.rows.map((r) => [r.text, r.notes])).toEqual([['row 0', []], ['row 1', []]])
    expect(s.halves.compared.rows.map((r) => r.notes)).toEqual([[], []])
  })
  it('a lever that changes a line (the what-if’s own spending): each half keeps its own changed line, the rest stays shared', () => {
    const s = shareRowNotes(half('alternative', [['a, spending changed'], ['b']]), half('compared', [['a'], ['b']]))
    expect([s.sharedTrim, s.sharedNotes]).toEqual(['b', undefined])
    expect(s.halves.alternative.rows.map((r) => r.notes)).toEqual([['a, spending changed'], []])
    expect(s.halves.compared.rows.map((r) => r.notes)).toEqual([['a'], []])
  })
  it('no line in common: nothing is shared', () => {
    expect(shareRowNotes(half('alternative', [['x']]), half('compared', [['y']])).sharedNotes).toBeUndefined()
  })
  it('a half with no rows (still figuring): nothing is shared', () => {
    expect(shareRowNotes(half('alternative', []), half('compared', [['a']])).sharedNotes).toBeUndefined()
  })
  it('U10’s second read, B-L2: the Essentials row’s qualifier, shared, leads the row (ahead of the rule caption), never among the other lines', () => {
    // On a plan opened in a later year too, whose words name its first year.
    for (const trim of [copy.floorReadoutTrimNote, slots.floorReadoutTrimNoteSince(2024)]) {
      const s = shareRowNotes(half('alternative', [['basis', 'income'], [trim]]), half('compared', [['basis', 'income'], [trim]]))
      expect(s.sharedTrim).toBe(trim)
      expect(s.sharedNotes).toEqual(['basis', 'income'])
      // Not shared (one half alone has the row): it stays under that half's own row.
      const one = shareRowNotes(half('alternative', [['basis']]), half('compared', [['basis'], [trim]]))
      expect(one.sharedTrim).toBeUndefined()
      expect(one.halves.compared.rows[1]!.notes).toEqual([trim])
    }
  })
})

describe('The Recommended pick: the record’s own action, only while current', () => {
  const current: SavedRecommendationStatus = { current: true } as unknown as SavedRecommendationStatus
  const stale: SavedRecommendationStatus = { current: false } as unknown as SavedRecommendationStatus
  const v6 = {
    action: { policy: 'proportional', rothConversion: { kind: 'none' } },
  } as unknown as SavedRecommendationV3
  const v5 = { action: { policy: 'proportional' } } as unknown as SavedRecommendationV3

  it('a current, runnable record is offered and is the landing pick; it runs the record’s own bundle', () => {
    expect(recommendedOffer({ record: v6, status: current })).toEqual({ kind: 'runnable', bundle: recommendationBundle(v6) })
    expect(landingPick({ record: v6, status: current })).toBe('recommended')
    const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
    const v = reads(probabilityView(input(s, { record: { record: v6, status: current }, whatIf: { pick: 'recommended', bundle: recommendationBundle(v6)!, view: null } })))
    expect(v.picker.items.map((i) => i.value)).toEqual(['new', 'recommended'])
    expect(v.picker.value).toBe('recommended')
    expect(v.halves.alternative.title).toBe(copy.probabilityPickRecommended)
  })

  it('a stale record, or one saved before version 6, shows words, names the page with its door, and runs nothing', () => {
    const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
    const st = reads(probabilityView(input(s, { record: { record: v6, status: stale } })))
    expect(st.recordNote).toEqual({ words: copy.workbenchRailRecStale, door: 'tax-strategies' })
    expect(st.picker.items.map((i) => i.value)).toEqual(['new'])
    const old = reads(probabilityView(input(s, { record: { record: v5, status: current } })))
    expect(old.recordNote?.words).toBe(copy.workbenchRailRecOld)
    expect(landingPick({ record: v5, status: current })).toBe('new')
    // A pick of Recommended with no runnable record falls back to the new what-if (never a runtime null).
    const fallback = reads(probabilityView(input(s, { record: { record: v6, status: stale }, whatIf: { pick: 'recommended', bundle: [], view: null } })))
    expect(fallback.picker.value).toBe('new')
  })

  it('both sides asked for Recommended (Snapshot’s "Try it in the plan" over a right side showing it): the left shows it, the right reads your plan', () => {
    const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
    const bundle = recommendationBundle(v6)!
    const v = reads(probabilityView(input(s, { record: { record: v6, status: current }, whatIf: { pick: 'recommended', bundle, view: null }, compared: { pick: 'recommended', bundle, view: null } })))
    expect(v.halves.alternative.title).toBe(copy.probabilityPickRecommended)
    expect(v.comparedPicker.value).toBe('plan')
    expect(v.halves.compared.title).toBe(copy.probabilityPlanTitle)
  })

  it('with someone still working a current record is offered too; with none, only the new what-if', () => {
    const s = snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
    const picks = (o: Partial<ProbabilityInput>) => reads(probabilityView(input(s, o))).picker.items.map((i) => i.value)
    expect(picks({ record: { record: v6, status: current } })).toContain('recommended')
    expect(picks({})).toEqual(['new'])
  })

  it('U10’s second read, D-H4: with Recommended shown on a record ranked on Leave more behind, the bars say they count pre-tax money before the heirs’ tax; never on Pay less tax or without Recommended', () => {
    const s = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
    const of = (goal: 'leave-more' | 'pay-less-tax', pick: 'recommended' | 'new') => {
      const record = { ...v6, goal } as unknown as SavedRecommendationV3
      return reads(probabilityView(input(s, { record: { record, status: current }, whatIf: { pick, bundle: pick === 'recommended' ? recommendationBundle(v6)! : [], view: null } })))
    }
    const words = 'These figures count pre-tax accounts in full, before your heirs pay tax. “Leave more behind” ranks strategies on what your heirs keep after tax.'
    expect(copy.recommendedBeforeHeirsTax).toBe(words)
    const leave = of('leave-more', 'recommended')
    expect(leave.bars, '[test setup] the bars draw').toBeDefined()
    expect(leave.bars!.caption.endsWith(` ${words}`)).toBe(true)
    expect(leave.bars!.description.endsWith(` ${words}`)).toBe(true)
    expect(of('pay-less-tax', 'recommended').bars!.caption).not.toContain(words)
    expect(of('leave-more', 'new').bars!.caption, 'no Recommended side').not.toContain(words)
  })
})

describe('The answer states', () => {
  it('pending gives the computing frame and no number; compute-error the retry; the fallback names what it waits for', () => {
    const pending = probabilityView(input(snap(RETIRED, { kind: 'pending' } as unknown as ModelAnswer)))
    expect(pending.kind).toBe('pending')
    expect(JSON.stringify(pending)).not.toMatch(/of 10/)
    const err = probabilityView(input(snap(RETIRED, { kind: 'compute-error' } as unknown as ModelAnswer)))
    expect(err.kind).toBe('compute-error')
    const cleared: ScenarioDraft = { ...RETIRED, annualSpendingReal: undefined } as ScenarioDraft
    const fb = probabilityView(input(snap(cleared, { kind: 'inputs-incomplete' } as unknown as ModelAnswer)))
    expect(fb.kind).toBe('fallback')
    if (fb.kind !== 'fallback') return
    expect(fb.missing.lead).toBe(copy.answerIncomplete)
    expect(fb.missing.stillNeeded).toBe(`${copy.answerStillNeeded} ${copy.profileKindLiving}`)
    // The name is a door to the drawer the figure is typed in; a read-only tab keeps the plain line and draws none.
    expect(fb.missing.doors?.names).toEqual([{ key: 'profileKindLiving', name: copy.profileKindLiving, door: { kind: 'living' } }])
    const readOnly = probabilityView({ ...input(snap(cleared, { kind: 'inputs-incomplete' } as unknown as ModelAnswer)), readOnly: true })
    expect(readOnly.kind === 'fallback' && readOnly.missing.doors).toBeUndefined()
  })

  it('an already-failing headline prints 0 and an empty arc; the ceiling prints “better than 9 of 10”', () => {
    const failing = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: headline(0, 'already-failing') })))))
    const ring = failing.halves.compared.ring
    expect(ring.kind === 'face' && ring.face.arc).toBe(0)
    expect(ringCentre(failing.halves.compared)).toBe(slots.xOfTen(0))
    const ceil = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: headline(9, 'over-funded') })))))
    expect(ringCentre(ceil.halves.compared)).toBe(slots.xOfTenAtCeiling())
  })
})

describe('The state clause names the state the run priced', () => {
  for (const [seed, words] of [
    ['nc', 'North Carolina'],
    ['pa', 'Pennsylvania'],
    ['fl', 'Florida'],
  ] as const) {
    it(`${seed}: the key-metric column names ${words}`, () => {
      const d = DEV_SEEDS[seed]
      const v = reads(probabilityView(input(snap(d, headlineAnswer(d, realRun(d))))))
      expect([...v.metrics.lines, ...v.footnotes].join(' ')).toContain(words)
    })
  }

  it('elsewhere: the unpriced monolith', () => {
    const d = DEV_SEEDS.elsewhere
    const v = reads(probabilityView(input(snap(d, headlineAnswer(d, realRun(d))))))
    expect([...v.metrics.lines, ...v.footnotes].join(' ')).toContain(copy.verdictStateUnpricedNote)
  })

  it('a North Carolina couple with no accounts: no tax to work out, and never "B9 doesn’t work out your state’s income tax"', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.nc, enteredAccounts: [], incomeStreams: [] }
    const v = reads(probabilityView(input(snap(d, headlineAnswer(d, realRun(d))))))
    const said = [...v.metrics.lines, ...v.footnotes].join(' ')
    expect(said).toContain(copy.careVerdictNone)
    expect(said).not.toContain(copy.verdictStateUnpricedNote)
  })
})

describe('RC5: the two-up over kept what-ifs', () => {
  const KEPT = [
    { id: 'a', name: 'Spend less', levers: SPEND_LEVER },
    { id: 'b', name: 'Move', levers: [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }] },
  ] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>
  const draft: ScenarioDraft = { ...RETIRED, keptWhatIfs: KEPT }
  const s = snap(draft, headlineAnswer(draft, RETIRED_RUN))

  it('both pickers offer the kept what-ifs; neither offers the one the other side shows', () => {
    const v = reads(probabilityView(input(s, { whatIf: { pick: 'kept:a', bundle: SPEND_LEVER, view: null }, compared: { pick: 'kept:b', bundle: KEPT[1]!.levers, view: null } })))
    expect(v.picker.items.map((i) => i.label)).toEqual([copy.probabilityPickNew, 'Spend less'])
    expect(v.comparedPicker.items.map((i) => i.label)).toEqual([copy.probabilityPlanTitle, 'Move'])
    expect(v.halves.alternative.title).toBe('Spend less')
    expect(v.halves.compared.title).toBe('Move')
  })

  it('two kept what-ifs, neither your plan: each half its own reading, both named in the difference line', () => {
    const left = readyView({ kind: 'headline', headline: headline(6) }, { kind: 'headline', headline: headline(7) })
    const right = readyView({ kind: 'headline', headline: headline(8) }, { kind: 'headline', headline: headline(7) })
    const v = reads(probabilityView(input(s, { whatIf: { pick: 'kept:a', bundle: SPEND_LEVER, view: left }, compared: { pick: 'kept:b', bundle: KEPT[1]!.levers, view: right } })))
    expect(ringCentre(v.halves.alternative)).toBe(slots.xOfTen(6))
    expect(ringCentre(v.halves.compared)).toBe(slots.xOfTen(8))
    const text = (n: number) => JSON.stringify(v.metrics.difference).includes(slots.xOfTen(n))
    expect(v.metrics.difference?.startsWith('Move shows')).toBe(true)
    expect(v.metrics.difference).toContain('Spend less shows')
    expect(text(6) && text(8)).toBe(true)
    expect(v.metrics.differenceReserve.length, 'the reserve holds the widest form for these two names').toBeGreaterThanOrEqual(v.metrics.difference!.length)
  })

  it('a reopened kept what-if, edited, is named "changed, not kept" on its half and in its picker', () => {
    const v = reads(probabilityView(input(s, { whatIf: { pick: 'kept:a', bundle: [], view: null, changed: true } })))
    expect(v.halves.alternative.title).toBe(slots.probabilityKeptChanged('Spend less'))
    expect(v.picker.items.find((i) => i.value === 'kept:a')?.label).toBe(slots.probabilityKeptChanged('Spend less'))
  })

  it('a pick that can no longer be made (its kept what-if deleted) reads the default: your plan, the new what-if', () => {
    const v = reads(probabilityView(input(s, { whatIf: { pick: 'kept:gone', bundle: [], view: null }, compared: { pick: 'kept:gone', bundle: [], view: null } })))
    expect(v.picker.value).toBe('new')
    expect(v.comparedPicker.value).toBe('plan')
    expect(v.halves.compared.title).toBe(copy.probabilityPlanTitle)
  })

  it('a refused kept what-if on the right says why in words and prints no count', () => {
    const v = reads(probabilityView(input(s, { compared: { pick: 'kept:b', bundle: KEPT[1]!.levers, view: { kind: 'refused', refusal: { kind: 'account-gone', accountId: 'x' } } } })))
    expect(v.halves.compared.status).toBe(copy.workbenchRailRefusedAccountGone)
    expect(v.halves.compared.ring.kind).toBe('empty')
  })

  it('a read-only view composes alike: the panel carries no write action (the list’s writes are the drawer’s)', () => {
    const a = probabilityView(input(s, { readOnly: true, compared: { pick: 'kept:b', bundle: KEPT[1]!.levers, view: null } }))
    const b = probabilityView(input(s, { readOnly: false, compared: { pick: 'kept:b', bundle: KEPT[1]!.levers, view: null } }))
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})

describe('The subsidy-rules health line (the register’s Tier 0 line RC10 lost)', () => {
  const HEALTH = DEV_SEEDS.health
  const PLAN_RUN = realRun(HEALTH)
  const answer = headlineAnswer(HEALTH, PLAN_RUN)
  const s = snap(HEALTH, answer)
  const flip = (enhanced: boolean) => [{ kind: 'aca-subsidy', enhanced }] as unknown as ProbabilityInput['whatIf']['bundle']
  const FLIP = flip(HEALTH.enhancedSubsidies !== true)
  // FLIP changes the subsidy rules alone, so the line names each side's rules (the rules line's door Caddie walk,
  // b9-cloud-30): the bigger discount's form on a plan on current law, current law's on a plan that assumes the bigger one.
  const DELTA = HEALTH.enhancedSubsidies === true ? slots.subsidyRegimeCostDeltaCurrentLaw : slots.subsidyRegimeCostDeltaBigger
  // `health`'s committed futures include some that run out: every line here carries Health Care's run-out clause.
  const ro = (line: string): string => `${line} ${copy.healthLifetimeStopsAtRunOut}`

  /** Lanes over the real engine (the worker's own entry), settled as each request arrives. */
  const engineLanes = (): WhatIfSlotLanes => {
    const group = createLaneGroup({ runsInWorker: () => true })
    const lane = () =>
      group.lane(async (r: EngineRunRequest) => {
        const decoded = fromWire(runEngine(r.params, r.seed, r.options))
        return decoded.ok ? { ok: true as const, value: decoded.result } : { ok: false as const, reason: decoded.reason }
      })
    return { many: lane(), steady: lane(), rough: lane(), plan: lane() }
  }
  const settled = async (bundle: ProbabilityInput['whatIf']['bundle']): Promise<WhatIfSlotView> => {
    const slot = createWhatIfSlot(engineLanes())
    slot.ask(answer, HEALTH.seed, { bundle: bundle, balancesYear: BALANCES_YEAR, keepRule: false })
    for (let i = 0; i < 20; i++) await new Promise<void>((r) => setTimeout(r, 0))
    return whatIfSlotView(slot.getSnapshot())
  }
  /** Each future's own lifetime health total, then the middle of them: computed here, apart from the code under test. */
  const ownMedian = (r: SimulationResult): number => {
    const ta = r.distribution.taxAware!
    const totals = ta.lifetimeNetPremiumReal.map((p, i) => p + ta.lifetimeMedicareCostReal[i]!).sort((a, b) => a - b)
    const m = totals.length / 2
    return totals.length % 2 === 0 ? (totals[m - 1]! + totals[m]!) / 2 : totals[Math.floor(m)]!
  }

  it('red-first on `health`: each rule’s own lifetime health cost beside the odds, the plan’s off its committed futures', async () => {
    const view = await settled(FLIP)
    const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: FLIP, view } })))
    const flipped = fromWire(runEngine(buildSpineParams(applyBundleOk(HEALTH, FLIP))!, HEALTH.seed!, { survivorConditioned: true }))
    if (!flipped.ok) throw new Error(flipped.reason)
    // The raw figures, exactly: each side's own median of per-future totals (never the parts' medians added).
    if (view.kind !== 'shown' || view.many.kind !== 'ready' || view.planHealth.kind !== 'ready') throw new Error('[test] not landed')
    expect(view.many.value.whatIfHealthReal).toBe(ownMedian(flipped.result))
    expect(view.planHealth.value).toBe(ownMedian(PLAN_RUN))
    // Health Care's grain (its lifetime block): the plan's figure is the same statistic there.
    const fmt = deltaDollarBlock(ownMedian(flipped.result), ownMedian(PLAN_RUN))
    const a = fmt(ownMedian(flipped.result))
    const b = fmt(ownMedian(PLAN_RUN))
    expect(a, '[non-vacuity] the two rules print different lifetime costs on `health`').not.toBe(b)
    expect(PLAN_RUN.distribution.depletionYears.some(isDepleted), '[non-vacuity] some of the plan’s futures run out').toBe(true)
    expect(w.metrics.health?.line).toBe(ro(DELTA(a, b)))
    expect(w.metrics.health!.reserve.length, 'the reserve holds the widest form').toBeGreaterThanOrEqual(w.metrics.health!.line!.length)
  })

  it('the two sides share futures: a what-if that keeps the plan’s own rules reads the plan’s figure exactly (the even arm)', async () => {
    const same = flip(HEALTH.enhancedSubsidies === true)
    const view = await settled(same)
    if (view.kind !== 'shown' || view.many.kind !== 'ready' || view.planHealth.kind !== 'ready') throw new Error('[test] not landed')
    expect(view.many.value.whatIfHealthReal).toBe(view.planHealth.value)
    const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: same, view } })))
    expect(w.metrics.health?.line).toBe(ro(slots.subsidyRegimeCostEven(deltaDollarBlock(ownMedian(PLAN_RUN))(ownMedian(PLAN_RUN)))))
  })

  const landed = (whatIf: number | undefined, plan: Extract<WhatIfSlotView, { kind: 'shown' }>['planHealth'], updating = false): WhatIfSlotView => ({
    kind: 'shown',
    many: {
      kind: 'ready',
      value: { plan: { kind: 'headline', headline: headline(7) }, whatIf: { kind: 'headline', headline: headline(8) }, ...(whatIf !== undefined ? { whatIfHealthReal: whatIf } : {}) },
      answerKey: 'a',
      updating,
    },
    steady: { kind: 'loading' },
    rough: { kind: 'loading' },
    planHealth: plan,
  })
  const ready = (value: number) => ({ kind: 'ready' as const, value, answerKey: 'a', updating: false })

  it('prints nothing until both sides land on the current key, but holds its cell from the first frame', () => {
    for (const view of [null, landed(300_000, { kind: 'loading' }), landed(undefined, ready(330_000)), landed(300_000, ready(330_000), true), landed(300_000, { kind: 'error' })]) {
      const w = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: FLIP, view } })))
      expect(w.metrics.health?.line).toBeNull()
      expect(w.metrics.health?.reserve).toBe(ro(DELTA('9,999,000', '9,999,000')))
    }
  })

  it('where neither side’s futures run out, no run-out clause; a what-if run that runs out adds it (each lifetime sum stops at its run-out)', () => {
    const lasting = { ...PLAN_RUN, distribution: { ...PLAN_RUN.distribution, depletionYears: PLAN_RUN.distribution.depletionYears.map(() => -1) } } as SimulationResult
    const ls = snap(HEALTH, headlineAnswer(HEALTH, lasting))
    const plain = reads(probabilityView(input(ls, { whatIf: { pick: 'new', bundle: FLIP, view: landed(300_000, ready(330_000)) } })))
    expect(plain.metrics.health?.line).toBe(DELTA('300,000', '330,000'))
    // The reserve holds the clause whatever lands (the what-if side's run-out is known only once it lands).
    expect(plain.metrics.health?.reserve).toBe(ro(DELTA('9,999,000', '9,999,000')))
    const view = landed(300_000, ready(330_000))
    if (view.kind !== 'shown' || view.many.kind !== 'ready') throw new Error('[test] not landed')
    const ranOut: WhatIfSlotView = { ...view, many: { ...view.many, value: { ...view.many.value, whatIfHealthRanOut: true } } }
    const flagged = reads(probabilityView(input(ls, { whatIf: { pick: 'new', bundle: FLIP, view: ranOut } })))
    expect(flagged.metrics.health?.line).toBe(ro(DELTA('300,000', '330,000')))
  })

  it('only where the left side tries the subsidy rules beside your plan', () => {
    const view = landed(300_000, ready(330_000))
    const spend = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view } })))
    expect(spend.metrics.health, 'a what-if that leaves the rules alone carries no health cell').toBeUndefined()
    const kept = [{ id: 'k', name: 'Old rules', levers: SPEND_LEVER }] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>
    const keptDraft: ScenarioDraft = { ...HEALTH, keptWhatIfs: kept }
    const beside = reads(probabilityView(input(snap(keptDraft, headlineAnswer(keptDraft, PLAN_RUN)), { whatIf: { pick: 'new', bundle: FLIP, view }, compared: { pick: 'kept:k', bundle: SPEND_LEVER, view: null } })))
    expect(beside.metrics.health, 'its words name your plan, so beside a kept what-if it is not printed').toBeUndefined()
    const both = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: [...SPEND_LEVER, ...FLIP], view } })))
    expect(both.metrics.health?.line).toBe(ro(slots.subsidyRegimeCostDelta('300,000', '330,000')))
  })

  it('the other orientation: a kept what-if that tries the rules on the right, your plan on the left, from the right slot’s view, named', () => {
    const kept = [{ id: 'k', name: 'Old rules', levers: FLIP }] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>
    const keptDraft: ScenarioDraft = { ...HEALTH, keptWhatIfs: kept }
    const ks = snap(keptDraft, headlineAnswer(keptDraft, PLAN_RUN))
    const w = reads(probabilityView(input(ks, { whatIf: { pick: 'new', bundle: [], view: null }, compared: { pick: 'kept:k', bundle: FLIP, view: landed(300_000, ready(330_000)) } })))
    expect(w.metrics.health?.line).toBe(ro(slots.subsidyRegimeCostDeltaWith('Old rules', '300,000', '330,000')))
    // Premiums, never costs (RC10's As-built): the figure holds no out-of-pocket spending.
    for (const l of [w.metrics.health!.line!, slots.subsidyRegimeCostDelta('1', '2'), slots.subsidyRegimeCostEven('1')]) expect(l).toMatch(/^Lifetime health premiums /)
    expect(w.metrics.health!.reserve.length).toBeGreaterThanOrEqual(w.metrics.health!.line!.length)
    // A left side with changes of its own is not your plan: no line.
    const busy = reads(probabilityView(input(ks, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: null }, compared: { pick: 'kept:k', bundle: FLIP, view: landed(300_000, ready(330_000)) } })))
    expect(busy.metrics.health).toBeUndefined()
  })
})

// The plan's rules at the clause's head (council wf_22c66859-ea9, b9-cloud-31; the register's Tier 1 *The rules line's
// door lands on the comparison, but the left side never says it is current law…*, its (a)). The room or trim clause is
// the plan's reading under the plan's rules; where a side on screen runs other rules it names the plan's at its head.
// The gate reads each side's producer: the plan's rules from the ANSWER's draft, a side's from its own bundle.
describe('The plan’s rules at the head of the room clause (council wf_22c66859-ea9)', () => {
  const HEALTH = DEV_SEEDS.health
  const flip = (enhanced: boolean) => [{ kind: 'aca-subsidy', enhanced }] as unknown as ProbabilityInput['whatIf']['bundle']
  /** A sized spend answer for this answer's own verdict, its edge one $100 step above the entered spend. */
  const sizedFor = (answer: ModelAnswer): MemoryModelSnapshot['spend'] => {
    const raw = rawDisplayed(answer)!
    const edge = Math.floor(raw.spendPerMonthReal / 100) * 100 + 400
    return { kind: 'resolved', outcome: { kind: 'sized', direction: raw.direction as 'room', monthlyReal: edge, failedAtMonthlyReal: edge + 100, enteredMonthlyReal: raw.spendPerMonthReal, probes: 9 } } as MemoryModelSnapshot['spend']
  }
  const HEADS = { bigger: 'Under the bigger discount your plan assumes, ', current: 'Under current law, ' } as const
  /** The two orientations, each its own real run: `health` as seeded (current law) and with the bigger discount assumed. */
  const ORIENTATIONS = [
    { name: 'a plan on current law', draft: HEALTH, rules: 'current' as const },
    { name: 'a plan that assumes the bigger discount', draft: { ...HEALTH, enhancedSubsidies: true } as ScenarioDraft, rules: 'bigger' as const },
  ].map((o) => {
    const answer = headlineAnswer(o.draft, realRun(o.draft))
    return { ...o, answer, spend: sizedFor(answer), other: flip(o.draft.enhancedSubsidies !== true), same: flip(o.draft.enhancedSubsidies === true) }
  })
  for (const o of ORIENTATIONS) {
    describe(o.name, () => {
      const kept = [
        { id: 'r', name: 'Other rules', levers: o.other },
        { id: 's', name: 'Spend less', levers: SPEND_LEVER },
        { id: 'q', name: 'Same rules', levers: o.same },
      ] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>
      const draft: ScenarioDraft = { ...o.draft, keptWhatIfs: kept }
      const answer = headlineAnswer(draft, (o.answer as { result: SimulationResult }).result)
      const s = snap(draft, answer, { spend: o.spend })
      const raw = rawDisplayed(answer)!
      const plain = reads(probabilityView(input(s))).metrics.lines[0]!

      it('[non-vacuity] the plan reads room, sized', () => {
        expect(raw.direction).toBe('room')
        expect(plain).toMatch(/^There looks to be room .* Above that, it starts to get close to the line\.$/)
      })

      it('every frame whose sides share the plan’s rules is byte-identical: no what-if, a spending what-if, a what-if that keeps the plan’s rules, your plan beside a kept what-if on the right, two kept what-ifs on the plan’s rules', () => {
        for (const over of [
          {},
          { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: null } },
          { whatIf: { pick: 'new', bundle: o.same, view: null } },
          { whatIf: { pick: 'new', bundle: [], view: null }, compared: { pick: 'kept:s', bundle: SPEND_LEVER, view: null } },
          { whatIf: { pick: 'kept:s', bundle: SPEND_LEVER, view: null }, compared: { pick: 'kept:q', bundle: o.same, view: null } },
        ] as Partial<ProbabilityInput>[]) {
          const v = reads(probabilityView(input(s, over)))
          expect(v.metrics.lines[0], JSON.stringify(over)).toBe(plain)
          expect(v.metrics.clauseReserve!.startsWith('There looks to be room')).toBe(true)
        }
      })

      it('a side that runs the other rules puts the plan’s rules at the head, the reserve with it: on the left, paired with another lever, on the right beside the plan, and on the right beside a kept what-if', () => {
        for (const over of [
          { whatIf: { pick: 'new', bundle: o.other, view: null } },
          { whatIf: { pick: 'new', bundle: [...SPEND_LEVER, ...o.other], view: null } },
          { whatIf: { pick: 'new', bundle: [], view: null }, compared: { pick: 'kept:r', bundle: o.other, view: null } },
          { whatIf: { pick: 'kept:s', bundle: SPEND_LEVER, view: null }, compared: { pick: 'kept:r', bundle: o.other, view: null } },
        ] as Partial<ProbabilityInput>[]) {
          const v = reads(probabilityView(input(s, over)))
          const lowered = `${plain.charAt(0).toLowerCase()}${plain.slice(1)}`
          expect(v.metrics.lines[0], JSON.stringify(over)).toBe(`${HEADS[o.rules]}${lowered}`)
          expect(v.metrics.clauseReserve!.startsWith(HEADS[o.rules])).toBe(true)
          expect(v.metrics.clauseReserve!.length).toBeGreaterThanOrEqual(v.metrics.lines[0]!.length)
        }
      })

      it('pending, the lead alone carries the rules from the first frame, and the reserve holds the scoped sized form', () => {
        const pending = snap(draft, answer, { spend: { kind: 'pending' } })
        const v = reads(probabilityView(input(pending, { whatIf: { pick: 'new', bundle: o.other, view: null } })))
        expect(v.metrics.lines[0]).toBe(slots.verdictRoomLead(formatPerMonth(raw.spendPerMonthReal), '', o.rules))
        expect(v.metrics.clauseReserve!.startsWith(HEADS[o.rules])).toBe(true)
      })

      it('the rules line group’s (b): the new what-if that changes the rules alone is named by its law on its half, in the picker and in the difference line', () => {
        const name = workingWhatIfName(o.other, o.draft.enhancedSubsidies === true)
        expect(name).toBe(o.rules === 'bigger' ? copy.probabilityPickCurrentLaw : copy.probabilityPickBiggerDiscount)
        const view = readyView({ kind: 'headline', headline: headline(8) }, { kind: 'headline', headline: headline(9) })
        const v = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: o.other, view, newName: name } })))
        expect(v.halves.alternative.title).toBe(name)
        expect(v.picker.items[0]).toEqual({ value: 'new', label: name })
        expect(v.metrics.difference).toBe(slots.probabilityDifference(slots.xOfTen(9), slots.xOfTen(8), name.toLowerCase()))
        // A kept what-if on the left keeps its own name; the picker's new item is what the Shell names it.
        const k = reads(probabilityView(input(s, { whatIf: { pick: 'kept:r', bundle: o.other, view: null, newName: copy.probabilityPickNew } })))
        expect(k.halves.alternative.title).toBe('Other rules')
        expect(k.picker.items[0]!.label).toBe(copy.probabilityPickNew)
      })

      it('the plan’s rules are the ANSWER’s (insight 088): an edit to the draft not yet run moves no word', () => {
        // The draft's field is `true` or absent: flip it by adding or dropping it.
        const { enhancedSubsidies: had, ...rest } = draft
        const edited = snap(had === true ? rest : { ...rest, enhancedSubsidies: true }, answer, { spend: o.spend })
        const v = reads(probabilityView(input(edited, { whatIf: { pick: 'new', bundle: o.other, view: null } })))
        expect(v.metrics.lines[0]!.startsWith(HEADS[o.rules])).toBe(true)
      })
    })
  }
})

// Gap 4's U13 (R12's loan half): the clause quotes the spend, which never holds a loan, so it names the loans right after
// the figure, on a one-figure plan and a budget plan alike, each a real engine run; the reserve holds them too.
describe('The loans in the spending clause (gap 4’s U13)', () => {
  const MORTGAGE = DEV_SEEDS.mortgage // retired's couple, a $300,000 mortgage, paid through 2055
  const BUDGET_LOAN = { ...DEV_SEEDS.budget, loans: MORTGAGE.loans } as ScenarioDraft
  const loanWords = slots.verdictLoans(2055)
  for (const [name, draft] of [
    ['a one-figure plan (`mortgage`)', MORTGAGE],
    ['a budget plan (`budget` with the mortgage)', BUDGET_LOAN],
  ] as const) {
    it(`${name}: room or trim, the clause names the mortgage right after "$X a month", the reserve with it`, () => {
      const answer = headlineAnswer(draft, realRun(draft))
      const raw = rawDisplayed(answer)!
      expect(['room', 'trim'], '[non-vacuity] a clause that quotes the spend').toContain(raw.direction)
      for (const spend of [{ kind: 'pending' }, { kind: 'idle' }] as MemoryModelSnapshot['spend'][]) {
        const v = reads(probabilityView(input(snap(draft, answer, { spend }))))
        expect(v.metrics.lines[0], spend.kind).toContain(`$${formatPerMonth(raw.spendPerMonthReal)} a month${loanWords}`)
        if (spend.kind === 'pending') {
          expect(v.metrics.clauseReserve).toContain(loanWords)
          expect(v.metrics.clauseReserve!.length).toBeGreaterThanOrEqual(v.metrics.lines[0]!.length)
        }
      }
      // The same answer on the loan-free twin's draft names no loan: the words come from the run's own loans.
      const { loans: _l, ...twin } = draft
      const plain = reads(probabilityView(input(snap(twin as ScenarioDraft, headlineAnswer(twin as ScenarioDraft, (answer as { result: SimulationResult }).result), { spend: { kind: 'idle' } })))).metrics.lines[0]!
      expect(plain).not.toContain('loan payments')
    })
  }
})

// U10's small read (b9-103), on state 06's own draft and its own engine run: `budgetguardrails` moved to Floor and Ceiling
// with its "Mortgage & taxes" ($18,000) ended after its 8th year (the Caddie walk's B4). P-H2: the room clause quotes the
// first year's $5,470 (65,600 / 12), so it names the line that ends; the same answer on a draft whose lines all run to
// the end prints the clause exactly as before. P-W2: the lines that end are all that moves its spending, so fact 2's range
// sentence says when its lower limit's dollars step down. The words typed by hand.
describe('A budget line that ends, on Probability (U10’s small read, P-H2 and P-W2)', () => {
  const B_FC = { ...DEV_SEEDS.budgetguardrails, spendingStyle: floorCeilingAtDefaults() } as ScenarioDraft
  const ENDED = { ...B_FC, budget: B_FC.budget!.map((l, i) => (i === 0 ? { ...l, endYear: 8 } : l)) } as ScenarioDraft
  const run = realRun(ENDED)
  const answer = headlineAnswer(ENDED, run)

  it('P-H2: the clause names the line and its last year right after the figure; a draft with no such line prints exactly what it printed', () => {
    const raw = rawDisplayed(answer)!
    expect(raw.direction, '[non-vacuity] state 06 reads room').toBe('room')
    const v = reads(probabilityView(input(snap(ENDED, answer, { spend: { kind: 'idle' } }))))
    expect(v.metrics.lines[0]).toBe(
      'Without Floor and Ceiling, there looks to be room to spend more than $5,470 a month in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034. B9 can’t say how much more.',
    )
    const pending = reads(probabilityView(input(snap(ENDED, answer, { spend: { kind: 'pending' } }))))
    expect(pending.metrics.clauseReserve).toContain('$5,470 a month in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034.')
    expect(pending.metrics.clauseReserve!.length).toBeGreaterThanOrEqual(pending.metrics.lines[0]!.length)
    // The same answer on the draft whose lines all run to the end: today's words, byte for byte.
    const plain = reads(probabilityView(input(snap(B_FC, headlineAnswer(B_FC, run), { spend: { kind: 'idle' } })))).metrics.lines[0]
    expect(plain).toBe('Without Floor and Ceiling, there looks to be room to spend more than $5,470 a month. B9 can’t say how much more.')
    // And on the plan with no style at all.
    const { spendingStyle: _s, ...noStyle } = ENDED
    expect(reads(probabilityView(input(snap(noStyle as ScenarioDraft, headlineAnswer(noStyle as ScenarioDraft, run), { spend: { kind: 'idle' } })))).metrics.lines[0]).toBe(
      'There looks to be room to spend more than $5,470 a month in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034. B9 can’t say how much more.',
    )
  })

  it('P-W2: fact 2’s range sentence names the line that ends and when; with any other mover (a repeat), today’s sentence', () => {
    const fact2 = reads(probabilityView(input(snap(ENDED, answer)))).facts![0]!.facts[1]!.text
    expect(fact2).toContain(
      'That’s $35,360 to $50,660 a year for the two of you, $28,475 to $43,775 for one of you, depending on the year, plus medical costs. The middle of those futures has 7 years there. The lower limit drops after 2034, when your “Mortgage & taxes” line ends, so it shows as a range.',
    )
    expect(fact2).not.toContain('from year to year')
    // The same reading beside a draft whose travel line also repeats: the line that ends no longer explains every step.
    const repeats = { ...ENDED, budget: ENDED.budget!.map((l) => (l.label === 'See the kids' ? { ...l, everyYears: 2 } : l)) } as ScenarioDraft
    expect(reads(probabilityView(input(snap(repeats, headlineAnswer(repeats, run))))).facts![0]!.facts[1]!.text).toContain(
      'In dollars the lower limit changes from year to year, so it shows as a range.',
    )
  })
})

// ── Gap 9's U7: the spending rule's row, its four facts, the lead and the caveat's seat (the retired route) ────────────
// docs/plans/features/reacting-spending-build-spec.md, U7's test scenarios; the seat as ruled (council wf_5caeedc6-ba0);
// the review's H1 to H11 and S1 to S8. Every new sentence's expected words are TYPED BY HAND here (a copy plant is only
// killed by hand-typed words): the readings are small hand-built ones, and their figures are worked in the comments.
describe('Gap 9’s U7: the spending rule on Probability (the retired route)', () => {
  /** `retired`'s couple (Alex and Sam, no budget, B9's 75%), on a style, with a hold figure so a style builds. */
  const styled = (style: 'guardrails' | 'floor-and-ceiling'): ScenarioDraft => ({
    ...RETIRED,
    spendingStyle: style === 'guardrails' ? guardrailsAtDefaults() : floorCeilingAtDefaults(),
    holdFigureReal: 0.6 * RETIRED.annualSpendingReal!,
  })
  // Guardrails, as `budgetguardrails` reads it (rounded): 1,157 of 2,000 futures living at Alex's 90 (57.85 → about 58 in
  // 100), the typical one at 84.7% (85%); 499 with a cut (24.95 → about 25); the 1-in-10 low year at 72.9% (73%) with
  // $43,464 against $59,600 (a $100 grain: $43,500 and $59,600); 174 run out (8.7 → about 9); 47 cut just after one of
  // them is on their own (2.35 → about 2).
  /** A base whose counted years met one limit at one figure, against one plan figure. */
  const lvl = (kind: 'lower' | 'essentials', limit: number, plan: number): RuleLimitBase => ({
    kind,
    limitLow: limit,
    limitHigh: limit,
    planLow: plan,
    planHigh: plan,
    lower: kind === 'lower' ? { low: limit, high: limit } : undefined,
    essentials: kind === 'essentials' ? { low: limit, high: limit } : undefined,
  })
  const G_FACTS: SpendingRuleFacts = {
    style: 'guardrails',
    futures: 2000,
    // U11 round 1, E1: 24 of those 1,157 had run out by Alex's 90, as `budgetguardrails` reads it (2.1%, under 1 in 10).
    drift: { person: 0, age: 90, year: 22, ratio: 0.847, living: 1157, ranOutBy: 24 },
    cutFutures: 499,
    // Pass 3, as `budgetguardrails` reads it (measured on the seed's own run, b9-95): 534 futures with a cut, the after-death
    // window included; 370 with a year at the essentials.
    anyCutFutures: 534,
    yearOnLimitFutures: 370,
    // B-H5 (fix round 2), as `budgetguardrails` reads it: 1,906 futures with a funded year under the plan (a cut or a
    // skipped raise for inflation still in force).
    yearBelowPlanFutures: 1906,
    // Council P's Q1, as `budgetguardrails` reads it: 342 futures with a funded year above the plan, typically 10 years.
    yearAbovePlanFutures: 342,
    yearsAbovePlanMedian: 10,
    limitsMet: 'essentials',
    // Off a limit, as `budgetguardrails` reads it: 201 futures at or below 72.9%, in a year both of them are living; every
    // one with a year below the plan (each of its 174 run-outs went below it first).
    deepest: { ratio: 0.7293, year: 27, ruleLiving: 43_464, planLiving: 59_600, futuresAtOrBelow: 201, futuresAtOrBelowBelowPlan: 201, atLimit: 'none', alone: false, limit: undefined },
    runOuts: 174,
    // Every run-out past the cut's age (80), as `budgetguardrails` reads it.
    runOutsPastCutAge: 174,
    afterDeathCutFutures: 47,
    survivorDrift: undefined,
    lostFutures: 0,
    lostFuturesAbovePlan: 0,
    // R14's mirror (section E part 2), as `budgetguardrails` reads it: 424 futures run out as entered and last with
    // Guardrails, every one with a year under the plan.
    savedFutures: 424,
    savedBelowPlan: 424,
    // R9's couple floor as the engine reads it on `retired`'s 60% hold (pass 5: the promise's figure is the reading's own).
    coupleEssentials: { low: 46_800, high: 46_800 },
    // Fact 3's figure (the year after a run-out's U4 block), as `budgetguardrails` read it on the 3.2% price path (every
    // reading in this fixture is from then; the 2.41% path's own are in fix round 2's engine test below): the two
    // of you paid $21,084.64 against $59,600 over 7 years from 2 futures; one of you $11,435.72 against $51,500 over 647
    // years from 140 futures (7.0 → about 7 of 100); no year with nothing left. In every one of those years the plan as
    // entered was out of money too (the after-run-out review's own recount, off the run's two lists of run-out years: 7 of
    // 7, 647 of 647). The essentials are `retired`'s 60% hold, $46,800 and (× 0.75) $35,100.
    afterRunOut: {
      couple: { livingPaid: 21_084.64, livingEntered: 59_600, essentialsLow: 46_800, essentialsHigh: 46_800, years: 7, futures: 2, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 7 },
      alone: { livingPaid: 11_435.72, livingEntered: 51_500, essentialsLow: 35_100, essentialsHigh: 35_100, years: 647, futures: 140, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 647 },
    },
  }
  /** Council P's Q1: fact 1's closing sentence on G_FACTS, `budgetguardrails`' 342 of 2,000 futures above the plan (17.1 →
   *  about 17 of 100), typically for 10 years. */
  const G_ABOVE_PLAN = ' With your Guardrails, about 17 of 100 futures have a year spending above your plan. The middle one has 10 years.'
  // Floor and Ceiling, as `floorceiling` reads it: 1,316 living at 90 (65.8 → about 66) at 100%; 1,125 at the lower limit
  // and none held at the essentials (56.25 → about 56); the low year at 85%, $66,300 against $78,000 (a $100 grain: as
  // they are); 44 run out (2.2 → about 2); 986 with one of them on their own (49.3 → about 49) at 100%, the limit $49,725
  // against $58,500 and $78,000 (plan figures, exact to the dollar).
  const FC_FACTS: SpendingRuleFacts = {
    style: 'floor-and-ceiling',
    futures: 2000,
    // U11 round 1, E1: 7 of those 1,316 had run out by Alex's 90, as `floorceiling` read it (0.5%) until the after-run-out
    // review moved facts 1 and 4 to the younger's 90, Sam's a year later; hand-built here at the first person's.
    drift: { person: 0, age: 90, year: 24, ratio: 1, living: 1316, ranOutBy: 7 },
    cutFutures: 1125,
    anyCutFutures: undefined,
    // Every future with a year on a limit (pass 3): the same 1,125 here, where no year can stand at the essentials.
    yearOnLimitFutures: 1125,
    // B-H5 (fix round 2), as `floorceiling` reads it: 1,702 futures with a funded year under the plan, by any share.
    yearBelowPlanFutures: 1702,
    // Council P's Q1, as `floorceiling` reads it: 1,461 futures with a funded year above the plan, typically 8 years.
    yearAbovePlanFutures: 1461,
    yearsAbovePlanMedian: 8,
    limitsMet: 'lower',
    // ON its lower limit, as `floorceiling` reads it: 1,125 futures at 85% (none lower); every counted year in both bases met
    // its lower limit ($66,300 of $78,000 together, $49,725 of $58,500 for one: 85% of each, hand arithmetic).
    deepest: {
      ratio: 0.85,
      year: 4,
      ruleLiving: 66_300,
      planLiving: 78_000,
      futuresAtOrBelow: 1125,
      // Each with a year below the plan: every one of its 44 run-outs went below it first, as `floorceiling` reads it.
      futuresAtOrBelowBelowPlan: 1125,
      atLimit: 'lower',
      alone: undefined,
      limit: { couple: lvl('lower', 66_300, 78_000), alone: lvl('lower', 49_725, 58_500), lowerRatio: 0.85 },
    },
    runOuts: 44,
    runOutsPastCutAge: undefined,
    afterDeathCutFutures: undefined,
    // U11 round 2, P1: 6 of those 986 had run out by Alex's 90, as `floorceiling` reads it (0.6%).
    survivorDrift: { ratio: 1, futures: 986, ranOutBy: 6, limit: { lowerLimit: 49_725, survivorPlan: 58_500, couplePlan: 78_000 } },
    lostFutures: 1,
    lostFuturesAbovePlan: 1,
    // R14's mirror (section E part 2), as `floorceiling` reads it: 196, every one with a year under the plan.
    savedFutures: 196,
    savedBelowPlan: 196,
    coupleEssentials: { low: 46_800, high: 46_800 },
    // Fact 3's figure as `floorceiling` reads it (T5): $42,980.24 against $78,000 (8 years, 2 futures); $25,233.31 against
    // $58,500 (157 years, 36 futures: 1.8 → about 2 of 100); out of money as entered in all of them (8 of 8, 157 of 157).
    afterRunOut: {
      couple: { livingPaid: 42_980.24, livingEntered: 78_000, essentialsLow: 46_800, essentialsHigh: 46_800, years: 8, futures: 2, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 8 },
      alone: { livingPaid: 25_233.31, livingEntered: 58_500, essentialsLow: 35_100, essentialsHigh: 35_100, years: 157, futures: 36, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 157 },
    },
  }
  const read = (facts: SpendingRuleFacts, h: Headline): SpendingRuleSummary => ({ kind: 'read', style: facts.style, headline: h, facts })
  const runWith = (plan: Headline, rule?: SpendingRuleSummary): SimulationResult => ({ ...RETIRED_RUN, headline: plan, ...(rule !== undefined ? { ruleSummary: rule } : {}) })
  /** Each typed-start plan's own rule lane, run once: the Shell asks it on Probability, so a view of such a plan reads it. */
  const lanes = new Map<ScenarioDraft, PartView<RuleYield>>()
  const laneFor = (d: ScenarioDraft): PartView<RuleYield> | null => {
    if (d.spendingStyle?.style !== 'guardrails' || d.spendingStyle.startingRate === 'calculated') return null
    const got = lanes.get(d) ?? realRuleSteady(d)
    lanes.set(d, got)
    return got
  }
  const view = (draft: ScenarioDraft, result: SimulationResult, over: Partial<ProbabilityInput> = {}) =>
    reads(probabilityView(input(snap(draft, headlineAnswer(draft, result)), { balancesYear: BALANCES_YEAR, planRuleSteady: laneFor(draft), ...over })))
  const ruleRow = (h: HalfView) => h.rows.find((r) => r.kind === 'rule')
  /** What a half's ring prints: its count and its word. */
  const ringOf = (h: HalfView) => (h.ring.kind === 'face' ? [h.ring.face.centre, h.ring.face.caption] : [null, h.ring.caption])
  const REACTS = 'Guardrails reacts to the markets. It can’t repair a plan that runs out in a steady market.'
  const FC_REACTS = REACTS.replace('Guardrails', 'Floor and Ceiling')
  const POINTER = 'Its four facts are below.'
  const G_DRIFT_PLAN = 'With Guardrails, the middle future spends 85% of what your plan spends when Alex is 90.'
  // The fixture's rule pass has futures that run out (174 of 2,000): the rank forms name them (the run-out population
  // council, wf_a4311f41-1e3).
  const G_LOW_PLAN = 'With Guardrails, 1 of 10 futures runs out of money or has a year at 73% or less of what your plan spends. That’s about $43,500 a year instead of about $59,600 for the two of you.'
  /** Floor and Ceiling ON its lower limit (the caption council's item 2): the engine's count at that level, the limit
   *  named, both bases' dollars on the engine's basis; never "1 of 10", never "or less". */
  /** Floor and Ceiling's count of futures with ANY year cut, leading its count on a limit wherever that count's gate holds
   *  (U10's second read, B-H5): the fixture's 1,702 of 2,000 reads about 85. */
  const FC_ANY = (pct = 85) => `With Floor and Ceiling, about ${pct} of 100 futures have at least one year cut.`
  const FC_LOW = (self: string) =>
    `${FC_ANY()} About 56 of 100 have a year cut to the lower limit, 85% of what ${self} spends. That’s $66,300 instead of $78,000 for the two of you, $49,725 instead of $58,500 for one of you.`
  /** Pass 4's sentence after Floor and Ceiling's count on a limit (a year cut by less than its limit is not in it). Since
   *  the second read's B-H5 the count of futures with any year cut leads that count in the same sentence, on the same gate,
   *  and its words say it: the sentence never prints (the catalog no longer holds it). */
  const CUT_LESS = 'A year cut by less than that is not counted here.'
  /** C-W3's sentence after fact 2's essentials count, where the household's Guardrails skips the raise for inflation. */
  const SKIP_TAIL = ' A skipped raise for inflation can also bring a year to your Essential lines. So this count can be above the count of cuts.'
  /** Floor and Ceiling's fact 2 ends on its ceiling (U10's walk, C-W2): your plan at B9's starting figures. */
  // U10's second read, C-W2 and C-W10: the shares as the drawer sets them, and "the tool" for B9.
  const CEILING = 'The upper limit is 120% of what your plan spends. 85% and 120% are B9’s starting figures. Retirement expenses shows them as 15% below and 20% above. You can change them there, under Profile → Expenses.'
  /** Guardrails' stop (the second rails council), on `retired`'s couple at the defaults. */
  // Your plan's own reading: where the age is changed (U10's second read, C-W5).
  const STOPS = 'With Guardrails, cuts and raises stop at 80, by Alex’s age (by Sam’s, once Sam is on their own). You can change that age in Retirement expenses, under Profile → Expenses. At any age, it skips the raise for inflation after a year with no investment gain.'
  /** Fact 3's figure (the year after a run-out's U6, R9) on each fixture's block: the engine's medians on a $100 grain
   *  ($21,084.64 → about $21,100; $11,435.72 → about $11,400; $42,980.24 → about $43,000; $25,233.31 → about $25,200),
   *  each beside the plan's over the same years, each base's futures over 2,000 (2 → fewer than 1 of 100; 140 → about 7;
   *  36 → 1.8, about 2), in place of the stopgap. Each figure sits under those years' own hold ($46,800 for two, $35,100 for
   *  one), said beside it; and the plan without the rule is out of money in every one of those years, said once for both
   *  bases. Every plan that runs has its out-of-pocket medical answered, so the opening names it. */
  /** The drift pair's second sentence on the fixtures (U6, R7): Floor and Ceiling's 7 of 2,000 (fewer than 1 of 100) and
   *  Guardrails' 24 (1.2 → about 1 of 100) had run out by Alex's 90. */
  const DRIFT_PAIR_RAN = ' In fewer than 1 of 100 futures with Floor and Ceiling and about 1 of 100 with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.'
  const AFTER_HEAD = 'After its money runs out, a future spends only what your income leaves. Tax, health premiums, medical costs, loan payments, long-term care and purchases come out first.'
  const HOLD = 'the part of your spending that can’t be cut'
  const UNDER = (essentials = HOLD) => `At least half of the years after that spend less than ${essentials}.`
  /** The table of the years after a run-out: a column a base, a row a figure (`rows` as `said` gives them). */
  const AFTER_TABLE = (heads: string, rows: readonly string[]) => [`The years after the money runs out | ${heads}`, ...rows].join('; ')
  const BOTH_BASES = 'While you are both living | Once one of you is on your own'
  const G_ROWS = ['Half of those years spend: ~$21,100 or less | ~$11,400 or less', 'The part of your spending that can’t be cut: $46,800 | $35,100', 'Spending your plan sets: ~$59,600 | ~$51,500', 'Futures with a year like this (A future can be in both columns): fewer than 1 of 100 | about 7 of 100']
  const OUT_TOO = (rule: string, cells = 'every one | every one') => `Of those years, also out of money without ${rule}: ${cells}`
  const G_AFTER = `${AFTER_HEAD} ${UNDER()} ${AFTER_TABLE(BOTH_BASES, [...G_ROWS, OUT_TOO('Guardrails')])}`
  const FC_AFTER = `${AFTER_HEAD} ${UNDER()} ${AFTER_TABLE(BOTH_BASES, ['Half of those years spend: ~$43,000 or less | ~$25,200 or less', 'The part of your spending that can’t be cut: $46,800 | $35,100', 'Spending your plan sets: ~$78,000 | ~$58,500', 'Futures with a year like this (A future can be in both columns): fewer than 1 of 100 | about 2 of 100', OUT_TOO('Floor and Ceiling')])}`
  /** The table of what the style changes: the futures it loses, then the ones it saves, each with its cause where one prints. */
  const CHANGES = (rule: string, lost: string, saved: string, lostCause = '', savedCause = '') =>
    `What ${rule} changes | Futures; Runs out of money with ${rule}, lasts without it${lostCause === '' ? '' : ` (${lostCause})`}: ${lost}; Lasts with ${rule}, runs out of money without it${savedCause === '' ? '' : ` (${savedCause})`}: ${saved}`
  const RAISED = 'After it raised spending above your plan'
  const CUT = 'After it cut spending below your plan'
  const CUT_OR_SKIP = 'After a cut or a skipped raise took spending below your plan'
  /** Fact 3 split at the cut's age, every run-out past it (as `budgetguardrails` reads it): led by the total (pass 4). */
  // Tied to the heading's 9 of 10 by the share that lasts (U10's walk, C-W10), then fact 3's figure (U6, R9).
  // Then its two counts (the second sitting, wf_bb695dec-cde): `budgetguardrails`' 0 lost (no clause on a count of none) and
  // 424 saved (21.2 → about 21), every one with a year under the plan, in the skip-on words. Never "still".
  const G_LOST_SAVED = CHANGES('Guardrails', 'fewer than 1 of 100', 'about 21 of 100', '', CUT_OR_SKIP)
  const G_RUN_OUTS = `About 9 of 100 futures run out of money with Guardrails: fewer than 1 of 100 before its cuts stop, about 9 of 100 after. So about 91 of 100 last: the heading’s 9 of 10. ${G_AFTER} ${G_LOST_SAVED}`
  // `floorceiling`'s: 1 lost (fewer than 1 of 100; 1 of 1 above the plan, so the raise clause) and 196 saved (9.8 → about 10),
  // in Floor and Ceiling's "cut" words; tied to its heading's better than 9 of 10 (U10's second read, C-O4).
  const FC_LOST_SAVED = CHANGES('Floor and Ceiling', 'fewer than 1 of 100', 'about 10 of 100', RAISED, CUT)
  const FC_RUN_OUTS = `About 2 of 100 futures run out of money with Floor and Ceiling. So about 98 of 100 last: the heading’s better than 9 of 10. ${FC_AFTER} ${FC_LOST_SAVED}`

  const G_PLAN = styled('guardrails')
  const FC_PLAN = styled('floor-and-ceiling')
  const gView = view(G_PLAN, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))))
  const fcView = view(FC_PLAN, runWith(headline(9), read(FC_FACTS, headline(9, 'over-funded'))))

  it('Guardrails: each half’s ring reads the style, the row first under it the count without it, and ONE price figure (fact 1’s drift), the caption said once and naming the rule', () => {
    for (const side of ['alternative', 'compared'] as const) {
      const rows = gView.halves[side].rows
      expect(rows[0]!.kind, `${side}: the rule’s row leads the block`).toBe('rule')
      expect(ringOf(gView.halves[side]), `${side}: the ring`).toEqual(['9 of 10', 'On track'])
      expect(rows[0]!.text).toBe('Without Guardrails: 7 of 10')
      expect(rows[0]!.notes, `${side}: the caption is shared, not repeated`).toEqual([])
      expect([rows[0]!.rule!.price, rows[0]!.rule!.priceReserve], `${side}: your plan’s price stands with the lead, and its half holds no line for one`).toEqual([null, []])
    }
    expect(gView.sharedRule?.caption).toBe(`${G_DRIFT_PLAN} ${REACTS} ${POINTER}`)
    expect(gView.sharedRule?.id).toBe('probability-rule-caption-shared')
    // The reserve holds the caption it shows, so the landing moves nothing.
    expect(Math.max(...gView.sharedRule!.reserve.map((r) => r.length))).toBeGreaterThanOrEqual(gView.sharedRule!.caption.length)
  })

  it('R4 and W12 of the U11 cold read: a typed starting share says where the rule starts, off its rule lane’s start record; "Guardrails reacts to the markets" only between the lines', () => {
    const TYPED: ScenarioDraft = { ...G_PLAN, spendingStyle: { ...guardrailsAtDefaults(), startingRate: 0.04 } }
    const Y = TYPED.startCalendarYear
    /** One future's rule-lane rows whose start row records the given bar (the cut line at 1.2 and the raise line at 0.8, the
     *  defaults' triggers), current or an older answer's. */
    const lane = (x: number, open = true, updating = false): PartView<RuleYield> => ({
      kind: 'ready',
      answerKey: 'a',
      updating,
      value: {
        kind: 'rows',
        meta: { startCalendarYear: Y } as unknown as RuleLaneMeta,
        rows: [{ t: 0, ruleYear: { events: 0, watchedRate: 0.04 * x, test: { x, cutLine: 1.2, raiseLine: 0.8, levelLine: 0.032, cutOpen: open, raiseOpen: open, raiseBlockedByLevel: false } } }] as unknown as LedgerYearRow[],
      },
    })
    const typedView = (planRuleSteady: PartView<RuleYield> | null) => view(TYPED, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))), { planRuleSteady })
    const STEADY = '. It can’t repair a plan that runs out in a steady market.'
    // `offtracktypical` at 4%: its start year drew 11% of savings, so the bar starts at 270%, over the cut line.
    expect(typedView(lane(2.7)).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} At the starting share you entered, Guardrails has a cut due in ${Y} whatever the market does${STEADY} ${POINTER}`)
    // `surplus` at 5%: the bar starts at 46%, under the raise line.
    expect(typedView(lane(0.46)).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} At the starting share you entered, Guardrails has a raise due in ${Y} whatever the market does${STEADY} ${POINTER}`)
    // A plan that counts a long-term care cost (b9-165's care-first-check): care is charged in the last years of each
    // future's own life, so a future where someone passes within the care years draws it in the first year, and a typed
    // share's first check reads that year's own draw. The move is then the steady market's alone: the sentence names it
    // and promises no future the move. Everyone answering "none" is no care cost, and today's words stand.
    const careView = (x: number, none = false) =>
      view({ ...TYPED, longTermCareByPerson: none ? [{ kind: 'none' }, { kind: 'none' }] : [{ kind: 'home', yearlyCost: 80_080, years: 2 }, { kind: 'none' }] }, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))), {
        planRuleSteady: lane(x),
      })
    const CARE_STEADY = ' Long-term care can start in a different year in each future, so the first year’s check can differ. Guardrails can’t repair a plan that runs out in a steady market.'
    expect(careView(0.46).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} In the steady market, at the starting share you entered, Guardrails has a raise due in ${Y}.${CARE_STEADY} ${POINTER}`)
    expect(careView(2.7).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} In the steady market, at the starting share you entered, Guardrails has a cut due in ${Y}.${CARE_STEADY} ${POINTER}`)
    expect(careView(0.46, true).sharedRule?.caption).toBe(typedView(lane(0.46)).sharedRule?.caption)
    // The hidden reserve holds the longer form, so the clause landing moves nothing below it.
    const cared = careView(0.46).sharedRule!
    expect(Math.max(0, ...cared.reserve.map((s) => s.length))).toBeGreaterThanOrEqual(cared.caption.length)
    // Between the lines, and over a line with that move closed by age: the clause as ruled.
    expect(typedView(lane(0.9)).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} ${REACTS} ${POINTER}`)
    expect(typedView(lane(2.7, false)).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} ${REACTS} ${POINTER}`)
    // Not landed, or an older answer's rows: the clause is held, never guessed.
    for (const held of [null, { kind: 'loading' } as const, lane(2.7, true, true)]) {
      const c = typedView(held).sharedRule?.caption
      expect(c, JSON.stringify(held)).toBe(`${G_DRIFT_PLAN} ${POINTER}`)
    }
    // Never "only the markets fire a cut".
    for (const x of [2.7, 0.46, 0.9]) expect(typedView(lane(x)).sharedRule?.caption).not.toMatch(/only the markets?/)
    // The reserve holds both moves' forms from the first frame, at the widest; a calculated start's holds neither.
    const reserve = typedView(null).sharedRule!.reserve
    for (const move of ['cut', 'raise']) expect(reserve.some((r) => r.includes(`Guardrails has a ${move} due in ${Y} whatever the market does`)), move).toBe(true)
    expect(Math.max(...reserve.map((r) => r.length))).toBeGreaterThanOrEqual(typedView(lane(2.7)).sharedRule!.caption.length)
    expect(gView.sharedRule!.reserve.some((r) => r.includes('whatever the market does'))).toBe(false)
    // A calculated start never asks: its bar starts at 100%, between the lines, with or without the lane.
    expect(view(G_PLAN, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))), { planRuleSteady: lane(2.7) }).sharedRule?.caption).toBe(`${G_DRIFT_PLAN} ${REACTS} ${POINTER}`)
  })

  it('a what-if in which a stock falls today: whatever its starting share, its caption never says the style can’t act in a steady market', () => {
    const held: ScenarioDraft = {
      ...G_PLAN,
      enteredAccounts: [...G_PLAN.enteredAccounts, { id: 'acct-z', ownerIndex: 0, kind: 'roth-ira', valueToday: 200_000, ticker: 'ZZZQX' }],
      tickerClassifications: { ...G_PLAN.tickerClassifications, ZZZQX: { kind: 'simple', choice: 'stocks' } },
    }
    const fall: ProbabilityInput['whatIf']['bundle'] = [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' }]
    const at = (facts: SpendingRuleFacts, bundle: ProbabilityInput['whatIf']['bundle']) => {
      const v = view(held, G_RUN, { whatIf: { pick: 'new', bundle, view: readyView(G_READING, G_READING, { ...headlineExtras(G_RUN), rule: read(facts, headline(8)) }) } })
      return { row: ruleRow(v.halves.alternative)!, facts: v.facts!.find((g) => g.side === 'alternative')! }
    }
    const fell = at(G_FACTS, fall)
    expect(fell.row.notes[0]).toContain(`Guardrails reacts to the markets. ${POINTER}`)
    expect(fell.row.notes[0]).not.toContain('steady market')
    expect(at(G_FACTS, SPEND_LEVER).row.notes[0]).toContain(REACTS)
    // Where the caption leads with a run-out count, fact 3 closes on that steady half: not on this side either.
    const out = { ...G_FACTS, runOuts: 700, runOutsPastCutAge: 100, deepest: { ranOut: true } } as unknown as SpendingRuleFacts
    const saysSteady = (bundle: ProbabilityInput['whatIf']['bundle']) => at(out, bundle).facts.facts.some((f) => f.text.includes(slots.probabilityRuleSteady('Guardrails')))
    expect([saysSteady(SPEND_LEVER), saysSteady(fall)]).toEqual([true, false])
    // A typed share whose first check is over the cut line: the fall can be what put it there, so no move is laid to the share.
    const typed: ScenarioDraft = { ...held, spendingStyle: { ...guardrailsAtDefaults(), startingRate: 0.04 } }
    const steady = {
      kind: 'ready',
      answerKey: 'a',
      updating: false,
      value: {
        kind: 'rows',
        meta: { startCalendarYear: typed.startCalendarYear } as unknown as RuleLaneMeta,
        rows: [{ t: 0, ruleYear: { events: 0, watchedRate: 0.05, test: { x: 1.25, cutLine: 1.2, raiseLine: 0.8, levelLine: 0.032, cutOpen: true, raiseOpen: true, raiseBlockedByLevel: false } } }] as unknown as LedgerYearRow[],
      },
    } as PartView<RuleYield>
    const run = readyView(G_READING, G_READING, { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(8)) })
    if (run.kind !== 'shown') throw new Error('[test] a shown view')
    const lane = { settings: { ...guardrailsAtDefaults(), startingRate: 0.04 } as unknown as SpendingRule, medicalApart: false, medicalBlank: true, lineEnds: [], oneTimeYears: [], roughRefused: false, steady, rough: { kind: 'loading' } } as unknown as NonNullable<typeof run.rule>
    const note = (bundle: typeof fall) => ruleRow(view(typed, G_RUN, { whatIf: { pick: 'new', bundle, view: { ...run, rule: lane } } }).halves.alternative)!.notes[0]!
    expect(note(SPEND_LEVER)).toContain('At the starting share you entered, Guardrails has a cut due in')
    expect(note(fall)).toContain(`Guardrails reacts to the markets. ${POINTER}`)
    expect(note(fall)).not.toMatch(/steady market|starting share/)
  })

  it('R4 on a what-if side: its own slot’s rule lane says where its start sits', () => {
    const TYPED: ScenarioDraft = { ...G_PLAN, spendingStyle: { ...guardrailsAtDefaults(), startingRate: 0.04 } }
    const Y = TYPED.startCalendarYear
    const steady: PartView<RuleYield> = {
      kind: 'ready',
      answerKey: 'a',
      updating: false,
      value: {
        kind: 'rows',
        meta: { startCalendarYear: Y } as unknown as RuleLaneMeta,
        rows: [{ t: 0, ruleYear: { events: 0, watchedRate: 0.108, test: { x: 2.7, cutLine: 1.2, raiseLine: 0.8, levelLine: 0.032, cutOpen: true, raiseOpen: true, raiseBlockedByLevel: false } } }] as unknown as LedgerYearRow[],
      },
    }
    const base = readyView(G_READING, G_READING, { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(8)) })
    if (base.kind !== 'shown') throw new Error('[test] a shown view')
    const withLane: WhatIfSlotView = { ...base, rule: { settings: { ...guardrailsAtDefaults(), startingRate: 0.04 } as unknown as SpendingRule, medicalApart: false, medicalBlank: true, lineEnds: [], oneTimeYears: [], roughRefused: false, steady, rough: { kind: 'loading' } } }
    const v = view(TYPED, G_RUN, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: withLane } })
    expect(ruleRow(v.halves.alternative)!.notes[0]).toContain(`At the starting share you entered, Guardrails has a cut due in ${Y} whatever the market does. It can’t repair a plan that runs out in a steady market.`)
    expect(ruleRow(v.halves.alternative)!.notes[0]).not.toContain('reacts to the markets')
    // Its lane not landed: held.
    const held = view(TYPED, G_RUN, { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: { ...withLane, rule: { ...withLane.rule!, steady: { kind: 'loading' } } } } })
    expect(ruleRow(held.halves.alternative)!.notes[0]).not.toMatch(/reacts to the markets|whatever the market does/)
  })

  it('Guardrails: the four facts, whole and open, one group for your plan (both halves read it), each label naming its futures', () => {
    expect(gView.facts).toHaveLength(1)
    const g = gView.facts![0]!
    expect(g.side).toBe('both')
    expect(g.heading).toBe('Your plan, with Guardrails: 9 of 10')
    // R9 quotes the hold figure exactly as the draft holds it (60% of `retired`'s $78,000: $46,800), and, on a couple whose
    // survivor share is below 100%, that it is less once one of them is on their own (the engine steps the hold down then).
    expect(G_PLAN.holdFigureReal, '[test setup] the hold figure').toBe(46_800)
    expect(g.intro).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $46,800 a year in today’s dollars while you are both living. Once one of you is on your own, it drops with the rest of your spending. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    expect(g.facts.map((f) => ({ label: f.label, text: said(f) }))).toEqual([
      {
        label: 'Spending late in life, in the middle future',
        text: 'When Alex is 90, the middle future spends 85% of what your plan spends that year. That counts the futures with at least one of you still living then (about 58 of 100 futures). In about 1 of 100 futures, the money has run out by then with at least one of you still living. Each counts at what it spent that year. With your Guardrails, about 17 of 100 futures have a year spending above your plan. The middle one has 10 years.',
      },
      {
        label: 'Futures with a cut',
        // Its scope before its count (U10's small read, clerk probability §7, the chair's overrule).
        text: `This count leaves out the first four years one of you is on your own (below). About 25 of 100 futures have at least one cut. That leaves out skipped raises for inflation. They show in the middle future’s spending above. ${G_LOW_PLAN} ${STOPS}`,
      },
      { label: 'Futures that run out', text: G_RUN_OUTS },
      {
        label: 'Cuts just after one of you is on your own',
        text: 'About 2 of 100 futures have a cut in the first four years one of you is on your own. B9 counts those cuts here, not above. A future can have both kinds. Once one of you is on your own, it can also cut in a year the markets did not fall. That can happen if spending had risen above your plan.',
      },
    ])
    // A paragraph an idea: the count, how deep the cuts go, then the settings.
    expect(g.facts.map((f) => f.paras.length)).toEqual([2, 3, 2, 1])
    expect(g.facts[1]!.paras.slice(1)).toEqual([G_LOW_PLAN, STOPS])
    // The bad news stands in words above the tables, in few enough of them to read (app-words, rule 9).
    expect(g.facts[2]!.text.split(/\.(?: |$)/).filter((x) => x !== '').length).toBeLessThanOrEqual(6)
    expect(g.facts[2]!.tables.map((t) => t.id)).toEqual(['after-run-out', 'changes'])
    // Every row has a cell under each head, in the reserves too.
    for (const f of [...g.facts, ...g.reserve.flatMap((r) => r.facts)]) for (const t of f.tables) for (const r of t.rows) expect(r.cells, `${t.id} ${r.id}`).toHaveLength(t.heads.length - 1)
  })

  /** Fact 4's plan-figure sentences, after every one of its forms (`floorceiling`'s figures, exact). */
  const FC_SURVIVOR_PLAN =
    'The lowest Floor and Ceiling can take spending for one of you is $49,725 a year. Your plan sets $58,500 a year for one of you and $78,000 for the two of you. When one of you is on your own, some costs in your plan drop. They fall to 75% of what the two of you spend on them. That’s B9’s starting figure. You can change it in Retirement expenses, under Profile → Expenses.'

  it('Floor and Ceiling ON its lower limit: the caption is the engine’s count at that limit with both bases’ dollars, never “1 in 10” or “or less”; fact 2 prints that one count once; fact 4 prints the household’s three plan figures exact, with the 75% named as B9’s default, never “64%”', () => {
    expect(ringOf(fcView.halves.compared), 'the top grade, read with a style').toEqual(['better than 9 of 10', 'Well on track'])
    expect(ruleRow(fcView.halves.compared)?.text).toBe('Without Floor and Ceiling: 9 of 10')
    // The caption carries what its count leaves out too (pass 5), on fact 2's gate.
    expect(fcView.sharedRule?.caption).toBe(`${FC_LOW('your plan')} ${FC_REACTS} ${POINTER}`)
    const g = fcView.facts![0]!
    expect(g.heading).toBe('Your plan, with Floor and Ceiling: better than 9 of 10')
    expect(g.facts.map((f) => f.label)).toEqual(['Spending late in life, in the middle future', 'Futures at its lowest spending', 'Futures that run out', 'Once one of you is on your own'])
    expect(g.facts[0]!.text).toBe(
      'When Alex is 90, the middle future spends 100% of what your plan spends that year. That counts the futures with at least one of you still living then (about 66 of 100 futures). In fewer than 1 of 100 futures, the money has run out by then with at least one of you still living. Each counts at what it spent that year. With your Floor and Ceiling, about 73 of 100 futures have a year spending above your plan. The middle one has 8 years.',
    )
    // The one count once (item 6): the low year IS the count at the limit, so "About 56 of 100 futures have a year at its
    // lower limit" no longer sits beside it; then what the count leaves out (pass 4), never in the caption.
    expect(g.facts[1]!.text).toBe(`${FC_LOW('your plan')} ${CEILING}`)
    expect(fcView.sharedRule?.caption).not.toMatch(/\b1 of 10\b|or less/)
    expect(JSON.stringify(fcView), 'pass 4’s sentence left with B-H5: the counts say it').not.toContain(CUT_LESS)
    expect(said(g.facts[2]!)).toBe(FC_RUN_OUTS)
    // U11 round 2, P1: 6 of its 986 had run out (6 of 2,000 futures, 0.3: fewer than 1 of 100), under half, so the share
    // stands with how many and fact 1's hedge.
    expect(g.facts[3]!.text).toBe(
      `When Alex is 90 and one of you is on your own, the middle future spends 100% of what your plan has for one person. That counts the futures with one of you on your own then (about 49 of 100 futures). In fewer than 1 of 100 futures, the money has run out by then with one of you on your own. Each counts at what it spent that year. ${FC_SURVIVOR_PLAN}`,
    )
    expect(JSON.stringify(fcView)).not.toContain('64%')
  })

  it('U11 round 2, item P1 (with the year after a run-out’s U6): fact 4 by how many of its futures had run out: none, its share alone; under half, its share with that count and no hedge; half or more, no share and a pointer up to fact 3’s figure where fact 3 has one; the plan figures after every form, every form inside its reserve', () => {
    const fact4 = (futures: number, ranOutBy: number, block: SpendingRuleFacts['afterRunOut'] | null = FC_FACTS.afterRunOut) => {
      const facts: SpendingRuleFacts = { ...FC_FACTS, survivorDrift: { ...FC_FACTS.survivorDrift!, futures, ranOutBy } }
      // null: no block at all (the key absent, as the engine leaves it).
      if (block === null) delete (facts as { afterRunOut?: unknown }).afterRunOut
      const v = view(FC_PLAN, runWith(headline(9), read(block === null ? facts : { ...facts, afterRunOut: block }, headline(9))))
      const g = v.facts![0]!
      expect(Math.max(...g.reserve.map((r) => r.facts[3]!.text.length)), `${ranOutBy} of ${futures}: fact 4 inside its reserve`).toBeGreaterThanOrEqual(g.facts[3]!.text.length)
      return g.facts[3]!.text
    }
    const SHARE = 'When Alex is 90 and one of you is on your own, the middle future spends 100% of what your plan has for one person.'
    // None run out: today's words, unchanged (986 of 2,000 = 49.3: about 49 of 100).
    expect(fact4(986, 0)).toBe(`${SHARE} That counts the futures with one of you on your own then (about 49 of 100 futures). ${FC_SURVIVOR_PLAN}`)
    // Under half, at the line: 492 of 986 (492 × 2 = 984, under 986); 492 of 2,000 = 24.6, about 25 of 100.
    const HEDGE = 'the money has run out by then with one of you on your own. Each counts at what it spent that year.'
    expect(fact4(986, 492)).toBe(`${SHARE} That counts the futures with one of you on your own then (about 49 of 100 futures). In about 25 of 100 futures, ${HEDGE} ${FC_SURVIVOR_PLAN}`)
    // Half, the other side of the line: 493 of 986 (493 × 2 = 986, not under it). The median is no typical spending, so
    // no share; 493 of 2,000 = 24.65, still about 25 of 100: the line is on the counts, never on the words. Fact 3 prints a
    // figure here (the fixture's block), so the sentence points up to it; the old stopgap clause is gone (U6, R9).
    const NO_SHARE = 'That’s at least half of those, so B9 gives no share of what your plan has for one person.'
    const POINT_UP = 'What such a year spends is under “Futures that run out”, above.'
    expect(fact4(986, 493)).toBe(
      `When Alex is 90, about 49 of 100 futures have one of you on your own. In about 25 of 100 futures, the money has run out by then with one of you on your own. ${NO_SHARE} ${POINT_UP} ${FC_SURVIVOR_PLAN}`,
    )
    // With no block (no future had a year after its run-out), nothing to point at: no pointer.
    expect(fact4(986, 493, null)).toBe(
      `When Alex is 90, about 49 of 100 futures have one of you on your own. In about 25 of 100 futures, the money has run out by then with one of you on your own. ${NO_SHARE} ${FC_SURVIVOR_PLAN}`,
    )
    expect(JSON.stringify(fact4(986, 493)), 'never the stopgap').not.toMatch(/other income pays|last spent|true share/)
    // An odd count of 985 (49.25: about 49 of 100): 493 is half or more (986 ≥ 985), 492 under it (984 < 985).
    expect(fact4(985, 493).startsWith('When Alex is 90, about 49 of 100 futures have one of you on your own. In about 25 of 100 futures, the money has run out by then with one of you on your own. That’s at least half of those')).toBe(true)
    expect(fact4(985, 492)).toBe(`${SHARE} That counts the futures with one of you on your own then (about 49 of 100 futures). In about 25 of 100 futures, ${HEDGE} ${FC_SURVIVOR_PLAN}`)
    // The round 2 reviewer's household (`floorceiling` with every account at 60%): 641 of 986 (65%) run out, about 32 in
    // 100 of 2,000 (32.05). Never "spends 100%".
    const x06 = fact4(986, 641)
    expect(x06.startsWith('When Alex is 90, about 49 of 100 futures have one of you on your own. In about 32 of 100 futures, the money has run out by then with one of you on your own. That’s at least half of those')).toBe(true)
    expect(x06).not.toMatch(/spends 100%|middle future/)
    // Every future has one of you on your own and every one ran out (a synthetic edge, past the fixture's other counts): the
    // singular verb.
    expect(fact4(2000, 2000).startsWith('When Alex is 90, every future has one of you on your own. In every future, the money has run out by then with one of you on your own. That’s at least half of those')).toBe(true)
  })

  it('Floor and Ceiling’s fact 2 counts what the futures SPENT, never bound events (pass 3b, the six-lens review’s engine-facts S2): on a limit the pinned sentence alone; off one, the futures with a year at a limit, naming the limits met, then the low year', () => {
    // On its lower limit, with bound EVENTS in many more futures (`cutFutures` 1,700): nothing printed beside the count.
    const lowerAndEss = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, cutFutures: 1700 }, headline(9))))
    expect(lowerAndEss.facts![0]!.facts[1]!.text).toBe(`${FC_LOW('your plan')} ${CEILING}`)
    // Held at the essentials in both bases (a plan cutting less than 15% everywhere): $70,200 of $78,000 together, $53,400 of
    // $58,500 for one. The bound fires, but no year spends at its lower limit, so no count names it.
    const essDeepest = { ...FC_FACTS.deepest!, ratio: 0.9, atLimit: 'essentials' as const, futuresAtOrBelow: 300, futuresAtOrBelowBelowPlan: 300, limit: { couple: lvl('essentials', 70_200, 78_000), alone: lvl('essentials', 53_400, 58_500), lowerRatio: undefined } }
    const ess = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, deepest: essDeepest, yearOnLimitFutures: 340, cutFutures: 900 }, headline(9))))
    expect(ess.facts![0]!.facts[1]!.text).toBe(
      `${FC_ANY()} About 17 of 100 have a year cut to the part of your spending that can’t be cut. That’s $70,200 instead of $78,000 for the two of you, $53,400 instead of $58,500 for one of you. ${CEILING}`,
    )
    // Off both limits (a pick at 95%, 201 futures at or below it: about 10 of 100, as the rank reads): the futures with a year
    // that spent at a limit (150: about 8 of 100; its 1,700 bound events never print), naming only the limits those years met
    // (pass 3c, the 3b verification's N4), then the true percentile.
    const offDeepest = { ...FC_FACTS.deepest!, ratio: 0.95, ruleLiving: 74_100, atLimit: 'none' as const, alone: false, limit: undefined, futuresAtOrBelow: 201, futuresAtOrBelowBelowPlan: 201 }
    const offWith = (limitsMet: SpendingRuleFacts['limitsMet'], yearOnLimitFutures = 150) =>
      view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, deepest: offDeepest, yearOnLimitFutures, limitsMet, cutFutures: 1700 }, headline(9)))).facts![0]!.facts[1]!.text
    const LOW = 'With Floor and Ceiling, 1 of 10 futures runs out of money or has a year at 95% or less of what your plan spends. That’s about $74,100 a year instead of about $78,000 for the two of you.'
    expect(offWith('both')).toBe(`About 85 of 100 futures have at least one year cut. About 8 of 100 have a year cut as far as it can go. A cut stops at the lower limit or at the part of your spending that can’t be cut, whichever is higher. ${LOW} ${CEILING}`)
    expect(offWith('lower')).toBe(`About 85 of 100 futures have at least one year cut. About 8 of 100 have a year cut to the lower limit. ${LOW} ${CEILING}`)
    expect(offWith('essentials')).toBe(`About 85 of 100 futures have at least one year cut. About 8 of 100 have a year cut to the part of your spending that can’t be cut. ${LOW} ${CEILING}`)
    // A count of none keeps the generic words, and says nothing of years cut by less (pass 4).
    expect(offWith(undefined, 0)).not.toContain(CUT_LESS)
    expect(offWith(undefined, 0).startsWith('Fewer than 1 of 100 futures have a year cut as far as it can go. A cut stops at the lower limit or at the part of your spending that can’t be cut, whichever is higher.')).toBe(true)
    const off = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, deepest: offDeepest, yearOnLimitFutures: 150, limitsMet: 'both', cutFutures: 1700 }, headline(9))))
    expect(JSON.stringify(off.facts), 'no count of its lower limit alone').not.toMatch(/futures at the lower limit|held at/)
    // Its pair lead counts the same futures (the review's F3: it printed the bound events, "about 85 of 100", beside a plan
    // where no year spent below the plan): beside a Guardrails what-if, 150 of 2,000.
    const gExtras = { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(9)) }
    const pair = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, deepest: offDeepest, yearOnLimitFutures: 150, cutFutures: 1700 }, headline(9))), {
      whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView(G_READING, G_READING, gExtras) },
    })
    // Led by its count of futures with any year cut (U10's second read, B-H5).
    expect(ruleRow(pair.halves.compared)!.notes[0]!.startsWith(`${FC_ANY()} About 8 of 100 have a year at its lowest spending. `)).toBe(true)
  })

  it('a lower count says so, adds the raises clause only where this run’s own lost futures spent above it, and carries no figure', () => {
    const lowerRaises = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, lostFutures: 40, lostFuturesAbovePlan: 3 }, headline(5, 'borderline'))))
    expect(lowerRaises.sharedRule?.caption).toBe(
      `With Guardrails, your plan lasts in fewer futures than without it. Some futures that last without it run out after it raises spending above your plan. ${REACTS} ${POINTER}`,
    )
    const lowerNoCause = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, lostFutures: 40, lostFuturesAbovePlan: 0 }, headline(5, 'borderline'))))
    expect(lowerNoCause.sharedRule?.caption).toBe(`With Guardrails, your plan lasts in fewer futures than without it. ${REACTS} ${POINTER}`)
    for (const v of [lowerRaises, lowerNoCause]) expect(v.sharedRule?.caption, 'no figure beside a lower count').not.toMatch(/\$|%/)
    // The lead gives both counts, the style's first, and no price is owed, so the tabs' row says where what it does to
    // spending is read.
    expect(lowerRaises.intro.lead).toBe('Borderline with your Guardrails: your money lasts in 5 of 10 futures. Without it, 7 of 10.')
    expect(lowerRaises.intro.price).toBeNull()
    expect(lowerRaises.intro.where).toEqual({
      here: 'What Guardrails does to spending is under your plan’s ring.',
      elsewhere: 'What Guardrails does to spending is on Probability.',
    })
    const leadOf = (plan: Headline, rule: Headline) => view(G_PLAN, runWith(plan, read(G_FACTS, rule))).intro.lead
    expect(leadOf(headline(7, 'borderline'), headline(0, 'off-track')), 'none of them').toBe('Off track with your Guardrails: your money lasts in 0 of 10 futures. Without it, 7 of 10.')
    // From the top count down to 9 of 10 two printed counts cannot show the fall, so the size is the two printed run-out
    // shares' difference: 400 futures of 2,000 (20 of 100) against 123 (6 of 100), 391 (20) or 383 (19).
    const atCeiling = (lostFutures: number, savedFutures: number, rule: Headline) => view(G_PLAN, runWith(headline(10, 'over-funded'), read({ ...G_FACTS, futures: 2000, runOuts: 400, lostFutures, savedFutures }, rule))).intro.lead
    const TOP_DOWN = 'On track with your Guardrails: your money lasts in 9 of 10 futures.'
    expect(atCeiling(290, 13, headline(9, 'on-track'))).toBe(`${TOP_DOWN} About 14 more of 100 run out than without it.`)
    expect(atCeiling(12, 3, headline(9, 'on-track'))).toBe(`${TOP_DOWN} A few more run out than without it: fewer than 1 of 100.`)
    expect(atCeiling(20, 3, headline(9, 'on-track'))).toBe(`${TOP_DOWN} About 1 more of 100 run out than without it.`)
    expect(atCeiling(300, 0, headline(8, 'borderline'))).toBe('Borderline with your Guardrails: your money lasts in 8 of 10 futures. Without it, better than 9 of 10.')
    // The grade is the engine's own tag for the style's reading, never the plan's and never worked out from the count.
    expect(leadOf(headline(6, 'off-track'), headline(5, 'already-failing'))).toBe('Runs out soon with your Guardrails: your money lasts in 5 of 10 futures. Without it, 6 of 10.')
  })

  it('neither figure below the plan: the caption says so plainly; a drift that rounds to 100% is no price, so the 1-in-10 low year leads (H5)', () => {
    const v = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 1.02 }, deepest: undefined }, headline(9))))
    // Futures run out in this fixture (174 of 2,000): at least 9 in 10 last as well (the run-out population council).
    expect(v.sharedRule?.caption).toBe(`With Guardrails, at least 9 of 10 futures last and never spend less than your plan. ${REACTS} ${POINTER}`)
    const near = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 0.996 } }, headline(9))))
    expect(near.sharedRule?.caption).toBe(`${G_LOW_PLAN} ${REACTS} ${POINTER}`)
    // At 99% the drift still prints.
    const ninetyNine = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 0.99 } }, headline(9))))
    expect(ninetyNine.sharedRule?.caption.startsWith('With Guardrails, the middle future spends 99% of what your plan spends when Alex is 90.')).toBe(true)
  })

  it('no “safer”, no “about 0”, no word for the death itself: a count of none reads as Confidence’s share words', () => {
    const none = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts: 0, runOutsPastCutAge: 0, afterDeathCutFutures: 0, cutFutures: 0 }, headline(9))))
    const g = none.facts![0]!
    // A total of none keeps fact 3's own words and prints no split (pass 4).
    // No tie (the share that lasts reads 10 tenths beside the heading's 9) and no after-run-out line; both counts still.
    expect(said(g.facts[2]!)).toBe(`Fewer than 1 of 100 futures run out of money with Guardrails. ${G_LOST_SAVED}`)
    expect(g.facts[3]!.text.startsWith('Fewer than 1 of 100 futures have a cut in the first four years one of you is on your own')).toBe(true)
    for (const v of [gView, fcView, none]) {
      const all = JSON.stringify(v)
      expect(all).not.toMatch(/\bsafer\b/i)
      expect(all).not.toMatch(/about 0\b/)
      expect(all).not.toMatch(/you should/i)
      // The rule's own words (its rows, its caption, its facts and the lead) keep the survivor lexicon: the page's
      // existing bars label ("when the second of you passes") is not theirs.
      const ruleWords = JSON.stringify([v.halves.alternative.rows.filter((r) => r.kind === 'rule'), v.halves.compared.rows.filter((r) => r.kind === 'rule'), v.sharedRule, v.facts, v.intro])
      expect(ruleWords).not.toMatch(/\b(death|dies|died|widow)\b/i)
    }
  })

  it('the lead, all retired: with a style its count and grade, then the count without it, and beside the tabs what it costs; unread, the plan as entered and where the reason is; with none, today’s words', () => {
    expect(gView.intro.lead).toBe('On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.')
    expect(gView.intro.price).toBe('Less spending: typically 85% of plan in 2048. About 10 of 100 fall to 73% or less.')
    expect(gView.intro.where, 'a price leaves nothing to point at').toBeUndefined()
    expect(gView.intro.leadReserve, 'a count is as wide as another').toBe(gView.intro.lead)
    expect(fcView.intro.lead).toBe('Well on track with your Floor and Ceiling: your money lasts in better than 9 of 10 futures. Without it, 9 of 10.')
    expect(fcView.intro.price).toBe('Less spending: about 85 of 100 take a cut, 56 of them to 85% of plan.')
    // One count both ways: the run-outs still part, held at their widest figure. 174 futures of 2,000 run out (9 of 100)
    // against 598 without it (30).
    const same = view(G_PLAN, runWith(headline(7, 'borderline'), read(G_FACTS, headline(7, 'borderline')))).intro
    expect(same.lead).toBe('Borderline with your Guardrails: your money lasts in 7 of 10 futures, as without it. But about 21 fewer of 100 run out.')
    expect(same.leadReserve).toBe('Borderline with your Guardrails: your money lasts in 7 of 10 futures, as without it. But about 99 fewer of 100 run out.')
    // A style that builds no rule (no hold figure answered, no budget).
    const { holdFigureReal: _h, ...unbuilt } = G_PLAN
    expect(view(unbuilt as ScenarioDraft, runWith(headline(7, 'borderline'))).intro).toEqual({
      eyebrowSeat: 'title',
      lead: 'Borderline: your money lasts in 7 of 10 futures without your Guardrails, which isn’t worked out.',
      price: null,
      priceSeat: 'tabs',
      where: { here: 'Why is under your plan’s ring.', elsewhere: 'Probability says why.' },
      lines: { here: [], elsewhere: [] },
    })
    expect(view(RETIRED, runWith(headline(7, 'borderline'))).intro).toEqual({ eyebrowSeat: 'tabs', lead: 'Borderline: your money lasts in 7 of 10 futures.', price: null, priceSeat: 'tabs', lines: { here: [], elsewhere: [] } })
  })

  it('no style: no row, no facts, nothing reserved, nothing to speak, the caveat at the panel’s foot', () => {
    const plain = view(RETIRED, RETIRED_RUN)
    for (const side of ['alternative', 'compared'] as const) expect(ruleRow(plain.halves[side])).toBeUndefined()
    expect(plain.facts).toBeUndefined()
    expect(plain.sharedRule).toBeUndefined()
    expect(plain.ruleSpoken).toEqual({})
    expect(plain.captionPinned).toBe(false)
    expect(gView.captionPinned).toBe(true)
    expect(fcView.captionPinned).toBe(true)
  })

  it('the date route prints no rule ROW in either half for a styled plan (R12: its date has its own block, below)', () => {
    const styledDip: ScenarioDraft = { ...DIP, spendingStyle: guardrailsAtDefaults() }
    const v = reads(probabilityView(input(snap(styledDip, dateAnswer(styledDip, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })))))
    for (const side of ['alternative', 'compared'] as const) expect(ruleRow(v.halves[side])).toBeUndefined()
    expect(v.sharedRule).toBeUndefined()
    expect(v.ruleDate, 'the date route’s own block').toBeDefined()
  })

  it('unread (R16), a failure inside the rule’s pass: its words, no figure, the headline as it was', () => {
    const v = view(G_PLAN, runWith(headline(7, 'borderline'), { kind: 'unread', style: 'guardrails', reason: '[engine] the rule’s pass failed' }))
    expect(ruleRow(v.halves.compared)!.text).toBe('With Guardrails: not worked out')
    expect(v.sharedRule?.caption).toBe('B9 couldn’t work out the count with Guardrails. The ring shows your plan without the style.')
    expect(ringCentre(v.halves.compared)).toBe(slots.xOfTen(7))
    expect(v.facts![0]!.heading).toBe('Your plan, with Guardrails: not worked out')
    expect(v.facts![0]!.facts).toEqual([])
    expect(JSON.stringify(v)).not.toContain('[engine]')
  })

  it('unread (R16), a style the run could not build: a plan with no budget and no hold figure says what is missing and where it is asked', () => {
    const { holdFigureReal: _h, ...noHold } = G_PLAN
    const v = view(noHold as ScenarioDraft, RETIRED_RUN)
    expect(ruleRow(v.halves.compared)?.text).toBe('With Guardrails: not worked out')
    expect(v.sharedRule?.caption).toBe(
      'B9 can’t work out the count with Guardrails yet. It needs to know how much of your spending can’t be cut. Retirement expenses asks it, under Profile → Expenses. The ring shows your plan without the style.',
    )
  })

  const planPair = (result: SimulationResult): WhatIfReading => ({ kind: 'headline', headline: result.headline })
  const styleLever = (style: 'none' | 'guardrails' | 'floor-and-ceiling') =>
    ({ kind: 'spending-style', choice: style === 'none' ? { kind: 'none' } : { kind: 'rule', rule: style === 'guardrails' ? guardrailsAtDefaults() : floorCeilingAtDefaults() } }) as unknown as ProbabilityInput['whatIf']['bundle'][number]
  const TOTAL = { kind: 'spending', op: 'total', annualSpendingReal: 80_000 } as unknown as ProbabilityInput['whatIf']['bundle'][number]
  const ACA = { kind: 'aca-subsidy', enhanced: true } as unknown as ProbabilityInput['whatIf']['bundle'][number]
  const G_RUN = runWith(headline(7, 'borderline'), read(G_FACTS, headline(9)))
  const G_READING = planPair(G_RUN)

  it('H1: a what-if half’s sentences name that side (“this what-if”), never your plan; its own lower count, beside a plan that reads lower still', () => {
    // The plan reads 7 of 10; the what-if (a spending total, Guardrails) reads 9 of 10 as entered and 8 of 10 with the rule:
    // lower than ITSELF as entered, higher than your plan.
    const extras = { ...headlineExtras(G_RUN), rule: read({ ...G_FACTS, lostFutures: 30, lostFuturesAbovePlan: 3 }, headline(8)) }
    const own: WhatIfReading = { kind: 'headline', headline: headline(9) }
    const v = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [TOTAL, styleLever('guardrails')], view: readyView(own, G_READING, extras) } })
    expect(ringOf(v.halves.alternative)).toEqual(['8 of 10', 'On track'])
    expect(ruleRow(v.halves.alternative)?.text).toBe('Without Guardrails: 9 of 10')
    expect(ruleRow(v.halves.alternative)!.notes).toEqual([
      `With Guardrails, this what-if lasts in fewer futures than without it. Some futures that last without it run out after it raises spending above this what-if. ${REACTS} ${POINTER}`,
    ])
    // Your plan's half keeps its own words.
    expect(ruleRow(v.halves.compared)!.notes).toEqual([`${G_DRIFT_PLAN} ${REACTS} ${POINTER}`])
    const alt = v.facts!.find((g) => g.side === 'alternative')!
    expect(alt.facts[0]!.text).toBe(
      'When Alex is 90, the middle future spends 85% of what this what-if spends that year. That counts the futures with at least one of you still living then (about 58 of 100 futures). In about 1 of 100 futures, the money has run out by then with at least one of you still living. Each counts at what it spent that year. With Guardrails, about 17 of 100 futures have a year spending above this what-if. The middle one has 10 years.',
    )
    expect(alt.facts[1]!.paras[1]!.endsWith('With Guardrails, 1 of 10 futures runs out of money or has a year at 73% or less of what this what-if spends. That’s about $43,500 a year instead of about $59,600 for the two of you.')).toBe(true)
    expect(alt.facts[3]!.text.endsWith('if spending had risen above this what-if.')).toBe(true)
    // Every word the what-if half SHOWS (its reserves rightly hold your plan's forms too, for the plan held in flight).
    const shown = [ruleRow(v.halves.alternative)!.text, ...ruleRow(v.halves.alternative)!.notes, alt.heading, alt.intro ?? '', ...alt.facts.map((f) => f.text)]
    expect(shown.join(' ')).not.toContain('your plan')
  })

  it('Recommended on a plan with a style reads as a kept what-if does, on either side: its ring with the rule, the count without it, caption and facts; then that B9 ranked it without the rule', () => {
    const record = { record: { action: { policy: 'proportional', rothConversion: { kind: 'none' } } } as unknown as SavedRecommendationV3, status: { current: true } as unknown as SavedRecommendationStatus }
    const bundle = recommendationBundle(record.record)!
    // The plan reads 7 of 10, and 9 with Guardrails; the pick 6 of 10 as entered, and 8 with Guardrails.
    const pickReading: WhatIfReading = { kind: 'headline', headline: headline(6, 'off-track') }
    const landed = readyView(pickReading, G_READING, { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(8)) })
    // B4 of the U11 cold read: its own sentences name it as its picker does, never "this what-if".
    const CAPTION = `With Guardrails, the middle future spends 85% of what Recommended spends when Alex is 90. ${REACTS} ${POINTER}`
    for (const side of ['alternative', 'compared'] as const) {
      const pick = { pick: 'recommended', bundle, view: landed } as const
      const v = view(G_PLAN, G_RUN, { record, ...(side === 'alternative' ? { whatIf: pick } : { compared: pick }) })
      const half = v.halves[side]
      expect(half.title, side).toBe('Recommended')
      expect(ringOf(half)[0], `${side}: the ring reads it with the rule`).toBe('8 of 10')
      expect(half.rows.slice(0, 2).map((r) => [r.kind, r.text]), side).toEqual([
        ['rule', 'Without Guardrails: 6 of 10'],
        ['rule-scope', 'B9 ranked this without Guardrails.'],
      ])
      expect(half.rows[0]!.notes, side).toEqual([CAPTION])
      expect(v.facts!.find((g) => g.side === side)!.heading, side).toBe('Recommended, with Guardrails: 8 of 10')
      const group = v.facts!.find((g) => g.side === side)!
      const shown = [half.rows[0]!.text, ...half.rows[0]!.notes, group.intro ?? '', ...group.facts.map((f) => f.text)].join(' ')
      expect(shown, `${side}: one name for it`).not.toContain('this what-if')
      expect(group.facts[0]!.text, side).toContain('85% of what Recommended spends that year')
      // Its reserve holds the name it may print.
      expect(half.rows[0]!.rule!.captionReserve.some((r) => r.includes('what Recommended spends')), side).toBe(true)
      // B5 of the U11 cold read: the caption names a cut, so no price prints under the ring, but one is owed (S1), and its
      // landing speaks it whole: the caption's first sentence alone gave the typical share and dropped its other half.
      expect(v.ruleSpoken[side], `${side}: spoken once as it lands`).toBe(
        'Recommended: 8 of 10 with Guardrails. Without it, 6 of 10. The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 10 of 100 futures have a year at 73% or less.',
      )
      expect(v.ruleSpoken[side]).not.toContain(CAPTION.split('. ')[0]!)
      // S19: the cell says the pick reads lower than your plan, and the row under its ring why it can.
      expect(v.metrics.difference, side).toBe('With your Guardrails, Recommended has lower odds than your plan: 8 of 10 against 9 of 10.')
      expect(v.metrics.differenceReserve.length, side).toBeGreaterThanOrEqual(v.metrics.difference!.length)
      expect(v.halves[side === 'alternative' ? 'compared' : 'alternative'].rows.map((r) => r.kind), 'your plan’s half has no such line').not.toContain('rule-scope')
    }
    // Beside a kept what-if on the other style, the two rules part as any two sides' do.
    const kept = { id: 'k', name: 'On a floor', levers: [styleLever('floor-and-ceiling')] } as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>[number]
    const fc = readyView(G_READING, G_READING, { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9, 'over-funded')) })
    const pair = view({ ...G_PLAN, keptWhatIfs: [kept] }, G_RUN, { record, whatIf: { pick: 'recommended', bundle, view: landed }, compared: { pick: 'kept:k', bundle: kept.levers, view: fc } })
    expect(pair.styleAndOther).toBe(true)
    expect(pair.metrics.difference!.startsWith('On a floor shows better than 9 of 10 with Floor and Ceiling. Recommended shows 8 of 10 with Guardrails. ')).toBe(true)
    expect(ruleRow(pair.halves.alternative)?.text).toBe('Without Guardrails: 6 of 10')
    expect(ruleRow(pair.halves.compared)?.text).toBe('Without Floor and Ceiling: 7 of 10')
  })

  it('a rule row on one side only (a style-only what-if to keeps pace): the survivor notes stay paired and shared; the cell says the pair differs only in its style, then each side’s own count', () => {
    const { rule: _r, ...noRule } = headlineExtras(G_RUN)
    const v = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(G_READING, G_READING, noRule) } })
    expect(ruleRow(v.halves.alternative), 'the keeps-pace side has no rule row').toBeUndefined()
    expect(ringOf(v.halves.alternative), 'that side holds no style: as entered').toEqual(['7 of 10', 'Borderline'])
    expect(ruleRow(v.halves.compared)?.text).toBe('Without Guardrails: 7 of 10')
    // Not both your plan: the caption stays in its half (H6).
    expect(v.sharedRule).toBeUndefined()
    expect(ruleRow(v.halves.compared)!.notes).toEqual([`${G_DRIFT_PLAN} ${REACTS} ${POINTER}`])
    const sr = RETIRED_RUN.survivorReading!
    // R8 and B16 of the U11 cold read: the line names the style both survivor counts are read without, so the keeps-pace
    // side, which holds none, shares it.
    expect(v.sharedNotes).toContain(spendingBasisLine(sr.spendingBasis, { rule: 'Guardrails' }))
    expect(v.halves.alternative.rows.map((r) => r.kind)).toEqual(v.halves.compared.rows.filter((r) => r.kind !== 'rule').map((r) => r.kind))
    expect(v.metrics.difference).toBe('These differ only in how spending reacts to the markets. Your plan shows 9 of 10 with Guardrails. New what-if shows 7 of 10 without it.')
    // The same pair, as the fact the comparing tabs word (`AnalysisInput.styleOnly`).
    expect(v.styleOnly).toEqual({ kind: 'one', rule: 'Guardrails', side: 'Your plan' })
    expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
    expect(v.facts?.map((g) => [g.side, g.heading])).toEqual([['compared', 'Your plan, with Guardrails: 9 of 10']])
  })

  it('council N’s Q1: all retired, one side styled, both at the top count: one word on both rings, and the cell adds nothing to its counts', () => {
    const top = runWith(headline(10, 'over-funded'), read(G_FACTS, headline(10, 'over-funded')))
    const { rule: _r, ...noRule } = headlineExtras(top)
    // A style-only pair (surplus's): the opener, then the even cell.
    const only = view(G_PLAN, top, { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(planPair(top), planPair(top), noRule) } })
    expect([ringOf(only.halves.alternative), ringOf(only.halves.compared)]).toEqual([
      ['better than 9 of 10', copy.outcomeOverFunded],
      ['better than 9 of 10', copy.styledTopWord],
    ])
    expect(only.metrics.difference).toBe(`These differ only in how spending reacts to the markets. Both show better than 9 of 10, your plan with Guardrails and new what-if without it.`)
    expect(only.metrics.differenceReserve.length).toBeGreaterThanOrEqual(only.metrics.difference!.length)
    // A style and another lever: no opener.
    const other = view(G_PLAN, top, { whatIf: { pick: 'new', bundle: [TOTAL, styleLever('none')], view: readyView(planPair(top), planPair(top), noRule) } })
    expect(other.metrics.difference).toBe(`Both show better than 9 of 10, your plan with Guardrails and new what-if without it.`)
    expect(other.metrics.differenceReserve.length).toBeGreaterThanOrEqual(other.metrics.difference!.length)
    // The styled side is the what-if: it is the one named.
    const plain = { ...G_PLAN, spendingStyle: undefined } as ScenarioDraft
    const flipped = view(plain, runWith(headline(10, 'over-funded')), {
      whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView(planPair(top), planPair(top), { ...headlineExtras(top), rule: read(G_FACTS, headline(10, 'over-funded')) }) },
    })
    expect(flipped.metrics.difference).toBe('These differ only in how spending reacts to the markets. Both show better than 9 of 10, new what-if with Guardrails and your plan without it.')
    // The same one count down.
    const nine = runWith(headline(9), read(G_FACTS, headline(9)))
    const { rule: _n, ...nineNoRule } = headlineExtras(nine)
    const same = view(G_PLAN, nine, { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(planPair(nine), planPair(nine), nineNoRule) } })
    expect(same.metrics.difference).toBe('These differ only in how spending reacts to the markets. Both show 9 of 10, your plan with Guardrails and new what-if without it.')
  })

  it('two rules, one per side (the pair law, the caption council’s item 7): each caption leads with a measured count of its own rule’s cuts, then its worst 1 in 10 (the pinned form is both); the drift moves to the difference cell, after both own-style counts, in one sentence; each side’s own words to speak', () => {
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9, 'over-funded')) }
    const v = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(ruleRow(v.halves.alternative)?.text).toBe('Without Floor and Ceiling: 7 of 10')
    expect(ruleRow(v.halves.compared)?.text).toBe('Without Guardrails: 7 of 10')
    expect([ringOf(v.halves.alternative)[0], ringOf(v.halves.compared)[0]]).toEqual(['better than 9 of 10', '9 of 10'])
    expect(v.sharedRule).toBeUndefined()
    // R8 and B16 of the U11 cold read: the survivor's spending basis, read once for the page, so the two styles' halves still
    // share one line (a line per half took a row at the landing on `floorceiling`'s style-only pair).
    expect(v.sharedNotes).toContain(spendingBasisLine(RETIRED_RUN.survivorReading!.spendingBasis, 'either'))
    expect(ruleRow(v.halves.alternative)!.notes).toEqual([`${FC_LOW('this what-if')} ${FC_REACTS} ${POINTER}`])
    // Guardrails: its measured cut count, every future with a cut (534 of 2,000, the after-death window included: pass 3;
    // fact 2's 499 leaves that window out and says so), then its worst 1 in 10 in percentile words; never its drift here,
    // and never a rank written as "about 10 of 100".
    // Its count leaves out the years it skips the raise for inflation, and says so (pass 4: the household's Guardrails skips it).
    const G_PAIR = 'With Guardrails, about 27 of 100 futures have at least one cut, not counting skipped raises for inflation. The worst 1 of 10 futures runs out of money or has a year at 73% or less of what your plan spends. That’s about $43,500 a year instead of about $59,600 for the two of you.'
    expect(ruleRow(v.halves.compared)!.notes).toEqual([`${G_PAIR} ${REACTS} ${POINTER}`])
    expect(JSON.stringify([ruleRow(v.halves.alternative)!.notes, ruleRow(v.halves.compared)!.notes])).not.toMatch(/about 10 of 100|middle future/)
    // The reserves hold the pair forms, so the captions' boxes hold from the first frame of the pair.
    for (const side of ['alternative', 'compared'] as const) {
      const row = ruleRow(v.halves[side])!
      expect(Math.max(...row.rule!.captionReserve.map((r) => r.length))).toBeGreaterThanOrEqual(row.notes[0]!.length)
    }
    expect(v.facts?.map((g) => [g.side, g.heading])).toEqual([
      ['alternative', 'New what-if, with Floor and Ceiling: better than 9 of 10'],
      ['compared', 'Your plan, with Guardrails: 9 of 10'],
    ])
    expect(v.metrics.difference).toBe(
      'These differ only in how spending reacts to the markets. Your plan shows 9 of 10 with Guardrails. New what-if shows better than 9 of 10 with Floor and Ceiling. When Alex is 90, the middle future spends 100% of what its side spends with Floor and Ceiling, and 85% with Guardrails. In fewer than 1 of 100 futures with Floor and Ceiling and about 1 of 100 with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.',
    )
    expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
    expect(v.styleOnly).toEqual({ kind: 'both' })
    // The what-if's alone: your plan's reading is the main answer's, spoken with it.
    // Its price in the full voice, owed by S1 though two styles side by side print none under a ring (B5).
    expect(v.ruleSpoken).toEqual({ alternative: 'New what-if: better than 9 of 10 with Floor and Ceiling. Without it, 7 of 10. The cost is less spending: about 85 of 100 futures take a cut, 56 of them to 85% of your plan, the middle one for one year.' })
    // The pair is decided from the two bundles, never from a landing: with the Floor and Ceiling side still in flight its
    // reserve already holds the pair forms, and your plan's caption is already in its pair form.
    const flight = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: null } })
    expect(ruleRow(flight.halves.compared)!.notes).toEqual([`${G_PAIR} ${REACTS} ${POINTER}`])
    expect(flight.metrics.differenceReserve).toBe(v.metrics.differenceReserve)
  })

  it('H10: a style counts only where it was read; with one side not worked out the cell names that side and its row, and the side that was read keeps its ring on its style', () => {
    const unread: SpendingRuleSummary = { kind: 'unread', style: 'floor-and-ceiling', reason: 'x' }
    const planUnread = runWith(headline(7, 'borderline'), { kind: 'unread', style: 'guardrails', reason: 'x' })
    const none = view(G_PLAN, planUnread, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, { ...headlineExtras(planUnread), rule: unread }) } })
    expect(none.metrics.difference).toBe('These differ only in how spending reacts to the markets. The count with Floor and Ceiling under New what-if isn’t worked out. Its row says why.')
    expect(none.styleOnly).toEqual({ kind: 'unread', rule: 'Floor and Ceiling', side: 'New what-if' })
    const one = view(G_PLAN, planUnread, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, { ...headlineExtras(planUnread), rule: read(FC_FACTS, headline(9)) }) } })
    expect(one.metrics.difference).toBe('These differ only in how spending reacts to the markets. The count with Guardrails under Your plan isn’t worked out. Its row says why.')
    expect([ringOf(one.halves.alternative), ringOf(one.halves.compared)]).toEqual([['9 of 10', 'On track'], ['7 of 10', 'Borderline']])
    expect(one.metrics.differenceReserve.length).toBeGreaterThanOrEqual(one.metrics.difference!.length)
    expect(one.styleOnly).toEqual({ kind: 'one', rule: 'Floor and Ceiling', side: 'New what-if' })
  })

  it('H2: the style-only test compares the other levers as a set, in any order', () => {
    const KEPT = { id: 'k', name: 'Kept', levers: [ACA, TOTAL] } as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>[number]
    const draft: ScenarioDraft = { ...G_PLAN, keptWhatIfs: [KEPT] }
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    for (const [left, right] of [
      [[TOTAL, ACA, styleLever('floor-and-ceiling')], [ACA, TOTAL]],
      [[ACA, styleLever('floor-and-ceiling'), TOTAL], [TOTAL, ACA]],
    ] as const) {
      const kept = { ...KEPT, levers: right } as typeof KEPT
      const v = view({ ...draft, keptWhatIfs: [kept] }, G_RUN, {
        whatIf: { pick: 'new', bundle: left, view: readyView(G_READING, G_READING, fcExtras) },
        compared: { pick: 'kept:k', bundle: right, view: readyView(G_READING, G_READING, headlineExtras(G_RUN)) },
      })
      expect(v.metrics.difference, JSON.stringify(left.map((l) => l.kind))).toBe(
        'These differ only in how spending reacts to the markets. Both show 9 of 10, each with its own spending style. When Alex is 90, the middle future spends 100% of what its side spends with Floor and Ceiling, and 85% with Guardrails. In fewer than 1 of 100 futures with Floor and Ceiling and about 1 of 100 with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.',
      )
    }
  })

  it('S8: the empty left side beside a kept what-if is named “Your plan” in its facts, and only the what-if has words to speak', () => {
    const KEPT = { id: 'k', name: 'Spend more', levers: [TOTAL] } as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>[number]
    const v = view({ ...G_PLAN, keptWhatIfs: [KEPT] }, G_RUN, {
      compared: { pick: 'kept:k', bundle: [TOTAL], view: readyView(G_READING, G_READING, headlineExtras(G_RUN)) },
    })
    expect(v.facts?.map((g) => g.heading)).toEqual(['Your plan, with Guardrails: 9 of 10', 'Spend more, with Guardrails: 9 of 10'])
    expect(Object.keys(v.ruleSpoken), 'your plan’s reading is spoken with the answer, on the left half too').toEqual(['compared'])
    expect(v.ruleSpoken.compared?.startsWith('Spend more: 9 of 10 with Guardrails. Without it, 7 of 10.')).toBe(true)
    expect(v.metrics.difference).toBe('Both show 9 of 10 with Guardrails.')
  })

  it('the U7 walk’s fix 6: the empty left half beside a style-only kept what-if is pointed at as the ring that shows your plan (its picker names the new what-if), on Probability and for the comparing tabs; its facts keep “Your plan”', () => {
    const { rule: _r, ...noRule } = headlineExtras(G_RUN)
    const KEPT = { id: 'k', name: 'Keep pace', levers: [styleLever('none')] } as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>[number]
    const v = view({ ...G_PLAN, keptWhatIfs: [KEPT] }, G_RUN, {
      compared: { pick: 'kept:k', bundle: [styleLever('none')], view: readyView(G_READING, G_READING, noRule) },
    })
    expect(v.halves.alternative.title, '[test setup] the left half’s picker names the new what-if').toBe(copy.probabilityPickNew)
    expect(v.comparedPicker.value, '[test setup] the right half is the kept what-if').toBe('kept:k')
    expect(v.metrics.difference).toBe('These differ only in how spending reacts to the markets. Your plan shows 9 of 10 with Guardrails. Keep pace shows 7 of 10 without it.')
    expect(ringOf(v.halves.alternative), 'the empty left half reads your plan, its style with it').toEqual(['9 of 10', 'On track'])
    expect(v.styleOnly).toEqual({ kind: 'one', rule: 'Guardrails', side: 'the ring that shows your plan' })
    expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
    expect(v.facts?.map((g) => g.heading)).toEqual(['Your plan, with Guardrails: 9 of 10'])
    // The comparing tabs word the same pair (their left side is titled "Your plan" there; the pointer is to Probability).
    expect(slots.analysisStyleOnly(copy.probabilityPlanTitle, 'Keep pace', v.styleOnly!)).toBe(
      'Your plan and Keep pace differ only in how spending reacts to the markets. These charts show both with spending as entered, so they look the same. The ring that shows your plan on Probability shows the count with Guardrails.',
    )
    // A left half that holds a what-if is still named by its picker (the existing form).
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const named = view(RETIRED, RETIRED_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(named.styleOnly).toEqual({ kind: 'one', rule: 'Floor and Ceiling', side: 'New what-if' })
  })

  it('the U7 walk’s fix 1: where a side shown holds a style the bars’ caption and description say the bars read spending as entered, without the rule (named where one rule is in play, “either side’s” where two differ); a plan with no style prints them as before, byte for byte', () => {
    const NOTE = 'Savings left when the second of you passes, in the middle future. Or at the plan’s last year, if that comes first. In today’s dollars.'
    const DESCRIPTION = 'Each side’s savings when the second of you passes, in the middle future, in today’s dollars. Or at the plan’s last year, if that comes first.'
    expect(gView.bars?.caption).toBe(`${NOTE} The bars use spending as entered, without Guardrails.`)
    expect(gView.bars?.description).toBe(`${DESCRIPTION} The bars use spending as entered, without Guardrails.`)
    expect(fcView.bars?.scope).toBe('The bars use spending as entered, without Floor and Ceiling.')
    // Two rules, one per side.
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9, 'over-funded')) }
    const two = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(two.bars?.caption).toBe(`${NOTE} The bars use spending as entered, without either side’s spending style.`)
    // One side keeps pace with inflation, the other holds Guardrails: one rule in play, named.
    const { rule: _r, ...noRule } = headlineExtras(G_RUN)
    const pace = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(G_READING, G_READING, noRule) } })
    expect(pace.bars?.scope).toBe('The bars use spending as entered, without Guardrails.')
    // A what-if adds a style to a plan that holds none: still named.
    const added = view(RETIRED, RETIRED_RUN, { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView(G_READING, G_READING, { ...headlineExtras(G_RUN) }) } })
    expect(added.bars?.scope).toBe('The bars use spending as entered, without Guardrails.')
    // No style on either side: as before.
    const plain = view(RETIRED, RETIRED_RUN)
    expect(plain.bars?.caption).toBe(NOTE)
    expect(plain.bars?.description).toBe(DESCRIPTION)
    expect(plain.bars !== undefined && 'scope' in plain.bars).toBe(false)
  })

  it('the U7 walk’s fix 2, as pass 5 rules it: R9 quotes the reading’s own floor (the engine’s essentials with everyone living, a household of one’s too), in the draft’s words, with the medical said apart; no step-down clause for one person or a 100% share; a floor that moves or is not above $0 keeps the words; a what-if side reads its own reading', () => {
    const intro = (v: ReturnType<typeof view>, side: 'both' | 'alternative' | 'compared' = 'both') => v.facts!.find((g) => g.side === side)!.intro
    const at = (couple: number, more: Partial<SpendingRuleFacts> = {}): SpendingRuleFacts => ({ ...G_FACTS, coupleEssentials: { low: couple, high: couple }, ...more })
    const runAt = (facts: SpendingRuleFacts) => runWith(headline(7, 'borderline'), read(facts, headline(9)))
    const ONE = 'Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $46,800 a year in today’s dollars. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.'
    expect(intro(view({ ...G_PLAN, survivorSpendingRatio: 1 }, G_RUN)), 'a 100% share steps nothing down').toBe(ONE)
    // A household of one (on the date route: the spine's fan reads two people's ages), `datencguardrails` with one person:
    // its floor from the facts' couple base (a household of one's sits there), and no step-down clause.
    const nc = DEV_SEEDS.datencguardrails
    const hold = nc.holdFigureReal!
    const single = { ...nc, people: [nc.people[0]!] } as unknown as ScenarioDraft
    const dated: DateTrackOutcome = { kind: 'confirmed-date', offsetYears: 3, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.9, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve: curveOf(Array.from({ length: 11 }, () => 0.9)) }
    const singleFacts = { ...at(hold), survivorEssentials: undefined }
    const singleAnswer = {
      kind: 'date',
      tier: 'final',
      draft: single,
      inputKey: 'k1',
      outcome: { kind: 'dates', tier: 'final', floor: dated, lifestyle: dated, windowTopYears: 10, seed: 1, band: { offsetYears: 3, track: 'lifestyle', fan: { byYear: [] }, outcomeState: 'on-track' }, rule: { kind: 'read', style: 'guardrails', track: dated, facts: Array.from({ length: 11 }, () => singleFacts) } },
    } as unknown as ModelAnswer
    const singleView = reads(probabilityView(input(snap(single, singleAnswer), { balancesYear: BALANCES_YEAR })))
    expect(singleView.facts![0]!.intro).toBe(
      `Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $${Math.round(hold).toLocaleString('en-US')} a year in today’s dollars. Your money can still run out. Then, half the years spend about $21,100 or less.`,
    )
    // A hold figure on a plan with out-of-pocket medical: the engine's living floor is the hold less the medical ($46,800 −
    // $6,000 = $40,800), worded so, the medical said apart with its figure.
    const withMedical = { ...G_PLAN, health: { ...G_PLAN.health, oopMedicalAnnual: 6_000 } }
    expect(intro(view(withMedical, runAt(at(40_800))))).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut, not counting your medical costs. That’s $40,800 a year in today’s dollars while you are both living. Once one of you is on your own, it drops with the rest of your spending. Your medical costs ($6,000 a year today) are on top, and Guardrails never cuts them. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    // A hold at or below the medical leaves the rule nothing to hold past the medical: the engine holds max(min(hold,
    // spending), medical), so its living floor is $0 on both bases. Since U11 round 3 the line prints that $0 with the
    // medical said apart, never the bare promise (which read as a floor of housing and food the engine no longer keeps).
    const ZERO = { coupleEssentials: { low: 0, high: 0 }, survivorEssentials: { low: 0, high: 0 } }
    expect(intro(view({ ...withMedical, holdFigureReal: 6_000 }, runAt(at(0, ZERO))))).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut, not counting your medical costs. That’s $0 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $0. Your medical costs ($6,000 a year today) are on top, and Guardrails never cuts them. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    // The crossing KTD13 allows (U11 round 3, the backward seat's [1]): a hold of $9,000 saved over $6,000 of medical, then
    // the Medical drawer raises the medical to $12,000. Living floor max(min(9,000, S), 12,000) − 12,000 = $0, by hand.
    expect(intro(view({ ...G_PLAN, holdFigureReal: 9_000, health: { ...G_PLAN.health, oopMedicalAnnual: 12_000 } }, runAt(at(0, ZERO))))).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut, not counting your medical costs. That’s $0 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $0. Your medical costs ($12,000 a year today) are on top, and Guardrails never cuts them. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    // `budgetguardrails`: its essentials ($41,600, the Retirement expenses drawer's own total), its $6,000 of out-of-pocket
    // medical said apart; groceries and transportation step down once one is on their own.
    const B = DEV_SEEDS.budgetguardrails
    const BRUN = runAt(at(41_600))
    const budgetIntro = intro(view(B, BRUN))
    expect(budgetIntro).toBe(
      'Guardrails never cuts your spending below your Essential lines. That’s $41,600 a year in today’s dollars while you are both living. Once one of you is on your own, it drops with the rest of your spending. Your medical costs ($6,000 a year today) are on top, and Guardrails never cuts them. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    expect(budgetIntro).not.toContain('47,600')
    // A floor that moves across the rule's years (a mortgage that ends): since U10's second read (B-W11) its range, the
    // engine's own lowest and highest, the step-down in words (this reading holds no one-person floor) and the medical,
    // which fact 2 then does not say again.
    const moving = view(B, runAt(at(41_600, { coupleEssentials: { low: 28_000, high: 41_600 } })))
    expect(intro(moving)).toBe(
      'Guardrails never cuts your spending below your Essential lines. That’s $28,000 to $41,600 a year in today’s dollars while you are both living, depending on the year. Once one of you is on your own, it drops with the rest of your spending. Your medical costs ($6,000 a year today) are on top, and Guardrails never cuts them. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    expect(moving.facts![0]!.facts[1]!.text).not.toContain('your medical costs')
    // With the one-person floor read too, both bases' ranges.
    const both = view(B, runAt(at(41_600, { coupleEssentials: { low: 23_600, high: 41_600 }, survivorEssentials: { low: 20_000, high: 38_000 } })))
    expect(intro(both)).toBe(
      'Guardrails never cuts your spending below your Essential lines. That’s $23,600 to $41,600 a year in today’s dollars while you are both living, depending on the year. Once one of you is on your own, it’s $20,000 to $38,000. Your medical costs ($6,000 a year today) are on top, and Guardrails never cuts them. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    expect(Math.max(...both.facts![0]!.reserve.map((r) => r.intro?.length ?? 0)), 'the range inside R9’s reserve').toBeGreaterThanOrEqual(intro(both)!.length)
    // No engine floor in the facts at all: the words, never the draft's figure.
    expect(intro(view(B, runAt({ ...G_FACTS, coupleEssentials: undefined })))).toBe('Guardrails never cuts your spending below your Essential lines. Your money can still run out.')
    // A what-if that takes away the groceries line: its own group quotes its own reading ($41,600 − $9,600 = $32,000); your
    // plan's keeps $41,600.
    const drop = [{ kind: 'spending', op: 'remove', lineId: 'line-food' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const own: WhatIfReading = { kind: 'headline', headline: headline(9) }
    const w = view(B, BRUN, { whatIf: { pick: 'new', bundle: drop, view: readyView(own, planPair(BRUN), { ...headlineExtras(BRUN), rule: read(at(32_000), headline(9)) }) } })
    expect(intro(w, 'alternative')).toContain('. That’s $32,000 a year in today’s dollars while you are both living')
    expect(intro(w, 'compared')).toContain('. That’s $41,600 a year in today’s dollars while you are both living')
    // The facts block's hidden reserve holds the widest form, so a landing never moves it.
    const g = w.facts!.find((x) => x.side === 'alternative')!
    expect(Math.max(...g.reserve.map((r) => r.intro.length))).toBeGreaterThanOrEqual(intro(w, 'alternative')!.length)
    // No hold figure answered: the rule is unread, and no figure is quoted anywhere.
    const { holdFigureReal: _h, ...noHold } = G_PLAN
    expect(JSON.stringify(view(noHold as ScenarioDraft, RETIRED_RUN).facts)).not.toContain('a year in today’s dollars')
  })

  it('pass 5, the promise’s figures are floored to the whole dollar, never rounded: a “never less than” figure never prints above the engine’s', () => {
    const v = view(DEV_SEEDS.budgetguardrails, runWith(headline(7, 'borderline'), read({ ...G_FACTS, coupleEssentials: { low: 41_600.75, high: 41_600.75 }, survivorEssentials: { low: 38_000.75, high: 38_000.75 } }, headline(9))))
    expect(v.facts![0]!.intro).toContain('. That’s $41,600 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $38,000.')
    // A float a hair under a whole dollar stays on that dollar.
    const hair = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, coupleEssentials: { low: 46_799.9999999, high: 46_800 } }, headline(9))))
    expect(hair.facts![0]!.intro).toContain('. That’s $46,800 a year in today’s dollars')
  })

  it('pass 5, the promise on the real engine where the spending sits under the hold: the engine’s floor, never the hold the side never spends', () => {
    const fcG = { ...DEV_SEEDS.floorceiling, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft
    // A what-if "spend $40,000" over `floorceiling` on Guardrails (its hold $46,800): the engine holds the lower, $40,000,
    // and 75% of it for one person.
    const spend40 = { ...fcG, annualSpendingReal: 40_000 } as ScenarioDraft
    expect(view(spend40, realRun(spend40)).facts![0]!.intro).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $40,000 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $30,000. Your money can still run out.',
    )
    // A hold entered above the spending ($93,600 against $78,000): the spending, $78,000, and 75% of it. The typical year
    // after a run-out ($25,028.84) was re-measured 2026-12-19 with medical growth.
    const highHold = { ...fcG, holdFigureReal: 93_600 } as ScenarioDraft
    const high = view(highHold, realRun(highHold)).facts![0]!
    expect(high.intro).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $78,000 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $58,500. Your money can still run out. Then, once one of you is on your own, half the years spend about $25,000 or less.',
    )
    // Council E's Q1: the promise's after-run-out figure is fact 3's own, on the same base.
    expect(said(high.facts[2]!)).toMatch(/Half of those years spend: (?:.* \| )?~\$25,000 or less; /)
  })

  it('a run in flight: the landed rule row stays, faded with its facts; its seat holds BOTH rules (S2); with nothing landed the row says it is loading and its facts do not fade (S6); its side has nothing to speak', () => {
    const v = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: null, landed: { tag: 'new', kind: 'plan' } } })
    const alt = v.halves.alternative
    expect(alt.loading).toBe(true)
    expect(ringOf(alt), 'your plan held under the run keeps its style and its count').toEqual(['9 of 10', 'On track'])
    expect(ruleRow(alt)?.text).toBe('Without Guardrails: 7 of 10')
    for (const row of ['Without Floor and Ceiling: better than 9 of 10', 'Without Guardrails: better than 9 of 10']) expect(ruleRow(alt)!.rule!.textReserve).toContain(row)
    expect(v.facts?.find((g) => g.side === 'alternative')?.loading).toBe(true)
    expect(v.facts?.find((g) => g.side === 'alternative')?.reserve).toHaveLength(2)
    expect(v.ruleSpoken.alternative, 'in flight: nothing to speak yet').toBeNull()
    expect(v.styleOnly, 'a landed reading held under a new run in flight: still in flight for the comparing tabs').toEqual({ kind: 'pending' })
    expect(v.ruleSpoken, 'your plan on the right: spoken with the answer, never here').toEqual({ alternative: null })
    // Nothing landed in this pick: the seat holds, the row saying it is loading; the half and its facts unfaded alike.
    const fresh = view(RETIRED, RETIRED_RUN, { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: null } })
    expect(ruleRow(fresh.halves.alternative)?.text).toBe('Without Guardrails: Loading…')
    expect(ruleRow(fresh.halves.alternative)?.rule?.state).toBe('pending')
    expect(fresh.facts?.find((g) => g.side === 'alternative')?.loading).toBe(fresh.halves.alternative.loading)
    expect(fresh.captionPinned, 'the style is known from the bundle: the caveat moves from the first frame').toBe(true)
    expect(fresh.ruleSpoken).toEqual({ alternative: null })
    // The comparing tabs can draw before this reading lands: the pair they are handed says it is in flight, never that
    // it is "not worked out" (the difference cell itself prints nothing until both sides have landed).
    expect(fresh.styleOnly).toEqual({ kind: 'pending' })
    expect(fresh.metrics.difference).toBeNull()
    // The what-if's own run failed, so neither side shows a rule row: still a style-only pair for the comparing tabs
    // (R18 holds there too), with no reading claimed (`unshown`), never nothing at all.
    const failed: WhatIfSlotView = { kind: 'shown', many: { kind: 'error' }, steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } }
    const errored = view(RETIRED, RETIRED_RUN, { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: failed } })
    expect(ruleRow(errored.halves.alternative), '[test setup] no rule row on the failed side').toBeUndefined()
    expect(ruleRow(errored.halves.compared), '[test setup] nor on your plan, which holds no style').toBeUndefined()
    expect(errored.styleOnly).toEqual({ kind: 'unshown' })
  })

  /** As `dateguardrails` reads it at its own date (a regression pin: measured on the seed's real date search in pass 3,
   *  16,000 futures): 2,063 at or below 69.7%, but 4,155 with a year at one of the two essentials (25.97 → about 26 in
   *  100); what binds is the essentials in both bases, every year alike, $46,000 of $66,000 together and $42,000 of
   *  $57,000 for one. A drift at 100% lets the low year lead. */
  const ESS_DEEPEST = {
    ratio: 46_000 / 66_000,
    year: 11,
    ruleLiving: 46_000,
    planLiving: 66_000,
    futuresAtOrBelow: 2063,
    futuresAtOrBelowBelowPlan: 2063,
    atLimit: 'essentials' as const,
    alone: undefined,
    limit: { couple: lvl('essentials', 46_000, 66_000), alone: lvl('essentials', 42_000, 57_000), lowerRatio: undefined },
  }
  const ESS_FACTS: SpendingRuleFacts = { ...G_FACTS, futures: 16_000, drift: { ...G_FACTS.drift!, ratio: 1 }, yearOnLimitFutures: 4155, deepest: ESS_DEEPEST }

  it('the caption council’s forms: Guardrails held at its essentials takes the pinned form (its count of futures with a year at either base’s essentials, “a year at”, never “cut to”: a skipped raise can bring a year there with no cut); a pick off a limit keeps “1 in 10 … or less”, with “for one of you” where flagged and its base named where the plan holds medical', () => {
    // `budgetguardrails`' own draft: a budget (its word "your Essential lines") with $6,000 of out-of-pocket medical.
    const B = DEV_SEEDS.budgetguardrails
    const ess = view(B, runWith(headline(7, 'borderline'), read(ESS_FACTS, headline(9))))
    expect(ess.sharedRule?.caption).toBe(
      // The caption sets no count of cuts beside it, so the skip sentence (C-W3) is fact 2's alone.
      `With Guardrails, about 26 of 100 futures have a year at your Essential lines. That’s $46,000 instead of $66,000 for the two of you, $42,000 instead of $57,000 for one of you, plus medical costs. ${REACTS} ${POINTER}`,
    )
    expect(ess.facts![0]!.facts[1]!.paras[1]!.endsWith(`$42,000 instead of $57,000 for one of you, plus medical costs.${SKIP_TAIL}`)).toBe(true)
    expect(ess.sharedRule?.caption).not.toContain('skipped raise for inflation can also bring')
    expect(ess.sharedRule?.caption).not.toMatch(/\b1 of 10\b|or less|or further|70%/)
    // Off a limit in a one-person year, on a plan with $6,000 of out-of-pocket medical: the base is named, "for one of
    // you" sits beside the dollars (pass 4: beside the share it read as a cut only the survivor takes), and R9's figure form names the medical, so fact 2 does not say it again.
    const med = { ...G_PLAN, health: { ...G_PLAN.health, oopMedicalAnnual: 6_000 } }
    const alone = view(med, runWith(headline(7, 'borderline'), read({ ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 1 }, deepest: { ...(G_FACTS.deepest as RuleDeepestLevel), alone: true } }, headline(9))))
    expect(alone.sharedRule?.caption).toBe(
      `With Guardrails, 1 of 10 futures runs out of money or has a year at 73% or less of what your plan spends. That’s about $43,500 a year instead of about $59,600 for one of you, plus medical costs. ${REACTS} ${POINTER}`,
    )
    expect(alone.facts![0]!.intro).toContain('Your medical costs ($6,000 a year today) are on top')
    expect(alone.facts![0]!.facts[1]!.text).not.toContain('your medical costs')
    // A ramped budget whose essentials move across the rule's years, as the engine reads them: R9 quotes the range and the
    // medical (U10's second read, B-W11), so fact 2 does not say it again: the medical once.
    const ramped = { ...B, budget: B.budget!.map((l, i) => (i === 0 ? { ...l, endYear: 10 } : l)) }
    const r = view(ramped, runWith(headline(7, 'borderline'), read({ ...G_FACTS, coupleEssentials: { low: 23_600, high: 41_600 } }, headline(9))))
    expect(r.facts![0]!.intro).toContain('$23,600 to $41,600 a year')
    expect(r.facts![0]!.intro).toContain('Your medical costs ($6,000 a year today) are on top')
    expect(r.facts![0]!.facts[1]!.text).not.toContain('your medical costs')
  })

  /** Every shown caption and fact 2 inside its own reserve (nothing grows at a landing). */
  const heldInReserve = (v: ReturnType<typeof view>) => {
    expect(Math.max(...v.sharedRule!.reserve.map((r) => r.length)), 'the caption inside its reserve').toBeGreaterThanOrEqual(v.sharedRule!.caption.length)
    const g = v.facts![0]!
    expect(Math.max(...g.reserve.map((r) => r.facts[1]!.text.length)), 'fact 2 inside its reserve').toBeGreaterThanOrEqual(g.facts[1]!.text.length)
  }
  const B_FC: ScenarioDraft = { ...DEV_SEEDS.budgetguardrails, spendingStyle: floorCeilingAtDefaults() }

  it('pass 3b, every pinned form: one figure each (“instead of”), the limit alone where only the plan moves, its range where it moves, fact 2’s range sentence only then; the bases binding differently say “whichever is higher” with each base’s dollars; the same pair once; a household of one', () => {
    // `levelfc`'s shape (a regression pin: 1,114 of 2,000 futures with a year on a limit on that variant's own run): a
    // couple whose 85% binds together ($42,160 of $49,600) and whose essentials bind for one ($38,000 of $44,000), each one
    // figure in every year.
    const eitherDeepest = { ...FC_FACTS.deepest!, ruleLiving: 42_160, planLiving: 49_600, futuresAtOrBelow: 846, futuresAtOrBelowBelowPlan: 846, limit: { couple: lvl('lower', 42_160, 49_600), alone: lvl('essentials', 38_000, 44_000), lowerRatio: 0.85 } }
    const either = view(B_FC, runWith(headline(9), read({ ...FC_FACTS, yearOnLimitFutures: 1114, deepest: eitherDeepest }, headline(9))))
    const EITHER =
      `${FC_ANY()} About 56 of 100 have a year cut as far as it can go. The lower limit is 85% of what your plan spends. A cut stops there or at your Essential lines, whichever is higher. That’s $42,160 instead of $49,600 for the two of you, $38,000 instead of $44,000 for one of you, plus medical costs.`
    expect(either.sharedRule?.caption).toBe(`${EITHER} ${FC_REACTS} ${POINTER}`)
    expect(either.facts![0]!.facts[1]!.text, 'fact 2: the one count, once, no range sentence, then what the count leaves out, then its ceiling').toBe(`${EITHER} ${CEILING}`)
    heldInReserve(either)

    // `rampfc`'s shape (1,122 of 2,000 with a year on a limit, measured): each base's counted years met both limits, each at
    // one figure (the essentials $41,600 and 85% $64,260 together; $38,000 and $53,975 for one), so its range is which of the
    // two was higher (pass 3c, the 3b verification's N3: "these limits change" was half false, the essentials never moved).
    const both = (lower: [number, number], essentials: [number, number], plan: [number, number]): RuleLimitBase => ({
      kind: 'both',
      limitLow: Math.min(lower[0], essentials[0]),
      limitHigh: Math.max(lower[1], essentials[1]),
      planLow: plan[0],
      planHigh: plan[1],
      lower: { low: lower[0], high: lower[1] },
      essentials: { low: essentials[0], high: essentials[1] },
    })
    const rampDeepest = {
      ...FC_FACTS.deepest!,
      ruleLiving: 64_260,
      planLiving: 75_600,
      futuresAtOrBelow: 963,
      futuresAtOrBelowBelowPlan: 963,
      limit: { couple: both([64_260, 64_260], [41_600, 41_600], [45_600, 75_600]), alone: both([53_975, 53_975], [38_000, 38_000], [41_000, 63_500]), lowerRatio: 0.85 },
    }
    const ramp = view(B_FC, runWith(headline(9), read({ ...FC_FACTS, yearOnLimitFutures: 1122, limitsMet: 'both', deepest: rampDeepest }, headline(9))))
    const RAMP =
      `${FC_ANY()} About 56 of 100 have a year cut as far as it can go. The lower limit is 85% of what your plan spends that year. A cut stops there or at your Essential lines, whichever is higher. That’s $41,600 to $64,260 a year for the two of you, $38,000 to $53,975 for one of you, depending on the year, plus medical costs.`
    expect(ramp.sharedRule?.caption).toBe(`${RAMP} ${FC_REACTS} ${POINTER}`)
    expect(ramp.facts![0]!.facts[1]!.text).toBe(`${RAMP} Which of the two is higher changes from year to year, so it shows as a range. ${CEILING}`)
    heldInReserve(ramp)
    // U11 round 1, C3 (adv-probability [3]'s household): the same switch where the plan's "See the kids" line, ending after
    // its 8th year (2026 + 8 = 2034), is all that moves its spending: the one step is named, never "from year to year".
    const kidsEnd = { ...B_FC, budget: B_FC.budget!.map((l) => (l.label === 'See the kids' ? { ...l, endYear: 8 } : l)) } as ScenarioDraft
    const rampEnds = view(kidsEnd, runWith(headline(9), read({ ...FC_FACTS, yearOnLimitFutures: 1122, limitsMet: 'both', deepest: rampDeepest }, headline(9))))
    // U11 round 2, P2: no subject for the step (an essential line's end flips it the other way, below).
    expect(rampEnds.facts![0]!.facts[1]!.text).toBe(`${RAMP} Which of the two is higher changes after 2034, when your “See the kids” line ends, so it shows as a range. ${CEILING}`)
    heldInReserve(rampEnds)
    // Its reserve holds the twin itself, at the reserve's four-digit year (a length check alone passes on longer forms).
    expect(rampEnds.facts![0]!.reserve.some((r) => r.facts[1]!.text.includes('Which of the two is higher changes after 2090, when your “See the kids” line ends, so it shows as a range.')), 'the twin in fact 2’s reserve').toBe(true)
    // U11 round 2, P2 (adv-probability [2]'s household): Floor and Ceiling at 40% below with the ESSENTIAL "Mortgage &
    // taxes" line ($18,000) ending after its 8th year. Through 2034 the essentials ($41,600) are the higher limit; from 2035
    // the lower limit ($24,960, 60% of $41,600, over $23,600 of essentials): the essentials stepped down, the lower limit
    // with them, and it flipped the other way. Each limit held one figure, as the engine read that run. The twin never says
    // the lower limit stepped down.
    const mortgageEnd = {
      ...B_FC,
      spendingStyle: { ...floorCeilingAtDefaults(), lowerShare: 0.4 },
      budget: B_FC.budget!.map((l) => (l.label === 'Mortgage & taxes' ? { ...l, endYear: 8 } : l)),
    } as ScenarioDraft
    const essDeepest = {
      ...rampDeepest,
      ruleLiving: 24_960,
      planLiving: 41_600,
      limit: { couple: both([24_960, 24_960], [41_600, 41_600], [41_600, 59_600]), alone: both([20_100, 20_100], [38_000, 38_000], [33_500, 51_500]), lowerRatio: 0.6 },
    }
    const essEnd = view(mortgageEnd, runWith(headline(9), read({ ...FC_FACTS, yearOnLimitFutures: 340, limitsMet: 'both', deepest: essDeepest }, headline(9))))
    const essFact2 = essEnd.facts![0]!.facts[1]!.text
    expect(essFact2).toContain(' Which of the two is higher changes after 2034, when your “Mortgage & taxes” line ends, so it shows as a range. ')
    expect(essFact2).not.toContain('The lower limit drops')
    heldInReserve(essEnd)
    // Two lines that end: each named with its year, in years' order, and no line credited with the flip.
    expect(slots.probabilityRuleLimitMovesEndsSwitch(['Travel', 'See the kids'], [2034, 2030])).toBe(
      'Which of the two is higher changes as your “Travel” and “See the kids” lines end, after 2030 and 2034, so it shows as a range.',
    )
    // The same lead where a limit's own dollars moved: only that limit is named; both moved, both.
    const movedFact = (couple: RuleLimitBase) =>
      view(B_FC, runWith(headline(9), read({ ...FC_FACTS, yearOnLimitFutures: 1122, limitsMet: 'both', deepest: { ...rampDeepest, limit: { ...rampDeepest.limit, couple } } }, headline(9)))).facts![0]!.facts[1]!.text
    expect(movedFact(both([60_000, 64_260], [41_600, 41_600], [45_600, 75_600])).endsWith(`In dollars the lower limit changes from year to year, so it shows as a range. ${CEILING}`)).toBe(true)
    expect(movedFact(both([64_260, 64_260], [40_000, 41_600], [45_600, 75_600])).endsWith(`Your Essential lines change from year to year, so they show as a range. ${CEILING}`)).toBe(true)
    expect(movedFact(both([60_000, 64_260], [40_000, 41_600], [45_600, 75_600])).endsWith(`In dollars these limits change from year to year, so they show as a range. ${CEILING}`)).toBe(true)

    // Its lower limit in every year with a moving plan (`mortgagefc`'s shape): "its lower limit" changes, so it shows as a range.
    const lowerMoves = (low: number, high: number, plan: [number, number]): RuleLimitBase => ({ kind: 'lower', limitLow: low, limitHigh: high, planLow: plan[0], planHigh: plan[1], lower: { low, high }, essentials: undefined })
    const mortgage = { ...FC_FACTS.deepest!, limit: { couple: lowerMoves(35_360, 50_660, [41_600, 59_600]), alone: lowerMoves(28_475, 43_775, [33_500, 51_500]), lowerRatio: 0.85 } }
    const m = view(B_FC, runWith(headline(9), read({ ...FC_FACTS, deepest: mortgage }, headline(9))))
    expect(m.facts![0]!.facts[1]!.text).toBe(
      'With Floor and Ceiling, about 85 of 100 futures have at least one year cut. About 56 of 100 have a year cut to the lower limit, 85% of what your plan spends that year. That’s $35,360 to $50,660 a year for the two of you, $28,475 to $43,775 for one of you, depending on the year, plus medical costs. In dollars the lower limit changes from year to year, so it shows as a range. The upper limit is 120% of what your plan spends. 85% and 120% are B9’s starting figures. Retirement expenses shows them as 15% below and 20% above. You can change them there, under Profile → Expenses.',
    )
    heldInReserve(m)

    // Guardrails where only the plan moves (an extras line that ends): its essentials are one figure, printed alone, and no
    // sentence says they change (the review's S1: the old words said so, falsely).
    const planMoves = { ...ESS_FACTS, deepest: { ...ESS_DEEPEST, limit: { couple: { ...lvl('essentials', 46_000, 66_000), planHigh: 78_000 }, alone: lvl('essentials', 42_000, 57_000), lowerRatio: undefined } } }
    const gb = view(DEV_SEEDS.budgetguardrails, runWith(headline(7, 'borderline'), read(planMoves, headline(9))))
    const PLAN_MOVES = 'With Guardrails, about 26 of 100 futures have a year at your Essential lines. That’s $46,000 a year for the two of you, $42,000 for one of you, plus medical costs.'
    expect(gb.sharedRule?.caption).toBe(`${PLAN_MOVES} ${REACTS} ${POINTER}`)
    expect(gb.facts![0]!.facts[1]!.paras[1]!.endsWith(`${PLAN_MOVES} A skipped raise for inflation can also bring a year to your Essential lines. So this count can be above the count of cuts.`)).toBe(true)
    expect(JSON.stringify(gb.facts![0]!.facts), 'its shown facts (the hidden reserve holds the range forms)').not.toContain('from year to year')
    heldInReserve(gb)
    // Its essentials move (a mortgage that ends): the range, and the sentence, in the plan's own word for them (plural for
    // a budget's, singular for a hold figure's).
    const essMoves = { ...ESS_FACTS, deepest: { ...ESS_DEEPEST, limit: { couple: { ...lvl('essentials', 46_000, 66_000), limitLow: 28_000, essentials: { low: 28_000, high: 46_000 } }, alone: lvl('essentials', 42_000, 57_000), lowerRatio: undefined } } }
    const gm = view(DEV_SEEDS.budgetguardrails, runWith(headline(7, 'borderline'), read(essMoves, headline(9))))
    expect(gm.sharedRule?.caption).toBe(
      `With Guardrails, about 26 of 100 futures have a year at your Essential lines. That’s $28,000 to $46,000 a year for the two of you, $42,000 for one of you, depending on the year, plus medical costs. ${REACTS} ${POINTER}`,
    )
    // In fact 2 the range sentence stays beside its range; the skip sentence follows it (C-W3).
    expect(gm.facts![0]!.facts[1]!.paras[1]!.endsWith('Your Essential lines change from year to year, so they show as a range. A skipped raise for inflation can also bring a year to your Essential lines. So this count can be above the count of cuts.')).toBe(true)
    heldInReserve(gm)
    const gh = view(G_PLAN, runWith(headline(7, 'borderline'), read(essMoves, headline(9))))
    expect(gh.facts![0]!.facts[1]!.paras[1]!.endsWith('The part of your spending that can’t be cut changes from year to year, so it shows as a range. A skipped raise for inflation can also bring a year to the part of your spending that can’t be cut. So this count can be above the count of cuts.')).toBe(true)

    // The same figures in both bases (a 100% survivor share): one pair (the review's F8).
    const same = view(B_FC, runWith(headline(9), read({ ...FC_FACTS, deepest: { ...FC_FACTS.deepest!, limit: { couple: lvl('lower', 66_300, 78_000), alone: lvl('lower', 66_300, 78_000), lowerRatio: 0.85 } } }, headline(9))))
    expect(same.sharedRule?.caption.startsWith(`${FC_ANY()} About 56 of 100 have a year cut to the lower limit, 85% of what your plan spends. That’s $66,300 instead of $78,000 for the two of you or one of you, plus medical costs.`)).toBe(true)

    // A household of one: its one base, "a year". (The hand-built run drops `retired`'s band fan, whose ages read two people.)
    const one = { ...FC_PLAN, people: [FC_PLAN.people[0]!] } as unknown as ScenarioDraft
    const oneRun = runWith(headline(9), read({ ...FC_FACTS, deepest: { ...FC_FACTS.deepest!, limit: { couple: FC_FACTS.deepest!.limit!.couple, alone: undefined, lowerRatio: 0.85 } } }, headline(9)))
    const single = view(one, { ...oneRun, distribution: { ...oneRun.distribution, bandFan: undefined } } as SimulationResult)
    expect(single.sharedRule?.caption.startsWith(`${FC_ANY()} About 56 of 100 have a year cut to the lower limit, 85% of what your plan spends. That’s $66,300 a year instead of $78,000.`)).toBe(true)
    heldInReserve(single)
  })

  it('pass 3b, the medical clause in the lower form and the tie (the review’s T1, T4): every dollar leaves the medical out, so it says so', () => {
    // `budgetguardrails` on Floor and Ceiling, its own engine run: $6,000 of out-of-pocket medical.
    const real = view(B_FC, realRun(B_FC))
    // Its 1-in-10 pick ran out (458 of 2,000, 22.9, about 23 of 100, re-measured 2026-12-24, cash’s own return on the 2027 figures (ledger v33)): the caption
    // leads with the run-out lead (the ran-out caption council), and the pinned form with its medical clause is fact 2's.
    expect(real.sharedRule?.caption).toMatch(/^About 23 of 100 futures run out of money with Floor and Ceiling\. After that, each one spends only what’s left of your income\. Floor and Ceiling reacts to the markets\. Its four facts are below/)
    expect(real.facts![0]!.facts[1]!.text).toMatch(/^With Floor and Ceiling, about \d+ of 100 futures have at least one year cut. About \d+ of 100 have a year cut to the lower limit, 85% of what your plan spends\. That’s \$50,660 instead of \$59,600 for the two of you, \$43,775 instead of \$51,500 for one of you, plus medical costs\./)
    // The tie on a plan with medical (hand-built: 73% of the couple's $78,000 less its $6,000 of medical, written as that
    // sum: the constants gate reads the figure typed out as the 415(c) limit).
    const med = { ...G_PLAN, health: { ...G_PLAN.health, oopMedicalAnnual: 6_000 } }
    const tie = { ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 1 }, deepest: { ...G_FACTS.deepest!, ratio: 0.729, ruleLiving: 52_488, planLiving: 78_000 - 6_000, futuresAtOrBelow: 337, futuresAtOrBelowBelowPlan: 337, alone: false } }
    expect(view(med, runWith(headline(7, 'borderline'), read(tie, headline(9)))).sharedRule?.caption.startsWith(
      'With Guardrails, about 17 of 100 futures run out of money or have a year at 73% or less of what your plan spends. That’s about $52,500 a year instead of about $72,000 for the two of you, plus medical costs.',
    )).toBe(true)
  })

  it('pass 3b, the review’s households on the real engine: a one-time car moves only the plan, so the essentials print and never “change”; every line essential prints no count of its lower limit; a plan where every future runs out never claims “in any year”', () => {
    const bg = DEV_SEEDS.budgetguardrails
    // `smallextras_car`: travel $3,000, gifts $2,000 and a $25,000 car in year 5 alone; the essentials $41,600 together and
    // $38,000 for one in every year (the budget's own essential lines: 18,000 + 4,800 + 9,600 + 4,800 + 4,400; held whole
    // 27,200 plus 75% of the 14,400 that steps down).
    const car = {
      ...bg,
      budget: [
        ...bg.budget!.map((l) => (l.category === 'travel' ? { ...l, annualAmountReal: 3_000 } : l.category === 'gifts' ? { ...l, annualAmountReal: 2_000 } : l)),
        { id: 'line-car', category: 'transportation', label: 'New car', annualAmountReal: 25_000, tier: 'discretionary', startYear: 5, endYear: 5 },
      ],
      annualSpendingReal: 41_600 + 5_000 + 6_000,
    } as ScenarioDraft
    const carRun = realRun(car)
    const carFact = view(car, carRun).facts![0]!.facts[1]!.text
    // Pass 3c: the figures are the counted years' (the 3b verification's N2), and no counted year fell in the car's year, so
    // each base's plan is one figure too: "instead of" ($46,600 planned together, $41,750 for one, in every counted year).
    // Since the run-out population council (2026-12-13) the 91 futures that run out rank first, so the 1-in-10 pick falls
    // to the car's year itself (2031), off any limit: $61,443 of $71,600, 86% (re-measured 2026-12-19 with medical growth).
    // The pinned figures are the reading's own, unprinted here.
    const met = (carRun.distribution.rule as SpendingRuleRead).limitsMet
    expect([met.couple?.limitLow, met.couple?.planLow, met.couple?.planHigh, met.alone?.limitLow, met.alone?.planLow, met.alone?.planHigh]).toEqual([41_600, 46_600, 46_600, 38_000, 41_750, 41_750])
    expect(carFact).toContain('at 86% or less of what your plan spends')
    expect(carFact).not.toContain('from year to year')
    // Every line essential, on Floor and Ceiling: nothing is cuttable, no future spends below the plan, and fact 2 counts no
    // year at its lower limit (the old count printed its bound events: "about 56 of 100 futures at its lower limit").
    const allEss = { ...bg, spendingStyle: floorCeilingAtDefaults(), budget: bg.budget!.map((l) => ({ ...l, tier: 'essentials' as const })) } as ScenarioDraft
    const ae = view(allEss, realRun(allEss)).facts![0]!.facts[1]!.text
    // Since the run-out population council (2026-12-13): 33 in 100 of its futures run out and none met a limit, so the
    // 1-in-10 pick ran out and fact 2 ends after its count (never "never spend below").
    expect(ae).toBe(`Fewer than 1 of 100 futures have a year cut as far as it can go. A cut stops at the lower limit or at your Essential lines, whichever is higher. ${CEILING}`)
    // The failing seed, every future out of money: the pick ran out, so no sentence says a future never spends below the
    // plan; the caption gives the run-outs (the council's routing), and nothing claims "in any year".
    const failing = DEV_SEEDS.failing
    for (const style of [guardrailsAtDefaults(), floorCeilingAtDefaults()]) {
      const d = { ...failing, spendingStyle: style, holdFigureReal: 0.6 * failing.annualSpendingReal! } as ScenarioDraft
      const run = realRun(d)
      const v = view(d, run)
      const name = style.style === 'guardrails' ? 'Guardrails' : 'Floor and Ceiling'
      const f = run.ruleSummary?.kind === 'read' ? run.ruleSummary.facts : undefined
      expect(f?.deepest, name).toEqual({ ranOut: true, limit: undefined })
      const all = runOutShare(f!.runOuts, f!.futures)
      expect(v.sharedRule?.caption.startsWith(slots.probabilityRuleFactRunOuts(all.words, all.plural, name)), name).toBe(true)
      expect(JSON.stringify([v.sharedRule?.caption, v.facts![0]!.facts.map((x) => x.text)]), name).not.toContain('never spend less than')
      expect(JSON.stringify([v.sharedRule, v.facts]), name).not.toContain('in any year')
    }
  })

  it('pass 3c, the 3b verification’s households on the real engine: a lower share of 0 cuts nothing, so nothing counts (R1, N1); a first-year line and a late-rising one print only what the counted years met (R2, N2)', () => {
    const bg = DEV_SEEDS.budgetguardrails
    const fc0 = (d: ScenarioDraft) => ({ ...d, spendingStyle: { ...floorCeilingAtDefaults(), lowerShare: 0 } }) as ScenarioDraft
    // A lower share of 0, no budget, a budget, every line essential: never "every future has a year cut".
    const p0 = fc0(DEV_SEEDS.floorceiling)
    const p0Run = realRun(p0)
    for (const [label, d, words] of [
      ['fc0', p0, 'the part of your spending that can’t be cut'],
      ['budfc0', fc0(bg), 'your Essential lines'],
      ['allessential_fc0', fc0({ ...bg, budget: bg.budget!.map((l) => ({ ...l, tier: 'essentials' as const })) } as ScenarioDraft), 'your Essential lines'],
    ] as const) {
      const run = d === p0 ? p0Run : realRun(d)
      expect(run.ruleSummary?.kind === 'read' ? run.ruleSummary.facts.yearOnLimitFutures : null, label).toBe(0)
      // Since the run-out population council (2026-12-13): at a lower share of 0 the rule never cuts, 12 to 33 in 100 of
      // these futures run out, so the 1-in-10 pick ran out and fact 2 ends after its count.
      expect(run.ruleSummary?.kind === 'read' ? run.ruleSummary.facts.deepest : null, label).toEqual({ ranOut: true, limit: undefined })
      expect(view(d, run).facts![0]!.facts[1]!.text, label).toBe(
        `Fewer than 1 of 100 futures have a year cut as far as it can go. A cut stops at the lower limit or at ${words}, whichever is higher. The upper limit is 120% of what your plan spends. 100% and 120% are your plan’s own figures. Retirement expenses shows them as 0% below and 20% above. You can change them there, under Profile → Expenses.`,
      )
    }
    // Its pair lead beside a Guardrails what-if: none at its lowest (3b: "every future").
    const g = { ...p0, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft
    const gRun = realRun(g)
    const pair = view(p0, p0Run, { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView({ kind: 'headline', headline: gRun.headline }, { kind: 'headline', headline: gRun.headline }, headlineExtras(gRun)) } })
    expect(ruleRow(pair.halves.compared)!.notes[0]!.startsWith('With Floor and Ceiling, fewer than 1 of 100 futures have a year at its lowest spending.')).toBe(true)
    // `car0_fc`: a $25,000 car in the first rule year, where the rule opens at the plan. Every counted year met $50,660 of
    // $59,600 together and $43,775 of $51,500 for one (85% of the budget's $59,600 and of one person's $51,500), so one
    // figure each; 3b printed the car year's $71,910 and a "changes from year to year" sentence.
    const car0 = { ...B_FC, budget: [...bg.budget!, { id: 'line-car', category: 'transportation', label: 'New car', annualAmountReal: 25_000, tier: 'discretionary', startYear: 0, endYear: 0 }], annualSpendingReal: 65_600 + 25_000 } as ScenarioDraft
    const c = view(car0, realRun(car0))
    // Its 1-in-10 pick ran out (524 of 2,000 run out, re-measured 2026-12-24, cash’s own return on the 2027 figures (ledger v33)): the caption leads with the run-out lead, the pinned form is fact 2's.
    expect(c.sharedRule?.caption.startsWith('About 26 of 100 futures run out of money with Floor and Ceiling. After that, each one spends only what’s left of your income')).toBe(true)
    expect(c.facts![0]!.facts[1]!.text).toMatch(/^With Floor and Ceiling, about \d+ of 100 futures have at least one year cut. About \d+ of 100 have a year cut to the lower limit, 85% of what your plan spends\. That’s \$50,660 instead of \$59,600 for the two of you, \$43,775 instead of \$51,500 for one of you, plus medical costs\./)
    expect(c.facts![0]!.facts[1]!.text).not.toContain('from year to year')
    // `rated_fc`: food rising at 6% a year. Its essentials bind only in late years no counted couple year reaches, so the
    // caption names the lower limit alone (3b: "or to your Essential lines, whichever is higher"), its range the counted years'.
    const rated = { ...B_FC, budget: bg.budget!.map((l) => (l.category === 'food' ? { ...l, growthRate: 0.06 } : l.category === 'travel' ? { ...l, growthRate: 0 } : l)) } as ScenarioDraft
    const r = view(rated, realRun(rated))
    // The same: its pick ran out (593 of 2,000, 29.65, about 30 of 100, re-measured 2026-12-24, cash’s own return on the 2027 figures (ledger v33); 588 while cash grew as bonds), so the caption is the run-out lead and the pinned form fact 2's. The low end
    // is 2027's, by hand: $59,600 + $12,000 × (1 ÷ 1.0241 − 1) + $9,600 × (1.06 ÷ 1.0241 − 1) = $59,654.14, × 85% = $50,706;
    // for one, $51,500 and 75% of those two steps = $51,540.60, × 85% = $43,810.
    expect(r.sharedRule?.caption.startsWith('About 30 of 100 futures run out of money with Floor and Ceiling. After that, each one spends only what’s left of your income')).toBe(true)
    expect(r.facts![0]!.facts[1]!.text).toMatch(/^With Floor and Ceiling, about \d+ of 100 futures have at least one year cut. About \d+ of 100 have a year cut to the lower limit, 85% of what your plan spends that year\. That’s \$50,706 to \$[\d,]+ a year for the two of you, \$43,810 to \$[\d,]+ for one of you, depending on the year, plus medical costs\./)
    expect(r.facts![0]!.facts[1]!.text).toContain('In dollars the lower limit changes from year to year, so it shows as a range.')
    heldInReserve(c)
    heldInReserve(r)
  })

  it('pass 3, a tie off a limit (the review’s blocker 4; pass 3b’s base, the six-lens review’s S4): where the futures at or below the level do not read as 1 in 10, their measured count, the representative’s base said beside its dollars for a couple, the two of you as well as one of you; untied, the percentile stands; the pair law’s twin never says “With Guardrails,” twice', () => {
    // `floorceiling`'s household on Guardrails with the skip off (a regression pin, on that variant's own run: 337 of 2,000
    // at or below 72.9%, 162 of them tied, 123 of those in a couple's year, so the representative is the couple's: year 4,
    // $56,862 of $78,000). 337 → about 17 of 100, where the nearest rank, 200, is about 10 of 100.
    const tieDeepest: RuleDeepestLevel = { ...(G_FACTS.deepest as RuleDeepestLevel), ratio: 0.729, year: 4, ruleLiving: 56_862, planLiving: 78_000, futuresAtOrBelow: 337, futuresAtOrBelowBelowPlan: 337, alone: false }
    const tie = { ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 1 }, deepest: tieDeepest }
    const TIE = 'about 17 of 100 futures run out of money or have a year at 73% or less of what your plan spends. That’s about $56,900 a year instead of about $78,000 for the two of you.'
    const t = view(G_PLAN, runWith(headline(7, 'borderline'), read(tie, headline(9))))
    expect(t.sharedRule?.caption).toBe(`With Guardrails, ${TIE} ${REACTS} ${POINTER}`)
    expect(t.sharedRule?.caption).not.toMatch(/\b1 of 10\b/)
    heldInReserve(t)
    // A representative in one person's year (hand-built: 73% of the $57,500 one of them spends): "for one of you".
    const aloneTie = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...tie, deepest: { ...tieDeepest, ruleLiving: 41_918, planLiving: 57_500, alone: true } }, headline(9))))
    expect(aloneTie.sharedRule?.caption.endsWith(`That’s about $41,900 a year instead of about $57,500 for one of you. ${REACTS} ${POINTER}`)).toBe(true)
    // 204 at or below reads about 10 of 100, as the rank does: the percentile as ruled, its dollars' base beside them (pass 4).
    const untied = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...tie, deepest: { ...tieDeepest, futuresAtOrBelow: 204, futuresAtOrBelowBelowPlan: 204 } }, headline(9))))
    expect(untied.sharedRule?.caption.startsWith('With Guardrails, 1 of 10 futures runs out of money or has a year at 73% or less of what your plan spends. That’s about $56,900 a year instead of about $78,000 for the two of you.')).toBe(true)
    // The pair law: Guardrails' count of its cuts, then the tie's count with no second "With Guardrails,".
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const pair = view(G_PLAN, runWith(headline(7, 'borderline'), read(tie, headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    const cmp = ruleRow(pair.halves.compared)!
    expect(cmp.notes[0]).toBe(`With Guardrails, about 27 of 100 futures have at least one cut, not counting skipped raises for inflation. ${TIE.charAt(0).toUpperCase()}${TIE.slice(1)} ${REACTS} ${POINTER}`)
    expect(Math.max(...cmp.rule!.captionReserve.map((r) => r.length))).toBeGreaterThanOrEqual(cmp.notes[0]!.length)
  })

  it('pass 3, the pair law beside a pinned Guardrails: its count of every cut, then the futures with a year at its essentials, never “With Guardrails,” twice', () => {
    const B = DEV_SEEDS.budgetguardrails
    // `dateguardrails`' measured counts at its rule date (a regression pin): 7,597 of 16,000 futures with a cut, 7,144 outside
    // the after-death window.
    const facts = { ...ESS_FACTS, cutFutures: 7144, anyCutFutures: 7597 }
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const v = view(B, runWith(headline(7, 'borderline'), read(facts, headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    const caption = ruleRow(v.halves.compared)!.notes[0]!
    expect(caption).toBe(
      `With Guardrails, about 47 of 100 futures have at least one cut, not counting skipped raises for inflation. About 26 of 100 futures have a year at your Essential lines. That’s $46,000 instead of $66,000 for the two of you, $42,000 instead of $57,000 for one of you, plus medical costs. ${REACTS} ${POINTER}`,
    )
    expect(caption.match(/With Guardrails,/g)).toHaveLength(1)
    expect(Math.max(...ruleRow(v.halves.compared)!.rule!.captionReserve.map((r) => r.length))).toBeGreaterThanOrEqual(caption.length)
  })

  it('pass 3, the difference cell’s typical-spending sentence: its direction said (the review’s M3), and its reserve as wide as its widest true form (M1)', () => {
    // Guardrails at 99.6% (just under 100%) beside Floor and Ceiling at 100.4% (just over): the widest shares it can print.
    const g = { ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 0.996 } }
    const f = { ...FC_FACTS, drift: { ...FC_FACTS.drift!, age: 90, ratio: 1.004 } }
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(f, headline(9)) }
    const v = view(G_PLAN, runWith(headline(7, 'borderline'), read(g, headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    // Each side's count of the futures read then whose money had already run out, as fact 1 says it (the year after a
    // run-out's U6, R7: Floor and Ceiling's 7 of 2,000, fewer than 1 of 100; Guardrails' 24, 1.2 → about 1 of 100), in
    // place of pass 3's "counts at what it last spent", false since U4.
    expect(v.metrics.difference!.endsWith(
      'When Alex is 90, the middle future spends just over 100% of what its side spends with Floor and Ceiling, and just under 100% with Guardrails.' + DRIFT_PAIR_RAN,
    )).toBe(true)
    expect(v.metrics.difference).not.toMatch(/last spent|true share/)
    expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
    // The reserve holds the sentence at its widest true words, the longer rule name in both seats, "just under 100%" in
    // both shares (the review's T6: a length check alone let the reserve fall back to "99%", the very bug M1 fixed), and both
    // sides' counts at the widest part words a share under half prints ("fewer than 1 of 100").
    expect(v.metrics.differenceReserve).toContain(
      slots.probabilityRuleDriftPair('when Alex is 90', 'Floor and Ceiling', 'just under 100%', 'Floor and Ceiling', 'just under 100%', 'fewer than 1 of 100', 'fewer than 1 of 100', true),
    )
    // A side with none run out by then is left out of the count; with neither, no second sentence.
    const none = (fRan: number, gRan: number) => {
      const fx = { ...headlineExtras(G_RUN), rule: read({ ...f, drift: { ...f.drift!, ranOutBy: fRan } }, headline(9)) }
      return view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...g, drift: { ...g.drift!, ranOutBy: gRan } }, headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fx) } }).metrics.difference!
    }
    expect(none(0, 24).endsWith('with Guardrails. In about 1 of 100 futures with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.')).toBe(true)
    expect(none(0, 0).endsWith('and just under 100% with Guardrails.')).toBe(true)
  })

  it('U11 round 1, C2: beside the tabs, the words point at a half that reads your plan, by a name that half’s picker bears out, or, where neither half does, say what shows it; a price stands whichever half reads it', () => {
    // adv-probability [2]'s state: Guardrails on the plan, a kept "Try F&C" (Floor and Ceiling) on the right, a new what-if
    // that keeps pace with inflation on the left. No half, row or facts group reads Guardrails.
    const kept = [styleLever('floor-and-ceiling')]
    const plan = { ...G_PLAN, keptWhatIfs: [{ id: 'fc', name: 'Try F&C', levers: kept }] as unknown as NonNullable<ScenarioDraft['keptWhatIfs']> }
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const right: ProbabilityInput['compared'] = { pick: 'kept:fc', bundle: kept, view: readyView(G_READING, G_READING, fcExtras) }
    const halves: Readonly<Record<'right' | 'left' | 'none', Partial<ProbabilityInput>>> = {
      right: {},
      // The left half's empty bundle reads your plan beside that kept what-if, under a picker that says "New what-if".
      left: { whatIf: { pick: 'new', bundle: [], view: null }, compared: right },
      none: { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(G_READING, G_READING, headlineExtras(G_RUN)) }, compared: right },
    }
    const at = (half: keyof typeof halves, rule: SpendingRuleSummary) => view(plan, runWith(headline(7, 'borderline'), rule), halves[half]).intro
    expect(view(plan, G_RUN, halves.none).halves.compared.title, '[setup] the kept what-if on the right').toBe('Try F&C')
    const lower = read(G_FACTS, headline(4, 'off-track'))
    expect(at('right', lower).where?.here).toBe('What Guardrails does to spending is under your plan’s ring.')
    expect(at('left', lower).where).toEqual({
      here: 'What Guardrails does to spending is under the ring that shows your plan.',
      elsewhere: 'What Guardrails does to spending is on Probability.',
    })
    expect(at('none', lower).where).toEqual({
      here: 'To see what Guardrails does to spending, choose Your plan on the right.',
      elsewhere: 'To see what Guardrails does to spending, choose Your plan on Probability.',
    })
    const unread: SpendingRuleSummary = { kind: 'unread', style: 'guardrails', reason: 'x' }
    expect(at('right', unread).where?.here).toBe('Why is under your plan’s ring.')
    expect(at('left', unread).where).toEqual({ here: 'Why is under the ring that shows your plan.', elsewhere: 'Probability says why.' })
    expect(at('none', unread).where).toEqual({
      here: 'To see why Guardrails isn’t worked out, choose Your plan on the right.',
      elsewhere: 'To see why Guardrails isn’t worked out, choose Your plan on Probability.',
    })
    for (const half of ['right', 'left', 'none'] as const) {
      const priced = at(half, read(G_FACTS, headline(9)))
      expect([priced.lead, priced.price, priced.where], half).toEqual([gView.intro.lead, gView.intro.price, undefined])
    }
  })

  it('the year after a run-out’s U6 (U11 round 1’s C1 re-keyed): the cell drops its typical-spending sentence where HALF or more of either side’s futures read at that age had already run out (fact 1 prints no share there), keeps it with each side’s count below half, and keeps its reserve', () => {
    // Hand counts, each against its own side's `living` (the futures the median is over): Guardrails reads 1,157 at Alex's
    // 90, so 578 run out (1,156 < 1,157, under half) prints and 579 (1,158 >= 1,157) drops; Floor and Ceiling here reads
    // 1,300, so 649 (1,298 < 1,300) prints and 650 (exactly half) drops. 116 and 130, past the old 1 in 10, now print.
    const SHARES = 'When Alex is 90, the middle future spends 100% of what its side spends with Floor and Ceiling, and 85% with Guardrails.'
    const cell = (gRanOut: number, fRanOut: number) => {
      const g = { ...G_FACTS, drift: { ...G_FACTS.drift!, ranOutBy: gRanOut } }
      const f = { ...FC_FACTS, drift: { ...FC_FACTS.drift!, living: 1300, ranOutBy: fRanOut } }
      const fcExtras = { ...headlineExtras(G_RUN), rule: read(f, headline(9)) }
      return view(G_PLAN, runWith(headline(7, 'borderline'), read(g, headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } }).metrics
    }
    // 116 of 2,000 (5.8 → about 6) and 130 (6.5 → about 7, the integer rounding's half up).
    const oldKey = cell(116, 130)
    expect(oldKey.difference!.endsWith(`${SHARES} In about 7 of 100 futures with Floor and Ceiling and about 6 of 100 with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.`), 'past 1 in 10, under half: it prints, with both counts').toBe(true)
    // 578 of 2,000 (28.9 → about 29) and 649 (32.45 → about 32).
    const under = cell(578, 649)
    const RAN = ' In about 32 of 100 futures with Floor and Ceiling and about 29 of 100 with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.'
    expect(under.difference!.endsWith(`${SHARES}${RAN}`), 'both under half: the sentence prints').toBe(true)
    const gAt = cell(579, 649)
    const fAt = cell(578, 650)
    for (const [label, m] of [['Guardrails at half', gAt], ['Floor and Ceiling at exactly half', fAt]] as const) {
      expect(m.difference, `${label}: the cell still prints its counts`).toBeTruthy()
      expect(m.difference, `${label}: no typical-spending sentence`).not.toContain('the middle future spends')
      expect(`${m.difference} ${SHARES}${RAN}`, `${label}: the rest of the cell is as before`).toBe(under.difference)
      expect(m.differenceReserve, `${label}: the reserve is kept, so the frame never moves`).toBe(under.differenceReserve)
    }
  })

  it('the year after a run-out’s U6: fact 3’s figure on hand-built blocks — each base present prints its figure beside what the plan has, its population named, and in how many of its years the plan without the rule is out of money too; a base absent prints nothing (never $0), no block prints the count alone, a base whose years left nothing says how many futures have one, and a household of one prints one base with no base words; every form inside its reserve', () => {
    const f3 = (block: SpendingRuleFacts['afterRunOut'] | null, draft: ScenarioDraft = G_PLAN) => {
      const facts: SpendingRuleFacts = { ...G_FACTS }
      // null: no block at all (the key absent, as the engine leaves it).
      if (block === null) delete (facts as { afterRunOut?: unknown }).afterRunOut
      else (facts as { afterRunOut?: unknown }).afterRunOut = block
      // A household of one's hand-built run drops `retired`'s band fan, whose ages read two people (as pass 5's arm does).
      const run = runWith(headline(7, 'borderline'), read(facts, headline(9)))
      const g = view(draft, draft.people.length > 1 ? run : ({ ...run, distribution: { ...run.distribution, bandFan: undefined } } as SimulationResult)).facts![0]!
      expect(Math.max(...g.reserve.map((r) => said(r.facts[2]!).length)), 'fact 3 inside its reserve').toBeGreaterThanOrEqual(said(g.facts[2]!).length)
      return said(g.facts[2]!)
    }
    const COUNT = 'About 9 of 100 futures run out of money with Guardrails: fewer than 1 of 100 before its cuts stop, about 9 of 100 after. So about 91 of 100 last: the heading’s 9 of 10.'
    const C_ROWS = G_ROWS.map((r) => r.split(' | ')[0]!.replace(' (A future can be in both columns)', ''))
    const A_ROWS = G_ROWS.map((r) => `${r.split(': ')[0]!.replace(' (A future can be in both columns)', '')}: ${r.split(' | ')[1]!}`)
    const table = (heads: string, rows: readonly string[], head = `${AFTER_HEAD} ${UNDER()}`) => `${COUNT} ${head} ${AFTER_TABLE(heads, rows)} ${G_LOST_SAVED}`
    const [C_HEAD, A_HEAD] = BOTH_BASES.split(' | ') as [string, string]
    const both = G_FACTS.afterRunOut!
    // Both bases, the two of you first; the 2-future base named "fewer than 1 of 100" (the U5 record's must-not e).
    expect(f3(both)).toBe(table(BOTH_BASES, [...G_ROWS, OUT_TOO('Guardrails')]))
    // Each base empty in turn: that base prints nothing, never "$0" (insight 176).
    expect(f3({ alone: both.alone! })).toBe(table(A_HEAD, [...A_ROWS, OUT_TOO('Guardrails', 'every one')]))
    expect(f3({ couple: both.couple! })).toBe(table(C_HEAD, [...C_ROWS, OUT_TOO('Guardrails', 'every one')]))
    // Each base's own share where they differ: 2 of 7 (28.6 → about 29 of 100) beside every one of 647; 3 of 647 (0.46:
    // fewer than 1 of 100); 646 of 647 (99.8: more than 99 of 100); none beside some, "fewer than 1" (R14); none in either, no row.
    const outIn = (couple: number, alone: number) => f3({ couple: { ...both.couple!, yearsEnteredOut: couple }, alone: { ...both.alone!, yearsEnteredOut: alone } })
    expect(outIn(2, 647)).toBe(table(BOTH_BASES, [...G_ROWS, OUT_TOO('Guardrails', 'about 29 in 100 | every one')]))
    expect(outIn(0, 3)).toBe(table(BOTH_BASES, [...G_ROWS, OUT_TOO('Guardrails', 'fewer than 1 in 100 | fewer than 1 in 100')]))
    expect(outIn(7, 646)).toBe(table(BOTH_BASES, [...G_ROWS, OUT_TOO('Guardrails', 'every one | more than 99 in 100')]))
    expect(outIn(0, 0)).toBe(table(BOTH_BASES, G_ROWS))
    // The medical card: blank, the figure still has any medical to pay (above); typed or answered $0, the opening names it.
    const card = (oopMedicalAnnual: number) => f3(both, { ...G_PLAN, health: { ...G_PLAN.health, oopMedicalAnnual } } as ScenarioDraft)
    expect(card(6_000)).toContain(`${COUNT} ${AFTER_HEAD} At least half of the years after that spend`)
    expect(card(0)).toContain(`${COUNT} ${AFTER_HEAD} At least half of the years after that spend`)
    // No block (every run-out ended in its run-out year): the count alone, with no head and no stopgap.
    expect(f3(null)).toBe(`${COUNT} ${G_LOST_SAVED}`)
    for (const t of [f3(both), f3({ alone: both.alone! }), f3(null)]) expect(t).not.toMatch(/\$0\b|other income pays|last spent|true share/)
    // Years that left nothing for living: the FUTURES with at least one, over every future, then the share of that base's
    // years behind them: 1,577 of 2,000 (78.85 → about 79 of 100) and 2,731 of 31,743 (8.6 → about 9 of 100), the reviewer's
    // household, where "about 9 in 100 of those years" alone read as covered.
    const nothing = { ...both.couple!, futures: 1_962, years: 31_743, yearsWithNothing: 2_731, futuresWithNothing: 1_577, yearsEnteredOut: 31_743 }
    expect(f3({ couple: nothing, alone: both.alone! })).toBe(
      table(BOTH_BASES, [
        ...G_ROWS.slice(0, 3),
        'Futures with a year like this (A future can be in both columns): about 98 of 100 | about 7 of 100',
        'Futures with a year of nothing to spend: about 79 of 100 | fewer than 1 of 100',
        OUT_TOO('Guardrails'),
      ]),
    )
    expect(f3({ couple: { ...both.couple!, yearsWithNothing: 1, futuresWithNothing: 1, yearsEnteredOut: 2 } })).toContain(
      `Futures with a year of nothing to spend: fewer than 1 of 100; ${OUT_TOO('Guardrails', 'about 29 in 100')}`,
    )
    // Every year nothing: the median is nothing at the cent, said in words, never "about $0".
    expect(f3({ couple: { ...both.couple!, livingPaid: 0, yearsWithNothing: 7, futuresWithNothing: 2 } })).toBe(
      table(C_HEAD, [
        'Half of those years spend: nothing (at least half of them)',
        ...C_ROWS.slice(1),
        'Futures with a year of nothing to spend: fewer than 1 of 100',
        OUT_TOO('Guardrails', 'every one'),
      ], `${AFTER_HEAD} At least half of the years after that spend nothing.`),
    )
    // One base typically left nothing beside one under its essentials: each said by name, the harsher never as the milder.
    expect(f3({ couple: both.couple!, alone: { ...both.alone!, livingPaid: 0, yearsWithNothing: 400, futuresWithNothing: 90 } })).toContain(
      `${AFTER_HEAD} For the two of you, half of those years spend less than ${HOLD}. For one of you, at least half of those years spend nothing. The years`,
    )
    // A median under $50 that is not nothing: its whole dollars.
    expect(f3({ couple: { ...both.couple!, livingPaid: 31.4, yearsWithNothing: 3, futuresWithNothing: 1 } })).toContain('spend: ~$31 or less')
    // A household of one: its years sit in the first base (the parent plan's R9 convention), its column "For you".
    const single = { ...G_PLAN, people: [G_PLAN.people[0]!] } as unknown as ScenarioDraft
    const one = f3({ couple: both.couple! }, single)
    expect(one).toContain(`${AFTER_HEAD} ${UNDER()} ${AFTER_TABLE('For you', [...C_ROWS, OUT_TOO('Guardrails', 'every one')])}`)
    expect(one).not.toMatch(/both living|on your own/)
  })

  it('council E’s Q1: the promise’s figure and range forms end on what a year after a run-out typically spends, fact 3’s own figure: one of you on your own where the block holds it, else its one base; nothing in words; no block, no sentence; the words with no dollars never; inside the reserve', () => {
    const promise = (block: SpendingRuleFacts['afterRunOut'] | null, more: Partial<SpendingRuleFacts> = {}, draft: ScenarioDraft = G_PLAN) => {
      const facts: SpendingRuleFacts = { ...G_FACTS, survivorEssentials: { low: 35_100, high: 35_100 }, ...more }
      if (block === null) delete (facts as { afterRunOut?: unknown }).afterRunOut
      else (facts as { afterRunOut?: unknown }).afterRunOut = block
      const run = runWith(headline(7, 'borderline'), read(facts, headline(9)))
      const g = view(draft, draft.people.length > 1 ? run : ({ ...run, distribution: { ...run.distribution, bandFan: undefined } } as SimulationResult)).facts![0]!
      expect(Math.max(...g.reserve.map((r) => r.intro.length)), 'the promise inside its reserve').toBeGreaterThanOrEqual(g.intro!.length)
      return { intro: g.intro!, fact3: said(g.facts[2]!) }
    }
    const FIGURE = 'Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $46,800 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $35,100. Your money can still run out.'
    const both = G_FACTS.afterRunOut!
    // One of you on your own, where the block holds it: $11,435.72 on fact 3's $100 grain, the figure fact 3 prints.
    const alone = promise(both)
    expect(alone.intro).toBe(`${FIGURE} Then, once one of you is on your own, half the years spend about $11,400 or less.`)
    expect(alone.fact3).toContain('~$21,100 or less | ~$11,400 or less')
    // Only the two of you: that base ($21,084.64), said so.
    expect(promise({ couple: both.couple! }).intro).toBe(`${FIGURE} Then, while you are both living, half the years spend about $21,100 or less.`)
    // A year that typically leaves nothing for living, in words, never "$0".
    expect(promise({ alone: { ...both.alone!, livingPaid: 0, yearsWithNothing: 647, futuresWithNothing: 140 } }).intro).toBe(
      `${FIGURE} Then, once one of you is on your own, at least half the years have nothing to spend.`,
    )
    // No block (no future has a year after its run-out): the promise as it was.
    expect(promise(null).intro).toBe(FIGURE)
    // The range form takes it too; the words with no dollars never do.
    const range = promise(both, { coupleEssentials: { low: 28_000, high: 41_600 } }, DEV_SEEDS.budgetguardrails).intro
    expect(range).toContain('$28,000 to $41,600 a year')
    expect(range).toMatch(/Your money can still run out\. Then, once one of you is on your own, half the years spend about \$11,400 or less\.$/)
    expect(promise(both, { coupleEssentials: undefined }).intro).toBe('Guardrails never cuts your spending below the part of your spending that can’t be cut. Your money can still run out.')
    // A household of one: its years sit in the first base, with no base words.
    const single = { ...G_PLAN, people: [G_PLAN.people[0]!] } as unknown as ScenarioDraft
    expect(promise({ couple: both.couple! }, { survivorEssentials: undefined }, single).intro).toMatch(/Your money can still run out\. Then, half the years spend about \$21,100 or less\.$/)
  })

  it('the U8 walk’s panel, [2], [6], [10], [18]: fact 3 says a base’s typical spending is under those years’ own essentials (the after-run-out review: never the whole run’s span), only where what prints is under their lowest; silent at or over it and at $0; a range where they move; the hold’s words past its medical; inside its reserve', () => {
    const B = DEV_SEEDS.budgetguardrails
    /** `essentials`: the base's own years', lowest and highest; `run`: the whole run's spans, which R9's line reads. */
    const f3 = (paid: number, essentials: readonly [number, number], draft: ScenarioDraft = B, run: Partial<SpendingRuleFacts> = {}) => {
      const alone = { ...G_FACTS.afterRunOut!.alone!, livingPaid: paid, essentialsLow: essentials[0], essentialsHigh: essentials[1] }
      const facts = { ...G_FACTS, coupleEssentials: { low: 41_600, high: 41_600 }, survivorEssentials: { low: 38_000, high: 38_000 }, afterRunOut: { alone }, ...run } as SpendingRuleFacts
      const g = view(draft, runWith(headline(7, 'borderline'), read(facts, headline(9)))).facts![0]!
      expect(Math.max(...g.reserve.map((r) => said(r.facts[2]!).length)), 'inside its reserve').toBeGreaterThanOrEqual(said(g.facts[2]!).length)
      return said(g.facts[2]!)
    }
    const LINES = 'your Essential lines'
    /** The row that sets the essentials beside the figure, and the sentence over the table that says which is less. */
    const shows = (words: string, paid: string, essentials: string, name = 'Your Essential lines') => {
      expect(words).toContain(`Half of those years spend: ${paid}; ${name}: ${essentials}; Spending your plan sets: `)
      return words
    }
    const silent = (words: string, paid: string) => {
      expect(words).toContain(`Half of those years spend: ${paid}; Spending your plan sets: `)
      expect(words).not.toContain('spend less than')
    }
    const one = [38_000, 38_000] as const
    // One of you's figure beside one of you's essentials, never the couple's $41,600.
    expect(shows(f3(11_661.79, one), '~$11,700 or less', '$38,000')).toContain(UNDER(LINES))
    // $37,949 prints "~$37,900", under $38,000; $37,951 prints "~$38,000", which is not: nothing is said.
    expect(shows(f3(37_949, one), '~$37,900 or less', '$38,000')).toContain(UNDER(LINES))
    silent(f3(37_951, one), '~$38,000 or less')
    silent(f3(45_000, one), '~$45,000 or less')
    // The printed grain alone is under them ($38,049 prints "~$38,000", under $38,020): the row stands, and no sentence claims
    // that half of the years are.
    expect(shows(f3(38_049, [38_020, 38_020]), '~$38,000 or less', '$38,020')).not.toContain('spend less than')
    // Essentials of $0: nothing to be under, and the years that leave nothing say so.
    const zero = f3(0, [0, 0])
    silent(zero, 'nothing (at least half of them)')
    expect(zero).toContain('At least half of the years after that spend nothing.')
    // Essentials that move with the year: both ends, and only where the figure is under the lowest of them.
    expect(shows(f3(11_661.79, [20_000, 38_000]), '~$11,700 or less', '$20,000 to $38,000, depending on the year')).toContain(UNDER(LINES))
    silent(f3(25_000, [20_000, 38_000]), '~$25,000 or less')
    // A mortgage that ended before any run-out: the run's essentials go from $20,000 to $38,000, those years' are $20,000 in
    // every one, so no range prints. And a care line that starts late: the run's lowest is $38,000, those years' $66,000, so
    // a figure of $45,000 is under them, and says so.
    shows(f3(11_661.79, [20_000, 20_000], B, { survivorEssentials: { low: 20_000, high: 38_000 } }), '~$11,700 or less', '$20,000')
    expect(shows(f3(45_000, [66_000, 66_000], B, { survivorEssentials: { low: 38_000, high: 66_000 } }), '~$45,000 or less', '$66,000')).toContain(UNDER(LINES))
    // Two bases, one of them under: the sentence says whose years, and the row gives both.
    const mixed = { ...G_FACTS, afterRunOut: { couple: { ...G_FACTS.afterRunOut!.couple!, livingPaid: 50_000 }, alone: G_FACTS.afterRunOut!.alone! } } as SpendingRuleFacts
    const mixedSaid = said(view(G_PLAN, runWith(headline(7, 'borderline'), read(mixed, headline(9)))).facts![0]!.facts[2]!)
    expect(mixedSaid).toContain(`${AFTER_HEAD} For one of you, half of those years spend less than ${HOLD}. The years`)
    expect(mixedSaid).toContain('The part of your spending that can’t be cut: $46,800 | $35,100; ')
    // No budget, medical held: the hold's own words, its figure less the medical, as R9's line says it.
    const medical = { ...G_PLAN, health: { ...G_PLAN.health, oopMedicalAnnual: 6_000 } } as ScenarioDraft
    expect(shows(f3(11_661.79, [29_100, 29_100], medical), '~$11,700 or less', '$29,100', 'The part of your spending that can’t be cut (Medical costs left out)')).toContain(`${UNDER()} Medical costs are left out of both.`)
  })

  it('the after-run-out review: facts 1 and 4, the caption and the two sides’ typical spending name the person whose age the engine read (the younger of a couple), by their own name, “your spouse” where the second has none; with no such year, a couple reads “the younger of you”; the reserves hold either name', () => {
    const at = (facts: SpendingRuleFacts, person: 0 | 1): SpendingRuleFacts => ({ ...facts, drift: { ...facts.drift!, person } })
    const g = view(G_PLAN, runWith(headline(7, 'borderline'), read(at(G_FACTS, 1), headline(9))))
    expect(g.sharedRule!.caption).toBe(`With Guardrails, the middle future spends 85% of what your plan spends when Sam is 90. ${REACTS} ${POINTER}`)
    expect(g.facts![0]!.facts[0]!.text.startsWith('When Sam is 90, the middle future spends 85% of what your plan spends that year.')).toBe(true)
    const fc = view(FC_PLAN, runWith(headline(9), read(at(FC_FACTS, 1), headline(9))))
    expect(fc.facts![0]!.facts[3]!.text.startsWith('When Sam is 90 and one of you is on your own, the middle future spends 100% of what your plan has for one person.')).toBe(true)
    // A second person left unnamed; a first left unnamed is "you".
    const unnamed = (i: number) => ({ ...G_PLAN, people: G_PLAN.people.map((p, k) => (k === i ? { ...p, name: '' } : p)) }) as unknown as ScenarioDraft
    const fact1 = (draft: ScenarioDraft, facts: SpendingRuleFacts) => {
      const group = view(draft, runWith(headline(7, 'borderline'), read(facts, headline(9)))).facts![0]!
      expect(Math.max(...group.reserve.map((r) => r.facts[0]!.text.length)), 'fact 1 inside its reserve').toBeGreaterThanOrEqual(group.facts[0]!.text.length)
      return group.facts[0]!.text
    }
    expect(fact1(unnamed(1), at(G_FACTS, 1)).startsWith('When your spouse is 90, the middle future')).toBe(true)
    expect(fact1(unnamed(0), at(G_FACTS, 0)).startsWith('When you are 90, the middle future')).toBe(true)
    // The two halves name the one person both were read at.
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(at(FC_FACTS, 1), headline(9)) }
    const pair = view(G_PLAN, runWith(headline(7, 'borderline'), read(at(G_FACTS, 1), headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(pair.metrics.difference).toContain('When Sam is 90, the middle future spends 100% of what its side spends with Floor and Ceiling, and 85% with Guardrails.')
    expect(pair.metrics.differenceReserve.length).toBeGreaterThanOrEqual(pair.metrics.difference!.length)
    // No such year inside the run: fact 1 and fact 4 say so of the younger of the two; a household of one, of its own age.
    const none = 'No figure. B9 looks at the younger one’s ages 80, 85 and 90. No such year has one of you living in at least half the futures.'
    expect(fact1(G_PLAN, { ...G_FACTS, drift: undefined })).toBe(`${none} With your Guardrails, about 17 of 100 futures have a year spending above your plan. The middle one has 10 years.`)
    expect(view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, drift: undefined, survivorDrift: undefined }, headline(9)))).facts![0]!.facts[3]!.text).toBe(none)
    expect(slots.probabilityRuleFactDriftNone('Alex’s')).toBe('No figure. B9 looks at Alex’s ages 80, 85 and 90. No such year has you living in at least half the futures.')
  })

  it('the U8 walk’s panel, [8], [12]: fact 2 sends the reader up to fact 1’s typical spending for the skipped raises only where fact 1 prints a share', () => {
    const cuts = (facts: SpendingRuleFacts) => view(G_PLAN, runWith(headline(7, 'borderline'), read(facts, headline(9)))).facts![0]!.facts[1]!.text
    const COUNTED = 'That leaves out skipped raises for inflation'
    // 578 of 1,157 had run out (a share prints), then 579 (none does).
    expect(cuts({ ...G_FACTS, drift: { ...G_FACTS.drift!, ranOutBy: 578 } })).toContain(`${COUNTED}. They show in the middle future’s spending above. With Guardrails, `)
    for (const drift of [{ ...G_FACTS.drift!, ranOutBy: 579 }, undefined]) {
      const t = cuts({ ...G_FACTS, drift } as SpendingRuleFacts)
      expect(t).toContain(`${COUNTED}. With Guardrails, `)
      expect(t).not.toContain('They show in')
    }
  })

  it('council P’s Q1: fact 1 closes on the futures with a year above the side’s own spending and their typical years, its own sentence with no count below the plan in it; none where no future has one; “every future has” where all do beside a typical share of 100% or more; every form inside its reserve', () => {
    const group = (facts: SpendingRuleFacts) => view(G_PLAN, runWith(headline(7, 'borderline'), read(facts, headline(9)))).facts![0]!
    const g = group(G_FACTS)
    expect(g.facts[0]!.text.endsWith(G_ABOVE_PLAN)).toBe(true)
    // `surplus` at a typed 5%: all 2,000 of its futures, typically for 26 years, beside the typical share its own run reads
    // (1.6088843: 161%), so "every future" is no false saturation (the council's gate).
    const EVERY = ' With your Guardrails, every future has a year spending above your plan. The middle one has 26 years.'
    const every = group({ ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 1.6088843 }, yearAbovePlanFutures: 2000, yearsAbovePlanMedian: 26 })
    expect(every.facts[0]!.text.endsWith(EVERY)).toBe(true)
    // A median of two middles ends in .5 and rounds up; one year is said as one.
    expect(group({ ...G_FACTS, yearAbovePlanFutures: 342, yearsAbovePlanMedian: 1.5 }).facts[0]!.text).toContain('The middle one has 2 years.')
    expect(group({ ...G_FACTS, yearAbovePlanFutures: 342, yearsAbovePlanMedian: 1 }).facts[0]!.text).toContain('The middle one has one year.')
    // None above: no sentence (the engine leaves the median out exactly then).
    const { yearsAbovePlanMedian: _m, ...noneAbove } = G_FACTS
    expect(group({ ...noneAbove, yearAbovePlanFutures: 0 }).facts[0]!.text).not.toContain('more than your plan')
    // Its own sentence: no count below the plan in it (attack 2: two any-year counts share a unit but not a reach).
    expect(G_ABOVE_PLAN).not.toMatch(/below|cut/)
    for (const text of [g.facts[0]!.text, every.facts[0]!.text]) expect(Math.max(...g.reserve.map((r) => r.facts[0]!.text.length))).toBeGreaterThanOrEqual(text.length)
  })

  it('the hold on council P’s gate: “more than 99 of 100” or “every future” beside a typical share under 100% (its raw figure) or none read prints no sentence above the plan and nothing in its place; the “about” and “fewer than 1 of 100” counts still print beside any share', () => {
    const group = (draft: ScenarioDraft, facts: SpendingRuleFacts) => view(draft, runWith(headline(7, 'borderline'), read(facts, headline(7, 'borderline')))).facts![0]!
    // `budgetguardrails` at a typed 6% (`STYLED_RETIRED.sameMore`: `budget` on the same style is the same household), as its
    // own run reads it: all 2,000 futures have a year above the plan, typically 13, beside a typical 94.67% ("95%"). Its
    // row records no count above the plan, so the run's own is typed here.
    const bg = STYLED_RETIRED.sameMore.answer
    if (bg.kind !== 'headline' || bg.result.ruleSummary?.kind !== 'read') throw new Error('[test setup] no recorded rule facts')
    const bgFacts: SpendingRuleFacts = { ...bg.result.ruleSummary.facts, yearAbovePlanFutures: 2_000, yearsAbovePlanMedian: 13 }
    const BG_FACT1 =
      'When Alex is 90, the middle future spends 95% of what your plan spends that year. That counts the futures with at least one of you still living then (about 58 of 100 futures). In about 12 of 100 futures, the money has run out by then with at least one of you still living. Each counts at what it spent that year.'
    const AT_ALL = ' With your Guardrails, every future has a year spending above your plan. The middle one has 13 years.'
    const held = group(bg.draft, bgFacts)
    expect(held.facts[0]!.text, 'fact 1 ends as it did before the sentence').toBe(BG_FACT1)
    expect(Math.max(...held.reserve.map((r) => r.facts[0]!.text.length)), 'the reserve still holds the sentence').toBeGreaterThanOrEqual(`${BG_FACT1}${AT_ALL}`.length)
    // "More than 99 of 100" is held the same; so is a raw 99.6%, which prints "just under 100%".
    expect(group(bg.draft, { ...bgFacts, yearAbovePlanFutures: 1_995 }).facts[0]!.text).toBe(BG_FACT1)
    expect(group(bg.draft, { ...bgFacts, drift: { ...bgFacts.drift!, ratio: 0.996 } }).facts[0]!.text).not.toContain('more than your plan')
    // No typical share read: held. At 100% it prints.
    expect(group(bg.draft, { ...bgFacts, drift: undefined }).facts[0]!.text).not.toContain('more than your plan')
    expect(group(bg.draft, { ...bgFacts, drift: { ...bgFacts.drift!, ratio: 1 } }).facts[0]!.text.endsWith(AT_ALL)).toBe(true)
    // `healthgap` at a typed 6%, as its own run reads it: about 73 of 100 (1,468 of 2,000), typically 28 years, beside a
    // typical 77%: an "about" count never meets the gate, so it prints.
    const healthgap: SpendingRuleFacts = { ...G_FACTS, drift: { person: 1, age: 85, year: 45, ratio: 0.7709995, living: 1293, ranOutBy: 226 }, yearAbovePlanFutures: 1_468, yearsAbovePlanMedian: 28 }
    expect(group(G_PLAN, healthgap).facts[0]!.text.endsWith(' With your Guardrails, about 73 of 100 futures have a year spending above your plan. The middle one has 28 years.')).toBe(true)
    // Nor does "fewer than 1 of 100".
    expect(group(bg.draft, { ...bgFacts, yearAbovePlanFutures: 4, yearsAbovePlanMedian: 2 }).facts[0]!.text.endsWith(' With your Guardrails, fewer than 1 of 100 futures have a year spending above your plan. The middle one has 2 years.')).toBe(true)
  })

  it('the year after a run-out’s U6: fact 1 names how many of its futures had run out by then (none: no count) with no hedge; from half on it prints no share, the count, and a pointer to fact 3’s figure where there is one; the caption’s drift never stands in for a fact 1 that prints no share; every form inside its reserve', () => {
    const at = (ranOutBy: number, block: SpendingRuleFacts['afterRunOut'] | null = G_FACTS.afterRunOut) => {
      const facts: SpendingRuleFacts = { ...G_FACTS, drift: { ...G_FACTS.drift!, ranOutBy } }
      if (block === null) delete (facts as { afterRunOut?: unknown }).afterRunOut
      const v = view(G_PLAN, runWith(headline(7, 'borderline'), read(facts, headline(9))))
      const g = v.facts![0]!
      expect(Math.max(...g.reserve.map((r) => r.facts[0]!.text.length)), `${ranOutBy}: fact 1 inside its reserve`).toBeGreaterThanOrEqual(g.facts[0]!.text.length)
      // Council P's Q1: the futures above the plan follow every form as their own sentence; the forms are read before it.
      const text = g.facts[0]!.text
      expect(text.endsWith(G_ABOVE_PLAN), `${ranOutBy}: the sentence above the plan closes fact 1`).toBe(true)
      return { fact1: text.slice(0, -G_ABOVE_PLAN.length), caption: v.sharedRule!.caption }
    }
    const SHARE = 'When Alex is 90, the middle future spends 85% of what your plan spends that year. That counts the futures with at least one of you still living then (about 58 of 100 futures).'
    const RAN = (n: number) => `In about ${n} of 100 futures, the money has run out by then with at least one of you still living. Each counts at what it spent that year.`
    // None: the share alone.
    expect(at(0).fact1).toBe(SHARE)
    // `budgetguardrails`' 24 of 1,157 (24 of 2,000 = 1.2 → about 1 of 100).
    expect(at(24).fact1).toBe(`${SHARE} ${RAN(1)}`)
    // Under half, at the line: 578 of 1,157 (1,156 < 1,157); 578 of 2,000 = 28.9 → about 29.
    expect(at(578).fact1).toBe(`${SHARE} ${RAN(29)}`)
    // Half, the other side of the line: 579 (1,158 ≥ 1,157); 28.95 → about 29. No share; fact 3 has a figure, so the pointer.
    const HALF = 'When Alex is 90, about 58 of 100 futures have at least one of you still living. In about 29 of 100 futures, the money has run out by then with at least one of you still living. That’s at least half of those, so B9 gives no share of your plan’s spending.'
    expect(at(579).fact1).toBe(`${HALF} What such a year spends is under “Futures that run out”, below.`)
    // No block: nothing to point at.
    expect(at(579, null).fact1).toBe(HALF)
    for (const n of [0, 24, 578, 579]) expect(at(n).fact1).not.toMatch(/last spent|true share|other income pays/)
    // The caption's drift follows fact 1 (R10): it leads at 24, with no "at most"; at half it never does, and the 1-in-10 low
    // year leads in its place.
    expect(at(24).caption.startsWith('With Guardrails, the middle future spends 85% of what your plan spends when Alex is 90.')).toBe(true)
    expect(at(579).caption).not.toContain('middle future')
    expect(at(579).caption.startsWith(G_LOW_PLAN)).toBe(true)
  })

  it('a plan whose spending stops when care begins: each count of one year’s futures says B9 leaves out the ones care has stopped, inside its reserve; the same plan with the box off says nothing', () => {
    const BOXED = (d: ScenarioDraft): ScenarioDraft => ({ ...d, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 134_200, years: 3 }, { kind: 'none' }], careHomeChanges: { stopsLiving: true } })
    const LEFT_OUT = ' B9 leaves out the futures where care has stopped your spending.'
    const facts = (draft: ScenarioDraft, f: SpendingRuleFacts) => view(draft, runWith(headline(7, 'borderline'), read(f, headline(9)))).facts![0]!
    const holds = (g: ReturnType<typeof facts>, i: number) => expect(Math.max(...g.reserve.map((r) => r.facts[i]!.text.length))).toBeGreaterThanOrEqual(g.facts[i]!.text.length)
    for (const f of [G_FACTS, { ...G_FACTS, drift: undefined } as SpendingRuleFacts]) {
      const g = facts(BOXED(G_PLAN), f)
      expect(g.facts[0]!.text).toContain(LEFT_OUT)
      holds(g, 0)
      expect(facts(G_PLAN, f).facts[0]!.text).not.toContain(LEFT_OUT)
    }
    for (const f of [FC_FACTS, { ...FC_FACTS, survivorDrift: undefined } as SpendingRuleFacts]) {
      const g = facts(BOXED(FC_PLAN), f)
      expect(g.facts[3]!.text).toContain(LEFT_OUT)
      holds(g, 3)
    }
  })

  it('pass 3, a what-if half’s reserve holds every reading its pick has landed, so one held in flight from an older, wider bundle never narrows the box at the next landing; the right half reads its own pick’s, never the left’s', () => {
    // A what-if whose older bundle planned six-figure living spending (its reading landed earlier in this pick), now on a
    // bundle whose copy plans five: the reserve keeps the six-digit width.
    const wide = { ...G_FACTS, deepest: { ...G_FACTS.deepest!, ruleLiving: 109_500, planLiving: 150_000 } }
    const gExtras = { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(9)) }
    const half = (heldRules?: readonly SpendingRuleFacts[]) =>
      ruleRow(view(FC_PLAN, runWith(headline(9), read(FC_FACTS, headline(9))), { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView(G_READING, G_READING, gExtras), ...(heldRules !== undefined ? { heldRules } : {}) } }).halves.alternative)!.rule!.captionReserve
    expect(half().join(' '), 'five digits from the drafts alone').not.toContain('999,9')
    expect(half([wide]).join(' '), 'six from the reading the pick landed').toContain('$999,900')
    // The right half on a kept what-if reads ITS pick's readings (the review's T5, V12): a wide one there widens it alone.
    const KEPT = { id: 'k', name: 'Kept', levers: [styleLever('guardrails')] } as unknown as NonNullable<ScenarioDraft['keptWhatIfs']>[number]
    const both = (side: 'left' | 'right') =>
      view({ ...FC_PLAN, keptWhatIfs: [KEPT] }, runWith(headline(9), read(FC_FACTS, headline(9))), {
        whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView(G_READING, G_READING, gExtras), ...(side === 'left' ? { heldRules: [wide] } : {}) },
        compared: { pick: 'kept:k', bundle: [styleLever('guardrails')], view: readyView(G_READING, G_READING, gExtras), ...(side === 'right' ? { heldRules: [wide] } : {}) },
      })
    const reserveOf = (v: ReturnType<typeof view>, side: 'alternative' | 'compared') => ruleRow(v.halves[side])!.rule!.captionReserve.join(' ')
    expect(reserveOf(both('right'), 'compared')).toContain('$999,900')
    expect(reserveOf(both('right'), 'alternative'), 'the left never reads the right’s').not.toContain('999,9')
    expect(reserveOf(both('left'), 'compared'), 'the right never reads the left’s').not.toContain('999,9')
  })

  it('pass 3b, a what-if half holds a rule’s forms only where it can show that rule (in place of S2’s both rules always; the six-lens review’s F6): your plan’s, its copy’s, the reading it shows, every reading its pick has landed', () => {
    const B = DEV_SEEDS.budgetguardrails
    const BRUN = runWith(headline(7, 'borderline'), read(G_FACTS, headline(9)))
    const gExtras = { ...headlineExtras(BRUN), rule: read(G_FACTS, headline(9)) }
    const own: WhatIfReading = { kind: 'headline', headline: headline(9) }
    const drop = [{ kind: 'spending', op: 'remove', lineId: 'line-food' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const alt = (over: Partial<ProbabilityInput['whatIf']>) => ruleRow(view(B, BRUN, { whatIf: { pick: 'new', bundle: drop, view: readyView(own, planPair(BRUN), gExtras), ...over } }).halves.alternative)!.rule!.captionReserve
    // A non-style what-if on a Guardrails plan (`budgetguardrails`' non-style landing): only Guardrails can show there.
    expect(alt({}).some((r) => r.startsWith('With Floor and Ceiling')), 'no Floor and Ceiling form').toBe(false)
    expect(alt({}).some((r) => r.startsWith('With Guardrails'))).toBe(true)
    // A Floor and Ceiling reading this pick landed earlier (held in flight, then gone): its forms stay held.
    expect(alt({ heldRules: [FC_FACTS] }).some((r) => r.startsWith('With Floor and Ceiling'))).toBe(true)
    // A style changed in flight: the copy holds Floor and Ceiling from the press (its run pending), before anything lands.
    expect(alt({ bundle: [...drop, styleLever('floor-and-ceiling')], view: null }).some((r) => r.startsWith('With Floor and Ceiling'))).toBe(true)
  })

  it('pass 3b, each reserve holds the widest instance of every form its side can print (the review’s T6), and a lower share of exactly 0.5% reserves “just under 100%” (reserves S1)', () => {
    const tail = ` ${REACTS} ${POINTER}`
    const B = DEV_SEEDS.budgetguardrails
    // `budgetguardrails`' half fixed on your plan: Guardrails, a level budget (one figure each), $6,000 of medical, a couple;
    // its widest dollars five digits ($59,600 planned).
    const g = view(B, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9)))).sharedRule!.reserve
    const level = (s: string) => ({ limitLow: s, limitHigh: s, planLow: s, planHigh: s })
    for (const form of [
      slots.probabilityRuleDrift('Guardrails', '99%', 'your plan', 'when Alex is 90'),
      // The rank forms in their run-out words (any future can run out), the longer of each pair (the run-out council).
      slots.probabilityRuleDeepest('Guardrails', 'just under 100%', 'your plan', '99,900', '99,900', 'couple', true, true),
      slots.probabilityRuleDeepestTie('Guardrails', 'more than 99 of 100 futures', true, 'just under 100%', 'your plan', '99,900', '99,900', 'couple', true, true),
      // The pinned form with its widest years tail (measured ruling 4), naming its limit (U10's small read, P-W1).
      `${slots.probabilityRulePinned('Guardrails', 'more than 99 of 100 futures', true, { lead: { kind: 'essentials', cut: false, essentials: 'your Essential lines' }, couple: level('99,999'), alone: level('89,999'), twoPeople: true }, true)} ${slots.probabilityRuleYearsOnLimit(99, 'essentials', 'your Essential lines')}`,
      slots.probabilityRuleNeverBelow('Guardrails', 'your plan', true),
    ]) expect(g, form).toContain(`${form}${tail}`)
    // A pick that ran out: the run-out lead and the short tail (the ran-out caption council).
    expect(g).toContain('More than 99 of 100 futures run out of money with Guardrails. After that, each one spends only what’s left of your income. Guardrails reacts to the markets. Its four facts are below.')
    // A level budget holds no range form; a budget whose lines change does, with "that year" and its fact-2 sentence.
    expect(g.join(' ')).not.toContain('depending on the year')
    const ramped = { ...B_FC, budget: B_FC.budget!.map((l, i) => (i === 0 ? { ...l, endYear: 10 } : l)) }
    const r = view(ramped, runWith(headline(9), read(FC_FACTS, headline(9))))
    const ranged = { limitLow: '99,999', limitHigh: '99,998', planLow: '99,999', planHigh: '99,998' }
    const rangedOne = { limitLow: '89,999', limitHigh: '89,998', planLow: '89,999', planHigh: '89,998' }
    // Its count of futures with any year cut leads it (U10's second read, B-H5). Its lower share at the widest a saved
    // share prints, two decimals (U11 round 1, C4: a setting at its box's grain).
    const widestEither = slots.probabilityRulePinned('Floor and Ceiling', 'more than 99 of 100 futures', true, { lead: { kind: 'either', share: '99.99%', self: 'your plan', essentials: 'your Essential lines', thatYear: true }, couple: ranged, alone: rangedOne, twoPeople: true }, true, { futures: 'more than 99 of 100 futures', plural: true })
    // With its widest years tail (measured ruling 4): an "either" lead's, its lowest spending (U10's small read, P-W1).
    expect(r.sharedRule!.reserve).toContain(`${widestEither} ${slots.probabilityRuleYearsOnLimit(99, 'lowest', 'your Essential lines')} ${FC_REACTS} ${POINTER}`)
    const fact2 = Math.max(...r.facts![0]!.reserve.map((x) => x.facts[1]!.text.length))
    // The plan's line that ends ("Mortgage & taxes", the first) can print the line-ends form (P-W2), held too.
    const widestMoves = Math.max(
      ...(['lower', 'essentials', 'both', 'switch'] as const).map((w) => slots.probabilityRuleLimitMoves(w, 'your Essential lines', true).length),
      slots.probabilityRuleLimitMovesEnds(['Mortgage & taxes'], [2090]).length,
      slots.probabilityRuleLimitMovesEndsSwitch(['Mortgage & taxes'], [2090]).length,
    )
    expect(fact2, 'fact 2’s reserve holds the range and its widest sentence').toBeGreaterThanOrEqual(`${widestEither} `.length + widestMoves)
    // U11 round 1, C4: a lower share is a setting and prints at its box's grain, so exactly 0.5% prints "99.5%" (it once
    // printed "just under 100%"), held at the two-decimal "99.99%". Only a share finer than the box's grain, which a saved
    // figure never is, prints the words (0.001%: 99.999 shows as 100), and its reserve holds them (reserves S1).
    const share = (lowerShare: number) => view({ ...FC_PLAN, spendingStyle: { ...floorCeilingAtDefaults(), lowerShare } }, runWith(headline(9), read(FC_FACTS, headline(9)))).sharedRule!.reserve.join(' ')
    expect(share(0.005)).toContain('cut to the lower limit, 99.99% of what your plan spends')
    expect(share(0.005)).not.toContain('just under 100% of what your plan spends:')
    expect(share(0.00001)).toContain('cut to the lower limit, just under 100% of what your plan spends')
  })

  it('pass 3c, the 3b verification’s reserve-lever items: “whichever is higher” held on a half with no budget (R1); a line at its own rate holds the digits its readings carry (R2); a held reading’s own share narrows the percent (R4)', () => {
    // R1: `floorceiling` (no budget), a what-if half in flight on a spending lever, nothing landed: at the cent its two bases
    // can meet different limits, so the "whichever is higher" form is held from the press (3b held none here).
    const total = [{ kind: 'spending', op: 'total', annualSpendingReal: 78_000 }] as unknown as ProbabilityInput['whatIf']['bundle']
    const inFlight = ruleRow(view(FC_PLAN, runWith(headline(9), read(FC_FACTS, headline(9))), { whatIf: { pick: 'new', bundle: total, view: null } }).halves.alternative)!.rule!.captionReserve
    expect(inFlight.some((r) => r.includes('cut as far as it can go. The lower limit is 99.99% of what this what-if spends. A cut stops there or at'))).toBe(true)
    // R2: Floor and Ceiling on a budget whose travel grows 15% a year (no ceiling a draft states), its reading printing a
    // seven-digit range end: the reserve holds seven digits, never `WIDE_EXACT`'s six.
    const rated = { ...B_FC, budget: B_FC.budget!.map((l) => (l.category === 'travel' ? { ...l, growthRate: 0.15 } : l)) } as ScenarioDraft
    const lowerMoves = (low: number, high: number, plan: [number, number]): RuleLimitBase => ({ kind: 'lower', limitLow: low, limitHigh: high, planLow: plan[0], planHigh: plan[1], lower: { low, high }, essentials: undefined })
    const big = { ...FC_FACTS, deepest: { ...FC_FACTS.deepest!, limit: { couple: lowerMoves(50_660, 3_576_153, [59_600, 4_207_239]), alone: lowerMoves(43_775, 3_062_000, [51_500, 3_602_353]), lowerRatio: 0.85 } } }
    const rv = view(rated, runWith(headline(9), read(big, headline(9))))
    expect(rv.sharedRule!.reserve.join(' ')).toContain('$9,999,999')
    heldInReserve(rv)
    // R4: a Guardrails plan, a non-style what-if whose pick landed a Floor and Ceiling reading earlier (85%, in digits): its
    // forms are held at "99.99%" (U11 round 1, C4: the widest a saved share prints), as a draft holding the rule would hold
    // them, never "just under 100%".
    const B = DEV_SEEDS.budgetguardrails
    const BRUN = runWith(headline(7, 'borderline'), read(G_FACTS, headline(9)))
    const drop = [{ kind: 'spending', op: 'remove', lineId: 'line-food' }] as unknown as ProbabilityInput['whatIf']['bundle']
    const own: WhatIfReading = { kind: 'headline', headline: headline(9) }
    const held = ruleRow(view(B, BRUN, { whatIf: { pick: 'new', bundle: drop, view: readyView(own, planPair(BRUN), { ...headlineExtras(BRUN), rule: read(G_FACTS, headline(9)) }), heldRules: [FC_FACTS] } }).halves.alternative)!.rule!.captionReserve
    expect(held.some((r) => r.includes('the lower limit, 99.99% of what'))).toBe(true)
    expect(held.some((r) => r.includes('the lower limit, just under 100%'))).toBe(false)
    // Fact 2's reserve holds the "whichever is higher" range with its LONGEST moves sentence: on a hold figure, the
    // essentials' own words ("the part of your spending that can’t be cut changes"), where only they moved.
    const essOnlyMoved: RuleLimitBase = { kind: 'both', limitLow: 40_000, limitHigh: 64_260, planLow: 70_000, planHigh: 75_600, lower: { low: 64_260, high: 64_260 }, essentials: { low: 40_000, high: 41_600 } }
    const hv = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, limitsMet: 'both', deepest: { ...FC_FACTS.deepest!, limit: { couple: essOnlyMoved, alone: essOnlyMoved, lowerRatio: 0.85 } } }, headline(9))))
    const hf2 = hv.facts![0]!.facts[1]!.text
    expect(hf2.endsWith(`The part of your spending that can’t be cut changes from year to year, so it shows as a range. ${CEILING}`)).toBe(true)
    expect(Math.max(...hv.facts![0]!.reserve.map((r) => r.facts[1]!.text.length)), 'fact 2 inside its reserve').toBeGreaterThanOrEqual(hf2.length)
  })

  it('the reserve holds only what this side can print (the pilot’s pass-2b ruling): your plan’s rule alone on a half fixed on your plan; dollars as wide as its own planned living spending; no percent wider than its settings allow; the medical clause only where it enters medical', () => {
    const reserve = (v: ReturnType<typeof view>) => v.sharedRule!.reserve
    // `floorceiling`'s shape: Floor and Ceiling, $78,000 a year, a 60% hold, no medical, a couple.
    const fc = reserve(fcView)
    expect(fc.some((r) => r.includes('Guardrails')), 'your plan’s rule alone').toBe(false)
    expect(fc.join(' ')).not.toContain('999,999')
    // (The one-person base is held at the same width, a digit apart, so the two never print as one pair.)
    expect(fc.some((r) => r.includes('$99,999 instead of $99,999 for the two of you, $89,999 instead of $89,999 for one of you')), 'five-digit dollars in both bases').toBe(true)
    expect(fc.join(' '), 'its lower share (15%) and its essentials (60%) never print as just under 100%').not.toMatch(/cut to (the lower limit, )?just under 100%/)
    expect(fc.join(' ')).not.toContain('plus medical costs')
    // The caption it shows still fits inside what it holds.
    expect(Math.max(...fc.map((r) => r.length))).toBeGreaterThanOrEqual(fcView.sharedRule!.caption.length)
    // A plan that enters medical holds the medical clause.
    const med = view({ ...G_PLAN, health: { ...G_PLAN.health, oopMedicalAnnual: 6_000 } }, G_RUN)
    expect(reserve(med).some((r) => r.includes('plus medical costs'))).toBe(true)
    // A budget line that changes at its own rate states no ceiling: the widest dollars stay.
    const B = DEV_SEEDS.budgetguardrails
    const rated = view({ ...B, budget: B.budget!.map((l, i) => (i === 0 ? { ...l, growthRate: 0.05 } : l)) }, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))))
    expect(reserve(rated).join(' ')).toContain('999,999')
    // A what-if half keeps both rules (S2: a reading of another style can be held in flight).
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const two = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    const altReserve = ruleRow(two.halves.alternative)!.rule!.captionReserve
    expect(altReserve.some((r) => r.startsWith('With Guardrails')) && altReserve.some((r) => r.startsWith('With Floor and Ceiling'))).toBe(true)
    expect(ruleRow(two.halves.compared)!.rule!.captionReserve.some((r) => r.startsWith('With Floor and Ceiling')), 'your plan’s half: Guardrails alone').toBe(false)
  })

  it('Guardrails’ facts say when its cuts and raises stop, whose age, and that the skip goes on (from the side’s own style); fact 3 splits its run-outs at the cut’s age', () => {
    const stopsOf = (v: ReturnType<typeof view>) => v.facts![0]!.facts[1]!.text
    expect(stopsOf(gView)).toContain(STOPS)
    // Different ages, the skip off: both ages said, no skip sentence.
    const own = { ...guardrailsAtDefaults(), cutBeforeAge: 80, raiseBeforeAge: 85, skipInflationAfterLoss: false }
    const v = view({ ...G_PLAN, spendingStyle: own }, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))))
    expect(stopsOf(v)).toContain('With Guardrails, cuts stop at 80 and raises at 85, by Alex’s age (by Sam’s, once Sam is on their own). You can change those ages in Retirement expenses, under Profile → Expenses.')
    expect(stopsOf(v)).not.toContain('skipping')
    // Run-outs on both sides of the cut's age, led by their total (pass 4): 174 of 2,000 (about 9 of 100), 54 before
    // (about 3) and 120 after (about 6).
    const split = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts: 174, runOutsPastCutAge: 120 }, headline(9))))
    // Tied to the heading's 9 of 10 by the share that lasts (C-W10), then the run-out council's stopgap.
    expect(said(split.facts![0]!.facts[2]!)).toBe(`About 9 of 100 futures run out of money with Guardrails: about 3 of 100 before its cuts stop, about 6 of 100 after. So about 91 of 100 last: the heading’s 9 of 10. ${G_AFTER} ${G_LOST_SAVED}`)
    // A singular total: every future, all of them before its cuts stop.
    const every = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts: 2000, runOutsPastCutAge: 0, savedFutures: 0, savedBelowPlan: 0 }, headline(9))))
    // Nothing lasts, so nothing ties to the heading; none saved and none lost, both counts said, no clause on either.
    expect(said(every.facts![0]!.facts[2]!)).toBe(
      `Every future runs out of money with Guardrails: all of them before its cuts stop, fewer than 1 of 100 after. ${G_AFTER} ${CHANGES('Guardrails', 'fewer than 1 of 100', 'fewer than 1 of 100')}`,
    )
    // A handful (5 of 2,000) reads "fewer than 1 of 100", as both its parts would: fact 3's own words, no split.
    const few = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts: 5, runOutsPastCutAge: 3 }, headline(9))))
    expect(said(few.facts![0]!.facts[2]!)).toBe(`Fewer than 1 of 100 futures run out of money with Guardrails. ${G_AFTER} ${G_LOST_SAVED}`)
    // None runs out: no stopgap.
    expect(said(view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts: 0, runOutsPastCutAge: 0 }, headline(9)))).facts![0]!.facts[2]!)).toBe(`Fewer than 1 of 100 futures run out of money with Guardrails. ${G_LOST_SAVED}`)
    // Floor and Ceiling has no stop and no split.
    expect(said(fcView.facts![0]!.facts[2]!)).toBe(FC_RUN_OUTS)
    expect(JSON.stringify(fcView.facts![0]!.facts), 'its shown facts (its reserve holds both rules’ forms)').not.toContain('stop at')
  })

  // U11 round 1, C4 (A2's rule): every SETTING Probability prints is at its entry box's own grain, never a whole percent.
  // `floorceiling` ($78,000 a year, no medical) saved at 12.5% below, 17.5% above and a survivor share of 72.5%. Hand
  // arithmetic: the lower limit 87.5% of $78,000 = $68,250 together; one of you 87.5% of 72.5% of $78,000 = 87.5% of
  // $56,550 = $49,481.25, printed $49,481; the floor steps to 72.5% of $46,800 = $33,930 for one.
  it('U11 round 1, C4: Floor and Ceiling’s shares and the survivor share print as their boxes show them (87.5%, 117.5%, 12.5%, 17.5%, 72.5%), and the lower share’s reserve holds two decimals', () => {
    const own = { ...DEV_SEEDS.floorceiling, survivorSpendingRatio: 0.725, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    const floors = { coupleEssentials: { low: 46_800, high: 46_800 }, survivorEssentials: { low: 33_930, high: 33_930 } }
    // No pinned form (the draft's sentence): the lower limit placed above the floor.
    const noPin = view(own, runWith(headline(9), read({ ...FC_FACTS, ...floors, deepest: undefined }, headline(9))))
    expect(noPin.facts![0]!.intro).toContain('The lower limit is above that: 87.5% of what your plan spends. That’s $68,250 a year for the two of you and $49,481 for one of you.')
    // On its lower limit (the engine's `lowerRatio`, 1 − 0.125 = 0.875): the pinned form, the ceiling, the survivor share.
    const pinned = { ...FC_FACTS.deepest!, ratio: 0.875, ruleLiving: 68_250, limit: { couple: lvl('lower', 68_250, 78_000), alone: lvl('lower', 49_481.25, 56_550), lowerRatio: 0.875 } }
    const v = view(own, runWith(headline(9), read({ ...FC_FACTS, ...floors, deepest: pinned }, headline(9))))
    const g = v.facts![0]!
    expect(g.facts[1]!.text).toContain('have a year cut to the lower limit, 87.5% of what your plan spends. That’s $68,250 instead of $78,000 for the two of you, $49,481 instead of $56,550 for one of you.')
    expect(g.facts[1]!.text.endsWith(
      'The upper limit is 117.5% of what your plan spends. 87.5% and 117.5% are your plan’s own figures. Retirement expenses shows them as 12.5% below and 17.5% above. You can change them there, under Profile → Expenses.',
    )).toBe(true)
    expect(g.facts[3]!.text).toContain('some costs in your plan drop. They fall to 72.5% of what the two of you spend on them. B9 starts it at 75%.')
    expect(JSON.stringify(v), 'no setting rounded to a whole percent').not.toMatch(/\b(88|118|13|18|73)%/)
    // The reserves hold the widest a saved share can print: two decimals, never the whole percent's two digits.
    expect(v.sharedRule!.reserve.some((r) => r.includes('99.99% of what your plan spends')), 'the caption’s reserve holds a two-decimal lower share').toBe(true)
    expect(g.reserve.some((r) => r.facts[1]!.text.includes('The upper limit is 299.99% of what your plan spends. 99.99% and 299.99%')), 'fact 2’s reserve holds the ceiling at two decimals').toBe(true)
  })

  // U10's walk (b9-100, C-W2 in table A's list): Floor and Ceiling's lower limit placed above R9's floor, only where every
  // counted year met it in one figure per base and it clears that base's floor; its ceiling at the end of fact 2, whose
  // shares they are, and the door on your plan's side only.
  it('Floor and Ceiling: its lower limit placed above the floor where the reading shows it is, and its ceiling and whose shares those are at the end of fact 2', () => {
    const intro = (v: ReturnType<typeof view>) => v.facts![0]!.intro!
    // `floorceiling`'s own figures: $66,300 over $46,800 together, $49,725 over $35,100 for one (hand arithmetic).
    const shaped = { ...FC_FACTS, coupleEssentials: { low: 46_800, high: 46_800 }, survivorEssentials: { low: 35_100, high: 35_100 } }
    const fc = view(DEV_SEEDS.floorceiling, runWith(headline(9), read(shaped, headline(9))))
    expect(intro(fc)).toContain(
      'Once one of you is on your own, it’s $35,100. The lower limit is above that: 85% of what your plan spends. That’s $66,300 a year for the two of you and $49,725 for one of you. Your money can still run out.',
    )
    // A floor at or over the limit in a base: no sentence (it would be false), the floor's own words stand.
    const over = view(DEV_SEEDS.floorceiling, runWith(headline(9), read({ ...shaped, survivorEssentials: { low: 49_725, high: 49_725 } }, headline(9))))
    expect(intro(over)).not.toContain('The lower limit is above that')
    // A limit held at the essentials in some year ("whichever is higher"): no sentence.
    const eitherDeepest = { ...FC_FACTS.deepest!, limit: { couple: lvl('lower', 66_300, 78_000), alone: lvl('essentials', 35_100, 58_500), lowerRatio: 0.85 } }
    expect(intro(view(DEV_SEEDS.floorceiling, runWith(headline(9), read({ ...shaped, deepest: eitherDeepest }, headline(9)))))).not.toContain('The lower limit is above that')
    // U10's second read, chair row 2: a lower limit of 0, where no year is ever cut, so the reading has no pinned form; the
    // sentence is composed from the draft: 100% of $78,000 together and 75% of it, $58,500, for one (hand arithmetic), each
    // over the reading's floor ($46,800, $35,100). The hold's figures stay before it.
    const zeroDraft = { ...DEV_SEEDS.floorceiling, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0.2 } } as ScenarioDraft
    const zero = view(zeroDraft, runWith(headline(9), read({ ...shaped, deepest: undefined }, headline(9))))
    expect(intro(zero)).toBe(
      'Floor and Ceiling never cuts your spending below the part of your spending that can’t be cut. That’s $46,800 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $35,100. The lower limit is above that: 100% of what your plan spends. That’s $78,000 a year for the two of you and $58,500 for one of you. Your money can still run out. Then, once one of you is on your own, half the years spend about $25,200 or less.',
    )
    // The same where the pick ran out with no funded year on a limit (the measured state: 249 of 2,000 run out).
    expect(intro(view(zeroDraft, runWith(headline(9), read({ ...shaped, deepest: { ranOut: true, limit: undefined } }, headline(9)))))).toContain('The lower limit is above that: 100% of what your plan spends. That’s $78,000 a year')
    // A floor the draft's limit does not clear: no sentence.
    expect(intro(view(zeroDraft, runWith(headline(9), read({ ...shaped, deepest: undefined, coupleEssentials: { low: 78_000, high: 78_000 } }, headline(9)))))).not.toContain('The lower limit')
    // Guardrails never carries it.
    expect(intro(gView)).not.toContain('The lower limit')
    // Its own shares, not B9's: your plan's figures, with the door.
    const own = { ...DEV_SEEDS.floorceiling, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.1, upperShare: 0.3 } } as ScenarioDraft
    expect(view(own, runWith(headline(9), read(shaped, headline(9)))).facts![0]!.facts[1]!.text.endsWith(
      'The upper limit is 130% of what your plan spends. 90% and 130% are your plan’s own figures. Retirement expenses shows them as 10% below and 30% above. You can change them there, under Profile → Expenses.',
    )).toBe(true)
    // Guardrails' fact 2 has no ceiling.
    expect(gView.facts![0]!.facts[1]!.text).not.toContain('The upper limit is')
    // The reserve holds both new sentences.
    const g = fc.facts![0]!
    expect(Math.max(...g.reserve.map((r) => r.intro?.length ?? 0)), 'R9’s line inside its reserve').toBeGreaterThanOrEqual(g.intro!.length)
    expect(Math.max(...g.reserve.map((r) => r.facts[1]!.text.length)), 'fact 2 inside its reserve').toBeGreaterThanOrEqual(g.facts[1]!.text.length)
  })

  it('the real `floorceiling` run (the engine’s own reading): its row, its figure and fact 4’s exact dollars', () => {
    const draft = DEV_SEEDS.floorceiling
    const v = view(draft, realRun(draft))
    // The one live seed that must read better than 9 of 10. Its IRA went to $1,170,000 on 2026-12-19 to keep it there with
    // medical growth. 47 of its 2,000 futures run out (re-measured 2026-12-24, cash’s own return on the 2027 figures (ledger v33)).
    expect(ringOf(v.halves.compared)).toEqual(['better than 9 of 10', 'Well on track'])
    expect(ruleRow(v.halves.compared)!.text).toBe('Without Floor and Ceiling: 9 of 10')
    // The engine's own reading of the seed: the pinned form, its count from the engine (a REGRESSION PIN: 1,125 of 2,000
    // futures with a year on a limit, re-measured 2026-12-24; read off the engine, not derived; it was 1,131 while cash swung
    // as bonds do, and taking that swing away alone makes it 1,125 too),
    // both bases' dollars hand-derivable (85% of $78,000 is $66,300; 85% of the $58,500 one person spends is $49,725).
    // Its count of futures with any year cut leads (U10's second read, B-H5: 1,704 of 2,000, section E's measure).
    expect(v.sharedRule?.caption.startsWith(
      'With Floor and Ceiling, about 85 of 100 futures have at least one year cut. About 56 of 100 have a year cut to the lower limit, 85% of what your plan spends. That’s $66,300 instead of $78,000 for the two of you, $49,725 instead of $58,500 for one of you.',
    )).toBe(true)
    expect(v.facts![0]!.facts[3]!.text).toContain('is $49,725 a year. Your plan sets $58,500 a year for one of you and $78,000 for the two of you.')
    expect(v.captionPinned).toBe(true)
  })

  // ── Pass 4: what the Caddie's re-read of the U7 walk sent back ──

  it('pass 4, the promise quotes the one-person floor in dollars where the engine holds one figure for it; where it moves by a dollar or more, today’s words', () => {
    const intro = (survivorEssentials?: { low: number; high: number }) =>
      view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, ...(survivorEssentials !== undefined ? { survivorEssentials } : {}) }, headline(9)))).facts![0]!.intro
    expect(intro({ low: 35_100, high: 35_100 })).toBe(
      'Guardrails never cuts your spending below the part of your spending that can’t be cut. That’s $46,800 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $35,100. Your money can still run out. Then, once one of you is on your own, half the years spend about $11,400 or less.',
    )
    // Two ends that print alike are one figure; two that print apart are a moving floor, said in words.
    expect(intro({ low: 35_100.2, high: 35_100.4 })).toContain('Once one of you is on your own, it’s $35,100.')
    const WORDS = 'Once one of you is on your own, it drops with the rest of your spending.'
    expect(intro({ low: 34_000, high: 35_100 })).toContain(WORDS)
    expect(intro(undefined)).toContain(WORDS)
    // A budget whose essential lines are all held whole steps nothing down: no clause, whatever the facts hold.
    const B = DEV_SEEDS.budgetguardrails
    const sticky = { ...B, budget: B.budget!.map((l) => (l.tier === 'essentials' ? { ...l, category: 'housing' as const } : l)) } as ScenarioDraft
    const st = view(sticky, runWith(headline(7, 'borderline'), read({ ...G_FACTS, survivorEssentials: { low: 30_000, high: 30_000 } }, headline(9)))).facts![0]!.intro!
    // (The after-run-out sentence after the promise names one of you on its own base: council E's Q1.)
    expect(st.split(' Your money can still run out.')[0]).not.toContain('once one of you')
    // The reserve holds the figure form.
    const g = view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, survivorEssentials: { low: 35_100, high: 35_100 } }, headline(9)))).facts![0]!
    expect(Math.max(...g.reserve.map((r) => r.intro?.length ?? 0))).toBeGreaterThanOrEqual(g.intro!.length)
  })

  it('pass 4, the one-person floor on the seeds through the real engine: the couple’s printed figure is the engine’s couple essentials in every year the rule runs, and the one-person figure is each seed’s own, derived here from its fields (DND 012)', () => {
    // Each seed's floors by hand from its own fields: no budget, the hold figure less any medical, a survivor's the share of
    // it (the medical is held whole and sits in neither); a budget, its essential lines, a survivor's the lines held whole
    // (housing, utilities, other) plus the share of the rest.
    const byHand = (d: ScenarioDraft): { couple: number; alone: number } => {
      if (d.budget !== undefined && d.budget.length > 0) {
        const ess = d.budget.filter((l) => l.tier === 'essentials')
        const held = ess.filter((l) => ['housing', 'utilities', 'other'].includes(l.category)).reduce((a, l) => a + l.annualAmountReal, 0)
        const rest = ess.reduce((a, l) => a + l.annualAmountReal, 0) - held
        return { couple: held + rest, alone: held + d.survivorSpendingRatio * rest }
      }
      const living = d.holdFigureReal! - (d.health.oopMedicalAnnual ?? 0)
      return { couple: living, alone: d.survivorSpendingRatio * living }
    }
    const seeds: [string, ScenarioDraft, number, number][] = [
      ['floorceiling', DEV_SEEDS.floorceiling, 46_800, 35_100],
      ['floorceiling on Guardrails', { ...DEV_SEEDS.floorceiling, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft, 46_800, 35_100],
      ['datencguardrails', DEV_SEEDS.datencguardrails, 46_800, 35_100],
      ['dateguardrails', DEV_SEEDS.dateguardrails, 46_000, 42_000],
    ]
    // A working seed runs through the date search's own candidate builder (at its first stop year: the rule's plan figures
    // read the budget's retirement-year frame and the hold figure, never the stop year).
    const runOf = (d: ScenarioDraft): SimulationResult => {
      if (buildSpineParams(d) !== null) return realRun(d)
      const dateInput = buildDateInput(d)
      if (dateInput === null) throw new Error('[test setup] no date input')
      const decoded = fromWire(runEngine(buildCandidateParams(dateInput, 0, 1_000), d.seed!))
      if (!decoded.ok) throw new Error(decoded.reason)
      return decoded.result
    }
    for (const [label, d, couple, alone] of seeds) {
      expect(byHand(d), `${label}: the hand derivation`).toEqual({ couple, alone })
      const run = runOf(d)
      const ruleRead_ = run.distribution.rule
      if (ruleRead_ === undefined || 'unread' in ruleRead_) throw new Error(`[test setup] ${label}: no rule read`)
      // The couple's printed figure is the draft's (R9's line): in every year the rule runs, the engine's couple essentials
      // agree with it.
      const coupleYears = ruleRead_.coupleEssentialsByYear.filter((v) => v !== -1)
      expect(coupleYears.length, `${label}: the rule runs`).toBeGreaterThan(0)
      for (const v of coupleYears) expect(Math.round(v), `${label}: the engine's couple essentials`).toBe(couple)
      // The draft's own figure, as `ruleFloorOf` once carried it for this pin alone (U11 round 1, C6): a budget's essential
      // lines in the first year, else the hold figure past the medical.
      const printed = budgetGoverns(d.budget) ? essentialLinesAtYearZero(d.budget) : d.holdFigureReal! - (d.health.oopMedicalAnnual ?? 0)
      expect(printed, `${label}: the couple figure R9 prints`).toBe(couple)
      const facts = run.ruleSummary?.kind === 'read' ? run.ruleSummary.facts : undefined
      expect(facts?.survivorEssentials, `${label}: one figure for one of you over the rule's years`).toBeDefined()
      expect(Math.round(facts!.survivorEssentials!.low), label).toBe(alone)
      expect(Math.round(facts!.survivorEssentials!.high), label).toBe(alone)
      // Pass 5: the couple's figure the promise prints is the engine's own (`coupleEssentials`), and where the spending is at
      // or above the hold the draft's own figure agrees with it.
      expect(Math.floor(facts!.coupleEssentials!.low + 1e-6), label).toBe(couple)
      expect(Math.floor(facts!.coupleEssentials!.high + 1e-6), label).toBe(couple)
      expect(printed, `${label}: the draft's figure and the engine's agree`).toBe(Math.floor(facts!.coupleEssentials!.low + 1e-6))
    }
    // On a retired seed the line itself, as it renders.
    // Its lower limit placed above that floor (U10's walk, C-W2): 85% of $78,000 together and of $58,500 for one, both above
    // the $46,800 and $35,100 floors (hand arithmetic: $66,300 and $49,725). The typical year after a run-out ($24,822.14)
    // was re-measured 2026-12-19 with medical growth.
    const fcReal = view(DEV_SEEDS.floorceiling, realRun(DEV_SEEDS.floorceiling)).facts![0]!
    expect(fcReal.intro).toBe(
      'Floor and Ceiling never cuts your spending below the part of your spending that can’t be cut. That’s $46,800 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $35,100. The lower limit is above that: 85% of what your plan spends. That’s $66,300 a year for the two of you and $49,725 for one of you. Your money can still run out. Then, once one of you is on your own, half the years spend about $24,800 or less.',
    )
    expect(said(fcReal.facts[2]!)).toMatch(/Half of those years spend: (?:.* \| )?~\$24,800 or less; /)
    // A household of one carries no one-person floor (the field absent, never a key holding nothing).
    const single = { ...DEV_SEEDS.floorceiling, people: [DEV_SEEDS.floorceiling.people[0]!] } as unknown as ScenarioDraft
    const sr = realRun(single).ruleSummary
    expect(sr?.kind, '[test setup] the single household’s rule is read').toBe('read')
    expect(sr?.kind === 'read' && 'survivorEssentials' in sr.facts).toBe(false)
  })

  it('pass 4, the survivor row on a side that shows a rule says it is without the rule (its count reads spending as entered); a side with no style keeps its words', () => {
    const survivorOf = (h: HalfView) => h.rows.find((r) => r.kind === 'survivor')?.text
    const s = RETIRED_RUN.survivorReading!
    const count = verdictReadingText(s.outcomeState, s.xOfTen.value)
    for (const side of ['alternative', 'compared'] as const) expect(survivorOf(gView.halves[side])).toBe(`On your own, without it: ${count}`)
    expect(survivorOf(fcView.halves.compared)).toBe(`On your own, without it: ${count}`)
    const plain = view(RETIRED, runWith(headline(7, 'borderline')))
    expect(survivorOf(plain.halves.compared)).toBe(`On your own: ${count}`)
    // Two rules, one per side: each row names its own side's rule.
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const pair = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(survivorOf(pair.halves.alternative)).toBe(`On your own, without it: ${count}`)
    expect(survivorOf(pair.halves.compared)).toBe(`On your own, without it: ${count}`)
    // A side whose style keeps pace with inflation shows no rule row, and its survivor row keeps its words.
    const { rule: _r, ...noRule } = headlineExtras(G_RUN)
    const keepsPace = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(G_READING, G_READING, noRule) } })
    expect(survivorOf(keepsPace.halves.alternative)).toBe(`On your own: ${count}`)
  })

  it('pass 4, the pair caption’s Guardrails count says it leaves out the skipped raises only where the household’s Guardrails skips them', () => {
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(FC_FACTS, headline(9)) }
    const noSkip = { ...G_PLAN, spendingStyle: { ...guardrailsAtDefaults(), skipInflationAfterLoss: false } } as ScenarioDraft
    const v = view(noSkip, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(ruleRow(v.halves.compared)!.notes[0]!.startsWith('With Guardrails, about 27 of 100 futures have at least one cut. The worst 1 of 10 futures')).toBe(true)
    // Its reserve, read off drafts that never skip, holds no skip clause either.
    expect(ruleRow(v.halves.compared)!.rule!.captionReserve.join(' ')).not.toContain('skipped raises')
  })

  // ── Pass 5: what pass 4's verification sent back ──

  it('pass 5, Guardrails’ fact 3: where both parts print as “about N of 100” and miss the printed total, the larger part takes the difference, so the parts add to the total; parts that already add, and the other kinds, stand', () => {
    // The futures only the rule saves are among the ones that don't run out with it, so there are never more of them.
    const savedOf = (runOuts: number) => Math.min(G_FACTS.savedFutures, 2_000 - runOuts)
    const fact3 = (before: number, after: number) => {
      const saved = savedOf(before + after)
      return said(view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts: before + after, runOutsPastCutAge: after, savedFutures: saved, savedBelowPlan: saved }, headline(9)))).facts![0]!.facts[2]!)
    }
    // Tied to the heading (its 9 of 10) only where the share that lasts reads the same tenths (C-W10): 9 of 100 run out.
    const split = (total: number, b: number, a: number, saved = 21) =>
      `About ${total} of 100 futures run out of money with Guardrails: about ${b} of 100 before its cuts stop, about ${a} of 100 after${total === 9 ? '. So about 91 of 100 last: the heading’s 9 of 10' : ''}. ${G_AFTER} ${G_LOST_SAVED.replace('about 21 of 100', `about ${saved} of 100`)}`
    // The reviewers' four cases, each on 2,000 futures: 848 + 1,048 (42.4% + 52.4%, 94.8% in all) read 42 + 52 under 95.
    // The futures left, all of them saved: 104 (5.2%), 50 (2.5%), 113 (5.65%) and 204 (10.2%).
    expect(fact3(848, 1_048)).toBe(split(95, 42, 53, 5))
    // 1,882 + 68 (94.1% + 3.4%, 97.5%): 94 + 3 under 98; the larger part, before, takes it.
    expect(fact3(1_882, 68)).toBe(split(98, 95, 3, 3))
    // 1,336 + 551 (66.8% + 27.55%, 94.35%): 67 + 28 over 94; the larger part gives one back.
    expect(fact3(1_336, 551)).toBe(split(94, 66, 28, 6))
    // 368 + 1,428 (18.4% + 71.4%, 89.8%): 18 + 71 under 90.
    expect(fact3(368, 1_428)).toBe(split(90, 18, 72, 10))
    // Parts that already add stand: 54 + 120 (2.7% + 6%, 8.7%) read 3 + 6 under 9.
    expect(fact3(54, 120)).toBe(split(9, 3, 6))
    // A part of another kind is left alone: 4 + 176 (0.2% + 8.8%, 9%) reads "fewer than 1" and 9 under 9.
    expect(fact3(4, 176)).toBe(`About 9 of 100 futures run out of money with Guardrails: fewer than 1 of 100 before its cuts stop, about 9 of 100 after. So about 91 of 100 last: the heading’s 9 of 10. ${G_AFTER} ${G_LOST_SAVED}`)
    // Never "about 0": two parts of about 1 under a total of about 1 (12 + 12 of 2,000: 0.6% each, 1.2% in all) stand.
    expect(fact3(12, 12)).toBe(split(1, 1, 1))
  })

  it('pass 5, Guardrails’ fact 2 speaks of skipped raises only where the side’s Guardrails skips them', () => {
    const SKIPS = 'That leaves out skipped raises for inflation. They show in the middle future’s spending above.'
    expect(gView.facts![0]!.facts[1]!.text).toContain(SKIPS)
    const off = view({ ...G_PLAN, spendingStyle: { ...guardrailsAtDefaults(), skipInflationAfterLoss: false } } as ScenarioDraft, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))))
    expect(off.facts![0]!.facts[1]!.text).not.toMatch(/skips the raise|skipped raise/)
    expect(off.facts![0]!.facts[1]!.text.startsWith('This count leaves out the first four years one of you is on your own (below). About 25 of 100 futures have at least one cut. With Guardrails, ')).toBe(true)
  })

  it('pass 5, the survivor row is labelled wherever a rule row shows (a style that built no rule too), and holds its widest labelled forms so a landing never grows it', () => {
    const survivorOf = (h: HalfView) => h.rows.find((r) => r.kind === 'survivor')
    const s = RETIRED_RUN.survivorReading!
    const count = verdictReadingText(s.outcomeState, s.xOfTen.value)
    const CEIL = slots.xOfTenAtCeiling()
    // A style that built no rule (no hold figure answered): "With Guardrails: not worked out" over a labelled row.
    const { holdFigureReal: _h, ...noHold } = G_PLAN
    const unbuilt = view(noHold as ScenarioDraft, RETIRED_RUN)
    expect(ruleRow(unbuilt.halves.compared)?.text).toBe('With Guardrails: not worked out')
    expect(survivorOf(unbuilt.halves.compared)?.text).toBe(`On your own, without it: ${count}`)
    // Its seat holds the labelled row at the ceiling count, for the rule a half fixed on your plan can show.
    expect(survivorOf(gView.halves.compared)?.textReserve).toEqual([`On your own, without it: ${CEIL}`])
    // A plan with no style: no rule row, no label, no reserve.
    const plain = view(RETIRED, runWith(headline(7, 'borderline')))
    expect(survivorOf(plain.halves.compared)?.textReserve).toBeUndefined()
    // An unstyled plan beside a Guardrails what-if: the left half's row is labelled from the press of Refresh on (its rule
    // row's seat shows while the run is in flight) and holds the same reserve in flight and landed.
    const inFlight = view(RETIRED, runWith(headline(7, 'borderline')), { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: null, landed: { tag: 'new', kind: 'plan' } } })
    const landed = view(RETIRED, runWith(headline(7, 'borderline')), {
      whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: readyView(G_READING, G_READING, { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(9)) }) },
    })
    const fl = survivorOf(inFlight.halves.alternative)!
    const ld = survivorOf(landed.halves.alternative)!
    expect(fl.text).toBe(`On your own, without it: ${count}`)
    expect(ld.text).toBe(`On your own, without it: ${count}`)
    expect(ld.textReserve).toEqual(fl.textReserve)
    expect(fl.textReserve).toContain(`On your own, without it: ${CEIL}`)
    // The right half, your plan with no style, keeps its plain row.
    expect(survivorOf(landed.halves.compared)?.text).toBe(`On your own: ${count}`)
  })

  it('pass 5, a household of one’s low year off a limit names no base beside its dollars', () => {
    const one = { ...G_PLAN, people: [G_PLAN.people[0]!] } as unknown as ScenarioDraft
    const oneRun = runWith(headline(7, 'borderline'), read({ ...G_FACTS, drift: { ...G_FACTS.drift!, ratio: 1 } }, headline(9)))
    const single = view(one, { ...oneRun, distribution: { ...oneRun.distribution, bandFan: undefined } } as SimulationResult)
    expect(single.sharedRule?.caption).toBe(
      'With Guardrails, 1 of 10 futures runs out of money or has a year at 73% or less of what your plan spends. That’s about $43,500 a year instead of about $59,600. Guardrails reacts to the markets. It can’t repair a plan that runs out in a steady market. Its facts are below.',
    )
  })
  // ── U10's fix round, section C (b9-100) ──

  it('measured ruling 4: right after each “at least one year” count, the typical number of years on the limit (the engine’s median, rounded; one year said as such); none where the engine holds no median', () => {
    // U10's small read, P-W1: the words name the limit its count names (never "it", never "in a row"), typed by hand.
    // Floor and Ceiling ON its lower limit, a median of 6.5 (two middle counts): it rounds to 7, the caption and fact 2 alike.
    const fc = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, yearsOnLimitMedian: 6.5 }, headline(9, 'over-funded'))))
    expect(fc.sharedRule?.caption).toBe(`${FC_LOW('your plan')} The middle of those futures has 7 years there. ${FC_REACTS} ${POINTER}`)
    expect(fc.facts![0]!.facts[1]!.text.startsWith(`${FC_LOW('your plan')} The middle of those futures has 7 years there.`)).toBe(true)
    // A median of exactly one year.
    const one = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, yearsOnLimitMedian: 1 }, headline(9, 'over-funded'))))
    expect(one.sharedRule?.caption).toContain('Most have one year at the lower limit. ')
    expect(one.sharedRule?.caption).not.toContain('not just one')
    // Off a limit, Floor and Ceiling's own "at least one year" count carries it too, before what it leaves out.
    const off = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, yearsOnLimitMedian: 3, deepest: { ...(FC_FACTS.deepest as RuleDeepestLevel), ratio: 0.95, ruleLiving: 74_100, atLimit: 'none', alone: false, limit: undefined, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 200 } }, headline(9))))
    expect(off.facts![0]!.facts[1]!.text.startsWith('About 85 of 100 futures have at least one year cut. About 56 of 100 have a year cut to the lower limit. The middle of those futures has 3 years there. With Floor and Ceiling, 1 of 10 futures runs out of money or has')).toBe(true)
    // Its years at either limit: its lowest spending; at its essentials alone, the plan's word for them.
    const offBoth = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, limitsMet: 'both', yearsOnLimitMedian: 3, deepest: { ...(FC_FACTS.deepest as RuleDeepestLevel), ratio: 0.95, ruleLiving: 74_100, atLimit: 'none', alone: false, limit: undefined, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 200 } }, headline(9))))
    expect(offBoth.facts![0]!.facts[1]!.text).toContain('whichever is higher. The middle of those futures has 3 years there.')
    const offEss = view(FC_PLAN, runWith(headline(9), read({ ...FC_FACTS, limitsMet: 'essentials', yearsOnLimitMedian: 3, deepest: { ...(FC_FACTS.deepest as RuleDeepestLevel), ratio: 0.95, ruleLiving: 74_100, atLimit: 'none', alone: false, limit: undefined, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 200 } }, headline(9))))
    expect(offEss.facts![0]!.facts[1]!.text).toContain('cut to the part of your spending that can’t be cut. The middle of those futures has 3 years there.')
    // Guardrails at its essentials: fact 2's count of that, then its years, then the skip sentence where it skips.
    const g = view(DEV_SEEDS.budgetguardrails, runWith(headline(7, 'borderline'), read({ ...ESS_FACTS, yearsOnLimitMedian: 11 }, headline(9))))
    expect(g.facts![0]!.facts[1]!.text).toContain('$42,000 instead of $57,000 for one of you, plus medical costs. The middle of those futures has 11 years there. A skipped raise for inflation can also bring a year to your Essential lines.')
    // The pair law: Floor and Ceiling's count of futures with at least one year at its lowest carries its years, in its
    // count's own words.
    const fcExtras = { ...headlineExtras(G_RUN), rule: read({ ...FC_FACTS, yearsOnLimitMedian: 5, deepest: undefined }, headline(9)) }
    const pair = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(G_READING, G_READING, fcExtras) } })
    expect(
      ruleRow(pair.halves.alternative)!.notes[0]!.startsWith(
        `${FC_ANY()} About 56 of 100 have a year at its lowest spending. The middle of those futures has 5 years there. With Floor and Ceiling, at least 9 of 10 futures last and never spend less than`,
      ),
    ).toBe(true)
    // No median (the engine holds none where no future is on a limit): no tail.
    expect(fcView.sharedRule?.caption).not.toContain('The middle of those')
    expect(JSON.stringify([fc.sharedRule, fc.facts, pair.halves])).not.toContain('In those futures')
  })

  it('measured ruling 4 on the real engine: `budgetguardrails`’ fact 2 pins its essentials count with its typical years; `floorceiling`’s caption with its own', () => {
    const bg = DEV_SEEDS.budgetguardrails
    const bgRun = realRun(bg)
    const bgFacts = bgRun.ruleSummary?.kind === 'read' ? bgRun.ruleSummary.facts : undefined
    expect(bgFacts?.yearOnLimitFutures, 'the engine’s count (343 of 2,000, 17.15, about 17 of 100, re-measured 2026-12-24: a tenth of its savings, the cash, no longer swings)').toBe(343)
    expect(bgFacts?.yearsOnLimitMedian, 'and its median (9 years)').toBe(9)
    const bgv = view(bg, bgRun)
    expect(bgv.facts![0]!.facts[1]!.text).toContain('With Guardrails, about 17 of 100 futures have a year at your Essential lines. That’s $41,600 instead of $59,600 for the two of you, $38,000 instead of $51,500 for one of you, plus medical costs. The middle of those futures has 9 years there.')
    const fc = DEV_SEEDS.floorceiling
    const fcRun = realRun(fc)
    expect(fcRun.ruleSummary?.kind === 'read' ? fcRun.ruleSummary.facts.yearsOnLimitMedian : undefined).toBe(8)
    expect(fcRun.ruleSummary?.kind === 'read' ? fcRun.ruleSummary.facts.limitsMet : undefined, 'every counted year at its lower limit').toBe('lower')
    expect(view(fc, fcRun).sharedRule?.caption).toContain('The middle of those futures has 8 years there.')
  })

  it('the run-out population council: the never-below caption names run-outs only where the side has any; a ran-out pick with no funded year on a limit prints fact 3’s count in the caption and ends fact 2 at its count', () => {
    const never = (runOuts: number) => view(G_PLAN, runWith(headline(7, 'borderline'), read({ ...G_FACTS, runOuts, runOutsPastCutAge: runOuts, drift: { ...G_FACTS.drift!, ratio: 1 }, deepest: undefined }, headline(9)))).sharedRule!.caption
    expect(never(0).startsWith('With Guardrails, at least 9 of 10 futures never spend less than your plan.')).toBe(true)
    expect(never(174).startsWith('With Guardrails, at least 9 of 10 futures last and never spend less than your plan.')).toBe(true)
    expect(never(0)).not.toContain('while their money lasts')
    const ranOut = view(G_PLAN, runWith(headline(5, 'borderline'), read({ ...G_FACTS, runOuts: 400, runOutsPastCutAge: 400, drift: { ...G_FACTS.drift!, ratio: 1 }, deepest: { ranOut: true, limit: undefined } }, headline(5, 'borderline'))))
    // The ran-out caption council (wf_8992970e-325): the run-out lead, no dollar colon, the short tail.
    expect(ranOut.sharedRule!.caption).toBe(
      'About 20 of 100 futures run out of money with Guardrails. After that, each one spends only what’s left of your income. Guardrails reacts to the markets. Its four facts are below.',
    )
    expect(ranOut.facts![0]!.facts[1]!.text.endsWith('At any age, it skips the raise for inflation after a year with no investment gain.'), 'fact 2 ends after its count and stops').toBe(true)
    // Fact 3 closes on the steady half the caption dropped, never beside its count.
    expect(ranOut.facts![0]!.facts[2]!.close).toBe('Guardrails can’t repair a plan that runs out in a steady market.')
    expect(ranOut.facts![0]!.facts[2]!.paras.join(' ')).not.toContain('steady market')
    expect(said(ranOut.facts![0]!.facts[2]!).endsWith(G_LOST_SAVED)).toBe(true)
  })

  it('U10’s walk, C-W9: a side whose Guardrails settings are not the usual ones says its reading uses them, under its facts heading; the usual settings say nothing; the reserve holds the line', () => {
    const typed = { ...G_PLAN, spendingStyle: { ...guardrailsAtDefaults(), startingRate: 0.05, skipInflationAfterLoss: false } } as ScenarioDraft
    const v = view(typed, runWith(headline(7, 'borderline'), read(G_FACTS, headline(7, 'borderline'))))
    expect(v.facts![0]!.settings).toBe('This count uses your own Guardrails settings, not the usual ones. See Settings → Methodology.')
    expect(v.facts![0]!.reserve.some((r) => r.settings === v.facts![0]!.settings)).toBe(true)
    expect(gView.facts![0]!.settings, 'the usual settings').toBeUndefined()
    expect(gView.facts![0]!.reserve.every((r) => r.settings === undefined)).toBe(true)
    expect(fcView.facts![0]!.settings, 'Floor and Ceiling names its own shares in fact 2').toBeUndefined()
  })

  it('a pair that differs in its style AND another lever: each side’s own count with its own style, then the run-outs, then the shares; no word says which is better; the reserve holds it', () => {
    // `budgetguardrails`' two-change what-if, as the walk drove it: one line lowered and Floor and Ceiling.
    const fcExtras = { ...headlineExtras(G_RUN), rule: read({ ...FC_FACTS, drift: { ...FC_FACTS.drift!, age: 90 } }, headline(9)) }
    const own = planPair(runWith(headline(8), read(G_FACTS, headline(9))))
    const v = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [TOTAL, styleLever('floor-and-ceiling')], view: readyView(own, G_READING, fcExtras) } })
    expect(v.styleAndOther).toBe(true)
    const d = v.metrics.difference!
    expect(d).toBe(
      'Both show 9 of 10, each with its own spending style. With its own spending style, new what-if runs out in about 2 of 100 futures, and your plan in about 9 of 100. When Alex is 90, the middle future spends 100% of what its side spends with Floor and Ceiling, and 85% with Guardrails. In fewer than 1 of 100 futures with Floor and Ceiling and about 1 of 100 with Guardrails, the money has run out by then with at least one of you still living. Each counts at what it spent that year.',
    )
    // U10's second read, C-H4 fork (b): each side's fact 3 count with its own rule (44 and 174 of 2,000), never its count again.
    expect(d).not.toMatch(/With its own spending style, [^.]* reads/)
    expect(d).not.toMatch(/\b(better|worse|safer)\b/)
    expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(d.length)
    // A pair that differs only in another lever keeps its plain line.
    const line = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [TOTAL], view: readyView(own, G_READING, headlineExtras(G_RUN)) } })
    // One style on one set of settings, both read: alike, then apart (8 of 10 with it).
    expect(line.metrics.difference).toBe('Both show 9 of 10 with Guardrails.')
    const apart = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [TOTAL], view: readyView(G_READING, G_READING, { ...headlineExtras(G_RUN), rule: read(G_FACTS, headline(8)) }) } })
    expect(apart.metrics.difference).toBe('With Guardrails, your plan shows 9 of 10 and new what-if shows 8 of 10.')
  })

  it('C-W7: the plan’s own hold clause on a styled plan names the plan without the style its ring reads; a style not worked out keeps “as entered”; a plan with no style reads as before (the room forms: verdictSentence.test.ts)', () => {
    // `retired`'s own run is on track (0.8805 of its futures), but close to the line: never "under the on-track line".
    const plain = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN)), { balancesYear: BALANCES_YEAR })))
    expect(plain.metrics.lines[0]).toBe('Your plan is on track, but close to the line.')
    const styledRun = view(G_PLAN, { ...RETIRED_RUN, ruleSummary: read(G_FACTS, headline(9)) })
    expect(styledRun.metrics.lines[0]).toBe('Without Guardrails, your plan is on track, but close to the line.')
    const unreadRun = view(G_PLAN, { ...RETIRED_RUN, ruleSummary: { kind: 'unread', style: 'guardrails', reason: 'x' } })
    expect(unreadRun.metrics.lines[0]).toBe('With spending as entered, your plan is on track, but close to the line.')
    // A borderline run is under the line.
    const under = headlineAnswer(RETIRED, { ...RETIRED_RUN, headline: headline(7, 'borderline') })
    expect(reads(probabilityView(input(snap(RETIRED, under), { balancesYear: BALANCES_YEAR }))).metrics.lines[0]).toBe('Your plan is under the on-track line.')
  })

  it('round 2, step 3: on the retired route wherever a side holds a style, the Medicare notes leave the key-metric column for the row under the halves (the date route’s seat); with no style they stay', () => {
    // `retired`'s own run carries the Medicare-priced notes.
    const plain = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN)), { balancesYear: BALANCES_YEAR })))
    const priced = composeAnswerNotes(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN)), { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear: RETIRED.startCalendarYear }).medicarePriced
    expect(priced, '[test setup] the Medicare notes are priced').not.toBeNull()
    expect(plain.movedNotes).toBeUndefined()
    expect(plain.metrics.lines).toContain(priced!.affirmation)
    const styledRun = view(G_PLAN, runWith(headline(7, 'borderline'), read(G_FACTS, headline(9))))
    expect(styledRun.movedNotes).toEqual([priced!.affirmation, ...plain.footnotes])
    expect(styledRun.metrics.lines).not.toContain(priced!.affirmation)
    expect(styledRun.footnotes).toEqual([])
    // A style held by the what-if alone moves them as well (known from its bundle before its run lands).
    const onWhatIf = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN)), { balancesYear: BALANCES_YEAR, whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: null } })))
    expect(onWhatIf.movedNotes).toEqual(styledRun.movedNotes)
  })

  it('measured ruling 5 (the chair’s round 3): where a side holds a style, ONE title over both halves in the scoped words, a side that keeps pace included; a plan with no style keeps its caption alone', () => {
    const SCOPED = 'Savings left when the second of you passes, in the middle future, with spending as entered'
    expect(view(G_PLAN, G_RUN).bars!.title).toBe(SCOPED)
    // A what-if that takes the style off the styled plan: the same one line (that side IS spending as entered).
    const none = view(G_PLAN, G_RUN, { whatIf: { pick: 'new', bundle: [styleLever('none')], view: readyView(G_READING, G_READING, headlineExtras(G_RUN)) } })
    expect(none.bars!.title).toBe(SCOPED)
    // No style anywhere: the caption under the halves names the bars inside the first frame (RC4's frame law), no title.
    const plain = reads(probabilityView(input(snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN)), { balancesYear: BALANCES_YEAR })))
    expect(plain.bars!.title).toBeUndefined()
  })
  // ── U10's fix round 2, section C: the ran-out caption (council wf_8992970e-325) and "still" (council wf_bb695dec-cde) ──

  /** State 05's reading: a typed 4.5% start with the skip off, on 2,000 futures (re-measured 2026-12-24, cash earning its own return on the 2027 figures). The walk
   *  typed 5%. At `budget`'s new $830,000 that start sits under the raise line, so the share moved to keep it between the
   *  lines. Every share from 4.3% to 4.8% keeps the state. 578 run out (28.9 → about 29), every one at or past the cut's
   *  age; the 1-in-10 pick ran out, with a funded year at the essentials ($41,600 of $59,600 together, $38,000 of $51,500
   *  for one); 130 futures with a year there, typically 10; 69 lost, every one above the plan (3.45 → about 3); 114 saved,
   *  every one under it (5.7 → about 6). */
  const RAN: SpendingRuleFacts = {
    ...G_FACTS,
    drift: { ...G_FACTS.drift!, ratio: 1 },
    cutFutures: 492,
    anyCutFutures: 530,
    yearOnLimitFutures: 130,
    yearsOnLimitMedian: 10,
    deepest: { ranOut: true, limit: { couple: lvl('essentials', 41_600, 59_600), alone: lvl('essentials', 38_000, 51_500), lowerRatio: undefined } },
    runOuts: 578,
    runOutsPastCutAge: 578,
    lostFutures: 69,
    lostFuturesAbovePlan: 69,
    savedFutures: 114,
    savedBelowPlan: 114,
    // Its budget's essentials as the engine reads them ($41,600 together, $38,000 for one).
    coupleEssentials: { low: 41_600, high: 41_600 },
    survivorEssentials: { low: 38_000, high: 38_000 },
    // Fact 3's figure on that state (the year after a run-out's U6, read off the engine below and pinned there): the two of
    // you paid $12,713.49 against $59,600 over 132 years from 36 futures (1.8 → about 2 of 100). While cash grew as bonds those were
    // 132 years from 38 futures. One of you paid $4,440.98 against $51,500 over 2,436 years from 504 futures
    // (25.2 → about 25). Medical costs that grow now take more of what is
    // left, so 8 of those years, in 3 futures, leave nothing. The plan as entered is out of money in 126 of the 132 (95.5 →
    // about 95 of 100) and 2,192 of the 2,436 (90.0 → about 90), as the engine counts them (re-measured 2026-12-24).
    afterRunOut: {
      couple: { livingPaid: 12_713.489352885481, livingEntered: 59_600, essentialsLow: 41_600, essentialsHigh: 41_600, years: 132, futures: 36, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 126 },
      alone: { livingPaid: 4_440.979275223743, livingEntered: 51_500, essentialsLow: 38_000, essentialsHigh: 38_000, years: 2436, futures: 504, yearsWithNothing: 8, futuresWithNothing: 3, yearsEnteredOut: 2192 },
    },
  }
  const TYPED = { ...DEV_SEEDS.budgetguardrails, spendingStyle: { ...guardrailsAtDefaults(), startingRate: 0.045, skipInflationAfterLoss: false } } as ScenarioDraft
  const RAN_LEAD = 'About 29 of 100 futures run out of money with Guardrails. After that, each one spends only what’s left of your income.'
  const SHORT_TAIL = `Guardrails reacts to the markets. ${POINTER}`
  const LINES_UNDER = UNDER('your Essential lines')
  const RAN_WORDS = `${AFTER_HEAD} ${LINES_UNDER}`
  const RAN_TABLE = `${AFTER_TABLE(BOTH_BASES, ['Half of those years spend: ~$12,700 or less | ~$4,400 or less', 'Your Essential lines: $41,600 | $38,000', 'Spending your plan sets: ~$59,600 | ~$51,500', 'Futures with a year like this (A future can be in both columns): about 2 of 100 | about 25 of 100', 'Futures with a year of nothing to spend: fewer than 1 of 100 | fewer than 1 of 100', OUT_TOO('Guardrails', 'about 95 in 100 | about 90 in 100')])}`
  const STEADY_HALF = 'Guardrails can’t repair a plan that runs out in a steady market.'
  // The steady half closes the fact: beside the count it reads as this plan's cause (`said` gives a fact's words, then its tables).
  const RAN_FACT3 = `About 29 of 100 futures run out of money with Guardrails: fewer than 1 of 100 before its cuts stop, about 29 of 100 after. So about 71 of 100 last: the heading’s 7 of 10. ${RAN_WORDS} ${STEADY_HALF} ${RAN_TABLE} ${CHANGES('Guardrails', 'about 3 of 100', 'about 6 of 100', RAISED, CUT)}`
  const PINNED_05 =
    'With Guardrails, about 7 of 100 futures have a year at your Essential lines. That’s $41,600 instead of $59,600 for the two of you, $38,000 instead of $51,500 for one of you, plus medical costs. The middle of those futures has 10 years there.'
  const ranView = (draft: ScenarioDraft, facts: SpendingRuleFacts, over: Partial<ProbabilityInput> = {}) => view(draft, runWith(headline(7, 'borderline'), read(facts, headline(7, 'borderline'))), over)

  it('the ran-out caption council: where the 1-in-10 pick ran out (state 05, a funded year at the essentials), the caption leads with fact 3’s run-out count and its after-run-out line, no dollar colon, no timing split, then the short tail; fact 2 keeps the pinned sentence word for word; fact 3 closes on the steady half; the reserves hold it all', () => {
    const v = ranView(TYPED, RAN)
    const caption = v.sharedRule!.caption
    expect(caption).toBe(`${RAN_LEAD} ${SHORT_TAIL}`)
    expect(caption, 'no dollar colon').not.toMatch(/[:$]/)
    expect(caption, 'no timing split').not.toContain('cuts stop')
    expect(caption, 'the steady half moved to fact 3').not.toContain('steady market')
    expect(v.ruleSpoken, 'your plan’s reading is spoken with the answer').toEqual({})
    const g = v.facts![0]!
    expect(g.facts[2]!.label).toBe('Futures that run out')
    // The caption's run-out words are fact 3's own: its count and its after-run-out line.
    expect(said(g.facts[2]!).startsWith('About 29 of 100 futures run out of money with Guardrails')).toBe(true)
    expect(said(g.facts[2]!)).toBe(RAN_FACT3)
    expect(g.facts[1]!.text, 'fact 2 keeps the pinned essentials sentence word for word').toContain(PINNED_05)
    // "Still" is gone from every run-out count; the concessive "Your money can still run out." stays (R9).
    expect(JSON.stringify(v)).not.toMatch(/still runs? out of money with|that still run out/)
    expect(g.intro).toContain('Your money can still run out.')
    // The reserves hold the composite (the caption's widest run-out lead, and fact 3 with both counts and the steady half).
    expect(v.sharedRule!.reserve).toContain(`More than 99 of 100 futures run out of money with Guardrails. After that, each one spends only what’s left of your income. ${SHORT_TAIL}`)
    expect(Math.max(...v.sharedRule!.reserve.map((r) => r.length))).toBeGreaterThanOrEqual(caption.length)
    expect(Math.max(...g.reserve.map((r) => said(r.facts[2]!).length)), 'fact 3 inside its reserve').toBeGreaterThanOrEqual(said(g.facts[2]!).length)
    // A drift below 100% does not take the caption (the run-out rule is tested first); it stays fact 1's.
    const drift = ranView(TYPED, { ...RAN, drift: { ...RAN.drift!, ratio: 0.85 } })
    expect(drift.sharedRule!.caption).toBe(`${RAN_LEAD} ${SHORT_TAIL}`)
    expect(drift.facts![0]!.facts[0]!.text.startsWith('When Alex is 90, the middle future spends 85% of what your plan spends that year.')).toBe(true)
    // A pick that ran out with no funded year on a limit: the same lead, and fact 2 ends after its count.
    expect(ranView(TYPED, { ...RAN, deepest: { ranOut: true, limit: undefined } }).sharedRule!.caption).toBe(`${RAN_LEAD} ${SHORT_TAIL}`)
    // R14's lower words take the caption where the rule's count is lower: the rails' clauses stay whole, and fact 3 gains no
    // steady half (the caption kept it).
    const lower = view(TYPED, runWith(headline(8), read(RAN, headline(7, 'borderline'))))
    expect(lower.sharedRule!.caption).toBe(
      `With Guardrails, your plan lasts in fewer futures than without it. Some futures that last without it run out after it raises spending above your plan. ${REACTS} ${POINTER}`,
    )
    expect(said(lower.facts![0]!.facts[2]!)).not.toContain('steady market')
  })

  it('the ran-out caption council on the pair: each half leads with its own rule’s cut count, then the run-out lead, then the short tail; its price is spoken', () => {
    // Your plan's typed Guardrails (the skip off: no skip clause) beside a Floor and Ceiling what-if whose pick also ran out.
    const fcRan: SpendingRuleFacts = { ...FC_FACTS, deepest: { ranOut: true, limit: undefined }, runOuts: 400 }
    const fcExtras = { ...headlineExtras(G_RUN), rule: read(fcRan, headline(8)) }
    const own = planPair(runWith(headline(8), read(RAN, headline(7, 'borderline'))))
    const v = view(TYPED, runWith(headline(7, 'borderline'), read(RAN, headline(7, 'borderline'))), { whatIf: { pick: 'new', bundle: [styleLever('floor-and-ceiling')], view: readyView(own, own, fcExtras) } })
    const G_CUTS = 'With Guardrails, about 27 of 100 futures have at least one cut.'
    expect(ruleRow(v.halves.compared)!.notes).toEqual([`${G_CUTS} ${RAN_LEAD} ${SHORT_TAIL}`])
    const FC_LEAD = 'About 20 of 100 futures run out of money with Floor and Ceiling. After that, each one spends only what’s left of your income.'
    // Two styles side by side open on their cuts, so no price stands under the ring; the what-if's spoken string is the side,
    // its ring's count and the one without the style, then the price S1 owes it in the full voice (B5 of the U11 cold read).
    expect([ruleRow(v.halves.alternative)!.rule!.price, ruleRow(v.halves.alternative)!.rule!.priceReserve]).toEqual([null, []])
    expect(v.ruleSpoken).toEqual({ alternative: 'New what-if: 8 of 10 with Floor and Ceiling. Without it, 8 of 10. The cost is less spending: about 85 of 100 futures take a cut, 56 of them to 85% of your plan, the middle one for one year.' })
    expect(ruleRow(v.halves.alternative)!.notes).toEqual([`${FC_ANY()} About 56 of 100 have a year at its lowest spending. ${FC_LEAD} ${SHORT_TAIL.replace('Guardrails', 'Floor and Ceiling')}`])
    for (const side of ['alternative', 'compared'] as const) {
      const row = ruleRow(v.halves[side])!
      expect(row.notes[0], `${side}: no dollar colon`).not.toMatch(/\$/)
      expect(Math.max(...row.rule!.captionReserve.map((r) => r.length)), `${side}: its reserve holds it`).toBeGreaterThanOrEqual(row.notes[0]!.length)
    }
  })

  it('the second sitting: fact 3 carries both counts on every styled page, each cause clause only where every count above none equals its gate (else neither), the saved clause’s verb by the side’s own style and skip, a count of none in the house’s words with no clause; a what-if side says “this what-if” and has no door on its stop ages', () => {
    const f3 = (draft: ScenarioDraft, facts: SpendingRuleFacts) => said(ranView(draft, facts).facts![0]!.facts[2]!)
    const BARE = CHANGES('Guardrails', 'about 3 of 100', 'about 6 of 100')
    // A lost count one short of its gate (68 of 69): neither clause, both counts bare.
    expect(f3(TYPED, { ...RAN, lostFuturesAbovePlan: 68 })).toContain(BARE)
    // A saved count one short of its gate (111 of 112): the same.
    expect(f3(TYPED, { ...RAN, savedBelowPlan: 111 })).toContain(BARE)
    // Guardrails with the skip on (B9's own settings): a cut or a skipped raise.
    expect(f3(G_PLAN, RAN)).toContain(
      CHANGES('Guardrails', 'about 3 of 100', 'about 6 of 100', RAISED, CUT_OR_SKIP),
    )
    // Floor and Ceiling: a cut, whatever the count.
    expect(f3(FC_PLAN, { ...FC_FACTS, lostFutures: 0, lostFuturesAbovePlan: 0 })).toContain(
      CHANGES('Floor and Ceiling', 'fewer than 1 of 100', 'about 10 of 100', '', CUT),
    )
    // None lost, none saved: both said, no clause.
    expect(f3(TYPED, { ...RAN, lostFutures: 0, lostFuturesAbovePlan: 0, savedFutures: 0, savedBelowPlan: 0 })).toContain(
      CHANGES('Guardrails', 'fewer than 1 of 100', 'fewer than 1 of 100'),
    )
    // A what-if side (a spending total over `retired` on the same typed Guardrails, its own reading): "this what-if", the
    // skip off in its copy ("cut"), and no door on its ages.
    const typedRetired = { ...G_PLAN, spendingStyle: TYPED.spendingStyle } as ScenarioDraft
    const extras = { ...headlineExtras(G_RUN), rule: read(RAN, headline(7, 'borderline')) }
    const own: WhatIfReading = { kind: 'headline', headline: headline(7, 'borderline') }
    const w = view(typedRetired, runWith(headline(7, 'borderline'), read(RAN, headline(7, 'borderline'))), { whatIf: { pick: 'new', bundle: [TOTAL], view: readyView(own, G_READING, extras) } })
    const alt = w.facts!.find((x) => x.side === 'alternative')!
    expect(said(alt.facts[2]!)).toContain(
      CHANGES('Guardrails', 'about 3 of 100', 'about 6 of 100', 'After it raised spending above this what-if', 'After it cut spending below this what-if'),
    )
    // The other plan's run-outs are "this what-if's" too, never "your plan's".
    expect(said(alt.facts[2]!)).toContain('Spending this what-if sets: ~$59,600 | ~$51,500; ')
    expect(said(alt.facts[2]!)).not.toContain('your plan sets')
    expect(alt.facts[2]!.text).toContain(STEADY_HALF)
    expect(alt.facts[1]!.text).toContain('With Guardrails, cuts and raises stop at 80, by Alex’s age (by Sam’s, once Sam is on their own).')
    expect(alt.facts[1]!.text, 'the drawer sets your plan’s ages, not a what-if’s').not.toContain('you can change')
    expect(w.facts!.find((x) => x.side === 'compared')!.facts[1]!.text).toContain('. You can change that age in Retirement expenses, under Profile → Expenses.')
  })

  it('U10’s fix round 2 on the real engine at state 05’s settings (the walk’s Living drawer Save: a typed 4.5% start, the skip off) and as shipped: the counts the replay measured, in the page’s words', () => {
    const d = DEV_SEEDS.budgetguardrails
    const form0 = livingFormFrom(d)
    if (form0.style !== 'guardrails') throw new Error('[test setup] budgetguardrails is not on Guardrails')
    const saved = buildLiving(d, form0, { ...form0, guardrails: { ...form0.guardrails, skipInflationAfterLoss: false, start: 'typed', typedRate: stagedShare(0.045) } })
    if (!saved.ok) throw new Error('[test setup] the drawer refused the save')
    const run = realRun(saved.draft)
    const f = run.ruleSummary?.kind === 'read' ? run.ruleSummary.facts : undefined
    // 578 run out, 69 lost (all above the plan), 114 saved (all under it): re-measured 2026-12-24. With cash steady at the bonds'
    // own 1% average 568 would run out; its lower return adds 10. It was 578 too while cash grew and swung as bonds.
    expect([f?.futures, f?.runOuts, f?.lostFutures, f?.lostFuturesAbovePlan, f?.savedFutures, f?.savedBelowPlan, f?.deepest?.ranOut]).toEqual([2000, 578, 69, 69, 114, 114, true])
    // Fact 3's block on that state (U4's engine), as the fixture `RAN` carries it.
    expect(f?.afterRunOut).toEqual(RAN.afterRunOut)
    const v = view(saved.draft, run)
    // R4 of the U11 cold read: that state's start year draws about 3.9% of savings against the 4.5% typed, a bar at 86%,
    // between the lines (its own rule lane, as the Shell asks it), so the short tail keeps "Guardrails reacts to the markets."
    const lane = realRuleSteady(saved.draft)
    expect(lane.kind === 'ready' && lane.value.kind === 'rows' ? ruleStartOf(lane.value.rows)?.sits : null).toBe('between')
    expect(v.sharedRule!.caption).toBe(`${RAN_LEAD} ${SHORT_TAIL}`)
    expect(v.facts![0]!.facts[1]!.text).toContain(PINNED_05)
    expect(said(v.facts![0]!.facts[2]!)).toBe(RAN_FACT3)
    // As shipped (a worked-out start, the skip on): none lost, 374 saved (18.7 → about 19), the skip-on words.
    const shipped = realRun(d)
    const sf = shipped.ruleSummary?.kind === 'read' ? shipped.ruleSummary.facts : undefined
    expect([sf?.lostFutures, sf?.lostFuturesAbovePlan, sf?.savedFutures, sf?.savedBelowPlan]).toEqual([0, 0, 374, 374])
    // `budgetguardrails`' own essentials in both bases, where the fixture carries `retired`'s hold; its medical card answered.
    // The fixture's figures are the 3.2% path's. With medical growth, the 2027 figures and cash’s own return (2026-12-24) 249 of 2,000 run out (12.45 → about 12; 244 while cash grew as bonds),
    // past 1 in 10. So the 1-in-10 pick runs out, the caption leads with the run-outs and fact 3 closes on the steady half.
    // 5 of the 933 years after a run-out for one of you leave nothing (0.54 → about 1 of 100), in 2 futures.
    const again: readonly (readonly [string, string])[] = [
      ['About 9 of 100 futures run out', 'About 12 of 100 futures run out'],
      ['about 9 of 100 after. So about 91 of 100 last: the heading’s 9 of 10.', `about 12 of 100 after. So about 88 of 100 last: the heading’s 9 of 10.`],
      ['~$21,100', '~$11,500'],
      ['~$11,400', '~$4,200'],
      ['Futures with a year like this (A future can be in both columns): fewer than 1 of 100 | about 7 of 100', 'Futures with a year like this (A future can be in both columns): about 1 of 100 | about 10 of 100; Futures with a year of nothing to spend: fewer than 1 of 100 | fewer than 1 of 100'],
      ['about 21 of 100', 'about 19 of 100'],
      ['less than the part of your spending that can’t be cut.', `less than your Essential lines. ${STEADY_HALF}`],
      ['The part of your spending that can’t be cut: $46,800 | $35,100', 'Your Essential lines: $41,600 | $38,000'],
    ]
    for (const [was] of again) expect(G_RUN_OUTS.split(was), was).toHaveLength(2)
    expect([sf?.runOuts, sf?.deepest?.ranOut]).toEqual([249, true])
    expect(said(view(d, shipped).facts![0]!.facts[2]!)).toBe(
      again.reduce((t, [was, now]) => t.replace(was, () => now), G_RUN_OUTS),
    )
    // Two 2,000-future runs with the rule's pass: their own budget.
  }, 120_000)

  it('R4 of the U11 cold read on the real engine: `budgetguardrails` at the walk’s typed 8% starts under the raise line, so its caption says a raise is due whatever the market does, never "Guardrails reacts to the markets"', () => {
    const d = DEV_SEEDS.budgetguardrails
    const form0 = livingFormFrom(d)
    if (form0.style !== 'guardrails') throw new Error('[test setup] budgetguardrails is not on Guardrails')
    const saved = buildLiving(d, form0, { ...form0, guardrails: { ...form0.guardrails, start: 'typed', typedRate: stagedShare(0.08) } })
    if (!saved.ok) throw new Error('[test setup] the drawer refused the save')
    const lane = realRuleSteady(saved.draft)
    // Its start year draws about 3.9% of savings against the 8% typed: a bar at about 48%, under the raise line at 80%.
    const start = lane.kind === 'ready' && lane.value.kind === 'rows' ? ruleStartOf(lane.value.rows) : undefined
    expect(start?.sits).toBe('raise')
    const caption = view(saved.draft, realRun(saved.draft)).sharedRule!.caption
    expect(caption).toContain(`At the starting share you entered, Guardrails has a raise due in ${d.startCalendarYear} whatever the market does`)
    expect(caption).not.toContain('reacts to the markets')
  }, 120_000)
})

describe('Gap 9’s U7: the spending rule’s date on Probability (the date route)', () => {
  // `dip`'s working couple (Alex and Sam, a budget) on Guardrails, its entered (lifestyle) date at offset 5. Each offset's
  // own four facts differ (the drift reads 80% + the offset, the low year's dollars climb $100 an offset, 20 more futures run
  // out an offset: 5 of 100 at offset 0, one more in 100 each year), so a block that read the wrong candidate prints the
  // wrong figure.
  const G_DIP: ScenarioDraft = { ...DIP, spendingStyle: guardrailsAtDefaults() }
  const FC_DIP: ScenarioDraft = { ...DIP, spendingStyle: floorCeilingAtDefaults() }
  const Y0 = DIP.startCalendarYear
  const factsAt = (y: number, style: 'guardrails' | 'floor-and-ceiling' = 'guardrails'): SpendingRuleFacts => ({
    style,
    futures: 2000,
    // 40 of its 100 run-outs came by Alex's 90 among the 1,200 read then (3.3%, under 1 in 10).
    drift: { person: 0, age: 90, year: 30, ratio: 0.8 + y / 100, living: 1200, ranOutBy: 40 },
    cutFutures: 400 + y,
    anyCutFutures: style === 'guardrails' ? 420 + y : undefined,
    // Floor and Ceiling: every future with a year on a limit (pass 3), its pinned count.
    yearOnLimitFutures: style === 'guardrails' ? 300 + y : 900 + y,
    yearBelowPlanFutures: style === 'guardrails' ? 1700 + y : 1500 + y,
    yearAbovePlanFutures: 600 + y,
    yearsAbovePlanMedian: 12,
    // Guardrails: off a limit at 70%. Floor and Ceiling: ON its lower limit, 85% (no Floor and Ceiling year goes under its
    // limit, so the 70% this fixture once gave it could never happen), $51,000 of $60,000 together, $38,250 of $45,000 for
    // one. Either way every future at or below the level has a year below the plan.
    deepest:
      style === 'guardrails'
        ? { ratio: 0.7, year: 20, ruleLiving: 40_000 + 100 * y, planLiving: 60_000, futuresAtOrBelow: 1600, futuresAtOrBelowBelowPlan: 1600, atLimit: 'none', alone: false, limit: undefined }
        : {
            ratio: 0.85,
            year: 20,
            ruleLiving: 51_000,
            planLiving: 60_000,
            futuresAtOrBelow: 900 + y,
            futuresAtOrBelowBelowPlan: 900 + y,
            atLimit: 'lower',
            alone: undefined,
            limit: {
              couple: { kind: 'lower', limitLow: 51_000, limitHigh: 51_000, planLow: 60_000, planHigh: 60_000, lower: { low: 51_000, high: 51_000 }, essentials: undefined },
              alone: { kind: 'lower', limitLow: 38_250, limitHigh: 38_250, planLow: 45_000, planHigh: 45_000, lower: { low: 38_250, high: 38_250 }, essentials: undefined },
              lowerRatio: 0.85,
            },
          },
    limitsMet: style === 'guardrails' ? 'essentials' : 'lower',
    runOuts: 100 + 20 * y,
    runOutsPastCutAge: style === 'guardrails' ? 60 : undefined,
    afterDeathCutFutures: style === 'guardrails' ? 40 : undefined,
    survivorDrift: undefined,
    lostFutures: y === 6 || y === 10 ? 20 : 0,
    lostFuturesAbovePlan: y === 6 || y === 10 ? 3 : 0,
    savedFutures: 100 + y,
    savedBelowPlan: 100 + y,
  })
  const FACTS = Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) => factsAt(y))
  const noDate = (q = 0.6): DateTrackOutcome => ({ kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: curveOf(Array.from({ length: 11 }, () => q)) })
  const edgeAt10: DateTrackOutcome = {
    kind: 'window-edge-unconfirmed',
    offsetYears: 10,
    grade: { quantizedLowerBound: 0.97, survivalFraction: 0.97, marginAboveBar: 0.12 },
    nonMonotoneOffsets: [],
    curve: DIP_CURVE,
  }
  const ruleRead = (track: DateTrackOutcome, facts: readonly SpendingRuleFacts[] = FACTS, style: 'guardrails' | 'floor-and-ceiling' = 'guardrails'): DateRuleOutcome => ({ kind: 'read', style, track, facts })
  const ruledAnswer = (draft: ScenarioDraft, hero: DateTrackOutcome, rule: DateRuleOutcome | undefined, tier: 'final' | 'provisional' = 'final'): ModelAnswer =>
    ({
      kind: 'date',
      tier,
      draft,
      inputKey: 'k1',
      outcome: {
        kind: 'dates',
        tier,
        floor: hero,
        lifestyle: hero,
        windowTopYears: DATE_OFFSET_WINDOW_TOP,
        seed: 1,
        // The crowned date's band, so the plan's own reading (its ring and the difference line) is read as on a real answer.
        ...(hero.kind !== 'no-date-in-window' && hero.kind !== 'at-typed-stop' ? { band: { offsetYears: hero.offsetYears, track: 'lifestyle', fan: { byYear: [] }, outcomeState: 'on-track' } } : {}),
        ...(rule !== undefined ? { rule } : {}),
      } as unknown as DateSearchOutcome,
    }) as unknown as ModelAnswer
  const dateView = (
    draft: ScenarioDraft,
    hero: DateTrackOutcome,
    rule: DateRuleOutcome | undefined,
    over: Partial<ProbabilityInput> = {},
    tier: 'final' | 'provisional' = 'final',
    snapOver: Partial<MemoryModelSnapshot> = {},
  ) => reads(probabilityView(input(snap(draft, ruledAnswer(draft, hero, rule, tier), snapOver), { balancesYear: BALANCES_YEAR, ...over })))
  /** The same, on a plan `years` past its build year (the plan clock aged). */
  const agedView = (years: number, draft: ScenarioDraft, hero: DateTrackOutcome, rule: DateRuleOutcome | undefined) => {
    const s = snap(draft, ruledAnswer(draft, hero, rule))
    const wallCalendarYear = Y0 + years
    return reads(
      probabilityView(input(s, { balancesYear: BALANCES_YEAR, wallCalendarYear, notes: composeAnswerNotes(s, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear }) })),
    )
  }
  const UNDER_RINGS = 'Its four facts are under the rings.'
  const BELOW = 'Its four facts are below.'
  const STEADY = 'Guardrails can’t repair a plan that runs out in a steady market.'
  /** The block's one caption where the date is read with the style, at a stop year `y` years out. */
  const caption = (y: number, pointer = UNDER_RINGS, rule = 'Guardrails', share = `about ${5 + y} of 100`) =>
    `Stopping in ${Y0 + y} with ${rule}, your plan runs out of money in ${share} futures. After that, each one spends only what’s left of your income. ${rule} reacts to the markets. ${pointer}`
  /** The closest year without the style, off `noDate`'s flat curve (0.6). */
  const NEAREST = 'The closest year without Guardrails: your money lasts in about 6 of 10 futures. A date needs 9 of 10 or better from then on.'
  const HERO = confirmed(DIP_CURVE, 5, [2])
  const GATES = ['false-certainty', 'advice-verb', 'survival-claim', 'superlative'] as const
  const voiceOf = (texts: readonly string[]) => texts.flatMap((t) => lintCopy(t, GATES).map((v) => `${v.gate}: ${v.match} in “${t}”`))

  it('sooner: the block is one caption, your plan’s run-outs at the style’s OWN stop year (offset 3, not 5), with no second date and no price; the facts are headed with that date', () => {
    const v = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)))
    expect(v.ruleDate).toEqual({ id: 'probability-rule-date', label: 'Your plan with Guardrails', state: 'sooner', provisional: false, line: null, caption: caption(3), describesCompared: true })
    // The column's own lines leave with the lead saying both dates; with none of them at its head, no note is promoted to it.
    expect(v.metrics.lines.join(' ')).not.toMatch(/Stopping in|sooner|closest year/)
    expect(v.metrics.noClause).toBe(true)
    // The facts, the left column's last block: one group, your plan's, headed with the rule and its date, at offset 3.
    expect(v.facts).toHaveLength(1)
    const g = v.facts![0]!
    expect(g.side).toBe('both')
    // Headed with the rule track's own odds at its own date (pass 4): 0.80 at offset 3 is about 8 of 10, never the entered
    // date's 9 of 10.
    expect(g.heading).toBe(`Stopping at your date with Guardrails, ${Y0 + 3}: about 8 of 10 futures`)
    expect(g.heading.endsWith(dateOddsText(DIP_CURVE[3]!.quantizedLowerBound))).toBe(true)
    expect(g.facts[0]!.text.startsWith('When Alex is 90, the middle future spends 83% of what your plan spends that year.')).toBe(true)
    // The low year at offset 3 (pass 5: an exact sentence, its base beside its dollars): 1,600 of 2,000 at or below 70%,
    // so the tie's count stands in for "1 in 10", in a year both are living.
    expect(g.facts[1]!.paras[1]!.endsWith('With Guardrails, about 80 of 100 futures run out of money or have a year at 70% or less of what your plan spends. That’s about $40,300 a year instead of about $60,000 for the two of you.')).toBe(true)
    expect(g.facts[2]!.close === STEADY, 'the steady half the caption leaves out').toBe(true)
  })

  it('the same date and a later one: the same caption, each at its own stop year', () => {
    const same = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 5)))
    expect([same.ruleDate?.state, same.ruleDate?.line, same.ruleDate?.caption]).toEqual(['same', null, caption(5)])
    expect(same.facts![0]!.heading).toBe(`Stopping at your date with Guardrails, ${Y0 + 5}: about 9 of 10 futures`)
    const later = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 7)))
    expect([later.ruleDate?.state, later.ruleDate?.line, later.ruleDate?.caption]).toEqual(['later', null, caption(7)])
    expect(later.facts![0]!.heading).toBe(`Stopping at your date with Guardrails, ${Y0 + 7}: about 9 of 10 futures`)
    // That its odds take longer is the note under the date, said there once, and never with a cause.
    expect(later.intro.lines.here).toEqual(['With Guardrails, your odds take longer to reach 9 of 10.'])
    for (const v of [same, later]) expect(v.facts![0]!.facts[2]!.close === STEADY).toBe(true)
  })

  it('no date with the style, with one without it or with none: the same caption at the last year B9 tries, and the four facts read there, under a heading that calls it that and never a date', () => {
    for (const [hero, state, lines] of [
      [HERO, 'none-with', []],
      [noDate(), 'neither', [NEAREST]],
    ] as const) {
      const v = dateView(G_DIP, hero, ruleRead(noDate()))
      expect([v.ruleDate?.state, v.ruleDate?.line, v.ruleDate?.caption]).toEqual([state, null, caption(10)])
      const g = v.facts![0]!
      expect(g.heading).toBe(`Stopping in ${Y0 + 10} with Guardrails, the last year B9 tries: about 6 of 10 futures`)
      expect(g.facts).toHaveLength(4)
      expect(g.facts[0]!.text.startsWith('When Alex is 90, the middle future spends 90% of what your plan spends that year.')).toBe(true)
      expect(JSON.stringify(g), 'no sentence there calls the year a date').not.toMatch(/\bdate\b/)
      expect(g.words).toBeUndefined()
      expect(v.metrics.lines.filter((l) => l.includes('closest year'))).toEqual(lines)
      expect(v.metrics.noClause).toBe(lines.length === 0 ? true : undefined)
    }
  })

  it('found only with the style: the caption at its date, under the closest year without it; a search whose best year is at the top of the scale says so with no “about”', () => {
    const only = dateView(G_DIP, noDate(), ruleRead(confirmed(DIP_CURVE, 4)))
    expect([only.ruleDate?.state, only.ruleDate?.line, only.ruleDate?.caption]).toEqual(['only-with', null, caption(4)])
    expect(only.metrics.lines[0]).toBe(NEAREST)
    expect(only.metrics.noClause).toBeUndefined()
    expect(dateView(G_DIP, noDate(0.97), ruleRead(confirmed(DIP_CURVE, 4))).metrics.lines[0]).toBe('The closest year without Guardrails: your money lasts in better than 9 of 10 futures. But a later year falls back under 9 of 10.')
    // Odds by stop year's notes say it in the same words; with no style, today's.
    expect(dateView(G_DIP, noDate(), ruleRead(confirmed(DIP_CURVE, 4)), { chart: 'odds' }).odds!.notes[0]).toBe(NEAREST)
    const plain = (chart: 'rings' | 'odds') => reads(probabilityView(input(snap(DIP, ruledAnswer(DIP, noDate(), undefined)), { chart })))
    const TODAY = 'The closest year: your money lasts in about 6 of 10 futures. A date needs 9 of 10 or better from then on.'
    expect([plain('rings').metrics.lines[0], plain('odds').odds!.notes[0]]).toEqual([TODAY, TODAY])
  })

  it('a style’s date in the last year B9 tries: the note under the page’s lead says no later year can confirm it, joined to any other note there, and the block doesn’t say it again', () => {
    const later = dateView(G_DIP, HERO, ruleRead(edgeAt10))
    expect(later.intro.lines.here).toEqual([`${slots.dateWindowEdgeNote(Y0 + 10)} With Guardrails, your odds take longer to reach 9 of 10.`])
    const only = dateView(G_DIP, noDate(), ruleRead(edgeAt10))
    expect(only.intro.lines.here).toEqual([slots.dateWindowEdgeNote(Y0 + 10)])
    for (const v of [later, only]) expect(v.ruleDate?.caption).toBe(caption(10))
  })

  it('the caption names its calendar year on any plan clock: at today, and on an aged plan, a year already past and this one', () => {
    expect(dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 0))).ruleDate?.caption).toBe(caption(0))
    for (const y of [0, 2, 3, 4]) expect(agedView(3, G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, y))).ruleDate?.caption).toBe(caption(y))
  })

  it('provisional: the block carries the mark the final answer clears and prints no tag of its own, since the line beside the page’s title says it; the block is never spoken, on any tier: the Shell speaks the date with the answer', () => {
    const prov = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), {}, 'provisional')
    const fin = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)))
    expect([prov.ruleDate?.provisional, fin.ruleDate?.provisional]).toEqual([true, false])
    expect([prov.intro.eyebrow, fin.intro.eyebrow]).toEqual([copy.answerProvisionalTag, undefined])
    expect(prov.ruleDate).toEqual({ ...fin.ruleDate, provisional: true })
    expect([prov.intro.lead, prov.intro.price]).toEqual([fin.intro.lead, fin.intro.price])
    for (const v of [prov, fin, dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), {}, 'final', { refiguring: true })]) expect(v.ruleSpoken).toEqual({})
    // The facts group holds no reserve on this route (on the phone it sits before the key-metric column).
    expect(fin.facts![0]!.reserve).toEqual([])
  })

  it('unread (R16): a failed pass says so in the retired route’s words, never the engine’s reason; a style that built no rule names its cause', () => {
    const v = dateView(G_DIP, HERO, { kind: 'unread', style: 'guardrails', reason: 'candidate Y=3: [engine] the rule’s pass failed' })
    expect(v.ruleDate).toMatchObject({ state: 'unread', label: 'Your plan with Guardrails', line: 'Your date with Guardrails: not worked out.' })
    expect(v.ruleDate?.caption).toBe('B9 couldn’t work out the count with Guardrails. The ring shows your plan without the style.')
    expect(v.facts![0]!.heading).toBe('Your plan, with Guardrails: not worked out')
    expect(JSON.stringify(v)).not.toContain('[engine]')
    // With no date as entered either, the nearest line names the side it speaks for.
    const none = dateView(G_DIP, noDate(), { kind: 'unread', style: 'guardrails', reason: 'x' })
    expect(none.metrics.lines[0]).toBe(NEAREST)
    expect(none.ruleDate?.line).toBe('Your date with Guardrails: not worked out.')
    // `datenc` (no budget) on Guardrails with its hold figure blank: the run builds no rule, and the block says why.
    const { holdFigureReal: _h, ...noHold } = DEV_SEEDS.datencguardrails
    const hold = dateView(noHold as ScenarioDraft, HERO, undefined)
    expect(hold.ruleDate?.caption).toBe(
      'B9 can’t work out the count with Guardrails yet. It needs to know how much of your spending can’t be cut. Retirement expenses asks it, under Profile → Expenses. The ring shows your plan without the style.',
    )
  })

  it('Floor and Ceiling on the date route: the same caption under its own name, its facts headed with its date', () => {
    const v = dateView(FC_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3), FACTS.map((_, y) => factsAt(y, 'floor-and-ceiling')), 'floor-and-ceiling'))
    expect([v.ruleDate?.label, v.ruleDate?.line, v.ruleDate?.caption]).toEqual(['Your plan with Floor and Ceiling', null, caption(3, UNDER_RINGS, 'Floor and Ceiling')])
    expect(v.facts![0]!.heading).toBe(`Stopping at your date with Floor and Ceiling, ${Y0 + 3}: about 8 of 10 futures`)
    expect(v.intro.lead).toBe(`Your date is about 3 years out, around ${Y0 + 3}, with your Floor and Ceiling. Without it, around ${Y0 + 5}.`)
  })

  it('the year after a run-out’s U6 on the date route: fact 3’s figure reads the rule date’s OWN candidate’s block (offset 3, not its neighbours’); where fact 1 prints no share, neither does the price under the date', () => {
    // Each candidate's block differs: the two of you paid $20,000 + $1,000 an offset, from 20 futures an offset (offset 3:
    // $23,000 from 80 of 2,000 futures, 4.0 → about 4 of 100).
    const withBlocks = FACTS.map((f, y) => ({
      ...f,
      afterRunOut: {
        couple: {
          livingPaid: 20_000 + 1_000 * y, livingEntered: 60_000, essentialsLow: 20_000, essentialsHigh: 20_000, years: 10 + y, futures: 20 * (y + 1), yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 9,
        },
      },
    }))
    const v = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3), withBlocks))
    const f3 = said(v.facts![0]!.facts[2]!)
    expect(f3).toContain(
      `After its money runs out, a future spends only what your income leaves. Tax, health premiums, medical costs, loan payments, long-term care and purchases come out first. ${STEADY} The years after the money runs out | While you are both living; Half of those years spend: ~$23,000 or less; Spending your plan sets: ~$60,000; Futures with a year like this: about 4 of 100; Of those years, also out of money stopping in ${Y0 + 3} without Guardrails: about 69 in 100`,
    )
    for (const y of [2, 4, 5]) expect(f3, `never offset ${y}’s block`).not.toContain(`$${20 + y},000`)
    // Every candidate's fact 1 read half or more run out by Alex's 90 (600 of 1,200): no typical share in the fact, and none
    // in the price under the lead.
    const half = FACTS.map((f) => ({ ...f, drift: { ...f.drift!, ranOutBy: 600 } }))
    const h = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3), half))
    expect(h.ruleDate?.state).toBe('sooner')
    expect(h.intro.price).not.toContain('typically')
    expect(h.facts![0]!.facts[0]!.text.startsWith('When Alex is 90, about 60 of 100 futures have at least one of you still living. In about 30 of 100 futures, the money has run out by then with at least one of you still living. That’s at least half of those, so B9 gives no share of your plan’s spending.')).toBe(true)
  })

  it('a household of one: the pointer says its facts are under the rings', () => {
    const one = { ...G_DIP, people: [DIP.people[0]!] } as unknown as ScenarioDraft
    expect(dateView(one, HERO, ruleRead(confirmed(DIP_CURVE, 3))).ruleDate?.caption).toBe(caption(3, 'Its facts are under the rings.'))
  })

  it('the lead, its price and its notes: the style’s date first, then the one without it; the folder tabs’ row points nowhere where the style was read, and says where the reason is where it was not; a plan with no style reads as before', () => {
    const v = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)))
    expect(v.intro).toMatchObject({
      eyebrowSeat: 'title',
      lead: `Your date is about 3 years out, around ${Y0 + 3}, with your Guardrails. Without it, around ${Y0 + 5}.`,
      price: `The cost is less spending: typically 83% of plan in ${Y0 + 30}. About 80 of 100 have a year at 70% or less. Stopping in ${Y0 + 3} without Guardrails: about 8 of 10 futures.`,
      priceSeat: 'lead',
    })
    // The dip note of the date as entered goes with that date: the years it speaks of are not the style's.
    expect(v.intro.lines.here.join(' ')).not.toContain(copy.dateNonMonotoneNote)
    for (const read of [v, dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 7))), dateView(G_DIP, HERO, ruleRead(noDate())), dateView(G_DIP, noDate(), ruleRead(noDate()))]) expect(read.intro.where).toBeUndefined()
    expect(dateView(G_DIP, noDate(), ruleRead(noDate())).intro.lead).toBe(`B9 found no date through ${Y0 + 10}, with your Guardrails or without it.`)
    const unread = dateView(G_DIP, HERO, { kind: 'unread', style: 'guardrails', reason: 'x' })
    expect(unread.intro.lead).toBe(`Your date is about 5 years out, around ${Y0 + 5}. Your date with Guardrails isn’t worked out.`)
    expect(unread.intro.where).toEqual({ here: 'See why below.', elsewhere: 'Probability says why.' })
    expect(unread.intro.lines.here, 'the date as entered keeps its own notes').toEqual([copy.dateNonMonotoneNote])
    const plain = reads(probabilityView(input(snap(DIP, ruledAnswer(DIP, HERO, undefined)))))
    expect(plain.intro.lead).toBe(`Your date is about 5 years out, around ${Y0 + 5}`)
    expect([plain.intro.price, plain.intro.where]).toEqual([null, undefined])
    expect(plain.ruleDate).toBeUndefined()
    expect(plain.facts).toBeUndefined()
    expect(plain.ruleSpoken).toEqual({})
  })

  it('the caveat closes the key-metric column on a styled date plan in the rings view; on Odds by stop year, and with no style, it stays at the panel’s foot', () => {
    expect(dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3))).captionPinned).toBe(true)
    expect(dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), { chart: 'odds' }).captionPinned).toBe(false)
    expect(reads(probabilityView(input(snap(DIP, ruledAnswer(DIP, HERO, undefined))))).captionPinned).toBe(false)
  })

  it('still working, the Medicare notes stay in the key-metric column in their order, with a style, with one not worked out, and beside a what-if that holds one', () => {
    const nc = DEV_SEEDS.datenc
    const ncStyled = DEV_SEEDS.datencguardrails
    const styled = dateView(ncStyled, HERO, ruleRead(confirmed(DIP_CURVE, 5)))
    const inp = input(snap(ncStyled, ruledAnswer(ncStyled, HERO, ruleRead(confirmed(DIP_CURVE, 5)))))
    const priced = inp.notes.medicarePriced
    if (priced === null) throw new Error('[test] datenc is Medicare-priced')
    const plain = reads(probabilityView(input(snap(nc, ruledAnswer(nc, HERO, undefined)))))
    expect(plain.movedNotes).toBeUndefined()
    expect(plain.metrics.lines).toContain(priced.affirmation)
    expect(plain.footnotes[0]).toBe(priced.residual)
    expect(plain.footnotes.length, '[test setup] the residual and its appendix').toBe(2)
    expect([styled.movedNotes, styled.footnotes]).toEqual([undefined, plain.footnotes])
    expect(styled.metrics.lines).toContain(priced.affirmation)
    const unread = dateView(ncStyled, HERO, { kind: 'unread', style: 'guardrails', reason: 'x' })
    expect([unread.movedNotes, unread.footnotes]).toEqual([undefined, plain.footnotes])
    const tried = reads(probabilityView(input(snap(nc, ruledAnswer(nc, HERO, undefined)), { whatIf: { pick: 'new', bundle: [styleLever('guardrails')], view: null } })))
    expect([tried.movedNotes, tried.footnotes]).toEqual([undefined, plain.footnotes])
    // Odds by stop year keeps its footnote row as today.
    const odds = dateView(ncStyled, HERO, ruleRead(confirmed(DIP_CURVE, 5)), { chart: 'odds' })
    expect(odds.movedNotes).toBeUndefined()
    expect([...odds.noteLines, ...odds.footnotes]).toEqual([...plain.noteLines, ...plain.footnotes])
    // A styled plan with no Medicare notes (`dip`, its state clause standalone): the column is as it was.
    const dipStyled = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 5)))
    const dipPlain = reads(probabilityView(input(snap(DIP, ruledAnswer(DIP, HERO, undefined)))))
    expect(dipStyled.movedNotes).toBeUndefined()
    expect(dipStyled.metrics.lines).toEqual(dipPlain.metrics.lines.slice(1))
    expect(dipStyled.footnotes).toEqual(dipPlain.footnotes)
  })

  it('an unstyled date plan’s view is what it was: no block, no facts, no moved notes, the caveat at the foot, the lead and the column untouched', () => {
    const v = reads(probabilityView(input(snap(DEV_SEEDS.datenc, ruledAnswer(DEV_SEEDS.datenc, HERO, undefined)))))
    for (const k of ['ruleDate', 'facts', 'movedNotes', 'sharedRule'] as const) expect(v[k], k).toBeUndefined()
    expect(v.captionPinned).toBe(false)
    expect(v.intro.where).toBeUndefined()
  })

  const planOf = (k: number): WhatIfReading => ({ kind: 'offset', reading: DIP_CURVE[k]!, track: 'full' })
  const styleLever = (style: 'none' | 'guardrails' | 'floor-and-ceiling') =>
    ({ kind: 'spending-style', choice: style === 'none' ? { kind: 'none' } : { kind: 'rule', rule: style === 'guardrails' ? guardrailsAtDefaults() : floorCeilingAtDefaults() } }) as unknown as ProbabilityInput['whatIf']['bundle'][number]
  it('a style-only pair, for the tabs that compare the two sides from table lanes: each ring that reads its rule, as all retired (S21), whatever your plan’s date is; none read, no ring named', () => {
    const pair = (draft: ScenarioDraft, hero: DateTrackOutcome, rule: DateRuleOutcome | undefined, style: 'none' | 'guardrails' | 'floor-and-ceiling') =>
      dateView(draft, hero, rule, { whatIf: { pick: 'new', bundle: [styleLever(style)], view: readyView(planOf(5), planOf(5)) } }).styleOnly
    // Your plan's ring reads its Guardrails at its own year, the date sooner, later, missing or neither; the what-if's run here
    // carries no reading with its rule, so the one ring named is your plan's.
    const PLAN_RING = { kind: 'one', rule: 'Guardrails', side: 'Your plan' }
    expect(pair(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), 'floor-and-ceiling')).toEqual(PLAN_RING)
    expect(pair(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), 'none'), 'a what-if that keeps pace holds no rule').toEqual(PLAN_RING)
    expect(pair(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 7)), 'floor-and-ceiling'), 'later').toEqual(PLAN_RING)
    expect(pair(G_DIP, HERO, ruleRead(noDate()), 'floor-and-ceiling'), 'none with the style').toEqual(PLAN_RING)
    expect(pair(G_DIP, noDate(), ruleRead(noDate()), 'floor-and-ceiling'), 'neither').toEqual(PLAN_RING)
    // No ring reads a rule: your plan's not worked out, or your plan holds none and the what-if's carries none here.
    expect(pair(G_DIP, HERO, { kind: 'unread', style: 'guardrails', reason: 'x' }, 'floor-and-ceiling')).toEqual({ kind: 'unshown' })
    expect(pair(DIP, HERO, undefined, 'guardrails'), 'your plan holds none').toEqual({ kind: 'unshown' })
    const spend = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), { whatIf: { pick: 'new', bundle: SPEND_LEVER, view: readyView(planOf(5), planOf(5)) } })
    expect(spend.styleOnly, 'a pair that differs in another lever is no style-only pair').toBeUndefined()
  })

  it('the entered date’s two odds lines: on a plan with no style, today’s words; with a style not worked out, each says it is without it, the first naming its year, the second the date it counts from; read with the style, neither stands', () => {
    const clean = confirmed(DIP_CURVE, 5)
    const UNREAD = { kind: 'unread', style: 'guardrails', reason: 'x' } as const
    const plain = reads(probabilityView(input(snap(DIP, ruledAnswer(DIP, clean, undefined)))))
    expect(plain.metrics.lines.slice(0, 2)).toEqual(['Stopping then: your money lasts in about 9 of 10 futures.', 'Stopping a year sooner: your money lasts in about 8 of 10 futures.'])
    expect(plain.metrics.noClause).toBeUndefined()
    const unread = dateView(G_DIP, clean, UNREAD)
    const WITHOUT = [`Stopping in ${Y0 + 5}, without Guardrails: your money lasts in about 9 of 10 futures.`, `Stopping a year sooner than around ${Y0 + 5}, without Guardrails: your money lasts in about 8 of 10 futures.`]
    expect(unread.metrics.lines).toEqual([...WITHOUT, ...plain.metrics.lines.slice(2)])
    expect(unread.metrics.noClause).toBeUndefined()
    // Three years on, the year is still the entered date's own, never the plan clock's.
    expect(agedView(3, G_DIP, clean, UNREAD).metrics.lines.slice(0, 2)).toEqual(WITHOUT)
    const styled = dateView(G_DIP, clean, ruleRead(confirmed(DIP_CURVE, 3)))
    expect(styled.metrics.lines).toEqual(plain.metrics.lines.slice(2))
    expect(styled.halves.compared.ring.kind === 'face' && styled.halves.compared.ring.face.caption).toBe(`if you stop in ${Y0 + 3}`)
    expect(voiceOf(unread.metrics.lines.slice(0, 2))).toEqual([])
  })

  it('Odds by stop year carries the same block and its facts; there the pointer says the facts are below (they follow)', () => {
    const v = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), { chart: 'odds' })
    expect(v.chart).toBe('odds')
    expect(v.ruleDate).toEqual({ ...dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3))).ruleDate, caption: caption(3, BELOW) })
    expect(v.facts![0]!.heading).toBe(`Stopping at your date with Guardrails, ${Y0 + 3}: about 8 of 10 futures`)
  })

  it('pass 4, the facts heading carries the rule track’s own odds at the stop year the answer gives (an edge date too); unread, it stays as it was; the provisional tier reads its own grade', () => {
    // At the window's edge (0.97: the ceiling's words).
    expect(dateView(G_DIP, HERO, ruleRead(edgeAt10)).facts![0]!.heading).toBe(`Stopping at your date with Guardrails, ${Y0 + 10}: better than 9 of 10 futures`)
    expect(dateView(G_DIP, HERO, { kind: 'unread', style: 'guardrails', reason: 'x' }).facts![0]!.heading).toBe('Your plan, with Guardrails: not worked out')
    // The provisional tier: the heading from the provisional track's own grade.
    const prov = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3)), {}, 'provisional')
    expect(prov.facts![0]!.heading).toBe(`Stopping at your date with Guardrails, ${Y0 + 3}: about 8 of 10 futures`)
  })

  it('pass 5, the date route’s promise quotes the rule date’s own reading: its couple and one-person floors, floored to the dollar', () => {
    const facts = FACTS.map((f) => ({ ...f, coupleEssentials: { low: 47_000.6, high: 47_000.6 }, survivorEssentials: { low: 41_250, high: 41_250 } }))
    const v = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3), facts))
    expect(v.facts![0]!.intro).toBe(
      'Guardrails never cuts your spending below your Essential lines. That’s $47,000 a year in today’s dollars while you are both living. Once one of you is on your own, it’s $41,250. Your money can still run out.',
    )
  })

  it('every string the block, its facts and the lead can show holds the voice (copyGuard’s universal gates)', () => {
    const views = [
      dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3))),
      dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 7))),
      dateView(G_DIP, HERO, ruleRead(noDate())),
      dateView(G_DIP, noDate(), ruleRead(noDate())),
      dateView(G_DIP, HERO, ruleRead(edgeAt10)),
      dateView(G_DIP, HERO, { kind: 'unread', style: 'guardrails', reason: 'x' }),
    ]
    const texts = views.flatMap((v) => [
      v.intro.lead,
      v.intro.price ?? '',
      v.intro.where?.here ?? '',
      v.intro.where?.elsewhere ?? '',
      ...v.intro.lines.here,
      v.ruleDate!.line ?? '',
      v.ruleDate!.caption,
      ...v.metrics.lines,
      v.facts![0]!.heading,
    ])
    expect(voiceOf(texts)).toEqual([])
    expect(texts.join(' ')).not.toMatch(/\b(death|dies|died|widow)\b/i)
    expect(texts.join(' ')).not.toMatch(/about 0\b/)
  })
  // U10's fix round 2, section C (the ran-out caption council, wf_8992970e-325, and the second sitting, wf_bb695dec-cde).
  it('the date route’s one caption is the same whether or not the 1-in-10 pick ran out, and fact 3’s two counts open with the rule’s own date and close on the steady half', () => {
    // `dateguardrails` at its rule date as m3 read it on 16,000 futures: 2,305 run out (14.41 → about 14), 478 lost (2.99 →
    // about 3, every one above the plan), 1,723 saved (10.77 → about 11, every one under it); B9's own skip (on).
    const dg = (y: number): SpendingRuleFacts => ({
      ...factsAt(y),
      futures: 16_000,
      runOuts: 2305,
      runOutsPastCutAge: 2230,
      deepest: { ranOut: true, limit: undefined },
      lostFutures: 478,
      lostFuturesAbovePlan: 478,
      savedFutures: 1723,
      savedBelowPlan: 1723,
    })
    const v = dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3), FACTS.map((_, y) => dg(y))))
    expect(v.ruleDate?.state).toBe('sooner')
    expect(v.ruleDate?.caption).toBe(caption(3, UNDER_RINGS, 'Guardrails', 'about 14 of 100'))
    expect(said(v.facts![0]!.facts[2]!)).toContain(
      `What Guardrails changes, stopping in ${Y0 + 3} | Futures; Runs out of money with Guardrails, lasts without it (After it raised spending above your plan): about 3 of 100; Lasts with Guardrails, runs out of money without it (After a cut or a skipped raise took spending below your plan): about 11 of 100`,
    )
  })

  it('the caption’s count at each end of the scale: every future, more than 99 of 100, and none', () => {
    const at = (runOuts: number) => dateView(G_DIP, HERO, ruleRead(confirmed(DIP_CURVE, 3), FACTS.map((f) => ({ ...f, runOuts, runOutsPastCutAge: 0, lostFutures: 0, lostFuturesAbovePlan: 0, savedFutures: 0, savedBelowPlan: 0 }))))
    expect([2000, 1995, 0].map((n) => at(n).ruleDate?.caption)).toEqual([caption(3, UNDER_RINGS, 'Guardrails', 'all'), caption(3, UNDER_RINGS, 'Guardrails', 'more than 99 of 100'), caption(3, UNDER_RINGS, 'Guardrails', 'fewer than 1 of 100')])
    expect(at(0).facts![0]!.facts[2]!.close === STEADY, 'where nobody runs out, fact 3 still closes on it').toBe(true)
  })
})

// ── Gap 9's U9 (R23): Probability's own three (D4) and the pair fact the comparing tabs read (D5) ─────────────────────
describe('Gap 9’s U9: R23’s lines on Probability', () => {
  const G = guardrailsAtDefaults()
  const G_PLAN: ScenarioDraft = { ...RETIRED, spendingStyle: G, holdFigureReal: 0.6 * RETIRED.annualSpendingReal! }
  const G_DIP: ScenarioDraft = { ...DIP, spendingStyle: G }
  const lever = (style: 'none' | 'guardrails' | 'floor-and-ceiling') =>
    ({ kind: 'spending-style', choice: style === 'none' ? { kind: 'none' } : { kind: 'rule', rule: style === 'guardrails' ? G : floorCeilingAtDefaults() } }) as unknown as ProbabilityInput['whatIf']['bundle'][number]
  const TOTAL = SPEND_LEVER[0]!
  const current: SavedRecommendationStatus = { current: true } as unknown as SavedRecommendationStatus
  const v6 = { action: { policy: 'proportional', rothConversion: { kind: 'none' } } } as unknown as SavedRecommendationV3
  const REC_ROW = 'B9 ranked this without Guardrails.'
  const scopeRows = (h: HalfView) => h.rows.filter((r) => r.kind === 'rule-scope').map((r) => r.text)

  it('the Recommended half holds its rule row’s seat and its own line from the first frame, on either side; neither on a plan with no style', () => {
    const s = snap(G_PLAN, headlineAnswer(G_PLAN, RETIRED_RUN))
    const bundle = recommendationBundle(v6)!
    const left = reads(probabilityView(input(s, { record: { record: v6, status: current }, whatIf: { pick: 'recommended', bundle, view: null } })))
    expect(left.halves.alternative.title).toBe(copy.probabilityPickRecommended)
    expect(left.halves.alternative.rows[0]).toMatchObject({ kind: 'rule', text: 'Without Guardrails: Loading…', rule: { state: 'pending' } })
    expect(left.halves.alternative.rows[1]).toEqual({ kind: 'rule-scope', text: REC_ROW, notes: [] })
    expect(left.ruleSpoken.alternative, 'in flight: nothing to speak yet').toBeNull()
    expect(scopeRows(left.halves.compared), 'your plan keeps its own rule row, no scope row').toEqual([])
    const right = reads(probabilityView(input(s, { record: { record: v6, status: current }, compared: { pick: 'recommended', bundle, view: null } })))
    expect(right.halves.compared.rows.map((r) => r.kind)).toEqual(['rule', 'rule-scope'])
    expect(scopeRows(right.halves.compared)).toEqual([REC_ROW])
    const plain = snap(RETIRED, headlineAnswer(RETIRED, RETIRED_RUN))
    const none = reads(probabilityView(input(plain, { record: { record: v6, status: current }, whatIf: { pick: 'recommended', bundle, view: null } })))
    expect(none.halves.alternative.rows, 'no style: neither').toEqual([])
    expect(none.ruleSpoken).toEqual({})
  })

  it('Odds by stop year: on a styled plan the notes and the spoken description say each bar is as entered, after the plan caveat; on a plan with no style, as before', () => {
    const NOTE = 'Each bar is that stop year’s odds with spending as entered, without Guardrails.'
    const v = reads(probabilityView(input(snap(G_DIP, dateAnswer(G_DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })), { chart: 'odds' })))
    const notes = v.odds!.notes
    expect(notes[notes.indexOf(copy.ladderPlanCaveat) + 1]).toBe(NOTE)
    expect(v.odds!.labels.description).toBe(`${copy.oddsChartDescription} ${NOTE}`)
    const plain = reads(probabilityView(input(snap(DIP, dateAnswer(DIP, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' })), { chart: 'odds' })))
    expect(plain.odds!.notes).not.toContain(NOTE)
    expect(plain.odds!.labels.description).toBe(copy.oddsChartDescription)
    // The typed ages' T9: with two stops entered, a later bar is the plan with both moved; with one worker there is one to move.
    const typedNotes = (d: ScenarioDraft) => {
      const a = atTypedStop(dateAnswer(d, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }), 4)
      if (a.kind !== 'date') throw new Error('[test setup]')
      return reads(probabilityView(input(snap(a.draft, a), { chart: 'odds' }))).odds!.notes
    }
    const both = typedNotes(DIP)
    expect(both[both.indexOf(copy.ladderPlanCaveat) - 1]).toBe('Each bar moves both of your stops by the same number of years.')
    expect(typedNotes(DEV_SEEDS.date)).not.toContain(copy.oddsMovesBoth)
    expect(plain.odds!.notes, 'no stop entered').not.toContain(copy.oddsMovesBoth)
    // Neither chart draws the style's curve, so neither has a key line to lift above the plot on the phone.
    expect([v.odds!.key, plain.odds!.key]).toEqual([undefined, undefined])
  })

  it('a plan dated only on the essentials (`datemixed` on Guardrails): no line beside a ring calls its count “with spending as entered”, and the odds line says only what is true of both series', () => {
    const curve = curveOf([0.6, 0.86, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9])
    const floor = confirmed(curve, 1)
    const life: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: curveOf([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.8, 0.8]) }
    const at = (offsetYears: number): WhatIfReading => ({ kind: 'offset', reading: curve[offsetYears]!, track: 'floor' })
    const of = (draft: ScenarioDraft, bundle: ProbabilityInput['whatIf']['bundle'], whatIfAt: number | null = 1, over: Partial<ProbabilityInput> = {}) =>
      reads(probabilityView(input(snap(draft, dateAnswer(draft, floor, life, { offsetYears: 1, track: 'floor' })), { whatIf: { pick: 'new', bundle, view: whatIfAt === null ? null : readyView(at(whatIfAt), at(1)) }, ...over })))
    const mixed = DEV_SEEDS.datemixed
    const styled = { ...mixed, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft
    const FOOD = { kind: 'spending', op: 'remove', lineId: 'line-food' } as unknown as ProbabilityInput['whatIf']['bundle'][number]
    const SCOPE = (rule: string) => `These differ only in how spending reacts to the markets. Both rings use the essentials alone, without ${rule}, so no difference shows here.`
    // A style-only pair, on a styled plan and on one whose what-if alone holds a style.
    expect(of(styled, [lever('floor-and-ceiling')]).metrics.difference).toBe(SCOPE('either side’s spending style'))
    expect(of(mixed, [lever('guardrails')]).metrics.difference).toBe(SCOPE('Guardrails'))
    // Another lever: the even line, the uneven one, the half's own row and the hidden reserve.
    const even = of(styled, [FOOD])
    expect(even.metrics.difference).toBe(`Both show ${dateOddsText(curve[1]!.quantizedLowerBound)} on the essentials alone.`)
    expect(of(styled, [FOOD], 0).metrics.difference).toBe('On the essentials alone, your plan shows about 9 of 10 futures and new what-if shows about 6 of 10 futures.')
    expect(scopeRows(even.halves.alternative)).toEqual(['Uses the essentials alone, without Guardrails, like your plan’s ring.'])
    const odds = of(styled, [], null, { chart: 'odds' }).odds!
    expect(odds.series.map((x) => x.name), '[test setup] both series are drawn').toEqual([copy.oddsSeriesHero, copy.oddsSeriesFloor])
    expect(odds.notes).toContain('Each bar is that stop year’s odds, without Guardrails.')
    expect(odds.labels.description).toBe(`${copy.oddsChartDescription} Each bar is that stop year’s odds, without Guardrails.`)
    // This search carried no reading of the style, so the date line above the rings is the plan's own, and says so; nothing on
    // the page calls a figure as entered.
    expect(even.intro.lead).toBe('B9 found no date through 2036, with what you’ve entered so far. Your date with Guardrails isn’t worked out.')
    for (const v of [even, of(styled, [lever('floor-and-ceiling')]), of(styled, [FOOD], 0)]) expect(JSON.stringify({ ...v, intro: undefined })).not.toContain('spending as entered')
    // With no style anywhere the even line and the finer count, which says both were read on the essentials.
    expect(of(mixed, [FOOD]).metrics.difference).toBe(`Both show ${dateOddsText(curve[1]!.quantizedLowerBound)}. On the essentials alone, out of 100 futures, both last in about 86.`)
  })

  it('Odds by stop year where the answer reads the style: the plan without it marks the date without the style, printed, spoken and in the notes; the labels have room for it', () => {
    const { sooner, sameFewer, noneWith } = STYLED_WORKING
    const oddsOf = (answer: ModelAnswer) => {
      if (answer.kind !== 'date') throw new Error('[test setup]')
      return reads(probabilityView(input(snap(answer.draft, answer), { chart: 'odds' }))).odds!
    }
    const crownOf = (o: ReturnType<typeof oddsOf>, id: 'style' | 'hero') => o.series.find((x) => x.id === id)!.columns.find((c) => c.isCrown)!
    const o = oddsOf(sooner.answer)
    expect([crownOf(o, 'hero').year, crownOf(o, 'hero').lines, crownOf(o, 'hero').inline]).toEqual([2035, ['Date without', 'Guardrails', '9 of 10'], 'Date without Guardrails · 9 of 10'])
    expect(crownOf(o, 'hero').describe).toBe('Stopping in 2035, the date without your Guardrails: your money lasts in about 9 of 10 futures. 2035 is the first year whose odds, and every later year’s, are at or above the line.')
    expect(o.labels.gutter, 'Guardrails’ own label column (council N’s Q2)').toEqual({ wide: 19, narrow: 7.5, narrowBelow: 43 })
    // The two notes about that date, each naming its year and whose it is.
    expect(oddsOf(sameFewer.answer).notes).toContain('Without Guardrails, at least one earlier year is on track, but a year after it isn’t. So the date is 2031. Health costs before Medicare are the usual reason.')
    expect(oddsOf(noneWith.answer).notes).toContain('Without Guardrails, 2036 is the last year B9 tries, so no later year can confirm it.')
    // Not worked out, and no style at all: the date is yours, in today's words; only a plan that holds a style takes the room.
    for (const [answer, gutter] of [
      [STYLED_ENTERED.dateFailed.answer, { wide: 19, narrow: 7.5, narrowBelow: 43 }],
      [UNSTYLED.working, ODDS_GUTTER_PLAIN],
    ] as const) {
      expect([crownOf(oddsOf(answer), 'hero').lines, oddsOf(answer).labels.gutter]).toEqual([['Your date', '9 of 10'], gutter])
      expect(crownOf(oddsOf(answer), 'hero').describe).toContain('That’s your date: the first year')
      expect(oddsOf(answer).series.map((x) => x.id)).not.toContain('style')
    }
  })

  it('the pair fact for the comparing tabs: a style AND another lever (in any order), never a style-only pair or a pair alike in style', () => {
    const s = snap(G_PLAN, headlineAnswer(G_PLAN, RETIRED_RUN))
    const of = (bundle: ProbabilityInput['whatIf']['bundle']) => reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle, view: null } }))).styleAndOther
    expect(of([lever('floor-and-ceiling'), TOTAL])).toBe(true)
    expect(of([TOTAL, lever('none')])).toBe(true)
    expect(of([lever('floor-and-ceiling')]), 'style-only').toBeUndefined()
    expect(of([TOTAL]), 'alike in style').toBeUndefined()
    expect(of([lever('guardrails'), TOTAL]), 'the plan’s own style again: alike').toBeUndefined()
  })
})

// ── U10: both curves on Odds by stop year (council B's Q5, S25; the headline plan's U10) ──────────────────────────────
// Over every still-working fixture, each read from a real recorded search whose two curves part: the style's curve leads,
// solid; the plan without it is hatched and marks the date as entered; the essentials, where drawn, are dotted. Every bar of
// the style's curve says its own year, its own count and, behind S1's gate at that year, its own year's price.
describe('U10 · Odds by stop year draws the style’s own curve where the answer reads it', () => {
  type Fixture = (typeof STYLED_WORKING)[keyof typeof STYLED_WORKING]
  const dated = (a: ModelAnswer) => {
    if (a.kind !== 'date' || a.outcome.kind !== 'dates' || a.outcome.rule?.kind !== 'read') throw new Error('[test setup] a styled date answer')
    return { draft: a.draft, outcome: a.outcome, rule: a.outcome.rule }
  }
  const viewOf = (a: ModelAnswer, wallCalendarYear?: number) => {
    if (a.kind !== 'date') throw new Error('[test setup] a date answer')
    const s = snap(a.draft, a)
    const wall = wallCalendarYear ?? a.draft.startCalendarYear
    const notes = composeAnswerNotes(s, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear: wall })
    return reads(probabilityView(input(s, { chart: 'odds', wallCalendarYear: wall, notes })))
  }
  const ruleName = (f: Fixture) => (dated(f.answer).draft.spendingStyle!.style === 'guardrails' ? 'Guardrails' : 'Floor and Ceiling')
  const ALL = Object.entries(STYLED_WORKING) as [keyof typeof STYLED_WORKING, Fixture][]
  const HAS_DATE = new Set(['sooner', 'same', 'later', 'only-with'])

  it.each(ALL)('%s: the style leads solid, the plan without it hatched, the essentials dotted; each named', (_k, f) => {
    const v = viewOf(f.answer)
    const rule = ruleName(f)
    const split = dated(f.answer).outcome.floor !== dated(f.answer).outcome.lifestyle
    const series = v.odds!.series
    expect(series.map((x) => [x.id, x.pattern, x.name])).toEqual([
      ['style', 'solid', `Odds with your ${rule}`],
      ['hero', 'hatch', `Odds without ${rule}`],
      ...(split ? [['floor', 'dots', 'Odds on the essentials alone']] : []),
    ])
    // The key line says only what the legend cannot: on three series that the essentials are without the style, and on
    // every styled chart what a paler bar means; it is the chart's key (above the plot on the phone). R23's older line is gone.
    const note = `${split ? `Dotted bars are the essentials alone, without ${rule}. ` : ''}Paler bars are below the line or don’t hold.`
    expect(v.odds!.notes).toContain(note)
    expect(v.odds!.key).toBe(note)
    expect(v.odds!.notes.some((n) => n.startsWith('Solid bars')), 'the legend names the series, so no line repeats it').toBe(false)
    expect(v.odds!.notes.some((n) => n.startsWith('Each bar is that stop year’s odds'))).toBe(false)
    expect(v.odds!.labels.description).toBe(`${copy.oddsChartDescription} ${note}`)
    // Every bar of each series prints its count; none says "10 of 10".
    for (const x of series) for (const c of x.columns) expect(c.inline).toContain(c.rung >= 10 ? 'better than 9 of 10' : `${c.rung} of 10`)
    expect(JSON.stringify(series)).not.toMatch(/\b10 of 10\b/)
  })

  it.each(ALL)('%s: exactly one bar says “your date”, the style’s at the headline year; none where the style has no date', (_k, f) => {
    const v = viewOf(f.answer)
    const said = v.odds!.series.flatMap((x) => x.columns.filter((c) => c.lines.includes(copy.ladderCrownLabel)).map((c) => [x.id, c.year]))
    const spoken = v.odds!.series.flatMap((x) => x.columns.filter((c) => /your date/.test(c.describe)).map((c) => [x.id, c.year]))
    const want = HAS_DATE.has(f.expect.state) ? [['style', f.expect.year]] : []
    expect(said, f.name).toEqual(want)
    expect(spoken, f.name).toEqual(want)
    // The date without the style, where the plan without it has one: on its own hatched bar, never the style's, the style's
    // name whole on its own line, and the style's own label column on a wide and a narrow chart (council N's Q2).
    const crown = slots.ladderCrownWithout(ruleName(f))
    const entered = v.odds!.series.flatMap((x) => x.columns.filter((c) => c.isCrown && c.lines[0] === crown[0]).map((c) => [x.id, c.year, c.lines.slice(0, 2), c.inline.split(' · ')[0]]))
    expect(entered, f.name).toEqual(
      f.expect.enteredYear === null || f.expect.state === 'only-with' || f.expect.state === 'neither' ? [] : [['hero', f.expect.enteredYear, crown, `Date without ${ruleName(f)}`]],
    )
    expect(v.odds!.labels.gutter, f.name).toEqual(ruleName(f) === 'Guardrails' ? { wide: 19, narrow: 7.5, narrowBelow: 43 } : { wide: 22, narrow: 8, narrowBelow: 46 })
  })

  it.each(ALL)('%s: each bar of the style’s curve names its own year and count, and its own year’s price wherever S1 owes one, Guardrails’ in the like-for-like form; the list under the chart holds every one of those prices, the same words', (_k, f) => {
    const { draft, outcome, rule } = dated(f.answer)
    const name = ruleName(f)
    const v = viewOf(f.answer)
    const style = v.odds!.series[0]!
    const pick = name === 'Guardrails' ? 'like-for-like' : 'first'
    expect(style.columns).toHaveLength(rule.track.curve.length)
    for (const c of style.columns) {
      const at = c.year - draft.startCalendarYear
      const withIt = Math.round(rule.track.curve[at]!.quantizedLowerBound * 10)
      const without = Math.round(outcome.lifestyle.curve[at]!.quantizedLowerBound * 10)
      expect(c.rung, `${f.name} ${c.year}`).toBe(withIt)
      expect(c.describe.startsWith(`Stopping in ${c.year} with ${name}: your money lasts in ${withIt >= 10 ? 'better than 9 of 10' : `about ${withIt} of 10`} futures`), `${f.name} ${c.year}: ${c.describe}`).toBe(true)
      // That year's own facts, read off the engine's answer at that offset (never the headline's), through the one price.
      const gained = c.isCrown && (f.expect.state === 'sooner' || f.expect.state === 'only-with')
      const pair = {
        ruled: { kind: 'offset', reading: rule.track.curve[at]!, track: 'full' },
        entered: { kind: 'offset', reading: outcome.lifestyle.curve[at]!, track: 'full' },
        facts: rule.facts[at]!,
        dateGained: gained,
      } as const
      const price = stopYearPrice(pair, draft, c.year, 'line', pick)
      const owed = rule.facts[at]!.yearBelowPlanFutures > 0 && (gained || withIt >= without)
      expect(price !== null, `${f.name} ${c.year}: S1’s gate`).toBe(owed)
      expect(c.price, `${f.name} ${c.year}: the bar carries that one value`).toBe(price)
      if (price === null) expect(c.describe, `${f.name} ${c.year}: no price where none is owed`).not.toContain('less spending')
      else expect(c.describe.endsWith(` ${price}`), `${f.name} ${c.year}: its own price`).toBe(true)
      // Council P's Q3(a): one measure down the curve, the futures below the plan leading; never a typical share or a count of
      // cuts on a Guardrails bar. Floor and Ceiling's own form is its first.
      const form = stylePriceForm(rule.facts[at]!, draft, 'line', pick).form
      expect(name === 'Guardrails' ? ['below-limit-part', 'below-low', 'below'] : ['cut-limit', 'below'], `${f.name} ${c.year}`).toContain(form)
    }
    const priced = style.columns.flatMap((c) => (c.price === null ? [] : [c.price]))
    expect(v.odds!.prices, f.name).toEqual(priced.length === 0 ? undefined : { label: `What each stop year costs with your ${name}`, items: priced })
    // The plan without the style and the essentials carry no price.
    for (const x of v.odds!.series.slice(1)) for (const c of x.columns) expect(c.price, `${f.name} ${x.id} ${c.year}`).toBeNull()
  })

  it.each(ALL.filter(([k]) => WORKING_SAID[k].line !== null && HAS_DATE.has(STYLED_WORKING[k].expect.state)))('%s: the date’s own bar reads the lead’s own facts object, Guardrails’ in the like-for-like form (council P’s Q3 amends U10’s word-for-word bar by name); Floor and Ceiling’s still says the line’s price word for word', (k, f) => {
    const v = viewOf(f.answer)
    const crown = v.odds!.series[0]!.columns.find((c) => c.isCrown)!
    const h = headlineReadingFor(f.answer)
    if (h?.kind !== 'working') throw new Error('[test setup] a dated styled answer reads working')
    const year = h.draft.startCalendarYear + h.stop.offsetYears
    expect(crown.year).toBe(year)
    const pick = h.style === 'guardrails' ? 'like-for-like' : 'first'
    expect(crown.price, f.name).toBe(stopYearPrice({ ...h, dateGained: gainsDate(h.state) }, h.draft, year, 'line', pick))
    expect(v.intro.price?.startsWith(WORKING_SAID[k].line!)).toBe(true)
    // The lead keeps its first form; on Floor and Ceiling the two are one form, so the bar's words after its year are the line's.
    if (h.style === 'floor-and-ceiling') expect(crown.price!.replace(`Stopping in ${year} comes with less spending: `, 'The cost is less spending: '), f.name).toBe(WORKING_SAID[k].line)
  })

  it('a dipped bar never names a stop year that has passed: `dip` built 2026, opened in 2027', () => {
    const bars = viewOf(STYLED_WORKING.sameFewer.answer, 2027).odds!.series[0]!.columns
    expect(bars.filter((c) => c.isDip).map((c) => c.year)).toEqual([2027])
    expect(bars[0]!.describe).toBe(
      'Stopping in 2027 with Guardrails: your money lasts in about 9 of 10 futures, at or above the line, but it doesn’t hold. A date needs odds of 9 of 10 or better in its year and every later one. Stopping in 2027 has those odds with your Guardrails. Stopping in 2028 to 2030 doesn’t. Stopping in 2027 comes with less spending: about 68 of 100 have a year below plan.',
    )
  })

  it('dateguardrails, word for word: the date’s bar, a bar two years before it at its own price, and the plan without the style beside it', () => {
    const style = viewOf(STYLED_WORKING.sooner.answer).odds!.series[0]!
    const at = (year: number) => style.columns.find((c) => c.year === year)!
    // B at 2033 (council P's measure): 13,331 of 16,000 below the plan, 83.3 → about 83 of 100; 4,140 at the essentials,
    // 25.9 → 26 of them (the probe, b9-126-u11 builder-F3 probe-working-1.txt). 2031: 13,605 (85.0) and 4,394 (27.5 → 27).
    expect(at(2033).describe).toBe(
      'Stopping in 2033 with Guardrails: your money lasts in about 9 of 10 futures. That’s your date: the first year whose odds, and every later year’s, are at or above the line. Stopping in 2033 comes with less spending: about 83 of 100 have a year below plan. 26 of them fall to your Essential lines, typically for 11 years.',
    )
    expect(at(2031).describe).toBe(
      'Stopping in 2031 with Guardrails: your money lasts in about 7 of 10 futures, below the line. Stopping in 2031 comes with less spending: about 85 of 100 have a year below plan. 27 of them fall to your Essential lines, typically for 11 years.',
    )
    expect([at(2033).inline, at(2031).inline]).toEqual(['Your date · 9 of 10', '7 of 10'])
  })

  it('a style’s year that clears and then doesn’t hold carries S8’s years, never “health costs before Medicare”; the plan without it keeps the dip’s own words', () => {
    const v = viewOf(STYLED_WORKING.noneWith.answer)
    const dip = v.odds!.series[0]!.columns.find((c) => c.year === 2029)!
    expect([dip.isDip, dip.inline]).toEqual([true, '9 of 10 · doesn’t hold'])
    expect(dip.describe).toBe(
      'Stopping in 2029 with Guardrails: your money lasts in about 9 of 10 futures, at or above the line, but it doesn’t hold. A date needs odds of 9 of 10 or better in its year and every later one. Stopping in 2029 to 2034 has those odds with your Guardrails. Stopping in 2035 or 2036 doesn’t. Stopping in 2029 comes with less spending: about 98 of 100 have a year below plan. 21 of them fall to what can’t be cut, typically for 5 years.',
    )
    for (const [, f] of ALL) for (const c of viewOf(f.answer).odds!.series[0]!.columns) expect(c.describe, `${f.name} ${c.year}`).not.toContain('health costs before Medicare')
    const enteredDip = viewOf(STYLED_WORKING.sameFewer.answer).odds!.series[1]!.columns.find((c) => c.isDip)!
    expect(enteredDip.describe).toBe(`Stopping in ${enteredDip.year} without Guardrails: your money lasts in about 9 of 10 futures. That’s at or above the line, but a later year drops below it, so it doesn’t hold.`)
  })

  it.each(ALL)('%s: a price over the plot only where the lead has no date for it: the stop year’s bar’s own words, or both ends’ where every bar reads the same odds and their prices differ (council P’s Q3(b)); only where S1 owes one', (_k, f) => {
    const v = viewOf(f.answer)
    const noDate = f.expect.state === 'neither' || f.expect.state === 'none-with'
    expect(v.intro.price === null || !noDate, `${f.name}: the lead carries no price with no date`).toBe(true)
    if (!noDate || f.expect.price === null) expect(v.odds!.price, f.name).toBeUndefined()
    else {
      const bars = v.odds!.series[0]!.columns
      const first = bars[0]!
      const last = bars.at(-1)!
      // The stop year with no date is the window's last, the last bar.
      const ends = bars.every((c) => c.rung === first.rung) && first.price !== last.price
      expect(v.odds!.price, f.name).toBe(ends ? `${first.price} ${last.price}` : last.price)
    }
  })

  it('dateshort (neither): every bar reads 8 of 10, so the price over the plot gives both ends’, word for word, each its own bar’s', () => {
    // 2026: 13,785 of 16,000 below the plan (86.2 → 86), 4,100 at the essentials (25.6 → 26), typically 11 years; 2036: 13,500
    // (84.4 → 84), 1,128 (7.05 → 7), 8 years (the probe, b9-126-u11 builder-F3 probe-working-1.txt).
    const v = viewOf(STYLED_WORKING.neither.answer)
    expect(new Set(v.odds!.series[0]!.columns.map((c) => c.rung))).toEqual(new Set([8]))
    expect(v.odds!.price).toBe(
      'Stopping in 2026 comes with less spending: about 86 of 100 have a year below plan. 26 of them fall to what can’t be cut, typically for 11 years. Stopping in 2036 comes with less spending: about 84 of 100 have a year below plan. 7 of them fall to what can’t be cut, typically for 8 years.',
    )
  })

  it('council P’s Q2: still working, Guardrails’ half beside Floor and Ceiling’s takes the like-for-like form, in print and in speech; Floor and Ceiling’s keeps its own; Guardrails beside Guardrails keeps its first form', () => {
    // Floor and Ceiling's plan (`datefloorceiling`, its date 2034) beside a Guardrails what-if, which is `dateguardrails` read
    // at that year: that fixture's own reading and facts at offset 8 (2034: 13,254 of 16,000 below the plan, 82.8 → 83;
    // 4,022 at the essentials, 25.1 → 25; typically 11 years, the probe's figures).
    const plan = STYLED_WORKING.soonerFloorCeiling.answer
    const ruleRow = (h: HalfView) => h.rows.find((r) => r.kind === 'rule')
    const GUARDRAILS_LEVER = { kind: 'spending-style', choice: { kind: 'rule', rule: guardrailsAtDefaults() } } as unknown as ProbabilityInput['whatIf']['bundle'][number]
    const g = dated(STYLED_WORKING.sooner.answer)
    const at = 8
    const pair = (bundle: ProbabilityInput['whatIf']['bundle'], answer: ModelAnswer, ruled: { reading: (typeof g.rule.track.curve)[number]; facts: SpendingRuleFacts }) => {
      const a = dated(answer)
      const offsetOf = (r: typeof ruled.reading) => ({ kind: 'offset', reading: r, track: 'full' }) as const
      const entered = offsetOf(a.outcome.lifestyle.curve[at]!)
      const value = { plan: entered, whatIf: entered, ruled: { kind: 'read', reading: offsetOf(ruled.reading), facts: ruled.facts } }
      const view: WhatIfSlotView = { kind: 'shown', many: { kind: 'ready', value, answerKey: 'a', updating: false }, steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } } as unknown as WhatIfSlotView
      const s = snap(a.draft, answer)
      return reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle, view } })))
    }
    const rival = pair([GUARDRAILS_LEVER], plan, { reading: g.rule.track.curve[at]!, facts: g.rule.facts[at]! })
    const LIKE = 'The cost is less spending: about 83 of 100 futures have a year below your plan. 25 of them fall to your Essential lines, the middle one for 11 years.'
    expect(ruleRow(rival.halves.alternative)!.rule!.price, 'the Guardrails half').toBe(LIKE)
    expect(rival.ruleSpoken.alternative, 'the same words spoken').toContain(LIKE)
    // Floor and Ceiling's half (your plan) keeps its own form: its cut count, then its limit.
    expect(ruleRow(rival.halves.compared)!.rule!.price).toMatch(/^The cost is less spending: about \d+ of 100 futures take a cut, \d+ of them to 85% of your plan/)
    // Guardrails beside Guardrails (the plan's own style, read at that year) is no rival pair: the first form that applies.
    const alike = pair([GUARDRAILS_LEVER], STYLED_WORKING.sooner.answer, { reading: g.rule.track.curve[at]!, facts: g.rule.facts[at]! })
    expect(ruleRow(alike.halves.alternative)!.rule!.price).toMatch(/^The cost is less spending: the middle future spends \d+% of your plan when/)
  })

  it('a date that has passed draws no bar and so no “your date”; the provisional answer keeps its tag', () => {
    const f = STYLED_WORKING.sooner
    const late = viewOf(f.answer, 2034)
    expect(late.odds!.series[0]!.columns.map((c) => c.year)).toEqual([2034, 2035, 2036])
    expect(JSON.stringify(late.odds!.series)).not.toMatch(/your date/i)
    const a = f.answer
    if (a.kind !== 'date' || a.outcome.kind !== 'dates') throw new Error('[test setup]')
    const prov = viewOf({ ...a, tier: 'provisional', outcome: { ...a.outcome, tier: 'provisional' } } as ModelAnswer)
    expect(prov.odds!.tag).toBe(copy.answerProvisionalTag)
    expect(prov.odds!.series.map((x) => x.id)).toEqual(['style', 'hero', 'floor'])
  })

  it('every other plan draws as before: no style, the style not worked out, the essentials’ own date', () => {
    for (const a of [UNSTYLED.working, STYLED_ENTERED.dateFailed.answer, STYLED_ENTERED.essentials.answer]) {
      const o = viewOf(a).odds!
      expect(o.series.map((x) => x.id)).not.toContain('style')
      expect(o.series.map((x) => x.pattern)).toEqual(o.series.length === 2 ? ['solid', 'hatch'] : ['solid'])
      expect(o.price).toBeUndefined()
      expect(o.notes.some((n) => n.startsWith('Solid bars'))).toBe(false)
    }
  })
})

describe('U11’s fix round, part C: the line a date needs, named (W5, D8 and W10 of the U11 cold read)', () => {
  it('S9 says what the nearest year fell short of, never "short of holding all the way through"; the on-track line carries its count; S8 opens on the date rule', () => {
    expect(slots.styledNearest('Guardrails', 7)).toBe('The closest year without Guardrails: your money lasts in about 7 of 10 futures. A date needs 9 of 10 or better from then on.')
    // A year that reached the line with none after it holding (with no date, the last year B9 tries never clears).
    expect(slots.styledNearest('Guardrails', 9)).toBe('The closest year without Guardrails: your money lasts in about 9 of 10 futures. But a later year falls back under 9 of 10.')
    expect(slots.styledNearest('Floor and Ceiling', 10)).toBe('The closest year without Floor and Ceiling: your money lasts in better than 9 of 10 futures. But a later year falls back under 9 of 10.')
    for (const n of [0, 5, 8, 9, 10]) expect(slots.styledNearest('Guardrails', n)).not.toContain('short of holding')
    expect(copy.ladderBarLabel).toBe('on track: 9 of 10 or better')
    expect(slots.styledEarlier('2029 to 2034', '2035 or 2036', 'Guardrails')).toBe(
      'A date needs odds of 9 of 10 or better in its year and every later one. Stopping in 2029 to 2034 has those odds with your Guardrails. Stopping in 2035 or 2036 doesn’t.',
    )
  })
})

describe('when Retirement expenses start, on two sides (spending by year)', () => {
  it('Pennsylvania’s clause names each half where the what-if alone starts them at the first stop, and is said once where both do', () => {
    const later = { personIndex: 0 as const, years: 3, payReal: 15_000, coversBoth: true }
    const lines = (starts: 'first-stop' | undefined): readonly string[] => {
      const d: ScenarioDraft = { ...DEV_SEEDS.datetwostops, retirementState: 'PA', laterStop: { ...later, ...(starts !== undefined ? { spendingStarts: starts } : {}) } }
      const s = snap(d, dateAnswer(d, LIFESTYLE, LIFESTYLE, { offsetYears: 5, track: 'lifestyle' }))
      const v = reads(probabilityView(input(s, { whatIf: { pick: 'new', bundle: [{ kind: 'later-stop', choice: { kind: 'later', laterStop: { ...later, spendingStarts: 'first-stop' } } }], view: null } })))
      return v.metrics.lines.filter((l) => l.includes('Pennsylvania'))
    }
    const [split] = lines(undefined)
    expect(split).toMatch(/^Your plan: B9 adds your Pennsylvania.*leaves out the tax on pay\. .*: B9 adds your Pennsylvania.*only once the first of you stops\. /)
    expect(lines('first-stop')).toHaveLength(1)
    expect(lines('first-stop')[0]).not.toContain('Your plan:')
  })
})
