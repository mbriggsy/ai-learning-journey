import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import type { LedgerYearRow, WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer } from '@store/memoryModel'
import { START_SETTINGS } from '../workbench/useStress'
import { planRuleName } from '../spendingStyleName'
import { cashFlowsView, type CashFlowsInput, type RunRows } from '../screens/retirement/cashFlowsView'
import { analysisSides, type AnalysisInput } from '../screens/retirement/analysisRuns'
import { comparisonsView, type ComparisonsChart } from '../screens/retirement/comparisonsView'
import { retirementDetailsView } from '../screens/retirement/retirementDetailsView'
import { ruleRowsOf } from '../screens/retirement/ruleChartView'
import { savingsView } from '../screens/retirement/savingsView'
import { claimsComparisonView, claimsSettledView, claimStrategies } from '../screens/retirement/socialSecurityView'
import { healthCareView } from '../screens/retirement/healthCareView'
import { stressView, type StressPageView } from '../screens/retirement/stressView'
import { styleLaneFor, tableRunFor, type RuleLane, type TableMeta, type ViewRequest } from '../workbench/tableRun'
import { planReadingFor, ruleYieldOf, whatIfRunFor, type PartView, type RuleYield } from '../workbench/whatIfRun'
import { STYLED_ENTERED, STYLED_WORKING, UNSTYLED } from './styledAnswers'

/**
 * Every page that draws the plan at its entered stop year names that year, what it is and how the plan spends, on a plan
 * whose spending style puts the answer's own date elsewhere; and prints today's words wherever the two agree. One table of
 * households over every such page, since a page wired to the wrong fact prints a true-looking line on one household alone.
 *
 * Every expected sentence is typed by hand from the ruling (docs/decisions/spending-rule-council-headline.md, council B's
 * words with S14), never composed from a slot. The answers are recorded runs (`styledAnswers.ts`); the rows are the
 * engine's own one-path run of each.
 */

const rowsOf = (view: ViewRequest): readonly LedgerYearRow[] => {
  if (view.kind !== 'run') throw new Error('[test setup] the view was refused')
  const out = simulate(view.request.params, view.request.seed, view.request.options)
  if (out.indeterminate || out.infeasible) throw new Error('[test setup] the one-path run failed')
  return out.distribution.ledgerRows ?? []
}

interface Drawn {
  readonly rows: readonly LedgerYearRow[]
  readonly meta: TableMeta
}
const ready = (d: Drawn): RunRows => ({ kind: 'ready', rows: d.rows, meta: d.meta, updating: false, answerKey: 'k1' })

function planOf(answer: ModelAnswer): Drawn {
  const run = tableRunFor(answer)
  if (run.kind !== 'run') throw new Error(`[test setup] no table run: ${run.kind}`)
  return { rows: rowsOf(run.views.steady), meta: run.meta }
}

/** The seed every recorded search in `styledAnswers.ts` carries: a what-if runs only on the plan's own futures. */
const FIXTURE_SEED = 1

function whatIfOf(answer: ModelAnswer, bundle: readonly WhatIfLeverV6[]): Drawn {
  const run = whatIfRunFor(answer, FIXTURE_SEED, bundle, 2026, true)
  if (run.kind !== 'run') throw new Error(`[test setup] the what-if did not run: ${JSON.stringify(run)}`)
  return { rows: rowsOf(run.views.steady), meta: run.meta }
}

const draftOf = (answer: ModelAnswer) => {
  if (answer.kind !== 'date') throw new Error('[test setup] a still-working answer')
  return answer.draft
}

const ROUGH_YEARS = { start: 1966, end: 1995, years: 30, dropStart: 1973 }

const cashFlows = (plan: Drawn, over: Partial<CashFlowsInput> = {}) =>
  cashFlowsView({
    tab: 'summary',
    drill: null,
    maps: { t: null, choice: 'flow' },
    readOnly: false,
    accounts: 'end',
    future: 'steady',
    pick: 'plan',
    offers: { working: 'New what-if', kept: [], recommended: false, paired: 'New what-if' },
    plan: ready(plan),
    roughYears: ROUGH_YEARS,
    wallCalendarYear: 2026,
    stateClause: null,
    ...over,
  })

/** The comparing tabs' input: your plan alone, or a what-if beside it, as the shell maps them. */
function tabs(answer: ModelAnswer, plan: Drawn, whatIf?: Drawn, whatIfRule?: string): AnalysisInput {
  const rule = planRuleName(draftOf(answer))
  return {
    future: 'steady',
    ...analysisSides({
      rightPick: 'plan',
      rightTitle: 'Your plan',
      rightRows: ready(plan),
      leftPick: 'new',
      leftTitle: 'New what-if',
      leftEmpty: whatIf === undefined,
      leftRows: whatIf === undefined ? { kind: 'loading' } : ready(whatIf),
      planRows: ready(plan),
      planTitle: 'Your plan',
      ...(rule !== null ? { planHolds: { rule, recommended: false } } : {}),
      ...(whatIfRule !== undefined ? { leftHolds: { rule: whatIfRule, recommended: false } } : {}),
    }),
    timeAxis: 'ages',
    stateClause: null,
    roughYears: ROUGH_YEARS,
    readOnly: false,
    planFan: null,
    styleOnly: null,
    working: true,
    ...(rule !== null ? { planRule: rule } : {}),
  }
}

const notesOf = (v: { readonly kind: string; readonly notes?: readonly string[] }): readonly string[] => {
  if (v.notes === undefined) throw new Error(`[test setup] a view with no notes: ${v.kind}`)
  return v.notes
}
const comparisons = (input: AnalysisInput, chart: ComparisonsChart) => comparisonsView({ ...input, chart })

function stress(answer: ModelAnswer, meta: TableMeta): Extract<StressPageView, { kind: 'bars' }> {
  const v = stressView({
    startCalendarYear: 2026,
    plan: planReadingFor(answer),
    planClockYears: 0,
    offers: { 'drop-now': null, 'drop-at-retirement': null, 'higher-taxes': null, 'social-security': null, 'longer-life': null, 'higher-inflation': null, 'out-of-pocket': null, 'subsidy-rules': null, 'lower-returns': null },
    committed: START_SETTINGS,
    bars: new Map(),
    stateClause: null,
    refiguring: false,
    noDate: meta.route === 'no-date',
    enteredStop: meta.enteredStop ?? null,
    rule: planRuleName(draftOf(answer)),
  })
  if (v.kind !== 'bars') throw new Error(`[test setup] ${v.kind}`)
  return v
}

/** Every sentence each page prints about the run as a whole: no year of a row's own, and no rough market. */
function pages(answer: ModelAnswer) {
  const plan = planOf(answer)
  const draft = draftOf(answer)
  const input = tabs(answer, plan)
  const choices = claimStrategies(draft)
  // `dateshort`'s couple have both claimed: the settled view carries the same notes.
  const claims =
    choices.kind === 'choices'
      ? claimsComparisonView({
          chart: 'annual',
          a: undefined,
          b: undefined,
          notes: { choices, stateClause: null, planClockYears: 0, rule: planRuleName(draft) },
          rows: Object.fromEntries(choices.strategies.map((s) => [s.id, ready(plan)])),
          timeAxis: 'ages',
        })
      : choices.kind === 'all-claimed'
        ? claimsSettledView(choices.people, ready(plan), null, 0)
        : { notes: [] }
  const health = healthCareView({
    answer: { kind: 'date', draft },
    steady: ready(plan),
    todayEpochDay: 20_454,
    sincePlanBuilt: 0,
    refiguring: false,
    timeAxis: 'ages',
    estimate: [],
    conversionCounter: { kind: 'none' },
  })
  const table = cashFlows(plan)
  return {
    cashFlows: table.lines,
    file: (table.csv ?? '').split('\r\n').join('\n'),
    maps: cashFlows(plan, { tab: 'maps' }).lines,
    claims: 'notes' in claims ? claims.notes : [],
    stress: stress(answer, plan.meta).readsAt,
    begins: notesOf(comparisons(input, 'at-retirement')),
    assets: notesOf(comparisons(input, 'assets')),
    savings: notesOf(savingsView({ ...input, chart: 'left-over:compared', working: true })),
    income: notesOf(retirementDetailsView({ ...input, chart: 'income:compared' })),
    health: health.kind === 'charts' ? health.footnotes : [],
  }
}

interface Expected {
  readonly answer: ModelAnswer
  /** The style's own date, where it is another year than the pages': no sentence may name it. */
  readonly elsewhere: number | null
  readonly table: string
  readonly figures: string
  readonly claims: string
  readonly stress: readonly string[]
  readonly chart: string
  /** The plain charts of your plan alone: their last lines. */
  readonly alone: readonly string[]
  /** Only where the run spends the essentials alone: Cash Flows', Maps', the Analysis tabs', Social Security's, Health Care's. */
  readonly essentials?: readonly [string, string, string, string, string]
}

const HOUSEHOLDS: Readonly<Record<string, Expected>> = {
  'the walked couple on Guardrails (sooner with the style)': {
    answer: STYLED_WORKING.sooner.answer,
    elsewhere: 2033,
    table: 'In this table, work stops in 2035, the date without your Guardrails.',
    figures: 'In these figures, work stops in 2035, the date without your Guardrails.',
    claims: 'Each strategy here has work stopping in 2035, the date without your Guardrails.',
    stress: ['Every bar reads your odds if you stop in 2035, the date without your Guardrails.', 'No bar here tests stopping at your date with your Guardrails.'],
    chart: 'In this chart, work stops in 2035, the date without your Guardrails.',
    alone: ['This chart draws your plan with spending as entered, without Guardrails, with work stopping in 2035.'],
  },
  'the walked couple on Floor and Ceiling': {
    answer: STYLED_WORKING.soonerFloorCeiling.answer,
    elsewhere: 2034,
    table: 'In this table, work stops in 2035, the date without your Floor and Ceiling.',
    figures: 'In these figures, work stops in 2035, the date without your Floor and Ceiling.',
    claims: 'Each strategy here has work stopping in 2035, the date without your Floor and Ceiling.',
    stress: ['Every bar reads your odds if you stop in 2035, the date without your Floor and Ceiling.', 'No bar here tests stopping at your date with your Floor and Ceiling.'],
    chart: 'In this chart, work stops in 2035, the date without your Floor and Ceiling.',
    alone: ['This chart draws your plan with spending as entered, without Floor and Ceiling, with work stopping in 2035.'],
  },
  '`date65` at an 8% start (later with the style)': {
    answer: STYLED_WORKING.later.answer,
    elsewhere: 2032,
    table: 'In this table, work stops in 2026, the date without your Guardrails.',
    figures: 'In these figures, work stops in 2026, the date without your Guardrails.',
    claims: 'Each strategy here has work stopping in 2026, the date without your Guardrails.',
    stress: ['Every bar reads your odds if you stop in 2026, the date without your Guardrails.', 'No bar here tests stopping at your date with your Guardrails.'],
    chart: 'In this chart, work stops in 2026, the date without your Guardrails.',
    alone: ['This chart draws your plan with spending as entered, without Guardrails, with work stopping in 2026.'],
  },
  '`dateborder` at a 6% start (no date with the style)': {
    answer: STYLED_WORKING.noneWith.answer,
    elsewhere: null,
    table: 'In this table, work stops in 2036, the date without your Guardrails.',
    figures: 'In these figures, work stops in 2036, the date without your Guardrails.',
    claims: 'Each strategy here has work stopping in 2036, the date without your Guardrails.',
    // The style has no date, so there is no other year a bar could test.
    stress: ['Every bar reads your odds if you stop in 2036, the date without your Guardrails.'],
    chart: 'In this chart, work stops in 2036, the date without your Guardrails.',
    alone: ['This chart draws your plan with spending as entered, without Guardrails, with work stopping in 2036.'],
  },
  '`datesavedrisen` (a date only with the style)': {
    answer: STYLED_WORKING.onlyWith.answer,
    elsewhere: 2033,
    table: 'Without your Guardrails, your plan has no date in its window, so this table has work stopping in 2036, the window’s last year.',
    figures: 'Without your Guardrails, your plan has no date in its window, so these figures have work stopping in 2036, the window’s last year.',
    claims: 'Without your Guardrails, your plan has no date in its window, so each strategy here has work stopping in 2036, the window’s last year.',
    stress: [
      'Without your Guardrails, your plan has no date in its window, so every bar reads your odds if you stop in 2036, the window’s last year.',
      'No bar here tests stopping at your date with your Guardrails.',
    ],
    chart: 'Without your Guardrails, your plan has no date in its window, so this chart has work stopping in 2036, the window’s last year.',
    alone: [
      'This chart draws your plan with spending as entered, without Guardrails.',
      'Without your Guardrails, your plan has no date in its window, so this chart has work stopping in 2036, the window’s last year.',
    ],
  },
  '`datesavedtypedmoved` (only with the style, in the window’s last year)': {
    answer: STYLED_WORKING.onlyWithEdge.answer,
    elsewhere: null,
    table: 'Without your Floor and Ceiling, your plan has no date in its window, so this table has work stopping in 2036, the window’s last year.',
    figures: 'Without your Floor and Ceiling, your plan has no date in its window, so these figures have work stopping in 2036, the window’s last year.',
    claims: 'Without your Floor and Ceiling, your plan has no date in its window, so each strategy here has work stopping in 2036, the window’s last year.',
    stress: ['Without your Floor and Ceiling, your plan has no date in its window, so every bar reads your odds if you stop in 2036, the window’s last year.'],
    chart: 'Without your Floor and Ceiling, your plan has no date in its window, so this chart has work stopping in 2036, the window’s last year.',
    alone: [
      'This chart draws your plan with spending as entered, without Floor and Ceiling.',
      'Without your Floor and Ceiling, your plan has no date in its window, so this chart has work stopping in 2036, the window’s last year.',
    ],
  },
  '`datemixed` at a 4% start (the essentials’ date as entered, the full budget’s with the style)': {
    answer: STYLED_WORKING.onlyWithEssentials.answer,
    elsewhere: 2034,
    table: 'In this table, work stops in 2033, the date for the essentials alone, without your Guardrails.',
    figures: 'In these figures, work stops in 2033, the date for the essentials alone, without your Guardrails.',
    claims: 'Each strategy here has work stopping in 2033, the date for the essentials alone, without your Guardrails.',
    stress: [
      'Every bar reads your odds if you stop in 2033, the date for the essentials alone, without your Guardrails.',
      'No bar here tests stopping at your date with your Guardrails.',
      'These odds use essentials-only spending, not your full budget.',
    ],
    chart: 'In this chart, work stops in 2033, the date for the essentials alone, without your Guardrails.',
    alone: ['This chart draws your plan on the essentials alone, without Guardrails, with work stopping in 2033.'],
    essentials: [
      'Once work stops, this table shows essentials-only spending.',
      'Once work stops, these figures show essentials-only spending.',
      'Once work stops, these figures count only the essentials.',
      'Once work stops, these year-by-year figures use essentials-only spending, not your full budget. Each year’s Social Security doesn’t depend on spending, but on your full budget the money could run out sooner.',
      'Once work stops, these figures use essentials-only spending, not your full budget. Less spending can mean less income, and so lower premiums than your full budget would bring.',
    ],
  },
}

describe('a plan whose spending style puts its date elsewhere: each page names its own year, why, and how it spends', () => {
  it.each(Object.entries(HOUSEHOLDS))('%s', (_name, want) => {
    const p = pages(want.answer)
    expect(p.cashFlows, 'Cash Flows').toContain(want.table)
    expect(p.file, 'the downloaded file closes on the page’s own line').toContain(want.table)
    expect(p.maps, 'Maps').toContain(want.figures)
    expect(p.claims, 'Social Security').toContain(want.claims)
    expect(p.stress, 'Stress Test').toEqual(want.stress)
    expect(p.begins, 'Invested assets as retirement begins, whose bars print their year').toContain(want.chart)
    // A plan that stops this year has no working year to chart, so words stand there: no chart for the line to name.
    expect(p.savings, 'Savings').toContain(want.chart.includes('2026') ? want.figures : want.chart)
    for (const [name, notes] of [['Comparisons', p.assets], ['Retirement Details', p.income]] as const) {
      expect(notes.slice(-want.alone.length), `${name}, your plan alone`).toEqual(want.alone)
      expect(notes.filter((n) => /work stop(s|ping) in/.test(n)), `${name}: the year is said once`).toEqual(want.alone.slice(-1))
    }
    const { file: _file, health, ...said } = p
    // Health Care's own stop line is today's until the page follows the headline.
    expect(health.some((l) => /^(On this page, work stops in|Your answer found no date in its window, so this page has)/.test(l)), 'Health Care’s stop line').toBe(true)
    for (const [page, lines] of Object.entries(said)) {
      const all = lines.join(' ')
      expect(all, `${page}: never credited to the answer`).not.toMatch(/your answer’s date|Your answer found no date|your plan’s answer uses/)
      if (want.elsewhere !== null) expect(all, `${page}: the style’s own year, with no price beside it`).not.toContain(String(want.elsewhere))
    }
    const levels = [p.cashFlows, p.maps, p.assets, p.claims, health].map((lines) => lines.filter((l) => l.startsWith('Once work stops')))
    expect(levels, 'the essentials-only line').toEqual((want.essentials ?? [null, null, null, null, null]).map((l) => (l === null ? [] : [l])))
  })
})

describe('where the two years agree, every page prints what it printed before', () => {
  it.each([
    ['one date both ways (`dip`)', STYLED_WORKING.sameFewer.answer, 2031, false],
    ['the style’s date not read', STYLED_ENTERED.dateFailed.answer, 2035, false],
    ['the essentials’ own date, the style finding none (`datemixed`)', STYLED_ENTERED.essentials.answer, 2033, true],
    ['no style', UNSTYLED.working, 2035, false],
  ] as const)('%s', (_name, answer, year, essentials) => {
    const p = pages(answer)
    expect(planOf(answer).meta).not.toHaveProperty('enteredStop')
    expect(p.cashFlows).toContain(`In this table, work stops in ${year}, the year your answer’s date gives.`)
    expect(p.file).toContain(`In this table, work stops in ${year}, the year your answer’s date gives.`)
    expect(p.maps).toContain(`In these figures, work stops in ${year}, the year your answer’s date gives.`)
    expect(p.claims).toContain(`Each strategy here has work stopping in ${year}, the year your answer’s date gives.`)
    expect(p.stress[0]).toBe(`Every bar reads your odds if you stop in ${year}, the stop year your plan’s answer uses.`)
    for (const notes of [p.begins, p.savings, p.assets, p.income]) expect(notes.some((n) => /work stop(s|ping) in/.test(n))).toBe(false)
    expect(p.cashFlows.includes('Once work stops, this table shows essentials-only spending: your answer’s date is figured on that level.')).toBe(essentials)
    expect(p.maps.includes('Once work stops, these figures show essentials-only spending: your answer’s date is figured on that level.')).toBe(essentials)
    expect(p.assets.includes('Once work stops, these figures count only the essentials, the level your answer’s date is figured on.')).toBe(essentials)
  })

  it('no date either way (`dateshort`): today’s no-date words', () => {
    const p = pages(STYLED_WORKING.neither.answer)
    expect(p.cashFlows).toContain('Your answer found no date in its window, so this table has work stopping in 2036, the window’s last year.')
    expect(p.maps).toContain('Your answer found no date in its window, so these figures have work stopping in 2036, the window’s last year.')
    expect(p.claims).toContain('Your answer found no date in its window, so each strategy here has work stopping in 2036, the window’s last year.')
    expect(p.stress).toEqual(['Your answer found no date in its window, so every bar reads your odds if you stop in 2036, the window’s last year.'])
    for (const notes of [p.begins, p.savings, p.assets, p.income]) expect(notes).toContain('Your answer found no date in its window, so this page has work stopping in 2036, the window’s last year.')
  })
})

describe('your plan beside a what-if', () => {
  const claims: WhatIfLeverV6 = { kind: 'claim-age', personIndex: 0, claimAge: 70 }
  const dropped: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'none' } }
  const stop2034: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: 2034 }
  const A = 'In this table, work stops in 2035, the date without your Guardrails.'
  const C = 'In this table, work stops in 2033, the date for the essentials alone, without your Guardrails.'

  const pair = (answer: ModelAnswer, bundle: readonly WhatIfLeverV6[]) => {
    const plan = planOf(answer)
    const whatIf = whatIfOf(answer, bundle)
    return {
      plan,
      whatIf,
      alone: cashFlows(plan, { pick: 'new', other: ready(whatIf), otherName: 'New what-if' }).lines,
      paired: cashFlows(plan, { pick: 'paired', other: ready(whatIf), otherName: 'New what-if' }).lines,
    }
  }

  it('a what-if that keeps the style, one that drops it and one on the other style all stop in the plan’s entered year, named off the plan’s style', () => {
    const other: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: draftOf(STYLED_WORKING.soonerFloorCeiling.answer).spendingStyle! } }
    for (const [name, bundle] of [['keeps it', [claims]], ['drops it', [dropped]], ['tries the other', [other]]] as const) {
      const p = pair(STYLED_WORKING.sooner.answer, bundle)
      expect(p.whatIf.meta.enteredStop, name).toEqual({ kind: 'without', styleDatedElsewhere: true, style: 'guardrails' })
      expect(p.alone, name).toContain(A)
      expect(p.paired.filter((l) => l.includes('work stops')), `${name}: one line for both`).toEqual([A])
    }
    const essentials = pair(STYLED_WORKING.onlyWithEssentials.answer, [dropped])
    expect(essentials.paired).toContain(C)
    expect(essentials.paired).toContain('Once work stops, this table shows essentials-only spending.')
  })

  it('a what-if with a stop year of its own: each side named, the lever’s sentence its own', () => {
    const sooner = pair(STYLED_WORKING.sooner.answer, [stop2034])
    expect(sooner.whatIf.meta, 'the lever’s own sentence names its year').not.toHaveProperty('enteredStop')
    expect(sooner.alone).toContain('New what-if: work stops in 2034, the year this what-if sets.')
    const lever = 'New what-if: work stops in 2034, the year this what-if sets.'
    const named = (answer: ModelAnswer) => pair(answer, [stop2034]).paired.filter((l) => l.includes('work stops in'))
    expect(sooner.paired.filter((l) => l.includes('work stops in'))).toEqual(['Your plan: work stops in 2035, the date without your Guardrails.', lever])
    expect(named(STYLED_WORKING.onlyWith.answer)).toEqual(['Your plan: without your Guardrails there is no date in its window, so work stops in 2036, the window’s last year.', lever])
    expect(named(STYLED_WORKING.onlyWithEssentials.answer)).toEqual(['Your plan: work stops in 2033, the date for the essentials alone, without your Guardrails.', lever])
    expect(named(UNSTYLED.working), 'no style: as it was').toEqual(['Your plan: work stops in 2035, the year your answer’s date gives.', lever])
  })

  it('the comparing tabs: one line where the two sides stop in one year, each side’s where they do not; where the bars print their years the lever’s is still left out', () => {
    const answer = STYLED_WORKING.sooner.answer
    const plan = planOf(answer)
    const same = tabs(answer, plan, whatIfOf(answer, [claims]), 'Guardrails')
    const apart = tabs(answer, plan, whatIfOf(answer, [stop2034]), 'Guardrails')
    const stops = (notes: readonly string[]) => notes.filter((n) => /work stop/.test(n))
    for (const chart of ['assets', 'at-retirement'] as const) {
      expect(stops(notesOf(comparisons(same, chart))), chart).toEqual(['In this chart, work stops in 2035, the date without your Guardrails.'])
    }
    expect(stops(notesOf(retirementDetailsView({ ...same, chart: 'income-comparison' })))).toEqual(['In this chart, work stops in 2035, the date without your Guardrails.'])
    expect(stops(notesOf(comparisons(apart, 'assets')))).toEqual(['New what-if: work stops in 2034, the year this what-if sets.', 'Your plan: work stops in 2035, the date without your Guardrails.'])
    expect(stops(notesOf(comparisons(apart, 'at-retirement')))).toEqual(['Your plan: work stops in 2035, the date without your Guardrails.'])
  })

  it('a kept what-if beside one with a stop year of its own: on a plan with no date without its style, the window is said to be the plan’s, since no what-if’s was searched', () => {
    const answer = STYLED_WORKING.onlyWith.answer
    const base = tabs(answer, planOf(answer), whatIfOf(answer, [stop2034]), 'Guardrails')
    const kept = { id: 'compared' as const, title: 'Claim at 70', mid: 'Claim at 70', rows: ready(whatIfOf(answer, [claims])), holds: { rule: 'Guardrails', recommended: false } }
    expect(notesOf(comparisons({ ...base, compared: kept }, 'assets'))).toContain('Claim at 70: without your Guardrails, your plan has no date in its window, so work stops in 2036, the window’s last year.')
  })
})

describe('the style’s own chart (Retirement Details), whose lead says where it starts', () => {
  /** One future of a lane through the engine, read as the shell and a what-if's slot read it. */
  const partOf = (lane: RuleLane, v: 'steady' | 'rough'): PartView<RuleYield> => {
    const view = lane.views[v]
    if (view.kind !== 'run') throw new Error('[test setup] the lane was refused')
    const value = ruleYieldOf({ kind: 'ok', value: simulate(view.request.params, view.request.seed, view.request.options) as never }, lane.meta)
    if (value === null) throw new Error('[test setup] the lane’s run gave nothing')
    return { kind: 'ready', value, answerKey: 'k1', updating: false }
  }
  /** The chart off a lane of the style, as the shell hands it over: beside your plan's own rows, which stop in the entered year. */
  const viewOf = (answer: ModelAnswer, lane: RuleLane | undefined, future: 'steady' | 'rough' = 'steady') => {
    if (lane === undefined) throw new Error('[test setup] no lane for the style')
    const { views: _views, meta: _meta, ...facts } = lane
    const input = tabs(answer, planOf(answer))
    const rule = { ...facts, rows: ruleRowsOf(partOf(lane, 'steady'), partOf(lane, 'rough'), false) }
    const v = retirementDetailsView({ ...input, future, compared: { ...input.compared, rule }, chart: 'rule:compared' })
    if (v.kind !== 'guardrails' && v.kind !== 'floor-ceiling') throw new Error(`[test setup] ${JSON.stringify(v)}`)
    return v
  }
  const chartOf = (answer: ModelAnswer): string => {
    const run = tableRunFor(answer)
    return JSON.stringify(viewOf(answer, run.kind === 'run' ? run.rule : undefined))
  }

  it('names the plan’s entered year only where the plan has no date without the style, in place of "your answer found no date"', () => {
    expect(chartOf(STYLED_WORKING.neither.answer)).toContain('Your answer found no date in its window, so this page has work stopping in 2036, the window’s last year.')
    const only = chartOf(STYLED_WORKING.onlyWith.answer)
    // Guardrails draws two charts, Floor and Ceiling one.
    expect(only).toContain('Without your Guardrails, your plan has no date in its window, so these charts have work stopping in 2036, the window’s last year.')
    expect(only).not.toContain('Your answer found no date')
    expect(chartOf(STYLED_WORKING.onlyWithEdge.answer)).toContain('Without your Floor and Ceiling, your plan has no date in its window, so this chart has work stopping in 2036, the window’s last year.')
    for (const { answer } of [STYLED_WORKING.sooner, STYLED_WORKING.onlyWithEssentials]) expect(chartOf(answer)).not.toMatch(/In th(is|ese) charts?, work stops|without your Guardrails/)
  })

  it('off the lane at the headline year, its window, its market’s years and its line’s last year are that year’s, never those of the rows beside it', () => {
    const walked = STYLED_WORKING.sooner.answer
    expect(planOf(walked).meta.stopYear, '[test setup] the rows beside it').toBe(2035)
    const headline = styleLaneFor(walked as Extract<ModelAnswer, { kind: 'date' }>, 'headline')
    expect(viewOf(walked, headline).years).toEqual({ from: 2033, through: 2059 })
    const rough = viewOf(walked, headline, 'rough')
    expect(rough.years).toEqual({ from: 2033, through: 2059 })
    for (const said of [notesOf(rough).join(' '), 'caption' in rough ? rough.caption : '']) {
      expect(said).toContain('Work stops in 2033, which meets history’s 1973, the drop’s first year.')
      expect(said).not.toContain('2035')
    }
    expect(rough.metrics.join(' ')).toContain('In 2033, the year work stops, savings are')
    // `dip`'s Go-go line runs four years from the stop: 2033 as entered, 2031 with the style.
    const dip = STYLED_WORKING.soonerEarlier.answer
    expect(chartOf(dip)).toContain('Your “Go-go years” line ends after 2036')
    expect(JSON.stringify(viewOf(dip, styleLaneFor(dip as Extract<ModelAnswer, { kind: 'date' }>, 'headline')))).toContain('Your “Go-go years” line ends after 2034')
  })
})
