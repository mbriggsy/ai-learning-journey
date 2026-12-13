import { describe, expect, it } from 'vitest'
import { copy, slots } from '../copy'

/**
 * Gap 9's U8, the rule charts' words (the council's ruling, `docs/decisions/spending-rule-council-u8-chart.md`, item 5;
 * the plan's "Step 3 as ruled", item 4): none of the ruling's banned words in any new key, every slot rendered through
 * each branch it has. The banned list is the ruling's. One key NEGATES "on plan" and is the ruling's own warning
 * (`rdRuleNotOnPlan`, "100% is not on plan"): it is the only exemption, and only for that phrase. "Floor and Ceiling" is the
 * rule's own name; the bare word for the essentials is banned (R21).
 */

const BANNED: readonly RegExp[] = [
  /withdrawal rate/i,
  /\brates?\b/i,
  /share you draw/i,
  /\bstrain/i,
  /\bload/i,
  /\bleans?\b/i,
  /\bpace\b/i,
  /\bgauge/i,
  /\bratio/i,
  /multiplier/i,
  /level line/i,
  /steady-market savings/i,
  /\bfloor\b(?! and Ceiling)/i,
  /\bsafe(r)?\b/i,
  /on track/i,
  /on plan/i,
  /typical future/i,
]

/** Every new key's words: the static keys by their names, each slot through each branch. */
const STATIC_KEYS = Object.keys(copy).filter((k) => k.startsWith('rdRule') || k.startsWith('rdFloorCeiling')) as (keyof typeof copy)[]
const SLOT_WORDS: Readonly<Record<string, string>> = {
  rdGuardrailsOf: slots.rdGuardrailsOf('your plan'),
  rdFloorCeilingOf: slots.rdFloorCeilingOf('your plan'),
  rdRuleCutLine: slots.rdRuleCutLine('120'),
  rdRuleRaiseLine: slots.rdRuleRaiseLine('80'),
  rdRuleLineEnds: [slots.rdRuleLineEnds('cut', 2037, 80), slots.rdRuleLineEnds('raise', 2037, 80)].join(' '),
  rdRuleLineNone: [slots.rdRuleLineNone('cut', 80), slots.rdRuleLineNone('raise', 80)].join(' '),
  rdRuleTypedStart: [slots.rdRuleTypedStart('4.0', 2033, 'your plan', '5.1', '127'), slots.rdRuleTypedStart('4.0', 2033, 'this what-if', '4.0', '100')].join(' '),
  rdRuleRestart: [slots.rdRuleRestart(2043, true), slots.rdRuleRestart(2043, false)].join(' '),
  rdRuleSteadyNeverActs: slots.rdRuleSteadyNeverActs('your plan'),
  rdRuleFired: (['cut', 'raise', 'skip'] as const).flatMap((k) => [slots.rdRuleFired(k, true, [2034]), slots.rdRuleFired(k, false, [2030, 2031, 2032, 2034])]).join(' '),
  rdRuleAtEssentials: slots.rdRuleAtEssentials([2038, 2039, 2040], 'your essentials'),
  rdRuleHeld: (['cut', 'raise', 'skip'] as const).map((k) => slots.rdRuleHeld(k, [2036])).join(' '),
  rdRuleBlocked: [
    slots.rdRuleBlocked([{ year: 2047, pct: '5.1', value: 0.051 }], '4.6'),
    slots.rdRuleBlocked([2047, 2048, 2049, 2050].map((year, i) => ({ year, pct: `5.${i}`, value: 0.05 + i / 1000 })), '4.6'),
  ].join(' '),
  rdRuleStarts: slots.rdRuleStarts(2033),
  rdRuleNoRails: (['ran-out-as-entered', 'no-entered-dollars', 'no-steady-savings', 'no-reading'] as const).map((c) => slots.rdRuleNoRails(c, [2044])).join(' '),
  rdRuleTotal: slots.rdRuleTotal('Guardrails', '1,120,000', 2026, 2049, '1,370,000'),
  rdRuleCounts: slots.rdRuleCounts(2, 0, 5),
  rdRuleRanOut: slots.rdRuleRanOut(2052, 'ages 91 and 89', true),
  rdRuleAt: [slots.rdRuleAt('Alex’s age', 75, 2037), slots.rdRuleAt('Year', 2037, 2037)].join(' '),
  rdRuleBarPoint: slots.rdRuleBarPoint(slots.rdRuleAt('Year', 2035, 2035), '134', 'Guardrails', '47,000', '60,000'),
  rdRuleBlankPoint: slots.rdRuleBlankPoint(slots.rdRuleAt('Year', 2043, 2043), 'x'),
  rdRuleMarkPoint: (['cut', 'raise', 'skip'] as const).map((k) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), k)).join(' '),
  rdRuleSpendPoint: slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,000', '60,000'),
  rdRuleLimitPoint: slots.rdRuleLimitPoint(slots.rdRuleAt('Year', 2031, 2031), '66,000', '78,000', '66,000', '94,000'),
  rdRuleLowerLimit: slots.rdRuleLowerLimit('85', 'your plan'),
  rdRuleUpperLimit: slots.rdRuleUpperLimit('120', 'your plan'),
  rdRuleAtLimit: [slots.rdRuleAtLimit('lower', [2031]), slots.rdRuleAtLimit('upper', [2031])].join(' '),
  rdRuleEssentialsKept: slots.rdRuleEssentialsKept([2040], 'your essentials'),
}
/** The Living drawer's trigger words, rewritten in the same build (item 11). */
const DRAWER_KEYS = ['spendStyleGuardrailsHelp', 'spendStyleCutTriggerLabel', 'spendStyleRaiseTriggerLabel', 'spendStyleGuardrailsLegend'] as const

describe('the rule charts’ words carry none of the ruling’s banned words', () => {
  it('every new rule-chart slot is rendered here (a slot added later cannot slip past)', () => {
    const slotKeys = Object.keys(slots).filter((k) => k.startsWith('rdRule') || k === 'rdGuardrailsOf' || k === 'rdFloorCeilingOf')
    expect(slotKeys.sort()).toEqual(Object.keys(SLOT_WORDS).sort())
    expect(STATIC_KEYS.length, '[test setup] the static keys were found').toBeGreaterThan(8)
  })

  const all: [string, string][] = [
    ...STATIC_KEYS.map((k): [string, string] => [k, copy[k] as string]),
    ...Object.entries(SLOT_WORDS),
    ...DRAWER_KEYS.map((k): [string, string] => [k, copy[k]]),
  ]
  it.each(all)('%s', (key, words) => {
    for (const ban of BANNED) {
      if (key === 'rdRuleNotOnPlan' && ban.source === 'on plan') continue
      expect(words, `${key}: ${ban}`).not.toMatch(ban)
    }
  })

  it('the one exemption is the warning itself, and it negates', () => {
    expect(copy.rdRuleNotOnPlan.startsWith('100% is not on plan.')).toBe(true)
  })

  it('PLANTED: a banned word in a key fails the same check (the grep is not vacuous)', () => {
    const planted = 'Cut line: a cut is due above your withdrawal rate'
    expect(BANNED.some((b) => b.test(planted))).toBe(true)
    expect(BANNED.some((b) => b.test('a floor of $40,000'))).toBe(true)
    expect(BANNED.some((b) => b.test('Floor and Ceiling'))).toBe(false)
  })
})

describe('a number and its unit stay on one line', () => {
  it('an age and a count of years hold their number with a no-break space', () => {
    expect(slots.rdRuleLineEnds('cut', 2037, 80)).toContain('age\u00a080')
    expect(slots.rdRuleLineNone('raise', 75)).toContain('age\u00a075')
    expect(slots.rdRuleCounts(2, 1, 5)).toContain('2\u00a0years')
    expect(slots.rdRuleCounts(2, 1, 5)).toContain('1\u00a0year')
  })
})
