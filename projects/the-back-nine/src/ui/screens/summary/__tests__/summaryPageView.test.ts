import { describe, expect, it } from 'vitest'
import { planForOne } from '@intake/planForOne'
import { isDateRoute } from '@intake/intakeMap'
import { answerOwed } from '@intake/missingFacts'
import { simulate } from '@engine/simulate'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEDUCTING_WORKING } from '../../../__tests__/deductingPlans'
import { copy } from '../../../copy'
import { DEV_SEEDS, resolveDevSeed } from '../../../devSeeds'
import { STYLED_RETIRED, STYLED_WORKING, UNSTYLED } from '../../../__tests__/styledAnswers'
import { tableRunFor } from '../../../workbench/tableRun'
import { cashFlowsView, type RunRows } from '../../retirement/cashFlowsView'
import { snapshotView } from '../../dashboard/snapshotView'
import { summaryGate, summaryPageView, type SummaryPageInput, type SummaryPageView } from '../summaryPageView'
import { paperWords } from '../paperWords'

/**
 * Summary, the page he prints: every part is its own page's words and figures, only a finished answer prints, and no
 * sentence on it points at a button or a page.
 */

type Answered = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
const answered = (a: ModelAnswer): Answered => {
  if (a.kind !== 'headline' && a.kind !== 'date') throw new Error('[test setup] an answer')
  return a
}
const snapshotOf = (answer: ModelAnswer, draft?: ScenarioDraft): MemoryModelSnapshot => ({
  draft: draft ?? answered(answer).draft,
  answer,
  solve: { kind: 'idle' },
  spend: { kind: 'idle' },
  refiguring: false,
  runningInWorker: false,
})

/** The steady rows for an answer, run as the shell's lane runs them. */
function yearsOf(answer: ModelAnswer): Extract<RunRows, { kind: 'ready' }> {
  const run = tableRunFor(answer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('[test setup] a run')
  const { params, seed, options } = run.views.steady.request
  const r = simulate(params, seed, options)
  if (r.indeterminate || r.infeasible || r.distribution.ledgerRows === undefined) throw new Error('[test setup] no rows')
  return { kind: 'ready', rows: r.distribution.ledgerRows, after: r.distribution.ledgerAfterRunOut ?? null, meta: run.meta, updating: false, answerKey: run.key }
}

const RETIRED = answered(STYLED_RETIRED.higher.answer)
const WORKING = answered(STYLED_WORKING.sooner.answer)
const PLAIN = answered(UNSTYLED.retired)
const ROUGH = { start: 1966, end: 1995, years: 30, dropStart: 1973 }

const inputFor = (answer: Answered, years = yearsOf(answer), draft: ScenarioDraft = answer.draft): SummaryPageInput => ({
  snapshot: snapshotOf(answer, draft),
  wallCalendarYear: draft.startCalendarYear,
  todayEpochDay: 20_800,
  agedBalancesYear: undefined,
  staleLines: [],
  years,
  steady: { kind: 'rows', rows: years.rows, meta: years.meta },
  committedRows: null,
  roughYears: ROUGH,
})
const pageOf = (input: SummaryPageInput): SummaryPageView => {
  const v = summaryPageView(input)
  if (v === null) throw new Error('[test setup] a page')
  return v
}
const cardText = (c: SummaryPageView['assumes'][number]): string[] => [c.name, ...c.rows.flatMap((r) => [r.label, r.value]), ...c.values, ...c.notes]
const wordsOf = (v: SummaryPageView): string[] => [
  ...v.standing,
  ...v.answer.lead,
  ...v.answer.notes,
  ...v.entered.flatMap((g) => [...g.cards.flatMap(cardText), ...g.lines]),
  ...v.strategy.flatMap(cardText),
  ...v.years.above,
  ...v.years.yearNotes,
  ...v.years.footnotes,
  ...v.assumes.flatMap(cardText),
  ...v.estimate,
]

describe('only a finished answer prints', () => {
  const years = yearsOf(PLAIN)
  const gate = (over: Partial<MemoryModelSnapshot>, rows: RunRows = years) => summaryGate({ ...snapshotOf(PLAIN), ...over }, rows, PLAIN.draft.startCalendarYear, false)

  it('a finished one is ready', () => expect(gate({})).toEqual({ ready: true }))

  it.each([
    ['being worked out again', { refiguring: true }, years, 'Updating your answer for your latest change.'],
    ['worked out for the first time', { answer: { kind: 'pending' } as ModelAnswer }, years, 'Working out your answer…'],
    ['an early answer', { answer: { ...PLAIN, tier: 'provisional' } as ModelAnswer }, years, 'An early answer: B9 is still checking it'],
    ['its years still running', {}, { kind: 'loading' } as RunRows, 'Working out your plan year by year…'],
    ['its years from before the latest change', {}, { ...years, updating: true }, 'Updating: these rows are from before your latest change.'],
  ])('%s: off, and it says why', (_, over, rows, words) => expect(gate(over, rows)).toEqual({ ready: false, words }))

  it('a fact still owed: off, and it names the fact', () => {
    const { retirementState: _s, ...rest } = PLAIN.draft
    const owes = { ...rest, enteredAccounts: rest.enteredAccounts.map(({ valueToday: _v, ...a }) => a) } as ScenarioDraft
    const g = gate({ draft: owes })
    expect(g.ready).toBe(false)
    expect(!g.ready && g.missing?.lead, 'never the old count').toBe(!g.ready && g.words)
  })
})

describe('paper says what the screens say', () => {
  it('the count, the style’s price beside it and the table’s own scope', () => {
    const input = inputFor(RETIRED)
    const page = pageOf(input)
    expect(page.answer.ring).toMatchObject({ arc: 9, centre: '9 of 10', caption: 'On track' })
    expect(page.answer.notes[0], 'what the count is of').toBe('The ring counts the futures your money lasts in. On track is 9 of 10 or better.')
    expect(page.answer.notes).toContain('With your Guardrails, your money lasts in 9 of 10 futures. Without it, 7 of 10.')
    expect(page.answer.notes.some((n) => n.startsWith('The cost is less spending: the middle future spends 85% of your plan'))).toBe(true)
    expect(page.years.above).toContain('This table uses spending as entered, without Guardrails.')
  })

  it('still working: Snapshot’s date and its price come first, and the table names its own stop year', () => {
    const input = inputFor(WORKING)
    const page = pageOf(input)
    const { ring } = snapshotView({ ...input, readOnly: true, onRetry: () => {}, timeAxis: 'ages', recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, todayEpochDay: 20_800 } })
    if (ring.view.kind !== 'reading') throw new Error('[test setup]')
    expect(page.answer.lead.slice(0, 2)).toEqual([ring.view.lead, ring.price!.words])
    expect(page.years.above.join(' ')).toContain('In this table, you stop working in 2035, the date without your Guardrails.')
  })

  it('each cell is the cell Cash Flows prints, and the year-end figure is its Invested assets’ closing balance', () => {
    const input = inputFor(PLAIN)
    const page = pageOf(input)
    const shown = (tab: 'summary' | 'invested') => {
      const v = cashFlowsView({
        tab, drill: null, maps: { t: null, choice: 'flow' }, readOnly: true, accounts: 'end', future: 'steady', pick: 'plan',
        offers: { working: null, kept: [], recommended: false, paired: null }, plan: input.years, roughYears: ROUGH, wallCalendarYear: input.wallCalendarYear, stateClause: null, planPrice: null,
      })
      if (v.body.kind !== 'table') throw new Error('[test setup]')
      return new Map(v.body.rows.map((r) => [r.key, r.cells]))
    }
    const [summary, invested] = [shown('summary'), shown('invested')]
    expect(page.years.columns.map((c) => c.id)).toEqual(['year', 'age', 'total-in', 'total-out', 'not-kept', 'end-total'])
    expect(page.years.rows.length).toBe(input.years.kind === 'ready' ? input.years.rows.length : -1)
    for (const r of page.years.rows) {
      for (const id of ['year', 'age', 'total-in', 'total-out', 'not-kept']) expect(r.cells[id]!.text, `${r.key} ${id}`).toBe(summary.get(r.key)![id]!.text)
      expect(r.cells['end-total']!.text, `${r.key} end`).toBe(invested.get(r.key)!['end-total']!.text)
    }
  })

  it('his own Social Security cut comes first in what B9 assumes, then the rates; with none, the rates', () => {
    expect(pageOf(inputFor(PLAIN)).assumes[0]!.id).toBe('market')
    const cut = { ...PLAIN, draft: { ...PLAIN.draft, socialSecurityCutPct: 20 } } as Answered
    const page = pageOf(inputFor(cut, yearsOf(PLAIN)))
    expect(page.assumes.slice(0, 2).map((c) => c.id)).toEqual(['social-security-cut', 'market'])
    expect(page.assumes[0]!.values).toEqual(['20% less'])
    expect(page.answer.notes).toContain('Your plan counts 20% less than the Social Security benefits you entered.')
  })

  it('the day his balances are from: one day, or the first and the last, and nothing where none carries a day', () => {
    const [first] = PLAIN.draft.enteredAccounts
    const dated = (...days: (number | undefined)[]) =>
      pageOf(inputFor(PLAIN, yearsOf(PLAIN), { ...PLAIN.draft, enteredAccounts: days.map((balanceAsOf) => ({ ...first!, ...(balanceAsOf === undefined ? {} : { balanceAsOf }) })) } as ScenarioDraft)).balances
    expect(dated(undefined)).toBeNull()
    expect(dated(20_807, 20_807)).toBe('Balances entered December 20, 2026')
    expect(dated(20_807, 20_788)).toBe('Balances entered from December 1, 2026 to December 20, 2026')
  })
})

describe('what the fresh reader found missing', () => {
  const seedPage = (key: string, over: Partial<ScenarioDraft> = {}): SummaryPageView => pageOf(inputFor({ ...PLAIN, draft: { ...resolveDevSeed(key)!, ...over } } as Answered))

  it('a blank birth month’s overstated first year of Social Security', () => {
    expect(seedPage('retired').years.yearNotes.join(' ')).toMatch(/B9 counts a full first year of Social Security until you add .+ birth month\./)
  })

  it('a home sale’s money in both totals, and an inherited IRA’s money that only moved', () => {
    const sale = seedPage('homesale')
    expect(sale.years.footnotes).toContain('Both totals count one-time money in the year it comes.')
    expect(sale.years.footnotes.some((n) => n.startsWith('B9 counts money kept from a home sale as you entered it'))).toBe(true)
    expect(seedPage('inherited').years.yearNotes.some((n) => /drawn from .+ B9 moved it to Taxable\./.test(n))).toBe(true)
  })

  it('a home sale ahead once, under Income; and what it pays off comes before the line that none of what is left pays bills', () => {
    const seed = resolveDevSeed('homesale')!
    const sale = seed.oneTimeInflows!.find((i) => i.kind === 'homeSale')!
    const start = seed.startCalendarYear
    const loan = { id: 'l', name: 'Mortgage', owner: 'both' as const, balance: 200_000, balanceYear: start, balanceMonth: 1, interestRate: 0.05, monthlyPayment: 1_500, payoffYear: sale.year }
    const page = seedPage('homesale', { loans: [loan] })
    const listed = page.entered.filter((g) => g.cards.some((c) => c.name.includes(sale.name))).map((g) => g.id)
    expect(listed).toEqual(['profile-income'])
    const notes = page.years.footnotes
    const pays = notes.indexOf('Your home sale first pays what you owe on “Mortgage”. Both totals leave that part out.')
    const kept = notes.findIndex((n) => n.startsWith('B9 counts money kept from a home sale as you entered it'))
    expect(notes[pays], notes.join(' | ')).toBeDefined()
    expect(kept).toBeGreaterThan(pays)
  })

  it('no note on a column the paper does not draw, where the money runs out', () => {
    expect(seedPage('failing').years.footnotes.join(' ')).not.toContain('Spending is what the year paid')
  })

  it('what a thing he named is', () => {
    const [stream] = resolveDevSeed('surplus')!.incomeStreams.length > 0 ? resolveDevSeed('surplus')!.incomeStreams : Object.keys(DEV_SEEDS).flatMap((k) => resolveDevSeed(k)!.incomeStreams)
    const page = seedPage('retired', { incomeStreams: [{ ...stream!, type: 'pension', name: 'State of PA' } as ScenarioDraft['incomeStreams'][number]] })
    const names = page.entered.flatMap((g) => g.cards.map((c) => c.name))
    expect(names.some((n) => n.includes('State of PA') && n.includes('Pension')), names.join(', ')).toBe(true)
  })

  it('the plan’s own spending style, never the other, and none of B9’s test plans', () => {
    const assumes = pageOf(inputFor(RETIRED)).assumes
    expect(assumes.map((c) => c.id)).toContain('spending-rule-guardrails')
    expect(assumes.map((c) => c.id)).not.toContain('spending-rule-floor-ceiling')
    expect(assumes.flatMap((c) => c.notes).join(' ')).not.toContain('The other way, measured')
    const other = pageOf(inputFor(answered(STYLED_RETIRED.higherFloorCeiling.answer))).assumes.map((c) => c.id)
    expect(other.filter((id) => id.startsWith('spending-rule-'))).toEqual(['spending-rule-floor-ceiling'])
  })
})

describe('no sentence on paper points at a screen', () => {
  /** What a sentence that sends him somewhere is made of. */
  const POINTS = / → |\b(this|the) (card|row|drawer|box|button|tab)\b|\b(press|click|tap|open it|on this page|delete it here)\b|Action items|\bon (Probability|Settings|Snapshot|Balance Sheet|Tax Estimate|Analysis)\b|(Probability|Assumptions|Details|Settings|Health Care|Cash Flows|Balance Sheet|Analysis) (shows?|says?|lists?|has|counts?)\b/i
  /** An instruction: paper has nothing to press or type in. */
  const TELLS = /(^|[.!?] )(Enter|Add|Choose|Change|Open|See|Answer|Confirm|Update|Delete|Go to) /
  /** True on paper as it stands: this page is the page it speaks of. */
  const HERE = /^Every (other )?figure on this page uses spending as entered, without /

  it('on every dev household, whatever it entered', () => {
    // Each on its own years: its year notes and its table's notes are the household's, not a stand-in's.
    const found = Object.keys(DEV_SEEDS).flatMap((key) => {
      const typed = resolveDevSeed(key)!
      const draft = planForOne(typed)
      // One that owes a fact never prints.
      if (answerOwed(draft)) return []
      const own = { ...(isDateRoute(draft) ? WORKING : PLAIN), draft } as Answered
      const page = pageOf({ ...inputFor(own), typed })
      return wordsOf(page).filter((w) => (POINTS.test(w) || TELLS.test(w)) && !HERE.test(w)).map((w) => `${key}: ${w}`)
    })
    expect(found).toEqual([])
  })

  /** What no sentence for the one who is left says (`passedWords.test.tsx` has the pages). */
  const TWO = /\b(both|each|one|either|neither|first|second|last|other|two) of you\b|you both|\bon your own\b|everyone still|your spouse|widow|survivor(?! benefit)|deceased|\bdead\b/i

  it.each([0, 1] as const)('on every dev household with person %s passed, and none speaks to two people', (late) => {
    const found = Object.keys(DEV_SEEDS).flatMap((key) => {
      const typed: ScenarioDraft = { ...resolveDevSeed(key)!, passed: { personIndex: late, year: 2026, started: true } }
      if (answerOwed(typed)) return []
      const plan = planForOne(typed)
      const own = { ...(isDateRoute(plan) ? WORKING : PLAIN), draft: plan } as Answered
      const page = pageOf({ ...inputFor(own), typed })
      expect(page.names, key).toBe(typed.people[1 - late]!.name?.trim() || null)
      expect(page.entered[0]!.cards[late]!.name, key).toContain('(Passed in 2026)')
      return wordsOf(page).filter((w) => ((POINTS.test(w) || TELLS.test(w)) && !HERE.test(w)) || TWO.test(w)).map((w) => `${key}: ${w}`)
    })
    expect([...new Set(found.map((f) => f.replace(/^\w+: /, '')))]).toEqual([])
  })

  it('on the plans read with a spending style', () => {
    const found = [RETIRED, WORKING].flatMap((a) => wordsOf(pageOf(inputFor(a)))).filter((w) => (POINTS.test(w) || TELLS.test(w)) && !HERE.test(w))
    expect(found).toEqual([])
  })

  // No dev household has any of these. The two readings of the premiums: the part from pay entered, and asked for.
  it.each([['entered', [6_000, 3_600] as const], ['asked for', undefined]])('on a plan with heirs, a later deposit, past months and premiums from pay (%s), whose facts all print', (_, pretax) => {
    const w = DEDUCTING_WORKING.workingYearCost!
    if (w.kind !== 'confirmed') throw new Error('[test setup] a yes')
    const draft: ScenarioDraft = {
      ...DEDUCTING_WORKING,
      enteredAccounts: DEDUCTING_WORKING.enteredAccounts.map((a, i) => (i === 0 ? { ...a, depositSteps: [{ fromYear: 2029, annualContribution: 12_000, employerMatchAnnual: 5_000 }] } : a)),
      workingYearCost: { kind: 'entered', amountReal: w.quotedReal, entryPeriod: 'year', stateTaxReading: w.stateTaxReading, premiumsReal: 9_600, ...(pretax === undefined ? {} : { pretaxPremiumsByPerson: pretax }) },
      heirs: [{ id: 'h1', name: 'Riley', sharePercent: 60 }, { id: 'h2', sharePercent: 40 }],
      pastSpending: { categories: [{ n: 1, name: 'Groceries' }], months: [{ month: '2026-11', finished: true, spent: [[1, 900]] }] },
    }
    const page = pageOf(inputFor({ ...WORKING, draft }))
    const card = (group: string, id: string) => page.entered.find((g) => g.id === group)!.cards.find((c) => c.id === id)!
    expect(card('profile-family', 'heirs').rows).toEqual([{ label: 'Riley', value: '60%' }, { label: 'Heir 2', value: '40%' }])
    expect(card('profile-savings', 'account-0').rows).toContainEqual({ label: 'From 2029', value: '$12,000, match $5,000' })
    const working = page.assumes.find((c) => c.id === 'working-year-tax')!.notes.join(' ')
    expect(working).toContain(pretax === undefined ? 'B9 taxes that money anyway. Then your tax looks a little high' : 'B9 takes no income tax or payroll tax on the health premiums you entered as taken before tax.')
    expect(wordsOf(page).filter((x) => (POINTS.test(x) || TELLS.test(x)) && !HERE.test(x))).toEqual([])
  })

  it('on a plan with his own rates, a policy and set withdrawals: whose rates the count uses, what he set, and one note for the money that moved', () => {
    const base = DEV_SEEDS.retired
    const [ira] = base.enteredAccounts
    const policy = { amount: 500_000, ends: 'never', paysOther: true } as const
    const first = base.startCalendarYear + 1
    const draft: ScenarioDraft = {
      ...base,
      ownRates: { stockPct: 7, inflationPct: 4 },
      enteredAccounts: [ira!, { ...ira!, id: 'roth', kind: 'roth-ira', valueToday: 10_000 }],
      lifeInsuranceByPerson: [policy, policy],
      setWithdrawals: [
        { pot: 'pretax', personIndex: 0, amountReal: 110_000, firstYear: first, years: 3 },
        { pot: 'roth', amountReal: 30_000, firstYear: first + 4, years: 1 },
      ],
    }
    const page = pageOf(inputFor({ ...PLAIN, draft } as Answered))
    expect(page.answer.notes).toContain('Your answer uses your own figures for stock growth and inflation, not B9’s.')
    const order = page.strategy.flatMap(cardText).join(' ')
    expect(order).toContain(`$110,000 a year from Alex’s pre-tax accounts, from ${first} to ${first + 2}`)
    expect(order).toContain(copy.cashFlowsSetNote)
    // The table's note says once that neither total counts the money that moved, less its sentence on a column paper doesn't draw;
    // each year's size of it stays on the screen.
    expect(page.years.footnotes).toContain(paperWords(copy.movedPretaxTotalsNote))
    expect(paperWords(copy.movedPretaxTotalsNote)).toMatch(/Neither total counts that money\.$/)
    expect(page.years.yearNotes.join(' ')).not.toContain('of the money drawn from pre-tax')
    expect(page.years.yearNotes.join(' ')).toContain('You set $30,000 from your Roth accounts.')
    expect(page.years.above).toContain(copy.displayTodaysDollarsLine)
    expect(wordsOf(page).filter((x) => (POINTS.test(x) || TELLS.test(x)) && !HERE.test(x))).toEqual([])
  })

  it('a fact keeps its sentence when its press goes', () => {
    expect(paperWords('Your account balances are from 2025. If they already hold this money, B9 counts it twice until you delete it here.')).toBe('Your account balances are from 2025. If they already hold this money, B9 counts it twice.')
    expect(paperWords('If this sale has already closed, open it and say so. B9 then counts its money once.')).toBe('If this sale has already closed, B9 counts its money twice.')
    expect(paperWords('B9 does not count your giving yet. Once your expenses or purchases include it, choose Yes on this card.')).toBe('B9 does not count your giving yet.')
    expect(paperWords('If you save income left over in years with no one working, say so under Profile → Income.')).toBeNull()
    expect(paperWords('None entered. Estate → Flowchart shows what each one gets. Your answer doesn’t need them.')).toBe('None entered. Your answer doesn’t need them.')
    expect(paperWords('Then your tax looks a little high. Enter the part of the premiums taken before tax in “Expenses while you work”, and B9 stops taxing it.')).toBe('Then your tax looks a little high.')
  })
})
