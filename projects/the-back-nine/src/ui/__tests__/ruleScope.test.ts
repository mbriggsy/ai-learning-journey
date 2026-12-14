// Gap 9's U9 (R23): the one line every screen that stays on spending as entered prints (src/ui/ruleScope.ts), and the
// one test over every R23 line this unit adds that greps the direction words and allows only Snapshot's ring card forms.
// Expected words are TYPED BY HAND (a copy plant is only killed by hand-typed words).
import { describe, expect, it } from 'vitest'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { DateSearchOutcome, DateTrackOutcome, Headline, SimulationResult, SpendingRuleSummary, WhatIfLeverV6 } from '@shared/model'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { copy, slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { cashFlowsRuleScope, planRuleScope, snapshotRuleScope, strategiesRuleScope } from '../ruleScope'
import { bundleRuleName, planRuleName, styleName, styleOfBundle } from '../spendingStyleName'

const RETIRED = DEV_SEEDS.retired
const G = guardrailsAtDefaults()
const FC = floorCeilingAtDefaults()
/** `retired` on Guardrails, with a hold figure so the style builds a rule. */
const G_PLAN: ScenarioDraft = { ...RETIRED, spendingStyle: G, holdFigureReal: 0.6 * RETIRED.annualSpendingReal! }
/** The same with no hold figure: the style builds no rule (no budget), so Retirement Details draws no rule chart. */
const G_UNBUILT: ScenarioDraft = { ...RETIRED, spendingStyle: G }
const { holdFigureReal: _h, ...noHold } = G_UNBUILT
const G_NO_HOLD = noHold as ScenarioDraft

const headline = (n: number): Headline => ({ outcomeState: 'on-track', xOfTen: { value: n, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 })
const headlineAnswer = (draft: ScenarioDraft, plan = 9, rule?: number): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 'k',
    result: {
      headline: headline(plan),
      ...(rule !== undefined ? { ruleSummary: { kind: 'read', style: 'guardrails', headline: headline(rule), facts: {} } as unknown as SpendingRuleSummary } : {}),
    } as unknown as SimulationResult,
  }) as unknown as ModelAnswer

const styleLever = (rule: 'none' | typeof G | typeof FC): WhatIfLeverV6 =>
  ({ kind: 'spending-style', choice: rule === 'none' ? { kind: 'none' } : { kind: 'rule', rule } }) as unknown as WhatIfLeverV6

const WHERE_G = 'Your plan’s reading with Guardrails is on Retirement → Analysis, under Probability and Retirement Details.'
/** R23's reason (U10's walk, D-W3, fork (a)), typed by hand. */
const WHY_G = 'because a reading with Guardrails needs its costs beside it: how much it cuts your spending, how often, and how often a future runs out. Those are on Retirement → Analysis.'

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
    expect(snapshotRuleScope(a, { startCalendarYear: 2026, yearsSincePlanBuilt: 0 })).toBeNull()
    expect(strategiesRuleScope(a)).toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'plan' })).toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [] })).toBeNull()
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [], whatIfName: 'new what-if', styleOnly: false, recommended: false })).toBeNull()
  })

  it('a plan page names the rule, says spending as entered and why, and points at Probability and Retirement Details; Cash Flows’ table gives the plan’s own reason for a table', () => {
    expect(planRuleScope(headlineAnswer(G_PLAN))).toBe(`Every figure on this page uses spending as entered, without Guardrails, ${WHY_G} ${WHERE_G}`)
    // The plan’s reason for a table is another (it may not pair the rule’s spending with the plan’s balances), said in few
    // words (U10’s second read, C-W7 fork (b)).
    expect(cashFlowsRuleScope(headlineAnswer(G_PLAN), { kind: 'plan' })).toBe(
      `Every figure on this page uses spending as entered, without Guardrails, because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. ${WHERE_G}`,
    )
  })

  it('an unbuilt style (no hold figure) still gets the line, pointing at Probability alone (no rule chart to point at)', () => {
    expect(planRuleScope(headlineAnswer(G_NO_HOLD))).toBe(
      `Every figure on this page uses spending as entered, without Guardrails, ${WHY_G} Your plan’s reading with Guardrails is on Retirement → Analysis, under Probability.`,
    )
  })

  it('Snapshot: the ring card’s "lower" form only where the headline’s own run reads the rule’s count lower', () => {
    const clock = { startCalendarYear: 2026, yearsSincePlanBuilt: 0 }
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 9, 8), clock)).toBe(
      `Every figure on this page uses spending as entered, without Guardrails; with it, the ring’s count is lower. Guardrails is left out here ${WHY_G} ${WHERE_G}`,
    )
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 8, 9), clock), 'higher: no direction').toBe(planRuleScope(headlineAnswer(G_PLAN)))
    expect(snapshotRuleScope(headlineAnswer(G_PLAN, 9, 9), clock), 'the same: no direction').toBe(planRuleScope(headlineAnswer(G_PLAN)))
  })

  it('Snapshot, still working: the "where" is the Analysis tabs’ own date sentence, at Probability (later said as they say it)', () => {
    const curve = Array.from({ length: 11 }, (_, i) => ({ offsetYears: i, survivalFraction: 0.5 + i * 0.05, quantizedLowerBound: 0.5 + i * 0.05, clears: 0.5 + i * 0.05 >= 0.85 }))
    const dated = (offsetYears: number): DateTrackOutcome =>
      ({ kind: 'confirmed-date', offsetYears, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.9, marginAboveBar: 0.01 }, nonMonotoneOffsets: [], curve }) as DateTrackOutcome
    const draft = { ...DEV_SEEDS.dateguardrails } as ScenarioDraft
    const facts = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, { lostFuturesAbovePlan: 0 }]))
    const answer = (rule: { kind: 'read'; offset: number } | { kind: 'unread' }) =>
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
          rule: rule.kind === 'read' ? { kind: 'read', style: 'guardrails', track: dated(rule.offset), facts } : { kind: 'unread', style: 'guardrails' },
        } as unknown as DateSearchOutcome,
      }) as unknown as ModelAnswer
    const clock = { startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: 0 }
    expect(snapshotRuleScope(answer({ kind: 'read', offset: 7 }), clock)).toBe(
      `Every figure on this page uses spending as entered, without Guardrails, ${WHY_G} With Guardrails, your plan’s date is later (on Retirement → Analysis → Probability).`,
    )
    expect(snapshotRuleScope(answer({ kind: 'unread' }), clock)).toBe(
      `Every figure on this page uses spending as entered, without Guardrails, ${WHY_G} Your plan’s date with Guardrails isn’t worked out (on Retirement → Analysis → Probability).`,
    )
  })

  it('the solver’s pages say every strategy is ranked with spending as entered, and why', () => {
    expect(strategiesRuleScope(headlineAnswer(G_PLAN))).toBe(
      `Every figure on this page is read on your plan with spending as entered, without Guardrails. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts. ${WHERE_G}`,
    )
  })

  it('Cash Flows speaks for the run it draws and the rule ITS copy holds, never your plan’s by default', () => {
    const a = headlineAnswer(G_PLAN)
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [styleLever(FC)] })).toBe(
      'Apart from the answer pinned at the top, which reads your plan, every figure on this page is this what-if with spending as entered, without Floor and Ceiling, because each year’s spending with Floor and Ceiling and that year’s savings have to come from one run, and that table isn’t built yet. Its reading with Floor and Ceiling is under its ring on Retirement → Analysis → Probability, once it is open there.',
    )
    expect(cashFlowsRuleScope(a, { kind: 'what-if', bundle: [styleLever('none')] }), 'a what-if that keeps pace holds no rule').toBeNull()
    expect(cashFlowsRuleScope(headlineAnswer(RETIRED), { kind: 'what-if', bundle: [styleLever(G)] }), 'a what-if’s own rule on an unstyled plan').toContain('without Guardrails')
    expect(cashFlowsRuleScope(a, { kind: 'recommended', bundle: [] })).toBe(
      `Every figure on this page is the Recommended strategy with spending as entered, without Guardrails. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts. ${WHERE_G}`,
    )
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [styleLever('none')], whatIfName: 'new what-if', styleOnly: true, recommended: false })).toBe(
      'Your plan and new what-if differ only in how spending reacts to the markets. Both sides of this table are drawn with spending as entered, so no difference shows here: each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. The reading with Guardrails is under its ring on Retirement → Analysis → Probability.',
    )
    expect(cashFlowsRuleScope(a, { kind: 'paired', bundle: [styleLever(FC)], whatIfName: 'Retire at 62', styleOnly: false, recommended: false })).toBe(
      'Both sides of this table are drawn with spending as entered, without either side’s spending rule, because each year’s spending with a spending rule and that year’s savings have to come from one run, and that table isn’t built yet. Each side’s reading with its rule is under its ring on Retirement → Analysis → Probability.',
    )
  })
})

describe('Gap 9’s U9: no R23 line claims a direction, bar Snapshot’s ring card', () => {
  const DIRECTION = /\b(lower|higher|better|worse|safer|sooner|later)\b/i
  const BANNED = [/\bsafer\b/i, /only the markets/i, /RightCapital would/i, /(?<![a-z] )\bfloor\b(?! and ceiling)/i]
  const rules = ['Guardrails', 'Floor and Ceiling']
  const neutral: string[] = rules.flatMap((r) => [
    slots.ruleScopePlanWhere(r, true),
    slots.ruleScopePlanWhere(r, false),
    slots.ruleScopePlan(r, slots.ruleScopePlanWhere(r, true), true),
    slots.ruleScopePlan(r, slots.ruleScopePlanWhere(r, true), false),
    slots.ruleScopeStrategies(r, slots.ruleScopePlanWhere(r, true)),
    slots.ruleScopeWhatIf(r, true),
    slots.ruleScopeWhatIf(r, false),
    slots.ruleScopeRecommended(r, slots.ruleScopePlanWhere(r, true)),
    slots.ruleScopePaired('new what-if', r, true, slots.ruleScopePairedWhere(r)),
    slots.ruleScopePaired('new what-if', null, false, slots.ruleScopePairedWhere(null)),
    slots.ruleScopePaired('new what-if', r, false, copy.ruleScopeWorkingWhatIf),
    slots.probabilityRuleRecommendedRow(r),
    slots.probabilityRuleDateWhatIfRow(r, true),
    slots.probabilityRuleDateWhatIfRow(r, false),
    slots.probabilityRuleOddsNote(r),
    ...(['ring', 'working', 'recommended'] as const).map((w) => slots.analysisStyleSide('New what-if', r, w)),
    slots.analysisStylePlan(r),
    ...([{ kind: 'each' }, { kind: 'one', rule: r, side: 'Retire at 62' }, { kind: 'working' }, { kind: 'none' }] as const).map((w) =>
      slots.analysisStylePair('New what-if', 'your plan', w),
    ),
  ])

  it('every line names no direction and none of the banned words', () => {
    for (const line of neutral) {
      expect(line, line).not.toMatch(DIRECTION)
      for (const b of BANNED) expect(line, line).not.toMatch(b)
    }
  })

  it('only the ring card’s forms say a direction: the shared lead’s "lower" clause, and the Analysis tabs’ own date sentence', () => {
    const ring = rules.flatMap((r) => [
      slots.ruleScopePlanLower(r, slots.ruleScopePlanWhere(r, true)),
      ...(['date', 'later', 'none', 'neither', 'unread'] as const).map((k) => slots.ruleScopePlan(r, slots.probabilityRuleDateWhere(r, k, copy.ruleScopeAtProbability), true)),
    ])
    for (const line of ring) {
      const words = line.match(new RegExp(DIRECTION, 'gi')) ?? []
      expect(words.every((w) => w.toLowerCase() === 'lower' || w.toLowerCase() === 'later'), line).toBe(true)
      for (const b of BANNED) expect(line, line).not.toMatch(b)
    }
    expect(slots.ruleScopePlanLower('Guardrails', WHERE_G)).toContain('; with it, the ring’s count is lower.')
  })
})
