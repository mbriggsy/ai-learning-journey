import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildDateInput, buildSpineParams, missingRequiredFacts, spendingRuleBuildForRun } from '../intakeMap'
import { holdFigureAnswered, holdFigureNotes, spendingRuleBuild } from '../spendingStyle'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '../spendingRuleDefaults'
import { compileBudget } from '@budget/budgetToSpending'
import { validateParams } from '@engine/simulate'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS } from '@engine/dateSearch'
import type { GuardrailsStyleV15, SimulationParams, SpendingStyleV15 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'

/**
 * The reacting-spending plan's U5 steps 3 and 4: intake builds the spending rule (KTD1, KTD3, KTD14) and reads the hold
 * figure through one predicate (KTD13, KTD14). Each new field is tested on every branch of the build it joins (insight
 * 197): no style; a style with a budget; a style with no budget and a hold figure; a style with no budget and a blank
 * hold figure; a hold figure beside a budget; a hold figure with no style; and a style on a run with no savings.
 */

/** The run's params, route-unioned (the spine, or the date route's base params). */
const built = (d: ScenarioDraft): SimulationParams | null => buildSpineParams(d) ?? buildDateInput(d)?.params ?? null

/** Every Guardrails setting moved off its default, so a setting that failed to reach the engine shows as its default. */
const CHANGED: GuardrailsStyleV15 = {
  style: 'guardrails',
  cutBeforeAge: 77,
  raiseBeforeAge: 83,
  cutTriggerShare: 0.25,
  raiseTriggerShare: 0.15,
  cutSize: 0.08,
  raiseSize: 0.12,
  skipInflationAfterLoss: false,
  startingRate: 0.045,
}

// A no-budget retired couple (`retired`: spending typed by the month, no medical figure) and a budget couple (`budget`:
// a medical figure of $6,000 folded into the budget's fixed part).
const NO_BUDGET = DEV_SEEDS.retired
const BUDGET = DEV_SEEDS.budget

/** U5 step 5's rule seeds, the only seeds that hold a style (their own pins are `devSeeds.test.ts`' rule-seed block). */
const RULE_SEEDS: readonly string[] = ['budgetguardrails', 'floorceiling', 'dateguardrails', 'datencguardrails', 'datefloorceiling']

describe('every existing dev seed builds exactly what it built before (R3, R26; the plan’s first test scenario)', () => {
  const keys = (Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]).filter((k) => !RULE_SEEDS.includes(k))
  it('the seeds left out of this sweep are exactly the rule seeds, and each holds a style', () => {
    const styled = (Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]).filter((k) => DEV_SEEDS[k].spendingStyle !== undefined)
    expect(styled.sort()).toEqual([...RULE_SEEDS].sort())
  })
  it('no other seed holds a style or a hold figure, and no other seed’s params carry a `spendingRule` key', () => {
    let builtCount = 0
    for (const key of keys) {
      const d: ScenarioDraft = DEV_SEEDS[key]
      expect(d.spendingStyle, key).toBeUndefined()
      expect(d.holdFigureReal, key).toBeUndefined()
      const p = built(d)
      if (p === null) continue
      builtCount++
      expect(Object.hasOwn(p, 'spendingRule'), key).toBe(false)
      expect(spendingRuleBuildForRun(d), key).toEqual({ kind: 'none' })
    }
    // Precondition: the sweep reached the seeds (a builder returning null for all would pass the loop vacuously).
    expect(builtCount).toBeGreaterThan(keys.length - 3)
  })

  it('a hold figure saved with NO style changes nothing: each seed’s params equal, key for key, the seed’s own', () => {
    for (const key of keys) {
      const d: ScenarioDraft = DEV_SEEDS[key]
      expect(built({ ...d, holdFigureReal: 40_000 }), key).toEqual(built(d))
    }
  })
})

describe('the six branches of the build, each new field on each (insight 197)', () => {
  it('no style: no rule, no key (R3)', () => {
    expect(spendingRuleBuild(NO_BUDGET, buildSpineParams(NO_BUDGET)!.overlay)).toEqual({ kind: 'none' })
    expect(Object.hasOwn(buildSpineParams(BUDGET)!, 'spendingRule')).toBe(false)
  })

  it('a style with a budget: every saved setting, and the held medical; no hold figure', () => {
    const p = buildSpineParams({ ...BUDGET, spendingStyle: CHANGED })!
    expect(p.spendingRule).toEqual({ ...CHANGED, heldMedicalReal: 6_000 })
    expect(validateParams(p)).toBeNull()
  })

  it('under a budget the rule’s held medical equals what the compiled budget folds into its fixed part, every year (KTD3)', () => {
    const p = buildSpineParams({ ...BUDGET, spendingStyle: floorCeilingAtDefaults() })!
    // Derived from the compiled budget, never from the function under test: the fixed part with the medical figure,
    // less the same lines compiled with none.
    const without = compileBudget(BUDGET.budget!, undefined, p.maxHorizonYears)
    const folded = p.budget!.sticky.map((x, k) => x - without.sticky[k]!)
    expect(new Set(folded)).toEqual(new Set([6_000]))
    expect(p.spendingRule!.heldMedicalReal).toBe(folded[0])
  })

  it('a hold figure saved beside a budget is ignored by intake (the budget’s essential lines are the figure, KTD11)', () => {
    const style = guardrailsAtDefaults()
    const withHold = buildSpineParams({ ...BUDGET, spendingStyle: style, holdFigureReal: 30_000 })!
    const withoutHold = buildSpineParams({ ...BUDGET, spendingStyle: style })!
    expect(Object.hasOwn(withHold.spendingRule!, 'holdFigureReal')).toBe(false)
    expect(withHold).toEqual(withoutHold)
  })

  it('a style with no budget and a hold figure: every saved setting and the hold figure, yearly as saved', () => {
    const p = buildSpineParams({ ...NO_BUDGET, spendingStyle: CHANGED, holdFigureReal: 48_000 })!
    expect(p.spendingRule).toEqual({ ...CHANGED, holdFigureReal: 48_000 })
    expect(Object.hasOwn(p.spendingRule!, 'heldMedicalReal')).toBe(false)
    expect(validateParams(p)).toBeNull()
  })

  it('a style with no budget and a BLANK hold figure: no rule, no missing fact, the predicate reads not answered, and the reason is carried (R8, R16, KTD14)', () => {
    const d: ScenarioDraft = { ...NO_BUDGET, spendingStyle: guardrailsAtDefaults() }
    expect(holdFigureAnswered(d.holdFigureReal)).toBe(false)
    expect(missingRequiredFacts(d)).toEqual(missingRequiredFacts(NO_BUDGET))
    expect(missingRequiredFacts(d)).toEqual([])
    const p = buildSpineParams(d)!
    expect(Object.hasOwn(p, 'spendingRule')).toBe(false)
    // The plan-as-entered run is the seed's own, bit for bit: a blank never withholds or moves the answer.
    expect(p).toEqual(buildSpineParams(NO_BUDGET))
    expect(spendingRuleBuildForRun(d)).toEqual({ kind: 'unbuilt', style: 'guardrails', reason: 'hold-figure-unanswered' })
  })

  it('a typed $0 hold figure is an answer, never a blank (insight 178)', () => {
    expect(holdFigureAnswered(0)).toBe(true)
    const p = buildSpineParams({ ...NO_BUDGET, spendingStyle: floorCeilingAtDefaults(), holdFigureReal: 0 })!
    expect(p.spendingRule).toEqual({ ...floorCeilingAtDefaults(), holdFigureReal: 0 })
  })

  it('a style on a run with no savings (no tax overlay): no rule, the reason carried, and the plan-as-entered run still builds and is accepted', () => {
    const bare: ScenarioDraft = { ...NO_BUDGET, enteredAccounts: [], incomeStreams: [] }
    // Precondition: this household builds a run, and the run has no overlay (`buildOverlay`'s early return).
    expect(missingRequiredFacts(bare)).toEqual([])
    expect(buildSpineParams(bare)!.overlay).toBeUndefined()
    const d: ScenarioDraft = { ...bare, spendingStyle: guardrailsAtDefaults(), holdFigureReal: 40_000 }
    const p = buildSpineParams(d)!
    expect(Object.hasOwn(p, 'spendingRule')).toBe(false)
    expect(validateParams(p)).toBeNull()
    expect(spendingRuleBuildForRun(d)).toEqual({ kind: 'unbuilt', style: 'guardrails', reason: 'no-savings' })
    // Why the rule is withheld and not handed on: with the skip on the engine refuses such a run by name, which would
    // withhold the plan-as-entered answer too.
    expect(validateParams({ ...p, spendingRule: { ...guardrailsAtDefaults(), holdFigureReal: 40_000 } })).toMatch(/needs the tax overlay/)
  })

  it('a draft that builds no run reads no rule build at all', () => {
    expect(spendingRuleBuildForRun({ ...NO_BUDGET, annualSpendingReal: undefined, spendingStyle: guardrailsAtDefaults() })).toBeUndefined()
  })
})

describe('a setting the household changed reaches the engine (insight 188: from the saved draft to the rule)', () => {
  // Each setting moved alone from its default: the rule the engine receives carries the moved value, in the saved unit
  // (every share a fraction, the ages whole years, the hold figure yearly real dollars).
  const base = guardrailsAtDefaults()
  for (const [key, value] of Object.entries(CHANGED).filter(([k]) => k !== 'style') as [keyof GuardrailsStyleV15, GuardrailsStyleV15[keyof GuardrailsStyleV15]][]) {
    it(`Guardrails' ${key}`, () => {
      const style = { ...base, [key]: value } as SpendingStyleV15
      const rule = buildSpineParams({ ...NO_BUDGET, spendingStyle: style, holdFigureReal: 48_000 })!.spendingRule!
      expect((rule as unknown as Record<string, unknown>)[key]).toBe(value)
      expect(rule).toEqual({ ...style, holdFigureReal: 48_000 })
    })
  }
  for (const [key, value] of [['lowerShare', 0.3], ['upperShare', 0.45]] as const) {
    it(`Floor and Ceiling's ${key}`, () => {
      const style = { ...floorCeilingAtDefaults(), [key]: value }
      const rule = buildSpineParams({ ...BUDGET, spendingStyle: style })!.spendingRule!
      expect(rule).toEqual({ ...style, heldMedicalReal: 6_000 })
    })
  }

  it('the hold figure is handed on in yearly dollars on a plan whose spending is typed by the month (KTD13)', () => {
    // `retired` types its spending by the month and saves it yearly; the hold figure is saved yearly beside it.
    expect(NO_BUDGET.spendEntryPeriod).toBe('month')
    const rule = buildSpineParams({ ...NO_BUDGET, spendingStyle: guardrailsAtDefaults(), holdFigureReal: 48_000 })!.spendingRule!
    expect(rule.holdFigureReal).toBe(48_000)
  })

  it('a typed starting rate survives an edit to the spending figure (R5q)', () => {
    const d: ScenarioDraft = { ...NO_BUDGET, spendingStyle: CHANGED, holdFigureReal: 40_000 }
    const before = buildSpineParams(d)!.spendingRule as GuardrailsStyleV15
    const after = buildSpineParams({ ...d, annualSpendingReal: 90_000 })!.spendingRule as GuardrailsStyleV15
    expect(before.startingRate).toBe(0.045)
    expect(after.startingRate).toBe(0.045)
  })

  it('on the date route the rule rides the base params and every candidate, and each candidate is accepted (KTD10)', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.dip, spendingStyle: CHANGED }
    const input = buildDateInput(d)!
    expect(input.params.spendingRule).toEqual({ ...CHANGED, heldMedicalReal: DEV_SEEDS.dip.health.oopMedicalAnnual })
    for (const offset of [0, DATE_OFFSET_WINDOW_TOP]) {
      const candidate = buildCandidateParams(input, offset, DATE_SEARCH_PATHS.provisional)
      expect(candidate.spendingRule, `offset ${offset}`).toEqual(input.params.spendingRule)
      expect(validateParams(candidate), `offset ${offset}`).toBeNull()
    }
  })

  it('on the date route a no-budget plan with a blank hold figure builds no rule and carries the reason', () => {
    expect(DEV_SEEDS.date.budget).toBeUndefined()
    const d: ScenarioDraft = { ...DEV_SEEDS.date, spendingStyle: floorCeilingAtDefaults() }
    expect(Object.hasOwn(buildDateInput(d)!.params, 'spendingRule')).toBe(false)
    expect(spendingRuleBuildForRun(d)).toEqual({ kind: 'unbuilt', style: 'floor-and-ceiling', reason: 'hold-figure-unanswered' })
  })
})

describe('the hold figure’s two notes: a note, never a block (KTD13)', () => {
  const styled: ScenarioDraft = { ...NO_BUDGET, spendingStyle: guardrailsAtDefaults(), health: { ...NO_BUDGET.health, oopMedicalAnnual: 6_000 } }

  it('a hold figure inside both lines carries no note; the edges are inside (strict on both sides)', () => {
    expect(holdFigureNotes({ ...styled, holdFigureReal: 40_000 })).toEqual([])
    expect(holdFigureNotes({ ...styled, holdFigureReal: 78_000 })).toEqual([])
    expect(holdFigureNotes({ ...styled, holdFigureReal: 6_000 })).toEqual([])
  })

  it('above the spending figure, and below the entered medical, each named with both yearly figures', () => {
    expect(holdFigureNotes({ ...styled, holdFigureReal: 80_000 })).toEqual([{ kind: 'above-spending', holdReal: 80_000, spendingReal: 78_000 }])
    expect(holdFigureNotes({ ...styled, holdFigureReal: 5_000 })).toEqual([{ kind: 'below-medical', holdReal: 5_000, medicalReal: 6_000 }])
  })

  it('no note where the run never reads the figure: no style, a budget, or a blank figure; and no blank figure is compared', () => {
    const { spendingStyle: _s, ...noStyle } = { ...styled, holdFigureReal: 80_000 }
    expect(holdFigureNotes(noStyle)).toEqual([])
    expect(holdFigureNotes({ ...BUDGET, spendingStyle: guardrailsAtDefaults(), holdFigureReal: 1_000_000 })).toEqual([])
    expect(holdFigureNotes(styled)).toEqual([])
    expect(holdFigureNotes({ ...styled, health: { ...styled.health, oopMedicalAnnual: undefined }, holdFigureReal: 1 })).toEqual([])
  })

  it('a hold figure above the spending still builds a rule the engine accepts (the engine clamps it, R28)', () => {
    const p = buildSpineParams({ ...styled, holdFigureReal: 80_000 })!
    expect(p.spendingRule!.holdFigureReal).toBe(80_000)
    expect(validateParams(p)).toBeNull()
  })
})

describe('no code reads the hold figure through a fallback (KTD14, insight 212)', () => {
  it('no source file under src writes `holdFigureReal ??` or `holdFigureReal ||`', () => {
    const root = join(__dirname, '..', '..')
    const hits: string[] = []
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) {
          if (name !== '__tests__') walk(path)
        } else if (/\.tsx?$/.test(name) && /holdFigureReal\s*(\?\?|\|\|)/.test(readFileSync(path, 'utf8'))) {
          hits.push(relative(root, path))
        }
      }
    }
    walk(root)
    expect(hits).toEqual([])
  })
})
