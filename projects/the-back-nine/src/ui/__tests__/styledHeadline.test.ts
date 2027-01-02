/**
 * The main answer of a plan that holds a spending style, read on every host at once. One answer composes each of them:
 * Snapshot's ring card, the line over the Analysis tabs, the answer pinned over Cash Flows (its box, its page words, its
 * reserve), speech, Cash Flows' own line and its file's, and the two pages whose table gives the count both ways, Stress Test
 * and Social Security's Summary. Still working, three more that draw the style's year with no
 * ring of their own: Goals' stop tile, Health Care's stop line, and the plan-side line of the downloaded pair beside a
 * stop-year lever.
 *
 * Then Probability's halves, on both routes: your plan's, on either side and held under a run in flight, and a what-if's, a
 * kept one's and Recommended's beside it, with the cell that compares the two. Each ring that reads a style stands over the
 * count without it and over what it costs.
 *
 * WHY ONE SWEEP. A host that takes the count or the date with the style and drops what it costs still compiles, and shows a
 * better answer for free; a host that reads the other one prints a true-looking number. Neither shows on one page alone. A
 * new host of the answer needs its row here.
 *
 * The households are recorded runs (`styledAnswers.ts`). Every count, lead and price is typed there by hand, never taken
 * from the composer.
 */
import { describe, expect, it } from 'vitest'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { Headline, KeptWhatIfV6, SavedRecommendationV3, SpendingStyleV15, WhatIfLeverV6 } from '@shared/model'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import { offsetReading } from '@engine/dateSearch'
import { composeAnswerNotes } from '../answerNotes'
import { simulate } from '@engine/simulate'
import type { LedgerYearRow } from '@shared/model'
import { planClockAnchor } from '../bandAnnotations'
import { workingPrice } from '../headlineWords'
import { futuresOf } from '../ruleFigures'
import { cashFlowsRuleScope, planRuleScope, planRuleScopeAlone, snapshotRuleScope } from '../ruleScope'
import { snapshotView } from '../screens/dashboard/snapshotView'
import { blueprintView } from '../screens/profile/blueprintView'
import { cashFlowsView } from '../screens/retirement/cashFlowsView'
import { healthCareView } from '../screens/retirement/healthCareView'
import { headlineSideFor, styleLaneFor, tableRunFor, type TableMeta, type TableRun, type ViewRequest } from '../workbench/tableRun'
import { styleName } from '../spendingStyleName'
import { probabilityView, type HalfView, type ProbabilityInput } from '../screens/retirement/probabilityView'
import { claimPeople, claimsSummaryView, type ClaimStrategy } from '../screens/retirement/socialSecurityView'
import { stressView } from '../screens/retirement/stressView'
import { planRuleName } from '../spendingStyleName'
import { pinnedLines, pinnedPageWords, reserveForms } from '../workbench/pinnedLines'
import { START_SETTINGS } from '../workbench/useStress'
import { recommendationBundle } from '../workbench/railChrome'
import { headlineExtras, headlineReadingFor, hostReadingFor, planReadingFor, type RuledPair, type WhatIfSlotView } from '../workbench/whatIfRun'
import { atTypedStop, RETIRED_SAID, STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING, UNSTYLED, WORKING_SAID, type StyledAnswer, type StyledEntered } from './styledAnswers'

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
    planRuleSteady: null,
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
  const read = hostReadingFor(answer)
  const stress = stressView({
    ...(read.kind === 'retired' || read.kind === 'working' ? { styled: read } : {}),
    startCalendarYear: year,
    plan,
    planClockYears: 0,
    offers: { 'drop-now': null, 'drop-at-retirement': null, 'higher-taxes': null, 'social-security': null, 'longer-life': null, 'higher-inflation': null, 'out-of-pocket': null, 'subsidy-rules': null, 'health-premiums': null, 'lower-returns': null },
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
    odds: analysis.odds,
    ruleDate: analysis.ruleDate,
    pinned,
    pageWords: pinnedPageWords(snapshot, year, false).words,
    reserve: reserveForms(snapshot, year),
    cashFlows: cashFlowsRuleScope(answer, { kind: 'plan' }),
    file: cashFlowsRuleScope(answer, { kind: 'plan' }, true),
    baseline: stress.bars.find((b) => b.role === 'baseline')?.count,
    stressRow: stress.table?.rows[0],
    stressIntro: stress.intro,
    socialSecurity: claimsOf(answer),
  }
}

/** Social Security's Summary, your plan's own ages alone (some of these households have no other choice left): its bar's odds and
 *  its table row. Its dollars are made up. */
function claimsOf(answer: Answered) {
  const { draft } = answer
  const read = hostReadingFor(answer)
  const styled = read.kind === 'retired' || read.kind === 'working' ? read : undefined
  const people = claimPeople(draft)
  const meta = { people: people.map((p) => ({ label: p.words.label, mid: p.words.mid, possessive: p.words.possessive, currentAge: p.currentAge, lastAge: p.currentAge })), route: 'spine', track: 'full', startCalendarYear: draft.startCalendarYear } as unknown as TableMeta
  const plan = { id: 'plan', label: 'Your plan’s ages', phrase: 'your plan’s ages', ages: people.map((p) => p.planAge), bundle: [] } as unknown as ClaimStrategy
  const view = claimsSummaryView({
    notes: { choices: { kind: 'choices', people, strategies: [plan], fixed: [], coincide: [] }, stateClause: null, planClockYears: 0, rule: planRuleName(draft), ...(styled !== undefined ? { styled } : {}) },
    rows: { plan: { kind: 'ready', rows: [{ socialSecurity: 30_000 } as LedgerYearRow], meta, after: null, answerKey: 'a', updating: false } },
    readings: { plan: { kind: 'ready', reading: styled?.entered ?? planReadingFor(answer)!, ...(styled !== undefined ? { styled: { kind: 'read', pair: styled } as const } : {}), updating: false } },
  })
  if (view.kind !== 'bars') throw new Error(`[test setup] Social Security: ${view.words}`)
  return { odds: view.bars[0]!.odds, row: view.table?.rows[0], line: view.oddsLine }
}

/** One view's steady rows through the engine, as a lane hands them over. */
const steadyRowsOf = (view: ViewRequest): readonly LedgerYearRow[] => {
  if (view.kind !== 'run') throw new Error('[test setup] the steady view was refused')
  const r = simulate(view.request.params, view.request.seed, view.request.options)
  if (r.indeterminate || r.infeasible || r.distribution.ledgerRows === undefined) throw new Error('[test setup] no rows')
  return r.distribution.ledgerRows
}

/** Still working, the three hosts that draw the style's year with no ring of their own, as the shell composes them. */
function workingHosts(given: ModelAnswer) {
  const answer = answered(given)
  if (answer.kind !== 'date') throw new Error('[test setup] a still-working answer')
  const { draft } = answer
  const year = draft.startCalendarYear
  const reading = hostReadingFor(answer)
  // Goals' stop tiles: the first working person's carries the price, the second's never repeats it.
  const goals = blueprintView({ draft, tab: 'goals', readOnly: false, agedBalancesYear: undefined, answer, refiguring: false, anchor: planClockAnchor(year, year), ruleClause: planRuleScopeAlone(answer, true) })
  const tiles = goals.body.kind === 'goals' ? [...goals.body.groups.flatMap((g) => g.tiles), ...(goals.body.after?.groups.flatMap((g) => g.tiles) ?? [])] : []
  const stopTiles = draft.people.flatMap((p, i) => (p.workStatus === 'working' ? tiles.filter((t) => t.id === `retirement-${i}`) : []))
  // Health Care: the style's lane's steady rows, as the shell hands them over while the answer reads the style.
  const lane = styleLaneFor(answer, 'headline')
  if (lane === undefined) throw new Error('[test setup] no lane')
  const health = healthCareView({
    answer: { kind: 'date', draft, atDate: undefined, typed: false, provisional: false },
    steady: { kind: 'lane', rows: steadyRowsOf(lane.views.steady), meta: lane.meta, updating: false, rule: styleName(draft.spendingStyle!.style), price: workingPrice(reading) },
    todayEpochDay: 20_454,
    sincePlanBuilt: 0,
    refiguring: false,
    timeAxis: 'ages',
    estimate: [],
    conversionCounter: { kind: 'none' },
    ruleClause: planRuleScope(answer),
  })
  // The downloaded pair beside a stop-year lever: your plan's side at the year its rings read (the table's rows, where that is
  // the same year and track), the what-if's at a year of its own.
  const table = tableRunFor(answer)
  const held = headlineSideFor(answer)
  if (table.kind !== 'run' || held === undefined) throw new Error('[test setup] no table, or no side at the headline year')
  const side: Extract<TableRun, { kind: 'run' }> = held.run
  const rows = steadyRowsOf((held.ownRun ? held.run : table).views.steady)
  const leverYear = side.meta.stopYear! === year + 10 ? year + 9 : side.meta.stopYear! + 1
  const ready = (meta: typeof side.meta) => ({ kind: 'ready' as const, rows, after: null, meta, updating: false, answerKey: side.key })
  const pair = cashFlowsView({
    tab: 'summary',
    drill: null,
    maps: { t: null, choice: 'flow' },
    readOnly: false,
    accounts: 'end',
    future: 'steady',
    pick: 'paired',
    offers: { working: 'New what-if', kept: [], recommended: false, paired: 'New what-if' },
    plan: ready(side.meta),
    other: ready({ ...table.meta, stopYear: leverYear, stopFrom: 'lever' }),
    otherName: 'New what-if',
    roughYears: { start: 1966, end: 1995, years: 30, dropStart: 1973 },
    wallCalendarYear: year,
    stateClause: null,
    planPrice: workingPrice(reading),
  })
  return { goals, stopTiles, health, pair }
}

/** Every sentence those hosts print or speak (not the two pages whose table gives the count both ways). */
const said = (h: ReturnType<typeof hosts>): readonly string[] => {
  const { ring, card, intro, pinned, pageWords, reserve, cashFlows, file } = h
  const view = card.view.kind === 'reading' ? card.view : undefined
  return [
    ...[ring.centre, ring.caption, ring.note, view?.lead, ...(view?.lines ?? []), card.basis, card.row, card.price?.words, card.unread, card.closeToLine, card.ruleClause],
    ...[intro.lead, intro.leadReserve, intro.price, intro.priceReserve, intro.where?.here, intro.where?.elsewhere, ...intro.lines.here, ...intro.lines.elsewhere],
    ...[pinned.lead, pinned.price, pinned.second, pinned.spoken, pageWords, ...reserve.leads, ...reserve.prices, ...reserve.seconds, cashFlows, file],
  ].filter((s): s is string => typeof s === 'string')
}

const RETIRED: Readonly<Record<string, StyledAnswer>> = STYLED_RETIRED
const WORKING: Readonly<Record<string, StyledAnswer>> = STYLED_WORKING
type WorkingKey = keyof typeof STYLED_WORKING
const ENTERED: readonly StyledEntered[] = [STYLED_ENTERED.failed, STYLED_ENTERED.hold, STYLED_ENTERED.noSavings]
const PRICE = /less spending: /i

/** Stress Test: your plan's bar and its table row give the count with the style, the row the count without it, and the cuts
 *  wherever a price is owed. Floor and Ceiling's words are the lead's price itself; Guardrails' rows count the futures below
 *  the plan (the like-for-like form), so its bars compare. */
function stressReads(h: ReturnType<typeof hosts>, rule: string, count: string, without: string, price: string | null): void {
  expect([h.baseline, h.stressRow?.with, h.stressRow?.without], 'Stress Test’s own bar and row').toEqual([count, count, without])
  expect(h.stressIntro.endsWith(`Every bar uses your ${rule}.`), h.stressIntro).toBe(true)
  const cost = h.stressRow!.cost
  if (price !== null && rule === 'Floor and Ceiling') expect(`The cost is less spending: ${cost.charAt(0).toLowerCase()}${cost.slice(1)}`).toBe(price)
  else if (price !== null) expect(cost, 'a count with the style never stands without its cuts').toMatch(/futures? (have|has) a year below your plan|^Every future has a year below your plan/)
  else expect(cost).not.toBe('')
  // Social Security's Summary says the same three things of your plan's own ages.
  const { odds, row, line } = h.socialSecurity
  expect([odds, row?.with, row?.without, row?.cost], 'Social Security’s own bar and row').toEqual([count, count, without, cost])
  expect(line.startsWith(`With ${rule}, your plan’s odds with its own age`), line).toBe(true)
}

describe('all retired, the style read: one answer on every host', () => {
  it.each(Object.keys(STYLED_RETIRED) as (keyof typeof STYLED_RETIRED)[])('%s', (key) => {
    const f = RETIRED[key]!
    const { lead, row } = RETIRED_SAID[key]
    const { count, without, price } = f.expect
    const rule = planRuleName(answered(f.answer).draft)!
    const h = hosts(f.answer)

    // The count with the style, in the ring and in every lead; both counts and the cuts on the two pages with a table.
    expect(h.ring.centre, 'Snapshot’s ring').toBe(count)
    expect(h.card.basis?.startsWith(`With your ${rule}, your money lasts in ${count} futures`), h.card.basis ?? 'no basis').toBe(true)
    expect(lead, '[test setup] the typed lead gives the typed count').toContain(`your money lasts in ${count} futures`)
    expect([h.intro.lead, h.pinned.lead], 'the Analysis tabs, and the pinned answer').toEqual([lead, lead])
    stressReads(h, rule, count, without, price)

    // The price, word for word wherever the count is, or nowhere at all.
    expect(row === null, '[test setup] one state, one answer to whether a price is owed').toBe(price === null)
    expect([h.card.price, h.pinned.price, h.intro.price]).toEqual([price === null ? null : { words: price, under: 'ring' }, price, row])
    expect([h.intro.priceSeat, h.card.row], 'beside the tabs, and the sentence under Snapshot’s ring already gives both counts').toEqual(['tabs', null])
    expect(h.pinned.spoken, 'speech opens with the lead and holds the price').toBe(price === null ? lead : `${lead} ${price}`)
    expect(h.pageWords).toBe(h.pinned.spoken)
    expect(h.reserve.leads).toHaveLength(1)
    expect(h.reserve.prices, 'a line held only where one is owed').toHaveLength(price === null ? 0 : 1)
    if (price === null) {
      expect(said(h).filter((s) => PRICE.test(s)), 'no price on any host').toEqual([])
      expect(h.intro.where, 'the tabs’ row says where to read it').toBeDefined()
    } else expect(h.intro.where, 'a priced row points nowhere').toBeUndefined()

    // No host calls every figure the plan as entered under a count that is not.
    for (const s of said(h)) {
      expect(s, 'typed with curly apostrophes').not.toContain("'")
      if (s !== h.file) expect(s).not.toMatch(/(^|[.:] )Every figure on this page/)
    }
    expect(h.card.ruleClause?.startsWith(`Every other figure on this page uses spending as entered, without ${rule}.`), h.card.ruleClause ?? '').toBe(true)
    expect(h.cashFlows?.startsWith(`Apart from the answer pinned at the top, every figure on this page uses spending as entered, without ${rule}. That’s because `), h.cashFlows ?? '').toBe(true)
    expect(h.file?.startsWith(`Every figure on this page uses spending as entered, without ${rule}. That’s because `), 'no answer is pinned over the file').toBe(true)
  })

  it('the top grade: “Well on track” on each host that prints a grade, with a style and with none', () => {
    const top = Object.values(RETIRED).filter((f) => f.expect.count === 'better than 9 of 10')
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
      expect([twin.ring.caption, twin.intro.lead.split(':')[0], twin.pinned.lead.split(':')[0]], f.name).toEqual(['Well on track', 'Well on track', 'Well on track'])
    }
  })
})

describe('all retired, the style not worked out: the plan as entered on every host, and that it is not worked out', () => {
  it.each(ENTERED.map((f) => [f.name, f] as const))('%s', (_name, f) => {
    const h = hosts(f.answer)
    const rule = planRuleName(answered(f.answer).draft)!
    expect([h.ring.centre, h.baseline, h.socialSecurity.odds, h.socialSecurity.row]).toEqual([f.expect.count, f.expect.count, f.expect.count, undefined])
    expect(h.intro.lead.endsWith(`: your money lasts in ${f.expect.count} futures without your ${rule}, which isn’t worked out.`), h.intro.lead).toBe(true)
    expect([h.pinned.lead, h.pinned.spoken, h.pageWords]).toEqual([h.intro.lead, h.intro.lead, h.intro.lead])
    expect([h.card.basis, h.card.price, h.pinned.price, h.intro.price, h.reserve.prices]).toEqual([null, null, null, null, []])
    expect(said(h).filter((s) => PRICE.test(s))).toEqual([])
    expect(h.card.unread ?? 'no reason').toMatch(new RegExp(`^B9 (?:couldn|can)’t work out the count with ${rule}`))
    expect(h.card.ruleClause).toBe(`Every figure on this page uses spending as entered, without ${rule}.`)
    expect(h.cashFlows?.startsWith(`Every figure on this page uses spending as entered, without ${rule}. That’s because `)).toBe(true)
    expect(h.intro.where).toEqual({ here: 'Why is under your plan’s ring.', elsewhere: 'Probability says why.' })
  })
})

/** The words that stand, one after another, or null where none does. */
const joined = (...parts: readonly (string | null | undefined)[]): string | null => {
  const words = parts.filter((p): p is string => typeof p === 'string')
  return words.length === 0 ? null : words.join(' ')
}
/** A date lead as a host with a ring prints it: the ring gives the odds, so the brackets go. */
const ringed = (lead: string): string => lead.replace(/ \((about|better)[^)]*\)/, '')
/** Where nothing over Snapshot's ring gives the count without the style (S6): no odds in the date's words, or on one date the
 *  run-outs in their place. */
const ROW_ON_SNAPSHOT: readonly string[] = ['later', 'laterEven', 'noneWith', 'noneWithGap', 'neither', 'neitherFloorCeiling', 'neitherEarlier', 'neitherLower', 'sameEveryFuture', 'sameFewer', 'sameMore'] satisfies WorkingKey[]

describe('still working, the style read: one date on every host, and the ring in its year', () => {
  it.each(Object.keys(STYLED_WORKING) as WorkingKey[])('%s', (key) => {
    const f = WORKING[key]!
    const { state, count, without, year, price } = f.expect
    const { lead, line, after, essentials } = WORKING_SAID[key]
    const rule = planRuleName(answered(f.answer).draft)!
    const h = hosts(f.answer)
    const noDate = state === 'neither' || state === 'none-with'
    const under = noDate ? null : joined(price, after)

    // The ring reads the style's count, in the headline's year, with no note of another basis.
    expect(h.ring, 'Snapshot’s ring').toMatchObject({ centre: count, caption: `if you stop in ${year}` })
    expect(h.ring.note).toBeUndefined()
    if (h.card.view.kind !== 'reading') throw new Error('[test setup]')
    expect([h.card.view.lead, h.intro.lead], 'Snapshot and the Analysis tabs').toEqual([ringed(lead), ringed(lead)])
    expect([h.pinned.lead, h.reserve.leads.length]).toEqual([lead, 1])

    // The price, word for word with the date, or with the count under the ring where there is no date; nowhere where none is
    // owed.
    expect([h.pinned.price, h.intro.price, h.intro.priceSeat]).toEqual([under, joined(line, after), 'lead'])
    expect(h.reserve.prices, 'a line held only where one stands').toHaveLength(under === null ? 0 : 1)
    expect(h.intro.priceReserve === undefined, 'and its widest figures').toBe(under === null)
    expect(h.card.price).toEqual(noDate ? (price === null ? null : { words: price, under: 'ring' }) : under === null ? null : { words: under, under: 'date' })
    expect(h.card.row).toBe(ROW_ON_SNAPSHOT.includes(key) ? `Without ${rule}: ${without}` : null)
    expect(h.card.basis, 'the retired route’s sentence').toBeNull()
    expect(h.intro.where, 'a date read with the style points nowhere').toBeUndefined()

    stressReads(h, rule, count, without, price)

    // Speech: the lead, the price and the essentials' date, whole, and the page's own words hold all of it.
    expect(h.pinned.spoken).toBe(joined(lead, under, essentials))
    expect(h.pageWords).toBe(joined(lead, under, h.pinned.second))
    if (essentials !== undefined) for (const notes of [[h.pinned.second], h.intro.lines.here, h.intro.lines.elsewhere, h.card.view.lines!]) expect(notes.at(-1)?.endsWith(essentials)).toBe(true)

    // Owed and printed are one thing, on each host that gives the ruled count or date.
    for (const [where, words] of [['the tabs', h.intro.price], ['the pinned answer', h.pinned.price], ['speech', h.pinned.spoken], ['Snapshot', h.card.price?.words]] as const) {
      const owed = price !== null && (where === 'Snapshot' || !noDate)
      expect(PRICE.test(words ?? ''), where).toBe(owed)
    }
    for (const s of said(h)) {
      expect(s).not.toMatch(/with spending as entered, without .* — /)
      expect(s, 'typed with curly apostrophes').not.toContain("'")
      expect(s, 'the style’s own dips are never put down to health costs').not.toContain('health costs before Medicare')
      if (s !== h.file) expect(s).not.toMatch(/(^|[.:] )Every figure on this page/)
    }
    // S13: the dials read the style too, and the fan names itself, so Snapshot has no line on its figures.
    expect(h.card.ruleClause).toBeNull()
    const essentialsOnly = key === 'onlyWithEssentials'
    const basis = `on this page ${essentialsOnly ? 'is' : 'uses spending as entered,'} without ${rule}. That’s because `
    expect(h.cashFlows?.startsWith(`Apart from the answer pinned at the top, every figure ${basis}`), h.cashFlows ?? '').toBe(true)
    expect(h.file?.startsWith(`Every figure ${basis}`), 'no answer is pinned over the file').toBe(true)
  })

  it.each(Object.keys(STYLED_WORKING) as WorkingKey[])('%s: Goals’ stop tile, Health Care’s stop line and the downloaded pair’s plan side carry the price it is owed, or none', (key) => {
    const f = WORKING[key]!
    const { state, year, price } = f.expect
    const { lead, after } = WORKING_SAID[key]
    const rule = planRuleName(answered(f.answer).draft)!
    const noDate = state === 'neither' || state === 'none-with'
    const w = workingHosts(f.answer)
    // Goals: the composer's lead with the date's odds after the style's name (S7), the pinned answer's own words; the price
    // once, on the first stop tile; with no date, the lead, no year and no price.
    const [first, ...rest] = w.stopTiles
    expect(first?.value, 'Goals’ lead').toBe(lead)
    expect(first?.price ?? null, 'Goals’ price').toBe(noDate ? null : joined(price, after))
    for (const t of rest) expect([t.value, t.price], 'the second stop tile: the lead, never the price again').toEqual([lead, undefined])
    const groups = w.goals.body.kind === 'goals' ? w.goals.body.groups : []
    expect(groups.some((g) => g.label === String(year) && g.tiles.some((t) => t.id === first?.id)), 'a dated tile sits in its year').toBe(!noDate)
    expect(w.goals.notes, 'no page line on Goals while its tile reads the style (S13)').toEqual([])
    // Health Care: its stop line names the style's year, then the price where one is owed; no page line (S13).
    if (w.health.kind !== 'charts') throw new Error('[test setup] Health Care drew no charts')
    const stop = w.health.footnotes.find((n) => n.startsWith('On this page, you stop working in') || n.startsWith(`With ${rule}, B9 found no date`))
    const line = noDate
      ? `With ${rule}, B9 found no date through ${year}. So on this page, you stop working in ${year}, the last year B9 tries.`
      : `On this page, you stop working in ${year}, which is your date with ${rule}.`
    expect(stop, 'Health Care’s stop line').toBe(joined(line, price))
    expect(w.health.footnotes.join(' '), 'never the plain date’s words, nor a page line').not.toMatch(/which is your date\.|Every figure on this page/)
    // The pair's file: your plan's line names the year its rings read and ends with the price where one is owed; the page
    // keeps the line alone, under the answer pinned above it.
    const planLine = w.pair.lines.find((l) => l.startsWith('Your plan: you stop working in'))
    expect(planLine?.startsWith(`Your plan: you stop working in ${year}, `), planLine).toBe(true)
    expect(PRICE.test(w.pair.lines.join(' ')), 'the page’s lines carry no price').toBe(false)
    expect(w.pair.csv?.includes(price === null ? 'less spending' : `${planLine} ${price}`), 'the file’s').toBe(price !== null)
  })

  it('[non-vacuity] prices under a date, under a ring and none at all are each among them', () => {
    const at = (Object.keys(STYLED_WORKING) as WorkingKey[]).map((key) => hosts(WORKING[key]!.answer).card.price?.under ?? 'none')
    for (const seat of ['date', 'ring', 'none']) expect(at.filter((x) => x === seat).length, seat).toBeGreaterThan(2)
  })

  it('a first, quick answer: the same words, with its tag', () => {
    const a = answered(STYLED_WORKING.sooner.answer)
    const quick = hosts({ ...a, tier: 'provisional' } as ModelAnswer)
    const final = hosts(a)
    expect([quick.intro.eyebrow, quick.pinned.status, final.intro.eyebrow, final.pinned.status]).toEqual(['An early answer: B9 is still checking it', 'An early answer: B9 is still checking it', undefined, undefined])
    expect([quick.intro.lead, quick.intro.price, quick.pinned.spoken, quick.card.price, quick.ring]).toEqual([final.intro.lead, final.intro.price, final.pinned.spoken, final.card.price, final.ring])
  })

  it('on a split budget with both dates found, the essentials’ line stays: under the tabs and in the pinned answer, and not on Snapshot', () => {
    const LINE = 'If you cut your spending to the essentials alone for good, stopping around 2028 would have about 9 of 10 odds.'
    for (const f of [STYLED_WORKING.sooner, STYLED_WORKING.soonerFloorCeiling]) {
      const h = hosts(f.answer)
      expect([h.intro.lines, h.pinned.second], f.name).toEqual([{ here: [LINE], elsewhere: [LINE] }, LINE])
      expect(h.card.view.kind === 'reading' && h.card.view.lines, f.name).toEqual([])
      expect(h.pinned.spoken, 'never spoken: the composer speaks the essentials’ date only where it is the only one').not.toContain(LINE)
    }
  })
})

/** Probability's key-metric column as `Probability.tsx` draws it at load, top to bottom, the caveat aside. */
const column = (v: ReturnType<typeof probability>): readonly string[] => {
  const { lines, noClause, difference, health } = v.metrics
  const [first, rest] = noClause === true ? [undefined, lines] : [lines[0], lines.slice(1)]
  return [first, v.ruleDate?.line, v.ruleDate?.caption, difference, health?.line, ...rest, ...v.footnotes].filter((l): l is string => typeof l === 'string')
}
const SAME = 'No changes yet: this side shows your plan.'
const NO_STATE_TAX = 'B9 doesn’t work out your state’s income tax yet. If it has one, that’s a real yearly bill. B9 counts no long-term care cost.'
/** The three Medicare notes, in the column in their own order since the finish plan's step 6 (the survivor's lines took the
 *  room under the halves). */
const MEDICARE_NOTES = [
  'Medicare’s premiums are Part B, any income surcharge, and a drug plan, Medigap or Medicare Advantage. B9 adds them on top of your spending, for the two of you.',
  'B9 doesn’t add a Part A premium, which few people pay. If you pay one, it belongs in “Retirement expenses”. B9 doesn’t work out your state’s income tax yet. If it has one, that’s a real yearly bill. B9 raises the premiums beyond Part B each year, faster than other prices. That growth is an estimate: Medigap has no official forecast. B9 counts no long-term care cost.',
  'The premiums beyond Part B here are B9’s figure, about $244 a month each today, not your bills. The real cost can be higher or lower. Many Medicare Advantage plans cost almost nothing.',
] as const
const GONE = 'After that, each one spends only what’s left of your income.'
const FACTS_AT = 'Its four facts are under the rings.'

describe('still working, Probability’s key-metric column: what the lead and its price leave out, each fact once', () => {
  it.each([
    ['sooner', [`Stopping in 2033 with Guardrails, your plan runs out of money in about 14 of 100 futures. ${GONE} Guardrails reacts to the markets. ${FACTS_AT}`, SAME, NO_STATE_TAX]],
    ['sameToday', [`Stopping in 2026 with Guardrails, your plan runs out of money in fewer than 1 of 100 futures. ${GONE} Guardrails reacts to the markets. ${FACTS_AT}`, SAME, ...MEDICARE_NOTES]],
    ['later', [`Stopping in 2032 with Guardrails, your plan runs out of money in about 15 of 100 futures. ${GONE} Guardrails reacts to the markets. ${FACTS_AT}`, SAME, ...MEDICARE_NOTES]],
    ['onlyWithEdge', ['The closest year without Floor and Ceiling: your money lasts in about 8 of 10 futures. A date needs 9 of 10 or better from then on.', `Stopping in 2036 with Floor and Ceiling, your plan runs out of money in about 14 of 100 futures. ${GONE} Floor and Ceiling reacts to the markets. ${FACTS_AT}`, SAME, NO_STATE_TAX]],
    ['noneWith', [`Stopping in 2036 with Guardrails, your plan runs out of money in about 15 of 100 futures. ${GONE} Guardrails reacts to the markets. ${FACTS_AT}`, SAME, NO_STATE_TAX]],
    ['neither', ['The closest year without Guardrails: your money lasts in about 7 of 10 futures. A date needs 9 of 10 or better from then on.', `Stopping in 2036 with Guardrails, your plan runs out of money in about 19 of 100 futures. ${GONE} Guardrails reacts to the markets. ${FACTS_AT}`, SAME, NO_STATE_TAX]],
  ] as const satisfies readonly (readonly [WorkingKey, readonly string[]])[])('%s, whole', (key, want) => {
    expect(column(probability(WORKING[key]!.answer))).toEqual(want)
  })

  it('the style not worked out, and the essentials’ own date', () => {
    expect(column(probability(STYLED_ENTERED.dateFailed.answer))).toEqual([
      'Stopping in 2035, without Guardrails: your money lasts in about 9 of 10 futures.',
      'Your date with Guardrails: not worked out.',
      'B9 couldn’t work out the count with Guardrails. The ring shows your plan without the style.',
      SAME,
      'Stopping a year sooner than around 2035, without Guardrails: your money lasts in about 8 of 10 futures.',
      NO_STATE_TAX,
    ])
    const v = probability(STYLED_ENTERED.essentials.answer)
    expect(column(v)).toEqual(['The closest year without Guardrails: your money lasts in about 5 of 10 futures. A date needs 9 of 10 or better from then on.', 'Guardrails reacts to the markets. It can’t repair a plan that runs out in a steady market.', SAME, NO_STATE_TAX])
    expect(v.facts).toMatchObject([{ heading: 'Your plan, with Guardrails: no date through 2036', facts: [], words: 'Its facts need a stop year. With Guardrails, your plan has none.' }])
  })

  it.each(Object.keys(STYLED_WORKING) as WorkingKey[])('%s: no price, no date, one run-out count and your plan named in it; the facts at the ring’s year, and the notes as one paragraph', (key) => {
    const f = WORKING[key]!
    const { state, count, year } = f.expect
    const rule = planRuleName(answered(f.answer).draft)!
    const noDate = state === 'neither' || state === 'none-with'
    const v = probability(f.answer)
    const words = column(v).filter((l) => !(MEDICARE_NOTES as readonly string[]).includes(l)).join(' ')
    // The rule that makes a date (S8's first sentence, S9's line) names no date of the plan's own.
    expect(words.replace(/A date needs/g, '')).not.toMatch(/less spending|typically|%|\baround\b|sooner|later than|today|\bdate\b|Not final/)
    expect(words.match(/Stopping in \d{4}/g), 'the ring’s year and no other').toEqual([`Stopping in ${year}`])
    expect(words.match(/your plan runs out of money in .*? futures\./g)).toHaveLength(1)
    expect(words.match(/runs? out of money/g)).toHaveLength(1)
    // Only where there is no date as entered, and then for the side without the style.
    const entered = state !== 'only-with' && state !== 'neither'
    expect(words.match(/The closest year.*? lasts in/g) ?? []).toEqual(entered ? [] : [`The closest year without ${rule}: your money lasts in`])
    expect(v.metrics.noClause).toBe(entered ? true : undefined)

    const odds = count === 'better than 9 of 10' ? 'better than 9 of 10 futures' : `about ${count} futures`
    const [group] = v.facts!
    expect(group!.heading).toBe(noDate ? `Stopping in ${year} with ${rule}, the last year B9 tries: ${odds}` : `Stopping at your date with ${rule}, ${year}: ${odds}`)
    expect(group!.facts).toHaveLength(4)
    expect(group!.facts[2]!.text.endsWith(` ${rule} can’t repair a plan that runs out in a steady market.`), 'fact 3 closes on it in every state').toBe(true)
    if (noDate) expect(JSON.stringify(group), 'a year that is no date is never called one').not.toMatch(/\bdate\b/)

    const h = hosts(f.answer)
    for (const lines of [h.intro.lines.here, h.intro.lines.elsewhere, h.card.view.kind === 'reading' ? h.card.view.lines! : []]) expect(lines.length).toBeLessThanOrEqual(1)
    expect(h.card.dateWithStyle).toBe(true)
  })

  it('the notes joined, on each host in its own voice: the edge, then the earlier years; the earlier years, then the essentials', () => {
    const EDGE = '2036 is the last year B9 tries, so no later year can confirm it.'
    const years = (price: string) =>
      `A date needs odds of 9 of 10 or better in its year and every later one. Stopping in 2031 to 2034 has those odds with your Guardrails. Stopping in 2035 doesn’t. Stopping in 2031 comes with less spending: ${price} That year without Guardrails: 5 of 10.`
    const edge = hosts(STYLED_WORKING.onlyWithEarlier.answer)
    const [strip, full] = [
      `${EDGE} ${years('typically 75% of plan in 2058. About 39 of 100 fall to what can’t be cut, typically for 13 years.')}`,
      `${EDGE} ${years('the middle future spends 75% of your plan when Alex is 90. About 39 of 100 futures fall to what can’t be cut, the middle one for 13 years.')}`,
    ]
    expect([edge.intro.lines, edge.card.view.kind === 'reading' && edge.card.view.lines, edge.pinned.second]).toEqual([{ here: [strip], elsewhere: [strip] }, [full], full])
    const split = hosts(STYLED_WORKING.soonerEarlier.answer)
    expect(split.intro.lines.here).toEqual([
      'A date needs odds of 9 of 10 or better in its year and every later one. Stopping in 2026 and 2027 has those odds with your Guardrails. Stopping in 2028 to 2030 doesn’t. Stopping in 2026 comes with less spending: about 69 of 100 have a year below plan. About 50 of 100 take a cut. That year without Guardrails: 9 of 10. If you cut your spending to the essentials alone for good, stopping today would have about 9 of 10 odds.',
    ])
  })

  it('beside a what-if on the same style, at the same stop year: the caption still names the year and your plan, and no what-if moves it', () => {
    const { sooner } = STYLED_WORKING
    const alone = probability(sooner.answer).ruleDate
    const beside = probability(sooner.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(pairOf(STYLED_WORKING.neither.answer)) } })
    expect(beside.ruleDate).toEqual(alone)
    expect(beside.ruleDate!.caption.startsWith('Stopping in 2033 with Guardrails, your plan runs out of money in about 14 of 100 futures.')).toBe(true)
  })

  it('the answer as entered, and no style: nothing of it', () => {
    for (const f of [STYLED_ENTERED.dateFailed, STYLED_ENTERED.essentials]) expect(hosts(f.answer).card.dateWithStyle, f.name).toBe(false)
    for (const a of [STYLED_RETIRED.higher.answer, UNSTYLED.retired, UNSTYLED.working]) expect(hosts(a).card.dateWithStyle).toBe(false)
    const v = probability(UNSTYLED.working)
    expect(column(v)).toEqual(['Stopping then: your money lasts in about 9 of 10 futures.', SAME, 'Stopping a year sooner: your money lasts in about 8 of 10 futures.', NO_STATE_TAX])
    expect(v.intro.lines.here).toEqual(['If you cut your spending to the essentials alone for good, stopping around 2028 would have about 9 of 10 odds.'])
    expect([v.ruleDate, v.movedNotes, v.facts]).toEqual([undefined, undefined, undefined])
  })
})

describe('still working, the answer as entered: the style not worked out, or the essentials’ own date', () => {
  it('not worked out: today’s date and ring, that the style’s isn’t worked out, and where the reason is', () => {
    const f = STYLED_ENTERED.dateFailed
    const h = hosts(f.answer)
    const UNREAD = 'Your date with Guardrails isn’t worked out.'
    const LEAD = `Your date is about 9 years out, around 2035. ${UNREAD}`
    expect(h.ring).toEqual({ arc: 9, centre: f.expect.count, caption: 'if you stop in 2035' })
    expect([h.intro.lead, h.card.view.kind === 'reading' && h.card.view.lead]).toEqual([LEAD, LEAD])
    expect([h.pinned.lead, h.pinned.spoken]).toEqual(Array(2).fill(`Your date is about 9 years out, around 2035 (about 9 of 10 futures). ${UNREAD}`))
    expect(h.intro.where).toEqual({ here: 'See why below.', elsewhere: 'Probability says why.' })
    expect([h.card.unread, h.card.ruleClause]).toEqual(['B9 couldn’t work out the count with Guardrails.', 'Every figure on this page uses spending as entered, without Guardrails.'])
    expect(h.reserve.leads.every((l) => l.endsWith(UNREAD)) && h.reserve.leads.length > 2, 'each of today’s forms, with that sentence').toBe(true)
    expect(h.cashFlows?.startsWith('Every figure on this page uses spending as entered, without Guardrails. That’s because ')).toBe(true)
    expect([h.card.price, h.card.row, h.pinned.price, h.intro.price, h.reserve.prices]).toEqual([null, null, null, null, []])
    expect(said(h).filter((s) => PRICE.test(s))).toEqual([])
  })

  it('the essentials’ own date (`datemixed` on Guardrails): no date either way, then the essentials’ line, under a ring that says what it reads', () => {
    const f = STYLED_ENTERED.essentials
    const h = hosts(f.answer)
    const LEAD = 'B9 found no date through 2036, with your Guardrails or without it.'
    const LINE = 'If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds.'
    expect(h.ring).toEqual({ arc: 9, centre: f.expect.count, caption: 'if you stop in 2033', note: 'These odds use the essentials alone, not your full spending.' })
    if (h.card.view.kind !== 'reading') throw new Error('[test setup]')
    expect([h.card.view.lead, h.card.view.lines, h.intro.lead, h.intro.lines.here, h.intro.lines.elsewhere]).toEqual([LEAD, [LINE], LEAD, [LINE], [LINE]])
    expect([h.pinned.lead, h.pinned.second, h.pinned.spoken, h.reserve.leads]).toEqual([LEAD, LINE, `${LEAD} ${LINE}`, [LEAD]])
    expect([h.card.price, h.card.row, h.card.unread, h.pinned.price, h.intro.price, h.intro.where]).toEqual([null, null, null, null, null, undefined])
    expect(h.card.ruleClause).toBe(
      'Every figure on this page is without Guardrails. That’s because only the essentials have a date. For all your spending, B9 found none through 2036, with Guardrails or without it.',
    )
    expect(h.cashFlows?.startsWith('Every figure on this page is without Guardrails. That’s because ')).toBe(true)
  })
})

describe('the plan’s acceptance examples, typed by hand', () => {
  it('AE1 (R1 to R4), budgetguardrails: 9 of 10, on track, and beside it 7 of 10 without it and what it costs', () => {
    const h = hosts(STYLED_RETIRED.higher.answer)
    expect(h.ring).toEqual({ arc: 9, centre: '9 of 10', caption: 'On track' })
    expect([h.card.basis, h.card.price?.words, h.card.ruleClause]).toEqual([
      'With your Guardrails, your money lasts in 9 of 10 futures. Without it, 7 of 10.',
      'The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 18 of 100 futures fall to your Essential lines, the middle one for 9 years.',
      'Every other figure on this page uses spending as entered, without Guardrails.',
    ])
    expect([h.intro.lead, h.intro.price]).toEqual([
      'On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.',
      'Less spending: typically 85% of plan in 2048. About 18 of 100 fall to your essentials.',
    ])
    expect(h.pinned.spoken).toBe(
      'On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10. The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 18 of 100 futures fall to your Essential lines, the middle one for 9 years.',
    )
  })

  it('AE5 (R5), offtracktypical at a 4% start: better than 9 of 10 reads “Well on track”, beside 3 of 10 without it and what it costs', () => {
    const h = hosts(STYLED_RETIRED.higherAllCut.answer)
    expect(h.ring).toEqual({ arc: 9, centre: 'better than 9 of 10', caption: 'Well on track' })
    expect([h.card.basis, h.card.price?.words]).toEqual([
      'With your Guardrails, your money lasts in better than 9 of 10 futures. Without it, 3 of 10.',
      'The cost is less spending: the middle future spends 61% of your plan when Sam is 90. About 87 of 100 futures fall to what can’t be cut, the middle one for 9 years.',
    ])
  })

  it('AE2 (R2, R4, R8, R9), dateguardrails: 2033 with Guardrails and around 2035 without it, with the price and 2033’s odds without it right under the date', () => {
    const h = hosts(STYLED_WORKING.sooner.answer)
    const LEAD = 'Your date is about 7 years out, around 2033, with your Guardrails. Without it, around 2035.'
    const PRICE = 'The cost is less spending: the middle future spends 86% of your plan when Alex is 90. About 26 of 100 futures fall to your Essential lines, the middle one for 11 years. Stopping in 2033 without Guardrails: about 8 of 10 futures.'
    expect(h.ring).toEqual({ arc: 9, centre: '9 of 10', caption: 'if you stop in 2033' })
    expect([h.card.view.kind === 'reading' && h.card.view.lead, h.card.price, h.card.row]).toEqual([LEAD, { words: PRICE, under: 'date' }, null])
    expect([h.intro.lead, h.intro.price]).toEqual([
      LEAD,
      'The cost is less spending: typically 86% of plan in 2058. About 26 of 100 fall to your Essential lines, typically for 11 years. Stopping in 2033 without Guardrails: about 8 of 10 futures.',
    ])
    const SPOKEN = `Your date is about 7 years out, around 2033, with your Guardrails (about 9 of 10 futures). Without it, around 2035. ${PRICE}`
    expect([h.pinned.spoken, `${h.pinned.lead} ${h.pinned.price}`]).toEqual([SPOKEN, SPOKEN])
  })

  it('AE3 (R4), dateshort on either default: no date either way, the ring reads the last year B9 tries, and its higher count carries a price', () => {
    for (const [f, rule, price] of [
      [STYLED_WORKING.neither, 'Guardrails', 'The cost is less spending: the middle future spends 82% of your plan when Alex is 90. About 84 of 100 futures have a year below your plan.'],
      [STYLED_WORKING.neitherFloorCeiling, 'Floor and Ceiling', 'The cost is less spending: about 80 of 100 futures take a cut, 62 of them to 85% of your plan, the middle one for 6 years.'],
    ] as const) {
      const h = hosts(f.answer)
      expect(h.ring, f.name).toEqual({ arc: 8, centre: '8 of 10', caption: 'if you stop in 2036' })
      expect([h.card.row, h.card.price], f.name).toEqual([`Without ${rule}: 7 of 10`, { words: price, under: 'ring' }])
      const v = probability(f.answer)
      expect([v.halves.compared.rows[0]!.text, v.sharedPrice?.words], f.name).toEqual([`Without ${rule}: 7 of 10`, price])
    }
  })

  it('AE4 (R8, R11), datemixed at a 4% start: 2034 on the full budget, no essentials-only note on the ring, then the essentials’ own date', () => {
    const h = hosts(STYLED_WORKING.onlyWithEssentials.answer)
    expect(h.ring).toEqual({ arc: 9, centre: '9 of 10', caption: 'if you stop in 2034' })
    const LINE = 'If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds.'
    expect([h.card.view.kind === 'reading' && h.card.view.lines, h.intro.lines.here, h.pinned.second]).toEqual([[LINE], [LINE], LINE])
  })

  it('AE6 (R12), dateborder at a 6% start: no date with Guardrails, and the years from 2029 to 2034 that read 9 of 10 are named, with their cost; why only on Probability', () => {
    const h = hosts(STYLED_WORKING.noneWith.answer)
    const years = (price: string) =>
      `A date needs odds of 9 of 10 or better in its year and every later one. Stopping in 2029 to 2034 has those odds with your Guardrails. Stopping in 2035 or 2036 doesn’t. Stopping in 2029 comes with less spending: ${price} That year without Guardrails: 4 of 10.`
    const FULL = years('the middle future spends 81% of your plan when Alex is 90. About 21 of 100 futures fall to what can’t be cut, the middle one for 5 years.')
    expect([h.card.view.kind === 'reading' && h.card.view.lines, h.pinned.second]).toEqual([[FULL], FULL])
    const STRIP = years('typically 81% of plan in 2058. About 21 of 100 fall to what can’t be cut, typically for 5 years.')
    // W11 of the U11 cold read: dateborder's working years put nothing into the accounts, so the cause names the later stop.
    expect(h.intro.lines).toEqual({ here: [`${STRIP} With a later stop, more futures run out after Guardrails raises their spending above your plan.`], elsewhere: [STRIP] })
    expect(h.pinned.spoken, 'never spoken').toBe('B9 found no date through 2036 with your Guardrails. Without it, around 2036.')
  })

  it('AE7 (R13, R17), dateguardrails with both claims moved to 62: both rings read 9 of 10, and the rows under them 8 of 10 and 7 of 10, so the harm of claiming early shows', () => {
    const f = STYLED_WORKING.sooner
    const pair = pairOf(f.answer)
    if (pair.ruled.kind !== 'offset' || pair.entered.kind !== 'offset') throw new Error('[test setup]')
    // The recorded run of the two claims at 62, at 2033 (council B's probe): 85.48% with Guardrails, 74.62% without.
    const early: RuledPair = {
      ...pair,
      ruled: { ...pair.ruled, reading: { ...pair.ruled.reading, survivalFraction: 0.8548, quantizedLowerBound: 0.9 } },
      entered: { ...pair.entered, reading: { ...pair.entered.reading, survivalFraction: 0.7462, quantizedLowerBound: 0.7 } },
    }
    const v = probability(f.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(early) } })
    expect([half(v.halves.compared), half(v.halves.alternative)].map((x) => [x.ring[0], x.row])).toEqual([
      ['9 of 10', 'Without Guardrails: 8 of 10'],
      ['9 of 10', 'Without Guardrails: 7 of 10'],
    ])
  })

  it('AE8 (R16), no style, retired and still working: every host prints today’s words', () => {
    const retired = hosts(UNSTYLED.retired)
    expect(retired.ring).toEqual({ arc: 7, centre: '7 of 10', caption: 'Borderline' })
    expect(retired.intro).toEqual({ eyebrowSeat: 'tabs', lead: 'Borderline: your money lasts in 7 of 10 futures.', price: null, priceSeat: 'tabs', lines: { here: [], elsewhere: [] } })
    expect(retired.pinned).toEqual({ lead: 'Borderline: your money lasts in 7 of 10 futures.', price: null, spoken: 'Borderline: your money lasts in 7 of 10 futures.' })
    expect(retired.card.closeToLine).toBe('Your plan is under the on-track line.')
    const DATE = 'Your date is about 9 years out, around 2035'
    const working = hosts(UNSTYLED.working)
    expect(working.ring).toEqual({ arc: 9, centre: '9 of 10', caption: 'if you stop in 2035' })
    expect([working.intro.lead, working.intro.eyebrowSeat, working.intro.where]).toEqual([DATE, 'tabs', undefined])
    expect(working.pinned).toMatchObject({ lead: `${DATE} (about 9 of 10 futures)`, price: null, spoken: `${DATE} (about 9 of 10 futures)` })
    for (const h of [retired, working]) {
      expect([h.card.basis, h.card.row, h.card.price, h.card.unread, h.card.ruleClause, h.cashFlows, h.file, h.reserve.prices]).toEqual([null, null, null, null, null, null, null, []])
      for (const s of said(h)) expect(s).not.toMatch(/Guardrails|Floor and Ceiling|less spending/i)
    }
  })
})

// ── Probability's halves ────────────────────────────────────────────────────────────────────────────────────────

type Landed = Extract<WhatIfSlotView, { kind: 'shown' }>['many'] & { kind: 'ready' }
/** Still working: the two readings of a household's headline year, with the style's facts there. */
const pairOf = (answer: ModelAnswer): RuledPair => {
  const r = headlineReadingFor(answer)
  if (r?.kind !== 'working') throw new Error('[test setup] no date read with the style')
  return { ruled: r.ruled, entered: r.entered, facts: r.facts }
}
/** A still-working what-if's one run as its slot hands it over: the count as entered, and, where it carried a style, the
 *  reading with it. `failed`: the style's pass failed in it. */
const landedPair = ({ ruled, entered, facts }: RuledPair, styled: 'read' | 'failed' | 'none' = 'read'): WhatIfSlotView => {
  if (ruled.kind !== 'offset') throw new Error('[test setup] not a stop year')
  const reading = styled === 'none' ? undefined : styled === 'failed' ? ({ kind: 'unread', style: facts.style } as const) : ({ kind: 'read', reading: ruled, facts } as const)
  const many: Landed = { kind: 'ready', value: { plan: entered, whatIf: entered, ...(reading === undefined ? {} : { ruled: reading }) }, answerKey: 'a', updating: false }
  return { kind: 'shown', many, steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } }
}
/** A recorded household's run as a what-if's slot hands it over: its count as entered, and its own style's reading. */
const landedOn = (answer: ModelAnswer): WhatIfSlotView => {
  const a = answered(answer)
  if (a.kind !== 'headline') return landedPair(pairOf(answer))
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
    planRuleSteady: null,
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
 *  opens on the futures that run out, and "at least 9 of 10 futures never spend less than…", which says what most keep. */
const NAMES_CUT = /the middle future spends|a year at |at least one year cut|a year cut |at least one cut/
/** The grade the engine gives a count, as a reading with a style prints it. */
const WORD: Readonly<Record<string, string>> = { 'better than 9 of 10': 'Well on track', '9 of 10': 'On track', '8 of 10': 'Borderline', '7 of 10': 'Borderline', '4 of 10': 'Off track', '3 of 10': 'Off track', '0 of 10': 'Runs out soon' }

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
    expect(left.metrics.difference?.includes(` shows ${count} with ${rule}. `) || left.metrics.difference?.includes(`Both show ${count}, your plan with ${rule} and Keep pace without it.`), left.metrics.difference ?? '').toBe(true)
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
      `These differ only in how spending reacts to the markets. ${count === without ? `Both show ${count}, new what-if with ${rule} and your plan without it.` : `New what-if shows ${count} with ${rule}. Your plan shows ${without} without it.`}`,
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
      price: 'The cost is less spending: the middle future spends 81% of your plan when Sam is 85. About 19 of 100 futures fall to what can’t be cut, the middle one for 18 years.',
      caption: 'About 13 of 100 futures run out of money with Guardrails. After that, each one spends only what’s left of your income. Guardrails reacts to the markets. Its four facts are below.',
    })
    expect(v.ruleSpoken.alternative).toBe(
      'New what-if: 9 of 10 with Guardrails. Without it, 6 of 10. The cost is less spending: the middle future spends 81% of your plan when Sam is 85. About 19 of 100 futures fall to what can’t be cut, the middle one for 18 years.',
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
    // The what-if's own rule lane, as its slot asks it: the typed 5% start draws about 2.3% of savings, a bar at 46%, under
    // the raise line (R4 and W12 of the U11 cold read), so its caption says a raise is due, never "Guardrails reacts to the markets".
    const landed = landedOn(f.answer)
    const lane = styleLaneFor(answered(f.answer), 'headline')
    if (lane === undefined || landed.kind !== 'shown') throw new Error('[test setup] no lane')
    const withLane: WhatIfSlotView = {
      ...landed,
      rule: { settings: lane.settings, medicalApart: lane.medicalApart, medicalBlank: lane.medicalBlank, lineEnds: lane.lineEnds, oneTimeYears: lane.oneTimeYears, roughRefused: lane.views.rough.kind === 'refused', steady: { kind: 'ready', value: { kind: 'rows', rows: steadyRowsOf(lane.views.steady), meta: lane.meta }, answerKey: 'a', updating: false }, rough: { kind: 'loading' } },
    }
    const v = probability({ ...answered(f.answer), draft: bare } as ModelAnswer, { whatIf: { pick: 'new', bundle: [lever(spendingStyle!)], view: withLane } })
    const Y = bare.startCalendarYear
    const POINTER = 'Its four facts are below.'
    const STEADY = 'It can’t repair a plan that runs out in a steady market.'
    const tail = `At the starting share you entered, Guardrails has a raise due in ${Y} whatever the market does. ${STEADY} ${POINTER}`
    const tails = [`Guardrails reacts to the markets. It can’t repair a plan that runs out in a steady market. ${POINTER}`, ...['cut', 'raise'].map((move) => `At the starting share you entered, Guardrails has a ${move} due in ${Y} whatever the market does. ${STEADY} ${POINTER}`)]
    const PRICE = 'The cost is less spending: about 8 of 100 futures have a year below your plan.'
    expect(half(v.halves.alternative)).toEqual({
      ring: ['better than 9 of 10', 'Well on track'],
      row: 'Without Guardrails: better than 9 of 10',
      price: PRICE,
      caption: `With Guardrails, at least 9 of 10 futures never spend less than this what-if. ${tail}`,
    })
    expect(v.ruleSpoken.alternative).toBe(`New what-if: better than 9 of 10 with Guardrails. Without it, better than 9 of 10. ${PRICE}`)
    expect(half(v.halves.alternative).caption).not.toContain('reacts to the markets')
    const held = v.halves.alternative.rows.find((r) => r.kind === 'rule')!.rule!.priceReserve
    // Each caption form held under its widest price: the run-out lead's three tails, then each side's never-below sentence
    // with each tail the typed share can take.
    expect(held.slice(3)).toEqual(
      ['your plan', 'this what-if'].flatMap((self) =>
        tails.map((t) => ({
          price: 'The cost is less spending: fewer than 1 of 100 futures have a year below your plan.',
          caption: `With Guardrails, at least 9 of 10 futures last and never spend less than ${self}. ${t}`,
        })),
      ),
    )
  })

  it('a what-if that changes the spending too: its price is a share of its own spending, never of your plan, and one held in flight keeps its own words', () => {
    const f = STYLED_RETIRED.higherRunOuts
    const a = answered(f.answer)
    const { spendingStyle, ...bare } = a.draft
    const plan = { ...a, draft: bare } as ModelAnswer
    const bundle = [LESS, lever(spendingStyle!)]
    const PRICE = 'The cost is less spending: the middle future spends 81% of this what-if’s spending when Sam is 85. About 19 of 100 futures fall to what can’t be cut, the middle one for 18 years.'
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

const CLAIM: WhatIfLeverV6 = { kind: 'claim-age', personIndex: 0, claimAge: 62 }
const STOP: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: 2034 }

describe('Probability’s halves, still working: each ring stops in the headline’s year and reads its own side’s style, over the count without it and what it costs', () => {
  it.each(Object.keys(STYLED_WORKING) as WorkingKey[])('%s: your plan on the right, on the empty left half and held there in flight, then the same household as a what-if', (key) => {
    const f = WORKING[key]!
    const { state, count, without, year, price } = f.expect
    const rule = planRuleName(answered(f.answer).draft)!
    const ring = [count, `if you stop in ${year}`]
    const row = `Without ${rule}: ${without}`
    const noDate = state === 'neither' || state === 'none-with'
    const alone = probability(f.answer)
    for (const h of [alone.halves.compared, alone.halves.alternative]) expect(half(h), 'alone: the price stands with the date').toEqual({ ring, row, price: null, caption: null })
    expect(alone.sharedRule, 'no caption on this route').toBeUndefined()
    expect(alone.sharedPrice?.words ?? null, 'with no date, once under both rings').toBe(noDate ? price : null)
    expect(alone.halves.compared.rows[0]!.rule, 'and no room held for one').toMatchObject({ captionReserve: [], priceReserve: [] })

    const PACE: KeptWhatIfV6 = { id: 'k', name: 'Keep pace', levers: [lever(null)] }
    const pair = pairOf(f.answer)
    const left = probability(f.answer, { compared: { pick: 'kept:k', bundle: PACE.levers, view: landedPair(pair, 'none') } }, [PACE])
    const held = probability(f.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: null, landed: { tag: 'new', kind: 'plan' } } })
    const beside = { ring, row, price, caption: null }
    expect(half(left.halves.alternative), 'the empty left half beside a kept what-if').toEqual(beside)
    expect(half(left.halves.compared), 'a what-if that drops the style: the same year as entered, and no row').toEqual({ ring: [without, `if you stop in ${year}`], row: null, price: null, caption: null })
    expect(held.halves.alternative.loading, '[test setup] held').toBe(true)
    for (const h of [held.halves.alternative, held.halves.compared]) expect(half(h), 'your plan beside a what-if carries its price too').toEqual(beside)

    // The same household tried as a what-if: its ring, its row, and its price wherever its count is no lower.
    const tried = probability(f.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(pair) } })
    expect(half(tried.halves.alternative)).toEqual({ ring, row, price, caption: null })
    expect(half(tried.halves.compared)).toEqual(beside)
    expect(tried.sharedPrice, 'never said twice').toBeUndefined()
    expect(tried.metrics.difference).toBe(`Both show ${count} with ${rule}.`)
    // D17 of the U11 cold read: the landing says the year its ring reads in, in the ring's own words.
    expect(tried.ruleSpoken.alternative).toBe(`New what-if, if you stop in ${year}: ${count} with ${rule}. Without it, ${without}.${price === null ? '' : ` ${price}`}`)
    // Its room is held from the press.
    const pressed = probability(f.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: null } })
    const reserve = (v: typeof tried) => v.halves.alternative.rows.find((r) => r.kind === 'rule')!.rule!
    expect(reserve(pressed)).toMatchObject({ state: 'pending', captionReserve: [], priceReserve: reserve(tried).priceReserve })
    expect(Math.max(...reserve(tried).priceReserve.map((r) => r.price.length))).toBeGreaterThanOrEqual((price ?? '').length)
    expect(half(pressed.halves.alternative)).toMatchObject({ row: `Without ${rule}: Loading…`, price: null })
    expect([pressed.ruleSpoken.alternative, pressed.metrics.differenceReserve]).toEqual([null, tried.metrics.differenceReserve])
  })

  it('what a price is a share of: a what-if that changes the spending is priced on its own spending, and one held in flight keeps its own words, count and year', () => {
    const plan = STYLED_WORKING.onlyWith.answer
    const bundle = [LESS, CLAIM]
    const view = landedPair(pairOf(STYLED_WORKING.soonerFloorCeiling.answer))
    const landed = probability(plan, { whatIf: { pick: 'new', bundle: [LESS, lever(FC)], view } })
    expect(half(landed.halves.alternative)).toEqual({
      ring: ['9 of 10', 'if you stop in 2034'],
      row: 'Without Floor and Ceiling: 8 of 10',
      price: 'The cost is less spending: about 84 of 100 futures take a cut, 61 of them to 85% of this what-if’s spending, the middle one for 9 years.',
      caption: null,
    })
    if (view.kind !== 'shown' || view.many.kind !== 'ready') throw new Error('[test setup]')
    const inFlight = probability(plan, { whatIf: { pick: 'new', bundle, view: null, landed: { tag: 'new', kind: 'reading', key: 'x', bundle: [LESS, lever(FC)], pair: view.many.value } } })
    expect(half(inFlight.halves.alternative)).toEqual(half(landed.halves.alternative))
    expect(inFlight.halves.alternative.loading).toBe(true)
  })

  it('the four facts stay your plan’s alone, whatever the what-if holds', () => {
    const v = probability(STYLED_WORKING.sooner.answer, { whatIf: { pick: 'new', bundle: [lever(FC)], view: landedPair(pairOf(STYLED_WORKING.soonerFloorCeiling.answer)) } })
    expect(v.facts!.map((g) => g.heading)).toEqual(['Stopping at your date with Guardrails, 2033: about 9 of 10 futures'])
  })

  it('a what-if whose style was not worked out: its ring as entered, and the row and the reason the all-retired route prints', () => {
    const v = probability(STYLED_WORKING.sooner.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(pairOf(STYLED_WORKING.sooner.answer), 'failed') } })
    expect(half(v.halves.alternative)).toEqual({
      ring: ['8 of 10', 'if you stop in 2033'],
      row: 'With Guardrails: not worked out',
      price: null,
      caption: 'B9 couldn’t work out the count with Guardrails. The ring shows this what-if without the style.',
    })
    // The pair as entered, both at the ring's year: your plan reads 8 of 10 there without it, not the 9 of 10 of its own 2035.
    expect(v.metrics.difference).toBe('Both show about 8 of 10 futures with spending as entered.')
    expect(v.ruleSpoken.alternative).toBe('New what-if, if you stop in 2033: With Guardrails: not worked out. B9 couldn’t work out the count with Guardrails.')
  })

  it('your plan’s style not worked out: its ring stays as entered with no row, and a what-if that reads one keeps its own', () => {
    const v = probability(STYLED_ENTERED.dateFailed.answer, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(pairOf(STYLED_WORKING.sooner.answer)) } })
    expect(half(v.halves.compared)).toEqual({ ring: ['9 of 10', 'if you stop in 2035'], row: null, price: null, caption: null })
    expect(half(v.halves.alternative)).toMatchObject({ ring: ['9 of 10', 'if you stop in 2033'], row: 'Without Guardrails: 8 of 10' })
    expect(v.metrics.difference).toBe('With spending as entered, your plan shows about 9 of 10 futures and new what-if shows about 8 of 10 futures.')
  })

  it('AE4 (R8, R11), the essentials’ own date: every ring as entered, no row, and a what-if that holds a style says what its ring reads (S20)', () => {
    const plan = STYLED_ENTERED.essentials.answer
    const floor = planReadingFor(plan)!
    const asEntered = landedPair({ ...pairOf(STYLED_WORKING.sooner.answer), entered: floor }, 'none')
    const S20 = (rule: string) => `Uses the essentials alone, without ${rule}, like your plan’s ring.`
    const scope = (h: HalfView) => h.rows.map((r) => `${r.kind}: ${r.text}`)
    for (const [bundle, rule] of [[[CLAIM], 'Guardrails'], [[lever(FC)], 'Floor and Ceiling']] as const) {
      for (const view of [asEntered, null]) {
        const v = probability(plan, { whatIf: { pick: 'new', bundle, view } })
        expect(scope(v.halves.alternative), 'from the press').toEqual([`rule-scope: ${S20(rule)}`])
        expect(scope(v.halves.compared)).toEqual([])
        if (view === null) continue
        expect(half(v.halves.alternative).ring).toEqual(['9 of 10', 'if you stop in 2033'])
        expect(v.ruleSpoken, 'nothing read with a style landed').toEqual({})
        expect(v.metrics.difference).toBe(
          bundle[0]!.kind === 'spending-style'
            ? 'These differ only in how spending reacts to the markets. Both rings use the essentials alone, without either side’s spending style, so no difference shows here.'
            : 'Both show about 9 of 10 futures on the essentials alone.',
        )
        expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
      }
    }
    const off = probability(plan, { whatIf: { pick: 'new', bundle: [lever(null)], view: asEntered } })
    expect([scope(off.halves.alternative), off.metrics.difference]).toEqual([
      [],
      'These differ only in how spending reacts to the markets. Both rings use the essentials alone, without Guardrails, so no difference shows here.',
    ])
  })
})

// ── U11's fix round, part B (the cold read's chair, items 31, 7, 8 and 9) ─────────────────────────────────────────────
describe('U11’s fix round, part B: the stop-year cell’s run-outs, and what a what-if’s landing says', () => {
  /** A stop-year what-if at `year` as its slot hands it over: the household's own two curves and the style's facts there,
   *  read off the recorded search, never typed. */
  const stopAt = (answer: ModelAnswer, year: number, facts?: (f: RuledPair['facts']) => RuledPair['facts']): Pick<ProbabilityInput['whatIf'], 'bundle' | 'view'> => {
    const a = answered(answer)
    if (a.kind !== 'date' || a.outcome.kind !== 'dates' || a.outcome.rule?.kind !== 'read') throw new Error('[test setup] a styled date answer')
    const at = year - a.draft.startCalendarYear
    const own = a.outcome.rule.facts[at]!
    return {
      bundle: [{ kind: 'stop-year', calendarYear: year }],
      view: landedPair({
        ruled: { kind: 'offset', reading: a.outcome.rule.track.curve[at]!, track: 'full' },
        entered: { kind: 'offset', reading: a.outcome.lifestyle.curve[at]!, track: 'full' },
        facts: facts === undefined ? own : facts(own),
      }),
    }
  }
  const cellAt = (answer: ModelAnswer, year: number, facts?: (f: RuledPair['facts']) => RuledPair['facts'], extra: readonly WhatIfLeverV6[] = []) => {
    const w = stopAt(answer, year, facts)
    return probability(answer, { whatIf: { pick: 'new', bundle: [...w.bundle, ...extra], view: w.view } })
  }

  // D7: on `dateguardrails` both years read 9 of 10 with Guardrails, while 2,305 of 16,000 futures run out at 2033 and 1,631
  // at 2034 (R/b9-126-u11/engine/row7.txt, re-run at c349be472): about 14 and about 10 of 100 as each share prints.
  it('D7: one style, the counts alike, the run-out shares apart: the cell says by how many, S6’s way, with the year', () => {
    const sooner = STYLED_WORKING.sooner.answer
    const v = cellAt(sooner, 2034)
    expect(v.metrics.difference).toBe('Both show 9 of 10 with Guardrails. Stopping in 2034, about 4 fewer of 100 run out.')
    expect(v.metrics.differenceReserve.length, 'held from the first frame').toBeGreaterThanOrEqual(v.metrics.difference!.length)
    // The same difference the two printed shares give, read off the app's own share words for each side's facts.
    const a = answered(sooner)
    const rule = a.kind === 'date' && a.outcome.kind === 'dates' ? a.outcome.rule : undefined
    if (rule?.kind !== 'read') throw new Error('[test setup]')
    expect([7, 8].map((t) => [rule.facts[t]!.runOuts, rule.facts[t]!.futures])).toEqual([[2_305, 16_000], [1_631, 16_000]])
    expect([7, 8].map((t) => futuresOf(rule.facts[t]!.runOuts, rule.facts[t]!.futures).words)).toEqual(['about 14 of 100 futures', 'about 10 of 100 futures'])
    // An earlier year, on `dip` with Guardrails (9 of 10 at 2031): 2027 also reads 9 of 10, and more run out there.
    expect(cellAt(STYLED_WORKING.sameFewer.answer, 2027).metrics.difference).toBe('Both show 9 of 10 with Guardrails. Stopping in 2027, about 2 more of 100 run out.')
  })

  it('D7’s NEGATIVEs: no difference where the two shares print alike, nor where the counts part, nor for a what-if that moves more than the stop year', () => {
    const sooner = STYLED_WORKING.sooner.answer
    // 2,300 of 16,000 prints "about 14 of 100", as 2,305 does: a true tie in print is never a difference.
    expect(cellAt(sooner, 2034, (f) => ({ ...f, runOuts: 2_300 })).metrics.difference).toBe('Both show 9 of 10 with Guardrails.')
    // 2032 reads 8 of 10 with Guardrails: the two counts already part, and each side's own share follows them. 3,156 of
    // 16,000 run out there (19.7, about 20) and 2,305 at your plan's 2033 (14.4, about 14).
    expect(cellAt(sooner, 2032).metrics.difference).toBe(
      'With Guardrails, your plan shows 9 of 10 and new what-if shows 8 of 10. Out of 100 futures, your plan lasts in about 86, and new what-if in about 80.',
    )
    // A stop year and a claim age: "stopping in 2034" would name only part of what moved, so each side's share is said
    // instead. 1,631 is 10.2, about 10.
    expect(cellAt(sooner, 2034, undefined, [{ kind: 'claim-age', personIndex: 0, claimAge: 62 }]).metrics.difference).toBe(
      'Both show 9 of 10 with Guardrails. Out of 100 futures, your plan lasts in about 86, and new what-if in about 90.',
    )
  })

  // The finer count on one style (his go, 2026-12-19): each side's own run-outs with the style, the pass its ring reads.
  it('one style on both sides: the finer count is said only where it prints apart; its room is held from the press', () => {
    const landsAt = (runOuts: number): WhatIfSlotView => {
      const p = pairOf(STYLED_WORKING.sooner.answer)
      const survivalFraction = (16_000 - runOuts) / 16_000
      return landedPair({ ...p, ruled: { kind: 'offset', reading: offsetReading({ offsetYears: 7, survivalFraction }, 16_000), track: 'full' }, facts: { ...p.facts, runOuts } })
    }
    const beside = (answer: ModelAnswer, view: WhatIfSlotView | null) => probability(answer, { whatIf: { pick: 'new', bundle: [CLAIM], view } }).metrics
    const sooner = STYLED_WORKING.sooner.answer
    // Your plan's 2,305 is about 14, so 86 last. 2,200 is 13.75, about 14 as well: alike in print, so nothing is said.
    expect(beside(sooner, landsAt(2_200)).difference).toBe('Both show 9 of 10 with Guardrails.')
    // 2,100 is 13.1, about 13.
    expect(beside(sooner, landsAt(2_100)).difference).toBe('Both show 9 of 10 with Guardrails. Out of 100 futures, your plan lasts in about 86, and new what-if in about 87.')
    // 2,417 is 15.1, so 85 last, under a ring that reads 8 of 10 (its bound is 84): one in 100 of rounding.
    expect(beside(sooner, landsAt(2_417)).difference).toBe('With Guardrails, your plan shows 9 of 10 and new what-if shows 8 of 10. Out of 100 futures, your plan lasts in about 86, and new what-if in about 85.')
    let said = 0
    for (const { answer, expect: want } of Object.values(WORKING)) {
      for (const runOuts of [0, 160, 1_631, 2_305, 2_417, 8_800, 15_990, 16_000]) {
        const landed = beside(answer, landsAt(runOuts))
        expect(beside(answer, null).differenceReserve, want.count).toBe(landed.differenceReserve)
        expect(landed.differenceReserve.length, landed.difference!).toBeGreaterThanOrEqual(landed.difference!.length)
        if (/out of 100 futures/i.test(landed.difference!)) said += 1
      }
    }
    expect(said, '[non-vacuity]').toBeGreaterThan(20)
  })

  // D17: the ring's own caption says the year; its landing said none.
  it('D17: a stop-year what-if’s landing says its ring’s year in the ring’s own words', () => {
    const v = cellAt(STYLED_WORKING.sooner.answer, 2034)
    const ring = v.halves.alternative.ring
    expect(ring.kind === 'face' && ring.face.caption).toBe('if you stop in 2034')
    expect(v.ruleSpoken.alternative).toBe(
      'New what-if, if you stop in 2034: 9 of 10 with Guardrails. Without it, 8 of 10. The cost is less spending: the middle future spends 87% of your plan when Alex is 90. About 25 of 100 futures fall to your Essential lines, the middle one for 11 years.',
    )
  })

  // B6: a what-if with the style turned off has no rule reading of its own, and landed silent.
  it('B6: a what-if with no style, beside your plan’s, lands with the cell’s words; nothing while in flight, nothing on a plan with no style', () => {
    const sooner = STYLED_WORKING.sooner.answer
    const off = [lever(null)]
    const landed = probability(sooner, { whatIf: { pick: 'new', bundle: off, view: landedPair(pairOf(sooner), 'none') } })
    expect(landed.metrics.difference).toBe('These differ only in how spending reacts to the markets. Your plan shows 9 of 10 with Guardrails. New what-if shows 8 of 10 without it.')
    expect(landed.ruleSpoken).toEqual({ alternative: landed.metrics.difference })
    expect(probability(sooner, { whatIf: { pick: 'new', bundle: off, view: null } }).ruleSpoken, 'in flight').toEqual({ alternative: null })
    // All retired too: the same plan with the style off, its run carrying no rule.
    const ret = answered(STYLED_RETIRED.higher.answer)
    if (ret.kind !== 'headline') throw new Error('[test setup]')
    const plain = planReadingFor(ret)!
    const { rule: _rule, ...noRule } = headlineExtras(ret.result)
    const many: Landed = { kind: 'ready', value: { plan: plain, whatIf: plain, extras: noRule }, answerKey: 'a', updating: false }
    const r = probability(ret, { whatIf: { pick: 'new', bundle: off, view: { kind: 'shown', many, steady: { kind: 'loading' }, rough: { kind: 'loading' }, planHealth: { kind: 'loading' } } } })
    expect(r.metrics.difference).toMatch(/ without it\.$/)
    expect(r.ruleSpoken, 'retired').toEqual({ alternative: r.metrics.difference })
    // What is spoken is the whole cell, so the finer count is never said on such a pair (it parts in its style).
    for (const v of [landed, r]) expect(v.metrics.difference).not.toMatch(/out of 100 futures/i)
    // No style on either side: every what-if landing is silent, as before.
    const unstyled = probability(UNSTYLED.working, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(pairOf(sooner), 'none') } })
    expect(unstyled.ruleSpoken).toEqual({})
  })
})

describe('the comparison cell, still working: the two counts, then whose year the rings are read in', () => {
  const sooner = STYLED_WORKING.sooner.answer
  const nine = landedPair(pairOf(sooner))
  const eightOn = landedPair(pairOf(STYLED_WORKING.neitherFloorCeiling.answer))
  const OPENS = 'These differ only in how spending reacts to the markets.'
  const G6 = { ...G, startingRate: 0.06 }
  const kept = (name: string, ...levers: WhatIfLeverV6[]): KeptWhatIfV6 => ({ id: name, name, levers })
  const [ON8, ON6, FLOOR] = [kept('At 8%', lever(G8)), kept('At 6%', lever(G6)), kept('on a floor', lever(FC))]
  const tried = (...bundle: WhatIfLeverV6[]): Partial<ProbabilityInput> => ({ whatIf: { pick: 'new', bundle, view: nine } })
  const right = (k: KeptWhatIfV6): Pick<ProbabilityInput, 'compared'> => ({ compared: { pick: `kept:${k.id}`, bundle: k.levers, view: nine } })
  const left = (k: KeptWhatIfV6): Pick<ProbabilityInput, 'whatIf'> => ({ whatIf: { pick: `kept:${k.id}`, bundle: k.levers, view: nine } })
  const bare = (a: ModelAnswer): ModelAnswer => {
    const { spendingStyle: _style, ...draft } = answered(a).draft
    const { outcome } = a as Extract<ModelAnswer, { kind: 'date' }>
    if (outcome.kind !== 'dates') throw new Error('[test setup]')
    const { rule: _rule, ...dates } = outcome
    return { ...a, draft, outcome: dates } as ModelAnswer
  }

  it.each([
    ['another style tried', sooner, tried(lever(FC)), [], `${OPENS} Both show 9 of 10, each with its own spending style. 2033 is your date with your Guardrails. The date with Floor and Ceiling isn’t worked out.`],
    ['…with another lever', sooner, tried(CLAIM, lever(FC)), [], 'Both show 9 of 10, each with its own spending style. 2033 is your date with your Guardrails. The date with Floor and Ceiling isn’t worked out.'],
    ['the same style on other settings', sooner, tried(lever(G6)), [], `${OPENS} Both show 9 of 10, each with its own Guardrails settings. 2033 is your date with your Guardrails settings. The date with this what-if’s own settings isn’t worked out.`],
    ['…kept, on the right beside your plan', sooner, right(ON6), [ON6], `${OPENS} Both show 9 of 10, each with its own Guardrails settings. 2033 is your date with your Guardrails settings. The date with this what-if’s own settings isn’t worked out.`],
    ['…two kept what-ifs side by side, each named', sooner, { ...left(ON8), ...right(ON6) }, [ON8, ON6], `${OPENS} Both show 9 of 10, each with its own Guardrails settings. 2033 is your date with your Guardrails settings. Neither the date with At 6%’s own settings nor the one with At 8%’s own settings is worked out.`],
    ['the style dropped: the lead already gives that date', sooner, { whatIf: { pick: 'new', bundle: [lever(null)], view: landedPair(pairOf(sooner), 'none') } }, [], `${OPENS} Your plan shows 9 of 10 with Guardrails. New what-if shows 8 of 10 without it.`],
    ['the style kept, another lever alone', sooner, tried(CLAIM), [], 'Both show 9 of 10 with Guardrails.'],
    ['no date with the style, another tried', STYLED_WORKING.neither.answer, tried(lever(FC)), [], `${OPENS} Your plan shows 8 of 10 with Guardrails. New what-if shows 9 of 10 with Floor and Ceiling. Your plan has no date with your Guardrails, so both use 2036, the last year B9 tries. The date with Floor and Ceiling isn’t worked out.`],
    ['…with a stop year tried too, which moves one ring', STYLED_WORKING.neither.answer, tried(STOP, lever(FC)), [], 'Your plan shows 8 of 10 with Guardrails. New what-if shows 9 of 10 with Floor and Ceiling. Your plan has no date through 2036 with your Guardrails. The date with Floor and Ceiling isn’t worked out.'],
    ['no date with the style, its own settings tried', STYLED_WORKING.noneWith.answer, tried(lever(G8)), [], `${OPENS} With Guardrails, each on its own settings, your plan shows 8 of 10 and new what-if shows 9 of 10. Out of 100 futures, your plan lasts in about 85, and new what-if in about 86. Your plan has no date with your Guardrails settings, so both use 2036, the last year B9 tries. The date with this what-if’s own settings isn’t worked out.`],
    ['no style on the plan, its date found', bare(sooner), tried(lever(G)), [], `${OPENS} Both show 9 of 10, new what-if with Guardrails and your plan without it. 2035 is your date. The date with Guardrails isn’t worked out.`],
    ['no style on the plan, no date', bare(STYLED_WORKING.neither.answer), tried(lever(G)), [], `${OPENS} New what-if shows 9 of 10 with Guardrails. Your plan shows 7 of 10 without it. Your plan has no date through 2036. The date with Guardrails isn’t worked out.`],
    ['two what-ifs, two other styles', bare(sooner), { ...left(kept('On guard', lever(G))), ...right(FLOOR) }, [kept('On guard', lever(G)), FLOOR], `${OPENS} Both show 9 of 10, each with its own spending style. 2035 is your date. Neither the date with Floor and Ceiling nor the one with Guardrails is worked out.`],
    ['…and one other style on both is named once', bare(sooner), { ...left(ON8), ...right(ON6) }, [ON8, ON6], `${OPENS} Both show 9 of 10, each with its own Guardrails settings. 2035 is your date. The date with Guardrails isn’t worked out.`],
    ['your plan’s style not worked out, another tried', STYLED_ENTERED.dateFailed.answer, tried(lever(FC)), [], `${OPENS} Your date with Guardrails isn’t worked out. 2035 is your date without Guardrails. The date with Floor and Ceiling isn’t worked out.`],
    ['…with another lever', STYLED_ENTERED.dateFailed.answer, tried(CLAIM, lever(FC)), [], 'With spending as entered, your plan shows about 9 of 10 futures and new what-if shows about 8 of 10 futures. Your date with Guardrails isn’t worked out. 2035 is your date without Guardrails. The date with Floor and Ceiling isn’t worked out.'],
  ] as readonly (readonly [string, ModelAnswer, Partial<ProbabilityInput>, readonly KeptWhatIfV6[], string])[])('%s', (_name, plan, over, list, words) => {
    const v = probability(plan, over, list)
    expect(v.metrics.difference).toBe(words)
    // Every form the two bundles can print is held from the press, so the landing moves nothing.
    const before = probability(plan, { ...over, ...(over.whatIf !== undefined ? { whatIf: { ...over.whatIf, view: null } } : {}), ...(over.compared !== undefined ? { compared: { ...over.compared, view: null } } : {}) }, list)
    expect([before.metrics.difference, before.metrics.differenceReserve]).toEqual([null, v.metrics.differenceReserve])
    expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(words.length)
  })

  it('a date that has passed was your date', () => {
    const a = answered(sooner)
    const year = a.draft.startCalendarYear
    const snapshot: MemoryModelSnapshot = { draft: a.draft, answer: a, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false }
    const at = (wallCalendarYear: number) => {
      const v = probabilityView({
        planRuleSteady: null,
        snapshot,
        wallCalendarYear,
        readOnly: false,
        onRetry: () => {},
        notes: composeAnswerNotes(snapshot, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear }),
        whatIf: { pick: 'new', bundle: [CLAIM, lever(FC)], view: eightOn },
        chart: 'rings',
        sameScale: true,
        balancesYear: year,
      })
      if (v.kind !== 'reading') throw new Error('[test setup]')
      return v.metrics.difference
    }
    expect(at(2034)).toContain(' 2033 was your date with your Guardrails. The date with Floor and Ceiling isn’t worked out.')
    expect(at(2033)).toContain(' 2033 is your date with your Guardrails. ')
  })

  it('no style anywhere: the two counts, then the finer count, and a reserve that holds both at their widest', () => {
    const v = probability(UNSTYLED.working, { whatIf: { pick: 'new', bundle: [CLAIM], view: landedPair(pairOf(sooner), 'none') } })
    // 85.3 of 100 last at your plan's year (2,350 of 16,000 run out, 14.7), and 77.8 at the what-if's (3,550, 22.2).
    expect(v.metrics.difference).toBe('Your plan shows about 9 of 10 futures. New what-if shows about 8 of 10 futures. Out of 100 futures, your plan lasts in about 85, and new what-if in about 78.')
    expect(v.metrics.differenceReserve).toBe('Your plan shows better than 9 of 10 futures. New what-if shows about 9 of 10 futures. Out of 100 futures, your plan lasts in more than 99, and new what-if in fewer than 1.')
    expect([v.halves.alternative.rows, v.halves.compared.rows, v.captionPinned]).toEqual([[], [], false])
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
  // The finer count on one style, worked by hand from the recorded run-outs of 2,000: `higher` 174 (8.7, so 91 last),
  // `sameMore` 661 (33.05, 67), `higherFewAtEssentials` 219 (10.95, 89), `lower` 1,207 (60.35, 40).
  const FINER = (compared: string, c: number, alternative: string, a: number) => ` Out of 100 futures, ${compared} lasts in about ${c}, and ${alternative} in about ${a}.`

  it.each([
    ['one style, one set of settings, apart', nine, left([LESS], run.sameMore.answer), [], `With Guardrails, your plan shows 9 of 10 and new what-if shows 7 of 10.${FINER('your plan', 91, 'new what-if', 67)}`],
    ['…alike', nine, left([LESS], run.higherFewAtEssentials.answer), [], `Both show 9 of 10 with Guardrails.${FINER('your plan', 91, 'new what-if', 89)}`],
    ['one style, two settings, apart (the settings alone)', nine, left([lever(G8)], run.lower.answer), [], `${OPENS} With Guardrails, each on its own settings, your plan shows 9 of 10 and new what-if shows 4 of 10.${FINER('your plan', 91, 'new what-if', 40)}`],
    ['…alike, with another lever', nine, left([LESS, lever(G8)], run.higherFewAtEssentials.answer), [], 'Both show 9 of 10, each with its own Guardrails settings.'],
    ['two styles, apart', nine, left([lever(FC)], run.higherBothLimits.answer), [], `${OPENS} Your plan shows 9 of 10 with Guardrails. New what-if shows 8 of 10 with Floor and Ceiling.`],
    ['…alike, with another lever', nine, left([LESS, lever(FC)], run.sameAtEssentials.answer), [], 'Both show 9 of 10, each with its own spending style.'],
    ['your plan’s side alone holds one, apart', nine, left([lever(null)], unstyled), [], `${OPENS} Your plan shows 9 of 10 with Guardrails. New what-if shows 7 of 10 without it.`],
    ['…alike, with another lever', run.sameFewer.answer, left([LESS, lever(null)], STYLED_ENTERED.hold.answer), [], 'Both show 9 of 10, your plan with Guardrails and new what-if without it.'],
    ['the other side alone holds one, apart', unstyled, left([lever(G)], nine), [], `${OPENS} New what-if shows 9 of 10 with Guardrails. Your plan shows 7 of 10 without it.`],
    ['…alike, with another lever', unstyled, left([LESS, lever(G)], run.sameMore.answer), [], 'Both show 7 of 10, new what-if with Guardrails and your plan without it.'],
    ['your plan on the left, beside a kept what-if', nine, on(EIGHT, run.lower.answer), [EIGHT], `${OPENS} With Guardrails, each on its own settings, your plan shows 9 of 10 and At 8% shows 4 of 10.${FINER('your plan', 91, 'At 8%', 40)}`],
    ['…one that holds none', nine, on(PACE, unstyled), [PACE], `${OPENS} Your plan shows 9 of 10 with Guardrails. Keep pace shows 7 of 10 without it.`],
    ['two kept what-ifs, neither your plan, each name as it was typed', nine, { whatIf: { pick: `kept:${EIGHT.id}`, bundle: EIGHT.levers, view: landedOn(run.lower.answer) }, ...on(FLOOR, run.higherBothLimits.answer) }, [EIGHT, FLOOR], `${OPENS} on a floor shows 8 of 10 with Floor and Ceiling. At 8% shows 4 of 10 with Guardrails.`],
    ['Recommended beside your plan, alike', nine, { record, whatIf: { pick: 'recommended', bundle: pick, view: landedOn(run.higherFewAtEssentials.answer) } }, [], `Both show 9 of 10 with Guardrails.${FINER('your plan', 91, 'Recommended', 89)}`],
    ['…higher', run.sameMore.answer, { record, whatIf: { pick: 'recommended', bundle: pick, view: landedOn(nine) } }, [], `With Guardrails, your plan shows 7 of 10 and Recommended shows 9 of 10.${FINER('your plan', 67, 'Recommended', 91)}`],
    ['…lower, on either side', nine, { record, compared: { pick: 'recommended', bundle: pick, view: landedOn(run.sameMore.answer) } }, [], `With your Guardrails, Recommended has lower odds than your plan: 7 of 10 against 9 of 10.${FINER('Recommended', 67, 'your plan', 91)}`],
  ] as readonly (readonly [string, ModelAnswer, Partial<ProbabilityInput>, readonly KeptWhatIfV6[], string])[])('%s', (_name, plan, over, list, words) => {
    const v = probability(plan, over, list)
    const cell = v.metrics.difference!
    expect(cell.startsWith(words), cell).toBe(true)
    expect(cell.slice(words.length).trim(), 'then only the run-outs and the typical shares').toMatch(rest)
    expect(cell.slice(words.length), 'and never the finer count where the words above don’t give it').not.toMatch(/out of 100 futures/i)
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
      const costed = h.price !== null || NAMES_CUT.test(h.caption!) || /lasts in fewer futures than without it/.test(h.caption!) || v.halves[side].title === 'Your plan' || (side === 'alternative' && over.whatIf === undefined)
      expect(costed, `${side}: ${h.caption}`).toBe(true)
    }
  })

  it('one side’s style not worked out: the pair as entered, and the side that was read keeps its ring on its style', () => {
    const { failed } = STYLED_ENTERED
    // Your plan read, the what-if's pass failed.
    const what = probability(nine, left([LESS], failed.answer))
    expect(what.metrics.difference).toBe('Both show 7 of 10 with spending as entered.')
    expect([half(what.halves.compared).ring, half(what.halves.alternative)]).toEqual([
      ['9 of 10', 'On track'],
      { ring: ['7 of 10', 'Borderline'], row: 'With Guardrails: not worked out', price: null, caption: 'B9 couldn’t work out the count with Guardrails. The ring shows this what-if without the style.' },
    ])
    // Your plan's failed, the what-if read; a style and another lever: the cell says whose is not worked out.
    const plan = probability(failed.answer, left([LESS, lever(FC)], run.higherBothLimits.answer))
    expect(plan.metrics.difference).toBe('Both show 7 of 10 with spending as entered. The count with Guardrails under Your plan isn’t worked out. Its row says why.')
    expect([half(plan.halves.compared).ring[0], half(plan.halves.alternative).ring[0]]).toEqual(['7 of 10', '8 of 10'])
    // A pair that differs in its style alone keeps its own sentence, and no count.
    const styleOnly = probability(nine, left([lever(FC)], failed.answer))
    expect(styleOnly.metrics.difference).toBe(`${OPENS} The count with Guardrails under New what-if isn’t worked out. Its row says why.`)
    for (const v of [what, plan, styleOnly]) expect(v.metrics.differenceReserve.length).toBeGreaterThanOrEqual(v.metrics.difference!.length)
  })

  it('no style on either side: the two counts, then the finer count, and nothing of a style in the cell or its reserve', () => {
    const v = probability(unstyled, left([LESS], STYLED_ENTERED.hold.answer))
    const { rule: _unread, ...noRule } = headlineExtras((answered(STYLED_ENTERED.hold.answer) as Extract<Answered, { kind: 'headline' }>).result)
    expect(noRule, '[test setup] no style’s reading on the run').not.toHaveProperty('rule')
    // 598 of 2,000 run out in your plan (29.9, so 70 last) and 239 in the what-if (11.95, 88).
    expect(v.metrics.difference).toBe('Your plan shows 7 of 10. New what-if shows 9 of 10. Out of 100 futures, your plan lasts in about 70, and new what-if in about 88.')
    expect(v.metrics.differenceReserve).not.toMatch(/Guardrails|Floor and Ceiling|as entered/)
    // Recommended keeps its name's capital in both sentences.
    const rec = probability(unstyled, { record, whatIf: { pick: 'recommended', bundle: pick, view: landedOn(STYLED_ENTERED.hold.answer) } })
    expect(rec.metrics.difference).toBe('Your plan shows 7 of 10. Recommended shows 9 of 10. Out of 100 futures, your plan lasts in about 70, and Recommended in about 88.')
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
      planRuleSteady: null,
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
        expect(m.lines.join(' '), f.name).not.toMatch(/room to spend|start to get close/)
      }
    }
    for (const f of [STYLED_RETIRED.higherToTop, STYLED_RETIRED.sameAlike]) {
      const m = clause(f, 'room', [7_100, 7_200])
      const rule = planRuleName(answered(f.answer).draft)!
      expect(m.noClause, f.name).toBeUndefined()
      expect(m.lines[0], f.name).toBe(
        `Without ${rule}, there looks to be room to spend more than $6,500 a month. At about $7,100 a month, your plan would still be on track. Above that, it starts to get close to the line.`,
      )
      expect(m.clauseReserve!.length).toBeGreaterThanOrEqual(m.lines[0]!.length)
    }
  })

  it('the hold and the sized trim name the plan without its style; a style not worked out keeps today’s words', () => {
    expect(clause(STYLED_RETIRED.higher, 'on-the-line').lines[0]).toBe('Without Guardrails, your plan is under the on-track line.')
    expect(clause(STYLED_ENTERED.failed, 'on-the-line').lines[0]).toBe('With spending as entered, your plan is under the on-track line.')
    const TRIM = 'Without Guardrails, spending below $6,500 a month would let your money last in more futures. Your plan gets on track at about $5,000 a month'
    const trim = clause(STYLED_RETIRED.higherHalfRanOut, 'trim', [5_000, 5_100])
    expect(trim.lines[0]).toBe(`${TRIM} without Guardrails.`)
    expect(trim.clauseReserve!.length).toBeGreaterThanOrEqual(trim.lines[0]!.length)
  })
})

/** Every string a view holds, with where it stands. A plan whose stops are typed names no date anywhere. */
const datesIn = (view: unknown, where = ''): string[] =>
  typeof view === 'string'
    ? /\bdates?\b.|\btries\b|B9 found/i.test(view) ? [`${where}: ${view}`] : []
    : view !== null && typeof view === 'object' ? Object.entries(view).flatMap(([k, v]) => datesIn(v, `${where}.${k}`)) : []

describe('stops they typed: the answer leads with the odds at that stop', () => {
  const STYLED = STYLED_WORKING.sooner.answer
  const essentials = (odds: string) => `If you cut your spending to the essentials alone for good, your money would last in ${odds} futures.`

  it.each([
    // Read off the recorded curves: 2, 5 and 9 of 10 as entered at 0, 3 and 9 years out.
    [0, 'Off track: if you stop when you plan to, your money lasts in about 2 of 10 futures.', 'about 8 of 10', '2 of 10', 'if you stop in 2026'],
    [3, 'Off track: if you stop when you plan to, your money lasts in about 5 of 10 futures.', 'about 9 of 10', '5 of 10', 'if you stop in 2029'],
    [9, 'On track: if you stop when you plan to, your money lasts in about 9 of 10 futures.', 'better than 9 of 10', '9 of 10', 'if you stop in 2035'],
  ])('with no style, %i years out: one sentence on every host, whatever the odds', (stop, lead, floor, count, caption) => {
    const h = hosts(atTypedStop(UNSTYLED.working, stop))
    expect([h.intro.lead, h.pinned.lead, h.pinned.second, h.ring.centre, h.ring.caption]).toEqual([lead, lead, essentials(floor), count, caption])
    expect(datesIn({ ...h, card: { ...h.card, view: null }, odds: null })).toEqual([])
  })

  it.each([
    [0, 'Off track with your Guardrails: if you stop when you plan to, your money lasts in 2 of 10 futures, as without it. But about 1 more of 100 run out.'],
    [3, 'Off track with your Guardrails: if you stop when you plan to, your money lasts in 6 of 10 futures. Without it, 5 of 10.'],
    // The one year whose two words part: 71 futures in 100 held with the style, 62 without it.
    [4, 'Borderline with your Guardrails: if you stop when you plan to, your money lasts in 7 of 10 futures. Without it, 6 of 10.'],
    [9, 'On track with your Guardrails: if you stop when you plan to, your money lasts in 9 of 10 futures, as without it. But about 9 fewer of 100 run out.'],
  ])('with a style, %i years out: the count is the style’s, against the one without it', (stop, lead) => {
    const h = hosts(atTypedStop(STYLED, stop))
    expect([h.intro.lead, h.pinned.lead]).toEqual([lead, lead])
    expect(h.pinned.price).toMatch(/^The cost is less spending: /)
    expect(datesIn({ ...h, card: { ...h.card, view: null }, odds: null })).toEqual([])
  })

  it('Odds by stop year marks that stop, on whichever side of the line it stands, and calls no bar a date', () => {
    const barsOf = (answer: ModelAnswer) => hosts(answer).odds!.series.map((s) => ({ id: s.id, marked: s.columns.filter((c) => c.isCrown).map((c) => [c.year, c.inline, c.describe]) }))
    const plain = (stop: number) => barsOf(atTypedStop(UNSTYLED.working, stop))[0]!.marked
    expect(plain(3)).toEqual([[2029, 'Your stop · 5 of 10', 'Stopping in 2029 with your full spending: your money lasts in about 5 of 10 futures, below the line. That’s the stop you planned.']])
    expect(plain(9)).toEqual([[2035, 'Your stop · 9 of 10', 'Stopping in 2035 with your full spending: your money lasts in about 9 of 10 futures, at or above the line. That’s the stop you planned.']])
    // Beside a style the one stop is marked once, on the style's own bars.
    const styled = barsOf(atTypedStop(STYLED, 3))
    expect(styled.map((s) => [s.id, s.marked.length])).toEqual([['style', 1], ['hero', 0], ['floor', 0]])
    expect(styled[0]!.marked[0]![2]).toMatch(/^Stopping in 2029 with (your )?Guardrails: your money lasts in about 6 of 10 futures, below the line\. That’s the stop you planned\./)
    for (const answer of [UNSTYLED.working, STYLED]) expect(datesIn(hosts(atTypedStop(answer, 3)).odds)).toEqual([])
  })

  it('a style that was not worked out: the count is said to be without it', () => {
    const answer = atTypedStop(STYLED, 3)
    if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('[test setup]')
    const unread = { ...answer, outcome: { ...answer.outcome, rule: { kind: 'unread' as const, style: 'guardrails' as const, reason: 'x' } } }
    expect(hosts(unread).pinned.lead).toBe('Off track: if you stop when you plan to, your money lasts in about 5 of 10 futures. That count is without your Guardrails, which isn’t worked out.')
    const h = hosts(unread)
    expect(datesIn({ ...h, card: { ...h.card, view: null } })).toEqual([])
    expect(h.ruleDate!.line).toBe('Your odds with Guardrails: not worked out.')
    // Beside a what-if that drops the style: the cell, and the same words aloud.
    const beside = probability(unread, { whatIf: { pick: 'new', bundle: [lever(null)], view: landedPair(pairOf(STYLED), 'none') } })
    expect(beside.metrics.difference).toBe('These differ only in how spending reacts to the markets. Your odds with Guardrails: not worked out.')
    expect(datesIn(beside.metrics)).toEqual([])
  })

  it('opened after that stop: the lead says it has passed', () => {
    const answer = answered(atTypedStop(UNSTYLED.working, 1))
    const snapshot: MemoryModelSnapshot = { draft: answer.draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false }
    expect(pinnedLines(snapshot, 2027).lead, 'the year itself is not past').toBe('Off track: if you stop when you plan to, your money lasts in about 3 of 10 futures.')
    expect(pinnedLines(snapshot, 2028).lead).toBe('Off track: the stop you planned for 2027 has passed. With that stop, your money lasts in about 3 of 10 futures.')
  })

  /** The plan starts in a year after a stop it holds: Alex's was May 2024, and Sam's is `sam`. */
  const moved = (recorded: ModelAnswer, sam: number): ModelAnswer => {
    const answer = answered(atTypedStop(recorded, 0))
    const stops = [{ year: 2024, month: 5 }, { year: sam, month: 1 }]
    const people = answer.draft.people.map((p, i) => ({ ...p, plannedStop: stops[i] })) as unknown as typeof answer.draft.people
    return { ...answer, draft: { ...answer.draft, people, laterStop: { personIndex: 1, years: sam - 2026, coversBoth: true } } } as ModelAnswer
  }

  it('a stop from before the plan’s first year: every host says it has passed, by the year they entered, and none calls the first year their stop', () => {
    for (const [recorded, lead] of [
      [UNSTYLED.working, 'Off track: the stop you planned for 2024 has passed. With that stop, your money lasts in about 2 of 10 futures.'],
      [STYLED, 'Off track with your Guardrails: the stop you planned for 2024 has passed. With that stop, your money lasts in 2 of 10 futures, as without it. But about 1 more of 100 run out.'],
    ] as const) {
      const h = hosts(moved(recorded, 2031))
      expect([h.intro.lead, h.pinned.lead]).toEqual([lead, lead])
      expect([h.ring.caption, h.ring.note]).toEqual(['if one of you had stopped in 2024', 'Sam will stop in 2031.'])
      expect(h.reserve.leads.every((l) => l.includes('the stop you planned for 2024 has passed')), 'the room held').toBe(true)
      // No bar is theirs, and the other bars don't move a stop that has passed.
      expect(h.odds!.series.flatMap((s) => s.columns.filter((c) => c.isCrown))).toEqual([])
      expect(JSON.stringify(h.odds)).not.toMatch(/Your stop|the stop you planned|Each bar moves both/)
      expect(JSON.stringify(h.odds), '[test setup] the first year’s own bar is drawn').toContain('Stopping in 2026')
    }
    const facts = probability(moved(STYLED, 2031)).facts!
    expect(facts.map((g) => g.heading)).toEqual(['Your plan, with Guardrails: about 2 of 10 futures'])
    expect(JSON.stringify([facts, hosts(moved(STYLED, 2031)).ruleDate])).not.toMatch(/[Ss]topping in/)
  })

  it('two stops still to come: the chart says each bar moves both', () => {
    expect(hosts(atTypedStop(UNSTYLED.working, 3)).odds!.notes).toContain('Each bar moves both of your stops by the same number of years.')
  })
})
