import { describe, expect, it } from 'vitest'
import { FLOOR_CEILING_DEFAULTS, floorCeilingAtDefaults, GUARDRAILS_DEFAULTS, guardrailsAtDefaults } from '../spendingRuleDefaults'
import { parsePercent } from '../moneyFormat'
import { lowerShareInRange, ruleAgeInRange, stepSizeInRange, triggerShareInRange, upperShareInRange } from '@shared/spendingBounds'

/**
 * The defaults record (the reacting-spending plan's KTD12): each value pinned to its key and to the source its citation
 * names. Every expected value is RightCapital's own default as `docs/research/rightcapital-spending-strategies.md`
 * restates it (R1, R2), typed here from that document, never read back from the record under test.
 */
const RESEARCH = 'docs/research/rightcapital-spending-strategies.md'

describe('the spending styles’ defaults: each value, its key and its citation (KTD12)', () => {
  // [key, RightCapital's default as the research restates it, the research's own words the citation must quote]
  const guardrails = [
    ['cutBeforeAge', 80, 'default 80'],
    ['raiseBeforeAge', 80, 'default 80'],
    ['cutTriggerShare', parsePercent('20'), 'default 20%'],
    ['raiseTriggerShare', parsePercent('20'), 'default 20%'],
    ['cutSize', parsePercent('10'), 'default 10%'],
    ['raiseSize', parsePercent('10'), 'default 10%'],
    ['skipInflationAfterLoss', true, 'on by default'],
    ['startingRate', 'calculated', 'works out an initial withdrawal rate'],
  ] as const
  for (const [key, value, quoted] of guardrails) {
    it(`Guardrails' ${key} is ${String(value)}, cited to the research's "${quoted}"`, () => {
      expect(GUARDRAILS_DEFAULTS[key].value).toBe(value)
      expect(GUARDRAILS_DEFAULTS[key].citation).toContain(RESEARCH)
      expect(GUARDRAILS_DEFAULTS[key].citation).toContain(quoted)
      expect(GUARDRAILS_DEFAULTS[key].citation).toContain('R1')
    })
  }
  it('Guardrails’ record holds exactly the saved style’s settings, no more', () => {
    expect(Object.keys(GUARDRAILS_DEFAULTS).sort()).toEqual(guardrails.map(([k]) => k).sort())
  })

  const floorCeiling = [
    ['lowerShare', parsePercent('15'), 'default 15%'],
    ['upperShare', parsePercent('20'), 'default 20%'],
  ] as const
  for (const [key, value, quoted] of floorCeiling) {
    it(`Floor and Ceiling's ${key} is ${String(value)}, cited to the research's "${quoted}" and R5e's ruling`, () => {
      expect(FLOOR_CEILING_DEFAULTS[key].value).toBe(value)
      expect(FLOOR_CEILING_DEFAULTS[key].citation).toContain(RESEARCH)
      expect(FLOOR_CEILING_DEFAULTS[key].citation).toContain(quoted)
      expect(FLOOR_CEILING_DEFAULTS[key].citation).toContain('R5e')
    })
  }
  it('Floor and Ceiling’s record holds exactly its two settings', () => {
    expect(Object.keys(FLOOR_CEILING_DEFAULTS).sort()).toEqual(['lowerShare', 'upperShare'])
  })

  it('each default sits inside the one range the codec and the drawer check (a default outside it could never be saved)', () => {
    const g = guardrailsAtDefaults()
    expect(ruleAgeInRange(g.cutBeforeAge) && ruleAgeInRange(g.raiseBeforeAge)).toBe(true)
    expect(triggerShareInRange(g.cutTriggerShare) && triggerShareInRange(g.raiseTriggerShare)).toBe(true)
    expect(stepSizeInRange(g.cutSize) && stepSizeInRange(g.raiseSize)).toBe(true)
    const fc = floorCeilingAtDefaults()
    expect(lowerShareInRange(fc.lowerShare) && upperShareInRange(fc.upperShare)).toBe(true)
  })

  it('the two whole styles at their defaults carry every setting, from the record', () => {
    expect(guardrailsAtDefaults()).toEqual({
      style: 'guardrails',
      cutBeforeAge: 80,
      raiseBeforeAge: 80,
      cutTriggerShare: 0.2,
      raiseTriggerShare: 0.2,
      cutSize: 0.1,
      raiseSize: 0.1,
      skipInflationAfterLoss: true,
      startingRate: 'calculated',
    })
    expect(floorCeilingAtDefaults()).toEqual({ style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 })
  })
})
