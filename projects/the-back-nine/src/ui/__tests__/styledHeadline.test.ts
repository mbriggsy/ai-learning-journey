/**
 * The main answer of an all-retired plan that holds a spending style, read on every host at once. One answer composes each
 * of them: Snapshot's ring card, the line over the Analysis tabs, the answer pinned over Cash Flows (its box, its page
 * words, its reserve), speech, Cash Flows' own line and its file's, and the two pages that keep the count WITHOUT the
 * style, Stress Test's Baseline and Social Security's odds.
 *
 * WHY ONE SWEEP. A host that takes the count with the style and drops what it costs still compiles, and shows a better
 * answer for free; a host that reads the other count prints a true-looking number. Neither shows on one page alone. A new
 * host of the answer needs its row here.
 *
 * The households are recorded runs (`styledAnswers.ts`). Every count, lead and price is typed there by hand, never taken
 * from the composer.
 */
import { describe, expect, it } from 'vitest'
import type { Headline } from '@shared/model'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import { composeAnswerNotes } from '../answerNotes'
import { cashFlowsRuleScope, snapshotRuleScope } from '../ruleScope'
import { snapshotView } from '../screens/dashboard/snapshotView'
import { probabilityView } from '../screens/retirement/probabilityView'
import { oddsWords } from '../screens/retirement/socialSecurityView'
import { stressView } from '../screens/retirement/stressView'
import { planRuleName } from '../spendingStyleName'
import { pinnedLines, pinnedPageWords, reserveForms } from '../workbench/pinnedLines'
import { START_SETTINGS } from '../workbench/useStress'
import { planReadingFor } from '../workbench/whatIfRun'
import { RETIRED_SAID, STYLED_ENTERED, STYLED_RETIRED, UNSTYLED, type StyledAnswer, type StyledEntered } from './styledAnswers'

type Answered = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
const answered = (a: ModelAnswer): Answered => {
  if (a.kind !== 'headline' && a.kind !== 'date') throw new Error('[test setup] not an answer')
  return a
}

/** Every host of the main answer, from one answer, as the shell composes them. */
function hosts(given: ModelAnswer) {
  const answer = answered(given)
  const { draft } = answer
  const year = draft.startCalendarYear
  const snapshot: MemoryModelSnapshot = { draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false }
  const analysis = probabilityView({
    snapshot,
    wallCalendarYear: year,
    readOnly: false,
    onRetry: () => {},
    notes: composeAnswerNotes(snapshot, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear: year }),
    whatIf: { pick: 'new', bundle: [], view: null },
    chart: 'rings',
    sameScale: true,
    balancesYear: year,
  })
  if (analysis.kind !== 'reading') throw new Error(`[test setup] Analysis: ${analysis.kind}`)
  const { ring } = snapshotView({
    snapshot,
    wallCalendarYear: year,
    readOnly: false,
    onRetry: () => {},
    steady: { kind: 'waiting' },
    recommendation: { solve: snapshot.solve, save: { kind: 'none' }, todayEpochDay: 20_454 },
    timeAxis: 'ages',
    ruleClause: snapshotRuleScope(answer),
  })
  if (ring.view.kind !== 'reading') throw new Error(`[test setup] Snapshot: ${ring.view.kind}`)
  const plan = planReadingFor(answer)
  const stress = stressView({
    startCalendarYear: year,
    plan,
    planClockYears: 0,
    offers: { 'drop-now': null, 'drop-at-retirement': null, 'higher-taxes': null, 'social-security': null, 'longer-life': null, 'higher-inflation': null, 'out-of-pocket': null, 'subsidy-rules': null, 'lower-returns': null },
    committed: START_SETTINGS,
    bars: new Map(),
    stateClause: null,
    refiguring: false,
    noDate: false,
    enteredStop: null,
    rule: planRuleName(draft),
  })
  if (stress.kind !== 'bars' || plan === null) throw new Error(`[test setup] Stress Test: ${stress.kind}`)
  const pinned = pinnedLines(snapshot, year)
  return {
    ring: ring.view.face,
    card: ring,
    intro: analysis.intro,
    pinned,
    pageWords: pinnedPageWords(snapshot, year, false).words,
    reserve: reserveForms(snapshot, year),
    cashFlows: cashFlowsRuleScope(answer, { kind: 'plan' }),
    file: cashFlowsRuleScope(answer, { kind: 'plan' }, true),
    baseline: stress.bars.find((b) => b.role === 'baseline')?.count,
    socialSecurity: oddsWords(plan, year),
  }
}

/** Every sentence those hosts print or speak (not the two pages whose count leaves the style out). */
const said = (h: ReturnType<typeof hosts>): readonly string[] => {
  const { ring, card, intro, pinned, pageWords, reserve, cashFlows, file } = h
  return [ring.centre, ring.caption, card.basis, card.price, card.unread, card.closeToLine, card.ruleClause, intro.lead, intro.leadReserve, intro.price, intro.where?.here, intro.where?.elsewhere, pinned.lead, pinned.price, pinned.spoken, pageWords, ...reserve.leads, ...reserve.prices, cashFlows, file].filter(
    (s): s is string => typeof s === 'string',
  )
}

const RETIRED: Readonly<Record<string, StyledAnswer>> = STYLED_RETIRED
const ENTERED: readonly StyledEntered[] = [STYLED_ENTERED.failed, STYLED_ENTERED.hold, STYLED_ENTERED.noSavings]
const PRICE = /less spending: /i

describe('all retired, the style read: one answer on every host', () => {
  it.each(Object.keys(STYLED_RETIRED) as (keyof typeof STYLED_RETIRED)[])('%s', (key) => {
    const f = RETIRED[key]!
    const { lead, row } = RETIRED_SAID[key]
    const { count, without, price } = f.expect
    const rule = planRuleName(answered(f.answer).draft)!
    const h = hosts(f.answer)

    // The count with the style, in the ring and in every lead; the count without it on the two pages that leave it out.
    expect(h.ring.centre, 'Snapshot’s ring').toBe(count)
    expect(h.card.basis?.startsWith(`With your ${rule}, the money lasts in ${count} futures`), h.card.basis ?? 'no basis').toBe(true)
    expect(lead, '[test setup] the typed lead gives the typed count').toContain(`the money lasts in ${count} futures`)
    expect([h.intro.lead, h.pinned.lead], 'the Analysis tabs, and the pinned answer').toEqual([lead, lead])
    expect([h.baseline, h.socialSecurity], 'Stress Test’s Baseline, Social Security').toEqual([without, without])

    // The price, word for word wherever the count is, or nowhere at all.
    expect(row === null, '[test setup] one state, one answer to whether a price is owed').toBe(price === null)
    expect([h.card.price, h.pinned.price, h.intro.price]).toEqual([price, price, row])
    expect(h.pinned.spoken, 'speech opens with the lead and holds the price').toBe(price === null ? lead : `${lead} ${price}`)
    expect(h.pageWords).toBe(h.pinned.spoken)
    expect(h.reserve.leads).toHaveLength(1)
    expect(h.reserve.prices, 'a line held only where one is owed').toHaveLength(price === null ? 0 : 1)
    if (price === null) {
      expect(said(h).filter((s) => PRICE.test(s)), 'no price on any host').toEqual([])
      expect(h.intro.where, 'the tabs’ row says where to read it').toBeDefined()
    } else expect(h.intro.where, 'a priced row points nowhere').toBeUndefined()

    // No host claims the spending that was typed is covered, or calls every figure the plan as entered under a count that
    // is not.
    for (const s of said(h)) {
      expect(s).not.toContain('More than covered')
      expect(s, 'typed with curly apostrophes').not.toContain("'")
      if (s !== h.file) expect(s).not.toMatch(/(^|[.:] )Every figure on this page/)
    }
    expect(h.card.ruleClause?.startsWith(`Every other figure on this page uses spending as entered, without ${rule}.`), h.card.ruleClause ?? '').toBe(true)
    expect(h.cashFlows?.startsWith(`Apart from the answer pinned at the top, every figure on this page uses spending as entered, without ${rule}, because `), h.cashFlows ?? '').toBe(true)
    expect(h.file?.startsWith(`Every figure on this page uses spending as entered, without ${rule}, because `), 'no answer is pinned over the file').toBe(true)
  })

  it('the top grade: “Well on track” on each host that prints a grade, where the same count on a plan with no style says “More than covered”', () => {
    const top = Object.values(RETIRED).filter((f) => f.expect.count === 'better than 9 in 10')
    expect(top.length, '[non-vacuity]').toBeGreaterThan(3)
    for (const f of top) {
      const h = hosts(f.answer)
      expect([h.ring.caption, h.intro.lead.split(' with ')[0], h.pinned.lead.split(' with ')[0]], f.name).toEqual(['Well on track', 'Well on track', 'Well on track'])
      const a = answered(f.answer)
      if (a.kind !== 'headline' || a.result.ruleSummary?.kind !== 'read') throw new Error('[test setup]')
      const { spendingStyle: _style, ...draft } = a.draft
      const { ruleSummary, ...result } = a.result
      const ruled: Headline = ruleSummary.headline
      const twin = hosts({ ...a, draft, result: { ...result, headline: ruled } } as ModelAnswer)
      expect([twin.ring.caption, twin.intro.lead.split(':')[0], twin.pinned.lead.split(':')[0]], f.name).toEqual(['More than covered', 'More than covered', 'More than covered'])
    }
  })
})

describe('all retired, the style not worked out: the plan as entered on every host, and that it is not worked out', () => {
  it.each(ENTERED.map((f) => [f.name, f] as const))('%s', (_name, f) => {
    const h = hosts(f.answer)
    const rule = planRuleName(answered(f.answer).draft)!
    expect([h.ring.centre, h.baseline, h.socialSecurity]).toEqual([f.expect.count, f.expect.count, f.expect.count])
    expect(h.intro.lead.endsWith(`: ${f.expect.count} futures your plan covers with spending as entered. ${rule} isn’t worked out.`), h.intro.lead).toBe(true)
    expect([h.pinned.lead, h.pinned.spoken, h.pageWords]).toEqual([h.intro.lead, h.intro.lead, h.intro.lead])
    expect([h.card.basis, h.card.price, h.pinned.price, h.intro.price, h.reserve.prices]).toEqual([null, null, null, null, []])
    expect(said(h).filter((s) => PRICE.test(s))).toEqual([])
    expect(h.card.unread?.startsWith(`${rule} isn’t worked out`), h.card.unread ?? 'no reason').toBe(true)
    expect(h.card.ruleClause).toBe(`Every figure on this page uses spending as entered, without ${rule}.`)
    expect(h.cashFlows?.startsWith(`Every figure on this page uses spending as entered, without ${rule}, because `)).toBe(true)
    expect(h.intro.where).toEqual({ here: 'Why is under your plan’s ring.', elsewhere: 'Why is on the Probability tab.' })
  })
})

describe('the plan’s acceptance examples, typed by hand', () => {
  it('AE1 (R1 to R4), budgetguardrails: 9 of 10, on track, and beside it 7 of 10 without it and what it costs', () => {
    const h = hosts(STYLED_RETIRED.higher.answer)
    expect(h.ring).toEqual({ arc: 9, centre: '9 of 10', caption: 'On track' })
    expect([h.card.basis, h.card.price, h.card.ruleClause]).toEqual([
      'With your Guardrails, the money lasts in 9 of 10 futures. Without it, in 7 of 10.',
      'The cost is less spending: typically 85% of your plan when Alex is 90; about 18 in 100 fall to your essentials, typically for 9 years.',
      'Every other figure on this page uses spending as entered, without Guardrails.',
    ])
    expect([h.intro.lead, h.intro.price]).toEqual([
      'On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10.',
      'Less spending: typically 85% of plan in 2048; about 18 in 100 fall to your essentials.',
    ])
    expect(h.pinned.spoken).toBe(
      'On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10. The cost is less spending: typically 85% of your plan when Alex is 90; about 18 in 100 fall to your essentials, typically for 9 years.',
    )
  })

  it('AE5 (R5), offtracktypical at a 4% start: better than 9 in 10 reads “Well on track”, beside 3 of 10 without it and what it costs', () => {
    const h = hosts(STYLED_RETIRED.higherAllCut.answer)
    expect(h.ring).toEqual({ arc: 9, centre: 'better than 9 in 10', caption: 'Well on track' })
    expect([h.card.basis, h.card.price]).toEqual([
      'With your Guardrails, the money lasts in better than 9 in 10 futures. Without it, in 3 of 10.',
      'The cost is less spending: typically 61% of your plan when Sam is 90; about 87 in 100 fall to what has to hold, typically for 9 years.',
    ])
  })

  it('AE8 (R16), no style, retired and still working: every host prints today’s words', () => {
    const retired = hosts(UNSTYLED.retired)
    expect(retired.ring).toEqual({ arc: 7, centre: '7 of 10', caption: 'On the line' })
    expect(retired.intro).toEqual({ eyebrowSeat: 'tabs', lead: 'On the line: 7 of 10 futures your plan covers.', price: null, lines: [] })
    expect(retired.pinned).toEqual({ lead: 'On the line: 7 of 10', price: null, spoken: 'On the line: 7 of 10' })
    expect(retired.card.closeToLine).toBe('Your plan sits close to the line — small changes tip it either way.')
    const DATE = 'Your fuck-off date is about 9 years out — around 2035'
    const working = hosts(UNSTYLED.working)
    expect(working.ring).toEqual({ arc: 9, centre: '9 of 10', caption: 'if you stop in 2035' })
    expect([working.intro.lead, working.intro.eyebrowSeat, working.intro.where]).toEqual([DATE, 'tabs', undefined])
    expect(working.pinned).toMatchObject({ lead: `${DATE} (about 9 of 10 odds)`, price: null, spoken: `${DATE} (about 9 of 10 odds)` })
    for (const h of [retired, working]) {
      expect([h.card.basis, h.card.price, h.card.unread, h.card.ruleClause, h.cashFlows, h.file, h.reserve.prices]).toEqual([null, null, null, null, null, null, []])
      for (const s of said(h)) expect(s).not.toMatch(/Guardrails|Floor and Ceiling|Well on track|less spending/i)
    }
  })
})
