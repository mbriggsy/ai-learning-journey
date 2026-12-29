/**
 * The recommendation's words with someone still working (the working couple's plan, commit 7). Every figure is the middle
 * future's off `oddsTrade`, never the arms' averages, and every sentence is typed out. The app prints these figures to two
 * digits, so $411,000 reads ~$410,000.
 */
import { describe, expect, it } from 'vitest'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import type { SolveArm, SolveRecommendation } from '@engine/solver/solve'
import { NEVER_DEPLETED } from '@shared/model'
import { copy } from '../../../copy'
import { recommendationView, type RecommendedView } from '../../../recommendationView'
import { STYLED_RETIRED, STYLED_WORKING } from '../../../__tests__/styledAnswers'
import { headlineExtras, hostReadingFor, type WhatIfSlotView } from '../../../workbench/whatIfRun'
import { pickBelowPlan, pickBesidePlan } from '../../retirement/trayView'
import { planClockAnchor } from '../../../bandAnnotations'
import { askFor, heroWords, rankedList, strategiesView, styledCounts, type StrategiesInput } from '../strategiesView'
import { taxRunsGate } from '../taxRunsView'
import { strategyStopLines } from '../../../workingPickLines'
import { answerKey } from '../../../workbench/tableRun'
import { armFor, committed, demotedGrade, grade, leaveMoreRec, payLessRec, workingRec } from './fixtures'

const viewOf = (p: SolveRecommendation): RecommendedView => {
  const v = recommendationView(committed(p), { healthcarePriced: true, planClock: planClockAnchor(2026, 2026) })
  if (v.kind !== 'recommended') throw new Error('[test] no recommendation')
  return v
}

describe('the pick’s headline, on the figures the page prints', () => {
  it('the middle future saves: the dollars, named as the middle future’s', () => {
    const v = viewOf(workingRec())
    expect(heroWords(v, true)).toEqual({ hero: '~$100,000 less in tax and health premiums', average: '(in the middle future)' })
    expect([v.mode, v.bars]).toEqual(['active', { winner: 411_000, baseline: 512_000 }])
    expect([v.grade.deltaQualifier, v.skew], 'nothing qualifies an average no one shows').toEqual([undefined, undefined])
  })

  it('it does not save, and the money lasts in more futures: says both, and never that your plan already does about as well', () => {
    const dearer = viewOf(workingRec({ pick: { middleReal: 523_000 } }))
    expect([dearer.mode, heroWords(dearer, true)]).toEqual(['active', { hero: 'Your money lasts in more futures. It costs about $11,000 more.' }])
    expect(heroWords(viewOf(workingRec({ pick: { middleReal: 512_000 } })), true).hero).toBe('Your money lasts in more futures, for about the same cost.')
    const heirs = { ...leaveMoreRec(), oddsTrade: workingRec({ pick: { middleReal: 500_000 } }).oddsTrade! }
    expect(heroWords(viewOf(heirs), true).hero).toBe('Your money lasts in more futures. It leaves about $12,000 less to your heirs.')
  })

  it('everyone has stopped working: the same words, from the second set’s own counts, and the figure is an average', () => {
    const rec = payLessRec()
    // A hundred futures: the pick ($40,000 a future) lasts in 90, your plan ($35,000) in 80, ten in the pick alone
    // (10 is past 1.96 × √10 = 6.2); at 83 against 80 it is 3 against 3.4, a tie.
    const lasting = (arm: SolveArm, n: number): SolveArm => ({ ...arm, distributionB: { ...arm.distributionB, depletionYears: Array.from({ length: 100 }, (_, i) => (i < n ? NEVER_DEPLETED : 20)) } })
    const at = (pick: number, today: number) => viewOf({ ...rec, winner: lasting(rec.winner, pick), noActionBaseline: lasting(armFor('pay-less-tax', rec.noActionBaseline.id, 'proportional', { lifetimeTaxPaidReal: [35_000, 35_000] }), today) })
    const more = at(90, 80)
    expect([more.mode, heroWords(more, true)]).toEqual(['active', { hero: 'Your money lasts in more futures. It costs about $5,000 more on average.' }])
    expect(more.countsLine).toBe('Your money lasts in 90 of 100 futures with this strategy, and in 80 with your plan.')
    expect(more.workingNotes, 'its figures are averages, never the middle future’s').toBeUndefined()
    for (const tie of [at(80, 80), at(83, 80)]) expect([tie.mode, tie.grade.heroLine, tie.countsLine]).toEqual(['no-change', copy.recComposeAlready, undefined])
    // Its cost is an average: where half the futures cost more than that, the card says so.
    const skewed = (medianReal: number) => viewOf({ ...rec, winner: lasting(rec.winner, 90), noActionBaseline: lasting(armFor('pay-less-tax', rec.noActionBaseline.id, 'proportional', { lifetimeTaxPaidReal: [35_000, 35_000] }), 80), deltaSkew: { ...rec.deltaSkew!, medianReal } }).grade.deltaQualifier
    expect(skewed(-23_000)).toBe('In about half the futures, it likely costs at least $23,000 more.')
    expect([skewed(-5_000), skewed(-1_000), skewed(2_000)]).toEqual([undefined, undefined, undefined])
  })

  it('neither: your plan today is already there', () => {
    const v = viewOf(workingRec({ pick: { middleReal: 523_000, lasting: 13_503 } }))
    expect([v.mode, v.grade.heroLine]).toEqual(['no-change', copy.recComposeAlready])
  })
})

describe('the rule, in counts', () => {
  it('another strategy level on the goal is said with its count alone', () => {
    expect(viewOf(workingRec({ bestOdds: { middleReal: 411_000 } })).workingNotes!.card).toMatch(/Another strategy lasts in 13,631 futures here\.$/)
  })

  it('a confident grade says what was checked and what was not, never that the ranking is sure', () => {
    const odds = { gradeStatistic: 'survival' } as const
    expect(viewOf(workingRec({}, odds)).grade).toMatchObject({ word: 'B9 isn’t sure this strategy ranks first. It checked only the odds, not the dollar gap to the runner-up.', signalState: 'ungraded' })
    // Nearly every future lasts: the grade read averages, and the pick was chosen on the middle future.
    expect(viewOf(workingRec()).grade).toMatchObject({ word: 'B9 isn’t sure this strategy ranks first. It checked the average dollars, not the gap to the runner-up in the middle future.', signalState: 'ungraded' })
    // The no-dollar card names no strategy and shows no dollars.
    const none = viewOf(workingRec({ pick: { middleReal: 523_000, lasting: 13_503 } }, odds))
    expect([none.mode, none.grade.word, none.grade.signalState]).toEqual(['no-change', undefined, 'ungraded'])
    // A close call, and everyone stopped working, keep their words.
    expect(viewOf(workingRec({}, { ...odds, grade: grade('coin-flip') })).grade.signalState).toBe('coin-flip')
    expect(viewOf(payLessRec(odds)).grade).toMatchObject({ word: copy.recommendGradeConfident, signalState: 'confident' })
  })

  it('a close call with no cause to name says who it is close with', () => {
    expect(viewOf(workingRec({}, { grade: grade('coin-flip') })).grade.word).toBe('A close call with the runner-up')
  })

  it('a clear lead over the runner-up, close only to a plan that converts nothing and ranks below yours: a plain close call', () => {
    const below = { id: 'taxable-first|conventional|0', policy: 'taxable-first', isPlanToday: false, ranksAboveToday: false, winnerTwin: 'ranked-below' } as const
    const v = viewOf(workingRec({}, { grade: demotedGrade(), noConversionComparator: below }))
    expect([v.grade.word, v.grade.hingeNote]).toEqual(['A close call', undefined])
    // The same demotion with the runner-up inside the noise too: the call is close with the runner-up after all.
    const both = viewOf(workingRec({}, { grade: { ...grade('coin-flip'), demotionFired: true }, noConversionComparator: below }))
    expect(both.grade.word).toBe('A close call with the runner-up')
  })

  it('both counts, what the best odds would have cost, the rule and whose futures these are', () => {
    expect(viewOf(workingRec()).workingNotes).toEqual({
      card: 'Your money lasts in 13,609 of 16,000 futures with this strategy, and in 13,503 with your plan. Another strategy lasts in 13,631 futures, but it costs more.',
      scope: [
        'B9 chose this strategy with one set of futures. To help your goal, B9 can pass over the strategy with the best odds. Your money then runs out in at most 1 more of every 400 futures.',
        'The counts here come from a second set, so the gap can be a little wider. They can also differ a little from the counts on your other pages.',
      ],
    })
  })

  it('another strategy is named only where its count is higher here, and says so where it reads better on both', () => {
    expect(viewOf(workingRec({ bestOdds: { lasting: 13_600 } })).workingNotes!.card).not.toContain('Another strategy')
    expect(viewOf(workingRec({ bestOdds: { middleReal: 400_000 } })).workingNotes!.card).toContain('Another strategy lasts in 13,631 futures here. It did worse on your goal in the futures B9 chose with.')
  })

  it('a close call names a cause it knows, and never chance: the rule itself picks inside that gap', () => {
    const close = (o: Partial<SolveRecommendation>) => viewOf(workingRec({}, { grade: grade('coin-flip'), ...o })).grade.hingeNote
    expect(close({ namedDriver: 'sampling-noise-near-tie' })).toBeUndefined()
    expect(close({ namedDriver: 'aca-enhanced-subsidies' })).toBe(copy.recGradeNoteHingeAca)
    expect(close({ grade: demotedGrade(), noConversionComparator: undefined })).toBeUndefined()
  })
})

describe('the Winner card’s counts with the plan’s spending style', () => {
  const loading = { kind: 'loading' } as const
  /** The slot that ran the pick with the style kept, landed: `answer`'s own run, as the pick's. */
  const landed = (answer: ModelAnswer, updating = false, on: ModelAnswer = nine): WhatIfSlotView => {
    const r = hostReadingFor(answer)
    if (on.kind !== 'headline' && on.kind !== 'date') throw new Error('[test setup]')
    const value = answer.kind === 'headline' && r.kind === 'retired' ? { plan: r.entered, whatIf: r.entered, extras: headlineExtras(answer.result) } : r.kind === 'working' ? { plan: r.entered, whatIf: r.entered, ruled: { kind: 'read' as const, reading: r.ruled as Extract<typeof r.ruled, { kind: 'offset' }>, facts: r.facts } } : null
    if (value === null) throw new Error('[test setup]')
    return { kind: 'shown', many: { kind: 'ready', value, answerKey: answerKey(on), updating }, steady: loading, rough: loading, planHealth: loading }
  }
  const at = (answer: ModelAnswer, view: WhatIfSlotView | null) => {
    const r = hostReadingFor(answer)
    if ((r.kind !== 'retired' && r.kind !== 'working') || (answer.kind !== 'headline' && answer.kind !== 'date')) throw new Error('[test setup]')
    return styledCounts(answer, r, view)
  }
  const nine = STYLED_RETIRED.higher.answer
  const four = STYLED_RETIRED.higherHalfRanOut.answer

  it('each side’s count both ways with its own cuts, the counts Probability’s own words give; equal and higher counts print too', () => {
    const t = at(nine, landed(four)).table
    expect(t.label).toBe('This strategy and your plan, with Guardrails and without it')
    expect(t.rows.map((r) => [r.name, r.with, r.without])).toEqual([['This strategy', '4 of 10', STYLED_RETIRED.higherHalfRanOut.expect.without], ['Your plan', '9 of 10', '7 of 10']])
    for (const r of t.rows) expect(r.cost).toMatch(/futures have a year below your plan/)
    expect(t.rows[0]!.cost).not.toBe(t.rows[1]!.cost)
    expect(t.notes).toEqual([])
    const both = pickBesidePlan(nine, landed(four))!
    expect([both.its, both.yours, both.lower]).toEqual([t.rows[0]!.with, t.rows[1]!.with, true])
    expect(pickBelowPlan(nine, landed(four))).toEqual({ rule: 'Guardrails', its: '4 of 10', yours: '9 of 10' })
    const even = at(nine, landed(nine)).table
    expect([even.rows[0]!.with, even.rows[1]!.with, pickBelowPlan(nine, landed(nine))]).toEqual(['9 of 10', '9 of 10', undefined])
  })

  it('a count the style lowers says why, as Stress Test’s table does', () => {
    const lower = STYLED_RETIRED.lower.answer
    const t = at(lower, landed(lower, false, lower)).table
    expect(t.rows.map((r) => [r.with, r.without])).toEqual([['4 of 10', '7 of 10'], ['4 of 10', '7 of 10']])
    const WHY = 'Where the odds are lower with Guardrails, some futures run out of money after it raises your spending.'
    expect(t.notes).toEqual([WHY])
    // Either row alone is enough.
    expect(at(nine, landed(lower)).table.notes).toEqual([WHY])
    expect(at(lower, landed(nine, false, lower)).table.notes).toEqual([WHY])
  })

  it('while the pick runs its row waits beside your plan’s; one that could not be read says so, and never lends a count', () => {
    const older = landed(four, false, STYLED_WORKING.sooner.answer)
    for (const view of [null, landed(four, true), older, { kind: 'shown', many: loading, steady: loading, rough: loading, planHealth: loading } as WhatIfSlotView]) {
      const t = at(nine, view).table
      expect(t.rows.map((r) => [r.with, r.without])).toEqual([[copy.probabilityLoading, copy.probabilityLoading], ['9 of 10', '7 of 10']])
      expect(t.notes).toEqual([])
    }
    const failed = at(nine, { kind: 'shown', many: { kind: 'error' }, steady: loading, rough: loading, planHealth: loading }).table
    expect(failed.rows[0]).toMatchObject({ with: 'Not worked out', without: 'Not worked out', cost: '' })
    expect(failed.notes).toEqual(['B9 couldn’t work out this strategy’s count with Guardrails.'])
    const read = landed(nine)
    if (read.kind !== 'shown' || read.many.kind !== 'ready') throw new Error('[test setup]')
    const unread = at(nine, { ...read, many: { ...read.many, value: { ...read.many.value, extras: { rule: { kind: 'unread', style: 'guardrails', reason: 'x' } } } } }).table
    expect(unread.rows[0]).toMatchObject({ with: 'Not worked out', without: '7 of 10', cost: '' })
  })

  it('still working: the table names its own year, and every line on the other figures leaves it out', () => {
    const { answer } = STYLED_WORKING.sooner
    if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('[test setup]')
    const styled = at(answer, landed(answer, false, answer))
    expect(styled.table.notes).toEqual(['In this table, you stop working in 2033, which is your date.'])
    const page = (more: Partial<StrategiesInput>) =>
      strategiesView({
        snapshot: { draft: answer.draft, answer, solve: { ...committed(workingRec()), dateOutcome: answer.outcome } as MemoryModelSnapshot['solve'], spend: { kind: 'idle' }, refiguring: false, heldDate: answer.outcome as NonNullable<MemoryModelSnapshot['heldDate']>, runningInWorker: true },
        picked: { goal: 'pay-less-tax', heirBracket: 0.22 },
        save: { kind: 'none' },
        readOnly: false,
        todayEpochDay: 20_000,
        wallCalendarYear: answer.draft.startCalendarYear,
        repick: false,
        ...more,
      })
    const [plain, beside] = [page({}), page({ styled })]
    expect(beside.winner!.styled).toBe(styled.table)
    expect(plain.winner).not.toHaveProperty('styled')
    // The ranking, the hero and the list are as they were.
    expect([beside.winner!.hero, beside.winner!.list, beside.winner!.chips]).toEqual([plain.winner!.hero, plain.winner!.list, plain.winner!.chips])
    expect(beside.winner!.notes).toContain('These counts are without your Guardrails. Your money lasts in 13,609 of 16,000 futures with this strategy, and in 13,503 with your plan. Another strategy lasts in 13,631 futures, but it costs more.')
    expect(plain.footnotes).toContain('In all these figures, you stop working in 2035, the date without your Guardrails.')
    expect(beside.footnotes).toContain('In every other figure here, you stop working in 2035, the date without your Guardrails.')
    expect(beside.footnotes).toContain(copy.taxStratCountsScopeCard)
    expect(beside.footnotes.join(' ')).not.toMatch(/In all these figures|The counts here/)
    // A headline that wins on more futures says whose count it is: the table under it may show no more with the style.
    const solve = { ...committed(workingRec({ pick: { middleReal: 523_000 } })), dateOutcome: answer.outcome } as MemoryModelSnapshot['solve']
    const snapshot: MemoryModelSnapshot = { draft: answer.draft, answer, solve, spend: { kind: 'idle' }, refiguring: false, heldDate: answer.outcome as NonNullable<MemoryModelSnapshot['heldDate']>, runningInWorker: true }
    expect(page({ snapshot }).winner!.hero).toBe('Your money lasts in more futures. It costs about $11,000 more.')
    expect(page({ snapshot, styled }).winner!.hero).toBe('Without your Guardrails, your money lasts in more futures. It costs about $11,000 more.')
  })
})

describe('the ranked list and the levers', () => {
  it('prints the middle futures, the year a later window opens, and no tie tag', () => {
    const list = rankedList(workingRec({}, { grade: grade('coin-flip') }), true, 2026)
    expect(list.rows.map((r) => [r.role, r.value])).toEqual([['winner', '~$410,000'], ['runner-up', '~$420,000'], ['baseline', '~$510,000']])
    expect(list.rows[0]!.levers[1]).toBe('Roth: ~$80,000 a year for 5 years, from 2032')
    expect(list.rows.map((r) => r.nearTie)).toEqual([undefined, undefined, undefined])
    expect(list.caption).toBe('The recommended strategy, the runner-up and your plan, each with its figure in the middle future.')
  })

  it('a runner-up that reads better here says why it is second', () => {
    expect(rankedList(workingRec({ runnerUp: { middleReal: 395_000 } }), true, 2026).rows[1]!.note).toBe('Its figure is better here, but the recommended strategy came out ahead in the futures B9 chose with.')
  })

  it('a window that opens later than the plan is never called the plan’s first year', () => {
    expect(viewOf(workingRec()).winnerAction!.conversionLine).toBe('It converts about $80,000 a year from 2032 to 2036.')
    const passed = recommendationView(committed(workingRec()), { healthcarePriced: true, planClock: planClockAnchor(2026, 2033) })
    expect(passed.kind === 'recommended' && passed.winnerAction!.conversionLine).toBe('It converts about $80,000 a year for 5 years. Those years count from 2032.')
  })

  it('the scope leaves out the tax on pay; a retired couple keeps every word it had', () => {
    const scope = (p: SolveRecommendation) => viewOf(p).disclosures.find((d) => d.id === 'all-in-scope')!.text
    expect(scope(workingRec())).toBe('This counts your health premiums and income tax. In a working year, the income tax is only what your savings add, not the tax on your pay. This leaves out premiums a job covers. It also leaves out copays and deductibles, which a strategy could change.')
    const retired = viewOf(payLessRec())
    expect([scope(payLessRec()), retired.runnerUp!.why, retired.workingNotes]).toEqual([copy.recDiscAllInScope, copy.recRunnerUpWhy, undefined])
    expect(viewOf(workingRec()).runnerUp!.why).toBe(copy.recRunnerUpWhyWorking)
  })
})

describe('Find, with someone still working: it runs at the year work stops, so it waits for that year', () => {
  const { answer } = STYLED_WORKING.sooner
  if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('[test setup] a working couple’s final date')
  const { draft, outcome } = answer
  const heldFor = (over: Partial<MemoryModelSnapshot>) => {
    const snapshot: MemoryModelSnapshot = { draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, heldDate: outcome, runningInWorker: true, ...over }
    return askFor({ snapshot, picked: { goal: 'pay-less-tax', heirBracket: 0.22 }, save: { kind: 'none' }, readOnly: false, todayEpochDay: 20_000, wallCalendarYear: draft.startCalendarYear, repick: false })
  }
  const waiting = { kind: 'answer', words: copy.taxStratAnswerWaiting }

  it('open on a settled final date; held while a new one, or the first, is being worked out', () => {
    expect(heldFor({}).find.held).toBeUndefined()
    expect(heldFor({ refiguring: true }).find.held, 'a new date in the works').toEqual(waiting)
    expect(heldFor({ answer: { ...answer, tier: 'provisional' } }).find.held, 'a provisional date').toEqual(waiting)
    const { heldDate: _none, ...first } = { draft, answer: { kind: 'pending' } as ModelAnswer, heldDate: undefined }
    expect(askFor({ snapshot: { ...first, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: true }, picked: { goal: 'pay-less-tax', heirBracket: 0.22 }, save: { kind: 'none' }, readOnly: false, todayEpochDay: 20_000, wallCalendarYear: draft.startCalendarYear, repick: false }).find.held).toEqual(waiting)
  })

  it('the page before a search: the goals, Find, and the year it would run at; a saved strategy still waiting for the first date says so, with no Find', () => {
    const page = (over: Partial<MemoryModelSnapshot>, recordWaiting = false) =>
      strategiesView({ snapshot: { draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, heldDate: outcome, runningInWorker: true, ...over }, picked: { goal: 'pay-less-tax', heirBracket: 0.22 }, save: { kind: 'none' }, recordWaiting, readOnly: false, todayEpochDay: 20_000, wallCalendarYear: draft.startCalendarYear, repick: false })
    const open = page({})
    expect(open.ask?.goals).toHaveLength(2)
    expect(open.footnotes[0]).toBe(strategyStopLines(draft, outcome)![0])
    expect(page({ refiguring: true }).footnotes, 'no year is named while a new date is worked out').not.toContain(open.footnotes[0])
    const waits = page({ refiguring: true }, true)
    expect([waits.notice, waits.ask]).toEqual([{ kind: 'waiting', lines: [copy.savedStrategyWaiting] }, undefined])
    // The other tabs speak of the saved strategy too, never "has found a strategy".
    expect(taxRunsGate(waits, null)).toEqual({ kind: 'words', words: copy.taxStratWaitingSaved, toStrategies: true })
  })

  it('a held date outlives a failed run and a cleared fact: Find never says an answer is on its way when nothing runs', () => {
    const failed = { kind: 'compute-error', message: 'x' } as unknown as ModelAnswer
    expect(heldFor({ answer: failed }).find.held?.words).not.toBe(copy.taxStratAnswerWaiting)
    expect(heldFor({ answer: failed, refiguring: true }).find.held, 'a retry is under way').toEqual(waiting)
  })

  it('no year left for Roth conversions: says that, and never that savings are missing', () => {
    const ask = heldFor({ solve: { kind: 'blocked', gap: 'no-roth-years', label: 'no-roth-years' } })
    expect([ask.find.held?.words, ask.steer?.words]).toEqual([copy.recommendNoRothYearsNote, copy.recommendNoRothYearsNote])
  })
})
