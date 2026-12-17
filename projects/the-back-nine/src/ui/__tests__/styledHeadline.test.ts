/**
 * The main answer of an all-retired plan that holds a spending style, read on every host at once. One answer composes each
 * of them: Snapshot's ring card, the line over the Analysis tabs, the answer pinned over Cash Flows (its box, its page
 * words, its reserve), speech, Cash Flows' own line and its file's, and the two pages that keep the count WITHOUT the
 * style, Stress Test's Baseline and Social Security's odds.
 *
 * Then Probability's halves: your plan's, on either side and held under a run in flight, and a what-if's, a kept one's and
 * Recommended's beside it, with the cell that compares the two. Each ring that reads a style stands over the count without
 * it and over what it costs.
 *
 * WHY ONE SWEEP. A host that takes the count with the style and drops what it costs still compiles, and shows a better
 * answer for free; a host that reads the other count prints a true-looking number. Neither shows on one page alone. A new
 * host of the answer needs its row here.
 *
 * The households are recorded runs (`styledAnswers.ts`). Every count, lead and price is typed there by hand, never taken
 * from the composer.
 */
import { describe, expect, it } from 'vitest'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { Headline, KeptWhatIfV6, SavedRecommendationV3, SpendingStyleV15, WhatIfLeverV6 } from '@shared/model'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import { composeAnswerNotes } from '../answerNotes'
import { cashFlowsRuleScope, snapshotRuleScope } from '../ruleScope'
import { snapshotView } from '../screens/dashboard/snapshotView'
import { probabilityView, type HalfView, type ProbabilityInput } from '../screens/retirement/probabilityView'
import { oddsWords } from '../screens/retirement/socialSecurityView'
import { stressView } from '../screens/retirement/stressView'
import { planRuleName } from '../spendingStyleName'
import { pinnedLines, pinnedPageWords, reserveForms } from '../workbench/pinnedLines'
import { START_SETTINGS } from '../workbench/useStress'
import { recommendationBundle } from '../workbench/railChrome'
import { headlineExtras, planReadingFor, type WhatIfSlotView } from '../workbench/whatIfRun'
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

// ── Probability's halves ────────────────────────────────────────────────────────────────────────────────────────

type Landed = Extract<WhatIfSlotView, { kind: 'shown' }>['many'] & { kind: 'ready' }
/** A recorded household's run as a what-if's slot hands it over: its count as entered, and its own style's reading. */
const landedOn = (answer: ModelAnswer): WhatIfSlotView => {
  const a = answered(answer)
  if (a.kind !== 'headline') throw new Error('[test setup] not retired')
  const whatIf = planReadingFor(a)!
  const many: Landed = { kind: 'ready', value: { plan: whatIf, whatIf, extras: headlineExtras(a.result) }, answerKey: 'a', updating: false }
  return { kind: 'shown', many, steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } }
}
const lever = (rule: SpendingStyleV15 | null): WhatIfLeverV6 => ({ kind: 'spending-style', choice: rule === null ? { kind: 'none' } : { kind: 'rule', rule } })
const LESS: WhatIfLeverV6 = { kind: 'spending', op: 'total', annualSpendingReal: 60_000 }
const G = guardrailsAtDefaults()
const G8 = { ...G, startingRate: 0.08 }
const FC = floorCeilingAtDefaults()

function probability(given: ModelAnswer, over: Partial<ProbabilityInput> = {}, kept: readonly KeptWhatIfV6[] = []) {
  const a = answered(given)
  const draft = kept.length === 0 ? a.draft : { ...a.draft, keptWhatIfs: kept }
  const answer = { ...a, draft } as ModelAnswer
  const year = draft.startCalendarYear
  const snapshot: MemoryModelSnapshot = { draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false }
  const v = probabilityView({
    snapshot,
    wallCalendarYear: year,
    readOnly: false,
    onRetry: () => {},
    notes: composeAnswerNotes(snapshot, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear: year }),
    whatIf: { pick: 'new', bundle: [], view: null },
    chart: 'rings',
    sameScale: true,
    balancesYear: year,
    ...over,
  })
  if (v.kind !== 'reading') throw new Error(`[test setup] Probability: ${v.kind}`)
  return v
}

/** What one half prints: its ring's count and word, the row under it, the price and the caption. */
const half = (h: HalfView) => {
  const row = h.rows.find((r) => r.kind === 'rule')
  return { ring: h.ring.kind === 'face' ? [h.ring.face.centre, h.ring.face.caption] : [], row: row?.text ?? null, price: row?.rule?.price ?? null, caption: row?.notes[0] ?? null }
}
/** A caption that names what the style takes from spending: a share of it, or a count of cuts. Two name none: the one that
 *  opens on the futures that run out, and "at least 9 in 10 futures never spend below…", which says what most keep. */
const NAMES_CUT = /the typical future spends|a year’s spending|at least one year cut|at least one of its cuts|at least one year at/
/** The grade the engine gives a count, as a reading with a style prints it. */
const WORD: Readonly<Record<string, string>> = { 'better than 9 in 10': 'Well on track', '9 of 10': 'On track', '8 of 10': 'On the line', '7 of 10': 'On the line', '4 of 10': 'Off track', '3 of 10': 'Off track', '0 of 10': 'Already short' }

describe('Probability’s halves, all retired: each ring reads its own side’s style, over the count without it and what it costs', () => {
  it.each(Object.keys(STYLED_RETIRED) as (keyof typeof STYLED_RETIRED)[])('your plan on the right, on the empty left half and held there under a run in flight: %s', (key) => {
    const f = RETIRED[key]!
    const { count, without, price } = f.expect
    const rule = planRuleName(answered(f.answer).draft)!
    const want = { ring: [count, WORD[count]], row: `Without ${rule}: ${without}`, price: null }
    const PACE: KeptWhatIfV6 = { id: 'k', name: 'Keep pace', levers: [lever(null)] }
    const beside = { pick: 'kept:k', bundle: PACE.levers, view: landedOn(UNSTYLED.retired) } as const
    const right = probability(f.answer)
    const left = probability(f.answer, { compared: beside }, [PACE])
    const held = probability(f.answer, { whatIf: { pick: 'new', bundle: [LESS], view: null, landed: { tag: 'new', kind: 'plan' } } })
    expect(half(right.halves.compared), 'the right half').toMatchObject(want)
    expect(half(right.halves.alternative), 'the empty left half beside it').toMatchObject(want)
    expect(half(left.halves.alternative), 'the empty left half beside a kept what-if').toMatchObject(want)
    expect(held.halves.alternative.loading, '[test setup] held').toBe(true)
    expect(half(held.halves.alternative), 'the left half held in flight').toMatchObject(want)
    // Its price stands with the lead over the tabs, whatever its caption names.
    for (const v of [right, left, held]) expect(v.intro.price === null, 'the price over the tabs').toBe(price === null)
    expect(left.metrics.difference?.includes(` reads ${count} with ${rule}; `) || left.metrics.difference?.includes(`Both read ${count}, your plan with ${rule} and Keep pace without it.`), left.metrics.difference ?? '').toBe(true)
  })

  it.each(Object.keys(STYLED_RETIRED) as (keyof typeof STYLED_RETIRED)[])('the same household as a what-if, its plan holding no style: %s', (key) => {
    const f = RETIRED[key]!
    const a = answered(f.answer)
    if (a.kind !== 'headline') throw new Error('[test setup]')
    const { count, without, price } = f.expect
    const rule = planRuleName(a.draft)!
    const { spendingStyle, ...bare } = a.draft
    const { ruleSummary: _rule, ...result } = a.result
    const unstyled = { ...a, draft: bare, result } as ModelAnswer
    const v = probability(unstyled, { whatIf: { pick: 'new', bundle: [lever(spendingStyle!)], view: landedOn(f.answer) } })
    const tried = half(v.halves.alternative)
    expect(tried).toMatchObject({ ring: [count, WORD[count]], row: `Without ${rule}: ${without}` })
    expect(half(v.halves.compared), 'your plan holds no style: as entered, and no row').toMatchObject({ ring: [without, expect.any(String)], row: null })
    // S1, under the ring: a higher or an even count never stands there free. The price word for word where the caption names
    // no cut, and only there; nowhere where none is owed.
    if (price === null) expect(tried.price).toBeNull()
    else expect(tried.price, tried.caption ?? 'no caption').toBe(NAMES_CUT.test(tried.caption!) ? null : price)
    expect(v.metrics.difference, 'the pair parts by its style alone, and the cell says so first').toBe(
      `These differ only in how spending reacts to the markets. ${count === without ? `Both read ${count}, new what-if with ${rule} and your plan without it.` : `New what-if reads ${count} with ${rule}; your plan reads ${without} without it.`}`,
    )
  })

  it('[non-vacuity] both kinds of cost are drawn across those households: a price, and a caption that names the cut', () => {
    const priced = Object.values(RETIRED).filter((f) => f.expect.price !== null)
    const alone = (f: StyledAnswer) => {
      const { spendingStyle, ...bare } = answered(f.answer).draft
      return half(probability({ ...answered(f.answer), draft: bare } as ModelAnswer, { whatIf: { pick: 'new', bundle: [lever(spendingStyle!)], view: landedOn(f.answer) } }).halves.alternative)
    }
    const prices = priced.map(alone).filter((h) => h.price !== null)
    expect(prices.length).toBeGreaterThan(3)
    expect(priced.length - prices.length).toBeGreaterThan(3)
  })

  it('`healthgap`, no style on the plan, Guardrails tried: 9 of 10 over 6 of 10 without it, the price, then the caption that opens on the run-outs', () => {
    const f = STYLED_RETIRED.higherRunOuts
    const { spendingStyle, ...bare } = answered(f.answer).draft
    const v = probability({ ...answered(f.answer), draft: bare } as ModelAnswer, { whatIf: { pick: 'new', bundle: [lever(spendingStyle!)], view: landedOn(f.answer) } })
    expect(half(v.halves.alternative)).toEqual({
      ring: ['9 of 10', 'On track'],
      row: 'Without Guardrails: 6 of 10',
      price: 'The cost is less spending: typically 81% of your plan when Sam is 85; about 19 in 100 fall to what has to hold, typically for 18 years.',
      caption: 'About 13 in 100 futures run out of money with Guardrails. Once a future’s money is gone, it spends only what’s left of your income. It reacts to the markets. Four facts below, one for when one of you is on your own.',
    })
    expect(v.ruleSpoken.alternative).toBe(
      'New what-if: 9 of 10 with Guardrails. Without it, 6 of 10. The cost is less spending: typically 81% of your plan when Sam is 85; about 19 in 100 fall to what has to hold, typically for 18 years.',
    )
    // The price and each caption it can stand over are held from the press, at their widest: this one, then the
    // never-below sentence for each side the half can name.
    const held = v.halves.alternative.rows.find((r) => r.kind === 'rule')!.rule!.priceReserve
    expect(held).toHaveLength(3)
    expect(held[0]!.price.length).toBeGreaterThanOrEqual(half(v.halves.alternative).price!.length)
    expect(held[0]!.caption.length).toBeGreaterThanOrEqual(half(v.halves.alternative).caption!.length)
  })

  it('`surplus`, no style on the plan, Guardrails at a 5% start tried: “never spend below” names no cut, so the price stands over it, is spoken, and is held at that state’s own width', () => {
    const f = STYLED_RETIRED.sameNeverBelow
    const { spendingStyle, ...bare } = answered(f.answer).draft
    const v = probability({ ...answered(f.answer), draft: bare } as ModelAnswer, { whatIf: { pick: 'new', bundle: [lever(spendingStyle!)], view: landedOn(f.answer) } })
    const tail = 'It reacts to the markets, and it can’t repair a plan that runs out on a steady market. Four facts below, one for when one of you is on your own.'
    const PRICE = 'The cost is less spending: about 8 in 100 have a year below your plan.'
    expect(half(v.halves.alternative)).toEqual({
      ring: ['better than 9 in 10', 'Well on track'],
      row: 'Without Guardrails: better than 9 in 10',
      price: PRICE,
      caption: `With Guardrails, at least 9 in 10 futures never spend below what this what-if spends. ${tail}`,
    })
    expect(v.ruleSpoken.alternative).toBe(`New what-if: better than 9 in 10 with Guardrails. Without it, better than 9 in 10. ${PRICE}`)
    const held = v.halves.alternative.rows.find((r) => r.kind === 'rule')!.rule!.priceReserve
    expect(held.slice(1)).toEqual(
      ['your plan', 'this what-if'].map((self) => ({
        price: 'The cost is less spending: fewer than 1 in 100 have a year below your plan.',
        caption: `With Guardrails, at least 9 in 10 futures last and never spend below what ${self} spends. ${tail}`,
      })),
    )
  })

  it('a what-if that changes the spending too: its price is a share of its own spending, never of your plan, and one held in flight keeps its own words', () => {
    const f = STYLED_RETIRED.higherRunOuts
    const a = answered(f.answer)
    const { spendingStyle, ...bare } = a.draft
    const plan = { ...a, draft: bare } as ModelAnswer
    const bundle = [LESS, lever(spendingStyle!)]
    const PRICE = 'The cost is less spending: typically 81% of this what-if’s spending when Sam is 85; about 19 in 100 fall to what has to hold, typically for 18 years.'
    const view = landedOn(f.answer)
    const landed = probability(plan, { whatIf: { pick: 'new', bundle, view } })
    expect(half(landed.halves.alternative).price).toBe(PRICE)
    if (view.kind !== 'shown' || view.many.kind !== 'ready') throw new Error('[test setup]')
    // The spending lever dropped and the run pressed again: the reading still shown is the old bundle's.
    const inFlight = probability(plan, { whatIf: { pick: 'new', bundle: [lever(spendingStyle!)], view: null, landed: { tag: 'new', kind: 'reading', key: 'x', bundle, pair: view.many.value } } })
    expect(half(inFlight.halves.alternative)).toEqual(half(landed.halves.alternative))
    expect(inFlight.halves.alternative.rows.find((r) => r.kind === 'rule')!.rule!.priceReserve[0]!.price, 'and the box holds those words').toContain('this what-if’s spending')
  })
})

describe('the comparison cell, all retired, where either side holds a style: the counts the two rings print', () => {
  const nine = STYLED_RETIRED.higher.answer
  const OPENS = 'These differ only in how spending reacts to the markets.'
  const kept = (name: string, ...levers: WhatIfLeverV6[]): KeptWhatIfV6 => ({ id: name, name, levers })
  const left = (bundle: readonly WhatIfLeverV6[], run: ModelAnswer): Partial<ProbabilityInput> => ({ whatIf: { pick: 'new', bundle, view: landedOn(run) } })
  const on = (k: KeptWhatIfV6, run: ModelAnswer): Pick<ProbabilityInput, 'compared'> => ({ compared: { pick: `kept:${k.id}`, bundle: k.levers, view: landedOn(run) } })
  const EIGHT = kept('At 8%', lever(G8))
  const FLOOR = kept('on a floor', lever(FC))
  const PACE = kept('Keep pace', lever(null))
  const record = { record: { action: { policy: 'proportional', rothConversion: { kind: 'none' } } } as unknown as SavedRecommendationV3, status: { current: true } } as unknown as NonNullable<ProbabilityInput['record']>
  const pick = recommendationBundle(record.record)!
  const unstyled = UNSTYLED.retired
  const run = STYLED_RETIRED
  /** The run-outs and the typical shares that follow the counts, on a pair of two styles or of a style and another lever. */
  const rest = /^(With its own spending style, .*|When Alex is 90, .*)?$/

  it.each([
    ['one style, one set of settings, apart', nine, left([LESS], run.sameMore.answer), [], 'With Guardrails, your plan reads 9 of 10 and new what-if reads 7 of 10.'],
    ['…alike', nine, left([LESS], run.higherFewAtEssentials.answer), [], 'Both read 9 of 10 with Guardrails.'],
    ['one style, two settings, apart (the settings alone)', nine, left([lever(G8)], run.lower.answer), [], `${OPENS} With Guardrails, each on its own settings, your plan reads 9 of 10 and new what-if reads 4 of 10.`],
    ['…alike, with another lever', nine, left([LESS, lever(G8)], run.higherFewAtEssentials.answer), [], 'Both read 9 of 10, each with its own Guardrails settings.'],
    ['two styles, apart', nine, left([lever(FC)], run.higherBothLimits.answer), [], `${OPENS} Your plan reads 9 of 10 with Guardrails; new what-if reads 8 of 10 with Floor and Ceiling.`],
    ['…alike, with another lever', nine, left([LESS, lever(FC)], run.sameAtEssentials.answer), [], 'Both read 9 of 10, each with its own spending style.'],
    ['your plan’s side alone holds one, apart', nine, left([lever(null)], unstyled), [], `${OPENS} Your plan reads 9 of 10 with Guardrails; new what-if reads 7 of 10 without it.`],
    ['…alike, with another lever', run.sameFewer.answer, left([LESS, lever(null)], STYLED_ENTERED.hold.answer), [], 'Both read 9 of 10, your plan with Guardrails and new what-if without it.'],
    ['the other side alone holds one, apart', unstyled, left([lever(G)], nine), [], `${OPENS} New what-if reads 9 of 10 with Guardrails; your plan reads 7 of 10 without it.`],
    ['…alike, with another lever', unstyled, left([LESS, lever(G)], run.sameMore.answer), [], 'Both read 7 of 10, new what-if with Guardrails and your plan without it.'],
    ['your plan on the left, beside a kept what-if', nine, on(EIGHT, run.lower.answer), [EIGHT], `${OPENS} With Guardrails, each on its own settings, your plan reads 9 of 10 and At 8% reads 4 of 10.`],
    ['…one that holds none', nine, on(PACE, unstyled), [PACE], `${OPENS} Your plan reads 9 of 10 with Guardrails; Keep pace reads 7 of 10 without it.`],
    ['two kept what-ifs, neither your plan, each name as it was typed', nine, { whatIf: { pick: `kept:${EIGHT.id}`, bundle: EIGHT.levers, view: landedOn(run.lower.answer) }, ...on(FLOOR, run.higherBothLimits.answer) }, [EIGHT, FLOOR], `${OPENS} on a floor reads 8 of 10 with Floor and Ceiling; At 8% reads 4 of 10 with Guardrails.`],
    ['Recommended beside your plan, alike', nine, { record, whatIf: { pick: 'recommended', bundle: pick, view: landedOn(run.higherFewAtEssentials.answer) } }, [], 'Both read 9 of 10 with Guardrails.'],
    ['…higher', run.sameMore.answer, { record, whatIf: { pick: 'recommended', bundle: pick, view: landedOn(nine) } }, [], 'With Guardrails, your plan reads 7 of 10 and Recommended reads 9 of 10.'],
    ['…lower, on either side', nine, { record, compared: { pick: 'recommended', bundle: pick, view: landedOn(run.sameMore.answer) } }, [], 'With your Guardrails, Recommended reads lower than your plan: 7 of 10 against 9 of 10.'],
  ] as readonly (readonly [string, ModelAnswer, Partial<ProbabilityInput>, readonly KeptWhatIfV6[], string])[])('%s', (_name, plan, over, list, words) => {
    const v = probability(plan, over, list)
    const cell = v.metrics.difference!
    expect(cell.startsWith(words), cell).toBe(true)
    expect(cell.slice(words.length).trim(), 'then only the run-outs and the typical shares').toMatch(rest)
    expect(v.metrics.differenceReserve.length, 'held from the first frame').toBeGreaterThanOrEqual(cell.length)
    // The same reserve before the runs land, so the landing moves nothing.
    const before = probability(plan, { ...over, ...(over.whatIf !== undefined ? { whatIf: { ...over.whatIf, view: null } } : {}), ...(over.compared !== undefined ? { compared: { ...over.compared, view: null } } : {}) }, list)
    expect(before.metrics.difference).toBeNull()
    expect(before.metrics.differenceReserve).toBe(v.metrics.differenceReserve)
    // Each count the cell gives is the one that side's ring prints, over the count without its style and over its cost.
    for (const side of ['alternative', 'compared'] as const) {
      const h = half(v.halves[side])
      expect(cell, side).toContain(h.ring[0]!)
      if (h.row === null) continue
      expect(h.row, side).toMatch(/^Without (Guardrails|Floor and Ceiling): \d of 10$/)
      const costed = h.price !== null || NAMES_CUT.test(h.caption!) || /the count is lower than/.test(h.caption!) || v.halves[side].title === 'Your plan' || (side === 'alternative' && over.whatIf === undefined)
      expect(costed, `${side}: ${h.caption}`).toBe(true)
    }
  })

  it('one side’s style not worked out: the pair as entered, and the side that was read keeps its ring on its style', () => {
    const { failed } = STYLED_ENTERED
    // Your plan read, the what-if's pass failed.
    const what = probability(nine, left([LESS], failed.answer))
    expect(what.metrics.difference).toBe('Both read 7 of 10 with spending as entered.')
    expect([half(what.halves.compared).ring, half(what.halves.alternative)]).toEqual([
      ['9 of 10', 'On track'],
      { ring: ['7 of 10', 'On the line'], row: 'With Guardrails: not worked out', price: null, caption: 'Guardrails isn’t worked out in this run. The ring shows this what-if as entered, without it.' },
    ])
    // Your plan's failed, the what-if read; a style and another lever: the cell says whose is not worked out.
    const plan = probability(failed.answer, left([LESS, lever(FC)], run.higherBothLimits.answer))
    expect(plan.metrics.difference).toBe('Both read 7 of 10 with spending as entered; the reading with Guardrails under Your plan is not worked out; its row says why.')
    expect([half(plan.halves.compared).ring[0], half(plan.halves.alternative).ring[0]]).toEqual(['7 of 10', '8 of 10'])
    // A pair that differs in its style alone keeps its own sentence, and no count.
    const styleOnly = probability(nine, left([lever(FC)], failed.answer))
    expect(styleOnly.metrics.difference).toBe(`${OPENS} The reading with Guardrails under New what-if is not worked out; its row says why.`)
    for (const v of [what, plan, styleOnly]) expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
  })

  it('no style on either side: today’s line, and nothing of a style in the cell or its reserve', () => {
    const v = probability(unstyled, left([LESS], STYLED_ENTERED.hold.answer))
    const { rule: _unread, ...noRule } = headlineExtras((answered(STYLED_ENTERED.hold.answer) as Extract<Answered, { kind: 'headline' }>).result)
    expect(noRule, '[test setup] no style’s reading on the run').not.toHaveProperty('rule')
    expect(v.metrics.difference).toBe('Your plan reads 7 of 10; new what-if reads 9 of 10.')
    expect(v.metrics.differenceReserve).not.toMatch(/Guardrails|Floor and Ceiling|as entered/)
  })
})

describe('the plan’s own clauses beside a ring that reads its style', () => {
  /** `answer` with the engine's dollar reading in `direction`, the spend solve sized where asked. */
  const clause = (f: { readonly answer: ModelAnswer }, direction: 'room' | 'trim' | 'on-the-line', sized?: readonly [number, number]) => {
    const a = answered(f.answer)
    if (a.kind !== 'headline') throw new Error('[test setup]')
    const answer = { ...a, result: { ...a.result, dollar: { ...a.result.dollar, direction, spendPerMonthReal: 6_500 } } } as ModelAnswer
    const year = a.draft.startCalendarYear
    const spend = sized === undefined ? { kind: 'pending' } : { kind: 'resolved', outcome: { kind: 'sized', direction, monthlyReal: sized[0], failedAtMonthlyReal: sized[1] } }
    const snapshot = { draft: a.draft, answer, solve: { kind: 'idle' }, spend, refiguring: false, runningInWorker: false } as unknown as MemoryModelSnapshot
    const v = probabilityView({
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
    if (v.kind !== 'reading') throw new Error('[test setup]')
    return v.metrics
  }

  it('room to spend more leaves where the style’s count is lower than the plan’s without it, with its held line and nothing to speak; it stays where the count is as high', () => {
    for (const f of [STYLED_RETIRED.lower, STYLED_RETIRED.ceiling]) {
      for (const m of [clause(f, 'room'), clause(f, 'room', [7_100, 7_200])]) {
        expect([m.noClause, m.clauseReserve, m.spend], f.name).toEqual([true, undefined, undefined])
        expect(m.lines.join(' '), f.name).not.toMatch(/room to spend|start to sit close/)
      }
    }
    for (const f of [STYLED_RETIRED.higherToTop, STYLED_RETIRED.sameAlike]) {
      const m = clause(f, 'room', [7_100, 7_200])
      const rule = planRuleName(answered(f.answer).draft)!
      expect(m.noClause, f.name).toBeUndefined()
      expect(m.lines[0], f.name).toBe(
        `With spending as entered, without ${rule}, there looks to be room to spend more than $6,500 a month. At about $7,100 a month, your plan would still read on track. Above that, it starts to sit close to the line.`,
      )
      expect(m.clauseReserve!.length).toBeGreaterThanOrEqual(m.lines[0]!.length)
    }
  })

  it('the hold and the sized trim name the plan without its style; a style not worked out keeps today’s words', () => {
    expect(clause(STYLED_RETIRED.higher, 'on-the-line').lines[0]).toBe('Without Guardrails, your plan sits close to the line — small changes tip it either way.')
    expect(clause(STYLED_ENTERED.failed, 'on-the-line').lines[0]).toBe('With spending as entered, your plan sits close to the line — small changes tip it either way.')
    const TRIM = 'With spending as entered, without Guardrails, spending less than $6,500 a month would let your plan cover more futures. At about $5,000 a month, it would read on track'
    const trim = clause(STYLED_RETIRED.higherHalfRanOut, 'trim', [5_000, 5_100])
    expect(trim.lines[0]).toBe(`${TRIM} without Guardrails.`)
    expect(trim.clauseReserve!.length).toBeGreaterThanOrEqual(trim.lines[0]!.length)
  })
})
