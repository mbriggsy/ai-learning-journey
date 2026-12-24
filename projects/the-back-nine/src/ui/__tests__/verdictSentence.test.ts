/**
 * The spend lane's gate and the three clause forms (council wf_faa1af2d-052), moved out of `spendClause.test.tsx` by
 * Act 6's RC0, unchanged: they assert the pure `verdictSentence.ts`, which outlives the hero (`ROOM_SHOWN`, `unsized`
 * and `sized` are that file's fixtures, copied).
 */
import { describe, expect, it } from 'vitest'
import { slots } from '../copy'
import { composeVerdictReading, reserveClauseFor, spendClauseFor, type VerdictDisplay } from '../verdictSentence'
import { formatSolvedSpend } from '../money'
import type { SpendAnswer } from '@store/memoryModel'
import type { SpendSolveUnsizedReason } from '@engine/spendSolve'

const ROOM_SHOWN: VerdictDisplay = { xOfTen: 8, outcomeState: 'on-track', spendPerMonthReal: 6_500, direction: 'room' }
const unsized = (reason: SpendSolveUnsizedReason): SpendAnswer => ({ kind: 'resolved', outcome: { kind: 'unsized', reason, probes: 6 } })
const sized = (direction: 'room' | 'trim', monthlyReal: number): SpendAnswer => ({
  kind: 'resolved',
  outcome: { kind: 'sized', direction, monthlyReal, failedAtMonthlyReal: monthlyReal + 100, enteredMonthlyReal: 6_500, probes: 9 },
})

describe('spendClauseFor — the gate between the spend lane and the sentence', () => {
  it('sized rides only when shown ≡ raw state and the direction matches', () => {
    expect(spendClauseFor(sized('room', 7_100), ROOM_SHOWN, 'on-track')).toEqual({ kind: 'sized', monthlyReal: 7_100, failedAtMonthlyReal: 7_200 })
    // the sticky seam holds a previous state for a frame — a figure solved for the raw state must not ride
    expect(spendClauseFor(sized('room', 7_100), ROOM_SHOWN, 'over-funded')).toBeUndefined()
    // a solve for the other direction never sizes this sentence
    expect(spendClauseFor(sized('trim', 5_000), ROOM_SHOWN, 'on-track')).toBeUndefined()
  })
  it('pending rides as pending; an unsized outcome carries its REASON; idle / absent are figure-less; a no-magnitude direction is never sized', () => {
    expect(spendClauseFor({ kind: 'pending' }, ROOM_SHOWN, 'on-track')).toEqual({ kind: 'pending' })
    expect(spendClauseFor({ kind: 'idle' }, ROOM_SHOWN, 'on-track')).toBeUndefined()
    // the register's Tier 0 room sentence: the lane RAN, and why it did not size is the clause's to know
    expect(spendClauseFor({ kind: 'resolved', outcome: { kind: 'unsized', reason: 'non-monotone', probes: 7 } }, ROOM_SHOWN, 'on-track')).toEqual({ kind: 'unsized', reason: 'non-monotone' })
    expect(spendClauseFor(unsized('within-a-step'), ROOM_SHOWN, 'on-track')).toEqual({ kind: 'unsized', reason: 'within-a-step' })
    // …but only for the verdict it was solved for (the held-word seam is unsized with no reason)
    expect(spendClauseFor(unsized('survivor-short'), ROOM_SHOWN, 'over-funded')).toBeUndefined()
    expect(spendClauseFor(undefined, ROOM_SHOWN, 'on-track')).toBeUndefined()
    const hold: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: 'borderline', direction: 'on-the-line' }
    expect(spendClauseFor({ kind: 'pending' }, hold, 'borderline')).toBeUndefined()
  })

  it('a sized outcome the formatter would refuse ($0, or off its own step) is UNSIZED at the gate — render never throws (the ultramode review’s F1)', () => {
    const TRIM_SHOWN: VerdictDisplay = { xOfTen: 1, outcomeState: 'off-track', spendPerMonthReal: 390, direction: 'trim' }
    const at = (monthlyReal: number, failedAtMonthlyReal: number): SpendAnswer => ({
      kind: 'resolved',
      outcome: { kind: 'sized', direction: 'trim', monthlyReal, failedAtMonthlyReal, enteredMonthlyReal: 390, probes: 5 },
    })
    expect(spendClauseFor(at(0, 100), TRIM_SHOWN, 'off-track')).toBeUndefined()
    expect(spendClauseFor(at(150, 250), TRIM_SHOWN, 'off-track')).toBeUndefined()
    expect(() => composeVerdictReading(TRIM_SHOWN, 'as-entered', spendClauseFor(at(0, 100), TRIM_SHOWN, 'off-track'))).not.toThrow()
    // …and a well-formed one still rides (the gate is not vacuous).
    expect(spendClauseFor(at(200, 300), TRIM_SHOWN, 'off-track')).toEqual({ kind: 'sized', monthlyReal: 200, failedAtMonthlyReal: 300 })
  })
})

describe('the three clause forms', () => {
  it('room: sized names the verified figure AND the edge; pending is the first sentence alone; unsized keeps the shipped tail', () => {
    expect(composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'sized', monthlyReal: 7_100, failedAtMonthlyReal: 7_200 })!.clause).toBe(slots.verdictRoomSized('6,500', '7,100'))
    expect(slots.verdictRoomSized('6,500', '7,100')).toContain('Above that, it starts to get close to the line.')
    expect(composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'pending' })!.clause).toBe(slots.verdictRoomLead('6,500'))
    expect(composeVerdictReading(ROOM_SHOWN, 'as-entered')!.clause).toBe(slots.verdictRoomClause('6,500'))
  })
  it('room, UNSIZED FOR A REASON THAT DENIES ROOM (the register’s Tier 0 room sentence): `within-a-step` and `survivor-short` never claim room; every other reason keeps the shipped tail', () => {
    const at = (reason: SpendSolveUnsizedReason) => composeVerdictReading(ROOM_SHOWN, 'as-entered', spendClauseFor(unsized(reason), ROOM_SHOWN, 'on-track'))!.clause
    expect(at('within-a-step')).toBe(slots.verdictRoomWithinStep('6,500'))
    expect(at('survivor-short')).toBe(slots.verdictRoomSurvivorShort('6,500'))
    for (const reason of ['within-a-step', 'survivor-short'] as const) {
      expect(at(reason), reason).not.toMatch(/room/i) // the lane RAN and found none to quote — no "room" claim of any size
      expect(at(reason), reason).not.toContain('can’t say how much more') // the lane did work it out
    }
    for (const reason of ['non-monotone', 'unbracketed', 'below-grid'] as const) {
      expect(at(reason), reason).toBe(slots.verdictRoomClause('6,500'))
    }
  })

  it('trim mirrors it', () => {
    const trim: VerdictDisplay = { xOfTen: 1, outcomeState: 'off-track', spendPerMonthReal: 10_000, direction: 'trim' }
    expect(composeVerdictReading(trim, 'as-entered', { kind: 'sized', monthlyReal: 6_400, failedAtMonthlyReal: 6_500 })!.clause).toBe(slots.verdictTrimSized('10,000', '6,400'))
    expect(composeVerdictReading(trim, 'as-entered', { kind: 'pending' })!.clause).toBe(slots.verdictTrimLead('10,000'))
    expect(composeVerdictReading(trim, 'as-entered')!.clause).toBe(slots.verdictTrimClause('10,000'))
  })
  it('trim, SIZED, is his two sentences — never the room sentence’s tail (Briggsy 2026-10-14: the sized form renders only off-track, so "Above that" always spanned the household’s own off-track spend)', () => {
    const sized = slots.verdictTrimSized('6,500', '5,200')
    expect(sized).toBe('Spending below $6,500 a month would let your money last in more futures. Your plan gets on track at about $5,200 a month.')
    expect(sized).not.toMatch(/close to the line|Above that/)
    // the room sentence KEEPS its named edge — the cut is trim-only
    expect(slots.verdictRoomSized('6,500', '7,100')).toContain('Above that, it starts to get close to the line.')
  })
  it('the verified figure is quoted EXACTLY — an off-grid figure throws rather than quote a spend nobody ran', () => {
    expect(formatSolvedSpend(11_100, 100)).toBe('11,100')
    expect(() => formatSolvedSpend(11_150, 100)).toThrow()
    expect(() => formatSolvedSpend(0, 100)).toThrow()
  })
})

// Gap 4's U15 (R12's repeat half): the clause that quotes the entered spend says, right after it, when it is the first
// year's with a repeat inside it; the reserve carries the same words, so the landed clause never outgrows the box
// (insight 035).
describe('the first-year repeat inside the quoted spend (gap 4’s U15)', () => {
  const car = { name: 'A new car', amount: '40,000', everyYears: 5, more: 0 }
  const words = slots.verdictFirstYear('A new car', '40,000', 5, 0)
  const TRIM_SHOWN: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: 'off-track', direction: 'trim' }

  it('room and trim, on every spend form, name the first year right after "$6,500 a month"; with no repeat the clause is unchanged', () => {
    expect(words).toBe(' in your first year, including $40,000 for “A new car” every 5\u00a0years')
    for (const [shown, spend] of [
      [ROOM_SHOWN, undefined],
      [ROOM_SHOWN, { kind: 'pending' }],
      [ROOM_SHOWN, { kind: 'unsized', reason: 'budget-governed' }],
      [ROOM_SHOWN, { kind: 'unsized', reason: 'within-a-step' }],
      [ROOM_SHOWN, { kind: 'unsized', reason: 'survivor-short' }],
      [ROOM_SHOWN, { kind: 'sized', monthlyReal: 7_100, failedAtMonthlyReal: 7_200 }],
      [TRIM_SHOWN, undefined],
      [TRIM_SHOWN, { kind: 'pending' }],
      [TRIM_SHOWN, { kind: 'sized', monthlyReal: 5_000, failedAtMonthlyReal: 5_100 }],
    ] as const) {
      const plain = composeVerdictReading(shown, 'as-entered', spend)!.clause
      const named = composeVerdictReading(shown, 'as-entered', spend, car)!.clause
      expect(named, `${shown.direction} ${spend?.kind ?? 'idle'}`).toContain(`$6,500 a month${words}`)
      // Only the words are added: taking them out (with the comma a sentence that runs on after them needs, where it was
      // not already there) gives the clause back.
      expect([named.replace(words, ''), named.replace(`${words},`, '')], `${shown.direction} ${spend?.kind ?? 'idle'}`).toContain(plain)
      expect(composeVerdictReading(shown, 'as-entered', spend, null)!.clause).toBe(plain)
    }
  })

  it('the hold and rethink clauses quote no figure, so they carry no first-year words', () => {
    for (const direction of ['on-the-line', 'rethink'] as const) {
      const shown: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: direction === 'rethink' ? 'already-failing' : 'borderline', direction }
      expect(composeVerdictReading(shown, 'as-entered', undefined, car)!.clause).toBe(composeVerdictReading(shown, 'as-entered')!.clause)
    }
  })

  it('the reserve carries the words too and is never shorter than the landed sized clause', () => {
    const reserve = reserveClauseFor(ROOM_SHOWN, car)!
    expect(reserve).toContain(`$6,500 a month${words}.`)
    const landed = composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'sized', monthlyReal: 19_400, failedAtMonthlyReal: 19_500 }, car)!.clause
    expect(reserve.length).toBeGreaterThanOrEqual(landed.length)
    expect(reserveClauseFor(ROOM_SHOWN, null)).toBe(reserveClauseFor(ROOM_SHOWN))
  })
})

// U10's small read, P-H2 (the second read's B-H3): the quoted spend is the first year's wherever a line inside it ends
// before the plan's last year, so every room and trim form says so right after the figure, with the line and its last
// year; a plan with no such line prints each clause exactly as before. The words typed by hand.
describe('a line that ends inside the quoted first-year spend (U10’s small read, P-H2)', () => {
  const mortgage = { name: 'Mortgage & taxes', amount: '18,000', lastYear: 2034, more: 0 }
  const car = { name: 'A new car', amount: '40,000', everyYears: 5, more: 0 }
  const SHOWN: VerdictDisplay = { ...ROOM_SHOWN, spendPerMonthReal: 5_470 }
  const TRIM_SHOWN: VerdictDisplay = { ...SHOWN, outcomeState: 'off-track', direction: 'trim' }
  const WORDS = ' in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034'

  it('B-H3’s sentence on state 06 (Floor and Ceiling held, spending as entered), word for word', () => {
    expect(composeVerdictReading(SHOWN, 'as-entered', undefined, null, undefined, null, 'Floor and Ceiling', mortgage)!.clause).toBe(
      'Without Floor and Ceiling, there looks to be room to spend more than $5,470 a month in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034. B9 can’t say how much more.',
    )
  })

  it('every room and trim form carries the words right after the figure; with no such line every form is as it was, byte for byte', () => {
    for (const [shown, spend] of [
      [SHOWN, undefined],
      [SHOWN, { kind: 'pending' }],
      [SHOWN, { kind: 'unsized', reason: 'budget-governed' }],
      [SHOWN, { kind: 'unsized', reason: 'within-a-step' }],
      [SHOWN, { kind: 'unsized', reason: 'survivor-short' }],
      [SHOWN, { kind: 'sized', monthlyReal: 6_400, failedAtMonthlyReal: 6_500 }],
      [TRIM_SHOWN, undefined],
      [TRIM_SHOWN, { kind: 'pending' }],
      [TRIM_SHOWN, { kind: 'sized', monthlyReal: 4_400, failedAtMonthlyReal: 4_500 }],
    ] as const) {
      const who = `${shown.direction} ${spend?.kind ?? 'idle'}`
      const plain = composeVerdictReading(shown, 'as-entered', spend)!.clause
      const named = composeVerdictReading(shown, 'as-entered', spend, null, undefined, null, undefined, mortgage)!.clause
      expect(named, who).toContain(`$5,470 a month${WORDS}`)
      expect([named.replace(WORDS, ''), named.replace(`${WORDS},`, '')], who).toContain(plain)
      for (const none of [undefined, null] as const) expect(composeVerdictReading(shown, 'as-entered', spend, null, undefined, null, undefined, none)!.clause, who).toBe(plain)
    }
    expect(composeVerdictReading(TRIM_SHOWN, 'as-entered', undefined, null, undefined, null, undefined, mortgage)!.clause).toBe(
      'Spending below $5,470 a month in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034, would let your money last in more futures. B9 can’t say how much less your plan needs.',
    )
  })

  it('more lines that end are counted; after a repeat it joins the repeat’s words; the loans follow both', () => {
    expect(composeVerdictReading(SHOWN, 'as-entered', { kind: 'pending' }, null, undefined, null, undefined, { ...mortgage, more: 1 })!.clause).toBe(
      'There looks to be room to spend more than $5,470 a month in your first year, including $18,000 for “Mortgage & taxes”, which ends after 2034, and 1 more line that ends.',
    )
    expect(composeVerdictReading(SHOWN, 'as-entered', { kind: 'pending' }, car, undefined, { lastYear: 2030 }, undefined, { ...mortgage, more: 2 })!.clause).toBe(
      'There looks to be room to spend more than $5,470 a month in your first year, including $40,000 for “A new car” every 5 years, and $18,000 for “Mortgage & taxes”, which ends after 2034, and 2 more lines that end, on top of your loan payments through 2030.',
    )
  })

  it('the hold and rethink clauses quote no figure, so they carry none of it; the reserve carries it and holds the landed clause', () => {
    for (const direction of ['on-the-line', 'rethink'] as const) {
      const shown: VerdictDisplay = { ...SHOWN, outcomeState: direction === 'rethink' ? 'already-failing' : 'borderline', direction }
      expect(composeVerdictReading(shown, 'as-entered', undefined, null, undefined, null, 'Guardrails', mortgage)!.clause).toBe(composeVerdictReading(shown, 'as-entered', undefined, null, undefined, null, 'Guardrails')!.clause)
    }
    const reserve = reserveClauseFor(SHOWN, null, undefined, null, 'Floor and Ceiling', mortgage)!
    expect(reserve).toContain(`$5,470 a month${WORDS}.`)
    const landed = composeVerdictReading(SHOWN, 'as-entered', { kind: 'sized', monthlyReal: 16_400, failedAtMonthlyReal: 16_500 }, null, undefined, null, 'Floor and Ceiling', mortgage)!.clause
    expect(reserve.length).toBeGreaterThanOrEqual(landed.length)
    expect(reserveClauseFor(SHOWN, null, undefined, null, 'Floor and Ceiling', null)).toBe(reserveClauseFor(SHOWN, null, undefined, null, 'Floor and Ceiling'))
  })
})

// Gap 4's U13 (R12's loan half): the quoted spend never holds a loan, so every room and trim form names the loan payments
// right after the figure and any first-year words, inside the sentence, with their last year; with no loan, unchanged.
describe('the loans that come on top of the quoted spend (gap 4’s U13)', () => {
  const mortgage = { lastYear: 2055 }
  const two = { lastYear: 2030 }
  const car = { name: 'A new car', amount: '40,000', everyYears: 5, more: 0 }
  const TRIM_SHOWN: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: 'off-track', direction: 'trim' }
  const FORMS = [
    [ROOM_SHOWN, undefined],
    [ROOM_SHOWN, { kind: 'pending' }],
    [ROOM_SHOWN, { kind: 'unsized', reason: 'budget-governed' }],
    [ROOM_SHOWN, { kind: 'unsized', reason: 'within-a-step' }],
    [ROOM_SHOWN, { kind: 'unsized', reason: 'survivor-short' }],
    [ROOM_SHOWN, { kind: 'sized', monthlyReal: 7_100, failedAtMonthlyReal: 7_200 }],
    [TRIM_SHOWN, undefined],
    [TRIM_SHOWN, { kind: 'pending' }],
    [TRIM_SHOWN, { kind: 'sized', monthlyReal: 5_000, failedAtMonthlyReal: 5_100 }],
  ] as const

  it('the words: the loan payments "through" the last year any runs; no year where one never ends', () => {
    expect(slots.verdictLoans(2055)).toBe(', on top of your loan payments through 2055')
    expect(slots.verdictLoans(null)).toBe(', on top of your loan payments')
  })

  it('room and trim, on every spend form, name the loans right after "$6,500 a month" and after any first-year words', () => {
    const words = slots.verdictLoans(mortgage.lastYear)
    const fy = slots.verdictFirstYear('A new car', '40,000', 5, 0)
    for (const [shown, spend] of FORMS) {
      const who = `${shown.direction} ${spend?.kind ?? 'idle'}`
      const plain = composeVerdictReading(shown, 'as-entered', spend)!.clause
      const named = composeVerdictReading(shown, 'as-entered', spend, null, undefined, mortgage)!.clause
      expect(named, who).toContain(`$6,500 a month${words}`)
      expect([named.replace(words, ''), named.replace(`${words},`, '')], who).toContain(plain)
      expect(composeVerdictReading(shown, 'as-entered', spend, car, undefined, two)!.clause, who).toContain(`$6,500 a month${fy}${slots.verdictLoans(two.lastYear)}`)
      expect(composeVerdictReading(shown, 'as-entered', spend, null, undefined, null)!.clause, who).toBe(plain)
    }
    // A trim sentence runs on after the loans, so the comma closes them before the verb.
    expect(composeVerdictReading(TRIM_SHOWN, 'as-entered', undefined, null, undefined, mortgage)!.clause).toMatch(/^Spending below \$6,500 a month, on top of your loan payments through 2055, would let/)
  })

  it('a long-term care cost comes on top of the quoted spend too: after the loans, or alone; the reserve holds it', () => {
    const clause = (loans: typeof two | null) => composeVerdictReading(TRIM_SHOWN, 'as-entered', undefined, null, undefined, loans, undefined, null, false, true)!.clause
    expect(clause(mortgage)).toMatch(/^Spending below \$6,500 a month, on top of your loan payments through 2055 and your long-term care cost, would let/)
    expect(clause(null)).toMatch(/^Spending below \$6,500 a month, on top of your long-term care cost, would let/)
    expect(reserveClauseFor(ROOM_SHOWN, null, undefined, null, undefined, null, false, true)).toContain('$6,500 a month, on top of your long-term care cost.')
  })

  it('a purchase still to pay for closes the one list, never by name; the reserve holds it', () => {
    const clause = (loans: typeof two | null, care: boolean) => composeVerdictReading(TRIM_SHOWN, 'as-entered', undefined, null, undefined, loans, undefined, null, false, care, true)!.clause
    expect(clause(mortgage, true)).toMatch(/^Spending below \$6,500 a month, on top of your loan payments through 2055, your long-term care cost and your purchases, would let/)
    expect(clause(mortgage, false)).toMatch(/^Spending below \$6,500 a month, on top of your loan payments through 2055 and your purchases, would let/)
    expect(clause(null, true)).toMatch(/^Spending below \$6,500 a month, on top of your long-term care cost and your purchases, would let/)
    expect(clause(null, false)).toMatch(/^Spending below \$6,500 a month, on top of your purchases, would let/)
    expect(reserveClauseFor(ROOM_SHOWN, null, undefined, mortgage, undefined, null, false, true, true)).toContain('$6,500 a month, on top of your loan payments through 2055, your long-term care cost and your purchases.')
  })

  it('the hold and rethink clauses quote no figure, so they name no loan', () => {
    for (const direction of ['on-the-line', 'rethink'] as const) {
      const shown: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: direction === 'rethink' ? 'already-failing' : 'borderline', direction }
      expect(composeVerdictReading(shown, 'as-entered', undefined, null, undefined, two)!.clause).toBe(composeVerdictReading(shown, 'as-entered')!.clause)
    }
  })

  it('the reserve carries the loans and the first-year words together and is never shorter than the landed sized clause', () => {
    const reserve = reserveClauseFor(ROOM_SHOWN, car, undefined, two)!
    expect(reserve).toContain(slots.verdictLoans(two.lastYear))
    const landed = composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'sized', monthlyReal: 19_400, failedAtMonthlyReal: 19_500 }, car, undefined, two)!.clause
    expect(reserve.length).toBeGreaterThanOrEqual(landed.length)
    expect(reserveClauseFor(ROOM_SHOWN, null, undefined, null)).toBe(reserveClauseFor(ROOM_SHOWN))
  })
})

// The plan's rules at the head (council wf_22c66859-ea9, b9-cloud-31): where a side on screen runs subsidy rules other
// than the plan's, every room and trim form that claims room or a target opens with the plan's rules; absent, every form
// is byte-identical (Snapshot, the assumption panel's echo and every frame whose two sides share rules).
describe('the plan’s rules at the head of the room and trim sentence (council wf_22c66859-ea9)', () => {
  const TRIM_SHOWN: VerdictDisplay = { ...ROOM_SHOWN, xOfTen: 6, outcomeState: 'off-track', direction: 'trim' }
  const FORMS = [
    [ROOM_SHOWN, undefined, 'There looks to be room to spend more than $6,500 a month. B9 can’t say how much more.'],
    [ROOM_SHOWN, { kind: 'pending' }, 'There looks to be room to spend more than $6,500 a month.'],
    [ROOM_SHOWN, { kind: 'unsized', reason: 'below-grid' }, 'There looks to be room to spend more than $6,500 a month. B9 can’t say how much more.'],
    [ROOM_SHOWN, { kind: 'unsized', reason: 'within-a-step' }, 'Spending above $6,500 a month would start to get close to the line.'],
    [
      ROOM_SHOWN,
      { kind: 'sized', monthlyReal: 6_900, failedAtMonthlyReal: 7_000 },
      'There looks to be room to spend more than $6,500 a month. At about $6,900 a month, your plan would still be on track. Above that, it starts to get close to the line.',
    ],
    [TRIM_SHOWN, undefined, 'Spending below $6,500 a month would let your money last in more futures. B9 can’t say how much less your plan needs.'],
    [TRIM_SHOWN, { kind: 'pending' }, 'Spending below $6,500 a month would let your money last in more futures.'],
    [TRIM_SHOWN, { kind: 'sized', monthlyReal: 5_000, failedAtMonthlyReal: 5_100 }, 'Spending below $6,500 a month would let your money last in more futures. Your plan gets on track at about $5,000 a month.'],
  ] as const
  const lowerFirst = (s: string) => `${s.charAt(0).toLowerCase()}${s.slice(1)}`

  it('absent, every form is the sentence it was, byte for byte', () => {
    for (const [shown, spend, was] of FORMS) {
      expect(composeVerdictReading(shown, 'as-entered', spend)!.clause, `${shown.direction} ${spend?.kind ?? 'idle'}`).toBe(was)
      expect(composeVerdictReading(shown, 'as-entered', spend, null, undefined)!.clause).toBe(was)
    }
  })

  it('each form that claims room or a target opens with the plan’s rules, in both orientations, and adds nothing else', () => {
    // The council's words, verbatim, on `healthnc`'s figures (the plan's edge $6,900; current law's measured $6,800).
    expect(composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'sized', monthlyReal: 6_900, failedAtMonthlyReal: 7_000 }, null, 'bigger')!.clause).toBe(
      'Under the bigger discount your plan assumes, there looks to be room to spend more than $6,500 a month. At about $6,900 a month, your plan would still be on track. Above that, it starts to get close to the line.',
    )
    const heads = { bigger: 'Under the bigger discount your plan assumes, ', current: 'Under current law, ' } as const
    for (const rules of ['bigger', 'current'] as const) {
      for (const [shown, spend, was] of FORMS) {
        expect(composeVerdictReading(shown, 'as-entered', spend, null, rules)!.clause, `${rules} ${shown.direction} ${spend?.kind ?? 'idle'}`).toBe(`${heads[rules]}${lowerFirst(was)}`)
      }
    }
  })

  it('survivor-short only denies room and takes no rules, as ruled (on a current-law plan its denial leans toward less room, never more)', () => {
    const short = { kind: 'unsized', reason: 'survivor-short' } as const
    for (const rules of ['bigger', 'current'] as const) {
      expect(composeVerdictReading(ROOM_SHOWN, 'as-entered', short, null, rules)!.clause).toBe(composeVerdictReading(ROOM_SHOWN, 'as-entered', short)!.clause)
    }
  })

  it('the hold and rethink clauses carry no rules', () => {
    for (const direction of ['on-the-line', 'rethink'] as const) {
      const shown: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: direction === 'rethink' ? 'already-failing' : 'borderline', direction }
      expect(composeVerdictReading(shown, 'as-entered', undefined, null, 'bigger')!.clause).toBe(composeVerdictReading(shown, 'as-entered')!.clause)
    }
  })

  it('the rules sit before the first-year words, which stay right after "$6,500 a month"', () => {
    const words = slots.verdictFirstYear('A new car', '40,000', 5, 0)
    const car = { name: 'A new car', amount: '40,000', everyYears: 5, more: 0 }
    const clause = composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'pending' }, car, 'current')!.clause
    expect(clause).toBe(`Under current law, there looks to be room to spend more than $6,500 a month${words}.`)
  })

  it('the reserve carries the rules too and is never shorter than the landed scoped clause (else the landing moves the R13 caveat)', () => {
    for (const rules of ['bigger', 'current'] as const) {
      for (const shown of [ROOM_SHOWN, TRIM_SHOWN]) {
        const reserve = reserveClauseFor(shown, null, rules)!
        expect(reserve.startsWith(rules === 'bigger' ? 'Under the bigger discount your plan assumes, ' : 'Under current law, ')).toBe(true)
        const top = shown.direction === 'room' ? 19_400 : 6_400
        const landed = composeVerdictReading(shown, 'as-entered', { kind: 'sized', monthlyReal: top, failedAtMonthlyReal: top + 100 }, null, rules)!.clause
        expect(reserve.length, `${rules} ${shown.direction}`).toBeGreaterThanOrEqual(landed.length)
      }
    }
    expect(reserveClauseFor(ROOM_SHOWN, null, undefined)).toBe(reserveClauseFor(ROOM_SHOWN))
  })
})

// U10's walk (B-W2, C-W7): on a plan that holds a spending style, the plan's own clause reads it with spending as
// entered, said at its head; with no rule, every form byte for byte as it was. The sentences are the clerk rows' own.
describe('the plan’s spending rule at the clause’s head (U10’s walk, B-W2 and C-W7)', () => {
  it('room names the rule after "with spending as entered"; the hold clause says the basis; the reserve carries it; no rule, no change', () => {
    expect(composeVerdictReading({ ...ROOM_SHOWN, spendPerMonthReal: 5_470 }, 'as-entered', undefined, null, undefined, null, 'Floor and Ceiling')!.clause).toBe(
      'Without Floor and Ceiling, there looks to be room to spend more than $5,470 a month. B9 can’t say how much more.',
    )
    const hold: VerdictDisplay = { ...ROOM_SHOWN, outcomeState: 'borderline', direction: 'on-the-line' }
    expect(composeVerdictReading(hold, 'as-entered', undefined, null, undefined, null, 'Guardrails')!.clause).toBe('With spending as entered, your plan is under the on-track line.')
    expect(composeVerdictReading(hold, 'as-entered')!.clause).toBe('Your plan is under the on-track line.')
    expect(composeVerdictReading(hold, 'as-entered', undefined, null, undefined, null, 'Guardrails', null, true)!.clause).toBe('Without Guardrails, your plan is under the on-track line.')
    // The engine sends an on-track plan here too, where its bad 1-of-10 future ends at $0: never "under the line" beside
    // "On track".
    const near: VerdictDisplay = { ...hold, xOfTen: 9, outcomeState: 'on-track' }
    expect(composeVerdictReading(near, 'as-entered')!.clause).toBe('Your plan is on track, but close to the line.')
    expect(composeVerdictReading(near, 'as-entered', undefined, null, undefined, null, 'Guardrails')!.clause).toBe('With spending as entered, your plan is on track, but close to the line.')
    expect(composeVerdictReading(near, 'as-entered', undefined, null, undefined, null, 'Guardrails', null, true)!.clause).toBe('Without Guardrails, your plan is on track, but close to the line.')
    // The plan's subsidy rules, where named, lead it.
    expect(composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'pending' }, null, 'current', null, 'Guardrails')!.clause).toBe(
      'Under current law, without Guardrails, there looks to be room to spend more than $6,500 a month.',
    )
    // The reserve holds the landed scoped clause.
    const landed = composeVerdictReading(ROOM_SHOWN, 'as-entered', { kind: 'sized', monthlyReal: 19_400, failedAtMonthlyReal: 19_500 }, null, undefined, null, 'Floor and Ceiling')!.clause
    expect(reserveClauseFor(ROOM_SHOWN, null, undefined, null, 'Floor and Ceiling')!.length).toBeGreaterThanOrEqual(landed.length)
    expect(composeVerdictReading(ROOM_SHOWN, 'as-entered', undefined, null, undefined, null, undefined)!.clause).toBe(slots.verdictRoomClause('6,500'))
  })
})
