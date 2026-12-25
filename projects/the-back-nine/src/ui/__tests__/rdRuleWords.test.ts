import { describe, expect, it } from 'vitest'
import { copy, slots } from '../copy'

/**
 * Gap 9's U8, the rule charts' words (the council's ruling, `docs/decisions/spending-rule-council-u8-chart.md`, item 5;
 * the plan's "Step 3 as ruled", item 4): none of the ruling's banned words in any new key, every slot rendered through
 * each branch it has. The banned list is the ruling's, with no exemption: the one key that negated "on plan" ("100% is not
 * on plan.") left at U10's fix round for `rdRuleBarDoesntShow` (the council of 2026-12-13, wf_94381d87-c55), whose
 * forms are rendered below at every resting level the council named. "Floor and Ceiling" is the rule's own name; the
 * bare word for the essentials is banned (R21).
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
  // R4's NEGATIVE (the U11 cold read): a typed share can move spending whatever the markets do.
  /only the markets?\b/i,
]

/** Every new key's words: the static keys by their names, each slot through each branch. */
const STATIC_KEYS = Object.keys(copy).filter((k) => k.startsWith('rdRule') || k.startsWith('rdFloorCeiling')) as (keyof typeof copy)[]
const SLOT_WORDS: Readonly<Record<string, string>> = {
  rdGuardrailsOf: slots.rdGuardrailsOf('your plan'),
  rdFloorCeilingOf: slots.rdFloorCeilingOf('your plan'),
  rdRuleCutLine: [slots.rdRuleCutLine('120'), slots.rdRuleCutLine('112.5')].join(' '),
  rdRuleRaiseLine: [slots.rdRuleRaiseLine('80'), slots.rdRuleRaiseLine('82.5')].join(' '),
  rdRuleLineEnds: [slots.rdRuleLineEnds('cut', { endsAfter: 2037 }, 80), slots.rdRuleLineEnds('raise', { endsAfter: 2037 }, 80), slots.rdRuleLineEnds('cut', { endsAfter: 2040 }, 80, true), slots.rdRuleLineEnds('cut', { startsIn: 2036, endsAfter: 2039 }, 80, true), slots.rdRuleLineEnds('raise', { startsIn: 2036 }, 80, true), slots.rdRuleLineEnds('cut', { gaps: [{ stopsAfter: 2029, comesBack: 2040 }] }, 80, true), slots.rdRuleLineEnds('cut', { startsIn: 2028, gaps: [{ stopsAfter: 2029, comesBack: 2040 }], endsAfter: 2041 }, 80, true)].join(' '),
  rdRuleLineNone: [slots.rdRuleLineNone('cut', 80), slots.rdRuleLineNone('raise', 80)].join(' '),
  rdRuleTypedStart: [
    slots.rdRuleTypedStart('4.0', 2033, 'your plan', '5.1', '127', 'cut'),
    slots.rdRuleTypedStart('4.0', 2033, 'your plan', '4.4', '110', 'between'),
    slots.rdRuleTypedStart('4.0', 2033, 'this what-if', '4.0', '100', 'between'),
    slots.rdRuleTypedStart('5.0', 2026, 'your plan', '4.2', '84', 'between'),
    slots.rdRuleTypedStart('6.0', 2036, 'your plan', '3.4', '57', 'raise'),
    slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between'),
    slots.rdRuleTypedStart('4.0', 2033, 'your plan', '5.1', '127', 'cut', ['purchase', 'homeSale', 'loanPayoff']),
    slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['purchase']),
    slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['homeSale']),
    slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['loanPayoff']),
    slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['purchase', 'homeSale', 'loanPayoff']),
  ].join(' '),
  rdRuleBarDoesntShow: [
    slots.rdRuleBarDoesntShow('100', null),
    slots.rdRuleBarDoesntShow('84', null),
    slots.rdRuleBarDoesntShow('84', 2043),
    slots.rdRuleBarDoesntShow('115', 2043),
    slots.rdRuleBarDoesntShow('127', null),
  ].join(' '),
  rdRuleStartYear: [
    slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'style' }),
    slots.rdRuleStartYear({ year: 2034 }, 'Floor and Ceiling', false, { kind: 'style' }),
    slots.rdRuleStartYear({ year: 2036 }, 'Guardrails', true, { kind: 'last' }),
    slots.rdRuleStartYear({ year: 2036 }, 'Floor and Ceiling', false, { kind: 'last' }),
    slots.rdRuleStartYear({ year: 2035 }, 'Guardrails', true, { kind: 'entered', track: 'full', why: 'unread' }),
    slots.rdRuleStartYear({ year: 2033 }, 'Floor and Ceiling', false, { kind: 'entered', track: 'floor', why: 'unread' }),
    slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'entered', track: 'floor', why: 'essentials' }),
    slots.rdRuleStartYear({ year: 2033 }, 'Floor and Ceiling', false, { kind: 'entered', track: 'floor', why: 'essentials' }),
    slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'style' }, { kind: 'after', dropYear: 1973, dropLandsOn: [2031, 2032] }),
    slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'style' }, { kind: 'first', dropYear: 1973, meets: 1973 }),
    slots.rdRuleStartYear({ year: 2034 }, 'Floor and Ceiling', false, { kind: 'style' }, { kind: 'second', dropYear: 1973, meets: 1974 }),
    slots.rdRuleStartYear({ year: 2030 }, 'Floor and Ceiling', false, { kind: 'last' }, { kind: 'before', dropYear: 1973, meets: 1970, dropLandsOn: [2033, 2034] }),
    slots.rdRuleStartYear({ year: 2058 }, 'Guardrails', true, { kind: 'entered', track: 'full', why: 'unread' }, { kind: 'past', years: 30, windowEndsIn: 2055 }),
    slots.rdRuleStartYear({ year: 2033 }, 'Floor and Ceiling', false, { kind: 'entered', track: 'floor', why: 'essentials' }, { kind: 'after', dropYear: 1973, dropLandsOn: [2031, 2032] }),
  ].join(' '),
  rdRuleStopSavings: [slots.rdRuleStopSavings({ year: 2035 }, '750,000', '1,370,000'), slots.rdRuleStopSavings({ year: 2033, last: { who: 'Sam', mid: 'Sam', year: 2036 } }, '750,000', '1,370,000')].join(' '),
  rdRuleStopSavingsCheck: slots.rdRuleStopSavingsCheck('Guardrails', 'your plan', 2035),
  rdRuleStressStopgap: [slots.rdRuleStressStopgap('Guardrails'), slots.rdRuleStressStopgap('Floor and Ceiling'), slots.rdRuleStressStopgap('Guardrails', 'floor'), slots.rdRuleStressStopgap('Guardrails', 'full', { year: 2035 }), slots.rdRuleStressStopgap('Floor and Ceiling', 'floor', { year: 2035 })].join(' '),
  rdRuleBudgetLineEnds: [slots.rdRuleBudgetLineEnds(['Mortgage & taxes'], 2034, '41,600'), slots.rdRuleBudgetLineEnds(['Mortgage & taxes', 'Travel'], 2034, '27,600'), slots.rdRuleBudgetLineEnds(['Mortgage & taxes'], 2046, '41,600', true)].join(' '),
  rdRuleCareStep: slots.rdRuleCareStep(2047),
  rdRuleCareStepOne: slots.rdRuleCareStepOne(2047),
  rdRuleFloorCeilingSteady: [slots.rdRuleFloorCeilingSteady(false, true), slots.rdRuleFloorCeilingSteady(true, true), slots.rdRuleFloorCeilingSteady(false, false)].join(' '),
  rdRuleOddsPointer: slots.rdRuleOddsPointer('this what-if'),
  rdRuleTriggerPart: [slots.rdRuleTriggerPart('80'), slots.rdRuleTriggerPart('75')].join(' '),
  rdRuleHeldWhy: (['cut', 'skip'] as const)
    .flatMap((k) => [
      slots.rdRuleHeldWhy(k, [2036, 2037, 2038], ['watched-covered', 'landing-covered'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy(k, [2036], [k === 'cut' ? 'cut-size-zero' : 'no-price-rise', 'watched-covered', 'last-year'], undefined, false, 'your essentials'),
      slots.rdRuleHeldWhy(k, [2036], ['no-living-next-year'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy(k, [2036], ['landing-covered', 'essentials'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy(k, [2036], [], k === 'cut' ? 'skip-instead' : 'cut-instead', true, 'your essentials'),
      slots.rdRuleHeldWhy(k, [2036], [], 'under-a-cent', true, 'your essentials'),
    ])
    .join(' '),
  rdRuleShortNone: [
    slots.rdRuleShortNone('Guardrails', true),
    slots.rdRuleShortNone('Floor and Ceiling', false),
    slots.rdRuleShortNone('Guardrails', false, { fig: '120,000', year: 2049 }),
    slots.rdRuleShortNone('Guardrails', false, { fig: '9,300', year: 2049, thin: '38,000' }),
  ].join(' '),
  rdRuleAsEnteredRanOut: slots.rdRuleAsEnteredRanOut(2044),
  rdRuleAsEnteredRanOutAfter: [slots.rdRuleAsEnteredRanOutAfter(2044, 2041, 'Guardrails'), slots.rdRuleAsEnteredRanOutAfter(2042, 2041, 'Floor and Ceiling'), slots.rdRuleAsEnteredRanOutAfter(2041, 2041, 'Guardrails')].join(' '),
  rdRuleFloorCeilingAfterRanOut: [slots.rdRuleFloorCeilingAfterRanOut(2044, null), slots.rdRuleFloorCeilingAfterRanOut(2044, 2051)].join(' '),
  rdRuleAsEnteredLasts: [slots.rdRuleAsEnteredLasts(null), slots.rdRuleAsEnteredLasts({ fig: '480,000', dir: 'more' }), slots.rdRuleAsEnteredLasts({ fig: '20,000', dir: 'less' })].join(' '),
  rdRuleAsEnteredLastsRuleOut: [slots.rdRuleAsEnteredLastsRuleOut('Guardrails', true), slots.rdRuleAsEnteredLastsRuleOut('Floor and Ceiling', false)].join(' '),
  rdRuleSurvivorStep: [slots.rdRuleSurvivorStep(2043, 'your plan', '51,500'), slots.rdRuleSurvivorStep(2046, 'this what-if', '58,500'), slots.rdRuleSurvivorStep(2043, 'your plan', '53,700', { fig: { kind: 'about', fig: '18,000' }, by: 'dashed' }), slots.rdRuleSurvivorStep(2046, 'this what-if', '51,500', { fig: { kind: 'nothing' }, by: 'dashed' }), slots.rdRuleSurvivorStep(2043, 'your plan', '51,500', { fig: { kind: 'about', fig: '12,000' }, by: { rule: 'Guardrails' } })].join(' '),
  rdRuleRestart: [slots.rdRuleRestart(2043, true), slots.rdRuleRestart(2043, false)].join(' '),
  rdRuleSteadyNeverActs: [slots.rdRuleSteadyNeverActs('your plan', 'Guardrails', true), slots.rdRuleSteadyNeverActs('this what-if', 'Guardrails', false)].join(' '),
  rdRuleRoughLead: [slots.rdRuleRoughLead('Guardrails'), slots.rdRuleRoughLead('Floor and Ceiling')].join(' '),
  rdRuleSteadySame: [slots.rdRuleSteadySame('Guardrails', '1,370,000', 2026, 2049), slots.rdRuleSteadySame('Guardrails', '60,000', 2026, 2026)].join(' '),
  rdRuleSteadyOut: [slots.rdRuleSteadyOut('Guardrails', null), slots.rdRuleSteadyOut('Guardrails', { year: 2043, ages: 'ages 85 and 83', runsTo: null }), slots.rdRuleSteadyOut('Guardrails', { year: 2043, ages: 'ages 85 and 83', runsTo: { ages: 'Alex’s age 91', year: 2049 } })].join(' '),
  rdRuleFired: [
    ...(['cut', 'raise', 'skip'] as const).flatMap((k) => [slots.rdRuleFired(k, true, [2034], '10'), slots.rdRuleFired(k, false, [2030, 2031, 2032, 2034], '15')]),
    ...(['raise', 'cut', 'entered', 'part', 'ran-out'] as const).map((next) => slots.rdRuleFired('skip', false, [2030, 2034], '', [{ next, years: [2034] }])),
    ...(['cut', 'raise'] as const).flatMap((k) => [[2030, 2034], [2034]].map((years) => slots.rdRuleFired(k, false, years, '10', [{ next: 'ran-out', years: [2034] }]))),
  ].join(' '),
  rdRuleOnTop: [slots.rdRuleOnTop(false), slots.rdRuleOnTop(true)].join(' '),
  rdRuleAtEssentials: [slots.rdRuleAtEssentials([2038, 2039, 2040], 'your essentials', '41,600', '41,600'), slots.rdRuleAtEssentials([2038, 2050], 'your essentials', '38,000', '41,600')].join(' '),
  rdRuleHeld: (['cut', 'raise', 'skip'] as const).map((k) => slots.rdRuleHeld(k, [2036])).join(' '),
  rdRuleBlocked: [
    slots.rdRuleBlocked([{ year: 2047, pct: '5.1', value: 0.051 }], '4.6', 'four fifths', { kind: 'start', pct: '5.8', year: 2035, self: 'your plan' }),
    slots.rdRuleBlocked([{ year: 2047, pct: '6.2', value: 0.062 }], '4.4', 'four fifths', { kind: 'restart', pct: '5.5', year: 2046, self: 'this what-if', without: ['purchase', 'homeSale', 'loanPayoff'] }),
    slots.rdRuleBlocked([2047, 2048, 2049, 2050].map((year, i) => ({ year, pct: `5.${i}`, value: 0.05 + i / 1000 })), '4.6', 'four fifths', { kind: 'restart', pct: '5.8', year: 2046, self: 'this what-if' }),
    slots.rdRuleBlocked([{ year: 2030, pct: '4.1', value: 0.041 }], '4.0', '75%', { kind: 'typed', pct: '5.0' }),
  ].join(' '),
  rdRuleStarts: slots.rdRuleStarts(2033),
  rdRuleNoRails: (['ran-out-as-entered', 'no-entered-dollars', 'no-steady-savings', 'no-reading'] as const).map((c) => slots.rdRuleNoRails(c, [2044])).concat(slots.rdRuleNoRails('no-reading', [2044], true)).join(' '),
  rdRuleTotal: [
    slots.rdRuleTotal('Guardrails', '1,184,000', 2026, 2049, '1,385,000'),
    slots.rdRuleTotal('Guardrails', '60,000', 2026, 2026, '60,000'),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: false, planNothing: null, medicalBlank: false, facts: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null }, last: { rule: { kind: 'about', fig: '12,000' }, entered: { fig: '74,000', self: 'this what-if', alone: false } } }),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: true, planNothing: null, medicalBlank: true, facts: { low: { kind: 'nothing' }, none: true, noneFrom: null }, last: { rule: { kind: 'about', fig: '12,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } } }),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: false, planNothing: null, medicalBlank: false, facts: { low: null, none: true, noneFrom: 2049 }, last: { rule: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } } }),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'nothing' }, outNothing: true, planNothing: null, medicalBlank: true, facts: { low: null, none: true, noneFrom: 2043 }, last: { rule: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } } }),
    slots.rdRuleTotal('Floor and Ceiling', '60,000', 2026, 2026, '60,000', { from: 2027, through: 2027, fig: '51,500', ruleFig: { kind: 'about', fig: '14,800' }, outNothing: false, planNothing: null, medicalBlank: false, facts: { low: null, none: false, noneFrom: null } }),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2048, '1,010,000', { from: 2049, through: 2049, fig: '52,000', ruleFig: { kind: 'nothing' }, outNothing: true, planNothing: null, medicalBlank: true, facts: { low: null, none: true, noneFrom: 2049 }, oneOfYou: 'your plan' }),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: false, planNothing: { years: [2046, 2047, 2048, 2049], self: 'your plan' }, medicalBlank: false, facts: { low: null, none: true, noneFrom: null }, last: { rule: { kind: 'nothing' }, entered: { fig: '0', self: 'your plan', alone: true } } }),
    slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2048, '1,010,000', { from: 2049, through: 2049, fig: '0', ruleFig: { kind: 'nothing' }, outNothing: true, planNothing: { years: [2049], self: 'this what-if' }, medicalBlank: false, facts: { low: null, none: false, noneFrom: null }, oneOfYou: 'this what-if' }),
  ].join(' '),
  rdRuleInAll: [slots.rdRuleInAll('Guardrails', 2026, 2049, '1,394,000', '1,374,000', 2043, { kind: 'about', fig: '162,000' }), slots.rdRuleInAll('Floor and Ceiling', 2026, 2049, '1,394,000', '1,374,000', 2049, { kind: 'under' })].join(' '),
  rdRuleTotalBothOut: [
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'about', fig: '12,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: true, planNothing: null, rule: { low: { kind: 'under' }, none: false, noneFrom: null }, entered: { low: { kind: 'under' }, none: false, noneFrom: null } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'about', fig: '34,000' }, entered: { fig: '74,000', self: 'this what-if', alone: false } }, true, { medicalBlank: false, planNothing: null, rule: { low: { kind: 'about', fig: '1,400' }, none: false, noneFrom: null }, entered: { low: { kind: 'nothing' }, none: true, noneFrom: null } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'about', fig: '34,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, false, { medicalBlank: false, planNothing: null, rule: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null }, entered: { low: null, none: false, noneFrom: null } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'about', fig: '34,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, false, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2047 }, entered: { low: null, none: false, noneFrom: null } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: null, rule: { low: { kind: 'nothing' }, none: true, noneFrom: null }, entered: { low: null, none: true, noneFrom: 2049 } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'nothing' }, { kind: 'nothing' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: true, planNothing: null, rule: { low: null, none: true, noneFrom: 2042 }, entered: { low: null, none: true, noneFrom: 2042 } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2049 }, entered: { low: null, none: true, noneFrom: 2049 } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2044 }, entered: { low: null, none: true, noneFrom: 2041 } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '74,000', self: 'this what-if', alone: false } }, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2049 }, entered: { low: null, none: true, noneFrom: 2045 } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2049, { kind: 'about', fig: '13,000' }, { kind: 'about', fig: '12,000' }, null, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: false, noneFrom: null }, entered: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2049, { kind: 'about', fig: '13,000' }, { kind: 'about', fig: '12,000' }, null, false, { medicalBlank: false, planNothing: null, rule: { low: null, none: false, noneFrom: null }, entered: { low: null, none: false, noneFrom: null } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2049, { kind: 'nothing' }, { kind: 'nothing' }, null, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2049 }, entered: { low: null, none: true, noneFrom: 2049 } }),
    slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '0', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: { years: [2047, 2048, 2049], self: 'your plan' }, rule: { low: null, none: true, noneFrom: null }, entered: { low: null, none: false, noneFrom: null } }),
  ].join(' '),
  rdRuleTotalEnteredOut: [
    slots.rdRuleTotalEnteredOut('Guardrails', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'nothing' }, entered: { fig: '0', self: 'your plan', alone: true }, facts: { low: null, none: true, noneFrom: null }, planNothing: { years: [2048, 2049], self: 'your plan' } }, false),
    slots.rdRuleTotalEnteredOut('Guardrails', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'about', fig: '12,000' }, entered: { fig: '51,500', self: 'your plan', alone: true }, facts: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null }, planNothing: null }, false),
    slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'about', fig: '12,000' }, entered: { fig: '74,000', self: 'this what-if', alone: false }, facts: { low: null, none: false, noneFrom: null }, planNothing: null }, true),
    slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true }, facts: { low: null, none: true, noneFrom: 2048 }, planNothing: null }, true),
    slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true }, facts: { low: null, none: true, noneFrom: 2049 }, planNothing: null }, false),
    slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2049, null, false),
    slots.rdRuleTotalEnteredOut('Guardrails', '60,000', 2026, 2026, '58,000', 2026, null, true),
  ].join(' '),
  rdRuleOneTimeApart: [slots.rdRuleOneTimeApart('Guardrails', 'your plan', { side: 'entered', ranOutIn: 2043, years: null }, []), slots.rdRuleOneTimeApart('Floor and Ceiling', 'this what-if', { side: 'rule', ranOutIn: 2044, years: [2044, 2046] }, [2048]), slots.rdRuleOneTimeApart('Guardrails', 'your plan', null, [2046, 2048])].join(' '),
  rdRuleCounts: [slots.rdRuleCounts(2, 0, 5), slots.rdRuleCounts(2, 0, null)].join(' '),
  rdRuleRanOut: [slots.rdRuleRanOut(2052, 'ages 91 and 89', true, 'Guardrails'), slots.rdRuleRanOut(2043, 'ages 85 and 83', false, 'Guardrails', { ages: 'Alex’s age 91', year: 2049 })].join(' '),
  rdRuleLimitsRanOut: [slots.rdRuleLimitsRanOut(2052, 'ages 91 and 89', true, 'Floor and Ceiling'), slots.rdRuleLimitsRanOut(2047, 'Sam’s age 86', true, 'Floor and Ceiling', { ages: 'Sam’s age 91', year: 2052 })].join(' '),
  rdRuleAt: [slots.rdRuleAt('Alex’s age', 75, 2037), slots.rdRuleAt('Year', 2037, 2037)].join(' '),
  rdRuleBarPoint: slots.rdRuleBarPoint(slots.rdRuleAt('Year', 2035, 2035), '134', 'Guardrails', '47,000', '60,000'),
  rdRuleBlankPoint: slots.rdRuleBlankPoint(slots.rdRuleAt('Year', 2043, 2043), 'x'),
  rdRuleMarkPoint: [
    ...(['cut', 'raise', 'skip'] as const).map((k) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), k)),
    ...(['raise', 'cut', 'entered', 'part', 'ran-out'] as const).map((next) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), 'skip', next)),
    ...(['cut', 'raise'] as const).map((k) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), k, 'ran-out')),
  ].join(' '),
  rdRuleSpendPoint: [slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,000', '60,000'), slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,000', '60,000', { year: 2035, same: true }), slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,000', '60,000', { year: 2031, same: false })].join(' '),
  rdRuleEnteredOutNote: [slots.rdRuleEnteredOutNote(2044, false, null), slots.rdRuleEnteredOutNote(2049, true, { kept: true }), slots.rdRuleEnteredOutNote(2044, false, { kept: false }), slots.rdRuleEnteredOutNote(2044, false, { kept: true, until: { rule: 'Floor and Ceiling', year: 2049 } }), slots.rdRuleEnteredOutNote(2044, false, { kept: false, until: { rule: 'Floor and Ceiling', year: 2049 } })].join(' '),
  rdRuleRanOutPoint: [
    slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '46,922' }, '48,622', { fig: { kind: 'about', fig: '51,500' }, out: null }),
    slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Floor and Ceiling', { kind: 'nothing' }, '48,622', { fig: { kind: 'nothing' }, out: { year: 2043, same: true } }),
    slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '48,622' }, '48,622', { fig: { kind: 'under' }, out: { year: 2040, same: false } }),
    slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'nothing' }, '0', null),
  ].join(' '),
  rdRuleLaterPoint: [
    slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '12,000' }, { fig: { kind: 'about', fig: '51,500' }, out: null }),
    slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Floor and Ceiling', { kind: 'under' }, { fig: { kind: 'about', fig: '18,000' }, out: { year: 2043, same: true } }),
    slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'nothing' }, { fig: { kind: 'nothing' }, out: { year: 2040, same: false } }),
    slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '12,000' }, null),
  ].join(' '),
  rdRuleEnteredOutPoint: slots.rdRuleEnteredOutPoint(slots.rdRuleAt('Year', 2044, 2044)),
  rdRuleLimitPoint: [slots.rdRuleLimitPoint(slots.rdRuleAt('Year', 2031, 2031), '66,000', '78,000', '66,000', '94,000'), slots.rdRuleLimitPoint(slots.rdRuleAt('Year', 2031, 2031), '66,000', '78,000', '66,000', '94,000', { year: 2031, same: true })].join(' '),
  rdRuleLowerLimit: slots.rdRuleLowerLimit('85'),
  rdRuleUpperLimit: slots.rdRuleUpperLimit('120'),
  rdRuleAtLimit: [slots.rdRuleAtLimit('lower', [2031]), slots.rdRuleAtLimit('upper', [2031]), slots.rdRuleAtLimit('lower', [2031, 2032], { low: '49,725', high: '66,300' })].join(' '),
  rdRuleEssentialsKept: [slots.rdRuleEssentialsKept([2040], 'your essentials', '41,600', '41,600'), slots.rdRuleEssentialsKept([2040, 2041], 'the part of your spending that can’t be cut', '26,400', '29,100', true)].join(' '),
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
    for (const ban of BANNED) expect(words, `${key}: ${ban}`).not.toMatch(ban)
  })

  it('PLANTED: a banned word in a key fails the same check (the grep is not vacuous)', () => {
    const planted = 'Cut line: a cut is due above your withdrawal rate'
    expect(BANNED.some((b) => b.test(planted))).toBe(true)
    expect(BANNED.some((b) => b.test('a floor of $40,000'))).toBe(true)
    expect(BANNED.some((b) => b.test('Floor and Ceiling'))).toBe(false)
  })
})

describe('a held cut or skip names why, in the held-cause council’s words (wf_d239fe29-a5a)', () => {
  it('never "only", "saved nothing" or "could not lower" (the Honesty Hawk’s veto), in any form', () => {
    for (const w of SLOT_WORDS.rdRuleHeldWhy!.split('. ')) expect(w).not.toMatch(/\bonly\b|saved nothing|could not lower/i)
  })
  it('one cause: its sentence after the fact; the covered cause names whose spending and, where the year drew, the taxes and premiums', () => {
    expect(slots.rdRuleHeldWhy('cut', [2036, 2037, 2038, 2039], ['watched-covered', 'landing-covered'], undefined, true, 'your essentials')).toBe(
      'Each year from 2036 to 2039 a cut was due but changed nothing. Your income already paid that year’s and the next year’s spending with Guardrails, so B9 held the cut back. Your savings paid the part of that year’s taxes and health premiums that your income did not.',
    )
    expect(slots.rdRuleHeldWhy('skip', [2041], ['landing-covered'], undefined, false, 'your essentials')).toBe(
      'In 2041 a skipped raise was due but changed nothing. Your income already paid the next year’s spending with Guardrails, so B9 kept the raise for inflation.',
    )
    expect(slots.rdRuleHeldWhy('cut', [2042], ['essentials'], undefined, true, 'your essentials')).toBe(
      'In 2042 a cut was due but changed nothing. The next year’s spending was already at your essentials.',
    )
  })
  it('held only because the NEXT year is covered, with savings drawn: no savings line, since that year’s draw paid its spending too (U11’s H3)', () => {
    // The verdict's household: 2029 carries {causes: ['landing-covered'], drew: true}, its savings paying $78,749 against
    // $63,752 of spending, so "still paid that year's taxes and health premiums" would read as savings paying the extras alone.
    expect(slots.rdRuleHeldWhy('skip', [2029], ['landing-covered'], undefined, true, 'your essentials')).toBe(
      'In 2029 a skipped raise was due but changed nothing. Your income already paid the next year’s spending with Guardrails, so B9 kept the raise for inflation.',
    )
    expect(slots.rdRuleHeldWhy('cut', [2029], ['landing-covered', 'essentials'], undefined, true, 'your essentials')).not.toContain('Your savings paid the part')
    // That year itself covered: the line stays.
    expect(slots.rdRuleHeldWhy('skip', [2029], ['watched-covered'], undefined, true, 'your essentials')).toMatch(/ Your savings paid the part of that year’s taxes and health premiums that your income did not\.$/)
  })
  it('two or more causes: "each of these alone held it back", the size first, then the record’s order', () => {
    expect(slots.rdRuleHeldWhy('cut', [2036], ['cut-size-zero', 'watched-covered', 'last-year'], undefined, true, 'your essentials')).toBe(
      'In 2036 a cut was due but changed nothing. Each of these alone held it back. Your settings make each cut 0%, which turns cuts off. Your income already paid that year’s spending with Guardrails, so B9 held the cut back. That was this future’s last year, with no next year to change. Your savings paid the part of that year’s taxes and health premiums that your income did not.',
    )
  })
  it('the residuals, and the skip’s twin of a size of 0', () => {
    expect(slots.rdRuleHeldWhy('cut', [2044], [], 'skip-instead', true, 'x')).toMatch(/ The skipped raise alone was enough for your income to pay the next year’s spending with Guardrails\.$/)
    expect(slots.rdRuleHeldWhy('skip', [2044], [], 'cut-instead', true, 'x')).toMatch(/ The cut alone was enough for your income to pay the next year’s spending with Guardrails\.$/)
    expect(slots.rdRuleHeldWhy('cut', [2044], [], 'under-a-cent', true, 'x')).toMatch(/ It would have lowered the next year’s spending by less than a cent\.$/)
    expect(slots.rdRuleHeldWhy('skip', [2044], ['no-price-rise'], undefined, true, 'x')).toMatch(/ Prices did not rise that year, so there was no raise to skip\.$/)
  })
})

describe('a number and its unit stay on one line', () => {
  it('an age and a count of moves hold their number with a no-break space', () => {
    expect(slots.rdRuleLineEnds('cut', { endsAfter: 2037 }, 80)).toContain('age\u00a080')
    expect(slots.rdRuleLineNone('raise', 75)).toContain('age\u00a075')
    expect(slots.rdRuleCounts(2, 1, 5)).toContain('2\u00a0cuts')
    expect(slots.rdRuleCounts(2, 1, 5)).toContain('1\u00a0raise,')
  })
})
