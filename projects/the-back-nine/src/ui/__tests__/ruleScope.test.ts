// Gap 9's U9 (R23): the one line every page whose figures stay on spending as entered prints (src/ui/ruleScope.ts), and the
// one test over every such line that greps the direction words and allows only Snapshot's still-working date.
// Expected words are TYPED BY HAND (a copy plant is only killed by hand-typed words).
import { describe, expect, it } from 'vitest'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { DateSearchOutcome, DateTrackOutcome, Headline, SimulationResult, SpendingRuleSummary, WhatIfLeverV6 } from '@shared/model'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { cashFlowsRuleScope, planRuleScope, planRuleScopeAlone, snapshotRuleScope, strategiesRuleScope } from '../ruleScope'
import { bundleRuleName, planRuleName, styleName, styleOfBundle } from '../spendingStyleName'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING } from './styledAnswers'

const RETIRED = DEV_SEEDS.retired
const G = guardrailsAtDefaults()
const FC = floorCeilingAtDefaults()
/** `retired` on Guardrails, with a hold figure so the style builds a rule. */
const G_PLAN: ScenarioDraft = { ...RETIRED, spendingStyle: G, holdFigureReal: 0.6 * RETIRED.annualSpendingReal! }
/** The same with no hold figure: the style builds no rule (no budget), so Retirement Details draws no rule chart. */
const G_UNBUILT: ScenarioDraft = { ...RETIRED, spendingStyle: G }
const { holdFigureReal: _h, ...noHold } = G_UNBUILT
const G_NO_HOLD = noHold as ScenarioDraft

/** A run's own facts (`budgetguardrails`, recorded): some futures fall below the plan, so a count no lower owes a price. */
const FACTS = ((a: ModelAnswer) => {
  if (a.kind !== 'headline' || a.result.ruleSummary?.kind !== 'read') throw new Error('[test setup] no facts')
  return a.result.ruleSummary.facts
})(STYLED_RETIRED.higher.answer)

const headline = (n: number, state: Headline['outcomeState'] = 'on-track'): Headline => ({ outcomeState: state, xOfTen: { value: n, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 })
const headlineAnswer = (draft: ScenarioDraft, plan = 9, rule?: number, ruleState?: Headline['outcomeState']): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 'k',
    result: {
      headline: headline(plan),
      ...(rule !== undefined ? { ruleSummary: { kind: 'read', style: 'guardrails', headline: headline(rule, ruleState), facts: FACTS } as SpendingRuleSummary } : {}),
    } as unknown as SimulationResult,
  }) as unknown as ModelAnswer

/** The same answer whose rule pass did not read (KTD6: a pass that threw or went non-finite), its summary 'unread'. */
const unreadAnswer = (draft: ScenarioDraft): ModelAnswer => {
  const a = headlineAnswer(draft) as unknown as { result: object }
  return { ...a, result: { ...a.result, ruleSummary: { kind: 'unread', style: 'guardrails', reason: 'a defect' } } } as unknown as ModelAnswer
}

const styleLever = (rule: 'none' | typeof G | typeof FC): WhatIfLeverV6 =>
  ({ kind: 'spending-style', choice: rule === 'none' ? { kind: 'none' } : { kind: 'rule', rule } }) as unknown as WhatIfLeverV6

const WHERE_G = 'Your plan’s reading with Guardrails is on Retirement → Analysis, under Probability and Retirement Details.'
/** R23's reason (U10's walk, D-W3, fork (a)), typed by hand; since U10's small read (O-W5) it points nowhere of its own. */
const WHY_G = 'That’s because a reading with Guardrails needs its costs beside it: how much it cuts your spending, how often, and how often a future runs out.'
/** The one pointer after the reason (O-W5): the costs and your plan's reading, Retirement → Analysis named once. */
const COSTS_WHERE_G = 'Those costs, and your plan’s reading with Guardrails, are on Retirement → Analysis, under Probability and Retirement Details.'
/** Snapshot's pointer where the ring reads the style and no price is owed: what it does to spending, never "cuts" alone. */
const CHANGES_WHERE_G =
  'How much Guardrails changes your spending, how often it cuts, and how often a future runs out are on Retirement → Analysis, under Probability and Retirement Details.'
/** Cash Flows' plain-table reason, typed by hand. */
const SPENDING_WHERE_G = 'What Guardrails does to your spending is on Retirement → Analysis, under Probability.'
const TABLE_G = 'That’s because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet.'

describe('Gap 9’s U9: the one name and the one test (spendingStyleName)', () => {
  it('names each rule as the Living drawer does, and reads the plan’s style and a bundle’s', () => {
    expect(styleName('guardrails')).toBe('Guardrails')
    expect(styleName('floor-and-ceiling')).toBe('Floor and Ceiling')
    expect(planRuleName(RETIRED)).toBeNull()
    expect(planRuleName(G_PLAN)).toBe('Guardrails')
    expect(styleOfBundle([], 'guardrails'), 'an empty bundle holds the plan’s').toBe('guardrails')
    expect(styleOfBundle([styleLever('none')], 'guardrails'), 'keeps pace: none').toBeUndefined()
    expect(bundleRuleName([styleLever(FC)], undefined)).toBe('Floor and Ceiling')
  })
})

describe('Gap 9’s U9: R23’s line for each host (ruleScope)', () => {
  it('a plan with no style: no line anywhere', () => {
    const a = headlineAnswer(RETIRED)
    expect(planRuleScope(a)).toBeNull()
    expect(snapshotRuleScope(a)).toBeNull()
    expect(strategiesRuleScope(a)).toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'plan' })).toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [] })).toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [], whatIfName: 'new what-if', styleOnly: false, recommended: false })).toBeNull()
  })

  it('a plan page names the rule, says spending as entered and why, and points at Probability and Retirement Details; Cash Flows’ table gives the plan’s own reason for a table', () => {
    expect(planRuleScope(headlineAnswer(G_PLAN, 9, 9))).toBe(`Every figure on this page uses spending as entered, without Guardrails. ${WHY_G} ${COSTS_WHERE_G}`)
    // The plan’s reason for a table is another (it may not pair the rule’s spending with the plan’s balances), said in few
    // words (U10’s second read, C-W7 fork (b)).
    expect(cashFlowsRuleScope(headlineAnswer(G_PLAN), { kind: 'plan' })).toBe(
      `Every figure on this page uses spending as entered, without Guardrails. That’s because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. ${WHERE_G}`,
    )
  })

  it('U11 round 1, D5: all retired, the costs ride the pointer only where the headline run READ the rule; a pass that did not read (or no summary) takes the plain pointer, as the date route’s unread date does', () => {
    const lead = `Every figure on this page uses spending as entered, without Guardrails. ${WHY_G}`
    expect(planRuleScope(unreadAnswer(G_PLAN))).toBe(`${lead} ${WHERE_G}`)
    expect(planRuleScope(headlineAnswer(G_PLAN)), 'no summary on the answer').toBe(`${lead} ${WHERE_G}`)
    expect(planRuleScope(headlineAnswer(G_PLAN, 9, 9)), 'read').toBe(`${lead} ${COSTS_WHERE_G}`)
  })

  it('an unbuilt style (no hold figure) still gets the line, pointing at Probability alone (no rule chart to point at), and claims no costs there (no rule is read)', () => {
    expect(planRuleScope(headlineAnswer(G_NO_HOLD))).toBe(
      `Every figure on this page uses spending as entered, without Guardrails. ${WHY_G} Your plan’s reading with Guardrails is on Retirement → Analysis, under Probability.`,
    )
  })

  it('Snapshot, all retired: under a ring that reads the style the line speaks of every OTHER figure, and says where what the style does is read only where no price stands above it; a style not worked out leaves every figure as entered, and gives no second reason', () => {
    const OTHERS = 'Every other figure on this page uses spending as entered, without Guardrails.'
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 7, 9)), 'higher: the price is under the ring').toBe(OTHERS)
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 9, 9)), 'the same count').toBe(OTHERS)
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 9, 8, 'borderline')), 'lower: no price').toBe(`${OTHERS} ${CHANGES_WHERE_G}`)
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 7, 0, 'off-track')), 'none of them').toBe(`${OTHERS} ${CHANGES_WHERE_G}`)
    expect(snapshotRuleScope(STYLED_RETIRED.failing.answer), 'nobody below the plan').toBe(`${OTHERS} ${CHANGES_WHERE_G}`)
    for (const a of [unreadAnswer(G_PLAN), headlineAnswer(G_PLAN), headlineAnswer(G_NO_HOLD)]) expect(snapshotRuleScope(a), 'not worked out').toBe('Every figure on this page uses spending as entered, without Guardrails.')
    // A run the engine turned down reads nothing either way: the plan pages' own line.
    const none = { ...headlineAnswer(G_PLAN), result: { headline: headline(0, 'indeterminate') } } as unknown as ModelAnswer
    expect(snapshotRuleScope(none)).toBe(`Every figure on this page uses spending as entered, without Guardrails. ${WHY_G} ${WHERE_G}`)
  })

  it('Cash Flows and Maps: where the answer pinned over them reads the style, the line leaves that answer out and points at what is left to read; unread, and in the file, the plain opening', () => {
    const FIGURES = `figure on this page uses spending as entered, without Guardrails. ${TABLE_G}`
    for (const read of [headlineAnswer(G_PLAN, 7, 9), headlineAnswer(G_PLAN, 7, 7, 'borderline'), headlineAnswer(G_PLAN, 7, 4, 'off-track')]) {
      expect(cashFlowsRuleScope(read, { kind: 'plan' })).toBe(`Apart from the answer pinned at the top, every ${FIGURES} ${SPENDING_WHERE_G}`)
      expect(cashFlowsRuleScope(read, { kind: 'plan' }, true)).toBe(`Every ${FIGURES} ${SPENDING_WHERE_G}`)
    }
    for (const file of [false, true]) expect(cashFlowsRuleScope(unreadAnswer(G_PLAN), { kind: 'plan' }, file)).toBe(`Every ${FIGURES} ${WHERE_G}`)
    // Recommended drawn: the pinned answer reads your plan and never the pick, worked out or not.
    const PICK =
      'figure on this page is the Recommended strategy with spending as entered, without Guardrails. That’s because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. Its reading with Guardrails is its ring on Retirement → Analysis → Probability, once it is open there. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts.'
    for (const a of [headlineAnswer(G_PLAN, 7, 9), headlineAnswer(G_PLAN, 7, 4, 'off-track'), unreadAnswer(G_PLAN)]) {
      expect(cashFlowsRuleScope(a, { kind: 'recommended', bundle: [] })).toBe(`Apart from the answer pinned at the top, which reads your plan, every ${PICK}`)
      expect(cashFlowsRuleScope(a, { kind: 'recommended', bundle: [] }, true)).toBe(`Every ${PICK}`)
    }
    // No other page pins the answer: its line stays whole.
    expect(planRuleScope(headlineAnswer(G_PLAN, 7, 9))!.startsWith('Every figure on this page ')).toBe(true)
  })

  it('Snapshot, still working: the line speaks of every figure but the ring’s where that reads the style; the plan pages’ pointer carries the costs only where Probability reads them', () => {
    const curve = Array.from({ length: 11 }, (_, i) => ({ offsetYears: i, survivalFraction: 0.5 + i * 0.05, quantizedLowerBound: 0.5 + i * 0.05, clears: 0.5 + i * 0.05 >= 0.85 }))
    const dated = (offsetYears: number): DateTrackOutcome =>
      ({ kind: 'confirmed-date', offsetYears, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.9, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve }) as DateTrackOutcome
    const noDate = { kind: 'no-date-in-window', curve, nonMonotoneOffsets: [], nearest: { offsetYears: 10, quantizedLowerBound: 0.8 } } as unknown as DateTrackOutcome
    const draft = { ...DEV_SEEDS.dateguardrails } as ScenarioDraft
    const facts = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, { lostFuturesAbovePlan: 0 }]))
    const answer = (rule: { kind: 'read'; offset: number } | { kind: 'none' } | { kind: 'unread' }) =>
      ({
        kind: 'date',
        tier: 'final',
        draft,
        inputKey: 'k',
        outcome: {
          kind: 'dates',
          tier: 'final',
          floor: dated(5),
          lifestyle: dated(5),
          windowTopYears: DATE_OFFSET_WINDOW_TOP,
          seed: 1,
          band: { offsetYears: 5, track: 'lifestyle' },
          rule:
            rule.kind === 'unread'
              ? { kind: 'unread', style: 'guardrails' }
              : { kind: 'read', style: 'guardrails', track: rule.kind === 'none' ? noDate : dated(rule.offset), facts },
        } as unknown as DateSearchOutcome,
      }) as unknown as ModelAnswer
    const lead = `Every figure on this page uses spending as entered, without Guardrails. ${WHY_G}`
    // S13: Snapshot's ring, its dials and its fan's own note all say what they read while the answer reads the style, so the
    // page has no line, priced or not, dated or not.
    for (const f of Object.values(STYLED_WORKING)) expect(snapshotRuleScope(f.answer), f.name).toBeNull()
    // Not worked out: the ring is as entered too, and the reason stands right above, so no second one follows.
    expect(snapshotRuleScope(STYLED_ENTERED.dateFailed.answer)).toBe('Every figure on this page uses spending as entered, without Guardrails.')
    // The other pages' pointer on the same route: the costs wherever the answer is read with the style.
    expect(planRuleScope(answer({ kind: 'read', offset: 7 }))).toBe(`${lead} ${COSTS_WHERE_G}`)
    // The dates the seeds print (U11 round 1, D9; view-tests [3]): sooner (offset 3, `dateguardrails`' own state) and the
    // same date (offset 5, `datencguardrails`') read the facts at the rule's date too, so the pointer carries the costs.
    expect(planRuleScope(answer({ kind: 'read', offset: 3 })), 'sooner').toBe(`${lead} ${COSTS_WHERE_G}`)
    expect(planRuleScope(answer({ kind: 'read', offset: 5 })), 'the same date').toBe(`${lead} ${COSTS_WHERE_G}`)
    expect(planRuleScope(answer({ kind: 'unread' }))).toBe(`${lead} ${WHERE_G}`)
    expect(planRuleScope(answer({ kind: 'none' })), 'no date: the facts are read at the window’s last year').toBe(`${lead} ${COSTS_WHERE_G}`)
    expect(planRuleScope(STYLED_ENTERED.essentials.answer), 'the essentials’ own date gives them no stop year').toContain(WHERE_G)
    // A date answer that found no dates (an input failure): no rule date and no costs.
    const failed = { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'input-failure', reason: 'x' } } as unknown as ModelAnswer
    expect(snapshotRuleScope(failed)).toBe(`${lead} ${WHERE_G}`)
  })

  it('U10’s small read, O-W5: after the reason, every form names Retirement → Analysis once', () => {
    expect(slots.ruleScopeCostsWhere('Floor and Ceiling', { kind: 'reading', details: false, costs: true })).toBe(
      'Those costs, and your plan’s reading with Floor and Ceiling, are on Retirement → Analysis, under Probability.',
    )
    const places = [
      ...([true, false] as const).flatMap((details) => ([true, false] as const).map((costs) => ({ kind: 'reading' as const, details, costs }))),
      ...(['neither', 'unread'] as const).map((date) => ({ kind: 'date' as const, date })),
    ]
    for (const r of ['Guardrails', 'Floor and Ceiling']) {
      for (const place of places) {
        const where = slots.ruleScopeCostsWhere(r, place)
        const line = slots.ruleScopePlan(r, where, true)
        expect(line.split('Retirement → Analysis').length - 1, line).toBe(1)
      }
      const unpriced = slots.ruleScopeSnapshot(r, 'unpriced')
      expect(unpriced.split('Retirement → Analysis').length - 1, unpriced).toBe(1)
    }
  })

  it('a plan dated only on the essentials: every page’s line keeps to what is true of all its figures, none of them “with spending as entered”; Blueprint’s, over the date line alone, keeps its words', () => {
    const curve = Array.from({ length: 11 }, (_, i) => ({ offsetYears: i, survivalFraction: 0.5, quantizedLowerBound: 0.5, clears: false }))
    const noDate = { kind: 'no-date-in-window', curve, nonMonotoneOffsets: [], nearest: { offsetYears: 10, quantizedLowerBound: 0.8 } } as unknown as DateTrackOutcome
    const floor = { kind: 'confirmed-date', offsetYears: 5, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.9, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve } as DateTrackOutcome
    const answer = (track: 'floor' | 'lifestyle', draft: ScenarioDraft = DEV_SEEDS.dateguardrails) =>
      ({ kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', tier: 'final', floor, lifestyle: noDate, windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, band: { offsetYears: 5, track }, rule: { kind: 'read', style: 'guardrails', track: noDate, facts: {} } } as unknown as DateSearchOutcome }) as unknown as ModelAnswer
    const a = answer('floor')
    const NEITHER = 'With Guardrails, your plan has no date either (on Retirement → Analysis → Probability).'
    expect(snapshotRuleScope(a)).toBe(`Every figure on this page is without Guardrails. ${WHY_G} ${NEITHER}`)
    // The style not worked out there: no second reason under the real one, and still never "with spending as entered".
    const unread = { ...a, outcome: { ...(a as { outcome: object }).outcome, rule: { kind: 'unread', style: 'guardrails' } } } as unknown as ModelAnswer
    expect(snapshotRuleScope(unread)).toBe('Every figure on this page is without Guardrails. Your plan’s date with Guardrails isn’t worked out (on Retirement → Analysis → Probability).')
    expect(planRuleScope(a)).toBe(`Every figure on this page is without Guardrails. ${WHY_G} ${WHERE_G}`)
    expect(cashFlowsRuleScope(a, { kind: 'plan' })).toBe(`Every figure on this page is without Guardrails. ${TABLE_G} ${WHERE_G}`)
    // Every ring is read on the essentials without a style here (S20): no line sends a what-if's reading to its ring.
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [styleLever(G)] })).toBe(
      `Apart from the answer pinned at the top, which reads your plan, every figure on this page is this what-if without Guardrails. ${TABLE_G}`,
    )
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [styleLever(G)], whatIfName: 'new what-if', styleOnly: false, recommended: false })).toBe(
      `Both sides of this table are drawn on the essentials alone, without Guardrails. ${TABLE_G} ${WHERE_G}`,
    )
    // Blueprint prints the date line and no run's figure, and that line reads the full spending. The date line above says
    // the style has no date (or isn't worked out), the real reason, so the line is the scope alone, nothing after it.
    expect(planRuleScopeAlone(a, true)).toBe('Every figure on this page uses spending as entered, without Guardrails.')
    expect(planRuleScopeAlone(a)).toBe('Every figure on this page is without Guardrails.')
    // A band on the full spending keeps today's words.
    expect(planRuleScope(answer('lifestyle'))).toBe(`Every figure on this page uses spending as entered, without Guardrails. ${WHY_G} ${WHERE_G}`)
    // And with no style, no line.
    expect(planRuleScope(answer('floor', DEV_SEEDS.datemixed))).toBeNull()
  })

  it('the solver’s pages say every strategy is ranked with spending as entered, and why', () => {
    expect(strategiesRuleScope(headlineAnswer(G_PLAN))).toBe(
      `Every figure on this page is read on your plan with spending as entered, without Guardrails. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts. ${WHERE_G}`,
    )
  })

  it('Cash Flows speaks for the run it draws and the rule ITS copy holds, never your plan’s by default', () => {
    const a = headlineAnswer(G_PLAN)
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [styleLever(FC)] })).toBe(
      'Apart from the answer pinned at the top, which reads your plan, every figure on this page is this what-if with spending as entered, without Floor and Ceiling. That’s because each year’s spending with Floor and Ceiling and that year’s savings have to come from one run, and that table isn’t built yet. Its reading with Floor and Ceiling is its ring on Retirement → Analysis → Probability, once it is open there.',
    )
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [styleLever('none')] }), 'a what-if that keeps pace holds no rule').toBeNull()
    expect(cashFlowsRuleScope(headlineAnswer(RETIRED), { kind: 'what-if', bundle: [styleLever(G)] }), 'a what-if’s own rule on an unstyled plan').toContain('without Guardrails')
    // The file's form (U11 round 1, D6): no answer pinned over a file, and no page.
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [styleLever(FC)] }, true)).toBe(
      'Every figure in this file is this what-if with spending as entered, without Floor and Ceiling. That’s because each year’s spending with Floor and Ceiling and that year’s savings have to come from one run, and that table isn’t built yet. Its reading with Floor and Ceiling is its ring on Retirement → Analysis → Probability, once it is open there.',
    )
    expect(cashFlowsRuleScope(a, { kind: 'plan' }, true), 'a form with no file form of its own: the page’s').toBe(cashFlowsRuleScope(a, { kind: 'plan' }))
    // Recommended's table leaves the rule out for the table's reason, its reading is where a what-if's is, and only its
    // ranking leaves the rule out for good.
    expect(cashFlowsRuleScope(a, { kind: 'recommended', bundle: [] })).toBe(
      'Apart from the answer pinned at the top, which reads your plan, every figure on this page is the Recommended strategy with spending as entered, without Guardrails. That’s because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. Its reading with Guardrails is its ring on Retirement → Analysis → Probability, once it is open there. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts.',
    )
    expect(cashFlowsRuleScope(headlineAnswer(RETIRED), { kind: 'recommended', bundle: [] }), 'no style: no line').toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [styleLever('none')], whatIfName: 'new what-if', styleOnly: true, recommended: false })).toBe(
      'Your plan and new what-if differ only in how spending reacts to the markets. Both sides of this table are drawn with spending as entered, so no difference shows here: each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. The reading with Guardrails is your plan’s ring on Retirement → Analysis → Probability.',
    )
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [styleLever(FC)], whatIfName: 'Retire at 62', styleOnly: false, recommended: false })).toBe(
      'Both sides of this table are drawn with spending as entered, without either side’s spending rule. That’s because each year’s spending with a spending rule and that year’s savings have to come from one run, and that table isn’t built yet. Each side’s reading with its rule is its ring on Retirement → Analysis → Probability.',
    )
    // Recommended beside your plan: both readings are their rings, and the line closes on the ranking.
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [], whatIfName: 'recommended', styleOnly: false, recommended: true })).toBe(
      'Both sides of this table are drawn with spending as entered, without Guardrails. That’s because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. Each side’s reading with its rule is its ring on Retirement → Analysis → Probability. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts.',
    )
  })

  it('S21: still working, a what-if’s line sends its reading with a style to its ring, as all retired, whether or not your plan holds one (Cash Flows’ what-if and its pair); none says no what-if is read with a rule', () => {
    const RING_G = 'Its reading with Guardrails is its ring on Retirement → Analysis → Probability, once it is open there.'
    const bare = { ...DEV_SEEDS.dip } as ScenarioDraft
    expect(bare.spendingStyle, '[test setup] dip holds no style').toBeUndefined()
    const styled = { ...DEV_SEEDS.dateguardrails } as ScenarioDraft
    const working = (draft: ScenarioDraft) => (draft === styled ? STYLED_WORKING.sooner.answer : ({ kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'input-failure', reason: 'x' } } as unknown as ModelAnswer))
    const whatIf = (d: ScenarioDraft) => cashFlowsRuleScope(working(d), { kind: 'what-if', bundle: [styleLever(G)] })!
    const paired = (d: ScenarioDraft) => cashFlowsRuleScope(working(d), { kind: 'paired', bundle: [styleLever(FC)], whatIfName: 'new what-if', styleOnly: false, recommended: false })!
    expect(whatIf(bare).endsWith(RING_G), whatIf(bare)).toBe(true)
    expect(whatIf(styled).endsWith(RING_G), whatIf(styled)).toBe(true)
    expect(paired(bare).endsWith('The reading with Floor and Ceiling is new what-if’s ring on Retirement → Analysis → Probability.'), paired(bare)).toBe(true)
    expect(paired(styled).endsWith('Each side’s reading with its rule is its ring on Retirement → Analysis → Probability.'), paired(styled)).toBe(true)
    for (const line of [whatIf(bare), paired(bare), whatIf(styled), paired(styled)]) {
      expect(line, line).not.toContain('no what-if is read')
      expect(line, line).not.toContain('read only on your plan')
    }
  })
})

describe('U9: beside a stop-year lever, the pair on the spending both its sides stop on', () => {
  it('`datemixed` at a 4% start: the table spends the essentials alone, but with a lever both sides are on the full budget, and the line says so', () => {
    const a = STYLED_WORKING.onlyWithEssentials.answer
    const lever: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: 2035 }
    const paired = (bundle: readonly WhatIfLeverV6[]) => cashFlowsRuleScope(a, { kind: 'paired', bundle, whatIfName: 'new what-if', styleOnly: false, recommended: false })!
    expect(paired([lever]).startsWith('Both sides of this table are drawn with spending as entered, without Guardrails. ')).toBe(true)
    expect(paired([{ kind: 'claim-age', personIndex: 0, claimAge: 70 }]).startsWith('Both sides of this table are drawn on the essentials alone, without Guardrails. ')).toBe(true)
  })
})

describe('Gap 9’s U9: no R23 line claims a direction', () => {
  const DIRECTION = /\b(lower|higher|better|worse|safer|sooner|later)\b/i
  const BANNED = [/\bsafer\b/i, /only the markets/i, /RightCapital would/i, /(?<![a-z] )\bfloor\b(?! and ceiling)/i]
  const rules = ['Guardrails', 'Floor and Ceiling']
  const neutral: string[] = rules.flatMap((r) => [
    slots.ruleScopePlanWhere(r, true),
    slots.ruleScopePlanWhere(r, false),
    slots.ruleScopePlan(r, slots.ruleScopePlanWhere(r, true), true),
    slots.ruleScopePlan(r, slots.ruleScopePlanWhere(r, true), false),
    ...([true, false] as const).map((details) => slots.ruleScopePlan(r, slots.ruleScopeCostsWhere(r, { kind: 'reading', details, costs: details }), true)),
    slots.ruleScopePlan(r, slots.ruleScopeSpendingWhere(r), 'table', true),
    slots.ruleScopeRecommended(r, true),
    ...(['priced', 'unpriced', 'unread'] as const).map((style) => slots.ruleScopeSnapshot(r, style)),
    slots.ruleScopeStrategies(r, slots.ruleScopePlanWhere(r, true)),
    ...([true, false] as const).flatMap((ring) => [slots.ruleScopeWhatIf(r, ring), slots.ruleScopeWhatIf(r, ring, true)]),
    slots.ruleScopePaired('recommended', r, false, slots.ruleScopePairedWhere(null), true),
    slots.ruleScopeRecommended(r),
    slots.ruleScopePaired('new what-if', r, true, slots.ruleScopePairedWhere({ rule: r, side: 'new what-if' })),
    slots.ruleScopePaired('new what-if', null, false, slots.ruleScopePairedWhere(null)),
    slots.savedPickRankedWithout(r),
    slots.styledEssentialsRow(r),
    slots.styledEssentialsCell(r),
    slots.styledEssentialsCell(null),
    slots.probabilityRuleOddsNote(r),
    slots.probabilityRuleOddsNote(r, true),
    slots.ruleScopePlan(r, slots.ruleScopePlanWhere(r, true), true, false, 'floor'),
    slots.ruleScopeWhatIf(r, false, false, 'floor'),
    slots.ruleScopePaired('new what-if', r, false, slots.ruleScopePlanWhere(r, true), false, 'floor'),
    slots.analysisStyleSide('New what-if', r, 'none', 'floor'),
    slots.analysisStylePlan(r, 'floor'),
    slots.analysisStyleBoth(r, 'none', 'floor'),
    slots.analysisStylePair('New what-if', 'your plan', { kind: 'none' }, 'floor'),
    ...(['ring', 'none', 'recommended'] as const).map((w) => slots.analysisStyleSide('New what-if', r, w)),
    slots.analysisStylePlan(r),
    slots.confidenceStylePlan(r),
    ...(['ring', 'none', 'recommended'] as const).map((w) => slots.analysisStyleBoth(r, w)),
    ...([{ kind: 'each' }, { kind: 'one', rule: r, side: 'Retire at 62' }, { kind: 'none' }] as const).map((w) =>
      slots.analysisStylePair('New what-if', 'your plan', w),
    ),
    // Snapshot's two forms while someone works and no ring reads the style: why there is no date with it, no direction.
    ...(['neither', 'unread'] as const).map((date) => slots.ruleScopePlan(r, slots.ruleScopeCostsWhere(r, { kind: 'date', date }), true)),
  ])

  it('no line says how many more futures run out: the main answer does, with both its counts', () => {
    for (const line of neutral) expect(line, line).not.toMatch(/\b(fewer|more) futures\b/i)
  })

  it('every line names no direction and none of the banned words', () => {
    for (const line of neutral) {
      expect(line, line).not.toMatch(DIRECTION)
      for (const b of BANNED) expect(line, line).not.toMatch(b)
    }
  })

})
