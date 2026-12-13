/**
 * Gap 9's U7, pass 3b (the six-lens review's S1, F1, F2, F5): the pinned caption prints each base's limit as a range over
 * the base's years, and every figure a range prints must be true of every year its count includes. Checked on REAL runs:
 * each future's finished rule pass is recorded as the engine folds it (a pass-through of `foldRuleFuture`, the way the
 * pass tests reach the longevity draw), and an independent read of each year, written here from the plan's own terms,
 * finds the years that spent at a limit. Every such year's binding limit lies inside its base's range, and the futures
 * with such a year are the caption's count. No expected figure is read from the engine.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { simulate } from '@engine/simulate'
import { reduceRuleFacts, type RulePass } from '@engine/spendingRule'
import { buildSpineParams } from '@intake/intakeMap'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import type { RuleLimitBase, SpendingRule, SpendingRuleRead } from '@shared/model'

interface Folded {
  readonly rule: SpendingRule
  readonly facts: RulePass['facts']
  readonly terms: RulePass['terms']
  readonly ruleLiving: readonly number[]
}
const record: { on: boolean; futures: Folded[] } = { on: false, futures: [] }
vi.mock('@engine/spendingRule', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/spendingRule')>()
  return {
    ...real,
    foldRuleFuture: (...args: Parameters<typeof real.foldRuleFuture>) => {
      const [, , pass] = args
      if (record.on) record.futures.push({ rule: pass.rule, facts: pass.facts, terms: [...pass.terms], ruleLiving: [...pass.tally.ruleLiving] })
      return real.foldRuleFuture(...args)
    },
  }
})
afterEach(() => {
  record.on = false
  record.futures = []
})

const bg = DEV_SEEDS.budgetguardrails
const ess = () => bg.budget!.filter((l) => l.tier === 'essentials')
const line = (category: string, annualAmountReal: number, more: Record<string, unknown> = {}) =>
  ({ id: `line-${category}`, category, label: category, annualAmountReal, tier: 'discretionary', startYear: 0, ...more }) as const
const HOUSEHOLDS: Record<string, ScenarioDraft> = {
  // A mortgage that ends: the essentials and the lower limit both move.
  mortgagefc: { ...bg, spendingStyle: floorCeilingAtDefaults(), budget: bg.budget!.map((l) => (l.category === 'housing' ? { ...l, endYear: 6 } : l)) } as ScenarioDraft,
  mortgageg: { ...bg, budget: bg.budget!.map((l) => (l.category === 'housing' ? { ...l, endYear: 6 } : l)) } as ScenarioDraft,
  // `rampfc`: the essentials bind in its first years, 85% after a travel line starts.
  rampfc: { ...bg, spendingStyle: floorCeilingAtDefaults(), budget: [...ess(), line('gifts', 4_000), line('travel', 30_000, { startYear: 3 })], annualSpendingReal: 41_600 + 4_000 + 6_000 } as ScenarioDraft,
  // The review's one-time car: only the plan moves.
  smallextras_car: {
    ...bg,
    budget: [
      ...bg.budget!.map((l) => (l.category === 'travel' ? { ...l, annualAmountReal: 3_000 } : l.category === 'gifts' ? { ...l, annualAmountReal: 2_000 } : l)),
      { id: 'line-car', category: 'transportation', label: 'New car', annualAmountReal: 25_000, tier: 'discretionary', startYear: 5, endYear: 5 },
    ],
    annualSpendingReal: 41_600 + 5_000 + 6_000,
  } as ScenarioDraft,
  // `levelfc`: the bases bind at different limits.
  levelfc: { ...bg, spendingStyle: floorCeilingAtDefaults(), budget: [...ess(), line('travel', 8_000)], annualSpendingReal: 41_600 + 8_000 + 6_000 } as ScenarioDraft,
  floorceiling: DEV_SEEDS.floorceiling,
  retiredg: { ...DEV_SEEDS.floorceiling, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft,
}

/** The binding limit a year SPENT at, read here from its own terms at the cent (the lower limit where it stands at or above
 *  the essentials, else the essentials where a cent or more is cuttable), or null where the year spent above both. */
function limitSpent(rule: SpendingRule, terms: Folded['terms'][number], spent: number): number | null {
  if (terms === undefined || !(terms.living > 0)) return null
  const essentials = terms.living - terms.cuttable
  const share = rule.style === 'floor-and-ceiling' ? rule.lowerShare : null
  if (share !== null && Math.round((spent - (1 - share) * terms.living) * 100) <= 0) return terms.living - Math.min(terms.cuttable, share * terms.living)
  if (Math.round(terms.cuttable * 100) > 0 && Math.round((spent - essentials) * 100) <= 0) return essentials
  return null
}

describe('pass 3b, on real runs: every year the pinned count includes lies inside its base’s printed range', () => {
  for (const [label, draft] of Object.entries(HOUSEHOLDS)) {
    it(label, () => {
      const p = buildSpineParams(draft)
      if (p === null || p === undefined) throw new Error(`[test] ${label} builds no params`)
      const params = { ...p, paths: 400 }
      record.on = true
      const out = simulate(params, draft.seed!)
      record.on = false
      if (out.indeterminate || out.infeasible) throw new Error(`[test] ${label}: ${out.reason}`)
      const read = out.distribution.rule as SpendingRuleRead
      const facts = reduceRuleFacts(read, params.people[0]!.currentAge, out.distribution.depletionYears)
      const folded = record.futures
      expect(folded.length, '[test setup] one fold per future that ran').toBeGreaterThan(300)
      const limit = facts.deepest?.limit
      // The households whose pick sits on a limit print a range, so each year is checked against it (`mortgageg` and
      // `retiredg` pick off a limit: their count alone is checked).
      if (label !== 'mortgageg' && label !== 'retiredg') expect(limit, `[test setup] ${label} prints its limit`).toBeDefined()
      let counted = 0
      let years = 0
      for (const f of folded) {
        let onLimit = false
        for (let t = f.facts.startYear; t < f.ruleLiving.length; t++) {
          const at = limitSpent(f.rule, f.terms[t], f.ruleLiving[t]!)
          if (at === null) continue
          onLimit = true
          years++
          if (limit === undefined) continue
          const alone = f.facts.firstDeathYear !== undefined && t >= f.facts.firstDeathYear
          const base: RuleLimitBase | undefined = alone ? limit.alone : limit.couple
          expect(base, `${label}: a counted year's base is in the sentence`).toBeDefined()
          expect(at, `${label}: year ${t}'s limit inside its base's range`).toBeGreaterThanOrEqual(base!.limitLow - 0.005)
          expect(at, `${label}: year ${t}'s limit inside its base's range`).toBeLessThanOrEqual(base!.limitHigh + 0.005)
        }
        if (onLimit) counted++
      }
      // The caption's count is the futures with such a year, recounted here.
      expect(facts.yearOnLimitFutures, `${label}: the count`).toBe(counted)
      expect(years, `[test setup] ${label} has years on a limit`).toBeGreaterThan(0)
    })
  }
})
