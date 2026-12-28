import { describe, expect, it } from 'vitest'
import type { ScenarioDraft } from '@store/memoryModel'
import type { TableMeta } from '../../../workbench/tableRun'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import type { AgesResult } from '../agesSearch'
import { agesView } from '../agesView'
import { claimStrategies } from '../socialSecurityView'
import type { AgesSearchState } from '../useAgesSearch'

const RETIRED = DEV_SEEDS['retired']!
const META = { people: RETIRED.people.map((p, i) => ({ label: p.name, mid: p.name, possessive: `${p.name}’s`, pronoun: '', you: false, currentAge: p.currentAge, lastAge: 90 + i })), route: 'spine', track: 'full', startCalendarYear: 2026 } as unknown as TableMeta
const view = (state: AgesSearchState, draft: ScenarioDraft = RETIRED, more: Partial<Parameters<typeof agesView>[0]> = {}) =>
  agesView({ draft, state, meta: META, planClockYears: 0, stateClause: null, ruleClause: null, ruleAlone: null, ruleReason: null, touch: false, ...more })
const RESULT: AgesResult = {
  tried: 30,
  choices: [[66, 67, 68, 69, 70], [65, 66, 67, 68, 69, 70]],
  leftOut: null,
  paths: 16_000,
  working: false,
  plan: { ages: [67, 67], lasting: 13_606, lifetime: 1_210_000, alone: [30_000, 30_000] },
  found: { ages: [70, 69], lasting: 14_579, lifetime: 1_300_000, alone: [37_200, 37_200] },
  aheadOnce: false,
  topAges: null,
  mostPaid: null,
  mostPaidIs: 'found',
}
const resultOf = (r: Partial<AgesResult>, more: Partial<Parameters<typeof agesView>[0]> = {}) => {
  const v = view({ kind: 'done', result: { ...RESULT, ...r } }, RETIRED, more)
  if (v.kind !== 'result') throw new Error(v.kind)
  return v
}

describe('the Every age tab', () => {
  it('a pair that beats the plan: named, with both sides’ counts, dollars and what each gets on their own', () => {
    const v = resultOf({})
    expect([v.hero, v.found]).toEqual(['Alex at 70, Sam at 69', [70, 69]])
    // 973 of 16,000 is 60.8 of 1,000.
    expect(v.lines).toEqual([slots.claimsSearchFound(30, true), slots.claimsSearchGain(61), copy.claimsSearchPaysMost])
    expect(v.table.heads).toEqual([
      { name: 'Ages B9 found', ages: 'Alex at 70, Sam at 69' },
      { name: 'Your plan’s ages', ages: 'Alex at 67, Sam at 67' },
    ])
    expect(v.table.rows.map((r) => r.cells)).toEqual([
      ['about 91 of 100', 'about 85 of 100'],
      ['~$1,300,000', '~$1,210,000'],
      ['~$37,000', '~$30,000'],
      ['~$37,000', '~$30,000'],
    ])
    expect(v.notes[0]).toBe('B9 tried 30 pairs: Alex from 66 to 70, and Sam from 65 to 70.')
  })

  it('the plan’s ages stand: nothing to try, and the two ways it happens say different things', () => {
    const stands = resultOf({ found: null, mostPaid: RESULT.found, mostPaidIs: 'other' })
    expect([stands.hero, stands.found, stands.lines]).toEqual([copy.claimsSearchHeroStands, null, [slots.claimsSearchStands(30, true)]])
    expect(stands.table.heads.map((h) => h.name)).toEqual(['Your plan’s ages', 'Most Social Security'])
    expect(resultOf({ found: null, mostPaidIs: 'plan', aheadOnce: true }).lines).toEqual([copy.claimsSearchAheadOnce, copy.claimsSearchPaysMost])
  })

  it('someone still working: a pair named for its dollars names the one with the most futures', () => {
    const v = resultOf({ working: true, topAges: [70, 68] })
    expect(v.lines[0]).toBe('Your money lasts in the most futures with Alex at 70, Sam at 68. These ages come within 1 of 400 futures of that, and they pay more lifetime Social Security.')
    expect(v.notes).not.toContain(copy.claimsSearchFewerBars)
  })

  it('says what it left out, a plan opened in a later year, the essentials’ odds on Summary and the spending style', () => {
    const v = resultOf({ leftOut: { personIndex: 1, pairs: 36 } }, { planClockYears: 1, ruleClause: 'RULE', meta: { ...META, track: 'floor' } })
    expect([...v.notes, ...v.planNotes]).toEqual(expect.arrayContaining([
      'B9 left out 36 pairs where Sam starts before Alex does. Sam has only a spousal benefit, and that can’t start first.',
      slots.claimsAsOfBuild(2026),
      copy.claimsSearchFullSpending,
      'RULE',
    ]))
    expect(v.planNotes).not.toContain(copy.claimsFloorTrack)
  })

  it('where Summary’s odds are read with the style: this table’s are not, said for either route, and nothing calls Summary’s odds the essentials’', () => {
    for (const working of [false, true]) {
      const v = resultOf({ working }, { summaryStyle: 'Guardrails', meta: { ...META, track: 'floor' } })
      expect(v.notes).toEqual(expect.arrayContaining([slots.claimsSearchWithoutHere('Guardrails'), copy.claimsSearchFullSpendingToo]))
      // Its counts without the style still come from fewer futures, all retired.
      expect(v.notes.includes(copy.claimsSearchFewerBars)).toBe(!working)
      expect(v.notes).not.toContain(copy.claimsSearchFullSpending)
    }
  })

  it('at his window: what it left out and what the figures need stay in sight, the rest is in the row, and no sentence is lost between them', () => {
    const v = resultOf({ leftOut: { personIndex: 1, pairs: 30 }, mostPaid: { ...RESULT.found!, lifetime: null } }, { planClockYears: 1, stateClause: 'STATE', ruleClause: 'RULE WHY', ruleAlone: 'RULE', ruleReason: 'WHY', meta: { ...META, track: 'floor' } })
    expect(v.wide.inSight).toEqual([copy.claimsSearchFullSpending, copy.claimsSearchNoTotalNote, copy.claimsSearchAloneNote, slots.claimsSearchLeftOut(30, 'Sam', false, 'Alex', false), 'STATE', 'RULE'])
    const counted = v.wide.counted.flat()
    // The style's line is split: its scope in sight, its reason in the row.
    expect([...v.wide.inSight, ...counted].sort()).toEqual([...v.notes, ...v.planNotes].flatMap((s) => (s === 'RULE WHY' ? ['RULE', 'WHY'] : [s])).sort())
    expect(counted).toEqual(expect.arrayContaining([slots.claimsAsOfBuild(2026), 'WHY']))
    expect(resultOf({}).wide.inSight).toEqual([copy.claimsSearchAloneNote])
  })

  /** Every note the phone prints is in one of the two at his window, once. */
  const split = (v: ReturnType<typeof resultOf>) => {
    const [inSight, inRow] = [v.wide.inSight, v.wide.counted.flat()]
    expect([...inSight, ...inRow].sort()).toEqual([...v.notes, ...v.planNotes].sort())
    return { inSight, inRow }
  }

  it('at his window: the stop year is in sight where it is not the plan’s own date, and in the row where it is', () => {
    const stops = (more: object) => split(resultOf({ working: true }, { meta: { ...META, stopYear: 2031, ...more } as TableMeta }))
    const noDate = 'B9 found no date for your plan through 2031. So in all these figures, you stop working in 2031, the last year B9 tries.'
    const styled = 'In all these figures, you stop working in 2031, the date without your Guardrails.'
    for (const [line, more] of [[noDate, { route: 'no-date' }], [styled, { route: 'dated', enteredStop: { kind: 'without', styleDatedElsewhere: true, style: 'guardrails' } }]] as const) {
      const { inSight, inRow } = stops(more)
      expect(inSight).toContain(line)
      expect(inRow).not.toContain(line)
    }
    const own = 'In all these figures, you stop working in 2031, which is your date.'
    const dated = stops({ route: 'dated' })
    expect(dated.inRow).toContain(own)
    expect(dated.inSight).not.toContain(own)
  })

  it('at his window: the note on the two counts is in sight where another column prints more futures than the first', () => {
    const twoSets = slots.claimsSearchTwoSets('16,000')
    const beside = (r: Partial<AgesResult>) => split(resultOf({ mostPaidIs: 'other', ...r }))
    // Found: 14,579 of 16,000, about 91 of 100. The most paid: 93, then 91 again.
    expect(beside({ mostPaid: { ...RESULT.found!, lasting: 14_900 } }).inSight[0]).toBe(twoSets)
    const alike = beside({ mostPaid: { ...RESULT.found!, lasting: 14_600 } })
    expect(alike.inRow).toContain(twoSets)
    expect(alike.inSight).not.toContain(twoSets)
    // The plan's ages stand, at about 85 of 100, beside a pair that pays more and prints more.
    expect(beside({ found: null, mostPaid: RESULT.found }).inSight[0]).toBe(twoSets)
  })

  it('before the press, running, stopped short, and a plan it can’t search', () => {
    expect(view({ kind: 'idle' })).toMatchObject({ kind: 'offer', failed: false, lines: [slots.claimsSearchOffer(30, true), copy.claimsSearchTime] })
    expect(view({ kind: 'idle' }, RETIRED, { touch: true })).toMatchObject({ kind: 'offer', lines: [slots.claimsSearchOffer(30, true), copy.claimsSearchTimeTouch] })
    expect(view({ kind: 'running', progress: { stage: 'full-count', done: 3, of: 9 } })).toMatchObject({ kind: 'running', short: 'Trying ages: 3 of 9' })
    expect(view({ kind: 'failed' })).toMatchObject({ kind: 'offer', failed: true })
    const spouse = { ...RETIRED, people: [{ ...RETIRED.people[0]!, pia: 36_000, socialSecurityClaimAge: 70 }, { ...RETIRED.people[1]!, pia: 0 }] } as unknown as ScenarioDraft
    // Alex is 66 and starts at 70, four years on. Sam is 65, so 69.
    expect(view({ kind: 'idle' }, spouse)).toEqual({ kind: 'words', lines: [slots.claimsSearchBlocked({ mid: 'Sam', you: false, possessive: 'Sam’s' }, 'Alex', false, 69)] })
    // Alex is 62 and starts eight years on. Sam is 68, so 76, and B9 takes no age over 70.
    const older = { ...spouse, people: [{ ...spouse.people[0]!, birthYear: 1964, currentAge: 62 }, { ...spouse.people[1]!, birthYear: 1958, currentAge: 68, socialSecurityClaimAge: 70 }] } as unknown as ScenarioDraft
    expect(view({ kind: 'idle' }, older)).toEqual({ kind: 'words', lines: [slots.claimsSearchBlocked({ mid: 'Sam', you: false, possessive: 'Sam’s' }, 'Alex', false, null)] })
    const all = { ...RETIRED, socialSecurityCutPct: 100 } as ScenarioDraft
    expect(view({ kind: 'idle' }, all).kind).toBe('none')
  })
})

describe('the pair found, as a choice', () => {
  it('comes first, and takes the place of a fixed choice with the same ages, which the page then says', () => {
    const c = claimStrategies(RETIRED, [70, 69])
    expect(c.kind === 'choices' && c.strategies.map((s) => [s.id, s.ages])).toEqual([['searched', [70, 69]], ['plan', [67, 67]], ['earliest', [66, 65]], ['seventy', [70, 70]]])
    const same = claimStrategies(RETIRED, [70, 70])
    expect(same.kind === 'choices' && [same.strategies.map((s) => s.id), same.coincide]).toEqual([
      ['searched', 'plan', 'earliest'],
      [slots.claimsCoincideMany('The ages B9 found and starting at 70', 'Alex at 70 and Sam at 70'), slots.claimsCoincideMany('Your plan’s own ages and starting at full retirement age', 'Alex at 67 and Sam at 67')],
    ])
  })
})
