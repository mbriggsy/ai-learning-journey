import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { typedStopsFor } from '@intake/laterStop'
import type { LedgerYearRow, PlannedStop, WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer, PersonDraft, ScenarioDraft } from '@store/memoryModel'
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
import { headlineSideFor, styleLaneFor, tableRunFor, type RuleLane, type TableMeta, type ViewRequest } from '../workbench/tableRun'
import { enteredWhyOf, hostReadingFor, planReadingFor, ringsReadStyles, ruleYieldOf, whatIfRunFor, type PartView, type RuleYield } from '../workbench/whatIfRun'
import { workingPrice } from '../headlineWords'
import { answerPlanClock, planClockAnchor } from '../bandAnnotations'
import { slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { formatDeltaDollar } from '../money'
import { railOffers } from '../workbench/railChrome'
import { trayView } from '../screens/retirement/trayView'
import { blueprintView } from '../screens/profile/blueprintView'
import { snapshotView } from '../screens/dashboard/snapshotView'
import { atTypedStop, STYLED_ENTERED, STYLED_WORKING, UNSTYLED } from './styledAnswers'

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
const ready = (d: Drawn): RunRows => ({ kind: 'ready', rows: d.rows, after: null, meta: d.meta, updating: false, answerKey: 'k1' })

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
    planPrice: null,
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
    ringsReadStyle: ringsReadStyles(answer),
    enteredWhy: enteredWhyOf(answer),
    ...(rule !== null ? { planRule: rule } : {}),
  }
}

const notesOf = (v: { readonly kind: string; readonly notes?: readonly string[] }): readonly string[] => {
  if (v.notes === undefined) throw new Error(`[test setup] a view with no notes: ${v.kind}`)
  return v.notes
}
const comparisons = (input: AnalysisInput, chart: ComparisonsChart) => comparisonsView({ ...input, chart })

function stress(answer: ModelAnswer, meta: TableMeta): Extract<StressPageView, { kind: 'bars' }> {
  const reading = hostReadingFor(answer)
  const { passedStop } = answerPlanClock({ answer, draft: draftOf(answer) }, 2026)
  const v = stressView({
    ...(reading.kind === 'working' ? { styled: reading } : {}),
    startCalendarYear: 2026,
    plan: planReadingFor(answer),
    planClockYears: 0,
    ...(passedStop !== undefined ? { passedStop } : {}),
    offers: { 'drop-now': null, 'drop-at-retirement': null, 'higher-taxes': null, 'social-security': null, 'longer-life': null, 'higher-inflation': null, 'out-of-pocket': null, 'subsidy-rules': null, 'health-premiums': null, 'lower-returns': null },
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
    answer: { kind: 'date', draft, atDate: undefined, typed: false, provisional: false },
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
  /** Only where the run spends the essentials alone: Cash Flows', Maps', the Analysis tabs', Social Security's, Health Care's.
   *  Null on the Analysis tabs where your plan alone holds a style: its style line says it (`alone`; the U11 cold read, W35). */
  readonly essentials?: readonly [string, string, string | null, string, string]
}

const HOUSEHOLDS: Readonly<Record<string, Expected>> = {
  'the walked couple on Guardrails (sooner with the style)': {
    answer: STYLED_WORKING.sooner.answer,
    elsewhere: 2033,
    table: 'In this table, you stop working in 2035, the date without your Guardrails.',
    figures: 'In these figures, you stop working in 2035, the date without your Guardrails.',
    claims: 'In all these figures, you stop working in 2035, the date without your Guardrails.',
    stress: ['Every bar shows your odds if you stop in 2033, the year your answer uses.'],
    chart: 'In this chart, you stop working in 2035, the date without your Guardrails.',
    alone: ['This chart shows your plan with spending as entered, without Guardrails, with you stopping work in 2035.'],
  },
  'the walked couple on Floor and Ceiling': {
    answer: STYLED_WORKING.soonerFloorCeiling.answer,
    elsewhere: 2034,
    table: 'In this table, you stop working in 2035, the date without your Floor and Ceiling.',
    figures: 'In these figures, you stop working in 2035, the date without your Floor and Ceiling.',
    claims: 'In all these figures, you stop working in 2035, the date without your Floor and Ceiling.',
    stress: ['Every bar shows your odds if you stop in 2034, the year your answer uses.'],
    chart: 'In this chart, you stop working in 2035, the date without your Floor and Ceiling.',
    alone: ['This chart shows your plan with spending as entered, without Floor and Ceiling, with you stopping work in 2035.'],
  },
  '`date65` at an 8% start (later with the style)': {
    answer: STYLED_WORKING.later.answer,
    elsewhere: 2032,
    table: 'In this table, you stop working in 2026, the date without your Guardrails.',
    figures: 'In these figures, you stop working in 2026, the date without your Guardrails.',
    claims: 'In all these figures, you stop working in 2026, the date without your Guardrails.',
    stress: ['Every bar shows your odds if you stop in 2032, the year your answer uses.'],
    chart: 'In this chart, you stop working in 2026, the date without your Guardrails.',
    alone: ['This chart shows your plan with spending as entered, without Guardrails, with you stopping work in 2026.'],
  },
  '`dateborder` at a 6% start (no date with the style)': {
    answer: STYLED_WORKING.noneWith.answer,
    elsewhere: null,
    table: 'In this table, you stop working in 2036, the date without your Guardrails.',
    figures: 'In these figures, you stop working in 2036, the date without your Guardrails.',
    claims: 'In all these figures, you stop working in 2036, the date without your Guardrails.',
    stress: ['B9 found no date with your Guardrails in the years it tries. So every bar shows your odds if you stop in 2036, the last year B9 tries.'],
    chart: 'In this chart, you stop working in 2036, the date without your Guardrails.',
    alone: ['This chart shows your plan with spending as entered, without Guardrails, with you stopping work in 2036.'],
  },
  '`datesavedrisen` (a date only with the style)': {
    answer: STYLED_WORKING.onlyWith.answer,
    elsewhere: 2033,
    table: 'Without your Guardrails, B9 found no date for your plan through 2036. So this table has you stopping work in 2036, the last year B9 tries.',
    figures: 'Without your Guardrails, B9 found no date for your plan through 2036. So these figures have you stopping work in 2036, the last year B9 tries.',
    claims: 'Without your Guardrails, B9 found no date for your plan through 2036. So all these figures have you stopping work in 2036, the last year B9 tries.',
    stress: ['Every bar shows your odds if you stop in 2033, the year your answer uses.'],
    chart: 'Without your Guardrails, B9 found no date for your plan through 2036. So this chart has you stopping work in 2036, the last year B9 tries.',
    alone: [
      'This chart shows your plan with spending as entered, without Guardrails.',
      'Without your Guardrails, B9 found no date for your plan through 2036. So this chart has you stopping work in 2036, the last year B9 tries.',
    ],
  },
  '`datesavedtypedmoved` (only with the style, in the last year B9 tries)': {
    answer: STYLED_WORKING.onlyWithEdge.answer,
    elsewhere: null,
    table: 'Without your Floor and Ceiling, B9 found no date for your plan through 2036. So this table has you stopping work in 2036, the last year B9 tries.',
    figures: 'Without your Floor and Ceiling, B9 found no date for your plan through 2036. So these figures have you stopping work in 2036, the last year B9 tries.',
    claims: 'Without your Floor and Ceiling, B9 found no date for your plan through 2036. So all these figures have you stopping work in 2036, the last year B9 tries.',
    stress: ['Every bar shows your odds if you stop in 2036, the year your answer uses.'],
    chart: 'Without your Floor and Ceiling, B9 found no date for your plan through 2036. So this chart has you stopping work in 2036, the last year B9 tries.',
    alone: [
      'This chart shows your plan with spending as entered, without Floor and Ceiling.',
      'Without your Floor and Ceiling, B9 found no date for your plan through 2036. So this chart has you stopping work in 2036, the last year B9 tries.',
    ],
  },
  '`datemixed` at a 4% start (the essentials’ date as entered, the full budget’s with the style)': {
    answer: STYLED_WORKING.onlyWithEssentials.answer,
    elsewhere: 2034,
    table: 'In this table, you stop working in 2033, the date for the essentials alone, without your Guardrails.',
    figures: 'In these figures, you stop working in 2033, the date for the essentials alone, without your Guardrails.',
    claims: 'In all these figures, you stop working in 2033, the date for the essentials alone, without your Guardrails.',
    stress: ['Every bar shows your odds if you stop in 2034, the year your answer uses.'],
    chart: 'In this chart, you stop working in 2033, the date for the essentials alone, without your Guardrails.',
    alone: ['This chart shows your plan without Guardrails, on the essentials alone once you stop working in 2033.'],
    essentials: [
      'With no one working, this table counts the essentials alone as spending.',
      'With no one working, these figures count the essentials alone as spending.',
      null,
      'After you stop working, the spending behind these figures is your Essential lines, without your extras. Your Social Security is the same either way. But with your full spending, your money could run out sooner.',
      'After you stop working, these figures assume you spend on your Essential lines and leave out your extras. Less spending can mean less income, and so lower premiums than with your full spending.',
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
      expect(notes.filter((n) => /(work stops|you stop working|you stopping work) in/.test(n)), `${name}: the year is said once`).toEqual(want.alone.slice(-1))
    }
    // Stress Test reads the style, at the answer's own year, with every count's cost in its table.
    const { file: _file, health, stress: _stress, ...said } = p
    // Health Care's own stop line is today's until the page follows the headline.
    expect(health.some((l) => /^(On this page|(With [^,]+, )?B9 found no date (for your plan )?through \d{4}\. So on this page), you stop working in/.test(l)), 'Health Care’s stop line').toBe(true)
    for (const [page, lines] of Object.entries(said)) {
      const all = lines.join(' ')
      expect(all, `${page}: never credited to the answer`).not.toMatch(/your answer’s date|Your answer found no date|your plan’s answer uses|the year your answer uses|, your date\.|(^|\. )B9 found no date/)
      expect(all, `${page}: nor in the stop line’s own words`).not.toMatch(/which is your date|(?:^|\. )B9 found no date/)
      if (want.elsewhere !== null) expect(all, `${page}: the style’s own year, with no price beside it`).not.toContain(String(want.elsewhere))
    }
    const levels = [p.cashFlows, p.maps, p.assets, p.claims, health].map((lines) => lines.filter((l) => /^(Once work stops|After you stop working|With no one working), /.test(l)))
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
    expect(p.cashFlows).toContain(`In this table, you stop working in ${year}, your date.`)
    expect(p.file).toContain(`In this table, you stop working in ${year}, your date.`)
    expect(p.maps).toContain(`In these figures, you stop working in ${year}, your date.`)
    expect(p.claims).toContain(`In all these figures, you stop working in ${year}, which is your date.`)
    expect(p.stress[0]).toBe(`Every bar shows your odds if you stop in ${year}, the year your answer uses.`)
    for (const notes of [p.begins, p.savings, p.assets, p.income]) expect(notes.some((n) => /(work stops|you stop working|you stopping work) in/.test(n))).toBe(false)
    expect(p.cashFlows.includes('With no one working, this table counts the essentials alone as spending. Your date does too.')).toBe(essentials)
    expect(p.maps.includes('With no one working, these figures count the essentials alone as spending. Your date does too.')).toBe(essentials)
    // Your plan alone holds a style here, so its style line says what the figures count (the U11 cold read, W35: never twice).
    expect(p.assets.includes('This chart shows your plan without Guardrails, on the essentials alone once you stop working. Your answer’s date uses them too.')).toBe(essentials)
    expect(p.assets.filter((n) => n.includes('the essentials')).length, 'the essentials said once').toBe(essentials ? 1 : 0)
  })

  it('no date either way (`dateshort`): today’s no-date words', () => {
    const p = pages(STYLED_WORKING.neither.answer)
    expect(p.cashFlows).toContain('B9 found no date for your plan through 2036. So in this table, you stop working in 2036.')
    expect(p.maps).toContain('B9 found no date for your plan through 2036. So in these figures, you stop working in 2036.')
    expect(p.claims).toContain('B9 found no date for your plan through 2036. So in all these figures, you stop working in 2036, the last year B9 tries.')
    expect(p.stress).toEqual(['B9 found no date in the years it tries. So every bar shows your odds if you stop in 2036, the last year B9 tries.'])
    for (const notes of [p.begins, p.savings, p.assets, p.income]) expect(notes).toContain('B9 found no date for your plan through 2036. So on this page, you stop working in 2036, the last year B9 tries.')
  })
})

describe('your plan beside a what-if', () => {
  const claims: WhatIfLeverV6 = { kind: 'claim-age', personIndex: 0, claimAge: 70 }
  const dropped: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'none' } }
  const stop2034: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: 2034 }
  const A = 'In this table, you stop working in 2035, the date without your Guardrails.'
  const C = 'In this table, you stop working in 2033, the date for the essentials alone, without your Guardrails.'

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
      expect(p.paired.filter((l) => l.includes('you stop working in')), `${name}: one line for both`).toEqual([A])
    }
    const essentials = pair(STYLED_WORKING.onlyWithEssentials.answer, [dropped])
    expect(essentials.paired).toContain(C)
    expect(essentials.paired).toContain('With no one working, this table counts the essentials alone as spending.')
  })

  it('a what-if with a stop year of its own: each side named, the lever’s sentence its own', () => {
    const sooner = pair(STYLED_WORKING.sooner.answer, [stop2034])
    expect(sooner.whatIf.meta, 'the lever’s own sentence names its year').not.toHaveProperty('enteredStop')
    expect(sooner.alone).toContain('New what-if: you stop working in 2034, the year this what-if sets.')
    const lever = 'New what-if: you stop working in 2034, the year this what-if sets.'
    const named = (answer: ModelAnswer) => pair(answer, [stop2034]).paired.filter((l) => l.includes('you stop working in'))
    expect(sooner.paired.filter((l) => l.includes('you stop working in'))).toEqual(['Your plan: you stop working in 2035, the date without your Guardrails.', lever])
    expect(named(STYLED_WORKING.onlyWith.answer)).toEqual(['Your plan: without your Guardrails, B9 found no date through 2036. So you stop working in 2036, the last year B9 tries.', lever])
    expect(named(STYLED_WORKING.onlyWithEssentials.answer)).toEqual(['Your plan: you stop working in 2033, the date for the essentials alone, without your Guardrails.', lever])
    expect(named(UNSTYLED.working), 'no style: as it was').toEqual(['Your plan: you stop working in 2035, your date.', lever])
  })

  it('the comparing tabs: one line where the two sides stop in one year, each side’s where they do not; where the bars print their years the lever’s is still left out', () => {
    const answer = STYLED_WORKING.sooner.answer
    const plan = planOf(answer)
    const same = tabs(answer, plan, whatIfOf(answer, [claims]), 'Guardrails')
    const apart = tabs(answer, plan, whatIfOf(answer, [stop2034]), 'Guardrails')
    const stops = (notes: readonly string[]) => notes.filter((n) => /work stop|you stop working in/.test(n))
    for (const chart of ['assets', 'at-retirement'] as const) {
      expect(stops(notesOf(comparisons(same, chart))), chart).toEqual(['In this chart, you stop working in 2035, the date without your Guardrails.'])
    }
    expect(stops(notesOf(retirementDetailsView({ ...same, chart: 'income-comparison' })))).toEqual(['In this chart, you stop working in 2035, the date without your Guardrails.'])
    expect(stops(notesOf(comparisons(apart, 'assets')))).toEqual(['New what-if: you stop working in 2034, the year this what-if sets.', 'Your plan: you stop working in 2035, the date without your Guardrails.'])
    expect(stops(notesOf(comparisons(apart, 'at-retirement')))).toEqual(['Your plan: you stop working in 2035, the date without your Guardrails.'])
  })

  it('a kept what-if beside one with a stop year of its own: on a plan with no date without its style, the window is said to be the plan’s, since no what-if’s was searched', () => {
    const answer = STYLED_WORKING.onlyWith.answer
    const base = tabs(answer, planOf(answer), whatIfOf(answer, [stop2034]), 'Guardrails')
    const kept = { id: 'compared' as const, title: 'Claim at 70', mid: 'Claim at 70', rows: ready(whatIfOf(answer, [claims])), holds: { rule: 'Guardrails', recommended: false } }
    expect(notesOf(comparisons({ ...base, compared: kept }, 'assets'))).toContain('Claim at 70: without your Guardrails, B9 found no date for your plan through 2036. So you stop working in 2036, the last year B9 tries.')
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
    const { views, meta: _meta, ...facts } = lane
    const input = tabs(answer, planOf(answer))
    const rule = { ...facts, roughRefused: views.rough.kind === 'refused', rows: ruleRowsOf(partOf(lane, 'steady'), partOf(lane, 'rough'), false) }
    const v = retirementDetailsView({ ...input, future, compared: { ...input.compared, rule }, chart: 'rule:compared' })
    if (v.kind !== 'guardrails' && v.kind !== 'floor-ceiling') throw new Error(`[test setup] ${JSON.stringify(v)}`)
    return v
  }
  const chartOf = (answer: ModelAnswer): string => {
    const run = tableRunFor(answer)
    return JSON.stringify(viewOf(answer, run.kind === 'run' ? run.rule : undefined))
  }

  it('starts in the year your plan’s rings read, the lead saying whose it is, and no note under the charts says the year again', () => {
    // No date either way: the window's last year, read with the style.
    const neither = chartOf(STYLED_WORKING.neither.answer)
    expect(neither).toContain('Both charts start in 2036, the last year B9 tries. B9 found no date with your Guardrails.')
    expect(neither).not.toContain('Your answer found no date')
    // Only with the style: its own date, never the window's last year as entered.
    const only = chartOf(STYLED_WORKING.onlyWith.answer)
    expect(only).toMatch(/Both charts start in \d{4}, your date with your Guardrails\. The dashed line is your plan without Guardrails from that same year\./)
    expect(only).not.toContain('the window’s last year')
    // Floor and Ceiling draws one chart.
    expect(chartOf(STYLED_WORKING.onlyWithEdge.answer)).toMatch(/This chart starts in \d{4}, your date with your Floor and Ceiling\./)
    // The entered year's reason is never said of the style's own year.
    for (const { answer } of [STYLED_WORKING.sooner, STYLED_WORKING.onlyWith, STYLED_WORKING.onlyWithEssentials]) expect(chartOf(answer)).not.toMatch(/In th(is|ese) charts?, you stop working|the date without your Guardrails|has you stopping work in/)
  })

  it('a stop they entered partway through its year: the chart starts the year after, and the lead says which year is which', () => {
    const chart = (d: ScenarioDraft, future: 'steady' | 'rough' = 'steady') => {
      const answer = typedOn(d, STYLED_WORKING.sooner.answer)
      const run = tableRunFor(answer)
      const v = viewOf(answer, run.kind === 'run' ? run.rule : undefined, future)
      return { words: JSON.stringify(v), first: Number(/"year":(\d{4})/.exec(JSON.stringify(v))![1]) }
    }
    const ONE_STYLED = withStyle(DEV_SEEDS.stopsone)
    const july = chart(ONE_STYLED)
    expect([july.first, july.words.includes('Both charts start in 2028, the year after you stop working. The dashed line is your plan without Guardrails from that same year.')]).toEqual([2028, true])
    // History by the chart's own first year: 1966 is 2026's, so 2028's is 1968.
    const rough = chart(ONE_STYLED, 'rough').words
    expect(rough).toContain('In this rough market, these charts start by replaying 1968.')
    expect(rough).toMatch(/Your first year with no one working is 2028\. Your savings are then about \$/)
    const january = chart(withStyle(stopAt(DEV_SEEDS.stopsone, 0, { year: 2027, month: 1 })), 'rough')
    expect([january.first, january.words.includes('Both charts start in 2027, the year you plan to stop.'), january.words.includes('In 2027, when you stop working, your savings are about $')]).toEqual([2027, true, true])
    const couple = chart(withStyle(stopAt(DEV_SEEDS.stopscouple, 1, { year: 2034, month: 12 })))
    expect([couple.first, couple.words.includes('Both charts start in 2035, the year after the last of you stops working. The first of you stops in 2031, as you plan. The dashed line is your plan without Guardrails from 2035 too.')]).toEqual([2035, true])
    // A stop from before the plan's first year is nobody's plan any more.
    const passed = chart(withStyle(stopAt(DEV_SEEDS.stopsone, 0, { year: 2025, month: 7 })))
    expect([passed.first, passed.words.includes('Both charts start in 2026, your plan’s first year. You have already stopped working.')]).toEqual([2026, true])
  })

  it('off the lane at the headline year, its window, its market’s years and its line’s last year are that year’s, never those of the rows beside it', () => {
    const walked = STYLED_WORKING.sooner.answer
    expect(planOf(walked).meta.stopYear, '[test setup] the rows beside it').toBe(2035)
    const headline = styleLaneFor(walked as Extract<ModelAnswer, { kind: 'date' }>, 'headline')
    expect(viewOf(walked, headline).years).toEqual({ from: 2033, through: 2059 })
    const rough = viewOf(walked, headline, 'rough')
    expect(rough.years).toEqual({ from: 2033, through: 2059 })
    for (const said of [notesOf(rough).join(' '), 'caption' in rough ? rough.caption : '']) {
      expect(said).toContain('You stop working in 2033 (history’s 1973), the drop’s first year.')
      expect(said).not.toContain('2035')
    }
    expect(rough.metrics.join(' ')).toContain('In 2033, when you stop working, your savings are')
    // `dip`'s Go-go line runs four years from the stop: 2033 as entered, 2031 with the style. The shell's lane is the style's.
    const dip = STYLED_WORKING.soonerEarlier.answer
    expect(chartOf(dip)).toContain('Your “Go-go years” line ends after 2034')
    expect(JSON.stringify(viewOf(dip, styleLaneFor(dip as Extract<ModelAnswer, { kind: 'date' }>, 'entered')))).toContain('Your “Go-go years” line ends after 2036')
  })
})

describe('the pages that follow the date (U9): the style’s own year where the answer reads it, beside the table’s own', () => {
  const stopAt = (calendarYear: number): WhatIfLeverV6 => ({ kind: 'stop-year', calendarYear })
  const PRICE = 'The cost is less spending: the middle future spends 86% of your plan when Alex is 90. About 26 of 100 futures fall to your Essential lines, the middle one for 11 years.'
  /** Your plan's side beside a lever, as the shell hands it over: its own run where its year or track is not the table's. */
  const sideOf = (answer: ModelAnswer): Drawn => {
    const held = headlineSideFor(answer)
    if (held === undefined) throw new Error('[test setup] no side at the headline year')
    const table = tableRunFor(answer)
    if (table.kind !== 'run') throw new Error('[test setup] no table')
    return { rows: rowsOf((held.ownRun ? held.run : table).views.steady), meta: held.run.meta }
  }

  it('KTD7, `dateguardrails` with a lever at 2034: your plan’s side at 2033, the what-if at 2034, each named; the file names 2033 with its price', () => {
    const answer = STYLED_WORKING.sooner.answer
    const side = sideOf(answer)
    expect(side.meta).toMatchObject({ stopYear: 2033, route: 'dated', track: 'full', atHeadline: { style: 'guardrails' } })
    expect(side.meta.enteredStop, 'no reason it stops elsewhere: it is the answer’s own year').toBeUndefined()
    expect(headlineSideFor(answer)!.ownRun, '2033 is not the table’s year: runs of its own').toBe(true)
    const whatIf = whatIfOf(answer, [stopAt(2034)])
    const v = cashFlows(side, { pick: 'paired', other: ready(whatIf), otherName: 'New what-if', planPrice: workingPrice(hostReadingFor(answer)) })
    const PLAN = 'Your plan: you stop working in 2033, your date. Its spending here is without Guardrails.'
    expect(v.lines.filter((l) => l.includes('you stop working in'))).toEqual([PLAN, 'New what-if: you stop working in 2034, the year this what-if sets.'])
    expect(v.lines.join(' '), 'the page’s line has the pinned answer above it').not.toContain(PRICE)
    expect(v.csv).toContain(`"${PLAN} ${PRICE}"`)
    // The comparing tabs say the same of it.
    const stops = notesOf(comparisons(tabs(answer, side, whatIf, 'Guardrails'), 'assets')).filter((n) => /work stop|you stop working in/.test(n))
    expect(stops).toEqual(['New what-if: you stop working in 2034, the year this what-if sets.', PLAN])
  })

  it('KTD7, `datemixed` at a 4% start with a lever at 2035: both sides on the full budget', () => {
    const answer = STYLED_WORKING.onlyWithEssentials.answer
    expect(planOf(answer).meta.track, '[test setup] the table spends the essentials alone').toBe('floor')
    expect(sideOf(answer).meta).toMatchObject({ stopYear: 2034, track: 'full' })
    expect(whatIfOf(answer, [stopAt(2035)]).meta).toMatchObject({ stopYear: 2035, track: 'full', stopFrom: 'lever' })
  })

  it('S22, no date with the style (`dateshort`, `dateborder` at 6%): your plan’s side and the tray’s stop row name the window’s last year, and its spending as without the style', () => {
    for (const f of [STYLED_WORKING.neither, STYLED_WORKING.noneWith]) {
      const side = sideOf(f.answer)
      expect(side.meta, f.name).toMatchObject({ stopYear: 2036, route: 'no-date', atHeadline: { style: 'guardrails' } })
      const LAST = 'Your plan: you stop working in 2036, the last year B9 tries. Its spending here is without Guardrails.'
      const v = cashFlows(side, { pick: 'paired', other: ready(whatIfOf(f.answer, [stopAt(2034)])), otherName: 'New what-if', planPrice: null })
      expect(v.lines, f.name).toContain(LAST)
      const draft = draftOf(f.answer)
      const tray = trayView({ draft, balancesYear: 2026, offers: railOffers(draft, { year: 2036, lastYearWith: 'Guardrails' }), pending: [], committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: planClockAnchor(2026, 2026) })
      const stopRow = [...tray.left, ...tray.right].flatMap((g) => g.rows).find((r) => r.id === 'stop-year')!
      // W13 of the U11 cold read: in the tray "here" named nothing and read against the ring above it, which reads the style,
      // so the row says where its spending is without the style; over the table it stays "here".
      // Where both of them work the row holds a year for each (schema version 24): every one the window's last.
      const c = stopRow.control
      expect(c.kind === 'stops' ? c.value.years : c.kind === 'stop' ? [c.value] : [], f.name).toEqual(c.kind === 'stops' ? [2036, 2036] : [2036])
      // Your plan's own column: the year each of the two rows is read against, or the single row's printed one.
      expect(c.kind === 'stops' ? String(c.offer.planYear) : stopRow.compared, f.name).toBe('2036')
      expect([stopRow.notes[1]], f.name).toEqual(['Your plan: you stop working in 2036, the last year B9 tries. The year tables show its spending without Guardrails.'])
      expect(stopRow.notes.join(' '), f.name).not.toContain('here is without')
    }
    // With the style's date the row keeps its note: your plan's year is the answer's date.
    const draft = draftOf(STYLED_WORKING.sooner.answer)
    const tray = trayView({ draft, balancesYear: 2026, offers: railOffers(draft, { year: 2033 }), pending: [], committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: planClockAnchor(2026, 2026) })
    const row = [...tray.left, ...tray.right].flatMap((g) => g.rows).find((r) => r.id === 'stop-year')!
    expect(row.control).toMatchObject({ kind: 'stops', offer: { planYear: 2033 }, value: { years: [2033, 2033] } })
    expect(row.notes[1]).toBe('B9 works out the year the first of you stops working. You can try another year here, but Apply never changes that year in your plan.')
  })

  it('no side of its own where the answer is not read with the style, or the plan holds none', () => {
    for (const a of [STYLED_ENTERED.dateFailed.answer, STYLED_ENTERED.essentials.answer, UNSTYLED.working]) expect(headlineSideFor(a)).toBeUndefined()
    // Where the style's year is the table's (one date both ways), the table's rows are the side's, under its words.
    expect(headlineSideFor(STYLED_WORKING.sameAlike.answer)?.ownRun).toBe(false)
  })

  it('Goals: one price where both stop in one year; none on a plan with no style; with no date the sentence, no year and no dated line', () => {
    const goalsOf = (answer: ModelAnswer) => {
      const draft = draftOf(answer)
      const v = blueprintView({ draft, tab: 'goals', readOnly: false, agedBalancesYear: undefined, answer, refiguring: false, anchor: planClockAnchor(2026, 2026) })
      if (v.body.kind !== 'goals') throw new Error('[test setup] not Goals')
      return v.body
    }
    const tiles = (b: ReturnType<typeof goalsOf>) => [...b.groups.flatMap((g) => g.tiles), ...(b.after?.groups.flatMap((g) => g.tiles) ?? [])].filter((t) => t.id.startsWith('retirement-'))
    const walked = goalsOf(STYLED_WORKING.sooner.answer)
    expect(tiles(walked).map((t) => t.price ?? null)).toEqual([`${PRICE} Stopping in 2033 without Guardrails: about 8 of 10 futures.`, null])
    expect(walked.groups.find((g) => g.label === '2033')?.tiles.filter((t) => t.id.startsWith('retirement-'))).toHaveLength(2)
    // The budget lines start from 2033: the first line's tile sits in 2033 or later, never before.
    const lineYears = walked.groups.filter((g) => g.tiles.some((t) => t.id.startsWith('bp-line-'))).map((g) => Number(g.label))
    expect(Math.min(...lineYears)).toBe(2033)
    expect(tiles(goalsOf(UNSTYLED.working)).every((t) => t.price === undefined), 'no style, no price').toBe(true)
    const short = goalsOf(STYLED_WORKING.neither.answer)
    const LEAD = 'B9 found no date through 2036, with your Guardrails or without it.'
    expect(tiles(short).every((t) => t.price === undefined)).toBe(true)
    expect(short.groups.some((g) => g.tiles.some((t) => t.value === LEAD)), 'no year for a working person’s stop').toBe(false)
    expect(short.after?.groups.some((g) => g.tiles.some((t) => t.value === LEAD)), 'the sentence, after work stops').toBe(true)
    expect(short.groups.some((g) => g.tiles.some((t) => t.id.startsWith('bp-line-'))), 'no dated line').toBe(false)
  })

  it('Snapshot’s dials and Health Care off the style’s lane: the year named, and no essentials-only note where the lane spends the full budget (`datemixed` at a 4% start)', () => {
    const answer = STYLED_WORKING.onlyWithEssentials.answer
    const lane = styleLaneFor(answer as Extract<ModelAnswer, { kind: 'date' }>, 'headline')!
    const rows = rowsOf(lane.views.steady)
    expect(lane.meta.track, 'the style’s date is on the full budget').toBe('full')
    const stats = snapshotView({
      snapshot: { draft: draftOf(answer), answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false },
      wallCalendarYear: 2026,
      readOnly: false,
      onRetry: () => {},
      steady: { kind: 'lane', rows, meta: lane.meta },
      recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, todayEpochDay: 20_454 },
      timeAxis: 'ages',
    }).stats
    if (stats.kind !== 'figures') throw new Error('[test setup] no figures')
    expect([stats.rate.label, stats.tax.label]).toEqual([slots.snapshotStatRateYearLabel({ year: 2034 }, 'Guardrails'), slots.snapshotStatTaxYearLabel({ year: 2034 }, 'Guardrails')])
    expect(stats.trackNote, 'no essentials-only note').toBeUndefined()
    const health = healthCareView({
      answer: { kind: 'date', draft: draftOf(answer), atDate: undefined, typed: false, provisional: false },
      steady: { kind: 'lane', rows, meta: lane.meta, updating: false, rule: 'Guardrails', price: null },
      todayEpochDay: 20_454,
      sincePlanBuilt: 0,
      refiguring: false,
      timeAxis: 'ages',
      estimate: [],
      conversionCounter: { kind: 'none' },
      ruleClause: 'A PAGE LINE',
    })
    if (health.kind !== 'charts') throw new Error('[test setup] no charts')
    expect(health.footnotes).toContain('On this page, you stop working in 2034, which is your date with Guardrails.')
    expect(health.footnotes.join(' ')).not.toMatch(/Essential lines|essentials-only|A PAGE LINE/)
  })

  it('a typed 6% start (`dateborder`): the tax dial off the style’s lane is the style’s own, not the one as entered', () => {
    const answer = STYLED_WORKING.noneWith.answer
    const lane = styleLaneFor(answer as Extract<ModelAnswer, { kind: 'date' }>, 'headline')!
    const snap = (steady: Parameters<typeof snapshotView>[0]['steady']) =>
      snapshotView({
        snapshot: { draft: draftOf(answer), answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false },
        wallCalendarYear: 2026,
        readOnly: false,
        onRetry: () => {},
        steady,
        recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, todayEpochDay: 20_454 },
        timeAxis: 'ages',
      }).stats
    const styled = snap({ kind: 'lane', rows: rowsOf(lane.views.steady), meta: lane.meta })
    // The plan as entered at the same year, the rows the lane would be without the style.
    const table = sideOf(answer)
    const entered = snap({ kind: 'rows', rows: table.rows, meta: table.meta })
    if (styled.kind !== 'figures' || entered.kind !== 'figures') throw new Error('[test setup] no figures')
    expect(styled.tax.value).not.toBe(entered.tax.value)
    // W14 of the U11 cold read: the two figures differ, so the labels do too; the style's names whose rows it reads.
    expect(styled.tax.label).toBe('Total income tax in the years after you stop working, if you stop in 2036 with your Guardrails, in the steady market')
    expect(entered.tax.label).toBe('Total income tax in the years after you stop working, if you stop in 2036, in the steady market')
  })
})

const stopAt = (d: ScenarioDraft, i: number, plannedStop: PlannedStop): ScenarioDraft => ({ ...d, people: d.people.map((p: PersonDraft, j) => (j === i ? { ...p, plannedStop } : p)) as unknown as ScenarioDraft['people'] })
/** A household that entered its stops, under a recorded answer's odds: the words and the rows are its own. */
const typedOn = (d: ScenarioDraft, recorded: ModelAnswer = UNSTYLED.working): ModelAnswer => ({ ...atTypedStop(recorded, typedStopsFor(d)!.firstStop), draft: d }) as ModelAnswer
/** …holding Guardrails, with the figure a plan with no lines needs for it. */
const withStyle = (d: ScenarioDraft): ScenarioDraft => ({ ...d, spendingStyle: DEV_SEEDS.dateguardrails.spendingStyle, ...(d.budget === undefined ? { holdFigureReal: 40_000 } : {}) }) as ScenarioDraft

/** Every string a view holds, with where it stands. A plan whose stops are typed names no date anywhere. */
const datesIn = (view: unknown, where = ''): string[] =>
  typeof view === 'string'
    ? /\bdates?\b.|\btries\b|B9 found/i.test(view) ? [`${where}: ${view}`] : []
    : view !== null && typeof view === 'object' ? Object.entries(view).flatMap(([k, v]) => datesIn(v, `${where}.${k}`)) : []

describe('stops they typed: every page names that year as the one they plan, and no page names a date', () => {
  const PLAIN = UNSTYLED.working
  it.each([['with a style', STYLED_WORKING.sooner.answer], ['with none', PLAIN]])('%s', (_name, recorded) => {
    const p = pages(atTypedStop(recorded, 3))
    expect(datesIn(p)).toEqual([])
    expect(p.cashFlows).toContain('In this table, you stop working in 2029, as you plan.')
    expect(p.file).toContain('In this table, you stop working in 2029, as you plan.')
    expect(p.maps).toContain('In these figures, you stop working in 2029, as you plan.')
    expect(p.claims).toContain('In all these figures, you stop working in 2029, as you plan.')
    expect(p.health).toContain('On this page, you stop working in 2029, as you plan.')
    expect(p.stress).toEqual(['Every bar shows your odds if you stop in 2029, the year your answer uses.'])
  })

  it('beside a what-if that sets another year, each side says its own', () => {
    const answer = atTypedStop(PLAIN, 3)
    const v = cashFlows(planOf(answer), { pick: 'paired', other: ready(whatIfOf(answer, [{ kind: 'stop-year', calendarYear: 2031 }])), otherName: 'New what-if' })
    expect(v.lines.filter((l) => l.includes('you stop working in'))).toEqual(['Your plan: you stop working in 2029, as you plan.', 'New what-if: you stop working in 2031, the year this what-if sets.'])
  })

  it('the style’s year is the typed one, so the plan needs no second side at a year the style picked', () => {
    const answer = atTypedStop(STYLED_WORKING.sooner.answer, 3)
    expect(headlineSideFor(answer)).toBeUndefined()
    if (answer.kind !== 'date') throw new Error('[test setup] a still-working answer')
    expect(styleLaneFor(answer, 'headline')!.meta).toMatchObject({ stopYear: 2029, route: 'typed', yearFromStyle: false })
    expect(planOf(answer).meta.enteredStop).toBeUndefined()
  })
})

describe('a year worked in part is no year with no one working', () => {
  /** What the run itself charges in income tax from `from` through `through`, the tax on pay with it. */
  const taxed = ({ rows, meta }: Drawn, from: number, through: number): number =>
    rows.filter((r) => !r.ranOut && meta.startCalendarYear + r.t >= from && meta.startCalendarYear + r.t <= through).reduce((s, r) => s + r.taxPaid + (r.workingYear?.taxOnOutsideIncome ?? 0), 0)

  it.each([[7, 'July'], [12, 'December']])('month %i: two stops a year apart, and the income tax says what the two runs’ own rows say', (month) => {
    const both = [0, 1].reduce<ScenarioDraft>((d, i) => stopAt(d, i, { year: 2031, month }), DEV_SEEDS.dateborder)
    const answer = typedOn(both)
    const [plan, whatIf] = [planOf(answer), whatIfOf(answer, [{ kind: 'stop-year', calendarYear: 2032 }])]
    expect(whatIf.rows[6]!.workingYear?.taxOnOutsideIncome, '[test setup] 2032 has pay, and tax on it').toBeGreaterThan(5_000)
    const v = comparisons(tabs(answer, plan, whatIf), 'tax')
    if (v.kind !== 'pair') throw new Error(`[test setup] ${v.kind}`)
    const [, from, through] = /^From (\d{4}) through (\d{4}), /.exec(v.metric)!.map(Number)
    const more = taxed(whatIf, from!, through!) - taxed(plan, from!, through!)
    const said = formatDeltaDollar(Math.abs(more)) === '0' ? 'pay about the same income tax' : `pays about $${formatDeltaDollar(Math.abs(more))} ${more > 0 ? 'more' : 'less'} income tax`
    expect(v.metric).toContain(said)
    // Both work in 2031, and in 2032 one does: that year alone is left out, and said.
    expect(from).toBe(2033)
    expect(v.notes).toContain('The total starts after 2032, when you still work in new what-if but not in your plan.')
  })

  it('a December stop: every total, rate and share starts the year after it, and the pages still name the year work stops', () => {
    const december = stopAt(DEV_SEEDS.stopsone, 0, { year: 2027, month: 12 })
    const answer = typedOn(december)
    const plan = planOf(answer)
    const details = retirementDetailsView({ ...tabs(answer, plan), chart: 'rate:compared' })
    if (details.kind !== 'years') throw new Error(`[test setup] ${details.kind}`)
    expect(details.sources[0]!.points[0]!.year).toBe(2028)
    expect(notesOf(comparisons(tabs(answer, plan), 'tax'))).toContain('The chart starts in your first year with no one working.')
    const p = pages(answer)
    expect(p.cashFlows).toContain('In this table, you stop working in 2027, as you plan.')
    expect(p.health).toContain('On this page, you stop working in 2027, as you plan.')
  })

  it('a stop partway through the plan’s first year: that year has pay, so Savings shows it and the note about pay stays', () => {
    const answer = typedOn(stopAt(DEV_SEEDS.stopsone, 0, { year: 2026, month: 7 }))
    const v = savingsView({ ...tabs(answer, planOf(answer)), chart: 'left-over:compared', working: true })
    if (!('sources' in v)) throw new Error(`[test setup] ${v.kind}`)
    expect(v.sources.flatMap((s) => s.points).every((point) => point.year === 2026)).toBe(true)
    const HELD = 'Before full retirement age, Social Security can hold back some or all of your benefit while you work.'
    expect(pages(answer).claims.some((l) => l.startsWith(HELD))).toBe(true)
    expect(pages(typedOn(stopAt(DEV_SEEDS.stopsone, 0, { year: 2026, month: 1 }))).claims.some((l) => l.startsWith(HELD)), 'nobody works in it').toBe(false)
  })
})

describe('a stop from before the plan’s first year: no page says work stops in that first year, or that it is as planned', () => {
  const ONE = stopAt(DEV_SEEDS.stopsone, 0, { year: 2025, month: 7 })
  const COUPLE = stopAt(DEV_SEEDS.stopscouple, 0, { year: 2024, month: 5 })
  const THIS_YEAR = stopAt(COUPLE, 1, { year: 2026, month: 7 })
  it.each<[string, ScenarioDraft, string, string, string]>([
    ['one worker', ONE, 'you have already stopped working.', 'if you’d stopped in 2025', ''],
    ['a couple, the other still to stop', COUPLE, 'the first of you has already stopped working. Sam will stop in 2034.', 'if you’d stopped in 2024', ', with Sam stopping in 2034'],
    ['a couple, the other partway through the first year', THIS_YEAR, 'the first of you has already stopped working. Sam will stop in 2026.', 'if you’d stopped in 2024', ', with Sam stopping in 2026'],
  ])('%s', (_what, d, said, caption, dial) => {
    for (const styled of [false, true]) {
      const draft = styled ? withStyle(d) : d
      const answer = typedOn(draft, styled ? STYLED_WORKING.sooner.answer : UNSTYLED.working)
      const p = pages(answer)
      expect(p.cashFlows).toContain(`In this table, ${said}`)
      expect(p.file).toContain(said)
      expect(p.maps).toContain(`In these figures, ${said}`)
      expect(p.claims).toContain(`In all these figures, ${said}`)
      expect(p.health).toContain(`On this page, ${said}`)
      expect(p.stress).toEqual([`Every bar shows your odds ${caption}.`])
      expect(JSON.stringify(p)).not.toMatch(/as you plan|stops? working in 2026/)
      if (!styled) continue
      const lane = tableRunFor(answer)
      if (lane.kind !== 'run' || lane.rule === undefined) throw new Error('[test setup] no lane')
      const { rule } = lane
      const rows = rowsOf(rule.views.steady)
      const stats = snapshotView({
        snapshot: { draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false },
        wallCalendarYear: 2026,
        readOnly: false,
        onRetry: () => {},
        steady: { kind: 'lane', rows, meta: rule.meta },
        recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, todayEpochDay: 20_454 },
        timeAxis: 'ages',
      }).stats
      if (stats.kind !== 'figures') throw new Error('[test setup] no figures')
      expect(stats.rate.label).toBe(`Withdrawal rate in your first year with no one working${dial}${dial === '' ? ', with' : ' and'} your Guardrails, in the steady market`)
    }
  })

  it('beside a what-if that moves only the other one’s stop, and one that moves the passed stop', () => {
    const answer = typedOn(COUPLE)
    const paired = (bundle: readonly WhatIfLeverV6[]) => cashFlows(planOf(answer), { pick: 'paired', other: ready(whatIfOf(answer, bundle)), otherName: 'New what-if' }).lines.filter((l) => /^(Your plan|New what-if): /.test(l))
    const longer: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 1, years: 10, coversBoth: true } } }
    expect(paired([longer])).toEqual(['Your plan: the first of you has already stopped working. Sam will stop in 2034.', 'New what-if: the first of you has already stopped working. Sam will stop in 2036.'])
    const alone = typedOn(ONE)
    const rough = cashFlows(planOf(alone), { pick: 'paired', other: ready(whatIfOf(alone, [{ kind: 'stop-year', calendarYear: 2029 }])), otherName: 'New what-if', future: 'rough' }).lines.join(' ')
    expect(rough).toContain('Your plan: you have already stopped working. New what-if: you stop working in 2029 (history’s 1969), and the drop comes after that.')
    expect(paired([{ kind: 'stop-year', calendarYear: 2028 }])).toEqual(['Your plan: the first of you has already stopped working. Sam will stop in 2034.', 'New what-if: the first of you stops working in 2028, the year this what-if sets. Sam will stop in 2036.'])
  })
})
