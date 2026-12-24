import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { simulate } from '@engine/simulate'
import { accountSources, buildSpineParams, missingRequiredFacts, sourceBalance } from '@intake/intakeMap'
import { DATE_OFFSET_WINDOW_TOP, lastYearTried } from '@engine/dateSearch'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft, SolveAnswer } from '@store/memoryModel'
import type { SavedRecommendationStatus } from '@store/savedRecommendation'
import type { DateSearchOutcome, DateTrackOutcome, LedgerYearRow, SavedRecommendationV3 } from '@shared/model'
import { DEV_SEEDS } from '../../../devSeeds'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING } from '../../../__tests__/styledAnswers'
import { copy, slots } from '../../../copy'
import { committed as committedSolve, leaveMoreRec, workingRec } from '../../tax/__tests__/fixtures'
import { formatMmDollar } from '../../../money'
import { ringFace } from '../../../ringReading'
import { tableRunFor, type TableMeta } from '../../../workbench/tableRun'
import { planReadingFor, whatIfRunFor } from '../../../workbench/whatIfRun'
import type { RecommendationView } from '../../../recommendationView'
import { axisTicks, fanOptions } from '@viz/charts/fanOptions'
import { fanLabels, retiredRows, snapshotView, steadyStats, type SnapshotInput, type SteadyRows } from '../snapshotView'
import { Snapshot } from '../Snapshot'
import { taxAllocationView } from '../../investment/investmentView'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * Snapshot's composer (Act 6 · RC3, the plan's RC3 test scenarios): the honesty laws of the home, each decided here and
 * read by `Snapshot.tsx` (insight 048). The steady-future rows come from the engine's own run of the plan's table
 * request (`tableRunFor`), never hand-typed, wherever a figure is summed.
 */

// The committed solve's view is the recommendation machine's own, tested in its own file; the card's wiring is what
// this file pins, so a committed solve reads a planted recommended view.
const plantedRec = vi.hoisted(() => ({ view: null as unknown }))
vi.mock('../../../recommendationView', async (orig) => {
  const real = await orig<typeof import('../../../recommendationView')>()
  return { ...real, recommendationView: (...args: Parameters<typeof real.recommendationView>) => (plantedRec.view as RecommendationView | null) ?? real.recommendationView(...args) }
})

const RETIRED = DEV_SEEDS.retired
const headlineAnswer = (draft: ScenarioDraft, value = 8): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 'k1',
    result: { headline: { outcomeState: 'on-track', xOfTen: { value, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 }, distribution: {}, seed: 1 },
  }) as unknown as ModelAnswer
const snap = (draft: ScenarioDraft, answer: ModelAnswer, solve: SolveAnswer = { kind: 'idle' }): MemoryModelSnapshot => ({
  draft,
  answer,
  solve,
  spend: { kind: 'idle' },
  refiguring: false,
  runningInWorker: false,
})
const noDate: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
const dateAnswer = (draft: ScenarioDraft, offsetYears: number): ModelAnswer =>
  ({
    kind: 'date',
    tier: 'final',
    draft,
    inputKey: 'k1',
    outcome: {
      kind: 'dates',
      tier: 'final',
      floor: noDate,
      lifestyle: noDate,
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      band: { offsetYears, track: 'lifestyle', fan: { byYear: [] } },
    } as unknown as DateSearchOutcome,
  }) as unknown as ModelAnswer

/** The plan's steady-future rows for an answer, from the engine's own run of the table's request. */
function steadyFor(answer: ModelAnswer): { rows: readonly LedgerYearRow[]; meta: TableMeta } {
  const run = tableRunFor(answer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error(`no steady run: ${run.kind}`)
  const { params, seed, options } = run.views.steady.request
  const out = simulate(params, seed, options)
  if (out.indeterminate || out.infeasible) throw new Error('the steady run failed')
  const rows = out.distribution.ledgerRows
  if (rows === undefined || rows.length === 0) throw new Error('the steady run kept no ledger')
  return { rows, meta: run.meta }
}

const input = (snapshot: MemoryModelSnapshot, over: Partial<SnapshotInput> = {}): SnapshotInput => ({
  snapshot,
  wallCalendarYear: snapshot.draft.startCalendarYear,
  readOnly: false,
  onRetry: () => {},
  steady: { kind: 'waiting' },
  recommendation: { solve: snapshot.solve, save: { kind: 'none' }, todayEpochDay: 20_000 },
  timeAxis: 'ages',
  ...over,
})

describe('Snapshot: the ring says when the plan is under the on-track line, or close to it (U10’s second read, D-H5)', () => {
  const withDollar = (draft: ScenarioDraft, direction: 'room' | 'trim' | 'on-the-line', state: 'on-track' | 'borderline' = 'on-track'): ModelAnswer => {
    const a = headlineAnswer(draft, state === 'on-track' ? 9 : 7) as unknown as { result: { headline: object } }
    return { ...a, result: { ...a.result, headline: { ...a.result.headline, outcomeState: state }, dollar: { spendPerMonthReal: 6_500, direction } } } as unknown as ModelAnswer
  }

  it('Probability’s own hold clause under the ring where the engine’s dollar reading is on the line, with spending as entered where the plan holds a style; nothing elsewhere', () => {
    const fc = DEV_SEEDS.floorceiling
    expect(fc.spendingStyle, '[test setup] the seed holds a style').toBeDefined()
    // Typed by hand: the Floor and Ceiling home read a flat "9 of 10 / On track" here (m8's probe d: 0.8805, on the line).
    expect(snapshotView(input(snap(fc, withDollar(fc, 'on-the-line')))).ring.closeToLine).toBe(
      'With spending as entered, your plan is on track, but close to the line.',
    )
    expect(snapshotView(input(snap(RETIRED, withDollar(RETIRED, 'on-the-line')))).ring.closeToLine, 'no style: no head').toBe(
      'Your plan is on track, but close to the line.',
    )
    // A borderline plan is under the line, never on track.
    expect(snapshotView(input(snap(fc, withDollar(fc, 'on-the-line', 'borderline')))).ring.closeToLine).toBe(
      'With spending as entered, your plan is under the on-track line.',
    )
    expect(snapshotView(input(snap(RETIRED, withDollar(RETIRED, 'on-the-line', 'borderline')))).ring.closeToLine).toBe('Your plan is under the on-track line.')
    for (const d of ['room', 'trim'] as const) expect(snapshotView(input(snap(fc, withDollar(fc, d)))).ring.closeToLine, d).toBeNull()
    expect(snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)))).ring.closeToLine, 'no dollar reading').toBeNull()
    expect(snapshotView(input(snap(DEV_SEEDS.dip, dateAnswer(DEV_SEEDS.dip, 6)))).ring.closeToLine, 'the date route').toBeNull()
    // It speaks of the plan as entered, so it goes where the ring reads the style, and stays where the style isn't worked out.
    const closeOf = (a: ModelAnswer) => snapshotView(input(snap((a as { draft: ScenarioDraft }).draft, a))).ring.closeToLine
    expect(closeOf(STYLED_RETIRED.higher.answer)).toBeNull()
    expect(closeOf(STYLED_RETIRED.lower.answer)).toBeNull()
    expect(closeOf(STYLED_ENTERED.failed.answer)).toBe('With spending as entered, your plan is under the on-track line.')
  })
})

describe('Snapshot: Invested accounts, never net worth', () => {
  it('the total equals the sum of the entered balances by kind, and the stopgap line is present', () => {
    const view = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED))))
    const src = accountSources(RETIRED)
    const sum = sourceBalance(src.taxable) + sourceBalance(src.pretax) + sourceBalance(src.roth) + sourceBalance(src.hsa)
    expect(sum).toBeGreaterThan(0)
    expect(view.invested.total.value).toBe(`$${sum.toLocaleString('en-US')}`)
    expect(view.invested.rows.map((r) => r.label)).toEqual([
      copy.snapshotInvestedTaxable,
      copy.snapshotInvestedPretax,
      copy.snapshotInvestedRoth,
      copy.snapshotInvestedHsa,
    ])
    // "Taxable" says what it holds, under its own row; no other name needs it.
    expect(view.invested.rows.map((r) => r.holds)).toEqual([copy.investBucketTaxableHolds, undefined, undefined, undefined])
    expect(view.invested.stopgap).toBe(copy.snapshotInvestedStopgap)
    expect(view.invested.asEntered).toBe(copy.snapshotInvestedAsEntered)
  })

  it('balances with cents: each account rounds first, so the rows add to the total and the total is Tax Allocation’s', () => {
    // Three $10.40 accounts: summed unrounded the total printed $31 under rows of $10, $10 and $10 (and Tax Allocation's $30).
    const cents: ScenarioDraft = {
      ...RETIRED,
      enteredAccounts: [
        { id: 'c-brokerage', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 10.4 },
        { id: 'c-roth', ownerIndex: 0, kind: 'roth-ira', ticker: 'VTI', valueToday: 10.4 },
        { id: 'c-hsa', ownerIndex: 0, kind: 'hsa', ticker: 'VTI', valueToday: 10.4 },
      ],
    } as ScenarioDraft
    const view = snapshotView(input(snap(cents, headlineAnswer(cents))))
    expect(view.invested.rows.map((r) => r.value)).toEqual(['$10', '$0', '$10', '$10'])
    expect(view.invested.total.value).toBe('$30')
    const tax = taxAllocationView(cents, null, undefined)
    if (tax.kind !== 'buckets') throw new Error('no buckets')
    expect(tax.total).toBe(slots.workbenchFactDollars('30'))
  })

  it('an account still owing its balance (note 27) is named under the total that leaves it out; none owed, no line', () => {
    const owing = { ...RETIRED, enteredAccounts: [...RETIRED.enteredAccounts, { id: 'o', ownerIndex: 0, kind: '401k' }] } as ScenarioDraft
    expect(snapshotView(input(snap(owing, headlineAnswer(RETIRED)))).invested.owed).toMatch(/401\(k\) has no balance yet, so it isn’t counted here\.$/)
    expect(snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)))).invested.owed).toBeNull()
  })

  it('a plan saved in an earlier year says which year its balances were entered in', () => {
    const view = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)), { agedBalancesYear: 2024 }))
    expect(view.invested.asEntered).toBe(slots.snapshotInvestedAsEnteredIn(2024))
  })

  it('no Liabilities and no net worth figure exists anywhere in the view, and no label says "state together"', () => {
    for (const s of [snap(RETIRED, headlineAnswer(RETIRED)), snap(DEV_SEEDS.dip, dateAnswer(DEV_SEEDS.dip, 6))]) {
      const words = JSON.stringify(snapshotView(input(s)))
      expect(words).not.toMatch(/net worth|liabilit/i)
      expect(words).not.toMatch(/state together/i)
    }
  })
})

describe('Snapshot: the stat rings read the steady future, each on the population its label names', () => {
  it('both labels say "in the steady market", the Analysis tabs’ name for it; all retired the rate is this year’s, or its year by name once the plan has aged (D18 and B28 of the U11 cold read)', () => {
    const view = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)), { steady: { kind: 'rows', ...steadyFor(headlineAnswer(RETIRED)) } }))
    expect(view.stats.rate.label).toMatch(/in the steady market$/)
    expect(view.stats.tax.label).toMatch(/in the steady market$/)
    expect(`${view.stats.rate.label} ${view.stats.tax.label}`).not.toMatch(/steady future|first retired year|first year with no one working/)
    expect(view.stats.rate.label).toBe('Withdrawal rate this year, in the steady market')
    // A year on: the row is the plan's first year, no longer this one.
    const aged = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)), { wallCalendarYear: RETIRED.startCalendarYear + 1, steady: { kind: 'rows', ...steadyFor(headlineAnswer(RETIRED)) } }))
    expect(aged.stats.rate.label).toBe(`Withdrawal rate in ${RETIRED.startCalendarYear}, in the steady market`)
  })

  it('retired: the tax ring is the sum of taxPaid over EVERY paid row, labelled lifetime', () => {
    const answer = headlineAnswer(RETIRED)
    const { rows, meta } = steadyFor(answer)
    const view = snapshotView(input(snap(RETIRED, answer), { steady: { kind: 'rows', rows, meta } }))
    expect(rows.some((r) => r.ranOut), '[test setup] this run never runs out').toBe(false)
    const sum = rows.reduce((s, r) => s + r.taxPaid, 0)
    expect(sum).toBeGreaterThan(0)
    expect(steadyStats(rows, meta).taxPaid).toBe(sum)
    expect(view.stats.kind).toBe('figures')
    expect(view.stats.tax.label).toBe(copy.snapshotStatTaxRetiredLabel)
    // The withdrawal rate is the first row's draws over its opening invested balance.
    const r0 = rows[0]!
    const rate = ((r0.draw.taxable + r0.draw.pretax + r0.draw.roth + r0.hsaSpend) / (r0.start.taxable + r0.start.pretax + r0.start.roth + r0.start.hsa)) * 100
    expect(view.stats.rate.value).toBe(slots.snapshotRate(rate))
  })

  it('working (dip): the tax ring sums only the rows after work stops, and says "after you stop working"', () => {
    const draft = DEV_SEEDS.dip
    const answer = dateAnswer(draft, 6)
    const { rows, meta } = steadyFor(answer)
    const after = retiredRows(rows, meta)
    const working = rows.filter((r) => !after.includes(r))
    expect(working.length, 'the fixture has working years').toBeGreaterThan(0)
    expect(after.every((r) => r.workingYear === undefined && r.t >= 6)).toBe(true)
    const view = snapshotView(input(snap(draft, answer), { steady: { kind: 'rows', rows, meta } }))
    expect(steadyStats(rows, meta).taxPaid).toBe(after.reduce((s, r) => s + r.taxPaid, 0))
    expect(view.stats.tax.label).toBe(copy.snapshotStatTaxWorkingLabel)
    // The figure is the sum over every year after work stops, so the label says which years and that they are added up
    // (U10's walk, D-W10, then U10's second read, D-W7: "~$146k Income tax" read as a yearly bill, and "Total" still left
    // "per year or over all of retirement?"). Typed by hand, its no-date and ran-out twins too.
    expect(view.stats.tax.label).toBe('Total income tax in the years after you stop working, in the steady market')
    expect(slots.snapshotStatTaxYearLabel({ year: 2036 }, null)).toBe('Total income tax in the years after you stop working, if you stop in 2036, in the steady market')
    // Read off the style's own rows (W14 and D18 of the U11 cold read), the label names the style.
    expect(slots.snapshotStatTaxYearLabel({ year: 2033 }, 'Guardrails')).toBe('Total income tax in the years after you stop working, if you stop in 2033 with your Guardrails, in the steady market')
    expect(slots.snapshotStatRateYearLabel({ year: 2033 }, 'Guardrails')).toBe('Withdrawal rate in your first year with no one working, if you stop in 2033 with your Guardrails, in the steady market')
    expect(slots.snapshotStatTaxThroughLabel('working', 2049, null)).toBe(
      'Total income tax in the years after you stop working, through 2048, in the steady market, where the money runs out in 2049',
    )
    expect(slots.snapshotStatTaxThroughLabel({ year: 2036 }, 2049, 'Floor and Ceiling')).toBe(
      'Total income tax in the years after you stop working, if you stop in 2036 with your Floor and Ceiling, through 2048, in the steady market, where the money runs out in 2049',
    )
    expect(slots.snapshotStatTaxThroughLabel('retired', 2049, null)).toBe('Total income tax through 2048, in the steady market, where the money runs out in 2049')
    // The rate is read in the first year after work stops, never a working year.
    const first = after[0]!
    const rate = ((first.draw.taxable + first.draw.pretax + first.draw.roth + first.hsaSpend) / (first.start.taxable + first.start.pretax + first.start.roth + first.start.hsa)) * 100
    expect(view.stats.rate.value).toBe(slots.snapshotRate(rate))
    // The money runs out in the first year after work stops: no year the dial counts was paid, so the working route's
    // words, no figure (round 2's residual: this slot had no test).
    const out = [...rows.filter((r) => r.t < first.t), { ...first, ranOut: true }]
    const none = snapshotView(input(snap(draft, answer), { steady: { kind: 'rows', rows: out, meta } }))
    if (none.stats.kind !== 'figures') throw new Error(none.stats.kind)
    expect(none.stats.tax.value).toBeUndefined()
    expect(none.stats.tax.note).toBe(copy.snapshotStatNoTaxWorking)
    expect(none.stats.tax.label).toBe(copy.snapshotStatTaxWorkingLabel)
  })

  it('a run whose money runs out (`offtracktypical`): the ran-out year’s tax was only asked for, so the ring leaves it out, as Comparisons does (A3)', () => {
    const draft = DEV_SEEDS.offtracktypical
    const answer = headlineAnswer(draft)
    const { rows, meta } = steadyFor(answer)
    const out = rows.at(-1)!
    expect(out.ranOut && out.taxPaid > 0, '[test setup] the steady run runs out, its last row asking for tax').toBe(true)
    const paid = rows.filter((r) => !r.ranOut).reduce((s, r) => s + r.taxPaid, 0)
    expect(steadyStats(rows, meta).taxPaid).toBe(paid)
    const view = snapshotView(input(snap(draft, answer), { steady: { kind: 'rows', rows, meta } }))
    if (view.stats.kind !== 'figures') throw new Error(view.stats.kind)
    expect(view.stats.tax.value).toBe(slots.snapshotApprox(formatMmDollar(paid)))
    // The total stops the year before the money runs out, and the label names that cut (round 3 of milestone 4's review).
    expect(view.stats.tax.label).toBe(slots.snapshotStatTaxThroughLabel('retired', meta.startCalendarYear + out.t, null))
    // Run out in its first year: no year it counts was paid, so the dial prints no figure and says why, never "~$0".
    const first = [{ ...rows[0]!, ranOut: true }]
    const none = snapshotView(input(snap(draft, answer), { steady: { kind: 'rows', rows: first, meta } }))
    if (none.stats.kind !== 'figures') throw new Error(none.stats.kind)
    expect(none.stats.tax.value).toBeUndefined()
    expect(none.stats.tax.note).toBe(copy.snapshotStatNoTaxRetired)
  })

  it('a year the run prices no pay check for still counts as a working year until the run’s stop offset', () => {
    const row = (t: number): LedgerYearRow => ({ t, taxPaid: 100, draw: { taxable: 0, pretax: 0, roth: 0 }, hsaSpend: 0, start: { taxable: 1, pretax: 0, roth: 0, hsa: 0 } }) as unknown as LedgerYearRow
    const meta = { route: 'dated', stopYear: 2030, startCalendarYear: 2026 } as const
    expect(retiredRows([row(0), row(1), row(4), row(5)], meta).map((r) => r.t)).toEqual([4, 5])
    expect(steadyStats([row(0), row(4)], meta).taxPaid).toBe(100)
  })

  it('waiting, withheld and an error each say so, with no figure', () => {
    const s = snap(RETIRED, headlineAnswer(RETIRED))
    const cases: [SteadyRows, string][] = [
      [{ kind: 'waiting' }, copy.snapshotStatWaiting],
      [{ kind: 'withheld', words: copy.workbenchWithheldNoLedger }, copy.workbenchWithheldNoLedger],
      [{ kind: 'error' }, copy.snapshotStatError],
    ]
    for (const [steady, words] of cases) {
      const v = snapshotView(input(s, { steady })).stats
      expect(v.kind).toBe('words')
      expect(v.kind === 'words' && v.words).toBe(words)
      expect(v.rate.value).toBeUndefined()
      expect(v.tax.value).toBeUndefined()
    }
  })
})

describe('Snapshot: the ring card’s states and its one state clause', () => {
  it('gap 9’s U9 (R23): the host’s line rides the ring card under the state clause on a shown answer; none before an answer or with none', () => {
    const line = 'Every figure on this page uses spending as entered, without Guardrails. Retirement → Analysis shows your plan with Guardrails, under Probability and Retirement Details.'
    const d = DEV_SEEDS.elsewhere
    const v = snapshotView(input(snap(d, headlineAnswer(d)), { ruleClause: line }))
    expect(v.ring.ruleClause).toBe(line)
    expect(v.ring.stateClause, 'the state clause stays as it is').toBe(`${copy.verdictStateUnpricedNote} ${copy.careVerdictNone}`)
    expect(snapshotView(input(snap(d, headlineAnswer(d)))).ring.ruleClause, 'no style: nothing').toBeNull()
    expect(snapshotView(input(snap(RETIRED, { kind: 'pending' } as ModelAnswer), { ruleClause: line })).ring.ruleClause, 'no answer shown: nothing').toBeNull()
  })

  it('on `elsewhere` the card’s state clause is the unpriced one', () => {
    const d = DEV_SEEDS.elsewhere
    expect(snapshotView(input(snap(d, headlineAnswer(d)))).ring.stateClause).toBe(`${copy.verdictStateUnpricedNote} ${copy.careVerdictNone}`)
  })

  it('a North Carolina couple with no accounts: the card never says B9 doesn’t work out their state’s tax', () => {
    const none: ScenarioDraft = { ...DEV_SEEDS.nc, enteredAccounts: [], incomeStreams: [] }
    expect(missingRequiredFacts(none), '[test setup] nothing owed').toEqual([])
    expect(buildSpineParams(none)!.overlay, '[test setup] no tax part').toBeUndefined()
    const clause = (d: ScenarioDraft) => snapshotView(input(snap(d, headlineAnswer(d)))).ring.stateClause
    expect(clause(none)).toBe(copy.careVerdictNone)
    const unpriced = `${copy.verdictStateUnpricedNote} ${copy.careVerdictNone}`
    expect(clause({ ...none, retirementState: 'elsewhere' })).toBe(unpriced)
    const { retirementState: _s, ...unchosen } = none
    expect(clause(unchosen)).toBe(unpriced)
  })

  it('an inputs-incomplete answer gives the fallback with its missing-fact lines', () => {
    const draft: ScenarioDraft = { ...RETIRED, annualSpendingReal: undefined }
    const view = snapshotView(input(snap(draft, { kind: 'inputs-incomplete' } as ModelAnswer)))
    expect(view.ring.view.kind).toBe('fallback')
    expect(view.ring.missing?.lead).toBe(copy.answerIncomplete)
    expect(view.ring.missing?.stillNeeded).toBe(`${copy.answerStillNeeded} ${copy.profileKindLiving}`)
    // The name is a door to the drawer the figure is typed in; a read-only tab keeps the plain line and draws none.
    expect(view.ring.missing?.doors?.names).toEqual([{ key: 'profileKindLiving', name: copy.profileKindLiving, door: { kind: 'living' } }])
    const readOnly = snapshotView({ ...input(snap(draft, { kind: 'inputs-incomplete' } as ModelAnswer)), readOnly: true })
    expect(readOnly.ring.missing?.stillNeeded).toBe(view.ring.missing?.stillNeeded)
    expect(readOnly.ring.missing?.doors).toBeUndefined()
    expect(view.ring.stateClause).toBeNull()
  })

  it('pending gives no number; a compute error gives the retry', () => {
    expect(snapshotView(input(snap(RETIRED, { kind: 'pending' } as ModelAnswer))).ring.view).toEqual({ kind: 'pending' })
    const err = snapshotView(input(snap(RETIRED, { kind: 'compute-error', reason: 'x' } as ModelAnswer))).ring.view
    expect(err.kind).toBe('compute-error')
  })

  it('the ring reads the one plan reading: the same `planReadingFor` the what-if compares against', () => {
    const answer = headlineAnswer(RETIRED, 7)
    const plan = planReadingFor(answer)
    const view = snapshotView(input(snap(RETIRED, answer))).ring.view
    expect(view.kind === 'reading' && view.face).toEqual(ringFace(plan!, 'as-entered'))
    // The what-if's plan side is the same reading (Probability's right ring reads it, RC4).
    const run = whatIfRunFor(answer, 1, [], BALANCES_YEAR, false)
    expect(run.kind === 'run' && run.plan).toEqual(plan)
  })

  it('a plan that holds a spending style: the ring reads its count and grade, never the plan as entered’s, with both counts and the price under it', () => {
    const { answer } = STYLED_RETIRED.higher
    const { ring } = snapshotView(input(snap((answer as { draft: ScenarioDraft }).draft, answer)))
    expect(ring.view.kind === 'reading' && ring.view.face).toEqual({ arc: 9, centre: '9 of 10', caption: 'On track' })
    expect(ringFace(planReadingFor(answer)!, 'as-entered'), '[non-vacuity] the two counts part').toEqual({ arc: 7, centre: '7 of 10', caption: 'Borderline' })
    expect([ring.basis, ring.price, ring.row, ring.unread]).toEqual([
      'With your Guardrails, your money lasts in 9 of 10 futures. Without it, 7 of 10.',
      { words: 'The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 18 of 100 futures fall to your Essential lines, the middle one for 9 years.', under: 'ring' },
      null,
      null,
    ])
    // Not worked out: the plan as entered, its own grade, and why.
    const failed = STYLED_ENTERED.failed.answer
    const unread = snapshotView(input(snap((failed as { draft: ScenarioDraft }).draft, failed))).ring
    expect(unread.view.kind === 'reading' && unread.view.face).toEqual({ arc: 7, centre: '7 of 10', caption: 'Borderline' })
    expect([unread.basis, unread.price, unread.unread]).toEqual([null, null, 'B9 couldn’t work out the count with Guardrails.'])
  })
})

describe('Snapshot on a floor-keyed answer (`datemixed`: the floor dated at 7, the lifestyle undated)', () => {
  const mixed = DEV_SEEDS.datemixed
  const fanYear = (t: number) => ({ yearsFromNow: t, p10: 400_000, p25: 700_000, p50: 1_000_000, p75: 1_300_000, p90: 1_700_000, cohortFraction: 1 })
  const floorCurve = [0.5, 0.6, 0.7, 0.75, 0.8, 0.82, 0.84, 0.88, 0.9, 0.9, 0.9].map((q, i) => ({ offsetYears: i, survivalFraction: q, quantizedLowerBound: q, clears: q >= 0.85 }))
  const floor: DateTrackOutcome = {
    kind: 'confirmed-date',
    offsetYears: 7,
    grade: { quantizedLowerBound: 0.88, survivalFraction: 0.88, marginAboveBar: 0.03 },
    nonMonotoneOffsets: [],
    curve: floorCurve,
  }
  const lifestyle: DateTrackOutcome = { ...noDate, curve: floorCurve.map((r) => ({ ...r, quantizedLowerBound: r.quantizedLowerBound - 0.4, clears: false })) }
  const answer = {
    kind: 'date',
    tier: 'final',
    draft: mixed,
    inputKey: 'k1',
    outcome: {
      kind: 'dates',
      tier: 'final',
      floor,
      lifestyle,
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      band: { offsetYears: 7, track: 'floor', fan: { byYear: Array.from({ length: 30 }, (_, t) => fanYear(t)) }, outcomeState: 'on-track' },
    } as unknown as DateSearchOutcome,
  } as unknown as ModelAnswer
  const s = snap(mixed, answer)

  it('the ring names the essentials pass under the no-date lead, with the essentials date line beside it', () => {
    const ring = snapshotView(input(s)).ring.view
    if (ring.kind !== 'reading') throw new Error(`[test] ${ring.kind}`)
    expect(ring.lead).toBe(slots.noDateInWindow(lastYearTried(mixed.startCalendarYear)))
    expect(ring.face.centre).toBe(slots.xOfTen(9))
    expect(ring.face.caption).toBe(slots.snapshotRingStopIn(mixed.startCalendarYear + 7))
    expect(ring.face.note).toBe(copy.snapshotRingEssentialsNote)
    expect(ring.lines?.length, 'the essentials date line, as Probability’s intro prints it').toBe(1)
    expect(ring.lines![0]).toMatch(/essentials/i)
  })

  it('a lifestyle-keyed answer’s ring carries no essentials words and no floor line', () => {
    const out = (answer as { outcome: { band: object } }).outcome
    const keyed = { ...answer, outcome: { ...out, lifestyle: floor, band: { ...out.band, track: 'lifestyle' } } } as unknown as ModelAnswer
    const ring = snapshotView(input(snap(mixed, keyed))).ring.view
    if (ring.kind !== 'reading') throw new Error(`[test] ${ring.kind}`)
    expect(ring.lines).toBeUndefined()
    expect(ring.face.note).toBeUndefined()
    expect(ring.face.caption).toBe(slots.snapshotRingStopIn(mixed.startCalendarYear + 7))
    const fan = snapshotView(input(snap(mixed, keyed))).fan.view
    expect(fan.kind === 'chart' && fan.trackNote).toBe(slots.bandPricesFullBudgetWithLevels('98,000', '60,000'))
  })

  it('the stat dials read the essentials-only pass, and the line under them says so', () => {
    const { rows, meta } = steadyFor(answer)
    expect(meta.track, 'the table base rides the band’s track').toBe('floor')
    const stats = snapshotView(input(s, { steady: { kind: 'rows', rows, meta } })).stats
    expect(stats.kind === 'figures' && stats.trackNote).toBe(copy.snapshotStatFloorTrack)
    // The full track's dials carry no such line.
    const dip = dateAnswer(DEV_SEEDS.dip, 6)
    const d = steadyFor(dip)
    const plain = snapshotView(input(snap(DEV_SEEDS.dip, dip), { steady: { kind: 'rows', rows: d.rows, meta: d.meta } })).stats
    expect(plain.kind === 'figures' && plain.trackNote).toBeUndefined()
  })

  it('with no date in the window, the dials name the window-top year their rows stop work in, as the ring does; a dated answer’s dials keep their plain labels (round 3 of the milestone-1 review)', () => {
    const { rows, meta } = steadyFor(answer)
    const noDate = { ...meta, route: 'no-date', stopYear: meta.startCalendarYear + 10 } as const
    const stats = snapshotView(input(s, { steady: { kind: 'rows', rows, meta: noDate } })).stats
    if (stats.kind !== 'figures') throw new Error(`[test] ${stats.kind}`)
    // The table's rows, as entered: no style to name.
    expect(stats.rate.label).toBe(slots.snapshotStatRateYearLabel({ year: noDate.stopYear }, null))
    expect(stats.tax.label).toBe(slots.snapshotStatTaxYearLabel({ year: noDate.stopYear }, null))
    const dated = snapshotView(input(s, { steady: { kind: 'rows', rows, meta } })).stats
    if (dated.kind !== 'figures') throw new Error(`[test] ${dated.kind}`)
    expect(dated.rate.label).toBe(copy.snapshotStatRateLabel)
    expect(dated.tax.label).toBe(copy.snapshotStatTaxWorkingLabel)
  })

  it('the fan says it prices the essentials only, with both spending levels (essentials $52,000 of lines plus $8,000 medical; the full $90,000 plus the same)', () => {
    const fan = snapshotView(input(s)).fan.view
    expect(fan.kind === 'chart' && fan.trackNote).toBe(slots.bandPricesEssentialsWithLevels('60,000', '98,000'))
    expect(fan.kind === 'chart' && fan.premise).toBeUndefined()
  })

  it('on a plan that holds a spending style the fan’s note opens on how it spends and the year work stops in it, whatever the style’s own date came to', () => {
    const styled: ScenarioDraft = { ...mixed, spendingStyle: guardrailsAtDefaults() }
    const fan = snapshotView(input(snap(styled, { ...answer, draft: styled } as ModelAnswer))).fan.view
    expect(fan.kind === 'chart' && fan.trackNote).toBe(
      'On the essentials alone, without Guardrails, you stop working in 2033. The range with your Guardrails isn’t built yet. This range uses only your Essential lines and medical costs, about $60,000 a year to start. Your full spending is about $98,000.',
    )
    // The full budget's band, the style's date unread.
    const out = (answer as { outcome: { band: object } }).outcome
    const keyed = { ...answer, draft: styled, outcome: { ...out, lifestyle: floor, band: { ...out.band, track: 'lifestyle' }, rule: { kind: 'unread', style: 'guardrails', reason: 'x' } } } as unknown as ModelAnswer
    const full = snapshotView(input(snap(styled, keyed))).fan.view
    expect(full.kind === 'chart' && full.trackNote).toBe(
      'Without Guardrails, you stop working in 2033. The range with your Guardrails isn’t built yet. This range uses your full spending, about $98,000 a year to start. Your Essential lines and medical costs are about $60,000.',
    )
  })

  it('no fan for want of a date: a plan dated only with its style says whose range is missing; with no date either way, today’s words', () => {
    const words = (a: ModelAnswer) => {
      if (a.kind !== 'date') throw new Error('[test setup] a date answer')
      const fan = snapshotView(input(snap(a.draft, a))).fan.view
      return fan.kind === 'words' ? fan.words : fan.kind
    }
    expect(words(STYLED_WORKING.onlyWith.answer)).toBe('Without your Guardrails, B9 found no date through 2036, so it has no range to show. The range with your Guardrails isn’t built yet.')
    expect(words(STYLED_WORKING.neither.answer)).toBe('B9 found no date in the years it tries, so there’s no range to show.')
  })

  it('for the seconds after a move, the old answer keeps its own years: counted from the plan it was worked out for, with no ask to move again', () => {
    // The household's plan moved to the next year; the answer on the page is still last year's.
    const wall = mixed.startCalendarYear + 1
    const answer = dateAnswer(mixed, 9)
    const before = snapshotView(input(snap(mixed, answer), { wallCalendarYear: wall }))
    const during = snapshotView(input(snap({ ...mixed, startCalendarYear: wall }, answer), { wallCalendarYear: wall }))
    expect(labelsOf(before.ring), '[non-vacuity] the card names a calendar year').toContain(`through ${mixed.startCalendarYear + 10}`)
    expect(during.ring, 'never a year later').toEqual(before.ring)
    const fanOf = (shown: MemoryModelSnapshot) => {
      const fan = snapshotView(input(shown, { wallCalendarYear: wall })).fan.view
      if (fan.kind !== 'chart') throw new Error(`[test] ${fan.kind}`)
      return fan
    }
    expect(fanOf(s).premise, '[non-vacuity] the unmoved plan asks').toBeDefined()
    expect(fanOf({ ...s, draft: { ...s.draft, startCalendarYear: wall } }).premise, 'he has just entered his balances').toBeUndefined()
  })

  describe('in future dollars', () => {
    const { rows, meta } = steadyFor(answer)
    const at = (over: Partial<SnapshotInput> = {}) => snapshotView(input(s, { steady: { kind: 'rows', rows, meta }, ...over }))
    const off = at()
    const on = at({ futureDollars: true })
    const fanOf = (v: typeof on) => {
      if (v.fan.view.kind !== 'chart') throw new Error(`[test] ${v.fan.view.kind}`)
      return v.fan.view
    }

    it('off, asked for or left out, is one page', () => {
      expect(JSON.stringify(at({ futureDollars: false }))).toBe(JSON.stringify(off))
      expect(off.fan.valuesLine).toBe('Savings, in today’s dollars')
      expect(fanOf(off).dollarLines).toBeUndefined()
    })

    it('only the chart turns: the ring, the dials, the accounts and the recommendation are the same page', () => {
      expect(off.stats.kind, '[non-vacuity] the dials hold figures').toBe('figures')
      expect(JSON.stringify({ ...on, fan: null })).toBe(JSON.stringify({ ...off, fan: null }))
      expect(mixed.startCalendarYear, '[test setup] the hand prices start here').toBe(2026)
      const [a, b] = [fanOf(off).fan.byYear, fanOf(on).fan.byYear]
      expect(b[0]).toEqual(a[0])
      expect(b[10]!.p50 / a[10]!.p50).toBeCloseTo(1.0241 ** 9 * 1.024, 10)
      expect(fanOf(on).moments).toEqual(fanOf(off).moments)
      expect(fanOf(on).dollarLines![0]).toBe('Only this chart is in future dollars. The rest of this page is in today’s dollars.')
      expect(fanOf(on).trackNote).toBe(`${fanOf(off).trackNote} Those spending figures are in today’s dollars.`)
    })

    it('over the chart, off is the plain line with no door; on, the line ends on the door to the Display drawer', () => {
      const door = { href: '#', onOpen: () => {} }
      const html = (view: typeof on) => renderToStaticMarkup(createElement(Snapshot, { view, headingRef: null, doors: {}, strategies: door, onOpenFact: () => {}, onDisplay: () => {} }))
      expect(html(off)).toContain('<p class="text-label text-stone-600">Savings, in today’s dollars</p>')
      expect(html(off)).not.toContain('data-display-door')
      expect(html(off)).not.toContain('data-fan-dollars')
      expect(html(on)).toMatch(/Savings, in <span[^>]*><button[^>]*aria-label="Display settings: future dollars"[^>]*>Future dollars</)
      expect(html(on)).toContain(fanOf(on).dollarLines!.join(' '))
    })

    it('with no chart drawn, nothing turned and nothing says so', () => {
      const none = snapshotView(input(snap(RETIRED, { kind: 'pending' } as ModelAnswer), { futureDollars: true })).fan.view
      expect(none).toEqual({ kind: 'words', words: copy.snapshotFanWaiting })
    })
  })

  it('an aged plan’s fan ships beside its premise; a read-only tab gets the words with no door, and where re-confirming happens', () => {
    const wall = mixed.startCalendarYear + 2
    const aged = snapshotView(input(s, { wallCalendarYear: wall })).fan.view
    expect(aged.kind === 'chart' && aged.premise).toEqual({ text: slots.bandAgedPremiseFresh(mixed.startCalendarYear), door: { label: copy.bandPremiseReconfirmCta } })
    const saved = snapshotView(input(s, { wallCalendarYear: wall, agedBalancesYear: mixed.startCalendarYear + 1, readOnly: true })).fan.view
    expect(saved.kind === 'chart' && saved.premise).toEqual({ text: `${slots.bandAgedPremiseSaved(mixed.startCalendarYear + 1)} ${copy.bandPremiseReadOnly}` })
  })
})

// ── Recommendations ─────────────────────────────────────────────────────────────────────────────────────────────

const record = (rothConversion: unknown): SavedRecommendationV3 =>
  ({ action: { policy: 'taxable-first', ...(rothConversion !== undefined ? { rothConversion } : {}) }, mintedAt: 20_000 }) as unknown as SavedRecommendationV3
const status = (current: boolean): SavedRecommendationStatus =>
  ({ current, causes: current ? [] : ['inputs-changed'], eraStaleness: {} }) as unknown as SavedRecommendationStatus
const committed = { kind: 'committed', payload: {}, fingerprint: 'f' } as unknown as SolveAnswer
const recommended = { kind: 'recommended', mode: 'active', winnerStrategyKey: 'leverPolicyTaxableFirst', grade: { word: 'A confident lean', heroLine: 'Keeps about more.' } } as unknown as RecommendationView
const labelsOf = (v: object): string => JSON.stringify(v)

describe('Snapshot: the Recommendations card', () => {
  it('with a current record: Keep’s badge and Try it in the plan, no Keep button', () => {
    plantedRec.view = recommended
    const s = snap(RETIRED, headlineAnswer(RETIRED), committed)
    const v = snapshotView(input(s, { recommendation: { solve: committed, save: { kind: 'saved' }, record: { record: record({ amount: 1 }), status: status(true) }, todayEpochDay: 20_000 } })).rec.view
    expect(v.kind).toBe('recommended')
    if (v.kind !== 'recommended') return
    expect(v.status).toBe(copy.recommendSaveSavedBadge)
    expect(v.tryIt?.label).toBe(copy.snapshotRecTry)
    expect(v.keep).toBeUndefined()
    expect(v.strategy).toBe(copy.leverPolicyTaxableFirst)
    plantedRec.view = null
  })

  it('on an unsaved solve: Keep, and no try action', () => {
    plantedRec.view = recommended
    const s = snap(RETIRED, headlineAnswer(RETIRED), committed)
    const v = snapshotView(input(s, { recommendation: { solve: committed, save: { kind: 'offer', route: 'update' }, todayEpochDay: 20_000 } })).rec.view
    expect(v.kind === 'recommended' && v.keep?.label).toBe(copy.snapshotRecKeep)
    expect(v.kind === 'recommended' && v.tryIt).toBeUndefined()
    plantedRec.view = null
  })

  it('a read-only view carries no write action (no Keep), whatever the save machine offers', () => {
    plantedRec.view = recommended
    const s = snap(RETIRED, headlineAnswer(RETIRED), committed)
    const v = snapshotView(input(s, { readOnly: true, recommendation: { solve: committed, save: { kind: 'offer', route: 'update' }, todayEpochDay: 20_000 } }))
    expect(v.rec.view.kind === 'recommended' && v.rec.view.keep).toBeUndefined()
    expect(labelsOf(v)).not.toContain(copy.snapshotRecKeep)
    plantedRec.view = null
  })

  it('with a superseded record: the record card’s superseded face, its cause named, and no try action', () => {
    const v = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)), { recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, record: { record: record({ amount: 1 }), status: status(false) }, todayEpochDay: 20_000 } })).rec.view
    expect(v.kind).toBe('record')
    if (v.kind !== 'record') return
    expect(v.standing.kind).toBe('superseded')
    expect(v.supersededMark).toBe(copy.snapshotRecSuperseded)
    expect(v.standing.clauses).toContain(copy.recommendRecordSupersededInputs)
    expect(v.tryIt).toBeUndefined()
  })

  it('U10’s second read, D-W4: the record card on a plan that holds a style says it was ranked without it; none on a plan with no style', () => {
    const rec = { solve: { kind: 'idle' as const }, save: { kind: 'none' as const }, record: { record: record({ amount: 1 }), status: status(true) }, todayEpochDay: 20_000 }
    const plain = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)), { recommendation: rec })).rec.view
    expect(plain.kind === 'record' && plain.ranked).toBeUndefined()
    const g = DEV_SEEDS.budgetguardrails
    const styled = snapshotView(input(snap(g, headlineAnswer(g)), { recommendation: rec })).rec.view
    expect(styled.kind === 'record' && styled.ranked).toBe('B9 ranked it with spending as entered, without Guardrails.')
  })

  it('a current record whose action builds no bundle (saved before version 6) offers no try action', () => {
    const v = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)), { recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, record: { record: record(undefined), status: status(true) }, todayEpochDay: 20_000 } })).rec.view
    expect(v.kind === 'record' && v.tryIt).toBeUndefined()
  })

  it('with none: "No recommendation yet" and the way to find one', () => {
    const v = snapshotView(input(snap(RETIRED, headlineAnswer(RETIRED)))).rec.view
    expect(v).toEqual({ kind: 'none', words: copy.snapshotRecNone, findOne: copy.snapshotRecFindOne })
  })

  it('with someone still working (dip): the way to find one; a saved strategy waiting for the first date; a pick with the year its figures stop work in', () => {
    const d = DEV_SEEDS.dip
    const answer = dateAnswer(d, 6)
    const rec = (solve: SolveAnswer, recordWaiting = false) =>
      snapshotView(input(snap(d, answer, solve), { recommendation: { solve, save: { kind: 'none' }, recordWaiting, todayEpochDay: 20_000 } })).rec.view
    expect(rec({ kind: 'idle' })).toEqual({ kind: 'none', words: copy.snapshotRecNone, findOne: copy.snapshotRecFindOne })
    expect(rec({ kind: 'idle' }, true)).toEqual({ kind: 'pending', words: copy.savedStrategyWaiting })
    if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('[test setup] a date answer')
    const solve = { ...committedSolve(workingRec()), dateOutcome: { ...answer.outcome, lifestyle: { kind: 'confirmed-date', offsetYears: 6, nonMonotoneOffsets: [], curve: [] } } } as unknown as SolveAnswer
    const v = rec(solve)
    expect(v.kind === 'recommended' && v.stop).toBe(`In these figures, you stop working in ${d.startCalendarYear + 6}, your date.`)
  })

  // The gain is $150,000 on average (576k against 426k after tax) and $40,000 in the middle future.
  const skewed = { deltaSkew: { meanReal: 150_000, medianReal: 40_000, p10Real: 0, p90Real: 300_000, skewDirection: 'upside', meanMinusMedianReal: 110_000 } } as const
  const pageOf = (draft: ScenarioDraft, answer: ModelAnswer, solve: SolveAnswer) => {
    const whole = snapshotView(input(snap(draft, answer, solve)))
    // The fan in words, so the page never starts loading the chart's own chunk.
    const view = { ...whole, fan: { ...whole.fan, view: { kind: 'words' as const, words: '' } } }
    if (view.rec.view.kind !== 'recommended') throw new Error(`[test setup] a recommendation: ${view.rec.view.kind}`)
    const door = { href: '#', onOpen: () => {} }
    return { rec: view.rec.view, html: renderToStaticMarkup(createElement(Snapshot, { view, headingRef: null, doors: {}, strategies: door, onOpenFact: () => {} })) }
  }

  it('a dollar gain never stands alone: under it, that it is an average and what about half the futures gain, as on the Winner card', () => {
    const { rec, html } = pageOf(RETIRED, headlineAnswer(RETIRED), committedSolve(leaveMoreRec(skewed)))
    expect([rec.strategy, rec.hero]).toEqual([copy.leverPolicyTaxableFirst, slots.recDeltaLeaveMore('150,000')])
    expect([rec.average, rec.qualifier]).toEqual([copy.taxStratHeroAverage, slots.recDeltaTypical('150,000', '40,000')])
    const at = [rec.hero, rec.average!, rec.qualifier!].map((words) => html.indexOf(words))
    expect(at[0], 'the page prints the gain').toBeGreaterThan(-1)
    expect(at, 'then the label, then the caution').toEqual([...at].sort((a, b) => a - b))
    // Someone still working: the gain is the middle future's own, so it says so and nothing qualifies an average.
    const d = DEV_SEEDS.dip
    const working = pageOf(d, dateAnswer(d, 6), committedSolve(workingRec()))
    expect([working.rec.average, working.rec.qualifier]).toEqual([copy.taxStratHeroMiddle, undefined])
    expect(working.html).toContain(copy.taxStratHeroMiddle)
    // A pick that lasts in more futures and saves nothing: no gain to label, as on the Winner card.
    const dearer = pageOf(d, dateAnswer(d, 6), committedSolve(workingRec({ pick: { middleReal: 523_000 } })))
    expect([dearer.rec.average, dearer.rec.qualifier]).toEqual([undefined, undefined])
    expect(dearer.rec.strategy, 'a real pick keeps its name').toBe(copy.leverPolicyBracketFill)
  })

  it('with no dollar gain it names no strategy, and prints no label or caution for a gain it doesn’t show', () => {
    const { rec, html } = pageOf(RETIRED, headlineAnswer(RETIRED), committedSolve(leaveMoreRec({ noChange: true, ...skewed })))
    expect(rec.hero).toBe(copy.recComposeAlready)
    expect([rec.strategy, rec.average, rec.qualifier]).toEqual([undefined, undefined, undefined])
    expect(html).toContain(copy.recComposeAlready)
    expect(html).not.toContain(copy.leverPolicyTaxableFirst)
  })

  it('no action anywhere is labelled Apply', () => {
    plantedRec.view = recommended
    for (const save of [{ kind: 'offer', route: 'update' }, { kind: 'saved' }] as const) {
      const s = snap(RETIRED, headlineAnswer(RETIRED), committed)
      const v = snapshotView(input(s, { recommendation: { solve: committed, save, record: { record: record({ amount: 1 }), status: status(true) }, todayEpochDay: 20_000 } }))
      expect(labelsOf(v.rec)).not.toMatch(/\bApply\b/)
    }
    plantedRec.view = null
  })
})

describe('Snapshot: the fan’s time axis (Act 6 · RC18, the Display drawer)', () => {
  // The first person 60 in 2026, the second 58: at year 5 the age axis reads 65 and the years axis 2031.
  const sixty: ScenarioDraft = {
    ...RETIRED,
    startCalendarYear: 2026,
    people: [{ ...RETIRED.people[0]!, currentAge: 60 }, { ...RETIRED.people[1]!, currentAge: 58 }],
  } as ScenarioDraft
  const fan = { byYear: Array.from({ length: 31 }, (_, t) => ({ yearsFromNow: t, p10: 1, p25: 2, p50: 3, p75: 4, p90: 5, cohortFraction: 1 })) }

  it('the default ages axis reads as before: the first person’s age, titled whose, ticks every 5 years of it', () => {
    const l = fanLabels(sixty, 60, 58, 'ages')
    expect(l.tickAt(5)).toBe(65)
    expect(l.xAxisTitle).toBe(slots.snapshotFanAgeAxis('Alex'))
    expect(axisTicks(30, l.tickAt)).toEqual([0, 5, 10, 15, 20, 25, 30])
    expect(l.agesAt(5)).toBe(slots.bandClockAgesDesc(65, 63))
  })

  it('the years axis puts the same point on its calendar year, ticks on years that are multiples of 10 (four digits every 5 collide at a phone’s width), titled "Year"; the tooltip still names both ages', () => {
    const l = fanLabels(sixty, 60, 58, 'years')
    expect(l.tickAt(5)).toBe(2031)
    expect(l.xAxisTitle).toBe(copy.chartAxisYear)
    expect(axisTicks(30, l.tickAt)).toEqual([4, 14, 24])
    expect(l.agesAt(5)).toBe(slots.bandClockAgesDesc(65, 63))
    const x = fanOptions({ fan, moments: [], labels: l, height: 300 }).xAxis as { tickPositions: number[]; title: { text: string }; labels: { formatter: (c: { value: number }) => string } }
    expect(x.tickPositions).toEqual([4, 14, 24])
    expect(x.labels.formatter({ value: 4 })).toBe('2030')
    expect(x.title.text).toBe('Year')
  })

  it('one labels object per draft, ages and axis: the axis and the dollars are part of the cache key', () => {
    expect(fanLabels(sixty, 60, 58, 'ages')).toBe(fanLabels(sixty, 60, 58, 'ages'))
    expect(fanLabels(sixty, 60, 58, 'years')).toBe(fanLabels(sixty, 60, 58, 'years'))
    expect(fanLabels(sixty, 60, 58, 'years')).not.toBe(fanLabels(sixty, 60, 58, 'ages'))
    // The dollars too, or the figures would turn under today's words.
    expect(fanLabels(sixty, 60, 58, 'ages', true)).toBe(fanLabels(sixty, 60, 58, 'ages', true))
    expect(fanLabels(sixty, 60, 58, 'ages', true).yAxisTitle).toBe('Savings, in future dollars')
    expect(fanLabels(sixty, 60, 58, 'ages').yAxisTitle).toBe('Savings, in today’s dollars')
  })
})

it('a Social Security cut is said under the ring, read off the answer’s own draft; none, no line', () => {
  const d = { ...RETIRED, socialSecurityCutPct: 15 }
  expect(snapshotView(input(snap(d, headlineAnswer(d)))).ring.cutClause).toBe(slots.ssCutOn(15))
  // The live draft has the cut and the answer on screen does not hold it yet.
  expect(snapshotView(input(snap(d, headlineAnswer(RETIRED)))).ring.cutClause).toBeNull()
})
