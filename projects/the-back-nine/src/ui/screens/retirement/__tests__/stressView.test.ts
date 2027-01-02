import { describe, expect, it } from 'vitest'
import { buildCandidateParams, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { careCostForYear } from '@engine/longTermCare'
import { simulate } from '@engine/simulate'
import type { DateSearchOutcome, Headline, LedgerYearRow } from '@shared/model'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { ringFace } from '../../../ringReading'
import { applyStress, FIRST_YEAR_TAX_FLOOR, firstYearTaxOf, isSizedStress, planFacts, raisedTax, SIZED_STRESS_IDS, stressBases, STRESS_IDS, STRESS_RANGES, type StressBases, type StressId, type StressPlanFacts } from '@intake/stress'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING } from '../../../__tests__/styledAnswers'
import { hostReadingFor } from '../../../workbench/whatIfRun'
import { barRun, heldCombinedFits, heldFor, slotOnAnswer, START_SETTINGS, stressOffers as offersOn, type StressBarId, type StressBarRun, type StressOffers } from '../../../workbench/useStress'
import { buildDateInput, buildSpineParams, buildTableBase } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { tableRequestsOn } from '../../../workbench/tableRun'
import type { WhatIfReading } from '../../../workbench/whatIfRun'
import { RC_HUES, RC_PAIRS, RC_SERIES } from '@viz/palette'
import { barDetail, offerWords, planYearOf, risePair, sizeBase, STRESS_COLOR, STRESS_WORDS, stressTrayView, stressView, styledWhatIf, whatIfWords, type StressPageView, type StressViewInput } from '../stressView'

/**
 * Act 6 · RC11's page and tray views (plan RC11, "Test scenarios"): Baseline equals the plan's own reading as Probability
 * prints it (the ring's one composer); every bar prints its count through the copy slots and stands to the ring's arc;
 * a bar with no count yet draws no column, a failed one says why, never a borrowed count; the working route names the
 * stop year; the subsidy row is absent with no years before 65; the stopgap line rides under the chart. The engine-stresses
 * plan's U1: R9's lines (the bars at Baseline's count by name, the floor, a bar above Baseline and Combined holding it)
 * and R11's failure words; every list of stresses here reads the table, so a new stress needs no edit.
 */

const START = 2026
/** A retired seed's offers, on its facts as compiled (the spine: nobody works, so no stop offset). */
const stressOffers = (d: ScenarioDraft): StressOffers => offersOn(d, planFacts(buildSpineParams(d)!, undefined))
const headline = (n: number, state = 'on-track'): WhatIfReading => ({ kind: 'headline', headline: { xOfTen: { value: n }, outcomeState: state } as unknown as Headline })
const offset = (sf: number, offsetYears = 5, track: 'full' | 'floor' = 'full'): WhatIfReading => ({ kind: 'offset', reading: offsetReading({ offsetYears, survivalFraction: sf }, DATE_SEARCH_PATHS.final), track })

function barsOf(v: StressPageView) {
  if (v.kind !== 'bars') throw new Error(`[test] ${v.kind}`)
  return v
}
const view = (plan: WhatIfReading | null, bars: [StressBarId, StressBarRun][], offers = stressOffers(DEV_SEEDS.health), stateClause: string | null = null, more: { refiguring?: boolean; noDate?: boolean; enteredStop?: StressViewInput['enteredStop']; rule?: string } = {}) =>
  stressView({ startCalendarYear: START, plan, planClockYears: 0, offers, committed: START_SETTINGS, bars: new Map(bars), stateClause, refiguring: more.refiguring ?? false, noDate: more.noDate ?? false, enteredStop: more.enteredStop ?? null, rule: more.rule ?? null })
const ready = (reading: WhatIfReading): StressBarRun => ({ kind: 'ready', reading, updating: false })
/** The words for each stress the plan refuses, in the page's order (the table's): the tray's. */
const basesFor = (d: ScenarioDraft): StressBases => stressBases(d, buildSpineParams(d)!)
const refusedWords = (offers: StressOffers): string[] => STRESS_IDS.flatMap((id) => (offers[id] === null ? [] : [offerWords(offers[id])]))
/** Under the chart, the same stresses by name in one line (U9), or none; a missing out-of-pocket figure is its own sentence
 *  in that note, never on the not-run list (U7's Caddie walk). */
const notRunLine = (offers: StressOffers): string[] => {
  const names = STRESS_IDS.filter((id) => offers[id] !== null && offers[id].kind !== 'no-out-of-pocket').map((id) => STRESS_WORDS[id].name)
  const parts = [...(names.length === 0 ? [] : [slots.stressNotRun(names)]), ...(offers['out-of-pocket']?.kind === 'no-out-of-pocket' ? [copy.stressNotRunNoOop] : [])]
  return parts.length === 0 ? [] : [parts.join(' ')]
}

describe('stressView — the bars', () => {
  it('Baseline is the plan’s own reading, worded exactly as the ring composer words it (Probability’s count)', () => {
    for (const plan of [headline(8), headline(9, 'over-funded'), headline(0, 'already-failing'), offset(0.73)]) {
      const v = barsOf(view(plan, []))
      const face = ringFace(plan, 'as-entered', START)
      expect(v.bars[0]).toMatchObject({ id: 'baseline', role: 'baseline', name: copy.stressBaseline, count: face.centre, height: face.arc, colorIndex: STRESS_COLOR.baseline })
    }
  })

  it('every bar prints its count through the X-of-10 slots and stands to the ring’s arc; the ceiling never reads 10 of 10', () => {
    const v = barsOf(
      view(headline(8), [
        ['social-security', ready(headline(6))],
        ['out-of-pocket', ready(headline(9, 'over-funded'))],
        ['combined', ready(headline(4))],
      ]),
    )
    expect(v.bars.map((b) => [b.id, b.count, b.height])).toEqual([
      ['baseline', slots.xOfTen(8), 8],
      ['social-security', slots.xOfTen(6), 6],
      ['out-of-pocket', slots.xOfTenAtCeiling(), 9],
      ['combined', slots.xOfTen(4), 4],
    ])
    expect(v.bars.map((b) => b.role)).toEqual(['baseline', 'stress', 'stress', 'combined'])
    expect(v.bars.some((b) => /10 of 10|%/.test(b.count))).toBe(false)
    expect(v.bars[1]!.detail).toBe(slots.stressPctLess(20))
    expect(v.bars[2]!.detail).toBe(slots.stressPctHigher(50))
    expect(v.bars[1]!.point).toBe(slots.stressBarPoint(copy.stressSocialSecurity, slots.stressPctLess(20), slots.xOfTen(6)))
    expect(v.loading).toBe(false)
  })

  it('in flight: a bar keeps its last landed count under the veil, or draws no column; a failure says why and prints no count', () => {
    const v = barsOf(
      view(headline(8), [
        ['social-security', { kind: 'loading', held: headline(6) }],
        ['out-of-pocket', { kind: 'loading' }],
        ['combined', { kind: 'error' }],
      ]),
    )
    expect(v.loading).toBe(true)
    expect(v.bars.map((b) => [b.id, b.count, b.height])).toEqual([
      ['baseline', slots.xOfTen(8), 8],
      ['social-security', slots.xOfTen(6), 6],
      ['out-of-pocket', '', null],
      ['combined', '', null],
    ])
    expect(v.notes).toContain(slots.stressBarError(copy.stressCombined))
    const refused = barsOf(view(headline(8), [['social-security', { kind: 'refused', refusal: { kind: 'futures-differ', field: 'paths' } }]]))
    expect(refused.bars[1]).toMatchObject({ count: '', height: null })
    expect(refused.notes).toContain(slots.stressBarWithheld(copy.stressSocialSecurity))
    // Only that refusal means the futures differed: any other, and a withheld base, say the stress was not run.
    for (const run of [{ kind: 'refused', refusal: { kind: 'no-seed' } }, { kind: 'withheld' }] as const) {
      const notRun = barsOf(view(headline(8), [['social-security', run]]))
      expect(notRun.bars[1]).toMatchObject({ count: '', height: null })
      expect(notRun.notes).toContain(slots.stressBarNotRun(copy.stressSocialSecurity))
      expect(notRun.notes.some((n) => n.includes('same futures'))).toBe(false)
    }
  })

  it('under the chart, every stress the plan cannot run by name in one line (the tray says why), then the state clause; no stopgap line (U6, R12)', () => {
    for (const seed of [DEV_SEEDS.retired, DEV_SEEDS.health]) {
      const offers = stressOffers(seed)
      expect(barsOf(view(headline(8), [], offers, 'STATE')).notes).toEqual([...notRunLine(offers), 'STATE'])
    }
    // The refusal by hand: no run is built over a blank out-of-pocket figure (note 34), so no plan reaches it here.
    expect(notRunLine({ ...stressOffers(DEV_SEEDS.retired), 'out-of-pocket': { kind: 'no-out-of-pocket' } })).toEqual([`${slots.stressNotRun([copy.stressDropAtRetirement, copy.stressSubsidyRules])} ${copy.stressNotRunNoOop}`])
    expect(copy.stressNotRunNoOop).toBe('B9 couldn’t test medical costs. It doesn’t know how much of your spending figure they are.')
    expect(slots.stressNotRun([copy.stressOutOfPocket, copy.stressSubsidyRules])).toBe('Not tested: Medical costs and Marketplace discount. Action items says why.')
    expect(slots.stressNotRun([copy.stressSubsidyRules])).toBe('Not tested: Marketplace discount. Action items says why.')
    // A stress the tray has turned off is the reader's choice, never "not tested".
    const off = stressView({ startCalendarYear: START, plan: headline(8), planClockYears: 0, offers: stressOffers(DEV_SEEDS.retired), committed: { ...START_SETTINGS, on: { ...START_SETTINGS.on, 'out-of-pocket': false } }, bars: new Map(), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: null })
    expect(barsOf(off).notes).toEqual([slots.stressNotRun([copy.stressDropAtRetirement, copy.stressSubsidyRules])])
  })

  it('gap 9’s U9 (R23): the host’s line closes the notes after the state clause; nothing with none', () => {
    const offers = stressOffers(DEV_SEEDS.retired)
    const line = 'Every figure on this page uses spending as entered, without Guardrails. Retirement → Analysis shows your plan with Guardrails, under Probability and Retirement Details.'
    const v = stressView({ startCalendarYear: START, plan: headline(8), planClockYears: 0, offers, committed: START_SETTINGS, bars: new Map(), stateClause: 'STATE', refiguring: false, noDate: false, enteredStop: null, rule: null, ruleClause: line })
    expect(barsOf(v).notes).toEqual([...notRunLine(offers), 'STATE', line])
    expect(barsOf(view(headline(8), [], offers, 'STATE')).notes, 'no style: as it was').toEqual([...notRunLine(offers), 'STATE'])
  })

  it('an answered $0 out of pocket is the household’s own answer: on the not-run list by name, the tray saying why; a blank card keeps its own sentence, and only a plan with no budget shows one', () => {
    const zero: ScenarioDraft = { ...DEV_SEEDS.retired, health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: 0 } }
    const offers = stressOffers(zero)
    expect(offers['out-of-pocket']).toEqual({ kind: 'out-of-pocket-zero' })
    expect(offerWords(offers['out-of-pocket']!)).toBe('Medical costs: you entered $0, so there is nothing to raise. If that isn’t right, change it under Profile → Expenses.')
    const notes = barsOf(view(headline(8), [], offers)).notes
    expect(notes).toEqual(notRunLine(offers))
    expect(notes[0]).toContain(copy.stressOutOfPocket)
    expect(notes[0]).not.toContain(copy.stressNotRunNoOop)
    // The blank figure's own words, by hand: no run is built over one (note 34).
    expect(offerWords({ kind: 'no-out-of-pocket' })).toBe(
      'Medical costs: B9 doesn’t know how much of your spending figure they are, so it can’t raise them. Enter them under Profile → Expenses. That won’t change your spending.',
    )
    // Under a budget a blank card never reaches this page: the answer waits for the figure, so every budget seed carries one.
    for (const [key, d] of Object.entries(DEV_SEEDS) as [string, ScenarioDraft][]) {
      if (d.budget !== undefined) expect(d.health.oopMedicalAnnual, `${key}: a budget seed answers the out-of-pocket card`).toBeDefined()
    }
  })

  it('R9: one line names every bar at Baseline’s count, first under the chart; a bar off it, or one with no number, is never named', () => {
    const same = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(9))], ['combined', ready(headline(9))]]))
    expect(same.notes.slice(0, 1)).toEqual([slots.stressSameCount([copy.stressSocialSecurity, copy.stressOutOfPocket, copy.stressCombined], slots.xOfTen(9), false)])
    expect(slots.stressSameCount([copy.stressSocialSecurity, copy.stressOutOfPocket, copy.stressCombined], slots.xOfTen(9), false)).toBe(
      'These keep your plan at 9 of 10 futures: Social Security, Medical costs and Combined. Each can still lower your odds.',
    )
    // No size and no "by a whole step" (round 2 of the whole-file review: the spine's "9 of 10" runs 85% to 97%).
    expect(slots.stressSameCount([copy.stressSocialSecurity], slots.xOfTen(9), false)).not.toMatch(/whole step|one future in 10|a little/)
    // Two of three at Baseline's count: exactly those two, by name.
    const two = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(8))], ['combined', ready(headline(9))]]))
    expect(two.notes).toContain(slots.stressSameCount([copy.stressSocialSecurity, copy.stressCombined], slots.xOfTen(9), false))
    expect(slots.stressSameCount([copy.stressSocialSecurity], slots.xOfTen(9), false)).toBe('Social Security keeps your plan at 9 of 10 futures. It can still lower your odds.')
    // A failed bar is never "the same": the line names the two with numbers, and the failure says why on its own line.
    const failed = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(9))], ['combined', { kind: 'error' }]]))
    expect(failed.notes).toContain(slots.stressSameCount([copy.stressSocialSecurity, copy.stressOutOfPocket], slots.xOfTen(9), false))
    expect(failed.notes).toContain(slots.stressBarError(copy.stressCombined))
    // None at Baseline's count, none landed, or any still running: no line (a held count may be an older run's).
    const sameLine = (v: Extract<StressPageView, { kind: 'bars' }>) => v.notes.filter((n) => /keeps? your plan at|no stress can show fewer/.test(n))
    expect(sameLine(barsOf(view(headline(9), [['social-security', ready(headline(7))], ['combined', ready(headline(8))]])))).toEqual([])
    expect(sameLine(barsOf(view(headline(9), [])))).toEqual([])
    expect(sameLine(barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', { kind: 'loading', held: headline(9) }]])))).toEqual([])
  })

  it('the same-count line names its bars from the one whose own run reads lowest, and says so; never where the order would say nothing true', () => {
    /** A spine run's reading as the runner hands it over: the count, and the run's own survival fraction beside it. */
    const rated = (n: number, survivalFraction: number): WhatIfReading => ({ ...headline(n), survivalFraction }) as WhatIfReading
    const names = (v: Extract<StressPageView, { kind: 'bars' }>) => v.notes[0]!
    // `health` at its own seed (measured 2026-12-10 through the app's own calls): seven bars at "9 of 10" over rates from
    // 86.80% to 94.15%, Baseline 94.50%. The page's order is the table's; the line's is the runs'.
    const health = barsOf(
      view(rated(9, 0.945), [
        ['drop-now', ready(rated(9, 0.868))],
        ['higher-taxes', ready(rated(9, 0.9415))],
        ['social-security', ready(rated(9, 0.886))],
        ['longer-life', ready(rated(9, 0.9035))],
        ['higher-inflation', ready(rated(9, 0.874))],
        ['out-of-pocket', ready(rated(9, 0.9235))],
        ['lower-returns', ready(rated(9, 0.8785))],
        ['combined', ready(rated(3, 0.2895))],
      ]),
    )
    const heaviestFirst = [copy.stressDropNow, copy.stressHigherInflation, copy.stressLowerReturns, copy.stressSocialSecurity, copy.stressLongerLife, copy.stressOutOfPocket, copy.stressHigherTaxes]
    expect(names(health)).toBe(`${slots.stressSameCount(heaviestFirst, slots.xOfTen(9), true)} ${slots.stressCombinedLowerAfterSame(slots.xOfTen(3))}`)
    expect(names(health)).toBe(
      'These keep your plan at 9 of 10 futures, roughly worst first: Market drop now, Higher inflation, Lower returns, Social Security, Longer life, Medical costs and Higher taxes. Each can still lower your odds. Together the stresses hit harder: Combined shows 3 of 10 futures.',
    )
    // The chart keeps the table's order: only the line's names move.
    expect(health.bars.map((b) => b.id)).toEqual(['baseline', 'drop-now', 'higher-taxes', 'social-security', 'longer-life', 'higher-inflation', 'out-of-pocket', 'lower-returns', 'combined'])
    // No figure under the count is ever printed (the count is the product's one count).
    expect(health.notes.join(' ')).not.toMatch(/%|\d\d\.\d/)
    // Bars alike on the 1% grid keep the page's order (87.4% and 87.1% both read 87%: Social Security stays first).
    const tie = barsOf(view(rated(9, 0.945), [['social-security', ready(rated(9, 0.874))], ['lower-returns', ready(rated(9, 0.871))], ['out-of-pocket', ready(rated(9, 0.93))], ['combined', ready(rated(7, 0.7))]]))
    expect(names(tie)).toContain(slots.stressSameCount([copy.stressSocialSecurity, copy.stressLowerReturns, copy.stressOutOfPocket], slots.xOfTen(9), true))
    // Combined is ordered by its own run with the rest.
    const pair = barsOf(view(rated(9, 0.945), [['social-security', ready(rated(9, 0.93))], ['lower-returns', ready(rated(9, 0.91))], ['combined', ready(rated(9, 0.89))]]))
    expect(names(pair)).toBe('These keep your plan at 9 of 10 futures, roughly worst first: Combined, Lower returns and Social Security. Each can still lower your odds.')
    // The working route orders on the figure its count reads, the quantized lower bound.
    const working = barsOf(view(offset(0.93), [['social-security', ready(offset(0.9))], ['lower-returns', ready(offset(0.88))], ['combined', ready(offset(0.6))]]))
    expect(working.bars.slice(0, 3).map((b) => b.count)).toEqual([slots.xOfTen(9), slots.xOfTen(9), slots.xOfTen(9)])
    expect(names(working)).toContain(slots.stressSameCount([copy.stressLowerReturns, copy.stressSocialSecurity], slots.xOfTen(9), true))

    // NO ORDER, and the page's own, wherever the order would say nothing true:
    const plain = (bars: [StressBarId, StressBarRun][], plan = rated(9, 0.945)) => names(barsOf(view(plan, bars)))
    const pageOrder = slots.stressSameCount([copy.stressSocialSecurity, copy.stressLowerReturns], slots.xOfTen(9), false)
    // every bar alike on the grid (`surplus`: every run at 100%);
    expect(plain([['social-security', ready(rated(9, 0.912))], ['lower-returns', ready(rated(9, 0.908))]])).toBe(pageOrder)
    // a bar whose reading carries no rate (never a guessed order);
    expect(plain([['social-security', ready(rated(9, 0.93))], ['lower-returns', ready(headline(9))]])).toBe(pageOrder)
    // a plan reading with none;
    expect(plain([['social-security', ready(rated(9, 0.93))], ['lower-returns', ready(rated(9, 0.88))]], headline(9))).toBe(pageOrder)
    // no bar below the plan's own odds ("lowers them most" would be false);
    expect(plain([['social-security', ready(rated(9, 0.96))], ['lower-returns', ready(rated(9, 0.95))]], rated(9, 0.945))).toBe(pageOrder)
    // one bar alone;
    expect(plain([['social-security', ready(rated(9, 0.88))], ['lower-returns', ready(rated(8, 0.8))]])).toBe(slots.stressSameCount([copy.stressSocialSecurity], slots.xOfTen(9), false))
    // and the floor's line, which makes no claim about lowering.
    const floored = (sf: number): WhatIfReading => ({ ...headline(0, 'already-failing'), survivalFraction: sf }) as WhatIfReading
    expect(plain([['social-security', ready(floored(0.02))], ['lower-returns', ready(floored(0.01))]], floored(0.03))).toBe(slots.stressSameCountAtFloor([copy.stressSocialSecurity, copy.stressLowerReturns]))
    expect(slots.stressSameCount([copy.stressSocialSecurity, copy.stressLowerReturns], slots.xOfTen(9), false)).not.toMatch(/worst|roughly|first/i)
  })

  it('U10’s walk, D-H2 (fork a): no order where a single stress prints a count below Baseline’s; Combined aside', () => {
    const rated = (n: number, survivalFraction: number): WhatIfReading => ({ ...headline(n), survivalFraction }) as WhatIfReading
    // `dip`'s shape (the walk's older real/01): Baseline 9; both market drops, Social Security, higher inflation and lower
    // returns at 8; higher taxes and a longer life at 9; Combined 2. "Roughly worst first:" led with the two mildest.
    const dip = barsOf(
      view(rated(9, 0.93), [
        ['drop-now', ready(rated(8, 0.84))],
        ['drop-at-retirement', ready(rated(8, 0.82))],
        ['higher-taxes', ready(rated(9, 0.92))],
        ['social-security', ready(rated(8, 0.85))],
        ['longer-life', ready(rated(9, 0.9))],
        ['higher-inflation', ready(rated(8, 0.83))],
        ['lower-returns', ready(rated(8, 0.81))],
        ['combined', ready(rated(2, 0.2))],
      ]),
    )
    expect(dip.notes[0]).toMatch(/^These keep your plan at 9 of 10 futures: Higher taxes and Longer life\. Each can still lower your odds\./)
    expect(dip.notes.join(' ')).not.toMatch(/worst|roughly/i)
    // `health`'s shape keeps its order: every single at Baseline's count, Combined alone below it.
    const health = barsOf(view(rated(9, 0.945), [['social-security', ready(rated(9, 0.886))], ['lower-returns', ready(rated(9, 0.8785))], ['combined', ready(rated(3, 0.2895))]]))
    expect(health.notes[0]).toMatch(/^These keep your plan at 9 of 10 futures, roughly worst first: Lower returns and Social Security\./)
    // A single bar ABOVE Baseline says nothing about "worst": the order stands.
    const above = barsOf(view(rated(8, 0.84), [['social-security', ready(rated(8, 0.8))], ['lower-returns', ready(rated(8, 0.83))], ['higher-taxes', ready(rated(9, 0.9))]]))
    expect(above.notes[0]).toMatch(/^These keep your plan at 8 of 10 futures, roughly worst first: Social Security and Lower returns\./)
  })

  it('U10’s walk, D-W2 (fork a): on the phone R23’s line rides with the count lines above the chart; at his window it closes the notes', () => {
    const offers = stressOffers(DEV_SEEDS.retired)
    const line = 'RULE LINE'
    const v = barsOf(
      stressView({
        startCalendarYear: START,
        plan: headline(9),
        planClockYears: 0,
        offers,
        committed: START_SETTINGS,
        bars: new Map([['social-security', ready(headline(9))], ['combined', ready(headline(3))]]),
        stateClause: 'STATE',
        refiguring: false,
        noDate: false,
        enteredStop: null,
        rule: null,
        ruleClause: line,
      }),
    )
    expect(v.notes.at(-1), 'his window: the line closes the notes').toBe(line)
    expect(v.phone.lead).toEqual([...v.notes.slice(0, v.lead), line])
    expect(v.phone.under).toEqual(v.notes.slice(v.lead, -1))
    expect(v.phone.under).toEqual([...notRunLine(offers), 'STATE'])
    // Every note once, on one side or the other.
    expect([...v.phone.lead, ...v.phone.under].sort()).toEqual([...v.notes].sort())
    // While a run is in flight the count lines leave; the line stays above the chart.
    const loading = barsOf(stressView({ startCalendarYear: START, plan: headline(9), planClockYears: 0, offers, committed: START_SETTINGS, bars: new Map([['social-security', { kind: 'loading' }]]), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: null, ruleClause: line }))
    expect(loading.phone.lead).toEqual([line])
    // No style: the phone's lead is the count lines alone, as before.
    const plain = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['combined', ready(headline(3))]], offers))
    expect(plain.phone.lead).toEqual(plain.notes.slice(0, plain.lead))
    expect(plain.phone.under).toEqual(plain.notes.slice(plain.lead))
  })

  it('R9 (U7): Combined below every stress on its own says the stresses compound, in the same note as the same-count line', () => {
    // `health`'s shape (U7's Caddie walk): each stress at Baseline's count, Combined three steps lower.
    const v = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(9))], ['combined', ready(headline(3))]]))
    expect(v.notes[0]).toBe(`${slots.stressSameCount([copy.stressSocialSecurity, copy.stressOutOfPocket], slots.xOfTen(9), false)} ${slots.stressCombinedLowerAfterSame(slots.xOfTen(3))}`)
    // How likely "all at once" is, its own note straight after Combined's count wherever Combined reads below Baseline
    // (the 2026-12-09 Caddie leftovers, (d)): counting the stresses Combined holds and naming no size. Past two it then
    // says where a few of them can be run together (the whole-file review leftovers' (i)): the page draws no bar for a
    // few, and Edit picks which ones Combined runs at the next Refresh. With two, the pair IS Combined: the line ends
    // on "it can happen" instead (bare, it was the comfort-with-nothing-after shape the first draft was held for).
    expect(v.notes[1]).toBe('Both together is rarer than either one, but it can happen.')
    expect(slots.stressCombinedHowLikely(3)).toBe('All three together is rarer than any one, but two can pile up. Action items → Edit: leave two on to test them together.')
    expect(slots.stressCombinedHowLikely(7)).toBe('All seven together is rarer than any one, but a few can pile up. Action items → Edit: leave a few on to test them together.')
    // Each sentence stays a line of its own at his window (the fit arm reads the drawn lines): no count word makes
    // either sentence longer than the one `dip`'s frame was measured with ("seven", 64 and 58 characters).
    for (let n = 3; n <= STRESS_IDS.length; n++) {
      const [first, second] = slots.stressCombinedHowLikely(n).split('. ')
      expect(first!.length + 1, String(n)).toBeLessThanOrEqual(64)
      expect(second!.length, String(n)).toBeLessThanOrEqual(58)
    }
    // The place it names is the tray's own handle and button, and "leave … on" the drawer's own words for its list.
    expect(slots.stressCombinedHowLikely(7)).toContain(`${copy.trayHandle} → ${copy.trayEdit}: leave`)
    expect(copy.stressEditNote).toContain('left on')
    // It counts the stresses asked, a failed one included (Combined ran with it).
    const three = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(8))], ['higher-taxes', { kind: 'error' }], ['combined', ready(headline(3))]]))
    expect(three.notes).toContain(slots.stressCombinedHowLikely(3))
    // `lead` counts R9's lines at the front of the notes, the ones the phone prints above the chart: those two here,
    // none where no line reads the counts together, and none while any bar is still running (its notes hold no R9 line).
    expect(v.lead).toBe(2)
    expect(v.notes.slice(v.lead).some((n) => /keeps? your plan at|Combined shows/.test(n)), 'no count line is left under the chart').toBe(false)
    expect(barsOf(view(headline(9), [['social-security', ready(headline(7))], ['combined', ready(headline(8))]])).lead).toBe(0)
    // Combined below Baseline but level with its lowest stress: no line reads the counts together, and the how-likely note stands.
    const level2 = barsOf(view(headline(9), [['social-security', ready(headline(7))], ['out-of-pocket', ready(headline(8))], ['combined', ready(headline(7))]]))
    expect(level2.notes.slice(0, level2.lead)).toEqual([slots.stressCombinedHowLikely(2)])
    // Combined at Baseline's count, or with no number: nothing alarming to qualify, so no note.
    for (const combined of [ready(headline(9)), { kind: 'error' } as const]) {
      const calm = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(8))], ['combined', combined]]))
      expect(calm.notes.some((n) => n.includes('together is rarer')), combined.kind).toBe(false)
    }
    const running = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', { kind: 'loading', held: headline(9) }]]))
    expect(running.lead).toBe(0)
    // The same-count line already says each stress can still lower the odds (U7's fix read, moved there by round 2 of the
    // whole-file review), so Combined's line after it says only that they compound.
    expect(v.notes[0]).toBe(
      'These keep your plan at 9 of 10 futures: Social Security and Medical costs. Each can still lower your odds. Together the stresses hit harder: Combined shows 3 of 10 futures.',
    )
    const one = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(7))], ['combined', ready(headline(2))]]))
    expect(one.notes[0]).toBe(`${slots.stressSameCount([copy.stressSocialSecurity], slots.xOfTen(9), false)} ${slots.stressCombinedLowerAfterSame(slots.xOfTen(2))}`)
    expect(one.notes[0]).toContain('It can still lower your odds')
    expect(slots.stressCombinedLower(slots.xOfTen(3))).toBe('Combined shows 3 of 10 futures, lower than any stress on its own. Each stress hits a plan the others have already weakened.')
    // No bar at Baseline's count: the line stands alone, first.
    const alone = barsOf(view(headline(9), [['social-security', ready(headline(7))], ['out-of-pocket', ready(headline(8))], ['combined', ready(headline(5))]]))
    expect(alone.notes[0]).toBe(slots.stressCombinedLower(slots.xOfTen(5)))
    // Combined level with its lowest stress fell no further than that stress alone: no line.
    const level = barsOf(view(headline(9), [['social-security', ready(headline(7))], ['out-of-pocket', ready(headline(8))], ['combined', ready(headline(7))]]))
    expect(level.notes.some((n) => n.includes('lower than any stress'))).toBe(false)
    // A Combined with no number never draws it.
    const failed = barsOf(view(headline(9), [['social-security', ready(headline(9))], ['out-of-pocket', ready(headline(8))], ['combined', { kind: 'error' }]]))
    expect(failed.notes.some((n) => n.includes('lower than any stress'))).toBe(false)
  })

  it('stresses turned off in Edit are named by count, and a Combined with room under it says a different mix can show lower odds', () => {
    // The how-likely note sends the reader to test a few; one mild pair at Baseline's count read as "a few don't pile up
    // for us" (the false-pass hunter, 2026-12-10). `health` offers eight; two left on, six off.
    const offers = stressOffers(DEV_SEEDS.health)
    const offered = STRESS_IDS.filter((id) => offers[id] === null)
    expect(offered).toHaveLength(8)
    const withOn = (on: readonly StressId[], bars: [StressBarId, StressBarRun][], plan = headline(9)) =>
      barsOf(stressView({ startCalendarYear: START, plan, planClockYears: 0, offers, committed: { ...START_SETTINGS, on: { ...START_SETTINGS.on, ...Object.fromEntries(offered.map((id) => [id, on.includes(id)])) } }, bars: new Map(bars), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: null }))
    const pair: [StressBarId, StressBarRun][] = [['social-security', ready(headline(9))], ['lower-returns', ready(headline(9))], ['combined', ready(headline(9))]]
    const mild = withOn(['social-security', 'lower-returns'], pair)
    expect(mild.notes).toContain('You turned off six stresses under Action items → Edit. A different mix can show lower odds.')
    // It reads the counts together, so on the phone it leads the chart with them.
    expect(mild.notes.indexOf(slots.stressSomeOff(6, true))).toBeLessThan(mild.lead)
    // One off, in the singular.
    const six = withOn(offered.filter((id) => id !== 'longer-life'), [...offered.filter((id) => id !== 'longer-life').map((id): [StressBarId, StressBarRun] => [id, ready(headline(9))]), ['combined', ready(headline(3))]])
    expect(six.notes).toContain('You turned off one stress under Action items → Edit. A different mix can show lower odds.')
    // No Combined (one stress left on), a Combined with no number, or one already at "0 of 10": no "can show lower odds".
    expect(withOn(['social-security'], [['social-security', ready(headline(9))]]).notes).toContain('You turned off seven stresses under Action items → Edit.')
    expect(withOn(['social-security', 'lower-returns'], [pair[0]!, pair[1]!, ['combined', { kind: 'error' }]]).notes).toContain(slots.stressSomeOff(6, false))
    const floor = [['social-security', ready(headline(0, 'already-failing'))], ['lower-returns', ready(headline(0, 'already-failing'))], ['combined', ready(headline(0, 'already-failing'))]] as [StressBarId, StressBarRun][]
    expect(withOn(['social-security', 'lower-returns'], floor, headline(0, 'already-failing')).notes).toContain(slots.stressSomeOff(6, false))
    // Every stress on (the start), or a run still in flight: no line. A stress the plan refuses is never "turned off".
    expect(barsOf(view(headline(9), pair)).notes.some((n) => n.includes('turned off'))).toBe(false)
    expect(withOn(['social-security', 'lower-returns'], [pair[0]!, ['lower-returns', { kind: 'loading', held: headline(9) }]]).notes.some((n) => n.includes('turned off'))).toBe(false)
  })

  it('R9: where Baseline already prints "0 of 10", the line says no stress can show fewer (never that the plan held)', () => {
    const v = barsOf(view(headline(0, 'already-failing'), [['social-security', ready(headline(0, 'already-failing'))], ['combined', ready(headline(0, 'already-failing'))]]))
    expect(v.bars[0]!.count).toBe(slots.xOfTen(0))
    expect(v.notes[0]).toBe(slots.stressSameCountAtFloor([copy.stressSocialSecurity, copy.stressCombined]))
    expect(v.notes[0]).toBe('Your plan is already at 0 of 10 futures, so no stress can show fewer. Social Security and Combined are at 0 of 10 futures too.')
    expect(v.notes.some((n) => /keeps? your plan at/.test(n))).toBe(false)
    expect(barsOf(view(offset(0.03), [['social-security', ready(offset(0.02))]])).notes[0]).toBe(slots.stressSameCountAtFloor([copy.stressSocialSecurity]))
  })

  it('R9: a stress above Baseline draws its own fixed sentence, and Combined holding it says so; a bar below says nothing', () => {
    const v = barsOf(view(headline(7), [['social-security', ready(headline(8))], ['out-of-pocket', ready(headline(6))], ['combined', ready(headline(7))]]))
    expect(v.notes).toEqual([
      slots.stressSameCount([copy.stressCombined], slots.xOfTen(7), false),
      slots.stressAboveSocialSecurity([copy.stressSocialSecurity]),
      slots.stressCombinedHolds([copy.stressSocialSecurity]),
      ...notRunLine(stressOffers(DEV_SEEDS.health)),
    ])
    // The ceiling reads above "9 of 10" though both stand at 9.
    const ceiling = barsOf(view(headline(9), [['social-security', ready(headline(9, 'over-funded'))]]))
    expect(ceiling.notes).toContain(slots.stressAboveSocialSecurity([copy.stressSocialSecurity]))
    expect(ceiling.notes.some((n) => n.startsWith('Combined includes'))).toBe(false)
    // At Baseline's ceiling, the same ceiling is the same count, never above.
    const both = barsOf(view(headline(9, 'over-funded'), [['social-security', ready(headline(9, 'over-funded'))]]))
    expect(both.notes).toContain(slots.stressSameCount([copy.stressSocialSecurity], slots.xOfTenAtCeiling(), false))
    expect(both.notes.some((n) => n.includes('better odds than your plan'))).toBe(false)
    // A stress that can only lower a count carries no sentence (`src/intake/stress.ts`' docblock says which can rise).
    expect(STRESS_IDS.filter((id) => STRESS_WORDS[id].above !== null)).toEqual(['drop-now', 'drop-at-retirement', 'higher-taxes', 'social-security', 'longer-life', 'higher-inflation', 'health-premiums', 'lower-returns'])
    // Lower returns above Baseline: its own sentence, and Combined's line names it.
    const returns = barsOf(view(headline(7), [['lower-returns', ready(headline(8))], ['social-security', ready(headline(6))], ['combined', ready(headline(6))]]))
    expect(returns.notes).toContain(slots.stressAboveSmallerSavings([copy.stressLowerReturns]))
    expect(returns.notes.some((n) => n.startsWith(`${copy.stressSocialSecurity} shows better odds`))).toBe(false)
    expect(returns.notes).toContain(slots.stressCombinedHolds([copy.stressLowerReturns]))
    // Higher inflation above Baseline (U6): its own sentence, never the smaller-savings line it could share a reason with.
    const inflation = barsOf(view(headline(7), [['higher-inflation', ready(headline(8))], ['lower-returns', ready(headline(8))]]))
    expect(inflation.notes).toContain(slots.stressAboveFixedDollars([copy.stressHigherInflation]))
    expect(inflation.notes).toContain(slots.stressAboveSmallerSavings([copy.stressLowerReturns]))
  })

  it('R9: stresses above Baseline for the same reason share one line naming each (the drops, higher taxes and lower returns: smaller savings)', () => {
    const v = barsOf(
      view(headline(6), [
        ['drop-now', ready(headline(7))],
        ['drop-at-retirement', ready(headline(7))],
        ['higher-taxes', ready(headline(7))],
        ['social-security', ready(headline(7))],
        ['lower-returns', ready(headline(7))],
        ['combined', ready(headline(5))],
      ]),
    )
    const above = v.notes.filter((n) => /better odds than your plan\. /.test(n))
    expect(above).toEqual([
      slots.stressAboveSmallerSavings([copy.stressDropNow, copy.stressDropAtRetirement, copy.stressHigherTaxes, copy.stressLowerReturns]),
      slots.stressAboveSocialSecurity([copy.stressSocialSecurity]),
    ])
    expect(above[0]).toBe(
      'Market drop now, Market drop when you stop, Higher taxes and Lower returns show better odds than your plan. Smaller savings mean smaller required withdrawals and investment income. Less income can keep the marketplace discount or lower Medicare’s income surcharge.',
    )
    // One sentence each, with one name the words Briggsy read at U1 and U2.
    expect(slots.stressAboveSocialSecurity([copy.stressSocialSecurity])).toBe(
      'Social Security shows better odds than your plan. Less income can keep the marketplace discount or lower Medicare’s income surcharge. That can save more than the benefit you lose.',
    )
    expect(slots.stressAboveSmallerSavings([copy.stressLowerReturns])).toBe(
      'Lower returns shows better odds than your plan. Smaller savings mean smaller required withdrawals and investment income. Less income can keep the marketplace discount or lower Medicare’s income surcharge.',
    )
    expect(v.notes).toContain(slots.stressCombinedHolds([copy.stressDropNow, copy.stressDropAtRetirement, copy.stressHigherTaxes, copy.stressSocialSecurity, copy.stressLowerReturns]))
  })

  it('health premiums above your plan carries its own sentence, both ways it can happen', () => {
    const v = barsOf(view(headline(7), [['health-premiums', ready(headline(8))], ['lower-returns', ready(headline(6))]]))
    expect(v.notes).toContain(
      'Health premiums shows better odds than your plan. If your marketplace cover costs less than the benchmark plan, its discount can grow more than its premium. Then that cover costs you less. Smaller savings can also mean less income, which can keep the discount or lower Medicare’s income surcharge.',
    )
  })

  it('health premiums: its tray lines in the plan’s own figures, and what it leaves alone under its own row', () => {
    const base = basesFor(DEV_SEEDS.health)
    const MEDICARE = 'Part B, any premiums beyond it and Medicare’s income surcharge cost 20% more than B9 counts, every year.'
    // $1,000 a month and $7,350 a year at 20% more, by hand: $1,200 and $8,820.
    expect(sizeBase('health-premiums', 20, { ...base, marketplacePremium: { monthly: 1_000, estimated: false } })).toBe(
      `At today’s prices, your marketplace cover goes from $1,000 a month to $1,200, before any discount. The benchmark plan, which sets the discount, costs more too. So the discount can also grow. ${MEDICARE}`,
    )
    expect(sizeBase('health-premiums', 20, { ...base, marketplacePremium: { monthly: 1_000, estimated: true } })).toContain('from about $1,000 a month to about $1,200')
    expect(sizeBase('health-premiums', 20, { ...base, marketplacePremium: undefined, workingPremiums: 7_350 })).toBe(`The premiums in “Expenses while you work” go from $7,350 a year to $8,820. ${MEDICARE}`)
    expect(sizeBase('health-premiums', 20, { ...base, marketplacePremium: undefined, workingPremiums: 0 })).toBe(MEDICARE)
    // `health` buys marketplace cover, so its own line names that premium.
    // COBRA at $950 and a former employer's plan at $420 a month: $1,370, and $1,644 at 20% more.
    expect(sizeBase('health-premiums', 20, { ...base, marketplacePremium: undefined, otherCoverPremiums: 1_370 })).toBe(`At today’s prices, your cover outside the marketplace goes from $1,370 a month to $1,644. ${MEDICARE}`)
    expect(sizeBase('health-premiums', 20, { ...base, marketplacePremium: { monthly: 1_000, estimated: false }, otherCoverPremiums: 420 })).toContain(
      'So the discount can also grow. Your cover outside the marketplace goes from $420 a month to $504. That cover gets no discount.',
    )
    expect(base.marketplacePremium?.monthly).toBe(DEV_SEEDS.health.health.enrolledPremiumMonthlyToday)
    const OTHERS = 'Long-term care, the medical costs you pay yourself and any premiums in “Retirement expenses” stay the same.'
    const under = (bases: StressBases) => {
      const row = stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers(DEV_SEEDS.health), undefined, bases).rows.find((r) => r.id === 'health-premiums')!
      return 'limits' in row ? row.limits : undefined
    }
    expect(under(base)).toEqual([OTHERS])
    // A working cost held as one total: B9 can't raise premiums it doesn't have apart. Entered apart, no such line.
    expect(under({ ...base, raisesWorkingYear: true })).toEqual([OTHERS, 'B9 holds “Expenses while you work” as one total, so this stress can’t raise any premiums in it. To raise them too, enter your premiums on their own there, under Profile → Expenses.'])
    expect(under({ ...base, raisesWorkingYear: true, workingPremiums: 7_350 })).toEqual([OTHERS])
    // Someone turning 65 this year, on COBRA until Medicare, or with a $0 benchmark reaches this one too: it never says nobody is under
    // 65, or that no one has marketplace cover.
    expect(offerWords({ kind: 'no-marketplace-years' })).toBe('Marketplace discount: no year of your plan can get one, so there is no discount to change.')
    expect(offerWords({ kind: 'no-health-premiums' })).toBe('Health premiums: B9 charges no health premiums in your plan, so there is nothing to raise.')
  })

  it('higher taxes: its bar, its tray row in dollars, and the tray’s line where it can’t reach part of a state’s tax', () => {
    const offers = stressOffers(DEV_SEEDS.retired)
    expect(offers['higher-taxes']).toBeNull()
    const v = barsOf(view(headline(9), [['higher-taxes', ready(headline(8))]], offers))
    expect(v.bars.find((b) => b.id === 'higher-taxes')).toMatchObject({ name: 'Higher taxes', detail: '20% higher', count: '8 of 10', colorIndex: STRESS_COLOR['higher-taxes'] })
    const facts = (pricedState: 'NC' | 'PA' | 'FL' | undefined, stopOffsetYears?: number) => ({ stockWeight: 0.6, stopOffsetYears, pricedState })
    const tray = (f?: StressPlanFacts, pending = START_SETTINGS) => stressTrayView(pending, START_SETTINGS, offers, f)
    const limits = (t: ReturnType<typeof tray>) => t.rows.flatMap((r) => (r.id === 'higher-taxes' && 'limits' in r ? (r.limits ?? []) : []))
    expect(tray().rows.find((r) => r.id === 'higher-taxes')).toMatchObject({
      // RightCapital's example in dollars rides the line under the sentence, at the slider's size (`sizeBase`).
      // U10's second read, D-H6: the taxes the tool works out, never every tax paid.
      label: 'Every tax B9 works out is higher, in every year of your plan',
      value: '20% higher',
      slider: { min: 5, max: 20, step: 5, value: 20 },
    })
    // A state the run prices none of (absent, 'elsewhere', an unbuilt roster state): the tax sits in the spending.
    // Every line ends on the taxes inside the household's spending (U10's second read, D-H6), typed by hand.
    const INSIDE = 'Taxes inside your spending, such as property tax, stay the same.'
    expect(limits(tray(facts(undefined)))).toEqual(['B9 doesn’t work out your state’s income tax yet, so this stress doesn’t raise it.', INSIDE])
    // Pennsylvania with working years left: its tax on pay is the household's own figure's.
    expect(limits(tray(facts('PA', 5)))).toEqual(['This stress doesn’t raise Pennsylvania’s tax on your pay in your working years.', INSIDE])
    // Retirement expenses from the first of two stops: the run prices that tax itself from then on.
    const fromFirst = (stop: number) => ({ ...facts('PA', stop), lastStopOffsetYears: stop + 4, spendsFromFirst: true as const })
    expect(limits(tray(fromFirst(3)))).toEqual(['This stress doesn’t raise Pennsylvania’s tax on your pay in the years you both work.', INSIDE])
    expect(limits(tray(fromFirst(0))), 'no year they both work').toEqual([INSIDE])
    // Raised whole: North Carolina, Florida, a retired Pennsylvania plan, one stopping in its first year.
    for (const f of [facts('NC'), facts('FL'), facts('PA'), facts('PA', 0), facts('NC', 5)]) expect(limits(tray(f))).toEqual([INSIDE])
    // A stop partway through that first year leaves pay in it; a January one leaves none.
    const stopsIn = (month: number) => {
      const d = DEV_SEEDS.stopsone
      const plan = { ...d, retirementState: 'PA', people: [{ ...d.people[0]!, plannedStop: { year: d.startCalendarYear, month } }, d.people[1]!] } as ScenarioDraft
      return planFacts(buildCandidateParams(buildDateInput(plan)!, 0, 1), 0)
    }
    expect(limits(tray(stopsIn(7)))).toEqual(['This stress doesn’t raise Pennsylvania’s tax on your pay in your working years.', INSIDE])
    expect(limits(tray(stopsIn(1)))).toEqual([INSIDE])
    expect('worksPartOfFirstYear' in stopsIn(1)).toBe(false)
    // The lines ride the row: off in the tray, none; no facts, the spending line alone.
    expect(limits(tray(facts(undefined), { ...START_SETTINGS, on: { ...START_SETTINGS.on, 'higher-taxes': false } }))).toEqual([])
    expect(limits(tray())).toEqual([INSIDE])
  })

  it('the drops’ refusals say why by name, each true of every plan that reaches it', () => {
    expect(offerWords({ kind: 'no-stocks', id: 'drop-now' })).toBe('Market drop now: your plan holds no stocks, so there is nothing to drop.')
    expect(offerWords({ kind: 'no-stocks', id: 'drop-at-retirement' })).toBe('Market drop when you stop: your plan holds no stocks, so there is nothing to drop.')
    expect(offerWords({ kind: 'no-work-years' })).toBe(
      'Market drop when you stop: nobody in your plan still works, so there is no such year. Market drop now tests a drop at the start of your plan.',
    )
    expect(offerWords({ kind: 'stops-this-year' })).toBe('Market drop when you stop: your answer puts that in the year your plan starts. Market drop now already tests that year.')
    // On a retired plan: "now" runs, "at retirement" is refused with its reason in the tray and its name under the chart.
    const offers = stressOffers(DEV_SEEDS.retired)
    expect([offers['drop-now'], offers['drop-at-retirement']]).toEqual([null, { kind: 'no-work-years' }])
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, offers).refusals[0]).toBe(offerWords({ kind: 'no-work-years' }))
  })

  it('the working route names the stop year every bar reads, and the essentials-only pass where that is the reading', () => {
    expect(barsOf(view(headline(8), [])).readsAt).toEqual([])
    expect(barsOf(view(offset(0.73, 5), [])).readsAt).toEqual([slots.stressReadsAt(slots.snapshotRingStopIn(START + 5))])
    expect(barsOf(view(offset(0.73, 5, 'floor'), [])).readsAt).toEqual([slots.stressReadsAt(slots.snapshotRingStopIn(START + 5)), copy.snapshotRingEssentialsNote])
  })

  it('no plan reading: words, never a bar', () => {
    expect(view(null, [])).toEqual({ kind: 'words', words: copy.stressNoReading })
  })

  it('an indeterminate plan reading is no reading (words, never a 0-height Baseline); an engine refusal on a stress is a failed run: no column, its failed words, never named as "the same"', () => {
    expect(view(headline(0, 'indeterminate'), [])).toEqual({ kind: 'words', words: copy.stressNoReading })
    const v = barsOf(view(headline(8), [['social-security', ready(headline(0, 'indeterminate'))], ['out-of-pocket', ready(headline(8))]]))
    expect(v.bars[1]).toMatchObject({ id: 'social-security', height: null })
    // Its empty slot has no label (Highcharts draws none on a null column): the note says which stress and why (R11).
    expect(v.notes).toContain(slots.stressBarError(copy.stressSocialSecurity))
    expect(v.notes).toContain(slots.stressSameCount([copy.stressOutOfPocket], slots.xOfTen(8), false))
    const onlyIndeterminate = barsOf(view(headline(8), [['social-security', ready(headline(0, 'indeterminate'))]]))
    expect(onlyIndeterminate.notes.some((n) => /keeps? your plan at/.test(n))).toBe(false)
  })

  it('R11 (the whole-file review): a failed bar is voiced with its why, never as "working this out" or "not enough to count yet"', () => {
    const v = barsOf(
      view(headline(8), [
        ['social-security', ready(headline(0, 'indeterminate'))],
        ['out-of-pocket', { kind: 'error' }],
        ['lower-returns', { kind: 'withheld' }],
        ['combined', { kind: 'loading' }],
      ]),
    )
    const point = (id: StressBarId) => v.bars.find((b) => b.id === id)!.point
    expect(point('social-security')).toBe(slots.stressBarPoint(copy.stressSocialSecurity, barDetail('social-security', START_SETTINGS), copy.stressBarErrorWhy))
    expect(point('out-of-pocket')).toMatch(new RegExp(`: ${copy.stressBarErrorWhy}$`))
    expect(point('lower-returns')).toMatch(new RegExp(`: ${copy.stressBarNotRunWhy}$`))
    for (const id of ['social-security', 'out-of-pocket', 'lower-returns'] as const) expect(point(id)).not.toMatch(/working (this )?out|yet/i)
    // Only a bar still in flight with no count to hold is "working this out".
    expect(point('combined')).toMatch(new RegExp(`: ${copy.stressRunsWaiting}$`))
    // The notes keep the same words, with the name in front.
    expect(slots.stressBarError(copy.stressSocialSecurity)).toBe(`${copy.stressSocialSecurity}: ${copy.stressBarErrorWhy}.`)
  })

  it('R9.1 (the whole-file review): "lower than any stress on its own" waits for every asked stress’s count', () => {
    const failedSingle = barsOf(view(headline(8), [['social-security', ready(headline(7))], ['higher-taxes', ready(headline(0, 'indeterminate'))], ['combined', ready(headline(6))]]))
    expect(failedSingle.notes.some((n) => n.includes('lower than any stress') || n.includes('stresses hit harder'))).toBe(false)
    const allCounted = barsOf(view(headline(8), [['social-security', ready(headline(7))], ['higher-taxes', ready(headline(7))], ['combined', ready(headline(6))]]))
    expect(allCounted.notes).toContain(slots.stressCombinedLower(slots.xOfTen(6)))
  })

  it('R11: no failure’s words offer Refresh or waiting (each repeats for the same request)', () => {
    for (const words of [slots.stressBarError('Social Security'), slots.stressBarWithheld('Combined'), slots.stressBarNotRun('Combined')]) {
      expect(words).not.toMatch(/refresh|again|yet|just now|wait/i)
      expect(words).toMatch(/shows no count\.$/)
    }
    // A failed run names no cause: one arm holds an engine failure, a reading with no number and a stopped worker.
    expect(slots.stressBarError('Social Security')).not.toMatch(/futures/)
  })

  it('while the answer is worked out again the old bars stay under the re-figuring line', () => {
    const v = barsOf(view(headline(8), [['social-security', { kind: 'ready', reading: headline(6), updating: false }]], undefined, null, { refiguring: true }))
    expect(v.tag).toBe(copy.answerRefiguringCaption)
    expect(v.bars.map((b) => b.count)).toEqual([slots.xOfTen(8), slots.xOfTen(6)])
    expect(barsOf(view(headline(8), [])).tag).toBeUndefined()
  })

  it('a plan whose answer found no date shows every bar at the last year B9 tries, and says so (never "the year your answer uses")', () => {
    const v = barsOf(view(offset(0.4, 15), [], undefined, null, { noDate: true }))
    expect(v.readsAt).toEqual([slots.stressReadsAtNoDate(slots.snapshotRingStopIn(START + 15))])
  })
})

describe('stressView — a plan that holds a spending style: every count is the plan’s without it, and says so', () => {
  const G = { rule: 'Guardrails' }
  /** Higher taxes and Combined hold Baseline's count; every other bar here reads a step above it. */
  const bars = (base: number): [StressBarId, StressBarRun][] => [
    ['drop-now', ready(headline(base + 1))],
    ['drop-at-retirement', ready(headline(base + 1))],
    ['higher-taxes', ready(headline(base))],
    ['social-security', ready(headline(base + 1))],
    ['longer-life', ready(headline(base + 1))],
    ['higher-inflation', ready(headline(base + 1))],
    ['combined', ready(headline(base))],
  ]
  const spoken = (v: ReturnType<typeof barsOf>) => [v.intro, v.description, v.bars[0]!.detail, v.bars[0]!.point, ...v.notes].join('\n')

  it('Baseline’s line, its spoken point, the intro, the description and every line that speaks of its count take the one name', () => {
    const v = barsOf(view(headline(7), bars(7), undefined, null, G))
    expect(v.bars[0]).toMatchObject({ name: 'Your plan', detail: 'without Guardrails', point: 'Your plan, without Guardrails: 7 of 10' })
    expect(v.styledBaseline, 'the long name: the phone’s column widens for it').toBe(true)
    expect(v.intro).toBe(
      'See how your odds change when one thing goes worse than planned. Every bar uses the same futures, so you can compare each one with your plan without Guardrails.',
    )
    expect(v.description).toBe(
      'One bar per stress on a scale from 0 to 10: how many of 10 futures your money lasts in. Your plan without Guardrails comes first, as an outlined bar. Combined comes last, as a cross-hatched bar. Each bar shows its count.',
    )
    expect(v.notes[0]).toBe('These keep your plan without Guardrails at 7 of 10 futures: Higher taxes and Combined. Each can still lower your odds.')
    expect(v.notes).toEqual(
      expect.arrayContaining([
        'Market drop now and Market drop when you stop show better odds than your plan without Guardrails. Smaller savings mean smaller required withdrawals and investment income. Less income can keep the marketplace discount or lower Medicare’s income surcharge.',
        'Social Security shows better odds than your plan without Guardrails. Less income can keep the marketplace discount or lower Medicare’s income surcharge. That can save more than the benefit you lose.',
        'Longer life shows better odds than your plan without Guardrails. When you both live longer, you have more years together. Those years can have more income, such as two Social Security benefits, and joint tax brackets. They can cost your savings less than years on your own.',
        'Higher inflation shows better odds than your plan without Guardrails. A cost fixed in dollars, like a loan payment, costs less in today’s dollars when prices rise faster. Less income can also keep the marketplace discount or lower Medicare’s income surcharge.',
        'Combined includes Market drop now, Market drop when you stop, Social Security, Longer life and Higher inflation, whose own bars show better odds than your plan without Guardrails.',
      ]),
    )
    // Wherever the page still says "your plan" it is not of a count.
    expect(spoken(v)).not.toMatch(/your plan (at|as it stands|is already)|(odds than|one with) your plan(?! without)/)
  })

  it('on the essentials’ date the count is the essentials’, so the name is, in a whole sentence each', () => {
    const v = barsOf(view(offset(0.72, 7, 'floor'), [['higher-taxes', ready(offset(0.71, 7, 'floor'))], ['longer-life', ready(offset(0.83, 7, 'floor'))], ['combined', ready(offset(0.4, 7, 'floor'))]], undefined, null, G))
    expect(v.bars[0]).toMatchObject({ detail: 'the essentials alone', point: 'Your plan, the essentials alone: 7 of 10' })
    expect(v.intro.endsWith('so you can compare each one with your plan on the essentials alone.')).toBe(true)
    expect(v.description).toContain('Your plan on the essentials alone comes first, as an outlined bar. Combined comes last, as a cross-hatched bar.')
    expect(v.notes[0]).toBe('Higher taxes keeps your plan on the essentials alone at 7 of 10 futures. It can still lower your odds. Together the stresses hit harder: Combined shows 4 of 10 futures.')
    expect(v.notes).toContain(
      'Longer life shows better odds than your plan on the essentials alone. When you both live longer, you have more years together. Those years can have more income, such as two Social Security benefits, and joint tax brackets. They can cost your savings less than years on your own.',
    )
    expect(v.notes).toContain('Combined includes Longer life, whose own bar shows better odds than your plan on the essentials alone.')
    expect(v.readsAt.at(-1), 'the ring’s own line still says which spending').toBe('These odds use the essentials alone, not your full spending.')
  })

  it('at 0 of 10', () => {
    const at0 = (plan: WhatIfReading, rule?: string) => barsOf(view(plan, [['higher-taxes', ready(headline(0, 'already-failing'))]], undefined, null, rule === undefined ? {} : { rule })).notes[0]
    expect(at0(headline(0, 'already-failing'), 'Floor and Ceiling')).toBe('Your plan without Floor and Ceiling is already at 0 of 10 futures, so no stress can show fewer. Higher taxes is at 0 of 10 futures too.')
    expect(at0(offset(0.01, 7, 'floor'), 'Guardrails')).toBe('Your plan on the essentials alone is already at 0 of 10 futures, so no stress can show fewer. Higher taxes is at 0 of 10 futures too.')
    expect(at0(headline(0, 'already-failing')), 'no style: as it was').toBe('Your plan is already at 0 of 10 futures, so no stress can show fewer. Higher taxes is at 0 of 10 futures too.')
  })

  it('no style: every line as it was', () => {
    const v = barsOf(view(headline(7), bars(7)))
    expect(v.bars[0]).toMatchObject({ detail: 'no stress', point: 'Your plan, no stress: 7 of 10' })
    expect(v.styledBaseline).toBe(false)
    expect(v.intro).toBe(copy.stressIntro)
    expect(v.intro.endsWith('so you can compare each one with your plan.')).toBe(true)
    expect(v.description).toContain('Your plan comes first, as an outlined bar.')
    expect(v.notes[0]).toBe('These keep your plan at 7 of 10 futures: Higher taxes and Combined. Each can still lower your odds.')
    expect(v.notes).toContain('Combined includes Market drop now, Market drop when you stop, Social Security, Longer life and Higher inflation, whose own bars show better odds than your plan.')
  })

  it('where the style puts the answer’s date elsewhere: the year the bars stop in by what it is, and, where the style has a date, that no bar tests it', () => {
    const at = (kind: 'without' | 'only-with' | 'essentials', styleDatedElsewhere: boolean, refiguring = false) =>
      barsOf(view(offset(0.86, 9), [], undefined, null, { ...G, refiguring, noDate: kind === 'only-with', enteredStop: { kind, styleDatedElsewhere, style: 'guardrails' } }))
    const none = 'No bar here tests stopping at your date with your Guardrails.'
    expect(at('without', true).readsAt).toEqual(['Every bar shows your odds if you stop in 2035, the date without your Guardrails.', none])
    expect(at('without', false).readsAt).toEqual(['Every bar shows your odds if you stop in 2035, the date without your Guardrails.'])
    expect(at('only-with', true).readsAt).toEqual(['Without your Guardrails, B9 found no date in the years it tries. So every bar shows your odds if you stop in 2035, the last year B9 tries.', none])
    expect(at('essentials', true).readsAt).toEqual(['Every bar shows your odds if you stop in 2035. That is the date for the essentials alone, without your Guardrails.', none])
    // While the answer is worked out again the line over the old bars stays, with its own words.
    expect(at('without', true, true)).toMatchObject({ tag: copy.answerRefiguringCaption, readsAt: at('without', true).readsAt })
  })

  it('the description says where a count of 0 draws no bar, in its own words with the printed count, and names no Combined bar where none is drawn (the U11 cold read, B35)', () => {
    const OPEN = 'One bar per stress on a scale from 0 to 10: how many of 10 futures your money lasts in.'
    const zero = barsOf(view(headline(7), [['higher-taxes', ready(headline(6))], ['combined', ready(headline(0, 'already-failing'))]]))
    const combined = zero.bars.find((b) => b.role === 'combined')!
    expect([combined.count, combined.height], '[test setup] Combined prints 0 of 10 and draws nothing').toEqual(['0 of 10', 0])
    expect(zero.description).toBe(`${OPEN} Your plan comes first, as an outlined bar. Combined comes last, at 0 of 10 futures, with no bar. The chart shows every count.`)
    expect(zero.description).not.toContain('cross-hatched')
    // Baseline at 0 of 10 draws no outline either.
    const base0 = barsOf(view(headline(0, 'already-failing'), [['higher-taxes', ready(headline(0, 'already-failing'))], ['combined', ready(headline(0, 'already-failing'))]], undefined, null, G))
    expect(base0.description).toBe(
      `${OPEN} Your plan without Guardrails comes first, at 0 of 10 futures, with no bar. Combined comes last, at 0 of 10 futures, with no bar. The chart shows every count.`,
    )
    // No Combined bar on the chart: none named.
    const single = barsOf(view(headline(7), [['higher-taxes', ready(headline(6))]]))
    expect(single.description).toBe(`${OPEN} Your plan comes first, as an outlined bar. Each bar shows its count.`)
    // Both drawn: as it was.
    expect(barsOf(view(headline(7), bars(7))).description).toBe(`${OPEN} Your plan comes first, as an outlined bar. Combined comes last, as a cross-hatched bar. Each bar shows its count.`)
  })

  it('the tray: a drop at retirement on a plan that stops in its first year names the page’s year, never the answer’s, where the two differ', () => {
    const offers = { ...stressOffers(DEV_SEEDS.retired), 'drop-at-retirement': { kind: 'stops-this-year' } } as StressOffers
    const line = (answersYear?: boolean) => stressTrayView(START_SETTINGS, START_SETTINGS, offers, undefined, undefined, answersYear).refusals[0]
    expect(line(false)).toBe('Market drop when you stop: this page puts that in the year your plan starts. Market drop now already tests that year.')
    expect(line(true)).toBe('Market drop when you stop: your answer puts that in the year your plan starts. Market drop now already tests that year.')
    expect(line()).toBe(line(true))
  })
})

describe('barRun — a bar from its slot', () => {
  it('a reading landed on an older answer is updating on its first frame back, never current', () => {
    const ready = (answerKey: string, updating = false) =>
      ({ kind: 'shown', many: { kind: 'ready', value: { whatIf: headline(6) }, answerKey, updating }, steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } }) as unknown as Parameters<typeof barRun>[0]
    expect(barRun(ready('headline:final:k1'), undefined, 'headline:final:k1', true)).toEqual({ kind: 'ready', reading: headline(6), updating: false })
    expect(barRun(ready('headline:final:k1'), undefined, 'headline:final:k2', false)).toEqual({ kind: 'ready', reading: headline(6), updating: true })
  })

  it('an older answer’s refusal, withheld base or failed run is never shown on the first frame back: the bar waits under its held count', () => {
    // (d) of the register's *Stress Test's whole-file review leftovers…*: the slot learns of a new answer at its next ask,
    // an effect after paint, so for one frame its state is the older answer's.
    type View = NonNullable<Parameters<typeof barRun>[0]>
    const parts = { steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } }
    const failed = { kind: 'shown', many: { kind: 'error' }, ...parts } as unknown as View
    const stale: [View, StressBarRun][] = [
      [{ kind: 'refused', refusal: { kind: 'futures-differ', field: 'seed' } }, { kind: 'refused', refusal: { kind: 'futures-differ', field: 'seed' } }],
      [{ kind: 'withheld', reason: 'no-date-answer' } as View, { kind: 'withheld' }],
      [{ kind: 'answer-error' }, { kind: 'answer-error' }],
      [failed, { kind: 'error' }],
    ]
    const held = { held: headline(7), heldSize: 20 }
    for (const [v, own] of stale) {
      // On this answer the bar says its own state; on an older one it is still loading, with the count it held.
      expect(barRun(v, held, 'k2', true), v.kind).toEqual(own)
      expect(barRun(v, held, 'k2', false), v.kind).toEqual({ kind: 'loading', ...held })
      expect(barRun(v, undefined, 'k2', false), v.kind).toEqual({ kind: 'loading' })
    }
    // Which answer a slot's state was built on: a run names it, a refusal's and a withheld base's key starts with it.
    const run = (r: object) => r as Parameters<typeof slotOnAnswer>[0]
    expect(slotOnAnswer(run({ kind: 'run', answerKey: 'date:final:k2' }), 'date:final:k2')).toBe(true)
    expect(slotOnAnswer(run({ kind: 'run', answerKey: 'date:final:k1' }), 'date:final:k2')).toBe(false)
    expect(slotOnAnswer(run({ kind: 'refused', key: 'date:final:k2|stress:x|no-benefit' }), 'date:final:k2')).toBe(true)
    expect(slotOnAnswer(run({ kind: 'refused', key: 'date:final:k1|stress:x|no-benefit' }), 'date:final:k2')).toBe(false)
    // A key that only begins with the same letters is another answer's.
    expect(slotOnAnswer(run({ kind: 'refused', key: 'date:final:k22|stress:x|no-benefit' }), 'date:final:k2')).toBe(false)
    expect(slotOnAnswer(run({ kind: 'withheld', key: 'date:final:k2|withheld:no-date-answer|stress:x' }), 'date:final:k2')).toBe(true)
    expect(slotOnAnswer(run({ kind: 'withheld', key: 'withheld:no-run|stress:x' }), 'date:final:k2')).toBe(false)
    // A state built on a failed answer names none, and the hook never asks on one: it is an older answer's.
    expect(slotOnAnswer(run({ kind: 'answer-error', key: 'answer-error|stress:x' }), 'date:final:k2')).toBe(false)
    // Waiting for a final answer shows only parts, each judged by its own key.
    expect(slotOnAnswer(run({ kind: 'waiting', key: 'waiting|stress:x' }), 'date:final:k2')).toBe(true)
  })

  it('a count held under "Loading…" is told with the ask it ran: its own size, and for Combined only the same stresses', () => {
    // (c) of the register's *Stress Test's whole-file review leftovers…* and its Combined case: `landed` was keyed by bar
    // alone, so a held "7 of 10" from 20% printed under "40% drop", and a Refresh that turned five of seven off showed
    // all seven's Combined beside two bars (and the pair's, the calm one, beside all seven on the way back).
    const ss = (size: number) => ({ kind: 'one', choice: { id: 'social-security', size } }) as const
    const combined = (ids: readonly StressId[], ssSize = 20) => ({ kind: 'combined', choices: ids.map((id) => (isSizedStress(id) ? { id, size: id === 'social-security' ? ssSize : STRESS_RANGES[id].start } : { id })) }) as const
    const pairIds = ['social-security', 'lower-returns'] as const
    // A sized stress: the held count, and the size it ran at (never the new ask's).
    expect(heldFor(ss(40), { reading: headline(7), ask: ss(20) })).toEqual({ held: headline(7), heldSize: 20 })
    // A switch has no size to tell.
    expect(heldFor({ kind: 'one', choice: { id: 'subsidy-rules' } }, { reading: headline(7), ask: { kind: 'one', choice: { id: 'subsidy-rules' } } })).toEqual({ held: headline(7) })
    // Combined on the same stresses keeps its count, a size moved or not (`heldCombinedFits` then judges it against the
    // bars beside it).
    expect(heldFor(combined(pairIds, 40), { reading: headline(8), ask: combined(pairIds, 20) })).toEqual({ held: headline(8) })
    // Combined on another set, either way: no count to hold.
    expect(heldFor(combined(pairIds), { reading: headline(3), ask: combined([...pairIds, 'higher-taxes']) })).toBeUndefined()
    expect(heldFor(combined([...pairIds, 'higher-taxes']), { reading: headline(8), ask: combined(pairIds) })).toBeUndefined()
    // Beside the bars: Combined's count (run at 20%) stands while Social Security still shows its 20% count or none, and
    // leaves once Social Security has landed at 40% or holds a count from another size. A failed bar shows no count.
    const ran = combined(pairIds, 20).choices
    const asks40 = new Map<StressBarId, ReturnType<typeof ss>>([['social-security', ss(40)]])
    const fits = (run: StressBarRun, asks: ReadonlyMap<StressBarId, ReturnType<typeof ss>> = asks40) => heldCombinedFits(ran, new Map<StressBarId, StressBarRun>([['social-security', run], ['lower-returns', { kind: 'loading', held: headline(9), heldSize: STRESS_RANGES['lower-returns'].start }]]), asks)
    expect(fits({ kind: 'loading', held: headline(9), heldSize: 20 })).toBe(true)
    expect(fits({ kind: 'loading' })).toBe(true)
    expect(fits({ kind: 'error' })).toBe(true)
    expect(fits({ kind: 'ready', reading: headline(8), updating: false })).toBe(false)
    expect(fits({ kind: 'loading', held: headline(8), heldSize: 30 })).toBe(false)
    expect(fits({ kind: 'ready', reading: headline(9), updating: false }, new Map([['social-security', ss(20)]]))).toBe(true)
    // Never landed: nothing held.
    expect(heldFor(ss(20), undefined)).toBeUndefined()
    // The bar's run carries both to the page, and the page prints the held size under the held count.
    expect(barRun(null, heldFor(ss(40), { reading: headline(7), ask: ss(20) }), 'k', true)).toEqual({ kind: 'loading', held: headline(7), heldSize: 20 })
    expect(barRun(null, undefined, 'k', true)).toEqual({ kind: 'loading' })
    const moved = { ...START_SETTINGS, size: { ...START_SETTINGS.size, 'social-security': 40 } }
    const v = barsOf(stressView({ startCalendarYear: START, plan: headline(9), planClockYears: 0, offers: stressOffers(DEV_SEEDS.health), committed: moved, bars: new Map<StressBarId, StressBarRun>([['social-security', { kind: 'loading', held: headline(7), heldSize: 20 }], ['combined', { kind: 'loading' }]]), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: null }))
    const bar = v.bars.find((b) => b.id === 'social-security')!
    expect([bar.count, bar.detail]).toEqual([slots.xOfTen(7), slots.stressPctLess(20)])
    expect(bar.point).toBe(slots.stressBarPoint(copy.stressSocialSecurity, slots.stressPctLess(20), slots.xOfTen(7)))
    // Combined with nothing to hold draws no column and no count while its run is in flight.
    expect(v.bars.find((b) => b.id === 'combined')).toMatchObject({ count: '', height: null })
    // Landed, the bar names the size it ran: the committed one.
    const landed = barsOf(stressView({ startCalendarYear: START, plan: headline(9), planClockYears: 0, offers: stressOffers(DEV_SEEDS.health), committed: moved, bars: new Map<StressBarId, StressBarRun>([['social-security', ready(headline(6))]]), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: null }))
    expect(landed.bars.find((b) => b.id === 'social-security')!.detail).toBe(slots.stressPctLess(40))
  })
})

describe('STRESS_COLOR — every neighbour pair a refusal can make is an RC_PAIRS row (the whole-file review)', () => {
  it('Baseline, each stress in the page’s order with each refusable one left out in turn, and Combined: no unlisted pair', () => {
    // A stress the plan refuses draws no bar, so its two neighbours meet. The four that are never refused (higher taxes,
    // longer life, higher inflation, lower returns) keep Combined on every page; a plan with no stocks refuses both drops.
    // A pair only the Edit drawer makes adjacent stands on the names and counts (palette.ts' note) and is left out here.
    const refusable = new Set<StressId>(['drop-now', 'drop-at-retirement', 'social-security', 'out-of-pocket', 'subsidy-rules', 'health-premiums'])
    const ids = STRESS_IDS.filter((id) => refusable.has(id))
    const hue = (slot: number) => Object.entries(RC_HUES).find(([, hex]) => hex === RC_SERIES[slot])![0]
    const listed = new Set(RC_PAIRS.flatMap((p) => [`${p.a}|${p.b}`, `${p.b}|${p.a}`]))
    const missing = new Set<string>()
    for (let mask = 0; mask < 1 << ids.length; mask++) {
      const off = new Set(ids.filter((_, k) => mask & (1 << k)))
      if (off.has('drop-now') && !off.has('drop-at-retirement')) continue // "now" is refused only with no stocks, which refuses both
      const shown: (StressBarId | 'baseline')[] = ['baseline', ...STRESS_IDS.filter((id) => !off.has(id)), 'combined']
      for (let i = 0; i + 1 < shown.length; i++) {
        const [a, b] = [hue(STRESS_COLOR[shown[i]!]), hue(STRESS_COLOR[shown[i + 1]!])]
        if (!listed.has(`${a}|${b}`)) missing.add(`${shown[i]} (${a}) beside ${shown[i + 1]} (${b})`)
      }
    }
    expect([...missing]).toEqual([])
  })
})

describe('stressTrayView — the sentence rows', () => {
  const offeredIds = (offers: StressOffers): StressId[] => STRESS_IDS.filter((id) => offers[id] === null)

  it('a row per offered stress the tray has on, in the page’s order, each with its sentence, its slider and its size', () => {
    for (const seed of [DEV_SEEDS.health, DEV_SEEDS.retired, { ...DEV_SEEDS.health, enhancedSubsidies: true as const }]) {
      const offers = stressOffers(seed)
      const t = stressTrayView(START_SETTINGS, START_SETTINGS, offers)
      expect(t.rows.map((r) => r.id)).toEqual(offeredIds(offers))
      for (const row of t.rows) {
        expect(row.label).toBe(STRESS_WORDS[row.id].tray)
        if (isSizedStress(row.id)) {
          const r = STRESS_RANGES[row.id]
          expect(row).toMatchObject({ slider: { min: r.min, max: r.max, step: r.step, value: r.start }, value: STRESS_WORDS[row.id].size(r.start) })
        } else expect('slider' in row).toBe(false)
      }
      expect(t.refusals).toEqual(refusedWords(offers))
      expect(t.pendingDiffers).toBe(false)
    }
    // Each slider's screen-reader value carries its unit (U9): any size, in the row's own words.
    for (const row of stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers(DEV_SEEDS.health)).rows) if ('words' in row) expect(row.words(25)).toBe(STRESS_WORDS[row.id].size(25))
    expect(slots.stressPctLess(25)).toBe('25% less')
    // RC11's own rows read as they always have.
    const health = stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers(DEV_SEEDS.health))
    expect(health.rows.find((r) => r.id === 'social-security')).toMatchObject({ label: copy.stressTraySs, value: slots.stressPctLess(20) })
    expect(health.rows.find((r) => r.id === 'out-of-pocket')).toMatchObject({ label: copy.stressTrayOop, value: slots.stressPctHigher(50) })
    // Lower returns in points, from its 1-point start.
    expect(health.rows.find((r) => r.id === 'lower-returns')).toMatchObject({ label: copy.stressTrayReturns, value: '1 point less', slider: { min: 1, max: 3, step: 1, value: 1 } })
    expect(slots.stressPointsLess(3)).toBe('3 points less')
    // A longer life, in whole years from RightCapital's own 5, on every plan.
    expect(health.rows.find((r) => r.id === 'longer-life')).toMatchObject({ label: 'Everyone in your plan lives longer than B9 estimates', value: '5 years longer', slider: { min: 1, max: 10, step: 1, value: 5 } })
    expect(slots.stressYearsLonger(1)).toBe('1 year longer')
    expect(slots.stressAboveCoupleYears([copy.stressLongerLife])).toBe(
      'Longer life shows better odds than your plan. When you both live longer, you have more years together. Those years can have more income, such as two Social Security benefits, and joint tax brackets. They can cost your savings less than years on your own.',
    )
    // Market drop now, a percent of the stocks held, from its 20% start; the tray's sentence says when.
    expect(health.rows[0]).toMatchObject({ id: 'drop-now', label: 'Stocks fall at the start of your plan', value: '20% stock drop', slider: { min: 5, max: 50, step: 5, value: 20 } })
    // At retirement on a working plan's offers: its own sentence beside it.
    const working = offersOn(DEV_SEEDS.datesplit, { stockWeight: 0.6, stopOffsetYears: 5, pricedState: undefined })
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, working).rows.slice(0, 2).map((r) => [r.id, r.label, r.value])).toEqual([
      ['drop-now', copy.stressTrayDropNow, slots.stressPctDrop(20)],
      ['drop-at-retirement', 'Stocks fall in the year you stop working', '20% stock drop'],
    ])
    expect(health.refusals).toContain(copy.stressRefusedCurrentLaw)
    // The subsidy row: absent with no years before 65, present on a plan counting on the bigger discount.
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers({ ...DEV_SEEDS.retired, enhancedSubsidies: true })).rows.some((r) => r.id === 'subsidy-rules')).toBe(false)
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers({ ...DEV_SEEDS.health, enhancedSubsidies: true })).rows.find((r) => r.id === 'subsidy-rules')).toEqual({
      id: 'subsidy-rules',
      label: copy.stressTrayAca,
      value: copy.stressTrayAcaOn,
    })
  })

  it('an edit waiting for Refresh says so; a stress turned off leaves its row and keeps its box in the Edit list', () => {
    const offers = stressOffers(DEV_SEEDS.health)
    const pending = { ...START_SETTINGS, on: { ...START_SETTINGS.on, 'out-of-pocket': false } }
    const t = stressTrayView(pending, START_SETTINGS, offers)
    expect(t.pendingDiffers).toBe(true)
    expect(t.rows.map((r) => r.id)).toEqual(offeredIds(offers).filter((id) => id !== 'out-of-pocket'))
    expect(t.edit).toEqual(offeredIds(offers).map((id) => ({ id, label: STRESS_WORDS[id].name, checked: id !== 'out-of-pocket' })))
    expect(t.edit.find((e) => e.id === 'out-of-pocket')).toEqual({ id: 'out-of-pocket', label: copy.stressOutOfPocket, checked: false })
    // A size moved is an edit too, and moved back it is none.
    const moved = { ...START_SETTINGS, size: { ...START_SETTINGS.size, 'social-security': 25 } }
    expect(stressTrayView(moved, START_SETTINGS, offers).pendingDiffers).toBe(true)
    expect(stressTrayView({ ...moved, size: START_SETTINGS.size }, START_SETTINGS, offers).pendingDiffers).toBe(false)
  })
})

describe('sizeBase — what each size is a share of, in the plan’s own figures (the 2026-12-09 Caddie leftovers, (b))', () => {
  const paramsOf = (d: ScenarioDraft) => buildSpineParams(d)!
  const basesOf = (d: ScenarioDraft): StressBases => stressBases(d, paramsOf(d))
  const health = basesOf(DEV_SEEDS.health)

  it('`health` at the starting sizes, in the seed’s own dollars (each figure worked by hand from the seed)', () => {
    // $1,950,000 entered across the accounts, $1,185,000 of it in stocks (the household blend); the statement figures
    // $28,000 and $22,000 a year, spoken a month; $4,000 a year out of pocket; the market's 5%, 1% and 3%.
    expect(DEV_SEEDS.health.enteredAccounts.reduce((sum, a) => sum + a.valueToday!, 0)).toBe(1_950_000)
    expect(sizeBase('drop-now', 20, health)).toBe(
      'About $1,185,000 of your $1,950,000 in savings is in stocks. A 20% drop takes about $237,000 of that. Stocks then earn nothing more that year, while prices still rise.',
    )
    // No middle future drawn for a stop year (the spine has none): today's stocks, said as that.
    expect(sizeBase('drop-at-retirement', 20, health)).toBe(
      'Nobody can know what your stocks will be worth that year. Your plan starts with about $1,185,000 in stocks, and a 20% drop would take about $237,000 of that. Stocks would then earn nothing more that year, while prices still rise.',
    )
    // The answer's own middle future for the stop year: $2,400,000 of savings at the plan's stock share (1,185 of 1,950).
    expect(sizeBase('drop-at-retirement', 20, { ...health, stopYearSavings: 2_400_000 })).toBe(
      'In the middle future, your stocks are worth about $1,458,000 that year, in today’s dollars. A 20% drop takes about $292,000 of that. Stocks then earn nothing more that year, while prices still rise.',
    )
    // $1,458,462 of stocks and a $291,692 fall, each "about" on the block's $1,000 grain.
    expect(Math.round((2_400_000 * 1_185_000) / 1_950_000)).toBe(1_458_462)
    expect(sizeBase('higher-taxes', 20, health)).toBe('At 20% higher, each $1,000 of tax becomes $1,200.')
    expect(sizeBase('higher-taxes', 5, health)).toBe('At 5% higher, each $1,000 of tax becomes $1,050.')
    expect(sizeBase('social-security', 20, health)).toBe(
      'The benefits you entered, $2,333 and $1,833 a month at full retirement age, become about $1,867 and $1,467. Every benefit B9 works out from them is 20% smaller.',
    )
    expect(sizeBase('out-of-pocket', 50, health)).toBe('Your medical costs go from $4,000 a year to $6,000. That adds $2,000 a year to your spending at first.')
    expect(sizeBase('lower-returns', 1, health)).toBe('Here stocks average about 4% a year after inflation, down from about 5%. Bonds average about 0%, down from about 1%. Cash averages a loss of about 0.3% after inflation, down from about 0.7%.')
    expect(sizeBase('higher-inflation', 1, health)).toBe(
      'Here prices rise 1 percentage point a year faster than in your plan. After inflation, stocks average about 4% a year, down from about 5%. Bonds average about 0%, down from about 1%. Anything fixed in dollars, like a pension that stays flat, loses value faster too. Cash averages a loss of about 0.3% after inflation, down from about 0.7%.',
    )
    // A longer life names no figure of the plan's (its ages are the Tier 3 entry's).
    expect(sizeBase('longer-life', 5, health)).toBeNull()
  })

  it('every figure in a line is the one the stress runs: the writer’s own draft and params, at every size', () => {
    const num = (text: string): number[] => [...text.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, '')))
    for (const seed of [DEV_SEEDS.health, DEV_SEEDS.budget]) {
      const params = paramsOf(seed)
      const facts = planFacts(params, undefined)
      const bases = basesOf(seed)
      for (const id of SIZED_STRESS_IDS) {
        const r = STRESS_RANGES[id]
        for (let size = r.min; size <= r.max; size += r.step) {
          // "At retirement" needs a stop year; its dollars are today's, the same arithmetic as "now".
          const run = applyStress(seed, { id, size }, id === 'drop-at-retirement' ? { ...facts, stopOffsetYears: 5 } : facts)
          if (!run.ok) throw new Error(`[test] ${id} refused`)
          const line = sizeBase(id, size, bases)
          const ran = run.editParams?.(params) ?? params
          if (id === 'drop-now' || id === 'drop-at-retirement') {
            const falls = ran.stockShocks![0]!.drop * params.stockWeight * params.initialPortfolio
            // The fall is "about", on a grain no coarser than $1,000.
            expect(Math.abs(num(line!).at(-1)! - falls), `${id} ${size}`).toBeLessThanOrEqual(500.01)
          } else if (id === 'social-security') {
            const monthly = run.draft.people.map((p) => Math.round(p.pia! / 12))
            expect(num(line!).slice(-monthly.length), `${id} ${size}`).toEqual(monthly)
            expect(line, `${id} ${size}`).toContain(`is ${size}% smaller.`)
          } else if (id === 'out-of-pocket') {
            const [was, now, rise] = num(line!)
            expect([was, now], `${id} ${size}`).toEqual([seed.health.oopMedicalAnnual, Math.round(run.draft.health.oopMedicalAnnual!)])
            // The spending the run charges rose by the dollars the line names.
            expect(Math.round(run.draft.annualSpendingReal! - seed.annualSpendingReal!), `${id} ${size}`).toBe(rise)
          } else if (id === 'health-premiums') {
            const factor = ran.medicarePremiumFactor!
            expect((ran.overlay!.enrolledPremium ?? []).every((p, t) => p === factor * params.overlay!.enrolledPremium![t]!), `${id} ${size}`).toBe(true)
            if (bases.marketplacePremium !== undefined) expect(num(line!), `${id} ${size}`).toEqual([bases.marketplacePremium.monthly, Math.round(bases.marketplacePremium.monthly * factor)])
          } else if (id === 'lower-returns' || id === 'higher-inflation') {
            const tenth = (x: number): string => slots.stressMeanAbout(String(Math.abs(Math.round(x * 1000)) / 10), Math.round(x * 1000) < 0)
            expect(line, `${id} ${size}`).toContain(`stocks average ${tenth(ran.market.stock.mean)}`)
            expect(line, `${id} ${size}`).toContain(`Bonds average ${tenth(ran.market.bond.mean)}`)
            if (id === 'higher-inflation') expect(line).toContain(`Here prices rise ${Math.round(ran.inflationShift! * 1000) / 10} percentage point`)
          }
        }
      }
    }
  })

  it('U10’s second read, D-W10: higher taxes’ dollar pair passes the reader’s own check, the printed tax times the share’s factor landing on the printed after', () => {
    // The walked budget household's 2026 tax, $17,495 (m8's probe c): on $1,000 it read "about $17,000 … about $21,000",
    // and 17,000 × 1.2 is 20,400. Typed by hand.
    const at = (tax: number, size: number) => sizeBase('higher-taxes', size, { ...health, firstYearTax: { year: 2026, tax, payroll: false, leavesOut: null } })
    expect(at(17_495, 20)).toBe('Your plan’s tax for 2026 is about $17,500. At 20% higher, that’s about $21,000. Drawing the extra from your savings usually adds a little more.')
    // Every size on the slider and a spread of taxes: the printed pair always checks.
    const fig = (line: string) => [...line.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, '')))
    for (const tax of [458, 3_210, 12_600, 17_495, 33_333, 64_987, 120_450]) {
      for (const size of [5, 10, 15, 20]) {
        const [before, after] = fig(at(tax, size)!)
        const step = [1_000, 100, 10, 1].find((s) => before! % s === 0 && after! % s === 0)!
        expect(Math.round((before! * (1 + size / 100)) / step) * step, `${tax} at ${size}%`).toBe(after)
        expect(after, `${tax} at ${size}%: a rise that reads as one`).toBeGreaterThan(before!)
      }
    }
    // No factor: the grain as it was.
    expect(risePair(17_495, 20_994)(17_495)).toBe('17,000')
  })

  it('a return below zero is a loss in words, never a minus sign and never "-0"', () => {
    expect(sizeBase('lower-returns', 3, health)).toBe('Here stocks average about 2% a year after inflation, down from about 5%. Bonds average a loss of about 2%, down from about 1%. Cash averages a loss of about 2.3% after inflation, down from about 0.7%.')
    expect(sizeBase('higher-inflation', 3, health)).toContain('Bonds average a loss of about 1.9%, down from about 1%. Anything fixed in dollars')
    for (const id of ['lower-returns', 'higher-inflation'] as const) for (const size of [1, 2, 3]) expect(sizeBase(id, size, health)).not.toMatch(/-\d|−/)
  })

  /** A retired seed's year-by-year rows as the table asks them (its steady request, run by the engine), with every tax
   *  `factor` times higher where given: the run a higher-taxes bar makes, read one future at a time. */
  const steadyRows = (d: ScenarioDraft, factor?: number, outcome?: DateSearchOutcome): readonly LedgerYearRow[] => {
    const base = buildTableBase(d, outcome, 'entered')
    if (base.kind !== 'run') throw new Error(`[test] no table base: ${base.reason}`)
    const view = tableRequestsOn(d, factor === undefined ? base : { ...base, params: { ...base.params, taxRateFactor: factor } }, d).views.steady
    if (view.kind !== 'run') throw new Error('[test] the steady view is refused')
    const out = simulate(view.request.params, view.request.seed, view.request.options)
    if (out.indeterminate || out.infeasible) throw new Error('[test] the steady run failed')
    return out.distribution.ledgerRows ?? []
  }

  /** A retired seed's facts as compiled, and its first-year tax off its own steady rows. */
  const factsOf = (d: ScenarioDraft) => planFacts(paramsOf(d), undefined)
  const ownTax = (d: ScenarioDraft, factor?: number) => firstYearTaxOf(steadyRows(d, factor), START, factsOf(d), false)
  /** The two dollar figures a taxes line prints, before and after. */
  const pairOf = (line: string): string[] => [...line.matchAll(/about \$(\d+(?:,\d{3})*)/g)].map((m) => m[1]!)

  it('higher taxes in the household’s own dollars: the plan’s first-year tax, then the same income at the higher rates (b2)', () => {
    const own = ownTax(DEV_SEEDS.health)
    // `health` names no priced state, so the run charges no state income tax and the line says which tax it is.
    expect(own).toEqual({ year: 2026, tax: expect.closeTo(5377.11, 2), payroll: false, leavesOut: 'state-unpriced' })
    const bases = { ...health, firstYearTax: own! }
    expect(sizeBase('higher-taxes', 20, bases)).toBe(
      'Your plan’s federal tax for 2026 is about $5,400. At 20% higher, that’s about $6,500. Drawing the extra from your savings usually adds a little more.',
    )
    // At 5% the $100 grain read "$5,400 … $5,600" (5,400 × 1.05 is 5,670): on $10 the pair checks (U10's second read, D-W10).
    expect(sizeBase('higher-taxes', 5, bases)).toBe(
      'Your plan’s federal tax for 2026 is about $5,380. At 5% higher, that’s about $5,650. Drawing the extra from your savings usually adds a little more.',
    )
    // A priced state's tax is in the figure, so the line is "your plan's tax".
    expect(ownTax(DEV_SEEDS.nc)).toMatchObject({ leavesOut: null })
    expect(sizeBase('higher-taxes', 20, { ...health, firstYearTax: ownTax(DEV_SEEDS.nc)! })).toMatch(/^Your plan’s tax for 2026 is about \$7,700\. At 20% higher, that’s about \$9,200\. Drawing the extra/)
    // The tray's row carries it at the size it holds.
    const row = stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers(DEV_SEEDS.health), undefined, bases).rows.find((r) => r.id === 'higher-taxes')
    expect(row).toMatchObject({ base: sizeBase('higher-taxes', 20, bases) })
  })

  it('a plan that counts a long-term care cost: a short life pays it in the first year, so the line names the steady market; every other plan’s line names none', () => {
    const care: ScenarioDraft = { ...DEV_SEEDS.health, longTermCareByPerson: [{ kind: 'home', yearlyCost: 80_000, years: 3 }, { kind: 'none' }] }
    // Why no single first-year figure is every future's: the cost falls in the last three years of the life each future draws.
    const priced = paramsOf(care).longTermCare!
    expect(careCostForYear(priced, 0, [2, 30]), 'a life of two years: care in the first').toBeGreaterThan(0)
    expect(careCostForYear(priced, 0, [30, 30]), 'a long life: none in the first').toBe(0)
    const own = firstYearTaxOf(steadyRows(care), START, factsOf(care), false)!
    expect(own.steadyOnly).toBe(true)
    expect(sizeBase('higher-taxes', 20, { ...basesOf(care), firstYearTax: own })).toMatch(/^In the steady market, your plan’s federal tax for 2026 is about \$[\d,]+\. At 20% higher, that’s about \$[\d,]+\./)
    expect(ownTax(DEV_SEEDS.health)).not.toHaveProperty('steadyOnly')
  })

  it('the two figures never print alike: a rise is never read as none, on every taxed retired seed and every size (the review’s finding)', () => {
    const r = STRESS_RANGES['higher-taxes']
    const sizes = Array.from({ length: (r.max - r.min) / r.step + 1 }, (_, i) => r.min + i * r.step)
    let seeds = 0
    for (const d of Object.values(DEV_SEEDS)) {
      if (buildTableBase(d, undefined, 'entered').kind !== 'run') continue
      const own = ownTax(d)
      if (own === null) continue
      seeds++
      for (const size of sizes) {
        const [before, after] = pairOf(sizeBase('higher-taxes', size, { ...health, firstYearTax: own })!)
        expect(before, `${own.tax.toFixed(0)} at ${size}%`).not.toBe(after)
      }
    }
    expect(seeds, '[non-vacuity] retired seeds that pay first-year tax').toBeGreaterThanOrEqual(10)
    // `buckets` printed "about $500 … makes that about $500" at every size on the pair's own grain.
    expect(pairOf(sizeBase('higher-taxes', 20, { ...health, firstYearTax: ownTax(DEV_SEEDS.buckets)! })!)).toEqual(['460', '550'])
    // Every tax from the floor up, at every size: the grain follows the rise.
    for (let tax = FIRST_YEAR_TAX_FLOOR; tax <= 60_000; tax += 37) {
      for (const size of sizes) {
        const [before, after] = pairOf(sizeBase('higher-taxes', size, { ...health, firstYearTax: { year: 2026, tax, payroll: false, leavesOut: null } })!)
        expect(before, `${tax} at ${size}%`).not.toBe(after)
      }
    }
    expect(pairOf(sizeBase('higher-taxes', 5, { ...health, firstYearTax: { year: 2026, tax: 12_600, payroll: false, leavesOut: null } })!)).toEqual(['12,600', '13,200'])
    expect(pairOf(sizeBase('higher-taxes', 5, { ...health, firstYearTax: { year: 2026, tax: 100, payroll: false, leavesOut: null } })!)).toEqual(['100', '105'])
  })

  it('the bar’s own first-year tax sits close to the line’s figure: usually a little above it, a hair under on a plan that fills to a line', () => {
    // "Drawing the extra from your savings usually adds a little more": the stressed run pays the same income's higher tax and
    // then the tax on what it took out to pay it. Measured here through the run a higher-taxes bar makes; `borderline` runs
    // furthest past the figure. `healthline` fills to an income line, so each extra dollar taken out pushes a conversion
    // dollar out and the bill comes in a hair UNDER: the reason the line says "usually", never "always".
    const r = STRESS_RANGES['higher-taxes']
    for (const seed of ['health', 'retired', 'nc', 'borderline', 'healthline'] as const) {
      const own = ownTax(DEV_SEEDS[seed])!
      for (let size = r.min; size <= r.max; size += r.step) {
        const ran = ownTax(DEV_SEEDS[seed], 1 + size / 100)!
        const ratio = ran.tax / raisedTax(own.tax, size)
        expect(ratio, `${seed} ${size}%: within half a percent under`).toBeGreaterThan(0.995)
        expect(ratio, `${seed} ${size}%: "a little more", within 5%`).toBeLessThan(1.05)
        if (seed === 'healthline') expect(ratio, `healthline ${size}%: [the "usually"] under the figure`).toBeLessThan(1)
        else expect(ratio, `${seed} ${size}%: at or above the figure`).toBeGreaterThanOrEqual(1 - 1e-9)
      }
    }
  })

  it('a working first year: in the run a higher-taxes bar makes, the pay check’s income tax and its payroll tax each rise by exactly the factor', () => {
    // A date answer whose band stops work five years out (the table's own base for it), so year one is a working year.
    const outcome = { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears: 5, track: 'lifestyle' } } as unknown as DateSearchOutcome
    for (const seed of ['date', 'datesplit'] as const) {
      const plain = steadyRows(DEV_SEEDS[seed], undefined, outcome).find((r) => r.t === 0)!
      const raised = steadyRows(DEV_SEEDS[seed], 1.2, outcome).find((r) => r.t === 0)!
      expect(plain.workingYear, `${seed}: [test setup] a working first year`).toBeDefined()
      expect(plain.workingYear!.payrollTax, `${seed}: [non-vacuity] payroll tax charged`).toBeGreaterThan(1_000)
      expect(plain.workingYear!.taxOnOutsideIncome, `${seed}: [non-vacuity] income tax on pay charged`).toBeGreaterThan(1_000)
      expect(raised.workingYear!.payrollTax, `${seed}: payroll tax`).toBeCloseTo(plain.workingYear!.payrollTax * 1.2, 2)
      expect(raised.workingYear!.taxOnOutsideIncome, `${seed}: the pay check's income tax`).toBeCloseTo(plain.workingYear!.taxOnOutsideIncome * 1.2, 2)
      // So the working line's after-figure, with no tail, is the run's own.
      const facts = { stockWeight: 0.6, stopOffsetYears: 5, pricedState: undefined } as const
      const own = firstYearTaxOf([plain], START, facts, false)!
      expect(firstYearTaxOf([raised], START, facts, false)!.tax / raisedTax(own.tax, 20), `${seed}: the sum`).toBeCloseTo(1, 3)
    }
  })

  it('a working year counts the pay check’s income tax and payroll tax and says so; what the run never charges is named; no figure where there is none to give', () => {
    const rowOf = (more: Partial<LedgerYearRow>): LedgerYearRow => ({ t: 0, ranOut: false, taxPaid: 0, ...more }) as unknown as LedgerYearRow
    const pay = { taxOnOutsideIncome: 9_080, payrollTax: 8_415 } as LedgerYearRow['workingYear']
    const nc = { stockWeight: 0.6, stopOffsetYears: 5, pricedState: 'NC' } as const
    // What savings add on top of pay ($600), the pay check's income tax and its payroll tax: every tax the stress raises.
    // Paid from pay, so the line carries no "a little more" tail.
    const working = firstYearTaxOf([rowOf({ taxPaid: 600, workingYear: pay })], 2027, nc, false)
    expect(working).toEqual({ year: 2027, tax: 18_095, payroll: true, leavesOut: null })
    expect(sizeBase('higher-taxes', 20, { ...health, firstYearTax: working! })).toBe('Your plan’s tax for 2027 is about $18,000, payroll tax included. At 20% higher, that’s about $22,000.')
    // Pennsylvania's tax on pay is the household's own figure in a working year, so the sum leaves it out and says so; a
    // retired first year there is taxed whole.
    const pa = { ...nc, pricedState: 'PA' } as const
    expect(sizeBase('higher-taxes', 20, { ...health, firstYearTax: firstYearTaxOf([rowOf({ taxPaid: 600, workingYear: pay })], 2027, pa, false)! })).toBe(
      'Your plan’s tax for 2027 is about $18,000, payroll tax included, without Pennsylvania’s tax on your pay. At 20% higher, that’s about $22,000.',
    )
    expect(firstYearTaxOf([rowOf({ taxPaid: 4_000 })], 2026, pa, false)).toMatchObject({ leavesOut: null })
    expect(firstYearTaxOf([rowOf({ taxPaid: 600, workingYear: pay })], 2027, { ...nc, pricedState: undefined }, false)).toMatchObject({ leavesOut: 'state-unpriced' })
    // The essentials-only pass withdraws for essentials alone once work stops: its retired first year is not the plan's
    // tax, so no figure; a working first year is the same on both passes.
    expect(firstYearTaxOf([rowOf({ taxPaid: 4_000 })], 2026, nc, true)).toBeNull()
    expect(firstYearTaxOf([rowOf({ taxPaid: 600, workingYear: pay })], 2027, nc, true)).toMatchObject({ tax: 18_095 })
    // Only the first year (later rows read a market), never the year the money ran out, never a year all but untaxed.
    expect(firstYearTaxOf([rowOf({ t: 1, taxPaid: 4_000 })], 2026, nc, false)).toBeNull()
    expect(firstYearTaxOf([rowOf({ taxPaid: 4_000, ranOut: true })], 2026, nc, false)).toBeNull()
    expect(firstYearTaxOf([rowOf({ taxPaid: FIRST_YEAR_TAX_FLOOR - 0.01 })], 2026, nc, false)).toBeNull()
    expect(firstYearTaxOf([], 2026, nc, false)).toBeNull()
    // `budget` pays its first year from savings already taxed: no tax, so the line stays the example.
    expect(ownTax(DEV_SEEDS.budget)).toBeNull()
    expect(sizeBase('higher-taxes', 20, basesOf(DEV_SEEDS.budget))).toBe('At 20% higher, each $1,000 of tax becomes $1,200.')
  })

  it('one statement figure, two alike, and a working plan’s medical rise each read their own way; nothing to name is no line', () => {
    expect(sizeBase('social-security', 20, { ...health, statementFigures: [33_600] })).toBe(
      'The benefit you entered, $2,800 a month at full retirement age, becomes $2,240. Every benefit B9 works out from it is 20% smaller.',
    )
    expect(sizeBase('social-security', 25, { ...health, statementFigures: [24_000, 24_000] })).toBe(
      'Each benefit you entered, $2,000 a month at full retirement age, becomes $1,500. Every benefit B9 works out from them is 25% smaller.',
    )
    expect(sizeBase('social-security', 20, { ...health, statementFigures: [] })).toBeNull()
    expect(sizeBase('out-of-pocket', 50, { ...health, raisesWorkingYear: true })).toBe(
      'Your medical costs go from $4,000 a year to $6,000. That adds $2,000 a year to your spending at first, and to “Expenses while you work”.',
    )
    // A figure with cents prints whole dollars as "about", and the rise is the printed figures' difference.
    expect(sizeBase('out-of-pocket', 10, { ...health, outOfPocket: 4_005 })).toBe('Your medical costs go from $4,005 a year to about $4,406. That adds about $401 a year to your spending at first.')
    expect(sizeBase('out-of-pocket', 50, { ...health, outOfPocket: undefined })).toBeNull()
    expect(sizeBase('drop-now', 20, { ...health, stockWeight: 0 })).toBeNull()
    expect(sizeBase('drop-now', 20, { ...health, savings: 0 })).toBeNull()
    expect(sizeBase('drop-at-retirement', 20, { ...health, stockWeight: 0, stopYearSavings: 2_400_000 })).toBeNull()
    // The working-year clause reads the RUN: a retired plan's stored working-year figure never reaches its run, so the
    // line never names it (the review: an all-retired draft can hold one).
    const storedW = { ...DEV_SEEDS.health, workingYearCost: DEV_SEEDS.dip.workingYearCost! }
    expect(basesOf(storedW).raisesWorkingYear).toBe(false)
    expect(sizeBase('out-of-pocket', 50, basesOf(storedW))).toBe('Your medical costs go from $4,000 a year to $6,000. That adds $2,000 a year to your spending at first.')
  })

  it('the tray’s rows carry the line at the size the tray holds, and none without the plan’s figures', () => {
    const offers = stressOffers(DEV_SEEDS.health)
    const bare = stressTrayView(START_SETTINGS, START_SETTINGS, offers)
    expect(bare.rows.some((r) => 'base' in r)).toBe(false)
    const t = stressTrayView(START_SETTINGS, START_SETTINGS, offers, undefined, health)
    for (const row of t.rows) {
      const want = isSizedStress(row.id) ? sizeBase(row.id, START_SETTINGS.size[row.id], health) : null
      expect('base' in row ? row.base : null, row.id).toBe(want)
    }
    expect(t.rows.filter((r) => !('base' in r)).map((r) => r.id)).toEqual(['longer-life'])
    // The slider moved, not yet run: the line follows the tray, the bars' own sizes stay the committed ones.
    const moved = { ...START_SETTINGS, size: { ...START_SETTINGS.size, 'drop-now': 35 } }
    const row = stressTrayView(moved, START_SETTINGS, offers, undefined, health).rows.find((r) => r.id === 'drop-now')
    expect(row).toMatchObject({ value: '35% stock drop', base: 'About $1,185,000 of your $1,950,000 in savings is in stocks. A 35% drop takes about $415,000 of that. Stocks then earn nothing more that year, while prices still rise.' })
  })
})

describe('stressView — a what-if on the page', () => {
  const offers = stressOffers(DEV_SEEDS.health)
  const on = (plan: WhatIfReading, more: Partial<StressViewInput> = {}, whatIf: StressViewInput['whatIf'] = { setsStop: false, loading: false }) =>
    stressView({ startCalendarYear: START, plan, planClockYears: 0, offers, committed: START_SETTINGS, bars: new Map([['social-security', ready(headline(8))]]), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: null, whatIf, ...more })

  it('its own run stands first, named as the what-if, and no line of the page calls it your plan', () => {
    const v = barsOf(on(headline(8)))
    expect(v.bars[0]).toMatchObject({ id: 'baseline', name: copy.stressBaselineWhatIf, count: '8 of 10' })
    const said = [v.intro, v.description, ...v.notes.filter((n) => n.includes('keeps')), ...v.bars.map((b) => b.point), v.notes.find((n) => n.startsWith('Not tested'))!]
    for (const line of said) expect(line).not.toMatch(/your plan/i)
    expect(v.notes[0]).toContain('this what-if at 8 of 10')
  })

  it('the stop year is said by whose it is: the what-if’s own, or your plan’s where B9 found no date', () => {
    expect(barsOf(on(offset(0.9), {}, { setsStop: true, loading: false })).readsAt[0]).toContain('the year this what-if sets')
    expect(barsOf(on(offset(0.9), { noDate: true }, { setsStop: true, loading: false })).readsAt[0]).toContain('the year this what-if sets')
    expect(barsOf(on(offset(0.9), { noDate: true })).readsAt[0]).toMatch(/^B9 found no date for your plan/)
    expect(barsOf(on(offset(0.9))).readsAt[0]).toContain('the year your answer uses')
    // A count held while it runs again may be from your plan's older answer: no year of your plan's is said over it.
    expect(barsOf(on(offset(0.9), {}, { setsStop: false, loading: true })).readsAt).toEqual([])
    expect(barsOf(on(offset(0.9), {}, { setsStop: true, loading: true })).readsAt[0]).toContain('the year this what-if sets')
  })

  it('a held count of the what-if’s keeps the chart under its veil, with no line that reads the counts together', () => {
    const v = barsOf(on(headline(8), {}, { setsStop: false, loading: true }))
    expect([v.loading, v.lead]).toEqual([true, 0])
  })

  it('a style the what-if holds is named as left out of ITS count', () => {
    const v = barsOf(on(headline(8), { rule: 'Guardrails' }))
    expect(v.bars[0]!.detail).toBe('without Guardrails')
    expect(v.intro).toContain('this what-if without Guardrails')
  })

  it('read with the style its own copy holds: its counts, its table and its words, every one the what-if’s', () => {
    const plan = hostReadingFor(STYLED_RETIRED.higher.answer)
    if (plan.kind !== 'retired') throw new Error('[test setup]')
    const run = (ruled: number, entered: number): StressBarRun => ({ kind: 'ready', reading: headline(entered), styled: { kind: 'read', pair: { ruled: headline(ruled), entered: headline(entered), facts: plan.facts } }, updating: false })
    const own = run(8, 6)
    const styled = styledWhatIf(own, plan.draft, 'what-if')!
    const bars = new Map<StressBarId, StressBarRun>([['social-security', run(8, 5)], ['higher-taxes', run(9, 6)]])
    const v = barsOf(on(headline(6), { styled, rule: 'Guardrails', ruleClause: 'R23', bars }))
    expect(v.bars.map((b) => [b.name, b.detail, b.count])).toEqual([['This what-if', 'with Guardrails', '8 of 10'], ['Higher taxes', '20% higher', '9 of 10'], ['Social Security', '20% less', '8 of 10']])
    expect(v.table!.rows.map((r) => [r.with, r.without])).toEqual([['8 of 10', '6 of 10'], ['9 of 10', '6 of 10'], ['8 of 10', '5 of 10']])
    for (const r of v.table!.rows) expect(r.cost).toContain('below this what-if’s spending')
    expect(v.styledBaseline).toBe(true)
    expect(v.intro).toMatch(/with this what-if\. Every bar uses its Guardrails\.$/)
    expect(v.description).toContain('Every count is with this what-if’s Guardrails. This what-if comes first')
    const said = [v.intro, v.description, ...v.notes.filter((n) => !n.startsWith('Not tested')), ...v.table!.rows.map((r) => r.cost)].join(' ')
    expect(said).toContain('Higher taxes shows better odds than this what-if. Guardrails can cut')
    expect(said).not.toMatch(/your plan|without Guardrails|R23/i)
    // Held under "Loading…" it is still the styled page; where its pass with the style failed, or it holds none, it is not.
    expect(styledWhatIf({ kind: 'loading', held: headline(6), heldStyled: own.kind === 'ready' ? own.styled! : undefined! }, plan.draft, 'plan')?.kind).toBe('what-if')
    expect(styledWhatIf({ kind: 'ready', reading: headline(6), styled: { kind: 'unread', style: 'guardrails' }, updating: false }, plan.draft, 'plan')).toBeNull()
    expect(styledWhatIf(ready(headline(6)), plan.draft, 'plan')).toBeNull()
  })

  it('with a style read, the year is still said by whose it is, and a drop while someone works comes before the style', () => {
    const plan = hostReadingFor(STYLED_WORKING.sooner.answer)
    if (plan.kind !== 'working') throw new Error('[test setup]')
    const styled = { kind: 'what-if', style: plan.style, draft: plan.draft, base: 'plan', ruled: plan.ruled, entered: plan.entered, facts: plan.facts } as const
    const bars = new Map<StressBarId, StressBarRun>([['drop-now', { kind: 'ready', reading: plan.entered, styled: { kind: 'read', pair: plan }, updating: false }]])
    const at = (more: Partial<StressViewInput>, whatIf?: StressViewInput['whatIf']) => barsOf(on(plan.entered, { styled, bars, ...more }, whatIf))
    expect(at({}).readsAt[0]).toContain('the year your answer uses')
    expect(at({}, { setsStop: true, loading: false }).readsAt[0]).toContain('the year this what-if sets')
    expect(at({ noDate: true, noDateWith: 'Guardrails' }).readsAt[0]).toMatch(/^B9 found no date for your plan with Guardrails in the years it tries\./)
    expect(at({}).table!.notes).toEqual([slots.stressTableBeforeStyle(['Market drop now'], 'Guardrails')])
  })

  it('the year its bars take from your plan: the headline’s where your plan reads its style, else the plan table’s own', () => {
    const table = { route: 'no-date', enteredStop: { kind: 'only-with', styleDatedElsewhere: true, style: 'guardrails' } } as const
    expect(planYearOf(hostReadingFor(STYLED_WORKING.sooner.answer), table)).toEqual({ noDate: false, enteredStop: null })
    expect(planYearOf(hostReadingFor(STYLED_WORKING.noneWith.answer), null)).toEqual({ noDate: true, noDateWith: 'Guardrails', enteredStop: null })
    expect(planYearOf(hostReadingFor(STYLED_WORKING.neither.answer), null)).toEqual({ noDate: true, enteredStop: null })
    for (const r of [null, hostReadingFor(STYLED_ENTERED.essentials.answer), hostReadingFor(STYLED_RETIRED.higher.answer)]) expect(planYearOf(r, table)).toEqual({ noDate: true, enteredStop: table.enteredStop })
    expect(planYearOf(null, null)).toEqual({ noDate: false, enteredStop: null })
  })

  it('with no bars to draw the page says why: the refusal by name, still working, or no odds', () => {
    const subject = { kind: 'run' } as unknown as Parameters<typeof whatIfWords>[0]
    expect(whatIfWords({ kind: 'refused', refusal: { kind: 'account-gone', accountId: 'x' } }, null, START)).toMatchObject({ words: copy.workbenchRailRefusedAccountGone })
    expect(whatIfWords(subject, { kind: 'loading' }, START)).toMatchObject({ words: copy.stressWhatIfWaiting })
    expect(whatIfWords(subject, { kind: 'error' }, START)).toMatchObject({ words: copy.stressWhatIfNoReading })
    expect(whatIfWords(subject, { kind: 'loading', held: headline(8) }, START)).toBeNull()
    expect(whatIfWords(subject, ready(headline(8)), START)).toBeNull()
  })

  it('where a cost comes off, both market stresses say the averages are after it, before the cash’s own line', () => {
    const bases: StressBases = { savings: 1_000_000, stockWeight: 0.6, stockMean: 0.04685, bondMean: 0.00697, inflation: 0.03, cashReturn: 0.0068, statementFigures: [], outOfPocket: undefined, raisesWorkingYear: false }
    const after = ' These averages are after your fund and adviser costs. Cash averages'
    for (const id of ['lower-returns', 'higher-inflation'] as const) {
      expect(sizeBase(id, 1, { ...bases, afterCosts: true })).toContain(after)
      expect(sizeBase(id, 1, bases)).not.toContain('costs')
    }
  })

  it('the tray’s refusals and note name the what-if where a what-if can bring them about', () => {
    const none = { ...offers, 'drop-now': { kind: 'no-stocks', id: 'drop-now' } } as StressOffers
    const tray = stressTrayView(START_SETTINGS, START_SETTINGS, none, undefined, undefined, true, true)
    expect(tray.refusals[0]).toContain('this what-if holds no stocks')
    expect(tray.note).toBe(copy.stressTrayNoteWhatIf)
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, none).refusals[0]).toContain('your plan holds no stocks')
    // Its stocks are the what-if's, never "in your invested accounts" or "your plan starts with".
    const bases: StressBases = { savings: 1_000_000, stockWeight: 0.9, stockMean: 0.05, bondMean: 0.01, inflation: 0.025, statementFigures: [], outOfPocket: undefined, raisesWorkingYear: false }
    const lines = (['drop-now', 'drop-at-retirement'] as const).map((id) => sizeBase(id, 20, bases, true)!)
    for (const l of lines) expect(l).toMatch(/this what-if starts with/i)
    for (const l of lines) expect(l).not.toMatch(/your plan|your invested accounts/)
    // With one of you working on, the stop in the first year is the first of you's.
    const first = { ...offers, 'drop-at-retirement': { kind: 'stops-this-year' } } as StressOffers
    const facts = { stockWeight: 0.6, stopOffsetYears: 0, pricedState: undefined }
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, first, { ...facts, lastStopOffsetYears: 3 }, undefined, true, true).refusals[0]).toContain('the first of you stops working')
    expect(stressTrayView(START_SETTINGS, START_SETTINGS, first, facts, undefined, true, true).refusals[0]).toContain('you stop working')
  })
})

describe('read with your plan’s spending style: every bar, and the table under the chart', () => {
  // The recorded Guardrails couple (9 of 10 with it, 7 without). Its bars are made up: a count each way, on its own facts.
  const { answer } = STYLED_RETIRED.higher
  const reading = hostReadingFor(answer)
  if (reading.kind !== 'retired') throw new Error('[test setup] the retired answer reads its style')
  const pct = (n: number, sf: number, state = 'on-track'): WhatIfReading => ({ ...headline(n, state), survivalFraction: sf }) as WhatIfReading
  const both = (ruled: WhatIfReading, entered: WhatIfReading, facts = reading.facts): StressBarRun => ({ kind: 'ready', reading: entered, styled: { kind: 'read', pair: { ruled, entered, facts } }, updating: false })
  const styledView = (bars: [StressBarId, StressBarRun][], over: Partial<StressViewInput> = {}) =>
    barsOf(stressView({ startCalendarYear: START, plan: headline(7), styled: reading, planClockYears: 0, offers: stressOffers(DEV_SEEDS.budgetguardrails), committed: START_SETTINGS, bars: new Map(bars), stateClause: null, refiguring: false, noDate: false, enteredStop: null, rule: 'Guardrails', ruleClause: 'R23', ...over }))
  const CUTS = 'About 95 of 100 futures have a year below your plan. 18 of them fall to your Essential lines, the middle one for 9 years.'

  it('each bar stands at its count with the style; its row gives both counts and the cuts; no line says the style is left out', () => {
    const v = styledView([['social-security', both(headline(7), headline(5))], ['combined', both(headline(1), headline(0))]])
    expect(v.bars.map((b) => [b.id, b.detail, b.count, b.height])).toEqual([['baseline', 'with Guardrails', '9 of 10', 9], ['social-security', '20% less', '7 of 10', 7], ['combined', copy.stressCombinedSub, '1 of 10', 1]])
    expect(v.table!.heads).toEqual({ row: 'Stress', with: 'With Guardrails', without: 'Without it', cost: 'Less spending with it' })
    expect(v.table!.rows.map((r) => [r.id, r.with, r.without, r.cost])).toEqual([['baseline', '9 of 10', '7 of 10', CUTS], ['social-security', '7 of 10', '5 of 10', CUTS], ['combined', '1 of 10', '0 of 10', CUTS]])
    expect([v.intro, ...v.readsAt, ...v.notes].join(' ')).not.toMatch(/without Guardrails|R23/)
    expect(v.description).toContain('Every count is with your Guardrails. Your plan comes first')
  })

  it('a count the style lowers still shows its cuts; a run with no year below the plan says how few, never "no future"', () => {
    const none = { ...reading.facts, yearBelowPlanFutures: 0, yearOnLimitFutures: 0 }
    const v = styledView([['social-security', both(headline(5), headline(6))], ['higher-taxes', both(headline(8), headline(8), none)]])
    expect(v.table!.rows.slice(1).map((r) => [r.id, r.with, r.without, r.cost])).toEqual([
      ['higher-taxes', '8 of 10', '8 of 10', 'Fewer than 1 of 100 futures have a year below your plan before the money runs out.'],
      ['social-security', '5 of 10', '6 of 10', CUTS],
    ])
  })

  it('where the style lowers a count, the table says it also raised spending in futures that ran out: only then, and only where that is so of every such row', () => {
    const lower = hostReadingFor(STYLED_RETIRED.lower.answer)
    if (lower.kind !== 'retired') throw new Error('[test setup] the 8% start reads its style')
    const WHY = 'Where the odds are lower with Guardrails, some futures run out of money after it raises your spending.'
    const says = (bars: [StressBarId, StressBarRun][], styled: NonNullable<StressViewInput['styled']> = lower) => styledView(bars, { styled }).table!.notes
    // Your plan's own row: 4 of 10 with it, 7 without, and all 620 futures it lost had spent above the plan first.
    expect(says([])).toEqual([WHY])
    // A count held under "Loading…" is still a row on the page.
    const down = { ruled: headline(4), entered: headline(6), facts: lower.facts }
    expect(says([['social-security', { kind: 'loading', held: headline(6), heldStyled: { kind: 'read', pair: down }, heldSize: 20 }]], reading)).toEqual([WHY])
    // No count lower: nothing to say, however many futures rose.
    expect(says([['social-security', both(headline(7), headline(7), lower.facts)]], reading)).toEqual([])
    // One lower row with no such future: the sentence would be false of it, so none prints.
    const never = { ...lower.facts, lostFuturesAbovePlan: 0 }
    expect(says([['social-security', both(headline(4), headline(6), never)]])).toEqual([])
  })

  it('a run whose pass with the style failed draws no bar and says so, and keeps its count without the style; a failed run has neither', () => {
    const v = styledView([['social-security', { kind: 'ready', reading: headline(5), styled: { kind: 'unread', style: 'guardrails' }, updating: false }], ['lower-returns', { kind: 'error' }]])
    expect(v.bars.slice(1).map((b) => [b.count, b.height])).toEqual([['', null], ['', null]])
    expect(v.table!.rows.slice(1).map((r) => [r.with, r.without, r.cost])).toEqual([['Not worked out', '5 of 10', ''], ['Not worked out', 'Not worked out', '']])
    expect(v.notes).toContain('Social Security: B9 couldn’t work out the count with Guardrails, so the bar shows none.')
  })

  it('in flight: a held row keeps both its counts at the size it ran; with none held it says Loading…', () => {
    const pair = { ruled: headline(7), entered: headline(5), facts: reading.facts }
    const v = styledView([['social-security', { kind: 'loading', held: headline(5), heldStyled: { kind: 'read', pair }, heldSize: 40 }], ['lower-returns', { kind: 'loading' }]])
    expect(v.table!.rows.slice(1).map((r) => [r.detail, r.with, r.without])).toEqual([['40% less', '7 of 10', '5 of 10'], ['1 point less', 'Loading…', 'Loading…']])
    // Another style's held counts are dropped, never shown under this one's name.
    const ask = { kind: 'one', choice: { id: 'social-security', size: 20 } } as const
    const landed = { reading: headline(5), ask, styled: { kind: 'read', pair } as const, style: 'floor' }
    expect(heldFor(ask, landed, 'floor')).toEqual({ held: headline(5), heldStyled: { kind: 'read', pair }, heldSize: 20 })
    expect(heldFor(ask, landed, 'guard')).toBeUndefined()
    expect(heldFor(ask, landed)).toBeUndefined()
  })

  it('a bar above your plan’s: its own reason only where its count without the style stands above too, else the cuts', () => {
    const top = headline(9, 'over-funded')
    const own = styledView([['lower-returns', both(top, headline(8))]]).notes
    expect(own).toContain(slots.stressAboveSmallerSavings(['Lower returns'], null))
    expect(own.join(' ')).not.toContain('can cut your spending more in a test')
    const cuts = styledView([['lower-returns', both(top, headline(7))], ['out-of-pocket', both(top, headline(6))]]).notes
    expect(cuts).toContain('Medical costs and Lower returns show better odds than your plan. Guardrails can cut your spending more in a test, and then your money can last in more futures. The table shows those cuts.')
    expect(cuts.join(' ')).not.toContain('Smaller savings mean')
  })

  it('bars that share your plan’s count are put worst first by the count with the style, never the one without it', () => {
    const plan = { ...reading, ruled: pct(9, 0.9) }
    const v = styledView([['higher-taxes', both(pct(9, 0.89), pct(5, 0.5))], ['social-security', both(pct(9, 0.86), pct(7, 0.7))]], { styled: plan })
    expect(v.notes[0]).toBe('These keep your plan at 9 of 10 futures, roughly worst first: Social Security and Higher taxes. Each can still lower your odds or cut your spending more.')
  })

  it('the table’s notes: the stresses whose returns the style expects, and the drops that land before it starts', () => {
    const bar = both(headline(7), headline(5))
    expect(styledView([['social-security', bar], ['combined', bar]]).table!.notes, 'neither held').toEqual([])
    expect(styledView([['lower-returns', bar], ['drop-now', bar], ['combined', bar]]).table!.notes, 'all retired, a drop now is the style’s own first year').toEqual(['In Lower returns and Combined, savings earn less, and Guardrails expects that from the start. A surprise would bring more cuts.'])
    const working = hostReadingFor(STYLED_WORKING.sooner.answer)
    if (working.kind !== 'working') throw new Error('[test setup]')
    const asked: [StressBarId, StressBarRun][] = [['drop-now', bar], ['drop-at-retirement', bar]]
    expect(styledView(asked, { styled: working }).table!.notes).toEqual(['Guardrails starts once no one works, from the savings you have then. So Market drop now shows in your odds more than in the cuts.'])
    expect(styledView(asked, { styled: working, last: { who: 'Sam', years: 3 } as unknown as NonNullable<StressViewInput['last']> }).table!.notes).toEqual([
      'Guardrails starts once no one works, from the savings you have then. So Market drop now and Market drop when you stop show in your odds more than in the cuts.',
    ])
    // A starting share he entered is held against the share drawn once no one works, which that drop raises: the cuts come.
    const typed = { ...working, draft: { ...working.draft, spendingStyle: { ...working.draft.spendingStyle!, startingRate: 0.05 } } } as typeof working
    expect(styledView(asked, { styled: typed }).table!.notes).toEqual([])
  })

  it('Medical costs on a plan with one spending figure raises that figure, so its cuts are shares of the test’s spending; line by line, of the plan’s', () => {
    const bar = both(headline(7), headline(5))
    const bars: [StressBarId, StressBarRun][] = [['out-of-pocket', bar], ['higher-taxes', bar], ['combined', bar]]
    const oneFigure = { ...reading, draft: { ...reading.draft, budget: undefined } } as typeof reading
    const says = (v: ReturnType<typeof styledView>) => v.table!.rows.filter((r) => r.cost.includes('below the spending in this test')).map((r) => r.id)
    expect(says(styledView(bars, { styled: oneFigure }))).toEqual(['out-of-pocket', 'combined'])
    expect(says(styledView(bars))).toEqual([])
    expect(says(styledView(bars.slice(1), { styled: oneFigure })), 'Combined without it').toEqual([])
  })
})
